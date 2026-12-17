/**
 * Animation format detection. Gifts and store items can use SVGA (.svga) or
 * Lottie (.json, .lottie) files. The declared type wins unless it is AUTO.
 */
export type AnimationKind = 'SVGA' | 'LOTTIE';

export const ANIMATION_EXTENSIONS = ['.svga', '.json', '.lottie'] as const;
export const IMAGE_EXTENSIONS = ['.png', '.webp'] as const;

export function detectAnimationType(
  url: string | null | undefined,
  declared?: 'AUTO' | 'SVGA' | 'LOTTIE' | null,
): AnimationKind | null {
  if (!url) return null;
  if (declared === 'SVGA' || declared === 'LOTTIE') return declared;
  const path = url.split('?')[0].toLowerCase();
  if (path.endsWith('.svga')) return 'SVGA';
  if (path.endsWith('.json') || path.endsWith('.lottie')) return 'LOTTIE';
  return null;
}

/** Maps an uploaded file name to the type it should be stored as. */
export function uploadKind(filename: string): AnimationKind | 'IMAGE' | null {
  const lower = filename.toLowerCase();
  if (lower.endsWith('.svga')) return 'SVGA';
  if (lower.endsWith('.json') || lower.endsWith('.lottie')) return 'LOTTIE';
  if (IMAGE_EXTENSIONS.some((ext) => lower.endsWith(ext))) return 'IMAGE';
  return null;
}
