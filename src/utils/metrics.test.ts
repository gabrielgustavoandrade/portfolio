import { describe, expect, it } from 'vitest';
import { splitMetrics } from './metrics';

describe('splitMetrics', () => {
  it('returns the whole text when there are no metrics', () => {
    expect(splitMetrics('Plain text', [])).toEqual([
      { text: 'Plain text', metric: false },
    ]);
  });

  it('wraps a metric in the middle of the text', () => {
    expect(splitMetrics('Cut rollout times 40% overall', ['40%'])).toEqual([
      { text: 'Cut rollout times ', metric: false },
      { text: '40%', metric: true },
      { text: ' overall', metric: false },
    ]);
  });

  it('handles a metric that is the whole text', () => {
    expect(splitMetrics('12 countries', ['12 countries'])).toEqual([
      { text: '12 countries', metric: true },
    ]);
  });

  it('matches only the first occurrence', () => {
    const parts = splitMetrics('40% then 40%', ['40%']);
    expect(parts.filter((p) => p.metric)).toHaveLength(1);
    expect(parts[0]).toEqual({ text: '40%', metric: true });
  });

  it('ignores metrics that are absent or overlap an earlier one', () => {
    const parts = splitMetrics('USD 1M+/day in payments', [
      'USD 1M+/day',
      '1M+',
      'missing',
    ]);
    expect(parts.filter((p) => p.metric).map((p) => p.text)).toEqual([
      'USD 1M+/day',
    ]);
  });

  it('orders multiple metrics by position and preserves the text', () => {
    const text = 'Good Eggs: 7,000+ products in 12 countries';
    const parts = splitMetrics(text, ['12 countries', '7,000+ products']);
    expect(parts.filter((p) => p.metric).map((p) => p.text)).toEqual([
      '7,000+ products',
      '12 countries',
    ]);
    expect(parts.map((p) => p.text).join('')).toBe(text);
  });
});
