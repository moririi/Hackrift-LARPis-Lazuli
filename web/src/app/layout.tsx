import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Barlow, Barlow_Condensed } from "next/font/google";
import { SyncRefresh } from "@/components/sync-refresh";
import { HeaderActions } from "@/components/header-actions";
import { IconPin } from "@/components/icons";
import "./globals.css";

// Fonts (Mission + Treat design). Used on: every page.
// Barlow: body text. Barlow Condensed: big uppercase headings and score numbers (class font-display).
const barlow = Barlow({
  variable: "--font-barlow",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const barlowCondensed = Barlow_Condensed({
  variable: "--font-barlow-condensed",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Rider Copilot",
  description: "Building rules for delivery riders: where to park, how to get in, which lift to take.",
  appleWebApp: { capable: true, title: "Rider Copilot", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  themeColor: "#0a0a0a",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${barlow.variable} ${barlowCondensed.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col font-sans">
        {/* z-40: above page content, including the map (see .rc-map in globals.css); below the save-error notice (z-50) */}
        <header className="sticky top-0 z-40 bg-bg/90 backdrop-blur">
          <div className="mx-auto flex max-w-md items-center gap-2 px-4 py-2.5">
            {/* Brand name stays in English in every language. Tracking 0.18em: leaves room for the language picker */}
            <Link href="/" className="flex shrink-0 items-center gap-2.5 text-sm font-bold uppercase tracking-[0.18em]">
              {/* Logo: black location pin on an orange circle */}
              <span aria-hidden className="grid h-8 w-8 place-items-center rounded-full bg-accent text-accent-ink">
                <IconPin className="h-4 w-4" strokeWidth={2.6} />
              </span>
              Rider Copilot
            </Link>
            {/* Language picker + Scores link */}
            <HeaderActions />
          </div>
        </header>
        <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-4 pb-28 pt-4">{children}</main>
        {/* Reloads server data after a database save; shows a notice if a save fails */}
        <SyncRefresh />
      </body>
    </html>
  );
}
