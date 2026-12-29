import {
  applyRipple,
  easeStreak,
  emberAmount,
  isIgnoredTarget,
  MAX_STREAK,
  makeStars,
  mulberry32,
  photonColor,
  RIPPLE_PUSH,
  rippleImpulse,
  shootZone,
  springStep,
  springStepAll,
  starCountFor,
  streakLength,
  thinning,
  wrap,
} from './journeySky';

describe('journeySky simulation', () => {
  it('seeded star positions are deterministic', () => {
    const a = makeStars(110);
    const b = makeStars(110);
    expect(Array.from(a.x)).toEqual(Array.from(b.x));
    expect(Array.from(a.y)).toEqual(Array.from(b.y));
    expect(Array.from(a.layer)).toEqual(Array.from(b.layer));
    // A smaller field is a prefix of a larger one.
    const c = makeStars(300);
    expect(Array.from(c.x.slice(0, 110))).toEqual(Array.from(a.x));
    expect(mulberry32(7)()).toBe(mulberry32(7)());
    expect(mulberry32(7)()).not.toBe(mulberry32(8)());
  });

  it('keeps stars bone or amber with visible sizes and alphas', () => {
    const s = makeStars(300);
    for (let i = 0; i < s.count; i += 1) {
      expect([0, 1]).toContain(s.tint[i]);
      expect(s.size[i]).toBeGreaterThanOrEqual(0.6);
      expect(s.size[i]).toBeLessThanOrEqual(2.01);
      expect(s.base[i]).toBeLessThanOrEqual(0.91);
    }
  });

  it('spring settles back to 0 within about a second', () => {
    let x = 0;
    let v = rippleImpulse(0);
    let peak = 0;
    for (let i = 0; i < 75; i += 1) {
      [x, v] = springStep(x, v, 1 / 60);
      peak = Math.max(peak, Math.abs(x));
    }
    // ~1.25 s in.
    expect(Math.abs(x)).toBeLessThan(0.5);
    expect(peak).toBeGreaterThan(RIPPLE_PUSH * 0.8);
    expect(peak).toBeLessThan(RIPPLE_PUSH * 1.2);
    for (let i = 0; i < 45; i += 1) [x, v] = springStep(x, v, 1 / 60);
    expect(Math.abs(x)).toBeLessThan(0.05);
  });

  it('array spring and ripple push stars outward then return', () => {
    const sx = new Float32Array([100, 400]);
    const sy = new Float32Array([100, 100]);
    const ox = new Float32Array(2);
    const oy = new Float32Array(2);
    const vx = new Float32Array(2);
    const vy = new Float32Array(2);
    const moved = applyRipple(sx, sy, vx, vy, 2, 80, 100);
    expect(moved).toBe(1); // second star is beyond 150px
    expect(vx[0]).toBeGreaterThan(0);
    expect(vx[1]).toBe(0);
    let peak = 0;
    for (let i = 0; i < 120; i += 1) {
      springStepAll(ox, vx, 2, 1 / 60);
      springStepAll(oy, vy, 2, 1 / 60);
      peak = Math.max(peak, ox[0]);
    }
    expect(peak).toBeGreaterThan(1);
    expect(peak).toBeLessThanOrEqual(RIPPLE_PUSH + 0.5);
    expect(Math.abs(ox[0])).toBeLessThan(0.05);
  });

  it('clamps streak length at 28px and eases back to a dot', () => {
    expect(streakLength(100000, 0.04)).toBe(MAX_STREAK);
    expect(streakLength(-100000, 0.04)).toBe(MAX_STREAK);
    expect(streakLength(500, 0.02)).toBeCloseTo(10, 5);
    expect(streakLength(0, 0.04)).toBe(0);
    let s = easeStreak(0, 2000, 0.016);
    expect(s).toBe(2000);
    for (let i = 0; i < 40; i += 1) s = easeStreak(s, 0, 1 / 60);
    expect(s).toBeLessThan(2000 * 0.02);
  });

  it('scales star count by viewport width', () => {
    expect(starCountFor(390, 844)).toBe(110);
    expect(starCountFor(599, 1200)).toBe(110);
    const laptop = starCountFor(1440, 900);
    expect(laptop).toBeGreaterThan(110);
    expect(laptop).toBeLessThanOrEqual(300);
    expect(starCountFor(3840, 2160)).toBe(300);
  });

  it('walks photon colour amber > dark amber > bone > earth blue by leg', () => {
    const c = [0, 0, 0];
    // 0 Work: amber, next to the black hole.
    expect(photonColor(0, c)).toEqual([255, 176, 74]);
    // 1 Platform: still warm, part way to bone.
    const platform = [...photonColor(1, c)];
    expect(platform).not.toEqual([255, 176, 74]);
    expect(platform[2]).toBeLessThan(160);
    // 2 Harness: warm bone (deep space), not yet pure bone.
    const harness = [...photonColor(2, c)];
    expect(harness[2]).toBeGreaterThan(platform[2]);
    expect(harness).not.toEqual([243, 235, 216]);
    // Bone between Harness and Experience, then cooling toward Earth.
    expect(photonColor(2.5, c)).toEqual([243, 235, 216]);
    expect(photonColor(3, c)).toEqual([243, 235, 216]);
    expect(photonColor(4, c)).not.toEqual([243, 235, 216]);
    expect(photonColor(5, c)).toEqual([159, 192, 255]);
    expect(photonColor(6, c)).toEqual([159, 192, 255]);
  });

  it('fades embers past Platform, thins stars from About, streaks deep space only', () => {
    expect(emberAmount(0)).toBe(1);
    expect(emberAmount(1)).toBeGreaterThan(0);
    expect(emberAmount(1.6)).toBe(0);
    expect(emberAmount(0.8)).toBeCloseTo(0.5, 5);
    // Shooting stars: Harness (2) to Experience (3), never over the
    // Platform schematic (1) or from About (4) on.
    expect(shootZone(1)).toBe(false);
    expect(shootZone(2)).toBe(true);
    expect(shootZone(3)).toBe(true);
    expect(shootZone(4)).toBe(false);
    expect(thinning(3, 0.9)).toBe(1);
    expect(thinning(5, 0.1)).toBe(1);
    expect(thinning(5, 1)).toBeLessThan(0.2);
  });

  it('wraps and ignores interactive targets', () => {
    expect(wrap(-10, 100)).toBe(90);
    expect(wrap(250, 100)).toBe(50);
    expect(isIgnoredTarget(null)).toBe(false);
    document.body.innerHTML =
      '<a id="a"><span id="s"></span></a><p id="p"></p>';
    expect(isIgnoredTarget(document.getElementById('s'))).toBe(true);
    expect(isIgnoredTarget(document.getElementById('p'))).toBe(false);
    document.body.innerHTML = '';
  });
});
