import { newMatch, startMatch, updateMatch } from '/home/hatch/workspace/makefun/fist-frenzy-duel/game/src/fight.js';
import { makeRng } from '/home/hatch/workspace/makefun/fist-frenzy-duel/game/src/rng.js';
import { STEP } from '/home/hatch/workspace/makefun/fist-frenzy-duel/game/src/config.js';
// crude bots: reuse shots staging by importing stageShot for start/play/end checks
import { stageShot } from '/home/hatch/workspace/makefun/fist-frenzy-duel/game/src/shots.js';
const s1 = stageShot('start', 7); console.log('start shot phase:', s1.phase);
const s2 = stageShot('play', 7); console.log('play shot phase:', s2.phase, 'hp:', s2.fighters[0].hp, s2.fighters[1].hp);
const s3 = stageShot('end', 7); console.log('end shot phase:', s3.phase, 'wins:', s3.wins, 'banner:', s3.banner?.text);
// Full match: two random-ish bots, must reach matchEnd without throwing.
const rng = makeRng(99);
const m = newMatch(99); startMatch(m);
const idle = { left:false,right:false,jump:false,block:false,punch:false,kick:false,special:false };
function bot(me, o) {
  if (me.state==='ko'||me.state==='hit'||me.state==='punch'||me.state==='kick'||me.state==='special') return idle;
  const dist = Math.abs(o.x-me.x); const toward = o.x>me.x?1:-1; const r = rng();
  if (dist>140) return {...idle, left: toward<0, right: toward>0};
  if (me.meter>=50 && r<0.25) return {...idle, special:true};
  if (r<0.5) return {...idle, punch:true};
  if (r<0.8) return {...idle, kick:true};
  return {...idle, block:true};
}
let steps=0, koCount=0;
while (m.phase!=='matchEnd' && steps < 60*60*10) {
  updateMatch(m, [bot(m.fighters[0],m.fighters[1]), bot(m.fighters[1],m.fighters[0])], STEP);
  steps++;
}
console.log('full match:', m.phase, 'rounds:', m.round, 'wins:', m.wins, 'steps:', steps, 'winner:', m.wins[0]===2?'KAIRO':'NYLA');
console.log('projectiles left:', m.projectiles.length, 'particles:', m.particles.length);
// Special projectile test: force meter and fire.
const m2 = newMatch(5); startMatch(m2);
for (let i=0;i<100;i++) updateMatch(m2,[idle,idle],STEP);
m2.fighters[0].meter=100;
updateMatch(m2,[{...idle,special:true},idle],STEP);
for (let i=0;i<40;i++) updateMatch(m2,[idle,idle],STEP);
console.log('special fired, projectiles:', m2.projectiles.length, 'P2 hp:', m2.fighters[1].hp);
console.log('ALL SIM TESTS DONE');
