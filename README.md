# AWS-Inventory-Management-System
A Serverless AWS Inventory Management System using S3, Lambda, API Gateway and Python to process inventory CSV files and generate reports through a website.

# AWS Inventory Management System

A serverless Inventory Management System built using AWS services and Python. The application allows users to upload inventory CSV files through a website, automatically process inventory data, and view or download generated reports.

## Project Overview

This project automates inventory monitoring by identifying products that are expired, expiring soon, or safe based on their expiry dates.

## AWS Services Used

- **Amazon S3:** Stores uploaded CSV files and generated reports.
- **AWS Lambda:** Processes inventory data using Python.
- **Amazon API Gateway:** Provides API endpoints for uploading files and retrieving reports.
- **Amazon CloudWatch:** Monitors Lambda execution and application logs.
- **Amazon S3 Static Website Hosting:** Hosts the frontend website.

## Technologies

- Python
- HTML
- CSS
- JavaScript
- AWS Cloud Services
- CSV Processing

## Architecture

1. User opens the inventory management website.
2. User uploads an inventory CSV file.
3. API Gateway generates a secure presigned upload URL.
4. The CSV file is uploaded to Amazon S3.
5. S3 triggers the AWS Lambda function.
6. Lambda processes the CSV file and checks product expiry dates.
7. A processed inventory report is generated and stored in S3.
8. The website retrieves the generated reports through API Gateway.
9. Users can view and download their reports.

## Inventory Status Categories

- **Expired:** Products whose expiry date has passed.
- **Expiring:** Products expiring within the next 30 days.
- **Safe:** Products with more than 30 days remaining.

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

## Key Features

- CSV inventory file upload.
- Automatic inventory processing.
- Expiry date monitoring.
- Automatic report generation.
- View generated reports on the website.
- Download processed reports.
- Serverless AWS architecture.

## Security

- Amazon S3 Block Public Access enabled.
- Presigned URLs for secure file uploads.
- IAM permissions for AWS resource access.
- Serverless processing using AWS Lambda.

## Future Improvements

- Inventory analytics dashboard.
- Low-stock notifications.
- Advanced inventory search and filtering.

## Author

Rehan Shaikh

MSc Computer Science
