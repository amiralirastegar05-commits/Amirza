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
  soundVolume: number;
  musicVolume: number;
  inventory: Inventory;
  ownedThemes: TrayThemeId[];
  activeTheme: TrayThemeId;
  lastDailyClaim: string | null;
  claimedChests: string[];
}

const STORAGE_KEY = "vajestan-progress-v2";

export const defaultProgress: Progress = {
  coins: 180,
  completed: {},
  unlockedChapters: [1],
  claimedChapters: [],
  lastLevelId: "1-1",
  sound: true,
  music: true,
  soundVolume: 0.7,
  musicVolume: 0.45,
  inventory: {
    hints: 2,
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
    const clamp01 = (v: unknown, fallback: number) =>
      typeof v === "number" && Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : fallback;
    return {
      ...defaultProgress,
      ...parsed,
      completed: parsed.completed ?? {},
      unlockedChapters: parsed.unlockedChapters?.length ? parsed.unlockedChapters : [1],
      claimedChapters: parsed.claimedChapters ?? [],
      soundVolume: clamp01(parsed.soundVolume, defaultProgress.soundVolume),
      musicVolume: clamp01(parsed.musicVolume, defaultProgress.musicVolume),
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

/**
 * Balanced tiered coin economy:
 * Easy (Ch 1–3): 3/word + 10/15/22 completion bonus
 * Medium (Ch 4–7): 4/word + 16/24/35 bonus
 * Hard (Ch 8–11): 5/word + 24/36/52 bonus
 * Expert (Ch 12–15): 6/word + 35/50/75 bonus
 * Replays give a gentle 1/word and 0 completion bonus (prevents easy coin farming).
 */
export function getWordCoinReward(chapterId: number, isReplay: boolean): number {
  if (isReplay) return 1;
  if (chapterId <= 3) return 3;
  if (chapterId <= 7) return 4;
  if (chapterId <= 11) return 5;
  return 6;
}

export function getLevelCompletionBonus(chapterId: number, stars: number, isReplay: boolean): number {
  if (isReplay) return 0;
  const tier = Math.max(0, Math.min(2, stars - 1));
  if (chapterId <= 3) return [10, 15, 22][tier];
  if (chapterId <= 7) return [16, 24, 35][tier];
  if (chapterId <= 11) return [24, 36, 52][tier];
  return [35, 50, 75][tier];
}

export function getLevelPotentialReward(chapterId: number, wordCount: number): number {
  return wordCount * getWordCoinReward(chapterId, false) + getLevelCompletionBonus(chapterId, 3, false);
}

export const CHAPTER_UNLOCK_COST: Record<number, number> = {
  2: 120,
  3: 180,
  4: 260,
  5: 340,
  6: 440,
  7: 550,
  8: 680,
  9: 820,
  10: 980,
  11: 1150,
  12: 1350,
  13: 1600,
  14: 1900,
  15: 2300,
};
