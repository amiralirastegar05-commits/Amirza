import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { buildCrossword, cellKey, pickStarterKeys, type PlacedWord } from "./crossword";
import { chapters, getChapter, getLevel } from "./levels";
import type { Progress } from "./storage";
import { audio } from "./audio";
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

interface GameScreenProps {
  levelId: string;
  progress: Progress;
  onExit: (target: "home" | "chapters") => void;
  onWordFound: (coins: number) => void;
  onFinishLevel: (levelId: string, stars: number, bonus: number) => void;
  onSpendCoins: (amount: number) => void;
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
  const [entry, setEntry] = useState<(string | null)[]>([]);
  const [revealed, setRevealed] = useState<Set<string>>(() => new Set(starterKeys));
  const [hintKeys, setHintKeys] = useState<Set<string>>(() => new Set());
  const [tray, setTray] = useState<string[]>(() => shuffle(level.letters));
  const [mistakes, setMistakes] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [shake, setShake] = useState(false);
  const [bubble, setBubble] = useState(chapter.character.lines[0]);
  const [completed, setCompleted] = useState(false);
  const [overlay, setOverlay] = useState(false);
  const [stars, setStars] = useState(3);
  const [pulseKey, setPulseKey] = useState(0);
  const finishedRef = useRef(false);
  const attemptRef = useRef("");
  const lineIndex = useRef(0);

  const selectedWord: PlacedWord | undefined =
    layout.placed.find((word) => word.id === selectedId) ?? layout.placed[0];

  const buildEntry = useCallback(
    (word: PlacedWord | undefined) => {
      if (!word) return [];
      return word.cells.map((cell) => (revealed.has(cellKey(cell.row, cell.col)) ? cell.letter : null));
    },
    [revealed]
  );

  useEffect(() => {
    if (!selectedWord) {
      setEntry([]);
      return;
    }
    setEntry(buildEntry(selectedWord));
    attemptRef.current = "";
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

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

  const trayUsed = useMemo(() => {
    if (!selectedWord) return [] as string[];
    return entry.filter((letter, index): letter is string => {
      if (!letter) return false;
      const cell = selectedWord.cells[index];
      if (!cell) return true;
      return !revealed.has(cellKey(cell.row, cell.col));
    });
  }, [entry, selectedWord, revealed]);

  const letterAvailable = (letter: string) => {
    const inTray = level.letters.filter((item) => item === letter).length;
    const used = trayUsed.filter((item) => item === letter).length;
    return used < inTray;
  };

  const addLetter = (letter: string) => {
    if (!selectedWord || solved.has(selectedWord.id)) return;
    if (!letterAvailable(letter)) {
      notify(`حرف «${letter}» در سینی تمام شده است`);
      setShake(true);
      window.setTimeout(() => setShake(false), 400);
      return;
    }
    setEntry((previous) => {
      const emptyIndex = previous.findIndex((value) => !value);
      if (emptyIndex === -1) return previous;
      const next = [...previous];
      next[emptyIndex] = letter;
      return next;
    });
    setPulseKey((value) => value + 1);
    audio.ping("place");
  };

  const removeLastLetter = () => {
    if (!selectedWord) return;
    const indexes = selectedWord.cells
      .map((cell, index) => ({ index, key: cellKey(cell.row, cell.col) }))
      .filter(({ key }) => !revealed.has(key))
      .map(({ index }) => index);
    const next = [...entry];
    for (let cursor = indexes.length - 1; cursor >= 0; cursor -= 1) {
      const index = indexes[cursor];
      if (next[index]) {
        next[index] = null;
        setEntry(next);
        audio.ping("click");
        return;
      }
    }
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
      window.setTimeout(() => setOverlay(true), 700);
    },
    [level.id, onFinishLevel]
  );

  const checkAttempt = useCallback(() => {
    if (!selectedWord || solved.has(selectedWord.id)) return;
    if (entry.some((letter) => !letter)) return;
    const attempt = normalize(entry.join(""));
    if (attempt === attemptRef.current) return;
    attemptRef.current = attempt;

    if (attempt === normalize(selectedWord.word)) {
      const nextSolved = new Set(solved);
      nextSolved.add(selectedWord.id);
      setSolved(nextSolved);
      const nextRevealed = new Set(revealed);
      selectedWord.cells.forEach((cell) => nextRevealed.add(cellKey(cell.row, cell.col)));
      setRevealed(nextRevealed);
      onWordFound(25);
      setBubble(`آفرین! «${selectedWord.word}» به دفتر واژه‌هایت اضافه شد.`);
      audio.ping("success");
      if (nextSolved.size === layout.placed.length) {
        finishLevel(mistakes, hintsUsed);
      } else {
        const remaining = layout.placed.find((word) => !nextSolved.has(word.id));
        window.setTimeout(() => {
          if (remaining) setSelectedId(remaining.id);
        }, 650);
      }
    } else {
      const nextMistakes = mistakes + 1;
      setMistakes(nextMistakes);
      setShake(true);
      audio.ping("error");
      setBubble("این چینش با واژه‌های این مرحله جور نیست. یک بار دیگر، با حوصله!");
      window.setTimeout(() => {
        setShake(false);
        setEntry((previous) =>
          selectedWord.cells.map((cell, index) =>
            revealed.has(cellKey(cell.row, cell.col)) ? previous[index] : null
          )
        );
        attemptRef.current = "";
      }, 620);
    }
  }, [entry, finishLevel, hintsUsed, layout.placed, mistakes, onWordFound, revealed, selectedWord, solved]);

  useEffect(() => {
    if (!selectedWord || solved.has(selectedWord.id)) return;
    if (!entry.length || entry.some((letter) => !letter)) return;
    if (entry.join("") === attemptRef.current) return;
    const timer = window.setTimeout(() => checkAttempt(), 240);
    return () => window.clearTimeout(timer);
  }, [entry, selectedWord, solved, checkAttempt]);

  const useHint = () => {
    if (!selectedWord) return;
    if (progress.coins < HINT_COST) {
      notify("برای چراغ راهنما ۵۰ سکه لازم داری");
      return;
    }
    const empties = selectedWord.cells
      .map((cell, index) => ({ index, key: cellKey(cell.row, cell.col) }))
      .filter(({ key, index }) => !revealed.has(key) && !entry[index]);
    if (empties.length === 0) {
      notify("در این واژه جای پنهانی نمانده؛ حرف‌ها را بچین");
      return;
    }
    const pick = empties[Math.floor(Math.random() * empties.length)];
    const nextRevealed = new Set(revealed);
    nextRevealed.add(pick.key);
    setRevealed(nextRevealed);
    setHintKeys((previous) => new Set(previous).add(pick.key));
    setEntry((previous) => previous.map((letter, index) => (index === pick.index ? selectedWord.word[index] : letter)));
    setHintsUsed((value) => value + 1);
    setBubble(chapter.character.hintLine);
    onSpendCoins(HINT_COST);
    audio.ping("unlock");
  };

  const buildEntryFrom = (word: PlacedWord, revealedSet: Set<string>) =>
    word.cells.map((cell) => (revealedSet.has(cellKey(cell.row, cell.col)) ? cell.letter : null));

  const resetEntry = () => {
    if (!selectedWord) return;
    setEntry(buildEntryFrom(selectedWord, revealed));
    attemptRef.current = "";
    audio.ping("click");
  };

  const shuffleTray = () => {
    setTray(shuffle(tray));
    resetEntry();
    audio.ping("click");
  };

  // Physical keyboard support (Persian layout letters are typed directly).
  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (overlay) return;
      if (event.key === "Backspace") {
        event.preventDefault();
        removeLastLetter();
        return;
      }
      if (event.key === "Enter") {
        event.preventDefault();
        checkAttempt();
        return;
      }
      if (event.key.length === 1 && /[\u0600-\u06FF]/.test(event.key)) {
        event.preventDefault();
        addLetter(normalize(event.key));
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  });

  const nextInChapter = chapter.levels[level.index] ?? null;
  const nextChapter = chapters.find((item) => item.id === chapter.id + 1) ?? null;
  const chapterDone = Object.keys(progress.completed).filter((id) => id.startsWith(`${chapter.id}-`)).length >= chapter.levels.length;
  const claimed = progress.claimedChapters.includes(chapter.id);

  const solvedCount = solved.size;
  const total = layout.placed.length;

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
              <CoinChip amount={progress.coins} className="scale-90" />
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
                onClick={useHint}
                className="flex items-center gap-1.5 rounded-full border border-gold/45 bg-gold/12 px-2.5 py-1.5 font-body text-[10px] font-bold text-gold-light transition hover:bg-gold/20"
                title="چراغ راهنما"
              >
                <LanternIcon className="h-3.5 w-3.5" />
                <span className="hidden xs:inline">راهنما</span>
                <span className="flex items-center gap-0.5 text-[9px] text-gold-light/80">
                  ۵۰ <CoinIcon className="h-3 w-3" />
                </span>
              </button>
              <button
                onClick={onToggleSound}
                aria-label="صدا"
                className={cn("grid h-8 w-8 place-items-center rounded-full border transition", sound ? "border-gold-light/25 bg-cream/10 text-gold-light" : "border-cream/15 text-cream/40")}
              >
                <SoundIcon muted={!sound} className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={onToggleMusic}
                aria-label="موسیقی"
                className={cn("grid h-8 w-8 place-items-center rounded-full border transition", music ? "border-gold-light/25 bg-gold/20 text-gold-light" : "border-cream/15 text-cream/40")}
              >
                <MusicIcon className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>

        <div className="mt-3 grid gap-3 lg:grid-cols-[1.58fr_1fr]">
          {/* Board + tray */}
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

                <div className={cn("wood-panel relative overflow-hidden rounded-xl border border-[#3c2110]/60 p-2 sm:p-3.5", shake && "animate-shake")}>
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
                                hinted && "ring-1 ring-gold-deep/60"
                              )}
                            >
                              {showLetter ? (
                                <span className={cn("font-display animate-pop", isRevealed && !inSolved && "cell-hint")}>
                                  {cell.letter}
                                </span>
                              ) : (
                                <span className={cn("h-1.5 w-1.5 rounded-full", inSelected ? "bg-[#8a5a17]/60" : "bg-[#b49a70]/40")} />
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

            {/* Letter tray */}
            <div className="relative rounded-[24px] border border-gold/40 bg-[#053039]/70 p-2 sm:p-3">
              <div className="mb-2 flex items-center justify-between px-1">
                <div className="flex items-center gap-1.5 font-body text-[10px] font-bold text-cream/80">
                  <TeaIcon className="h-3.5 w-3.5 text-gold-light" />
                  سینی حروف
                  <span className="rounded-full bg-cream/10 px-1.5 text-[8px] text-cream/50">حرف‌ها را بچین</span>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    onClick={removeLastLetter}
                    className="flex items-center gap-1 font-body text-[9px] font-bold text-cream/60 transition hover:text-gold-light"
                  >
                    <BackspaceIcon className="h-3.5 w-3.5" /> پاک کن
                  </button>
                  <button
                    onClick={resetEntry}
                    className="font-body text-[9px] font-bold text-cream/45 transition hover:text-gold-light"
                  >
                    از نو
                  </button>
                </div>
              </div>

              <div className="flex items-stretch gap-2">
                <button
                  onClick={shuffleTray}
                  className="flex w-[58px] shrink-0 flex-col items-center justify-center gap-1 rounded-2xl border border-gold-light/20 bg-gradient-to-b from-[#1a858c] to-[#0b5b63] px-1 py-2 text-cream shadow-[inset_0_1px_0_rgba(255,255,255,.25),0_6px_12px_-6px_rgba(0,0,0,.7)] transition hover:brightness-110 active:translate-y-0.5"
                >
                  <span className="grid h-8 w-8 place-items-center rounded-full border border-gold-light/30 bg-[#0a5058]">
                    <ShuffleIcon className="h-4 w-4" />
                  </span>
                  <span className="font-body text-[9px] font-bold">بچرخون</span>
                </button>

                <div className="copper-tray relative flex min-h-[104px] flex-1 flex-wrap content-center items-center justify-center gap-1.5 rounded-[999px] border-2 px-3 py-3 sm:gap-2.5 sm:px-6">
                  {tray.map((letter, index) => {
                    const available = letterAvailable(letter);
                    return (
                      <button
                        key={`${letter}-${index}`}
                        onClick={() => addLetter(letter)}
                        disabled={!available}
                        className={cn(
                          "tile grid h-11 w-11 shrink-0 place-items-center rounded-full font-display text-xl sm:h-12 sm:w-12 sm:text-2xl",
                          !available && "opacity-35 saturate-50"
                        )}
                        aria-label={`حرف ${letter}`}
                      >
                        {letter}
                      </button>
                    );
                  })}
                </div>

                <button
                  onClick={useHint}
                  className="flex w-[58px] shrink-0 flex-col items-center justify-center gap-1 rounded-2xl border border-[#8e611b]/70 bg-gradient-to-b from-[#f7dfa7] to-[#d9a84e] px-1 py-2 text-[#402709] shadow-[inset_0_1px_0_rgba(255,255,255,.7),0_6px_0_#8e611b,0_10px_18px_-8px_rgba(0,0,0,.6)] transition hover:brightness-105 active:translate-y-0.5 active:shadow-[inset_0_1px_0_rgba(255,255,255,.6),0_2px_0_#8e611b]"
                >
                  <span className="grid h-8 w-8 place-items-center rounded-full border border-[#a9761f]/40 bg-[#fff4d6]/60">
                    <LanternIcon className="h-4 w-4" />
                  </span>
                  <span className="font-body text-[9px] font-extrabold">راهنما</span>
                  <span className="flex items-center gap-0.5 font-body text-[9px] font-bold">
                    ۵۰ <CoinIcon className="h-2.5 w-2.5" />
                  </span>
                </button>
              </div>

              {/* Current word strip */}
              <div className="mt-3">
                {selectedWord ? (
                  <div className="mx-auto w-fit max-w-full">
                    <div className="mb-1.5 flex items-center justify-center gap-2 font-body text-[9px] text-cream/55">
                      <span className="tracking-widest">واژهٔ انتخابی</span>
                      <span className="h-2.5 w-px bg-cream/20" />
                      <span>{fa(selectedWord.word.length)} حرفی</span>
                      <span className="h-2.5 w-px bg-cream/20" />
                      <span>{selectedWord.dir === "across" ? "افقی" : "عمودی"}</span>
                    </div>
                    <div key={pulseKey} className="flex flex-wrap justify-center gap-1.5 rounded-xl border border-gold/30 bg-[#fff8e8] p-1.5 shadow-[inset_0_1px_0_#fff,0_10px_18px_-14px_rgba(0,0,0,.8)] sm:gap-2 sm:p-2">
                      {selectedWord.cells.map((cell, index) => {
                        const isPrefilled = revealed.has(cellKey(cell.row, cell.col));
                        const letter = entry[index];
                        return (
                          <div
                            key={`${cell.row}-${cell.col}`}
                            data-cell={index}
                            className={cn(
                              "grid h-9 w-8 place-items-center rounded-md border font-display text-lg sm:h-10 sm:w-9",
                              letter
                                ? isPrefilled
                                  ? "border-gold-deep/40 bg-gold/20 text-gold-deep"
                                  : "border-[#c9a35e] bg-white text-teal-deep animate-pop"
                                : "border-dashed border-[#bd9c68] bg-[#f4e7cf]/60 text-transparent"
                            )}
                          >
                            {letter ?? "ـ"}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <p className="text-center font-body text-[10px] text-cream/50">یک واژه از جدول را انتخاب کن</p>
                )}
                <div className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 font-body text-[9px] text-cream/40">
                  <span className="flex items-center gap-1"><KeyIcon className="h-3 w-3" /> با صفحه‌کلید هم می‌توانی تایپ کنی</span>
                  <span className="flex items-center gap-1"><CheckIcon className="h-3 w-3" /> کامل که شد، خودش بررسی می‌شود</span>
                </div>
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
                          ? "border-gold/25 bg-gold/10"
                          : active
                            ? "border-gold-light/60 bg-[#0b5b63] shadow-[inset_0_1px_0_rgba(255,255,255,.1)]"
                            : "border-cream/10 bg-[#042e34]/50 hover:border-gold/40 hover:bg-[#0a5058]"
                      )}
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          className={cn(
                            "grid h-6 w-6 shrink-0 place-items-center rounded-full text-[9px] font-bold",
                            done ? "bg-gold text-[#3a230e]" : active ? "bg-gold-light/20 text-gold-light" : "bg-cream/10 text-cream/50"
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
                                <span key={index} className="inline-block w-2.5">•</span>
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
                          {active ? "در حال چیدن" : "انتخاب"}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
              <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-cream/10 pt-2 font-body text-[9px] text-cream/40">
                <span className="flex items-center gap-1"><CheckIcon className="h-3 w-3 text-gold-light/70" /> {fa(solvedCount)} پیدا شد</span>
                <span className="flex items-center gap-1"><StarIcon filled className="h-3 w-3 text-gold-light/70" /> ۳ ستاره در انتظار</span>
                <span className="flex items-center gap-1"><CoinIcon className="h-3 w-3 text-gold-light/70" /> هر واژه ۲۵ سکه</span>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-center gap-2">
          <button onClick={() => onExit("home")} className="flex items-center gap-1.5 rounded-full border border-cream/15 px-3 py-1.5 font-body text-[9px] text-cream/50 transition hover:bg-cream/10">
            <HomeIcon className="h-3 w-3" /> خانه
          </button>
          <button onClick={() => onExit("chapters")} className="flex items-center gap-1.5 rounded-full border border-cream/15 px-3 py-1.5 font-body text-[9px] text-cream/50 transition hover:bg-cream/10">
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
                  <div className="mt-2 font-body text-[10px] font-bold tracking-[0.2em] text-gold-light/80">مرحلهٔ {fa(level.index)} کامل شد</div>
                  <h2 className="font-display text-3xl text-cream sm:text-4xl">{level.title}</h2>
                  <p className="mx-auto mt-1 max-w-sm font-body text-[11px] leading-6 text-cream/70">
                    {chapter.character.winLine} {stars === 3 ? "بی‌کمک و دقیق؛ درست مثل یک استاد!" : "با کمی تمرین، ستارهٔ بعدی هم مال توست."}
                  </p>
                  <div className="mx-auto mt-4 flex w-fit items-center gap-2 rounded-full border border-gold-light/25 bg-[#042e34]/70 px-4 py-2">
                    {[0, 1, 2].map((index) => (
                      <StarIcon
                        key={index}
                        filled={index < stars}
                        className={cn("h-8 w-8 transition", index < stars ? "animate-pop text-gold-light drop-shadow" : "text-cream/20")}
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
                        <button onClick={() => onClaimChapter(chapter.id)} className="btn-gold shrink-0 rounded-xl px-4 py-2.5 font-body text-[11px] font-extrabold">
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
                    <button onClick={() => onNextLevel(nextInChapter.id)} className="btn-gold flex flex-1 items-center justify-center gap-2 rounded-xl py-3">
                      <PlayIcon className="h-4 w-4" />
                      <span className="font-body text-sm font-extrabold">مرحلهٔ بعد</span>
                      <span className="font-body text-[10px] opacity-70">{nextInChapter.title}</span>
                    </button>
                  ) : (
                    <button onClick={() => onExit("chapters")} className="btn-gold flex flex-1 items-center justify-center gap-2 rounded-xl py-3 font-body text-sm font-extrabold">
                      <MapIcon className="h-4 w-4" /> بازگشت به نقشهٔ فصل‌ها
                    </button>
                  )}
                  <button
                    onClick={() => {
                      setOverlay(false);
                      setSolved(new Set());
                      setRevealed(new Set(starterKeys));
                      setHintKeys(new Set());
                      setEntry([]);
                      setMistakes(0);
                      setHintsUsed(0);
                      setCompleted(false);
                      finishedRef.current = false;
                      attemptRef.current = "";
                      setTray(shuffle(level.letters));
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
                {!completed && <span className="hidden">{completed}</span>}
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
