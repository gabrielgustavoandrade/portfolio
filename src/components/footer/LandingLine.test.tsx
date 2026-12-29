import { cleanup, render } from '@testing-library/react';
import { useRef } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LandingLine } from './LandingLine';

const rect = (x: number, y: number, w: number, h: number) =>
  ({
    x,
    y,
    left: x,
    top: y,
    right: x + w,
    bottom: y + h,
    width: w,
    height: h,
    toJSON: () => ({}),
  }) as DOMRect;

function Host() {
  const ref = useRef<HTMLElement>(null);
  return (
    <footer ref={ref}>
      <p className="footer__meta">credit</p>
      <i data-madrid="" />
      <LandingLine host={ref} reducedMotion />
    </footer>
  );
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('LandingLine', () => {
  // No StrictMode on purpose: its second mount hid that the footer's ref is
  // not attached yet when a child's layout effect runs, so production never
  // measured and the line never landed.
  it('measures Madrid on a single mount and draws a line to it', () => {
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(
      function (this: Element) {
        if (this.tagName === 'FOOTER') return rect(0, 100, 390, 800);
        if (this.matches('.footer__meta')) return rect(18, 250, 200, 30);
        if (this.matches('[data-madrid]')) return rect(148, 598, 4, 4);
        if (this.matches('.landing__side')) return rect(8, 100, 2, 1);
        return rect(0, 0, 0, 0);
      },
    );
    const { container } = render(<Host />);
    const d = container.querySelector('.landing__line')?.getAttribute('d');
    expect(d).toMatch(/^M9\.0 0V196\.0C.* 150\.0 500\.0$/);
  });
});
