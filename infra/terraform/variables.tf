variable "project_name" {
  description = "Project prefix for all AWS resources"
  type        = string
  default     = "docmind"
}

variable "environment" {
  description = "Deployment environment (dev, prod)"
  type        = string
  default     = "prod"
}

variable "aws_region" {
  description = "AWS region for deployment"
  type        = string
  default     = "us-east-1"
}

variable "vpc_cidr" {
  description = "CIDR block for the VPC"
  type        = string
  default     = "10.0.0.0/16"
}

variable "db_name" {
  description = "PostgreSQL database name"
  type        = string
  default     = "docmind"
}

variable "db_username" {
  description = "Master username for Aurora PostgreSQL"
  type        = string
  default     = "docmind_admin"
}

variable "db_password" {
  description = "Master password for Aurora PostgreSQL (inject via TF_VAR_db_password)"
  type        = string
  sensitive   = true
}

variable "groq_api_key" {
  description = "Groq API key for production LLM inference (inject via TF_VAR_groq_api_key)"
  type        = string
  sensitive   = true
}

variable "backend_image_tag" {
  description = "Docker image tag in ECR for ECS Fargate backend"
  type        = string
  default     = "latest"
}
