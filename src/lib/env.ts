/**
 * Google blocks sign-in inside many in-app browsers (Facebook, Messenger, Instagram…),
 * which is where shared links often get opened. Detect them so we can tell people
 * to open the link in Chrome or Safari instead of showing a cryptic Google error.
 */
export function isInAppBrowser(ua = navigator.userAgent): boolean {
  return /FBAN|FBAV|FB_IAB|FBIOS|Messenger|Instagram|Line\/|MicroMessenger|Snapchat|TikTok|musical_ly|Twitter|LinkedInApp|\bwv\)/i.test(
    ua,
  )
}

export const prefersReducedMotion = (): boolean =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

export function vibrate(ms = 12) {
  try {
    navigator.vibrate?.(ms)
  } catch {
    /* unsupported */
  }
}
