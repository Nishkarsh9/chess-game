output "account_id" {
  description = "Set this as the AWS_ACCOUNT_ID variable in the GitHub repository."
  value       = local.account_id
}

output "state_bucket" {
  value = aws_s3_bucket.state.id
}

output "role_arns" {
  value = { for name, role in aws_iam_role.github : name => role.arn }
}
