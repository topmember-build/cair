import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://use-cair.vercel.app"),
  applicationName: "Cair",
  title: "Cair: gaji yang cair saat kamu kerja",
  description:
    "Earned wage, streaming to the minute, on Fiber Network. A Rp 10.000 withdrawal costs nothing and lands in under a second.",
  openGraph: {
    type: "website",
    siteName: "Cair",
    locale: "id_ID",
    url: "/",
    title: "Cair: gaji yang cair saat kamu kerja",
    description:
      "Earned wage, streaming to the minute, on Fiber Network. A Rp 10.000 withdrawal costs nothing and lands in under a second.",
  },
};

export const viewport: Viewport = {
  themeColor: "#f7f4ec",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
