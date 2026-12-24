# AWS Inventory Management System

### Enhanced Serverless Architecture using AWS

A serverless Inventory Management System built using AWS services, Python, HTML, CSS and JavaScript. The application allows users to upload inventory CSV files through a website, automatically process product expiry information, store structured inventory records and generate downloadable reports.

## Project Overview

The system automates inventory monitoring by classifying products into three categories:

- **Expired:** Products whose expiry date has passed.
- **Expiring:** Products expiring within the next 30 days.
- **Safe:** Products with more than 30 days remaining.

## AWS Services Used

| AWS Service | Purpose |
|---|---|
| Amazon S3 | Static website hosting and storage of input CSV files and generated reports |
| AWS Lambda | Processes CSV files and classifies inventory products using Python |
| Amazon API Gateway | Provides HTTP API endpoints for upload, reports and inventory records |
| Amazon DynamoDB | Stores structured product inventory records in the `InventoryRecords` table |
| Amazon CloudWatch | Monitors Lambda execution and application logs |
| AWS IAM | Manages permissions and access control |

## Architecture

![AWS Inventory Management System Architecture](architecture.png)

1. User opens the inventory management website.
2. User uploads an inventory CSV file.
3. API Gateway generates a presigned upload URL.
4. The CSV file is uploaded directly to Amazon S3 under `input/`.
5. S3 triggers the AWS Lambda function.
6. Lambda processes the CSV and checks product expiry dates.
7. Structured inventory records are stored in DynamoDB.
8. A generated CSV report is stored in the S3 `output/` folder.
9. The website retrieves inventory records and generated reports through API Gateway.
10. Users can view and download reports through the website.

## API Endpoints

- `POST /upload` – Generates a secure presigned upload URL.
- `GET /reports` – Retrieves generated inventory reports.
- `GET /records` – Retrieves structured inventory records.

## Key Features

- CSV inventory file upload through a website.
- Automatic inventory processing using AWS Lambda.
- Product expiry classification.
- Structured inventory storage using DynamoDB.
- Automatic report generation in Amazon S3.
- View generated reports directly on the website.
- Download processed CSV reports.
- Serverless AWS architecture.

## Security

- Amazon S3 Block Public Access enabled.
- Presigned URLs for secure file uploads.
- IAM permissions for AWS resource access.
- Private S3 storage for inventory files and reports.
- CloudWatch logging and monitoring.

## Project Structure

```text
inventory-dashboard/
│
├── index.html
├── style.css
├── script.js
├── lambda_function.py
├── README.md
└── .gitignore
```

## Future Improvements

- Inventory analytics and visual dashboards.
- Low-stock notifications.
- Advanced inventory search and filtering.

## Author

**Rehan Shaikh**  
MSc Computer Science