// Taman Embun — the garden simulation. Twelve beds, four crops, four seasons,
// snails, weeds, a watering can and a seed shop. Everything here is pure state
// plus a fixed-step update; rendering and input live in their own modules.

import {
  CAN_CAPACITY,
  CAN_PER_WATER,
  CROPS,
  CROP_ORDER,
  DAY_SECONDS,
  DAYS_PER_SEASON,
  MOISTURE,
  SEASONS,
  SEASON_RATE,
  SNAIL,
  START_COINS,
  START_LIVES,
  START_SEEDS,
  STEP,
  WEATHER,
  WEED,
} from './config.js';
import { intBetween, makeRandom, pickWeighted } from './random.js';
import { sfx } from './audio.js';

export const EVENT_OVER = 1;
export const EVENT_SEASON = 2;
export const EVENT_HARVEST = 4;

export const PLOT_ROWS = 3;
export const PLOT_COLS = 4;
export const PLOT_COUNT = PLOT_ROWS * PLOT_COLS;

/** Growth stage of a plot: 0 seed, 1 sprout, 2 leafy, 3 budding, 4 ripe. */
export function stageOf(plot) {
  if (!plot.crop) return -1;
  return Math.min(4, Math.floor(plot.growth * 5));
}

function seasonRate(crop, seasonId) {
  if (seasonId === 'winter') return SEASON_RATE.winter;
  return crop.seasons.includes(seasonId) ? SEASON_RATE.inSeason : SEASON_RATE.outSeason;
}

function freshPlot() {
  return {
    crop: null,
    growth: 0,
    moisture: 0,
    drySeconds: 0,
    weed: false,
    withered: false,
  };
}

export function createWorld(seed) {
  const world = {
    rand: makeRandom(seed),
    seed,
    time: 0,
    dayTime: 0,
    day: 1,
    seasonIndex: 0,
    year: 1,
    weather: WEATHER[0],
    score: 0,
    coins: START_COINS,
    lives: START_LIVES,
    harvests: 0,
    planted: 0,
    watered: 0,
    snailsCaught: 0,
    seeds: { ...START_SEEDS },
    basket: { tomato: 0, carrot: 0, pumpkin: 0, sunflower: 0 },
    plots: Array.from({ length: PLOT_COUNT }, freshPlot),
    snails: [],
    can: CAN_CAPACITY,
    tool: 'can',
    selectedSeed: 'tomato',
    message: '',
    messageTime: 0,
    over: false,
    victory: false,
    overReason: '',
    snailTimer: SNAIL.firstSpawnSeconds,
    weedTimer: WEED.firstSpawnSeconds,
    /** Transient splash droplets {x, y, t} in plot space, drawn by the renderer. */
    splashes: [],
    /** Transient floating "+12" texts {text, x, y, t}. */
    floats: [],
  };
  rollWeather(world);
  return world;
}

export function seasonOf(world) {
  return SEASONS[world.seasonIndex];
}

/** Round number: seasons played so far (Spring Year 1 is round 1). */
export function roundOf(world) {
  return (world.year - 1) * SEASONS.length + world.seasonIndex + 1;
}

function rollWeather(world) {
  world.weather = pickWeighted(world.rand, WEATHER);
  if (world.weather.id === 'rain') {
    for (const plot of world.plots) plot.moisture = MOISTURE.rain;
  }
}

function say(world, text) {
  world.message = text;
  world.messageTime = 3;
}

function addFloat(world, text, plotIndex) {
  const col = plotIndex % PLOT_COLS;
  const row = Math.floor(plotIndex / PLOT_COLS);
  world.floats.push({ text, col, row, t: 0 });
}

function loseLife(world, reason) {
  world.lives -= 1;
  sfx.wither();
  say(world, reason);
  if (world.lives <= 0) {
    world.lives = 0;
    world.over = true;
    world.overReason = reason;
    sfx.gameOver();
  }
}

export function plantSeed(world, plotIndex) {
  const plot = world.plots[plotIndex];
  if (world.over || plot.crop || plot.withered) return false;
  const crop = CROPS[world.selectedSeed];
  if (world.seeds[crop.id] <= 0) {
    say(world, `No ${crop.name} seeds left — buy more in the shop!`);
    sfx.click();
    return false;
  }
  world.seeds[crop.id] -= 1;
  plot.crop = crop.id;
  plot.growth = 0;
  plot.moisture = MOISTURE.plant;
  plot.drySeconds = 0;
  plot.weed = false;
  world.planted += 1;
  sfx.plant();
  return true;
}

export function waterPlot(world, plotIndex) {
  const plot = world.plots[plotIndex];
  if (world.over) return false;
  if (world.can < CAN_PER_WATER) {
    say(world, 'The can is empty — click the pond to refill it!');
    return false;
  }
  world.can -= CAN_PER_WATER;
  if (plot.crop && !plot.withered) plot.moisture = Math.min(1, plot.moisture + 0.55);
  else if (!plot.crop) plot.moisture = Math.min(1, plot.moisture + 0.4);
  world.watered += 1;
  const col = plotIndex % PLOT_COLS;
  const row = Math.floor(plotIndex / PLOT_COLS);
  world.splashes.push({ col, row, t: 0 });
  sfx.water();
  return true;
}

export function harvestPlot(world, plotIndex) {
  const plot = world.plots[plotIndex];
  if (world.over || !plot.crop || plot.withered) return false;
  if (stageOf(plot) < 4) {
    say(world, 'Not ripe yet — keep it watered and wait for the flower to fruit.');
    return false;
  }
  const crop = CROPS[plot.crop];
  world.coins += crop.sellValue;
  world.score += crop.sellValue;
  world.basket[crop.id] += 1;
  world.harvests += 1;
  addFloat(world, `+${crop.sellValue}`, plotIndex);
  world.plots[plotIndex] = freshPlot();
  sfx.harvest();
  return true;
}

export function shovelPlot(world, plotIndex) {
  const plot = world.plots[plotIndex];
  if (world.over) return false;
  if (plot.withered) {
    world.plots[plotIndex] = freshPlot();
    say(world, 'Cleared the withered plant. The bed is ready again.');
    sfx.click();
    return true;
  }
  if (plot.weed) {
    plot.weed = false;
    say(world, 'Weed pulled out. The crop can breathe again.');
    sfx.click();
    return true;
  }
  if (plot.crop) {
    say(world, 'That plant is still growing — the shovel is for weeds and withered plants.');
    return false;
  }
  return false;
}

export function buySeed(world, cropId) {
  const crop = CROPS[cropId];
  if (world.over) return false;
  if (world.coins < crop.seedCost) {
    say(world, `Not enough coins for ${crop.name} seeds (need ${crop.seedCost}). Harvest something first!`);
    return false;
  }
  world.coins -= crop.seedCost;
  world.seeds[cropId] += 1;
  sfx.coin();
  return true;
}

export function refillCan(world) {
  if (world.over) return false;
  if (world.can >= CAN_CAPACITY) {
    say(world, 'The can is already full.');
    return false;
  }
  world.can = CAN_CAPACITY;
  say(world, 'Can refilled at the pond. Splash away!');
  sfx.water();
  return true;
}

export function catchSnail(world, snailIndex) {
  const snail = world.snails[snailIndex];
  if (!snail) return false;
  world.snails.splice(snailIndex, 1);
  world.snailsCaught += 1;
  const bonus = world.tool === 'net' ? SNAIL.catchBonusCoins : 0;
  world.coins += bonus;
  world.score += bonus;
  if (bonus > 0) say(world, `Snail caught with the net! +${bonus} coins.`);
  sfx.snail();
  return true;
}

function spawnSnail(world) {
  const ripe = [];
  for (let i = 0; i < world.plots.length; i += 1) {
    const plot = world.plots[i];
    if (plot.crop && !plot.withered && stageOf(plot) === 4) ripe.push(i);
  }
  const target = ripe.length > 0
    ? ripe[intBetween(world.rand, 0, ripe.length - 1)]
    : intBetween(world.rand, 0, PLOT_COUNT - 1);
  const fromLeft = world.rand() < 0.5;
  world.snails.push({ target, x: fromLeft ? -1 : PLOT_COLS, y: 0, progress: 0, fromLeft });
  say(world, 'A snail is crawling in from the garden edge!');
}

function spawnWeed(world) {
  const candidates = [];
  for (let i = 0; i < world.plots.length; i += 1) {
    if (!world.plots[i].weed && !world.plots[i].withered) candidates.push(i);
  }
  if (candidates.length === 0) return;
  const index = candidates[intBetween(world.rand, 0, candidates.length - 1)];
  world.plots[index].weed = true;
}

function advanceDay(world) {
  world.day += 1;
  world.dayTime = 0;
  if (world.day > DAYS_PER_SEASON) {
    world.day = 1;
    world.seasonIndex += 1;
    if (world.seasonIndex >= SEASONS.length) {
      world.seasonIndex = 0;
      world.year += 1;
      world.over = true;
      world.victory = true;
      world.overReason = `A full year in the garden — ${world.harvests} harvests gathered!`;
      sfx.season();
      return EVENT_SEASON;
    }
    say(world, `${seasonOf(world).name} has arrived — check which crops love this season!`);
    sfx.season();
  }
  rollWeather(world);
  return EVENT_SEASON;
}

/**
 * Advance the simulation by `dt` seconds. `events` is a bitmask of what
 * happened (EVENT_OVER, EVENT_SEASON, EVENT_HARVEST). The world never reads
 * the clock: the caller feeds it fixed steps.
 */
export function stepWorld(world, dt) {
  if (world.over) return 0;
  let events = 0;
  world.time += dt;
  world.dayTime += dt;
  if (world.messageTime > 0) world.messageTime -= dt;

  for (const splash of world.splashes) splash.t += dt;
  world.splashes = world.splashes.filter((s) => s.t < 0.7);
  for (const float of world.floats) float.t += dt;
  world.floats = world.floats.filter((f) => f.t < 1.4);

  if (world.dayTime >= DAY_SECONDS) events |= advanceDay(world);
  if (world.over) return events | EVENT_OVER;

  const season = seasonOf(world);
  const dryRate = MOISTURE.dryPerSecond + (world.weather.dryExtra || 0);
  for (let i = 0; i < world.plots.length; i += 1) {
    const plot = world.plots[i];
    if (!plot.crop || plot.withered) continue;
    const crop = CROPS[plot.crop];
    if (plot.moisture > 0) {
      plot.moisture = Math.max(0, plot.moisture - MOISTURE.drinkPerSecond * dt);
      const rate = seasonRate(crop, season.id) * (plot.weed ? 0.5 : 1);
      plot.growth = Math.min(1, plot.growth + (dt / crop.growSeconds) * rate);
      plot.drySeconds = 0;
    } else {
      plot.drySeconds += dt;
      if (plot.drySeconds >= MOISTURE.witherAfterDrySeconds) {
        plot.withered = true;
        loseLife(world, `A ${crop.name} withered from thirst! Water your beds.`);
        if (world.over) return events | EVENT_OVER;
      }
    }
    plot.moisture = Math.max(0, plot.moisture - dryRate * dt * 0.4);
  }

  world.snailTimer -= dt;
  if (world.snailTimer <= 0) {
    world.snailTimer = SNAIL.spawnEverySeconds;
    spawnSnail(world);
  }
  world.weedTimer -= dt;
  if (world.weedTimer <= 0) {
    world.weedTimer = WEED.spawnEverySeconds;
    spawnWeed(world);
  }

  for (let i = world.snails.length - 1; i >= 0; i -= 1) {
    const snail = world.snails[i];
    const targetCol = snail.target % PLOT_COLS;
    const targetRow = Math.floor(snail.target / PLOT_COLS);
    snail.progress += (SNAIL.speed * dt) / 100;
    const startCol = snail.fromLeft ? -0.6 : PLOT_COLS - 0.4;
    snail.x = startCol + (targetCol + 0.5 - startCol) * Math.min(1, snail.progress);
    snail.y = targetRow + 0.5;
    if (snail.progress >= 1) {
      const plot = world.plots[snail.target];
      world.snails.splice(i, 1);
      if (plot.crop && !plot.withered && stageOf(plot) === 4) {
        world.plots[snail.target] = freshPlot();
        loseLife(world, 'A snail ate a ripe crop! Catch them with a click before they arrive.');
        if (world.over) return events | EVENT_OVER;
      }
    }
  }
  return events;
}

/** Reset the world to a fresh garden with a new seed. */
export function resetWorld(world, seed) {
  const fresh = createWorld(seed);
  for (const key of Object.keys(fresh)) world[key] = fresh[key];
}
