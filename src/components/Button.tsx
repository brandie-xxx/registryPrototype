import { cx } from "../lib/cx";

/**
 * Button — the single button primitive for the whole product.
 *
 * variants
 *   primary    institutional green, the one main action per view
 *   ink        ink chrome, the decisive commit inside a flow
 *   secondary  bordered neutral, everything else
 *   ghost      low-emphasis
 *   danger     destructive / escalate
 *   gold       high-visibility accent, used sparingly
 *
 * sizes: xs | sm | md | lg
 * Colours are semantic tokens, so every variant follows the theme.
 */
export type ButtonVariant = "primary" | "ink" | "secondary" | "ghost" | "danger" | "gold";
export type ButtonSize = "xs" | "sm" | "md" | "lg";

const variants: Record<ButtonVariant, string> = {
  primary:
    "bg-accent text-accent-fg border border-transparent shadow-[inset_0_1px_0_rgba(255,255,255,0.14)] hover:brightness-110 active:brightness-95",
  ink: "bg-chrome text-chrome-fg border border-transparent shadow-[inset_0_1px_0_rgba(255,255,255,0.07)] hover:brightness-125 active:brightness-110",
  secondary:
    "bg-surface text-fg border border-line-strong hover:bg-surface-hover hover:border-fg-subtle/50 active:bg-surface-hover",
  ghost:
    "bg-transparent text-fg-muted border border-transparent hover:bg-surface-hover hover:text-fg active:bg-surface-hover",
  danger:
    "bg-surface text-danger-600 border border-danger-500/35 hover:bg-danger-50 hover:border-danger-500/60 active:bg-danger-100",
  gold: "bg-gold-300 text-ink-950 border border-gold-500/50 shadow-[inset_0_1px_0_rgba(255,255,255,0.35)] hover:bg-gold-200 active:bg-gold-300",
};

const sizes: Record<ButtonSize, string> = {
  xs: "h-7 px-2 text-[12px] gap-1.5 rounded-[7px]",
  sm: "h-8 px-2.5 text-[12.5px] gap-1.5 rounded-sm",
  md: "h-9 px-3.5 text-[13px] gap-2 rounded-control",
  lg: "h-10 px-4 text-[13.5px] gap-2 rounded-control",
};

const iconSizes: Record<ButtonSize, string> = {
  xs: "h-3.5 w-3.5",
  sm: "h-3.5 w-3.5",
  md: "h-4 w-4",
  lg: "h-4 w-4",
};

type IconProps = React.ComponentType<{ className?: string; strokeWidth?: number }>;

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: IconProps;
  iconRight?: IconProps;
  fullWidth?: boolean;
}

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
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cx(
        "inline-flex select-none items-center justify-center whitespace-nowrap font-semibold leading-none tracking-[0.005em]",
        "transition-[background-color,border-color,box-shadow,color,filter] duration-150",
        "disabled:cursor-not-allowed disabled:opacity-45 disabled:shadow-none",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
        variants[variant],
        sizes[size],
        fullWidth && "w-full",
        className,
      )}
      {...props}
    >
      {Icon ? <Icon className={cx("shrink-0", iconSizes[size])} strokeWidth={1.95} /> : null}
      {children}
      {IconRight ? (
        <IconRight className={cx("shrink-0", iconSizes[size])} strokeWidth={1.95} />
      ) : null}
    </button>
  );
}
