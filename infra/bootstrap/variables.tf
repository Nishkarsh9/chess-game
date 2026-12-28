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

variable "github_subject_prefix" {
  description = <<-EOT
    Repository part of the GitHub OIDC subject claim. Includes GitHub's numeric
    owner and repository IDs, so a deleted and re-created repository with the
    same name cannot assume these roles. To find it for another repository:
    GET /repos/{owner}/{repo}/actions/oidc/customization/sub
  EOT
  type        = string
  default     = "repo:Nishkarsh9@115409219/chess-game@1515138020"
}
