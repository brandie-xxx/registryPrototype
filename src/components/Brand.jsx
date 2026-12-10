import { cx } from "../lib/cx";

/**
 * The Ministry's coat of arms, set in a laurel disc.
 * Shared by the sign-in panel, the sidebar rail and every screen masthead.
 */
export function MinistryMark({ size = "md", className }) {
  const dimensions = {
    sm: 24,
    md: 40,
    lg: 46,
    xl: 68,
  };
  const px = dimensions[size] ?? size;
  return (
    <span
      aria-hidden="true"
      className={cx(
        "inline-grid shrink-0 place-items-center overflow-hidden rounded-full bg-white ring-1 ring-ink-900/10",
        className,
      )}
      style={{ width: px, height: px }}
    >
      <img
        src="/coatOfArms.png"
        alt=""
        width={px}
        height={px}
        className="h-full w-full scale-[1.06] object-contain"
      />
    </span>
  );
}

export function Wordmark({ compact, tone = "light", className }) {
  const light = tone === "light";
  return (
    <div className={cx("flex items-center gap-3", className)}>
      <MinistryMark size={compact ? "md" : "lg"} />
      <div className="min-w-0 leading-tight">
        <p
          className={cx(
            "whitespace-nowrap text-[9px] font-semibold uppercase tracking-[0.14em]",
            light ? "text-gold-300" : "text-forest-700",
          )}
        >
          Government of Zimbabwe
        </p>
        {compact ? (
          <p
            className={cx(
              "mt-0.5 text-[13px] font-semibold",
              light ? "text-white" : "text-ink-900",
            )}
          >
            MICT&nbsp;EDMS
          </p>
        ) : (
          <>
            <p
              className={cx(
                "truncate font-serif font-semibold text-[17px]",
                light ? "text-white" : "text-ink-900",
              )}
            >
              Ministry of ICT, Postal &amp; Courier Services
            </p>
            <p
              className={cx(
                "mt-0.5 text-[11.5px] font-medium tracking-wide",
                light ? "text-white/60" : "text-ink-500",
              )}
            >
              Electronic Document &amp; Records Management System
            </p>
          </>
        )}
      </div>
    </div>
  );
}
