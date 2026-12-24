import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { BananaStar } from './BananaStar';

const isOpen = () =>
  document.querySelector('[data-easter-card="banana"]') !== null;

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
    expect(card?.querySelectorAll('li')).toHaveLength(3);
    expect(text).not.toMatch(/falls? up|from the black hole/i);

    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(document.querySelector('[data-easter-card="banana"]')).toBeNull();
  });

  it('draws a banana with an idle antimatter glow', () => {
    render(<BananaStar />);
    const button = screen.getByRole('button', { name: /banana adrift/i });
    expect(button.querySelector('.egg-banana__glyph')).not.toBeNull();
    expect(button.querySelector('.egg-banana__aura')).not.toBeNull();
    expect(button.querySelectorAll('.egg-banana__spark').length).toBe(4);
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

  it('closes on a press outside the card, but not inside it', () => {
    render(<BananaStar />);
    fireEvent.click(screen.getByRole('button', { name: /banana adrift/i }));
    expect(isOpen()).toBe(true);

    const card = document.querySelector(
      '[data-easter-card="banana"]',
    ) as HTMLElement;
    fireEvent.pointerDown(card);
    expect(isOpen()).toBe(true);

    fireEvent.pointerDown(document.body);
    expect(isOpen()).toBe(false);
  });

  it('closes once the star scrolls out of view', () => {
    let report: IntersectionObserverCallback = () => {};
    const observed: Element[] = [];
    class LeavingObserver {
      constructor(callback: IntersectionObserverCallback) {
        report = callback;
      }
      observe(target: Element) {
        observed.push(target);
      }
      unobserve() {}
      disconnect() {}
      takeRecords() {
        return [];
      }
    }
    const original = globalThis.IntersectionObserver;
    globalThis.IntersectionObserver =
      LeavingObserver as unknown as typeof IntersectionObserver;
    try {
      render(<BananaStar />);
      const star = screen.getByRole('button', { name: /banana adrift/i });
      fireEvent.click(star);
      expect(isOpen()).toBe(true);
      expect(observed).toContain(star);

      act(() => {
        report(
          [
            {
              isIntersecting: false,
              target: star,
            } as unknown as IntersectionObserverEntry,
          ],
          {} as IntersectionObserver,
        );
      });
      expect(isOpen()).toBe(false);
    } finally {
      globalThis.IntersectionObserver = original;
    }
  });
});
