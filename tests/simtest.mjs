// Fist Frenzy — headless simulation test (Node, no browser needed).
// Runs the staged screenshot frames for start/play/end, then plays one full
// best-of-3 match between two crude bots and checks a charged special fires.
// Exits non-zero if the match never reaches matchEnd or a stage is wrong.

import { newMatch, startMatch, updateMatch } from '../game/src/fight.js';
import { makeRng } from '../game/src/rng.js';
import { STEP } from '../game/src/config.js';
import { stageShot } from '../game/src/shots.js';

function fail(message) {
  console.error(`SIMTEST FAIL: ${message}`);
  process.exit(1);
}

// --- Staged frames: one per screenshot (start / play / end) -----------------
const startFrame = stageShot('start', 7);
console.log('start shot phase:', startFrame.phase);
if (startFrame.phase !== 'title') fail(`start frame should be 'title', got '${startFrame.phase}'`);

const playFrame = stageShot('play', 7);
console.log('play shot phase:', playFrame.phase, 'hp:', playFrame.fighters[0].hp, playFrame.fighters[1].hp);
if (playFrame.phase !== 'fight') fail(`play frame should be 'fight', got '${playFrame.phase}'`);
if (playFrame.fighters[0].hp <= 0 || playFrame.fighters[1].hp <= 0) {
  fail('play frame should show both fighters alive');
}

const endFrame = stageShot('end', 7);
console.log('end shot phase:', endFrame.phase, 'wins:', endFrame.wins, 'banner:', endFrame.banner?.text);
// The staged 'end' frame is the K.O. moment at the close of round 1 (roundEnd, P1 up 1-0),
// which is the screenshot the entry ships — not a finished match.
if (endFrame.phase !== 'roundEnd') fail(`end frame should be 'roundEnd', got '${endFrame.phase}'`);
if (endFrame.wins[0] !== 1 || endFrame.wins[1] !== 0) fail(`end frame should show P1 up 1-0, wins are ${endFrame.wins}`);
if (endFrame.banner?.text !== 'K.O.!') fail(`end frame should show the K.O. banner, got '${endFrame.banner?.text}'`);

// --- Full match: two crude bots, must reach matchEnd -------------------------
const IDLE = { left: false, right: false, jump: false, block: false, punch: false, kick: false, special: false };
const rng = makeRng(99);
const match = newMatch(99);
startMatch(match);

function botInput(me, foe) {
  if (me.state === 'ko' || me.state === 'hit' || me.state === 'punch' || me.state === 'kick' || me.state === 'special') {
    return IDLE;
  }
  const distance = Math.abs(foe.x - me.x);
  const toward = foe.x > me.x ? 1 : -1;
  const roll = rng();
  if (distance > 140) return { ...IDLE, left: toward < 0, right: toward > 0 };
  if (me.meter >= 50 && roll < 0.25) return { ...IDLE, special: true };
  if (roll < 0.5) return { ...IDLE, punch: true };
  if (roll < 0.8) return { ...IDLE, kick: true };
  return { ...IDLE, block: true };
}

let steps = 0;
const maxSteps = 60 * 60 * 10; // 10 minutes of sim time, far above a real match
while (match.phase !== 'matchEnd' && steps < maxSteps) {
  updateMatch(match, [botInput(match.fighters[0], match.fighters[1]), botInput(match.fighters[1], match.fighters[0])], STEP);
  steps++;
}
if (match.phase !== 'matchEnd') fail(`match did not end within ${maxSteps} steps (phase '${match.phase}')`);
const winner = match.wins[0] === 2 ? 'KAIRO' : 'NYLA';
console.log('full match:', match.phase, 'rounds:', match.round, 'wins:', match.wins, 'steps:', steps, 'winner:', winner);
console.log('projectiles left:', match.projectiles.length, 'particles:', match.particles.length);

// --- Special projectile: full meter + special must spawn one ----------------
const specialMatch = newMatch(5);
startMatch(specialMatch);
for (let i = 0; i < 100; i++) updateMatch(specialMatch, [IDLE, IDLE], STEP);
specialMatch.fighters[0].meter = 100;
updateMatch(specialMatch, [{ ...IDLE, special: true }, IDLE], STEP);
// The bolt spawns 0.20 s into the special and flies at 560 px/s across the arena,
// so give it up to ~3 s (its lifetime) to reach P2 instead of a fixed 40 steps.
let boltSteps = 0;
while (specialMatch.fighters[1].hp >= 100 && boltSteps < 180) {
  updateMatch(specialMatch, [IDLE, IDLE], STEP);
  boltSteps++;
}
console.log('special fired, projectiles:', specialMatch.projectiles.length, 'P2 hp:', specialMatch.fighters[1].hp, 'steps to hit:', boltSteps);
if (specialMatch.fighters[1].hp >= 100) fail('special projectile should have damaged P2');

console.log('ALL SIM TESTS DONE');
