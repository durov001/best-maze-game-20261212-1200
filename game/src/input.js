// Keyboard and mouse: WASD/arrows to walk, click a path to route there,
// X/F/C for the tools, R to restart, M for sound, [ ] to choose a garden.

import { VIEW } from './config.js';

const KEY_DIRS = {
  ArrowUp: 'north', KeyW: 'north',
  ArrowRight: 'east', KeyD: 'east',
  ArrowDown: 'south', KeyS: 'south',
  ArrowLeft: 'west', KeyA: 'west',
};

export class Input {
  constructor(canvas, renderer, handlers) {
    this.canvas = canvas;
    this.renderer = renderer;
    this.handlers = handlers;
    this.held = [];
    window.addEventListener('keydown', (event) => this.onKeyDown(event));
    window.addEventListener('keyup', (event) => this.onKeyUp(event));
    canvas.addEventListener('pointerdown', (event) => this.onPointer(event));
  }

  onKeyDown(event) {
    if (event.repeat) {
      if (KEY_DIRS[event.code]) event.preventDefault();
      return;
    }
    const dir = KEY_DIRS[event.code];
    if (dir) {
      event.preventDefault();
      if (!this.held.includes(dir)) this.held.push(dir);
      this.handlers.step(dir);
      return;
    }
    switch (event.code) {
      case 'KeyX': this.handlers.armShears(); break;
      case 'KeyF': this.handlers.flare(); break;
      case 'KeyC': this.handlers.compass(); break;
      case 'KeyR': this.handlers.restart(); break;
      case 'KeyM': this.handlers.mute(); break;
      case 'KeyP': this.handlers.pause(); break;
      case 'Enter': this.handlers.confirm(); break;
      case 'BracketLeft': this.handlers.gardenShift(-1); break;
      case 'BracketRight': this.handlers.gardenShift(1); break;
      default: break;
    }
  }

  onKeyUp(event) {
    const dir = KEY_DIRS[event.code];
    if (dir) this.held = this.held.filter((d) => d !== dir);
  }

  heldDir() {
    return this.held.length > 0 ? this.held[this.held.length - 1] : null;
  }

  onPointer(event) {
    const rect = this.canvas.getBoundingClientRect();
    const sx = (event.clientX - rect.left) * (VIEW.width / rect.width);
    const sy = (event.clientY - rect.top) * (VIEW.height / rect.height);
    if (sx < VIEW.mazeX || sx > VIEW.mazeX + VIEW.mazeW ||
        sy < VIEW.mazeY || sy > VIEW.mazeY + VIEW.mazeH) return;
    const wx = sx - VIEW.mazeX + this.renderer.camX;
    const wy = sy - VIEW.mazeY + this.renderer.camY;
    const cellX = Math.floor(wx / VIEW.cell);
    const cellY = Math.floor(wy / VIEW.cell);
    this.handlers.clickCell(cellX, cellY);
  }
}
