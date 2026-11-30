// The fight itself: two fighters, projectiles, particles, rounds and the match.
// Pure simulation over fixed steps; rendering and audio only read `events`.
import { FIGHTERS, GRAVITY, GROUND_Y, MOVES, ROUND_TIME, W } from './config.js';

export function newMatch(seed) {
  return {
    seed,
    phase: 'title', phaseT: 0,
    round: 1, wins: [0, 0], timer: ROUND_TIME,
    fighters: [newFighter(0, 420), newFighter(1, 860)],
    projectiles: [], particles: [],
    hitStop: 0, shakeT: 0, shakeMag: 0,
    banner: null, events: [],
    koSlow: 0,
  };
}

function newFighter(i, x) {
  return {
    i, x, y: GROUND_Y, vx: 0, vy: 0,
    facing: i === 0 ? 1 : -1,
    hp: 100, dispHp: 100, meter: 0,
    state: 'idle', stateT: 0, attack: null, hasHit: false,
    onGround: true, walkPhase: Math.random() * 6,
    def: FIGHTERS[i],
  };
}

export function startMatch(m) {
  m.phase = 'intro'; m.phaseT = 0; m.round = 1; m.wins = [0, 0];
  resetRound(m);
  m.events.push({ kind: 'round' });
}

function resetRound(m) {
  m.timer = ROUND_TIME;
  m.projectiles = [];
  m.fighters[0] = newFighter(0, 420);
  m.fighters[1] = newFighter(1, 860);
  m.banner = { text: `ROUND ${m.round}`, sub: '', t: 0, dur: 1.1 };
}

function setBanner(m, text, sub, dur) {
  m.banner = { text, sub, t: 0, dur };
}

function spawnParticles(m, x, y, color, n, speed, kind = 'spark') {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const s = speed * (0.4 + Math.random() * 0.8);
    m.particles.push({
      x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - speed * 0.25,
      life: 0.35 + Math.random() * 0.35, t: 0, color, size: 2 + Math.random() * 4, kind,
    });
  }
}

function burst(m, f, kind) {
  const c = f.def.accent;
  if (kind === 'hit') spawnParticles(m, f.x - f.facing * 20, f.y - 95, '#ffe08a', 12, 420);
  if (kind === 'block') spawnParticles(m, f.x - f.facing * 30, f.y - 95, '#cfe8ff', 6, 260);
  if (kind === 'ko') {
    spawnParticles(m, f.x, f.y - 80, c, 26, 520);
    m.particles.push({ x: f.x, y: f.y - 80, vx: 0, vy: 0, life: 0.6, t: 0, color: '#ffffff', size: 10, kind: 'ring' });
  }
  if (kind === 'special') spawnParticles(m, f.x + f.facing * 40, f.y - 95, c, 14, 380);
}

function startAttack(m, f, name) {
  const mv = MOVES[name];
  if (name === 'special' && f.meter < mv.cost) return false;
  if (name === 'special') f.meter -= mv.cost;
  f.state = name; f.stateT = 0; f.attack = name; f.hasHit = false;
  if (name === 'special') { burst(m, f, 'special'); m.events.push({ kind: 'special' }); }
  else m.events.push({ kind: 'whiff' });
  return true;
}

function applyHit(m, att, def, mv) {
  const blocking = def.state === 'block' && def.onGround;
  const dmg = blocking ? 1 : mv.dmg;
  def.hp = Math.max(0, def.hp - dmg);
  att.meter = Math.min(100, att.meter + (blocking ? 2 : mv.meter));
  def.meter = Math.min(100, def.meter + (blocking ? 1 : 4));
  const cx = def.x - def.facing * 24;
  if (blocking) {
    def.vx = -def.facing * 60;
    burst(m, def, 'block');
    m.events.push({ kind: 'block' });
    m.hitStop = Math.max(m.hitStop, 0.03);
  } else {
    def.state = 'hit'; def.stateT = 0; def.attack = null; def.stunDur = mv.stun;
    def.vx = att.facing * mv.kb;
    if (!def.onGround) def.vy = -220;
    burst(m, def, 'hit');
    m.events.push({ kind: mv.dmg >= 10 ? 'kick' : 'punch' });
    m.hitStop = Math.max(m.hitStop, mv.dmg >= 10 ? 0.09 : 0.06);
    m.shakeT = 0.18; m.shakeMag = mv.dmg >= 10 ? 7 : 4;
    if (def.hp <= 0) endRound(m, att.i);
  }
}

function attackHitCheck(m, f, o) {
  const mv = MOVES[f.attack];
  if (!mv || f.hasHit) return;
  const t = f.stateT;
  if (t < mv.startup || t > mv.startup + mv.active) return;
  if (f.attack === 'special') {
    if (t >= mv.startup && !f.hasHit) {
      f.hasHit = true;
      m.projectiles.push({
        x: f.x + f.facing * 46, y: f.y - 96, vx: f.facing * 560,
        owner: f.i, color: f.def.specialColor, dmg: mv.dmg, r: 15, t: 0,
      });
    }
    return;
  }
  // Vertical overlap: a jumping foe can be missed by a grounded punch.
  if (Math.abs(f.y - o.y) > 95) return;
  const front = f.x + f.facing * 14;
  const reach = f.x + f.facing * (14 + mv.range);
  const lo = Math.min(front, reach), hi = Math.max(front, reach);
  if (o.x + 26 >= lo && o.x - 26 <= hi) {
    f.hasHit = true;
    applyHit(m, f, o, mv);
  }
}

function updateFighter(m, f, o, input, dt) {
  if (f.state === 'ko' || f.state === 'win') return;
  const wasAir = !f.onGround;

  if (f.state === 'hit') {
    f.stateT += dt;
    if (f.stateT >= (f.stunDur || 0.25) && f.onGround) { f.state = 'idle'; f.stateT = 0; }
  } else if (f.state === 'punch' || f.state === 'kick' || f.state === 'special') {
    const mv = MOVES[f.attack];
    f.stateT += dt;
    attackHitCheck(m, f, o);
    if (f.stateT >= mv.startup + mv.active + mv.recover) { f.state = 'idle'; f.stateT = 0; f.attack = null; }
  } else {
    // Idle / walk / block / jump: read controls.
    if (f.onGround) {
      if (input.block) { f.state = 'block'; }
      else if (input.punch) startAttack(m, f, 'punch');
      else if (input.kick) startAttack(m, f, 'kick');
      else if (input.special) startAttack(m, f, 'special');
      else if (input.jump) {
        f.vy = -820; f.onGround = false; f.state = 'jump';
        m.events.push({ kind: 'jump' });
        spawnParticles(m, f.x, f.y, '#8a7a66', 5, 120, 'dust');
      } else if (input.left || input.right) {
        const dir = input.left ? -1 : 1;
        f.x += dir * 300 * dt;
        f.state = 'walk'; f.walkPhase += dt * 11;
      } else f.state = 'idle';
      if (f.onGround && (input.left || input.right)) { /* walk keeps facing the foe */ }
    } else {
      // Air control: slight drift, air attacks allowed.
      if (input.left) f.x -= 200 * dt;
      if (input.right) f.x += 200 * dt;
      if (input.punch) startAttack(m, f, 'punch');
      else if (input.kick) startAttack(m, f, 'kick');
    }
    if (f.onGround && f.state !== 'block') f.facing = o.x >= f.x ? 1 : -1;
  }

  // Physics.
  f.vy += GRAVITY * dt;
  f.x += f.vx * dt;
  f.y += f.vy * dt;
  f.vx *= Math.pow(0.0001, dt); // ground/air drag on knockback
  if (f.y >= GROUND_Y) {
    f.y = GROUND_Y; f.vy = 0;
    if (!f.onGround && wasAir) spawnParticles(m, f.x, f.y, '#8a7a66', 6, 140, 'dust');
    f.onGround = true;
    if (f.state === 'jump') { f.state = 'idle'; f.stateT = 0; }
  }
  f.x = Math.max(64, Math.min(W - 64, f.x));
  // Smooth displayed HP toward real HP (ghost damage bar).
  f.dispHp += (f.hp - f.dispHp) * Math.min(1, dt * 6);
  if (Math.abs(f.hp - f.dispHp) < 0.2) f.dispHp = f.hp;
}

function separate(m) {
  const [a, b] = m.fighters;
  const dx = b.x - a.x;
  if (Math.abs(dx) < 56 && Math.abs(a.y - b.y) < 120) {
    const push = (56 - Math.abs(dx)) / 2 + 0.5;
    const dir = dx >= 0 ? 1 : -1;
    a.x = Math.max(64, a.x - dir * push);
    b.x = Math.min(W - 64, b.x + dir * push);
  }
}

function updateProjectiles(m, dt) {
  for (const p of m.projectiles) {
    p.t += dt;
    p.x += p.vx * dt;
    if (Math.random() < 0.6) {
      m.particles.push({ x: p.x, y: p.y, vx: (Math.random() - 0.5) * 60, vy: (Math.random() - 0.5) * 60, life: 0.3, t: 0, color: p.color, size: 3 + Math.random() * 3, kind: 'ember' });
    }
    const target = m.fighters[1 - p.owner];
    if (target.state !== 'ko' && Math.abs(p.x - target.x) < 34 && Math.abs(p.y - (target.y - 95)) < 85) {
      applyHit(m, m.fighters[p.owner], target, MOVES.special);
      p.dead = true;
    }
  }
  // Opposing bolts cancel each other out.
  for (let i = 0; i < m.projectiles.length; i++) {
    for (let j = i + 1; j < m.projectiles.length; j++) {
      const a = m.projectiles[i], b = m.projectiles[j];
      if (a.owner !== b.owner && Math.abs(a.x - b.x) < 30 && Math.abs(a.y - b.y) < 40) {
        a.dead = b.dead = true;
        spawnParticles(m, (a.x + b.x) / 2, a.y, '#ffffff', 16, 380);
      }
    }
  }
  m.projectiles = m.projectiles.filter((p) => !p.dead && p.x > -40 && p.x < W + 40 && p.t < 3);
}

function updateParticles(m, dt) {
  for (const p of m.particles) {
    p.t += dt;
    p.x += p.vx * dt; p.y += p.vy * dt;
    if (p.kind === 'spark') p.vy += 900 * dt;
    if (p.kind === 'ember') p.vy -= 60 * dt;
    if (p.kind === 'dust') { p.vy -= 30 * dt; p.vx *= 0.98; }
  }
  m.particles = m.particles.filter((p) => p.t < p.life);
}

function endRound(m, winnerIdx) {
  if (m.phase !== 'fight') return;
  const loser = m.fighters[1 - winnerIdx];
  const winner = m.fighters[winnerIdx];
  loser.state = 'ko'; loser.stateT = 0; loser.hp = Math.max(0, loser.hp);
  winner.state = 'win'; winner.stateT = 0;
  m.wins[winnerIdx] += 1;
  m.phase = 'roundEnd'; m.phaseT = 0;
  m.koSlow = 0.5;
  burst(m, loser, 'ko');
  m.shakeT = 0.5; m.shakeMag = 10;
  m.events.push({ kind: 'ko' });
  setBanner(m, 'K.O.!', `${winner.def.name} takes the round`, 2.0);
}

function endRoundTimeout(m) {
  if (m.phase !== 'fight') return;
  const [a, b] = m.fighters;
  if (a.hp === b.hp) {
    m.phase = 'roundEnd'; m.phaseT = 0;
    setBanner(m, 'DRAW', 'No one takes this round', 2.0);
    m.events.push({ kind: 'bell' });
    return;
  }
  const winnerIdx = a.hp > b.hp ? 0 : 1;
  m.fighters[1 - winnerIdx].state = 'ko';
  m.fighters[winnerIdx].state = 'win';
  m.wins[winnerIdx] += 1;
  m.phase = 'roundEnd'; m.phaseT = 0;
  m.events.push({ kind: 'bell' });
  setBanner(m, 'TIME UP', `${m.fighters[winnerIdx].def.name} takes the round`, 2.0);
}

function endMatch(m) {
  const winnerIdx = m.wins[0] === 2 ? 0 : 1;
  m.phase = 'matchEnd'; m.phaseT = 0;
  m.fighters[winnerIdx].state = 'win';
  m.fighters[1 - winnerIdx].state = 'ko';
  m.events.push({ kind: 'win' });
  setBanner(m, `${m.fighters[winnerIdx].def.name} WINS!`, 'Press ENTER for a rematch', 999);
}

/** Advance the match one fixed step. `inputs` are the two fighter snapshots. */
export function updateMatch(m, inputs, dt) {
  if (m.banner) { m.banner.t += dt; if (m.banner.t > m.banner.dur) m.banner = null; }
  if (m.hitStop > 0) { m.hitStop -= dt; updateParticles(m, dt); return; }
  if (m.shakeT > 0) m.shakeT -= dt;
  if (m.koSlow > 0) { m.koSlow -= dt; dt *= 0.35; } // slow-mo beat after a KO

  switch (m.phase) {
    case 'title':
      m.phaseT += dt;
      idlePose(m, dt);
      break;
    case 'intro': {
      m.phaseT += dt;
      idlePose(m, dt);
      if (m.phaseT < 1.0) setBanner(m, `ROUND ${m.round}`, `${m.fighters[0].def.name}  vs  ${m.fighters[1].def.name}`, 1.0);
      else if (m.phaseT < 1.5) setBanner(m, 'FIGHT!', '', 0.5);
      if (m.phaseT >= 1.5) { m.phase = 'fight'; m.phaseT = 0; m.events.push({ kind: 'bell' }); }
      break;
    }
    case 'fight': {
      m.timer -= dt;
      updateFighter(m, m.fighters[0], m.fighters[1], inputs[0], dt);
      updateFighter(m, m.fighters[1], m.fighters[0], inputs[1], dt);
      separate(m);
      updateProjectiles(m, dt);
      if (m.phase === 'fight' && m.timer <= 0) { m.timer = 0; endRoundTimeout(m); }
      break;
    }
    case 'roundEnd': {
      m.phaseT += dt;
      updateParticles(m, dt);
      // The loser stays down, the winner celebrates.
      if (m.phaseT >= 2.3) {
        if (m.wins[0] === 2 || m.wins[1] === 2) endMatch(m);
        else { m.round += 1; m.phase = 'intro'; m.phaseT = 0; resetRound(m); }
      }
      break;
    }
    case 'matchEnd':
      m.phaseT += dt;
      idlePose(m, dt);
      break;
    default: break;
  }
  updateParticles(m, dt);
}

function idlePose(m, dt) {
  for (const f of m.fighters) {
    if (f.state === 'idle' || f.state === 'win') f.walkPhase += dt * 2;
    if (f.state === 'idle') f.facing = f.i === 0 ? 1 : -1;
  }
}
