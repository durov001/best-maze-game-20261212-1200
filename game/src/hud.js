// The ledger furniture: paper ephemera — cream ledger panels, almanac notes,
// ink-navy type. Counts strip on top, stat cards on the right rail, the map
// that fills as you go, a thesis banner across the middle, field-notes
// tutorial card, and the results ledger when a garden is walked.

import {
  VIEW, INK, INK_SOFT, CREAM, CREAM_DEEP, GOLD, GOLD_BRIGHT, RUST,
  GARDENS, TOOLS, VOLUME_LINE, KEYS_LINE, THESIS, seasonOf, formatTime, formatPar,
} from './config.js';
import { roundRect, shade } from './render.js';
import { cellKey } from './maze.js';

const SERIF = 'Georgia, "Times New Roman", serif';

function ledgerCard(g, x, y, w, h) {
  g.fillStyle = 'rgba(8,14,28,0.42)';
  roundRect(g, x + 4, y + 6, w, h, 12);
  g.fill();
  const grad = g.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, CREAM);
  grad.addColorStop(1, CREAM_DEEP);
  g.fillStyle = grad;
  roundRect(g, x, y, w, h, 12);
  g.fill();
  g.strokeStyle = INK;
  g.lineWidth = 2.4;
  roundRect(g, x, y, w, h, 12);
  g.stroke();
  // Almanac double rule inside the card edge.
  g.strokeStyle = 'rgba(27,42,74,0.35)';
  g.lineWidth = 1.2;
  roundRect(g, x + 6, y + 6, w - 12, h - 12, 9);
  g.stroke();
}

function cardTitle(g, x, y, text) {
  g.fillStyle = INK;
  g.font = '700 17px ' + SERIF;
  g.textAlign = 'left';
  g.textBaseline = 'alphabetic';
  g.fillText(text, x, y);
  g.strokeStyle = 'rgba(27,42,74,0.45)';
  g.lineWidth = 1.4;
  g.beginPath();
  g.moveTo(x, y + 7);
  g.lineTo(x + 300, y + 7);
  g.stroke();
}

export function drawTopStrip(g, game) {
  const season = seasonOf(game.gardenIndex);
  g.fillStyle = INK;
  g.fillRect(0, 0, VIEW.width, VIEW.topH);
  g.fillStyle = GOLD;
  g.fillRect(0, VIEW.topH - 3, VIEW.width, 3);
  g.textBaseline = 'middle';
  g.textAlign = 'left';
  g.fillStyle = GOLD_BRIGHT;
  g.font = '700 25px ' + SERIF;
  g.fillText('HEDGEBOUND', 24, VIEW.topH / 2 + 1);
  g.fillStyle = CREAM;
  const line =
    'GARDEN ' + (game.gardenIndex + 1) + '/12 · ' + game.spec.name.toUpperCase() +
    ' · ' + season.name.toUpperCase() + ' · ' + game.garden.w + '×' + game.garden.h +
    ' · TIME ' + formatTime(game.runTime) + ' / PAR ' + formatPar(game.garden.par) +
    ' · STEPS ' + game.steps + ' · SEALS ' + game.sealsGrown +
    ' · SEEDS ' + game.seedsGot + '/' + game.spec.seeds +
    ' · MAP ' + game.exploredPct + '%';
  let stripSize = 20;
  g.font = '700 ' + stripSize + 'px ' + SERIF;
  while (g.measureText(line).width > VIEW.width - 212 - 18 && stripSize > 14) {
    stripSize -= 1;
    g.font = '700 ' + stripSize + 'px ' + SERIF;
  }
  g.fillText(line, 212, VIEW.topH / 2 + 1);
}

export function drawBottomStrip(g, game) {
  g.fillStyle = INK;
  g.fillRect(0, VIEW.bottomY, VIEW.width, VIEW.bottomH);
  g.fillStyle = GOLD;
  g.fillRect(0, VIEW.bottomY, VIEW.width, 3);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = CREAM;
  g.font = '700 20px ' + SERIF;
  g.fillText(VOLUME_LINE, VIEW.width / 2, VIEW.bottomY + 21);
  g.fillStyle = 'rgba(247,239,219,0.78)';
  g.font = '600 18px ' + SERIF;
  g.fillText(KEYS_LINE, VIEW.width / 2, VIEW.bottomY + 47);
  void game;
}

function drawMinimap(g, game, x, y, w) {
  const season = seasonOf(game.gardenIndex);
  const { w: gw, h: gh, walls } = game.garden;
  const mapH = 140;
  ledgerCard(g, x, y, w, mapH + 68);
  cardTitle(g, x + 18, y + 30, 'THE MAP FILLS AS YOU GO');
  g.fillStyle = GOLD;
  g.font = '700 24px ' + SERIF;
  g.textAlign = 'right';
  g.fillText(game.exploredPct + '%', x + w - 18, y + 31);
  const innerX = x + 18, innerY = y + 46, innerW = w - 36, innerH = mapH;
  const cw = innerW / gw, ch = innerH / gh;
  // Paper ground, then explored cells in season green, fog in ink wash.
  g.fillStyle = shade(season.ground, -6);
  g.fillRect(innerX, innerY, innerW, innerH);
  for (let cy = 0; cy < gh; cy++) {
    for (let cx = 0; cx < gw; cx++) {
      const key = cellKey(cx, cy);
      const px = innerX + cx * cw, py = innerY + cy * ch;
      if (game.sealed.has(key)) {
        g.fillStyle = season.hedgeMid;
        g.fillRect(px, py, cw + 0.6, ch + 0.6);
      } else if (game.explored.has(key)) {
        g.fillStyle = 'rgba(87,168,99,0.38)';
        g.fillRect(px, py, cw + 0.6, ch + 0.6);
      } else {
        g.fillStyle = 'rgba(27,42,74,0.30)';
        g.fillRect(px, py, cw + 0.6, ch + 0.6);
      }
    }
  }
  // Walls of explored ground, inked in.
  g.strokeStyle = 'rgba(27,42,74,0.75)';
  g.lineWidth = 1.6;
  g.beginPath();
  for (let cy = 0; cy < gh; cy++) {
    for (let cx = 0; cx < gw; cx++) {
      if (!game.explored.has(cellKey(cx, cy))) continue;
      const mask = walls[cy * gw + cx];
      const px = innerX + cx * cw, py = innerY + cy * ch;
      if (mask & 1) { g.moveTo(px, py); g.lineTo(px + cw, py); }
      if (mask & 8) { g.moveTo(px, py); g.lineTo(px, py + ch); }
      if (cx === gw - 1 && (mask & 2)) { g.moveTo(px + cw, py); g.lineTo(px + cw, py + ch); }
      if (cy === gh - 1 && (mask & 4)) { g.moveTo(px, py + ch); g.lineTo(px + cw, py + ch); }
    }
  }
  g.stroke();
  // Seeds seen, gate, and Wren.
  for (const seed of game.garden.seeds) {
    if (seed.taken || !game.explored.has(cellKey(seed.x, seed.y))) continue;
    g.fillStyle = GOLD;
    g.beginPath();
    g.arc(innerX + (seed.x + 0.5) * cw, innerY + (seed.y + 0.5) * ch, 4, 0, Math.PI * 2);
    g.fill();
  }
  const gate = game.garden.gate;
  g.fillStyle = GOLD_BRIGHT;
  g.strokeStyle = INK;
  g.lineWidth = 1.6;
  const gx = innerX + (gate.x + 0.5) * cw, gy = innerY + (gate.y + 0.5) * ch;
  g.beginPath();
  g.moveTo(gx, gy - 8);
  g.lineTo(gx + 7, gy + 6);
  g.lineTo(gx - 7, gy + 6);
  g.closePath();
  g.fill();
  g.stroke();
  const px = innerX + (game.player.x + 0.5) * cw;
  const py = innerY + (game.player.y + 0.5) * ch;
  g.fillStyle = RUST;
  g.strokeStyle = CREAM;
  g.lineWidth = 2;
  g.beginPath();
  g.arc(px, py, 6, 0, Math.PI * 2);
  g.fill();
  g.stroke();
  g.fillStyle = INK_SOFT;
  g.font = 'italic 600 16px ' + SERIF;
  g.textAlign = 'left';
  g.fillText('green = sealed behind you · gold = gate', x + 18, y + mapH + 60);
  return mapH + 68;
}

function statRow(g, x, y, w, label, value, accent) {
  g.fillStyle = INK_SOFT;
  g.font = '700 15px ' + SERIF;
  g.textAlign = 'left';
  g.fillText(label, x, y);
  g.fillStyle = accent || INK;
  g.font = '700 27px ' + SERIF;
  g.textAlign = 'right';
  g.fillText(value, x + w, y + 2);
}

function drawStatsCard(g, game, x, y, w) {
  const h = 178;
  ledgerCard(g, x, y, w, h);
  cardTitle(g, x + 18, y + 30, 'THE RUN, COUNTED');
  const ix = x + 18, iw = w - 36;
  statRow(g, ix, y + 62, iw, 'TIME', formatTime(game.runTime));
  statRow(g, ix, y + 92, iw, 'PAR', formatPar(game.garden.par),
    game.runTime <= game.garden.par ? '#2e7d46' : RUST);
  statRow(g, ix, y + 122, iw, 'STEPS · SEALS', game.steps + ' · ' + game.sealsGrown);
  statRow(g, ix, y + 152, iw, 'MOONSEEDS', game.seedsGot + ' / ' + game.spec.seeds, GOLD);
  g.fillStyle = INK_SOFT;
  g.font = 'italic 600 15px ' + SERIF;
  g.textAlign = 'left';
  g.fillText('medals ' + game.medalsWon + '/36 · feats ' + game.featsDoneCount + '/20', ix, y + h - 12);
  return h;
}

function drawToolsCard(g, game, x, y, w) {
  const h = 140;
  ledgerCard(g, x, y, w, h);
  cardTitle(g, x + 18, y + 30, 'TOOLS THAT REROUTE');
  const counts = { shears: game.shears, flare: game.flares, compass: game.pings };
  TOOLS.forEach((tool, i) => {
    const ty = y + 60 + i * 29;
    // Key cap.
    g.fillStyle = INK;
    roundRect(g, x + 18, ty - 17, 30, 26, 6);
    g.fill();
    g.fillStyle = CREAM;
    g.font = '700 17px ' + SERIF;
    g.textAlign = 'center';
    g.fillText(tool.key, x + 33, ty + 2);
    g.fillStyle = INK;
    g.font = '700 19px ' + SERIF;
    g.textAlign = 'left';
    g.fillText(tool.name, x + 58, ty + 2);
    g.fillStyle = INK_SOFT;
    g.font = 'italic 600 16px ' + SERIF;
    g.fillText(tool.note, x + 168, ty + 2);
    g.fillStyle = counts[tool.id] > 0 ? GOLD : RUST;
    g.font = '700 24px ' + SERIF;
    g.textAlign = 'right';
    g.fillText('×' + counts[tool.id], x + w - 18, ty + 3);
  });
  return h;
}

function wrapText(g, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line ? line + ' ' + word : word;
    if (g.measureText(trial).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = trial;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawStoryCard(g, game, x, y, w) {
  const h = 96;
  ledgerCard(g, x, y, w, h);
  cardTitle(g, x + 18, y + 28, 'FIELD NOTES');
  g.fillStyle = INK;
  g.font = 'italic 600 17.5px ' + SERIF;
  g.textAlign = 'left';
  const lines = wrapText(g, game.story, w - 36).slice(0, 3);
  lines.forEach((line, i) => g.fillText(line, x + 18, y + 52 + i * 20));
  return h;
}

export function drawRail(g, game) {
  const x = VIEW.railX, w = VIEW.railW;
  let y = VIEW.mazeY;
  y += drawMinimap(g, game, x, y, w) + 10;
  y += drawStatsCard(g, game, x, y, w) + 10;
  y += drawToolsCard(g, game, x, y, w) + 10;
  drawStoryCard(g, game, x, y, w);
}

// The thesis banner: the mechanic named huge across the middle of the scene.
export function drawBanner(g, game) {
  if (!game.banner) return;
  const remain = game.banner.until - game.clock;
  const alpha = Math.max(0, Math.min(1, remain / 0.6));
  const cx = VIEW.mazeX + VIEW.mazeW / 2;
  const cy = VIEW.mazeY + 100;
  g.save();
  g.globalAlpha = alpha;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  let size = 56;
  g.font = '700 ' + size + 'px ' + SERIF;
  while (g.measureText(game.banner.title).width > VIEW.mazeW - 70 && size > 30) {
    size -= 3;
    g.font = '700 ' + size + 'px ' + SERIF;
  }
  const tw = g.measureText(game.banner.title).width;
  const bw = Math.min(VIEW.mazeW - 40, tw + 64);
  const bh = size + 58;
  g.fillStyle = 'rgba(8,14,28,0.45)';
  roundRect(g, cx - bw / 2 + 4, cy - bh / 2 + 6, bw, bh, 14);
  g.fill();
  const grad = g.createLinearGradient(0, cy - bh / 2, 0, cy + bh / 2);
  grad.addColorStop(0, CREAM);
  grad.addColorStop(1, CREAM_DEEP);
  g.fillStyle = grad;
  roundRect(g, cx - bw / 2, cy - bh / 2, bw, bh, 14);
  g.fill();
  g.strokeStyle = INK;
  g.lineWidth = 3;
  roundRect(g, cx - bw / 2, cy - bh / 2, bw, bh, 14);
  g.stroke();
  g.strokeStyle = GOLD;
  g.lineWidth = 2;
  roundRect(g, cx - bw / 2 + 7, cy - bh / 2 + 7, bw - 14, bh - 14, 10);
  g.stroke();
  g.fillStyle = INK;
  g.fillText(game.banner.title, cx, cy - 16);
  g.fillStyle = INK_SOFT;
  g.font = 'italic 700 21px ' + SERIF;
  g.fillText(game.banner.sub, cx, cy + size / 2 + 8);
  g.restore();
}

// The tutorial, printed as field notes on the cover itself.
export function drawTutorialCard(g, game) {
  if (!game.tutorial) return;
  const w = 472, h = 252;
  const x = VIEW.mazeX + 22;
  const y = VIEW.mazeY + VIEW.mazeH - h - 20;
  ledgerCard(g, x, y, w, h);
  g.fillStyle = RUST;
  g.font = '700 24px ' + SERIF;
  g.textAlign = 'left';
  g.textBaseline = 'alphabetic';
  g.fillText('HOW TO WALK THE HEDGE', x + 22, y + 38);
  g.strokeStyle = 'rgba(27,42,74,0.45)';
  g.lineWidth = 1.4;
  g.beginPath();
  g.moveTo(x + 22, y + 48);
  g.lineTo(x + w - 22, y + 48);
  g.stroke();
  const lines = [
    ['Walk', 'WASD / arrows, or click a path'],
    ['The rule', THESIS.toLowerCase()],
    ['Goal', 'reach the golden gate, timed + counted'],
    ['Moonseeds', 'hide in dead ends — detours cost'],
    ['X shears', 'cut one seal · F flare lifts fog'],
    ['C compass', 'pings the gate · R restart'],
  ];
  lines.forEach(([head, body], i) => {
    const ly = y + 80 + i * 29;
    g.fillStyle = INK;
    g.font = '700 19px ' + SERIF;
    g.fillText(head, x + 22, ly);
    g.fillStyle = INK_SOFT;
    g.font = '600 19px ' + SERIF;
    g.fillText(body, x + 148, ly);
  });
}

// Results ledger when a garden is walked; the trapped note when it is not.
export function drawEndCard(g, game) {
  if (game.mode !== 'won' && game.mode !== 'trapped') return;
  const w = 560, h = game.mode === 'won' ? 372 : 300;
  const x = VIEW.mazeX + (VIEW.mazeW - w) / 2;
  const y = VIEW.mazeY + (VIEW.mazeH - h) / 2;
  g.fillStyle = 'rgba(10,18,36,0.45)';
  g.fillRect(VIEW.mazeX, VIEW.mazeY, VIEW.mazeW, VIEW.mazeH);
  ledgerCard(g, x, y, w, h);
  g.textAlign = 'center';
  if (game.mode === 'won') {
    const r = game.result;
    g.fillStyle = RUST;
    g.font = '700 40px ' + SERIF;
    g.fillText('THE GATE SWINGS WIDE', x + w / 2, y + 56);
    g.fillStyle = INK_SOFT;
    g.font = 'italic 700 20px ' + SERIF;
    g.fillText('Garden ' + (game.gardenIndex + 1) + ' · ' + game.spec.name +
      ' · walked, sealed and counted', x + w / 2, y + 88);
    const medalName = ['—', 'BRONZE LEAF', 'SILVER LEAF', 'GOLD LEAF'][r.medal];
    const rows = [
      ['TIME', formatTime(r.time) + '  (par ' + formatPar(r.par) + ')'],
      ['MEDAL', medalName],
      ['STEPS · SEALS GROWN', r.steps + ' · ' + r.seals],
      ['MOONSEEDS', r.seeds + ' / ' + r.seedsTotal],
      ['MAP FILLED', r.exploredPct + '%'],
      ['SCORE', String(r.score)],
    ];
    rows.forEach(([label, value], i) => {
      const ry = y + 132 + i * 34;
      g.fillStyle = INK_SOFT;
      g.font = '700 16px ' + SERIF;
      g.textAlign = 'left';
      g.fillText(label, x + 48, ry);
      g.fillStyle = i === 1 ? GOLD : INK;
      g.font = '700 26px ' + SERIF;
      g.textAlign = 'right';
      g.fillText(value, x + w - 48, ry + 2);
    });
    g.fillStyle = INK;
    g.font = '700 21px ' + SERIF;
    g.textAlign = 'center';
    const next = game.gardenIndex + 1 < GARDENS.length
      ? 'ENTER — next garden · R — walk it again'
      : 'ENTER — walk the twelve again · R — this garden again';
    g.fillText(next, x + w / 2, y + h - 26);
  } else {
    g.fillStyle = RUST;
    g.font = '700 40px ' + SERIF;
    g.fillText('THE HEDGE HAS YOU', x + w / 2, y + 60);
    g.fillStyle = INK;
    g.font = 'italic 700 21px ' + SERIF;
    const lines = wrapText(g,
      'No way on, no way back, no shears. ' + game.steps + ' steps, ' +
      game.sealsGrown + ' seals grown, ' + game.seedsGot + ' moonseeds pocketed, map ' +
      game.exploredPct + '% filled.', w - 96);
    lines.forEach((line, i) => g.fillText(line, x + w / 2, y + 104 + i * 27));
    g.fillStyle = INK_SOFT;
    g.font = '600 19px ' + SERIF;
    g.fillText('The hedge only wins the gardens you let it seal.', x + w / 2, y + 104 + lines.length * 27 + 16);
    g.fillStyle = INK;
    g.font = '700 22px ' + SERIF;
    g.fillText('R — walk the garden again', x + w / 2, y + h - 30);
  }
}

export function drawHud(g, game) {
  drawTopStrip(g, game);
  drawRail(g, game);
  drawBottomStrip(g, game);
  drawTutorialCard(g, game);
  drawBanner(g, game);
  drawEndCard(g, game);
}
