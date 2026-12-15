export type TrayThemeId = "copper" | "turquoise" | "lapis" | "jade";

export interface Inventory {
  hints: number;
  revealWords: number;
  firstLetters: number;
}

export interface LevelResult {
  stars: number;
  completedAt: number;
}

export interface Progress {
  coins: number;
  completed: Record<string, LevelResult>;
  unlockedChapters: number[];
  claimedChapters: number[];
  lastLevelId: string;
  sound: boolean;
  music: boolean;
  inventory: Inventory;
  ownedThemes: TrayThemeId[];
  activeTheme: TrayThemeId;
  lastDailyClaim: string | null;
  claimedChests: string[];
}

const STORAGE_KEY = "vajestan-progress-v2";

export const defaultProgress: Progress = {
  coins: 2450,
  completed: {},
  unlockedChapters: [1],
  claimedChapters: [],
  lastLevelId: "1-1",
  sound: true,
  music: true,
  inventory: {
    hints: 1,
    revealWords: 0,
    firstLetters: 0,
  },
  ownedThemes: ["copper"],
  activeTheme: "copper",
  lastDailyClaim: null,
  claimedChests: [],
};

export function todayKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function loadProgress(): Progress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultProgress;
    const parsed = JSON.parse(raw) as Partial<Progress>;
    const ownedThemes: TrayThemeId[] =
      parsed.ownedThemes?.length ? [...new Set<TrayThemeId>(["copper", ...parsed.ownedThemes])] : ["copper"];
    const activeTheme: TrayThemeId =
      parsed.activeTheme && ownedThemes.includes(parsed.activeTheme) ? parsed.activeTheme : "copper";
    return {
      ...defaultProgress,
      ...parsed,
      completed: parsed.completed ?? {},
      unlockedChapters: parsed.unlockedChapters?.length ? parsed.unlockedChapters : [1],
      claimedChapters: parsed.claimedChapters ?? [],
      inventory: {
        hints: parsed.inventory?.hints ?? defaultProgress.inventory.hints,
        revealWords: parsed.inventory?.revealWords ?? 0,
        firstLetters: parsed.inventory?.firstLetters ?? 0,
      },
      ownedThemes,
      activeTheme,
      lastDailyClaim: parsed.lastDailyClaim ?? null,
      claimedChests: parsed.claimedChests ?? [],
    };
  } catch {
    return defaultProgress;
  }
}

export function saveProgress(progress: Progress) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    /* storage can be unavailable in private mode */
  }
}

export function isChapterUnlocked(progress: Progress, chapterId: number) {
  return progress.unlockedChapters.includes(chapterId);
}

/**
 * levelIndex is 0-based (0 = first level of the chapter).
 * Level 0 is always unlocked when its chapter is unlocked;
 * level k > 0 unlocks after completing level `${chapterId}-${k}`.
 */
export function isLevelUnlocked(progress: Progress, chapterId: number, levelIndex: number) {
  if (!isChapterUnlocked(progress, chapterId)) return false;
  if (levelIndex === 0) return true;
  const previous = `${chapterId}-${levelIndex}`;
  return Boolean(progress.completed[previous]);
}

export function chapterProgress(progress: Progress, chapterLevelCount: number, chapterId: number) {
  const done = Array.from({ length: chapterLevelCount }, (_, index) => `${chapterId}-${index + 1}`).filter(
    (id) => progress.completed[id]
  ).length;
  return { done, total: chapterLevelCount, percent: chapterLevelCount ? Math.round((done / chapterLevelCount) * 100) : 0 };
}

export function totalStars(progress: Progress) {
  return Object.values(progress.completed).reduce((sum, item) => sum + (item.stars ?? 0), 0);
}

export const CHAPTER_UNLOCK_COST: Record<number, number> = {
  2: 250,
  3: 400,
  4: 600,
  5: 800,
  6: 1000,
  7: 1200,
  8: 1500,
};
