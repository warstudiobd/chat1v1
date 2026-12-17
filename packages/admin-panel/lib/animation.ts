/**
 * Format detection for the live preview. Matches packages/backend-api/src/common/animation.ts.
 * SVGA (.svga) plays with svga-web. Lottie .json plays with lottie-web.
 * Lottie .lottie plays with @lottiefiles/dotlottie-web.
 */
export type AnimationFormat = "SVGA" | "LOTTIE_JSON" | "DOTLOTTIE";

export function detectFormat(url: string | null | undefined, declared?: string | null): AnimationFormat | null {
  if (!url) return null;
  if (declared === "SVGA") return "SVGA";
  const path = url.split("?")[0].toLowerCase();
  if (path.endsWith(".svga")) return "SVGA";
  if (path.endsWith(".lottie")) return "DOTLOTTIE";
  if (path.endsWith(".json")) return "LOTTIE_JSON";
  if (declared === "LOTTIE") return "LOTTIE_JSON";
  return null;
}
