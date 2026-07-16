import type { Metadata } from "next";

import "./globals.css";

export const metadata: Metadata = {
  title: "LaughLoop — Write for the room",
  description:
    "A Gemma-powered joke-writing copilot with blinded audience-fit evaluation.",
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
