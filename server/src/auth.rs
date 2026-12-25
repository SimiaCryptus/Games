use std::sync::Arc;
use std::sync::atomic::Ordering;

use axum::Json;
use axum::extract::{Path, Query, State};
use axum::http::header::{AUTHORIZATION, COOKIE, SET_COOKIE};
use axum::http::{HeaderMap, HeaderValue, StatusCode};
use axum::response::{IntoResponse, Redirect, Response};
use serde::{Deserialize, Serialize};

use crate::crypto::{ct_eq, derive_uid, random_code, sign_token, verify_token};
use crate::state::{AppState, now_unix_secs};

pub const SESSION_COOKIE: &str = "cognotik_mp_session";
const OAUTH_STATE_COOKIE: &str = "cognotik_mp_oauth_state";
const SESSION_TTL_SECS: u64 = 7 * 24 * 3600;
const OAUTH_STATE_TTL_SECS: u64 = 600;

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct SessionClaims {
    pub uid: String,
    pub name: String,
    pub exp: u64,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
struct OAuthStateClaims {
    nonce: String,
    provider: String,
    return_to: String,
    exp: u64,
}

#[derive(Deserialize)]
pub struct LoginQuery {
    #[serde(rename = "returnTo")]
    pub return_to: Option<String>,
    /// Used only when `DEV_AUTH_ENABLED=true` and `provider == "dev"`.
    pub name: Option<String>,
}

#[derive(Deserialize)]
pub struct CallbackQuery {
    pub code: Option<String>,
    pub state: Option<String>,
    pub error: Option<String>,
}

/// Extract a specific cookie value from request headers.
pub fn get_cookie(headers: &HeaderMap, name: &str) -> Option<String> {
    for val in headers.get_all(COOKIE) {
        if let Ok(s) = val.to_str() {
            for part in s.split(';') {
                let part = part.trim();
                if let Some((k, v)) = part.split_once('=') {
                    if k.trim() == name {
                        return Some(v.trim().to_string());
                    }
                }
            }
        }
    }
    None
}

/// Verify the signed session cookie from request headers.
pub fn extract_session(state: &AppState, headers: &HeaderMap) -> Option<SessionClaims> {
    let raw = get_cookie(headers, SESSION_COOKIE)?;
    let claims: SessionClaims = verify_token(&raw, &state.config.cluster_secret)?;
    if claims.exp <= now_unix_secs() {
        return None;
    }
    Some(claims)
}

/// Verify request Origin header against configured allowlist (CSWSH protection).
/// Requests without an Origin header (e.g. non-browser CLI/health checks) are rejected for WS.
pub fn verify_ws_origin(state: &AppState, headers: &HeaderMap) -> bool {
    if state.config.dev_auth_enabled {
        return true;
    }
    let Some(origin) = headers.get("origin").and_then(|v| v.to_str().ok()) else {
        return false;
    };
    let normalized = origin.trim().trim_end_matches('/');
    state.config.allowed_origins.contains(normalized)
}

/// Check if the request is authorized for admin endpoints (either OAuth cookie in `ADMIN_UIDS`
/// or `Authorization: Bearer <ADMIN_TOKEN>`).
pub fn is_admin(state: &AppState, headers: &HeaderMap) -> bool {
    if let Some(ref expected) = state.config.admin_token {
        if let Some(auth) = headers.get(AUTHORIZATION).and_then(|v| v.to_str().ok()) {
            if let Some(bearer) = auth.strip_prefix("Bearer ") {
                if ct_eq(bearer.trim(), expected) {
                    return true;
                }
            }
        }
    }
    if let Some(session) = extract_session(state, headers) {
        if state.config.admin_uids.contains(&session.uid) {
            return true;
        }
    }
    false
}

/// Build a Set-Cookie header value.
fn format_cookie(state: &AppState, name: &str, value: &str, max_age: i64) -> String {
    let mut parts = vec![
        format!("{name}={value}"),
        "Path=/".to_string(),
        format!("Max-Age={max_age}"),
        "HttpOnly".to_string(),
        "SameSite=Lax".to_string(),
    ];
    if state.config.cookie_secure {
        parts.push("Secure".to_string());
    }
    if let Some(ref domain) = state.config.cookie_domain {
        parts.push(format!("Domain={domain}"));
    }
    parts.join("; ")
}

/// Sanitize redirect URL to prevent open redirects: only allow relative paths or allowed origins.
fn sanitize_return_to(state: &AppState, raw: Option<&str>) -> String {
    let Some(r) = raw else {
        return "/".to_string();
    };
    let trimmed = r.trim();
    if trimmed.starts_with('/') && !trimmed.starts_with("//") {
        return trimmed.to_string();
    }
    for origin in &state.config.allowed_origins {
        if trimmed == origin || trimmed.starts_with(&format!("{origin}/")) {
            return trimmed.to_string();
        }
    }
    "/".to_string()
}

pub fn sanitize_display_name(raw: &str) -> String {
    let cleaned: String = raw
        .chars()
        .filter(|c| c.is_alphanumeric() || *c == ' ' || *c == '-' || *c == '_')
        .take(20)
        .collect();
    let trimmed = cleaned.trim();
    if trimmed.is_empty() {
        "Player".to_string()
    } else {
        trimmed.to_string()
    }
}

pub fn make_session_cookie(
    state: &AppState,
    uid: String,
    name: String,
) -> Result<String, StatusCode> {
    let claims = SessionClaims {
        uid,
        name: sanitize_display_name(&name),
        exp: now_unix_secs() + SESSION_TTL_SECS,
    };
    let tok = sign_token(&claims, &state.config.cluster_secret)
        .map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;
    Ok(format_cookie(
        state,
        SESSION_COOKIE,
        &tok,
        SESSION_TTL_SECS as i64,
    ))
}

/// `GET /api/mp/auth/login/:provider`
pub async fn login_handler(
    State(state): State<Arc<AppState>>,
    Path(provider): Path<String>,
    Query(query): Query<LoginQuery>,
) -> Response {
    let return_to = sanitize_return_to(&state, query.return_to.as_deref());

    // Local development / Playwright E2E shortcut when DEV_AUTH_ENABLED=true
    if provider == "dev" && state.config.dev_auth_enabled {
        let name = query
            .name
            .unwrap_or_else(|| format!("Dev-{}", random_code(4)));
        let uid = derive_uid("dev", &name, &state.config.cluster_secret);
        let Ok(cookie) = make_session_cookie(&state, uid, name) else {
            return StatusCode::INTERNAL_SERVER_ERROR.into_response();
        };
        state
            .metrics
            .total_oauth_logins
            .fetch_add(1, Ordering::Relaxed);
        let mut resp = Redirect::to(&return_to).into_response();
        if let Ok(hv) = HeaderValue::from_str(&cookie) {
            resp.headers_mut().append(SET_COOKIE, hv);
        }
        return resp;
    }

    let nonce = random_code(24);
    let state_claims = OAuthStateClaims {
        nonce: nonce.clone(),
        provider: provider.clone(),
        return_to,
        exp: now_unix_secs() + OAUTH_STATE_TTL_SECS,
    };
    let Ok(signed_state) = sign_token(&state_claims, &state.config.cluster_secret) else {
        return StatusCode::INTERNAL_SERVER_ERROR.into_response();
    };

    let auth_url = match provider.as_str() {
        "google" => {
            let Some(ref cfg) = state.config.google_oauth else {
                return (StatusCode::NOT_IMPLEMENTED, "Google OAuth not configured")
                    .into_response();
            };
            format!(
                "https://accounts.google.com/o/oauth2/v2/auth?client_id={}&redirect_uri={}&response_type=code&scope=openid%20profile&state={}",
                urlencoded(&cfg.client_id),
                urlencoded(&cfg.redirect_uri),
                urlencoded(&nonce),
            )
        }
        "github" => {
            let Some(ref cfg) = state.config.github_oauth else {
                return (StatusCode::NOT_IMPLEMENTED, "GitHub OAuth not configured")
                    .into_response();
            };
            format!(
                "https://github.com/login/oauth/authorize?client_id={}&redirect_uri={}&scope=read:user&state={}",
                urlencoded(&cfg.client_id),
                urlencoded(&cfg.redirect_uri),
                urlencoded(&nonce),
            )
        }
        _ => return (StatusCode::BAD_REQUEST, "Unsupported OAuth provider").into_response(),
    };

    let state_cookie = format_cookie(
        &state,
        OAUTH_STATE_COOKIE,
        &signed_state,
        OAUTH_STATE_TTL_SECS as i64,
    );
    let mut resp = Redirect::to(&auth_url).into_response();
    if let Ok(hv) = HeaderValue::from_str(&state_cookie) {
        resp.headers_mut().append(SET_COOKIE, hv);
    }
    resp
}

/// `GET /api/mp/auth/callback/:provider`
pub async fn callback_handler(
    State(state): State<Arc<AppState>>,
    Path(provider): Path<String>,
    Query(query): Query<CallbackQuery>,
    headers: HeaderMap,
) -> Response {
    if let Some(err) = query.error {
        return (StatusCode::BAD_REQUEST, format!("OAuth error: {err}")).into_response();
    }
    let (Some(code), Some(returned_nonce)) = (query.code, query.state) else {
        return (StatusCode::BAD_REQUEST, "Missing OAuth code or state").into_response();
    };

    let Some(raw_state_cookie) = get_cookie(&headers, OAUTH_STATE_COOKIE) else {
        return (StatusCode::BAD_REQUEST, "Missing OAuth state cookie").into_response();
    };
    let Some(state_claims) =
        verify_token::<OAuthStateClaims>(&raw_state_cookie, &state.config.cluster_secret)
    else {
        return (StatusCode::BAD_REQUEST, "Invalid OAuth state cookie").into_response();
    };
    if state_claims.exp <= now_unix_secs()
        || state_claims.provider != provider
        || !ct_eq(&state_claims.nonce, &returned_nonce)
    {
        return (StatusCode::BAD_REQUEST, "OAuth state mismatch or expired").into_response();
    }

    let identity = match provider.as_str() {
        "google" => exchange_google(&state, &code).await,
        "github" => exchange_github(&state, &code).await,
        _ => Err((StatusCode::BAD_REQUEST, "Unsupported provider".to_string())),
    };

    let (sub, display_name) = match identity {
        Ok(id) => id,
        Err((status, msg)) => {
            tracing::warn!("OAuth callback failed for {provider}: {msg}");
            return (status, msg).into_response();
        }
    };

    let uid = derive_uid(&provider, &sub, &state.config.cluster_secret);
    let Ok(session_cookie) = make_session_cookie(&state, uid, display_name) else {
        return StatusCode::INTERNAL_SERVER_ERROR.into_response();
    };
    let clear_state = format_cookie(&state, OAUTH_STATE_COOKIE, "", 0);

    state
        .metrics
        .total_oauth_logins
        .fetch_add(1, Ordering::Relaxed);

    let mut resp = Redirect::to(&state_claims.return_to).into_response();
    if let Ok(hv) = HeaderValue::from_str(&session_cookie) {
        resp.headers_mut().append(SET_COOKIE, hv);
    }
    if let Ok(hv) = HeaderValue::from_str(&clear_state) {
        resp.headers_mut().append(SET_COOKIE, hv);
    }
    resp
}

/// `GET /api/mp/auth/me`
pub async fn me_handler(State(state): State<Arc<AppState>>, headers: HeaderMap) -> Response {
    match extract_session(&state, &headers) {
        Some(session) => {
            let admin = state.config.admin_uids.contains(&session.uid);
            Json(serde_json::json!({
                "uid": session.uid,
                "name": session.name,
                "admin": admin,
            }))
            .into_response()
        }
        None => StatusCode::UNAUTHORIZED.into_response(),
    }
}

/// `POST /api/mp/auth/logout`
pub async fn logout_handler(State(state): State<Arc<AppState>>) -> Response {
    let clear = format_cookie(&state, SESSION_COOKIE, "", 0);
    let mut resp = StatusCode::NO_CONTENT.into_response();
    if let Ok(hv) = HeaderValue::from_str(&clear) {
        resp.headers_mut().append(SET_COOKIE, hv);
    }
    resp
}

async fn exchange_google(
    state: &AppState,
    code: &str,
) -> Result<(String, String), (StatusCode, String)> {
    let cfg = state.config.google_oauth.as_ref().ok_or((
        StatusCode::NOT_IMPLEMENTED,
        "Google OAuth not configured".into(),
    ))?;

    #[derive(Deserialize)]
    struct TokenResp {
        access_token: String,
    }
    #[derive(Deserialize)]
    struct UserInfo {
        sub: String,
        given_name: Option<String>,
        name: Option<String>,
    }

    let token: TokenResp = state
        .http
        .post("https://oauth2.googleapis.com/token")
        .form(&[
            ("code", code),
            ("client_id", cfg.client_id.as_str()),
            ("client_secret", cfg.client_secret.as_str()),
            ("redirect_uri", cfg.redirect_uri.as_str()),
            ("grant_type", "authorization_code"),
        ])
        .send()
        .await
        .map_err(|e| {
            (
                StatusCode::BAD_GATEWAY,
                format!("Google token request failed: {e}"),
            )
        })?
        .error_for_status()
        .map_err(|e| {
            (
                StatusCode::BAD_GATEWAY,
                format!("Google token status error: {e}"),
            )
        })?
        .json()
        .await
        .map_err(|e| {
            (
                StatusCode::BAD_GATEWAY,
                format!("Google token parse error: {e}"),
            )
        })?;

    let info: UserInfo = state
        .http
        .get("https://openidconnect.googleapis.com/v1/userinfo")
        .bearer_auth(&token.access_token)
        .send()
        .await
        .map_err(|e| {
            (
                StatusCode::BAD_GATEWAY,
                format!("Google userinfo failed: {e}"),
            )
        })?
        .error_for_status()
        .map_err(|e| {
            (
                StatusCode::BAD_GATEWAY,
                format!("Google userinfo status: {e}"),
            )
        })?
        .json()
        .await
        .map_err(|e| {
            (
                StatusCode::BAD_GATEWAY,
                format!("Google userinfo parse: {e}"),
            )
        })?;

    let name = info
        .given_name
        .or(info.name)
        .unwrap_or_else(|| "Player".into());
    Ok((info.sub, name))
}

async fn exchange_github(
    state: &AppState,
    code: &str,
) -> Result<(String, String), (StatusCode, String)> {
    let cfg = state.config.github_oauth.as_ref().ok_or((
        StatusCode::NOT_IMPLEMENTED,
        "GitHub OAuth not configured".into(),
    ))?;

    #[derive(Deserialize)]
    struct TokenResp {
        access_token: String,
    }
    #[derive(Deserialize)]
    struct UserInfo {
        id: u64,
        login: String,
    }

    let token: TokenResp = state
        .http
        .post("https://github.com/login/oauth/access_token")
        .header("Accept", "application/json")
        .form(&[
            ("code", code),
            ("client_id", cfg.client_id.as_str()),
            ("client_secret", cfg.client_secret.as_str()),
            ("redirect_uri", cfg.redirect_uri.as_str()),
        ])
        .send()
        .await
        .map_err(|e| {
            (
                StatusCode::BAD_GATEWAY,
                format!("GitHub token request failed: {e}"),
            )
        })?
        .error_for_status()
        .map_err(|e| {
            (
                StatusCode::BAD_GATEWAY,
                format!("GitHub token status error: {e}"),
            )
        })?
        .json()
        .await
        .map_err(|e| {
            (
                StatusCode::BAD_GATEWAY,
                format!("GitHub token parse error: {e}"),
            )
        })?;

    let info: UserInfo = state
        .http
        .get("https://api.github.com/user")
        .bearer_auth(&token.access_token)
        .header("Accept", "application/vnd.github+json")
        .send()
        .await
        .map_err(|e| {
            (
                StatusCode::BAD_GATEWAY,
                format!("GitHub user request failed: {e}"),
            )
        })?
        .error_for_status()
        .map_err(|e| {
            (
                StatusCode::BAD_GATEWAY,
                format!("GitHub user status error: {e}"),
            )
        })?
        .json()
        .await
        .map_err(|e| {
            (
                StatusCode::BAD_GATEWAY,
                format!("GitHub user parse error: {e}"),
            )
        })?;

    Ok((info.id.to_string(), info.login))
}

fn urlencoded(s: &str) -> String {
    let mut out = String::with_capacity(s.len());
    for b in s.bytes() {
        match b {
            b'A'..=b'Z' | b'a'..=b'z' | b'0'..=b'9' | b'-' | b'_' | b'.' | b'~' => {
                out.push(b as char);
            }
            _ => {
                use std::fmt::Write;
                let _ = write!(&mut out, "%{b:02X}");
            }
        }
    }
    out
}
