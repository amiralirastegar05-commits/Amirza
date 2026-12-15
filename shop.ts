import type { Inventory, TrayThemeId } from "./storage";

export interface ShopItem {
  id: string;
  title: string;
  subtitle: string;
  badge?: string;
  price: number;
  icon: "lantern" | "scroll" | "sparkle";
  grant: Partial<Inventory>;
}

export interface TrayThemeItem {
  id: TrayThemeId;
  title: string;
  subtitle: string;
  price: number;
  swatch: string;
  accent: string;
}

export interface StarChest {
  id: string;
  starsRequired: number;
  title: string;
  coins: number;
  hints: number;
  revealWords: number;
}

export const HINT_COST = 25;
export const DAILY_GIFT_COINS = 40;
export const DAILY_GIFT_HINTS = 1;

export const shopItems: ShopItem[] = [
  {
    id: "hint-1",
    title: "چراغ راهنما",
    subtitle: "یک حرف پنهان از جدول را در لحظه روشن می‌کند.",
    price: 25,
    icon: "lantern",
    grant: { hints: 1 },
  },
  {
    id: "hint-5",
    title: "بستهٔ ۵ چراغ",
    subtitle: "انتخاب مناسب برای فصل‌های میانی با ۲۰٪ تخفیف.",
    badge: "پرفروش",
    price: 100,
    icon: "lantern",
    grant: { hints: 5 },
  },
  {
    id: "hint-12",
    title: "فانوس‌دان بزرگ",
    subtitle: "۱۲ چراغ راهنما برای عبور مطمئن از مراحل دشوار.",
    badge: "به‌صرفه",
    price: 210,
    icon: "lantern",
    grant: { hints: 12 },
  },
  {
    id: "reveal-1",
    title: "طومار کشف واژه",
    subtitle: "یک واژهٔ کامل و حل‌نشده را یک‌جا در جدول آشکار می‌کند.",
    price: 65,
    icon: "scroll",
    grant: { revealWords: 1 },
  },
  {
    id: "reveal-3",
    title: "بستهٔ ۳ طومار",
    subtitle: "سه طومار کامل برای لحظه‌هایی که واژهٔ آخر گره می‌خورد.",
    badge: "ویژه",
    price: 160,
    icon: "scroll",
    grant: { revealWords: 3 },
  },
  {
    id: "first-1",
    title: "نورِ سرآغاز",
    subtitle: "حرف نخستِ همهٔ واژه‌های حل‌نشدهٔ مرحله را نشان می‌دهد.",
    badge: "تازه",
    price: 85,
    icon: "sparkle",
    grant: { firstLetters: 1 },
  },
];

export const trayThemes: TrayThemeItem[] = [
  {
    id: "copper",
    title: "مسیِ کهن",
    subtitle: "سینی کلاسیک بازار وکیل با درخشش طلایی",
    price: 0,
    swatch: "radial-gradient(circle at 35% 30%, #d89b66, #8f5228 65%, #4e260e)",
    accent: "#f4d996",
  },
  {
    id: "turquoise",
    title: "فیروزهٔ نیشابور",
    subtitle: "مینای فیروزه‌ای با حاشیهٔ نقره‌فام و خط اتصال آبی روشن",
    price: 180,
    swatch: "radial-gradient(circle at 35% 30%, #4ec5cb, #0f7680 62%, #063d44)",
    accent: "#9ff5f0",
  },
  {
    id: "jade",
    title: "مرمرِ شیراز",
    subtitle: "سنگ یشم آرام و برنج عتیقه، الهام‌گرفته از باغ ارم",
    price: 220,
    swatch: "radial-gradient(circle at 35% 30%, #6cb387, #2d6f4b 62%, #143d27)",
    accent: "#d6f7be",
  },
  {
    id: "lapis",
    title: "لاجوردِ اصفهان",
    subtitle: "کاشی لاجوردی شب‌های نقش جهان با ورق طلا",
    price: 280,
    swatch: "radial-gradient(circle at 35% 30%, #4e73c7, #1c3272 62%, #0c173c)",
    accent: "#ffdf8c",
  },
];

export const starChests: StarChest[] = [
  {
    id: "stars-15",
    starsRequired: 15,
    title: "صندوقچهٔ ۱۵ ستاره",
    coins: 75,
    hints: 2,
    revealWords: 0,
  },
  {
    id: "stars-45",
    starsRequired: 45,
    title: "صندوقچهٔ ۴۵ ستاره",
    coins: 140,
    hints: 3,
    revealWords: 1,
  },
  {
    id: "stars-100",
    starsRequired: 100,
    title: "صندوقچهٔ ۱۰۰ ستاره",
    coins: 250,
    hints: 4,
    revealWords: 1,
  },
  {
    id: "stars-250",
    starsRequired: 250,
    title: "گنجینهٔ ۲۵۰ ستاره",
    coins: 420,
    hints: 6,
    revealWords: 2,
  },
  {
    id: "stars-500",
    starsRequired: 500,
    title: "تاج‌گنج ۵۰۰ ستاره",
    coins: 700,
    hints: 10,
    revealWords: 3,
  },
];
