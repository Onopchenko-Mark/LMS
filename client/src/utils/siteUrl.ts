// The site's public origin, for absolute URLs in link previews, robots.txt and the sitemap.
// NEXT_PUBLIC_SITE_URL wins; otherwise an API at "api.<host>" gives the same scheme and <host>
// (https://api.coursenest.dev -> https://coursenest.dev), and anything else localhost:3000.
export function siteOrigin(siteUrl?: string, serverUrl?: string) {
  if (siteUrl) return new URL(siteUrl).origin;
  const api = serverUrl ? new URL(serverUrl) : null;
  if (api?.hostname.startsWith("api.")) return `${api.protocol}//${api.host.slice(4)}`;
  return "http://localhost:3000";
}

// Read literally so Next.js inlines the build-time values into server code too
export const SITE_URL = siteOrigin(process.env.NEXT_PUBLIC_SITE_URL, process.env.NEXT_PUBLIC_SERVER_URL);
