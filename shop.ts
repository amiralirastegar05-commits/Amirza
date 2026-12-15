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

export const DAILY_GIFT_COINS = 150;
export const DAILY_GIFT_HINTS = 1;

export const shopItems: ShopItem[] = [
  {
    id: "hint-1",
    title: "چراغ راهنما",
    subtitle: "یک حرف پنهان از جدول را در لحظه روشن می‌کند.",
    price: 45,
    icon: "lantern",
    grant: { hints: 1 },
  },
  {
    id: "hint-5",
    title: "بستهٔ ۵ چراغ",
    subtitle: "بهترین انتخاب برای مراحل طولانی‌تر با تخفیف ۲۰٪.",
    badge: "پرفروش",
    price: 180,
    icon: "lantern",
    grant: { hints: 5 },
  },
  {
    id: "hint-12",
    title: "فانوس‌دان بزرگ",
    subtitle: "۱۲ چراغ راهنما برای عبور بی‌دغدغه از فصل‌های سخت.",
    badge: "به‌صرفه",
    price: 380,
    icon: "lantern",
    grant: { hints: 12 },
  },
  {
    id: "reveal-1",
    title: "طومار کشف واژه",
    subtitle: "یک واژهٔ کامل و حل‌نشده را یک‌جا در جدول آشکار می‌کند.",
    price: 110,
    icon: "scroll",
    grant: { revealWords: 1 },
  },
  {
    id: "reveal-3",
    title: "بستهٔ ۳ طومار",
    subtitle: "سه طومار کامل برای لحظه‌هایی که واژهٔ آخر گره می‌خورد.",
    badge: "ویژه",
    price: 270,
    icon: "scroll",
    grant: { revealWords: 3 },
  },
  {
    id: "first-1",
    title: "نورِ سرآغاز",
    subtitle: "حرف نخستِ همهٔ واژه‌های حل‌نشدهٔ مرحله را نشان می‌دهد.",
    badge: "تازه",
    price: 150,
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
    price: 350,
    swatch: "radial-gradient(circle at 35% 30%, #4ec5cb, #0f7680 62%, #063d44)",
    accent: "#9ff5f0",
  },
  {
    id: "jade",
    title: "مرمرِ شیراز",
    subtitle: "سنگ یشم آرام و برنج عتیقه، الهام‌گرفته از باغ ارم",
    price: 420,
    swatch: "radial-gradient(circle at 35% 30%, #6cb387, #2d6f4b 62%, #143d27)",
    accent: "#d6f7be",
  },
  {
    id: "lapis",
    title: "لاجوردِ اصفهان",
    subtitle: "کاشی لاجوردی شب‌های نقش جهان با ورق طلا",
    price: 500,
    swatch: "radial-gradient(circle at 35% 30%, #4e73c7, #1c3272 62%, #0c173c)",
    accent: "#ffdf8c",
  },
];

export const starChests: StarChest[] = [
  {
    id: "stars-10",
    starsRequired: 10,
    title: "صندوقچهٔ ۱۰ ستاره",
    coins: 250,
    hints: 2,
    revealWords: 0,
  },
  {
    id: "stars-30",
    starsRequired: 30,
    title: "صندوقچهٔ ۳۰ ستاره",
    coins: 500,
    hints: 3,
    revealWords: 1,
  },
  {
    id: "stars-75",
    starsRequired: 75,
    title: "صندوقچهٔ ۷۵ ستاره",
    coins: 900,
    hints: 5,
    revealWords: 2,
  },
  {
    id: "stars-150",
    starsRequired: 150,
    title: "گنجینهٔ ۱۵۰ ستاره",
    coins: 1500,
    hints: 8,
    revealWords: 3,
  },
];
