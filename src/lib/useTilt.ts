import { useRef } from "react";

interface TiltOptions {
  max?: number;
  disabled?: boolean;
}

export interface Tilt {
  ref: React.RefObject<HTMLElement | null>;
  handlers: {
    onPointerMove?: (event: React.PointerEvent<HTMLElement>) => void;
    onPointerLeave?: (event: React.PointerEvent<HTMLElement>) => void;
  };
  disabled: boolean;
}

/**
 * useTilt — a small 3D tilt with a pointer-following highlight.
 *
 * The element leans a couple of degrees toward the pointer and exposes the
 * pointer position as --mx / --my so a surface can render a soft radial glow.
 * Writes go straight to the node (no re-render) and it is off for touch input
 * and for reduced-motion preferences.
 */
export function useTilt({ max = 6, disabled = false }: TiltOptions = {}): Tilt {
  const ref = useRef<HTMLElement | null>(null);
  const off =
    disabled ||
    (typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true);

  const handlers: Tilt["handlers"] = off
    ? {}
    : {
        onPointerMove(event) {
          const node = ref.current;
          if (!node || event.pointerType === "touch") return;
          const rect = node.getBoundingClientRect();
          const x = (event.clientX - rect.left) / rect.width;
          const y = (event.clientY - rect.top) / rect.height;
          node.style.transform = `perspective(900px) rotateX(${((0.5 - y) * max).toFixed(2)}deg) rotateY(${((x - 0.5) * max).toFixed(2)}deg)`;
          node.style.setProperty("--mx", `${(x * 100).toFixed(1)}%`);
          node.style.setProperty("--my", `${(y * 100).toFixed(1)}%`);
        },
        onPointerLeave() {
          const node = ref.current;
          if (node) node.style.transform = "";
        },
      };

  return { ref, handlers, disabled: off };
}

export default useTilt;
