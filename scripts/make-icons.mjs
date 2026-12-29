import { chromium } from "playwright-core";
import { readFileSync } from "node:fs";
const [, , svgPath, outDir] = process.argv;
const svg = readFileSync(svgPath, "utf8");
const browser = await chromium.launch();
const page = await browser.newPage();
for (const [size, name, pad] of [[192, "icon-192.png", 0], [512, "icon-512.png", 0], [512, "maskable-512.png", 64], [180, "apple-touch-icon.png", 0]]) {
  await page.setViewportSize({ width: size, height: size });
  const inner = size - pad * 2;
  await page.setContent(`<html><body style="margin:0;background:#ffffff;display:flex;align-items:center;justify-content:center;width:${size}px;height:${size}px">${svg.replace("<svg ", `<svg width="${inner}" height="${inner}" `)}</body></html>`);
  await page.screenshot({ path: `${outDir}/${name}`, omitBackground: false });
}
await browser.close();
