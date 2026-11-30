import type { Metadata } from "next";
import { Suspense } from "react";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { CompanionProvider } from "@/context/CompanionContext";
import { AppShell } from "@/components/AppShell";
import { CallOverlayModal } from "@/components/CallOverlayModal";
import { ProactiveWatcher } from "@/components/ProactiveWatcher";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://ai-assistant-by-rk.vercel.app"),
  title: "My Personal AI — Live AI Companion & Personal Secretary",
  description:
    "Create custom human-like AI personas, wake them by name, talk via voice or text, and manage proactive reminders.",
  icons: {
    icon: [
      { url: "/favicon.ico?v=2", sizes: "any" },
      { url: "/favicon-32x32.png?v=2", type: "image/png", sizes: "32x32" },
      { url: "/icon?v=2", type: "image/png", sizes: "64x64" },
      { url: "/app-icon.png?v=2", type: "image/png", sizes: "512x512" },
    ],
    apple: [
      { url: "/apple-touch-icon.png?v=2", sizes: "180x180", type: "image/png" },
    ],
    shortcut: ["/favicon.ico?v=2"],
  },
  openGraph: {
    title: "My Personal AI — Live AI Companion & Personal Secretary",
    description:
      "Create custom human-like AI personas, wake them by name, talk via voice or text, and manage proactive reminders.",
    url: "https://ai-assistant-by-rk.vercel.app",
    siteName: "My Personal AI",
    images: [
      {
        url: "/app-icon.png",
        width: 512,
        height: 512,
        alt: "My Personal AI App Icon",
      },
      {
        url: "/og-card.png",
        width: 1200,
        height: 630,
        alt: "My Personal AI Preview Banner",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "My Personal AI — Live AI Companion & Personal Secretary",
    description:
      "Create custom human-like AI personas, wake them by name, talk via voice or text, and manage proactive reminders.",
    images: ["/app-icon.png"],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased dark`}
    >
      <body className="min-h-full bg-[#070910] text-slate-100" suppressHydrationWarning>
        <CompanionProvider>
          <ProactiveWatcher />
          <Suspense fallback={<div className="min-h-screen bg-[#070910]" />}>
            <AppShell>{children}</AppShell>
          </Suspense>
          <CallOverlayModal />
        </CompanionProvider>
      </body>
    </html>
  );
}
