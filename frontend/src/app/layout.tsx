import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AI BuildSpace v2.0 — Architectural 2D/3D Design & Engineering Platform",
  description:
    "Unified AI-assisted building design, synchronized 2D floor plans, interactive Three.js 3D walkthrough, and deterministic Django geometry engine.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="antialiased selection:bg-amber-500 selection:text-slate-950">
        {children}
      </body>
    </html>
  );
}
