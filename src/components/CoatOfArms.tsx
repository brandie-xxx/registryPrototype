import crestUrl from "../assets/crest.png";
import { cx } from "../lib/cx";

export type CoatSize = "xs" | "sm" | "md" | "lg" | "xl";

const dimensions: Record<CoatSize, number> = { xs: 24, sm: 32, md: 40, lg: 56, xl: 72 };

export interface CoatOfArmsProps {
  size?: CoatSize | number;
  className?: string;
  /** auto (theme disc) · ink · paper */
  tone?: "auto" | "ink" | "paper";
  /** Accessible name; omit for decorative use. */
  label?: string;
}

/**
 * The Zimbabwe coat of arms, used as the system mark.
 *
 * The crest is the generated transparent PNG (src/assets/crest.png, produced by
 * tools/make_icons.py), set on a disc so it reads at any size and follows the
 * theme: ink disc in dark mode, white disc with a gold ring in light mode.
 */
export function CoatOfArms({ size = "md", className, tone = "auto", label }: CoatOfArmsProps) {
  const px = typeof size === "number" ? size : dimensions[size];
  const disc =
    tone === "ink"
      ? "bg-ink-950"
      : tone === "paper"
        ? "bg-white"
        : "bg-white dark:bg-ink-950";

  return (
    <span
      className={cx(
        "relative inline-grid shrink-0 place-items-center overflow-hidden rounded-full",
        "shadow-[0_0_0_1px_rgba(191,151,28,0.55)] dark:shadow-[0_0_0_1px_rgba(231,201,77,0.55)]",
        disc,
        className,
      )}
      style={{ width: px, height: px }}
    >
      <img
        src={crestUrl}
        alt={label ?? ""}
        width={px}
        height={px}
        draggable={false}
        // Small marks need less padding: at 24–32 px the crest must fill the
        // disc, otherwise it disappears inside the ring.
        className={cx(
          "h-full w-full select-none object-contain",
          px >= 48 ? "p-[8%]" : px >= 32 ? "p-[4%]" : "p-px",
        )}
      />
    </span>
  );
}

export interface ScreenHeaderProps {
  eyebrow?: React.ReactNode;
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  meta?: React.ReactNode;
}

/**
 * Masthead used by every screen: crest, screen title and contextual actions.
 * Sits directly under the top bar so all screens share the same header height.
 */
export function ScreenHeader({ eyebrow, title, description, actions, meta }: ScreenHeaderProps) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div className="flex min-w-0 items-start gap-3">
        <CoatOfArms size="lg" className="mt-px" />
        <div className="min-w-0">
          <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-forest-700">
            {eyebrow}
          </p>
          <h1 className="mt-0.5 font-serif text-[22px] font-semibold leading-tight text-fg">
            {title}
          </h1>
          {description ? (
            <p className="mt-0.5 max-w-2xl text-[12.5px] leading-snug text-fg-muted">
              {description}
            </p>
          ) : null}
          {meta ? (
            <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1.5">{meta}</div>
          ) : null}
        </div>
      </div>
      {actions ? (
        <div className="flex shrink-0 flex-wrap items-center gap-2 lg:mt-1">{actions}</div>
      ) : null}
    </div>
  );
}

export default CoatOfArms;
