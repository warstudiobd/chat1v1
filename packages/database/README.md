# @lotchat/database

Prisma schema and seed for Lol : Voice Chat (Phase 1).

```bash
cp .env.example .env            # set DATABASE_URL
npm install
npx prisma migrate dev --name init
SEED_ADMIN_PASSWORD='choose-a-strong-password' npm run seed
```

Root `docker-compose.yml` starts Postgres 16 and Redis 7 for local development.
