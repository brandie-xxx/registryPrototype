import { cx } from "../lib/cx";

export interface TimelineEvent {
  key?: string | number;
  tone?: "forest" | "ink" | "gold" | "danger" | "muted";
  icon?: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  meta?: React.ReactNode;
  title: React.ReactNode;
  description?: React.ReactNode;
  children?: React.ReactNode;
}

const dotTones: Record<NonNullable<TimelineEvent["tone"]>, string> = {
  forest: "bg-forest-600 text-white",
  ink: "bg-fg text-surface",
  gold: "bg-gold-400 text-ink-950",
  danger: "bg-danger-500 text-surface",
  muted: "bg-fg-subtle text-surface",
};

/**
 * Timeline — vertical audit trail. The connector and dots derive from the
 * surface colour so the trail reads correctly in both themes.
 */
export default function Timeline({
  events,
  className,
}: {
  events: TimelineEvent[];
  className?: string;
}) {
  return (
    <ol className={cx("relative", className)}>
      {events.map((event, index) => {
        const Icon = event.icon;
        const last = index === events.length - 1;
        return (
          <li key={event.key ?? index} className={cx("relative flex gap-3.5", last ? "" : "pb-5")}>
            <div className="relative flex flex-col items-center self-stretch">
              <span
                className={cx(
                  "z-10 flex h-6 w-6 shrink-0 items-center justify-center rounded-full ring-4 ring-surface",
                  dotTones[event.tone ?? "muted"],
                )}
              >
                {Icon ? (
                  <Icon className="h-3 w-3" strokeWidth={2.3} />
                ) : (
                  <span className="h-1.5 w-1.5 rounded-full bg-current" />
                )}
              </span>
              {!last ? (
                <span className="mt-0.5 w-px flex-1 bg-line-strong" aria-hidden="true" />
              ) : null}
            </div>
            <div className={cx("min-w-0 flex-1", last ? "" : "pb-1")}>
              {event.meta ? (
                <p className="tabular text-[10.5px] font-semibold uppercase tracking-[0.1em] text-fg-subtle">
                  {event.meta}
                </p>
              ) : null}
              <p className="mt-0.5 text-[12.5px] font-semibold text-fg">{event.title}</p>
              {event.description ? (
                <p className="mt-0.5 text-[12px] leading-relaxed text-fg-muted">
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
