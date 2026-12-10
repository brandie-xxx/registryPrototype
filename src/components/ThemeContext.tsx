import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import {
  THEMES,
  resolvedTheme,
  setTheme,
  storedTheme,
  watchSystemTheme,
} from "../lib/theme";
import type { ResolvedTheme, ThemePreference } from "../lib/theme";

/**
 * Theme state for the app: the stored preference plus the resolved light/dark
 * value. The class on <html> is applied by setTheme() and by the inline script
 * in index.html before first paint; this provider keeps React in step.
 */
export interface ThemeValue {
  preference: ThemePreference;
  resolved: ResolvedTheme;
  setTheme: (next: ThemePreference) => void;
}

const ThemeContext = createContext<ThemeValue | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [preference, setPreference] = useState<ThemePreference>(() =>
    typeof window === "undefined" ? "light" : storedTheme(),
  );
  const [systemDark, setSystemDark] = useState(
    () =>
      typeof window !== "undefined" &&
      Boolean(window.matchMedia?.("(prefers-color-scheme: dark)").matches),
  );

  // Derived during render — no setState in an effect for the common case.
  const resolved: ResolvedTheme =
    preference === "system" ? (systemDark ? "dark" : "light") : preference;

  useEffect(() => {
    if (preference !== "system") return undefined;
    return watchSystemTheme((theme) => setSystemDark(theme === "dark"));
  }, [preference]);

  const change = useCallback((next: ThemePreference) => {
    if (!THEMES.includes(next)) return;
    setTheme(next);
    setPreference(next);
    if (next !== "system") setSystemDark(resolvedTheme(next) === "dark");
  }, []);

  const value = useMemo(
    () => ({ preference, resolved, setTheme: change }),
    [preference, resolved, change],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeValue {
  const context = useContext(ThemeContext);
  if (!context) {
    return { preference: "system", resolved: "light", setTheme: () => {} };
  }
  return context;
}
