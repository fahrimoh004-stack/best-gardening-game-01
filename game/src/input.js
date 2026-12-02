// Mouse and keyboard input for Taman Embun. Clicks are translated into garden
// actions (plant, water, harvest, shovel, catch, buy, refill) using the same
// layout rectangles the renderer draws, so what you see is what you click.

import { CROPS, CROP_ORDER } from './config.js';
import { LAYOUT, plotRect, snailAt } from './render.js';
import {
  buySeed,
  catchSnail,
  harvestPlot,
  plantSeed,
  refillCan,
  shovelPlot,
  stageOf,
  waterPlot,
} from './world.js';
import { sfx } from './audio.js';

function pointIn(x, y, rect) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

function plotAt(x, y) {
  for (let i = 0; i < 12; i += 1) {
    if (pointIn(x, y, plotRect(i))) return i;
  }
  return -1;
}

/** Apply the currently selected tool to a plot, as a mouse click would. */
export function applyToolToPlot(world, plotIndex) {
  const plot = world.plots[plotIndex];
  if (world.tool === 'shovel') return shovelPlot(world, plotIndex);
  if (world.tool === 'net') {
    const snailIndex = snailAt(world, plotIndex);
    if (snailIndex >= 0) return catchSnail(world, snailIndex);
    return false;
  }
  // Watering can: ripe crops are harvested first, otherwise water the bed.
  if (plot.crop && !plot.withered && stageOf(plot) === 4) return harvestPlot(world, plotIndex);
  if (plot.crop && plot.withered) return shovelPlot(world, plotIndex);
  if (!plot.crop && world.selectedSeed) {
    // Empty bed with the can: water the soil, but plant when a seed is picked.
    if (world.tool === 'can' && world.seedArmed) return plantSeed(world, plotIndex);
    return waterPlot(world, plotIndex);
  }
  return waterPlot(world, plotIndex);
}

/** Plant the chosen seed directly (used by the seed buttons and keys 1-4). */
export function plantAt(world, plotIndex) {
  return plantSeed(world, plotIndex);
}

export function handleClick(world, x, y, ui) {
  if (world.over) return 'over';
  // Snails are clickable wherever they crawl.
  for (let i = 0; i < world.snails.length; i += 1) {
    const rect = snailRect(world, i);
    if (rect && pointIn(x, y, rect)) {
      catchSnail(world, i);
      return 'snail';
    }
  }
  // Pond refills the can.
  if (pointIn(x, y, LAYOUT.pond)) {
    refillCan(world);
    return 'pond';
  }
  // Tool buttons along the bottom.
  for (const tool of LAYOUT.tools) {
    if (pointIn(x, y, tool.rect)) {
      world.tool = tool.id;
      world.seedArmed = false;
      sfx.click();
      return 'tool';
    }
  }
  // Seed packets in the right panel: pick the seed, then click a bed to plant.
  for (let i = 0; i < CROP_ORDER.length; i += 1) {
    const crop = CROPS[CROP_ORDER[i]];
    if (pointIn(x, y, LAYOUT.seedRows[i])) {
      world.selectedSeed = crop.id;
      world.seedArmed = true;
      world.tool = 'can';
      sfx.click();
      return 'seed';
    }
    if (pointIn(x, y, LAYOUT.buyButtons[i])) {
      buySeed(world, crop.id);
      return 'buy';
    }
  }
  const plotIndex = plotAt(x, y);
  if (plotIndex >= 0) {
    applyToolToPlot(world, plotIndex);
    return 'plot';
  }
  return null;
}

function snailRect(world, snailIndex) {
  const snail = world.snails[snailIndex];
  if (!snail) return null;
  const garden = LAYOUT.garden;
  const px = garden.x + snail.x * (garden.plotW + garden.gap);
  const py = garden.y + snail.y * (garden.plotH + garden.gap);
  return { x: px - 16, y: py - 14, w: 44, h: 30 };
}

export function handleKey(world, key, ui) {
  const lower = key.toLowerCase();
  if (world.over) {
    if (key === 'Enter' || key === ' ') return 'restart';
    return null;
  }
  if (ui.screen === 'title') {
    if (key === 'Enter' || key === ' ') return 'start';
    return null;
  }
  if (lower === 'p' || key === 'Escape') return 'pause';
  if (lower === 'm') return 'mute';
  if (lower === 'w') {
    world.tool = 'can';
    world.seedArmed = false;
    return 'tool';
  }
  if (lower === 's') {
    world.tool = 'shovel';
    world.seedArmed = false;
    return 'tool';
  }
  if (lower === 'n') {
    world.tool = 'net';
    world.seedArmed = false;
    return 'tool';
  }
  for (const crop of CROP_ORDER.map((id) => CROPS[id])) {
    if (key === crop.key) {
      world.selectedSeed = crop.id;
      world.seedArmed = true;
      world.tool = 'can';
      return 'seed';
    }
  }
  return null;
}
