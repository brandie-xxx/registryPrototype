import { MinistryMark } from "./Brand";

/**
 * The Ministry coat of arms, set in a laurel disc.
 * Kept as a named re-export so screens can pick whichever name reads better.
 */
export function CoatOfArms({ size = 52, className }) {
  return <MinistryMark size={size} className={className} />;
}

/**
 * Masthead used by every workspace screen: the crest, the screen title and a
 * quiet set of contextual actions on the right.
 */
export function ScreenHeader({ eyebrow, title, description, actions, meta }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-6">
      <div className="flex min-w-0 items-start gap-4">
        <MinistryMark
          size={52}
          className="-mt-0.5 shadow-card ring-2 ring-white"
        />
        <div className="min-w-0">
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-forest-700">
            {eyebrow}
          </p>
          <h1 className="mt-1 font-serif text-[27px] font-semibold leading-tight text-ink-900">
            {title}
          </h1>
          {description ? (
            <p className="mt-1 max-w-2xl text-[13px] text-ink-500">{description}</p>
          ) : null}
          {meta ? (
            <div className="mt-2.5 flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
              {meta}
            </div>
          ) : null}
        </div>
      </div>
      {actions ? (
        <div className="flex shrink-0 flex-wrap items-center gap-2 lg:mt-1.5">
          {actions}
        </div>
      ) : null}
    </div>
  );
}

export default CoatOfArms;
