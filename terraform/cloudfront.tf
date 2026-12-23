# Origin Access Control for secure S3 access
    resource "aws_cloudfront_origin_access_control" "website" {
      name                              = "${var.domain_name}-oac"
      description                       = "OAC for ${var.domain_name}"
      origin_access_control_origin_type = "s3"
      signing_behavior                  = "always"
      signing_protocol                  = "sigv4"
    }
   # CloudFront Function to canonicalize legacy paths, /index.html, and trailing slashes
   resource "aws_cloudfront_function" "rewrite_index" {
     name    = "${replace(var.domain_name, ".", "-")}-rewrite-index"
     runtime = "cloudfront-js-2.0"
     comment = "Redirect legacy /companion and /games URLs; canonicalize trailing slashes; rewrite / to index.html"
     publish = true
     code    = <<-EOT
       function buildQueryString(qs) {
         if (!qs) return '';
         var keys = Object.keys(qs);
         if (keys.length === 0) return '';
         var pairs = [];
         for (var i = 0; i < keys.length; i++) {
           var k = keys[i];
           var entry = qs[k];
           if (entry.multiValue && entry.multiValue.length > 0) {
             for (var j = 0; j < entry.multiValue.length; j++) {
               var mv = entry.multiValue[j].value;
               pairs.push(mv !== '' ? k + '=' + mv : k);
             }
           } else if (entry.value !== undefined && entry.value !== '') {
             pairs.push(k + '=' + entry.value);
           } else {
             pairs.push(k);
           }
         }
         return '?' + pairs.join('&');
       }

       function redirect(location) {
         return {
           statusCode: 301,
           statusDescription: 'Moved Permanently',
           headers: { location: { value: location } }
         };
       }

       var DIR_SLUGS = { 'aol': 'arcade-of-life', 'vocal_parkour': 'vocal-parkour' };
       function normSlug(s) { return DIR_SLUGS[s] || s.toLowerCase(); }

       function handler(event) {
         var request = event.request;
         var uri = request.uri;
         var qs = buildQueryString(request.querystring);

         // 1. Legacy /companion/* -> /directory/ or /<slug>/
         if (uri === '/companion' || uri === '/companion/' || uri === '/companion/index.html') {
           return redirect('/directory/' + qs);
         }
         if (uri.indexOf('/companion/') === 0) {
           var compRest = uri.slice('/companion/'.length);
           var compSlash = compRest.indexOf('/');
           var slug = normSlug(compSlash === -1 ? compRest : compRest.slice(0, compSlash));
           var tail = compSlash === -1 ? '/' : compRest.slice(compSlash);
           if (tail === '/video.html' || tail === '/video' || tail === '/video/') {
             return redirect('/' + slug + '/video/');
           }
           if (tail.endsWith('/index.html')) tail = tail.slice(0, -'index.html'.length);
           return redirect('/' + slug + tail + qs);
         }

         // 2. Legacy /games/<dir>/* -> /<slug>/demos/* or /<slug>/play/*
         if (uri.indexOf('/games/') === 0) {
           var gRest = uri.slice('/games/'.length);
           var gSlash = gRest.indexOf('/');
           var gDir = gSlash === -1 ? gRest : gRest.slice(0, gSlash);
           var gTail = gSlash === -1 ? '/' : gRest.slice(gSlash);
           var gSlug = normSlug(gDir);
           if (gTail === '/demo' || gTail === '/demo/' || gTail === '/demo/index.html') {
             return redirect('/' + gSlug + '/demos/');
           }
           if (gTail.indexOf('/demo/series') === 0) {
             var dRest = gTail.slice('/demo/series'.length);
             if (!dRest || dRest === '/index.html') dRest = '/';
             else if (dRest.endsWith('/index.html')) dRest = dRest.slice(0, -'index.html'.length);
             else if (dRest.charAt(dRest.length - 1) !== '/' && dRest.slice(dRest.lastIndexOf('/') + 1).indexOf('.') === -1) dRest += '/';
             return redirect('/' + gSlug + '/demos' + dRest + qs);
           }
           if (gTail.indexOf('/demo/') === 0 && gTail.indexOf('/', '/demo/'.length) === -1) {
             return redirect('/' + gSlug + '/' + gTail.slice('/demo/'.length) + qs);
           }
           if (gTail.endsWith('/index.html')) gTail = gTail.slice(0, -'index.html'.length);
           return redirect('/' + gSlug + '/play' + gTail + qs);
         }

         // 3. Canonicalize explicit /index.html and extensionless paths
         if (uri === '/index.html') return redirect('/' + qs);
         if (uri.endsWith('/index.html')) return redirect(uri.slice(0, -'index.html'.length) + qs);

         if (uri.endsWith('/')) {
           request.uri += 'index.html';
           return request;
         }

         var lastSlash = uri.lastIndexOf('/');
         var lastSegment = uri.substring(lastSlash + 1);
         if (lastSegment.indexOf('.') === -1) {
           return redirect(uri + '/' + qs);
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
        allowed_methods            = ["GET", "HEAD", "OPTIONS"]
        cached_methods             = ["GET", "HEAD"]
        target_origin_id           = "s3-${aws_s3_bucket.website.id}"
        viewer_protocol_policy     = "redirect-to-https"
        compress                   = true
        cache_policy_id            = "658327ea-f89d-4fab-a63d-7e88639e58f6" # Managed-CachingOptimized (Brotli + Gzip)
        response_headers_policy_id = aws_cloudfront_response_headers_policy.security_headers.id
        function_association {
          event_type   = "viewer-request"
          function_arn = aws_cloudfront_function.rewrite_index.arn
        }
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