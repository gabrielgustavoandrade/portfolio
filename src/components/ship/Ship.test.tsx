import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { measurePlan, Ship } from './Ship';

const rect = (x: number, y: number, w: number, h: number) =>
  ({
    left: x,
    top: y,
    right: x + w,
    bottom: y + h,
    width: w,
    height: h,
    x,
    y,
    toJSON: () => ({}),
  }) as DOMRect;

function Page() {
  return (
    <>
      <header id="top" />
      <main>
        <section id="about">
          <div className="section-head" />
        </section>
      </main>
      <footer>
        <p className="footer__meta">credit</p>
        <i data-madrid="hidden" />
        <i data-madrid="shown" />
      </footer>
      <Ship />
    </>
  );
}

function mockLayout() {
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(768);
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(
    function (this: Element) {
      if (this.matches('#about .section-head')) return rect(18, 1300, 354, 200);
      if (this.matches('.footer__meta')) return rect(18, 5000, 200, 30);
      if (this.matches('[data-madrid="shown"]')) return rect(148, 5498, 4, 4);
      return rect(0, 0, 0, 0);
    },
  );
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('Ship', () => {
  it('plans a flight that ends on the Madrid that is showing', () => {
    mockLayout();
    render(<Page />);
    const plan = measurePlan();
    expect(plan?.pin).toMatchObject({ x: 150, y: 5500 });
    const ys = plan?.points.map((p) => p.y) ?? [];
    expect([...ys].sort((a, b) => a - b)).toEqual(ys);
    expect(ys[ys.length - 1]).toBe(5044);
  });

  it('takes off on a single mount (no StrictMode second chance)', async () => {
    mockLayout();
    const { container } = render(<Page />);
    const craft = container.querySelector<HTMLElement>('.ship__craft');
    await vi.waitFor(() =>
      expect(craft?.style.transform).toMatch(/^translate3d\(/),
    );
    expect(container.querySelector('footer')?.dataset.landed).toBe('false');
  });

  it('has no plan on a page without a landing site', () => {
    render(<Ship />);
    expect(measurePlan()).toBeNull();
  });
});
