// Screenshot scenes: play the real rules forward from a fresh match with a scripted
// autopilot, so each frame is what a short game really looks like. The same seed always
// stages the same scene.
import { STEP } from './config.js';
import { newMatch, startMatch, updateMatch } from './fight.js';
import { makeRng } from './rng.js';

function makeBot(rng, drowsy = false) {
  const mem = { cool: 0, dir: 0, hold: 0 };
  return function bot(m, me) {
    const o = m.fighters[1 - me.i];
    const idle = { left: false, right: false, jump: false, block: false, punch: false, kick: false, special: false };
    if (drowsy) return idle;
    if (me.state === 'ko' || me.state === 'hit' || me.state === 'win') return idle;
    if (me.state === 'punch' || me.state === 'kick' || me.state === 'special') return idle;
    if (mem.cool > 0) {
      mem.cool -= 1;
      // Keep walking toward the foe while a move order holds.
      if (mem.hold > 0) {
        mem.hold -= 1;
        return { ...idle, left: mem.dir < 0, right: mem.dir > 0 };
      }
      return idle;
    }
    const dist = Math.abs(o.x - me.x);
    const toward = o.x > me.x ? 1 : -1;
    const roll = rng();
    if (dist > 140) {
      if (roll < 0.12) { mem.cool = 24; return { ...idle, jump: true, left: toward < 0, right: toward > 0 }; }
      mem.dir = toward; mem.hold = 10 + Math.floor(rng() * 18); mem.cool = mem.hold;
      return { ...idle, left: toward < 0, right: toward > 0 };
    }
    // In range: strike, sometimes guard, sometimes jump in.
    if (roll < 0.10 && o.state === 'punch') { mem.cool = 18; return { ...idle, block: true }; }
    if (roll < 0.16) { mem.cool = 14; return { ...idle, jump: true, left: toward < 0, right: toward > 0 }; }
    if (me.meter >= 50 && roll < 0.30) { mem.cool = 20; return { ...idle, special: true }; }
    if (roll < 0.62) { mem.cool = 16; return { ...idle, punch: true }; }
    mem.cool = 22; return { ...idle, kick: true };
  };
}

function stepMatch(m, bots, steps) {
  for (let i = 0; i < steps; i++) {
    updateMatch(m, [bots[0](m, m.fighters[0]), bots[1](m, m.fighters[1])], STEP);
  }
}

/** Stage the named scene and return the match frozen on it. */
export function stageShot(name, seed) {
  const rng = makeRng(seed || 7);
  const m = newMatch(seed || 7);
  if (name === 'play') {
    const bots = [makeBot(rng), makeBot(rng)];
    startMatch(m);
    stepMatch(m, bots, 90); // through the ROUND 1 / FIGHT! intro
    // Fight until both are hurt and the action is mid-swing, at most ~12 s.
    for (let i = 0; i < 720; i++) {
      stepMatch(m, bots, 1);
      if (m.phase !== 'fight') break;
      const [a, b] = m.fighters;
      if (a.hp < 82 && b.hp < 82 && (a.state === 'punch' || a.state === 'kick' || b.state === 'punch' || b.state === 'kick')) break;
    }
    return m;
  }
  if (name === 'end') {
    const bots = [makeBot(rng), makeBot(rng, true)]; // P2 stands drowsy; P1 finishes them
    startMatch(m);
    stepMatch(m, bots, 90);
    for (let i = 0; i < 60 * 70; i++) {
      stepMatch(m, bots, 1);
      if (m.phase === 'roundEnd') break;
    }
    stepMatch(m, bots, 12); // let the K.O. banner land and the loser stay down
    return m;
  }
  // 'start' (and anything else): the title screen over the arena, fighters posed.
  return m;
}
