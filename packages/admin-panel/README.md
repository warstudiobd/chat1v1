# @lotchat/admin-panel

Staff panel for Lol : Voice Chat. Main Admin and Official staff use it to manage the CMS, the gift and store catalog (with animation upload and live preview), user reports, and bans.

## Setup

```bash
cd packages/admin-panel
npm install
BACKEND_URL=http://localhost:4000 npm run dev    # http://localhost:3001
```

`BACKEND_URL` is the NestJS backend (`packages/backend-api`). The panel forwards `/api/*` and `/uploads/*` to it, so the browser never calls the backend directly.

Sign in with a staff account (created by the database seed). Agency and Coin Seller accounts cannot use this panel yet.

## Not built yet

- Agency and Coin Seller panels.
- Economy, user management, and agency payout screens. These need backend endpoints first.
