"use client";

import { Icon as BrandIcon } from "@/components/ui/brand-icons";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Sparkles } from "@/components/ui/brand-icons";
import { cn } from "@/lib/utils/cn";
import { ThemeToggle } from "@/components/ui/Theme";

const NAV = [
  { href: "/", label: "Gallery", match: (p: string) => p === "/" || p.startsWith("/icon/") },
  { href: "/review", label: "Review", match: (p: string) => p.startsWith("/review") },
  { href: "/ingest", label: "Ingest", match: (p: string) => p.startsWith("/ingest") },
];

export function SiteHeader() {
  const pathname = usePathname() ?? "/";
  const workspace = pathname === "/";
  return (
    <header className={cn("sticky top-0 z-40", workspace ? "workspace-header" : "border-b border-line bg-app")}>
      <div className={cn("mx-auto grid h-16 items-center px-5 lg:px-7", workspace ? "grid-cols-[1fr_auto]" : "max-w-[1440px] grid-cols-[1fr_auto_1fr]")}>
        <div className="flex items-center gap-5">
        <Link
          href="/"
          className="flex items-center gap-2.5 justify-self-start rounded-lg focus-visible:outline-none focus-visible:ring-2"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-fg-on-accent">
            <Sparkles className="h-4 w-4" />
          </span>
          <span className="text-base font-semibold tracking-tight text-fg">Livecons</span>
        </Link>
        {workspace && <><span className="hidden h-5 w-px bg-line sm:block" /><span className="hidden items-center gap-2 text-xs text-fg-muted sm:flex">Icon workspace</span></>}
        </div>

        {!workspace && <nav aria-label="Primary" className="flex h-16 items-stretch gap-6">
          {NAV.map((item) => {
            const active = item.match(pathname);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "-mb-px flex items-center border-b-2 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2",
                  active ? "border-accent text-fg" : "border-transparent text-fg-muted hover:text-fg"
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>}

        <div className="flex items-center gap-2 justify-self-end">
          {workspace && <details className="workspace-settings relative mr-2"><summary className="flex h-10 cursor-pointer list-none items-center gap-1.5 rounded-lg px-2 text-xs text-fg-muted hover:bg-tile focus-visible:outline-none focus-visible:ring-2">Manage<BrandIcon.chevronDown size={14} /></summary><nav aria-label="Library management" className="absolute right-0 top-12 z-50 lc-menu-surface w-48 p-2"><Link href="/review" className="flex h-11 items-center justify-between rounded-lg px-3 text-xs hover:bg-tile">Review library<BrandIcon.forward size={14} className="-rotate-45" /></Link><Link href="/ingest" className="flex h-11 items-center justify-between rounded-lg px-3 text-xs hover:bg-tile">Import icons<BrandIcon.forward size={14} className="-rotate-45" /></Link></nav></details>}
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
