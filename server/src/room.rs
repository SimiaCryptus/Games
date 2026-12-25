use std::collections::{HashSet, VecDeque};
use std::sync::Arc;
use std::sync::atomic::Ordering;
use std::time::{Duration, Instant};

use axum::Json;
use axum::extract::ws::{Message, WebSocket, WebSocketUpgrade};
use axum::extract::{Path, Query, State};
use axum::http::{HeaderMap, StatusCode};
use axum::response::{IntoResponse, Response};
use futures_util::{SinkExt, StreamExt};
use serde::{Deserialize, Serialize};
use tokio::sync::{Mutex, broadcast};

use crate::auth::{SessionClaims, extract_session, sanitize_display_name, verify_ws_origin};
use crate::crypto::{decode_ip_tag, derive_uid, random_code};
use crate::proxy::{proxy_http_get, proxy_websocket};
use crate::state::{AppState, BroadcastFrame, PlayerInfo, Room, RoomInner, now_unix_ms};

const MAX_FRAME_BYTES: usize = 4 * 1024;
const MAX_SNAPSHOT_BYTES: usize = 16 * 1024;
const RATE_REFILL_PER_SEC: f64 = 10.0;
const RATE_BURST: f64 = 25.0;

#[derive(Deserialize)]
pub struct CreateRoomRequest {
    #[serde(rename = "gameId")]
    pub game_id: String,
    #[serde(default = "default_mode")]
    pub mode: String,
    #[serde(default)]
    pub settings: serde_json::Value,
    pub seed: Option<u64>,
    #[serde(rename = "maxPlayers")]
    pub max_players: Option<usize>,
    #[serde(rename = "turnMode", default)]
    pub turn_mode: bool,
}

fn default_mode() -> String {
    "default".to_string()
}

#[derive(Serialize)]
pub struct CreateRoomResponse {
    #[serde(rename = "roomId")]
    pub room_id: String,
    pub seed: u64,
    #[serde(rename = "nodeTag")]
    pub node_tag: String,
}

#[derive(Deserialize)]
pub struct WsJoinQuery {
    #[serde(default)]
    pub since: u64,
    /// Optional client-generated token so unauthenticated guests reclaim their seat on reload.
    pub guest: Option<String>,
    /// Optional display name for unauthenticated guests.
    pub name: Option<String>,
}

#[derive(Deserialize)]
struct ClientEvent {
    #[serde(rename = "type")]
    event_type: String,
    #[serde(rename = "targetId")]
    target_id: Option<String>,
    #[serde(rename = "claimKey")]
    claim_key: Option<String>,
    #[serde(rename = "endTurn", default)]
    end_turn: bool,
    #[serde(default)]
    payload: serde_json::Value,
}

#[derive(Serialize)]
struct EventEnvelope<'a> {
    seq: u64,
    ts: u64,
    #[serde(rename = "senderId")]
    sender_id: &'a str,
    #[serde(rename = "type")]
    event_type: &'a str,
    #[serde(rename = "targetId", skip_serializing_if = "Option::is_none")]
    target_id: Option<&'a str>,
    #[serde(rename = "claimKey", skip_serializing_if = "Option::is_none")]
    claim_key: Option<&'a str>,
    payload: serde_json::Value,
}

struct TokenBucket {
    tokens: f64,
    last: Instant,
}

impl TokenBucket {
    fn new() -> Self {
        Self {
            tokens: RATE_BURST,
            last: Instant::now(),
        }
    }

    fn take(&mut self) -> bool {
        let now = Instant::now();
        let elapsed = now.duration_since(self.last).as_secs_f64();
        self.last = now;
        self.tokens = (self.tokens + elapsed * RATE_REFILL_PER_SEC).min(RATE_BURST);
        if self.tokens >= 1.0 {
            self.tokens -= 1.0;
            true
        } else {
            false
        }
    }
}

/// `POST /api/mp/rooms`
pub async fn create_room_handler(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    Json(req): Json<CreateRoomRequest>,
) -> Response {
    if state.is_draining() {
        return (StatusCode::SERVICE_UNAVAILABLE, "Node is draining").into_response();
    }

    let Some(session) = extract_session(&state, &headers) else {
        return StatusCode::UNAUTHORIZED.into_response();
    };
    if state.is_banned(&session.uid) {
        return (StatusCode::FORBIDDEN, "Account temporarily restricted").into_response();
    }

    if state.rooms.len() >= state.config.max_rooms {
        return (
            StatusCode::SERVICE_UNAVAILABLE,
            "Server room capacity reached",
        )
            .into_response();
    }

    let game_id = req.game_id.trim().to_string();
    if game_id.is_empty() || game_id.len() > 64 {
        return (StatusCode::BAD_REQUEST, "Invalid gameId").into_response();
    }

    // Enforce per-user active room cap
    {
        let mut entry = state.user_rooms.entry(session.uid.clone()).or_insert(0);
        if *entry >= state.config.max_rooms_per_user {
            return (StatusCode::TOO_MANY_REQUESTS, "Active room limit reached").into_response();
        }
        *entry += 1;
    }

    let seed = req.seed.unwrap_or_else(rand::random::<u64>);
    let max_players = req
        .max_players
        .unwrap_or(8)
        .clamp(2, state.config.max_players_per_room);

    let room_id = format!("{}-{}", state.node_tag, random_code(8));
    let (tx, _) = broadcast::channel(256);

    let now = Instant::now();
    let room = Arc::new(Room {
        id: room_id.clone(),
        game_id,
        mode: req.mode.chars().take(32).collect(),
        host_id: session.uid.clone(),
        seed,
        settings: req.settings,
        max_players,
        turn_mode: req.turn_mode,
        created_at: now,
        inner: Mutex::new(RoomInner {
            seq: 0,
            active_seat: 0,
            players: Vec::new(),
            claims: HashSet::new(),
            log: VecDeque::with_capacity(64),
            last_activity: now,
            closed: false,
        }),
        tx,
    });

    state.rooms.insert(room_id.clone(), room);
    state
        .metrics
        .total_rooms_created
        .fetch_add(1, Ordering::Relaxed);

    (
        StatusCode::CREATED,
        Json(CreateRoomResponse {
            room_id,
            seed,
            node_tag: state.node_tag.clone(),
        }),
    )
        .into_response()
}

/// `GET /api/mp/rooms/:roomId` — fetch room metadata (room link acts as capability key; proxied if on peer node).
pub async fn get_room_handler(
    State(state): State<Arc<AppState>>,
    Path(room_id): Path<String>,
    headers: HeaderMap,
) -> Response {
    if let Some(session) = extract_session(&state, &headers) {
        if state.is_banned(&session.uid) {
            return (StatusCode::FORBIDDEN, "Account temporarily restricted").into_response();
        }
    }

    if let Some((tag, _)) = room_id.split_once('-') {
        if tag != state.node_tag {
            if let Some(peer_ip) = decode_ip_tag(tag, &state.config.cluster_secret) {
                return proxy_http_get(
                    &state,
                    peer_ip,
                    &format!("/api/mp/rooms/{room_id}"),
                    &headers,
                )
                .await;
            }
            return StatusCode::NOT_FOUND.into_response();
        }
    }

    let Some(room) = state.rooms.get(&room_id).map(|r| r.value().clone()) else {
        return StatusCode::NOT_FOUND.into_response();
    };

    let inner = room.inner.lock().await;
    Json(serde_json::json!({
        "roomId": room.id,
        "gameId": room.game_id,
        "mode": room.mode,
        "hostId": room.host_id,
        "seed": room.seed,
        "settings": room.settings,
        "maxPlayers": room.max_players,
        "turnMode": room.turn_mode,
        "activeSeat": inner.active_seat,
        "seq": inner.seq,
        "players": inner.players,
    }))
    .into_response()
}

/// `GET /ws/mp/rooms/:roomId?since=0&guest=...&name=...`
/// Login is only required to host a room; anyone holding the room link may join as a guest.
pub async fn ws_room_handler(
    State(state): State<Arc<AppState>>,
    Path(room_id): Path<String>,
    Query(query): Query<WsJoinQuery>,
    headers: HeaderMap,
    ws: WebSocketUpgrade,
) -> Response {
    if !verify_ws_origin(&state, &headers) {
        return (StatusCode::FORBIDDEN, "Untrusted origin").into_response();
    }

    let session = match extract_session(&state, &headers) {
        Some(s) => s,
        None => {
            let guest_seed = query
                .guest
                .as_deref()
                .map(str::trim)
                .filter(|s| !s.is_empty() && s.len() <= 64)
                .map(str::to_string)
                .unwrap_or_else(|| random_code(16));
            let derived = derive_uid(
                "guest",
                &format!("{room_id}:{guest_seed}"),
                &state.config.cluster_secret,
            );
            let uid = format!("g_{}", derived.trim_start_matches("u_"));
            let raw_name = query.name.as_deref().unwrap_or("Guest");
            let name = sanitize_display_name(raw_name);
            SessionClaims { uid, name, exp: 0 }
        }
    };

    if state.is_banned(&session.uid) {
        return (StatusCode::FORBIDDEN, "Account temporarily restricted").into_response();
    }

    // Check if the room is hosted on a peer node in the ASG
    if let Some((tag, _)) = room_id.split_once('-') {
        if tag != state.node_tag {
            let Some(peer_ip) = decode_ip_tag(tag, &state.config.cluster_secret) else {
                return StatusCode::NOT_FOUND.into_response();
            };
            let mut peer_path = format!("/ws/mp/rooms/{room_id}?since={}", query.since);
            if let Some(ref g) = query.guest {
                peer_path.push_str("&guest=");
                peer_path.push_str(g);
            }
            if let Some(ref n) = query.name {
                peer_path.push_str("&name=");
                peer_path.push_str(&n.replace(' ', "%20"));
            }
            let cookie_header = headers
                .get(axum::http::header::COOKIE)
                .and_then(|v| v.to_str().ok())
                .map(str::to_string);
            let origin_header = headers
                .get("origin")
                .and_then(|v| v.to_str().ok())
                .map(str::to_string);

            state.metrics.total_proxied.fetch_add(1, Ordering::Relaxed);
            return ws
                .max_message_size(MAX_SNAPSHOT_BYTES)
                .on_upgrade(move |socket| {
                    proxy_websocket(
                        socket,
                        state,
                        peer_ip,
                        peer_path,
                        cookie_header,
                        origin_header,
                    )
                });
        }
    }

    let Some(room) = state.rooms.get(&room_id).map(|r| r.value().clone()) else {
        return StatusCode::NOT_FOUND.into_response();
    };

    ws.max_message_size(MAX_SNAPSHOT_BYTES)
        .on_upgrade(move |socket| handle_room_socket(socket, state, room, session, query.since))
}

async fn handle_room_socket(
    socket: WebSocket,
    state: Arc<AppState>,
    room: Arc<Room>,
    session: SessionClaims,
    since: u64,
) {
    let (mut ws_tx, mut ws_rx) = socket.split();
    let mut rx = room.tx.subscribe();

    // Register or reconnect player and collect replay frames
    let (welcome_json, replay_frames) = {
        let mut inner = room.inner.lock().await;
        if inner.closed {
            let _ = ws_tx
                .send(Message::Text(
                    serde_json::json!({
                        "type": "sys:error",
                        "payload": { "code": "room_closed" }
                    })
                    .to_string()
                    .into(),
                ))
                .await;
            return;
        }

        if let Some(existing) = inner.players.iter_mut().find(|p| p.uid == session.uid) {
            existing.connected = true;
            existing.name = session.name.clone();
        } else {
            if inner.players.len() >= room.max_players {
                let _ = ws_tx
                    .send(Message::Text(
                        serde_json::json!({
                            "type": "sys:error",
                            "payload": { "code": "room_full" }
                        })
                        .to_string()
                        .into(),
                    ))
                    .await;
                return;
            }
            let seat = inner.players.len();
            inner.players.push(PlayerInfo {
                uid: session.uid.clone(),
                name: session.name.clone(),
                seat,
                connected: true,
            });
        }
        inner.last_activity = Instant::now();

        let welcome = serde_json::json!({
            "type": "sys:welcome",
            "payload": {
                "roomId": room.id,
                "gameId": room.game_id,
                "mode": room.mode,
                "hostId": room.host_id,
                "seed": room.seed,
                "settings": room.settings,
                "turnMode": room.turn_mode,
                "activeSeat": inner.active_seat,
                "localUid": session.uid,
                "seq": inner.seq,
                "players": inner.players,
            }
        })
        .to_string();

        let replay: Vec<Arc<String>> = inner
            .log
            .iter()
            .filter(|(s, _)| *s > since)
            .map(|(_, j)| j.clone())
            .collect();

        // Broadcast updated presence
        let presence_json = Arc::new(
            serde_json::json!({
                "type": "sys:presence",
                "ts": now_unix_ms(),
                "payload": {
                    "players": inner.players,
                    "activeSeat": inner.active_seat,
                }
            })
            .to_string(),
        );
        let _ = room.tx.send(BroadcastFrame {
            target_uid: None,
            json: presence_json,
            close_room: false,
        });

        (welcome, replay)
    };

    state.metrics.active_sockets.fetch_add(1, Ordering::Relaxed);

    if ws_tx
        .send(Message::Text(welcome_json.into()))
        .await
        .is_err()
    {
        cleanup_player(&state, &room, &session.uid).await;
        return;
    }

    for frame in replay_frames {
        if ws_tx
            .send(Message::Text((*frame).clone().into()))
            .await
            .is_err()
        {
            cleanup_player(&state, &room, &session.uid).await;
            return;
        }
    }

    let uid = session.uid.clone();
    let mut bucket = TokenBucket::new();

    loop {
        tokio::select! {
            broadcast_res = rx.recv() => {
                match broadcast_res {
                    Ok(frame) => {
                        if let Some(ref target) = frame.target_uid {
                            if target != &uid {
                                continue;
                            }
                        }
                        if ws_tx.send(Message::Text((*frame.json).clone().into())).await.is_err() {
                            break;
                        }
                        if frame.close_room {
                            let _ = ws_tx.close().await;
                            break;
                        }
                    }
                    Err(broadcast::error::RecvError::Lagged(_)) => {
                        let _ = ws_tx.send(Message::Text(
                            serde_json::json!({
                                "type": "sys:error",
                                "payload": { "code": "lagged_reconnect_required" }
                            }).to_string().into()
                        )).await;
                        break;
                    }
                    Err(broadcast::error::RecvError::Closed) => break,
                }
            }
            incoming = ws_rx.next() => {
                let Some(msg_res) = incoming else { break };
                let Ok(msg) = msg_res else { break };

                match msg {
                    Message::Text(text) => {
                        if state.is_banned(&uid) {
                            let _ = ws_tx.send(Message::Text(
                                serde_json::json!({
                                    "type": "sys:error",
                                    "payload": { "code": "banned" }
                                }).to_string().into()
                            )).await;
                            break;
                        }

                        if !bucket.take() {
                            state.metrics.total_rate_limited.fetch_add(1, Ordering::Relaxed);
                            let _ = ws_tx.send(Message::Text(
                                serde_json::json!({
                                    "type": "sys:error",
                                    "payload": { "code": "rate_limited" }
                                }).to_string().into()
                            )).await;
                            continue;
                        }

                        let Ok(client_ev) = serde_json::from_str::<ClientEvent>(&text) else {
                            let _ = ws_tx.send(Message::Text(
                                serde_json::json!({
                                    "type": "sys:error",
                                    "payload": { "code": "invalid_json" }
                                }).to_string().into()
                            )).await;
                            continue;
                        };

                        let limit = if client_ev.event_type == "state:snapshot" {
                            MAX_SNAPSHOT_BYTES
                        } else {
                            MAX_FRAME_BYTES
                        };
                        if text.len() > limit {
                            let _ = ws_tx.send(Message::Text(
                                serde_json::json!({
                                    "type": "sys:error",
                                    "payload": { "code": "payload_too_large" }
                                }).to_string().into()
                            )).await;
                            continue;
                        }

                        if client_ev.event_type == "sys:ping" {
                            let _ = ws_tx.send(Message::Text(
                                serde_json::json!({
                                    "type": "sys:pong",
                                    "ts": now_unix_ms()
                                }).to_string().into()
                            )).await;
                            continue;
                        }

                        if let Some(err_code) = process_room_event(&state, &room, &uid, client_ev).await {
                            let _ = ws_tx.send(Message::Text(
                                serde_json::json!({
                                    "type": "sys:error",
                                    "payload": { "code": err_code }
                                }).to_string().into()
                            )).await;
                        }
                    }
                    Message::Ping(p) => {
                        let _ = ws_tx.send(Message::Pong(p)).await;
                    }
                    Message::Close(_) => break,
                    _ => {}
                }
            }
        }
    }

    cleanup_player(&state, &room, &uid).await;
}

async fn process_room_event(
    state: &AppState,
    room: &Room,
    uid: &str,
    ev: ClientEvent,
) -> Option<&'static str> {
    let mut inner = room.inner.lock().await;
    if inner.closed {
        return Some("room_closed");
    }

    // Turn-order enforcement when turnMode is enabled
    if room.turn_mode && ev.event_type.starts_with("turn:") {
        let player_seat = inner.players.iter().find(|p| p.uid == uid).map(|p| p.seat);
        if player_seat != Some(inner.active_seat) {
            return Some("not_your_turn");
        }
    }

    // Atomic first-writer-wins claim lock
    if let Some(ref key) = ev.claim_key {
        if inner.claims.contains(key) {
            return Some("already_claimed");
        }
        inner.claims.insert(key.clone());
    }

    inner.seq += 1;
    let seq = inner.seq;
    inner.last_activity = Instant::now();

    if room.turn_mode && ev.end_turn && !inner.players.is_empty() {
        inner.active_seat = (inner.active_seat + 1) % inner.players.len();
    }

    let envelope = EventEnvelope {
        seq,
        ts: now_unix_ms(),
        sender_id: uid,
        event_type: &ev.event_type,
        target_id: ev.target_id.as_deref(),
        claim_key: ev.claim_key.as_deref(),
        payload: ev.payload,
    };

    let Ok(json_str) = serde_json::to_string(&envelope) else {
        return Some("encode_error");
    };
    let json = Arc::new(json_str);

    // Store broadcast (non-targeted) events in the ring buffer for reconnect catch-up
    if ev.target_id.is_none() {
        if inner.log.len() >= state.config.ring_buffer_size {
            inner.log.pop_front();
        }
        inner.log.push_back((seq, json.clone()));
    }

    let _ = room.tx.send(BroadcastFrame {
        target_uid: ev.target_id,
        json,
        close_room: false,
    });
    state.metrics.total_events.fetch_add(1, Ordering::Relaxed);
    None
}

async fn cleanup_player(state: &AppState, room: &Room, uid: &str) {
    state.metrics.active_sockets.fetch_sub(1, Ordering::Relaxed);
    let mut inner = room.inner.lock().await;
    if let Some(p) = inner.players.iter_mut().find(|p| p.uid == uid) {
        p.connected = false;
    }
    let presence_json = Arc::new(
        serde_json::json!({
            "type": "sys:presence",
            "ts": now_unix_ms(),
            "payload": {
                "players": inner.players,
                "activeSeat": inner.active_seat,
            }
        })
        .to_string(),
    );
    let _ = room.tx.send(BroadcastFrame {
        target_uid: None,
        json: presence_json,
        close_room: false,
    });
}

/// Background reaper task (default every 900s / 15 min) that removes idle/expired rooms and stale bans.
pub fn spawn_reaper(state: Arc<AppState>) {
    let interval_secs = state.config.reaper_interval_secs.max(1);
    let idle_ttl = Duration::from_secs(state.config.room_idle_ttl_secs);
    let max_ttl = Duration::from_secs(state.config.room_max_ttl_secs);

    tokio::spawn(async move {
        let mut ticker = tokio::time::interval(Duration::from_secs(interval_secs));
        ticker.tick().await; // skip immediate first tick

        loop {
            ticker.tick().await;
            let now = Instant::now();

            // Sweep expired bans
            state.banned_uids.retain(|_, exp| *exp > now);

            // Sweep idle or max-age rooms
            let mut to_remove = Vec::new();
            for entry in state.rooms.iter() {
                let room = entry.value();
                let expired_max = now.duration_since(room.created_at) > max_ttl;
                let expired_idle = if let Ok(inner) = room.inner.try_lock() {
                    now.duration_since(inner.last_activity) > idle_ttl
                } else {
                    false
                };
                if expired_max || expired_idle {
                    to_remove.push(entry.key().clone());
                }
            }

            let count = to_remove.len();
            for id in to_remove {
                if let Some(room) = state.remove_room(&id) {
                    let mut inner = room.inner.lock().await;
                    inner.closed = true;
                    let _ = room.tx.send(BroadcastFrame {
                        target_uid: None,
                        json: Arc::new(
                            serde_json::json!({
                                "type": "sys:room_closed",
                                "payload": { "reason": "expired" }
                            })
                            .to_string(),
                        ),
                        close_room: true,
                    });
                }
            }

            if count > 0 {
                tracing::info!("Reaper evicted {count} expired rooms");
            }
        }
    });
}
