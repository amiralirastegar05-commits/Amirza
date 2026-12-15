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
};

export function loadProgress(): Progress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultProgress;
    const parsed = JSON.parse(raw) as Partial<Progress>;
    return {
      ...defaultProgress,
      ...parsed,
      completed: parsed.completed ?? {},
      unlockedChapters: parsed.unlockedChapters?.length ? parsed.unlockedChapters : [1],
      claimedChapters: parsed.claimedChapters ?? [],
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

export function isLevelUnlocked(progress: Progress, chapterId: number, levelIndex: number) {
  if (!isChapterUnlocked(progress, chapterId)) return false;
  if (levelIndex === 0) return true;
  const previous = `${chapterId}-${levelIndex - 1}`;
  return Boolean(progress.completed[previous]);
}

export function chapterProgress(progress: Progress, chapterLevelCount: number, chapterId: number) {
  const done = Array.from({ length: chapterLevelCount }, (_, index) => `${chapterId}-${index + 1}`).filter(
    (id) => progress.completed[id]
  ).length;
  return { done, total: chapterLevelCount, percent: Math.round((done / chapterLevelCount) * 100) };
}

export function totalStars(progress: Progress) {
  return Object.values(progress.completed).reduce((sum, item) => sum + (item.stars ?? 0), 0);
}

export const CHAPTER_UNLOCK_COST: Record<number, number> = {
  2: 250,
  3: 400,
  4: 600,
};
