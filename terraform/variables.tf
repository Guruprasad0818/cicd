variable "aws_region" {
  description = "AWS region for the LifeLink infrastructure."
  type        = string
  default     = "us-east-1"
}

variable "project_name" {
  description = "Project name used in resource names and tags."
  type        = string
  default     = "lifelink"
}

variable "environment" {
  description = "Environment name used in resource names and tags."
  type        = string
  default     = "dev"
}

variable "vpc_cidr" {
  description = "CIDR range for the LifeLink VPC."
  type        = string
  default     = "10.0.0.0/16"
}

variable "public_subnet_cidrs" {
  description = "Public subnet CIDR ranges. At least two are required for EKS availability."
  type        = list(string)
  default     = ["10.0.0.0/24", "10.0.1.0/24"]

  validation {
    condition     = length(var.public_subnet_cidrs) >= 2
    error_message = "Provide at least two public subnet CIDR ranges."
  }
}

variable "private_subnet_cidrs" {
  description = "Private subnet CIDR ranges for EKS and RDS."
  type        = list(string)
  default     = ["10.0.10.0/24", "10.0.11.0/24"]

  validation {
    condition     = length(var.private_subnet_cidrs) >= 2
    error_message = "Provide at least two private subnet CIDR ranges."
  }

  validation {
    condition     = length(var.private_subnet_cidrs) == length(var.public_subnet_cidrs)
    error_message = "The public and private subnet CIDR lists must have the same number of entries."
  }
}

variable "availability_zones" {
  description = "Availability zones for the subnets. When empty, the first available zones in the selected region are used."
  type        = list(string)
  default     = []

  validation {
    condition     = length(var.availability_zones) == 0 || length(var.availability_zones) == length(var.public_subnet_cidrs)
    error_message = "Provide either no availability zones or one for each public and private subnet."
  }
}

variable "bastion_instance_type" {
  description = "EC2 instance type for the SSM-managed bastion host."
  type        = string
  default     = "t3.micro"
}

variable "bastion_ssh_allowed_cidr_blocks" {
  description = "Optional trusted IPv4 CIDRs permitted to SSH to the bastion. Empty disables SSH ingress; use SSM by default."
  type        = list(string)
  default     = []

  validation {
    condition     = alltrue([for cidr in var.bastion_ssh_allowed_cidr_blocks : can(cidrnetmask(cidr))])
    error_message = "Every SSH source must be a valid IPv4 CIDR range."
  }
}

variable "ecr_repository_name" {
  description = "Name of the ECR repository for LifeLink container images."
  type        = string
  default     = "lifelink"
}

variable "eks_node_instance_types" {
  description = "EC2 instance types for the EKS managed node group."
  type        = list(string)
  default     = ["t3.medium"]
}

variable "eks_node_desired_size" {
  description = "Desired number of EKS worker nodes."
  type        = number
  default     = 2
}

variable "eks_node_min_size" {
  description = "Minimum number of EKS worker nodes."
  type        = number
  default     = 2
}

variable "eks_node_max_size" {
  description = "Maximum number of EKS worker nodes."
  type        = number
  default     = 4

  validation {
    condition     = var.eks_node_max_size >= var.eks_node_min_size && var.eks_node_desired_size >= var.eks_node_min_size && var.eks_node_desired_size <= var.eks_node_max_size
    error_message = "EKS node sizes must satisfy min_size <= desired_size <= max_size."
  }
}

variable "db_name" {
  description = "Initial PostgreSQL database name."
  type        = string
  default     = "lifelink"
}

variable "db_username" {
  description = "Master username for the PostgreSQL database. The password is generated and managed by RDS."
  type        = string
  default     = "lifelink_admin"
}

variable "db_instance_class" {
  description = "RDS PostgreSQL instance class."
  type        = string
  default     = "db.t3.micro"
}

variable "db_allocated_storage" {
  description = "Allocated RDS storage in GiB."
  type        = number
  default     = 20
}

variable "db_deletion_protection" {
  description = "Whether to prevent accidental deletion of the RDS instance."
  type        = bool
  default     = true
}
