import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Cair: gaji yang cair saat kamu kerja",
    short_name: "Cair",
    description:
      "Earned wage, streaming to the minute, on Fiber Network. Withdraw any amount, any time, for zero fee.",
    start_url: "/",
    display: "standalone",
    background_color: "#f7f4ec",
    theme_color: "#f7f4ec",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
}
