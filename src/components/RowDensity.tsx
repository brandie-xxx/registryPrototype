import { useRef } from "react";
import { Rows3, Rows4 } from "lucide-react";

type Density = "dense" | "roomy";

/**
 * RowDensity — switches table rows between dense and roomy.
 *
 * It sets `data-density` on the page frame, which CSS turns into row padding
 * (see .zoomable-table in src/index.css). No re-render, no layout shift.
 */
function paint(group: HTMLElement, density: Density): void {
  group.querySelectorAll<HTMLButtonElement>("button[data-density]").forEach((button) => {
    const active = button.dataset.density === density;
    button.setAttribute("aria-pressed", String(active));
    button.className = active
      ? "inline-flex h-6 w-6 items-center justify-center rounded-[6px] bg-surface text-fg shadow-card ring-1 ring-inset ring-line-strong"
      : "inline-flex h-6 w-6 items-center justify-center rounded-[6px] text-fg-subtle transition hover:text-fg";
  });
}

export default function RowDensity({ label = "Table row spacing" }: { label?: string }) {
  const group = useRef<HTMLDivElement | null>(null);

  const set = (density: Density) => {
    const scope = group.current?.closest<HTMLElement>(".page-frame");
    if (scope) scope.dataset.density = density;
    if (group.current) paint(group.current, density);
  };

  return (
    <div
      ref={group}
      role="group"
      aria-label={label}
      className="inline-flex items-center gap-0.5 rounded-control border border-line bg-surface-sunken p-0.5"
    >
      <button
        type="button"
        data-density="dense"
        aria-pressed="false"
        onClick={() => set("dense")}
        className="inline-flex h-6 w-6 items-center justify-center rounded-[6px] text-fg-subtle transition hover:text-fg"
        title="Dense rows"
        aria-label="Dense rows"
      >
        <Rows3 className="h-3.5 w-3.5" strokeWidth={1.9} />
      </button>
      <button
        type="button"
        data-density="roomy"
        aria-pressed="false"
        onClick={() => set("roomy")}
        className="inline-flex h-6 w-6 items-center justify-center rounded-[6px] text-fg-subtle transition hover:text-fg"
        title="Roomy rows"
        aria-label="Roomy rows"
      >
        <Rows4 className="h-3.5 w-3.5" strokeWidth={1.9} />
      </button>
    </div>
  );
}
