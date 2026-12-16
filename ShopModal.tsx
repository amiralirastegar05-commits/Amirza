import { useEffect, useRef, useState } from "react";
import { CreatorLinks } from "./Layout";
import {
  DAILY_GIFT_COINS,
  DAILY_GIFT_HINTS,
  shopItems,
  starChests,
  trayThemes,
  type ShopItem,
  type StarChest,
  type TrayThemeItem,
} from "./shop";
import { todayKey, totalStars, type Progress, type TrayThemeId } from "./storage";
import {
  CheckIcon,
  CoinChip,
  CoinIcon,
  CornerFlourish,
  GiftIcon,
  GoldDivider,
  LanternIcon,
  ScrollIcon,
  ShopIcon,
  SparkleIcon,
  StarIcon,
} from "./Ornaments";
import { cn } from "./cn";

const fa = (value: number) => value.toLocaleString("fa-IR");

type ShopTab = "items" | "themes" | "gifts";

interface ShopModalProps {
  open: boolean;
  initialTab?: ShopTab;
  progress: Progress;
  onClose: () => void;
  onBuyItem: (item: ShopItem) => void;
  onBuyOrEquipTheme: (theme: TrayThemeItem) => void;
  onClaimDaily: () => void;
  onClaimChest: (chest: StarChest) => void;
}

export function ShopModal({
  open,
  initialTab = "items",
  progress,
  onClose,
  onBuyItem,
  onBuyOrEquipTheme,
  onClaimDaily,
  onClaimChest,
}: ShopModalProps) {
  const [tab, setTab] = useState<ShopTab>(initialTab);
  const [recentId, setRecentId] = useState<string | null>(null);
  const flashTimer = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (flashTimer.current !== null) window.clearTimeout(flashTimer.current);
    };
  }, []);

  if (!open) return null;

  const coins = Number.isFinite(progress.coins) ? Math.max(0, Math.floor(progress.coins)) : 0;
  const inventory = progress.inventory ?? { hints: 0, revealWords: 0, firstLetters: 0 };
  const ownedThemes = Array.isArray(progress.ownedThemes) ? progress.ownedThemes : ["copper"];
  const claimedChests = Array.isArray(progress.claimedChests) ? progress.claimedChests : [];

  const stars = totalStars(progress);
  const dailyClaimed = progress.lastDailyClaim === todayKey();
  const readyChests = starChests.filter(
    (chest) => stars >= chest.starsRequired && !claimedChests.includes(chest.id)
  ).length;
  const giftBadge = (dailyClaimed ? 0 : 1) + readyChests;

  const flashBought = (id: string) => {
    setRecentId(id);
    if (flashTimer.current !== null) window.clearTimeout(flashTimer.current);
    flashTimer.current = window.setTimeout(() => {
      setRecentId((cur) => (cur === id ? null : cur));
      flashTimer.current = null;
    }, 1400);
  };

  const renderIcon = (kind: ShopItem["icon"]) => {
    if (kind === "scroll") return <ScrollIcon className="h-6 w-6" />;
    if (kind === "sparkle") return <SparkleIcon className="h-6 w-6" />;
    return <LanternIcon className="h-6 w-6" />;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#021b20]/80 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[90dvh] w-full max-w-3xl flex-col overflow-hidden rounded-t-[30px] border border-gold/55 bg-gradient-to-b from-[#0d6a72] to-[#053039] p-1.5 shadow-2xl sm:rounded-[30px]"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-t-[24px] border border-gold-light/20 bg-[#fbf3e1] sm:rounded-[24px]">
          {/* Header */}
          <div className="pattern-night relative shrink-0 px-5 pb-5 pt-5 text-cream sm:px-7">
            <CornerFlourish className="pointer-events-none absolute right-2 top-2 h-9 w-9 text-gold/50" />
            <CornerFlourish className="pointer-events-none absolute left-2 top-2 h-9 w-9 rotate-90 text-gold/50" />
            <div className="relative flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="grid h-12 w-12 place-items-center rounded-2xl border border-gold-light/40 bg-gold/20 text-gold-light shadow-lg">
                  <ShopIcon className="h-6 w-6" />
                </div>
                <div>
                  <div className="font-body text-[9px] font-bold tracking-[0.2em] text-gold-light/80">
                    حجرهٔ واژه‌ستان
                  </div>
                  <h2 className="font-display text-2xl leading-tight sm:text-3xl">فروشگاه و صندوقچه</h2>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <CoinChip amount={coins} className="scale-95" />
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="بستن فروشگاه"
                  className="grid h-9 w-9 touch-manipulation place-items-center rounded-full border border-cream/25 bg-[#042a30]/70 text-cream transition hover:bg-cream/15"
                >
                  ✕
                </button>
              </div>
            </div>

            {/* Inventory strip */}
            <div className="relative mt-4 flex flex-wrap items-center gap-2 text-[10px] font-bold">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-gold-light/25 bg-[#042b31]/70 px-3 py-1 text-gold-light">
                <LanternIcon className="h-3.5 w-3.5" /> {fa(inventory.hints)} چراغ راهنما
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-gold-light/25 bg-[#042b31]/70 px-3 py-1 text-gold-light">
                <ScrollIcon className="h-3.5 w-3.5" /> {fa(inventory.revealWords)} طومار واژه
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-gold-light/25 bg-[#042b31]/70 px-3 py-1 text-gold-light">
                <SparkleIcon className="h-3.5 w-3.5" /> {fa(inventory.firstLetters)} نور سرآغاز
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-cream/15 bg-[#042b31]/55 px-3 py-1 text-cream/80">
                <StarIcon filled className="h-3 w-3 text-gold" /> {fa(stars)} ستاره
              </span>
            </div>

            {/* Tabs */}
            <div className="relative mt-4 flex gap-2">
              {[
                { id: "items" as const, label: "ابزارهای کمکی", badge: 0 },
                { id: "themes" as const, label: "پوستهٔ سینی", badge: 0 },
                { id: "gifts" as const, label: "جوایز و صندوقچه", badge: giftBadge },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  data-testid={`shop-tab-${item.id}`}
                  className={cn(
                    "relative touch-manipulation rounded-full px-4 py-1.5 font-body text-xs font-bold transition",
                    tab === item.id
                      ? "bg-gold text-[#3b230d] shadow"
                      : "border border-cream/20 bg-[#042b31]/50 text-cream/75 hover:bg-cream/10"
                  )}
                >
                  {item.label}
                  {item.badge > 0 && (
                    <span className="mr-1.5 inline-grid h-4 min-w-[16px] place-items-center rounded-full bg-rose px-1 text-[9px] font-extrabold text-cream">
                      {fa(item.badge)}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Scrollable Body */}
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5 sm:px-7">
            {tab === "items" && (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {shopItems.map((item) => {
                  const canAfford = coins >= item.price;
                  const justBought = recentId === item.id;
                  return (
                    <div
                      key={item.id}
                      className="relative flex flex-col justify-between overflow-hidden rounded-2xl border border-gold/40 bg-[#fffaf0] p-4 shadow-[0_14px_28px_-22px_rgba(63,38,14,.55)]"
                    >
                      {item.badge && (
                        <span className="absolute left-3 top-3 rounded-full bg-teal px-2 py-0.5 font-body text-[9px] font-bold text-cream">
                          {item.badge}
                        </span>
                      )}
                      <div>
                        <div className="grid h-12 w-12 place-items-center rounded-2xl border border-gold-deep/30 bg-gold/15 text-gold-deep">
                          {renderIcon(item.icon)}
                        </div>
                        <h3 className="mt-3 font-display text-lg text-teal-deep">{item.title}</h3>
                        <p className="mt-1 font-body text-[11px] leading-5 text-ink-soft">{item.subtitle}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          if (!canAfford) return;
                          onBuyItem(item);
                          flashBought(item.id);
                        }}
                        disabled={!canAfford}
                        className={cn(
                          "mt-4 flex w-full touch-manipulation items-center justify-center gap-1.5 rounded-xl py-2.5 font-body text-xs font-extrabold transition",
                          justBought
                            ? "border border-teal bg-teal text-cream"
                            : canAfford
                              ? "btn-gold"
                              : "cursor-not-allowed border border-[#ccb794] bg-[#e9dcc4] text-ink-soft/60"
                        )}
                      >
                        {justBought ? (
                          <>
                            <CheckIcon className="h-4 w-4" /> خریداری شد!
                          </>
                        ) : (
                          <>
                            <CoinIcon className="h-4 w-4" />
                            {canAfford ? `خرید · ${fa(item.price)} سکه` : `نیاز به ${fa(item.price)} سکه`}
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {tab === "themes" && (
              <div className="grid gap-4 sm:grid-cols-2">
                {trayThemes.map((theme) => {
                  const owned = ownedThemes.includes(theme.id as TrayThemeId);
                  const active = progress.activeTheme === theme.id;
                  const canAfford = coins >= theme.price;
                  return (
                    <div
                      key={theme.id}
                      className={cn(
                        "flex items-center gap-4 rounded-2xl border p-4 shadow-[0_14px_28px_-22px_rgba(63,38,14,.55)]",
                        active
                          ? "border-teal bg-[#f1faf8] ring-2 ring-teal/25"
                          : "border-gold/40 bg-[#fffaf0]"
                      )}
                    >
                      <div
                        className="relative h-20 w-20 shrink-0 rounded-full border-2 border-gold/60 shadow-lg"
                        style={{ background: theme.swatch }}
                      >
                        <span
                          className="absolute left-1/2 top-1/2 grid h-7 w-7 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-white/40 bg-[#07444c]/90 text-[10px] font-bold text-gold-light"
                        >
                          ✦
                        </span>
                        <span
                          className="absolute right-2.5 top-2.5 h-3.5 w-3.5 rounded-full shadow"
                          style={{ background: theme.accent }}
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <h3 className="font-display text-lg text-teal-deep">{theme.title}</h3>
                          {active && (
                            <span className="inline-flex items-center gap-0.5 rounded-full bg-teal px-2 py-0.5 font-body text-[9px] font-bold text-cream">
                              <CheckIcon className="h-2.5 w-2.5" /> فعال
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 font-body text-[11px] leading-5 text-ink-soft">{theme.subtitle}</p>
                        <button
                          type="button"
                          onClick={() => onBuyOrEquipTheme(theme)}
                          disabled={active || (!owned && !canAfford)}
                          className={cn(
                            "mt-3 inline-flex touch-manipulation items-center gap-1.5 rounded-xl px-4 py-2 font-body text-xs font-extrabold transition",
                            active
                              ? "cursor-default border border-teal/30 bg-teal/10 text-teal-deep"
                              : owned
                                ? "btn-teal"
                                : canAfford
                                  ? "btn-gold"
                                  : "cursor-not-allowed border border-[#ccb794] bg-[#e9dcc4] text-ink-soft/60"
                          )}
                        >
                          {active ? (
                            "در حال استفاده"
                          ) : owned ? (
                            "انتخاب پوسته"
                          ) : (
                            <>
                              <CoinIcon className="h-3.5 w-3.5" /> خرید · {fa(theme.price)} سکه
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {tab === "gifts" && (
              <div className="space-y-4">
                {/* Daily gift */}
                <div className="flex flex-col justify-between gap-4 rounded-2xl border border-gold/55 bg-gradient-to-l from-[#fff6de] to-[#f9e7ba] p-4 shadow-sm sm:flex-row sm:items-center">
                  <div className="flex items-center gap-3">
                    <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl border border-gold-deep/35 bg-gold/25 text-gold-deep">
                      <GiftIcon className="h-7 w-7" />
                    </div>
                    <div>
                      <div className="font-body text-[10px] font-bold text-gold-deep">هدیهٔ روزانهٔ بازار</div>
                      <h3 className="font-display text-xl text-teal-deep">
                        +{fa(DAILY_GIFT_COINS)} سکه و {fa(DAILY_GIFT_HINTS)} چراغ راهنما
                      </h3>
                      <p className="font-body text-[11px] text-ink-soft">
                        {dailyClaimed
                          ? "هدیهٔ امروزت را گرفته‌ای؛ فردا دوباره سر بزن!"
                          : "همین حالا هدیهٔ رایگان امروزت را بردار."}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onClaimDaily}
                    disabled={dailyClaimed}
                    data-testid="claim-daily-btn"
                    className={cn(
                      "shrink-0 touch-manipulation rounded-xl px-5 py-3 font-body text-xs font-extrabold transition",
                      dailyClaimed
                        ? "cursor-default border border-gold-deep/25 bg-cream/70 text-ink-soft/70"
                        : "btn-gold"
                    )}
                  >
                    {dailyClaimed ? "دریافت شد" : "دریافت هدیه"}
                  </button>
                </div>

                <GoldDivider />

                {/* Star milestone chests */}
                <div className="grid gap-3 sm:grid-cols-2">
                  {starChests.map((chest) => {
                    const claimed = claimedChests.includes(chest.id);
                    const unlocked = stars >= chest.starsRequired;
                    const pct = Math.min(100, Math.round((stars / chest.starsRequired) * 100));
                    return (
                      <div
                        key={chest.id}
                        className={cn(
                          "rounded-2xl border p-4",
                          claimed
                            ? "border-[#ccb794] bg-[#f4e8d2]/70"
                            : unlocked
                              ? "border-gold bg-[#fffaf0] ring-2 ring-gold/30"
                              : "border-gold/30 bg-[#fffaf0]"
                        )}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-1 font-body text-[10px] font-bold text-gold-deep">
                              <StarIcon filled className="h-3.5 w-3.5 text-gold" />
                              {fa(stars)} / {fa(chest.starsRequired)} ستاره
                            </div>
                            <h4 className="mt-1 font-display text-lg text-teal-deep">{chest.title}</h4>
                          </div>
                          <span className="rounded-full bg-gold/15 px-2 py-0.5 font-body text-[10px] font-bold text-gold-deep">
                            +{fa(chest.coins)} سکه
                          </span>
                        </div>
                        <p className="mt-1 font-body text-[10px] text-ink-soft">
                          همراه با {fa(chest.hints)} چراغ راهنما
                          {chest.revealWords > 0 ? ` و ${fa(chest.revealWords)} طومار کشف واژه` : ""}
                        </p>
                        <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-[#e3d2b2]">
                          <div
                            className="h-full rounded-full bg-gradient-to-l from-gold-light to-gold transition-all"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => onClaimChest(chest)}
                          disabled={!unlocked || claimed}
                          className={cn(
                            "mt-3 w-full touch-manipulation rounded-xl py-2 font-body text-xs font-extrabold transition",
                            claimed
                              ? "cursor-default border border-teal/20 bg-teal/8 text-teal-deep"
                              : unlocked
                                ? "btn-gold"
                                : "cursor-not-allowed border border-[#d6c2a0] bg-[#ece0c9] text-ink-soft/60"
                          )}
                        >
                          {claimed
                            ? "دریافت شده"
                            : unlocked
                              ? "بازکردن صندوقچه"
                              : `${fa(chest.starsRequired - stars)} ستاره مانده`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
          <div className="border-t border-gold/25 bg-[#f5ebd6]/90 px-4 py-2.5">
            <CreatorLinks variant="compact" />
          </div>
        </div>
      </div>
    </div>
  );
}
