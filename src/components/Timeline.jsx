import { cx } from "../lib/cx";

/**
 * Timeline — vertical audit trail.
 * events: [{ key, tone, icon, meta, title, description, children }]
 */
const dotTones = {
  forest: "bg-forest-600 ring-forest-100",
  ink: "bg-ink-700 ring-ink-100",
  gold: "bg-gold-400 ring-gold-100",
  danger: "bg-danger-500 ring-danger-100",
  muted: "bg-ink-300 ring-ink-100",
};

export default function Timeline({ events, className }) {
  return (
    <ol className={cx("relative space-y-0", className)}>
      {events.map((event, index) => {
        const Icon = event.icon;
        const last = index === events.length - 1;
        return (
          <li
            key={event.key ?? index}
            className={cx("relative flex gap-4", last ? "" : "pb-6")}
          >
            <div className="relative flex flex-col items-center self-stretch">
              <span
                className={cx(
                  "z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ring-4",
                  dotTones[event.tone ?? "muted"],
                )}
              >
                {Icon ? (
                  <Icon className="h-3.5 w-3.5 text-white" strokeWidth={2.2} />
                ) : (
                  <span className="h-1.5 w-1.5 rounded-full bg-white/90" />
                )}
              </span>
              {!last ? (
                <span className="mt-1 w-px flex-1 bg-paper-line-strong" aria-hidden="true" />
              ) : null}
            </div>
            <div className={cx("min-w-0 flex-1", last ? "" : "pb-1")}>
              {event.meta ? (
                <p className="tabular text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-400">
                  {event.meta}
                </p>
              ) : null}
              <p className="mt-0.5 text-[13.5px] font-semibold text-ink-900">
                {event.title}
              </p>
              {event.description ? (
                <p className="mt-0.5 text-[12.5px] leading-relaxed text-ink-500">
                  {event.description}
                </p>
              ) : null}
              {event.children}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
