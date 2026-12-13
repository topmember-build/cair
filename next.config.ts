import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The demo is filmed in dev mode; a floating badge has no place in the frame.
  devIndicators: false,
  // No free version fingerprint on a page a judge opens before reading a word.
  poweredByHeader: false,
  // Required for the browser Fiber node (@nervosnetwork/fiber-js) to use
  // SharedArrayBuffer when a worker runs their own node. Harmless otherwise.
  //
  // Frame options are deliberately absent: the hackathon gallery may embed this
  // page, and `frame-ancestors` would blank it there.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
          { key: "Cross-Origin-Embedder-Policy", value: "require-corp" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
};

export default nextConfig;
