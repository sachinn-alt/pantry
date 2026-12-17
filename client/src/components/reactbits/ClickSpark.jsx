import { useCallback, useEffect, useRef } from 'react';

/**
 * React Bits-inspired lightweight canvas click-spark micro-interaction wrapper.
 * Emits radial sparks on pointer clicks while remaining inert in headless test DOMs.
 */
export function ClickSpark({
  sparkColor = '#22c55e',
  sparkCount = 8,
  sparkRadius = 18,
  duration = 380,
  children,
}) {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  const sparksRef = useRef([]);
  const frameRef = useRef(null);

  const drawFrame = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let ctx = null;
    try {
      ctx = canvas.getContext('2d');
    } catch {
      return;
    }
    if (!ctx) return;

    const now = performance.now();
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    sparksRef.current = sparksRef.current.filter((spark) => {
      const elapsed = now - spark.startTime;
      if (elapsed >= duration) return false;

      const t = elapsed / duration;
      const eased = 1 - Math.pow(1 - t, 2);
      const dist = eased * sparkRadius;
      const len = (1 - t) * 7;

      const x1 = spark.x + Math.cos(spark.angle) * dist;
      const y1 = spark.y + Math.sin(spark.angle) * dist;
      const x2 = spark.x + Math.cos(spark.angle) * (dist + len);
      const y2 = spark.y + Math.sin(spark.angle) * (dist + len);

      ctx.strokeStyle = sparkColor;
      ctx.globalAlpha = 1 - t;
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      return true;
    });

    if (sparksRef.current.length > 0) {
      frameRef.current = requestAnimationFrame(drawFrame);
    } else {
      frameRef.current = null;
    }
  }, [duration, sparkColor, sparkRadius]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    function syncSize() {
      const rect = container.getBoundingClientRect();
      canvas.width = Math.max(1, Math.floor(rect.width));
      canvas.height = Math.max(1, Math.floor(rect.height));
    }

    syncSize();
    window.addEventListener('resize', syncSize);
    return () => {
      window.removeEventListener('resize', syncSize);
      if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
    };
  }, []);

  function handlePointerDown(event) {
    if (
      (typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent)) ||
      (typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
    ) {
      return;
    }

    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    // Only trigger sparks on interactive controls for tasteful micro-feedback
    if (!event.target?.closest?.('button, .filter-pill, .nav-tab')) return;

    const rect = container.getBoundingClientRect();
    canvas.width = Math.max(1, Math.floor(rect.width));
    canvas.height = Math.max(1, Math.floor(rect.height));

    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const now = performance.now();

    for (let i = 0; i < sparkCount; i += 1) {
      sparksRef.current.push({
        x,
        y,
        angle: (2 * Math.PI * i) / sparkCount,
        startTime: now,
      });
    }

    if (frameRef.current === null) {
      frameRef.current = requestAnimationFrame(drawFrame);
    }
  }

  return (
    <div ref={containerRef} className="rb-click-spark-wrap" onPointerDown={handlePointerDown}>
      <canvas ref={canvasRef} className="rb-click-spark-canvas" aria-hidden="true" />
      {children}
    </div>
  );
}
