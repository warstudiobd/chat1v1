# Product decisions

Recorded from the product owner's answers. Revisit when a decision changes.

## Media formats
- Animations are **SVGA (.svga)** and **Lottie (.json, .lottie)** only.
- GIF, MP4, WebM, and WebP assets are converted to SVGA or Lottie before upload. The backend and the upload endpoint accept only the formats the players can play.

## Coin pricing and purchases
- **8,000 coins = 1 USD.** Pack prices are set in `packages/backend-api/src/modules/payments/pricing.ts`.
- Coins are sold through a **web payment processor**. The processor is not chosen yet. Set `PAYMENT_PROVIDER` and add an adapter in `providers.ts`.
- Coins are credited only from a verified provider webhook, once per order.
- Google Play Billing is not used for the web release. An Android release that sells coins inside the app would need Play Billing, so that is a separate decision.

## Languages (first release)
- English, Bangla (bn), Hindi (hi), Urdu (ur), Filipino (fil), Pashto (ps, for the Afghan market), and Arabic (ar).
- Urdu, Pashto, and Arabic use right-to-left layout.
- Translations were written without native-speaker review. Review them before release.
- The admin panel is English only for now.

## Voice and realtime
- Agora is the voice engine. The App ID and certificate are needed from the owner. Token code stays stubbed until then.

## Release targets
- First release: web/PWA. Android is planned.

## Open items
- Choose the payment processor and provide its keys.
- Choose the Android packaging approach and build on a machine with the Android SDK.
- Source or convert the 1,000+ gift assets and the 30+ frame, entry, and name-tag effects.
- Provide Agora App ID and App Certificate.
