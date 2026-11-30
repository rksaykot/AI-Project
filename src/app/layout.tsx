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
  title: "My Personal AI — Live AI Companion & Personal Secretary",
  description:
    "Create custom human-like AI personas, wake them by name, talk via voice or text, and manage proactive reminders.",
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
