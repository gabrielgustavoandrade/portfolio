import { RICH_QUERY } from '../motion/query';
import { useMediaQuery } from './useMediaQuery';

/**
 * Whether the CSS/IntersectionObserver reveal should be skipped. True under
 * reduced motion, and on desktop where the GSAP layer owns the entrances:
 * content stays visible until that chunk arrives, and stays visible if it
 * never does.
 */
export function useRevealSkip(reducedMotion: boolean) {
  const rich = useMediaQuery(RICH_QUERY);
  return reducedMotion || rich;
}
