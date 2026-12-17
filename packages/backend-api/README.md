# @lotchat/backend-api

NestJS + Socket.io API for Lol : Voice Chat (Phase 2).

## Setup

```bash
cd packages/database && npm install          # schema + seed
cd ../backend-api && cp .env.example .env     # set DATABASE_URL, JWT_SECRET, ADMIN_JWT_SECRET
npm install                                   # also generates and links the Prisma client
npx prisma migrate deploy --schema ../database/prisma/schema.prisma
SEED_ADMIN_PASSWORD='choose-a-strong-password' npm --prefix ../database run seed
npm run dev
```

## Modules

| Area | Endpoints |
|---|---|
| Auth (users) | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/guest`, `GET /api/auth/me` |
| Auth (staff) | `POST /api/auth/admin/login` (role in JWT; MAIN_ADMIN passes all role checks) |
| CMS | `GET /api/cms/config` (public, grouped by section), `GET/POST/PATCH/DELETE /api/admin/cms[/:id]`, `POST /api/admin/cms/reorder` |
| Rooms | `GET/POST /api/rooms`, `GET /api/rooms/:id`, `POST /api/rooms/:id/seats/take`, `/seats/leave`, `/seats/:index` (owner lock/mute) |
| Gifts | `GET /api/gifts`, `POST /api/gifts/send` (atomic coin debit, diamond credit, ledger row; combos 1/10/66/99) |
| Store | `GET /api/store/items`, `POST /api/store/buy` (VIP/SVIP set tier), `GET /api/store/bag`, `POST /api/store/bag/:id/equip` |

Socket.io namespace `/rooms`, auth via `handshake.auth.token`. Events: `room:join`, `room:leave`, `room:chat`,
and server-pushed `seat:update`, `gift:sent`, `entry:effect`, `room:viewers`.

## Moderation (reports, bans, unbans)

Clients send a stable device ID in the `x-device-id` header on every request, and in `handshake.auth.deviceId` for sockets. The server records it as the user's last device.

| Who | Endpoint | What it does |
|---|---|---|
| Any user | `POST /api/moderation/reports` | Report another user (reason, optional details and room). One open report per reporter and target. |
| Official, Main Admin | `GET /api/admin/moderation/reports?status=OPEN` | Review queue. |
| Official, Main Admin | `POST /api/admin/moderation/reports/:id/action` | `DISMISS`, `BAN_ACCOUNT`, or `BAN_DEVICE`, with `durationHours` (1–8760) or `null` for permanent. |
| Official, Main Admin | `POST /api/admin/moderation/bans` | Ban an account (`userId`) or a device (`deviceId`, or the user's last device). |
| Official, Main Admin | `GET /api/admin/moderation/bans?active=true` | List bans. |
| Official, Main Admin | `POST /api/admin/moderation/bans/:id/lift` | Lift one ban. |
| Official, Main Admin | `POST /api/admin/moderation/users/:userId/unban` | Lift all active account bans for a user. |

Bans are checked on every authenticated request, on login and guest sign-in, and on socket connect. Expired bans stop applying automatically. Account bans also keep `users.is_banned` in sync.

**Limits:** a socket that is already connected stays connected until it reconnects. Add a disconnect-on-ban event if you need instant removal.

## Animations (SVGA and Lottie)

Gifts and store items have `animationUrl` and `animationType` (`AUTO`, `SVGA`, or `LOTTIE`). `AUTO` detects the format from the file extension: `.svga` is SVGA, and `.json` or `.lottie` is Lottie.

| Who | Endpoint | What it does |
|---|---|---|
| Official, Main Admin | `POST /api/admin/uploads/animation` | Multipart field `file`, max 10 MB. Accepts `.svga`, `.json`, `.lottie`, `.png`, `.webp`. Returns `{ url, detectedType }`. Files are stored under `UPLOAD_DIR/animations` (default `./uploads`) and served at `/uploads/animations/...`. |

Socket event `room:play_animation` (namespace `/rooms`):
- `kind: "GIFT"` on each gift send, with `url`, `animationType`, `giftName`, `senderId`, `receiverId`, and `combo`.
- `kind: "ENTRY"` when a VIP or SVIP user, or a user with an equipped `ENTRY_EFFECT` item, joins a room.

Local disk is ephemeral on most hosts. Move uploads to object storage before production.

## Catalog (gifts and store items)

Official and Main Admin can list, create, and update gifts and store items. Use `?includeInactive=true` to include hidden rows.

| Endpoint | What it does |
|---|---|
| `GET /api/admin/catalog/gifts`, `POST`, `PATCH /:id` | Gifts: name, coinCost, diamondValue, iconUrl, animationUrl, animationType, isLucky, comboEnabled, isActive |
| `GET /api/admin/catalog/store-items`, `POST`, `PATCH /:id` | Store items: name, itemType, priceCoins, durationDays, tier, previewUrl, animationUrl, animationType, isActive |

Animation and image URLs must be `http(s)://` links or `/uploads/...` paths from the upload endpoint.

## Not in this phase

- **Agora tokens:** not yet implemented. Add `AGORA_APP_ID` and `AGORA_APP_CERTIFICATE`, then build the RTC token endpoint.
- **Redis:** seat state is read from Postgres for now. Move hot seat state to Redis before scaling.
- **Expiry cron:** `StoreService.expireEquipped()` exists but nothing schedules it yet.
- **Admin endpoints for economy, users, and agencies:** only CMS admin routes exist.
- **Hosting:** Socket.io needs a long-running server, so this can't run on Vercel serverless. Use Render, Railway, or Fly.io.

## Coin purchases (payments)

Coins cost 8,000 per USD. Packs are in `src/modules/payments/pricing.ts`.

| Who | Endpoint | What it does |
|---|---|---|
| User | `GET /api/payments/coin-packs` | List packs (id, usdCents, coins). |
| User | `POST /api/payments/orders` `{ packId }` | Create a pending order and return the provider checkout URL. Returns 503 until a provider is configured. |
| User | `GET /api/payments/orders` | Own order history. |
| Provider | `POST /api/payments/webhook/:provider` | Verified webhook. Credits coins once when the order is paid. Retries are safe. |

Set `PAYMENT_PROVIDER` and `APP_PUBLIC_URL`, and implement the adapter in `src/modules/payments/providers.ts`. Coins are never credited from the browser.
