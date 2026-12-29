import { useSyncExternalStore } from 'react';
import { motionPaused, onMotionPause } from '../utils/live';

/** True while the visitor has paused the page's motion. */
export function useMotionPaused() {
  return useSyncExternalStore(onMotionPause, motionPaused, () => false);
}
