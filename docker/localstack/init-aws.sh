#!/bin/bash
set -e

echo "Initializing LocalStack S3 bucket and SQS queue for DocMind..."
awslocal s3 mb s3://docmind-raw-docs || true
awslocal sqs create-queue --queue-name docmind-ingestion-queue || true
echo "LocalStack initialization complete."
