export type ClassValue = string | false | null | undefined;

/**
 * Tiny className joiner. Falsy values are dropped, so conditional chains stay
 * readable at call sites.
 */
export function cx(...values: ClassValue[]): string {
  return values.filter(Boolean).join(" ");
}

export default cx;
