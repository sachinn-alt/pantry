import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AnimatedContent } from '../components/reactbits/AnimatedContent.jsx';
import { BlurText } from '../components/reactbits/BlurText.jsx';
import { ClickSpark } from '../components/reactbits/ClickSpark.jsx';
import { CountUp } from '../components/reactbits/CountUp.jsx';
import { SpotlightCard } from '../components/reactbits/SpotlightCard.jsx';

describe('React Bits Micro-Animation Components', () => {
  it('updates CSS pointer spotlight coordinates on SpotlightCard hover', () => {
    render(
      <SpotlightCard data-testid="spot-card" spotlightColor="rgba(34, 197, 94, 0.25)">
        <span>Card Body</span>
      </SpotlightCard>
    );

    const card = screen.getByTestId('spot-card');
    card.getBoundingClientRect = () => ({ left: 10, top: 20, width: 200, height: 100 });
    fireEvent.mouseMove(card, { clientX: 60, clientY: 55 });

    expect(card.style.getPropertyValue('--mouse-x')).toBe('50px');
    expect(card.style.getPropertyValue('--mouse-y')).toBe('35px');
    expect(card.style.getPropertyValue('--spotlight-color')).toBe('rgba(34, 197, 94, 0.25)');
  });

  it('renders formatted CountUp, BlurText, AnimatedContent, and ClickSpark cleanly', () => {
    render(
      <ClickSpark>
        <BlurText text="Pantry Kitchen" as="h2" />
        <CountUp to={140.5} decimals={2} prefix="₹" />
        <AnimatedContent index={2}>
          <button type="button">Spark Button</button>
        </AnimatedContent>
      </ClickSpark>
    );

    expect(screen.getByRole('heading', { name: 'Pantry Kitchen' })).toBeInTheDocument();
    expect(screen.getByText('₹140.50')).toBeInTheDocument();
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Spark Button' }));
  });
});
