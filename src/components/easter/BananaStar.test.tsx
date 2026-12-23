import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { BananaStar } from './BananaStar';

describe('BananaStar', () => {
  it('shows two opposite 511 keV rays and a fact card, then closes', () => {
    render(<BananaStar style={{ top: 10, left: 10 }} />);
    fireEvent.click(
      screen.getByRole('button', { name: 'A banana adrift in deep space' }),
    );

    const card = document.querySelector('[data-easter-card="banana"]');
    expect(card).not.toBeNull();
    const text = card?.textContent ?? '';
    expect(text).toContain('K-40');
    expect(text).toContain('511 keV');
    expect(text).toContain('150 positrons');
    expect(text).not.toContain('75 min');
    expect(document.querySelectorAll('[data-ray="511"]')).toHaveLength(2);
    expect(document.querySelectorAll('[data-ripple]').length).toBeGreaterThan(
      0,
    );
    // Playful about dark matter, never claims the banana emits it.
    expect(text).toContain('dark matter');
    expect(text).not.toMatch(/falls? up|from the black hole/i);

    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(document.querySelector('[data-easter-card="banana"]')).toBeNull();
  });

  it('draws a banana with an idle black-matter aura', () => {
    render(<BananaStar />);
    const button = screen.getByRole('button', { name: /banana adrift/i });
    expect(button.querySelector('.egg-banana__glyph')).not.toBeNull();
    expect(button.querySelector('.egg-banana__aura')).not.toBeNull();
    expect(button.querySelectorAll('.egg-banana__wisp').length).toBe(4);
  });

  it('dismisses the card with Escape', () => {
    render(<BananaStar />);
    fireEvent.click(screen.getByRole('button', { name: /banana adrift/i }));
    expect(
      document.querySelector('[data-easter-card="banana"]'),
    ).not.toBeNull();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(document.querySelector('[data-easter-card="banana"]')).toBeNull();
  });
});
