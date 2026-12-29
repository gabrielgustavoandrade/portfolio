/** The Voyager sprite sheet (scripts/voyager/render.py): one full roll. */
export const FRAMES = 40;
export const COLS = 8;
/** Side of one cell in the sheet, px. */
export const CELL = 288;

/** Sheet cell for a roll angle in degrees, any sign, any number of turns. */
export function frameAt(roll: number): number {
  const turn = (((roll / 360) % 1) + 1) % 1;
  return Math.round(turn * FRAMES) % FRAMES;
}

/** Top left corner of a cell in the sheet, px. */
export function cellOrigin(frame: number): [number, number] {
  return [(frame % COLS) * CELL, Math.floor(frame / COLS) * CELL];
}

/**
 * The sheet, decoded off the main path. It is drawn cell by cell into a small
 * canvas: as a CSS background the browser re-rastered all of it whenever the
 * ship changed size, which held frames back for up to a second.
 */
export async function loadSheet(): Promise<CanvasImageSource | null> {
  try {
    const res = await fetch('/deep/voyager.webp');
    if (!res.ok) return null;
    return await createImageBitmap(await res.blob());
  } catch {
    return null;
  }
}
