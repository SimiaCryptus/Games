# Cognotik Multiplayer Server (`cognotik-mp-server`)

Lightweight, zero-database Rust HTTP + WebSocket server for Cognotik Games multiplayer.
Implements stateless OAuth2 login (Google/GitHub), in-memory link-shared rooms, an ordered per-room event bus (`seq`, ring-buffer replay, `claimKey`, `turnMode`), server-tagged VPC proxying for ASG+ALB scaling, a 900s idle-room reaper, and an embedded `/api/mp/admin` management dashboard.

## Local Development

```bash
cd server
DEV_AUTH_ENABLED=true \
COOKIE_SECURE=false \
ADMIN_TOKEN=dev-admin \
cargo run
```

- Health check: `http://127.0.0.1:8080/healthz`
- Dev login: `http://127.0.0.1:8080/api/mp/auth/login/dev?name=Alice&returnTo=/`
- Admin dashboard (with `ADMIN_UIDS` or Bearer token): `http://127.0.0.1:8080/api/mp/admin`

## Environment Variables

| Variable                                    | Default                                                                       | Description                                                         |
| :------------------------------------------ | :---------------------------------------------------------------------------- | :------------------------------------------------------------------ |
| `BIND_ADDR`                                 | `0.0.0.0:8080`                                                                | Listen address and port                                             |
| `ADVERTISE_IP`                              | auto-detected local IPv4                                                      | Private VPC IPv4 encoded into `<serverTag>`                         |
| `INTERNAL_PORT`                             | `BIND_ADDR` port                                                              | Port used for 1-hop VPC peer proxying                               |
| `CLUSTER_SECRET`                            | _(dev fallback)_                                                              | Shared secret across ASG nodes for cookie HMAC & IP tag obfuscation |
| `PUBLIC_BASE_URL`                           | `https://games.cognotik.com`                                                  | Public origin used for default OAuth callback URLs                  |
| `COOKIE_DOMAIN`                             | _(unset)_                                                                     | Set to `.cognotik.com` in production for cross-subdomain auth       |
| `COOKIE_SECURE`                             | `true`                                                                        | Set `false` only for plain-HTTP local dev                           |
| `ALLOWED_ORIGINS`                           | `https://games.cognotik.com,https://aol.cognotik.com,https://vp.cognotik.com` | Comma-separated WebSocket `Origin` allowlist                        |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | _(unset)_                                                                     | Google OAuth2 credentials                                           |
| `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET` | _(unset)_                                                                     | GitHub OAuth2 credentials                                           |
| `DEV_AUTH_ENABLED`                          | `false`                                                                       | Enables `/api/mp/auth/login/dev` for local dev & E2E tests          |
| `ADMIN_UIDS`                                | _(empty)_                                                                     | Comma-separated opaque `uid`s granted `/api/mp/admin` access        |
| `ADMIN_TOKEN`                               | _(unset)_                                                                     | Optional `Authorization: Bearer <token>` for admin API/CLI          |
| `REAPER_INTERVAL_SECS`                      | `900`                                                                         | Background sweep interval (seconds)                                 |
| `ROOM_IDLE_TTL_SECS`                        | `900`                                                                         | Evict rooms idle longer than this (seconds)                         |
| `ROOM_MAX_TTL_SECS`                         | `14400`                                                                       | Hard max room lifetime (4 hours)                                    |
| `MAX_ROOMS`                                 | `5000`                                                                        | Max concurrent rooms per node                                       |
| `MAX_ROOMS_PER_USER`                        | `3`                                                                           | Max active rooms hosted per `uid`                                   |
| `MAX_PLAYERS_PER_ROOM`                      | `16`                                                                          | Hard cap on players per room                                        |
| `RING_BUFFER_SIZE`                          | `500`                                                                         | Events retained per room for `?since=` reconnect replay             |

## Building & Testing

```bash
cd server
cargo test
cargo build --release
```
