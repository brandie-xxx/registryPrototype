import { useState } from "react";
import {
  ArrowRight,
  BellRing,
  ChevronRight,
  CircleCheckBig,
  FolderCheck,
  MailCheck,
  ScanLine,
  ShieldCheck,
  Stamp,
  UsersRound,
} from "lucide-react";
import { cx } from "../lib/cx";

/**
 * MotionIcon — a Lucide icon that animates on hover, focus or tap, following
 * the "a-bell" pattern: each icon has its own keyframes in src/index.css, the
 * timing is staggered so secondary shapes (the bell's clapper) lag behind, and
 * everything stops under prefers-reduced-motion.
 *
 * Usage
 *   <MotionIcon name="bell" />                 fixed size, animates in place
 *   <MotionIcon name="mail" variant="tile" />  in a soft tile, sized by caller
 */
const PRESETS = {
  bell: BellRing,
  scan: ScanLine,
  mail: MailCheck,
  folder: FolderCheck,
  shield: ShieldCheck,
  check: CircleCheckBig,
  stamp: Stamp,
  people: UsersRound,
  arrow: ArrowRight,
  chevron: ChevronRight,
};

export default function MotionIcon({
  name,
  size = 18,
  className,
  label,
  strokeWidth = 1.6,
  variant = "plain",
}) {
  const [active, setActive] = useState(false);
  const Icon = PRESETS[name] ?? ArrowRight;

  return (
    <span
      onMouseEnter={() => setActive(true)}
      onMouseLeave={() => setActive(false)}
      onFocus={() => setActive(true)}
      onBlur={() => setActive(false)}
      onTouchStart={() => setActive(true)}
      onTouchEnd={() => setActive(false)}
      className={cx(
        "lc-motion inline-flex shrink-0 items-center justify-center",
        active && "is-active",
        variant === "tile" &&
          "h-8 w-8 rounded-[10px] bg-surface-hover text-fg-muted ring-1 ring-inset ring-line",
        className,
      )}
      style={variant === "tile" ? undefined : { width: size, height: size }}
      aria-hidden={label ? undefined : true}
      aria-label={label}
      role={label ? "img" : undefined}
      tabIndex={label ? 0 : -1}
    >
      <Icon
        width={size}
        height={size}
        strokeWidth={strokeWidth}
        className="lc-ink"
        data-motion={name}
      />
    </span>
  );
}

export { PRESETS as motionIcons };
