mod admin;
mod auth;
mod config;
mod crypto;
mod proxy;
mod room;
mod state;

use std::sync::Arc;
use std::sync::atomic::Ordering;

use axum::Json;
use axum::Router;
use axum::extract::State;
use axum::routing::{delete, get, post};
use tracing_subscriber::EnvFilter;

use crate::config::Config;
use crate::state::AppState;

pub fn build_router(state: Arc<AppState>) -> Router {
    Router::new()
        .route("/healthz", get(healthz_handler))
        // Auth (stateless OAuth2 + HMAC cookies)
        .route("/api/mp/auth/login/{provider}", get(auth::login_handler))
        .route(
            "/api/mp/auth/callback/{provider}",
            get(auth::callback_handler),
        )
        .route("/api/mp/auth/me", get(auth::me_handler))
        .route("/api/mp/auth/logout", post(auth::logout_handler))
        // Rooms & WebSocket Event Bus
        .route("/api/mp/rooms", post(room::create_room_handler))
        .route("/api/mp/rooms/{room_id}", get(room::get_room_handler))
        .route("/ws/mp/rooms/{room_id}", get(room::ws_room_handler))
        // Management Interface
        .route("/api/mp/admin", get(admin::dashboard_handler))
        .route("/api/mp/admin/stats", get(admin::stats_handler))
        .route("/api/mp/admin/rooms", get(admin::list_rooms_handler))
        .route(
            "/api/mp/admin/rooms/{room_id}",
            delete(admin::close_room_handler),
        )
        .route("/api/mp/admin/bans", get(admin::list_bans_handler))
        .route(
            "/api/mp/admin/bans/{uid}",
            post(admin::ban_user_handler).delete(admin::unban_user_handler),
        )
        .route("/api/mp/admin/drain", post(admin::drain_handler))
        .with_state(state)
}

async fn healthz_handler(State(state): State<Arc<AppState>>) -> Json<serde_json::Value> {
    Json(serde_json::json!({
        "ok": true,
        "nodeTag": state.node_tag,
        "draining": state.is_draining(),
        "rooms": state.rooms.len(),
        "sockets": state.metrics.active_sockets.load(Ordering::Relaxed),
    }))
}

#[tokio::main]
async fn main() {
    tracing_subscriber::fmt()
        .with_env_filter(
            EnvFilter::try_from_default_env().unwrap_or_else(|_| EnvFilter::new("info")),
        )
        .init();

    let config = Config::from_env();
    let bind_addr = config.bind_addr;
    let state = AppState::new(config);

    tracing::info!(
        "Starting cognotik-mp-server on {bind_addr} (node_tag={}, advertise_ip={}, reaper={}s)",
        state.node_tag,
        state.config.advertise_ip,
        state.config.reaper_interval_secs
    );

    room::spawn_reaper(state.clone());

    let app = build_router(state);
    let listener = tokio::net::TcpListener::bind(bind_addr)
        .await
        .expect("failed to bind TCP listener");

    axum::serve(listener, app)
        .with_graceful_shutdown(shutdown_signal())
        .await
        .expect("server error");
}

async fn shutdown_signal() {
    let ctrl_c = async {
        let _ = tokio::signal::ctrl_c().await;
    };

    #[cfg(unix)]
    let terminate = async {
        if let Ok(mut sig) =
            tokio::signal::unix::signal(tokio::signal::unix::SignalKind::terminate())
        {
            sig.recv().await;
        }
    };

    #[cfg(not(unix))]
    let terminate = std::future::pending::<()>();

    tokio::select! {
        _ = ctrl_c => {}
        _ = terminate => {}
    }
    tracing::info!("Shutdown signal received, exiting");
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::collections::HashSet;
    use std::net::{Ipv4Addr, SocketAddr};

    use futures_util::{SinkExt, StreamExt};
    use tokio_tungstenite::tungstenite::Message as TungMsg;
    use tokio_tungstenite::tungstenite::client::IntoClientRequest;

    async fn spawn_test_server(port: u16, admin_token: &str) -> (SocketAddr, Arc<AppState>) {
        let mut allowed = HashSet::new();
        allowed.insert("http://localhost".to_string());
        let cfg = Config {
            bind_addr: SocketAddr::from(([127, 0, 0, 1], port)),
            advertise_ip: Ipv4Addr::LOCALHOST,
            internal_port: port,
            cluster_secret: [9u8; 32],
            cookie_domain: None,
            cookie_secure: false,
            allowed_origins: allowed,
            google_oauth: None,
            github_oauth: None,
            dev_auth_enabled: true,
            admin_uids: HashSet::new(),
            admin_token: Some(admin_token.to_string()),
            reaper_interval_secs: 900,
            room_idle_ttl_secs: 900,
            room_max_ttl_secs: 14_400,
            max_rooms: 100,
            max_rooms_per_user: 3,
            max_players_per_room: 8,
            ring_buffer_size: 100,
        };
        let state = AppState::new(cfg);
        let app = build_router(state.clone());
        let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
        let addr = listener.local_addr().unwrap();
        tokio::spawn(async move {
            let _ = axum::serve(listener, app).await;
        });
        (addr, state)
    }

    async fn dev_login_cookie(client: &reqwest::Client, base: &str, name: &str) -> String {
        let resp = client
            .get(format!("{base}/api/mp/auth/login/dev?name={name}"))
            .send()
            .await
            .unwrap();
        assert!(resp.status().is_redirection());
        resp.headers()
            .get(axum::http::header::SET_COOKIE)
            .unwrap()
            .to_str()
            .unwrap()
            .split(';')
            .next()
            .unwrap()
            .to_string()
    }

    async fn connect_ws(
        addr: SocketAddr,
        room_id: &str,
        since: u64,
        cookie: &str,
    ) -> tokio_tungstenite::WebSocketStream<tokio_tungstenite::MaybeTlsStream<tokio::net::TcpStream>>
    {
        let url = format!("ws://{addr}/ws/mp/rooms/{room_id}?since={since}");
        let mut req = url.into_client_request().unwrap();
        req.headers_mut().insert("cookie", cookie.parse().unwrap());
        let (ws, _) = tokio_tungstenite::connect_async(req).await.unwrap();
        ws
    }

    #[tokio::test]
    async fn end_to_end_room_claims_replay_and_admin() {
        let (addr, _state) = spawn_test_server(0, "secret-admin").await;
        let base = format!("http://{addr}");
        let client = reqwest::Client::builder()
            .redirect(reqwest::redirect::Policy::none())
            .build()
            .unwrap();

        // 1. Dev OAuth login for Alice & Bob
        let alice_cookie = dev_login_cookie(&client, &base, "Alice").await;
        let bob_cookie = dev_login_cookie(&client, &base, "Bob").await;

        let me: serde_json::Value = client
            .get(format!("{base}/api/mp/auth/me"))
            .header("cookie", &alice_cookie)
            .send()
            .await
            .unwrap()
            .json()
            .await
            .unwrap();
        assert_eq!(me["name"], "Alice");

        // 2. Alice creates a room
        let created: serde_json::Value = client
            .post(format!("{base}/api/mp/rooms"))
            .header("cookie", &alice_cookie)
            .json(&serde_json::json!({
                "gameId": "wordsearch",
                "mode": "communal",
                "settings": { "size": 12 },
                "seed": 4242
            }))
            .send()
            .await
            .unwrap()
            .json()
            .await
            .unwrap();
        let room_id = created["roomId"].as_str().unwrap().to_string();

        // 3. Alice & Bob join via WebSocket
        let mut ws_a = connect_ws(addr, &room_id, 0, &alice_cookie).await;
        let welcome_a: serde_json::Value =
            serde_json::from_str(ws_a.next().await.unwrap().unwrap().to_text().unwrap()).unwrap();
        assert_eq!(welcome_a["type"], "sys:welcome");
        assert_eq!(welcome_a["payload"]["seed"], 4242);

        let mut ws_b = connect_ws(addr, &room_id, 0, &bob_cookie).await;
        let welcome_b: serde_json::Value =
            serde_json::from_str(ws_b.next().await.unwrap().unwrap().to_text().unwrap()).unwrap();
        assert_eq!(welcome_b["type"], "sys:welcome");

        // 4. Alice claims word "QUARTZ"
        ws_a.send(TungMsg::Text(
            serde_json::json!({
                "type": "word:claim",
                "claimKey": "word:QUARTZ",
                "payload": { "word": "QUARTZ" }
            })
            .to_string()
            .into(),
        ))
        .await
        .unwrap();

        // Wait until Bob receives the word:claim event (skipping presence frames)
        let mut saw_claim = false;
        for _ in 0..5 {
            if let Some(Ok(TungMsg::Text(txt))) = ws_b.next().await {
                let v: serde_json::Value = serde_json::from_str(&txt).unwrap();
                if v["type"] == "word:claim" {
                    assert_eq!(v["seq"], 1);
                    assert_eq!(v["payload"]["word"], "QUARTZ");
                    saw_claim = true;
                    break;
                }
            }
        }
        assert!(saw_claim, "Bob should receive Alice's word:claim");

        // 5. Bob tries to claim the same word -> rejected with already_claimed
        ws_b.send(TungMsg::Text(
            serde_json::json!({
                "type": "word:claim",
                "claimKey": "word:QUARTZ",
                "payload": { "word": "QUARTZ" }
            })
            .to_string()
            .into(),
        ))
        .await
        .unwrap();

        let mut saw_err = false;
        for _ in 0..5 {
            if let Some(Ok(TungMsg::Text(txt))) = ws_b.next().await {
                let v: serde_json::Value = serde_json::from_str(&txt).unwrap();
                if v["type"] == "sys:error" && v["payload"]["code"] == "already_claimed" {
                    saw_err = true;
                    break;
                }
            }
        }
        assert!(saw_err, "Duplicate claimKey should return already_claimed");

        // 6. Admin stats, drain mode, and force-close room
        let stats: serde_json::Value = client
            .get(format!("{base}/api/mp/admin/stats"))
            .header("authorization", "Bearer secret-admin")
            .send()
            .await
            .unwrap()
            .json()
            .await
            .unwrap();
        assert_eq!(stats["activeRooms"], 1);
        assert_eq!(stats["totalEvents"], 1);

        let drain_resp = client
            .post(format!("{base}/api/mp/admin/drain"))
            .header("authorization", "Bearer secret-admin")
            .json(&serde_json::json!({ "draining": true }))
            .send()
            .await
            .unwrap();
        assert!(drain_resp.status().is_success());

        // Creating a new room while draining returns 503
        let blocked = client
            .post(format!("{base}/api/mp/rooms"))
            .header("cookie", &alice_cookie)
            .json(&serde_json::json!({ "gameId": "wordsearch" }))
            .send()
            .await
            .unwrap();
        assert_eq!(blocked.status(), reqwest::StatusCode::SERVICE_UNAVAILABLE);

        // Admin force-closes the room
        let del = client
            .delete(format!("{base}/api/mp/admin/rooms/{room_id}"))
            .header("authorization", "Bearer secret-admin")
            .send()
            .await
            .unwrap();
        assert_eq!(del.status(), reqwest::StatusCode::NO_CONTENT);
    }

    #[tokio::test]
    async fn turn_mode_and_since_replay() {
        let (addr, _state) = spawn_test_server(0, "secret-admin").await;
        let base = format!("http://{addr}");
        let client = reqwest::Client::builder()
            .redirect(reqwest::redirect::Policy::none())
            .build()
            .unwrap();

        let alice_cookie = dev_login_cookie(&client, &base, "Alice").await;
        let bob_cookie = dev_login_cookie(&client, &base, "Bob").await;

        let created: serde_json::Value = client
            .post(format!("{base}/api/mp/rooms"))
            .header("cookie", &alice_cookie)
            .json(&serde_json::json!({
                "gameId": "3d-checkers",
                "mode": "1v1",
                "turnMode": true,
                "maxPlayers": 2
            }))
            .send()
            .await
            .unwrap()
            .json()
            .await
            .unwrap();
        let room_id = created["roomId"].as_str().unwrap().to_string();

        let mut ws_a = connect_ws(addr, &room_id, 0, &alice_cookie).await;
        let _ = ws_a.next().await; // welcome
        let mut ws_b = connect_ws(addr, &room_id, 0, &bob_cookie).await;
        let _ = ws_b.next().await; // welcome

        // Bob (seat 1) tries to move out of turn -> not_your_turn
        ws_b.send(TungMsg::Text(
            serde_json::json!({
                "type": "turn:move",
                "endTurn": true,
                "payload": { "from": [0, 0], "to": [1, 1] }
            })
            .to_string()
            .into(),
        ))
        .await
        .unwrap();

        let mut saw_not_your_turn = false;
        for _ in 0..5 {
            if let Some(Ok(TungMsg::Text(txt))) = ws_b.next().await {
                let v: serde_json::Value = serde_json::from_str(&txt).unwrap();
                if v["type"] == "sys:error" && v["payload"]["code"] == "not_your_turn" {
                    saw_not_your_turn = true;
                    break;
                }
            }
        }
        assert!(
            saw_not_your_turn,
            "Seat 1 move should be rejected when activeSeat=0"
        );

        // Alice (seat 0) makes a move and ends her turn
        ws_a.send(TungMsg::Text(
            serde_json::json!({
                "type": "turn:move",
                "endTurn": true,
                "payload": { "from": [0, 1], "to": [1, 2] }
            })
            .to_string()
            .into(),
        ))
        .await
        .unwrap();

        // Wait for Bob to receive seq=1
        for _ in 0..5 {
            if let Some(Ok(TungMsg::Text(txt))) = ws_b.next().await {
                let v: serde_json::Value = serde_json::from_str(&txt).unwrap();
                if v["type"] == "turn:move" && v["seq"] == 1 {
                    break;
                }
            }
        }

        // Now Bob (seat 1) moves and ends his turn -> seq=2
        ws_b.send(TungMsg::Text(
            serde_json::json!({
                "type": "turn:move",
                "endTurn": true,
                "payload": { "from": [5, 5], "to": [4, 4] }
            })
            .to_string()
            .into(),
        ))
        .await
        .unwrap();

        for _ in 0..5 {
            if let Some(Ok(TungMsg::Text(txt))) = ws_a.next().await {
                let v: serde_json::Value = serde_json::from_str(&txt).unwrap();
                if v["type"] == "turn:move" && v["seq"] == 2 {
                    break;
                }
            }
        }

        // Alice reconnects with ?since=1 -> should replay seq=2 (not seq=1)
        drop(ws_a);
        let mut ws_a2 = connect_ws(addr, &room_id, 1, &alice_cookie).await;
        let welcome: serde_json::Value =
            serde_json::from_str(ws_a2.next().await.unwrap().unwrap().to_text().unwrap()).unwrap();
        assert_eq!(welcome["type"], "sys:welcome");
        let replayed: serde_json::Value =
            serde_json::from_str(ws_a2.next().await.unwrap().unwrap().to_text().unwrap()).unwrap();
        assert_eq!(replayed["type"], "turn:move");
        assert_eq!(replayed["seq"], 2);
    }

    #[tokio::test]
    async fn cross_node_vpc_proxy_routes_by_server_tag() {
        // Node A listens on an ephemeral port and advertises 127.0.0.1
        let listener_a = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
        let addr_a = listener_a.local_addr().unwrap();
        let mut allowed = HashSet::new();
        allowed.insert("http://localhost".to_string());

        let make_cfg = |adv_ip: Ipv4Addr, internal_port: u16| Config {
            bind_addr: SocketAddr::from(([127, 0, 0, 1], 0)),
            advertise_ip: adv_ip,
            internal_port,
            cluster_secret: [55u8; 32],
            cookie_domain: None,
            cookie_secure: false,
            allowed_origins: allowed.clone(),
            google_oauth: None,
            github_oauth: None,
            dev_auth_enabled: true,
            admin_uids: HashSet::new(),
            admin_token: Some("tok".into()),
            reaper_interval_secs: 900,
            room_idle_ttl_secs: 900,
            room_max_ttl_secs: 14_400,
            max_rooms: 100,
            max_rooms_per_user: 3,
            max_players_per_room: 8,
            ring_buffer_size: 100,
        };

        let state_a = AppState::new(make_cfg(Ipv4Addr::new(127, 0, 0, 1), addr_a.port()));
        let app_a = build_router(state_a.clone());
        tokio::spawn(async move {
            let _ = axum::serve(listener_a, app_a).await;
        });

        // Node B has a different advertise_ip (so a different node_tag) and proxies to addr_a.port()
        let listener_b = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
        let addr_b = listener_b.local_addr().unwrap();
        let state_b = AppState::new(make_cfg(Ipv4Addr::new(127, 0, 0, 2), addr_a.port()));
        let app_b = build_router(state_b.clone());
        tokio::spawn(async move {
            let _ = axum::serve(listener_b, app_b).await;
        });

        assert_ne!(state_a.node_tag, state_b.node_tag);

        let client = reqwest::Client::builder()
            .redirect(reqwest::redirect::Policy::none())
            .build()
            .unwrap();

        // Alice logs in on Node A and creates a room hosted on Node A
        let alice_cookie = dev_login_cookie(&client, &format!("http://{addr_a}"), "Alice").await;
        let created: serde_json::Value = client
            .post(format!("http://{addr_a}/api/mp/rooms"))
            .header("cookie", &alice_cookie)
            .json(&serde_json::json!({ "gameId": "chromatic-tetris", "seed": 777 }))
            .send()
            .await
            .unwrap()
            .json()
            .await
            .unwrap();
        let room_id = created["roomId"].as_str().unwrap().to_string();

        // Bob logs in on Node B (stateless cookie verified on both nodes!)
        let bob_cookie = dev_login_cookie(&client, &format!("http://{addr_b}"), "Bob").await;

        // Bob fetches room metadata via Node B -> proxied transparently to Node A
        let meta: serde_json::Value = client
            .get(format!("http://{addr_b}/api/mp/rooms/{room_id}"))
            .header("cookie", &bob_cookie)
            .send()
            .await
            .unwrap()
            .json()
            .await
            .unwrap();
        assert_eq!(meta["seed"], 777);

        // Alice connects to Node A, Bob connects to Node B -> events flow seamlessly!
        let mut ws_a = connect_ws(addr_a, &room_id, 0, &alice_cookie).await;
        let _ = ws_a.next().await; // welcome
        let mut ws_b = connect_ws(addr_b, &room_id, 0, &bob_cookie).await;
        let welcome_b: serde_json::Value =
            serde_json::from_str(ws_b.next().await.unwrap().unwrap().to_text().unwrap()).unwrap();
        assert_eq!(welcome_b["type"], "sys:welcome");
        assert_eq!(welcome_b["payload"]["seed"], 777);

        // Bob sends a Tetris attack through Node B -> Alice receives it on Node A
        ws_b.send(TungMsg::Text(
            serde_json::json!({
                "type": "attack:garbage",
                "payload": { "lines": 2 }
            })
            .to_string()
            .into(),
        ))
        .await
        .unwrap();

        let mut saw_attack = false;
        for _ in 0..5 {
            if let Some(Ok(TungMsg::Text(txt))) = ws_a.next().await {
                let v: serde_json::Value = serde_json::from_str(&txt).unwrap();
                if v["type"] == "attack:garbage" {
                    assert_eq!(v["payload"]["lines"], 2);
                    saw_attack = true;
                    break;
                }
            }
        }
        assert!(
            saw_attack,
            "Alice on Node A should receive Bob's event proxied through Node B"
        );
        assert_eq!(state_b.metrics.total_proxied.load(Ordering::Relaxed), 1);
    }

    #[tokio::test]
    async fn unauthenticated_guest_can_join_via_link_but_cannot_host() {
        let (addr, _state) = spawn_test_server(0, "secret-admin").await;
        let base = format!("http://{addr}");
        let client = reqwest::Client::builder()
            .redirect(reqwest::redirect::Policy::none())
            .build()
            .unwrap();

        // 1. Unauthenticated user CANNOT host a room (401)
        let denied = client
            .post(format!("{base}/api/mp/rooms"))
            .json(&serde_json::json!({ "gameId": "3d-checkers" }))
            .send()
            .await
            .unwrap();
        assert_eq!(denied.status(), reqwest::StatusCode::UNAUTHORIZED);

        // 2. Authenticated host creates a room
        let host_cookie = dev_login_cookie(&client, &base, "Host").await;
        let created: serde_json::Value = client
            .post(format!("{base}/api/mp/rooms"))
            .header("cookie", &host_cookie)
            .json(&serde_json::json!({ "gameId": "3d-checkers", "turnMode": true }))
            .send()
            .await
            .unwrap()
            .json()
            .await
            .unwrap();
        let room_id = created["roomId"].as_str().unwrap().to_string();

        // 3. Unauthenticated guest CAN join via WebSocket with ?guest=&name= (no cookie!)
        let url = format!("ws://{addr}/ws/mp/rooms/{room_id}?since=0&guest=tok123&name=GuestBob");
        let (mut ws_guest, _) = tokio_tungstenite::connect_async(url.clone()).await.unwrap();
        let welcome: serde_json::Value =
            serde_json::from_str(ws_guest.next().await.unwrap().unwrap().to_text().unwrap())
                .unwrap();
        assert_eq!(welcome["type"], "sys:welcome");
        let guest_uid = welcome["payload"]["localUid"].as_str().unwrap().to_string();
        assert!(guest_uid.starts_with("g_"));

        // 4. Reconnecting with the same guest token reclaims the exact same guest uid & seat
        drop(ws_guest);
        let (mut ws_guest2, _) = tokio_tungstenite::connect_async(url).await.unwrap();
        let welcome2: serde_json::Value =
            serde_json::from_str(ws_guest2.next().await.unwrap().unwrap().to_text().unwrap())
                .unwrap();
        assert_eq!(welcome2["payload"]["localUid"], guest_uid);
        assert_eq!(welcome2["payload"]["players"].as_array().unwrap().len(), 1);
    }
}
