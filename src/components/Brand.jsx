import { cx } from "../lib/cx";
import { CoatOfArms } from "./CoatOfArms";

/**
 * The system mark: the Zimbabwe coat of arms on its disc.
 * One component for the rail, sign-in panel and anywhere else the crest
 * appears, so the artwork and ring treatment never drift.
 */
export function MinistryMark({ size = "md", className }) {
  return <CoatOfArms size={size} className={className} />;
}

/**
 * Wordmark — crest plus the official name, for the sign-in panel and footer.
 * tone="light" is for dark (ink) backgrounds; "dark" for paper.
 */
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
          <p className={cx("mt-0.5 text-[13px] font-semibold", light ? "text-white" : "text-fg")}>
            MICT&nbsp;EDMS
          </p>
        ) : (
          <>
            <p
              className={cx(
                "truncate font-serif font-semibold text-[16px]",
                light ? "text-white" : "text-fg",
              )}
            >
              Ministry of ICT, Postal &amp; Courier Services
            </p>
            <p
              className={cx(
                "mt-0.5 text-[11px] font-medium tracking-wide",
                light ? "text-white/60" : "text-fg-muted",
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
