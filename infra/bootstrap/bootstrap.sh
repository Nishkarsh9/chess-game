#!/usr/bin/env bash
# Creates, or updates, the resources the pipeline depends on.
# Needs OpenTofu, the AWS CLI, and AWS credentials allowed to manage S3 and IAM.
set -euo pipefail
cd "$(dirname "$0")"

region="${AWS_REGION:-ap-south-1}"
account="$(aws sts get-caller-identity --query Account --output text)"
bucket="chess-game-tfstate-${account}"
backend=(-backend-config="bucket=${bucket}" -backend-config="region=${region}")

echo "AWS account ${account}, region ${region}"

if aws s3api head-bucket --bucket "$bucket" >/dev/null 2>&1; then
  tofu init -input=false -reconfigure "${backend[@]}"
  tofu apply -var "region=${region}"
else
  # The state bucket does not exist yet, so start with local state and then move it in.
  trap 'rm -f backend_override.tf' EXIT
  echo 'terraform { backend "local" {} }' > backend_override.tf
  tofu init -input=false -reconfigure
  tofu apply -var "region=${region}"
  rm backend_override.tf
  tofu init -input=false -migrate-state -force-copy "${backend[@]}"
  rm -f terraform.tfstate terraform.tfstate.backup
fi

echo
echo "Now set the GitHub repository variable AWS_ACCOUNT_ID to ${account}"
