/**
 * Theme: light / dark / system.
 *
 * The stored preference is applied by an inline script in index.html before
 * first paint (no flash). This module owns changes after load and keeps
 * <meta name="theme-color"> in step so the browser chrome matches.
 */

export const THEMES = ["light", "dark", "system"] as const;
export type ThemePreference = (typeof THEMES)[number];
export type ResolvedTheme = "light" | "dark";

const KEY = "mict-edms.theme";

const media = (): MediaQueryList | null =>
  typeof window !== "undefined" && window.matchMedia
    ? window.matchMedia("(prefers-color-scheme: dark)")
    : null;

export function storedTheme(): ThemePreference {
  // The prototype opens in the light theme (the Ministry's own site is light);
  // its icon in the top bar switches to dark, and the choice is remembered.
  // "system" remains available as a third option.
  try {
    const value = window.localStorage.getItem(KEY);
    return THEMES.includes(value as ThemePreference) ? (value as ThemePreference) : "light";
  } catch {
    return "light";
  }
}

export function resolvedTheme(preference: ThemePreference = storedTheme()): ResolvedTheme {
  if (preference === "system") return media()?.matches ? "dark" : "light";
  return preference;
}

export function applyTheme(preference: ThemePreference): void {
  const resolved = resolvedTheme(preference);
  const root = document.documentElement;
  root.classList.toggle("dark", resolved === "dark");
  root.dataset.theme = resolved;
  root.style.colorScheme = resolved;

  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", resolved === "dark" ? "#0b1116" : "#111824");
}

export function setTheme(preference: ThemePreference): void {
  try {
    window.localStorage.setItem(KEY, preference);
  } catch {
    /* storage is optional; the class still changes for this session */
  }
  applyTheme(preference);
}

/** Follow the OS while the preference is "system". Returns an unsubscribe. */
export function watchSystemTheme(onChange?: (theme: ResolvedTheme) => void): () => void {
  const query = media();
  if (!query) return () => {};
  const listener = () => {
    if (storedTheme() === "system") {
      applyTheme("system");
      onChange?.(resolvedTheme());
    }
  };
  query.addEventListener("change", listener);
  return () => query.removeEventListener("change", listener);
}
