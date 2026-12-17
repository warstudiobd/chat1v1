import type { CapacitorConfig } from "@capacitor/cli";

// The APK loads the live web app. Set APP_URL when building to point at a different
// deployment (for example, the production Vercel domain).
const appUrl =
  process.env.APP_URL ??
  "https://chat1v1-git-arena-f578ecbb-chat1v1-bet-8d8c.vercel.app";

const config: CapacitorConfig = {
  appId: "com.lolvoicechat.app",
  appName: "Lol : Voice Chat",
  webDir: "www",
  server: {
    url: appUrl,
    cleartext: false,
  },
};

export default config;
