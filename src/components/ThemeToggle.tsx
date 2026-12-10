import { Monitor, Moon, Sun } from "lucide-react";
import { cx } from "../lib/cx";
import { THEMES } from "../lib/theme";
import type { ThemePreference } from "../lib/theme";
import { useTheme } from "./ThemeContext";

const ICONS = { light: Sun, dark: Moon, system: Monitor } as const;
const LABELS: Record<ThemePreference, string> = {
  light: "Light",
  dark: "Dark",
  system: "System",
};

/**
 * Segmented theme switch for the top bar and sign-in screen. Three explicit
 * choices beat a two-state toggle: "system" stays available and the current
 * choice is always visible.
 */
export default function ThemeToggle() {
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
