import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Memora — Your journal, timetable & library",
  description: "A thoughtful AI-powered journal with voice writing, calendar, timetable, memory map, streaks, and a world of free books.",
  applicationName: "Memora",
  keywords: ["journal", "diary", "AI journal", "timetable", "ebook library", "calendar"],
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: "#18382f",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}