// Take the 4 entry screenshots with playwright-core + the cached Chromium.
// Usage: node shots.mjs  (serves game/ on 8123, writes screenshots/*.jpg)
import { createRequire } from 'node:module';
const require = createRequire('/tmp/pwtest/package.json');
const { chromium } = require('playwright-core');
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { readFileSync, statSync } from 'node:fs';
import { extname, join } from 'node:path';

const ROOT = new URL('./game/', import.meta.url).pathname;
const OUT = new URL('./screenshots/', import.meta.url).pathname;
const MIME = { '.html': 'text/html', '.js': 'text/javascript' };

const server = createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const file = join(ROOT, path === '/' ? 'index.html' : path);
  try {
    const data = readFileSync(file);
    res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream' });
    res.end(data);
  } catch {
    res.writeHead(404).end('not found');
  }
});
await new Promise((r) => server.listen(8123, '127.0.0.1', r));

const shots = [
  ['1-start.jpg', '?shot=start&seed=1'],
  ['2-play.jpg', '?shot=play&seed=1'],
  ['3-harvest.jpg', '?shot=harvest&seed=1'],
  ['4-end.jpg', '?shot=end&seed=1'],
];

const browser = await chromium.launch({
  executablePath: `${process.env.HOME}/.cache/ms-playwright/chromium-1148/chrome-linux/chrome`,
  args: ['--no-sandbox', '--disable-gpu'],
});
for (const [name, query] of shots) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(`http://127.0.0.1:8123/${query}`, { waitUntil: 'load' });
  await page.waitForTimeout(1200);
  await page.screenshot({ path: join(OUT, name), type: 'jpeg', quality: 88 });
  const size = statSync(join(OUT, name)).size;
  console.log(name, size, 'bytes', errors.length ? `ERRORS: ${errors.join(' | ')}` : 'no page errors');
  await page.close();
}
await browser.close();
server.close();
console.log('done');
