// Shared constants for Fist Frenzy — Ember & Tide.
export const W = 1280;
export const H = 720;
export const GROUND_Y = 612;
export const GRAVITY = 2300;
export const ROUND_TIME = 60;
export const STEP = 1 / 60;

// P1: WASD + F/G/H. P2: arrows + ,/./ slash.
export const CONTROLS = [
  {
    left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS',
    punch: 'KeyF', kick: 'KeyG', special: 'KeyH',
  },
  {
    left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown',
    punch: 'Comma', kick: 'Period', special: 'Slash',
  },
];

export const FIGHTERS = [
  {
    name: 'KAIRO', title: 'Ember Fist', tag: 'P1',
    skin: '#f2b28a', hair: '#2a1210', gi: '#c22e2e', giDark: '#7d1616',
    trim: '#ffb347', band: '#ff7a1a', accent: '#ff5a1f', glow: '#ff9a3c',
    specialName: 'EMBER BOLT', specialColor: '#ff7a1a',
  },
  {
    name: 'NYLA', title: 'Tide Blade', tag: 'P2',
    skin: '#e8b98f', hair: '#0e2a3d', gi: '#146b8a', giDark: '#0a3d55',
    trim: '#7fe7d2', band: '#2fd6c0', accent: '#2fb7ff', glow: '#5fe3ff',
    specialName: 'TIDE SURGE', specialColor: '#2fb7ff',
  },
];

export const MOVES = {
  punch: { startup: 0.06, active: 0.09, recover: 0.13, range: 84, dmg: 6, kb: 130, stun: 0.22, meter: 7 },
  kick: { startup: 0.13, active: 0.10, recover: 0.20, range: 112, dmg: 10, kb: 260, stun: 0.34, meter: 10 },
  special: { startup: 0.20, active: 0.06, recover: 0.26, range: 0, dmg: 14, kb: 300, stun: 0.4, meter: 0, cost: 50 },
};
