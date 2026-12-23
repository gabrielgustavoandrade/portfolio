import {
  buildCapybaraSeries,
  evaluate,
  frameAt,
  MAX_TERMS,
  ORBIT_SECONDS,
  parseSeek,
  STAGES,
  TOTAL_SECONDS,
} from './fourier';

describe('fourier', () => {
  it('reconstructs the outline with the full series', () => {
    const series = buildCapybaraSeries();
    const [x, y] = evaluate(series, MAX_TERMS, 0);
    const [ox, oy] = series.outline[0];
    expect(Math.hypot(x - ox, y - oy)).toBeLessThan(2);
  });

  it('walks the stages and ends on the finished drawing', () => {
    expect(frameAt(0)).toEqual({ stage: 0, terms: 1, angle: 0 });
    const end = frameAt(TOTAL_SECONDS);
    expect(end.terms).toBe(STAGES[STAGES.length - 1]);
    expect(end.angle).toBeCloseTo(Math.PI * 2);
  });

  it('keeps orbiting the finished outline after the build', () => {
    const last = STAGES[STAGES.length - 1];
    const start = frameAt(TOTAL_SECONDS + 0.001);
    expect(start.orbit).toBe(true);
    expect(start.terms).toBe(last);
    expect(start.angle).toBeLessThan(0.01);
    const quarter = frameAt(TOTAL_SECONDS + ORBIT_SECONDS / 4);
    expect(quarter.angle).toBeCloseTo(Math.PI / 2);
    expect(quarter.terms).toBe(last);
    const wrapped = frameAt(TOTAL_SECONDS + ORBIT_SECONDS * 3.25);
    expect(wrapped.angle).toBeCloseTo(Math.PI / 2);
    expect(frameAt(TOTAL_SECONDS).orbit).toBeUndefined();
  });

  it('parses seek params', () => {
    expect(parseSeek('?fourier=0.5', 'fourier')).toBe(0.5);
    expect(parseSeek('?fourier=50', 'fourier')).toBe(0.5);
    expect(parseSeek('?replay=end', 'replay')).toBe(1);
    expect(parseSeek('?fourier=nope', 'fourier')).toBeNull();
    expect(parseSeek('', 'fourier')).toBeNull();
  });
});
