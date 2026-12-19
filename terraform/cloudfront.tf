# Origin Access Control for secure S3 access
    resource "aws_cloudfront_origin_access_control" "website" {
      name                              = "${var.domain_name}-oac"
      description                       = "OAC for ${var.domain_name}"
      origin_access_control_origin_type = "s3"
      signing_behavior                  = "always"
      signing_protocol                  = "sigv4"
    }
   # CloudFront Function to rewrite subdirectory requests to index.html
   resource "aws_cloudfront_function" "rewrite_index" {
     name    = "${replace(var.domain_name, ".", "-")}-rewrite-index"
     runtime = "cloudfront-js-2.0"
     comment = "Append index.html to directory requests"
     publish = true
     code    = <<-EOT
       function handler(event) {
         var request = event.request;
         var uri = request.uri;
         // If the URI ends with a slash, append index.html
         if (uri.endsWith('/')) {
           request.uri += 'index.html';
         }
         // If the URI has no file extension, treat it as a directory
         else if (!uri.includes('.')) {
           request.uri += '/index.html';
         }
         return request;
       }
     EOT
   }


    resource "aws_cloudfront_distribution" "website" {
      enabled             = true
      is_ipv6_enabled     = true
      default_root_object = "index.html"
      aliases             = [var.domain_name]
      comment             = "Distribution for ${var.domain_name}"
      price_class         = "PriceClass_100"

      origin {
        domain_name              = aws_s3_bucket.website.bucket_regional_domain_name
        origin_id                = "s3-${aws_s3_bucket.website.id}"
        origin_access_control_id = aws_cloudfront_origin_access_control.website.id
      }

      origin {
        domain_name = aws_lb.mp.dns_name
        origin_id   = "alb-mp"

        custom_origin_config {
          http_port              = 80
          https_port             = 443
          origin_protocol_policy = "http-only"
          origin_ssl_protocols   = ["TLSv1.2"]
          origin_read_timeout    = 60
        }
      }

      # Route multiplayer REST API to ALB (no caching, all cookies/headers/query forwarded)
      ordered_cache_behavior {
        path_pattern             = "/api/mp/*"
        allowed_methods          = ["DELETE", "GET", "HEAD", "OPTIONS", "PATCH", "POST", "PUT"]
        cached_methods           = ["GET", "HEAD"]
        target_origin_id         = "alb-mp"
        viewer_protocol_policy   = "redirect-to-https"
        compress                 = true
        cache_policy_id          = "4135ea2d-6df8-44a3-9df3-4b5a84be39ad" # Managed-CachingDisabled
        origin_request_policy_id = "216adef6-5c7f-47e4-b989-5492eafa07d3" # Managed-AllViewer
      }

      # Route multiplayer WebSockets to ALB
      ordered_cache_behavior {
        path_pattern             = "/ws/mp/*"
        allowed_methods          = ["DELETE", "GET", "HEAD", "OPTIONS", "PATCH", "POST", "PUT"]
        cached_methods           = ["GET", "HEAD"]
        target_origin_id         = "alb-mp"
        viewer_protocol_policy   = "redirect-to-https"
        compress                 = false
        cache_policy_id          = "4135ea2d-6df8-44a3-9df3-4b5a84be39ad" # Managed-CachingDisabled
        origin_request_policy_id = "216adef6-5c7f-47e4-b989-5492eafa07d3" # Managed-AllViewer
      }

      default_cache_behavior {
        allowed_methods        = ["GET", "HEAD", "OPTIONS"]
        cached_methods         = ["GET", "HEAD"]
        target_origin_id       = "s3-${aws_s3_bucket.website.id}"
        viewer_protocol_policy = "redirect-to-https"
        compress               = true
    response_headers_policy_id = aws_cloudfront_response_headers_policy.security_headers.id
       function_association {
         event_type   = "viewer-request"
         function_arn = aws_cloudfront_function.rewrite_index.arn
       }


        forwarded_values {
          query_string = false
          cookies {
            forward = "none"
          }
        }

        min_ttl     = 0
        default_ttl = 3600
        max_ttl     = 86400
      }

      custom_error_response {
        error_code            = 404
        response_code         = 404
        response_page_path    = "/error.html"
        error_caching_min_ttl = 300
      }
     custom_error_response {
       error_code            = 403
       response_code         = 404
       response_page_path    = "/error.html"
       error_caching_min_ttl = 300
     }


      restrictions {
        geo_restriction {
          restriction_type = "none"
        }
      }

      viewer_certificate {
        acm_certificate_arn      = aws_acm_certificate_validation.website.certificate_arn
        ssl_support_method       = "sni-only"
        minimum_protocol_version = "TLSv1.2_2021"
      }
    }