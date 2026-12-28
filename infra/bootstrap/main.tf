# One-time setup the pipeline itself depends on: somewhere to keep OpenTofu
# state, and a way for GitHub Actions to sign in to AWS without stored keys.
# Applied by bootstrap.sh, not by the pipeline.

terraform {
  required_version = ">= 1.10"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.0"
    }
  }

  # The bucket name is supplied by bootstrap.sh.
  backend "s3" {
    key          = "bootstrap/terraform.tfstate"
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
      Stack     = "bootstrap"
    }
  }
}

data "aws_caller_identity" "current" {}

locals {
  account_id      = data.aws_caller_identity.current.account_id
  state_bucket    = "${var.project}-tfstate-${local.account_id}"
  site_bucket_arn = "arn:aws:s3:::${var.project}-site-${local.account_id}"
}
