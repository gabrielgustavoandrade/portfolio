import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { HawkingDot } from './HawkingDot';

describe('HawkingDot', () => {
  it('reveals the Hawking line only on the fifth tap', () => {
    const { container } = render(<HawkingDot />);
    const dot = screen.getByRole('button', { name: 'A distant amber point' });

    for (let i = 0; i < 4; i++) fireEvent.click(dot);
    expect(container.querySelector('[data-easter-line]')).toBeNull();

    fireEvent.click(dot);
    const line = container.querySelector('[data-easter-line="hawking"]');
    expect(line).not.toBeNull();
    expect(line).toHaveTextContent('Hawking radiation');

    // One more tap puts it away.
    fireEvent.click(dot);
    expect(container.querySelector('[data-easter-line]')).toBeNull();
  });

  it('closes on Escape and on a press outside', () => {
    const { container } = render(<HawkingDot />);
    const dot = screen.getByRole('button', { name: 'A distant amber point' });
    for (const close of [
      () => fireEvent.keyDown(document, { key: 'Escape' }),
      () => fireEvent.pointerDown(document.body),
    ]) {
      for (let i = 0; i < 5; i++) fireEvent.click(dot);
      expect(container.querySelector('[data-easter-line]')).not.toBeNull();
      close();
      expect(container.querySelector('[data-easter-line]')).toBeNull();
    }
  });

  it('gives visible feedback on each of taps 1-4', () => {
    const { container } = render(<HawkingDot />);
    const dot = screen.getByRole('button', { name: 'A distant amber point' });
    expect(dot).toHaveAttribute('data-charge', '0');
    expect(container.querySelector('.egg-hawking__ring')).toBeNull();

    for (let i = 1; i <= 4; i++) {
      fireEvent.click(dot);
      expect(dot).toHaveAttribute('data-charge', String(i));
      expect(dot.style.getPropertyValue('--charge')).toBe(String(i / 5));
      expect(container.querySelector('.egg-hawking__ring')).not.toBeNull();
    }

    // The fifth tap trades the ring for the line.
    fireEvent.click(dot);
    expect(container.querySelector('.egg-hawking__ring')).toBeNull();
    expect(dot).toHaveAttribute('data-charge', '5');
  });
});
