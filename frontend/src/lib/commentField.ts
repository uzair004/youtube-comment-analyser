/**
 * Layout for the comment field: one dot per comment, first scattered, then
 * stacked into a column per emotion. Pure and deterministic, so the server and
 * browser agree on every position.
 */

export const FIELD = { width: 1000, height: 320, floor: 250 };

export interface FieldInput {
  id: string;
  emotion: string;
  likeCount: number;
}

export interface FieldDot {
  id: string;
  emotion: string;
  r: number;
  scattered: [number, number];
  sorted: [number, number];
}

export interface FieldColumn {
  emotion: string;
  count: number;
  x: number;
}

const round = (n: number) => Math.round(n * 10) / 10;

// Integer hash to [0, 1): looks random, identical in every JS engine
function noise(i: number, seed: number): number {
  let h = Math.imul(i + 1, 0x9e3779b1) ^ seed;
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 2 ** 32;
}

export function layoutCommentField(comments: FieldInput[]): {
  dots: FieldDot[];
  columns: FieldColumn[];
} {
  const groups = new Map<string, FieldInput[]>();
  for (const c of comments) {
    groups.set(c.emotion, [...(groups.get(c.emotion) || []), c]);
  }
  const ordered = [...groups].sort((a, b) => b[1].length - a[1].length);
  const tallest = ordered[0]?.[1].length || 0;
  const columnWidth = FIELD.width / Math.max(ordered.length, 1);
  const usable = Math.min(columnWidth * 0.84, 130);

  // Largest dot size at which the tallest stack still fits
  let cell = 44;
  while (cell > 2 && Math.ceil(tallest / Math.floor(usable / cell)) * cell > FIELD.floor - 20) {
    cell -= 0.5;
  }
  const perRow = Math.max(1, Math.floor(usable / cell));
  const maxLikes = Math.max(1, ...comments.map((c) => c.likeCount || 0));

  const position = new Map(comments.map((c, i) => [c.id, i]));
  const dots: FieldDot[] = [];
  const columns: FieldColumn[] = [];

  ordered.forEach(([emotion, group], g) => {
    const x = columnWidth * (g + 0.5);
    columns.push({ emotion, count: group.length, x: round(x) });

    // Most liked at the bottom of the stack
    [...group]
      .sort((a, b) => b.likeCount - a.likeCount)
      .forEach((c, i) => {
        const inRow = Math.min(perRow, group.length - Math.floor(i / perRow) * perRow);
        const n = position.get(c.id) || 0;
        dots.push({
          id: c.id,
          emotion,
          r: round((cell / 2) * (0.5 + 0.42 * Math.sqrt((c.likeCount || 0) / maxLikes))),
          scattered: [round(24 + noise(n, 0x1f123bb5) * 952), round(20 + noise(n, 0x5bd1e995) * 280)],
          sorted: [
            round(x + ((i % perRow) - (inRow - 1) / 2) * cell),
            round(FIELD.floor - cell / 2 - Math.floor(i / perRow) * cell),
          ],
        });
      });
  });

  return { dots, columns };
}
