/** Rebuild the public, source-only shop sharing cards. No catalog/customer data. */
import sharp from "sharp";
import { words } from "../src/components/i18n";
const background =
  Buffer.from(`<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
  <defs><linearGradient id="sky" x2="1" y2="1"><stop stop-color="#101329"/><stop offset="1" stop-color="#30245d"/></linearGradient>
  <radialGradient id="glow"><stop stop-color="#e08b3c" stop-opacity=".28"/><stop offset="1" stop-color="#e08b3c" stop-opacity="0"/></radialGradient></defs>
  <rect width="1200" height="630" fill="url(#sky)"/><ellipse cx="1150" cy="590" rx="650" ry="500" fill="url(#glow)"/>
  <rect y="620" width="1200" height="10" fill="#db7137"/>
</svg>`);
const logo = await sharp("public/brand/shop-logo-reversed.png")
  .resize({ width: 245 })
  .png()
  .toBuffer();
for (const locale of ["en", "km"] as const) {
  const headline = await sharp({
    text: {
      text: `<span foreground="#ffffff">${locale === "en" ? words.en.headline.replace("you ", "you\n") : words.km.headline.replace("ខាងឯ", "\nខាងឯ")}</span>`,
      fontfile: `public/fonts/${locale === "en" ? "montserrat" : "khmer"}.ttf`,
      font: `${locale === "en" ? "Montserrat SemiBold" : "Noto Sans Khmer"} 64`,
      width: 1050,
      rgba: true,
      wrap: "word",
    },
  })
    .png()
    .toBuffer();
  const caption = await sharp({
    text: {
      text: '<span foreground="#d0c9e8">Books and digital editions</span>',
      fontfile: "public/fonts/montserrat.ttf",
      font: "Montserrat 24",
      rgba: true,
    },
  })
    .png()
    .toBuffer();
  await sharp(background)
    .composite([
      { input: logo, top: 50, left: 64 },
      { input: headline, top: 255, left: 64 },
      { input: caption, top: 535, left: 64 },
    ])
    .png()
    .toFile(`public/brand/social-${locale}.png`);
}
