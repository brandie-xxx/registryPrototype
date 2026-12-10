/**
 * Tiny className joiner. Falsy values are dropped so conditional chains stay
 * readable at call sites.
 */
export function cx(...values) {
  return values.filter(Boolean).join(" ");
}

export default cx;
