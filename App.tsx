import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { HelpModal, SiteFooter, SiteHeader, Toast } from "./Layout";
import { HomeScreen } from "./HomeScreen";
import { ChapterScreen } from "./ChapterScreen";
import { GameScreen } from "./GameScreen";
import { ShopModal } from "./ShopModal";
import { chapters, getChapter, totalLevels } from "./levels";
import {
  DAILY_GIFT_COINS,
  DAILY_GIFT_HINTS,
  starChests,
  type ShopItem,
  type StarChest,
  type TrayThemeItem,
} from "./shop";
import {
  CHAPTER_UNLOCK_COST,
  chapterProgress,
  loadProgress,
  saveProgress,
  todayKey,
  totalStars,
  type Progress,
} from "./storage";
import { audio } from "./audio";

type Route =
  | { name: "home" }
  | { name: "chapters"; chapterId: number }
  | { name: "game"; levelId: string };

type ShopTab = "items" | "themes" | "gifts";

function findResume(progress: Progress) {
  for (const chapter of chapters) {
    if (!progress.unlockedChapters.includes(chapter.id)) continue;
    for (const level of chapter.levels) {
      if (!progress.completed[level.id]) {
        return {
          levelId: level.id,
          chapterId: chapter.id,
          levelIndex: level.index - 1,
          chapterTitle: chapter.title,
          levelTitle: level.title,
        };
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
  const [shopOpen, setShopOpen] = useState(false);
  const [shopTab, setShopTab] = useState<ShopTab>("items");
  const [toast, setToast] = useState<{ message: string; tone: "teal" | "gold" | "rose" } | null>(null);
  const toastTimer = useRef<number | null>(null);
  const musicArmed = useRef(false);

  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  useEffect(() => {
    audio.soundOn = progress.sound;
    audio.musicOn = progress.music;
    audio.setSoundVolume(progress.soundVolume);
    audio.setMusicVolume(progress.musicVolume);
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
  }, [progress.music, progress.musicVolume, progress.sound, progress.soundVolume]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [route]);

  const notify = useCallback((message: string, tone: "teal" | "gold" | "rose" = "teal") => {
    setToast({ message, tone });
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  const openShop = useCallback((tab: ShopTab = "items") => {
    setShopTab(tab);
    setShopOpen(true);
    audio.ping("click");
  }, []);

  const goHome = () => setRoute({ name: "home" });
  const goChapters = () => setRoute({ name: "chapters", chapterId: chapters[0].id });
  const resume = useMemo(() => findResume(progress), [progress]);

  const shopBadge = useMemo(() => {
    const stars = totalStars(progress);
    const dailyReady = progress.lastDailyClaim !== todayKey() ? 1 : 0;
    const chestReady = starChests.filter(
      (chest) => stars >= chest.starsRequired && !progress.claimedChests.includes(chest.id)
    ).length;
    return dailyReady + chestReady;
  }, [progress]);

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

  const consumeItem = (key: "hints" | "revealWords" | "firstLetters") => {
    setProgress((previous) => ({
      ...previous,
      inventory: {
        ...previous.inventory,
        [key]: Math.max(0, previous.inventory[key] - 1),
      },
    }));
  };

  const buyItem = (item: ShopItem) => {
    if ((progress.coins ?? 0) < item.price) {
      notify("سکهٔ کافی نداری؛ به صندوقچهٔ جوایز سر بزن!", "rose");
      return;
    }
    setProgress((previous) => {
      const currentCoins = Number.isFinite(previous.coins) ? Math.max(0, Math.floor(previous.coins)) : 0;
      if (currentCoins < item.price) return previous;
      const inv = previous.inventory ?? { hints: 0, revealWords: 0, firstLetters: 0 };
      return {
        ...previous,
        coins: currentCoins - item.price,
        inventory: {
          hints: (inv.hints ?? 0) + (item.grant.hints ?? 0),
          revealWords: (inv.revealWords ?? 0) + (item.grant.revealWords ?? 0),
          firstLetters: (inv.firstLetters ?? 0) + (item.grant.firstLetters ?? 0),
        },
      };
    });
    audio.ping("unlock");
    notify(`«${item.title}» به کوله‌بارت اضافه شد!`, "gold");
  };

  const buyOrEquipTheme = (theme: TrayThemeItem) => {
    const currentOwned: Progress["ownedThemes"] = Array.isArray(progress.ownedThemes)
      ? progress.ownedThemes
      : ["copper"];
    if (currentOwned.includes(theme.id)) {
      if (progress.activeTheme === theme.id) return;
      setProgress((previous) => ({ ...previous, activeTheme: theme.id }));
      audio.ping("click");
      notify(`پوستهٔ «${theme.title}» فعال شد`, "teal");
      return;
    }
    if ((progress.coins ?? 0) < theme.price) {
      notify("برای این پوسته سکهٔ کافی نداری", "rose");
      return;
    }
    setProgress((previous) => {
      const owned: Progress["ownedThemes"] = Array.isArray(previous.ownedThemes)
        ? previous.ownedThemes
        : ["copper"];
      const currentCoins = Number.isFinite(previous.coins) ? Math.max(0, Math.floor(previous.coins)) : 0;
      if (owned.includes(theme.id) || currentCoins < theme.price) return previous;
      return {
        ...previous,
        coins: currentCoins - theme.price,
        ownedThemes: [...new Set<Progress["activeTheme"]>([...owned, theme.id])],
        activeTheme: theme.id,
      };
    });
    audio.ping("unlock");
    notify(`پوستهٔ «${theme.title}» خریداری و فعال شد!`, "gold");
  };

  const claimDaily = () => {
    const key = todayKey();
    if (progress.lastDailyClaim === key) {
      notify("هدیهٔ امروز را قبلاً گرفته‌ای", "gold");
      return;
    }
    setProgress((previous) => {
      if (previous.lastDailyClaim === key) return previous;
      const currentCoins = Number.isFinite(previous.coins) ? Math.max(0, Math.floor(previous.coins)) : 0;
      const inv = previous.inventory ?? { hints: 0, revealWords: 0, firstLetters: 0 };
      return {
        ...previous,
        coins: currentCoins + DAILY_GIFT_COINS,
        lastDailyClaim: key,
        inventory: {
          ...inv,
          hints: (inv.hints ?? 0) + DAILY_GIFT_HINTS,
        },
      };
    });
    audio.ping("win");
    notify(`هدیهٔ روزانه: +${DAILY_GIFT_COINS.toLocaleString("fa-IR")} سکه و ${DAILY_GIFT_HINTS.toLocaleString("fa-IR")} چراغ راهنما!`, "gold");
  };

  const claimChest = (chest: StarChest) => {
    const stars = totalStars(progress);
    if (stars < chest.starsRequired) {
      notify("هنوز ستارهٔ کافی برای این صندوقچه نداری", "rose");
      return;
    }
    const currentClaimed = Array.isArray(progress.claimedChests) ? progress.claimedChests : [];
    if (currentClaimed.includes(chest.id)) return;
    setProgress((previous) => {
      const claimed = Array.isArray(previous.claimedChests) ? previous.claimedChests : [];
      if (claimed.includes(chest.id) || totalStars(previous) < chest.starsRequired) return previous;
      const currentCoins = Number.isFinite(previous.coins) ? Math.max(0, Math.floor(previous.coins)) : 0;
      const inv = previous.inventory ?? { hints: 0, revealWords: 0, firstLetters: 0 };
      return {
        ...previous,
        coins: currentCoins + chest.coins,
        claimedChests: [...claimed, chest.id],
        inventory: {
          hints: (inv.hints ?? 0) + chest.hints,
          revealWords: (inv.revealWords ?? 0) + chest.revealWords,
          firstLetters: inv.firstLetters ?? 0,
        },
      };
    });
    audio.ping("win");
    notify(`«${chest.title}» باز شد: +${chest.coins.toLocaleString("fa-IR")} سکه!`, "gold");
  };

  const finishLevel = (levelId: string, stars: number, bonus: number) => {
    setProgress((previous) => {
      const existing = previous.completed[levelId];
      const bestStars = Math.max(existing?.stars ?? 0, stars);
      const nextCompleted = {
        ...previous.completed,
        [levelId]: { stars: bestStars, completedAt: Date.now() },
      };
      // Auto-unlock the next chapter for free as soon as all levels of the current chapter are completed!
      const chapterId = Number(levelId.split("-")[0]);
      const ch = getChapter(chapterId);
      const allDone = ch.levels.every((lvl) => Boolean(nextCompleted[lvl.id]));
      const nextChapter = chapters.find((item) => item.id === chapterId + 1);
      const nextUnlocked =
        allDone && nextChapter && !previous.unlockedChapters.includes(nextChapter.id)
          ? [...previous.unlockedChapters, nextChapter.id]
          : previous.unlockedChapters;
      return {
        ...previous,
        coins: previous.coins + bonus,
        lastLevelId: levelId,
        completed: nextCompleted,
        unlockedChapters: nextUnlocked,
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

  const changeSoundVolume = (value: number) => {
    const clamped = Math.max(0, Math.min(1, value));
    setProgress((previous) => ({ ...previous, soundVolume: clamped, sound: clamped > 0 }));
    audio.setSoundVolume(clamped);
    audio.soundOn = clamped > 0;
  };

  const changeMusicVolume = (value: number) => {
    const clamped = Math.max(0, Math.min(1, value));
    setProgress((previous) => ({ ...previous, musicVolume: clamped, music: clamped > 0 }));
    audio.setMusicVolume(clamped);
    if (clamped > 0 && !audio.musicOn) audio.setMusic(true);
    else if (clamped === 0) audio.setMusic(false);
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
      shopBadge={shopBadge}
      onToggleSound={toggleSound}
      onToggleMusic={toggleMusic}
      onNavigate={(target) => (target === "home" ? goHome() : goChapters())}
      onOpenShop={() => openShop("items")}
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
            shopBadge={shopBadge}
            onResume={() => playLevel(resume.levelId)}
            onChapters={goChapters}
            onOpenChapter={openChapter}
            onOpenShop={openShop}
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
            onOpenShop={openShop}
            onHome={goHome}
          />
        </div>
      )}

      {route.name === "game" && (
        <GameScreen
          key={route.levelId}
          levelId={route.levelId}
          progress={progress}
          onExit={(target) =>
            target === "home"
              ? goHome()
              : setRoute({ name: "chapters", chapterId: Number(route.levelId.split("-")[0]) })
          }
          onWordFound={addCoins}
          onFinishLevel={finishLevel}
          onSpendCoins={spendCoins}
          onConsumeItem={consumeItem}
          onOpenShop={openShop}
          onNextLevel={nextLevel}
          onClaimChapter={claimChapter}
          onUnlockChapter={unlockChapter}
          notify={notify}
          sound={progress.sound}
          music={progress.music}
          soundVolume={progress.soundVolume}
          musicVolume={progress.musicVolume}
          onToggleSound={toggleSound}
          onToggleMusic={toggleMusic}
          onChangeSoundVolume={changeSoundVolume}
          onChangeMusicVolume={changeMusicVolume}
        />
      )}

      <ShopModal
        key={shopOpen ? `shop-${shopTab}` : "shop-closed"}
        open={shopOpen}
        initialTab={shopTab}
        progress={progress}
        onClose={() => setShopOpen(false)}
        onBuyItem={buyItem}
        onBuyOrEquipTheme={buyOrEquipTheme}
        onClaimDaily={claimDaily}
        onClaimChest={claimChest}
      />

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
