import { useEffect, useMemo, useState } from "react";
import { chapters, getChapter } from "./levels";
import { CreatorLinks } from "./Layout";
import { getChapterVisualTheme } from "./themeStyles";
import {
  chapterProgress,
  getLevelPotentialReward,
  isChapterUnlocked,
  isLevelUnlocked,
  CHAPTER_UNLOCK_COST,
  type Progress,
} from "./storage";
import {
  ArrowIcon,
  CoinIcon,
  CornerFlourish,
  GoldDivider,
  LanternIcon,
  LockIcon,
  MapIcon,
  PlayIcon,
  SparkleIcon,
  StarIcon,
  Stars,
  TeaIcon,
} from "./Ornaments";
import { cn } from "./cn";

const fa = (value: number) => value.toLocaleString("fa-IR");
const pad = (value: number) => value.toLocaleString("fa-IR", { minimumIntegerDigits: 2, useGrouping: false });

interface ChapterScreenProps {
  progress: Progress;
  chapterId: number;
  onSelectChapter: (chapterId: number) => void;
  onPlay: (levelId: string) => void;
  onUnlockChapter: (chapterId: number) => void;
  onClaimReward: (chapterId: number) => void;
  onOpenShop: (tab?: "items" | "themes" | "gifts") => void;
  onHome: () => void;
}

export function ChapterScreen({
  progress,
  chapterId,
  onSelectChapter,
  onPlay,
  onUnlockChapter,
  onClaimReward,
  onOpenShop,
  onHome,
}: ChapterScreenProps) {
  const chapter = getChapter(chapterId);
  const visual = useMemo(() => getChapterVisualTheme(chapter.id), [chapter.id]);
  const [confirmUnlock, setConfirmUnlock] = useState(false);
  const PAGE_SIZE = 30;
  const unlocked = isChapterUnlocked(progress, chapter.id);
  const stats = chapterProgress(progress, chapter.levels.length, chapter.id);
  const complete = stats.done === stats.total;
  const claimed = progress.claimedChapters.includes(chapter.id);
  const cost = CHAPTER_UNLOCK_COST[chapter.id] ?? 0;

  const nextLevel =
    chapter.levels.find(
      (level) => isLevelUnlocked(progress, chapter.id, level.index - 1) && !progress.completed[level.id]
    ) ?? chapter.levels[chapter.levels.length - 1];

  const pageCount = Math.ceil(chapter.levels.length / PAGE_SIZE);
  const defaultPage = Math.max(0, Math.floor((nextLevel.index - 1) / PAGE_SIZE));
  const [page, setPage] = useState(defaultPage);

  useEffect(() => {
    setPage(defaultPage);
  }, [chapter.id, defaultPage]);

  const visibleLevels =
    chapter.levels.length > PAGE_SIZE ? chapter.levels.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE) : chapter.levels;

  return (
    <main className="mx-auto max-w-7xl px-4 pb-10 sm:px-8">
      {/* Chapter tabs */}
      <div className="no-scrollbar -mx-4 mb-5 flex snap-x gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
        {chapters.map((item) => {
          const itemUnlocked = isChapterUnlocked(progress, item.id);
          const itemStats = chapterProgress(progress, item.levels.length, item.id);
          return (
            <button
              key={item.id}
              onClick={() => onSelectChapter(item.id)}
              className={cn(
                "group flex min-w-[152px] snap-start items-center gap-2.5 rounded-2xl border px-3 py-2.5 text-right transition",
                item.id === chapter.id
                  ? "border-gold-deep/50 bg-[#fffaf0] shadow-[0_12px_24px_-18px_rgba(63,38,14,.6)]"
                  : "border-[#d6c2a0]/70 bg-[#faf0dc]/60 hover:border-gold-deep/40 hover:bg-[#fffaf0]"
              )}
            >
              <div
                className={cn(
                  "grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-full border-2 font-display text-sm",
                  item.id === chapter.id
                    ? "border-gold-deep/60 text-gold-deep"
                    : "border-[#c9b591] text-ink-soft/70"
                )}
              >
                {itemUnlocked ? (
                  <img src={item.image} alt="" className="h-full w-full object-cover object-top" />
                ) : (
                  <LockIcon className="h-4 w-4" />
                )}
              </div>
              <div className="min-w-0">
                <div className="font-body text-[9px] font-bold text-gold-deep/80">{item.kicker}</div>
                <div
                  className={cn(
                    "mt-0.5 truncate font-body text-xs font-extrabold",
                    item.id === chapter.id ? "text-teal-deep" : "text-ink-soft"
                  )}
                >
                  {item.title}
                </div>
                <div className="mt-0.5 flex items-center gap-1 font-body text-[9px] text-ink-soft/70">
                  {itemUnlocked ? (
                    <>
                      <StarIcon filled className="h-2.5 w-2.5 text-gold" />
                      {fa(itemStats.done)}/{fa(itemStats.total)}
                    </>
                  ) : (
                    "قفل"
                  )}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Chapter banner */}
      <section className="relative overflow-hidden rounded-[30px] border border-gold/45 bg-[#0a4f57] shadow-[0_30px_60px_-34px_rgba(8,50,55,.8)]">
        <img
          src={chapter.image}
          alt={chapter.place}
          className={cn("absolute inset-0 h-full w-full object-cover object-center", !unlocked && "saturate-[.5]")}
        />
        <div className="absolute inset-0" style={{ background: visual.backdropGradient }} />
        <div className="leaf-pattern absolute inset-0 opacity-15" />
        <CornerFlourish className="absolute right-3 top-3 z-10 h-12 w-12 text-gold-light/80" />
        <CornerFlourish className="absolute left-3 top-3 z-10 h-12 w-12 rotate-90 text-gold-light/80" />

        <div className="relative z-10 grid gap-6 p-5 sm:p-7 lg:grid-cols-[1.3fr_.7fr] lg:p-9">
          <div className="text-cream">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-gold-light/35 bg-gold/15 px-3 py-1 font-body text-[10px] font-bold text-gold-light">
                <MapIcon className="h-3 w-3" /> {chapter.kicker}
              </span>
              <span className="rounded-full border border-cream/20 bg-[#042b31]/60 px-3 py-1 font-body text-[10px] text-cream/80">
                {chapter.place}
              </span>
              <span
                className="rounded-full border px-3 py-1 font-body text-[10px] font-bold"
                style={{ color: visual.accentText, background: visual.accentBadgeBg, borderColor: visual.accentBadgeBorder }}
              >
                {visual.label}
              </span>
              {!unlocked && (
                <span className="inline-flex items-center gap-1 rounded-full border border-gold-light/40 bg-[#3a2312]/80 px-3 py-1 font-body text-[10px] font-bold text-gold-light">
                  <LockIcon className="h-3 w-3" /> هنوز قفل است
                </span>
              )}
            </div>
            <h1 className="mt-3 font-display text-4xl leading-tight sm:text-5xl">{chapter.title}</h1>
            <p className="mt-2.5 max-w-xl font-body text-[12px] leading-7 text-cream/75 sm:text-[13px]">
              {chapter.description}
            </p>

            <div className="mt-5 flex items-center gap-3">
              <div className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-full border-2 border-gold-light/60 bg-gold/15">
                <img src={chapter.image} alt={chapter.character.name} className="h-full w-full object-cover object-top" />
              </div>
              <div>
                <div className="font-display text-lg leading-none text-gold-light">{chapter.character.name}</div>
                <div className="mt-1 font-body text-[10px] text-cream/60">{chapter.character.role}</div>
              </div>
              <div className="speech-bubble relative mr-1 hidden max-w-[240px] rounded-xl px-3 py-2 font-body text-[10px] leading-5 text-ink-soft sm:block">
                {chapter.character.lines[0]}
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
              {unlocked ? (
                <button
                  onClick={() => onPlay(nextLevel.id)}
                  className="btn-gold flex items-center justify-center gap-2 rounded-xl px-6 py-3"
                >
                  <PlayIcon className="h-4 w-4" />
                  <span className="font-body text-sm font-extrabold">
                    {complete ? "بازی دوباره" : stats.done > 0 ? "ادامهٔ فصل" : "شروع فصل"}
                  </span>
                  <span className="h-4 w-px bg-ink/20" />
                  <span className="font-body text-[11px] font-semibold opacity-80">
                    مرحله {fa(nextLevel.index)}
                  </span>
                </button>
              ) : (
                <button
                  onClick={() => setConfirmUnlock(true)}
                  className="btn-gold flex items-center justify-center gap-2 rounded-xl px-6 py-3"
                >
                  <LockIcon className="h-4 w-4" />
                  <span className="font-body text-sm font-extrabold">بازکردن فصل با {fa(cost)} سکه</span>
                </button>
              )}
              <button
                onClick={onHome}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-cream/25 px-4 py-3 font-body text-xs font-semibold text-cream transition hover:bg-cream/10"
              >
                بازگشت <ArrowIcon className="h-4 w-4 rotate-180" />
              </button>
            </div>
          </div>

          {/* Progress + reward panel */}
          <div className="dark-card self-start rounded-2xl p-4">
            <div className="flex items-center justify-between">
              <span className="font-body text-[10px] font-bold tracking-wider text-gold-light/80">پیشرفت این فصل</span>
              <Stars count={Math.min(3, Math.round((stats.percent / 100) * 3))} size="sm" />
            </div>
            <div className="mt-2 flex items-end justify-between">
              <span className="font-display text-3xl text-cream">
                {fa(stats.done)}
                <span className="text-base text-cream/50"> / {fa(stats.total)}</span>
              </span>
              <span className="font-body text-xs font-bold text-gold-light">{fa(stats.percent)}٪</span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-cream/15">
              <div
                className="h-full rounded-full bg-gradient-to-l from-gold-light to-gold transition-all duration-500"
                style={{ width: `${stats.percent}%` }}
              />
            </div>
            <GoldDivider className="my-4 opacity-60" icon={false} />
            <div className="flex items-start gap-2.5 rounded-xl border border-gold/20 bg-[#042e34]/60 p-3">
              <div className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-gold/15 text-gold-light">
                <SparkleIcon className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <div className="font-body text-[11px] font-bold text-cream">جایزهٔ پایان فصل</div>
                <div className="mt-0.5 font-body text-[10px] leading-5 text-cream/55">
                  {complete
                    ? claimed
                      ? "جایزهٔ این فصل را گرفته‌ای. آفرین!"
                      : "فصل را کامل کردی؛ جایزه‌ات آماده است."
                    : `با تکمیل هر ${fa(chapter.levels.length)} مرحله، ${fa(chapter.reward)} سکه بگیر.`}
                </div>
              </div>
            </div>
            {complete && !claimed && (
              <button
                onClick={() => onClaimReward(chapter.id)}
                className="btn-gold mt-3 flex w-full items-center justify-center gap-2 rounded-xl py-2.5"
              >
                <CoinIcon className="h-4 w-4" />
                <span className="font-body text-xs font-extrabold">دریافت {fa(chapter.reward)} سکه</span>
              </button>
            )}
            {claimed && (
              <div className="mt-3 flex items-center justify-center gap-1.5 rounded-xl border border-gold-light/20 bg-gold/10 py-2 font-body text-[10px] font-bold text-gold-light">
                <StarIcon filled className="h-3.5 w-3.5" /> جایزه دریافت شد
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Levels */}
      <section className="mt-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 font-body text-[10px] font-bold tracking-[0.16em] text-gold-deep">
              <span className="h-px w-6 bg-gold-deep/40" /> مرحله‌های فصل
            </div>
            <h2 className="mt-1.5 font-display text-2xl text-teal-deep sm:text-3xl">
              از حجره تا انتهای {chapter.title}
            </h2>
          </div>
          <div className="flex items-center gap-2 rounded-full border border-[#d6c2a0]/70 bg-[#fff9ec]/80 px-3 py-1.5 font-body text-[10px] font-semibold text-ink-soft">
            <CoinIcon className="h-3.5 w-3.5" />
            {fa(chapter.levels.length)} مرحله · پاداش پلکانی بر اساس دشواری
          </div>
        </div>

        {pageCount > 1 && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {Array.from({ length: pageCount }).map((_, idx) => {
              const from = idx * PAGE_SIZE + 1;
              const to = Math.min(chapter.levels.length, (idx + 1) * PAGE_SIZE);
              const doneInPage = chapter.levels
                .slice(idx * PAGE_SIZE, (idx + 1) * PAGE_SIZE)
                .filter((lvl) => progress.completed[lvl.id]).length;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setPage(idx)}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 font-body text-[10px] font-bold transition",
                    page === idx
                      ? "border-gold-deep/60 bg-teal text-cream shadow"
                      : "border-[#d6c2a0] bg-[#fffaf0] text-ink-soft hover:border-teal/40 hover:text-teal-deep"
                  )}
                >
                  <span>
                    مراحل {fa(from)} تا {fa(to)}
                  </span>
                  {doneInPage > 0 && (
                    <span className={cn("rounded-full px-1.5 text-[9px]", page === idx ? "bg-gold text-[#3a230e]" : "bg-teal/10 text-teal-deep")}>
                      {fa(doneInPage)}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {visibleLevels.map((level) => {
            const levelUnlocked = isLevelUnlocked(progress, chapter.id, level.index - 1);
            const result = progress.completed[level.id];
            const isNext = level.id === nextLevel.id && levelUnlocked && !result;
            return (
              <button
                key={level.id}
                onClick={() => levelUnlocked && onPlay(level.id)}
                disabled={!levelUnlocked}
                className={cn(
                  "group relative flex flex-col items-stretch overflow-hidden rounded-2xl border p-3 text-right transition duration-200",
                  levelUnlocked
                    ? "border-gold/40 bg-[#fffaf0] shadow-[0_14px_28px_-22px_rgba(63,38,14,.65)] hover:-translate-y-1 hover:border-gold-deep/60 hover:shadow-[0_20px_34px_-20px_rgba(63,38,14,.6)]"
                    : "cursor-not-allowed border-[#d9c9ac] bg-[#f4e9d5]/70",
                  isNext && "ring-2 ring-gold-deep/50 ring-offset-2 ring-offset-[#f6ead2]"
                )}
              >
                {isNext && (
                  <div className="next-glow absolute inset-x-0 top-0 h-1 bg-gradient-to-l from-gold-light via-gold to-gold-deep animate-glow" />
                )}
                <div className="flex items-start justify-between">
                  <div
                    className={cn(
                      "grid h-9 w-9 place-items-center rounded-xl border font-display text-base",
                      result
                        ? "border-teal/30 bg-teal text-cream"
                        : levelUnlocked
                          ? "border-gold-deep/40 bg-gradient-to-b from-[#f7e0a4] to-[#e2b35c] text-[#452a10]"
                          : "border-[#cdbb9c] bg-[#e7d9c1] text-ink-soft/50"
                    )}
                  >
                    {levelUnlocked ? pad(level.index) : <LockIcon className="h-4 w-4" />}
                  </div>
                  {result ? (
                    <div className="flex flex-col items-end gap-1">
                      <Stars count={result.stars} size="sm" />
                      <span className="font-body text-[9px] font-bold text-teal-deep">تمام شد</span>
                    </div>
                  ) : isNext ? (
                    <span className="animate-pulse rounded-full bg-gold/20 px-2 py-0.5 font-body text-[9px] font-bold text-gold-deep">
                      نوبتِ تو
                    </span>
                  ) : levelUnlocked ? (
                    <span className="font-body text-[9px] font-semibold text-ink-soft/60">آزاد</span>
                  ) : (
                    <span className="font-body text-[9px] font-semibold text-ink-soft/50">قفل</span>
                  )}
                </div>
                <div
                  className={cn(
                    "mt-3 font-display text-base leading-tight",
                    levelUnlocked ? "text-teal-deep" : "text-ink-soft/50"
                  )}
                >
                  {level.title}
                </div>
                <div className="mt-1 flex items-center gap-1.5 font-body text-[9px] text-ink-soft/70">
                  <TeaIcon className="h-3 w-3" />
                  {fa(level.words.length)} واژه · {fa(level.letters.length)} حرف
                </div>
                <div className="mt-3 flex items-center justify-between border-t border-[#e8d8bb] pt-2">
                  <span className="font-body text-[9px] font-semibold text-ink-soft/60">
                    {result ? "بهترین نتیجه" : levelUnlocked ? "آمادهٔ بازی" : "پس از مرحلهٔ قبل"}
                  </span>
                  {levelUnlocked ? (
                    <span className="flex items-center gap-1 font-body text-[9px] font-bold text-gold-deep">
                      <CoinIcon className="h-3 w-3" /> {fa(getLevelPotentialReward(chapter.id, level.words.length))}
                    </span>
                  ) : (
                    <LockIcon className="h-3.5 w-3.5 text-ink-soft/40" />
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Unlock modal */}
      {confirmUnlock && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#04232a]/70 px-4 backdrop-blur-sm"
          onClick={() => setConfirmUnlock(false)}
        >
          <div
            className="animate-pop relative w-full max-w-md rounded-[26px] border border-gold/50 bg-gradient-to-b from-[#0d6a72] to-[#07464f] p-1.5 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="rounded-[20px] border border-gold-light/20 bg-[#fbf3e1] p-6 text-center">
              <div className="mx-auto grid h-16 w-16 place-items-center rounded-full border border-gold-deep/30 bg-gradient-to-b from-[#f7e0a4] to-[#e2b35c] text-[#452a10] shadow-inner">
                <LockIcon className="h-7 w-7" />
              </div>
              <h3 className="mt-4 font-display text-2xl text-teal-deep">بازکردن {chapter.title}</h3>
              <p className="mx-auto mt-2 max-w-xs font-body text-[11px] leading-6 text-ink-soft">
                می‌توانی فصل‌های پیشین را کامل کنی یا الان با سکه‌هایت این فصل را باز کنی. همهٔ مرحله‌ها و جایزه‌ها
                همین‌جا منتظرند.
              </p>
              <GoldDivider className="my-4" />
              <div className="flex items-center justify-between rounded-xl border border-[#ddc8a1] bg-[#f6e8ce] px-4 py-3">
                <span className="flex items-center gap-1.5 font-body text-xs font-bold text-ink-soft">
                  <CoinIcon className="h-4 w-4" /> سکه‌های تو
                </span>
                <span className="font-display text-lg text-teal-deep">{fa(progress.coins)}</span>
              </div>
              <div className="mt-2 flex items-center justify-between rounded-xl border border-gold/40 bg-gold/10 px-4 py-3">
                <span className="flex items-center gap-1.5 font-body text-xs font-bold text-gold-deep">
                  <SparkleIcon className="h-4 w-4" /> هزینهٔ بازکردن
                </span>
                <span className="font-display text-lg text-gold-deep">{fa(cost)} سکه</span>
              </div>
              <div className="mt-5 flex gap-3">
                <button
                  onClick={() => {
                    onUnlockChapter(chapter.id);
                    setConfirmUnlock(false);
                  }}
                  disabled={progress.coins < cost}
                  className={cn(
                    "btn-gold flex-1 rounded-xl py-3 font-body text-xs font-extrabold",
                    progress.coins < cost && "cursor-not-allowed opacity-45"
                  )}
                >
                  {progress.coins < cost ? "سکه کافی نیست" : `باز کن با ${fa(cost)} سکه`}
                </button>
                <button
                  onClick={() => setConfirmUnlock(false)}
                  className="flex-1 rounded-xl border border-teal/20 bg-teal/5 py-3 font-body text-xs font-bold text-teal-deep transition hover:bg-teal/10"
                >
                  بعداً
                </button>
              </div>
              <div className="mt-3 flex items-center justify-center gap-1 font-body text-[9px] text-ink-soft/60">
                <LanternIcon className="h-3 w-3" /> با پیدا کردن واژه‌ها یا
                <button
                  type="button"
                  onClick={() => {
                    setConfirmUnlock(false);
                    onOpenShop("gifts");
                  }}
                  className="font-bold text-teal-deep underline"
                >
                  صندوقچهٔ فروشگاه
                </button>
                سکهٔ بیشتر بگیر
              </div>
            </div>
          </div>
        </div>
      )}

      <CreatorLinks variant="card" className="mt-8" />
    </main>
  );
}
