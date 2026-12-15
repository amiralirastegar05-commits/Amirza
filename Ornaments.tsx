import type { ReactNode, SVGProps } from "react";
import { cn } from "./cn";

type IconProps = SVGProps<SVGSVGElement>;

const base = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.7,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  viewBox: "0 0 24 24",
};

export function CoinIcon({ className, ...props }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={cn("h-5 w-5", className)} {...props}>
      <defs>
        <radialGradient id="coinGrad" cx="35%" cy="25%" r="80%">
          <stop offset="0%" stopColor="#fff3c4" />
          <stop offset="45%" stopColor="#f2c96a" />
          <stop offset="100%" stopColor="#b57d22" />
        </radialGradient>
      </defs>
      <circle cx="12" cy="12" r="10.4" fill="url(#coinGrad)" stroke="#8e611b" strokeWidth="1.1" />
      <circle cx="12" cy="12" r="7.6" fill="none" stroke="#fff6d6" strokeOpacity=".65" strokeWidth=".9" />
      <path
        d="M12 7.2l1.4 2.9 3.2.4-2.35 2.25.6 3.15L12 14.4l-2.85 1.5.6-3.15L7.4 10.5l3.2-.4z"
        fill="#8e611b"
        fillOpacity=".82"
      />
    </svg>
  );
}

export function StarIcon({ className, filled = false, ...props }: IconProps & { filled?: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={cn("h-5 w-5", className)}
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M12 3.3l2.5 5.4 5.9.7-4.4 4 1.2 5.8-5.2-2.9-5.2 2.9 1.2-5.8-4.4-4 5.9-.7z" />
    </svg>
  );
}

export function LockIcon({ className, ...props }: IconProps) {
  return (
    <svg {...base} className={cn("h-5 w-5", className)} {...props}>
      <rect x="4.5" y="10.5" width="15" height="10" rx="2.6" />
      <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
      <circle cx="12" cy="15.4" r="1.4" />
      <path d="M12 16.8v1.6" />
    </svg>
  );
}

export function LanternIcon({ className, ...props }: IconProps) {
  return (
    <svg {...base} className={cn("h-5 w-5", className)} {...props}>
      <path d="M12 2v3M9 5h6" />
      <path d="M7.4 8.4h9.2l1.2 7.2a3 3 0 0 1-3 3.4h-5.6a3 3 0 0 1-3-3.4z" />
      <path d="M9 8.4c0-1.9 1.4-3.4 3-3.4s3 1.5 3 3.4M10 19v2.5h4V19" />
      <path d="M12 10.5c1 1.2 1 2.4 0 3.6-1-1.2-1-2.4 0-3.6z" />
    </svg>
  );
}

export function TeaIcon({ className, ...props }: IconProps) {
  return (
    <svg {...base} className={cn("h-5 w-5", className)} {...props}>
      <path d="M5 9.5h11v4.2a5.5 5.5 0 0 1-11 0z" />
      <path d="M16 10.4h1.8a2.3 2.3 0 0 1 0 4.6H16" />
      <path d="M3.4 20.4h15.2M9 5.6c1-1 0-2 .6-3M12.6 5.6c1-1 0-2 .6-3" />
    </svg>
  );
}

export function BookIcon({ className, ...props }: IconProps) {
  return (
    <svg {...base} className={cn("h-5 w-5", className)} {...props}>
      <path d="M4 5.2c2.6-1.1 5.2-.8 8 1v13c-2.8-1.8-5.4-2.1-8-1z" />
      <path d="M20 5.2c-2.6-1.1-5.2-.8-8 1v13c2.8-1.8 5.4-2.1 8-1z" />
    </svg>
  );
}

export function MapIcon({ className, ...props }: IconProps) {
  return (
    <svg {...base} className={cn("h-5 w-5", className)} {...props}>
      <path d="M9 4.5l6 2 5-2v13l-5 2-6-2-5 2v-13z" />
      <path d="M9 4.5v13M15 6.5v13" />
    </svg>
  );
}

export function MusicIcon({ className, ...props }: IconProps) {
  return (
    <svg {...base} className={cn("h-5 w-5", className)} {...props}>
      <path d="M9 18V5.6l9-2v12.2" />
      <circle cx="6.4" cy="18" r="2.6" />
      <circle cx="15.4" cy="15.8" r="2.6" />
    </svg>
  );
}

export function SoundIcon({ className, muted = false, ...props }: IconProps & { muted?: boolean }) {
  return (
    <svg {...base} className={cn("h-5 w-5", className)} {...props}>
      <path d="M4 9.5h3.2L12 5.5v13L7.2 14.5H4z" />
      {muted ? (
        <path d="M16 9.5l5 5M21 9.5l-5 5" />
      ) : (
        <path d="M15.5 9a4.2 4.2 0 0 1 0 6M18.4 6.6a7.8 7.8 0 0 1 0 10.8" />
      )}
    </svg>
  );
}

export function HomeIcon({ className, ...props }: IconProps) {
  return (
    <svg {...base} className={cn("h-5 w-5", className)} {...props}>
      <path d="M4 10.6L12 4l8 6.6" />
      <path d="M6.2 9.4V20h11.6V9.4" />
      <path d="M10 20v-5.4h4V20" />
    </svg>
  );
}

export function ArrowIcon({ className, ...props }: IconProps) {
  return (
    <svg {...base} className={cn("h-5 w-5", className)} {...props}>
      <path d="M14.5 5.5L8 12l6.5 6.5" />
    </svg>
  );
}

export function PlayIcon({ className, ...props }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={cn("h-5 w-5", className)} {...props}>
      <path d="M8.6 5.2c0-.8.9-1.3 1.6-.9l9 6.2c.6.4.6 1.4 0 1.8l-9 6.2c-.7.4-1.6-.1-1.6-.9z" />
    </svg>
  );
}

export function SparkleIcon({ className, ...props }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={cn("h-5 w-5", className)} {...props}>
      <path d="M12 2.4l1.7 6.1 6.1 1.7-6.1 1.7L12 18l-1.7-6.1L4.2 10.2l6.1-1.7z" opacity=".9" />
      <path d="M19 15.4l.9 2.5 2.5.9-2.5.9-.9 2.5-.9-2.5-2.5-.9 2.5-.9z" opacity=".7" />
    </svg>
  );
}

export function CheckIcon({ className, ...props }: IconProps) {
  return (
    <svg {...base} strokeWidth={2.3} className={cn("h-5 w-5", className)} {...props}>
      <path d="M4.5 12.5l5 5L19.5 6.5" />
    </svg>
  );
}

export function ShuffleIcon({ className, ...props }: IconProps) {
  return (
    <svg {...base} className={cn("h-5 w-5", className)} {...props}>
      <path d="M16.5 4.5h4v4M20.5 4.5l-6.2 6.2M16.5 19.5h4v-4M20.5 19.5l-6.2-6.2M4 6h2.4l8.8 12h1.3M4 18h2.4l2.6-3.6" />
    </svg>
  );
}

export function BackspaceIcon({ className, ...props }: IconProps) {
  return (
    <svg {...base} className={cn("h-5 w-5", className)} {...props}>
      <path d="M9.4 5.4h11.1v13.2H9.4L3.2 12z" />
      <path d="M12.4 9.4l5 5.2M17.4 9.4l-5 5.2" />
    </svg>
  );
}

export function KeyIcon({ className, ...props }: IconProps) {
  return (
    <svg {...base} className={cn("h-5 w-5", className)} {...props}>
      <circle cx="8" cy="8" r="4" />
      <path d="M11 11l8.5 8.5M16 16l2-2M18.5 18.5l2-2" />
    </svg>
  );
}

export function ShopIcon({ className, ...props }: IconProps) {
  return (
    <svg {...base} className={cn("h-5 w-5", className)} {...props}>
      <path d="M4 9.5L5.5 4h13L20 9.5" />
      <path d="M3.5 9.5a2.6 2.6 0 0 0 5.1 0 2.6 2.6 0 0 0 6.8 0 2.6 2.6 0 0 0 5.1 0" />
      <path d="M5 11.5v8.5h14v-8.5" />
      <path d="M10 20v-4.5h4V20" />
    </svg>
  );
}

export function ScrollIcon({ className, ...props }: IconProps) {
  return (
    <svg {...base} className={cn("h-5 w-5", className)} {...props}>
      <path d="M7 4.5h10.5a2.5 2.5 0 0 1 2.5 2.5v10a2.5 2.5 0 0 1-2.5 2.5H7" />
      <path d="M7 4.5a2.5 2.5 0 0 0-2.5 2.5v10A2.5 2.5 0 0 0 7 19.5a2.5 2.5 0 0 0 2.5-2.5V7A2.5 2.5 0 0 0 7 4.5z" />
      <path d="M12.5 9h4M12.5 12.5h4M12.5 16h2.5" />
    </svg>
  );
}

export function GiftIcon({ className, ...props }: IconProps) {
  return (
    <svg {...base} className={cn("h-5 w-5", className)} {...props}>
      <rect x="3.5" y="9" width="17" height="11" rx="2" />
      <path d="M2.5 9h19M12 9v11" />
      <path d="M12 9C10.5 5 6 4.5 6 7c0 1.4 2.5 2 6 2zm0 0c1.5-4 6-4.5 6-2 0 1.4-2.5 2-6 2z" />
    </svg>
  );
}

export function CornerFlourish({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={cn("h-16 w-16 text-gold", className)} aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="1.4">
        <path d="M4 4h34M4 4v34" />
        <path d="M10 10h20M10 10v20" opacity=".65" />
        <path d="M14 42c14 0 28-14 28-28" />
        <path d="M42 14c-8 0-14 6-14 14 0 3 1 6 2 8" />
        <path d="M18 22c5 0 9-4 9-9" opacity=".8" />
        <circle cx="22" cy="22" r="2.4" fill="currentColor" stroke="none" />
        <path d="M40 40c8-4 14-12 14-22M40 40c-4-8-12-14-22-14" opacity=".5" />
      </g>
    </svg>
  );
}

export function GoldDivider({ className, icon = true }: { className?: string; icon?: boolean }) {
  return (
    <div className={cn("flex items-center gap-3", className)} aria-hidden="true">
      <span className="gold-line h-px flex-1 opacity-70" />
      {icon && (
        <span className="text-gold-deep">
          <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="currentColor">
            <path d="M12 1l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" />
          </svg>
        </span>
      )}
      <span className="gold-line h-px flex-1 opacity-70" />
    </div>
  );
}

export function OrnateFrame({
  children,
  className,
  innerClassName,
}: {
  children: ReactNode;
  className?: string;
  innerClassName?: string;
}) {
  return (
    <div
      className={cn(
        "relative rounded-[28px] border border-[#c49a52] bg-gradient-to-b from-[#0f757d] to-[#0a4c55] p-[6px] shadow-[0_28px_60px_-30px_rgba(30,20,8,.6)]",
        className
      )}
    >
      <div className="relative rounded-[22px] border border-[#eacb8b]/70 bg-gradient-to-b from-[#f9efd9] to-[#efdcbb] p-[5px]">
        <div className={cn("relative overflow-hidden rounded-[18px] bg-cream", innerClassName)}>{children}</div>
        <CornerFlourish className="pointer-events-none absolute -top-1 -left-1 h-10 w-10 rotate-90 text-gold-deep/80" />
        <CornerFlourish className="pointer-events-none absolute -top-1 -right-1 h-10 w-10 text-gold-deep/80" />
        <CornerFlourish className="pointer-events-none absolute -bottom-1 -right-1 h-10 w-10 -rotate-90 text-gold-deep/80" />
        <CornerFlourish className="pointer-events-none absolute -bottom-1 -left-1 h-10 w-10 rotate-180 text-gold-deep/80" />
      </div>
    </div>
  );
}

export function CoinChip({
  amount,
  className,
  onClick,
  label,
}: {
  amount: number | string;
  className?: string;
  onClick?: () => void;
  label?: string;
}) {
  const Comp = onClick ? "button" : "div";
  return (
    <Comp
      onClick={onClick}
      aria-label={label}
      className={cn(
        "inline-flex items-center gap-2 rounded-full border border-[#9d7228]/70 bg-gradient-to-b from-[#4c2f17] to-[#38200e] px-3 py-1.5 text-cream shadow-[inset_0_1px_0_rgba(255,255,255,.18),0_4px_10px_-4px_rgba(0,0,0,.6)]",
        onClick && "transition hover:brightness-110",
        className
      )}
    >
      <CoinIcon className="h-5 w-5 drop-shadow" />
      <span className="font-body text-sm font-bold tabular-nums tracking-wide">
        {typeof amount === "number" ? amount.toLocaleString("fa-IR") : amount}
      </span>
    </Comp>
  );
}

export function Stars({ count, className, size = "md" }: { count: number; className?: string; size?: "sm" | "md" | "lg" }) {
  const dims = size === "lg" ? "h-7 w-7" : size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4";
  return (
    <div className={cn("flex items-center gap-0.5", className)} aria-label={`${count} ستاره`}>
      {[0, 1, 2].map((index) => (
        <StarIcon
          key={index}
          filled={index < count}
          className={cn(dims, index < count ? "text-gold drop-shadow-[0_1px_2px_rgba(120,80,10,.35)]" : "text-[#b8a486]/60")}
        />
      ))}
    </div>
  );
}

export function BrandMark({ className }: { className?: string }) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <div className="relative grid h-11 w-11 place-items-center rounded-xl border border-[#e8c98b]/80 bg-gradient-to-b from-[#127f86] to-[#084a53] shadow-[inset_0_1px_0_rgba(255,255,255,.3),0_6px_14px_-6px_rgba(0,0,0,.5)]">
        <svg viewBox="0 0 32 32" className="h-7 w-7 text-gold-light" fill="none" stroke="currentColor" strokeWidth="1.4">
          <path d="M16 3.5l3.2 8.3 8.3 3.2-8.3 3.2-3.2 8.3-3.2-8.3L4.5 15l8.3-3.2z" />
          <circle cx="16" cy="15" r="2" fill="currentColor" />
        </svg>
      </div>
      <div className="leading-none">
        <div className="font-display text-2xl text-teal-deep">واژه‌ستان</div>
        <div className="mt-0.5 font-body text-[10px] tracking-[0.22em] text-gold-deep/80">بازی واژه‌های ایرانی</div>
      </div>
    </div>
  );
}

export function SectionKicker({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("flex items-center justify-center gap-2 text-gold-deep", className)}>
      <span className="h-px w-8 bg-gold-deep/40" />
      <SparkleIcon className="h-3.5 w-3.5" />
      <span className="font-body text-xs font-bold tracking-[0.18em]">{children}</span>
      <span className="h-px w-8 bg-gold-deep/40" />
    </div>
  );
}
