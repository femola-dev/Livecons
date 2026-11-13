"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { CURRENT_UI, isUiVersion } from "./registry";

type UiHistoryState = { version: string; setVersion: (id: string) => void };

const UiHistoryContext = createContext<UiHistoryState>({ version: CURRENT_UI, setVersion: () => {} });

const PARAM = "ui";

/**
 * Which recorded home-page UI is showing. `?ui=<id>` is the source of truth, so a reload or a shared
 * link keeps the version, and a plain visit always lands on the current UI.
 */
export function UiHistoryProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [version, setVersionState] = useState(CURRENT_UI);

  useEffect(() => {
    const fromUrl = new URLSearchParams(window.location.search).get(PARAM);
    setVersionState(isUiVersion(fromUrl) ? fromUrl : CURRENT_UI);
  }, [pathname]);

  const setVersion = useCallback((id: string) => {
    const next = isUiVersion(id) ? id : CURRENT_UI;
    setVersionState(next);
    const url = new URL(window.location.href);
    if (next === CURRENT_UI) url.searchParams.delete(PARAM);
    else url.searchParams.set(PARAM, next);
    window.history.replaceState(window.history.state, "", url);
    window.scrollTo({ top: 0 });
  }, []);

  return <UiHistoryContext.Provider value={{ version, setVersion }}>{children}</UiHistoryContext.Provider>;
}

export const useUiHistory = () => useContext(UiHistoryContext);

/** Historical home-page UIs bring their own header, so the live one steps aside for them. */
export function HomeHeaderGate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() ?? "/";
  const { version } = useUiHistory();
  if (pathname === "/" && version !== CURRENT_UI) return null;
  return <>{children}</>;
}
