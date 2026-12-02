// Taman Embun — entry point. Boots the canvas, runs the fixed-step loop,
// wires mouse and keyboard through input.js, and stages the ?shot= scenes
// the screenshots are taken from. No network, no build step, no libraries.

import { BEST_KEY, FIELD, STEP } from './config.js';
import { createWorld, resetWorld, stepWorld } from './world.js';
import { handleClick, handleKey } from './input.js';
import { SCREEN_OVER, SCREEN_PAUSE, SCREEN_PLAY, SCREEN_TITLE, render } from './render.js';
import { stageShot } from './shots.js';
import { isMuted, setMuted, sfx } from './audio.js';

const canvas = document.getElementById('game');
const statusLine = document.getElementById('status');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') ?? '1') || 1;

const world = createWorld(seed);
let screen = SCREEN_TITLE;
// A read-only handle for play-testing and debugging (does not affect play).
window.__tamanEmbun = { world, get screen() { return screen; } };
let best = 0;
try {
  best = Number(window.localStorage.getItem(BEST_KEY) ?? '0') || 0;
} catch {
  best = 0;
}
let mouse = { x: -100, y: -100 };
let lastAnnounce = '';

function saveBest() {
  if (world.score > best) {
    best = world.score;
    try {
      window.localStorage.setItem(BEST_KEY, String(best));
    } catch {
      // Private mode: the best score just does not persist.
    }
  }
}

function fitCanvas() {
  const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
  canvas.width = Math.round(FIELD.width * scale);
  canvas.height = Math.round(FIELD.height * scale);
  canvas.style.width = `${canvas.width}px`;
  canvas.style.height = `${canvas.height}px`;
}

function toLogical(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * FIELD.width,
    y: ((event.clientY - rect.top) / rect.height) * FIELD.height,
  };
}

function announce() {
  if (!statusLine) return;
  const text = world.over
    ? `Game over. Score ${world.score}. ${world.overReason}`
    : `Score ${world.score}, ${world.coins} coins, ${world.lives} lives, round ${world.seasonIndex + 1}.`;
  if (text !== lastAnnounce) {
    lastAnnounce = text;
    statusLine.textContent = text;
  }
}

function startGame() {
  resetWorld(world, (Date.now() % 2147483647) || 1);
  screen = SCREEN_PLAY;
  sfx.click();
}

canvas.addEventListener('mousemove', (event) => {
  mouse = toLogical(event);
});

canvas.addEventListener('click', (event) => {
  const point = toLogical(event);
  mouse = point;
  if (screen === SCREEN_TITLE) {
    startGame();
    return;
  }
  if (screen === SCREEN_OVER) {
    startGame();
    return;
  }
  if (screen !== SCREEN_PLAY) return;
  handleClick(world, point.x, point.y);
  if (world.over) {
    screen = SCREEN_OVER;
    saveBest();
  }
  announce();
});

window.addEventListener('keydown', (event) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) event.preventDefault();
  const action = handleKey(world, event.key, { screen });
  if (action === 'start' || action === 'restart') startGame();
  else if (action === 'pause') screen = screen === SCREEN_PAUSE ? SCREEN_PLAY : SCREEN_PAUSE;
  else if (action === 'mute') setMuted(!isMuted());
  announce();
});

window.addEventListener('resize', fitCanvas);
fitCanvas();

// Screenshot scenes: stage the world deterministically, then draw one frame
// and stop the loop so the capture is exactly the staged frame.
if (shotName) {
  const staged = stageShot(shotName, world);
  screen = staged.screen;
  best = staged.best;
  if (world.over) saveBest();
  fitCanvas();
  const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  render(ctx, world, screen, mouse, best);
  document.title = `Taman Embun — shot ${shotName}`;
} else {
  let last = performance.now();
  let accumulator = 0;
  function frame(now) {
    const elapsed = Math.min(0.25, (now - last) / 1000);
    last = now;
    if (screen === SCREEN_PLAY) {
      accumulator += elapsed;
      while (accumulator >= STEP) {
        accumulator -= STEP;
        stepWorld(world, STEP);
        if (world.over) {
          screen = SCREEN_OVER;
          saveBest();
          break;
        }
      }
    }
    const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    render(ctx, world, screen, mouse, best);
    announce();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
