use std::collections::{HashSet, VecDeque};
use std::sync::Arc;
use std::sync::atomic::{AtomicBool, AtomicU64, AtomicUsize, Ordering};
use std::time::{Duration, Instant, SystemTime, UNIX_EPOCH};

use dashmap::DashMap;
use serde::{Deserialize, Serialize};
use tokio::sync::{Mutex, broadcast};

use crate::config::Config;
use crate::crypto::encode_ip_tag;

pub struct AppState {
    pub config: Config,
    pub node_tag: String,
    pub started_at: Instant,
    pub http: reqwest::Client,
    pub rooms: DashMap<String, Arc<Room>>,
    pub user_rooms: DashMap<String, u8>,
    /// Temporary in-memory bans: uid -> expiry instant.
    pub banned_uids: DashMap<String, Instant>,
    /// When true, reject new `POST /api/mp/rooms` requests while existing rooms finish.
    pub draining: AtomicBool,
    pub metrics: Metrics,
}

#[derive(Default)]
pub struct Metrics {
    pub active_sockets: AtomicUsize,
    pub total_rooms_created: AtomicU64,
    pub total_events: AtomicU64,
    pub total_oauth_logins: AtomicU64,
    pub total_rate_limited: AtomicU64,
    pub total_proxied: AtomicU64,
}

impl AppState {
    pub fn new(config: Config) -> Arc<Self> {
        let node_tag = encode_ip_tag(config.advertise_ip, &config.cluster_secret);
        let http = reqwest::Client::builder()
            .timeout(Duration::from_secs(10))
            .user_agent("cognotik-mp-server/0.1")
            .build()
            .expect("failed to build reqwest client");

        Arc::new(Self {
            config,
            node_tag,
            started_at: Instant::now(),
            http,
            rooms: DashMap::new(),
            user_rooms: DashMap::new(),
            banned_uids: DashMap::new(),
            draining: AtomicBool::new(false),
            metrics: Metrics::default(),
        })
    }

    pub fn is_banned(&self, uid: &str) -> bool {
        if let Some(entry) = self.banned_uids.get(uid) {
            if *entry.value() > Instant::now() {
                return true;
            }
            drop(entry);
            self.banned_uids.remove(uid);
        }
        false
    }

    pub fn is_draining(&self) -> bool {
        self.draining.load(Ordering::Relaxed)
    }

    pub fn decrement_user_room(&self, uid: &str) {
        if let Some(mut count) = self.user_rooms.get_mut(uid) {
            if *count <= 1 {
                drop(count);
                self.user_rooms.remove(uid);
            } else {
                *count -= 1;
            }
        }
    }

    pub fn remove_room(&self, room_id: &str) -> Option<Arc<Room>> {
        let removed = self.rooms.remove(room_id).map(|(_, r)| r);
        if let Some(ref room) = removed {
            self.decrement_user_room(&room.host_id);
        }
        removed
    }
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct PlayerInfo {
    pub uid: String,
    pub name: String,
    pub seat: usize,
    pub connected: bool,
}

pub struct Room {
    pub id: String,
    pub game_id: String,
    pub mode: String,
    pub host_id: String,
    pub seed: u64,
    pub settings: serde_json::Value,
    pub max_players: usize,
    pub turn_mode: bool,
    pub created_at: Instant,
    pub inner: Mutex<RoomInner>,
    /// Broadcast channel for serialized JSON event envelopes.
    pub tx: broadcast::Sender<BroadcastFrame>,
}

#[derive(Clone, Debug)]
pub struct BroadcastFrame {
    pub target_uid: Option<String>,
    pub json: Arc<String>,
    pub close_room: bool,
}

pub struct RoomInner {
    pub seq: u64,
    pub active_seat: usize,
    pub players: Vec<PlayerInfo>,
    pub claims: HashSet<String>,
    pub log: VecDeque<(u64, Arc<String>)>,
    pub last_activity: Instant,
    pub closed: bool,
}

pub fn now_unix_ms() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_millis() as u64
}

pub fn now_unix_secs() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_secs()
}
