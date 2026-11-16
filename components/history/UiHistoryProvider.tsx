"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { DEFAULT_UI, SITE_HEADER_UI, isUiVersion } from "./registry";

type UiHistoryState = { version: string; setVersion: (id: string) => void };

const UiHistoryContext = createContext<UiHistoryState>({ version: DEFAULT_UI, setVersion: () => {} });

const PARAM = "ui";

/**
 * Which recorded home-page UI is showing. `?ui=<id>` is the source of truth, so a reload or a shared
 * link keeps the version, and a plain visit always lands on the default UI.
 */
export function UiHistoryProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [version, setVersionState] = useState(DEFAULT_UI);

  useEffect(() => {
    const fromUrl = new URLSearchParams(window.location.search).get(PARAM);
    setVersionState(isUiVersion(fromUrl) ? fromUrl : DEFAULT_UI);
  }, [pathname]);

  const setVersion = useCallback((id: string) => {
    const next = isUiVersion(id) ? id : DEFAULT_UI;
    setVersionState(next);
    const url = new URL(window.location.href);
    if (next === DEFAULT_UI) url.searchParams.delete(PARAM);
    else url.searchParams.set(PARAM, next);
    window.history.replaceState(window.history.state, "", url);
    window.scrollTo({ top: 0 });
  }, []);

  return <UiHistoryContext.Provider value={{ version, setVersion }}>{children}</UiHistoryContext.Provider>;
}

export const useUiHistory = () => useContext(UiHistoryContext);

/** Every home-page UI except the floating workspace brings its own header, so the shared one steps aside for them. */
export function HomeHeaderGate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() ?? "/";
  const { version } = useUiHistory();
  if (pathname === "/" && version !== SITE_HEADER_UI) return null;
  return <>{children}</>;
}
