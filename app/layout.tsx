import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "dialkit/styles.css";
import "./globals.css";
import { SiteHeader } from "@/components/SiteHeader";
import { ThemeProvider, themeInitScript } from "@/components/ui/Theme";
import { HomeHeaderGate, UiHistoryProvider } from "@/components/layouts/history/UiHistoryProvider";

// UI font: Strichpunkt Sans, self-hosted from Google Fonts in public/fonts (see globals.css).
// next@14's next/font/google list predates it, so it's declared with @font-face instead.
// Inter only styles the recorded 8617c9b–4600e7f UIs (components/layouts/history), so it is not preloaded.
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap", preload: false });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono", display: "swap" });

export const metadata: Metadata = {
  title: "Livecons — Motion-Ready Icon Platform",
  description: "Browse, author path-level motion, and export animated React icon components.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="light" className={`${inter.variable} ${mono.variable}`} suppressHydrationWarning>
      <head>
        <link
          rel="preload"
          href="/fonts/strichpunkt-sans/strichpunkt-sans-latin.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-screen bg-app font-sans text-fg antialiased">
        <ThemeProvider>
          <UiHistoryProvider>
            <HomeHeaderGate>
              <SiteHeader />
            </HomeHeaderGate>
            <main>{children}</main>
          </UiHistoryProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
