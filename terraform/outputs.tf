output "vpc_id" {
  description = "ID of the LifeLink VPC."
  value       = aws_vpc.main.id
}

output "public_subnet_ids" {
  description = "IDs of the public subnets."
  value       = aws_subnet.public[*].id
}

output "private_subnet_ids" {
  description = "IDs of the private subnets used by EKS and RDS."
  value       = aws_subnet.private[*].id
}

output "bastion_instance_id" {
  description = "Instance ID of the SSM-managed bastion host."
  value       = aws_instance.bastion.id
}

output "bastion_public_ip" {
  description = "Public IP address of the bastion host."
  value       = aws_instance.bastion.public_ip
}

output "ecr_repository_url" {
  description = "URL of the LifeLink ECR repository."
  value       = aws_ecr_repository.app.repository_url
}

output "eks_cluster_name" {
  description = "Name of the EKS cluster."
  value       = aws_eks_cluster.main.name
}

output "eks_cluster_endpoint" {
  description = "Private Kubernetes API endpoint. Reach it from within the VPC."
  value       = aws_eks_cluster.main.endpoint
}

output "rds_endpoint" {
  description = "Private PostgreSQL endpoint and port."
  value       = aws_db_instance.main.endpoint
}

output "rds_master_user_secret_arn" {
  description = "Secrets Manager ARN for the RDS-generated master credentials."
  value       = aws_db_instance.main.master_user_secret[0].secret_arn
}
