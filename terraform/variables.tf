variable "domain_name" {
      description = "The full domain name for the website"
      type        = string
      default     = "games.cognotik.com"
    }

    variable "hosted_zone_id" {
      description = "Route53 hosted zone ID"
      type        = string
      default     = "Z07503642SI78TKFLN23D"
    }

    variable "hosted_zone_name" {
      description = "Route53 hosted zone name"
      type        = string
      default     = "cognotik.com"
    }

    variable "aws_region" {
      description = "Primary AWS region for resources"
      type        = string
      default     = "us-east-1"
    }

    variable "mp_instance_type" {
      description = "EC2 instance type for multiplayer ASG nodes (minimal hardware)"
      type        = string
      default     = "t3.nano"
    }

    variable "mp_arch" {
      description = "CPU architecture for multiplayer AMI (x86_64 for t3.nano, arm64 for t4g.nano)"
      type        = string
      default     = "x86_64"
    }

    variable "mp_asg_min" {
      description = "Minimum ASG instance count"
      type        = number
      default     = 1
    }

    variable "mp_asg_max" {
      description = "Maximum ASG instance count"
      type        = number
      default     = 2
    }

    variable "mp_asg_desired" {
      description = "Desired ASG instance count"
      type        = number
      default     = 1
    }

    variable "mp_dev_auth_enabled" {
      description = "Enable /api/mp/auth/login/dev (set true only for testing without OAuth creds)"
      type        = bool
      default     = false
    }

    variable "mp_google_client_id" {
      description = "Optional Google OAuth2 client ID"
      type        = string
      default     = ""
    }

    variable "mp_google_client_secret" {
      description = "Optional Google OAuth2 client secret"
      type        = string
      sensitive   = true
      default     = ""
    }

    variable "mp_github_client_id" {
      description = "Optional GitHub OAuth2 client ID"
      type        = string
      default     = ""
    }

    variable "mp_github_client_secret" {
      description = "Optional GitHub OAuth2 client secret"
      type        = string
      sensitive   = true
      default     = ""
    }

    variable "mp_admin_uids" {
      description = "Optional comma-separated admin UIDs for /api/mp/admin"
      type        = string
      default     = ""
    }