variable "region" {
  description = "AWS region for the site bucket."
  type        = string
  default     = "ap-south-1"
}

variable "project" {
  description = "Prefix for resource names. The pipeline's IAM permissions depend on it."
  type        = string
  default     = "chess-game"
}
