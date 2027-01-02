/** Release opt-in: missing, malformed, or false values keep news disabled. */
export function isNewsEnabled(value: string | undefined): boolean {
  return value === "true";
}

// Expo replaces this public variable at bundle time. It is not a secret.
export const newsEnabled = isNewsEnabled(process.env.EXPO_PUBLIC_NEWS_ENABLED);
