# Cognotik Games — Multiplayer Operations & Integration Guide

This guide documents the live multiplayer stack for [`games.cognotik.com`](https://games.cognotik.com/): how the Rust relay server is built and deployed on AWS, how to configure OAuth and admin access via SSM, how to operate and monitor nodes, and how to integrate new games using the shared `window.CognotikMultiplayer` SDK.

> For the broader design rationale and per-game catalog roadmap across all 20 games, see [`multiplayer.md`](../multiplayer.md).  
> For the first reference game implementation, see [`games/3d-checkers/multiplayer.md`](../games/3d-checkers/multiplayer.md).

---

## 1. System Overview

Cognotik Games multiplayer uses a **parallel, event-driven model** backed by a single zero-database **Rust HTTP + WebSocket server** (`server/`) running in an AWS Auto Scaling Group behind an Application Load Balancer, routed same-origin through the existing CloudFront distribution.

```mermaid
flowchart LR
    Browser["Browser (games.cognotik.com)\njs/multiplayer.js + Game Adapter"]
    CF["CloudFront (E3GDFNEREGH448)\n/api/mp/* & /ws/mp/*"]
    ALB["AWS ALB (cognotik-mp-alb)"]
    ASG["AWS ASG (cognotik-mp-asg)\nt3.nano · Amazon Linux 2023"]
    S3["Private S3 Artifacts\ngames-cognotik-com-mp-artifacts"]
    SSM["AWS SSM Parameter Store\n/cognotik/mp/*"]
    OAuth["Google / GitHub OAuth2"]

    Browser -->|"HTTPS / WSS (same-origin)"| CF
    CF --> ALB
    ALB --> ASG
    ASG -.->|"Boot: fetch binary"| S3
    ASG -.->|"Boot: load secrets"| SSM
    ASG -.->|"Token exchange"| OAuth
```

### Key Characteristics

- **Zero Database / Zero Persistence:** Rooms, player rosters, claim locks, and 500-event ring buffers live strictly in RAM. A background reaper sweeps rooms idle longer than **900s (15 min)** (hard cap 4 hours).
- **Stateless OAuth Sessions (Host-Only Login):** Google/GitHub OAuth is **only required to host (create) a room** (`POST /api/mp/rooms`). It mints an HMAC-SHA256 signed `HttpOnly; Secure; SameSite=Lax` cookie (`cognotik_mp_session`) scoped to `.cognotik.com`. Joining via an invite link (`?room=<8charTag>-<8charCode>`) requires **no login** — the high-entropy link acts as the secret key, and guests receive a stable room-scoped `g_...` ID so page reloads reclaim their seat.
- **Horizontal Scaling Without Redis:** Every room ID is prefixed with an 8-character obfuscated+checksummed IPv4 server tag (`<serverTag>-<8charCode>`). If a player lands on a different ASG node, that node decodes the owner's private IP in O(1) and transparently proxies the HTTP/WebSocket stream over the VPC on port `8080`.
- **Same-Origin CSP Compatibility:** Because CloudFront routes `/api/mp/*` and `/ws/mp/*` on `games.cognotik.com`, games with strict `connect-src 'self'` CSP headers require zero changes.
- **Offline Single-Player Isolation:** `js/multiplayer.js` makes zero network calls unless `?room=` is in the URL or the player clicks the **Multiplayer** pill.

---

## 2. Repository Map

| Path                                                                              | Purpose                                                                           |
| :-------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------- |
| [`server/src/main.rs`](../server/src/main.rs)                                     | Axum router, `/healthz`, graceful shutdown, and integration test suite            |
| [`server/src/config.rs`](../server/src/config.rs)                                 | Environment-driven configuration & local IPv4 auto-detection                      |
| [`server/src/crypto.rs`](../server/src/crypto.rs)                                 | Crockford Base32 codes, obfuscated IPv4 server tags, HMAC cookies, opaque `uid`s  |
| [`server/src/auth.rs`](../server/src/auth.rs)                                     | Stateless Google/GitHub/Dev OAuth2, `Origin` CSWSH checks, admin auth             |
| [`server/src/room.rs`](../server/src/room.rs)                                     | Room CRUD, WebSocket event bus, token-bucket rate limiter, `claimKey`, `turnMode` |
| [`server/src/proxy.rs`](../server/src/proxy.rs)                                   | Transparent 1-hop VPC HTTP & WebSocket proxy for cross-node rooms & `?node=`      |
| [`server/src/admin.rs`](../server/src/admin.rs) & `admin.html`                    | Embedded management dashboard (`/api/mp/admin`) & JSON admin API                  |
| [`terraform/multiplayer.tf`](../terraform/multiplayer.tf)                         | AWS ASG (`t3.nano`), ALB, IAM profile, SGs, SSM secrets, S3 artifacts bucket      |
| [`terraform/cloudfront.tf`](../terraform/cloudfront.tf)                           | CloudFront `alb-mp` origin and `/api/mp/*` + `/ws/mp/*` cache behaviors           |
| [`scripts/deploy-mp-server.sh`](../scripts/deploy-mp-server.sh)                   | Static musl build → S3 upload → ASG rolling instance refresh                      |
| [`js/multiplayer.js`](../js/multiplayer.js)                                       | Shared zero-dependency client SDK (`window.CognotikMultiplayer`) & Shadow DOM UI  |
| [`games/3d-checkers/src/multiplayer.js`](../games/3d-checkers/src/multiplayer.js) | Reference 2P turn-based adapter for 3D Checkers                                   |

---

## 3. AWS Infrastructure & Deployment

### 3.1 Provisioned AWS Resources (`terraform/multiplayer.tf`)

| Resource                      | Name / Value                                              | Notes                                                                     |
| :---------------------------- | :-------------------------------------------------------- | :------------------------------------------------------------------------ |
| **Auto Scaling Group**        | `cognotik-mp-asg`                                         | `t3.nano` (Amazon Linux 2023 `x86_64`), `min=1`, `max=2`, `desired=1`     |
| **Application Load Balancer** | `cognotik-mp-alb`                                         | HTTP :80 → TG :8080 (`/healthz`), `idle_timeout = 300s`                   |
| **ALB Security Group**        | `cognotik-mp-alb-sg`                                      | Inbound :80 restricted to `com.amazonaws.global.cloudfront.origin-facing` |
| **EC2 Security Group**        | `cognotik-mp-node-sg`                                     | Inbound :8080 from ALB SG + `self` (VPC peer proxying)                    |
| **Artifacts Bucket**          | `games-cognotik-com-mp-artifacts`                         | Private S3 bucket; isolated from website `s3-sync.cjs --prune`            |
| **IAM Instance Profile**      | `cognotik-mp-node-profile`                                | Read-only S3 artifacts + SSM `/cognotik/mp/*` + SSM Session Manager       |
| **SSM Auto-Secrets**          | `/cognotik/mp/CLUSTER_SECRET`, `/cognotik/mp/ADMIN_TOKEN` | Generated via `random_password` on first `terraform apply`                |

### 3.2 Deploying a New Server Binary

Use [`scripts/deploy-mp-server.sh`](../scripts/deploy-mp-server.sh) whenever `server/` changes:

```bash
./scripts/deploy-mp-server.sh
```

This script:

1. Compiles a static Linux musl release binary (~3.9 MiB) using `x86_64-unknown-linux-musl` or Docker (`rust:1.89-alpine`) so it has zero glibc version dependency on Amazon Linux 2023.
2. Uploads it to `s3://games-cognotik-com-mp-artifacts/cognotik-mp-server`.
3. Starts an ASG rolling instance refresh (`MinHealthyPercentage: 50`, `InstanceWarmup: 60`).

Monitor rollout status:

```bash
aws autoscaling describe-instance-refreshes \
  --region us-east-1 \
  --auto-scaling-group-name cognotik-mp-asg \
  --max-records 1
```

### 3.3 Deploying Infrastructure Changes

```bash
terraform -chdir=terraform plan
terraform -chdir=terraform apply
```

### 3.4 Deploying Frontend Changes (`js/multiplayer.js` & Games)

```bash
# Full site deploy (builds manifest, applies game bar, syncs S3, invalidates CloudFront)
./scripts/deploy.sh

# Or targeted upload for just multiplayer.js + 3d-checkers:
aws s3 cp js/multiplayer.js s3://games.cognotik.com/js/multiplayer.js \
  --content-type application/javascript --region us-east-1
aws s3 sync games/3d-checkers/ s3://games.cognotik.com/games/3d-checkers/ \
  --exclude ".git/*" --exclude "node_modules/*" --exclude "e2e/*" --exclude "demo/*" \
  --region us-east-1
aws cloudfront create-invalidation \
  --distribution-id E3GDFNEREGH448 \
  --paths "/js/multiplayer.js" "/games/3d-checkers/*"
```

---

## 4. OAuth & Admin Setup (SSM Parameter Store)

At boot, EC2 `user_data` reads all parameters under `/cognotik/mp/*` into `/etc/cognotik-mp/env` (`chmod 0600`) and starts `cognotik-mp.service`.

### Step 1 — Configure Callback URLs in Your OAuth Provider(s)

- **Google Cloud Console** (APIs & Services → Credentials → OAuth 2.0 Client ID):
  - **Authorized JavaScript origins:** `https://games.cognotik.com`
  - **Authorized redirect URIs:** `https://games.cognotik.com/api/mp/auth/callback/google`
- **GitHub** (Settings → Developer settings → OAuth Apps):
  - **Homepage URL:** `https://games.cognotik.com`
  - **Authorization callback URL:** `https://games.cognotik.com/api/mp/auth/callback/github`

### Step 2 — Store OAuth Credentials in SSM

```bash
# Google OAuth
aws ssm put-parameter --region us-east-1 --overwrite \
  --name "/cognotik/mp/GOOGLE_CLIENT_ID" --type "String" \
  --value "YOUR_GOOGLE_CLIENT_ID"

aws ssm put-parameter --region us-east-1 --overwrite \
  --name "/cognotik/mp/GOOGLE_CLIENT_SECRET" --type "SecureString" \
  --value "YOUR_GOOGLE_CLIENT_SECRET"

# GitHub OAuth (optional)
aws ssm put-parameter --region us-east-1 --overwrite \
  --name "/cognotik/mp/GITHUB_CLIENT_ID" --type "String" \
  --value "YOUR_GITHUB_CLIENT_ID"

aws ssm put-parameter --region us-east-1 --overwrite \
  --name "/cognotik/mp/GITHUB_CLIENT_SECRET" --type "SecureString" \
  --value "YOUR_GITHUB_CLIENT_SECRET"
```

### Step 3 — Refresh the ASG to Load New Secrets

```bash
aws autoscaling start-instance-refresh \
  --region us-east-1 \
  --auto-scaling-group-name cognotik-mp-asg \
  --preferences '{"MinHealthyPercentage":50,"InstanceWarmup":60}'
```

### Step 4 — Grant Yourself Browser Admin Access (`/api/mp/admin`)

The server derives an opaque `uid` (`u_<16 hex chars>`) from `HMAC(CLUSTER_SECRET, provider:sub)` and never stores emails.

1. Sign in via **Multiplayer** on `https://games.cognotik.com/games/3d-checkers/index.html`.
2. Visit [`https://games.cognotik.com/api/mp/auth/me`](https://games.cognotik.com/api/mp/auth/me) and copy your `uid`.
3. Save it to `/cognotik/mp/ADMIN_UIDS` (comma-separated for multiple admins) and trigger an ASG refresh:

```bash
aws ssm put-parameter --region us-east-1 --overwrite \
  --name "/cognotik/mp/ADMIN_UIDS" --type "String" \
  --value "u_xxxxxxxxxxxxxxxx"

aws autoscaling start-instance-refresh \
  --region us-east-1 \
  --auto-scaling-group-name cognotik-mp-asg \
  --preferences '{"MinHealthyPercentage":50,"InstanceWarmup":60}'
```

4. Open [`https://games.cognotik.com/api/mp/admin`](https://games.cognotik.com/api/mp/admin) in your browser.

---

## 5. Operations, Monitoring & Management Interface

### 5.1 Embedded Dashboard & Admin API

All admin endpoints accept either an admin OAuth cookie (`ADMIN_UIDS`) or `Authorization: Bearer <ADMIN_TOKEN>` (stored in SSM at `/cognotik/mp/ADMIN_TOKEN`). Append `?node=<serverTag>` to any endpoint to target a specific ASG node through the VPC proxy.

| Endpoint                      | Method   | Description                                                              |
| :---------------------------- | :------- | :----------------------------------------------------------------------- |
| `/api/mp/admin`               | `GET`    | Embedded dark-mode HTML/JS dashboard (auto-refreshes every 5s)           |
| `/api/mp/admin/stats`         | `GET`    | `nodeTag`, `draining`, `uptimeSecs`, `rssMb`, rooms, sockets, events     |
| `/api/mp/admin/rooms`         | `GET`    | Active rooms (`roomId`, `gameId`, `mode`, player counts, `seq`, idle)    |
| `/api/mp/admin/rooms/:roomId` | `DELETE` | Force-close a room and broadcast `sys:room_closed`                       |
| `/api/mp/admin/bans`          | `GET`    | List active temporary in-memory bans                                     |
| `/api/mp/admin/bans/:uid`     | `POST`   | Ban a `uid` (`{"ttlSecs": 86400}`) and kick active sockets immediately   |
| `/api/mp/admin/bans/:uid`     | `DELETE` | Unban a `uid`                                                            |
| `/api/mp/admin/drain`         | `POST`   | Toggle drain mode (`{"draining": true}` returns 503 on new room creates) |

### 5.2 Quick CLI Checks

```bash
# Fetch live stats with the SSM admin bearer token
ADMIN_TOKEN=$(aws ssm get-parameter --region us-east-1 \
  --name "/cognotik/mp/ADMIN_TOKEN" --with-decryption \
  --query "Parameter.Value" --output text)

curl -sS -H "Authorization: Bearer $ADMIN_TOKEN" \
  https://games.cognotik.com/api/mp/admin/stats | jq

# Check ALB target health
aws elbv2 describe-target-health --region us-east-1 \
  --target-group-arn "$(aws elbv2 describe-target-groups --region us-east-1 \
    --names cognotik-mp-tg --query 'TargetGroups[0].TargetGroupArn' --output text)"

# Connect to a node shell via SSM Session Manager (no SSH key or port 22 needed)
aws ssm start-session --region us-east-1 --target <INSTANCE_ID>
# Inside the node:
sudo journalctl -u cognotik-mp -f
```

### 5.3 Scaling Out

To scale beyond a single `t3.nano`, increase `mp_asg_desired` and `mp_asg_max` in Terraform (e.g., `mp_asg_desired = 2`, `mp_asg_max = 4`). No code or database changes are needed — the server-tagged room IDs and 1-hop VPC proxy handle multi-node routing automatically.

---

## 6. Local Development & Testing

### Running the Server Locally

```bash
cd server
cargo test

DEV_AUTH_ENABLED=true \
COOKIE_SECURE=false \
ADMIN_TOKEN=dev-admin \
cargo run
```

With `DEV_AUTH_ENABLED=true`, the Multiplayer UI displays a **Dev Sign-In (Local)** button (hitting `/api/mp/auth/login/dev?name=...`) so you can test two players in separate browser profiles or incognito windows without real OAuth credentials.

### Built-In Server Limits & Guardrails

| Guardrail             | Default                                   | Env Override           |
| :-------------------- | :---------------------------------------- | :--------------------- |
| Room idle reaper      | Every **900s (15 min)**                   | `REAPER_INTERVAL_SECS` |
| Room idle TTL         | **900s (15 min)**                         | `ROOM_IDLE_TTL_SECS`   |
| Room max lifetime     | **14400s (4 hours)**                      | `ROOM_MAX_TTL_SECS`    |
| Max rooms / node      | **5,000**                                 | `MAX_ROOMS`            |
| Max rooms / user      | **3**                                     | `MAX_ROOMS_PER_USER`   |
| Max players / room    | **16** (game-configurable 2–16)           | `MAX_PLAYERS_PER_ROOM` |
| Ring buffer size      | **500 events** per room                   | `RING_BUFFER_SIZE`     |
| Per-socket rate limit | **10 events/sec** (burst **25**)          | Built-in token bucket  |
| Max frame payload     | **4 KB** (**16 KB** for `state:snapshot`) | Built-in WS limit      |

---

## 7. Integrating a Game with `js/multiplayer.js`

To add multiplayer to another game under `games/<game>/`:

1. **Include the shared SDK** in `games/<game>/index.html` (outside the managed `cognotik:game-bar` block):

   ```html
   <script src="/js/multiplayer.js" defer></script>
   ```

2. **Create `games/<game>/src/multiplayer.js`** and register with `window.CognotikMultiplayer.registerGame(...)`:

   ```js
   window.CognotikMultiplayer.registerGame({
     gameId: 'my-game',
     modes: [
       { id: 'duel', label: 'Online Duel (2P)', minPlayers: 2, maxPlayers: 2, turnMode: true },
     ],
     getSettings: () => ({
       /* board/rule settings only; keep camera/theme local */
     }),
     applyRoomConfig: ({ roomId, mode, settings, seed, myUid, players }) => {
       /* initialize deterministic seeded game */
     },
     onPresence: ({ players, activeSeat }) => {
       /* update player roster / online state */
     },
     onEvent: (ev) => {
       /* ev = { seq, ts, senderId, type, payload, replayed } */
     },
     onReplayEnd: () => {
       /* flush final board visuals after ?since= replay */
     },
     onRoomClosed: ({ reason }) => {
       /* notify player */
     },
     onLeave: () => {
       /* clean up MP UI state */
     },
   });
   ```

3. **Send events** using the server's generic primitives:
   - **Turn-based move** (`turnMode: true` on room):

     ```js
     mp.send('turn:move', { notation, hash }, { endTurn: true });
     ```

   - **First-writer-wins claim** (communal Wordsearch, draw/resign/rematch deduplication):

     ```js
     mp.send('word:claim', { word }, { claimKey: `word:${word}` });
     ```

   - **Targeted attack** (VS Tetris, Number Crush):

     ```js
     mp.send('attack:garbage', { lines: 2 }, { targetId: opponentUid });
     ```

4. **Defer single-player autostart when `?room=` is present:** Check `new URLSearchParams(location.search).has('room')` on boot so the game waits for `applyRoomConfig` instead of starting a local match with local settings.

### Reference Implementation: 3D Checkers

[`games/3d-checkers/src/multiplayer.js`](../games/3d-checkers/src/multiplayer.js) demonstrates the full turn-based pattern:

- **Modes:** `duel` (host's 3D/2D rules) and `skirmish` (6×6×2 fast preset with fair random color assignment via `seed & 1`).
- **Turn Enforcement:** Local `GameController.isHumanTurn()` checks `this.state.turn === this.localSide`, backed by server `turnMode: true`.
- **Integrity & Reconnect:** Every `turn:move` includes the post-move 32-bit Zobrist `state.hash`; mismatches trigger `mp.requestReconnect()`. Reloads replay missed moves silently (`animate: false`) and refresh the 3D pieces once in `onReplayEnd`.
- **Match Controls:** Undo is disabled online; resign (`match:resign`), remote draw offers (`draw:offer` / `draw:respond`), and side-swapping rematches (`match:rematch`) all use atomic `claimKey`s.
