import { cx } from "../lib/cx";

export type AvatarSize = "xs" | "sm" | "md" | "lg";
export type AvatarTone = "ink" | "forest" | "gold" | "muted";

const sizes: Record<AvatarSize, string> = {
  xs: "h-6 w-6 text-[9.5px]",
  sm: "h-7 w-7 text-[10.5px]",
  md: "h-8 w-8 text-[11.5px]",
  lg: "h-10 w-10 text-[13px]",
};

const tones: Record<AvatarTone, string> = {
  ink: "bg-chrome text-chrome-fg ring-line",
  forest: "bg-forest-600 text-white ring-forest-600/30",
  gold: "bg-gold-200 text-warn-700 ring-gold-500/30",
  muted: "bg-surface-hover text-fg-muted ring-line",
};

export interface AvatarProps {
  initials?: string;
  /** Full name, used for the tooltip and the accessibility label. */
  name?: string;
  size?: AvatarSize;
  tone?: AvatarTone;
  status?: "online" | "offline";
  className?: string;
}

export default function Avatar({
  initials,
  name,
  size = "md",
  tone = "muted",
  status,
  className,
}: AvatarProps) {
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
            "absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full ring-2 ring-surface",
            status === "online" ? "bg-forest-500" : "bg-fg-subtle",
          )}
          aria-label={status === "online" ? "Online" : "Offline"}
        />
      ) : null}
    </span>
  );
}
