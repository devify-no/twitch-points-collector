import sharp from "sharp";
import fs from "node:fs";
import { execFileSync } from "node:child_process";

const files = [
  "01-auto-claim.png",
  "02-balances.png",
  "03-weekly-activity.png",
  "04-search.png",
  "05-pause.png",
];
const chrome = "store/chrome/screenshots/";
const firefox = "store/firefox/screenshots/";
fs.mkdirSync(firefox, { recursive: true });
const slides = [
  [574, 114, 644, 622, 684],
  [
    183,
    288,
    914,
    433,
    1020,
    "See your points by channel.",
    "Compare balances, bonus clicks and changes in points.",
  ],
  [
    183,
    288,
    914,
    433,
    1020,
    "See your week in points.",
    "The bars under each channel show daily increases, from left to right.",
  ],
  [
    233,
    275,
    814,
    460,
    935,
    "Find a channel in seconds.",
    "Type part of a name to narrow the list, then sort by any column.",
  ],
  [
    160,
    406,
    960,
    125,
    1030,
    "Pause across all tabs.",
    "One switch pauses both auto-claiming and balance tracking.",
  ],
];
const scale = 1.875;
const px = (n) => Math.round(scale * n);
const logo = await sharp("public/icon/128.png").resize(px(44)).png().toBuffer();
for (const [
  i,
  [left, top, width, height, w, title, subtitle],
] of slides.entries()) {
  const dark = i % 2 === 0,
    ink = dark ? "white" : "#261648",
    muted = dark ? "#ded6ff" : "#554b72";
  const h = (w * height) / width,
    x = i ? (1280 - w) / 2 : 1218 - w,
    y = i === 4 ? 486 : ((i ? 1210 : 1010) - h) / 2;
  const label = (s, x, y, size, weight, color, align = "start", spacing = 0) =>
    `<text x="${x}" y="${y}" text-anchor="${align}" font-family="Helvetica Neue, sans-serif" font-weight="${weight}" font-size="${size}" letter-spacing="${spacing}" fill="${color}">${s}</text>`;
  const heading = i === 4 ? 348 : 190;
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="2400" height="1800" viewBox="0 0 1280 960">
<linearGradient id="bg" x2="100%" y2="100%"><stop stop-color="${dark ? "#1a1038" : "#faf9ff"}"/><stop offset="1" stop-color="${dark ? "#5224bd" : "#dfd5ff"}"/></linearGradient><rect width="1280" height="960" fill="url(#bg)"/>`;
  for (let j = 0; j < 7; j++) {
    const r = 215 + j * 42;
    const points = Array.from({ length: 6 }, (_, k) =>
      [
        1220 + Math.sin((k * Math.PI) / 3) * r,
        860 - Math.cos((k * Math.PI) / 3) * r,
      ].join(","),
    ).join(" ");
    svg += `<polygon points="${points}" fill="none" stroke="${dark ? "#c5acff" : "#6d39ee"}" stroke-opacity="0.13" stroke-width="2"/>`;
  }
  svg += label(
    "Channel Points Collector",
    119,
    77,
    22,
    700,
    ink,
    "start",
    -0.6,
  );
  if (i !== 4) svg += label("Sample data", 1212, 75, 17, 500, muted, "end");
  if (i)
    svg +=
      label(title, 640, heading, 55, 700, ink, "middle", -2) +
      label(subtitle, 640, heading + 49, 23, 400, muted, "middle", -0.4);
  else {
    svg +=
      label("Automatic", 64, 410, 58, 700, ink, "start", -2.5) +
      label("Twitch bonuses.", 64, 478, 58, 700, "#c9b3ff", "start", -2.5);
    [
      "Keep chat open as you watch.",
      "The extension clicks the free",
      "bonus when it appears.",
    ].forEach(
      (line, j) =>
        (svg += label(line, 67, 544 + j * 37, 25, 400, muted, "start", -0.4)),
    );
  }
  const mask = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${px(w)}" height="${px(h)}"><rect width="100%" height="100%" rx="${px(i ? 27 : 23)}" fill="#160737"/></svg>`,
  );
  const card = await sharp(chrome + files[i])
    .extract({ left, top, width, height })
    .resize(px(w), px(h), { fit: "fill" })
    .sharpen({ sigma: 1 })
    .ensureAlpha()
    .composite([{ input: mask, blend: "dest-in" }])
    .png()
    .toBuffer();
  const shadow = await sharp(mask)
    .extend({
      top: 140,
      left: 140,
      right: 140,
      bottom: 140,
      background: "transparent",
    })
    .blur(42)
    .linear([1, 1, 1, 0.26], [0, 0, 0, 0])
    .png()
    .toBuffer();
  await sharp(Buffer.from(svg + "</svg>"))
    .composite([
      { input: logo, left: px(62), top: px(47) },
      { input: shadow, left: px(x) - 140, top: px(y) - 110 },
      { input: card, left: px(x), top: px(y) },
    ])
    .removeAlpha()
    .png()
    .toFile(firefox + files[i]);
}
for (const target of ["chrome", "firefox"])
  execFileSync(
    "zip",
    ["-Xj", "../" + target + "-store-screenshots.zip", ...files],
    { cwd: "store/" + target + "/screenshots" },
  );
