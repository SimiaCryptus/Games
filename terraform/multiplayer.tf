# =============================================================================
# Cognotik Multiplayer Server — Minimal AWS ASG + ALB Deployment
# =============================================================================

data "aws_vpc" "default" {
  default = true
}

data "aws_subnets" "default" {
  filter {
    name   = "vpc-id"
    values = [data.aws_vpc.default.id]
  }
}

# Latest Amazon Linux 2023 AMI (x86_64 for t3.nano; arm64 if using t4g.nano)
data "aws_ssm_parameter" "al2023_ami" {
  name = var.mp_arch == "arm64" ? "/aws/service/ami-amazon-linux-latest/al2023-ami-kernel-default-arm64" : "/aws/service/ami-amazon-linux-latest/al2023-ami-kernel-default-x86_64"
}

# CloudFront managed prefix list so the ALB only accepts traffic from CloudFront (optional strictness)
data "aws_ec2_managed_prefix_list" "cloudfront" {
  name = "com.amazonaws.global.cloudfront.origin-facing"
}

# -----------------------------------------------------------------------------
# Private S3 bucket for the compiled Rust binary (isolated from website s3-sync)
# -----------------------------------------------------------------------------
resource "aws_s3_bucket" "mp_artifacts" {
  bucket = "${replace(var.domain_name, ".", "-")}-mp-artifacts"
}

resource "aws_s3_bucket_public_access_block" "mp_artifacts" {
  bucket                  = aws_s3_bucket.mp_artifacts.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

resource "aws_s3_bucket_versioning" "mp_artifacts" {
  bucket = aws_s3_bucket.mp_artifacts.id
  versioning_configuration {
    status = "Enabled"
  }
}

# -----------------------------------------------------------------------------
# Secrets in SSM Parameter Store (/cognotik/mp/*)
# -----------------------------------------------------------------------------
resource "random_password" "mp_cluster_secret" {
  length  = 48
  special = false
}

resource "random_password" "mp_admin_token" {
  length  = 36
  special = false
}

resource "aws_ssm_parameter" "mp_cluster_secret" {
  name  = "/cognotik/mp/CLUSTER_SECRET"
  type  = "SecureString"
  value = random_password.mp_cluster_secret.result

  lifecycle {
    ignore_changes = [value]
  }
}

resource "aws_ssm_parameter" "mp_admin_token" {
  name  = "/cognotik/mp/ADMIN_TOKEN"
  type  = "SecureString"
  value = random_password.mp_admin_token.result

  lifecycle {
    ignore_changes = [value]
  }
}

resource "aws_ssm_parameter" "mp_google_client_id" {
  count = var.mp_google_client_id != "" ? 1 : 0
  name  = "/cognotik/mp/GOOGLE_CLIENT_ID"
  type  = "String"
  value = var.mp_google_client_id
}

resource "aws_ssm_parameter" "mp_google_client_secret" {
  count = var.mp_google_client_secret != "" ? 1 : 0
  name  = "/cognotik/mp/GOOGLE_CLIENT_SECRET"
  type  = "SecureString"
  value = var.mp_google_client_secret
}

resource "aws_ssm_parameter" "mp_github_client_id" {
  count = var.mp_github_client_id != "" ? 1 : 0
  name  = "/cognotik/mp/GITHUB_CLIENT_ID"
  type  = "String"
  value = var.mp_github_client_id
}

resource "aws_ssm_parameter" "mp_github_client_secret" {
  count = var.mp_github_client_secret != "" ? 1 : 0
  name  = "/cognotik/mp/GITHUB_CLIENT_SECRET"
  type  = "SecureString"
  value = var.mp_github_client_secret
}

resource "aws_ssm_parameter" "mp_admin_uids" {
  count = var.mp_admin_uids != "" ? 1 : 0
  name  = "/cognotik/mp/ADMIN_UIDS"
  type  = "String"
  value = var.mp_admin_uids
}

# -----------------------------------------------------------------------------
# IAM Role & Instance Profile for ASG Nodes
# -----------------------------------------------------------------------------
resource "aws_iam_role" "mp_node" {
  name = "cognotik-mp-node-role"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect    = "Allow"
      Principal = { Service = "ec2.amazonaws.com" }
      Action    = "sts:AssumeRole"
    }]
  })
}

resource "aws_iam_role_policy" "mp_node_access" {
  name = "cognotik-mp-node-access"
  role = aws_iam_role.mp_node.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect   = "Allow"
        Action   = ["s3:GetObject", "s3:ListBucket"]
        Resource = [aws_s3_bucket.mp_artifacts.arn, "${aws_s3_bucket.mp_artifacts.arn}/*"]
      },
      {
        Effect   = "Allow"
        Action   = ["ssm:GetParametersByPath", "ssm:GetParameter"]
        Resource = "arn:aws:ssm:${var.aws_region}:*:parameter/cognotik/mp/*"
      }
    ]
  })
}

resource "aws_iam_role_policy_attachment" "mp_ssm_core" {
  role       = aws_iam_role.mp_node.name
  policy_arn = "arn:aws:iam::aws:policy/AmazonSSMManagedInstanceCore"
}

resource "aws_iam_instance_profile" "mp_node" {
  name = "cognotik-mp-node-profile"
  role = aws_iam_role.mp_node.name
}

# -----------------------------------------------------------------------------
# Security Groups (ALB + EC2 with peer-to-peer VPC proxy rule)
# -----------------------------------------------------------------------------
resource "aws_security_group" "mp_alb" {
  name        = "cognotik-mp-alb-sg"
  description = "ALB security group for Cognotik multiplayer server"
  vpc_id      = data.aws_vpc.default.id

  ingress {
    description     = "HTTP from CloudFront"
    from_port       = 80
    to_port         = 80
    protocol        = "tcp"
    prefix_list_ids = [data.aws_ec2_managed_prefix_list.cloudfront.id]
  }

  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }
}

resource "aws_security_group" "mp_node" {
  name        = "cognotik-mp-node-sg"
  description = "EC2 ASG node security group for Cognotik multiplayer server"
  vpc_id      = data.aws_vpc.default.id

  ingress {
    description     = "HTTP/WS from ALB"
    from_port       = 8080
    to_port         = 8080
    protocol        = "tcp"
    security_groups = [aws_security_group.mp_alb.id]
  }

  ingress {
    description = "1-hop VPC peer proxy between ASG nodes"
    from_port   = 8080
    to_port     = 8080
    protocol    = "tcp"
    self        = true
  }

  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }
}

# -----------------------------------------------------------------------------
# Application Load Balancer & Target Group
# -----------------------------------------------------------------------------
resource "aws_lb" "mp" {
  name               = "cognotik-mp-alb"
  internal           = false
  load_balancer_type = "application"
  security_groups    = [aws_security_group.mp_alb.id]
  subnets            = data.aws_subnets.default.ids
  idle_timeout       = 300
}

resource "aws_lb_target_group" "mp" {
  name        = "cognotik-mp-tg"
  port        = 8080
  protocol    = "HTTP"
  vpc_id      = data.aws_vpc.default.id
  target_type = "instance"

  health_check {
    path                = "/healthz"
    protocol            = "HTTP"
    interval            = 30
    timeout             = 5
    healthy_threshold   = 2
    unhealthy_threshold = 3
    matcher             = "200"
  }

  deregistration_delay = 30
}

resource "aws_lb_listener" "mp_http" {
  load_balancer_arn = aws_lb.mp.arn
  port              = 80
  protocol          = "HTTP"

  default_action {
    type             = "forward"
    target_group_arn = aws_lb_target_group.mp.arn
  }
}

# -----------------------------------------------------------------------------
# Launch Template & Auto Scaling Group (Minimal Hardware: t3.nano / t4g.nano)
# -----------------------------------------------------------------------------
resource "aws_launch_template" "mp" {
  name_prefix   = "cognotik-mp-"
  image_id      = data.aws_ssm_parameter.al2023_ami.value
  instance_type = var.mp_instance_type

  iam_instance_profile {
    arn = aws_iam_instance_profile.mp_node.arn
  }

  vpc_security_group_ids = [aws_security_group.mp_node.id]

  metadata_options {
    http_endpoint               = "enabled"
    http_tokens                 = "required"
    http_put_response_hop_limit = 1
  }

  block_device_mappings {
    device_name = "/dev/xvda"
    ebs {
      volume_size           = 8
      volume_type           = "gp3"
      delete_on_termination = true
      encrypted             = true
    }
  }

  user_data = base64encode(<<-EOF
    #!/bin/bash
    set -euo pipefail

    mkdir -p /opt/cognotik-mp /etc/cognotik-mp

    # Fetch compiled Rust binary from private S3 artifacts bucket
    aws s3 cp "s3://${aws_s3_bucket.mp_artifacts.id}/cognotik-mp-server" /opt/cognotik-mp/cognotik-mp-server
    chmod 0755 /opt/cognotik-mp/cognotik-mp-server

    # Detect local VPC private IPv4 via IMDSv2
    IMDS_TOKEN=$(curl -sS -X PUT "http://169.254.169.254/latest/api/token" -H "X-aws-ec2-metadata-token-ttl-seconds: 60")
    PRIVATE_IP=$(curl -sS -H "X-aws-ec2-metadata-token: $IMDS_TOKEN" "http://169.254.169.254/latest/meta-data/local-ipv4")

    cat > /etc/cognotik-mp/env <<ENVEOF
    BIND_ADDR=0.0.0.0:8080
    ADVERTISE_IP=$PRIVATE_IP
    INTERNAL_PORT=8080
    PUBLIC_BASE_URL=https://${var.domain_name}
    COOKIE_DOMAIN=.${var.hosted_zone_name}
    COOKIE_SECURE=true
    ALLOWED_ORIGINS=https://${var.domain_name},https://aol.${var.hosted_zone_name},https://vp.${var.hosted_zone_name}
    DEV_AUTH_ENABLED=${var.mp_dev_auth_enabled ? "true" : "false"}
    REAPER_INTERVAL_SECS=900
    ROOM_IDLE_TTL_SECS=900
    ROOM_MAX_TTL_SECS=14400
    RUST_LOG=info
    ENVEOF

    # Append secrets from SSM Parameter Store (/cognotik/mp/*)
    aws ssm get-parameters-by-path \
      --region "${var.aws_region}" \
      --path "/cognotik/mp/" \
      --with-decryption \
      --query "Parameters[*].[Name,Value]" \
      --output text | while IFS=$'\t' read -r pname pval; do
        key=$(basename "$pname")
        printf '%s=%s\n' "$key" "$pval" >> /etc/cognotik-mp/env
      done

    chmod 0600 /etc/cognotik-mp/env

    cat > /etc/systemd/system/cognotik-mp.service <<'UNITEOF'
    [Unit]
    Description=Cognotik Multiplayer Server
    After=network-online.target
    Wants=network-online.target

    [Service]
    Type=simple
    EnvironmentFile=/etc/cognotik-mp/env
    ExecStart=/opt/cognotik-mp/cognotik-mp-server
    Restart=always
    RestartSec=2
    LimitNOFILE=65536
    NoNewPrivileges=true

    [Install]
    WantedBy=multi-user.target
    UNITEOF

    systemctl daemon-reload
    systemctl enable --now cognotik-mp.service
  EOF
  )

  tag_specifications {
    resource_type = "instance"
    tags = {
      Name = "cognotik-mp-node"
    }
  }
}

resource "aws_autoscaling_group" "mp" {
  name                      = "cognotik-mp-asg"
  min_size                  = var.mp_asg_min
  max_size                  = var.mp_asg_max
  desired_capacity          = var.mp_asg_desired
  vpc_zone_identifier       = data.aws_subnets.default.ids
  target_group_arns         = [aws_lb_target_group.mp.arn]
  health_check_type         = "ELB"
  health_check_grace_period = 120

  launch_template {
    id      = aws_launch_template.mp.id
    version = "$Latest"
  }

  instance_refresh {
    strategy = "Rolling"
    preferences {
      min_healthy_percentage = 50
    }
  }

  tag {
    key                 = "Name"
    value               = "cognotik-mp-node"
    propagate_at_launch = true
  }
}
