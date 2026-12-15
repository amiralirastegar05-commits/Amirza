import { chapters, totalLevels } from "./levels";
import { chapterProgress, isChapterUnlocked, totalStars, type Progress } from "./storage";
import {
  ArrowIcon,
  BookIcon,
  CoinIcon,
  CornerFlourish,
  GoldDivider,
  LanternIcon,
  LockIcon,
  MapIcon,
  PlayIcon,
  SectionKicker,
  ShopIcon,
  SparkleIcon,
  StarIcon,
  Stars,
  TeaIcon,
} from "./Ornaments";
import { cn } from "./cn";

const fa = (value: number) => value.toLocaleString("fa-IR");

interface HomeProps {
  progress: Progress;
  resume: { levelId: string; chapterTitle: string; levelTitle: string; chapterId: number; levelIndex: number };
  shopBadge?: number;
  onResume: () => void;
  onChapters: () => void;
  onOpenChapter: (chapterId: number) => void;
  onOpenShop: (tab?: "items" | "themes" | "gifts") => void;
  onHelp: () => void;
}

export function HomeScreen({
  progress,
  resume,
  shopBadge = 0,
  onResume,
  onChapters,
  onOpenChapter,
  onOpenShop,
  onHelp,
}: HomeProps) {
  const stars = totalStars(progress);
  const doneLevels = Object.keys(progress.completed).length;

  return (
    <main className="relative overflow-hidden">
      {/* Hero */}
      <section className="relative pb-10 pt-4 sm:pt-8">
        <div
          className="pointer-events-none absolute -top-24 left-1/2 h-[520px] w-[900px] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(47,154,161,.18),transparent)]"
          aria-hidden="true"
        />
        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-8 lg:grid-cols-[1.02fr_.98fr] lg:gap-14">
          <div className="animate-fade-up text-center lg:text-right">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-gold-deep/25 bg-[#fff8e8]/80 px-4 py-1.5 font-body text-[11px] font-bold text-gold-deep shadow-[inset_0_1px_0_#fff] sm:text-xs">
              <SparkleIcon className="h-3.5 w-3.5" />
              سفری در بازار، باغ و گرمابهٔ ایران
              <span className="mx-1 h-3 w-px bg-gold-deep/30" />
              {fa(chapters.length)} فصل · {fa(totalLevels)} مرحله
            </div>

            <h1 className="font-display text-[3.4rem] leading-[0.95] text-teal-deep sm:text-7xl lg:text-[5.4rem]">
              واژه
              <span className="relative inline-block">
                ستان
                <svg
                  viewBox="0 0 200 14"
                  className="absolute -bottom-2 left-0 h-3 w-full text-gold"
                  fill="none"
                  aria-hidden="true"
                >
                  <path d="M2 9c34-6 66-7 98-3 32 4 64 3 98-3" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                </svg>
              </span>
            </h1>
            <p className="mt-7 font-display text-xl text-gold-deep sm:text-2xl">حرف‌ها را پیدا کن، قصه را باز کن</p>
            <p className="mx-auto mt-4 max-w-lg font-body text-sm leading-8 text-ink-soft sm:text-[15px] lg:mx-0">
              بازیِ جدول کلمات فارسی در دلِ ایرانِ قدیم. در هر فصل، همراهِ یک شخصیت تازه قدم بزن؛ از حجرهٔ بازار
              شیراز تا گلستان سعدی، گرمابهٔ قجر مشهد و کارگاه بالش‌دوزی یزد. واژه‌ها را کشف کن، ستاره بگیر و فصل‌های
              تازه را بگشا.
            </p>

            <div className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row lg:justify-start">
              <button onClick={onResume} className="btn-gold group flex items-center justify-center gap-2.5 rounded-2xl px-7 py-4">
                <PlayIcon className="h-5 w-5 transition group-hover:scale-110" />
                <span className="font-body text-sm font-extrabold sm:text-base">
                  {doneLevels > 0 ? "ادامهٔ سفر" : "شروع بازی"}
                </span>
                <span className="hidden h-5 w-px bg-ink/20 sm:block" />
                <span className="hidden font-body text-xs font-semibold opacity-80 sm:block">
                  {resume.chapterTitle} · مرحله {fa(resume.levelIndex + 1)}
                </span>
              </button>
              <button
                onClick={onChapters}
                className="flex items-center justify-center gap-2 rounded-2xl border border-teal/25 bg-[#fff9ec]/80 px-7 py-4 font-body text-sm font-bold text-teal-deep shadow-[inset_0_1px_0_#fff] transition hover:border-teal/50 hover:bg-white"
              >
                <MapIcon className="h-5 w-5" />
                دیدن فصل‌ها
              </button>
              <button
                onClick={() => onOpenShop("gifts")}
                className="relative flex items-center justify-center gap-2 rounded-2xl border border-gold-deep/30 bg-gold/15 px-5 py-4 font-body text-sm font-bold text-gold-deep shadow-[inset_0_1px_0_#fff] transition hover:bg-gold/25"
              >
                <ShopIcon className="h-5 w-5" />
                فروشگاه
                {shopBadge > 0 && (
                  <span className="inline-grid h-5 min-w-[20px] place-items-center rounded-full bg-rose px-1.5 text-[10px] font-extrabold text-cream">
                    {fa(shopBadge)}
                  </span>
                )}
              </button>
            </div>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-x-6 gap-y-3 lg:justify-start">
              <div className="flex items-center gap-2">
                <div className="flex -space-x-2 space-x-reverse">
                  {chapters.map((chapter) => (
                    <img
                      key={chapter.id}
                      src={chapter.image}
                      alt={chapter.character.name}
                      className="h-8 w-8 rounded-full border-2 border-cream object-cover object-top shadow"
                    />
                  ))}
                </div>
                <span className="font-body text-[11px] font-semibold text-ink-soft">چهار یارِ راه</span>
              </div>
              <div className="flex items-center gap-1.5 font-body text-[11px] font-semibold text-ink-soft">
                <StarIcon filled className="h-4 w-4 text-gold" />
                {fa(stars)} ستاره
              </div>
              <div className="flex items-center gap-1.5 font-body text-[11px] font-semibold text-ink-soft">
                <CoinIcon className="h-4 w-4" />
                {fa(progress.coins)} سکه
              </div>
            </div>
          </div>

          {/* Hero artwork */}
          <div className="relative mx-auto w-full max-w-[580px]">
            <div className="absolute -inset-4 rounded-[42px] border border-gold/30 bg-[#fff6e4]/40 backdrop-blur-[1px]" aria-hidden="true" />
            <div
              className="absolute -inset-9 rounded-[52px] border border-teal/15"
              style={{ backgroundImage: "radial-gradient(circle at 50% 50%, rgba(47,154,161,.08), transparent 65%)" }}
              aria-hidden="true"
            />
            <div className="relative overflow-hidden rounded-[30px] border-[5px] border-[#fdf6e7] bg-teal-deep shadow-[0_34px_70px_-34px_rgba(42,28,10,.65),0_0_0_1px_#c9a45c]">
              <img
                src="./hero.webp"
                alt="نمایی از بازار، گلستان، گرمابه و کارگاه هنر ایرانی"
                className="aspect-[4/3] w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#082f34]/75 via-transparent to-[#082f34]/15" />
              <CornerFlourish className="absolute right-2 top-2 h-10 w-10 text-gold-light/90" />
              <CornerFlourish className="absolute left-2 top-2 h-10 w-10 rotate-90 text-gold-light/90" />
              <div className="absolute right-4 top-4 flex items-center gap-1.5 rounded-full border border-gold-light/40 bg-[#062f36]/80 px-3 py-1.5 font-body text-[10px] font-semibold text-gold-light backdrop-blur">
                <LanternIcon className="h-3.5 w-3.5" /> ایرانِ قدیم، چهارراه واژه‌ها
              </div>
              <div className="absolute inset-x-3 bottom-3 rounded-2xl border border-gold-light/25 bg-[#053039]/85 p-3 text-cream backdrop-blur sm:inset-x-4 sm:bottom-4 sm:p-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-body text-[10px] font-semibold tracking-widest text-gold-light/80">
                      سفر بعدیِ تو
                    </div>
                    <div className="mt-0.5 truncate font-display text-lg text-cream">
                      {resume.chapterTitle} · {resume.levelTitle}
                    </div>
                  </div>
                  <button
                    onClick={onResume}
                    className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gold text-ink shadow-lg transition hover:scale-105"
                    aria-label="ادامهٔ سفر"
                  >
                    <PlayIcon className="h-4 w-4" />
                  </button>
                </div>
                <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-cream/15">
                  <div
                    className="h-full rounded-full bg-gradient-to-l from-gold-light to-gold"
                    style={{ width: `${(doneLevels / totalLevels) * 100}%` }}
                  />
                </div>
                <div className="mt-1.5 flex justify-between font-body text-[10px] text-cream/60">
                  <span>{fa(doneLevels)} از {fa(totalLevels)} مرحله</span>
                  <span>{fa(stars)}/{fa(totalLevels * 3)} ستاره</span>
                </div>
              </div>
            </div>

            <div className="animate-float absolute -right-3 -top-5 hidden sm:block">
              <div className="rounded-2xl border border-gold/50 bg-[#fffaf0] px-3.5 py-2.5 shadow-xl">
                <div className="flex items-center gap-2">
                  <div className="grid h-8 w-8 place-items-center rounded-full bg-gold/20 text-gold-deep">
                    <TeaIcon className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="font-display text-sm leading-none text-teal-deep">حاج رحیم</div>
                    <div className="mt-1 font-body text-[9px] text-ink-soft">منتظر توست، چای آماده است</div>
                  </div>
                </div>
              </div>
            </div>

            <div className="absolute -bottom-5 -left-4 hidden items-center gap-1.5 rounded-full border border-[#9d7228]/60 bg-gradient-to-b from-[#4c2f17] to-[#38200e] px-4 py-2 text-cream shadow-xl sm:flex">
              <CoinIcon className="h-5 w-5" />
              <span className="font-body text-xs font-bold">+۵۰۰ جایزهٔ فصل</span>
            </div>
          </div>
        </div>
      </section>

      {/* Chapters */}
      <section id="chapters" className="relative mx-auto mt-14 max-w-7xl px-4 sm:px-8">
        <SectionKicker>نقشهٔ سفر</SectionKicker>
        <div className="mt-3 flex flex-col items-center justify-between gap-4 sm:flex-row sm:items-end">
          <div className="text-center sm:text-right">
            <h2 className="font-display text-3xl text-teal-deep sm:text-4xl">
              {fa(chapters.length)} فصل، {fa(totalLevels)} مرحلهٔ پیوسته
            </h2>
            <p className="mt-2 max-w-xl font-body text-[13px] leading-7 text-ink-soft">
              هر فصل {fa(chapters[0].levels.length)} مرحله دارد، آدم‌های خودش را دارد و جای خودش. مرحله‌ها یکی‌یکی
              سخت‌تر می‌شوند و پایان هر فصل، جایزهٔ ویژه دارد.
            </p>
          </div>
          <button
            onClick={onChapters}
            className="flex items-center gap-1.5 rounded-full border border-teal/25 bg-[#fff9ec]/80 px-4 py-2 font-body text-xs font-bold text-teal-deep transition hover:bg-white"
          >
            همهٔ فصل‌ها <ArrowIcon className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="mt-7 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {chapters.map((chapter, index) => {
            const unlocked = isChapterUnlocked(progress, chapter.id);
            const stats = chapterProgress(progress, chapter.levels.length, chapter.id);
            const claimed = progress.claimedChapters.includes(chapter.id);
            const complete = stats.done === stats.total;
            return (
              <button
                key={chapter.id}
                onClick={() => onOpenChapter(chapter.id)}
                className={cn(
                  "group relative overflow-hidden rounded-3xl border bg-[#fffaf0] text-right shadow-[0_20px_44px_-28px_rgba(63,38,14,.55)] transition duration-300 hover:-translate-y-1.5 hover:shadow-[0_28px_54px_-26px_rgba(63,38,14,.55)]",
                  unlocked ? "border-gold/45" : "border-[#c9b591]"
                )}
                style={{ animationDelay: `${index * 80}ms` }}
              >
                <div className="relative h-44 overflow-hidden">
                  <img
                    src={chapter.image}
                    alt={chapter.place}
                    className={cn(
                      "h-full w-full object-cover object-top transition duration-700 group-hover:scale-105",
                      !unlocked && "saturate-[.55]"
                    )}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#123c3e]/85 via-[#123c3e]/10 to-transparent" />
                  <div className="absolute inset-x-3 top-3 flex items-start justify-between">
                    <span className="rounded-full border border-gold-light/40 bg-[#062f36]/75 px-2.5 py-1 font-body text-[10px] font-bold text-gold-light backdrop-blur">
                      {chapter.kicker}
                    </span>
                    {!unlocked ? (
                      <span className="flex items-center gap-1 rounded-full border border-cream/25 bg-[#3a2312]/80 px-2 py-1 font-body text-[10px] font-bold text-cream backdrop-blur">
                        <LockIcon className="h-3 w-3" /> قفل
                      </span>
                    ) : complete ? (
                      <span className="flex items-center gap-1 rounded-full border border-gold-light/40 bg-gold px-2 py-1 font-body text-[10px] font-extrabold text-[#3a230e]">
                        <StarIcon filled className="h-3 w-3" /> کامل
                      </span>
                    ) : (
                      <span className="rounded-full border border-cream/25 bg-[#062f36]/70 px-2 py-1 font-body text-[10px] font-semibold text-cream backdrop-blur">
                        {fa(stats.done)}/{fa(stats.total)} مرحله
                      </span>
                    )}
                  </div>
                  <div className="absolute inset-x-3 bottom-2.5">
                    <div className="font-display text-2xl leading-tight text-cream drop-shadow">{chapter.title}</div>
                    <div className="mt-0.5 flex items-center gap-1 font-body text-[10px] text-gold-light/90">
                      <MapIcon className="h-3 w-3" /> {chapter.place}
                    </div>
                  </div>
                </div>
                <div className="p-4">
                  <p className="line-clamp-2 min-h-[40px] font-body text-[11px] leading-5 text-ink-soft">
                    {chapter.description}
                  </p>
                  <div className="mt-3.5 h-1.5 overflow-hidden rounded-full bg-[#e3d2b2]">
                    <div
                      className="h-full rounded-full bg-gradient-to-l from-teal-soft to-teal-deep transition-all"
                      style={{ width: `${unlocked ? stats.percent : 0}%` }}
                    />
                  </div>
                  <div className="mt-2 flex items-center justify-between border-t border-[#e6d5b6] pt-2.5">
                    <div className="flex items-center gap-1 font-body text-[10px] font-semibold text-ink-soft">
                      <TeaIcon className="h-3.5 w-3.5 text-gold-deep" />
                      {chapter.character.name}
                    </div>
                    <span
                      className={cn(
                        "flex items-center gap-1 rounded-full px-2 py-1 font-body text-[10px] font-bold",
                        unlocked && stats.done > 0 ? "bg-teal/10 text-teal-deep" : "bg-gold/15 text-gold-deep"
                      )}
                    >
                      {!unlocked ? (
                        <>
                          <CoinIcon className="h-3 w-3" /> بازکردن
                        </>
                      ) : complete && !claimed ? (
                        <>
                          <SparkleIcon className="h-3 w-3" /> جایزهٔ فصل
                        </>
                      ) : (
                        <>
                          <CoinIcon className="h-3 w-3" /> {fa(chapter.reward)} سکه
                        </>
                      )}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Verse band */}
      <section className="relative mx-auto mt-16 max-w-7xl px-4 sm:px-8">
        <div className="pattern-night relative overflow-hidden rounded-[28px] border border-gold/40 px-6 py-9 text-center shadow-[0_28px_60px_-34px_rgba(3,35,40,.8)] sm:px-12">
          <div className="absolute inset-2 rounded-[22px] border border-gold-light/15" aria-hidden="true" />
          <CornerFlourish className="absolute right-2 top-2 h-12 w-12 text-gold/60" />
          <CornerFlourish className="absolute left-2 top-2 h-12 w-12 rotate-90 text-gold/60" />
          <CornerFlourish className="absolute bottom-2 right-2 h-12 w-12 -rotate-90 text-gold/60" />
          <CornerFlourish className="absolute bottom-2 left-2 h-12 w-12 rotate-180 text-gold/60" />
          <div className="relative mx-auto max-w-2xl">
            <div className="mx-auto mb-3 flex h-9 w-9 items-center justify-center rounded-full border border-gold/40 bg-gold/10">
              <BookIcon className="h-4 w-4 text-gold-light" />
            </div>
            <p className="font-display text-xl leading-[2] text-[#f7e8c4] sm:text-2xl">
              «هر گلی بویی دارد و هر واژه، پنجره‌ای به یک قصه.»
            </p>
            <div className="mt-3 font-body text-[10px] tracking-[0.2em] text-gold-light/70">به یادِ گلستانِ سعدی</div>
          </div>
        </div>
      </section>

      {/* How to play */}
      <section id="how" className="mx-auto mt-16 max-w-7xl px-4 sm:px-8">
        <SectionKicker>راهِ کوتاه تا واژه‌ها</SectionKicker>
        <h2 className="mt-3 text-center font-display text-3xl text-teal-deep sm:text-4xl">چطور بازی می‌کنیم؟</h2>
        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {[
            {
              title: "واژه را انتخاب کن",
              body: "روی خانه‌ای از جدول بزن تا واژهٔ فعال و جهت آن مشخص شود. جای خالی‌ها را می‌بینی و می‌دانی چند حرف کم داری.",
              icon: MapIcon,
              step: "۰۱",
            },
            {
              title: "حرف‌ها را وصل کن",
              body: "حروف داخل سینی دایره‌ای مسی را با کشیدن به هم وصل کن یا با صفحه‌کلید بنویس. هر واژهٔ درست که بسازی، در جدول روشن می‌شود و سکه می‌گیری.",
              icon: TeaIcon,
              step: "۰۲",
            },
            {
              title: "فصل را بگشا",
              body: "همهٔ واژه‌های مرحله را پیدا کن تا مرحلهٔ بعد باز شود. با تکمیل هر فصل، جایزهٔ ویژه و فصل تازه در انتظار است.",
              icon: StarIcon,
              step: "۰۳",
            },
          ].map((step, index) => (
            <div key={step.title} className="relative overflow-hidden rounded-3xl border border-gold/35 bg-[#fffaf0] p-6 shadow-[0_18px_40px_-30px_rgba(63,38,14,.5)]">
              <span className="absolute -left-2 -top-3 font-display text-7xl text-teal/8">{step.step}</span>
              <div className="relative grid h-12 w-12 place-items-center rounded-2xl border border-teal/20 bg-teal/8 text-teal-deep">
                <step.icon className="h-5 w-5" />
              </div>
              <h3 className="relative mt-4 font-display text-xl text-teal-deep">{step.title}</h3>
              <p className="relative mt-2 font-body text-xs leading-6 text-ink-soft">{step.body}</p>
              {index < 2 && (
                <div className="absolute -left-4 top-1/2 hidden -translate-y-1/2 text-gold/50 md:block">
                  <ArrowIcon className="h-7 w-7 rotate-180" />
                </div>
              )}
            </div>
          ))}
        </div>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button onClick={onHelp} className="flex items-center gap-2 rounded-full border border-teal/20 bg-teal/8 px-4 py-2 font-body text-xs font-bold text-teal-deep transition hover:bg-teal/15">
            <BookIcon className="h-4 w-4" /> راهنمای کامل بازی
          </button>
          <button onClick={onResume} className="flex items-center gap-2 rounded-full border border-gold-deep/25 bg-gold/15 px-4 py-2 font-body text-xs font-bold text-gold-deep transition hover:bg-gold/25">
            <PlayIcon className="h-3.5 w-3.5" /> همین حالا بازی کن
          </button>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto mt-16 max-w-7xl px-4 sm:px-8">
        <div className="relative overflow-hidden rounded-[30px] border border-gold/40 bg-gradient-to-l from-[#0c5c64] via-[#0a5058] to-[#06343b] px-6 py-10 text-center shadow-[0_30px_60px_-32px_rgba(4,40,45,.8)] sm:px-12">
          <div className="leaf-pattern absolute inset-0 opacity-30" aria-hidden="true" />
          <div className="absolute -left-10 -top-10 h-40 w-40 rounded-full bg-gold/10 blur-2xl" />
          <div className="absolute -right-6 bottom-0 h-40 w-40 rounded-full bg-teal-soft/20 blur-2xl" />
          <div className="relative mx-auto max-w-2xl">
            <div className="mx-auto mb-3 flex w-fit items-center gap-2 rounded-full border border-gold-light/30 bg-gold/10 px-3 py-1 font-body text-[10px] font-bold text-gold-light">
              <LanternIcon className="h-3.5 w-3.5" /> هنوز جای زیادی برای کشف مانده
            </div>
            <h2 className="font-display text-3xl leading-tight text-cream sm:text-4xl">
              چای که دم می‌کشد،
              <span className="shimmer-text"> واژه‌ها هم آماده‌اند</span>
            </h2>
            <p className="mt-3 font-body text-xs leading-7 text-cream/70 sm:text-sm">
              {fa(doneLevels)} مرحله را پشت سر گذاشته‌ای. یارهای واژه‌ستان در بازار، گلستان، گرمابه و کارگاه منتظرند.
            </p>
            <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <button onClick={onResume} className="btn-gold flex items-center gap-2 rounded-2xl px-7 py-3.5">
                <PlayIcon className="h-4 w-4" />
                <span className="font-body text-sm font-extrabold">ادامهٔ بازی</span>
              </button>
              <button
                onClick={onChapters}
                className="flex items-center gap-2 rounded-2xl border border-cream/25 px-7 py-3.5 font-body text-sm font-bold text-cream transition hover:bg-cream/10"
              >
                <MapIcon className="h-4 w-4" /> نقشهٔ فصل‌ها
              </button>
            </div>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 font-body text-[10px] text-cream/50">
              <span className="flex items-center gap-1"><Stars count={3} size="sm" /> ستاره برای دقت</span>
              <span className="flex items-center gap-1"><CoinIcon className="h-3.5 w-3.5" /> سکه برای بازکردن فصل</span>
              <span className="flex items-center gap-1"><LockIcon className="h-3.5 w-3.5" /> فصل‌های پنهان</span>
            </div>
          </div>
        </div>
      </section>

      <GoldDivider className="mx-auto mt-14 max-w-xs" />
    </main>
  );
}
