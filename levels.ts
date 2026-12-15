export type ChapterTheme = "bazaar" | "garden" | "bath" | "atelier";

export interface Level {
  id: string;
  chapterId: number;
  index: number;
  title: string;
  /** Multiset of tiles available on the tray. Duplicate letters are intentional. */
  letters: string[];
  /** Words that can be discovered in this level. */
  words: string[];
  starterLetters: number;
}

export interface Chapter {
  id: number;
  title: string;
  kicker: string;
  place: string;
  description: string;
  image: string;
  theme: ChapterTheme;
  character: {
    name: string;
    role: string;
    lines: string[];
    hintLine: string;
    winLine: string;
  };
  reward: number;
  levels: Level[];
}

function level(
  chapterId: number,
  index: number,
  title: string,
  letters: string,
  words: string
): Level {
  return {
    id: `${chapterId}-${index}`,
    chapterId,
    index,
    title,
    letters: Array.from(letters),
    words: words.split(" ").filter(Boolean),
    starterLetters: index <= 2 ? 2 : index <= 6 ? 1 : 0,
  };
}

export const chapters: Chapter[] = [
  {
    id: 1,
    title: "بازارِ بزرگ",
    kicker: "فصل یکم",
    place: "بازار وکیل، شیراز",
    description:
      "صدای سماور و عطر ادویه؛ حاج رحیم پشت حجره ایستاده و منتظر است تا واژه‌های بازار را کنار هم بچینی.",
    image: "./bazaar.jpg",
    theme: "bazaar",
    character: {
      name: "حاج رحیم",
      role: "پیرهٔ چای‌خانه",
      lines: [
        "بیا بنشین، یک استکان چای تازه دم داریم!",
        "بازار امروز پر از واژه‌های خوش‌عطر است.",
        "هر واژه‌ای که پیدا کنی، مثل یک سکه در کیسه است.",
        "شتاب نکن؛ بهترین معامله با حوصله بسته می‌شود.",
      ],
      hintLine: "بگذار یک حرف از حجرهٔ دلم را برایت نشان دهم.",
      winLine: "بارک‌الله! بازار را با هم آباد کردیم.",
    },
    reward: 500,
    levels: [
      level(1, 1, "بازار بزرگ", "بازار", "بازار باز بار راز زار"),
      level(1, 2, "نانوایی", "نانوا", "نان نوا وان"),
      level(1, 3, "چای‌خانه", "چایخانه", "چای خانه چانه خان"),
      level(1, 4, "حجرهٔ ترازو", "ترازو", "ترازو تراز وزارت تار راز"),
      level(1, 5, "کاسه و قند", "کاسهند", "کاسه سکه دانه کند"),
      level(1, 6, "سماور مسی", "سماور", "سماور مار سار رام"),
      level(1, 7, "عطر و ادویه", "عطرودیه", "عطر عود عید دوره دیو طرد"),
      level(1, 8, "زعفران", "زعفران", "زعفران عرفان فراز نار زار"),
      level(1, 9, "راستهٔ مسگرها", "مسگرها", "مسگر گره سرمه مار مگر"),
      level(1, 10, "شب بازار", "بازارش", "بازار باز بار راز زار"),
    ],
  },
  {
    id: 2,
    title: "گلستانِ سعدی",
    kicker: "فصل دوم",
    place: "گلستان سعدی، شیراز",
    description:
      "زیر سروهای بلند گلستان، استاد سرو با بیت‌هایی از سعدی تو را همراهی می‌کند تا واژه‌ها یکی‌یکی شکوفا شوند.",
    image: "./golestan.jpg",
    theme: "garden",
    character: {
      name: "استاد سرو",
      role: "باغبانِ شاعر",
      lines: [
        "باغ امروز آمادهٔ شنیدن واژه‌های توست.",
        "سعدی می‌گوید: هر گلی بویی دارد، هر واژه هم.",
        "آهسته قدم بزن؛ گل‌ها خوابند.",
        "یک نفس باغ، یک نفس واژه؛ همین است شعر.",
      ],
      hintLine: "این حرف را از میان برگ‌های نسترن بیرون می‌آورم.",
      winLine: "دُرّ دری! گلستان با قدم‌های تو خوش‌عطر شد.",
    },
    reward: 600,
    levels: [
      level(2, 1, "دروازهٔ باغ", "باغدرگ", "باغ برگ ابر بار"),
      level(2, 2, "سرو بلند", "سروبن", "سرو سبو سور نسر"),
      level(2, 3, "بلبل و گل", "بلبلگنر", "بلبل لگن برگ گل"),
      level(2, 4, "نسیم بهار", "نسیمبهار", "نسیم بهار ماهی سیم مهربان"),
      level(2, 5, "حکایت سعدی", "حکایتسعد", "حکایت سعدی دست کیست"),
      level(2, 6, "غنچه و بلبل", "غنچهبلبل", "غنچه بچه چله بلبل"),
      level(2, 7, "درخت و پرنده", "درختپرنده", "درخت پرده نرده دره پرنده"),
      level(2, 8, "آبشار و سنگ", "آبشارسنگ", "آبشار آشنا سنگ بار"),
      level(2, 9, "شب مهتابی", "مهتابش", "مهتاب ماه تاب بام شام"),
      level(2, 10, "گلستان آرام", "گلستانآمره", "گلستان ستاره راست سنگ تنگ نام"),
    ],
  },
  {
    id: 3,
    title: "حمامِ قجر",
    kicker: "فصل سوم",
    place: "حمام قجر، مشهد",
    description:
      "بخار گرم و کاشی‌های فیروزه‌ای؛ مشدی تقی رازی در دل واژه‌ها پنهان کرده و قول می‌دهد با حوصله کمک کند.",
    image: "./hammam.jpg",
    theme: "bath",
    character: {
      name: "مشدی تقی",
      role: "دلاکِ گرمابه",
      lines: [
        "خوش آمدی! کاشی‌های فیروزه‌ای امروز برق می‌زنند.",
        "بخار گرم است؛ واژه‌ها راحت‌تر از هم می‌شکافند.",
        "یک کاسهٔ داغ و یک واژهٔ تازه، چه چیز خوبی!",
        "هر حرف را مثل سنگ مرمر، صاف و روشن بچین.",
      ],
      hintLine: "از خزینهٔ گرمابه یک حرف برایت برمی‌دارم.",
      winLine: "بارک‌الله! گرمابه از واژه‌های تو عطر گرفت.",
    },
    reward: 700,
    levels: [
      level(3, 1, "خزینهٔ گرم", "خزینهگرم", "خزینه گرم ریز میز نرم"),
      level(3, 2, "بخار و کاشی", "بخارکاشی", "بخار کاشی شکر ریش یار کاش"),
      level(3, 3, "دلاک مهربان", "دلاکمهربان", "دلاک مهربان کمان نمد نام"),
      level(3, 4, "صابون و حوله", "صابونحولهل", "صابون حوله لوله صبح بله"),
      level(3, 5, "حوض فیروزه‌ای", "حوضفیروزه", "حوض فیروزه روز زهر حرف"),
      level(3, 6, "کوزهٔ آب", "کوزهآبرو", "کوزه کوه آب آبرو زور"),
      level(3, 7, "عطر عنبر", "عطرعنبره", "عطر عنبر رهبر طرب"),
      level(3, 8, "بخور و چوب", "بخورچوبدهس", "بخور چوب خوب سرد بچه"),
      level(3, 9, "ستون‌های مرمر", "ستونمرهمر", "ستون مرمر نرم هنر ترس"),
      level(3, 10, "گرمابهٔ قدیم", "گرمابهقدی", "گرمابه قدیم گربه مرید ماهی"),
    ],
  },
  {
    id: 4,
    title: "کارگاهِ پشتی",
    kicker: "فصل چهارم",
    place: "کارگاه بالش‌دوزی، یزد",
    description:
      "نخ و سوزن و نقش‌های رنگارنگ؛ استاد زینب روی ترمه، واژه‌ها را گلدوزی می‌کند و هر کشف تو را مثل یک گل می‌بیند.",
    image: "./embroidery.jpg",
    theme: "atelier",
    character: {
      name: "استاد زینب",
      role: "بانوی گلدوز",
      lines: [
        "بفرما! این نخ‌ها منتظر واژه‌های خوشرنگ تو هستند.",
        "هر واژه، یک گلِ تازه روی پشتی می‌شود.",
        "سوزن خوب، دعای آرام دارد؛ حرف هم همین‌طور.",
        "کمی صبر کن؛ نقش‌های قشنگ با یک نفس ساخته نمی‌شوند.",
      ],
      hintLine: "یک گل از حاشیهٔ پشتی را برایت باز می‌کنم.",
      winLine: "وه! گلدوزی امروز از دست تو حرف ندارد.",
    },
    reward: 800,
    levels: [
      level(4, 1, "سوزن و نخ", "سوزنخر", "سوزن سوز زور روز"),
      level(4, 2, "نقش گل", "نقشگله", "نقش نقشه گل گلشن"),
      level(4, 3, "رنگ و نخ", "رنگیشخق", "رنگ ریش نقش شیر"),
      level(4, 4, "ترمهٔ زری", "ترمهزین", "ترمه زری مهر تیر ریز"),
      level(4, 5, "ابریشم ناز", "ابریشمزن", "ابریشم ریش شیر بیمار زبان"),
      level(4, 6, "پارچهٔ رنگارنگ", "پارچهنگ", "پارچه پناه چنگ رنگ"),
      level(4, 7, "دختر و دوخت", "دخترونته", "دوخت دختر رخت تخت تنور"),
      level(4, 8, "گل‌دوزی", "گلدوزی", "گلدوزی دوزی دیگ زود لگد گل"),
      level(4, 9, "مروارید و آینه", "مرواریدآنه", "مروارید آینه دریا ماهی دیوار مرد"),
      level(4, 10, "کارگاه استاد", "کارگاهستد", "کارگاه استاد کارد راست دست کار"),
    ],
  },
];

export const allLevels = chapters.flatMap((chapter) => chapter.levels);

export function getChapter(chapterId: number): Chapter {
  return chapters.find((chapter) => chapter.id === chapterId) ?? chapters[0];
}

export function getLevel(levelId: string): Level {
  return allLevels.find((item) => item.id === levelId) ?? allLevels[0];
}

export function getLevelByIndex(chapterId: number, index: number): Level {
  const chapter = getChapter(chapterId);
  return chapter.levels[Math.min(Math.max(index, 0), chapter.levels.length - 1)];
}

export const totalLevels = allLevels.length;
