import type { Metadata } from "next";

import "./globals.css";

const title = "LaughLoop — Write for the room";
const description =
  "A Gemma-powered joke-writing copilot that compares one premise across audiences, explains estimated fit, and keeps the human in control.";
const deploymentOrigin =
  process.env.NEXT_PUBLIC_SITE_URL ??
  process.env.VERCEL_PROJECT_PRODUCTION_URL ??
  process.env.VERCEL_URL;
const metadataBase = new URL(
  deploymentOrigin
    ? deploymentOrigin.startsWith("http")
      ? deploymentOrigin
      : `https://${deploymentOrigin}`
    : "http://localhost:3000",
);

export const metadata: Metadata = {
  metadataBase,
  applicationName: "LaughLoop",
  title: {
    default: title,
    template: "%s · LaughLoop",
  },
  description,
  keywords: [
    "Gemma",
    "humor understanding",
    "joke-writing copilot",
    "audience fit",
    "human-AI collaboration",
  ],
  authors: [{ name: "Michael Dang" }],
  creator: "Michael Dang",
  openGraph: {
    type: "website",
    locale: "en_US",
    siteName: "LaughLoop",
    title,
    description,
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
  },
  robots: {
    index: true,
    follow: true,
  },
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
