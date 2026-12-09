import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Geist, Geist_Mono } from "next/font/google";
import { SyncRefresh } from "@/components/sync-refresh";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Rider Copilot",
  description: "Building rules for delivery riders: where to park, how to get in, which lift to take.",
  appleWebApp: { capable: true, title: "Rider Copilot", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  themeColor: "#0c0a14",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col font-sans">
        {/* z-40: above page content, including the map (see .rc-map in globals.css); below the save-error notice (z-50) */}
        <header className="sticky top-0 z-40 border-b border-line bg-bg/90 backdrop-blur">
          <div className="mx-auto flex max-w-md items-center gap-2 px-4 py-3">
            <Link href="/" className="flex items-center gap-2 text-lg font-bold tracking-tight">
              {/* Logo: a door with a location pin, on a violet-to-fuchsia tile */}
              <span
                aria-hidden
                className="grid h-8 w-8 place-items-center rounded-xl bg-gradient-to-br from-accent to-accent-2 text-white shadow-lg shadow-accent/30"
              >
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M6 21V4a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1v17" />
                  <path d="M3 21h18" />
                  <circle cx="13" cy="12.5" r="1" fill="currentColor" />
                </svg>
              </span>
              Rider Copilot
            </Link>
            {/* Link to the Delivery-Friendly Score ranking */}
            <Link
              href="/scores"
              className="ml-auto flex h-9 items-center gap-1.5 rounded-full border border-line bg-panel px-3 text-sm font-semibold active:bg-panel-2"
            >
              <span aria-hidden>🏆</span> Scores
            </Link>
          </div>
        </header>
        <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-4 pb-28 pt-4">{children}</main>
        {/* Reloads server data after a database save; shows a notice if a save fails */}
        <SyncRefresh />
      </body>
    </html>
  );
}
