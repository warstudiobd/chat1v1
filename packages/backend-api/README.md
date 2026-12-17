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

## Not in this phase

- **Agora tokens:** not yet implemented. Add `AGORA_APP_ID` and `AGORA_APP_CERTIFICATE`, then build the RTC token endpoint.
- **Redis:** seat state is read from Postgres for now. Move hot seat state to Redis before scaling.
- **Expiry cron:** `StoreService.expireEquipped()` exists but nothing schedules it yet.
- **Admin endpoints for economy, users, and agencies:** only CMS admin routes exist.
- **Hosting:** Socket.io needs a long-running server, so this can't run on Vercel serverless. Use Render, Railway, or Fly.io.
