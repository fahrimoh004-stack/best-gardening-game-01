// Taman Embun — all canvas drawing. One fixed 1280x720 logical field, scaled
// to the window by main.js. Every panel the bounty asks to see on screen is
// drawn here: the beds at every growth stage, the watering can, the seed and
// harvest inventory, and the season calendar.

import { CROPS, CROP_ORDER, DAYS_PER_SEASON, PALETTE, SEASONS, STEP } from './config.js';
import { PLOT_COLS, PLOT_ROWS, roundOf, seasonOf, stageOf } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSE = 'pause';
export const SCREEN_OVER = 'over';

export const LAYOUT = {
  garden: { x: 28, y: 84, plotW: 206, plotH: 142, gap: 12 },
  pond: { x: 28, y: 548, w: 200, h: 92 },
  tools: [
    { id: 'can', rect: { x: 248, y: 552, w: 96, h: 62 } },
    { id: 'shovel', rect: { x: 356, y: 552, w: 96, h: 62 } },
    { id: 'net', rect: { x: 464, y: 552, w: 96, h: 62 } },
  ],
  gauge: { x: 580, y: 552, w: 308, h: 62 },
  calendar: { x: 916, y: 84, w: 340, h: 220 },
  inventory: { x: 916, y: 316, w: 340, h: 196 },
  basket: { x: 916, y: 524, w: 340, h: 76 },
  tips: { x: 916, y: 612, w: 340, h: 88 },
  seedRows: [],
  buyButtons: [],
  message: { x: 28, y: 656, w: 860, h: 48 },
};

for (let i = 0; i < 4; i += 1) {
  const y = LAYOUT.inventory.y + 38 + i * 36;
  LAYOUT.seedRows.push({ x: LAYOUT.inventory.x + 12, y, w: 216, h: 32 });
  LAYOUT.buyButtons.push({ x: LAYOUT.inventory.x + 240, y, w: 88, h: 32 });
}

export function plotRect(index) {
  const garden = LAYOUT.garden;
  const col = index % PLOT_COLS;
  const row = Math.floor(index / PLOT_COLS);
  return {
    x: garden.x + col * (garden.plotW + garden.gap),
    y: garden.y + row * (garden.plotH + garden.gap),
    w: garden.plotW,
    h: garden.plotH,
  };
}

/** Index of a snail currently over `plotIndex`, or -1. */
export function snailAt(world, plotIndex) {
  for (let i = 0; i < world.snails.length; i += 1) {
    const snail = world.snails[i];
    const col = Math.round(snail.x - 0.5);
    const row = Math.floor(snail.y);
    if (row * PLOT_COLS + col === plotIndex) return i;
  }
  return -1;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align = 'left', bold = false) {
  ctx.fillStyle = color;
  ctx.font = `${bold ? '700' : '400'} ${size}px ${'system-ui, sans-serif'}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

function drawPanel(ctx, rect, fill = PALETTE.panel) {
  ctx.fillStyle = PALETTE.panelEdge;
  roundRect(ctx, rect.x + 2, rect.y + 3, rect.w, rect.h, 12);
  ctx.fill();
  ctx.fillStyle = fill;
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 12);
  ctx.fill();
}

function drawPlant(ctx, plot, rect) {
  const cx = rect.x + rect.w / 2;
  const baseY = rect.y + rect.h - 26;
  const crop = CROPS[plot.crop];
  const stage = stageOf(plot);
  if (plot.withered) {
    ctx.strokeStyle = '#8a6a3b';
    ctx.lineWidth = 3;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.moveTo(cx + i * 26, baseY);
      ctx.quadraticCurveTo(cx + i * 26 + 8, baseY - 18, cx + i * 26 - 6, baseY - 30);
      ctx.stroke();
    }
    text(ctx, 'WITHERED', cx, rect.y + 20, 13, '#d8b25e', 'center', true);
    return;
  }
  if (stage === 0) {
    ctx.fillStyle = '#3d2b18';
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.arc(cx + i * 24, baseY - 4, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  // Stem.
  ctx.strokeStyle = crop.sproutColor;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx, baseY);
  ctx.lineTo(cx, baseY - 34 - stage * 8);
  ctx.stroke();
  if (stage === 1) {
    ctx.fillStyle = crop.sproutColor;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(cx + side * 10, baseY - 30, 12, 6, side * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  // Leafy bush.
  ctx.fillStyle = crop.sproutColor;
  const topY = baseY - 34 - stage * 8;
  for (const [dx, dy, r] of [[-22, -6, 15], [0, -14, 18], [22, -6, 15], [-10, -22, 14], [12, -22, 14]]) {
    ctx.beginPath();
    ctx.arc(cx + dx, topY + dy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  if (stage === 2) return;
  if (stage === 3) {
    ctx.fillStyle = crop.ripeColor;
    for (const [dx, dy] of [[-18, -18], [4, -26], [20, -12]]) {
      ctx.beginPath();
      ctx.arc(cx + dx, topY + dy, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    text(ctx, 'BUDDING', cx, rect.y + 20, 12, '#e8f7e4', 'center', true);
    return;
  }
  // Ripe fruit, drawn per crop.
  const fruitY = topY - 8;
  ctx.fillStyle = crop.ripeColor;
  if (crop.fruit === 'round') {
    for (const [dx, dy, r] of [[-20, -4, 11], [2, -14, 12], [20, -2, 10]]) {
      ctx.beginPath();
      ctx.arc(cx + dx, fruitY + dy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2f7a1e';
      ctx.fillRect(cx + dx - 2, fruitY + dy - r - 4, 4, 6);
      ctx.fillStyle = crop.ripeColor;
    }
  } else if (crop.fruit === 'root') {
    for (const [dx, dy] of [[-20, 0], [0, -8], [20, 0]]) {
      ctx.beginPath();
      ctx.moveTo(cx + dx - 8, fruitY + dy + 12);
      ctx.lineTo(cx + dx + 8, fruitY + dy + 12);
      ctx.lineTo(cx + dx, fruitY + dy + 34);
      ctx.closePath();
      ctx.fill();
    }
  } else if (crop.fruit === 'big') {
    ctx.beginPath();
    ctx.ellipse(cx, fruitY + 6, 30, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c85a00';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, fruitY - 18);
    ctx.quadraticCurveTo(cx - 4, fruitY + 6, cx, fruitY + 28);
    ctx.stroke();
  } else {
    // Sunflower: yellow petals around a brown heart, on a tall stem.
    ctx.strokeStyle = crop.sproutColor;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cx, baseY);
    ctx.lineTo(cx, fruitY - 6);
    ctx.stroke();
    ctx.fillStyle = crop.ripeColor;
    for (let i = 0; i < 8; i += 1) {
      const angle = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(cx + Math.cos(angle) * 16, fruitY - 6 + Math.sin(angle) * 16, 10, 5, angle, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#6b4423';
    ctx.beginPath();
    ctx.arc(cx, fruitY - 6, 11, 0, Math.PI * 2);
    ctx.fill();
  }
  text(ctx, 'RIPE! Click to harvest', cx, rect.y + 20, 12, '#ffe08a', 'center', true);
}

function drawPlot(ctx, world, index) {
  const plot = world.plots[index];
  const rect = plotRect(index);
  const wet = plot.moisture > 0.25;
  ctx.fillStyle = PALETTE.bedEdge;
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 10);
  ctx.fill();
  ctx.fillStyle = wet ? '#7a5230' : PALETTE.soil;
  roundRect(ctx, rect.x + 3, rect.y + 3, rect.w - 6, rect.h - 6, 8);
  ctx.fill();
  // Furrows.
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 2;
  for (let i = 1; i <= 3; i += 1) {
    ctx.beginPath();
    ctx.moveTo(rect.x + 10, rect.y + (rect.h / 4) * i);
    ctx.lineTo(rect.x + rect.w - 10, rect.y + (rect.h / 4) * i);
    ctx.stroke();
  }
  // Moisture bar along the bottom of the bed.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(rect.x + 10, rect.y + rect.h - 12, rect.w - 20, 5);
  ctx.fillStyle = plot.moisture > 0.25 ? PALETTE.water : '#c98f4e';
  ctx.fillRect(rect.x + 10, rect.y + rect.h - 12, (rect.w - 20) * Math.max(0.04, plot.moisture), 5);
  if (plot.crop) drawPlant(ctx, plot, rect);
  else text(ctx, 'empty bed', rect.x + rect.w / 2, rect.y + rect.h / 2, 13, 'rgba(244,241,228,0.55)', 'center');
  if (plot.weed) {
    ctx.strokeStyle = '#2f5d23';
    ctx.lineWidth = 3;
    const wx = rect.x + rect.w - 26;
    const wy = rect.y + 30;
    for (let i = -2; i <= 2; i += 1) {
      ctx.beginPath();
      ctx.moveTo(wx, wy);
      ctx.lineTo(wx + i * 6, wy - 18 - Math.abs(i) * -2);
      ctx.stroke();
    }
    text(ctx, 'WEED', wx, wy + 16, 11, '#cfe8b0', 'center', true);
  }
  if (plot.crop && !plot.withered && stageOf(plot) === 4) {
    ctx.strokeStyle = `rgba(242,201,76,${0.55 + 0.4 * Math.sin(world.time * 4)})`;
    ctx.lineWidth = 3;
    roundRect(ctx, rect.x + 1, rect.y + 1, rect.w - 2, rect.h - 2, 10);
    ctx.stroke();
  }
}

function drawTopBar(ctx, world) {
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(0, 0, 1280, 64);
  ctx.fillStyle = PALETTE.panelEdge;
  ctx.fillRect(0, 64, 1280, 3);
  text(ctx, '🌱 TAMAN EMBUN', 24, 42, 26, PALETTE.text, 'left', true);
  const season = seasonOf(world);
  text(ctx, `Score ${world.score}`, 330, 41, 20, PALETTE.gold, 'left', true);
  text(ctx, `🪙 ${world.coins}`, 470, 41, 20, PALETTE.text, 'left', true);
  let hearts = '';
  for (let i = 0; i < 3; i += 1) hearts += i < world.lives ? '♥ ' : '♡ ';
  text(ctx, hearts.trim(), 580, 41, 22, world.lives === 1 ? PALETTE.red : '#ff8a80', 'left', true);
  text(ctx, `Round ${roundOf(world)}`, 700, 41, 19, PALETTE.text, 'left', true);
  text(ctx, `${season.name} · Day ${world.day}/${DAYS_PER_SEASON} · Year ${world.year}`, 810, 41, 19, season.color, 'left', true);
  text(ctx, `${world.weather.icon} ${world.weather.name}`, 1150, 41, 19, PALETTE.muted, 'left', true);
}

function drawPond(ctx, world) {
  const pond = LAYOUT.pond;
  ctx.fillStyle = '#2e6ea8';
  ctx.beginPath();
  ctx.ellipse(pond.x + pond.w / 2, pond.y + pond.h / 2, pond.w / 2, pond.h / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.pond;
  ctx.beginPath();
  ctx.ellipse(pond.x + pond.w / 2, pond.y + pond.h / 2 - 4, pond.w / 2 - 10, pond.h / 2 - 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(pond.x + pond.w / 2, pond.y + pond.h / 2, pond.w / 4, pond.h / 5, 0, 0, Math.PI * 2);
  ctx.stroke();
  // Reeds at the pond edge.
  ctx.strokeStyle = '#3f7a3a';
  ctx.lineWidth = 3;
  for (const [dx, h] of [[-70, 26], [-58, 34], [66, 28], [78, 22]]) {
    ctx.beginPath();
    ctx.moveTo(pond.x + pond.w / 2 + dx, pond.y + 18);
    ctx.lineTo(pond.x + pond.w / 2 + dx, pond.y + 18 - h);
    ctx.stroke();
  }
  text(ctx, 'POND', pond.x + pond.w / 2, pond.y + pond.h / 2 + 4, 15, '#eaf6ff', 'center', true);
  text(ctx, 'click to refill the can', pond.x + pond.w / 2, pond.y + pond.h / 2 + 22, 11, '#cfe8ff', 'center');
}

function drawToolIcon(ctx, id, x, y) {
  ctx.lineWidth = 3;
  if (id === 'can') {
    ctx.strokeStyle = '#cfd8dc';
    ctx.fillStyle = '#90a4ae';
    roundRect(ctx, x - 14, y - 6, 28, 20, 5);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + 12, y + 2);
    ctx.lineTo(x + 26, y - 12);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - 14, y + 2);
    ctx.quadraticCurveTo(x - 28, y + 2, x - 26, y - 12);
    ctx.stroke();
    ctx.fillStyle = PALETTE.water;
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.arc(x + 24 + i * 4, y - 18 + i * 6, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (id === 'shovel') {
    ctx.strokeStyle = '#8d6e63';
    ctx.beginPath();
    ctx.moveTo(x - 14, y + 14);
    ctx.lineTo(x + 12, y - 12);
    ctx.stroke();
    ctx.fillStyle = '#b0bec5';
    ctx.beginPath();
    ctx.moveTo(x + 12, y - 12);
    ctx.lineTo(x + 24, y - 8);
    ctx.lineTo(x + 20, y + 6);
    ctx.lineTo(x + 8, y + 2);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.strokeStyle = '#d7ccc8';
    ctx.beginPath();
    ctx.arc(x + 6, y - 6, 14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(215,204,200,0.6)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x - 8, y - 6);
    ctx.lineTo(x + 20, y - 6);
    ctx.moveTo(x + 6, y - 20);
    ctx.lineTo(x + 6, y + 8);
    ctx.stroke();
    ctx.strokeStyle = '#8d6e63';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x - 2, y + 6);
    ctx.lineTo(x - 16, y + 18);
    ctx.stroke();
  }
}

function drawToolbar(ctx, world) {
  const tools = [
    { id: 'can', label: 'Can', key: 'W' },
    { id: 'shovel', label: 'Shovel', key: 'S' },
    { id: 'net', label: 'Net', key: 'N' },
  ];
  tools.forEach((tool, i) => {
    const rect = LAYOUT.tools[i].rect;
    const selected = world.tool === tool.id && !world.seedArmed;
    drawPanel(ctx, rect, selected ? '#547a5e' : PALETTE.panelLight);
    if (selected) {
      ctx.strokeStyle = PALETTE.gold;
      ctx.lineWidth = 3;
      roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 12);
      ctx.stroke();
    }
    drawToolIcon(ctx, tool.id, rect.x + rect.w / 2, rect.y + 24);
    text(ctx, `${tool.label} (${tool.key})`, rect.x + rect.w / 2, rect.y + 52, 12, PALETTE.text, 'center', true);  });
  // Water gauge.
  const gauge = LAYOUT.gauge;
  drawPanel(ctx, gauge);
  text(ctx, 'WATER IN CAN', gauge.x + 14, gauge.y + 22, 12, PALETTE.muted, 'left', true);
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  roundRect(ctx, gauge.x + 14, gauge.y + 30, gauge.w - 28, 18, 9);
  ctx.fill();
  ctx.fillStyle = PALETTE.water;
  roundRect(ctx, gauge.x + 14, gauge.y + 30, (gauge.w - 28) * (world.can / 100), 18, 9);
  ctx.fill();
  text(ctx, `${Math.round(world.can)}%`, gauge.x + gauge.w - 14, gauge.y + 22, 12, PALETTE.text, 'right', true);
  // Message line.
  if (world.message && world.messageTime > 0) {
    text(ctx, world.message, LAYOUT.message.x, LAYOUT.message.y + 22, 16, '#ffe08a', 'left');
  } else {
    const hint = world.seedArmed
      ? `Planting ${CROPS[world.selectedSeed].name} — click an empty bed. Ripe crops: click to harvest.`
      : 'Click a bed to water it. Pick a seed packet (keys 1–4) to plant. Ripe crops: click to harvest.';
    text(ctx, hint, LAYOUT.message.x, LAYOUT.message.y + 22, 15, PALETTE.muted, 'left');
  }
}

function drawCalendar(ctx, world) {
  const cal = LAYOUT.calendar;
  drawPanel(ctx, cal);
  text(ctx, '📅 SEASON CALENDAR', cal.x + 16, cal.y + 26, 15, PALETTE.text, 'left', true);
  text(ctx, `Year ${world.year}`, cal.x + cal.w - 16, cal.y + 26, 14, PALETTE.muted, 'right');
  SEASONS.forEach((season, s) => {
    const y = cal.y + 44 + s * 42;
    const isCurrent = s === world.seasonIndex;
    text(ctx, season.name, cal.x + 16, y + 13, 13, isCurrent ? season.color : PALETTE.muted, 'left', isCurrent);
    for (let d = 0; d < DAYS_PER_SEASON; d += 1) {
      const x = cal.x + 78 + d * 8.4;
      const isToday = isCurrent && d + 1 === world.day;
      const isPast = isCurrent ? d + 1 < world.day : s < world.seasonIndex;
      ctx.fillStyle = isToday ? '#ffffff' : isPast ? season.color : 'rgba(255,255,255,0.16)';
      ctx.fillRect(x, y, 7, 12);
      if (isToday) {
        ctx.strokeStyle = PALETTE.gold;
        ctx.lineWidth = 2;
        ctx.strokeRect(x - 1.5, y - 1.5, 10, 15);
      }
    }
  });
}

function drawInventory(ctx, world) {
  const inv = LAYOUT.inventory;
  drawPanel(ctx, inv);
  text(ctx, '🎒 SEED & HARVEST INVENTORY', inv.x + 16, inv.y + 26, 15, PALETTE.text, 'left', true);
  CROP_ORDER.forEach((cropId, i) => {
    const crop = CROPS[cropId];
    const row = LAYOUT.seedRows[i];
    const selected = world.seedArmed && world.selectedSeed === cropId;
    if (selected) {
      ctx.fillStyle = 'rgba(242,201,76,0.18)';
      roundRect(ctx, row.x - 4, row.y - 4, row.w + 8, row.h + 8, 8);
      ctx.fill();
    }
    ctx.fillStyle = crop.ripeColor;
    ctx.beginPath();
    ctx.arc(row.x + 12, row.y + 16, 8, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, `${crop.short}  ×${world.seeds[cropId]}`, row.x + 28, row.y + 21, 14, PALETTE.text, 'left', selected);
    text(ctx, `key ${crop.key}`, row.x + 128, row.y + 21, 12, PALETTE.muted, 'left');
    const buy = LAYOUT.buyButtons[i];
    ctx.fillStyle = world.coins >= crop.seedCost ? '#4e8a3a' : '#5a5a52';
    roundRect(ctx, buy.x, buy.y, buy.w, buy.h, 8);
    ctx.fill();
    text(ctx, `Buy ${crop.seedCost}🪙`, buy.x + buy.w / 2, buy.y + 21, 12, '#ffffff', 'center', true);
  });
  text(ctx, 'Click a seed, then click an empty bed to plant it.', inv.x + 16, inv.y + inv.h - 10, 12, PALETTE.muted, 'left');
}

function drawBasket(ctx, world) {
  const basket = LAYOUT.basket;
  drawPanel(ctx, basket);
  text(ctx, '🧺 HARVEST BASKET', basket.x + 16, basket.y + 26, 15, PALETTE.text, 'left', true);
  text(ctx, `${world.harvests} harvested`, basket.x + basket.w - 16, basket.y + 26, 13, PALETTE.gold, 'right', true);
  const parts = CROP_ORDER.map((id) => `${CROPS[id].short} ${world.basket[id]}`);
  text(ctx, parts.join('   ·   '), basket.x + 16, basket.y + 52, 13, PALETTE.text, 'left');
}

function drawTips(ctx, world) {
  const tips = LAYOUT.tips;
  drawPanel(ctx, tips, '#31493a');
  const season = seasonOf(world);
  const loved = CROP_ORDER.filter((id) => CROPS[id].seasons.includes(season.id)).map((id) => CROPS[id].name);
  text(ctx, `In ${season.name}, ${loved.join(' & ')} grow fastest.`, tips.x + 16, tips.y + 26, 13, PALETTE.text, 'left');
  text(ctx, 'Rain waters every bed for free. Snails', tips.x + 16, tips.y + 48, 13, PALETTE.muted, 'left');
  text(ctx, 'love ripe crops — click them to catch them!', tips.x + 16, tips.y + 68, 13, PALETTE.muted, 'left');
}

function drawSnails(ctx, world) {
  const garden = LAYOUT.garden;
  for (const snail of world.snails) {
    const x = garden.x + snail.x * (garden.plotW + garden.gap) + 10;
    const y = garden.y + snail.y * (garden.plotH + garden.gap) + 10;
    ctx.fillStyle = '#c9a06a';
    ctx.beginPath();
    ctx.ellipse(x, y, 16, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8d6e63';
    ctx.beginPath();
    ctx.arc(x - 2, y - 6, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#5d4037';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(x - 2, y - 6, 5, 0, Math.PI * 1.5);
    ctx.stroke();
    ctx.strokeStyle = '#3e2723';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 12, y - 6);
    ctx.lineTo(x + 16, y - 14);
    ctx.moveTo(x + 8, y - 7);
    ctx.lineTo(x + 10, y - 15);
    ctx.stroke();
  }
}

function drawSplashes(ctx, world) {
  const garden = LAYOUT.garden;
  for (const splash of world.splashes) {
    const rect = plotRect(splash.row * PLOT_COLS + splash.col);
    const alpha = 1 - splash.t / 0.7;
    ctx.fillStyle = `rgba(79,195,247,${alpha})`;
    for (let i = 0; i < 8; i += 1) {
      const dx = ((i * 37) % 120) - 60;
      const dy = splash.t * 160 + (i % 3) * 8;
      ctx.beginPath();
      ctx.arc(rect.x + rect.w / 2 + dx, rect.y + 20 + dy, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  for (const float of world.floats) {
    const rect = plotRect(float.row * PLOT_COLS + float.col);
    const alpha = 1 - float.t / 1.4;
    text(ctx, float.text, rect.x + rect.w / 2, rect.y + 40 - float.t * 40, 20, `rgba(242,201,76,${alpha})`, 'center', true);
  }
}

function drawWateringCanCursor(ctx, world, mouse) {
  if (!mouse || world.tool !== 'can') return;
  const garden = LAYOUT.garden;
  if (mouse.x < garden.x - 20 || mouse.x > garden.x + 4 * garden.plotW + 3 * garden.gap + 20) return;
  if (mouse.y < garden.y - 20 || mouse.y > garden.y + 3 * garden.plotH + 2 * garden.gap + 20) return;
  ctx.save();
  ctx.globalAlpha = 0.95;
  ctx.translate(mouse.x + 18, mouse.y - 14);
  ctx.rotate(0.15);
  drawToolIcon(ctx, 'can', 0, 0);
  ctx.restore();
}

function drawTitle(ctx, world, best) {
  ctx.fillStyle = 'rgba(20,32,22,0.72)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.fillStyle = '#2c4632';
  roundRect(ctx, 290, 110, 700, 500, 20);
  ctx.fill();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 3;
  roundRect(ctx, 290, 110, 700, 500, 20);
  ctx.stroke();
  text(ctx, '🌱', 640, 200, 64, '#ffffff', 'center');
  text(ctx, 'TAMAN EMBUN', 640, 268, 56, PALETTE.text, 'center', true);
  text(ctx, 'A four-season garden game', 640, 306, 22, PALETTE.gold, 'center');
  text(ctx, 'Plant seeds, water the beds, chase off snails and', 640, 356, 18, PALETTE.text, 'center');
  text(ctx, 'harvest before the season turns. Three hearts —', 640, 382, 18, PALETTE.text, 'center');
  text(ctx, 'a withered crop or a snail\'s dinner costs one.', 640, 408, 18, PALETTE.text, 'center');
  text(ctx, 'Mouse: click beds, pond, seeds & tools', 640, 452, 16, PALETTE.muted, 'center');
  text(ctx, 'Keys: 1–4 seeds · W can · S shovel · N net · P pause', 640, 478, 16, PALETTE.muted, 'center');
  text(ctx, '▶  CLICK OR PRESS ENTER TO START', 640, 536, 22, PALETTE.gold, 'center', true);
  if (best > 0) text(ctx, `Best score: ${best}`, 640, 576, 16, PALETTE.muted, 'center');
}

function drawGameOver(ctx, world, best) {
  ctx.fillStyle = 'rgba(20,32,22,0.78)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.fillStyle = '#2c4632';
  roundRect(ctx, 330, 130, 620, 460, 20);
  ctx.fill();
  ctx.strokeStyle = world.victory ? PALETTE.gold : PALETTE.red;
  ctx.lineWidth = 3;
  roundRect(ctx, 330, 130, 620, 460, 20);
  ctx.stroke();
  text(ctx, world.victory ? '🌻 A FULL YEAR!' : '🥀 THE GARDEN RESTS', 640, 220, 40, PALETTE.text, 'center', true);
  text(ctx, world.overReason, 640, 266, 17, PALETTE.muted, 'center');
  text(ctx, `Score: ${world.score}`, 640, 330, 30, PALETTE.gold, 'center', true);
  text(ctx, `Harvests: ${world.harvests}   ·   Planted: ${world.planted}   ·   Snails caught: ${world.snailsCaught}`, 640, 372, 17, PALETTE.text, 'center');
  text(ctx, `Reached Round ${roundOf(world)} · ${seasonOf(world).name}, Year ${world.year}`, 640, 402, 17, PALETTE.text, 'center');
  text(ctx, `Best score: ${Math.max(best, world.score)}`, 640, 446, 17, PALETTE.muted, 'center');
  text(ctx, '▶  PRESS ENTER OR CLICK TO PLAY AGAIN', 640, 520, 20, PALETTE.gold, 'center', true);
}

function drawPause(ctx) {
  ctx.fillStyle = 'rgba(20,32,22,0.6)';
  ctx.fillRect(0, 0, 1280, 720);
  text(ctx, 'PAUSED', 640, 340, 48, PALETTE.text, 'center', true);
  text(ctx, 'Press P to keep gardening', 640, 390, 20, PALETTE.muted, 'center');
}

/** Draw the whole scene for `screen`, with the live world behind it. */
export function render(ctx, world, screen, mouse, best) {
  const season = seasonOf(world);
  const sky = ctx.createLinearGradient(0, 0, 0, 720);
  sky.addColorStop(0, season.sky);
  sky.addColorStop(0.55, season.tint);
  sky.addColorStop(1, '#5d8a4a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1280, 720);
  // Sun.
  ctx.fillStyle = '#fff3b0';
  ctx.beginPath();
  ctx.arc(1200, 52, 26, 0, Math.PI * 2);
  ctx.fill();
  // Lawn behind the beds.
  ctx.fillStyle = PALETTE.grass;
  ctx.fillRect(0, 72, 1280, 648);
  ctx.fillStyle = 'rgba(0,0,0,0.06)';
  for (let i = 0; i < 24; i += 1) ctx.fillRect(0, 90 + i * 28, 1280, 6);

  drawTopBar(ctx, world);
  for (let i = 0; i < world.plots.length; i += 1) drawPlot(ctx, world, i);
  drawSnails(ctx, world);
  drawSplashes(ctx, world);
  drawPond(ctx, world);
  drawToolbar(ctx, world);
  drawCalendar(ctx, world);
  drawInventory(ctx, world);
  drawBasket(ctx, world);
  drawTips(ctx, world);
  if (screen === SCREEN_PLAY) drawWateringCanCursor(ctx, world, mouse);
  if (screen === SCREEN_TITLE) drawTitle(ctx, world, best);
  else if (screen === SCREEN_OVER) drawGameOver(ctx, world, best);
  else if (screen === SCREEN_PAUSE) drawPause(ctx);
}
