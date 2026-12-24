import boto3
import csv
import io
import json
import uuid

from botocore.exceptions import ClientError
from boto3.dynamodb.conditions import Key
from datetime import datetime, date, timedelta
from urllib.parse import unquote_plus

s3 = boto3.client('s3')
dynamodb = boto3.resource('dynamodb')

BUCKET = 'aws-inventory-project-rehan-2026'
TABLE = dynamodb.Table('InventoryRecords')


def response(status_code, body):
    return {
        'statusCode': status_code,
        'headers': {
            'Content-Type': 'application/json'
        },
        'body': json.dumps(body)
    }


# 1. Generate secure CSV upload URL
def generate_upload_url(event):

    body = json.loads(event.get('body') or '{}')

    filename = body.get('filename', 'inventory.csv')
    filename = filename.replace('\\', '/').split('/')[-1]

    if not filename.lower().endswith('.csv'):
        return response(400, {'error': 'Only CSV files are allowed'})

    content_type = 'text/csv'
    key = f"input/{uuid.uuid4()}_{filename}"

    upload_url = s3.generate_presigned_url(
        'put_object',
        Params={
            'Bucket': BUCKET,
            'Key': key,
            'ContentType': content_type
        },
        ExpiresIn=300
    )

    return response(200, {
        'uploadUrl': upload_url,
        'key': key,
        'message': 'Upload URL generated successfully'
    })


# 2. List processed reports
def list_reports():

    result = s3.list_objects_v2(
        Bucket=BUCKET,
        Prefix='output/'
    )

    reports = []

    for obj in result.get('Contents', []):

        if obj['Key'].lower().endswith('.csv'):

            reports.append({
                'filename': obj['Key'].split('/')[-1],
                'key': obj['Key'],
                'size': obj['Size'],
                'lastModified': obj['LastModified'].isoformat()
            })

    return response(200, {'reports': reports})


# 3. Generate report download URL
def download_report(event):

    filename = event.get('pathParameters', {}).get('filename', '')

    if not filename or '/' in filename or '\\' in filename:
        return response(400, {'error': 'Invalid filename'})

    if not filename.lower().endswith('.csv'):
        return response(400, {'error': 'Invalid report type'})

    key = 'output/' + filename

    try:
        s3.head_object(Bucket=BUCKET, Key=key)

        download_url = s3.generate_presigned_url(
            'get_object',
            Params={
                'Bucket': BUCKET,
                'Key': key
            },
            ExpiresIn=300
        )

        return response(200, {
            'downloadUrl': download_url,
            'filename': filename
        })

    except ClientError:
        return response(404, {'error': 'Report not found'})


# 4. Retrieve report records from DynamoDB
def view_report_records(event):

    filename = event.get('pathParameters', {}).get('filename', '')

    if not filename or '/' in filename or '\\' in filename:
        return response(400, {'error': 'Invalid report filename'})

    if not filename.lower().endswith('_report.csv'):
        return response(400, {'error': 'Invalid report type'})

    try:
        result = TABLE.query(
            KeyConditionExpression=Key('report_id').eq(filename)
        )

        items = result.get('Items', [])

        while 'LastEvaluatedKey' in result:
            result = TABLE.query(
                KeyConditionExpression=Key('report_id').eq(filename),
                ExclusiveStartKey=result['LastEvaluatedKey']
            )
            items.extend(result.get('Items', []))

        return response(200, {
            'report_id': filename,
            'records': items
        })

    except ClientError as e:
        print('DynamoDB query error:', str(e))
        return response(500, {'error': 'Could not retrieve report records'})


# 5. Process inventory CSV uploaded to S3
def process_inventory(event):

    record = event['Records'][0]

    bucket = record['s3']['bucket']['name']
    key = unquote_plus(record['s3']['object']['key'])

    if not key.startswith('input/') or not key.lower().endswith('.csv'):
        return {'statusCode': 200, 'body': 'Skipped file'}

    print('Processing file:', key)

    result = s3.get_object(
        Bucket=bucket,
        Key=key
    )

    csv_content = result['Body'].read().decode('utf-8-sig')
    reader = csv.DictReader(io.StringIO(csv_content))

    required_fields = [
        'product_id',
        'product_name',
        'expiry_date',
        'quantity'
    ]

    if not reader.fieldnames or not set(required_fields).issubset(reader.fieldnames):
        raise ValueError('CSV is missing required columns')

    original_filename = key.split('/')[-1]
    filename = original_filename[:-4] + '_report.csv'

    output = io.StringIO()

    fieldnames = [
        'product_id',
        'product_name',
        'expiry_date',
        'quantity',
        'status'
    ]

    writer = csv.DictWriter(output, fieldnames=fieldnames)
    writer.writeheader()

    today = date.today()
    expiring_limit = today + timedelta(days=30)

    # Save processed records in DynamoDB
    for row in reader:

        expiry = datetime.strptime(
            row['expiry_date'],
            '%Y-%m-%d'
        ).date()

        if expiry < today:
            status = 'Expired'

        elif expiry <= expiring_limit:
            status = 'Expiring'

        else:
            status = 'Safe'

        processed_record = {
            'product_id': row['product_id'],
            'product_name': row['product_name'],
            'expiry_date': row['expiry_date'],
            'quantity': row['quantity'],
            'status': status
        }

        writer.writerow(processed_record)

        TABLE.put_item(
            Item={
                'report_id': filename,
                **processed_record
            }
        )

    output_key = 'output/' + filename

    s3.put_object(
        Bucket=bucket,
        Key=output_key,
        Body=output.getvalue().encode('utf-8'),
        ContentType='text/csv'
    )

    print('Report saved:', output_key)
    print('Records saved in DynamoDB for:', filename)

    return {
        'statusCode': 200,
        'body': 'Inventory processed successfully'
    }


# Main Lambda handler
def lambda_handler(event, context):

    print('Received event:', json.dumps(event, default=str))

    # Handle automatic S3 events
    if 'Records' in event:
        return process_inventory(event)

    # Handle API Gateway requests
    route = event.get('routeKey', '')

    if route == 'POST /upload':
        return generate_upload_url(event)

    elif route == 'GET /reports':
        return list_reports()

    elif route == 'GET /reports/{filename}':
        return download_report(event)

    elif route == 'GET /reports/{filename}/records':
        return view_report_records(event)

    else:
        return response(404, {'error': 'Route not found'})
