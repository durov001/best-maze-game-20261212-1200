// The scene: a night hedge garden printed on cream paper. Hedge walls are
// gradient blob clusters with leaf speckle, never flat boxes; Wren the
// hedge-keeper is one big curved silhouette with a lantern; the golden gate
// is the only gold thing standing. Static ground and hedges pre-render once
// per garden; seals, mist, particles and labels draw live.

import { VIEW, INK, CREAM, GOLD, GOLD_BRIGHT, RUST, seasonOf } from './config.js';
import { hash2 } from './random.js';
import { cellKey } from './maze.js';

const CELL = VIEW.cell;

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.camX = 0;
    this.camY = 0;
    this.playerPx = null;
    this.stride = 0;
    this.squash = 0;
    this.particles = [];
    this.layer = null;
    this.layerKey = '';
    this.shake = 0;
  }

  cellCenter(x, y) {
    return { x: x * CELL + CELL / 2, y: y * CELL + CELL / 2 };
  }

  worldToScreen(wx, wy) {
    return { x: VIEW.mazeX + wx - this.camX, y: VIEW.mazeY + wy - this.camY };
  }

  snapCamera(game) {
    const c = this.cellCenter(game.player.x, game.player.y);
    this.playerPx = { ...c };
    this.camX = c.x - VIEW.mazeW / 2;
    this.camY = c.y - VIEW.mazeH / 2;
    this.clampCamera(game);
  }

  clampCamera(game) {
    const worldW = game.garden.w * CELL;
    const worldH = game.garden.h * CELL;
    const margin = 70;
    this.camX = Math.max(-margin, Math.min(worldW + margin - VIEW.mazeW, this.camX));
    this.camY = Math.max(-margin, Math.min(worldH + margin - VIEW.mazeH, this.camY));
  }

  updateCamera(game, dt) {
    const target = this.cellCenter(game.player.x, game.player.y);
    if (!this.playerPx) this.playerPx = { ...target };
    const k = Math.min(1, dt * 9);
    const dx = target.x - this.playerPx.x;
    const dy = target.y - this.playerPx.y;
    this.playerPx.x += dx * k;
    this.playerPx.y += dy * k;
    const moving = Math.hypot(dx, dy);
    if (moving > 2) this.stride += dt * 11;
    this.squash = Math.max(0, this.squash - dt * 5);
    const look = { east: [46, 0], west: [-46, 0], north: [0, -34], south: [0, 34] }[game.facing];
    const wantX = this.playerPx.x + look[0] - VIEW.mazeW / 2;
    const wantY = this.playerPx.y + look[1] - VIEW.mazeH / 2;
    const ck = Math.min(1, dt * 4.5);
    this.camX += (wantX - this.camX) * ck;
    this.camY += (wantY - this.camY) * ck;
    this.clampCamera(game);
    this.shake = Math.max(0, this.shake - dt * 2.4);
  }

  spawnLeaves(wx, wy, count, colours, spread) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = 40 + Math.random() * (spread || 130);
      this.particles.push({
        x: wx, y: wy,
        vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90,
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 9,
        life: 0, ttl: 0.9 + Math.random() * 0.9,
        size: 5 + Math.random() * 7,
        colour: colours[i % colours.length],
      });
    }
  }

  handleEvent(game, event) {
    const season = seasonOf(game.gardenIndex);
    if (event.type === 'seal') {
      const c = this.cellCenter(event.x, event.y);
      this.spawnLeaves(c.x, c.y, 16, [season.leaf, season.hedgeLit, GOLD_BRIGHT], 150);
      this.squash = 1;
    } else if (event.type === 'seed') {
      const c = this.cellCenter(event.x, event.y);
      this.spawnLeaves(c.x, c.y, 20, [GOLD_BRIGHT, GOLD, '#fff3c4'], 110);
    } else if (event.type === 'snip') {
      const c = this.cellCenter(event.x, event.y);
      this.spawnLeaves(c.x, c.y, 12, [season.leaf, CREAM], 120);
    } else if (event.type === 'bump') {
      this.shake = Math.min(1, this.shake + 0.35);
    } else if (event.type === 'deadend' || event.type === 'trapped') {
      this.shake = Math.min(1, this.shake + 0.7);
    } else if (event.type === 'win') {
      const c = this.cellCenter(event.x, event.y);
      this.spawnLeaves(c.x, c.y - 40, 90, [GOLD_BRIGHT, GOLD, season.leaf, season.flower], 260);
    }
  }

  // ---- static layer: ground, gravel, hedge walls -------------------------
  buildLayer(game) {
    const season = seasonOf(game.gardenIndex);
    const { w, h, walls } = game.garden;
    const layer = document.createElement('canvas');
    layer.width = w * CELL;
    layer.height = h * CELL;
    const g = layer.getContext('2d');

    const groundGrad = g.createLinearGradient(0, 0, 0, layer.height);
    groundGrad.addColorStop(0, season.ground);
    groundGrad.addColorStop(1, shade(season.ground, -14));
    g.fillStyle = groundGrad;
    g.fillRect(0, 0, layer.width, layer.height);

    // Gravel speckle and faint mowing stripes on the paths.
    for (let y = 0; y < h; y++) {
      if (y % 2 === 0) {
        g.fillStyle = 'rgba(255,252,240,0.16)';
        g.fillRect(0, y * CELL, layer.width, CELL);
      }
      for (let x = 0; x < w; x++) {
        for (let i = 0; i < 26; i++) {
          const px = x * CELL + hash2(x * 31 + i, y * 17) * CELL;
          const py = y * CELL + hash2(x * 13, y * 41 + i) * CELL;
          g.fillStyle = i % 3 ? season.groundSpeck : 'rgba(27,42,74,0.10)';
          g.beginPath();
          g.ellipse(px, py, 2.6, 1.7, hash2(i, x + y) * 3, 0, Math.PI * 2);
          g.fill();
        }
      }
    }

    // Hedge walls: every walled edge once (north and west of each cell, plus
    // the far borders), as overlapping gradient blobs with leaf speckle.
    const drawn = new Set();
    const wallSeg = (x1, y1, x2, y2, idA, idB) => {
      const key = idA + ':' + idB;
      if (drawn.has(key)) return;
      drawn.add(key);
      this.drawHedgeWall(g, season, x1, y1, x2, y2, idA * 7 + idB);
    };
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const mask = walls[y * w + x];
        const px = x * CELL, py = y * CELL;
        if (mask & 1) wallSeg(px, py, px + CELL, py, x * 3 + 1, y * 5);
        if (mask & 8) wallSeg(px, py, px, py + CELL, x * 3, y * 5 + 1);
        if (x === w - 1 && (mask & 2)) wallSeg(px + CELL, py, px + CELL, py + CELL, x * 3 + 2, y * 5);
        if (y === h - 1 && (mask & 4)) wallSeg(px, py + CELL, px + CELL, py + CELL, x * 3 + 1, y * 5 + 2);
      }
    }
    this.layer = layer;
    this.layerKey = game.gardenIndex + ':' + game.garden.seed;
  }

  drawHedgeWall(g, season, x1, y1, x2, y2, seed) {
    const len = Math.hypot(x2 - x1, y2 - y1);
    const blobs = 5;
    // Soft shadow first, so the hedge sits on the ground.
    g.strokeStyle = 'rgba(20,32,24,0.28)';
    g.lineWidth = 52;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(x1, y1 + 12);
    g.lineTo(x2, y2 + 12);
    g.stroke();
    for (let i = 0; i < blobs; i++) {
      const t = (i + 0.5) / blobs;
      const jx = (hash2(seed, i * 3) - 0.5) * 16;
      const jy = (hash2(seed + 9, i * 5) - 0.5) * 16;
      const cx = x1 + (x2 - x1) * t + jx;
      const cy = y1 + (y2 - y1) * t + jy;
      const r = 34 + hash2(seed + 4, i) * 12;
      const grad = g.createRadialGradient(cx - r * 0.35, cy - r * 0.45, r * 0.15, cx, cy, r);
      grad.addColorStop(0, season.hedgeLit);
      grad.addColorStop(0.55, season.hedgeMid);
      grad.addColorStop(1, season.hedgeDark);
      g.fillStyle = grad;
      g.beginPath();
      g.arc(cx, cy, r, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = 'rgba(16,34,24,0.20)';
      g.lineWidth = 2;
      g.stroke();
      // Leaf speckle and the odd flower, placed by hash so they never crawl.
      for (let s = 0; s < 7; s++) {
        const a = hash2(seed + s * 11, i * 7) * Math.PI * 2;
        const d = hash2(seed + s * 3, i * 13) * r * 0.78;
        g.fillStyle = s === 0 && hash2(seed, i * 21) < 0.16 ? season.flower : season.leaf;
        g.globalAlpha = 0.5 + hash2(seed + s, i) * 0.5;
        g.beginPath();
        g.ellipse(cx + Math.cos(a) * d, cy + Math.sin(a) * d - 3, 4.6, 2.8, a, 0, Math.PI * 2);
        g.fill();
      }
      g.globalAlpha = 1;
    }
    void len;
  }

  drawSealedCell(g, game, season, x, y) {
    const born = game.sealBornAt.get(cellKey(x, y));
    const age = born === undefined ? 1 : Math.min(1, (game.clock - born) / 0.45);
    const grow = easeOutBack(age);
    const cx = x * CELL + CELL / 2;
    const cy = y * CELL + CELL / 2;
    for (let i = 0; i < 9; i++) {
      const gx = cx + ((i % 3) - 1) * 36 + (hash2(x * 7 + i, y * 3) - 0.5) * 14;
      const gy = cy + (Math.floor(i / 3) - 1) * 36 + (hash2(x * 3, y * 7 + i) - 0.5) * 14;
      const r = (36 + hash2(x + i, y) * 10) * grow;
      if (r <= 0.5) continue;
      const grad = g.createRadialGradient(gx - r * 0.35, gy - r * 0.45, r * 0.12, gx, gy, r);
      grad.addColorStop(0, shade(season.hedgeLit, 18));
      grad.addColorStop(0.6, season.hedgeMid);
      grad.addColorStop(1, season.hedgeDark);
      g.fillStyle = grad;
      g.beginPath();
      g.arc(gx, gy, r, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = season.leaf;
      g.globalAlpha = 0.75;
      g.beginPath();
      g.ellipse(gx - 8, gy - r * 0.55, 7, 3.6, -0.6, 0, Math.PI * 2);
      g.ellipse(gx + 9, gy - r * 0.62, 6, 3.2, 0.7, 0, Math.PI * 2);
      g.fill();
      g.globalAlpha = 1;
    }
  }

  drawGate(g, game, season) {
    const { x, y } = game.garden.gate;
    const cx = x * CELL + CELL / 2;
    const base = y * CELL + CELL - 14;
    const pulse = 0.5 + 0.5 * Math.sin(game.clock * 2.4);
    // Light spill on the gravel.
    const spill = g.createRadialGradient(cx, base - 30, 8, cx, base - 30, 130);
    spill.addColorStop(0, 'rgba(244,201,93,' + (0.42 + pulse * 0.14) + ')');
    spill.addColorStop(1, 'rgba(244,201,93,0)');
    g.fillStyle = spill;
    g.beginPath();
    g.ellipse(cx, base - 16, 128, 74, 0, 0, Math.PI * 2);
    g.fill();
    // Rays behind the arch.
    g.save();
    g.translate(cx, base - 76);
    g.rotate(game.clock * 0.12);
    g.fillStyle = 'rgba(244,201,93,0.16)';
    for (let i = 0; i < 12; i++) {
      g.rotate(Math.PI / 6);
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(150, -13);
      g.lineTo(150, 13);
      g.closePath();
      g.fill();
    }
    g.restore();
    // Posts and arch: curved, gradient gold, ink outline.
    const post = (px) => {
      const grad = g.createLinearGradient(px - 13, 0, px + 13, 0);
      grad.addColorStop(0, shade(GOLD, -34));
      grad.addColorStop(0.5, GOLD_BRIGHT);
      grad.addColorStop(1, shade(GOLD, -22));
      g.fillStyle = grad;
      g.strokeStyle = INK;
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(px - 13, base);
      g.quadraticCurveTo(px - 15, base - 72, px - 8, base - 100);
      g.lineTo(px + 8, base - 100);
      g.quadraticCurveTo(px + 15, base - 72, px + 13, base);
      g.closePath();
      g.fill();
      g.stroke();
      g.beginPath();
      g.arc(px, base - 110, 11, 0, Math.PI * 2);
      g.fill();
      g.stroke();
    };
    post(cx - 44);
    post(cx + 44);
    g.strokeStyle = GOLD;
    g.lineWidth = 17;
    g.lineCap = 'round';
    g.beginPath();
    g.arc(cx, base - 82, 40, Math.PI * 1.02, Math.PI * 1.98);
    g.stroke();
    g.strokeStyle = GOLD_BRIGHT;
    g.lineWidth = 7;
    g.beginPath();
    g.arc(cx, base - 82, 40, Math.PI * 1.06, Math.PI * 1.94);
    g.stroke();
    // The doorway glow.
    const door = g.createLinearGradient(0, base - 120, 0, base);
    door.addColorStop(0, 'rgba(255,243,196,0.95)');
    door.addColorStop(1, 'rgba(244,201,93,0.55)');
    g.fillStyle = door;
    g.beginPath();
    g.moveTo(cx - 33, base);
    g.lineTo(cx - 33, base - 78);
    g.quadraticCurveTo(cx, base - 120, cx + 33, base - 78);
    g.lineTo(cx + 33, base);
    g.closePath();
    g.fill();
    void season;
  }

  drawSeed(g, game, seed) {
    const cx = seed.x * CELL + CELL / 2;
    const cy = seed.y * CELL + CELL / 2 + Math.sin(game.clock * 2.6 + seed.x) * 5;
    const glow = g.createRadialGradient(cx, cy, 2, cx, cy, 46);
    glow.addColorStop(0, 'rgba(244,201,93,0.75)');
    glow.addColorStop(1, 'rgba(244,201,93,0)');
    g.fillStyle = glow;
    g.beginPath();
    g.arc(cx, cy, 46, 0, Math.PI * 2);
    g.fill();
    // A teardrop moonseed with a sprout, ink-outlined.
    g.fillStyle = GOLD_BRIGHT;
    g.strokeStyle = INK;
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(cx, cy - 26);
    g.bezierCurveTo(cx + 17, cy - 6, cx + 15, cy + 16, cx, cy + 20);
    g.bezierCurveTo(cx - 15, cy + 16, cx - 17, cy - 6, cx, cy - 26);
    g.fill();
    g.stroke();
    g.fillStyle = '#fff3c4';
    g.beginPath();
    g.ellipse(cx - 5, cy - 4, 5, 9, 0.4, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#2e7d46';
    g.lineWidth = 4;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(cx, cy - 24);
    g.quadraticCurveTo(cx + 3, cy - 36, cx + 12, cy - 38);
    g.stroke();
    g.fillStyle = '#57a863';
    g.beginPath();
    g.ellipse(cx + 15, cy - 39, 9, 4.6, -0.5, 0, Math.PI * 2);
    g.fill();
  }

  drawGardener(g, game) {
    const px = this.playerPx.x;
    const py = this.playerPx.y;
    const flip = game.facing === 'west' ? -1 : 1;
    const bob = Math.abs(Math.sin(this.stride)) * 5;
    const squashY = 1 - this.squash * 0.07;
    const squashX = 1 + this.squash * 0.05;
    // Contact shadow grounds her.
    g.fillStyle = 'rgba(20,32,24,0.30)';
    g.beginPath();
    g.ellipse(px, py + 46, 40, 11, 0, 0, Math.PI * 2);
    g.fill();
    // Lantern glow pool.
    const lx = px + flip * 44;
    const ly = py - 6 - bob;
    const glow = g.createRadialGradient(lx, ly, 4, lx, ly, 150);
    glow.addColorStop(0, 'rgba(255,214,120,0.50)');
    glow.addColorStop(1, 'rgba(255,214,120,0)');
    g.fillStyle = glow;
    g.beginPath();
    g.arc(lx, ly, 150, 0, Math.PI * 2);
    g.fill();

    g.save();
    g.translate(px, py + 46);
    g.scale(flip * squashX, squashY);
    g.translate(0, -bob);
    // Scarf, trailing behind the stride.
    const wave = Math.sin(game.clock * 6) * 6;
    g.fillStyle = RUST;
    g.strokeStyle = INK;
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(-6, -74);
    g.bezierCurveTo(-38, -80 + wave, -58, -64 + wave, -72, -44 + wave * 1.4);
    g.bezierCurveTo(-52, -42 + wave, -34, -52, -10, -56);
    g.closePath();
    g.fill();
    g.stroke();
    // Boots, alternating with the stride.
    const stepA = Math.sin(this.stride) * 15;
    const stepB = Math.sin(this.stride + Math.PI) * 15;
    g.fillStyle = '#4a3220';
    for (const [bx, lift] of [[stepA - 8, Math.max(0, Math.cos(this.stride)) * 7],
                              [stepB + 8, Math.max(0, -Math.cos(this.stride)) * 7]]) {
      g.beginPath();
      g.ellipse(bx + 6, -4 - lift, 15, 7.5, 0, 0, Math.PI * 2);
      g.fill();
      g.stroke();
    }
    // Coat: one big curved mass, teal gradient, ink outline.
    const coat = g.createLinearGradient(-34, -86, 34, 0);
    coat.addColorStop(0, '#2a7f8f');
    coat.addColorStop(0.6, '#1d5f73');
    coat.addColorStop(1, '#14455a');
    g.fillStyle = coat;
    g.beginPath();
    g.moveTo(-30, -2);
    g.bezierCurveTo(-38, -44, -30, -76, -12, -88);
    g.quadraticCurveTo(8, -96, 22, -84);
    g.bezierCurveTo(36, -64, 34, -30, 30, -2);
    g.quadraticCurveTo(0, 6, -30, -2);
    g.closePath();
    g.fill();
    g.stroke();
    // Belt and buttons.
    g.strokeStyle = GOLD;
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(-29, -34);
    g.quadraticCurveTo(0, -28, 30, -34);
    g.stroke();
    g.fillStyle = GOLD_BRIGHT;
    for (const by of [-66, -54]) {
      g.beginPath();
      g.arc(12, by, 3.4, 0, Math.PI * 2);
      g.fill();
    }
    // Arm reaching to the lantern.
    g.strokeStyle = '#1d5f73';
    g.lineWidth = 13;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(18, -70);
    g.quadraticCurveTo(36, -62, 44, -48);
    g.stroke();
    g.strokeStyle = INK;
    g.lineWidth = 2.5;
    g.beginPath();
    g.moveTo(18, -77);
    g.quadraticCurveTo(38, -68, 47, -52);
    g.stroke();
    // Head and wide hat.
    g.fillStyle = '#f2c49b';
    g.strokeStyle = INK;
    g.lineWidth = 3;
    g.beginPath();
    g.arc(4, -96, 19, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.fillStyle = '#e8b23a';
    g.beginPath();
    g.ellipse(2, -108, 36, 10, -0.06, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.beginPath();
    g.moveTo(-20, -108);
    g.quadraticCurveTo(-14, -134, 4, -136);
    g.quadraticCurveTo(22, -134, 26, -108);
    g.quadraticCurveTo(2, -100, -20, -108);
    g.closePath();
    g.fill();
    g.stroke();
    g.fillStyle = RUST;
    g.fillRect(-19, -114, 44, 7);
    // Eye and cheek, facing the walk.
    g.fillStyle = INK;
    g.beginPath();
    g.arc(14, -96, 3, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = 'rgba(181,82,47,0.55)';
    g.beginPath();
    g.ellipse(17, -88, 6, 4, 0, 0, Math.PI * 2);
    g.fill();
    g.restore();

    // The lantern itself, in world space so its glow stays put.
    g.strokeStyle = INK;
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(lx, ly - 26);
    g.quadraticCurveTo(lx + flip * 6, ly - 34, lx + flip * 2, ly - 40);
    g.stroke();
    const lampGrad = g.createLinearGradient(lx - 13, ly - 24, lx + 13, ly + 18);
    lampGrad.addColorStop(0, '#fff3c4');
    lampGrad.addColorStop(1, GOLD);
    g.fillStyle = lampGrad;
    g.beginPath();
    g.moveTo(lx - 12, ly + 16);
    g.quadraticCurveTo(lx - 15, ly - 8, lx - 7, ly - 22);
    g.lineTo(lx + 7, ly - 22);
    g.quadraticCurveTo(lx + 15, ly - 8, lx + 12, ly + 16);
    g.quadraticCurveTo(lx, ly + 21, lx - 12, ly + 16);
    g.closePath();
    g.fill();
    g.stroke();
    g.fillStyle = '#fff8dd';
    g.beginPath();
    g.ellipse(lx, ly - 2, 5.5, 10 + Math.sin(game.clock * 9) * 1.6, 0, 0, Math.PI * 2);
    g.fill();
  }

  drawMist(g, game, season) {
    const { w, h } = game.garden;
    const flare = game.clock < game.flareUntil;
    g.fillStyle = season.mist;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (game.explored.has(cellKey(x, y))) continue;
        const px = x * CELL, py = y * CELL;
        if (px + CELL < this.camX || py + CELL < this.camY ||
            px > this.camX + VIEW.mazeW || py > this.camY + VIEW.mazeH) continue;
        g.fillRect(px - 2, py - 2, CELL + 4, CELL + 4);
      }
    }
    // Mist speckle, drifting slowly, only over the unexplored dark.
    g.fillStyle = 'rgba(247,239,219,0.20)';
    for (let i = 0; i < 60; i++) {
      const wx = this.camX + hash2(i * 3, 7) * VIEW.mazeW + Math.sin(game.clock * 0.3 + i) * 14;
      const wy = this.camY + hash2(i * 5, 11) * VIEW.mazeH;
      const cx = Math.floor(wx / CELL), cy = Math.floor(wy / CELL);
      if (game.explored.has(cellKey(cx, cy))) continue;
      g.beginPath();
      g.ellipse(wx, wy, 16 + hash2(i, 3) * 22, 6, 0, 0, Math.PI * 2);
      g.fill();
    }
    if (flare) {
      const c = this.cellCenter(game.player.x, game.player.y);
      const ring = g.createRadialGradient(c.x, c.y, 60, c.x, c.y, 5.2 * CELL);
      ring.addColorStop(0, 'rgba(255,243,196,0.30)');
      ring.addColorStop(1, 'rgba(255,243,196,0)');
      g.fillStyle = ring;
      g.beginPath();
      g.arc(c.x, c.y, 5.2 * CELL, 0, Math.PI * 2);
      g.fill();
    }
  }

  drawCompassPing(g, game) {
    if (game.clock >= game.pingUntil) return;
    const from = this.cellCenter(game.player.x, game.player.y);
    const to = this.cellCenter(game.garden.gate.x, game.garden.gate.y);
    const angle = Math.atan2(to.y - from.y, to.x - from.x);
    const fade = Math.min(1, (game.pingUntil - game.clock) / 0.8);
    g.save();
    g.translate(from.x, from.y - 86);
    g.rotate(angle);
    g.globalAlpha = fade;
    g.fillStyle = GOLD_BRIGHT;
    g.strokeStyle = INK;
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(52, 0);
    g.lineTo(14, -15);
    g.lineTo(22, 0);
    g.lineTo(14, 15);
    g.closePath();
    g.fill();
    g.stroke();
    g.restore();
    g.globalAlpha = 1;
  }

  drawParticles(g, dt) {
    for (const p of this.particles) {
      p.life += dt;
      p.vy += 260 * dt;
      p.vx *= (1 - dt * 1.6);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
    }
    this.particles = this.particles.filter((p) => p.life < p.ttl);
    for (const p of this.particles) {
      const fade = 1 - p.life / p.ttl;
      g.save();
      g.translate(p.x, p.y);
      g.rotate(p.rot);
      g.globalAlpha = Math.min(1, fade * 1.6);
      g.fillStyle = p.colour;
      g.beginPath();
      g.ellipse(0, 0, p.size, p.size * 0.45, 0, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }
    g.globalAlpha = 1;
  }

  drawFireflies(g, game) {
    for (let i = 0; i < 26; i++) {
      const wx = this.camX + hash2(i * 7, 3) * VIEW.mazeW +
        Math.sin(game.clock * 0.5 + i * 1.7) * 26;
      const wy = this.camY + hash2(i * 11, 5) * VIEW.mazeH +
        Math.cos(game.clock * 0.4 + i * 2.3) * 18;
      const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(game.clock * 1.4 + i * 2.1));
      const glow = g.createRadialGradient(wx, wy, 0, wx, wy, 13);
      glow.addColorStop(0, 'rgba(255,230,150,' + (0.75 * twinkle) + ')');
      glow.addColorStop(1, 'rgba(255,230,150,0)');
      g.fillStyle = glow;
      g.beginPath();
      g.arc(wx, wy, 13, 0, Math.PI * 2);
      g.fill();
    }
  }

  // Floating ledger labels: name + number on every entity that matters.
  drawLabel(g, wx, wy, text, accent) {
    const s = this.worldToScreen(wx, wy);
    g.font = '700 19px Georgia, "Times New Roman", serif';
    const w = g.measureText(text).width + 22;
    const x = Math.max(VIEW.mazeX + 6, Math.min(VIEW.mazeX + VIEW.mazeW - w - 6, s.x - w / 2));
    const y = Math.max(VIEW.mazeY + 6, s.y - 17);
    g.fillStyle = 'rgba(20,32,24,0.30)';
    roundRect(g, x + 3, y + 4, w, 34, 9);
    g.fill();
    g.fillStyle = CREAM;
    roundRect(g, x, y, w, 34, 9);
    g.fill();
    g.strokeStyle = accent || INK;
    g.lineWidth = 2.4;
    roundRect(g, x, y, w, 34, 9);
    g.stroke();
    g.fillStyle = INK;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, x + w / 2, y + 18);
  }

  drawWorldLabels(g, game) {
    const gate = game.garden.gate;
    const gateC = this.cellCenter(gate.x, gate.y);
    if (game.mode === 'play' && this.inView(gateC.x, gateC.y)) {
      const steps = game.gateSteps;
      this.drawLabel(g, gateC.x, gateC.y - 132,
        steps >= 0 ? 'GOLDEN GATE · ' + steps + ' STEPS' : 'GOLDEN GATE · NO OPEN PATH',
        GOLD);
    }
    for (const seed of game.garden.seeds) {
      if (game.mode !== 'play') break;
      if (seed.taken || !game.explored.has(cellKey(seed.x, seed.y))) continue;
      const c = this.cellCenter(seed.x, seed.y);
      if (this.inView(c.x, c.y)) this.drawLabel(g, c.x, c.y - 74, 'MOONSEED', GOLD);
    }
    // The newest seal wears its number: the mechanic, labelled as it happens.
    let newest = null;
    let newestAt = -1;
    for (const [key, at] of game.sealBornAt) {
      if (at > newestAt) { newestAt = at; newest = key; }
    }
    if (game.mode === 'play' && newest && game.clock - newestAt < 6) {
      const [sx, sy] = newest.split(',').map(Number);
      const c = this.cellCenter(sx, sy);
      if (this.inView(c.x, c.y)) {
        this.drawLabel(g, c.x, c.y - 84, 'SEALED · No. ' + game.sealsGrown, RUST);
      }
    }
    const p = this.playerPx;
    this.drawLabel(g, p.x, p.y - 168, 'WREN · STEP ' + game.steps, INK);
  }

  inView(wx, wy) {
    return wx > this.camX - 90 && wx < this.camX + VIEW.mazeW + 90 &&
           wy > this.camY - 90 && wy < this.camY + VIEW.mazeH + 90;
  }

  draw(game, dt) {
    const g = this.ctx;
    const season = seasonOf(game.gardenIndex);
    if (!this.layer || this.layerKey !== game.gardenIndex + ':' + game.garden.seed) {
      this.buildLayer(game);
    }
    // Night-paper backdrop around the whole frame.
    const sky = g.createLinearGradient(0, 0, 0, VIEW.height);
    sky.addColorStop(0, season.sky);
    sky.addColorStop(1, shade(season.sky, -26));
    g.fillStyle = sky;
    g.fillRect(0, 0, VIEW.width, VIEW.height);
    // Stars in the margins.
    g.fillStyle = 'rgba(247,239,219,0.8)';
    for (let i = 0; i < 90; i++) {
      const sx = hash2(i * 3, 17) * VIEW.width;
      const sy = hash2(i * 7, 23) * VIEW.height;
      if (sx > VIEW.mazeX - 8 && sx < VIEW.mazeX + VIEW.mazeW + 8 &&
          sy > VIEW.mazeY - 8 && sy < VIEW.mazeY + VIEW.mazeH + 8) continue;
      g.globalAlpha = 0.25 + hash2(i, 5) * 0.6;
      g.beginPath();
      g.arc(sx, sy, 1.4, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;

    // The maze viewport.
    g.save();
    roundRect(g, VIEW.mazeX, VIEW.mazeY, VIEW.mazeW, VIEW.mazeH, 14);
    g.clip();
    const shakeX = this.shake > 0 ? (Math.random() - 0.5) * 9 * this.shake : 0;
    const shakeY = this.shake > 0 ? (Math.random() - 0.5) * 7 * this.shake : 0;
    g.translate(VIEW.mazeX - this.camX + shakeX, VIEW.mazeY - this.camY + shakeY);
    g.drawImage(this.layer, 0, 0);
    for (const key of game.sealed) {
      const [sx, sy] = key.split(',').map(Number);
      const c = this.cellCenter(sx, sy);
      if (this.inView(c.x, c.y)) this.drawSealedCell(g, game, season, sx, sy);
    }
    for (const seed of game.garden.seeds) {
      if (!seed.taken) this.drawSeed(g, game, seed);
    }
    this.drawGate(g, game, season);
    this.drawMist(g, game, season);
    this.drawFireflies(g, game);
    this.drawGardener(g, game);
    this.drawCompassPing(g, game);
    this.drawParticles(g, dt);
    g.restore();

    // Viewport ink frame.
    g.strokeStyle = INK;
    g.lineWidth = 3;
    roundRect(g, VIEW.mazeX, VIEW.mazeY, VIEW.mazeW, VIEW.mazeH, 14);
    g.stroke();
    // Vignette inside the viewport.
    g.save();
    roundRect(g, VIEW.mazeX, VIEW.mazeY, VIEW.mazeW, VIEW.mazeH, 14);
    g.clip();
    const vig = g.createRadialGradient(
      VIEW.mazeX + VIEW.mazeW / 2, VIEW.mazeY + VIEW.mazeH / 2, VIEW.mazeH * 0.42,
      VIEW.mazeX + VIEW.mazeW / 2, VIEW.mazeY + VIEW.mazeH / 2, VIEW.mazeH * 0.95);
    vig.addColorStop(0, 'rgba(10,18,36,0)');
    vig.addColorStop(1, 'rgba(10,18,36,0.30)');
    g.fillStyle = vig;
    g.fillRect(VIEW.mazeX, VIEW.mazeY, VIEW.mazeW, VIEW.mazeH);
    g.restore();

  }
}

export function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.lineTo(x + w - r, y);
  g.quadraticCurveTo(x + w, y, x + w, y + r);
  g.lineTo(x + w, y + h - r);
  g.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  g.lineTo(x + r, y + h);
  g.quadraticCurveTo(x, y + h, x, y + h - r);
  g.lineTo(x, y + r);
  g.quadraticCurveTo(x, y, x + r, y);
  g.closePath();
}

export function easeOutBack(t) {
  const c = 1.70158;
  const u = t - 1;
  return 1 + (c + 1) * u * u * u + c * u * u;
}

// Lighten (positive) or darken (negative) a #rrggbb colour by percent.
export function shade(hex, percent) {
  const n = parseInt(hex.slice(1), 16);
  const amt = Math.round(2.55 * percent);
  const clamp = (v) => Math.max(0, Math.min(255, v));
  const r = clamp((n >> 16) + amt);
  const gg = clamp(((n >> 8) & 0xff) + amt);
  const b = clamp((n & 0xff) + amt);
  return '#' + ((r << 16) | (gg << 8) | b).toString(16).padStart(6, '0');
}
