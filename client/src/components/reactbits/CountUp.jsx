import { useEffect, useRef, useState } from 'react';

/**
 * React Bits-inspired smooth eased counter using requestAnimationFrame.
 * Falls back immediately to exact target value when reduced motion is preferred or in non-browser DOMs.
 */
export function CountUp({ to = 0, duration = 520, decimals = 0, prefix = '', suffix = '' }) {
  const target = Number(to) || 0;
  const canAnimate =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const [displayValue, setDisplayValue] = useState(canAnimate ? 0 : target);
  const previousRef = useRef(canAnimate ? 0 : target);

  useEffect(() => {
    if (!canAnimate) {
      setDisplayValue(target);
      previousRef.current = target;
      return;
    }

    const from = previousRef.current;
    if (from === target) {
      setDisplayValue(target);
      return;
    }

    let frameId = null;
    const startTime = performance.now();

    function step(now) {
      const progress = Math.min(1, (now - startTime) / duration);
      // Cubic ease-out for snappy deceleration
      const eased = 1 - Math.pow(1 - progress, 3);
      const next = from + (target - from) * eased;
      setDisplayValue(next);

      if (progress < 1) {
        frameId = requestAnimationFrame(step);
      } else {
        previousRef.current = target;
      }
    }

    frameId = requestAnimationFrame(step);
    return () => {
      if (frameId !== null) cancelAnimationFrame(frameId);
    };
  }, [target, duration, canAnimate]);

  const formatted =
    decimals > 0 ? displayValue.toFixed(decimals) : String(Math.round(displayValue));

  return (
    <span className="rb-countup">
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}
