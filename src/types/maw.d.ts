/**
 * Typings for the Maw runtime scripts served from /public/maw (gsap.min.js,
 * shaders.js, maw.js) and the globals the ?capture=1 mode exposes.
 * Only the surface the hero actually uses is described.
 */

import type { ShotPose } from '../components/maw/shot';

export type GsapVars = Record<string, unknown>;

export interface GsapTween {
  kill(): void;
}

export interface GsapTimeline extends GsapTween {
  to(
    targets: unknown,
    vars: GsapVars,
    position?: number | string,
  ): GsapTimeline;
  fromTo(
    targets: unknown,
    from: GsapVars,
    to: GsapVars,
    position?: number | string,
  ): GsapTimeline;
  call(
    callback: () => void,
    params?: unknown[] | null,
    position?: number | string,
  ): GsapTimeline;
  play(from?: number): GsapTimeline;
  pause(): GsapTimeline;
  totalTime(time: number, suppressEvents?: boolean): GsapTimeline;
  duration(): number;
  progress(): number;
}

export interface Gsap {
  set(targets: unknown, vars: GsapVars): unknown;
  to(targets: unknown, vars: GsapVars): GsapTween;
  fromTo(targets: unknown, from: GsapVars, to: GsapVars): GsapTween;
  timeline(vars?: GsapVars): GsapTimeline;
  delayedCall(delay: number, callback: () => void): GsapTween;
  getProperty(target: unknown, property: string): number | string;
  killTweensOf(targets: unknown): void;
  updateRoot(time: number): void;
  ticker: {
    time: number;
    lagSmoothing(threshold: number, adjustedLag?: number): void;
    add(callback: (...args: never[]) => void): void;
    remove(callback: (...args: never[]) => void): void;
  };
}

export interface MawRect {
  x: number;
  y: number;
  w: number;
  h: number;
  k: number;
}

export interface MawApi {
  cam: {
    zoom: number;
    el: number;
    az: number;
    glow: number;
    x: number;
    y: number;
    expo: number;
  };
  /** Scroll camera, composed on top of `cam`. */
  shot: ShotPose;
  paused: boolean;
  onPause: ((paused: boolean) => void) | null;
  onRestore?: (() => void) | null;
  measure?: (() => void) | null;
  ready: Promise<unknown>;
  rects: MawRect[];
  rectDy: number;
  /** The hole on screen: centre and shadow radius in CSS px, exposure 0..1. */
  hole: { x: number; y: number; r: number; power: number };
  init(canvas: HTMLCanvasElement, options?: { preserve?: boolean }): boolean;
  setPaused(paused: boolean): void;
  resize(cssW: number, cssH: number, dpr: number, scale: number): void;
  render(t: number, az: number, el: number, dt: number): void;
  snapFades(): void;
  fading(): boolean;
  finish(): void;
  isHDR(): boolean;
  layout(): unknown;
}

/** Deterministic capture hook, only present with ?capture=1. */
export interface MawCaptureHook {
  ready: Promise<void>;
  webgl: boolean;
  hdr: boolean;
  readonly time: number;
  step(dt: number): number;
  /** Optional finger script: [x, y] in CSS px while down, null when up. */
  script?: (t: number) => readonly [number, number] | null | undefined;
}

declare global {
  interface Window {
    MAW?: MawApi;
    MAW_SHADERS?: unknown;
    gsap?: Gsap;
    __maw?: MawCaptureHook;
    renderAt?: (t: number) => void;
    sceneReady?: boolean;
  }
}
