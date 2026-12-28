variable "region" {
  description = "AWS region for the state bucket."
  type        = string
  default     = "ap-south-1"
}

variable "project" {
  description = "Prefix for resource names. Must match the name used by infra/site and the workflows."
  type        = string
  default     = "chess-game"
}
