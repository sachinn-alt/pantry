import { useRef } from 'react';

/**
 * React Bits-inspired interactive container card with pointer-tracking radial spotlight glow.
 */
export function SpotlightCard({
  as: Component = 'div',
  className = '',
  spotlightColor = 'rgba(34, 197, 94, 0.16)',
  children,
  onMouseMove,
  ...rest
}) {
  const cardRef = useRef(null);

  function handleMouseMove(event) {
    const el = cardRef.current;
    if (el) {
      const rect = el.getBoundingClientRect();
      el.style.setProperty('--mouse-x', `${event.clientX - rect.left}px`);
      el.style.setProperty('--mouse-y', `${event.clientY - rect.top}px`);
      el.style.setProperty('--spotlight-color', spotlightColor);
    }
    onMouseMove?.(event);
  }

  return (
    <Component
      ref={cardRef}
      className={`rb-spotlight-card ${className}`.trim()}
      onMouseMove={handleMouseMove}
      {...rest}
    >
      {children}
    </Component>
  );
}
