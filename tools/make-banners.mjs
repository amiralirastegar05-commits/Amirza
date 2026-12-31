/**
 * واژه‌ستان — Myket listing banners (16:9, 1920x1080)
 * Renders AI key-art backgrounds + authentic Persian typography / glass UI chrome.
 * Usage: node tools/make-banners.mjs [--only=02]
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { Resvg } from "@resvg/resvg-js";

const W = 1920;
const H = 1080;
const ROOT = path.resolve(import.meta.dirname, "..");
const RAW = path.join(ROOT, "myket/raw/1920");
const OUT = path.join(ROOT, "myket/listing");

const FONTS = [
  path.join(ROOT, "tools/fonts/Lalezar-Regular.ttf"),
  path.join(ROOT, "node_modules/vazir-font/dist/Vazir-Bold.ttf"),
  path.join(ROOT, "node_modules/vazir-font/dist/Vazir-Medium.ttf"),
  path.join(ROOT, "node_modules/vazir-font/dist/Vazir-Regular.ttf"),
  path.join(ROOT, "node_modules/vazir-font/dist/Vazir-Light.ttf"),
];

const RESVG_OPTS = {
  font: { fontFiles: FONTS, loadSystemFonts: false, defaultFontFamily: "Vazir" },
  fitTo: { mode: "width", value: W },
};

/** Display font used by the game brand (Lalezar) / body font (Vazir). */
const F = {
  display: (size) => ({ family: "Lalezar", size, weight: 400 }),
  bold: (size) => ({ family: "Vazir", size, weight: 700 }),
  medium: (size) => ({ family: "Vazir", size, weight: 500 }),
  light: (size) => ({ family: "Vazir", size, weight: 300 }),
};

const esc = (s) =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/* ------------------------------------------------------------------ measure */

const measureCache = new Map();
let tmpId = 0;

/** Tight ink bounds of a Persian string, measured with the same engine that renders. */
function measure(str, o) {
  const key = `${o.family}|${o.weight}|${o.size}|${str}`;
  if (measureCache.has(key)) return measureCache.get(key);
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="2600" height="400">` +
    `<rect width="2600" height="400" fill="#000000"/>` +
    `<text x="60" y="270" direction="rtl" font-family="${o.family}" font-size="${o.size}" ` +
    `font-weight="${o.weight}" fill="#ffffff">${esc(str)}</text></svg>`;
  const png = new Resvg(svg, { ...RESVG_OPTS, fitTo: { mode: "width", value: 2600 } })
    .render()
    .asPng();
  const tmp = `/tmp/measure-${process.pid}-${tmpId++}.png`;
  fs.writeFileSync(tmp, png);
  let info = "";
  try {
    info = execFileSync("convert", [tmp, "-fuzz", "2%", "-trim", "-format", "%wx%h+%X+%Y", "info:"], {
      encoding: "utf8",
    }).trim();
  } finally {
    fs.unlinkSync(tmp);
  }
  const m = /^(\d+)x(\d+)\+(\d+)\+(\d+)$/.exec(info);
  const out = m ? { w: +m[1], h: +m[2], x: +m[3], y: +m[4] } : { w: str.length * o.size * 0.5, h: o.size, x: 0, y: 0 };
  measureCache.set(key, out);
  return out;
}

/* ------------------------------------------------------------------- text */

/**
 * place text; align: "center" (x = centre), "right" (x = right edge), "left" (x = left edge)
 */
function text(x, y, str, o, opts = {}) {
  const { align = "center", fill = "#fbf3e1", opacity = 1, shadow = false } = opts;
  const box = measure(str, o);
  const cx = align === "left" ? x + box.w / 2 : align === "right" ? x - box.w / 2 : x;
  const filt = shadow ? ` filter="url(#inkShadow)"` : "";
  return (
    `<text x="${cx.toFixed(1)}" y="${y}" direction="rtl" text-anchor="middle"` +
    ` font-family="${o.family}" font-size="${o.size}" font-weight="${o.weight}"` +
    ` fill="${fill}" fill-opacity="${opacity}"${filt}>${esc(str)}</text>`
  );
}

/* ------------------------------------------------------------------- defs */

function defs(bgDataUri) {
  return `<defs>
  <image id="bg" href="${bgDataUri}" width="${W}" height="${H}"/>
  <linearGradient id="goldText" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#fdf3d8"/><stop offset="0.45" stop-color="#f4d996"/>
    <stop offset="0.75" stop-color="#d9a84e"/><stop offset="1" stop-color="#a9761f"/>
  </linearGradient>
  <linearGradient id="tealText" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#e8fbf8"/><stop offset="1" stop-color="#7fd4d0"/>
  </linearGradient>
  <linearGradient id="panelTint" x1="0" y1="0" x2="0.35" y2="1">
    <stop offset="0" stop-color="#0b4c55" stop-opacity="0.62"/>
    <stop offset="0.55" stop-color="#062f37" stop-opacity="0.70"/>
    <stop offset="1" stop-color="#04222a" stop-opacity="0.78"/>
  </linearGradient>
  <linearGradient id="panelStroke" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#f7e8c4" stop-opacity="0.55"/>
    <stop offset="0.35" stop-color="#d9a84e" stop-opacity="0.30"/>
    <stop offset="0.7" stop-color="#9ff5f0" stop-opacity="0.35"/>
    <stop offset="1" stop-color="#f4d996" stop-opacity="0.50"/>
  </linearGradient>
  <linearGradient id="panelSpec" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#ffffff" stop-opacity="0.30"/>
    <stop offset="0.18" stop-color="#ffffff" stop-opacity="0.05"/>
    <stop offset="1" stop-color="#ffffff" stop-opacity="0"/>
  </linearGradient>
  <linearGradient id="goldBar" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#a9761f" stop-opacity="0"/><stop offset="0.5" stop-color="#f4d996"/>
    <stop offset="1" stop-color="#a9761f" stop-opacity="0"/>
  </linearGradient>
  <linearGradient id="scrimTop" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#02171c" stop-opacity="0.70"/>
    <stop offset="1" stop-color="#02171c" stop-opacity="0"/>
  </linearGradient>
  <linearGradient id="scrimBottom" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#02171c" stop-opacity="0"/>
    <stop offset="1" stop-color="#02171c" stop-opacity="0.78"/>
  </linearGradient>
  <radialGradient id="vignette" cx="0.5" cy="0.48" r="0.78">
    <stop offset="0.55" stop-color="#000000" stop-opacity="0"/>
    <stop offset="1" stop-color="#010f13" stop-opacity="0.60"/>
  </radialGradient>
  <linearGradient id="chipGold" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#f7e8c4" stop-opacity="0.95"/><stop offset="1" stop-color="#d9a84e" stop-opacity="0.92"/>
  </linearGradient>
  <linearGradient id="chipTeal" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#0e6c74" stop-opacity="0.85"/><stop offset="1" stop-color="#06323a" stop-opacity="0.9"/>
  </linearGradient>
  <filter id="frost" x="-8%" y="-8%" width="116%" height="116%">
    <feGaussianBlur stdDeviation="15"/>
  </filter>
  <filter id="frostSoft" x="-8%" y="-8%" width="116%" height="116%">
    <feGaussianBlur stdDeviation="9"/>
  </filter>
  <filter id="inkShadow" x="-20%" y="-20%" width="140%" height="140%">
    <feDropShadow dx="0" dy="5" stdDeviation="9" flood-color="#01161a" flood-opacity="0.85"/>
  </filter>
  <filter id="chipShadow" x="-30%" y="-30%" width="160%" height="160%">
    <feDropShadow dx="0" dy="4" stdDeviation="7" flood-color="#01161a" flood-opacity="0.55"/>
  </filter>
</defs>
<use href="#bg"/>`;
}

/* ------------------------------------------------------------- glass panel */

let clipId = 0;
function panel({ x, y, w, h, r = 40, blur = 15, tint = "url(#panelTint)", stroke = "url(#panelStroke)", sw = 2.2, frost = true, glow = true }) {
  const id = `cp${clipId++}`;
  const blurId = blur >= 14 ? "url(#frost)" : "url(#frostSoft)";
  let s = `<clipPath id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/></clipPath>`;
  s = `<g>`;
  if (frost) s += `<g clip-path="url(#${id})"><use href="#bg" filter="${blurId}"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${tint}"/></g>`;
  else s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${tint}"/>`;
  // liquid-glass chrome: outer rim + inner specular top edge
  if (glow) s += `<rect x="${x - 2.5}" y="${y - 2.5}" width="${w + 5}" height="${h + 5}" rx="${r + 2.5}" fill="none" stroke="#f4d996" stroke-opacity="0.16" stroke-width="5"/>`;
  s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="none" stroke="${stroke}" stroke-width="${sw}"/>`;
  s += `<path d="M${x + r} ${y + 1.5} H${x + w - r}" stroke="url(#panelSpec)" stroke-width="3" fill="none" stroke-linecap="round"/>`;
  s += `</g><defs>${`<clipPath id="unused${id}"/>`}</defs>`;
  // clipPath must live in defs; re-emit properly
  return s.replace(/<defs><clipPath id="unused[^/]*\/><\/defs>/, "") ;
}

/* The panel() above has a clipPath outside <defs>; SVG allows clipPath anywhere as it is never rendered directly.
   Simplify by providing a clean version used everywhere: */
function glass({ x, y, w, h, r = 40, blur = 15, tint = "url(#panelTint)", stroke = "url(#panelStroke)", sw = 2.2, frost = true, glow = true }) {
  const id = `cp${clipId++}`;
  const blurId = blur >= 14 ? "url(#frost)" : "url(#frostSoft)";
  const parts = [];
  parts.push(`<defs><clipPath id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/></clipPath></defs>`);
  parts.push(`<g>`);
  if (glow)
    parts.push(
      `<rect x="${x - 2.5}" y="${y - 2.5}" width="${w + 5}" height="${h + 5}" rx="${r + 2.5}" fill="none" stroke="#f4d996" stroke-opacity="0.14" stroke-width="5"/>`
    );
  if (frost)
    parts.push(
      `<g clip-path="url(#${id})"><use href="#bg" filter="${blurId}" x="0" y="0" width="${W}" height="${H}"/>` +
        `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${tint}"/></g>`
    );
  else parts.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${tint}"/>`);
  parts.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="none" stroke="${stroke}" stroke-width="${sw}"/>`);
  parts.push(
    `<path d="M${x + r} ${y + 2} H${x + w - r}" stroke="#ffffff" stroke-opacity="0.26" stroke-width="2.6" fill="none" stroke-linecap="round"/>`
  );
  parts.push(
    `<path d="M${x + r} ${y + h - 2} H${x + w - r}" stroke="#03202a" stroke-opacity="0.35" stroke-width="2" fill="none" stroke-linecap="round"/>`
  );
  parts.push(`</g>`);
  return parts.join("");
}

/* ------------------------------------------------------------------ chips */

function chip(cxRight, cy, str, o, tone = "teal", extraW = 0) {
  const box = measure(str, o);
  const padX = 26;
  const w = box.w + padX * 2 + extraW;
  const h = o.size + 26;
  const x = cxRight - w;
  const fill = tone === "gold" ? "url(#chipGold)" : tone === "dark" ? "#021a20" : "url(#chipTeal)";
  const stroke = tone === "gold" ? "#fdf3d8" : tone === "dark" ? "#d9a84e" : "#7fd4d0";
  const strokeOp = tone === "gold" ? 0.7 : 0.45;
  const textFill = tone === "gold" ? "#0b3b3f" : tone === "dark" ? "#f7e8c4" : "#e8fbf8";
  return {
    w,
    h,
    svg:
      `<g filter="url(#chipShadow)">` +
      `<rect x="${x.toFixed(1)}" y="${(cy - h / 2).toFixed(1)}" width="${w.toFixed(1)}" height="${h}" rx="${h / 2}" fill="${fill}" fill-opacity="${tone === "dark" ? 0.72 : 0.85}" stroke="${stroke}" stroke-opacity="${strokeOp}" stroke-width="1.8"/>` +
      `</g>` +
      text(cxRight - w / 2, cy + o.size * 0.36, str, o, { fill: textFill }),
  };
}

/** right-to-left row of chips starting at the given right edge */
function chipRow(rightX, cy, items, o, tone = "teal", gap = 16) {
  let x = rightX;
  let s = "";
  for (const it of items) {
    const c = chip(x, cy, typeof it === "string" ? it : it.text, o, typeof it === "string" ? tone : it.tone || tone);
    s += c.svg;
    x -= c.w + gap;
  }
  return s;
}

function chipRowWidth(items, o, gap = 16) {
  return items.reduce((sum, it) => sum + measure(typeof it === "string" ? it : it.text, o).w + 52 + gap, 0) - gap;
}

/** centred RTL chip row */
function chipRowCentered(cy, items, o, tone = "teal", gap = 16, centerX = W / 2) {
  const total = chipRowWidth(items, o, gap);
  return chipRow(centerX + total / 2, cy, items, o, tone, gap);
}

/* --------------------------------------------------------------- ornaments */

function cornerOrnament(cx, cy, rot) {
  return (
    `<g transform="translate(${cx} ${cy}) rotate(${rot})" fill="none" stroke="#f4d996" stroke-opacity="0.5" stroke-width="2.4">` +
    `<path d="M0 34 V14 A14 14 0 0 1 14 0 H34"/>` +
    `<path d="M12 40 A28 28 0 0 1 40 12" stroke-opacity="0.28"/>` +
    `<rect x="22" y="22" width="11" height="11" rx="2.5" transform="rotate(45 27.5 27.5)" fill="#d9a84e" fill-opacity="0.55" stroke="none"/>` +
    `</g>`
  );
}

function frame() {
  return (
    `<rect x="24" y="24" width="${W - 48}" height="${H - 48}" rx="30" fill="none" stroke="#d9a84e" stroke-opacity="0.34" stroke-width="2.2"/>` +
    `<rect x="33" y="33" width="${W - 66}" height="${H - 66}" rx="24" fill="none" stroke="#9ff5f0" stroke-opacity="0.12" stroke-width="1.4"/>` +
    cornerOrnament(44, 44, 0) +
    cornerOrnament(W - 44, 44, 90) +
    cornerOrnament(W - 44, H - 44, 180) +
    cornerOrnament(44, H - 44, 270)
  );
}

function brandMark(x, y, align = "left") {
  // align "left": mark grows to the right from x ; "right": grows to the left from x
  const t1 = "واژه‌ستان";
  const t2 = "جدول کلمات فارسی";
  const o1 = F.display(40);
  const o2 = F.medium(21);
  const w1 = measure(t1, o1).w;
  const w2 = measure(t2, o2).w;
  const boxW = Math.max(w1, w2);
  const tile = 64;
  const gap = 16;
  let s = "";
  if (align === "left") {
    s +=
      `<rect x="${x}" y="${y - 46}" width="${tile}" height="${tile}" rx="18" fill="url(#chipGold)" stroke="#fdf3d8" stroke-opacity="0.65" stroke-width="1.6"/>` +
      text(x + tile / 2, y - 46 + 45, "و", F.display(40), { fill: "#0b3b3f" });
    s += text(x + tile + gap, y, t1, o1, { align: "left", fill: "#fdf3d8", shadow: true });
    s += text(x + tile + gap, y + 32, t2, o2, { align: "left", fill: "#9fd6d4" });
    return { svg: s, w: tile + gap + boxW };
  }
  const startX = x - tile - gap - boxW;
  s +=
    `<rect x="${x - tile}" y="${y - 46}" width="${tile}" height="${tile}" rx="18" fill="url(#chipGold)" stroke="#fdf3d8" stroke-opacity="0.65" stroke-width="1.6"/>` +
    text(x - tile / 2, y - 46 + 45, "و", F.display(40), { fill: "#0b3b3f" });
  s += text(x - tile - gap, y, t1, o1, { align: "right", fill: "#fdf3d8", shadow: true });
  s += text(x - tile - gap, y + 32, t2, o2, { align: "right", fill: "#9fd6d4" });
  return { svg: s, w: tile + gap + boxW, x: startX };
}

function bulletItem(rightX, cy, title, sub, oT, oS) {
  const iconR = 15;
  const s =
    `<circle cx="${rightX - iconR}" cy="${cy - 8}" r="${iconR}" fill="#d9a84e" fill-opacity="0.18" stroke="#f4d996" stroke-opacity="0.6" stroke-width="1.6"/>` +
    `<path d="M${rightX - iconR - 6} ${cy - 8} l4.5 5 l8 -9" fill="none" stroke="#f7e8c4" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>` +
    text(rightX - iconR * 2 - 14, cy, title, oT, { align: "right", fill: "#fdf3d8" }) +
    (sub ? text(rightX - iconR * 2 - 14, cy + 34, sub, oS, { align: "right", fill: "#a8dcd8" }) : "");
  return s;
}

/* ------------------------------------------------------------------ render */

function render(svg) {
  return new Resvg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${svg}</svg>`, RESVG_OPTS)
    .render()
    .asPng();
}

function bgUri(file) {
  return "data:image/png;base64," + fs.readFileSync(path.join(RAW, file)).toString("base64");
}

/* ------------------------------------------------------------- the banners */

const banners = [];

/* 01 — معرفی / برند */
banners.push({
  name: "01-velayat-hero",
  file: "01-hero.png",
  build(bg) {
    let s = defs(bg);
    s += `<rect width="${W}" height="${H}" fill="url(#vignette)"/>`;
    // the art already has a frosted plate: give it extra legibility
    s += `<rect x="556" y="352" width="808" height="356" rx="44" fill="#04222a" fill-opacity="0.42" stroke="url(#panelStroke)" stroke-width="2"/>`;
    s += `<path d="M556 396 A44 44 0 0 1 600 352 H1320 A44 44 0 0 1 1364 396" stroke="#ffffff" stroke-opacity="0.22" stroke-width="2.4" fill="none"/>`;
    s += chipRow(W / 2 + measure("بازی جدول کلمات فارسی", F.bold(30)).w / 2 + 26, 420, ["بازی جدول کلمات فارسی"], F.bold(30), "dark");
    s += text(960, 570, "واژه‌ستان", F.display(168), { fill: "url(#goldText)", shadow: true });
    s += `<rect x="760" y="612" width="400" height="3" fill="url(#goldBar)"/>`;
    s += `<rect x="947" y="605" width="26" height="16" rx="3" transform="rotate(45 960 613)" fill="#f4d996" fill-opacity="0.9"/>`;
    s += text(960, 672, "۱۵ فصل ایرانی · ۱۰۶۵ مرحلهٔ واژه‌سازی", F.bold(38), { fill: "#fbf3e1", shadow: true });
    s += chipRowCentered(745, ["کاملاً رایگان", "آفلاین", "مناسب همهٔ سنین"], F.medium(27), "teal", 18, 960);
    s += `<rect width="${W}" height="330" y="${H - 330}" fill="url(#scrimBottom)"/>`;
    s += text(960, 878, "حروف را با انگشت بکش، واژه بساز", F.display(58), { fill: "url(#tealText)", shadow: true });
    s += text(960, 946, "از بازار وکیل تا کویر لوت — سفری در واژه‌های فارسی", F.medium(31), { fill: "#e6f6f2", opacity: 0.94 });
    s += brandMark(72, 1012, "left").svg;
    if (WITH_FRAME) s += frame();
    return s;
  },
});

/* 02 — مکانیک بازی */
banners.push({
  name: "02-mechanic-drag",
  file: "02-tray.png",
  build(bg) {
    let s = defs(bg);
    s += `<rect width="${W}" height="${H}" fill="url(#vignette)"/>`;
    s += glass({ x: 96, y: 92, w: 1728, h: 250, r: 42 });
    s += text(1744, 190, "با انگشت بکش، واژه بساز", F.display(70), { align: "right", fill: "url(#goldText)", shadow: true });
    s +=
      text(1744, 250, "دایرهٔ حروف کنار جدول چیده شده؛ کافی است انگشتت را روی حرف‌ها بکشی", F.medium(30), { align: "right", fill: "#e6f6f2" }) +
      text(1744, 292, "آن‌ها را به هم برسانی تا واژه در جدول روشن شود", F.medium(30), { align: "right", fill: "#e6f6f2" });
    // bottom feature plate
    s += glass({ x: 96, y: 752, w: 1728, h: 272, r: 42 });
    const cols = [
      ["کشیدن روان روی موبایل", "حرف‌ها زیر انگشتت جا نمی‌مانند"],
      ["واژه‌های اصیل فارسی", ["۴ تا ۹ حرف، از آسان تا دشوار"]],
      ["جدول و دایره، کنار هم", "بدون اسکرول، همه‌چیز در یک نگاه"],
    ];
    let rightX = 1744;
    for (const [t, sub] of cols) {
      const oT = F.bold(32);
      const oS = F.light(25);
      s +=
        `<circle cx="${rightX - 12}" cy="${808}" r="9" fill="#f4d996"/>` +
        `<circle cx="${rightX - 12}" cy="${808}" r="16" fill="none" stroke="#f4d996" stroke-opacity="0.35" stroke-width="2"/>` +
        text(rightX - 36, 818, t, oT, { align: "right", fill: "#fdf3d8" }) +
        text(rightX - 36, 860, Array.isArray(sub) ? sub[0] : sub, oS, { align: "right", fill: "#a8dcd8" });
      rightX -= 560;
    }
    s += `<rect x="132" y="886" width="1656" height="2.2" fill="url(#goldBar)" opacity="0.5"/>`;
    s += text(1744, 930, "هر مرحله را با کمترین راهنما تمام کن تا ستارهٔ کامل بگیری", F.medium(27), { align: "right", fill: "#cfeeeb", opacity: 0.92 });
    s += brandMark(150, 990, "left").svg;
    if (WITH_FRAME) s += frame();
    return s;
  },
});

/* 03 — فصل‌ها */
banners.push({
  name: "03-chapters-journey",
  file: "03-chapters.png",
  build(bg) {
    let s = defs(bg);
    s += `<rect width="${W}" height="${H}" fill="url(#vignette)"/>`;
    s += `<rect width="${W}" height="300" fill="url(#scrimTop)"/>`;
    s += glass({ x: 1344, y: 72, w: 480, h: 92, r: 46, blur: 12 });
    s += text(1800, 132, "۱۵ فصل · ۱۰۶۵ مرحله", F.bold(34), { align: "right", fill: "url(#goldText)", shadow: true });
    s += glass({ x: 96, y: 706, w: 1728, h: 306, r: 42 });
    s += text(1744, 802, "سفری در ایرانِ واژه‌ها", F.display(76), { align: "right", fill: "url(#goldText)", shadow: true });
    s += text(
      1744,
      860,
      "هر فصل حال‌وهوای خودش را دارد: قاب، صدا، شخصیت و واژه‌های خودش — از بازار تا کویر",
      F.medium(29),
      { align: "right", fill: "#e6f6f2" }
    );
    s += chipRow(
      1744,
      918,
      ["بازار وکیل", "نقش جهان", "تخت جمشید", "ماسوله", "کویر لوت", "کندوان"],
      F.medium(27),
      "dark"
    );
    s += `<path d="M1320 968 H1744" stroke="url(#goldBar)" stroke-width="2.2" opacity="0.5"/>`;
    s += brandMark(150, 988, "left").svg;
    if (WITH_FRAME) s += frame();
    return s;
  },
});

/* 04 — فروشگاه و جایزه */
banners.push({
  name: "04-rewards-shop",
  file: "04-rewards.png",
  build(bg) {
    let s = defs(bg);
    s += `<rect width="${W}" height="${H}" fill="url(#vignette)"/>`;
    s += glass({ x: 96, y: 92, w: 830, h: 858, r: 44 });
    const R = 872; // right edge of panel content
    s += text(R, 196, "جایزه، راهنما، سینی تازه", F.display(58), { align: "right", fill: "url(#goldText)", shadow: true });
    s += `<rect x="600" y="228" width="272" height="2.6" fill="url(#goldBar)"/>`;
    s += text(R, 282, "با سکه‌هایی که در بازی به‌دست می‌آوری", F.medium(29), { align: "right", fill: "#cfeeeb" });
    const rows = [
      ["هدیهٔ هر روز", "۴۰ سکه و یک چراغ راهنما، رایگان"],
      ["چراغ راهنما", "با ۲۵ سکه یک حرفِ جدول روشن می‌شود"],
      ["صندوقچهٔ ستاره‌ای", "با ستاره‌های فصل‌ها تا ۷۰۰ سکه باز کن"],
      ["۴ تم سینی حروف", "مسیِ کهن، فیروزهٔ نیشابور، مرمرِ شیراز، لاجوردِ اصفهان"],
      ["۴۰۰ سکهٔ سلام", "همین‌طور شروع کن؛ نیازی به خرید نیست"],
    ];
    let y = 372;
    for (const [t, sub] of rows) {
      s += bulletItem(R, y, t, sub, F.bold(34), F.light(25));
      y += 112;
    }
    s += `<rect x="150" y="886" width="722" height="2.4" fill="url(#goldBar)" opacity="0.55"/>`;
    s += text(R, 924, "همهٔ جایزه‌ها داخل بازی، بدون هزینهٔ واقعی", F.medium(25), { align: "right", fill: "#f4d996" });
    s += brandMark(72, 1010, "left").svg;
    if (WITH_FRAME) s += frame();
    return s;
  },
});

/* 05 — آرامش و آفلاین */
banners.push({
  name: "05-offline-calm",
  file: "05-calm.png",
  build(bg) {
    let s = defs(bg);
    s += `<rect width="${W}" height="${H}" fill="url(#vignette)"/>`;
    s += `<rect width="${W}" height="300" fill="url(#scrimTop)"/>`;
    s += glass({ x: 96, y: 96, w: 1728, h: 236, r: 42 });
    s += text(1744, 196, "آرام، فارسی، بدون اینترنت", F.display(72), { align: "right", fill: "url(#goldText)", shadow: true });
    s += text(1744, 254, "قطار، مترو، اتوبوس یا مسافرت — بازی با تو می‌آید و پیشرفتت روی گوشی ذخیره می‌شود", F.medium(29), {
      align: "right",
      fill: "#e6f6f2",
    });
    s += text(1744, 296, "با موسیقی دستگاهی ایرانی و جلوه‌های شیشه‌ای لیکویید گلس", F.medium(29), { align: "right", fill: "#a8dcd8" });
    s += `<rect width="${W}" height="340" y="${H - 340}" fill="url(#scrimBottom)"/>`;
    s += glass({ x: 96, y: 776, w: 1728, h: 236, r: 42 });
    s += chipRowCentered(
      850,
      ["کاملاً رایگان", "آفلاین", "ذخیرهٔ خودکار", "موسیقی ایرانی", "مناسب همهٔ سنین"],
      F.bold(28),
      "teal",
      20,
      960
    );
    s += `<rect x="132" y="902" width="1656" height="2.2" fill="url(#goldBar)" opacity="0.5"/>`;
    s += text(1744, 962, "همین امروز نصب کن و از واژهٔ اول لذت ببر", F.bold(30), { align: "right", fill: "#fdf3d8" });
    s += brandMark(150, 962, "left").svg;
    if (WITH_FRAME) s += frame();
    return s;
  },
});

/* -------------------------------------------------------------------- main */

fs.mkdirSync(OUT, { recursive: true });
const only = (process.argv.find((a) => a.startsWith("--only=")) || "").split("=")[1];
const WITH_FRAME = !process.argv.includes("--noframe");
const outDir = WITH_FRAME ? OUT : path.join(OUT, "no-frame");
fs.mkdirSync(outDir, { recursive: true });
let count = 0;
for (const b of banners) {
  if (only && !b.name.startsWith(only)) continue;
  const bg = bgUri(b.file);
  const png = render(b.build(bg));
  const pngPath = path.join(outDir, `vajestan-${b.name}.png`);
  const jpgPath = path.join(outDir, `vajestan-${b.name}.jpg`);
  fs.writeFileSync(pngPath, png);
  execFileSync("convert", [pngPath, "-quality", "92", jpgPath]);
  const kbP = (fs.statSync(pngPath).size / 1024).toFixed(0);
  const kbJ = (fs.statSync(jpgPath).size / 1024).toFixed(0);
  console.log(`BANNER ${b.name}  PNG ${kbP} kB · JPG ${kbJ} kB · 1920x1080`);
  count++;
}
console.log(`DONE ${count} banners`);
