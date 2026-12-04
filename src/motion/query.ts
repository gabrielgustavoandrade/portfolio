/**
 * Desktop with a fine pointer and no reduced-motion preference: the only
 * place the lazy GSAP layer runs. Kept free of any GSAP import so it can sit
 * in the entry chunk.
 */
export const RICH_QUERY =
  '(min-width: 769px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)';
