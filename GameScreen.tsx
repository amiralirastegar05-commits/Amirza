import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { buildCrossword, cellKey, pickStarterKeys, type PlacedWord } from "./crossword";
import { chapters, getChapter, getLevel } from "./levels";
import type { Progress } from "./storage";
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
  KeyIcon,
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
  TeaIcon,
} from "./Ornaments";
import { cn } from "./cn";

const HINT_COST = 50;
const fa = (value: number) => value.toLocaleString("fa-IR");

const normalize = (value: string) =>
  value
    .replace(/[يى]/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[أإ]/g, "ا")
    .replace(/\u200c/g, "")
    .trim();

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
  onToggleSound: () => void;
  onToggleMusic: () => void;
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
  onToggleSound,
  onToggleMusic,
}: GameScreenProps) {
  const level = getLevel(levelId);
  const chapter = getChapter(level.chapterId);
  const layout = useMemo(() => buildCrossword(level.words, level.id), [level]);
  const starterKeys = useMemo(() => pickStarterKeys(layout, level.starterLetters), [layout, level.starterLetters]);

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
  const [bubble, setBubble] = useState(chapter.character.lines[0]);
  const [completed, setCompleted] = useState(false);
  const [overlay, setOverlay] = useState(false);
  const [stars, setStars] = useState(3);

  const finishedRef = useRef(false);
  const feedbackTimerRef = useRef<number | null>(null);
  const flashTimerRef = useRef<number | null>(null);
  const winTimerRef = useRef<number | null>(null);
  const shakeTimerRef = useRef<number | null>(null);
  const lineIndex = useRef(0);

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

  const nextBubbleLine = () => {
    lineIndex.current = (lineIndex.current + 1) % chapter.character.lines.length;
    setBubble(chapter.character.lines[lineIndex.current]);
  };

  const selectWord = (wordId: number) => {
    if (solved.has(wordId)) return;
    setSelectedId(wordId);
    audio.ping("click");
  };

  const handleCellClick = (row: number, col: number) => {
    const key = cellKey(row, col);
    const cell = layout.cells.get(key);
    if (!cell) return;
    const unsolved = cell.wordIds.filter((id) => !solved.has(id));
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
      const bonus = 50 + (starsEarned - 1) * 25;
      setStars(starsEarned);
      setCompleted(true);
      onFinishLevel(level.id, starsEarned, bonus);
      audio.ping("win");
      if (winTimerRef.current !== null) window.clearTimeout(winTimerRef.current);
      winTimerRef.current = window.setTimeout(() => setOverlay(true), 700);
    },
    [level.id, onFinishLevel]
  );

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
      if (completed || overlay) return;
      if (slots.length === 0) return;
      if (slots.length < 2) {
        clearFeedbackTimer();
        setSelectedSlots([]);
        setFeedback("idle");
        setFeedbackLabel(null);
        return;
      }

      const rawWord = slots.map((slot) => tray[slot]?.letter ?? "").join("");
      const attempt = normalize(rawWord);
      if (!attempt) return;

      clearFeedbackTimer();

      const match = layout.placed.find((word) => !solved.has(word.id) && normalize(word.word) === attempt);
      if (match) {
        const nextSolved = new Set(solved);
        nextSolved.add(match.id);
        setSolved(nextSolved);

        const nextRevealed = new Set(revealed);
        match.cells.forEach((cell) => nextRevealed.add(cellKey(cell.row, cell.col)));
        setRevealed(nextRevealed);

        onWordFound(25);
        setBubble(`آفرین! «${match.word}» به دفتر واژه‌هایت اضافه شد.`);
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
        }, 460);

        if (nextSolved.size === layout.placed.length) {
          finishLevel(mistakes, hintsUsed);
        }
        return;
      }

      const already = layout.placed.find((word) => solved.has(word.id) && normalize(word.word) === attempt);
      if (already) {
        setSelectedSlots(slots);
        setFeedback("already");
        setFeedbackLabel(`«${already.word}» قبلاً پیدا شده`);
        setFlashWordId(already.id);
        setBubble(`«${already.word}» را قبلاً پیدا کرده‌ای! دنبال واژهٔ دیگری بگرد.`);
        audio.ping("click");

        if (flashTimerRef.current !== null) window.clearTimeout(flashTimerRef.current);
        flashTimerRef.current = window.setTimeout(() => setFlashWordId(null), 1300);

        feedbackTimerRef.current = window.setTimeout(() => {
          setSelectedSlots([]);
          setFeedback("idle");
          setFeedbackLabel(null);
          feedbackTimerRef.current = null;
        }, 560);
        return;
      }

      const nextMistakes = mistakes + 1;
      setMistakes(nextMistakes);
      setSelectedSlots(slots);
      setFeedback("error");
      setFeedbackLabel(rawWord);
      setShake(true);
      audio.ping("error");
      setBubble("این واژه در این مرحله نیست. یک بار دیگر، با حوصله!");

      if (shakeTimerRef.current !== null) window.clearTimeout(shakeTimerRef.current);
      shakeTimerRef.current = window.setTimeout(() => setShake(false), 420);

      feedbackTimerRef.current = window.setTimeout(() => {
        setSelectedSlots([]);
        setFeedback("idle");
        setFeedbackLabel(null);
        feedbackTimerRef.current = null;
      }, 520);
    },
    [clearFeedbackTimer, completed, finishLevel, hintsUsed, layout.placed, mistakes, onWordFound, overlay, revealed, selectedId, solved, tray]
  );

  const useHint = () => {
    if (completed) return;
    const hasFreeHint = progress.inventory.hints > 0;
    if (!hasFreeHint && progress.coins < HINT_COST) {
      notify("برای چراغ راهنما ۵۰ سکه لازم داری — سر بزن به فروشگاه");
      onOpenShop("items");
      return;
    }

    const candidates = selectedWord
      ? [selectedWord, ...layout.placed.filter((word) => !solved.has(word.id) && word.id !== selectedWord.id)]
      : layout.placed.filter((word) => !solved.has(word.id));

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
      notify("همهٔ حرف‌های این مرحله آشکار شده‌اند؛ واژه‌ها را بساز");
      return;
    }

    const pick = empties[Math.floor(Math.random() * empties.length)];
    const nextRevealed = new Set(revealed);
    nextRevealed.add(pick.key);
    setRevealed(nextRevealed);
    setHintKeys((previous) => new Set(previous).add(pick.key));
    setSelectedId(targetWord.id);
    setHintsUsed((value) => value + 1);
    setBubble(chapter.character.hintLine);
    if (hasFreeHint) {
      onConsumeItem("hints");
    } else {
      onSpendCoins(HINT_COST);
    }
    audio.ping("unlock");
  };

  const useRevealWord = () => {
    if (completed) return;
    if (progress.inventory.revealWords <= 0) {
      notify("طومار کشف واژه نداری؛ از فروشگاه تهیه کن", "gold");
      onOpenShop("items");
      return;
    }
    const targetWord =
      selectedWord && !solved.has(selectedWord.id)
        ? selectedWord
        : layout.placed.find((word) => !solved.has(word.id));
    if (!targetWord) return;

    const nextSolved = new Set(solved);
    nextSolved.add(targetWord.id);
    setSolved(nextSolved);

    const nextRevealed = new Set(revealed);
    targetWord.cells.forEach((cell) => nextRevealed.add(cellKey(cell.row, cell.col)));
    setRevealed(nextRevealed);

    onConsumeItem("revealWords");
    onWordFound(25);
    setHintsUsed((value) => value + 1);
    setBubble(`طومار گشوده شد! واژهٔ «${targetWord.word}» آشکار شد.`);
    audio.ping("success");

    const remaining = layout.placed.find((word) => !nextSolved.has(word.id));
    if (remaining) setSelectedId(remaining.id);
    if (nextSolved.size === layout.placed.length) {
      finishLevel(mistakes, hintsUsed + 1);
    }
  };

  const useFirstLetters = () => {
    if (completed) return;
    if (progress.inventory.firstLetters <= 0) {
      notify("نور سرآغاز نداری؛ از فروشگاه تهیه کن", "gold");
      onOpenShop("items");
      return;
    }
    const nextRevealed = new Set(revealed);
    const nextHintKeys = new Set(hintKeys);
    let added = 0;
    for (const word of layout.placed) {
      if (solved.has(word.id)) continue;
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
    setHintsUsed((value) => value + 1);
    onConsumeItem("firstLetters");
    setBubble(`نور سرآغاز تابید! حرف اولِ ${fa(added)} واژه روشن شد.`);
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

  // Physical keyboard support (Persian layout letters highlight matching tiles on the circle).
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
        resetSelection();
        return;
      }
      if (event.key === "Enter") {
        event.preventDefault();
        submitSlots(selectedSlots);
        return;
      }
      if (event.key.length === 1 && /[\u0600-\u06FF]/.test(event.key)) {
        event.preventDefault();
        const typed = normalize(event.key);
        const activeBase = feedback === "idle" ? selectedSlots : [];
        if (feedback !== "idle") {
          clearFeedbackTimer();
          setFeedback("idle");
          setFeedbackLabel(null);
        }
        const matchSlot = tray.findIndex(
          (item, index) => normalize(item.letter) === typed && !activeBase.includes(index)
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
  }, [clearFeedbackTimer, completed, feedback, notify, overlay, removeLastLetter, resetSelection, selectedSlots, submitSlots, tray]);

  const nextInChapter = chapter.levels[level.index] ?? null;
  const nextChapter = chapters.find((item) => item.id === chapter.id + 1) ?? null;
  const chapterDone =
    Object.keys(progress.completed).filter((id) => id.startsWith(`${chapter.id}-`)).length >= chapter.levels.length;
  const claimed = progress.claimedChapters.includes(chapter.id);

  const solvedCount = solved.size;
  const total = layout.placed.length;
  const previewText = feedbackLabel ?? currentWord;
  const hasSelection = selectedSlots.length > 0;
  const showClickActions = feedback === "idle" && hasSelection;

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#052f36]">
      <div className="absolute inset-0">
        <img src={chapter.image} alt="" className="h-full w-full object-cover opacity-25 blur-[2px]" />
        <div className="absolute inset-0 bg-gradient-to-b from-[#052f36]/80 via-[#06363d]/92 to-[#042c32]" />
        <div className="leaf-pattern absolute inset-0 opacity-20" />
      </div>

      <div className="relative mx-auto max-w-7xl px-3 pb-10 pt-3 sm:px-6 sm:pt-5">
        {/* HUD */}
        <div className="rounded-2xl border border-gold/40 bg-[#053a43]/80 p-1.5 shadow-[0_18px_40px_-24px_rgba(0,0,0,.8)] backdrop-blur-md">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-gold-light/15 bg-[#042b31]/60 px-2.5 py-2 sm:px-3.5">
            <div className="flex items-center gap-2">
              <button
                onClick={() => onExit("chapters")}
                className="flex items-center gap-1.5 rounded-full border border-cream/20 px-2.5 py-1.5 font-body text-[10px] font-bold text-cream/80 transition hover:bg-cream/10"
              >
                <ArrowIcon className="h-3.5 w-3.5 rotate-180" />
                <span className="hidden sm:inline">نقشهٔ فصل</span>
              </button>
              <CoinChip amount={progress.coins} className="scale-90" onClick={() => onOpenShop("gifts")} label="فروشگاه و سکه" />
            </div>

            <div className="order-first flex w-full flex-col items-center justify-center sm:order-none sm:w-auto">
              <div className="flex items-center gap-2">
                <span className="font-body text-[9px] font-bold tracking-widest text-gold-light/70">{chapter.title}</span>
                <span className="h-2.5 w-px bg-gold-light/30" />
                <span className="font-body text-[9px] text-cream/50">مرحلهٔ {fa(level.index)}</span>
              </div>
              <div className="font-display text-lg leading-tight text-gold-light">{level.title}</div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                onClick={() => onOpenShop("items")}
                className="flex items-center gap-1 rounded-full border border-teal-soft/45 bg-teal/25 px-2.5 py-1.5 font-body text-[10px] font-bold text-cream transition hover:bg-teal/40"
                title="فروشگاه"
              >
                <ShopIcon className="h-3.5 w-3.5 text-gold-light" />
                <span className="hidden xs:inline">فروشگاه</span>
              </button>
              <button
                onClick={useHint}
                className="flex items-center gap-1.5 rounded-full border border-gold/45 bg-gold/12 px-2.5 py-1.5 font-body text-[10px] font-bold text-gold-light transition hover:bg-gold/20"
                title="چراغ راهنما"
              >
                <LanternIcon className="h-3.5 w-3.5" />
                <span className="hidden xs:inline">راهنما</span>
                {progress.inventory.hints > 0 ? (
                  <span className="rounded-full bg-gold px-1.5 text-[9px] font-extrabold text-[#3a230e]">
                    {fa(progress.inventory.hints)}
                  </span>
                ) : (
                  <span className="flex items-center gap-0.5 text-[9px] text-gold-light/80">
                    ۵۰ <CoinIcon className="h-3 w-3" />
                  </span>
                )}
              </button>
              <button
                onClick={onToggleSound}
                aria-label="صدا"
                className={cn(
                  "grid h-8 w-8 place-items-center rounded-full border transition",
                  sound ? "border-gold-light/25 bg-cream/10 text-gold-light" : "border-cream/15 text-cream/40"
                )}
              >
                <SoundIcon muted={!sound} className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={onToggleMusic}
                aria-label="موسیقی"
                className={cn(
                  "grid h-8 w-8 place-items-center rounded-full border transition",
                  music ? "border-gold-light/25 bg-gold/20 text-gold-light" : "border-cream/15 text-cream/40"
                )}
              >
                <MusicIcon className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>

        <div className="mt-3 grid gap-3 lg:grid-cols-[1.58fr_1fr]">
          {/* Board + circular connecting tray */}
          <div className="space-y-3">
            <div className="relative rounded-[24px] border border-gold/45 bg-gradient-to-b from-[#0d6a72] to-[#063b44] p-1.5 shadow-[0_26px_50px_-28px_rgba(0,0,0,.8)]">
              <div className="rounded-[18px] border border-gold-light/20 bg-[#053039]/70 p-2 sm:p-3">
                <div className="mb-2 flex items-center justify-between px-1">
                  <div className="flex items-center gap-1.5 font-body text-[10px] font-bold text-gold-light/85">
                    <SparkleIcon className="h-3 w-3" />
                    جدولِ واژه‌ها
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-body text-[9px] text-cream/55">
                      {fa(solvedCount)} از {fa(total)} واژه
                    </span>
                    <div className="h-1.5 w-16 overflow-hidden rounded-full bg-cream/15">
                      <div
                        className="h-full rounded-full bg-gradient-to-l from-gold-light to-gold transition-all duration-500"
                        style={{ width: `${total ? (solvedCount / total) * 100 : 0}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div
                  className={cn(
                    "wood-panel relative overflow-hidden rounded-xl border border-[#3c2110]/60 p-2 sm:p-3.5",
                    shake && "animate-shake"
                  )}
                >
                  <CornerFlourish className="pointer-events-none absolute right-1 top-1 h-7 w-7 text-gold-light/30" />
                  <CornerFlourish className="pointer-events-none absolute bottom-1 left-1 h-7 w-7 rotate-180 text-gold-light/30" />
                  <div className="relative flex justify-center overflow-x-auto py-1">
                    <div
                      className="grid gap-1 sm:gap-1.5"
                      style={{
                        gridTemplateColumns: `repeat(${layout.cols}, minmax(0, 1fr))`,
                        width: `min(100%, ${layout.cols * 4.15}rem)`,
                      }}
                    >
                      {Array.from({ length: layout.rows }).map((_, row) =>
                        Array.from({ length: layout.cols }).map((__, col) => {
                          const key = cellKey(row, col);
                          const cell = layout.cells.get(key);
                          if (!cell) return <div key={key} className="aspect-square" aria-hidden="true" />;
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
                              className={cn(
                                "group relative flex aspect-square items-center justify-center rounded-[6px] text-[clamp(13px,2.6vw,22px)] font-bold transition duration-150 sm:rounded-[8px]",
                                inSolved
                                  ? "cell-found"
                                  : inSelected
                                    ? "cell-selected"
                                    : "cell-shell hover:brightness-105",
                                !showLetter && inSelected && "border-dashed",
                                hinted && "ring-1 ring-gold-deep/60",
                                inFlashed && "cell-already-pulse"
                              )}
                            >
                              {showLetter ? (
                                <span className={cn("font-display animate-pop", isRevealed && !inSolved && "cell-hint")}>
                                  {cell.letter}
                                </span>
                              ) : (
                                <span
                                  className={cn(
                                    "h-1.5 w-1.5 rounded-full",
                                    inSelected ? "bg-[#8a5a17]/60" : "bg-[#b49a70]/40"
                                  )}
                                />
                              )}
                              {inSolved && (
                                <span className="absolute -left-0.5 -top-0.5 hidden h-2 w-2 rounded-full bg-gold-deep/60 sm:block" />
                              )}
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Circular Copper Letter Tray */}
            <div className="relative rounded-[24px] border border-gold/40 bg-[#053039]/75 p-3 sm:p-4">
              <div className="flex items-center justify-between px-1">
                <div className="flex items-center gap-1.5 font-body text-[10px] font-bold text-cream/85">
                  <TeaIcon className="h-3.5 w-3.5 text-gold-light" />
                  سینی حروف
                  <span className="rounded-full border border-gold-light/20 bg-gold/10 px-2 py-0.5 text-[8px] text-gold-light/90">
                    بکش و وصل کن
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    onClick={removeLastLetter}
                    disabled={!hasSelection}
                    className={cn(
                      "flex items-center gap-1 font-body text-[9px] font-bold transition",
                      hasSelection ? "text-cream/75 hover:text-gold-light" : "cursor-default text-cream/25"
                    )}
                  >
                    <BackspaceIcon className="h-3.5 w-3.5" /> پاک کن
                  </button>
                  <button
                    onClick={resetSelection}
                    disabled={!hasSelection}
                    className={cn(
                      "font-body text-[9px] font-bold transition",
                      hasSelection ? "text-cream/60 hover:text-gold-light" : "cursor-default text-cream/25"
                    )}
                  >
                    از نو
                  </button>
                </div>
              </div>

              {/* Floating live word preview pill */}
              <div className="mt-3 flex min-h-[48px] items-center justify-center">
                {previewText ? (
                  <div
                    data-testid="word-preview-pill"
                    className={cn(
                      "word-preview-pill inline-flex max-w-full items-center gap-2 rounded-full border px-4 py-1.5 transition-all duration-150 sm:px-5",
                      feedback === "success"
                        ? "scale-105 border-gold-light bg-gradient-to-l from-[#127f75] to-[#0b565e] text-[#effff8]"
                        : feedback === "already"
                          ? "border-gold-deep bg-[#f4d996] text-ink"
                          : feedback === "error"
                            ? "border-[#f09d8e] bg-[#9b3d30] text-cream animate-shake"
                            : "border-gold/65 bg-[#fff8e8] text-teal-deep"
                    )}
                  >
                    {showClickActions && selectedSlots.length >= 2 && (
                      <button
                        type="button"
                        onClick={() => submitSlots(selectedSlots)}
                        data-testid="preview-submit-btn"
                        aria-label="بررسی واژه"
                        className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-teal text-cream shadow transition hover:bg-teal-deep active:scale-95"
                      >
                        <CheckIcon className="h-3.5 w-3.5" />
                      </button>
                    )}

                    <span
                      dir="rtl"
                      className={cn(
                        "font-display tracking-normal",
                        feedback === "already" ? "text-lg" : "text-2xl leading-tight sm:text-[1.7rem]"
                      )}
                    >
                      {previewText}
                    </span>

                    {showClickActions && (
                      <button
                        type="button"
                        onClick={removeLastLetter}
                        aria-label="پاک کردن حرف آخر"
                        className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-ink/8 text-ink-soft transition hover:bg-ink/15 hover:text-ink"
                      >
                        <BackspaceIcon className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="flex items-center gap-2 rounded-full border border-cream/10 bg-[#04262c]/55 px-4 py-1.5 font-body text-[10px] text-cream/55">
                    <SparkleIcon className="h-3 w-3 text-gold-light/60" />
                    {selectedWord
                      ? `حرف‌ها را به هم وصل کن · راهنما: واژهٔ ${fa(selectedWord.word.length)} حرفی ${selectedWord.dir === "across" ? "افقی" : "عمودی"}`
                      : "حرف‌ها را داخل سینی به هم وصل کن"}
                  </div>
                )}
              </div>

              {/* Circular wheel stage with flanking action medallions */}
              <div className="mt-2 flex flex-col items-center gap-3 sm:flex-row sm:items-end sm:justify-center sm:gap-5">
                <button
                  type="button"
                  onClick={shuffleTray}
                  className="hidden h-[78px] w-[72px] shrink-0 flex-col items-center justify-center gap-1 rounded-2xl border border-gold-light/20 bg-gradient-to-b from-[#1a858c] to-[#0b5b63] px-1 py-2 text-cream shadow-[inset_0_1px_0_rgba(255,255,255,.25),0_6px_12px_-6px_rgba(0,0,0,.7)] transition hover:brightness-110 active:translate-y-0.5 sm:flex"
                >
                  <span className="grid h-8 w-8 place-items-center rounded-full border border-gold-light/30 bg-[#0a5058]">
                    <ShuffleIcon className="h-4 w-4" />
                  </span>
                  <span className="font-body text-[9px] font-bold">بچرخون</span>
                </button>

                <div className="w-full max-w-[316px]">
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

                <div className="flex w-full items-center justify-center gap-3 sm:w-auto sm:flex-col">
                  <button
                    type="button"
                    onClick={shuffleTray}
                    className="flex h-11 flex-1 max-w-[140px] items-center justify-center gap-1.5 rounded-2xl border border-gold-light/20 bg-gradient-to-b from-[#1a858c] to-[#0b5b63] px-3 text-cream shadow-[inset_0_1px_0_rgba(255,255,255,.25),0_6px_12px_-6px_rgba(0,0,0,.7)] transition hover:brightness-110 active:translate-y-0.5 sm:hidden"
                  >
                    <ShuffleIcon className="h-4 w-4" />
                    <span className="font-body text-[10px] font-bold">بچرخون</span>
                  </button>

                  <button
                    type="button"
                    onClick={useHint}
                    className="flex h-11 flex-1 max-w-[140px] items-center justify-center gap-1.5 rounded-2xl border border-[#8e611b]/70 bg-gradient-to-b from-[#f7dfa7] to-[#d9a84e] px-3 text-[#402709] shadow-[inset_0_1px_0_rgba(255,255,255,.7),0_5px_0_#8e611b,0_10px_18px_-8px_rgba(0,0,0,.6)] transition hover:brightness-105 active:translate-y-0.5 sm:h-[78px] sm:w-[72px] sm:flex-none sm:flex-col sm:gap-1 sm:px-1 sm:py-2"
                  >
                    <span className="grid h-6 w-6 place-items-center rounded-full border border-[#a9761f]/40 bg-[#fff4d6]/60 sm:h-8 sm:w-8">
                      <LanternIcon className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                    </span>
                    <span className="font-body text-[10px] font-extrabold sm:text-[9px]">راهنما</span>
                    {progress.inventory.hints > 0 ? (
                      <span className="rounded-full bg-[#3a230e] px-1.5 font-body text-[9px] font-bold text-gold-light">
                        {fa(progress.inventory.hints)}×
                      </span>
                    ) : (
                      <span className="flex items-center gap-0.5 font-body text-[9px] font-bold">
                        ۵۰ <CoinIcon className="h-2.5 w-2.5" />
                      </span>
                    )}
                  </button>
                </div>
              </div>

              {/* Quick power-ups strip from Shop inventory */}
              <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={useRevealWord}
                  className="inline-flex items-center gap-1.5 rounded-full border border-gold-light/25 bg-[#084650]/80 px-3 py-1.5 font-body text-[10px] font-bold text-cream/90 transition hover:border-gold-light/55 hover:bg-[#0d5f6b]"
                >
                  <ScrollIcon className="h-3.5 w-3.5 text-gold-light" />
                  <span>کشف واژه</span>
                  <span className={cn("rounded-full px-1.5 text-[9px] font-extrabold", progress.inventory.revealWords > 0 ? "bg-gold text-[#3a230e]" : "bg-cream/15 text-cream/65")}>
                    {progress.inventory.revealWords > 0 ? fa(progress.inventory.revealWords) : "خرید"}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={useFirstLetters}
                  className="inline-flex items-center gap-1.5 rounded-full border border-gold-light/25 bg-[#084650]/80 px-3 py-1.5 font-body text-[10px] font-bold text-cream/90 transition hover:border-gold-light/55 hover:bg-[#0d5f6b]"
                >
                  <SparkleIcon className="h-3.5 w-3.5 text-gold-light" />
                  <span>نور سرآغاز</span>
                  <span className={cn("rounded-full px-1.5 text-[9px] font-extrabold", progress.inventory.firstLetters > 0 ? "bg-gold text-[#3a230e]" : "bg-cream/15 text-cream/65")}>
                    {progress.inventory.firstLetters > 0 ? fa(progress.inventory.firstLetters) : "خرید"}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenShop("themes")}
                  className="inline-flex items-center gap-1.5 rounded-full border border-cream/15 bg-[#04282e]/70 px-3 py-1.5 font-body text-[10px] font-bold text-cream/75 transition hover:border-gold/40 hover:text-gold-light"
                >
                  <ShopIcon className="h-3.5 w-3.5 text-gold-light/80" />
                  <span>پوستهٔ سینی</span>
                </button>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 font-body text-[9px] text-cream/45">
                <span className="flex items-center gap-1">
                  <CheckIcon className="h-3 w-3 text-gold-light/60" /> انگشت یا نشانگر را بین حروف بکش و رها کن
                </span>
                <span className="flex items-center gap-1">
                  <KeyIcon className="h-3 w-3 text-gold-light/60" /> یا کلیک/تایپ کن و با Enter ثبت کن
                </span>
              </div>
            </div>
          </div>

          {/* Side panel */}
          <div className="space-y-3">
            {/* Character */}
            <div className="relative overflow-hidden rounded-[24px] border border-gold/40 bg-[#f7ecd5] shadow-[0_22px_44px_-26px_rgba(0,0,0,.75)]">
              <div className="relative h-[190px] overflow-hidden sm:h-[220px]">
                <img src={chapter.image} alt={chapter.character.name} className="h-full w-full object-cover object-top" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#f7ecd5] via-transparent to-[#06333a]/35" />
                <div className="absolute right-3 top-3 flex items-center gap-1 rounded-full border border-gold-light/30 bg-[#042e34]/70 px-2 py-1 font-body text-[9px] font-bold text-gold-light backdrop-blur">
                  <TeaIcon className="h-3 w-3" /> یارِ این مرحله
                </div>
                <div className="absolute inset-x-3 bottom-0 flex items-end justify-between gap-2">
                  <div>
                    <div className="font-display text-2xl leading-none text-teal-deep">{chapter.character.name}</div>
                    <div className="mt-1 flex items-center gap-1 font-body text-[9px] text-ink-soft/80">
                      <MapIcon className="h-3 w-3" /> {chapter.place}
                    </div>
                  </div>
                  <button
                    onClick={nextBubbleLine}
                    className="rounded-full border border-teal/25 bg-white/70 px-2.5 py-1 font-body text-[9px] font-bold text-teal-deep backdrop-blur transition hover:bg-white"
                  >
                    جملهٔ تازه
                  </button>
                </div>
              </div>
              <div className="relative p-3 pt-4">
                <div className="speech-bubble relative min-h-[62px] rounded-xl px-3.5 py-2.5">
                  <p className="font-body text-[11px] leading-6 text-ink-soft">{bubble}</p>
                </div>
              </div>
            </div>

            {/* Word list */}
            <div className="rounded-[24px] border border-gold/35 bg-[#053f48]/70 p-3">
              <div className="mb-2 flex items-center justify-between">
                <div className="flex items-center gap-1.5 font-body text-[10px] font-bold text-gold-light">
                  <SparkleIcon className="h-3.5 w-3.5" /> واژه‌های این مرحله
                </div>
                <span className="rounded-full bg-cream/10 px-2 py-0.5 font-body text-[9px] text-cream/60">
                  {fa(solvedCount)}/{fa(total)}
                </span>
              </div>
              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 lg:grid-cols-1">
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
                      className={cn(
                        "flex items-center justify-between gap-2 rounded-xl border px-2.5 py-2 text-right transition",
                        done
                          ? flashed
                            ? "border-gold-light bg-gold/30 shadow-[0_0_16px_rgba(244,217,150,0.45)]"
                            : "border-gold/25 bg-gold/10"
                          : active
                            ? "border-gold-light/60 bg-[#0b5b63] shadow-[inset_0_1px_0_rgba(255,255,255,.1)]"
                            : "border-cream/10 bg-[#042e34]/50 hover:border-gold/40 hover:bg-[#0a5058]"
                      )}
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          className={cn(
                            "grid h-6 w-6 shrink-0 place-items-center rounded-full text-[9px] font-bold",
                            done
                              ? "bg-gold text-[#3a230e]"
                              : active
                                ? "bg-gold-light/20 text-gold-light"
                                : "bg-cream/10 text-cream/50"
                          )}
                        >
                          {done ? <CheckIcon className="h-3 w-3" /> : fa(word.word.length)}
                        </span>
                        <div className="min-w-0">
                          {done ? (
                            <div className="font-display text-sm text-gold-light">{word.word}</div>
                          ) : (
                            <div className="font-body text-xs font-bold tracking-[0.18em] text-cream/50">
                              {word.word.split("").map((_, index) => (
                                <span key={index} className="inline-block w-2.5">
                                  •
                                </span>
                              ))}
                            </div>
                          )}
                          <div className="font-body text-[8px] text-cream/35">
                            {word.dir === "across" ? "افقی" : "عمودی"} · {fa(word.word.length)} حرف
                          </div>
                        </div>
                      </div>
                      {!done && (
                        <span className={cn("font-body text-[8px] font-bold", active ? "text-gold-light" : "text-cream/35")}>
                          {active ? "هدف راهنما" : "انتخاب"}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
              <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-cream/10 pt-2 font-body text-[9px] text-cream/40">
                <span className="flex items-center gap-1">
                  <CheckIcon className="h-3 w-3 text-gold-light/70" /> {fa(solvedCount)} پیدا شد
                </span>
                <span className="flex items-center gap-1">
                  <StarIcon filled className="h-3 w-3 text-gold-light/70" /> ۳ ستاره در انتظار
                </span>
                <span className="flex items-center gap-1">
                  <CoinIcon className="h-3 w-3 text-gold-light/70" /> هر واژه ۲۵ سکه
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-center gap-2">
          <button
            onClick={() => onExit("home")}
            className="flex items-center gap-1.5 rounded-full border border-cream/15 px-3 py-1.5 font-body text-[9px] text-cream/50 transition hover:bg-cream/10"
          >
            <HomeIcon className="h-3 w-3" /> خانه
          </button>
          <button
            onClick={() => onExit("chapters")}
            className="flex items-center gap-1.5 rounded-full border border-cream/15 px-3 py-1.5 font-body text-[9px] text-cream/50 transition hover:bg-cream/10"
          >
            <MapIcon className="h-3 w-3" /> نقشهٔ فصل‌ها
          </button>
        </div>
      </div>

      {/* Completion overlay */}
      {overlay && (
        <div className="fixed inset-0 z-50 flex items-end justify-center overflow-y-auto bg-[#021b20]/80 px-0 py-0 backdrop-blur-sm sm:items-center sm:px-4 sm:py-8">
          <div className="animate-pop relative max-h-[94vh] w-full max-w-xl overflow-y-auto rounded-t-[30px] border border-gold/50 bg-gradient-to-b from-[#0d6a72] to-[#053039] p-1.5 shadow-2xl sm:rounded-[30px]">
            <div className="relative overflow-hidden rounded-t-[24px] border border-gold-light/20 bg-[#fbf3e1] sm:rounded-[24px]">
              <div className="pattern-night relative px-5 pb-10 pt-6 text-center text-cream">
                <div className="absolute inset-0 opacity-30">
                  <img src={chapter.image} alt="" className="h-full w-full object-cover" />
                </div>
                <div className="relative">
                  <CornerFlourish className="absolute right-0 top-0 h-10 w-10 text-gold/60" />
                  <CornerFlourish className="absolute left-0 top-0 h-10 w-10 rotate-90 text-gold/60" />
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-gold-light/40 bg-gold/20 text-gold-light shadow-lg">
                    <SparkleIcon className="h-7 w-7" />
                  </div>
                  <div className="mt-2 font-body text-[10px] font-bold tracking-[0.2em] text-gold-light/80">
                    مرحلهٔ {fa(level.index)} کامل شد
                  </div>
                  <h2 className="font-display text-3xl text-cream sm:text-4xl">{level.title}</h2>
                  <p className="mx-auto mt-1 max-w-sm font-body text-[11px] leading-6 text-cream/70">
                    {chapter.character.winLine}{" "}
                    {stars === 3 ? "بی‌کمک و دقیق؛ درست مثل یک استاد!" : "با کمی تمرین، ستارهٔ بعدی هم مال توست."}
                  </p>
                  <div className="mx-auto mt-4 flex w-fit items-center gap-2 rounded-full border border-gold-light/25 bg-[#042e34]/70 px-4 py-2">
                    {[0, 1, 2].map((index) => (
                      <StarIcon
                        key={index}
                        filled={index < stars}
                        className={cn(
                          "h-8 w-8 transition",
                          index < stars ? "animate-pop text-gold-light drop-shadow" : "text-cream/20"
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
                    <span className="font-bold text-gold-deep">+{fa(solvedCount * 25)}</span>
                  </div>
                  <div className="mt-2 flex items-center justify-between font-body text-[11px]">
                    <span className="flex items-center gap-1.5 font-bold text-ink-soft">
                      <StarIcon filled className="h-4 w-4 text-gold" /> جایزهٔ پایان مرحله
                    </span>
                    <span className="font-bold text-gold-deep">+{fa(50 + (stars - 1) * 25)}</span>
                  </div>
                  <GoldDivider className="my-3" />
                  <div className="flex items-center justify-between">
                    <span className="font-body text-xs font-bold text-teal-deep">خستگی‌نکردی؟</span>
                    <div className="flex items-center gap-1.5 font-body text-[10px] text-ink-soft">
                      <span className="rounded-full bg-teal/10 px-2 py-1">{fa(hintsUsed)} راهنما</span>
                      <span className="rounded-full bg-rose/10 px-2 py-1">{fa(mistakes)} تلاش دوباره</span>
                    </div>
                  </div>
                </div>

                {chapterDone && (
                  <div className="mt-3 rounded-2xl border border-gold/50 bg-gradient-to-l from-[#0d6a72] to-[#064049] p-4 text-cream">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-1.5 font-body text-[10px] font-bold text-gold-light">
                          <StarIcon filled className="h-3.5 w-3.5" /> فصل {fa(chapter.id)} کامل شد!
                        </div>
                        <p className="mt-1 font-body text-[10px] leading-5 text-cream/65">
                          جایزهٔ پایان فصل: {fa(chapter.reward)} سکه
                          {nextChapter ? ` · فصل تازه: ${nextChapter.title}` : " · این آخرین فصل نسخهٔ فعلی است"}
                        </p>
                      </div>
                      {!claimed ? (
                        <button
                          onClick={() => onClaimChapter(chapter.id)}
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
                      <div className="mt-3 flex items-center justify-between gap-2 border-t border-cream/10 pt-2.5">
                        <span className="font-body text-[10px] text-cream/55">
                          {progress.unlockedChapters.includes(nextChapter.id)
                            ? `${nextChapter.title} منتظر توست`
                            : `${nextChapter.title} هنوز قفل است`}
                        </span>
                        {progress.unlockedChapters.includes(nextChapter.id) ? (
                          <button
                            onClick={() => onNextLevel(nextChapter.levels[0].id)}
                            className="flex items-center gap-1.5 rounded-lg border border-gold-light/30 px-3 py-1.5 font-body text-[10px] font-bold text-gold-light hover:bg-cream/10"
                          >
                            شروع فصل تازه <ArrowIcon className="h-3 w-3" />
                          </button>
                        ) : (
                          <button
                            onClick={() => onUnlockChapter(nextChapter.id)}
                            className="flex items-center gap-1.5 rounded-lg border border-gold-light/30 px-3 py-1.5 font-body text-[10px] font-bold text-gold-light hover:bg-cream/10"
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
                      <span className="font-body text-[10px] opacity-70">{nextInChapter.title}</span>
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
                    onClick={() => {
                      clearFeedbackTimer();
                      if (flashTimerRef.current !== null) window.clearTimeout(flashTimerRef.current);
                      if (winTimerRef.current !== null) window.clearTimeout(winTimerRef.current);
                      if (shakeTimerRef.current !== null) window.clearTimeout(shakeTimerRef.current);
                      setOverlay(false);
                      setSolved(new Set());
                      setRevealed(new Set(starterKeys));
                      setHintKeys(new Set());
                      setSelectedSlots([]);
                      setFeedback("idle");
                      setFeedbackLabel(null);
                      setFlashWordId(null);
                      setShake(false);
                      setMistakes(0);
                      setHintsUsed(0);
                      setCompleted(false);
                      finishedRef.current = false;
                      setTray(createTray(level.letters));
                      setBubble(chapter.character.lines[0]);
                      setSelectedId(layout.placed[0]?.id ?? 0);
                    }}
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
                <p className="mt-3 text-center font-body text-[9px] text-ink-soft/60">
                  هر واژهٔ تازه، یک پنجره به فرهنگ ایران باز می‌کند
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
