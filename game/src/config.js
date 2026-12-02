// Taman Embun — tuning, crops, seasons and palette in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to
// the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

/** Seconds of real time in one garden day. A season is 30 days. */
export const DAY_SECONDS = 4;
export const DAYS_PER_SEASON = 30;

export const START_LIVES = 3;
export const START_COINS = 24;
export const START_SEEDS = { tomato: 3, carrot: 4, pumpkin: 2, sunflower: 2 };

export const CAN_CAPACITY = 100;
export const CAN_PER_WATER = 12;

/** Moisture 0..1. A planted crop drinks while it grows; dry soil stalls it. */
export const MOISTURE = {
  plant: 0.55,
  rain: 1,
  drinkPerSecond: 0.022,
  dryPerSecond: 0.012,
  witherAfterDrySeconds: 26,
};

/** One life is lost when a crop withers from thirst or a snail eats a ripe one. */
export const SNAIL = {
  spawnEverySeconds: 26,
  firstSpawnSeconds: 20,
  speed: 26,
  eatRewardCoins: 0,
  catchBonusCoins: 2,
};

export const WEED = { spawnEverySeconds: 34, firstSpawnSeconds: 26 };

/** Crops: growth seconds are for a watered plant in its best season. */
export const CROPS = {
  tomato: {
    id: 'tomato',
    name: 'Tomat',
    short: 'Tomat',
    key: '1',
    seedCost: 4,
    sellValue: 12,
    growSeconds: 15,
    seasons: ['summer'],
    sproutColor: '#7ec850',
    ripeColor: '#e23b2e',
    fruit: 'round',
  },
  carrot: {
    id: 'carrot',
    name: 'Wortel',
    short: 'Wortel',
    key: '2',
    seedCost: 2,
    sellValue: 8,
    growSeconds: 11,
    seasons: ['spring', 'autumn'],
    sproutColor: '#6fae4e',
    ripeColor: '#f08a1d',
    fruit: 'root',
  },
  pumpkin: {
    id: 'pumpkin',
    name: 'Labu',
    short: 'Labu',
    key: '3',
    seedCost: 6,
    sellValue: 20,
    growSeconds: 21,
    seasons: ['autumn'],
    sproutColor: '#5da24a',
    ripeColor: '#f5820b',
    fruit: 'big',
  },
  sunflower: {
    id: 'sunflower',
    name: 'Bunga Matahari',
    short: 'Matahari',
    key: '4',
    seedCost: 5,
    sellValue: 15,
    growSeconds: 17,
    seasons: ['summer'],
    sproutColor: '#79bd58',
    ripeColor: '#f7c948',
    fruit: 'flower',
  },
};

export const CROP_ORDER = ['tomato', 'carrot', 'pumpkin', 'sunflower'];

/** Growth stages shown on the beds: 0 seed, 1 sprout, 2 leafy, 3 budding, 4 ripe. */
export const STAGE_COUNT = 5;

export const SEASONS = [
  { id: 'spring', name: 'Spring', indonesian: 'Semi', color: '#8fd694', sky: '#bfe8c9', tint: '#e8f7e4' },
  { id: 'summer', name: 'Summer', indonesian: 'Panas', color: '#f2c94c', sky: '#ffe9a8', tint: '#fff6d8' },
  { id: 'autumn', name: 'Autumn', indonesian: 'Gugur', color: '#e07840', sky: '#f6cfa8', tint: '#fdeede' },
  { id: 'winter', name: 'Winter', indonesian: 'Dingin', color: '#7fb3d5', sky: '#cfe3f2', tint: '#e8f2fa' },
];

/** Growth multiplier when a crop is out of season; winter is hard on everything. */
export const SEASON_RATE = { inSeason: 1, outSeason: 0.45, winter: 0.2 };

export const WEATHER = [
  { id: 'sunny', name: 'Sunny', icon: '☀', weight: 55, dryExtra: 0.006 },
  { id: 'cloudy', name: 'Cloudy', icon: '☁', weight: 28, dryExtra: 0.0 },
  { id: 'rain', name: 'Rain', icon: '☂', weight: 17, dryExtra: -0.05 },
];

export const TOOLS = {
  can: { id: 'can', name: 'Watering Can', key: 'W' },
  shovel: { id: 'shovel', name: 'Shovel', key: 'S' },
  net: { id: 'net', name: 'Bug Net', key: 'N' },
};

export const PALETTE = {
  soil: '#6b4a2f',
  soilDark: '#54371f',
  soilLight: '#8a6238',
  bedEdge: '#4a3018',
  grass: '#69a84f',
  grassDark: '#4e8a3a',
  panel: '#2c4632',
  panelLight: '#3a5a42',
  panelEdge: '#1d3023',
  text: '#f4f1e4',
  muted: '#b9c4a8',
  gold: '#f2c94c',
  red: '#e5534b',
  water: '#4fc3f7',
  pond: '#5aa9e6',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Best score between visits (this browser only). */
export const BEST_KEY = 'taman-embun.best';
