# The public site: a private S3 bucket served through CloudFront.
# Applied and destroyed by the GitHub Actions workflows.

terraform {
  required_version = ">= 1.10"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.0"
    }
  }

  # Bucket and region are supplied by the workflows.
  backend "s3" {
    key          = "site/terraform.tfstate"
    encrypt      = true
    use_lockfile = true
  }
}

provider "aws" {
  region = var.region

  default_tags {
    tags = {
      Project   = var.project
      ManagedBy = "OpenTofu"
      Stack     = "site"
    }
  }
}

data "aws_caller_identity" "current" {}
