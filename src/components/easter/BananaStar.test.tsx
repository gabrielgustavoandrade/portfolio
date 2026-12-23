import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { BananaStar } from './BananaStar';

describe('BananaStar', () => {
  it('shows two opposite 511 keV rays and a fact card, then closes', () => {
    render(<BananaStar style={{ top: 10, left: 10 }} />);
    fireEvent.click(
      screen.getByRole('button', { name: 'A small yellow star' }),
    );

    const card = document.querySelector('[data-easter-card="banana"]');
    expect(card).not.toBeNull();
    const text = card?.textContent ?? '';
    expect(text).toContain('K-40');
    expect(text).toContain('511 keV');
    expect(text).toContain('150 positrons');
    expect(text).not.toContain('75 min');
    expect(document.querySelectorAll('[data-ray="511"]')).toHaveLength(2);

    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(document.querySelector('[data-easter-card="banana"]')).toBeNull();
  });

  it('dismisses the card with Escape', () => {
    render(<BananaStar />);
    fireEvent.click(screen.getByRole('button', { name: /yellow star/i }));
    expect(
      document.querySelector('[data-easter-card="banana"]'),
    ).not.toBeNull();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(document.querySelector('[data-easter-card="banana"]')).toBeNull();
  });
});
