import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { HelpModal, SiteFooter, SiteHeader, Toast } from "./Layout";
import { HomeScreen } from "./HomeScreen";
import { ChapterScreen } from "./ChapterScreen";
import { GameScreen } from "./GameScreen";
import { chapters, getChapter, totalLevels } from "./levels";
import {
  CHAPTER_UNLOCK_COST,
  chapterProgress,
  loadProgress,
  saveProgress,
  type Progress,
} from "./storage";
import { audio } from "./audio";

type Route =
  | { name: "home" }
  | { name: "chapters"; chapterId: number }
  | { name: "game"; levelId: string };

function findResume(progress: Progress) {
  for (const chapter of chapters) {
    if (!progress.unlockedChapters.includes(chapter.id)) continue;
    for (const level of chapter.levels) {
      if (!progress.completed[level.id]) {
        return { levelId: level.id, chapterId: chapter.id, levelIndex: level.index - 1, chapterTitle: chapter.title, levelTitle: level.title };
      }
    }
  }
  const lastChapter = chapters[Math.max(0, progress.unlockedChapters.length - 1)];
  const lastLevel = lastChapter.levels[lastChapter.levels.length - 1];
  return {
    levelId: lastLevel.id,
    chapterId: lastChapter.id,
    levelIndex: lastLevel.index - 1,
    chapterTitle: lastChapter.title,
    levelTitle: lastLevel.title,
  };
}

export default function App() {
  const [progress, setProgress] = useState<Progress>(() => loadProgress());
  const [route, setRoute] = useState<Route>({ name: "home" });
  const [helpOpen, setHelpOpen] = useState(false);
  const [toast, setToast] = useState<{ message: string; tone: "teal" | "gold" | "rose" } | null>(null);
  const toastTimer = useRef<number | null>(null);
  const musicArmed = useRef(false);

  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  useEffect(() => {
    audio.soundOn = progress.sound;
    audio.musicOn = progress.music;
    if (!progress.music) {
      audio.stopMusic();
      return;
    }
    if (musicArmed.current) return;
    musicArmed.current = true;
    const arm = () => {
      if (audio.musicOn) audio.startMusic();
      window.removeEventListener("pointerdown", arm);
    };
    window.addEventListener("pointerdown", arm, { once: true });
    return () => window.removeEventListener("pointerdown", arm);
  }, [progress.music]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [route]);

  const notify = useCallback((message: string, tone: "teal" | "gold" | "rose" = "teal") => {
    setToast({ message, tone });
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  const goHome = () => setRoute({ name: "home" });
  const goChapters = () => setRoute({ name: "chapters", chapterId: chapters[0].id });
  const resume = useMemo(() => findResume(progress), [progress]);

  const openChapter = (chapterId: number) => {
    audio.ping("click");
    setRoute({ name: "chapters", chapterId });
  };

  const playLevel = (levelId: string) => {
    const level = levelId.split("-");
    const chapterId = Number(level[0]);
    if (!progress.unlockedChapters.includes(chapterId)) {
      notify("این فصل هنوز قفل است");
      return;
    }
    setProgress((previous) => ({ ...previous, lastLevelId: levelId }));
    audio.ping("click");
    setRoute({ name: "game", levelId });
  };

  const addCoins = (amount: number) => {
    setProgress((previous) => ({ ...previous, coins: Math.max(0, previous.coins + amount) }));
  };

  const spendCoins = (amount: number) => {
    setProgress((previous) => ({ ...previous, coins: Math.max(0, previous.coins - amount) }));
  };

  const finishLevel = (levelId: string, stars: number, bonus: number) => {
    setProgress((previous) => {
      const existing = previous.completed[levelId];
      const bestStars = Math.max(existing?.stars ?? 0, stars);
      return {
        ...previous,
        coins: previous.coins + bonus,
        lastLevelId: levelId,
        completed: {
          ...previous.completed,
          [levelId]: { stars: bestStars, completedAt: Date.now() },
        },
      };
    });
  };

  const claimChapter = (chapterId: number) => {
    const chapter = getChapter(chapterId);
    const stats = chapterProgress(progress, chapter.levels.length, chapterId);
    if (stats.done < stats.total) {
      notify("برای دریافت جایزه، همهٔ مرحله‌های فصل را کامل کن", "rose");
      return;
    }
    if (progress.claimedChapters.includes(chapterId)) {
      notify("جایزهٔ این فصل را پیش‌تر گرفته‌ای", "gold");
      return;
    }
    setProgress((previous) => ({
      ...previous,
      coins: previous.coins + chapter.reward,
      claimedChapters: [...previous.claimedChapters, chapterId],
    }));
    audio.ping("unlock");
    notify(`بارک‌الله! ${chapter.reward.toLocaleString("fa-IR")} سکه جایزهٔ «${chapter.title}» گرفتی`, "gold");
  };

  const unlockChapter = (chapterId: number) => {
    if (progress.unlockedChapters.includes(chapterId)) {
      notify("این فصل از قبل باز است", "gold");
      return;
    }
    const cost = CHAPTER_UNLOCK_COST[chapterId] ?? 300;
    if (progress.coins < cost) {
      notify("سکهٔ کافی برای بازکردن این فصل نداری", "rose");
      return;
    }
    const chapter = getChapter(chapterId);
    setProgress((previous) => ({
      ...previous,
      coins: previous.coins - cost,
      unlockedChapters: [...new Set([...previous.unlockedChapters, chapterId])],
    }));
    audio.ping("unlock");
    notify(`فصل «${chapter.title}» باز شد؛ خوش آمدی!`, "gold");
  };

  const toggleSound = () => {
    const next = !progress.sound;
    setProgress((previous) => ({ ...previous, sound: next }));
    audio.setSound(next);
  };

  const toggleMusic = () => {
    const next = !progress.music;
    setProgress((previous) => ({ ...previous, music: next }));
    audio.setMusic(next);
    if (next) notify("موسیقی سنتی روشن شد", "gold");
  };

  const nextLevel = (levelId: string) => {
    const [chapterId] = levelId.split("-").map(Number);
    if (!progress.unlockedChapters.includes(chapterId)) {
      notify("این فصل هنوز قفل است");
      return;
    }
    setRoute({ name: "game", levelId });
  };

  const header = (
    <SiteHeader
      coins={progress.coins}
      sound={progress.sound}
      music={progress.music}
      onToggleSound={toggleSound}
      onToggleMusic={toggleMusic}
      onNavigate={(target) => (target === "home" ? goHome() : goChapters())}
      onHelp={() => setHelpOpen(true)}
    />
  );

  return (
    <div className="pattern-paper min-h-screen">
      {route.name !== "game" && header}

      {route.name === "home" && (
        <div key="home" className="animate-fade-up">
          <HomeScreen
            progress={progress}
            resume={resume}
            onResume={() => playLevel(resume.levelId)}
            onChapters={goChapters}
            onOpenChapter={openChapter}
            onHelp={() => setHelpOpen(true)}
          />
          <SiteFooter onHelp={() => setHelpOpen(true)} />
        </div>
      )}

      {route.name === "chapters" && (
        <div key={`chapters-${route.chapterId}`} className="animate-fade-up pb-6 pt-2">
          <ChapterScreen
            progress={progress}
            chapterId={route.chapterId}
            onSelectChapter={openChapter}
            onPlay={playLevel}
            onUnlockChapter={unlockChapter}
            onClaimReward={claimChapter}
            onHome={goHome}
          />
        </div>
      )}

      {route.name === "game" && (
        <GameScreen
          key={route.levelId}
          levelId={route.levelId}
          progress={progress}
          onExit={(target) => (target === "home" ? goHome() : setRoute({ name: "chapters", chapterId: Number(route.levelId.split("-")[0]) }))}
          onWordFound={addCoins}
          onFinishLevel={finishLevel}
          onSpendCoins={spendCoins}
          onNextLevel={nextLevel}
          onClaimChapter={claimChapter}
          onUnlockChapter={unlockChapter}
          notify={notify}
          sound={progress.sound}
          music={progress.music}
          onToggleSound={toggleSound}
          onToggleMusic={toggleMusic}
        />
      )}

      <HelpModal open={helpOpen} onClose={() => setHelpOpen(false)} />
      {toast && <Toast message={toast.message} tone={toast.tone} />}

      {route.name !== "game" && (
        <div className="pointer-events-none fixed bottom-3 left-1/2 z-20 -translate-x-1/2 rounded-full border border-gold/30 bg-[#053039]/90 px-4 py-1.5 font-body text-[9px] text-cream/60 shadow-lg backdrop-blur sm:hidden">
          {Object.keys(progress.completed).length} از {totalLevels} مرحله · {progress.coins.toLocaleString("fa-IR")} سکه
        </div>
      )}
    </div>
  );
}
