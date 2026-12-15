export type Direction = "across" | "down";

export interface PlacedWord {
  word: string;
  /** Original index in the level's word array. */
  id: number;
  row: number;
  col: number;
  dir: Direction;
  cells: { row: number; col: number; letter: string }[];
}

export interface CrosswordCell {
  row: number;
  col: number;
  letter: string;
  wordIds: number[];
}

export interface CrosswordLayout {
  rows: number;
  cols: number;
  placed: PlacedWord[];
  cells: Map<string, CrosswordCell>;
  unplacedCount: number;
}

export function cellKey(row: number, col: number) {
  return `${row}:${col}`;
}

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashString(value: string) {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

interface DraftWord {
  word: string;
  id: number;
  row: number;
  col: number;
  dir: Direction;
}

class Draft {
  grid = new Map<string, { letter: string; ids: number[] }>();
  words: DraftWord[] = [];

  has(row: number, col: number) {
    return this.grid.has(cellKey(row, col));
  }

  issues(word: string, row: number, col: number, dir: Direction, allowBareStart: boolean) {
    const dr = dir === "down" ? 1 : 0;
    const dc = dir === "across" ? 1 : 0;
    let intersections = 0;

    if (this.has(row - dr, col - dc)) return null;
    if (this.has(row + dr * word.length, col + dc * word.length)) return null;

    for (let i = 0; i < word.length; i += 1) {
      const r = row + dr * i;
      const c = col + dc * i;
      const existing = this.grid.get(cellKey(r, c));
      if (existing) {
        if (existing.letter !== word[i]) return null;
        intersections += 1;
        continue;
      }
      // A fresh cell may not touch letters on its perpendicular sides.
      const pr = dc;
      const pc = dr;
      if (this.has(r - pr, c - pc) || this.has(r + pr, c + pc)) return null;
    }

    if (intersections === 0 && !allowBareStart) return null;
    return intersections;
  }

  place(word: string, id: number, row: number, col: number, dir: Direction) {
    const dr = dir === "down" ? 1 : 0;
    const dc = dir === "across" ? 1 : 0;
    for (let i = 0; i < word.length; i += 1) {
      const r = row + dr * i;
      const c = col + dc * i;
      const key = cellKey(r, c);
      const existing = this.grid.get(key);
      if (existing) existing.ids.push(id);
      else this.grid.set(key, { letter: word[i], ids: [id] });
    }
    this.words.push({ word, id, row, col, dir });
  }

  bounds() {
    let minRow = 0;
    let maxRow = 0;
    let minCol = 0;
    let maxCol = 0;
    for (const key of this.grid.keys()) {
      const [row, col] = key.split(":").map(Number);
      minRow = Math.min(minRow, row);
      maxRow = Math.max(maxRow, row);
      minCol = Math.min(minCol, col);
      maxCol = Math.max(maxCol, col);
    }
    return { minRow, maxRow, minCol, maxCol };
  }
}

function bestPlacementFor(draft: Draft, word: string) {
  let best: { row: number; col: number; dir: Direction; score: number } | null = null;
  const cells = [...draft.grid.entries()];
  for (const [key, value] of cells) {
    const [row, col] = key.split(":").map(Number);
    for (let index = 0; index < word.length; index += 1) {
      if (value.letter !== word[index]) continue;
      for (const dir of ["across", "down"] as Direction[]) {
        const startRow = dir === "down" ? row - index : row;
        const startCol = dir === "across" ? col - index : col;
        const intersections = draft.issues(word, startRow, startCol, dir, false);
        if (intersections === null) continue;
        const before = draft.bounds();
        const endRow = dir === "down" ? startRow + word.length - 1 : startRow;
        const endCol = dir === "across" ? startCol + word.length - 1 : startCol;
        const growth =
          Math.max(before.maxRow, endRow) -
          Math.min(before.minRow, startRow) +
          (Math.max(before.maxCol, endCol) - Math.min(before.minCol, startCol));
        const score = intersections * 1000 - growth * 4 + word.length * 2;
        if (!best || score > best.score) best = { row: startRow, col: startCol, dir, score };
      }
    }
  }
  return best;
}

function attemptLayout(words: { word: string; id: number }[], anchorId: number, seed: number) {
  const draft = new Draft();
  const anchor = words.find((item) => item.id === anchorId) ?? words[0];
  draft.place(anchor.word, anchor.id, 0, 0, "across");
  const random = mulberry32(seed);
  const rest = words
    .filter((item) => item.id !== anchor.id)
    .map((item) => ({ ...item, order: random() + (10 - item.word.length) * 0.01 }))
    .sort((a, b) => b.order - a.order);

  for (const item of rest) {
    const placement = bestPlacementFor(draft, item.word);
    if (placement) draft.place(item.word, item.id, placement.row, placement.col, placement.dir);
  }
  return draft;
}

function layoutScore(draft: Draft, total: number) {
  const bounds = draft.bounds();
  const width = bounds.maxCol - bounds.minCol + 1;
  const height = bounds.maxRow - bounds.minRow + 1;
  const intersections = [...draft.grid.values()].filter((cell) => cell.ids.length > 1).length;
  return (
    draft.words.length * 100000 -
    (total - draft.words.length) * 50000 +
    intersections * 200 -
    width * height * 2 -
    Math.abs(width - height) * 10
  );
}

/**
 * Builds a connected, compact crossword. It tries several deterministic
 * layouts and keeps the best one, so the puzzle is stable between sessions.
 */
export function buildCrossword(rawWords: string[], seedString = "vajestan"): CrosswordLayout {
  const seen = new Set<string>();
  const words = rawWords
    .map((word) => word.trim())
    .filter((word) => {
      if (!word || seen.has(word)) return false;
      seen.add(word);
      return true;
    })
    .map((word, id) => ({ word, id }));

  if (words.length === 0) {
    return { rows: 1, cols: 1, placed: [], cells: new Map(), unplacedCount: 0 };
  }

  const baseSeed = hashString(seedString);
  const byLength = [...words].sort((a, b) => b.word.length - a.word.length);
  const anchors = byLength.slice(0, Math.min(4, words.length));
  let bestDraft: Draft | null = null;
  let bestScore = -Infinity;

  for (let attempt = 0; attempt < 18; attempt += 1) {
    const anchor = anchors[attempt % anchors.length];
    const draft = attemptLayout(words, anchor.id, baseSeed + attempt * 7919);
    const score = layoutScore(draft, words.length);
    if (score > bestScore) {
      bestScore = score;
      bestDraft = draft;
    }
  }

  const draft = bestDraft ?? attemptLayout(words, words[0].id, baseSeed);
  const placedIds = new Set(draft.words.map((item) => item.id));
  const missing = words.filter((item) => !placedIds.has(item.id));

  // Extremely rare fallback: keep every level playable by parking leftovers in
  // their own tidy row rather than dropping a word from the level.
  if (missing.length > 0) {
    let startRow = draft.bounds().maxRow + 2;
    for (const item of missing) {
      draft.place(item.word, item.id, startRow, 0, "across");
      startRow += 2;
    }
  }

  const bounds = draft.bounds();
  const shiftRow = -bounds.minRow;
  const shiftCol = -bounds.minCol;
  const rows = bounds.maxRow - bounds.minRow + 1;
  const cols = bounds.maxCol - bounds.minCol + 1;
  const placed: PlacedWord[] = draft.words.map((item) => {
    const cells = Array.from({ length: item.word.length }, (_, index) => ({
      row: item.row + (item.dir === "down" ? index : 0) + shiftRow,
      col: item.col + (item.dir === "across" ? index : 0) + shiftCol,
      letter: item.word[index],
    }));
    return {
      word: item.word,
      id: item.id,
      row: item.row + shiftRow,
      col: item.col + shiftCol,
      dir: item.dir,
      cells,
    };
  });

  const cells = new Map<string, CrosswordCell>();
  for (const word of placed) {
    word.cells.forEach((cell, index) => {
      const key = cellKey(cell.row, cell.col);
      const existing = cells.get(key);
      if (existing) {
        existing.wordIds.push(word.id);
      } else {
        cells.set(key, {
          row: cell.row,
          col: cell.col,
          letter: word.word[index],
          wordIds: [word.id],
        });
      }
    });
  }

  placed.sort((a, b) => a.id - b.id);
  return { rows, cols, placed, cells, unplacedCount: 0 };
}

/** Selects the letters that are revealed for free at the start of a level. */
export function pickStarterKeys(layout: CrosswordLayout, count: number): string[] {
  if (count <= 0) return [];
  const intersectionCells = [...layout.cells.values()]
    .filter((cell) => cell.wordIds.length > 1)
    .sort((a, b) => a.row - b.row || a.col - b.col);
  const picks: string[] = [];
  for (const cell of intersectionCells) {
    if (picks.length >= count) break;
    picks.push(cellKey(cell.row, cell.col));
  }
  const all = [...layout.cells.values()].sort((a, b) => a.row - b.row || a.col - b.col);
  for (const cell of all) {
    if (picks.length >= count) break;
    const key = cellKey(cell.row, cell.col);
    if (!picks.includes(key)) picks.push(key);
  }
  return picks;
}
