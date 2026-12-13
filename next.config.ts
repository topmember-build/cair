import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The demo is filmed in dev mode; a floating badge has no place in the frame.
  devIndicators: false,
  // Required for the browser Fiber node (@nervosnetwork/fiber-js) to use
  // SharedArrayBuffer when a worker runs their own node. Harmless otherwise.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
          { key: "Cross-Origin-Embedder-Policy", value: "require-corp" },
        ],
      },
    ];
  },
};

export default nextConfig;
