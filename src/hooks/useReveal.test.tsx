import { render } from '@testing-library/react';
import { useRef } from 'react';
import { vi } from 'vitest';
import { fitWidth, SectionHead } from '../components/SectionHead';
import { useReveal } from './useReveal';

function Probe({ skip = false }: { skip?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useReveal(ref, { skip });
  return (
    <div ref={ref}>
      <article data-r-group="" data-r-stagger="60" className="row">
        <span className="r-m" data-r="mask">
          <span className="r-t">01</span>
        </span>
        <p data-r="rise">Summary</p>
        <span className="r-m" data-r="count" data-r-delay="100">
          <span className="r-t">12</span>
        </span>
      </article>
      <p data-r="wipe" className="lone">
        Alone
      </p>
    </div>
  );
}

describe('useReveal', () => {
  it('reveals everything at once when skipped or without WAAPI', () => {
    render(<Probe skip />);
    for (const el of document.querySelectorAll('[data-r], [data-r-group]')) {
      expect(el).toHaveAttribute('data-reveal', 'in');
    }
  });

  it('plays groups in DOM order with stagger and per-item delay', () => {
    const calls: Array<{ el: Element; delay: number }> = [];
    const original = Element.prototype.animate;
    Element.prototype.animate = vi.fn(function (
      this: Element,
      _frames: Keyframe[] | PropertyIndexedKeyframes | null,
      options?: number | KeyframeAnimationOptions,
    ) {
      calls.push({
        el: this,
        delay: typeof options === 'object' ? Number(options.delay) : 0,
      });
      return {} as Animation;
    }) as typeof Element.prototype.animate;
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation(() => 1);
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {});
    try {
      render(<Probe />);
      // The jsdom IntersectionObserver mock reports intersecting on observe.
      expect(document.querySelector('.row')).toHaveAttribute(
        'data-reveal',
        'in',
      );
      expect(document.querySelector('.lone')).toHaveAttribute(
        'data-reveal',
        'in',
      );
      const delays = calls.map((c) => [c.el.textContent, c.delay]);
      expect(delays).toContainEqual(['01', 0]);
      expect(delays).toContainEqual(['Summary', 60]);
      // count: 2nd item slot (120) + its own 100 ms
      expect(delays).toContainEqual(['0', 220]);
      expect(calls.find((c) => c.el.textContent === 'Alone')).toBeDefined();
    } finally {
      Element.prototype.animate = original;
    }
  });
});

describe('SectionHead', () => {
  it('splits the title for the letter rise without changing its text', () => {
    render(
      <SectionHead id="t" kicker="Approach" title="Experiência total" />,
    );
    const h2 = document.getElementById('t') as HTMLElement;
    expect(h2.textContent).toBe('Experiência total');
    expect(h2).toHaveAttribute('aria-label', 'Experiência total');
    expect(h2.querySelectorAll('.w')).toHaveLength(2);
    expect(h2.querySelectorAll('.ch')).toHaveLength(
      'Experiênciatotal'.length,
    );
    expect(h2).toHaveAttribute('data-r', 'chars');
    expect(document.querySelector('.section-head__rule')).toHaveAttribute(
      'data-r',
      'rule',
    );
    expect(document.querySelector('.section-head__glint')).toHaveClass('amb');
    expect(fitWidth('Experiência total')).toBeGreaterThan(4);
  });
});
