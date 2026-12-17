/**
 * React Bits-inspired staggered entry container for list cards, modals, and banners.
 */
export function AnimatedContent({ index = 0, className = '', children }) {
  const cappedDelay = Math.min(index, 12) * 35;

  return (
    <div
      className={`rb-animated-content ${className}`.trim()}
      style={{ animationDelay: `${cappedDelay}ms` }}
    >
      {children}
    </div>
  );
}
