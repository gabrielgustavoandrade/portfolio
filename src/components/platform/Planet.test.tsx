import { cleanup, render, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as live from '../../utils/live';
import { Planet } from './Planet';
import * as gl from './planetGl';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('Planet', () => {
  it('keeps the still when WebGL is missing', async () => {
    const create = vi.spyOn(gl, 'createPlanet').mockResolvedValue(null);
    const { container } = render(<Planet reducedMotion={false} />);
    await waitFor(() => expect(create).toHaveBeenCalled());
    expect(container.querySelector('img')).not.toBeNull();
    expect(container.querySelector('canvas')).toBeNull();
  });

  it('fades the turning planet in and cleans it up', async () => {
    const planet = { draw: vi.fn(), resize: vi.fn(), destroy: vi.fn() };
    vi.spyOn(gl, 'createPlanet').mockResolvedValue(planet);
    const { container, unmount } = render(<Planet reducedMotion={false} />);
    const box = container.querySelector<HTMLElement>('.planet');
    await waitFor(() => expect(box?.dataset.turning).toBe('true'));
    expect(planet.draw).toHaveBeenCalled();
    unmount();
    expect(planet.destroy).toHaveBeenCalledTimes(1);
  });

  it('gets ready before its section is reached', () => {
    vi.useFakeTimers();
    // never near the screen
    vi.spyOn(live, 'watchLive').mockReturnValue(() => {});
    const create = vi.spyOn(gl, 'createPlanet').mockResolvedValue(null);
    render(<Planet reducedMotion={false} />);
    vi.advanceTimersByTime(3000);
    expect(create).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
  });

  it('stays still under reduced motion', () => {
    const create = vi.spyOn(gl, 'createPlanet');
    render(<Planet reducedMotion />);
    expect(create).not.toHaveBeenCalled();
  });
});
