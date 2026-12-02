// Screenshot scenes behind ?shot=start|play|harvest|end. Each scene plays the
// real rules forward from a fresh world for a fixed number of steps, driven by
// scripted garden work (plant, water, harvest) instead of a human hand, so
// every frame is what a short game really looks like and the same seed always
// gives the same frame.

import { STEP } from './config.js';
import { CROP_ORDER } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { harvestPlot, plantSeed, refillCan, stepWorld, waterPlot } from './world.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 34;
const HARVEST_SECONDS = 52;
const END_LIMIT_SECONDS = 600;

/** Run the world forward `seconds` at the fixed step. */
function run(world, seconds) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    if (stepWorld(world, STEP) & 1) break;
  }
}

function plantRow(world, cropId, row, waterToo) {
  refillCan(world);
  world.selectedSeed = cropId;
  world.seedArmed = true;
  for (let col = 0; col < 4; col += 1) {
    const index = row * 4 + col;
    plantSeed(world, index);
    if (waterToo) waterPlot(world, index);
  }
  world.seedArmed = false;
}

function waterAll(world) {
  refillCan(world);
  for (let i = 0; i < world.plots.length; i += 1) {
    if (world.plots[i].crop) waterPlot(world, i);
  }
}

function harvestRipe(world, skip = []) {
  for (let i = 0; i < world.plots.length; i += 1) {
    if (skip.includes(i)) continue;
    const plot = world.plots[i];
    if (plot.crop && !plot.withered && plot.growth >= 0.8) harvestPlot(world, i);
  }
}

/**
 * Set `world` to the named scene and return the screen to draw over it and
 * the best score to show. Unknown names behave like the title scene.
 */
export function stageShot(name, world) {
  // Staged scenes are photo shoots, not survival runs: plenty of seeds, and
  // no surprise snails or weeds beyond the ones placed on purpose.
  world.seeds = { tomato: 12, carrot: 12, pumpkin: 12, sunflower: 12 };
  world.snailTimer = 9999;
  world.weedTimer = 9999;
  if (name === 'play') {
    // Three waves of planting, so the beds show seed, sprout, leafy, budding
    // and ripe side by side; a snail wanders in and one bed gets watered
    // just before the frame, droplets and all.
    plantRow(world, 'carrot', 0, true);
    run(world, 9);
    plantRow(world, 'tomato', 1, true);
    run(world, 8);
    plantRow(world, 'sunflower', 2, true);
    run(world, 7);
    waterAll(world);
    run(world, 10);
    world.snails.push({ target: 5, x: 0.4, y: 1.5, progress: 0.5, fromLeft: true });
    world.plots[10].weed = true;
    refillCan(world);
    waterPlot(world, 9);
    run(world, 0.25);
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'harvest') {
    // A later, richer garden: ripe tomatoes and carrots mid-harvest, a full
    // basket, coins in hand and a snail to catch.
    plantRow(world, 'carrot', 0, true);
    run(world, 12);
    plantRow(world, 'tomato', 1, true);
    run(world, 6);
    waterAll(world);
    run(world, 12);
    plantRow(world, 'pumpkin', 2, true);
    run(world, 6);
    waterAll(world);
    run(world, 16);
    harvestRipe(world, [6, 7]);
    world.snails.push({ target: 6, x: 2.4, y: 1.5, progress: 0.6, fromLeft: false });
    world.snails.push({ target: 1, x: 0.8, y: 0.5, progress: 0.4, fromLeft: true });
    refillCan(world);
    waterPlot(world, 4);
    run(world, 0.25);
    return { screen: SCREEN_PLAY, best: world.score };
  }
  if (name === 'end') {
    // A neglected garden: plant three beds, never water again, and let the
    // crops wither one by one until the last heart is gone.
    world.selectedSeed = 'tomato';
    world.seedArmed = true;
    for (const index of [0, 5, 10]) plantSeed(world, index);
    world.seedArmed = false;
    world.can = 0;
    run(world, END_LIMIT_SECONDS);
    return { screen: world.over ? SCREEN_OVER : SCREEN_PLAY, best: world.score };
  }
  // Title scene: a few seconds of quiet garden life behind the title card.
  plantRow(world, 'carrot', 0, true);
  plantRow(world, 'sunflower', 2, true);
  run(world, START_SECONDS);
  return { screen: SCREEN_TITLE, best: 0 };
}
