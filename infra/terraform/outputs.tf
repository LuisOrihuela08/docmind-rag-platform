output "alb_dns_name" {
  description = "Public DNS of the Application Load Balancer"
  value       = module.ecs.alb_dns_name
  sensitive   = true
}

output "backend_https_url" {
  description = "Public HTTPS URL of the backend via Amazon CloudFront"
  value       = module.ecs.backend_https_url
  sensitive   = true
}

output "ecr_repository_url" {
  description = "ECR repository URL for the DocMind backend image"
  value       = module.ecs.ecr_repository_url
  sensitive   = true
}

output "s3_bucket_name" {
  description = "S3 bucket storing raw uploaded documents"
  value       = module.s3_sqs.bucket_name
  sensitive   = true
}

output "sqs_queue_url" {
  description = "SQS queue URL for asynchronous document ingestion"
  value       = module.s3_sqs.queue_url
  sensitive   = true
}

output "aurora_endpoint" {
  description = "Aurora PostgreSQL Serverless v2 writer endpoint"
  value       = module.rds.cluster_endpoint
  sensitive   = true
}

output "cognito_user_pool_id" {
  description = "Amazon Cognito User Pool ID for OAuth2 / JWT authentication"
  value       = module.cognito.user_pool_id
  sensitive   = true
}

output "cognito_client_id" {
  description = "Amazon Cognito Web Client ID for Angular SPA"
  value       = module.cognito.user_pool_client_id
  sensitive   = true
}

output "cognito_issuer_uri" {
  description = "Amazon Cognito JWT Issuer URI"
  value       = module.cognito.issuer_uri
  sensitive   = true
}
