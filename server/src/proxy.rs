use std::net::Ipv4Addr;
use std::sync::Arc;

use axum::body::Body;
use axum::extract::ws::{Message as AxumMsg, WebSocket};
use axum::http::header::{AUTHORIZATION, CONTENT_TYPE, COOKIE};
use axum::http::{HeaderMap, HeaderValue, Method, StatusCode};
use axum::response::{IntoResponse, Response};
use futures_util::{SinkExt, StreamExt};
use tokio_tungstenite::tungstenite::Message as TungMsg;
use tokio_tungstenite::tungstenite::client::IntoClientRequest;

use crate::state::AppState;

/// Forward an HTTP GET request to a peer node in the VPC.
pub async fn proxy_http_get(
    state: &AppState,
    peer_ip: Ipv4Addr,
    path_and_query: &str,
    headers: &HeaderMap,
) -> Response {
    proxy_http(state, peer_ip, Method::GET, path_and_query, headers, None).await
}

/// Forward an HTTP request (GET/POST/DELETE) to a peer node in the VPC.
pub async fn proxy_http(
    state: &AppState,
    peer_ip: Ipv4Addr,
    method: Method,
    path_and_query: &str,
    headers: &HeaderMap,
    body: Option<Vec<u8>>,
) -> Response {
    let url = format!(
        "http://{peer_ip}:{}{path_and_query}",
        state.config.internal_port
    );
    let mut req = state.http.request(method, &url);

    if let Some(cookie) = headers.get(COOKIE) {
        req = req.header(COOKIE, cookie);
    }
    if let Some(auth) = headers.get(AUTHORIZATION) {
        req = req.header(AUTHORIZATION, auth);
    }
    if let Some(ct) = headers.get(CONTENT_TYPE) {
        req = req.header(CONTENT_TYPE, ct);
    }
    if let Some(bytes) = body {
        req = req.body(bytes);
    }

    let Ok(resp) = req.send().await else {
        return (StatusCode::BAD_GATEWAY, "Peer node unreachable").into_response();
    };

    let status = StatusCode::from_u16(resp.status().as_u16()).unwrap_or(StatusCode::BAD_GATEWAY);
    let content_type = resp.headers().get(CONTENT_TYPE).cloned();
    let bytes = resp.bytes().await.unwrap_or_default();

    let mut out = Response::builder()
        .status(status)
        .body(Body::from(bytes))
        .unwrap_or_else(|_| StatusCode::INTERNAL_SERVER_ERROR.into_response());
    if let Some(ct) = content_type {
        out.headers_mut().insert(CONTENT_TYPE, ct);
    }
    out
}

/// Transparently proxy a WebSocket connection to the owning peer node over the VPC.
pub async fn proxy_websocket(
    client_ws: WebSocket,
    state: Arc<AppState>,
    peer_ip: Ipv4Addr,
    path_and_query: String,
    cookie_header: Option<String>,
    origin_header: Option<String>,
) {
    let url = format!(
        "ws://{peer_ip}:{}{path_and_query}",
        state.config.internal_port
    );
    let Ok(mut req) = url.into_client_request() else {
        return;
    };

    if let Some(c) = cookie_header {
        if let Ok(hv) = HeaderValue::from_str(&c) {
            req.headers_mut().insert(COOKIE, hv);
        }
    }
    if let Some(o) = origin_header {
        if let Ok(hv) = HeaderValue::from_str(&o) {
            req.headers_mut().insert("origin", hv);
        }
    }

    let Ok((peer_ws, _)) = tokio_tungstenite::connect_async(req).await else {
        let (mut c_tx, _) = client_ws.split();
        let _ = c_tx
            .send(AxumMsg::Text(
                serde_json::json!({
                    "type": "sys:error",
                    "payload": { "code": "peer_unreachable" }
                })
                .to_string()
                .into(),
            ))
            .await;
        return;
    };

    let (mut client_tx, mut client_rx) = client_ws.split();
    let (mut peer_tx, mut peer_rx) = peer_ws.split();

    let c2p = async {
        while let Some(Ok(msg)) = client_rx.next().await {
            let mapped = match msg {
                AxumMsg::Text(t) => Some(TungMsg::Text(t.to_string().into())),
                AxumMsg::Binary(b) => Some(TungMsg::Binary(b)),
                AxumMsg::Ping(p) => Some(TungMsg::Ping(p)),
                AxumMsg::Pong(p) => Some(TungMsg::Pong(p)),
                AxumMsg::Close(_) => {
                    let _ = peer_tx.send(TungMsg::Close(None)).await;
                    break;
                }
            };
            if let Some(m) = mapped {
                if peer_tx.send(m).await.is_err() {
                    break;
                }
            }
        }
    };

    let p2c = async {
        while let Some(Ok(msg)) = peer_rx.next().await {
            let mapped = match msg {
                TungMsg::Text(t) => Some(AxumMsg::Text(t.to_string().into())),
                TungMsg::Binary(b) => Some(AxumMsg::Binary(b)),
                TungMsg::Ping(p) => Some(AxumMsg::Ping(p)),
                TungMsg::Pong(p) => Some(AxumMsg::Pong(p)),
                TungMsg::Close(_) => {
                    let _ = client_tx.send(AxumMsg::Close(None)).await;
                    break;
                }
                TungMsg::Frame(_) => None,
            };
            if let Some(m) = mapped {
                if client_tx.send(m).await.is_err() {
                    break;
                }
            }
        }
    };

    tokio::select! {
        _ = c2p => {}
        _ = p2c => {}
    }
}
