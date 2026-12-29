/** The Voyager sprite sheet (scripts/voyager/render.py): one full roll. */
export const FRAMES = 40;
export const COLS = 8;
export const ROWS = FRAMES / COLS;

/** Sheet cell for a roll angle in degrees, any sign, any number of turns. */
export function frameAt(roll: number): number {
  const turn = (((roll / 360) % 1) + 1) % 1;
  return Math.round(turn * FRAMES) % FRAMES;
}

/** `background-position` that shows one cell. */
export function cellPosition(frame: number): string {
  const x = ((frame % COLS) / (COLS - 1)) * 100;
  const y = (Math.floor(frame / COLS) / (ROWS - 1)) * 100;
  return `${x.toFixed(3)}% ${y.toFixed(3)}%`;
}
