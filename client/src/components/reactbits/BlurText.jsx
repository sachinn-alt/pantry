/**
 * React Bits-inspired staggered blur-to-crisp text reveal for headings and hero titles.
 */
export function BlurText({ text, as: Component = 'span', className = '', delayStepMs = 45 }) {
  const words = String(text ?? '').split(' ');

  return (
    <Component className={`rb-blur-text ${className}`.trim()}>
      {words.map((word, idx) => (
        <span
          key={`${word}-${idx}`}
          className="rb-blur-word"
          style={{ animationDelay: `${idx * delayStepMs}ms` }}
        >
          {word}
          {idx < words.length - 1 ? '\u00A0' : ''}
        </span>
      ))}
    </Component>
  );
}
