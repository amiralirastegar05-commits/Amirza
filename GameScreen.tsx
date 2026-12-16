import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CreatorLinks } from "./Layout";
import { buildCrossword, cellKey, normalizePersian, pickStarterKeys, type PlacedWord } from "./crossword";
import { chapters, getChapter, getLevel } from "./levels";
import { getLevelCompletionBonus, getWordCoinReward, type Progress } from "./storage";
import { HINT_COST } from "./shop";
import { getChapterVisualTheme } from "./themeStyles";
import { audio } from "./audio";
import { CircularLetterTray, type TrayFeedback, type TrayTile } from "./CircularLetterTray";
import {
  ArrowIcon,
  BackspaceIcon,
  CheckIcon,
  CoinIcon,
  CoinChip,
  CornerFlourish,
  GoldDivider,
  HomeIcon,
  LanternIcon,
  LockIcon,
  MapIcon,
  MusicIcon,
  PlayIcon,
  ScrollIcon,
  ShopIcon,
  ShuffleIcon,
  SoundIcon,
  SparkleIcon,
  StarIcon,
} from "./Ornaments";
import { cn } from "./cn";

const fa = (value: number) => value.toLocaleString("fa-IR");

function shuffle<T>(items: T[]): T[] {
  const next = [...items];
  for (let index = next.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(Math.random() * (index + 1));
    [next[index], next[swap]] = [next[swap], next[index]];
  }
  return next;
}

function createTray(letters: string[]): TrayTile[] {
  return shuffle(letters.map((letter, id) => ({ id, letter })));
}

function shuffleTrayDistinct(current: TrayTile[]): TrayTile[] {
  if (current.length <= 1) return current;
  let candidate = shuffle(current);
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const changed = candidate.some((tile, index) => tile.id !== current[index].id);
    if (changed) break;
    candidate = shuffle(current);
  }
  return candidate;
}

function patternClassName(type: "leaf" | "grid" | "arch" | "dune" | "wave" | "star"): string {
  switch (type) {
    case "arch":
      return "pattern-arch";
    case "grid":
      return "pattern-grid";
    case "dune":
      return "pattern-dune";
    case "wave":
      return "pattern-wave";
    case "star":
      return "pattern-star";
    default:
      return "leaf-pattern";
  }
}

interface GameScreenProps {
  levelId: string;
  progress: Progress;
  onExit: (target: "home" | "chapters") => void;
  onWordFound: (coins: number) => void;
  onFinishLevel: (levelId: string, stars: number, bonus: number) => void;
  onSpendCoins: (amount: number) => void;
  onConsumeItem: (key: "hints" | "revealWords" | "firstLetters") => void;
  onOpenShop: (tab?: "items" | "themes" | "gifts") => void;
  onNextLevel: (levelId: string) => void;
  onClaimChapter: (chapterId: number) => void;
  onUnlockChapter: (chapterId: number) => void;
  notify: (message: string, tone?: "teal" | "gold" | "rose") => void;
  sound: boolean;
  music: boolean;
  soundVolume: number;
  musicVolume: number;
  onToggleSound: () => void;
  onToggleMusic: () => void;
  onChangeSoundVolume: (value: number) => void;
  onChangeMusicVolume: (value: number) => void;
}

export function GameScreen({
  levelId,
  progress,
  onExit,
  onWordFound,
  onFinishLevel,
  onSpendCoins,
  onConsumeItem,
  onOpenShop,
  onNextLevel,
  onClaimChapter,
  onUnlockChapter,
  notify,
  sound,
  music,
  soundVolume,
  musicVolume,
  onToggleSound,
  onToggleMusic,
  onChangeSoundVolume,
  onChangeMusicVolume,
}: GameScreenProps) {
  const level = getLevel(levelId);
  const chapter = getChapter(level.chapterId);
  const visual = useMemo(() => getChapterVisualTheme(chapter.id), [chapter.id]);
  const layout = useMemo(() => buildCrossword(level.words, level.id), [level]);
  const starterKeys = useMemo(() => pickStarterKeys(layout, level.starterLetters), [layout, level.starterLetters]);

  const isReplayRef = useRef<boolean>(Boolean(progress.completed[level.id]));
  const perWordCoins = getWordCoinReward(chapter.id, isReplayRef.current);

  const [solved, setSolved] = useState<Set<number>>(() => new Set());
  const [selectedId, setSelectedId] = useState<number>(() => layout.placed[0]?.id ?? 0);
  const [revealed, setRevealed] = useState<Set<string>>(() => new Set(starterKeys));
  const [hintKeys, setHintKeys] = useState<Set<string>>(() => new Set());
  const [tray, setTray] = useState<TrayTile[]>(() => createTray(level.letters));
  const [selectedSlots, setSelectedSlots] = useState<number[]>([]);
  const [feedback, setFeedback] = useState<TrayFeedback>("idle");
  const [feedbackLabel, setFeedbackLabel] = useState<string | null>(null);
  const [flashWordId, setFlashWordId] = useState<number | null>(null);
  const [shuffleSpinKey, setShuffleSpinKey] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [shake, setShake] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [overlay, setOverlay] = useState(false);
  const [stars, setStars] = useState(3);
  const [earnedBonus, setEarnedBonus] = useState(0);
  const [earnedWordCoins, setEarnedWordCoins] = useState(0);
  const [audioMenuOpen, setAudioMenuOpen] = useState(false);
  const [autoCountdown, setAutoCountdown] = useState<number | null>(null);
  const [autoPaused, setAutoPaused] = useState(false);

  const solvedRef = useRef<Set<number>>(solved);
  const mistakesRef = useRef(mistakes);
  const hintsUsedRef = useRef(hintsUsed);
  const earnedWordCoinsRef = useRef(0);
  const finishedRef = useRef(false);
  const feedbackTimerRef = useRef<number | null>(null);
  const flashTimerRef = useRef<number | null>(null);
  const winTimerRef = useRef<number | null>(null);
  const shakeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    solvedRef.current = solved;
  }, [solved]);
  useEffect(() => {
    mistakesRef.current = mistakes;
  }, [mistakes]);
  useEffect(() => {
    hintsUsedRef.current = hintsUsed;
  }, [hintsUsed]);

  // Switch background traditional music scale mood for each chapter!
  useEffect(() => {
    audio.setChapterMood(chapter.id);
  }, [chapter.id]);

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current !== null) window.clearTimeout(feedbackTimerRef.current);
      if (flashTimerRef.current !== null) window.clearTimeout(flashTimerRef.current);
      if (winTimerRef.current !== null) window.clearTimeout(winTimerRef.current);
      if (shakeTimerRef.current !== null) window.clearTimeout(shakeTimerRef.current);
    };
  }, []);

  const clearFeedbackTimer = useCallback(() => {
    if (feedbackTimerRef.current !== null) {
      window.clearTimeout(feedbackTimerRef.current);
      feedbackTimerRef.current = null;
    }
  }, []);

  const selectedWord: PlacedWord | undefined =
    layout.placed.find((word) => word.id === selectedId && !solved.has(word.id)) ??
    layout.placed.find((word) => !solved.has(word.id));

  const currentWord = useMemo(
    () => selectedSlots.map((slot) => tray[slot]?.letter ?? "").join(""),
    [selectedSlots, tray]
  );

  const selectWord = (wordId: number) => {
    if (solvedRef.current.has(wordId)) return;
    setSelectedId(wordId);
    audio.ping("click");
  };

  const handleCellClick = (row: number, col: number) => {
    const key = cellKey(row, col);
    const cell = layout.cells.get(key);
    if (!cell) return;
    const unsolved = cell.wordIds.filter((id) => !solvedRef.current.has(id));
    if (unsolved.length === 0) return;
    const currentIncluded = selectedWord && unsolved.includes(selectedWord.id);
    if (currentIncluded && unsolved.length > 1) {
      const next = unsolved.find((id) => id !== selectedWord?.id);
      if (next !== undefined) selectWord(next);
      return;
    }
    selectWord(currentIncluded && selectedWord ? selectedWord.id : unsolved[0]);
  };

  const finishLevel = useCallback(
    (finalMistakes: number, finalHints: number) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      const starsEarned = finalHints === 0 && finalMistakes <= 1 ? 3 : finalHints >= 3 || finalMistakes >= 5 ? 1 : 2;
      const bonus = getLevelCompletionBonus(chapter.id, starsEarned, isReplayRef.current);
      setStars(starsEarned);
      setEarnedBonus(bonus);
      setCompleted(true);
      onFinishLevel(level.id, starsEarned, bonus);
      audio.ping("win");
      if (winTimerRef.current !== null) window.clearTimeout(winTimerRef.current);
      winTimerRef.current = window.setTimeout(() => {
        setOverlay(true);
        setAutoPaused(false);
        setAutoCountdown(3);
      }, 650);
    },
    [chapter.id, level.id, onFinishLevel]
  );

  // Bulletproof safety net: guarantees level completion ALWAYS triggers even across rapid drags/reveals!
  useEffect(() => {
    if (completed || finishedRef.current) return;
    if (layout.placed.length > 0 && solved.size >= layout.placed.length) {
      finishLevel(mistakesRef.current, hintsUsedRef.current);
    }
  }, [completed, finishLevel, layout.placed.length, solved.size]);

  const nextInChapter = chapter.levels[level.index] ?? null;
  const nextChapter = chapters.find((item) => item.id === chapter.id + 1) ?? null;

  // Auto-advance timer (3s countdown) once completion overlay appears
  useEffect(() => {
    if (!overlay || autoPaused || autoCountdown === null) return;
    if (!nextInChapter && !nextChapter) return;
    if (autoCountdown <= 0) {
      if (nextInChapter) {
        onNextLevel(nextInChapter.id);
      } else if (nextChapter && progress.unlockedChapters.includes(nextChapter.id)) {
        onNextLevel(nextChapter.levels[0].id);
      }
      return;
    }
    const timer = window.setTimeout(() => setAutoCountdown((v) => (v === null ? null : v - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [autoCountdown, autoPaused, nextChapter, nextInChapter, onNextLevel, overlay, progress.unlockedChapters]);

  const handleStartGesture = useCallback(() => {
    clearFeedbackTimer();
    if (feedback !== "idle") {
      setFeedback("idle");
      setFeedbackLabel(null);
    }
  }, [clearFeedbackTimer, feedback]);

  const resetSelection = useCallback(() => {
    clearFeedbackTimer();
    setSelectedSlots([]);
    setFeedback("idle");
    setFeedbackLabel(null);
    audio.ping("click");
  }, [clearFeedbackTimer]);

  const removeLastLetter = useCallback(() => {
    if (feedback !== "idle") {
      clearFeedbackTimer();
      setSelectedSlots([]);
      setFeedback("idle");
      setFeedbackLabel(null);
      return;
    }
    setSelectedSlots((previous) => {
      if (previous.length === 0) return previous;
      audio.ping("click");
      return previous.slice(0, -1);
    });
  }, [clearFeedbackTimer, feedback]);

  const submitSlots = useCallback(
    (slots: number[]) => {
      if (completed || overlay || finishedRef.current) return;
      if (slots.length === 0) return;
      if (slots.length < 2) {
        clearFeedbackTimer();
        setSelectedSlots([]);
        setFeedback("idle");
        setFeedbackLabel(null);
        return;
      }

      const rawWord = slots.map((slot) => tray[slot]?.letter ?? "").join("");
      const attempt = normalizePersian(rawWord);
      if (!attempt) return;

      clearFeedbackTimer();

      const currentSolved = solvedRef.current;
      const match = layout.placed.find((word) => !currentSolved.has(word.id) && normalizePersian(word.word) === attempt);
      if (match) {
        const nextSolved = new Set(currentSolved);
        nextSolved.add(match.id);
        solvedRef.current = nextSolved;
        setSolved(nextSolved);

        setRevealed((prev) => {
          const next = new Set(prev);
          match.cells.forEach((cell) => next.add(cellKey(cell.row, cell.col)));
          return next;
        });

        onWordFound(perWordCoins);
        earnedWordCoinsRef.current += perWordCoins;
        setEarnedWordCoins(earnedWordCoinsRef.current);

        audio.ping("success");

        setSelectedSlots(slots);
        setFeedback("success");
        setFeedbackLabel(match.word);

        const remaining = layout.placed.find((word) => !nextSolved.has(word.id));
        if (remaining && match.id === selectedId) {
          setSelectedId(remaining.id);
        }

        feedbackTimerRef.current = window.setTimeout(() => {
          setSelectedSlots([]);
          setFeedback("idle");
          setFeedbackLabel(null);
          feedbackTimerRef.current = null;
        }, 420);

        if (nextSolved.size >= layout.placed.length) {
          finishLevel(mistakesRef.current, hintsUsedRef.current);
        }
        return;
      }

      const already = layout.placed.find((word) => currentSolved.has(word.id) && normalizePersian(word.word) === attempt);
      if (already) {
        setSelectedSlots(slots);
        setFeedback("already");
        setFeedbackLabel(`«${already.word}» قبلاً پیدا شده`);
        setFlashWordId(already.id);
        audio.ping("click");

        if (flashTimerRef.current !== null) window.clearTimeout(flashTimerRef.current);
        flashTimerRef.current = window.setTimeout(() => setFlashWordId(null), 1300);

        feedbackTimerRef.current = window.setTimeout(() => {
          setSelectedSlots([]);
          setFeedback("idle");
          setFeedbackLabel(null);
          feedbackTimerRef.current = null;
        }, 520);
        return;
      }

      const nextMistakes = mistakesRef.current + 1;
      mistakesRef.current = nextMistakes;
      setMistakes(nextMistakes);
      setSelectedSlots(slots);
      setFeedback("error");
      setFeedbackLabel(rawWord);
      setShake(true);
      audio.ping("error");

      if (shakeTimerRef.current !== null) window.clearTimeout(shakeTimerRef.current);
      shakeTimerRef.current = window.setTimeout(() => setShake(false), 420);

      feedbackTimerRef.current = window.setTimeout(() => {
        setSelectedSlots([]);
        setFeedback("idle");
        setFeedbackLabel(null);
        feedbackTimerRef.current = null;
      }, 480);
    },
    [clearFeedbackTimer, completed, finishLevel, layout.placed, onWordFound, overlay, perWordCoins, selectedId, tray]
  );

  const useHint = () => {
    if (completed || finishedRef.current) return;
    const hasFreeHint = progress.inventory.hints > 0;
    if (!hasFreeHint && progress.coins < HINT_COST) {
      notify(`برای چراغ راهنما ${fa(HINT_COST)} سکه لازم داری — سر بزن به فروشگاه`, "rose");
      onOpenShop("items");
      return;
    }

    const candidates = selectedWord
      ? [selectedWord, ...layout.placed.filter((word) => !solvedRef.current.has(word.id) && word.id !== selectedWord.id)]
      : layout.placed.filter((word) => !solvedRef.current.has(word.id));

    let targetWord: PlacedWord | undefined;
    let empties: { index: number; key: string }[] = [];

    for (const word of candidates) {
      const wordEmpties = word.cells
        .map((cell, index) => ({ index, key: cellKey(cell.row, cell.col) }))
        .filter(({ key }) => !revealed.has(key));
      if (wordEmpties.length > 0) {
        targetWord = word;
        empties = wordEmpties;
        break;
      }
    }

    if (!targetWord || empties.length === 0) {
      notify("همهٔ حرف‌های این مرحله آشکار شده‌اند؛ واژه‌ها را متصل کن");
      return;
    }

    const pick = empties[Math.floor(Math.random() * empties.length)];
    setRevealed((prev) => new Set(prev).add(pick.key));
    setHintKeys((prev) => new Set(prev).add(pick.key));
    setSelectedId(targetWord.id);
    hintsUsedRef.current += 1;
    setHintsUsed(hintsUsedRef.current);
    if (hasFreeHint) onConsumeItem("hints");
    else onSpendCoins(HINT_COST);
    audio.ping("unlock");
  };

  const useRevealWord = () => {
    if (completed || finishedRef.current) return;
    if (progress.inventory.revealWords <= 0) {
      notify("طومار کشف واژه نداری؛ از فروشگاه تهیه کن", "gold");
      onOpenShop("items");
      return;
    }
    const targetWord =
      selectedWord && !solvedRef.current.has(selectedWord.id)
        ? selectedWord
        : layout.placed.find((word) => !solvedRef.current.has(word.id));
    if (!targetWord) return;

    const nextSolved = new Set(solvedRef.current);
    nextSolved.add(targetWord.id);
    solvedRef.current = nextSolved;
    setSolved(nextSolved);

    setRevealed((prev) => {
      const next = new Set(prev);
      targetWord.cells.forEach((cell) => next.add(cellKey(cell.row, cell.col)));
      return next;
    });

    onConsumeItem("revealWords");
    onWordFound(perWordCoins);
    earnedWordCoinsRef.current += perWordCoins;
    setEarnedWordCoins(earnedWordCoinsRef.current);
    hintsUsedRef.current += 1;
    setHintsUsed(hintsUsedRef.current);
    audio.ping("success");

    const remaining = layout.placed.find((word) => !nextSolved.has(word.id));
    if (remaining) setSelectedId(remaining.id);
    if (nextSolved.size >= layout.placed.length) {
      finishLevel(mistakesRef.current, hintsUsedRef.current);
    }
  };

  const useFirstLetters = () => {
    if (completed || finishedRef.current) return;
    if (progress.inventory.firstLetters <= 0) {
      notify("نور سرآغاز نداری؛ از فروشگاه تهیه کن", "gold");
      onOpenShop("items");
      return;
    }
    const nextRevealed = new Set(revealed);
    const nextHintKeys = new Set(hintKeys);
    let added = 0;
    for (const word of layout.placed) {
      if (solvedRef.current.has(word.id)) continue;
      const firstCell = word.cells[0];
      if (!firstCell) continue;
      const key = cellKey(firstCell.row, firstCell.col);
      if (!nextRevealed.has(key)) {
        nextRevealed.add(key);
        nextHintKeys.add(key);
        added += 1;
      }
    }
    if (added === 0) {
      notify("حرف نخست همهٔ واژه‌ها از قبل روشن است!");
      return;
    }
    setRevealed(nextRevealed);
    setHintKeys(nextHintKeys);
    hintsUsedRef.current += 1;
    setHintsUsed(hintsUsedRef.current);
    onConsumeItem("firstLetters");
    notify(`حرف اولِ ${fa(added)} واژه روشن شد`, "gold");
    audio.ping("unlock");
  };

  const shuffleTray = () => {
    clearFeedbackTimer();
    setSelectedSlots([]);
    setFeedback("idle");
    setFeedbackLabel(null);
    setTray((previous) => shuffleTrayDistinct(previous));
    setShuffleSpinKey((value) => value + 1);
    audio.ping("click");
  };

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (overlay || completed) return;
      if (event.key === "Backspace") {
        event.preventDefault();
        removeLastLetter();
        return;
      }
      if (event.key === "Escape") {
        event.preventDefault();
        if (audioMenuOpen) setAudioMenuOpen(false);
        else resetSelection();
        return;
      }
      if (event.key === "Enter") {
        event.preventDefault();
        submitSlots(selectedSlots);
        return;
      }
      if (event.key.length === 1 && /[\u0600-\u06FF]/.test(event.key)) {
        event.preventDefault();
        const typed = normalizePersian(event.key);
        const activeBase = feedback === "idle" ? selectedSlots : [];
        if (feedback !== "idle") {
          clearFeedbackTimer();
          setFeedback("idle");
          setFeedbackLabel(null);
        }
        const matchSlot = tray.findIndex(
          (item, index) => normalizePersian(item.letter) === typed && !activeBase.includes(index)
        );
        if (matchSlot === -1) {
          notify(`حرف «${typed}» در سینی تمام شده یا موجود نیست`);
          setShake(true);
          if (shakeTimerRef.current !== null) window.clearTimeout(shakeTimerRef.current);
          shakeTimerRef.current = window.setTimeout(() => setShake(false), 400);
          return;
        }
        setSelectedSlots([...activeBase, matchSlot]);
        audio.ping("place");
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [audioMenuOpen, clearFeedbackTimer, completed, feedback, notify, overlay, removeLastLetter, resetSelection, selectedSlots, submitSlots, tray]);

  const chapterDone =
    Object.keys(progress.completed).filter((id) => id.startsWith(`${chapter.id}-`)).length >= chapter.levels.length;
  const claimed = progress.claimedChapters.includes(chapter.id);

  const solvedCount = solved.size;
  const total = layout.placed.length;
  const previewText = feedbackLabel ?? currentWord;
  const hasSelection = selectedSlots.length > 0;
  const showClickActions = feedback === "idle" && hasSelection;

  // Dynamic viewport-aware cell sizing so the board and circular tray always fit together cleanly!
  const boardCellSize =
    layout.rows <= 5
      ? "clamp(30px, 6vh, 48px)"
      : layout.rows <= 7
        ? "clamp(26px, 4.7vh, 40px)"
        : layout.rows <= 9
          ? "clamp(22px, 3.8vh, 33px)"
          : "clamp(19px, 3.1vh, 27px)";

  const replayLevel = () => {
    clearFeedbackTimer();
    if (flashTimerRef.current !== null) window.clearTimeout(flashTimerRef.current);
    if (winTimerRef.current !== null) window.clearTimeout(winTimerRef.current);
    if (shakeTimerRef.current !== null) window.clearTimeout(shakeTimerRef.current);
    isReplayRef.current = true;
    earnedWordCoinsRef.current = 0;
    setEarnedWordCoins(0);
    setEarnedBonus(0);
    setOverlay(false);
    setAutoCountdown(null);
    setAutoPaused(false);
    setSolved(new Set());
    solvedRef.current = new Set();
    setRevealed(new Set(starterKeys));
    setHintKeys(new Set());
    setSelectedSlots([]);
    setFeedback("idle");
    setFeedbackLabel(null);
    setFlashWordId(null);
    setShake(false);
    setMistakes(0);
    mistakesRef.current = 0;
    setHintsUsed(0);
    hintsUsedRef.current = 0;
    setCompleted(false);
    finishedRef.current = false;
    setTray(createTray(level.letters));
    setSelectedId(layout.placed[0]?.id ?? 0);
  };

  return (
    <div className="relative min-h-[100dvh] overflow-x-hidden">
      {/* Chapter-specific atmospheric backdrop with real photo + mood gradient + pattern */}
      <div className="fixed inset-0 -z-10">
        <img
          src={chapter.image}
          alt=""
          className={cn("h-full w-full scale-105 object-cover blur-[3px] transition-all duration-700", visual.imageOpacity)}
        />
        <div className="absolute inset-0" style={{ background: visual.backdropGradient }} />
        <div className={cn("absolute inset-0 opacity-20", patternClassName(visual.patternType))} />
        <div
          className="animate-float-slow pointer-events-none absolute right-[12%] top-[18%] h-40 w-40 rounded-full blur-3xl"
          style={{ background: visual.trayStageGlow }}
        />
        <div
          className="animate-float-slow pointer-events-none absolute bottom-[14%] left-[10%] h-52 w-52 rounded-full blur-3xl"
          style={{ background: visual.trayStageGlow, animationDelay: "2.4s" }}
        />
      </div>

      <div className="relative mx-auto max-w-5xl px-2 pb-2 pt-2 sm:px-4 sm:pt-3">
        {/* Compact Frosted Glass HUD */}
        <div
          className="glass-hud relative z-30 rounded-2xl border px-2 py-1.5 sm:px-3"
          style={{ background: visual.hudBg, borderColor: visual.hudBorder }}
        >
          <div className="flex items-center justify-between gap-1.5">
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => onExit("home")}
                aria-label="خانه"
                title="خانه"
                className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-white/20 bg-white/10 text-cream backdrop-blur transition hover:bg-white/20"
              >
                <HomeIcon className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={() => onExit("chapters")}
                aria-label="نقشهٔ فصل"
                title="نقشهٔ فصل"
                className="flex h-8 shrink-0 items-center gap-1 rounded-full border border-white/20 bg-white/10 px-2 font-body text-[10px] font-bold text-cream backdrop-blur transition hover:bg-white/20"
              >
                <ArrowIcon className="h-3.5 w-3.5 rotate-180" />
                <span className="hidden sm:inline">فصل‌ها</span>
              </button>
              <CoinChip amount={progress.coins} className="scale-[0.82] origin-right sm:scale-90" onClick={() => onOpenShop("gifts")} label="فروشگاه و سکه" />
            </div>

            <div className="min-w-0 flex-1 text-center">
              <div className="truncate font-display text-base leading-none drop-shadow-sm sm:text-lg" style={{ color: visual.accentText }}>
                {level.title}
              </div>
              <div className="mt-0.5 truncate font-body text-[9px] text-cream/75">
                {chapter.title} · مرحلهٔ {fa(level.index)}
              </div>
            </div>

            <div className="relative flex items-center gap-1">
              <button
                onClick={() => onOpenShop("items")}
                aria-label="فروشگاه"
                title="فروشگاه"
                className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-white/20 bg-white/12 text-cream backdrop-blur transition hover:bg-white/22 sm:flex sm:w-auto sm:gap-1 sm:px-2.5"
              >
                <ShopIcon className="h-3.5 w-3.5" style={{ color: visual.accentText }} />
                <span className="hidden font-body text-[10px] font-bold sm:inline">فروشگاه</span>
              </button>
              <button
                onClick={() => setAudioMenuOpen((v) => !v)}
                aria-label="تنظیمات صدا و موسیقی"
                title="تنظیمات صدا و موسیقی"
                className={cn(
                  "grid h-8 w-8 shrink-0 place-items-center rounded-full border backdrop-blur transition",
                  sound || music
                    ? "border-white/25 bg-white/15 text-cream hover:bg-white/25"
                    : "border-white/15 bg-black/20 text-cream/40"
                )}
              >
                <MusicIcon className="h-3.5 w-3.5" style={music ? { color: visual.accentText } : undefined} />
              </button>

              {audioMenuOpen && (
                <div
                  className="glass-panel animate-pop absolute left-0 top-10 z-50 w-64 rounded-2xl border p-4 text-cream"
                  style={{ background: visual.hudBg, borderColor: visual.hudBorder }}
                >
                  <div className="mb-3 flex items-center justify-between">
                    <span className="font-body text-[11px] font-extrabold" style={{ color: visual.accentText }}>
                      موسیقی و افکت‌های صوتی
                    </span>
                    <button
                      onClick={() => setAudioMenuOpen(false)}
                      className="rounded-full px-2 py-0.5 font-body text-[10px] text-cream/60 hover:bg-white/10 hover:text-cream"
                    >
                      بستن
                    </button>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 font-body text-[10px] font-bold">
                        <MusicIcon className="h-3.5 w-3.5" /> موسیقی سنتی
                      </span>
                      <button
                        onClick={onToggleMusic}
                        className={cn(
                          "rounded-full border px-2.5 py-0.5 font-body text-[9px] font-bold transition",
                          music ? "border-gold/60 bg-gold/25 text-gold-light" : "border-white/20 bg-white/5 text-cream/55"
                        )}
                      >
                        {music ? "روشن" : "خاموش"}
                      </button>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={Math.round(musicVolume * 100)}
                      onChange={(e) => onChangeMusicVolume(Number(e.target.value) / 100)}
                      aria-label="بلندی موسیقی"
                      className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-white/20 accent-amber-300"
                    />
                  </div>

                  <div className="my-3 h-px bg-white/10" />

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 font-body text-[10px] font-bold">
                        <SoundIcon muted={!sound} className="h-3.5 w-3.5" /> افکت‌های صوتی
                      </span>
                      <button
                        onClick={onToggleSound}
                        className={cn(
                          "rounded-full border px-2.5 py-0.5 font-body text-[9px] font-bold transition",
                          sound ? "border-gold/60 bg-gold/25 text-gold-light" : "border-white/20 bg-white/5 text-cream/55"
                        )}
                      >
                        {sound ? "روشن" : "خاموش"}
                      </button>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={Math.round(soundVolume * 100)}
                      onChange={(e) => onChangeSoundVolume(Number(e.target.value) / 100)}
                      aria-label="بلندی افکت‌های صوتی"
                      className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-white/20 accent-amber-300"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Main tight layout: Unified Board + Wheel card right next to the clean Word List */}
        <div className="mt-2 grid gap-2 lg:grid-cols-[minmax(0,1fr)_248px] lg:items-start">
          {/* Unified Board + Preview + Circular Wheel inside ONE compact frosted Glass panel */}
          <div
            className="glass-panel relative rounded-[22px] border p-2 sm:p-2.5"
            style={{ background: visual.glassPanelBg, borderColor: visual.glassPanelBorder }}
          >
            {/* Compact progress bar */}
            <div className="mb-1.5 flex items-center justify-between px-1">
              <div className="flex items-center gap-1.5 font-body text-[10px] font-bold" style={{ color: visual.accentText }}>
                <SparkleIcon className="h-3 w-3" />
                <span>جدولِ واژه‌ها</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-body text-[10px] font-bold text-cream/85">
                  {fa(solvedCount)}/{fa(total)}
                </span>
                <div className="h-1.5 w-16 overflow-hidden rounded-full border border-white/15 bg-black/25">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${total ? (solvedCount / total) * 100 : 0}%`,
                      background: visual.progressBar,
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Compact Crossword Grid */}
            <div
              className={cn(
                "relative overflow-hidden rounded-xl border p-1.5 shadow-inner sm:p-2.5",
                shake && "animate-shake"
              )}
              style={{
                background: visual.boardFrameBg,
                borderColor: visual.boardFrameBorder,
              }}
            >
              <span className="pointer-events-none absolute right-1 top-1 h-5 w-5 opacity-35" style={{ color: visual.accentText }}>
                <CornerFlourish className="h-full w-full" />
              </span>
              <span className="pointer-events-none absolute bottom-1 left-1 h-5 w-5 rotate-180 opacity-35" style={{ color: visual.accentText }}>
                <CornerFlourish className="h-full w-full" />
              </span>

              <div className="relative flex justify-center overflow-x-auto">
                <div
                  className="grid gap-[3px] sm:gap-1"
                  style={{
                    gridTemplateColumns: `repeat(${layout.cols}, ${boardCellSize})`,
                    gridAutoRows: boardCellSize,
                  }}
                >
                  {Array.from({ length: layout.rows }).map((_, row) =>
                    Array.from({ length: layout.cols }).map((__, col) => {
                      const key = cellKey(row, col);
                      const cell = layout.cells.get(key);
                      if (!cell) return <div key={key} aria-hidden="true" />;
                      const inSolved = cell.wordIds.some((id) => solved.has(id));
                      const inFlashed = flashWordId !== null && cell.wordIds.includes(flashWordId);
                      const inSelected = selectedWord ? cell.wordIds.includes(selectedWord.id) && !inSolved : false;
                      const isRevealed = revealed.has(key);
                      const showLetter = inSolved || isRevealed;
                      const hinted = hintKeys.has(key);

                      return (
                        <button
                          key={key}
                          onClick={() => handleCellClick(row, col)}
                          style={{
                            background: inSolved
                              ? visual.cellFoundBg
                              : inSelected
                                ? visual.cellSelectedBg
                                : visual.cellEmptyBg,
                            borderColor: inSolved
                              ? visual.cellFoundBorder
                              : inSelected
                                ? visual.cellSelectedBorder
                                : visual.cellEmptyBorder,
                            color: visual.cellFoundText,
                          }}
                          className={cn(
                            "group relative flex items-center justify-center rounded-[5px] border text-[clamp(12px,2.6vh,20px)] font-bold sm:rounded-[7px]",
                            inSolved ? "tile-3d-found scale-[1.01]" : "tile-3d hover:-translate-y-0.5 hover:brightness-105",
                            !showLetter && inSelected && "border-dashed",
                            hinted && "ring-2 ring-amber-300/70",
                            inFlashed && "cell-already-pulse"
                          )}
                        >
                          {showLetter ? (
                            <span
                              className={cn(
                                "font-display animate-pop leading-none",
                                isRevealed && !inSolved && "opacity-75"
                              )}
                            >
                              {cell.letter}
                            </span>
                          ) : (
                            <span
                              className={cn(
                                "h-1 w-1 rounded-full transition sm:h-1.5 sm:w-1.5",
                                inSelected ? "scale-125 bg-black/35" : "bg-black/15"
                              )}
                            />
                          )}
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            </div>

            {/* Live word preview pill nestled tightly right between the board and the wheel */}
            <div className="mt-1.5 flex min-h-[36px] items-center justify-center gap-2">
              {previewText ? (
                <div
                  data-testid="word-preview-pill"
                  className={cn(
                    "word-preview-pill inline-flex max-w-full items-center gap-1.5 rounded-full border px-3 py-1 backdrop-blur-md transition-all duration-150 sm:px-4",
                    feedback === "success"
                      ? "scale-105 border-emerald-200 bg-gradient-to-l from-emerald-600/90 to-teal-700/90 text-white"
                      : feedback === "already"
                        ? "border-amber-300 bg-amber-100/95 text-ink"
                        : feedback === "error"
                          ? "border-rose-300 bg-rose-700/90 text-cream animate-shake"
                          : "border-white/50 bg-white/92 text-teal-deep shadow-lg"
                  )}
                >
                  {showClickActions && selectedSlots.length >= 2 && (
                    <button
                      type="button"
                      onClick={() => submitSlots(selectedSlots)}
                      data-testid="preview-submit-btn"
                      aria-label="بررسی واژه"
                      className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-teal text-cream shadow transition hover:bg-teal-deep active:scale-95"
                    >
                      <CheckIcon className="h-3 w-3" />
                    </button>
                  )}

                  <span
                    dir="rtl"
                    className={cn(
                      "font-display tracking-normal",
                      feedback === "already" ? "text-base" : "text-xl leading-none sm:text-2xl"
                    )}
                  >
                    {previewText}
                  </span>

                  {showClickActions && (
                    <button
                      type="button"
                      onClick={removeLastLetter}
                      aria-label="پاک کردن حرف آخر"
                      className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-ink/8 text-ink-soft transition hover:bg-ink/15 hover:text-ink"
                    >
                      <BackspaceIcon className="h-3 w-3" />
                    </button>
                  )}
                </div>
              ) : (
                <div className="rounded-full border border-white/15 bg-black/20 px-3 py-1 font-body text-[10px] text-cream/75 backdrop-blur-sm">
                  {selectedWord
                    ? `واژهٔ ${fa(selectedWord.word.length)} حرفی ${selectedWord.dir === "across" ? "افقی" : "عمودی"}`
                    : "حروف را بکش و وصل کن"}
                </div>
              )}

              {hasSelection && (
                <button
                  type="button"
                  onClick={resetSelection}
                  className="rounded-full border border-white/15 bg-black/20 px-2.5 py-1 font-body text-[9px] font-bold text-cream/75 transition hover:bg-white/15 hover:text-white"
                >
                  پاک
                </button>
              )}
            </div>

            {/* Circular Letter Tray tightly under the preview pill — flanking controls on the sides, NOTHING below! */}
            <div className="relative mt-1 flex items-center justify-center gap-2 sm:gap-4">
              <div
                className="pointer-events-none absolute left-1/2 top-1/2 h-48 w-48 -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl"
                style={{ background: visual.trayStageGlow }}
              />

              {/* Right flank (RTL start): Shuffle & Tray Theme */}
              <div className="relative flex w-12 shrink-0 flex-col gap-2 sm:w-14">
                <button
                  type="button"
                  onClick={shuffleTray}
                  title="چرخاندن حروف"
                  aria-label="چرخاندن حروف"
                  className="flex flex-col items-center justify-center gap-0.5 rounded-xl border border-white/25 bg-white/12 px-1 py-2 text-cream shadow backdrop-blur-md transition hover:bg-white/20 active:translate-y-0.5"
                >
                  <ShuffleIcon className="h-4 w-4" />
                  <span className="font-body text-[8px] font-bold">بچرخون</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenShop("themes")}
                  title="پوستهٔ سینی"
                  aria-label="پوستهٔ سینی"
                  className="flex flex-col items-center justify-center gap-0.5 rounded-xl border border-white/20 bg-black/25 px-1 py-2 text-cream/90 shadow backdrop-blur-md transition hover:bg-white/15"
                >
                  <ShopIcon className="h-4 w-4" style={{ color: visual.accentText }} />
                  <span className="font-body text-[8px] font-bold">پوسته</span>
                </button>
              </div>

              {/* Circular Wheel — tight & crisp */}
              <div className="relative w-full max-w-[218px] sm:max-w-[248px]">
                <CircularLetterTray
                  tiles={tray}
                  selectedSlots={selectedSlots}
                  feedback={feedback}
                  shuffleSpinKey={shuffleSpinKey}
                  theme={progress.activeTheme}
                  disabled={completed}
                  onChangePath={setSelectedSlots}
                  onStartGesture={handleStartGesture}
                  onSubmitPath={submitSlots}
                  onSlotAdded={() => audio.ping("place")}
                  onBacktrack={() => audio.ping("click")}
                  onShuffle={shuffleTray}
                />
              </div>

              {/* Left flank (RTL end): Hint, Reveal Word & First Letters */}
              <div className="relative flex w-12 shrink-0 flex-col gap-1.5 sm:w-14">
                <button
                  type="button"
                  onClick={useHint}
                  title="چراغ راهنما"
                  aria-label="چراغ راهنما"
                  className="flex flex-col items-center justify-center gap-0.5 rounded-xl border border-[#8e611b]/70 bg-gradient-to-b from-[#f7dfa7] to-[#d9a84e] px-1 py-1.5 text-[#402709] shadow-[inset_0_1px_0_rgba(255,255,255,.7),0_3px_0_#8e611b] transition hover:brightness-105 active:translate-y-0.5"
                >
                  <LanternIcon className="h-3.5 w-3.5" />
                  <span className="font-body text-[8px] font-extrabold">راهنما</span>
                  <span className="rounded-full bg-[#3a230e] px-1 font-body text-[7px] font-bold text-gold-light">
                    {progress.inventory.hints > 0 ? `${fa(progress.inventory.hints)}×` : fa(HINT_COST)}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={useRevealWord}
                  title="کشف یک واژه"
                  aria-label="کشف یک واژه"
                  className="flex flex-col items-center justify-center gap-0.5 rounded-xl border border-white/20 bg-white/12 px-1 py-1.5 text-cream shadow backdrop-blur-md transition hover:bg-white/20"
                >
                  <ScrollIcon className="h-3.5 w-3.5" style={{ color: visual.accentText }} />
                  <span className="font-body text-[8px] font-bold">کشف</span>
                  {progress.inventory.revealWords > 0 && (
                    <span className="rounded-full bg-gold px-1 font-body text-[7px] font-extrabold text-[#3a230e]">
                      {fa(progress.inventory.revealWords)}×
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={useFirstLetters}
                  title="نور سرآغاز"
                  aria-label="نور سرآغاز"
                  className="flex flex-col items-center justify-center gap-0.5 rounded-xl border border-white/20 bg-white/12 px-1 py-1.5 text-cream shadow backdrop-blur-md transition hover:bg-white/20"
                >
                  <SparkleIcon className="h-3.5 w-3.5" style={{ color: visual.accentText }} />
                  <span className="font-body text-[8px] font-bold">سرآغاز</span>
                  {progress.inventory.firstLetters > 0 && (
                    <span className="rounded-full bg-gold px-1 font-body text-[7px] font-extrabold text-[#3a230e]">
                      {fa(progress.inventory.firstLetters)}×
                    </span>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Clean Word List Glass Panel — NOTHING below the words */}
          <div
            className="glass-panel rounded-[22px] border p-2.5 sm:p-3"
            style={{ background: visual.glassPanelBg, borderColor: visual.glassPanelBorder }}
          >
            <div className="mb-2 flex items-center justify-between">
              <div className="flex items-center gap-1.5 font-body text-[10px] font-bold" style={{ color: visual.accentText }}>
                <SparkleIcon className="h-3.5 w-3.5" /> واژه‌های مرحله
              </div>
              <span className="rounded-full border border-white/15 bg-black/25 px-2 py-0.5 font-body text-[9px] font-bold text-cream/85">
                {fa(solvedCount)}/{fa(total)}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-1">
              {layout.placed.map((word) => {
                const done = solved.has(word.id);
                const active = selectedWord?.id === word.id;
                const flashed = flashWordId === word.id;
                return (
                  <button
                    key={word.id}
                    data-word={word.word}
                    data-solved={done ? "1" : "0"}
                    onClick={() => selectWord(word.id)}
                    disabled={done}
                    style={
                      !done && active
                        ? { background: visual.wordActiveBg, borderColor: visual.wordActiveBorder }
                        : undefined
                    }
                    className={cn(
                      "flex items-center justify-between gap-2 rounded-xl border px-2 py-1.5 text-right backdrop-blur-sm transition",
                      done
                        ? flashed
                          ? "border-amber-300 bg-amber-300/35 shadow-[0_0_16px_rgba(244,217,150,0.45)]"
                          : "border-white/20 bg-white/12"
                        : active
                          ? "shadow-[inset_0_1px_0_rgba(255,255,255,.2)]"
                          : "border-white/10 bg-black/20 hover:border-white/30 hover:bg-white/10"
                    )}
                  >
                    <div className="flex min-w-0 items-center gap-1.5">
                      <span
                        className={cn(
                          "grid h-5 w-5 shrink-0 place-items-center rounded-full text-[8px] font-bold",
                          done
                            ? "bg-gold text-[#3a230e]"
                            : active
                              ? "bg-white/25 text-white"
                              : "bg-white/10 text-cream/65"
                        )}
                      >
                        {done ? <CheckIcon className="h-2.5 w-2.5" /> : fa(word.word.length)}
                      </span>
                      <div className="min-w-0">
                        {done ? (
                          <div className="truncate font-display text-sm leading-tight" style={{ color: visual.accentText }}>
                            {word.word}
                          </div>
                        ) : (
                          <div className="font-body text-[11px] font-bold tracking-[0.14em] text-cream/65">
                            {Array.from(word.word).map((_, index) => (
                              <span key={index} className="inline-block w-2">
                                •
                              </span>
                            ))}
                          </div>
                        )}
                        <div className="font-body text-[8px] leading-tight text-cream/55">
                          {word.dir === "across" ? "افقی" : "عمودی"}
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Completion Overlay with 3s auto-advance */}
      {overlay && (
        <div className="fixed inset-0 z-50 flex items-end justify-center overflow-y-auto bg-black/65 px-0 py-0 backdrop-blur-md sm:items-center sm:px-4 sm:py-8">
          <div className="animate-pop relative max-h-[94vh] w-full max-w-xl overflow-y-auto rounded-t-[30px] border border-gold/55 bg-gradient-to-b from-[#0d6a72] to-[#053039] p-1.5 shadow-2xl sm:rounded-[30px]">
            <div className="relative overflow-hidden rounded-t-[24px] border border-gold-light/20 bg-[#fbf3e1] sm:rounded-[24px]">
              <div className="relative px-5 pb-10 pt-6 text-center text-cream" style={{ background: visual.backdropGradient }}>
                <div className="absolute inset-0 opacity-30">
                  <img src={chapter.image} alt="" className="h-full w-full object-cover" />
                </div>
                <div className="relative">
                  <CornerFlourish className="absolute right-0 top-0 h-10 w-10 text-gold/70" />
                  <CornerFlourish className="absolute left-0 top-0 h-10 w-10 rotate-90 text-gold/70" />
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-gold-light/45 bg-gold/25 text-gold-light shadow-lg backdrop-blur">
                    <SparkleIcon className="h-7 w-7" />
                  </div>
                  <div className="mt-2 font-body text-[10px] font-bold tracking-[0.2em] text-gold-light/90">
                    مرحلهٔ {fa(level.index)} از {fa(chapter.levels.length)} کامل شد
                  </div>
                  <h2 className="font-display text-3xl text-cream sm:text-4xl">{level.title}</h2>
                  <p className="mx-auto mt-1 max-w-sm font-body text-[11px] leading-6 text-cream/85">
                    {chapter.character.winLine}{" "}
                    {stars === 3 ? "دقیق و بی‌نقص؛ درست مثل یک استاد!" : "آفرین! مرحلهٔ بعدی آمادهٔ درخشش توست."}
                  </p>
                  <div className="mx-auto mt-4 flex w-fit items-center gap-2 rounded-full border border-white/25 bg-black/35 px-4 py-2 backdrop-blur-sm">
                    {[0, 1, 2].map((index) => (
                      <StarIcon
                        key={index}
                        filled={index < stars}
                        className={cn(
                          "h-8 w-8 transition",
                          index < stars ? "animate-pop text-gold-light drop-shadow" : "text-cream/25"
                        )}
                        style={{ animationDelay: `${index * 120}ms` }}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div className="relative -mt-5 px-5 pb-5">
                <div className="rounded-2xl border border-gold/40 bg-[#fffaf0] p-4 shadow-lg">
                  <div className="flex items-center justify-between font-body text-[11px]">
                    <span className="flex items-center gap-1.5 font-bold text-ink-soft">
                      <CoinIcon className="h-4 w-4" /> سکه‌های واژه‌ها
                    </span>
                    <span className="font-bold text-gold-deep">+{fa(earnedWordCoins)}</span>
                  </div>
                  <div className="mt-2 flex items-center justify-between font-body text-[11px]">
                    <span className="flex items-center gap-1.5 font-bold text-ink-soft">
                      <StarIcon filled className="h-4 w-4 text-gold" /> پاداش پایان مرحله
                    </span>
                    <span className="font-bold text-gold-deep">+{fa(earnedBonus)}</span>
                  </div>
                  <GoldDivider className="my-3" />
                  <div className="flex items-center justify-between">
                    <span className="font-body text-xs font-bold text-teal-deep">عملکرد تو در این مرحله</span>
                    <div className="flex items-center gap-1.5 font-body text-[10px] text-ink-soft">
                      <span className="rounded-full bg-teal/10 px-2 py-1">{fa(hintsUsed)} راهنما</span>
                      <span className="rounded-full bg-rose/10 px-2 py-1">{fa(mistakes)} اشتباه</span>
                    </div>
                  </div>
                </div>

                {/* Auto-advance status bar */}
                {(nextInChapter || (nextChapter && progress.unlockedChapters.includes(nextChapter.id))) && (
                  <div className="mt-3 flex items-center justify-between rounded-xl border border-teal/20 bg-teal/5 px-3.5 py-2">
                    <span className="font-body text-[10px] font-bold text-teal-deep">
                      {autoPaused || autoCountdown === null
                        ? "انتقال خودکار متوقف شد"
                        : `انتقال خودکار به مرحلهٔ بعد تا ${fa(autoCountdown)} ثانیه...`}
                    </span>
                    {!autoPaused && autoCountdown !== null && (
                      <button
                        type="button"
                        onClick={() => setAutoPaused(true)}
                        className="rounded-full border border-teal/25 bg-white px-2.5 py-0.5 font-body text-[9px] font-bold text-teal-deep hover:bg-teal/10"
                      >
                        توقف
                      </button>
                    )}
                  </div>
                )}

                {chapterDone && (
                  <div className="mt-3 rounded-2xl border border-gold/50 bg-gradient-to-l from-[#0d6a72] to-[#064049] p-4 text-cream">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-1.5 font-body text-[10px] font-bold text-gold-light">
                          <StarIcon filled className="h-3.5 w-3.5" /> فصل {fa(chapter.id)} کامل شد!
                        </div>
                        <p className="mt-1 font-body text-[10px] leading-5 text-cream/75">
                          جایزهٔ ویژهٔ پایان فصل: {fa(chapter.reward)} سکه
                          {nextChapter ? ` · فصل تازه: ${nextChapter.title} باز شد!` : " · تبریک، همهٔ ۱۵ فصل کامل شدند!"}
                        </p>
                      </div>
                      {!claimed ? (
                        <button
                          onClick={() => {
                            setAutoPaused(true);
                            onClaimChapter(chapter.id);
                          }}
                          className="btn-gold shrink-0 rounded-xl px-4 py-2.5 font-body text-[11px] font-extrabold"
                        >
                          دریافت جایزه
                        </button>
                      ) : (
                        <span className="flex shrink-0 items-center gap-1 rounded-full bg-gold/15 px-3 py-1.5 font-body text-[10px] font-bold text-gold-light">
                          <CheckIcon className="h-3 w-3" /> دریافت شد
                        </span>
                      )}
                    </div>
                    {nextChapter && (
                      <div className="mt-3 flex items-center justify-between gap-2 border-t border-cream/15 pt-2.5">
                        <span className="font-body text-[10px] text-cream/70">
                          {progress.unlockedChapters.includes(nextChapter.id)
                            ? `${nextChapter.title} آمادهٔ شروع است`
                            : `${nextChapter.title} هنوز قفل است`}
                        </span>
                        {progress.unlockedChapters.includes(nextChapter.id) ? (
                          <button
                            onClick={() => onNextLevel(nextChapter.levels[0].id)}
                            className="flex items-center gap-1.5 rounded-lg border border-gold-light/40 px-3 py-1.5 font-body text-[10px] font-bold text-gold-light hover:bg-cream/10"
                          >
                            شروع فصل تازه <ArrowIcon className="h-3 w-3" />
                          </button>
                        ) : (
                          <button
                            onClick={() => onUnlockChapter(nextChapter.id)}
                            className="flex items-center gap-1.5 rounded-lg border border-gold-light/40 px-3 py-1.5 font-body text-[10px] font-bold text-gold-light hover:bg-cream/10"
                          >
                            <LockIcon className="h-3 w-3" /> بازکردن فصل
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                )}

                <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                  {nextInChapter ? (
                    <button
                      onClick={() => onNextLevel(nextInChapter.id)}
                      className="btn-gold flex flex-1 items-center justify-center gap-2 rounded-xl py-3"
                    >
                      <PlayIcon className="h-4 w-4" />
                      <span className="font-body text-sm font-extrabold">مرحلهٔ بعد</span>
                      <span className="font-body text-[10px] opacity-75">{nextInChapter.title}</span>
                    </button>
                  ) : nextChapter && progress.unlockedChapters.includes(nextChapter.id) ? (
                    <button
                      onClick={() => onNextLevel(nextChapter.levels[0].id)}
                      className="btn-gold flex flex-1 items-center justify-center gap-2 rounded-xl py-3 font-body text-sm font-extrabold"
                    >
                      <PlayIcon className="h-4 w-4" /> شروع {nextChapter.title}
                    </button>
                  ) : (
                    <button
                      onClick={() => onExit("chapters")}
                      className="btn-gold flex flex-1 items-center justify-center gap-2 rounded-xl py-3 font-body text-sm font-extrabold"
                    >
                      <MapIcon className="h-4 w-4" /> بازگشت به نقشهٔ فصل‌ها
                    </button>
                  )}
                  <button
                    onClick={replayLevel}
                    className="flex items-center justify-center gap-2 rounded-xl border border-teal/25 px-4 py-3 font-body text-xs font-bold text-teal-deep transition hover:bg-teal/10"
                  >
                    <ShuffleIcon className="h-4 w-4" /> بازی دوباره
                  </button>
                  <button
                    onClick={() => onExit("chapters")}
                    className="rounded-xl border border-teal/25 px-4 py-3 font-body text-xs font-bold text-teal-deep transition hover:bg-teal/10"
                  >
                    نقشه
                  </button>
                </div>
                <CreatorLinks variant="compact" className="mt-3.5 border-t border-gold/25 pt-3" />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
