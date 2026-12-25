use std::sync::Arc;
use std::sync::atomic::Ordering;
use std::time::{Duration, Instant};

use axum::Json;
use axum::extract::{Path, Query, State};
use axum::http::{HeaderMap, Method, StatusCode};
use axum::response::{Html, IntoResponse, Response};
use serde::Deserialize;

use crate::auth::is_admin;
use crate::crypto::decode_ip_tag;
use crate::proxy::proxy_http;
use crate::state::{AppState, BroadcastFrame};

const ADMIN_HTML: &str = include_str!("admin.html");

#[derive(Deserialize, Default)]
pub struct NodeQuery {
    pub node: Option<String>,
}

#[derive(Deserialize)]
pub struct BanRequest {
    #[serde(rename = "ttlSecs", default = "default_ban_ttl")]
    pub ttl_secs: u64,
}

fn default_ban_ttl() -> u64 {
    86_400
}

#[derive(Deserialize)]
pub struct DrainRequest {
    pub draining: bool,
}

/// If `?node=<serverTag>` points to a peer node, forward the admin HTTP request over the VPC.
async fn maybe_proxy_admin(
    state: &AppState,
    query: &NodeQuery,
    method: Method,
    path: &str,
    headers: &HeaderMap,
    body: Option<Vec<u8>>,
) -> Option<Response> {
    let tag = query
        .node
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty())?;
    if tag == state.node_tag {
        return None;
    }
    let Some(peer_ip) = decode_ip_tag(tag, &state.config.cluster_secret) else {
        return Some((StatusCode::NOT_FOUND, "Unknown node tag").into_response());
    };
    Some(proxy_http(state, peer_ip, method, path, headers, body).await)
}

/// `GET /api/mp/admin`
pub async fn dashboard_handler(State(state): State<Arc<AppState>>, headers: HeaderMap) -> Response {
    if !is_admin(&state, &headers) {
        return (StatusCode::FORBIDDEN, "Admin access required").into_response();
    }
    Html(ADMIN_HTML).into_response()
}

/// `GET /api/mp/admin/stats`
pub async fn stats_handler(
    State(state): State<Arc<AppState>>,
    Query(query): Query<NodeQuery>,
    headers: HeaderMap,
) -> Response {
    if !is_admin(&state, &headers) {
        return StatusCode::FORBIDDEN.into_response();
    }
    if let Some(resp) = maybe_proxy_admin(
        &state,
        &query,
        Method::GET,
        "/api/mp/admin/stats",
        &headers,
        None,
    )
    .await
    {
        return resp;
    }

    Json(serde_json::json!({
        "nodeTag": state.node_tag,
        "draining": state.is_draining(),
        "uptimeSecs": state.started_at.elapsed().as_secs(),
        "rssMb": read_rss_mb(),
        "activeRooms": state.rooms.len(),
        "activeSockets": state.metrics.active_sockets.load(Ordering::Relaxed),
        "totalRoomsCreated": state.metrics.total_rooms_created.load(Ordering::Relaxed),
        "totalEvents": state.metrics.total_events.load(Ordering::Relaxed),
        "totalOAuthLogins": state.metrics.total_oauth_logins.load(Ordering::Relaxed),
        "totalRateLimited": state.metrics.total_rate_limited.load(Ordering::Relaxed),
        "totalProxied": state.metrics.total_proxied.load(Ordering::Relaxed),
        "activeBans": state.banned_uids.len(),
    }))
    .into_response()
}

/// `GET /api/mp/admin/rooms`
pub async fn list_rooms_handler(
    State(state): State<Arc<AppState>>,
    Query(query): Query<NodeQuery>,
    headers: HeaderMap,
) -> Response {
    if !is_admin(&state, &headers) {
        return StatusCode::FORBIDDEN.into_response();
    }
    if let Some(resp) = maybe_proxy_admin(
        &state,
        &query,
        Method::GET,
        "/api/mp/admin/rooms",
        &headers,
        None,
    )
    .await
    {
        return resp;
    }

    let now = Instant::now();
    let rooms_snapshot: Vec<_> = state.rooms.iter().map(|e| e.value().clone()).collect();
    let mut list = Vec::with_capacity(rooms_snapshot.len());

    for room in rooms_snapshot {
        let inner = room.inner.lock().await;
        let connected = inner.players.iter().filter(|p| p.connected).count();
        list.push(serde_json::json!({
            "roomId": room.id,
            "gameId": room.game_id,
            "mode": room.mode,
            "hostId": room.host_id,
            "connectedPlayers": connected,
            "totalPlayers": inner.players.len(),
            "maxPlayers": room.max_players,
            "seq": inner.seq,
            "idleSecs": now.duration_since(inner.last_activity).as_secs(),
            "ageSecs": now.duration_since(room.created_at).as_secs(),
        }));
    }

    Json(list).into_response()
}

/// `DELETE /api/mp/admin/rooms/:roomId`
pub async fn close_room_handler(
    State(state): State<Arc<AppState>>,
    Path(room_id): Path<String>,
    Query(query): Query<NodeQuery>,
    headers: HeaderMap,
) -> Response {
    if !is_admin(&state, &headers) {
        return StatusCode::FORBIDDEN.into_response();
    }
    if let Some(resp) = maybe_proxy_admin(
        &state,
        &query,
        Method::DELETE,
        &format!("/api/mp/admin/rooms/{room_id}"),
        &headers,
        None,
    )
    .await
    {
        return resp;
    }

    let Some(room) = state.remove_room(&room_id) else {
        return StatusCode::NOT_FOUND.into_response();
    };

    let mut inner = room.inner.lock().await;
    inner.closed = true;
    let _ = room.tx.send(BroadcastFrame {
        target_uid: None,
        json: Arc::new(
            serde_json::json!({
                "type": "sys:room_closed",
                "payload": { "reason": "admin_closed" }
            })
            .to_string(),
        ),
        close_room: true,
    });

    StatusCode::NO_CONTENT.into_response()
}

/// `GET /api/mp/admin/bans`
pub async fn list_bans_handler(
    State(state): State<Arc<AppState>>,
    Query(query): Query<NodeQuery>,
    headers: HeaderMap,
) -> Response {
    if !is_admin(&state, &headers) {
        return StatusCode::FORBIDDEN.into_response();
    }
    if let Some(resp) = maybe_proxy_admin(
        &state,
        &query,
        Method::GET,
        "/api/mp/admin/bans",
        &headers,
        None,
    )
    .await
    {
        return resp;
    }

    let now = Instant::now();
    let bans: Vec<_> = state
        .banned_uids
        .iter()
        .filter(|e| *e.value() > now)
        .map(|e| {
            serde_json::json!({
                "uid": e.key(),
                "remainingSecs": e.value().duration_since(now).as_secs(),
            })
        })
        .collect();

    Json(bans).into_response()
}

/// `POST /api/mp/admin/bans/:uid`
pub async fn ban_user_handler(
    State(state): State<Arc<AppState>>,
    Path(uid): Path<String>,
    Query(query): Query<NodeQuery>,
    headers: HeaderMap,
    body: Option<Json<BanRequest>>,
) -> Response {
    if !is_admin(&state, &headers) {
        return StatusCode::FORBIDDEN.into_response();
    }
    let ttl_secs = body
        .map(|b| b.ttl_secs)
        .unwrap_or_else(default_ban_ttl)
        .clamp(60, 30 * 86_400);
    if let Some(resp) = maybe_proxy_admin(
        &state,
        &query,
        Method::POST,
        &format!("/api/mp/admin/bans/{uid}"),
        &headers,
        Some(
            serde_json::json!({ "ttlSecs": ttl_secs })
                .to_string()
                .into_bytes(),
        ),
    )
    .await
    {
        return resp;
    }

    let expires = Instant::now() + Duration::from_secs(ttl_secs);
    state.banned_uids.insert(uid.clone(), expires);

    // Kick any currently open sockets for this uid across all local rooms
    let kick_frame = BroadcastFrame {
        target_uid: Some(uid.clone()),
        json: Arc::new(
            serde_json::json!({
                "type": "sys:error",
                "payload": { "code": "banned" }
            })
            .to_string(),
        ),
        close_room: true,
    };
    for entry in state.rooms.iter() {
        let _ = entry.value().tx.send(kick_frame.clone());
    }

    Json(serde_json::json!({ "uid": uid, "ttlSecs": ttl_secs })).into_response()
}

/// `DELETE /api/mp/admin/bans/:uid`
pub async fn unban_user_handler(
    State(state): State<Arc<AppState>>,
    Path(uid): Path<String>,
    Query(query): Query<NodeQuery>,
    headers: HeaderMap,
) -> Response {
    if !is_admin(&state, &headers) {
        return StatusCode::FORBIDDEN.into_response();
    }
    if let Some(resp) = maybe_proxy_admin(
        &state,
        &query,
        Method::DELETE,
        &format!("/api/mp/admin/bans/{uid}"),
        &headers,
        None,
    )
    .await
    {
        return resp;
    }

    state.banned_uids.remove(&uid);
    StatusCode::NO_CONTENT.into_response()
}

/// `POST /api/mp/admin/drain`
pub async fn drain_handler(
    State(state): State<Arc<AppState>>,
    Query(query): Query<NodeQuery>,
    headers: HeaderMap,
    Json(req): Json<DrainRequest>,
) -> Response {
    if !is_admin(&state, &headers) {
        return StatusCode::FORBIDDEN.into_response();
    }
    if let Some(resp) = maybe_proxy_admin(
        &state,
        &query,
        Method::POST,
        "/api/mp/admin/drain",
        &headers,
        Some(
            serde_json::json!({ "draining": req.draining })
                .to_string()
                .into_bytes(),
        ),
    )
    .await
    {
        return resp;
    }

    state.draining.store(req.draining, Ordering::Relaxed);
    tracing::info!("Node {} draining={}", state.node_tag, req.draining);
    Json(serde_json::json!({
        "nodeTag": state.node_tag,
        "draining": req.draining,
    }))
    .into_response()
}

/// Read resident set size (MB) from Linux `/proc/self/statm` if available.
fn read_rss_mb() -> Option<f64> {
    let raw = std::fs::read_to_string("/proc/self/statm").ok()?;
    let pages: u64 = raw.split_whitespace().nth(1)?.parse().ok()?;
    // 4 KiB standard page size on x86_64/arm64 Linux
    Some((pages as f64 * 4096.0) / (1024.0 * 1024.0))
}
