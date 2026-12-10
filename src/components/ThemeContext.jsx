import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { THEMES, resolvedTheme, setTheme, storedTheme, watchSystemTheme } from "../lib/theme";

/**
 * Theme state for the app: the stored preference plus the resolved light/dark
 * value. The class on <html> is applied by setTheme() and by the inline script
 * in index.html before first paint; this provider keeps React in step.
 */
const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const [preference, setPreference] = useState(() =>
    typeof window === "undefined" ? "system" : storedTheme(),
  );
  const [systemDark, setSystemDark] = useState(() =>
    typeof window !== "undefined" && window.matchMedia
      ? window.matchMedia("(prefers-color-scheme: dark)").matches
      : false,
  );

  // Derived during render — no setState in an effect for the common case.
  const resolved =
    preference === "system" ? (systemDark ? "dark" : "light") : preference;

  useEffect(() => {
    if (preference !== "system") return undefined;
    return watchSystemTheme((theme) => setSystemDark(theme === "dark"));
  }, [preference]);

  const change = useCallback((next) => {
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

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    return { preference: "system", resolved: "light", setTheme: () => {} };
  }
  return context;
}
