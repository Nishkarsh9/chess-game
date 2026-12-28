output "url" {
  description = "Public address of the game."
  value       = "http://${aws_s3_bucket_website_configuration.site.website_endpoint}"
}

output "bucket" {
  value = aws_s3_bucket.site.id
}
