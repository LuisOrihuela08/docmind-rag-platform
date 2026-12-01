output "alb_dns_name" {
  value = aws_lb.main.dns_name
}

output "backend_https_url" {
  value = "https://${aws_cloudfront_distribution.backend.domain_name}"
}

output "ecr_repository_url" {
  value = aws_ecr_repository.backend.repository_url
}

output "ecs_security_group_id" {
  value = aws_security_group.ecs_tasks.id
}
