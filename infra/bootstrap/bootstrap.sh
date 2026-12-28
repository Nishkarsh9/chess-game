#!/usr/bin/env bash
# Creates or updates the bucket that holds OpenTofu state. Safe to run repeatedly.
# Arguments are passed to `tofu apply`; the pipeline uses -auto-approve.
set -euo pipefail
cd "$(dirname "$0")"

region="${AWS_REGION:-ap-south-1}"
account="$(aws sts get-caller-identity --query Account --output text)"
bucket="chess-game-tfstate-${account}"
backend=(-backend-config="bucket=${bucket}" -backend-config="region=${region}")

if aws s3api head-bucket --bucket "$bucket" >/dev/null 2>&1; then
  tofu init -input=false -reconfigure -lockfile=readonly "${backend[@]}"
  # Adopt the bucket if an earlier first run stopped before saving its state.
  if ! tofu state show aws_s3_bucket.state >/dev/null 2>&1; then
    tofu import -input=false -var "region=${region}" aws_s3_bucket.state "$bucket"
  fi
  tofu apply -input=false -var "region=${region}" "$@"
else
  # The state bucket does not exist yet, so start with local state and then move it in.
  trap 'rm -f backend_override.tf' EXIT
  printf 'terraform {\n  backend "local" {}\n}\n' > backend_override.tf
  tofu init -input=false -reconfigure -lockfile=readonly
  tofu apply -input=false -var "region=${region}" "$@"
  rm backend_override.tf
  tofu init -input=false -migrate-state -force-copy -lockfile=readonly "${backend[@]}"
  rm -f terraform.tfstate terraform.tfstate.backup
fi
