import { cx } from "../lib/cx";

const sizes = {
  xs: "h-6 w-px text-[10px]",
  sm: "h-7 w-7 text-[11px]",
  md: "h-8.5 w-8.5 text-[12px]",
  lg: "h-11 w-11 text-sm",
};

const tones = {
  ink: "bg-ink-800 text-paper-raised ring-white/10",
  forest: "bg-forest-600 text-white ring-white/10",
  gold: "bg-gold-200 text-warn-700 ring-warn-500/20",
  muted: "bg-ink-900/[0.06] text-ink-600 ring-ink-900/5",
};

export default function Avatar({
  initials,
  name,
  size = "md",
  tone = "muted",
  status,
  className,
}) {
  return (
    <span
      className={cx(
        "relative inline-flex shrink-0 items-center justify-center rounded-full font-semibold tracking-wide ring-1 ring-inset",
        sizes[size],
        tones[tone],
        className,
      )}
      title={name}
      aria-hidden={name ? undefined : true}
    >
      {initials}
      {status ? (
        <span
          className={cx(
            "absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full ring-2 ring-white",
            status === "online" ? "bg-forest-500" : "bg-ink-300",
          )}
          aria-label={status === "online" ? "Online" : "Offline"}
        />
      ) : null}
    </span>
  );
}
