import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  motionPaused,
  onFrame,
  onMotionPause,
  runningLoops,
  setMotionPaused,
} from './live';

afterEach(() => setMotionPaused(false));

describe('the visitor’s pause', () => {
  it('stops every loop on the page and lets them go on again', () => {
    const el = document.createElement('div');
    const stop = onFrame(el, () => {});
    const before = runningLoops();
    expect(before).toBe(1);
    const heard = vi.fn();
    const off = onMotionPause(heard);

    setMotionPaused(true);
    expect(motionPaused()).toBe(true);
    expect(runningLoops()).toBe(0);
    expect(document.documentElement.dataset.motion).toBe('paused');

    setMotionPaused(false);
    expect(runningLoops()).toBe(before);
    expect(document.documentElement.dataset.motion).toBe('on');
    expect(heard).toHaveBeenCalledTimes(2);

    off();
    stop();
  });
});
