import { cx } from "../lib/cx";

/**
 * Button — the single button primitive for the whole product.
 *
 * variants:
 *   primary   institutional green action
 *   ink       dark chrome action (dispatch, confirm)
 *   secondary bordered neutral
 *   ghost     low-emphasis
 *   danger    destructive / escalate
 *   gold      high-visibility accent, used sparingly
 *
 * sizes: sm | md | lg
 */
const variants = {
  primary:
    "bg-forest-600 text-white border border-forest-700/40 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] hover:bg-forest-700 active:bg-forest-800",
  ink: "bg-ink-900 text-paper-raised border border-ink-950/60 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] hover:bg-ink-800 active:bg-ink-900",
  secondary:
    "bg-white text-ink-800 border border-paper-line-strong hover:border-ink-300 hover:bg-paper-raised active:bg-white",
  ghost:
    "bg-transparent text-ink-600 border border-transparent hover:bg-ink-900/[0.05] hover:text-ink-900 active:bg-ink-900/[0.08]",
  danger:
    "bg-white text-danger-600 border border-danger-500/35 hover:bg-danger-50 hover:border-danger-500/60 active:bg-danger-100",
  gold: "bg-gold-300 text-ink-950 border border-gold-500/50 shadow-[inset_0_1px_0_rgba(255,255,255,0.35)] hover:bg-gold-200 active:bg-gold-300",
};

const sizes = {
  sm: "h-8 px-2.5 text-[13px] gap-1.5 rounded-[6px]",
  md: "h-9 px-3.5 text-[13.5px] gap-2 rounded-[7px]",
  lg: "h-11 px-5 text-sm gap-2 rounded-lg",
};

export default function Button({
  variant = "secondary",
  size = "md",
  className,
  type = "button",
  icon: Icon,
  iconRight: IconRight,
  children,
  fullWidth,
  ...props
}) {
  return (
    <button
      type={type}
      className={cx(
        "inline-flex select-none items-center justify-center font-semibold leading-none tracking-wide",
        "transition-[background-color,border-color,box-shadow,color,transform] duration-150",
        "disabled:cursor-not-allowed disabled:opacity-45 disabled:shadow-none",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-500",
        variants[variant],
        sizes[size],
        fullWidth && "w-full",
        className,
      )}
      {...props}
    >
      {Icon ? <Icon className="h-4 w-4 shrink-0" strokeWidth={1.9} /> : null}
      {children}
      {IconRight ? (
        <IconRight className="h-4 w-4 shrink-0" strokeWidth={1.9} />
      ) : null}
    </button>
  );
}
