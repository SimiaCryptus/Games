# Cognotik Games — Lightweight Multiplayer Architecture

> **Status:** Design & Requirements Specification  
> **Architecture:** Single static **Rust** HTTP + WebSocket binary behind **AWS ALB + ASG** (routed through existing CloudFront), **zero database / zero persistence**, stateless OAuth cookies, and server-tagged room IDs for horizontal routing.

---

## 1. Core Philosophy: Keep It Tiny

Cognotik Games (`games.cognotik.com`) is a static site on AWS S3 + CloudFront (`terraform/`). Adding multiplayer should introduce **exactly one active component**: a tiny, self-contained **Rust HTTP + WebSocket server** running in an AWS Auto Scaling Group (ASG) behind an Application Load Balancer (ALB).

1. **Zero Database, Zero Persistence:** Rooms live strictly in RAM and expire automatically when idle. No DynamoDB, no Postgres, no Redis, no migrations. If an instance restarts, players click "Host" again in one second.
2. **Parallel Event-Driven Games — No Real-Time Action Sync:** Avoid 60 Hz physics, rollback netcode, or PvP Pong. Each player runs their own local game instance and communicates via low-frequency room events (word claims, Tetris attacks, turn moves, score heartbeats).
3. **Link Sharing Only — No Social Features:** Players create a room, copy the URL (`?room=...`), and share it via Discord/SMS/Slack. **No chat, no friends lists, no profiles, no public lobbies, no moderation burden.**
4. **Stateless OAuth Login (Host-Only Abuse Prevention):** OAuth2 (Google / GitHub) is **only required to host (create) a room**, preventing anonymous room-creation spam. Joining via a shareable room link (`?room=...`) requires **no login** — the high-entropy room code acts as the capability key, and guests receive a stable room-scoped guest ID so reloads reclaim their seat. Single-player stays 100% anonymous and offline-capable.
5. **Server-Tagged Room Routing:** Room IDs embed a short server tag derived from the host instance's private IP, allowing an ALB + ASG to scale horizontally without Redis or shared state.

---

## 2. System Architecture

```mermaid
flowchart LR
    subgraph Browser["Browser (games.cognotik.com)"]
        Game["Game Page"]
        SDK["js/multiplayer.js + <cognotik-game-bar>"]
        Game <--> SDK
    end

    CF["Existing CloudFront\n/api/mp/* & /ws/mp/*"]
    ALB["AWS ALB\n(HTTP + WebSocket)"]

    subgraph ASG["AWS Auto Scaling Group (t4g.nano / t4g.micro)"]
        N1["Rust Node A\n(tag: a3f9)\nIn-memory Rooms"]
        N2["Rust Node B\n(tag: 7c12)\nIn-memory Rooms"]
        N1 <-->|"VPC proxy on tag miss\n(or ALB path rule)"| N2
    end

    OAuth["Google / GitHub OAuth"]

    SDK -->|"HTTPS / WSS (same-origin)"| CF
    CF --> ALB
    ALB --> N1
    ALB --> N2
    N1 -.->|"Token exchange only"| OAuth
```

### Why CloudFront Same-Origin Routing Matters Here

9+ games in this repo enforce strict `<meta http-equiv="Content-Security-Policy" content="... connect-src 'self' ...">` headers. Adding a CloudFront origin behavior on `games.cognotik.com` for `/api/mp/*` and `/ws/mp/*` pointing to the ALB means:

- **Zero CSP changes** across existing games (`connect-src 'self'` already allows `https:` and `wss:` on the same origin).
- **Zero CORS preflight overhead** for `games.cognotik.com` games (and simple `Domain=.cognotik.com` cookie sharing for `aol.cognotik.com` and `vp.cognotik.com`).
- Existing `terraform/` (`cloudfront.tf`, `route53.tf`) stays the single source of truth.

---

## 3. Scaling Without a Database: Server-Tagged Room Routing (ASG + ALB)

Because rooms are in-memory and non-persistent, all players joining a room **must reach the specific instance that created it**. Standard ALB sticky sessions are per-client (not per-room), so a second player clicking an invite link would normally be round-robined to a different node.

Embedding a **server tag** in the room ID solves this cleanly:

```text
Room ID format:  <serverTag>-<roomCode>
Example:         k4x9m2-7p2q8r
URL:             https://games.cognotik.com/games/wordsearch/?mode=hex&size=12&room=k4x9m2-7p2q8r
```

### Three Ways to Route `<serverTag>` Behind an AWS ALB

| Routing Strategy                                                    | How It Works                                                                                                                                                                                                                                                                                                                                     | Pros                                                                                                                                                            | Cons                                                                                                                         |
| :------------------------------------------------------------------ | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------- |
| **Option 1: Obfuscated IP Tag + VPC WebSocket Proxy (Recommended)** | At boot, each node encodes its 4-byte VPC private IPv4 (`10.0.x.y`) using a tiny symmetric Feistel/XOR with a cluster secret → 6-char Base32 `serverTag`. Any node receiving `/ws/<tag>-<code>` decodes the owner's private IP in O(1): if local, handle directly; if remote, transparently proxy the HTTP/WS stream over the VPC (~0.3 ms hop). | **Zero AWS API calls, zero ALB rule limits, zero service discovery.** Standard 1-ALB + 1-Target-Group + 1-ASG Terraform setup. Works from 1 node to 100+ nodes. | Remote joins take 1 internal VPC hop (negligible for non-realtime events).                                                   |
| **Option 2: Hash of IP + ALB Path-Based Listener Rules**            | On boot, each instance hashes its IP (`tag = sha256(ip)[0..6]`), creates/registers a dedicated Target Group + ALB listener rule `/ws/mp/<tag>/*` & `/api/mp/rooms/<tag>/*` pointing to itself, and cleans up on shutdown.                                                                                                                        | Direct 0-hop routing at the ALB layer.                                                                                                                          | ALB caps at **100 listener rules**; requires EC2 IAM permissions to mutate ALB rules and handle stale-rule cleanup on crash. |
| **Option 3: Single Node First (`ASG min=1, max=1`)**                | Run a single `t4g.nano` (~$3.50/mo) in an ASG (auto-heals on failure). Still generate `<serverTag>-<roomCode>` from Day 1 so Option 1 can be enabled simply by increasing `max_size`.                                                                                                                                                            | **Simplest possible Day 1 deployment.** A single Rust process handles 10,000+ concurrent WebSockets in < 50 MB RAM.                                             | Single instance restarts briefly drop active rooms (acceptable since rooms are non-persistent).                              |

**Recommendation:** Ship **Option 3 (`min=1, max=1`) + Option 1's 40-line VPC proxy** built into the binary. Day 1 has zero multi-node complexity and costs ~$3.50/month (plus ALB, or even a single EC2 with CloudFront HTTPS origin if you want to skip ALB's ~$16/mo base cost until needed); scaling out later is literally changing `desired_capacity = 2` in Terraform.

> **Cost note on AWS ELB/ALB:** An AWS ALB has a ~$16–$18/month fixed minimum charge even at zero traffic. If you want ultra-low fixed cost at launch, CloudFront can point directly to an Elastic IP / EC2 instance (with TLS via Caddy or ACM on ALB later), or use ALB from Day 1 if ~$20/month total is fine for turnkey ASG health checks and zero-config TLS.

---

## 4. The Rust Server Design

### Why Rust?

- **Tiny footprint:** ~5–10 MB static binary, ~5–15 MB idle RAM, zero garbage-collector pauses — fits comfortably on the cheapest ARM64 `t4g.nano` (512 MB RAM) with headroom for thousands of concurrent WebSockets.
- **Zero runtime dependencies on the host:** Drop one binary onto Amazon Linux / Alpine / scratch container.
- **Minimal crate set (6 core dependencies):**
  - `axum` (with `ws` feature) — HTTP routes + WebSockets on `tokio` + `hyper`
  - `serde` / `serde_json` — event envelope & room metadata serialization
  - `reqwest` (rustls-tls, no OpenSSL) — OAuth2 token exchange with Google/GitHub
  - `hmac` + `sha2` — stateless signed session cookies & IP tag obfuscation
  - `dashmap` — concurrent in-memory `room_id -> Room` map
  - `rand` — cryptographic room codes & OAuth state nonces

_(Go with `net/http` + `coder/websocket` is the only comparable ultra-lightweight alternative: slightly faster compile times and ~25 MB RAM vs Rust's ~10 MB; Rust gives stronger type/concurrency safety and even lower memory.)_

### In-Memory Data Model (~50 Lines of State)

```rust
struct AppState {
    node_tag: String,                  // Obfuscated private IP tag
    cluster_secret: [u8; 32],          // For cookie HMAC & IP tag XOR
    rooms: DashMap<String, Arc<Room>>, // Keyed by "<node_tag>-<room_code>"
    user_rooms: DashMap<String, u8>,   // Per-user active room count (abuse cap)
    banned_uids: DashMap<String, Instant>, // Temporary in-memory bans (admin)
    draining: AtomicBool,              // Admin toggle: reject new rooms before scale-in
}

struct Room {
    id: String,
    game_id: String,
    mode: String,
    host_id: String,
    seed: u64,
    settings: serde_json::Value,       // Opaque game URL settings JSON
    max_players: usize,
    turn_mode: bool,
    inner: Mutex<RoomInner>,
    tx: broadcast::Sender<Arc<String>>, // Fan-out channel to all sockets in room
}

struct RoomInner {
    seq: u64,                          // Monotonic event sequence number
    active_seat: usize,                // Used only when turn_mode == true
    players: Vec<Player>,              // Connected & recently seen players
    claims: HashSet<String>,           // Atomic first-writer-wins keys (e.g. "word:QUARTZ")
    log: VecDeque<(u64, Arc<String>)>, // Bounded ring buffer (e.g. last 500 events)
    last_activity: Instant,            // Swept every 900s (15 min) background task
}
```

### Built-In Event Bus Primitives (Zero Game Logic on Server)

Every room event uses one flat JSON envelope:

```json
{
  "seq": 42,
  "ts": 1765396512340,
  "senderId": "u_8f3a1c",
  "type": "word:claim",
  "targetId": null,
  "claimKey": "word:QUARTZ",
  "payload": { "word": "QUARTZ" }
}
```

The server stays completely game-agnostic and enforces only **four generic primitives**:

1. **Monotonic `seq`:** Server stamps `seq = inner.seq + 1` before broadcast so all clients agree on event order.
2. **In-memory ring buffer (`?since=seq`):** Reconnecting tabs catch up immediately without server-side game simulation.
3. **Atomic `claimKey`:** If `claimKey` is present and already in `room.claims`, reject with `409 already_claimed`; otherwise insert and broadcast. Solves simultaneous claims in communal Wordsearch or MineMiner in ~5 lines of code.
4. **Optional `turnMode`:** If enabled on the room, only `players[active_seat]` may send `turn:move` events; `endTurn: true` advances `active_seat`.

---

## 5. Authentication & Abuse Prevention (Stateless)

Authentication exists solely to stop anonymous bots from flooding rooms or abusing the relay.

### Stateless OAuth2 Flow

1. User clicks **Sign In** in `<cognotik-game-bar>` → navigates to `GET /api/mp/auth/login/google?returnTo=<current_url>` (or `/github`).
2. Server sets a short-lived signed `oauth_state` cookie and redirects to Google/GitHub OAuth.
3. Callback `GET /api/mp/auth/callback/:provider` exchanges the authorization code for the user's `sub` and `name`.
4. Server derives an opaque `userId = hex(hmac(secret, provider + ":" + sub))[0..16]` (no PII stored anywhere!) and sets a signed cookie:
   - `cognotik_mp_session=<base64(json_payload)>.<hmac_sha256_sig>`
   - Payload: `{ "uid": "u_8f3a1c", "name": "Alex", "exp": 1766000000 }` (7-day expiry).
   - Flags: `HttpOnly; Secure; SameSite=Lax; Domain=.cognotik.com; Path=/`.
5. On WebSocket upgrade (`/ws/mp/rooms/:roomId`), the browser automatically sends the `HttpOnly` cookie on same-origin / `.cognotik.com` requests! Server verifies the HMAC signature + `Origin` header (`https://games.cognotik.com`, `https://aol.cognotik.com`, `https://vp.cognotik.com`) — **no extra WS ticket round-trip even required** when same-origin!

### Built-In Abuse Guardrails (All In-Memory)

| Guardrail                 | Limit                                                                                        |
| :------------------------ | :------------------------------------------------------------------------------------------- |
| **Auth required (host)**  | Must hold valid signed session cookie to **create** a room; guests join via link capability  |
| **Origin check**          | Reject WebSocket upgrades from untrusted `Origin` headers (prevents CSWSH)                   |
| **Active rooms per user** | Max **3 active rooms** per `uid`                                                             |
| **Players per room**      | Max **16 players** (game default 2–8)                                                        |
| **Event rate limit**      | Per-socket token bucket: **10 events/sec sustained, burst 25** (disconnect on abuse)         |
| **Payload cap**           | Max **4 KB per WebSocket frame** (16 KB for host `state:snapshot`)                           |
| **Room TTL reaper**       | Background task every **900s (15 min)** drops rooms idle > **900s** (or > **4 hours** total) |
| **Global memory cap**     | Hard cap e.g. **5,000 rooms per node** (returns `503` instead of OOMing)                     |

---

## 6. Minimal API & Shared Client SDK

### HTTP & WebSocket Endpoints (6 Routes Total)

| Route                             | Method | Purpose                                                                             |
| :-------------------------------- | :----- | :---------------------------------------------------------------------------------- |
| `/healthz`                        | `GET`  | ALB health check (`200 OK` + active room/socket counts)                             |
| `/api/mp/auth/login/:provider`    | `GET`  | Start Google or GitHub OAuth flow (`?returnTo=...`)                                 |
| `/api/mp/auth/callback/:provider` | `GET`  | Verify OAuth, set signed `.cognotik.com` cookie, redirect back                      |
| `/api/mp/auth/me`                 | `GET`  | Return `{ uid, name }` from cookie or `401`                                         |
| `/api/mp/rooms`                   | `POST` | Create room `{ gameId, mode, settings, seed, maxPlayers, turnMode }` → `{ roomId }` |
| `/ws/mp/rooms/:roomId?since=0`    | `WSS`  | Join room (proxied if tag != local node), replay missed events, stream live events  |

### Shared Browser Runtime (`js/multiplayer.js` + `<cognotik-game-bar>`)

- Zero-dependency script loaded lazily only when `?room=` is in the URL or the user opens the **Multiplayer** menu in `<cognotik-game-bar>`.
- `<cognotik-game-bar>` handles Sign-In, Host Room, Copy Invite Link (`?room=<id>` + Standard 1 URL settings), and the live player roster.
- Each game integrates with a ~30-line adapter:

```js
window.CognotikMultiplayer.registerGame({
  gameId: 'wordsearch',
  modes: [{ id: 'communal', label: 'Communal Hunt', minPlayers: 2, maxPlayers: 8 }],
  getSettings: () => ({ grid: state.gridType, size: state.size, difficulty: state.difficulty }),
  applyRoomConfig: ({ settings, seed, mode }) => startSeededGame({ ...settings, seed, mode }),
  onEvent: (ev) => {
    if (ev.type === 'word:claim') markWordFound(ev.payload.word, ev.senderId);
  },
});

// Send an event:
window.CognotikMultiplayer.send('word:claim', { word }, { claimKey: `word:${word}` });
```

---

## 7. Management Interface

Even a tiny, non-persistent relay needs an operational control plane for monitoring, abuse response, and graceful deploys/scale-in. Keep it **embedded directly inside the Rust binary** (a single static HTML/JS page via `include_str!` + a few JSON endpoints — zero extra services or build pipelines).

### Admin Access Control

- **Browser UI (`/api/mp/admin`):** Reuses the exact same signed OAuth session cookie, checked against an `ADMIN_UIDS` environment variable (from AWS SSM). Non-admin requests return `403`.
- **CLI / Automation (`/api/mp/admin/*`):** Optionally accepts `Authorization: Bearer <ADMIN_TOKEN>` (from SSM) for health checks, deploy scripts, or quick `curl` commands.
- **Multi-Node Targeting:** Passing `?node=<serverTag>` reuses the same internal VPC proxy from Section 3 so an operator can inspect or drain any specific ASG instance through the ALB.

### Management Endpoints & Capabilities

| Route                         | Method   | Purpose                                                                                            |
| :---------------------------- | :------- | :------------------------------------------------------------------------------------------------- |
| `/api/mp/admin`               | `GET`    | Embedded lightweight HTML/JS dashboard (auto-refreshes stats, room table, kick/ban/drain buttons)  |
| `/api/mp/admin/stats`         | `GET`    | Node tag, uptime, RSS memory, active rooms, open WebSockets, events/sec, OAuth logins, drop counts |
| `/api/mp/admin/rooms`         | `GET`    | List active rooms (`roomId`, `gameId`, `mode`, player count, `seq`, idle seconds)                  |
| `/api/mp/admin/rooms/:roomId` | `DELETE` | Force-close a room and disconnect its sockets (with `sys:room_closed` notice)                      |
| `/api/mp/admin/bans`          | `GET`    | List currently active temporary bans (`uid`, `expiresAt`)                                          |
| `/api/mp/admin/bans/:uid`     | `POST`   | Temporarily ban a `uid` (default TTL e.g. 24h) and immediately disconnect their active sockets     |
| `/api/mp/admin/bans/:uid`     | `DELETE` | Remove a ban                                                                                       |
| `/api/mp/admin/drain`         | `POST`   | Toggle `draining` mode: stop accepting `POST /api/mp/rooms` on this node while active games finish |

> **Why `drain` mode matters:** Because rooms are in-memory, toggling `drain` before a deploy or ASG scale-in lets active games finish naturally while the ALB routes new room creations to healthy non-draining nodes.

---

## 8. Per-Game Multiplayer Designs (All 20 Games)

Every game uses one of four event-driven patterns over the same event bus:

1. **Communal / Co-op Shared Board** — Shared seed; players claim/modify board elements (`claimKey` prevents races).
2. **Parallel Attack ("VS")** — Independent parallel runs on a shared seed; score/combo milestones emit discrete attacks to rivals.
3. **Turn-Based Shared Board** — Strict turn lock (`turnMode: true`); each move is a single deterministic event.
4. **Seeded Race** — Independent runs on the same seed; broadcast periodic progress % and finish results.

| Game (`id`)                                     | Pattern                              | Players | Tailored Multiplayer Design & Key Events                                                                                                        | Priority     |
| :---------------------------------------------- | :----------------------------------- | :------ | :---------------------------------------------------------------------------------------------------------------------------------------------- | :----------- |
| **Wordsearch** (`wordsearch`)                   | **1. Communal**                      | 2–8     | Shared seeded grid (square/hex). `word:claim` with `claimKey: word` awards first finder and highlights in their color for everyone.             | **Phase 1**  |
| **Chromatic Tetris** (`chromatic-tetris`)       | **2. Parallel Attack**               | 2–6     | Shared piece-bag seed. 2/3/4-line clears & combos send `attack:garbage` (`{ lines, holeCol }`); 1 Hz `state:summary` drives rival stack meters. | **Phase 1**  |
| **3D Checkers** (`3d-checkers`)                 | **3. Turn-Based**                    | 2       | `turnMode: true`. Moves emit `turn:move` (`{ from, to, captures, endTurn }`). Reconnect replays move log.                                       | **Phase 1**  |
| **Bridges** (`bridges`)                         | **3. Turn-Based**                    | 2–4     | `turnMode: true`. `tile:place` broadcasts claimed tile + pattern across the 3D board.                                                           | **Phase 1**  |
| **Troggle** (`troggle`)                         | **1. Communal** / **4. Race**        | 2–8     | Shared 3D letter cube + timer. Classic Boggle (`round:submit`, duplicates cancel) or Communal Blitz (`word:claim`).                             | **Phase 2**  |
| **MineMiner** (`mineminer`)                     | **1. Communal** / **4. Race**        | 2–6     | Co-op 3D vault dig (`voxel:dig`, `voxel:flag` with coordinate `claimKey`) or parallel speedrun race.                                            | **Phase 2**  |
| **Number Crush** (`number-crush`)               | **2. Parallel Attack**               | 2–6     | Shared honeycomb seed. Big chains send `attack:lock_tiles` to rival boards.                                                                     | **Phase 2**  |
| **0x800** (`0x800`)                             | **2. Parallel Attack** / **4. Race** | 2–6     | Shared seed race to `0x800`. Optional VS: hitting `0x40`/`0x80`/`0x100` sends `attack:junk_tile`.                                               | **Phase 2**  |
| **Tic-Tac-Mole** (`tic-tac-mole`)               | **2. Parallel Attack**               | 2–4     | Parallel survival; streaks send `attack:speed_up` or `attack:spawn_board` to opponents.                                                         | **Phase 2**  |
| **Chromatic Breakout** (`chromatic-breakout`)   | **2. Parallel Attack**               | 2–4     | Parallel brick-breaking; combos send `attack:push_row` or `attack:gravity_pulse`.                                                               | **Phase 2**  |
| **Angry Cannons** (`angry-cannons`)             | **3. Turn-Based** / **4. Race**      | 2–4     | Shared 3D fortress; alternating cannon shots (`shot:fire`) or parallel fewest-shots challenge.                                                  | **Phase 2**  |
| **Stereo Arcade** (`stereo-arcade`)             | **3. Turn-Based** / **4. Race**      | 2–4     | Tic-Tac-Toe (`turn:move`), Word Hunt (`word:claim`), Maze/Shape Race (`stage:clear`). Skip PvP Pong.                                            | **Phase 3**  |
| **Arithmetic Dynamics** (`arithmatic-dynamics`) | **4. Seeded Race**                   | 2–8     | Math Golf on same expression tree; broadcast `puzzle:solved` with move count & time.                                                            | **Phase 3**  |
| **Marching Orders** (`marching-orders`)         | **4. Seeded Race**                   | 2–4     | Parallel fortress run; compare troops saved, signs placed, and time (`level:result`).                                                           | **Phase 3**  |
| **Chromatic Dash** (`chromatic-dash`)           | **4. Seeded Race**                   | 2–8     | Same course; 1 Hz `progress:pct` shows live rival progress bars at top of screen.                                                               | **Phase 3**  |
| **Squirrely** (`squirrely`)                     | **4. Seeded Race**                   | 2–4     | Synchronized traffic seed; broadcast `hollow:filled` and `score:update`.                                                                        | **Phase 3**  |
| **Tomb Crawler** (`tomb-crawler`)               | **4. Seeded Race**                   | 2–4     | Shared tomb seed; broadcast `depth:reached` and `gold:collected`.                                                                               | **Phase 3**  |
| **The Arcade of Life** (`arcade-of-life`)       | **2. Parallel Attack**               | 2       | Parallel CA defense on `aol.cognotik.com`; cleared waves emit `attack:missile_salvo`.                                                           | **Phase 3**  |
| **Vocal Parkour** (`vocal-parkour`)             | **4. Seeded Race**                   | 2–4     | Same track on `vp.cognotik.com`; broadcast `score:update` (zero audio leaves device).                                                           | **Phase 3**  |
| **Labrek Space Mining** (`labrek-space-mining`) | **4. Seeded Race**                   | 1–4     | Optional timed survival challenge (`asteroid:survived`) on shared asteroid URL blueprint.                                                       | **Optional** |

---

## 9. Alternatives Considered & Why We Skipped Them

| Alternative                                                       | Why Skipped                                                                                                                                                             |
| :---------------------------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **AWS Serverless (API Gateway WS + Lambda + DynamoDB + Cognito)** | Too many moving parts and Terraform glue for ephemeral rooms; requires DynamoDB just to track socket IDs.                                                               |
| **Cloudflare Workers + Durable Objects**                          | Great actor model, but adds a second cloud vendor outside the existing AWS + Terraform setup.                                                                           |
| **Supabase / Firebase**                                           | Adds vendor lock-in, heavy client SDKs, CSP changes across all games, and free-tier connection caps / 7-day auto-pause.                                                 |
| **WebRTC P2P**                                                    | Still requires an auth + signaling server, breaks on symmetric NATs without paid TURN relays, exposes player IPs, and lacks a neutral sequencer for `claimKey` / turns. |

---

## 10. Phased Implementation Plan

1. **Phase 0 — Rust Server + Management UI + Terraform + Shared SDK:**
   - Scaffold `server/` (single Rust crate with `axum`, Google/GitHub OAuth, stateless HMAC cookies, in-memory rooms with 900s reaper, `claimKey`/`turnMode`, obfuscated-IP VPC proxy, and embedded `/api/mp/admin` management UI).
   - Add Terraform module (`terraform/multiplayer.tf`) for ASG (`t4g.nano`, `min=1, max=1` initially), ALB, SSM secrets (`CLUSTER_SECRET`, `ADMIN_UIDS`, OAuth client IDs/secrets), and CloudFront `/api/mp/*` + `/ws/mp/*` behaviors.
   - Add `js/multiplayer.js` and the **Multiplayer** menu in `js/game-bar.js`.
2. **Phase 1 — Pilot on 3 Reference Games:**
   - **Wordsearch** (communal `claimKey`), **Chromatic Tetris** (parallel attack), and **3D Checkers** or **Bridges** (turn-based `turnMode`).
   - Verify end-to-end with two Playwright browser contexts against `cargo run` locally.
3. **Phase 2 — Expand to Remaining Games:**
   - Roll out adapters to Tier 2/3 games and add optional `multiplayer` metadata to `manifest.json`.
