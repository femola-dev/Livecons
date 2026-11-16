"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { DEFAULT_UI, SITE_HEADER_UI, isUiVersion } from "./registry";

type UiHistoryState = { version: string; setVersion: (id: string) => void };

const UiHistoryContext = createContext<UiHistoryState>({ version: DEFAULT_UI, setVersion: () => {} });

const PARAM = "ui";

/** Which recorded home-page UI is showing, driven by `?ui=<id>`. */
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

/** Hides the shared header for UIs that bring their own. */
export function HomeHeaderGate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() ?? "/";
  const { version } = useUiHistory();
  if (pathname === "/" && version !== SITE_HEADER_UI) return null;
  return <>{children}</>;
}
