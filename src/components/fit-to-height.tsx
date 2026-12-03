"use client";

import { useCallback, useLayoutEffect, useRef } from "react";

const MIN_SCALE = 0.3;

/**
 * Shrinks its content until it fits the height this element gets from its parent (give it
 * `flex-1 min-h-0` in a column of fixed height). The content is laid out wider by 1/scale and
 * then scaled down, so it keeps the full width and its text wraps as it would at that width.
 * Content that already fits is left at full size.
 */
export function FitToHeight({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const outer = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);

  const fit = useCallback(() => {
    const box = outer.current;
    const content = inner.current;
    if (!box || !content) return;
    const available = box.clientHeight;

    const apply = (scale: number) => {
      content.style.width = `${100 / scale}%`;
      content.style.transform = scale < 1 ? `scale(${scale})` : "";
    };
    // offsetHeight ignores the transform, so this is the height at the width `scale` lays it out at.
    const fits = (scale: number) => {
      apply(scale);
      return content.offsetHeight * scale <= available;
    };

    if (fits(1)) return;
    // A smaller scale gives a wider layout and a shorter scaled height, so search for the largest that fits.
    let lo = MIN_SCALE;
    let hi = 1;
    for (let i = 0; i < 12; i++) {
      const mid = (lo + hi) / 2;
      if (fits(mid)) lo = mid;
      else hi = mid;
    }
    apply(lo);
  }, []);

  // Refit after every render: the auto-refresh brings new rows and totals.
  useLayoutEffect(fit);

  useLayoutEffect(() => {
    const observer = new ResizeObserver(fit);
    if (outer.current) observer.observe(outer.current);
    // Web fonts change the text size once they load.
    document.fonts?.ready.then(fit);
    return () => observer.disconnect();
  }, [fit]);

  return (
    <div ref={outer} className={`overflow-hidden ${className}`}>
      <div ref={inner} className="origin-top-left">
        {children}
      </div>
    </div>
  );
}
