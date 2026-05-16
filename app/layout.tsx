import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "x-post-tune",
  description:
    "Evaluate and rewrite X (Twitter) posts based on the May 2026 xai-org/x-algorithm release. Local-first. Learns your style.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
