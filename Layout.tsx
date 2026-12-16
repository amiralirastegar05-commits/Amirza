import { useState } from "react";
import { chapters } from "./levels";
import {
  BrandMark,
  CoinChip,
  HomeIcon,
  MapIcon,
  MusicIcon,
  ShopIcon,
  SoundIcon,
  BookIcon,
  TeaIcon,
  GoldDivider,
} from "./Ornaments";
import { cn } from "./cn";

export const CREATOR_CHANNELS = [
  { name: "کانال پارسانو", shortName: "پارسانو", href: "https://eitaa.com/parsanoo_ai", role: "طراحی و توسعه" },
  { name: "کانال علی گراف", shortName: "علی گراف", href: "https://eitaa.com/Ali_Grapph", role: "طراحی و گرافیک" },
] as const;

function ChannelIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21.5 3.5 10.5 14.5" />
      <path d="M21.5 3.5 14.5 21 10.5 14.5 3.5 10.5 21.5 3.5Z" />
    </svg>
  );
}

export function CreatorLinks({
  variant = "compact",
  className,
}: {
  variant?: "footer" | "card" | "compact" | "dark-compact";
  className?: string;
}) {
  if (variant === "footer") {
    return (
      <div className={cn("flex flex-col items-center gap-3", className)}>
        <div className="font-body text-xs font-bold tracking-[0.06em] text-cream/85 sm:text-sm">
          کانال‌های سازندگان واژه‌ستان در ایتا
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3">
          {CREATOR_CHANNELS.map((ch) => (
            <a
              key={ch.href}
              href={ch.href}
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex min-w-[196px] items-center justify-center gap-2.5 rounded-2xl border border-gold/55 bg-gradient-to-b from-[#0d626a]/95 to-[#06363f]/95 px-5 py-3 text-gold-light shadow-[0_12px_28px_-14px_rgba(0,0,0,.7)] transition duration-200 hover:-translate-y-0.5 hover:border-gold-light hover:from-[#12747d] hover:to-[#08454f] hover:text-white"
            >
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl border border-gold/40 bg-gold/15 text-gold-light transition group-hover:bg-gold group-hover:text-[#3b230d]">
                <ChannelIcon className="h-4 w-4" />
              </span>
              <span className="flex flex-col text-right leading-tight">
                <span className="font-display text-base font-bold sm:text-lg">{ch.name}</span>
                <span className="font-body text-[10px] font-medium text-cream/65">{ch.role} · ایتا</span>
              </span>
            </a>
          ))}
        </div>
      </div>
    );
  }

  if (variant === "card") {
    return (
      <div
        className={cn(
          "rounded-2xl border border-gold/45 bg-gradient-to-l from-[#fff7e4] to-[#f7ebd0] p-4 shadow-[0_12px_26px_-22px_rgba(63,38,14,.55)]",
          className
        )}
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <div className="font-body text-[10px] font-bold tracking-[0.12em] text-gold-deep">
              همراهی با سازندگان
            </div>
            <div className="mt-0.5 font-display text-base text-teal-deep sm:text-lg">
              دنبال کردن کانال‌های پارسانو و علی گراف
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {CREATOR_CHANNELS.map((ch) => (
              <a
                key={ch.href}
                href={ch.href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-teal/25 bg-[#064049] px-3.5 py-2 font-body text-xs font-bold text-gold-light shadow-sm transition hover:-translate-y-0.5 hover:bg-teal-deep hover:text-white"
              >
                <ChannelIcon className="h-3.5 w-3.5 shrink-0" />
                <span>{ch.name}</span>
              </a>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const isDark = variant === "dark-compact";
  return (
    <div className={cn("flex flex-wrap items-center justify-center gap-2", className)}>
      <span className={cn("font-body text-[11px] font-bold", isDark ? "text-cream/75" : "text-ink-soft")}>
        سازندگان:
      </span>
      {CREATOR_CHANNELS.map((ch) => (
        <a
          key={ch.href}
          href={ch.href}
          target="_blank"
          rel="noopener noreferrer"
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-body text-[11px] font-bold transition",
            isDark
              ? "border-gold/45 bg-teal-deep/80 text-gold-light hover:border-gold-light hover:text-white"
              : "border-gold/55 bg-[#fffaf0] text-teal-deep hover:border-teal/50 hover:bg-teal hover:text-cream"
          )}
        >
          <ChannelIcon className="h-3 w-3 shrink-0" />
          <span>{ch.name}</span>
        </a>
      ))}
    </div>
  );
}

export interface HeaderProps {
  coins: number;
  sound: boolean;
  music: boolean;
  shopBadge?: number;
  onToggleSound: () => void;
  onToggleMusic: () => void;
  onNavigate: (target: "home" | "chapters") => void;
  onOpenShop: () => void;
  onHelp: () => void;
  compact?: boolean;
}

export function SiteHeader({
  coins,
  sound,
  music,
  shopBadge = 0,
  onToggleSound,
  onToggleMusic,
  onNavigate,
  onOpenShop,
  onHelp,
  compact = false,
}: HeaderProps) {
  const [open, setOpen] = useState(false);
  const navLinks = [
    { label: "خانه", icon: HomeIcon, action: () => onNavigate("home"), badge: 0 },
    { label: "فصل‌ها", icon: MapIcon, action: () => onNavigate("chapters"), badge: 0 },
    { label: "فروشگاه", icon: ShopIcon, action: onOpenShop, badge: shopBadge },
    { label: "راهنمای بازی", icon: BookIcon, action: onHelp, badge: 0 },
  ];

  return (
    <header className="relative z-30">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-4 sm:px-8">
        <button onClick={() => onNavigate("home")} className="shrink-0 text-right" aria-label="خانهٔ واژه‌ستان">
          <BrandMark />
        </button>

        {!compact && (
          <nav className="hidden items-center gap-1 rounded-full border border-[#d3b782]/60 bg-[#fff9ec]/70 p-1.5 shadow-[inset_0_1px_0_#fff] backdrop-blur md:flex">
            {navLinks.map((link) => (
              <button
                key={link.label}
                onClick={link.action}
                className="relative rounded-full px-4 py-2 font-body text-sm font-semibold text-ink-soft transition hover:bg-teal/10 hover:text-teal-deep"
              >
                {link.label}
                {link.badge > 0 && (
                  <span className="mr-1.5 inline-grid h-4 min-w-[16px] place-items-center rounded-full bg-rose px-1 text-[9px] font-extrabold text-cream">
                    {link.badge.toLocaleString("fa-IR")}
                  </span>
                )}
              </button>
            ))}
          </nav>
        )}

        <div className="flex items-center gap-2">
          <CoinChip amount={coins} label="سکه‌های شما — باز کردن فروشگاه" className="scale-95" onClick={onOpenShop} />
          <div className="hidden items-center gap-1 rounded-full border border-[#c9ac79] bg-[#fff9ec]/75 p-1 sm:flex">
            <button
              onClick={onToggleSound}
              aria-label={sound ? "خاموش کردن صدا" : "روشن کردن صدا"}
              className={cn(
                "grid h-8 w-8 place-items-center rounded-full transition",
                sound ? "bg-teal text-cream" : "text-ink-soft/60 hover:bg-teal/10"
              )}
            >
              <SoundIcon muted={!sound} className="h-4 w-4" />
            </button>
            <button
              onClick={onToggleMusic}
              aria-label={music ? "خاموش کردن موسیقی" : "روشن کردن موسیقی"}
              className={cn(
                "grid h-8 w-8 place-items-center rounded-full transition",
                music ? "bg-gold text-ink" : "text-ink-soft/60 hover:bg-gold/15"
              )}
            >
              <MusicIcon className="h-4 w-4" />
            </button>
          </div>
          <button
            onClick={() => setOpen((value) => !value)}
            className="grid h-9 w-9 place-items-center rounded-full border border-[#c9ac79] bg-[#fff9ec]/80 text-teal-deep md:hidden"
            aria-label="فهرست"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          </button>
        </div>
      </div>
      {open && (
        <div className="mx-4 mb-3 rounded-2xl border border-[#d3b782]/70 bg-[#fff9ec]/95 p-2 shadow-xl md:hidden">
          {navLinks.map((link) => (
            <button
              key={link.label}
              onClick={() => {
                link.action();
                setOpen(false);
              }}
              className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-right font-body text-sm font-semibold text-ink-soft hover:bg-teal/10"
            >
              <link.icon className="h-4 w-4 text-teal" />
              {link.label}
            </button>
          ))}
          <div className="mt-1 flex gap-2 border-t border-[#d3b782]/50 p-2">
            <button onClick={onToggleSound} className="chip-button">
              <SoundIcon muted={!sound} className="h-4 w-4" /> صدا
            </button>
            <button onClick={onToggleMusic} className="chip-button">
              <MusicIcon className="h-4 w-4" /> موسیقی
            </button>
          </div>
          <div className="border-t border-[#d3b782]/40 px-2 pb-1.5 pt-2.5">
            <CreatorLinks variant="compact" />
          </div>
        </div>
      )}
    </header>
  );
}

export function SiteFooter({ onHelp }: { onHelp: () => void }) {
  return (
    <footer className="relative mt-16 overflow-hidden border-t border-gold/25 bg-teal-night text-cream/80">
      <div className="leaf-pattern absolute inset-0 opacity-20" aria-hidden="true" />
      <div className="relative mx-auto flex max-w-7xl flex-col gap-6 px-5 py-10 sm:px-8 md:flex-row md:items-center md:justify-between">
        <div className="max-w-sm space-y-3">
          <BrandMark className="[&>div_>div]:text-gold-light [&>div_>div:last-child]:text-cream/60" />
          <p className="font-body text-xs leading-6 text-cream/60">
            واژه‌ستان، سفری آرام میان حروف فارسی است؛ ساخته‌شده با عشق به زبان، بازار، باغ و هنر ایرانی.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 font-body text-xs">
          <button onClick={onHelp} className="transition hover:text-gold-light">
            راهنمای بازی
          </button>
          <button onClick={onHelp} className="transition hover:text-gold-light">
            قواعد سکه و ستاره
          </button>
          <span className="flex items-center gap-1.5 text-cream/50">
            <TeaIcon className="h-4 w-4 text-gold" /> با چای و حوصله ساخته شد
          </span>
        </div>
      </div>
      <div className="relative border-t border-cream/15 bg-[#021e23]/45 px-4 py-6 text-center">
        <CreatorLinks variant="footer" />
        <div className="mt-4 font-body text-[10px] tracking-[0.14em] text-cream/45">
          واژه‌ستان · نسخهٔ {chapters.length.toLocaleString("fa-IR")} فصل · ۱۴۰۴
        </div>
      </div>
    </footer>
  );
}

export function HelpModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#041f24]/70 p-0 backdrop-blur-sm sm:items-center sm:p-6" onClick={onClose}>
      <div
        className="relative max-h-[88vh] w-full max-w-lg overflow-y-auto rounded-t-[28px] border border-gold/40 bg-cream p-6 shadow-2xl sm:rounded-[28px]"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-display text-2xl text-teal-deep">راهنمای واژه‌ستان</h3>
          <button onClick={onClose} className="grid h-8 w-8 place-items-center rounded-full bg-teal/10 text-teal-deep">
            ✕
          </button>
        </div>
        <GoldDivider className="mb-5" />
        <div className="space-y-4 font-body text-sm leading-7 text-ink-soft">
          <p>
            <strong className="text-ink">۱. یک خانه از جدول را انتخاب کن.</strong> خانه‌های طلایی، واژهٔ فعال را نشان
            می‌دهند. اگر روی خانهٔ مشترک بزنی، جهت واژه عوض می‌شود.
          </p>
          <p>
            <strong className="text-ink">۲. حروف را روی سینی دایره‌ای به هم وصل کن.</strong> انگشت یا نشانگر را از یک
            حرف روی سینی مسی بکش و به حروف دیگر وصل کن؛ با رها کردن، واژه بررسی می‌شود. می‌توانی روی حرف‌ها کلیک یا تایپ
            هم بکنی و با Enter ثبت کنی. دکمهٔ میانی «بچرخون» جای حروف را عوض می‌کند.
          </p>
          <p>
            <strong className="text-ink">۳. با صفحه‌کلید هم می‌توانی بنویسی.</strong> حرف‌های فارسی را تایپ کن؛
            Enter بررسی می‌کند، Backspace حرف آخر را پاک می‌کند و Escape انتخاب را می‌بندد.
          </p>
          <p>
            <strong className="text-ink">۴. همهٔ واژه‌های مرحله را پیدا کن.</strong> با هر واژه سکه می‌گیری. «چراغ
            راهنما» با ۲۵ سکه یک حرف را آشکار می‌کند. هر چه کمتر کمک بگیری، ستارهٔ بیشتری می‌گیری.
          </p>
          <p>
            <strong className="text-ink">۵. فصل‌ها را پس از پایان فصل پیشین باز کن.</strong> اگر عجله داری، می‌توانی
            فصل بعد را با سکه باز کنی. نزدیک پایان فصل، جایزهٔ ویژهٔ همان فصل به تو داده می‌شود.
          </p>
        </div>
        <CreatorLinks variant="card" className="mt-5" />
        <button onClick={onClose} className="btn-gold mt-5 w-full rounded-xl py-3 font-body text-sm font-bold">
          متوجه شدم
        </button>
      </div>
    </div>
  );
}

export function Toast({ message, tone = "teal" }: { message: string; tone?: "teal" | "gold" | "rose" }) {
  const tones = {
    teal: "bg-teal-deep text-cream border-gold/40",
    gold: "bg-[#f7e6bd] text-ink border-gold-deep/40",
    rose: "bg-[#8f3a2e] text-cream border-gold/30",
  };
  return (
    <div className="pointer-events-none fixed inset-x-0 top-4 z-[60] flex justify-center px-4">
      <div
        className={cn(
          "animate-pop rounded-full border px-5 py-2.5 font-body text-sm font-semibold shadow-xl",
          tones[tone]
        )}
      >
        {message}
      </div>
    </div>
  );
}
