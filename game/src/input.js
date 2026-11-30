// Keyboard state, read once per frame. Also tracks "pressed this frame" edges for
// attacks, jump and UI keys, and the first gesture (which unlocks audio).
import { CONTROLS } from './config.js';

export class Input {
  constructor() {
    this.down = new Set();
    this.pressed = new Set();
    this.onFirstGesture = null;
    this._gestured = false;
    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
      if (!e.repeat) this.pressed.add(e.code);
      this.down.add(e.code);
      this._gesture();
    });
    window.addEventListener('keyup', (e) => this.down.delete(e.code));
    window.addEventListener('blur', () => { this.down.clear(); });
    window.addEventListener('mousedown', () => this._gesture());
  }

  _gesture() {
    if (!this._gestured) { this._gestured = true; if (this.onFirstGesture) this.onFirstGesture(); }
  }

  /** Snapshot for one fighter this frame: held directions + edges. */
  fighter(i) {
    const c = CONTROLS[i];
    const edge = (code) => this.pressed.has(code);
    return {
      left: this.down.has(c.left), right: this.down.has(c.right),
      jump: edge(c.jump), block: this.down.has(c.block),
      punch: edge(c.punch), kick: edge(c.kick), special: edge(c.special),
    };
  }

  ui() {
    return {
      start: this.pressed.has('Enter') || this.pressed.has('Space'),
      mute: this.pressed.has('KeyM'),
      pause: this.pressed.has('KeyP') || this.pressed.has('Escape'),
    };
  }

  endFrame() { this.pressed.clear(); }
}
