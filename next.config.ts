import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The demo is filmed in dev mode; a floating badge has no place in the frame.
  devIndicators: false,
  // No free version fingerprint on a page a judge opens before reading a word.
  poweredByHeader: false,
  // The wallet and owner pages are the browser-node groundwork, so the
  // cross-origin isolation headers stay scoped there. They are deliberately
  // absent on `/` and `/proof`: `require-corp` blocks the YouTube embed on
  // `/proof` (the player sends no COEP header) and buys nothing on the landing
  // page. Frame options are absent too: the hackathon gallery may embed the
  // demo, and `frame-ancestors` would blank it there.
  async headers() {
    const security = [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    ];
    const isolated = [
      ...security,
      { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
      { key: "Cross-Origin-Embedder-Policy", value: "require-corp" },
    ];
    return [
      { source: "/employer/:path*", headers: isolated },
      { source: "/worker/:path*", headers: isolated },
      { source: "/:path*", headers: security },
    ];
  },
};

export default nextConfig;
