export interface ChartStar {
  /** Position in percent of the chart. */
  x: number;
  y: number;
}

/** Order of the stars, in both languages: see `offwork.stars` in messages. */
export const STAR_IDS = [
  'daughter',
  'books',
  'astronomy',
  'music',
  'cooking',
  'games',
] as const;

export type StarId = (typeof STAR_IDS)[number];

export type Chart = Record<StarId, ChartStar>;

/** Wide screens: the right two thirds, so the craft has the left to itself. */
export const WIDE: Chart = {
  daughter: { x: 50, y: 9 },
  books: { x: 78, y: 20 },
  astronomy: { x: 60, y: 43 },
  music: { x: 85, y: 60 },
  cooking: { x: 48, y: 80 },
  games: { x: 74, y: 92 },
};

/** Phones: one star per line, stepping down the screen. */
export const NARROW: Chart = {
  daughter: { x: 6, y: 5 },
  books: { x: 70, y: 20 },
  astronomy: { x: 18, y: 36 },
  music: { x: 74, y: 55 },
  cooking: { x: 13, y: 71 },
  games: { x: 56, y: 90 },
};

/** The figure. Labels sit to the right of their star and every line leaves a
 *  star upward, to the left or straight down, so none crosses a label. */
export const EDGES: readonly (readonly [StarId, StarId])[] = [
  ['daughter', 'astronomy'],
  ['astronomy', 'books'],
  ['books', 'music'],
  ['astronomy', 'cooking'],
  ['music', 'games'],
];
