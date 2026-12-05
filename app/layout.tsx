import type { Metadata } from "next";
import { JetBrains_Mono } from "next/font/google";
import "dialkit/styles.css";
import "./globals.css";
import { ThemeProvider, themeInitScript } from "@/components/ui/Theme";

// Strichpunkt Sans is self-hosted via @font-face.
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono", display: "swap" });

export const metadata: Metadata = {
  title: "Livecons — Motion-Ready Icon Platform",
  description: "Browse, author path-level motion, and export animated React icon components.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="light" className={mono.variable} suppressHydrationWarning>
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
          <main>{children}</main>
        </ThemeProvider>
      </body>
    </html>
  );
}
