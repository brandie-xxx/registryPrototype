import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { cx } from "../lib/cx";
import {
  THEMES,
  applyTheme,
  resolvedTheme,
  setTheme,
  storedTheme,
  watchSystemTheme,
} from "../lib/theme";

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const [preference, setPreference] = useState(() =>
    typeof window === "undefined" ? "system" : storedTheme(),
  );
  const [resolved, setResolved] = useState(() =>
    typeof window === "undefined" ? "light" : resolvedTheme(),
  );

  useEffect(() => {
    applyTheme(preference);
    setResolved(resolvedTheme(preference));
  }, [preference]);

  useEffect(() => watchSystemTheme(setResolved), []);

  const change = useCallback((next) => {
    if (!THEMES.includes(next)) return;
    setTheme(next);
    setPreference(next);
    setResolved(resolvedTheme(next));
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

const ICONS = { light: Sun, dark: Moon, system: Monitor };
const LABELS = { light: "Light", dark: "Dark", system: "System" };

/**
 * Segmented theme switch for the top bar: three explicit choices beat a
 * two-state toggle, so "system" stays available and the choice is visible.
 */
export function ThemeToggle() {
  const { preference, setTheme } = useTheme();

  return (
    <div
      role="radiogroup"
      aria-label="Colour theme"
      className="inline-flex items-center gap-0.5 rounded-control border border-line bg-surface-sunken p-0.5"
    >
      {THEMES.map((theme) => {
        const Icon = ICONS[theme];
        const active = preference === theme;
        return (
          <button
            key={theme}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={`${LABELS[theme]} theme`}
            title={`${LABELS[theme]} theme`}
            onClick={() => setTheme(theme)}
            className={cx(
              "inline-flex h-[26px] w-[26px] items-center justify-center rounded-[7px] transition",
              active
                ? "bg-surface text-fg shadow-card ring-1 ring-inset ring-line-strong"
                : "text-fg-subtle hover:text-fg",
            )}
          >
            <Icon className="h-3.5 w-3.5" strokeWidth={1.9} />
          </button>
        );
      })}
    </div>
  );
}
