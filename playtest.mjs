// Interactive play test: start the game, plant + water + buy via real mouse
// clicks and keys, then report the world state. Usage: node playtest.mjs
import { createRequire } from 'node:module';
const require = createRequire('/tmp/pwtest/package.json');
const { chromium } = require('playwright-core');
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { extname, join } from 'node:path';

const ROOT = new URL('./game/', import.meta.url).pathname;
const MIME = { '.html': 'text/html', '.js': 'text/javascript' };
const server = createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const file = path === '/' ? 'index.html' : path;
  try {
    const data = readFileSync(join(ROOT, file));
    res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream' });
    res.end(data);
  } catch {
    res.writeHead(404).end('not found');
  }
});
await new Promise((r) => server.listen(8124, '127.0.0.1', r));
const browser = await chromium.launch({
  executablePath: `${process.env.HOME}/.cache/ms-playwright/chromium-1148/chrome-linux/chrome`,
  args: ['--no-sandbox', '--disable-gpu'],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
await page.goto('http://127.0.0.1:8124/', { waitUntil: 'load' });
await page.waitForTimeout(500);
const state = () => page.evaluate(() => {
  const w = window.__tamanEmbun.world;
  return {
    screen: window.__tamanEmbun.screen,
    coins: w.coins, lives: w.lives, score: w.score, can: w.can,
    seeds: w.seeds, plots: w.plots.map((p) => (p.crop ? `${p.crop}:${p.growth.toFixed(2)}:m${p.moisture.toFixed(2)}` : 'empty')),
  };
});
console.log('title:', JSON.stringify(await state()));
await page.mouse.click(640, 360); // start
await page.waitForTimeout(300);
console.log('after start:', JSON.stringify(await state()));
// Pick carrot seeds (key 2), plant plot 0 (logical 130,155 -> same px at 1280x720).
await page.keyboard.press('2');
await page.mouse.click(130, 155);
await page.waitForTimeout(300);
// Water it with the can (key W), then buy a tomato seed via the buy button.
await page.keyboard.press('w');
await page.mouse.click(130, 155);
await page.waitForTimeout(300);
console.log('after plant+water:', JSON.stringify(await state()));
await page.mouse.click(1225, 375); // Buy Tomat button (row 0 buy)
await page.waitForTimeout(200);
console.log('after buy:', JSON.stringify(await state()));
// Let it grow ~14s real time, watering once more midway.
await page.waitForTimeout(6000);
await page.mouse.click(130, 155);
await page.waitForTimeout(8000);
const grown = await state();
console.log('after ~14s growth:', JSON.stringify(grown));
// Harvest if ripe: click the plot again.
await page.mouse.click(130, 155);
await page.waitForTimeout(300);
console.log('after harvest click:', JSON.stringify(await state()));
await page.screenshot({ path: '/tmp/playtest.jpg', type: 'jpeg', quality: 85 });
console.log('page errors:', errors.length ? errors.join(' | ') : 'none');
await browser.close();
server.close();
