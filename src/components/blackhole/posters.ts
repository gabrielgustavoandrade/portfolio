/**
 * Static black-hole art rendered from the live shader by
 * scripts/render-blackhole.mjs. Phones only ever get these images; desktop
 * cross-fades the live BlackHoleCanvas in over the wide poster.
 * Wide: 2:1, hole centered at 50% x, 58% y. Tall: 3:4 portrait for phones.
 */
export const BLACK_HOLE_POSTERS = {
  wide: {
    src: '/space/blackhole-wide-2400.webp',
    srcSet:
      '/space/blackhole-wide-1200.webp 1200w, /space/blackhole-wide-2400.webp 2400w',
    sizes: '100vw',
    width: 2400,
    height: 1200,
  },
  tall: {
    src: '/space/blackhole-tall-900.webp',
    srcSet: '/space/blackhole-tall-900.webp 900w',
    sizes: '100vw',
    width: 900,
    height: 1200,
  },
} as const;

/** Phones get the tall poster and never the live canvas. */
export const BLACK_HOLE_TALL_QUERY = '(max-width: 720px)';
