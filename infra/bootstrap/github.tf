resource "aws_iam_openid_connect_provider" "github" {
  url            = "https://token.actions.githubusercontent.com"
  client_id_list = ["sts.amazonaws.com"]
}

locals {
  # Each role can be assumed only from the matching kind of workflow run.
  role_subjects = {
    deploy = "${var.github_subject_prefix}:ref:refs/heads/main"
    plan   = "${var.github_subject_prefix}:pull_request"
  }
}

data "aws_iam_policy_document" "trust" {
  for_each = local.role_subjects

  statement {
    actions = ["sts:AssumeRoleWithWebIdentity"]

    principals {
      type        = "Federated"
      identifiers = [aws_iam_openid_connect_provider.github.arn]
    }

    condition {
      test     = "StringEquals"
      variable = "token.actions.githubusercontent.com:aud"
      values   = ["sts.amazonaws.com"]
    }

    condition {
      test     = "StringEquals"
      variable = "token.actions.githubusercontent.com:sub"
      values   = [each.value]
    }
  }
}

resource "aws_iam_role" "github" {
  for_each = local.role_subjects

  name               = "${var.project}-${each.key}"
  description        = "Assumed by GitHub Actions (${each.key})"
  assume_role_policy = data.aws_iam_policy_document.trust[each.key].json
}

# Pushes to main: manage the site stack and upload the application.
data "aws_iam_policy_document" "deploy" {
  statement {
    sid       = "SiteBucket"
    actions   = ["s3:*"]
    resources = [local.site_bucket_arn, "${local.site_bucket_arn}/*"]
  }

  statement {
    sid       = "ListState"
    actions   = ["s3:ListBucket"]
    resources = [aws_s3_bucket.state.arn]
  }

  # Only the site's state: the bootstrap state stays out of the pipeline's reach.
  statement {
    sid       = "SiteState"
    actions   = ["s3:GetObject", "s3:PutObject", "s3:DeleteObject"]
    resources = ["${aws_s3_bucket.state.arn}/site/*"]
  }

  # CloudFront assigns IDs at creation, so these cannot be limited to one resource in advance.
  statement {
    sid = "CloudFront"
    actions = [
      "cloudfront:Get*",
      "cloudfront:List*",
      "cloudfront:CreateDistribution",
      "cloudfront:UpdateDistribution",
      "cloudfront:DeleteDistribution",
      "cloudfront:CreateInvalidation",
      "cloudfront:CreateOriginAccessControl",
      "cloudfront:UpdateOriginAccessControl",
      "cloudfront:DeleteOriginAccessControl",
      "cloudfront:CreateResponseHeadersPolicy",
      "cloudfront:UpdateResponseHeadersPolicy",
      "cloudfront:DeleteResponseHeadersPolicy",
      "cloudfront:TagResource",
      "cloudfront:UntagResource",
    ]
    resources = ["*"]
  }
}

# Pull requests: read-only, enough to run `tofu plan`.
data "aws_iam_policy_document" "plan" {
  statement {
    sid       = "ReadSiteBucket"
    actions   = ["s3:Get*", "s3:List*"]
    resources = [local.site_bucket_arn]
  }

  statement {
    sid       = "ListState"
    actions   = ["s3:ListBucket"]
    resources = [aws_s3_bucket.state.arn]
  }

  statement {
    sid       = "ReadSiteState"
    actions   = ["s3:GetObject"]
    resources = ["${aws_s3_bucket.state.arn}/site/*"]
  }

  statement {
    sid       = "ReadCloudFront"
    actions   = ["cloudfront:Get*", "cloudfront:List*"]
    resources = ["*"]
  }
}

resource "aws_iam_role_policy" "github" {
  for_each = {
    deploy = data.aws_iam_policy_document.deploy.json
    plan   = data.aws_iam_policy_document.plan.json
  }

  name   = each.key
  role   = aws_iam_role.github[each.key].id
  policy = each.value
}
