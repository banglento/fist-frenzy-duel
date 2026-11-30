// All drawing: the rooftop arena, the two fighters (fully procedural), effects and HUD.
import { GROUND_Y, H, W } from './config.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function limb(ctx, x1, y1, x2, y2, w, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
}

function circle(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    canvas.width = W; canvas.height = H;
    this.t = 0;
  }

  draw(m, opts = {}) {
    const ctx = this.ctx;
    this.t += 1 / 60;
    ctx.save();
    if (m.shakeT > 0) {
      const s = m.shakeMag * (m.shakeT / 0.5);
      ctx.translate((Math.random() - 0.5) * s * 2, (Math.random() - 0.5) * s * 2);
    }
    this.drawArena(ctx, m);
    for (const f of m.fighters) this.drawFighter(ctx, f, m);
    for (const p of m.projectiles) this.drawProjectile(ctx, p);
    this.drawParticles(ctx, m);
    this.drawHud(ctx, m, opts);
    ctx.restore();
  }

  drawArena(ctx, m) {
    // Dusk sky.
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#1b0f38');
    sky.addColorStop(0.45, '#57204e');
    sky.addColorStop(0.62, '#b83a3a');
    sky.addColorStop(0.72, '#ff8a3c');
    sky.addColorStop(1, '#2a0e2e');
    ctx.fillStyle = sky;
    ctx.fillRect(-20, -20, W + 40, H + 40);
    // Low sun.
    const sun = ctx.createRadialGradient(640, 470, 10, 640, 470, 260);
    sun.addColorStop(0, 'rgba(255,214,120,0.95)');
    sun.addColorStop(0.35, 'rgba(255,140,60,0.55)');
    sun.addColorStop(1, 'rgba(255,120,50,0)');
    ctx.fillStyle = sun;
    ctx.fillRect(340, 170, 600, 600);
    circle(ctx, 640, 470, 62, '#ffd678');
    // Stars in the upper sky.
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    for (let i = 0; i < 40; i++) {
      const x = (i * 173) % W, y = (i * 97) % 180;
      ctx.globalAlpha = 0.25 + ((i * 37) % 10) / 22;
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
    // Far skyline.
    this._skyColor = '#2c1440';
    this.skyline(ctx, 0, 470, 46, 0.55);
    // Near skyline with lit windows.
    this._skyColor = '#1d0d2e';
    this.skyline(ctx, 0, 520, 70, 0.8);
    ctx.fillStyle = 'rgba(255,200,90,0.85)';
    for (let i = 0; i < 26; i++) {
      const x = (i * 211 + 40) % W, y = 470 + ((i * 53) % 90);
      if ((i * 7) % 3 === 0) ctx.fillRect(x, y, 5, 7);
    }
    // Rooftop floor.
    const floor = ctx.createLinearGradient(0, GROUND_Y, 0, H);
    floor.addColorStop(0, '#3a2b4d');
    floor.addColorStop(0.12, '#2c2038');
    floor.addColorStop(1, '#170d22');
    ctx.fillStyle = floor;
    ctx.fillRect(-20, GROUND_Y, W + 40, H - GROUND_Y + 20);
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 2;
    for (let x = 0; x <= W; x += 80) { ctx.beginPath(); ctx.moveTo(x, GROUND_Y); ctx.lineTo(x - 30, H); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(0, GROUND_Y + 34); ctx.lineTo(W, GROUND_Y + 34); ctx.stroke();
    // Floor edge highlight.
    ctx.fillStyle = '#ff8a3c';
    ctx.globalAlpha = 0.5;
    ctx.fillRect(-20, GROUND_Y - 3, W + 40, 3);
    ctx.globalAlpha = 1;
    // Torches.
    this.torch(ctx, 90, GROUND_Y);
    this.torch(ctx, 1190, GROUND_Y);
    // Hanging lanterns.
    for (const x of [330, 640, 950]) this.lantern(ctx, x, 60 + ((x * 7) % 40));
  }

  skyline(ctx, x0, base, w, hScale) {
    let x = x0;
    let i = 0;
    while (x < W + 100) {
      const bw = 50 + ((i * 53) % 70);
      const bh = (60 + ((i * 97) % 150)) * hScale;
      ctx.fillStyle = this._skyColor;
      ctx.fillRect(x, base - bh, bw, bh + 200);
      if (i % 4 === 1) { // antenna
        ctx.fillRect(x + bw / 2 - 2, base - bh - 26, 4, 26);
        circle(ctx, x + bw / 2, base - bh - 28, 3, '#ff4d4d');
      }
      x += bw + 14; i++;
    }
  }

  torch(ctx, x, y) {
    ctx.fillStyle = '#241a2e';
    ctx.fillRect(x - 5, y - 46, 10, 46);
    const fl = 16 + Math.sin(this.t * 9 + x) * 4;
    const g = ctx.createRadialGradient(x, y - 58, 2, x, y - 58, 30);
    g.addColorStop(0, 'rgba(255,190,80,0.9)');
    g.addColorStop(1, 'rgba(255,90,20,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y - 58, 30, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.moveTo(x - 8, y - 46);
    ctx.quadraticCurveTo(x - 12, y - 58 - fl, x, y - 62 - fl);
    ctx.quadraticCurveTo(x + 12, y - 58 - fl, x + 8, y - 46);
    ctx.closePath(); ctx.fill();
  }

  lantern(ctx, x, y) {
    ctx.strokeStyle = 'rgba(0,0,0,0.6)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, y - 16); ctx.stroke();
    const sway = Math.sin(this.t * 1.2 + x) * 4;
    ctx.save();
    ctx.translate(x + sway, y);
    ctx.shadowColor = '#ff9a3c'; ctx.shadowBlur = 16;
    ctx.fillStyle = '#ff5a3c';
    rr(ctx, -13, -16, 26, 32, 10); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffd678';
    ctx.fillRect(-13, -4, 26, 4);
    ctx.restore();
  }

  drawFighter(ctx, f, m) {
    const d = f.facing;
    const airH = GROUND_Y - f.y;
    // Shadow.
    ctx.save();
    ctx.globalAlpha = Math.max(0.12, 0.38 - airH / 600);
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.ellipse(f.x, GROUND_Y + 10, 52 - airH * 0.06, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (f.state === 'ko') { this.drawKo(ctx, f); return; }
    const bob = f.state === 'idle' ? Math.sin(f.walkPhase) * 2 : 0;
    const lean = f.state === 'hit' ? -0.22 * d : f.state === 'walk' ? 0.08 * d : 0;
    ctx.save();
    ctx.translate(f.x, f.y + bob);
    ctx.scale(d, 1);
    ctx.rotate(lean);
    if (f.state === 'hit') ctx.globalAlpha = 0.85;
    // Special aura.
    if (f.state === 'special') {
      const g = ctx.createRadialGradient(0, -90, 10, 0, -90, 90);
      g.addColorStop(0, f.def.glow + '55');
      g.addColorStop(1, f.def.glow + '00');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, -90, 90, 0, Math.PI * 2); ctx.fill();
    }
    const def = f.def;
    const hipY = -78, shY = -118, headY = -138;
    const step = f.state === 'walk' ? Math.sin(f.walkPhase) * 14 : 0;
    const air = !f.onGround;
    // Back leg.
    limb(ctx, 0, hipY, air ? -16 : -24 - step * 0.4, air ? -34 : 0, 13, def.giDark);
    // Back arm (guard, behind torso).
    limb(ctx, 0, shY + 6, -16, -92, 10, def.gi);
    // Torso (gi).
    ctx.fillStyle = def.gi;
    ctx.beginPath();
    ctx.moveTo(-17, shY); ctx.lineTo(17, shY); ctx.lineTo(13, hipY + 4); ctx.lineTo(-13, hipY + 4);
    ctx.closePath(); ctx.fill();
    // Belt + trim.
    ctx.fillStyle = def.trim;
    ctx.fillRect(-14, hipY - 2, 28, 7);
    // Chest emblem.
    circle(ctx, 2, shY + 18, 7, def.accent);
    // Head.
    circle(ctx, 4, headY, 17, def.skin);
    // Hair.
    ctx.fillStyle = def.hair;
    if (f.i === 0) {
      // Spiky ember hair.
      ctx.beginPath();
      ctx.moveTo(-12, headY - 6);
      ctx.lineTo(-16, headY - 26); ctx.lineTo(-6, headY - 16);
      ctx.lineTo(-2, headY - 30); ctx.lineTo(6, headY - 16);
      ctx.lineTo(14, headY - 24); ctx.lineTo(16, headY - 8);
      ctx.lineTo(10, headY - 12); ctx.lineTo(-8, headY - 12);
      ctx.closePath(); ctx.fill();
    } else {
      // Long tide hair flowing back.
      ctx.beginPath();
      ctx.moveTo(-12, headY - 4);
      ctx.quadraticCurveTo(-26, headY - 30, -14, headY - 34);
      ctx.quadraticCurveTo(2, headY - 36, 14, headY - 22);
      ctx.quadraticCurveTo(18, headY - 6, 12, headY + 2);
      ctx.quadraticCurveTo(2, headY - 12, -12, headY - 4);
      ctx.closePath(); ctx.fill();
      ctx.beginPath(); // ponytail
      ctx.moveTo(-10, headY - 20);
      ctx.quadraticCurveTo(-34, headY - 6, -30, headY + 22 + Math.sin(this.t * 3 + 2) * 4);
      ctx.quadraticCurveTo(-20, headY + 6, -8, headY - 8);
      ctx.closePath(); ctx.fill();
    }
    // Headband + tails.
    ctx.fillStyle = def.band;
    ctx.fillRect(-13, headY - 8, 34, 6);
    const flutter = Math.sin(this.t * 6 + f.i * 3) * 4;
    ctx.beginPath();
    ctx.moveTo(-12, headY - 5);
    ctx.lineTo(-30, headY - 2 + flutter); ctx.lineTo(-28, headY + 4 + flutter);
    ctx.lineTo(-12, headY + 1);
    ctx.closePath(); ctx.fill();
    // Eye + brow.
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(11, headY - 2, 3.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath(); ctx.arc(12, headY - 2, 1.8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = def.hair; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(6, headY - 8); ctx.lineTo(15, headY - 7); ctx.stroke();

    // Pose-dependent front limbs.
    const mv = f.attack;
    if (f.state === 'punch' && mv === 'punch') {
      const ext = this.attackExt(f, 0.06, 0.09, 66);
      limb(ctx, 2, shY + 8, 30 + ext, -104, 11, def.skin); // extended fist arm
      circle(ctx, 32 + ext, -104, 7, def.skin);
      limb(ctx, 2, shY + 8, 12, -84, 10, def.gi); // guard arm
    } else if (f.state === 'kick' && mv === 'kick') {
      const ext = this.attackExt(f, 0.13, 0.10, 96);
      limb(ctx, 0, hipY, 34 + ext, -46, 13, def.giDark); // extended leg
      circle(ctx, 36 + ext, -46, 7, '#1c1226'); // shoe
      limb(ctx, 2, shY + 8, 20, -88, 10, def.skin); // arms balance
      limb(ctx, 2, shY + 8, -8, -96, 10, def.gi);
    } else if (f.state === 'special') {
      const ext = this.attackExt(f, 0.20, 0.06, 40);
      limb(ctx, 2, shY + 8, 30 + ext, -100, 11, def.skin);
      limb(ctx, 2, shY + 8, 28 + ext, -84, 10, def.skin);
      circle(ctx, 32 + ext, -92, 12, def.specialColor);
    } else if (f.state === 'block') {
      limb(ctx, 2, shY + 8, 26, -128, 10, def.skin);
      limb(ctx, 2, shY + 8, 24, -104, 10, def.gi);
    } else if (f.state === 'hit') {
      limb(ctx, 2, shY + 8, -14, -128, 10, def.skin);
      limb(ctx, 2, shY + 8, 22, -76, 10, def.gi);
    } else if (f.state === 'win') {
      const raise = Math.sin(this.t * 4) * 4;
      limb(ctx, 2, shY + 8, 16, -158 + raise, 11, def.skin);
      circle(ctx, 16, -160 + raise, 7, def.skin);
      limb(ctx, 2, shY + 8, 22, -88, 10, def.gi);
    } else {
      // Guard stance, arms bobbing.
      const sway = Math.sin(f.walkPhase * 0.5) * 2;
      limb(ctx, 2, shY + 8, 22, -96 + sway, 10, def.skin);
      limb(ctx, 2, shY + 8, 14, -82 - sway, 10, def.gi);
    }
    // Front leg.
    if (!(f.state === 'kick' && mv === 'kick')) {
      limb(ctx, 0, hipY, air ? 14 : 24 + step * 0.4, air ? -30 : 0, 13, def.giDark);
      if (!air) { ctx.fillStyle = '#1c1226'; rr(ctx, 20 + step * 0.4, -8, 22, 8, 3); ctx.fill(); }
    }
    // Hit flash.
    if (f.state === 'hit') {
      ctx.globalAlpha = 0.20;
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.ellipse(0, -80, 26, 56, 0, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  attackExt(f, startup, active, max) {
    const t = f.stateT;
    if (t < startup) return (t / startup) * max * 0.4;
    if (t < startup + active) return max;
    const r = (t - startup - active) / 0.2;
    return Math.max(0, max * (1 - r));
  }

  drawKo(ctx, f) {
    const d = f.facing;
    ctx.save();
    ctx.translate(f.x, GROUND_Y + 4);
    ctx.scale(d, 1);
    const def = f.def;
    // Lying flat: head left, feet right.
    ctx.globalAlpha = 0.95;
    circle(ctx, -52, -12, 16, def.skin);
    ctx.fillStyle = def.hair;
    ctx.beginPath(); ctx.arc(-56, -16, 12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = def.band; ctx.fillRect(-66, -22, 26, 5);
    // Torso.
    ctx.fillStyle = def.gi;
    rr(ctx, -38, -22, 62, 26, 12); ctx.fill();
    ctx.fillStyle = def.trim; ctx.fillRect(-6, -22, 6, 26);
    // Limbs sprawled.
    limb(ctx, -36, -12, -58, -30, 9, def.skin);
    limb(ctx, -36, -6, -14, -30, 9, def.gi);
    limb(ctx, 24, -8, 52, -2, 11, def.giDark);
    limb(ctx, 24, 2, 48, 16, 11, def.giDark);
    // Dizzy stars.
    for (let i = 0; i < 3; i++) {
      const a = this.t * 2 + (i * Math.PI * 2) / 3;
      circle(ctx, -52 + Math.cos(a) * 26, -34 + Math.sin(a) * 8, 3, '#ffd678');
    }
    ctx.restore();
  }

  drawProjectile(ctx, p) {
    ctx.save();
    ctx.shadowColor = p.color; ctx.shadowBlur = 18;
    const g = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, p.r + 8);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.4, p.color);
    g.addColorStop(1, p.color + '00');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r + 8, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  drawParticles(ctx, m) {
    for (const p of m.particles) {
      const a = Math.max(0, 1 - p.t / p.life);
      ctx.save();
      ctx.globalAlpha = a;
      if (p.kind === 'ring') {
        ctx.strokeStyle = p.color; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(p.x, p.y, 10 + (p.t / p.life) * 120, 0, Math.PI * 2); ctx.stroke();
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size * a + 0.5, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }
  }

  drawHud(ctx, m, opts) {
    const [a, b] = m.fighters;
    if (m.phase === 'title') { this.drawTitle(ctx, m, opts); return; }
    // Health bars.
    this.healthBar(ctx, 40, 26, 520, 26, a, false);
    this.healthBar(ctx, W - 560, 26, 520, 26, b, true);
    // Names.
    ctx.font = 'bold 22px monospace';
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'left';
    ctx.fillText(`${a.def.name} — ${a.def.title}`, 42, 78);
    ctx.textAlign = 'right';
    ctx.fillText(`${b.def.title} — ${b.def.name}`, W - 42, 78);
    ctx.textAlign = 'left';
    // Round pips.
    for (let i = 0; i < 2; i++) {
      circle(ctx, 56 + i * 26, 96, 8, m.wins[0] > i ? '#ffd678' : 'rgba(255,255,255,0.18)');
      circle(ctx, W - 56 - i * 26, 96, 8, m.wins[1] > i ? '#ffd678' : 'rgba(255,255,255,0.18)');
    }
    // Timer.
    ctx.save();
    ctx.fillStyle = '#140b24';
    ctx.strokeStyle = '#ffd678'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(W / 2, 52, 30, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = m.timer <= 10 && m.phase === 'fight' ? '#ff5a5a' : '#fff';
    ctx.font = 'bold 26px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(String(Math.ceil(m.timer)), W / 2, 61);
    ctx.restore();
    // Meters.
    this.meterBar(ctx, 40, H - 44, 300, 14, a);
    this.meterBar(ctx, W - 340, H - 44, 300, 14, b);
    ctx.font = 'bold 13px monospace';
    ctx.fillStyle = a.meter >= 50 ? a.def.accent : 'rgba(255,255,255,0.65)';
    ctx.textAlign = 'left';
    ctx.fillText(a.meter >= 50 ? `${a.def.specialName} READY  [H]` : `${a.def.specialName} — ${Math.floor(a.meter)}/50`, 42, H - 52);
    ctx.fillStyle = b.meter >= 50 ? b.def.accent : 'rgba(255,255,255,0.65)';
    ctx.textAlign = 'right';
    ctx.fillText(b.meter >= 50 ? `${b.def.specialName} READY  [/]` : `${b.def.specialName} — ${Math.floor(b.meter)}/50`, W - 42, H - 52);
    ctx.textAlign = 'left';
    // Controls hint during round 1's first seconds.
    if (m.phase === 'fight' && m.round === 1 && m.timer > 54) {
      ctx.font = '15px monospace';
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.textAlign = 'center';
      ctx.fillText('P1: WASD move · F punch · G kick · H special · S block      P2: ARROWS · , punch · . kick · / special · ↓ block', W / 2, H - 66);
      ctx.textAlign = 'left';
    }
    // Banner.
    if (m.banner) this.drawBanner(ctx, m.banner);
    if (m.phase === 'matchEnd') {
      ctx.fillStyle = 'rgba(10,5,20,0.45)';
      ctx.fillRect(0, 0, W, H);
      this.drawBanner(ctx, m.banner);
      ctx.font = '18px monospace';
      ctx.fillStyle = '#fff';
      ctx.textAlign = 'center';
      ctx.fillText('Press ENTER for a rematch', W / 2, 430);
      ctx.textAlign = 'left';
    }
    if (opts.paused) {
      ctx.fillStyle = 'rgba(10,5,20,0.6)';
      ctx.fillRect(0, 0, W, H);
      ctx.font = 'bold 52px monospace';
      ctx.fillStyle = '#fff';
      ctx.textAlign = 'center';
      ctx.fillText('PAUSED', W / 2, H / 2);
      ctx.font = '18px monospace';
      ctx.fillText('Press P to resume', W / 2, H / 2 + 40);
      ctx.textAlign = 'left';
    }
    // Mute indicator.
    if (opts.muted) {
      ctx.font = 'bold 14px monospace';
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.textAlign = 'right';
      ctx.fillText('SOUND OFF  [M]', W - 16, H - 16);
      ctx.textAlign = 'left';
    }
  }

  healthBar(ctx, x, y, w, h, f, flip) {
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    rr(ctx, x - 3, y - 3, w + 6, h + 6, 6); ctx.fill();
    // Ghost (delayed) bar.
    const ghost = f.dispHp / 100;
    const hp = f.hp / 100;
    ctx.fillStyle = '#e8e8e8';
    if (flip) { ctx.fillRect(x + w * (1 - ghost), y, w * ghost, h); }
    else ctx.fillRect(x, y, w * ghost, h);
    // Live bar.
    const col = hp > 0.5 ? '#7ee081' : hp > 0.25 ? '#ffcf4d' : '#ff5a4d';
    const g = ctx.createLinearGradient(x, y, x, y + h);
    g.addColorStop(0, '#ffffff88');
    g.addColorStop(0.25, col);
    g.addColorStop(1, col);
    ctx.fillStyle = g;
    if (flip) { ctx.fillRect(x + w * (1 - hp), y, w * hp, h); }
    else ctx.fillRect(x, y, w * hp, h);
    ctx.strokeStyle = '#ffd678'; ctx.lineWidth = 2;
    rr(ctx, x, y, w, h, 4); ctx.stroke();
    ctx.restore();
  }

  meterBar(ctx, x, y, w, h, f) {
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    rr(ctx, x - 2, y - 2, w + 4, h + 4, 5); ctx.fill();
    const frac = Math.min(1, f.meter / 50);
    ctx.fillStyle = f.def.accent;
    if (f.meter >= 50) { ctx.shadowColor = f.def.accent; ctx.shadowBlur = 12; }
    rr(ctx, x, y, Math.max(4, w * frac), h, 5); ctx.fill();
    ctx.restore();
  }

  drawBanner(ctx, banner) {
    const pop = Math.min(1, banner.t / 0.18);
    const scale = 1 + (1 - pop) * 0.6;
    ctx.save();
    ctx.translate(W / 2, 300);
    ctx.scale(scale, scale);
    ctx.globalAlpha = Math.min(1, banner.t / 0.08);
    ctx.font = 'bold 92px monospace';
    ctx.textAlign = 'center';
    ctx.shadowColor = '#ff2e88'; ctx.shadowBlur = 30;
    ctx.fillStyle = '#fff';
    ctx.fillText(banner.text, 0, 0);
    ctx.shadowBlur = 0;
    ctx.font = 'bold 24px monospace';
    ctx.fillStyle = '#ffd678';
    if (banner.sub) ctx.fillText(banner.sub, 0, 48);
    ctx.restore();
  }

  drawTitle(ctx, m, opts) {
    // Dim the arena behind the title.
    ctx.fillStyle = 'rgba(10,5,20,0.55)';
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.textAlign = 'center';
    ctx.shadowColor = '#ff2e88'; ctx.shadowBlur = 34;
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 96px monospace';
    ctx.fillText('FIST FRENZY', W / 2, 168);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffd678';
    ctx.font = 'bold 30px monospace';
    ctx.fillText('— EMBER & TIDE —', W / 2, 216);
    ctx.fillStyle = '#fff';
    ctx.font = '20px monospace';
    ctx.fillText('A two-player duel on one keyboard. Best of three rounds. No mercy, only style.', W / 2, 256);
    // Fighter cards.
    this.fighterCard(ctx, 290, 300, m.fighters[0], [
      'A / D move · W jump · S block',
      'F punch · G kick · H special (50)',
    ]);
    this.fighterCard(ctx, 990, 300, m.fighters[1], [
      '← / → move · ↑ jump · ↓ block',
      ', punch · . kick · / special (50)',
    ]);
    ctx.font = 'bold 26px monospace';
    ctx.fillStyle = Math.floor(this.t * 2) % 2 === 0 ? '#fff' : '#ffd678';
    ctx.fillText('PRESS ENTER OR CLICK TO FIGHT', W / 2, 560);
    ctx.font = '15px monospace';
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.fillText('M — sound on/off      P — pause      An original game: every sprite and sound is drawn and synthesized in code.', W / 2, 600);
    ctx.fillText('First to 2 rounds wins. Landing hits builds meter; a full meter unleashes a special.', W / 2, 628);
    ctx.restore();
    if (opts.muted) {
      ctx.font = 'bold 14px monospace';
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.textAlign = 'right';
      ctx.fillText('SOUND OFF  [M]', W - 16, H - 16);
      ctx.textAlign = 'left';
    }
  }

  fighterCard(ctx, cx, y, f, lines) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    rr(ctx, cx - 225, y, 450, 150, 14); ctx.fill();
    ctx.strokeStyle = f.def.accent; ctx.lineWidth = 2;
    rr(ctx, cx - 225, y, 450, 150, 14); ctx.stroke();
    ctx.fillStyle = f.def.accent;
    ctx.font = 'bold 30px monospace';
    ctx.fillText(f.def.name, cx, y + 40);
    ctx.fillStyle = '#fff';
    ctx.font = '17px monospace';
    ctx.fillText(f.def.title, cx, y + 66);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = '15px monospace';
    ctx.fillText(lines[0], cx, y + 100);
    ctx.fillText(lines[1], cx, y + 124);
    ctx.restore();
  }
}
