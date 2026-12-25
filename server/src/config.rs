use std::collections::HashSet;
use std::net::{Ipv4Addr, SocketAddr};

use sha2::{Digest, Sha256};

#[derive(Clone, Debug)]
pub struct OAuthProviderConfig {
    pub client_id: String,
    pub client_secret: String,
    pub redirect_uri: String,
}

#[derive(Clone, Debug)]
pub struct Config {
    pub bind_addr: SocketAddr,
    pub advertise_ip: Ipv4Addr,
    pub internal_port: u16,
    pub cluster_secret: [u8; 32],
    pub cookie_domain: Option<String>,
    pub cookie_secure: bool,
    pub allowed_origins: HashSet<String>,
    pub google_oauth: Option<OAuthProviderConfig>,
    pub github_oauth: Option<OAuthProviderConfig>,
    pub dev_auth_enabled: bool,
    pub admin_uids: HashSet<String>,
    pub admin_token: Option<String>,
    pub reaper_interval_secs: u64,
    pub room_idle_ttl_secs: u64,
    pub room_max_ttl_secs: u64,
    pub max_rooms: usize,
    pub max_rooms_per_user: u8,
    pub max_players_per_room: usize,
    pub ring_buffer_size: usize,
}

impl Config {
    pub fn from_env() -> Self {
        let bind_addr: SocketAddr = env_or("BIND_ADDR", "0.0.0.0:8080")
            .parse()
            .expect("BIND_ADDR must be a valid host:port");

        let internal_port: u16 = env_or("INTERNAL_PORT", &bind_addr.port().to_string())
            .parse()
            .expect("INTERNAL_PORT must be a valid port");

        let advertise_ip: Ipv4Addr = std::env::var("ADVERTISE_IP")
            .ok()
            .and_then(|v| v.parse().ok())
            .unwrap_or_else(detect_local_ipv4);

        let raw_secret = std::env::var("CLUSTER_SECRET").unwrap_or_else(|_| {
            tracing::warn!("CLUSTER_SECRET not set; using ephemeral development secret");
            "dev-insecure-cluster-secret-change-me".to_string()
        });
        let cluster_secret: [u8; 32] = Sha256::digest(raw_secret.as_bytes()).into();

        let cookie_domain = std::env::var("COOKIE_DOMAIN")
            .ok()
            .map(|s| s.trim().to_string())
            .filter(|s| !s.is_empty());

        let cookie_secure = env_bool("COOKIE_SECURE", true);

        let allowed_origins = std::env::var("ALLOWED_ORIGINS")
            .unwrap_or_else(|_| {
                "https://games.cognotik.com,https://aol.cognotik.com,https://vp.cognotik.com"
                    .to_string()
            })
            .split(',')
            .map(|s| s.trim().trim_end_matches('/').to_string())
            .filter(|s| !s.is_empty())
            .collect();

        let public_base = env_or("PUBLIC_BASE_URL", "https://games.cognotik.com")
            .trim_end_matches('/')
            .to_string();

        let google_oauth = load_oauth(
            "GOOGLE",
            &format!("{public_base}/api/mp/auth/callback/google"),
        );
        let github_oauth = load_oauth(
            "GITHUB",
            &format!("{public_base}/api/mp/auth/callback/github"),
        );

        let dev_auth_enabled = env_bool("DEV_AUTH_ENABLED", false);

        let admin_uids = std::env::var("ADMIN_UIDS")
            .unwrap_or_default()
            .split(',')
            .map(|s| s.trim().to_string())
            .filter(|s| !s.is_empty())
            .collect();

        let admin_token = std::env::var("ADMIN_TOKEN")
            .ok()
            .map(|s| s.trim().to_string())
            .filter(|s| !s.is_empty());

        Self {
            bind_addr,
            advertise_ip,
            internal_port,
            cluster_secret,
            cookie_domain,
            cookie_secure,
            allowed_origins,
            google_oauth,
            github_oauth,
            dev_auth_enabled,
            admin_uids,
            admin_token,
            reaper_interval_secs: env_u64("REAPER_INTERVAL_SECS", 900),
            room_idle_ttl_secs: env_u64("ROOM_IDLE_TTL_SECS", 900),
            room_max_ttl_secs: env_u64("ROOM_MAX_TTL_SECS", 14_400),
            max_rooms: env_u64("MAX_ROOMS", 5_000) as usize,
            max_rooms_per_user: env_u64("MAX_ROOMS_PER_USER", 3) as u8,
            max_players_per_room: env_u64("MAX_PLAYERS_PER_ROOM", 16) as usize,
            ring_buffer_size: env_u64("RING_BUFFER_SIZE", 500) as usize,
        }
    }
}

fn load_oauth(prefix: &str, default_redirect: &str) -> Option<OAuthProviderConfig> {
    let client_id = std::env::var(format!("{prefix}_CLIENT_ID")).ok()?;
    let client_secret = std::env::var(format!("{prefix}_CLIENT_SECRET")).ok()?;
    if client_id.trim().is_empty() || client_secret.trim().is_empty() {
        return None;
    }
    let redirect_uri = std::env::var(format!("{prefix}_REDIRECT_URI"))
        .unwrap_or_else(|_| default_redirect.to_string());
    Some(OAuthProviderConfig {
        client_id,
        client_secret,
        redirect_uri,
    })
}

fn detect_local_ipv4() -> Ipv4Addr {
    // UDP connect to a non-routable address reveals the primary local interface IP without sending packets.
    if let Ok(sock) = std::net::UdpSocket::bind("0.0.0.0:0") {
        if sock.connect("10.255.255.255:1").is_ok() {
            if let Ok(SocketAddr::V4(v4)) = sock.local_addr() {
                return *v4.ip();
            }
        }
    }
    Ipv4Addr::LOCALHOST
}

fn env_or(key: &str, default: &str) -> String {
    std::env::var(key).unwrap_or_else(|_| default.to_string())
}

fn env_u64(key: &str, default: u64) -> u64 {
    std::env::var(key)
        .ok()
        .and_then(|v| v.parse().ok())
        .unwrap_or(default)
}

fn env_bool(key: &str, default: bool) -> bool {
    match std::env::var(key).ok().as_deref() {
        Some("1") | Some("true") | Some("TRUE") | Some("yes") => true,
        Some("0") | Some("false") | Some("FALSE") | Some("no") => false,
        _ => default,
    }
}
