output "cluster_endpoint" {
  value = aws_rds_cluster.aurora_pgvector.endpoint
}

output "cluster_port" {
  value = aws_rds_cluster.aurora_pgvector.port
}
