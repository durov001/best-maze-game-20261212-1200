// HEDGEBOUND — every step grows a wall behind you.
// Boot, the frame loop, step pacing and event wiring. The garden seals shut
// as Wren walks it; the ledger on the right counts every step.

import { GARDENS, THESIS } from './config.js';
import { Game, saveLedger } from './state.js';
import { Renderer } from './render.js';
import { drawHud } from './hud.js';
import { Input } from './input.js';
import { HedgeAudio } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed')) || 7;
const shotName = params.get('shot');

const game = new Game(seed);
const ledger = game.ledger;
const renderer = new Renderer(canvas);
const audio = new HedgeAudio();
audio.muted = ledger.muted;

let paused = false;
let shearsArmed = false;
let stepCooldown = 0;
let routeCooldown = 0;
let lastGarden = Math.min(ledger.unlocked, GARDENS.length) - 1;

function beginGarden(index) {
  lastGarden = index;
  shearsArmed = false;
  game.startGarden(index, seed);
  renderer.snapCamera(game);
  renderer.particles.length = 0;
}

function tryStep(dir) {
  if (paused || game.mode !== 'play') return;
  game.route.length = 0;
  if (shearsArmed) {
    shearsArmed = false;
    if (game.cutSeal(dir)) {
      game.story = 'Snip. One seal cut open — shears left: ' + game.shears + '.';
      return;
    }
  }
  game.step(dir);
  stepCooldown = 0.145;
}

const handlers = {
  step: tryStep,
  armShears() {
    if (game.mode !== 'play') return;
    if (game.shears <= 0) {
      game.story = 'No shears left. The hedge keeps what it sealed.';
      audio.bump();
      return;
    }
    shearsArmed = !shearsArmed;
    game.story = shearsArmed
      ? 'Shears ready — press a direction to cut that seal (' + game.shears + ' left).'
      : 'Shears put away.';
    if (shearsArmed) audio.snip();
  },
  flare() { if (!paused) game.useFlare(); },
  compass() { if (!paused) game.useCompass(); },
  restart() {
    const wasTrapped = game.mode === 'trapped' || game.trappedThisGarden;
    beginGarden(game.gardenIndex);
    game.trappedThisGarden = wasTrapped;
    game.story = 'The garden again, hedge unsealed. Walk it wiser.';
  },
  mute() {
    audio.muted = !audio.muted;
    ledger.muted = audio.muted;
    saveLedger(ledger);
    game.story = audio.muted ? 'Sound off. The hedge rustles silently.' : 'Sound on.';
  },
  pause() {
    paused = !paused;
    if (paused) {
      game.banner = { title: 'PAUSED', sub: 'P to walk on — the hedge waits.', until: game.clock + 999 };
    } else if (game.banner && game.banner.title === 'PAUSED') {
      game.banner = null;
    }
  },
  confirm() {
    if (game.mode === 'won') {
      const next = game.gardenIndex + 1 < GARDENS.length ? game.gardenIndex + 1 : 0;
      beginGarden(next);
    } else if (game.mode === 'trapped') {
      handlers.restart();
    }
  },
  gardenShift(delta) {
    const target = game.gardenIndex + delta;
    if (target < 0 || target >= GARDENS.length) return;
    if (target + 1 > ledger.unlocked) {
      game.story = 'Garden ' + (target + 1) + ' is still locked — walk garden ' +
        (ledger.unlocked + 1) + ' first.';
      return;
    }
    beginGarden(target);
  },
  clickCell(x, y) {
    if (paused || game.mode !== 'play') return;
    shearsArmed = false;
    game.routeTo(x, y);
    routeCooldown = 0;
  },
};

const input = new Input(canvas, renderer, handlers);

function drainEvents() {
  for (const event of game.events) {
    renderer.handleEvent(game, event);
    if (shotName) continue;
    switch (event.type) {
      case 'step': audio.step(); break;
      case 'seal': audio.seal(); break;
      case 'bump': audio.bump(); break;
      case 'seed': audio.seed(); break;
      case 'snip': audio.snip(); break;
      case 'flare': audio.flare(); break;
      case 'ping': audio.ping(); break;
      case 'deadend': audio.deadend(); break;
      case 'trapped': audio.trapped(); break;
      case 'win': audio.win(); break;
      case 'feat':
        audio.feat();
        game.banner = {
          title: 'FEAT — ' + event.name.toUpperCase(),
          sub: 'The ledger remembers · feats ' + game.featsDoneCount + '/20',
          until: game.clock + 2.6,
        };
        break;
      default: break;
    }
  }
  game.events.length = 0;
}

beginGarden(lastGarden);
if (game.gardenIndex === 0) {
  game.banner = {
    title: THESIS,
    sub: 'Walk to the golden gate — the way back seals shut as you go.',
    until: game.clock + 7,
  };
}

if (shotName) {
  stageShot(shotName, game, renderer, seed);
  // One settled frame, then hold still for the camera.
  renderer.draw(game, 0);
  drawHud(renderer.ctx, game);
  renderer.drawWorldLabels(renderer.ctx, game);
  document.title = 'HEDGEBOUND — ' + shotName;
} else {
  let previous = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - previous) / 1000);
    previous = now;
    if (!paused) {
      game.tick(dt);
      stepCooldown -= dt;
      routeCooldown -= dt;
      const held = input.heldDir();
      if (held && stepCooldown <= 0 && game.mode === 'play') {
        tryStep(held);
      } else if (game.route.length > 0 && routeCooldown <= 0 && game.mode === 'play') {
        const next = game.route.shift();
        const dx = next.x - game.player.x;
        const dy = next.y - game.player.y;
        const dir = dx === 1 ? 'east' : dx === -1 ? 'west' : dy === 1 ? 'south' : 'north';
        game.step(dir);
        routeCooldown = 0.145;
      }
      renderer.updateCamera(game, dt);
    }
    drainEvents();
    renderer.draw(game, paused ? 0 : dt);
    drawHud(renderer.ctx, game);
    renderer.drawWorldLabels(renderer.ctx, game);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
