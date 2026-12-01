module "vpc" {
  source       = "./modules/vpc"
  project_name = var.project_name
  environment  = var.environment
  vpc_cidr     = var.vpc_cidr
}

module "s3_sqs" {
  source       = "./modules/s3_sqs"
  project_name = var.project_name
  environment  = var.environment
}

module "cognito" {
  source       = "./modules/cognito"
  project_name = var.project_name
  environment  = var.environment
  aws_region   = var.aws_region
}

module "rds" {
  source             = "./modules/rds"
  project_name       = var.project_name
  environment        = var.environment
  vpc_id             = module.vpc.vpc_id
  vpc_cidr           = var.vpc_cidr
  private_subnet_ids = module.vpc.private_subnet_ids
  db_name            = var.db_name
  db_username        = var.db_username
  db_password        = var.db_password
}

module "iam" {
  source        = "./modules/iam"
  project_name  = var.project_name
  environment   = var.environment
  s3_bucket_arn = module.s3_sqs.bucket_arn
  sqs_queue_arn = module.s3_sqs.queue_arn
}

module "ecs" {
  source             = "./modules/ecs"
  project_name       = var.project_name
  environment        = var.environment
  aws_region         = var.aws_region
  vpc_id             = module.vpc.vpc_id
  public_subnet_ids  = module.vpc.public_subnet_ids
  private_subnet_ids = module.vpc.private_subnet_ids
  execution_role_arn = module.iam.ecs_task_execution_role_arn
  task_role_arn      = module.iam.ecs_task_role_arn
  backend_image_tag  = var.backend_image_tag
  db_endpoint        = module.rds.cluster_endpoint
  db_name            = var.db_name
  db_username        = var.db_username
  db_password        = var.db_password
  s3_bucket_name     = module.s3_sqs.bucket_name
  sqs_queue_name     = module.s3_sqs.queue_name
  groq_api_key       = var.groq_api_key
  cognito_issuer_uri = module.cognito.issuer_uri
}
