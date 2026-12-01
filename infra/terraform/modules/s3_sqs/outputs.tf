output "bucket_name" {
  value = aws_s3_bucket.raw_docs.bucket
}

output "bucket_arn" {
  value = aws_s3_bucket.raw_docs.arn
}

output "queue_name" {
  value = aws_sqs_queue.ingestion_queue.name
}

output "queue_url" {
  value = aws_sqs_queue.ingestion_queue.id
}

output "queue_arn" {
  value = aws_sqs_queue.ingestion_queue.arn
}
