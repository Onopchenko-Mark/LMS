import type { NextConfig } from "next";

// The API and Socket.IO origins (baked in at build time like every NEXT_PUBLIC_ value), plus
// their ws:/wss: forms for the socket.
const api = [...new Set([process.env.NEXT_PUBLIC_SERVER_URL, process.env.NEXT_PUBLIC_SOCKET_URL]
  .filter((url): url is string => Boolean(url))
  .map((url) => new URL(url).origin))];
const sockets = api.map((origin) => origin.replace(/^http/, "ws"));

// Next.js bootstraps every page with inline scripts. Allowing them by nonce needs middleware that
// renders every page dynamically, so scripts allow 'unsafe-inline' ('unsafe-eval' only in dev,
// where React needs it). Monaco is served from /monaco, inlines its icon font as data: and starts
// its workers from blob: URLs; FileView frames API files and shows API images.
const csp = Object.entries({
  "default-src": ["'self'"],
  "script-src": ["'self'", "'unsafe-inline'", process.env.NODE_ENV === "development" && "'unsafe-eval'"],
  "style-src": ["'self'", "'unsafe-inline'"],
  "font-src": ["'self'", "data:"],
  "img-src": ["'self'", "data:", "blob:", ...api],
  "connect-src": ["'self'", ...api, ...sockets],
  "worker-src": ["'self'", "blob:"],
  "frame-src": api.length ? api : ["'none'"],
  "object-src": ["'none'"],
  "base-uri": ["'self'"],
  "form-action": ["'self'"],
  "frame-ancestors": ["'none'"],
})
  .map(([directive, sources]) => [directive, ...sources.filter(Boolean)].join(" "))
  .join("; ");

const nextConfig: NextConfig = {
  // A self-contained server for the production image (see Dockerfile)
  output: "standalone",
  poweredByHeader: false,
  // next dev would otherwise write an untracked AGENTS.md when run under a coding agent
  agentRules: false,
  transpilePackages: ["lucide-react"],
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
