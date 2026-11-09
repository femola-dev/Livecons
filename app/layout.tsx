import type { Metadata } from "next";
import "./globals.css";
import Link from "next/link";
import { Sparkles, Library, Layers, RefreshCw, Eye } from "lucide-react";

export const metadata: Metadata = {
  title: "Livecons — Motion-Ready Icon Platform",
  description: "Browse, author path-level motion, and export animated React icon components.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-[#090b10] text-slate-100 antialiased selection:bg-cyan-500/30 selection:text-cyan-200">
        <header className="sticky top-0 z-40 w-full border-b border-slate-800/80 bg-[#090b10]/85 backdrop-blur-md">
          <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-6">
              <Link href="/" className="flex items-center gap-2.5 group">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-tr from-cyan-500 to-blue-600 text-white shadow-lg shadow-cyan-500/20 group-hover:scale-105 transition-transform">
                  <Sparkles className="h-5 w-5" />
                </div>
                <div className="flex flex-col">
                  <span className="text-lg font-bold tracking-tight text-white flex items-center gap-1.5">
                    Livecons
                    <span className="text-[10px] uppercase font-semibold px-1.5 py-0.5 rounded bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                      Studio
                    </span>
                  </span>
                  <span className="text-[11px] text-slate-400">Path-level Motion Platform</span>
                </div>
              </Link>

              {/* Active Library Badge */}
              <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-900/90 border border-slate-800 text-xs text-slate-300">
                <Library className="h-3.5 w-3.5 text-cyan-400" />
                <span className="text-slate-400">Active Library:</span>
                <span className="font-semibold text-slate-200">Livecons (Default)</span>
                <span className="px-1.5 py-0.2 rounded text-[10px] bg-slate-800 text-slate-400">541 Icons</span>
              </div>
            </div>

            <nav className="flex items-center gap-3">
              <Link
                href="/"
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg text-slate-300 hover:text-white hover:bg-slate-800/60 transition-colors"
              >
                <Layers className="h-4 w-4" />
                Gallery
              </Link>
              <Link
                href="/review"
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg text-slate-300 hover:text-white hover:bg-slate-800/60 transition-colors"
              >
                <Eye className="h-4 w-4" />
                Review
              </Link>
              <Link
                href="/ingest"
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg text-slate-300 hover:text-white hover:bg-slate-800/60 transition-colors"
              >
                <RefreshCw className="h-4 w-4 text-cyan-400" />
                Ingestion Studio
              </Link>
            </nav>
          </div>
        </header>

        <main>{children}</main>
      </body>
    </html>
  );
}
