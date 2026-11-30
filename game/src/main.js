// Fist Frenzy — Ember & Tide. The loop: fixed-step simulation, input snapshots per step,
// events drained to the procedural audio engine, and a frozen staged frame for ?shot=.
import { STEP } from './config.js';
import { AudioEngine } from './audio.js';
import { newMatch, startMatch, updateMatch } from './fight.js';
import { Input } from './input.js';
import { Renderer } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.querySelector('#game');
const statusEl = document.querySelector('#status');
const renderer = new Renderer(canvas);
const audio = new AudioEngine();
const input = new Input();
input.onFirstGesture = () => audio.unlock();

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || 7);

let match;
let staged = false;
let paused = false;

if (shotName) {
  // Screenshot mode: stage the scene once, then hold the frame (no simulation).
  match = stageShot(shotName, seed);
  staged = true;
  renderer.draw(match, { muted: audio.muted });
  window.__shotReady = true;
} else {
  match = newMatch((Date.now() % 2147483647) || 1);
  let last = performance.now();
  let acc = 0;
  let lastPhase = match.phase;

  canvas.addEventListener('mousedown', () => {
    if (match.phase === 'title') startMatch(match);
    else if (match.phase === 'matchEnd') startMatch(match);
  });

  function frame(now) {
    requestAnimationFrame(frame);
    const ui = input.ui();
    if (ui.mute) audio.toggleMute();
    if (ui.pause && (match.phase === 'fight' || match.phase === 'intro' || match.phase === 'roundEnd')) paused = !paused;
    if (!paused) {
      acc += Math.min(0.1, (now - last) / 1000);
      while (acc >= STEP) {
        if (match.phase === 'title' && ui.start) startMatch(match);
        else if (match.phase === 'matchEnd' && ui.start) startMatch(match);
        else {
          const snap = [input.fighter(0), input.fighter(1)];
          updateMatch(match, snap, STEP);
        }
        for (const ev of match.events) audio.play(ev.kind);
        match.events.length = 0;
        input.endFrame();
        acc -= STEP;
        if (match.phase !== lastPhase) {
          lastPhase = match.phase;
          if (statusEl) {
            statusEl.textContent = match.phase === 'fight'
              ? `Round ${match.round}. ${match.fighters[0].def.name} ${match.fighters[0].hp} health, ${match.fighters[1].def.name} ${match.fighters[1].hp} health.`
              : match.phase;
          }
        }
      }
    }
    last = now;
    renderer.draw(match, { paused, muted: audio.muted });
    input.endFrame();
  }
  requestAnimationFrame(frame);
}
