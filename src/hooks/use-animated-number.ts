import { useEffect, useRef, useState } from "react";

const DURATION_MS = 400;

/** Counts from the previous value to the new one instead of jumping. */
export function useAnimatedNumber(target: number) {
  const [value, setValue] = useState(target);
  const current = useRef(target);

  useEffect(() => {
    const from = current.current;
    if (from === target) return;

    const isReduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const start = performance.now();
    let frame = requestAnimationFrame(function tick(now) {
      const progress = isReduced ? 1 : Math.min(1, Math.max(0, (now - start) / DURATION_MS));
      const eased = 1 - (1 - progress) ** 3;
      current.current = Math.round(from + (target - from) * eased);
      setValue(current.current);
      if (progress < 1) frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [target]);

  return value;
}
