/** Coin pricing: 8,000 coins = 1 USD. Packs are priced in cents to avoid float rounding. */
export const COINS_PER_USD = 8000;

export const COIN_PACKS = [1, 5, 10, 20, 50, 100].map((usd) => ({
  id: `usd-${usd}`,
  usdCents: usd * 100,
  coins: usd * COINS_PER_USD,
}));

export type CoinPack = (typeof COIN_PACKS)[number];
