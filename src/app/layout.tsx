import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ProofFlow AI",
  description: "A verifiable agent network prototype for Sui Overflow 2026.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
