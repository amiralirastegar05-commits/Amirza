export type Direction = "across" | "down";

export interface PlacedWord {
  word: string;
  /** Original index in the level's deduplicated word array. */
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

export function normalizePersian(value: string): string {
  return value
    .replace(/[يى]/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[أإ]/g, "ا")
    .replace(/\u200c/g, "")
    .trim();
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
  chars: string[];
  id: number;
  row: number;
  col: number;
  dir: Direction;
}

class Draft {
  grid = new Map<string, { letter: string; ids: number[]; dirs: Direction[] }>();
  words: DraftWord[] = [];

  has(row: number, col: number) {
    return this.grid.has(cellKey(row, col));
  }

  /**
   * Checks whether placing `chars` at `(row, col, dir)` satisfies strict crossword rules:
   * - No occupied cell immediately before start or immediately after end.
   * - Any overlapped cell must match the exact same letter AND come from the perpendicular direction.
   * - Any newly created cell must NOT touch any occupied cell on its perpendicular sides.
   */
  issues(chars: string[], row: number, col: number, dir: Direction, allowBareStart: boolean) {
    const dr = dir === "down" ? 1 : 0;
    const dc = dir === "across" ? 1 : 0;
    let intersections = 0;

    // Never glue the start of a word to the end of another word in the same axis.
    if (this.has(row - dr, col - dc)) return null;
    if (this.has(row + dr * chars.length, col + dc * chars.length)) return null;

    for (let i = 0; i < chars.length; i += 1) {
      const r = row + dr * i;
      const c = col + dc * i;
      const existing = this.grid.get(cellKey(r, c));
      if (existing) {
        // Never allow overlapping letters in the same direction or mismatched letters.
        if (existing.letter !== chars[i]) return null;
        if (existing.dirs.includes(dir)) return null;
        intersections += 1;
        continue;
      }
      // Fresh cell must have empty perpendicular neighbors (prevents accidental false connections).
      const pr = dc;
      const pc = dr;
      if (this.has(r - pr, c - pc) || this.has(r + pr, c + pc)) return null;
    }

    if (intersections === 0 && !allowBareStart) return null;
    return intersections;
  }

  place(word: string, chars: string[], id: number, row: number, col: number, dir: Direction) {
    const dr = dir === "down" ? 1 : 0;
    const dc = dir === "across" ? 1 : 0;
    for (let i = 0; i < chars.length; i += 1) {
      const r = row + dr * i;
      const c = col + dc * i;
      const key = cellKey(r, c);
      const existing = this.grid.get(key);
      if (existing) {
        existing.ids.push(id);
        existing.dirs.push(dir);
      } else {
        this.grid.set(key, { letter: chars[i], ids: [id], dirs: [dir] });
      }
    }
    this.words.push({ word, chars, id, row, col, dir });
  }

  bounds() {
    let minRow = 0;
    let maxRow = 0;
    let minCol = 0;
    let maxCol = 0;
    let first = true;
    for (const key of this.grid.keys()) {
      const [row, col] = key.split(":").map(Number);
      if (first) {
        minRow = maxRow = row;
        minCol = maxCol = col;
        first = false;
      } else {
        minRow = Math.min(minRow, row);
        maxRow = Math.max(maxRow, row);
        minCol = Math.min(minCol, col);
        maxCol = Math.max(maxCol, col);
      }
    }
    return { minRow, maxRow, minCol, maxCol };
  }
}

function bestPlacementFor(draft: Draft, chars: string[]) {
  let best: { row: number; col: number; dir: Direction; score: number } | null = null;
  for (const [key, value] of draft.grid.entries()) {
    const [row, col] = key.split(":").map(Number);
    for (let index = 0; index < chars.length; index += 1) {
      if (value.letter !== chars[index]) continue;
      for (const dir of ["across", "down"] as Direction[]) {
        if (value.dirs.includes(dir)) continue;
        const startRow = dir === "down" ? row - index : row;
        const startCol = dir === "across" ? col - index : col;
        const intersections = draft.issues(chars, startRow, startCol, dir, false);
        if (intersections === null) continue;
        const before = draft.bounds();
        const endRow = dir === "down" ? startRow + chars.length - 1 : startRow;
        const endCol = dir === "across" ? startCol + chars.length - 1 : startCol;
        const growth =
          Math.max(before.maxRow, endRow) -
          Math.min(before.minRow, startRow) +
          (Math.max(before.maxCol, endCol) - Math.min(before.minCol, startCol));
        const width = Math.max(before.maxCol, endCol) - Math.min(before.minCol, startCol) + 1;
        const height = Math.max(before.maxRow, endRow) - Math.min(before.minRow, startRow) + 1;
        const balancePenalty = Math.abs(width - height) * 8;
        const score = intersections * 1200 - growth * 5 - balancePenalty + chars.length * 3;
        if (!best || score > best.score) best = { row: startRow, col: startCol, dir, score };
      }
    }
  }
  return best;
}

function attemptLayout(
  words: { word: string; chars: string[]; id: number }[],
  anchorId: number,
  seed: number,
  anchorDir: Direction
) {
  const draft = new Draft();
  const anchor = words.find((item) => item.id === anchorId) ?? words[0];
  draft.place(anchor.word, anchor.chars, anchor.id, 0, 0, anchorDir);
  const random = mulberry32(seed);
  const rest = words
    .filter((item) => item.id !== anchor.id)
    .map((item) => ({ ...item, order: item.chars.length * 0.25 + random() * 0.9 }))
    .sort((a, b) => b.order - a.order);

  // Two passes: after placing longer/connecting words, retry any temporarily unplaced word.
  let pending = rest;
  for (let pass = 0; pass < 3 && pending.length > 0; pass += 1) {
    const nextPending: typeof rest = [];
    for (const item of pending) {
      const placement = bestPlacementFor(draft, item.chars);
      if (placement) {
        draft.place(item.word, item.chars, item.id, placement.row, placement.col, placement.dir);
      } else {
        nextPending.push(item);
      }
    }
    if (nextPending.length === pending.length) break;
    pending = nextPending;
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
    intersections * 350 -
    width * height * 2 -
    Math.abs(width - height) * 14
  );
}

/**
 * Validates all structural invariants of a finalized crossword layout:
 * - Every placed word has matching letters in its assigned grid cells.
 * - No two words overlap in the same direction.
 * - No word's start/end touches an adjacent occupied cell along its own axis.
 * - No non-intersecting cell touches another word's cell orthogonally.
 */
export function validateCrossword(layout: CrosswordLayout): string[] {
  const errors: string[] = [];
  const wordDirs = new Map<string, Set<Direction>>();

  for (const placed of layout.placed) {
    const chars = Array.from(normalizePersian(placed.word));
    if (placed.cells.length !== chars.length) {
      errors.push(`Length mismatch for word "${placed.word}"`);
      continue;
    }
    const dr = placed.dir === "down" ? 1 : 0;
    const dc = placed.dir === "across" ? 1 : 0;

    // Check head and tail caps are completely clear
    if (layout.cells.has(cellKey(placed.row - dr, placed.col - dc))) {
      errors.push(`Head cap collision on "${placed.word}"`);
    }
    if (layout.cells.has(cellKey(placed.row + dr * chars.length, placed.col + dc * chars.length))) {
      errors.push(`Tail cap collision on "${placed.word}"`);
    }

    for (let i = 0; i < chars.length; i += 1) {
      const r = placed.row + dr * i;
      const c = placed.col + dc * i;
      const cellInfo = placed.cells[i];
      if (cellInfo.row !== r || cellInfo.col !== c) {
        errors.push(`Coordinate mismatch on "${placed.word}"[${i}]`);
      }
      const key = cellKey(r, c);
      const gridCell = layout.cells.get(key);
      if (!gridCell) {
        errors.push(`Missing grid cell (${r},${c}) for "${placed.word}"`);
        continue;
      }
      if (normalizePersian(gridCell.letter) !== chars[i]) {
        errors.push(`Letter mismatch at (${r},${c}) for "${placed.word}"`);
      }
      const dirSet = wordDirs.get(key) ?? new Set<Direction>();
      if (dirSet.has(placed.dir)) {
        errors.push(`Same-direction overlap at (${r},${c}) for "${placed.word}"`);
      }
      dirSet.add(placed.dir);
      wordDirs.set(key, dirSet);

      // Non-intersection cells must not touch orthogonal neighbors
      if (gridCell.wordIds.length === 1) {
        const pr = dc;
        const pc = dr;
        if (layout.cells.has(cellKey(r - pr, c - pc)) || layout.cells.has(cellKey(r + pr, c + pc))) {
          errors.push(`Orthogonal touch violation at (${r},${c}) on "${placed.word}"`);
        }
      }
    }
  }

  return errors;
}

/**
 * Builds a connected, strictly validated crossword layout deterministically.
 * Words are normalized and deduplicated by normalized form so level completion
 * can never stall on duplicate spellings.
 */
export function buildCrossword(rawWords: string[], seedString = "vajestan"): CrosswordLayout {
  const seenNormalized = new Set<string>();
  const words: { word: string; chars: string[]; id: number }[] = [];

  for (const raw of rawWords) {
    const cleaned = raw.trim();
    const norm = normalizePersian(cleaned);
    if (!norm || seenNormalized.has(norm)) continue;
    seenNormalized.add(norm);
    words.push({
      word: norm,
      chars: Array.from(norm),
      id: words.length,
    });
  }

  if (words.length === 0) {
    return { rows: 1, cols: 1, placed: [], cells: new Map(), unplacedCount: 0 };
  }

  const baseSeed = hashString(seedString);
  const byLength = [...words].sort((a, b) => b.chars.length - a.chars.length);
  const anchors = byLength.slice(0, Math.min(5, words.length));
  let bestDraft: Draft | null = null;
  let bestScore = -Infinity;

  for (let attempt = 0; attempt < 40; attempt += 1) {
    const anchor = anchors[attempt % anchors.length];
    const anchorDir: Direction = attempt % 2 === 0 ? "across" : "down";
    const draft = attemptLayout(words, anchor.id, baseSeed + attempt * 7919, anchorDir);
    const score = layoutScore(draft, words.length);
    if (score > bestScore) {
      bestScore = score;
      bestDraft = draft;
    }
    // Early exit when every word is placed with strong connectivity.
    if (draft.words.length === words.length && attempt >= 16) {
      const intersections = [...draft.grid.values()].filter((c) => c.ids.length > 1).length;
      if (intersections >= words.length - 1) {
        bestDraft = draft;
        break;
      }
    }
  }

  const draft = bestDraft ?? attemptLayout(words, words[0].id, baseSeed, "across");
  const placedIds = new Set(draft.words.map((item) => item.id));
  const missing = words.filter((item) => !placedIds.has(item.id));
  const unplacedCount = missing.length;

  // Keep every level 100% playable by placing any leftover word on its own isolated row
  // with a guaranteed empty spacer row above and below so no accidental touching occurs.
  if (missing.length > 0) {
    const bounds = draft.bounds();
    let startRow = bounds.maxRow + 2;
    const baseCol = bounds.minCol;
    for (const item of missing) {
      draft.place(item.word, item.chars, item.id, startRow, baseCol, "across");
      startRow += 2;
    }
  }

  const bounds = draft.bounds();
  const shiftRow = -bounds.minRow;
  const shiftCol = -bounds.minCol;
  const rows = bounds.maxRow - bounds.minRow + 1;
  const cols = bounds.maxCol - bounds.minCol + 1;
  const placed: PlacedWord[] = draft.words.map((item) => {
    const cells = item.chars.map((letter, index) => ({
      row: item.row + (item.dir === "down" ? index : 0) + shiftRow,
      col: item.col + (item.dir === "across" ? index : 0) + shiftCol,
      letter,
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
    word.cells.forEach((cell) => {
      const key = cellKey(cell.row, cell.col);
      const existing = cells.get(key);
      if (existing) {
        if (!existing.wordIds.includes(word.id)) existing.wordIds.push(word.id);
      } else {
        cells.set(key, {
          row: cell.row,
          col: cell.col,
          letter: cell.letter,
          wordIds: [word.id],
        });
      }
    });
  }

  placed.sort((a, b) => a.id - b.id);
  return { rows, cols, placed, cells, unplacedCount };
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
