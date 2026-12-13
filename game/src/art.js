// Lanterntide art: the whole pier is drawn with canvas paths, no image assets.
// A dawn-to-dusk palette drives sky, water, hills and lantern glow together.

export const W = 1280;
export const H = 720;
export const SURFACE_Y = 302;
export const DECK_Y = 394;

const PALETTE_KEYS = [
  { t: 0.00, skyTop: '#2e4a7a', skyMid: '#e8907a', skyLow: '#ffd9a0', waterTop: '#3e7ea6', waterBot: '#123a56', hillFar: '#5a6ea8', hillNear: '#2e4a5e', sun: '#ffb36b', dark: 0.35 },
  { t: 0.22, skyTop: '#4a90d9', skyMid: '#9fd4f2', skyLow: '#eaf7ff', waterTop: '#3fa8c9', waterBot: '#14506e', hillFar: '#7aa8c9', hillNear: '#3e6e5e', sun: '#fff3b8', dark: 0.0 },
  { t: 0.52, skyTop: '#3a86d4', skyMid: '#a8dcf5', skyLow: '#f4fbff', waterTop: '#35a3c4', waterBot: '#0f4a66', hillFar: '#84b4cc', hillNear: '#44755f', sun: '#ffffff', dark: 0.0 },
  { t: 0.78, skyTop: '#5a5aa8', skyMid: '#f29a6b', skyLow: '#ffd98a', waterTop: '#4a7ea8', waterBot: '#16324e', hillFar: '#6a5a94', hillNear: '#33354e', sun: '#ff9a4a', dark: 0.25 },
  { t: 1.00, skyTop: '#101c3e', skyMid: '#3a3a6e', skyLow: '#b85a6e', waterTop: '#1e4468', waterBot: '#081c30', hillFar: '#2c2c54', hillNear: '#161c30', sun: '#ff7a5e', dark: 0.75 },
];

function hexRgb(hex) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}
function mixHex(a, b, t) {
  const ca = hexRgb(a), cb = hexRgb(b);
  const c = ca.map((v, i) => Math.round(v + (cb[i] - v) * t));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

export function paletteAt(dayT) {
  const t = Math.max(0, Math.min(1, dayT));
  let i = 0;
  while (i < PALETTE_KEYS.length - 2 && t > PALETTE_KEYS[i + 1].t) i++;
  const a = PALETTE_KEYS[i], b = PALETTE_KEYS[i + 1];
  const f = (t - a.t) / Math.max(0.0001, b.t - a.t);
  const out = { dark: a.dark + (b.dark - a.dark) * f };
  for (const key of ['skyTop', 'skyMid', 'skyLow', 'waterTop', 'waterBot', 'hillFar', 'hillNear', 'sun']) {
    out[key] = mixHex(a[key], b[key], f);
  }
  return out;
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function glassPanel(ctx, x, y, w, h, alpha = 0.82) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,10,25,0.45)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 5;
  roundRect(ctx, x, y, w, h, 16);
  ctx.fillStyle = `rgba(9,28,46,${alpha})`;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.strokeStyle = 'rgba(160,220,255,0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  roundRect(ctx, x + 1, y + 1, w - 2, 26, 14);
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  ctx.fill();
  ctx.restore();
}

export function drawText(ctx, text, x, y, size, color, align = 'left', weight = 700, font = 'system-ui, sans-serif') {
  ctx.save();
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(4,18,32,0.55)';
  ctx.fillText(text, x, y + 1.5);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.restore();
}

// Deterministic pseudo-random from an integer seed, for scenery that must not shimmer.
export function seeded(n) {
  let x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

export function drawSky(ctx, pal, dayT, time, weatherId) {
  const grad = ctx.createLinearGradient(0, 0, 0, SURFACE_Y + 40);
  grad.addColorStop(0, pal.skyTop);
  grad.addColorStop(0.55, pal.skyMid);
  grad.addColorStop(1, pal.skyLow);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, SURFACE_Y + 2);

  // Stars fade in as the lanterns take over.
  if (pal.dark > 0.12) {
    for (let i = 0; i < 90; i++) {
      const sx = seeded(i * 3 + 1) * W;
      const sy = seeded(i * 7 + 2) * 210;
      const tw = 0.5 + 0.5 * Math.sin(time * 2 + i * 1.7);
      ctx.fillStyle = `rgba(255,250,220,${(pal.dark - 0.1) * tw * 0.9})`;
      ctx.beginPath();
      ctx.arc(sx, sy, seeded(i + 40) * 1.6 + 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Sun arcs east to west; the moon rises as it sets.
  const sunX = 150 + dayT * 980;
  const sunY = 268 - Math.sin(Math.min(1, dayT * 1.08) * Math.PI) * 205;
  const sunGlow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 150);
  sunGlow.addColorStop(0, pal.sun);
  sunGlow.addColorStop(0.18, 'rgba(255,210,130,0.55)');
  sunGlow.addColorStop(1, 'rgba(255,190,110,0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(sunX - 160, sunY - 160, 320, 320);
  ctx.fillStyle = pal.sun;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 30, 0, Math.PI * 2);
  ctx.fill();

  if (dayT > 0.72) {
    const mf = (dayT - 0.72) / 0.28;
    const mx = 1090, my = 250 - mf * 165;
    const moonGlow = ctx.createRadialGradient(mx, my, 4, mx, my, 90);
    moonGlow.addColorStop(0, 'rgba(240,246,255,0.9)');
    moonGlow.addColorStop(1, 'rgba(200,220,255,0)');
    ctx.fillStyle = moonGlow;
    ctx.fillRect(mx - 95, my - 95, 190, 190);
    ctx.fillStyle = '#f2f6ff';
    ctx.beginPath();
    ctx.arc(mx, my, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(180,198,226,0.7)';
    for (const [cx, cy, cr] of [[-7, -4, 5], [6, 7, 4], [9, -8, 3]]) {
      ctx.beginPath();
      ctx.arc(mx + cx, my + cy, cr, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Drifting clouds, two parallax layers.
  for (let layer = 0; layer < 2; layer++) {
    const speed = layer === 0 ? 4 : 9;
    const alpha = weatherId === 'rain' || weatherId === 'fog' ? 0.55 : 0.4 - layer * 0.08;
    ctx.fillStyle = weatherId === 'rain' ? `rgba(90,110,135,${alpha})` : `rgba(255,252,248,${alpha})`;
    for (let i = 0; i < 6; i++) {
      const baseX = seeded(i * 13 + layer * 71) * (W + 360) - 180;
      const cx = ((baseX + time * speed) % (W + 360)) - 180;
      const cy = 42 + seeded(i * 17 + layer * 31) * 130 + layer * 26;
      const s = (layer === 0 ? 0.75 : 1.15) * (0.8 + seeded(i * 5 + layer) * 0.6);
      ctx.beginPath();
      ctx.ellipse(cx, cy, 62 * s, 17 * s, 0, 0, Math.PI * 2);
      ctx.ellipse(cx - 38 * s, cy + 6 * s, 42 * s, 13 * s, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 42 * s, cy + 5 * s, 46 * s, 14 * s, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 4 * s, cy - 13 * s, 38 * s, 15 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Birds heading home as the day closes.
  if (weatherId !== 'rain') {
    ctx.strokeStyle = `rgba(20,35,55,${0.35 + pal.dark * 0.4})`;
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    for (let i = 0; i < 5; i++) {
      const bx = ((seeded(i * 23) * W + time * (16 + i * 3)) % (W + 120)) - 60;
      const by = 74 + seeded(i * 29) * 90 + Math.sin(time * 1.4 + i * 2.1) * 6;
      const flap = Math.sin(time * 7 + i * 1.9) * 5;
      ctx.beginPath();
      ctx.moveTo(bx - 11, by + flap);
      ctx.quadraticCurveTo(bx - 4, by - 4, bx, by);
      ctx.quadraticCurveTo(bx + 4, by - 4, bx + 11, by + flap);
      ctx.stroke();
    }
  }
}

function hillPath(ctx, baseY, amp, seedBase, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, SURFACE_Y + 2);
  for (let x = 0; x <= W; x += 32) {
    const y = baseY
      - Math.sin(x * 0.004 + seedBase) * amp
      - Math.sin(x * 0.011 + seedBase * 2.7) * amp * 0.45
      - seeded(Math.floor(x / 32) + seedBase * 100) * amp * 0.35;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(W, SURFACE_Y + 2);
  ctx.closePath();
  ctx.fill();
}

function pine(ctx, x, y, s, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x - 1.6 * s, y - 9 * s, 3.2 * s, 9 * s);
  for (let i = 0; i < 3; i++) {
    const wHalf = (13 - i * 3.4) * s;
    const ty = y - (8 + i * 10) * s;
    ctx.beginPath();
    ctx.moveTo(x - wHalf, ty);
    ctx.lineTo(x + wHalf, ty);
    ctx.lineTo(x, ty - 15 * s);
    ctx.closePath();
    ctx.fill();
  }
}

export function drawHills(ctx, pal) {
  hillPath(ctx, 262, 52, 1.3, pal.hillFar);
  hillPath(ctx, 292, 34, 4.1, pal.hillNear);
  for (let i = 0; i < 34; i++) {
    const x = seeded(i * 41 + 7) * W;
    const y = 296 - Math.sin(x * 0.004 + 4.1) * 34 - seeded(i * 43) * 14;
    if (x > 520 || y < 282) pine(ctx, x, y + 8, 0.75 + seeded(i * 47) * 0.85, pal.hillNear);
  }
  // A tiny lighthouse on the far shore, blinking after dark.
  const lx = 1176, ly = 252;
  ctx.fillStyle = '#e8edf2';
  ctx.fillRect(lx - 7, ly, 14, 50);
  ctx.fillStyle = '#c94a3c';
  ctx.fillRect(lx - 7, ly + 12, 14, 8);
  ctx.fillRect(lx - 7, ly + 30, 14, 8);
  ctx.fillStyle = '#22344a';
  ctx.beginPath();
  ctx.moveTo(lx - 10, ly); ctx.lineTo(lx + 10, ly); ctx.lineTo(lx, ly - 13);
  ctx.closePath();
  ctx.fill();
}

export function drawWater(ctx, pal, time, weatherId, sunX) {
  const grad = ctx.createLinearGradient(0, SURFACE_Y, 0, H);
  grad.addColorStop(0, pal.waterTop);
  grad.addColorStop(0.35, pal.waterBot);
  grad.addColorStop(1, '#06182a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, SURFACE_Y, W, H - SURFACE_Y);

  // Sun glitter path on the surface.
  for (let i = 0; i < 46; i++) {
    const gx = sunX + (seeded(i * 53) - 0.5) * (130 + i * 5);
    const gy = SURFACE_Y + 6 + seeded(i * 59) * 120;
    const wHalf = 6 + seeded(i * 61) * 22 * (1 - (gy - SURFACE_Y) / 220);
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(time * 2.4 + i * 2.3));
    ctx.fillStyle = `rgba(255,225,160,${0.34 * tw * (1 - pal.dark * 0.55)})`;
    ctx.fillRect(gx - wHalf, gy, wHalf * 2, 2.2);
  }

  // God rays slanting into the deep.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 6; i++) {
    const rx = 560 + i * 128 + Math.sin(time * 0.22 + i * 1.8) * 26;
    const ray = ctx.createLinearGradient(rx, SURFACE_Y, rx + 130, 660);
    ray.addColorStop(0, `rgba(170,225,255,${0.13 * (1 - pal.dark * 0.7)})`);
    ray.addColorStop(1, 'rgba(170,225,255,0)');
    ctx.fillStyle = ray;
    ctx.beginPath();
    ctx.moveTo(rx, SURFACE_Y);
    ctx.lineTo(rx + 52, SURFACE_Y);
    ctx.lineTo(rx + 190, 670);
    ctx.lineTo(rx + 92, 670);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Surface wave lines.
  ctx.lineWidth = 2;
  for (let row = 0; row < 5; row++) {
    const y = SURFACE_Y + 3 + row * 15;
    ctx.strokeStyle = `rgba(220,245,255,${0.4 - row * 0.07})`;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 16) {
      const yy = y + Math.sin(x * 0.018 + time * (1.6 + row * 0.3) + row * 2.2) * 2.4;
      if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }

  // Lake bed: sand, rocks, weed beds.
  const bed = ctx.createLinearGradient(0, 648, 0, H);
  bed.addColorStop(0, '#2c4a56');
  bed.addColorStop(1, '#10222e');
  ctx.fillStyle = bed;
  ctx.beginPath();
  ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 40) {
    ctx.lineTo(x, 664 + Math.sin(x * 0.006 + 2) * 13 + seeded(x / 40 + 9) * 7);
  }
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.fill();
  for (let i = 0; i < 15; i++) {
    const rx = seeded(i * 67 + 3) * W;
    const ry = 668 + seeded(i * 71) * 34;
    const rs = 12 + seeded(i * 73) * 30;
    ctx.fillStyle = 'rgba(70,96,110,0.9)';
    ctx.beginPath();
    ctx.ellipse(rx, ry, rs, rs * 0.52, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(150,190,200,0.35)';
    ctx.beginPath();
    ctx.ellipse(rx - rs * 0.25, ry - rs * 0.32, rs * 0.45, rs * 0.2, -0.3, 0, Math.PI * 2);
    ctx.fill();
  }
  // Swaying weed.
  ctx.lineCap = 'round';
  for (let i = 0; i < 42; i++) {
    const wx = 30 + seeded(i * 79 + 5) * (W - 60);
    const wh = 44 + seeded(i * 83) * 96;
    const sway = Math.sin(time * 1.1 + i * 1.35) * 9;
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(64,170,120,0.75)' : 'rgba(38,130,105,0.7)';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(wx, 690);
    ctx.quadraticCurveTo(wx + sway * 0.4, 690 - wh * 0.55, wx + sway, 690 - wh);
    ctx.stroke();
    if (i % 5 === 0) {
      ctx.fillStyle = 'rgba(255,170,200,0.8)';
      ctx.beginPath();
      ctx.arc(wx + sway, 690 - wh, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Glowing plankton wakes up with the dark.
  if (pal.dark > 0.15 || weatherId === 'moon') {
    const strength = Math.max(pal.dark, weatherId === 'moon' ? 0.55 : 0);
    for (let i = 0; i < 70; i++) {
      const px = seeded(i * 89 + 11) * W;
      const py = SURFACE_Y + 26 + seeded(i * 97) * 330;
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(time * 1.8 + i * 2.7));
      ctx.fillStyle = `rgba(120,240,220,${0.5 * strength * tw})`;
      ctx.beginPath();
      ctx.arc(px + Math.sin(time * 0.5 + i) * 7, py, 1.7, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

export function drawPier(ctx, pal, time) {
  const deckEnd = 512;
  // Posts down into the water.
  for (const px of [36, 150, 264, 378, 486]) {
    const postGrad = ctx.createLinearGradient(px, DECK_Y, px + 17, DECK_Y);
    postGrad.addColorStop(0, '#4a3421');
    postGrad.addColorStop(0.5, '#6b4a2c');
    postGrad.addColorStop(1, '#3a2817');
    ctx.fillStyle = postGrad;
    ctx.fillRect(px, DECK_Y - 4, 17, 232);
    ctx.fillStyle = 'rgba(220,245,255,0.35)';
    ctx.beginPath();
    ctx.ellipse(px + 8, SURFACE_Y + 96, 26 + Math.sin(time * 1.7 + px) * 4, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Cross braces.
  ctx.strokeStyle = 'rgba(74,52,33,0.9)';
  ctx.lineWidth = 9;
  for (const [x1, x2] of [[44, 158], [272, 386], [386, 494]]) {
    ctx.beginPath();
    ctx.moveTo(x1, DECK_Y + 96);
    ctx.lineTo(x2, DECK_Y + 196);
    ctx.stroke();
  }
  // Deck planks with warm lantern-side light.
  for (let x = 0; x < deckEnd; x += 46) {
    const shade = 0.92 + seeded(x) * 0.16;
    ctx.fillStyle = `rgb(${Math.round(133 * shade)},${Math.round(94 * shade)},${Math.round(56 * shade)})`;
    ctx.fillRect(x, DECK_Y, 44, 15);
    ctx.fillStyle = 'rgba(255,220,170,0.28)';
    ctx.fillRect(x, DECK_Y, 44, 3);
    ctx.fillStyle = 'rgba(40,24,12,0.55)';
    ctx.fillRect(x + 42, DECK_Y, 2.5, 15);
    ctx.beginPath();
    ctx.arc(x + 8, DECK_Y + 7.5, 1.8, 0, Math.PI * 2);
    ctx.arc(x + 36, DECK_Y + 7.5, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#5a3d22';
  ctx.fillRect(0, DECK_Y + 15, deckEnd, 9);

  // Lantern posts: the pier's namesake, lit as the day dies.
  for (const lx of [66, 470]) {
    ctx.fillStyle = '#3d2b18';
    ctx.fillRect(lx - 3.5, DECK_Y - 118, 7, 118);
    ctx.fillRect(lx - 3.5, DECK_Y - 118, 34, 6);
    const hangX = lx + 27, hangY = DECK_Y - 92;
    ctx.strokeStyle = '#2c1f10';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(hangX, DECK_Y - 112);
    ctx.lineTo(hangX, hangY - 13);
    ctx.stroke();
    const lit = 0.25 + pal.dark * 0.75 + Math.sin(time * 6 + lx) * 0.05;
    const glow = ctx.createRadialGradient(hangX, hangY, 2, hangX, hangY, 86);
    glow.addColorStop(0, `rgba(255,196,96,${0.75 * lit})`);
    glow.addColorStop(1, 'rgba(255,170,70,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(hangX - 90, hangY - 90, 180, 180);
    roundRect(ctx, hangX - 11, hangY - 14, 22, 28, 5);
    ctx.fillStyle = `rgba(255,${Math.round(190 + lit * 40)},110,${0.55 + lit * 0.45})`;
    ctx.fill();
    ctx.strokeStyle = '#2c1f10';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(hangX - 11, hangY - 4); ctx.lineTo(hangX + 11, hangY - 4);
    ctx.moveTo(hangX - 11, hangY + 6); ctx.lineTo(hangX + 11, hangY + 6);
    ctx.stroke();
    // Lantern reflection shimmering below.
    for (let i = 0; i < 9; i++) {
      const ry = SURFACE_Y + 14 + i * 17;
      const rw = 7 + i * 3.4 + Math.sin(time * 2.6 + i * 1.9 + lx) * 4;
      ctx.fillStyle = `rgba(255,190,100,${0.3 * lit * (1 - i / 11)})`;
      ctx.fillRect(hangX - rw, ry + 62, rw * 2, 2.6);
    }
  }

  // Props: crate, bucket, coiled rope, painted sign.
  ctx.fillStyle = '#7a5836';
  ctx.fillRect(96, DECK_Y - 34, 40, 34);
  ctx.strokeStyle = '#4e3619';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(96, DECK_Y - 34, 40, 34);
  ctx.beginPath();
  ctx.moveTo(96, DECK_Y - 34); ctx.lineTo(136, DECK_Y);
  ctx.moveTo(136, DECK_Y - 34); ctx.lineTo(96, DECK_Y);
  ctx.stroke();
  ctx.fillStyle = '#8a4a3a';
  ctx.beginPath();
  ctx.moveTo(150, DECK_Y - 26); ctx.lineTo(180, DECK_Y - 26);
  ctx.lineTo(176, DECK_Y); ctx.lineTo(154, DECK_Y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#5ec8e8';
  ctx.beginPath();
  ctx.ellipse(165, DECK_Y - 26, 15, 3.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#c9a86a';
  ctx.lineWidth = 4;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.ellipse(452, DECK_Y - 4 - i * 4.5, 21 - i * 4, 5.5 - i, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#4e3619';
  ctx.fillRect(16, DECK_Y - 74, 6, 74);
  roundRect(ctx, 2, DECK_Y - 108, 118, 38, 6);
  ctx.fillStyle = '#6b4a2c';
  ctx.fill();
  ctx.strokeStyle = '#3d2b18';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  drawText(ctx, 'LANTERNTIDE', 61, DECK_Y - 96, 15, '#ffe3ae', 'center', 800);
  drawText(ctx, 'pier · est. dusk', 61, DECK_Y - 79, 11.5, '#f2cf9a', 'center', 600);
}

export function rodTipFor(anglerX, angle, bend) {
  const handX = anglerX + 30, handY = DECK_Y - 62;
  const len = 196;
  const tipX = handX + Math.cos(angle) * len - bend * 26;
  const tipY = handY + Math.sin(angle) * len + bend * 34;
  return { handX, handY, tipX, tipY, len };
}

export function drawAngler(ctx, x, time, rodAngle, bend, pose) {
  const bob = Math.sin(time * 1.8) * 1.6;
  const baseY = DECK_Y + bob * 0.25;
  ctx.save();
  ctx.translate(x, baseY);
  // Shadow on the boards.
  ctx.fillStyle = 'rgba(20,12,4,0.35)';
  ctx.beginPath();
  ctx.ellipse(6, 3, 34, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Boots and legs.
  ctx.fillStyle = '#37455e';
  ctx.fillRect(-13, -42, 11, 38);
  ctx.fillRect(4, -42, 11, 38);
  ctx.fillStyle = '#5a3a24';
  roundRect(ctx, -17, -9, 19, 9, 3); ctx.fill();
  roundRect(ctx, 2, -9, 19, 9, 3); ctx.fill();
  // Coat with a warm scarf.
  const coat = ctx.createLinearGradient(0, -104, 0, -36);
  coat.addColorStop(0, '#2e7d8c');
  coat.addColorStop(1, '#1c5566');
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(-19, -38);
  ctx.quadraticCurveTo(-24, -82, -13, -100);
  ctx.lineTo(15, -100);
  ctx.quadraticCurveTo(24, -80, 20, -38);
  ctx.quadraticCurveTo(0, -31, -19, -38);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e8a83c';
  roundRect(ctx, -14, -104, 30, 11, 5); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(10, -96);
  ctx.quadraticCurveTo(22 + Math.sin(time * 2.6) * 3, -78, 16, -62);
  ctx.lineTo(6, -66);
  ctx.quadraticCurveTo(8, -82, 4, -94);
  ctx.closePath();
  ctx.fill();
  // Head, hair, wide hat.
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath();
  ctx.arc(1, -116, 16.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#4a3220';
  ctx.beginPath();
  ctx.arc(-4, -124, 13, Math.PI * 0.85, Math.PI * 1.95);
  ctx.fill();
  ctx.fillStyle = '#e8b84a';
  ctx.beginPath();
  ctx.ellipse(2, -128, 27, 7.5, -0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(1, -133, 15.5, 9.5, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c95a3a';
  ctx.fillRect(-14, -133, 30, 5);
  // Face: eye, cheek, determined mouth while fighting.
  ctx.fillStyle = '#26303e';
  ctx.beginPath();
  ctx.arc(11, -115, 2.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(240,130,110,0.55)';
  ctx.beginPath();
  ctx.arc(8, -108, 4.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8a5638';
  ctx.lineWidth = 2;
  ctx.beginPath();
  if (pose === 'fight') { ctx.arc(13, -106, 3.4, 0.15 * Math.PI, 0.95 * Math.PI); }
  else { ctx.arc(10, -109, 4.6, 0.25 * Math.PI, 0.8 * Math.PI); }
  ctx.stroke();
  ctx.restore();

  // Arms and the bending rod, drawn in world space so the tip maths matches the line.
  const { handX, handY, tipX, tipY } = rodTipFor(x, rodAngle, bend);
  ctx.strokeStyle = '#256b7a';
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + 10, DECK_Y - 88 + bob * 0.25);
  ctx.quadraticCurveTo(x + 26, DECK_Y - 76, handX - 12, handY + 4);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + 12, DECK_Y - 84 + bob * 0.25);
  ctx.quadraticCurveTo(x + 30, DECK_Y - 70, handX + 4, handY - 2);
  ctx.stroke();
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath();
  ctx.arc(handX - 10, handY + 4, 5.6, 0, Math.PI * 2);
  ctx.arc(handX + 5, handY - 2, 5.6, 0, Math.PI * 2);
  ctx.fill();
  // Rod: cork grip, blank curving toward the fish, guide rings.
  const midX = handX + Math.cos(rodAngle) * 104 - bend * 8;
  const midY = handY + Math.sin(rodAngle) * 104 + bend * 15;
  ctx.strokeStyle = '#8a5a34';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(handX - Math.cos(rodAngle) * 26, handY - Math.sin(rodAngle) * 26);
  ctx.lineTo(handX + Math.cos(rodAngle) * 16, handY + Math.sin(rodAngle) * 16);
  ctx.stroke();
  ctx.strokeStyle = '#3a4a5e';
  ctx.lineWidth = 4.6;
  ctx.beginPath();
  ctx.moveTo(handX, handY);
  ctx.quadraticCurveTo(midX, midY, tipX, tipY);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(190,225,255,0.75)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(handX + 6, handY - 2);
  ctx.quadraticCurveTo(midX + 4, midY - 3, tipX, tipY - 1);
  ctx.stroke();
  // Reel.
  ctx.fillStyle = '#c9a227';
  ctx.beginPath();
  ctx.arc(handX - 2, handY + 13, 8.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5e4a10';
  ctx.beginPath();
  ctx.arc(handX - 2, handY + 13, 3.6, 0, Math.PI * 2);
  ctx.fill();
  const crank = pose === 'fight' ? time * 9 : 0.7;
  ctx.strokeStyle = '#8a6d1c';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(handX - 2, handY + 13);
  ctx.lineTo(handX - 2 + Math.cos(crank) * 12, handY + 13 + Math.sin(crank) * 12);
  ctx.stroke();
  return { handX, handY, tipX, tipY };
}

export function drawFish(ctx, species, x, y, size, flip, time, opts = {}) {
  const wiggle = Math.sin(time * (opts.wiggleSpeed ?? 6) + (opts.phase ?? 0));
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((opts.angle ?? 0) + wiggle * 0.045);
  ctx.scale(flip * size, size);
  if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;
  const long = species.long ? 1.45 : species.eel ? 1.9 : 1;
  const tall = species.round ? 1.25 : species.eel ? 0.42 : 0.82;

  if (species.pattern === 'glow' || opts.glow) {
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 46 * long);
    glow.addColorStop(0, opts.glowColor || 'rgba(255,220,130,0.5)');
    glow.addColorStop(1, 'rgba(255,220,130,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(-50 * long, -50, 100 * long, 100);
  }

  // Tail fin sweeping with the wiggle.
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-24 * long, 0);
  ctx.quadraticCurveTo(-40 * long, -15 * tall + wiggle * 5, -44 * long, -19 * tall + wiggle * 7);
  ctx.quadraticCurveTo(-37 * long, wiggle * 3, -44 * long, 19 * tall + wiggle * 7);
  ctx.quadraticCurveTo(-40 * long, 15 * tall + wiggle * 5, -24 * long, 0);
  ctx.closePath();
  ctx.fill();

  // Body.
  const bodyGrad = ctx.createLinearGradient(0, -20 * tall, 0, 20 * tall);
  bodyGrad.addColorStop(0, species.body);
  bodyGrad.addColorStop(0.62, species.body);
  bodyGrad.addColorStop(1, species.belly);
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(-27 * long, 0);
  ctx.quadraticCurveTo(-12 * long, -21 * tall, 12 * long, -17 * tall);
  ctx.quadraticCurveTo(30 * long, -9 * tall, 33 * long, 0);
  ctx.quadraticCurveTo(30 * long, 10 * tall, 12 * long, 17 * tall);
  ctx.quadraticCurveTo(-12 * long, 21 * tall, -27 * long, 0);
  ctx.closePath();
  ctx.fill();

  // Pattern clipped to the body.
  ctx.save();
  ctx.clip();
  if (species.pattern === 'bars') {
    ctx.fillStyle = 'rgba(20,30,45,0.32)';
    for (let i = 0; i < 4; i++) {
      ctx.save();
      ctx.translate((-14 + i * 12) * long, 0);
      ctx.rotate(0.22);
      ctx.fillRect(-3.4, -24 * tall, 6.8, 48 * tall);
      ctx.restore();
    }
  } else if (species.pattern === 'stripe') {
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath();
    ctx.ellipse(0, -2, 30 * long, 4.6 * tall, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(20,40,60,0.35)';
    ctx.beginPath();
    ctx.ellipse(0, 4.5 * tall, 29 * long, 2.6 * tall, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (species.pattern === 'spots') {
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    for (let i = 0; i < 9; i++) {
      const px = (-20 + seeded(i * 7 + species.id.length) * 46) * long;
      const py = (seeded(i * 11 + 3) - 0.5) * 26 * tall;
      ctx.beginPath();
      ctx.arc(px, py, 2.6 + seeded(i * 13) * 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === 'scales') {
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.lineWidth = 1.5;
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 6; col++) {
        ctx.beginPath();
        ctx.arc((-20 + col * 9 + (row % 2) * 4.5) * long, (-10 + row * 10) * tall, 5.4, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
      }
    }
  } else if (species.pattern === 'glow') {
    ctx.fillStyle = 'rgba(255,246,200,0.9)';
    for (let i = 0; i < 7; i++) {
      const px = (-22 + i * 8.5) * long;
      const pulse = 0.65 + 0.35 * Math.sin(time * 4 + i * 1.3);
      ctx.beginPath();
      ctx.arc(px, 6 * tall, 2.7 * pulse + 1, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Gill curve and sheen.
  ctx.strokeStyle = 'rgba(15,35,55,0.4)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(15 * long, 0, 13 * tall, -1.15, 1.15);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.34)';
  ctx.beginPath();
  ctx.ellipse(2 * long, -11 * tall, 20 * long, 5 * tall, -0.12, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Dorsal and pectoral fins.
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-8 * long, -16 * tall);
  ctx.quadraticCurveTo(2 * long, -30 * tall, 14 * long, -15 * tall);
  ctx.quadraticCurveTo(2 * long, -19 * tall, -8 * long, -16 * tall);
  ctx.closePath();
  ctx.fill();
  ctx.save();
  ctx.translate(10 * long, 8 * tall);
  ctx.rotate(0.7 + wiggle * 0.35);
  ctx.globalAlpha *= 0.88;
  ctx.beginPath();
  ctx.ellipse(0, 5.5, 4.4, 8.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (species.whiskers) {
    ctx.strokeStyle = species.belly;
    ctx.lineWidth = 1.8;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(30 * long, s * 4);
      ctx.quadraticCurveTo(44 * long, s * 9 + wiggle * 2, 52 * long, s * 15);
      ctx.stroke();
    }
  }
  if (species.lantern) {
    ctx.strokeStyle = species.belly;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(18 * long, -14 * tall);
    ctx.quadraticCurveTo(30 * long, -34, 42 * long, -26 + wiggle * 3);
    ctx.stroke();
    const lamp = ctx.createRadialGradient(43 * long, -25 + wiggle * 3, 1, 43 * long, -25 + wiggle * 3, 20);
    lamp.addColorStop(0, 'rgba(255,240,180,0.95)');
    lamp.addColorStop(1, 'rgba(255,220,130,0)');
    ctx.fillStyle = lamp;
    ctx.fillRect(43 * long - 21, -46 + wiggle * 3, 42, 42);
    ctx.fillStyle = '#fff2c0';
    ctx.beginPath();
    ctx.arc(43 * long, -25 + wiggle * 3, 4.6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Eye and mouth.
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(21 * long, -5 * tall, 4.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#14202e';
  ctx.beginPath();
  ctx.arc(22.4 * long, -5 * tall, 2.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(23.4 * long, -6.4 * tall, 1.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(15,35,55,0.65)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(29 * long, 3.5 * tall, 4.4, 0.3, 2.2);
  ctx.stroke();
  ctx.restore();
}

export function drawReeds(ctx, time, pal) {
  // Foreground reed beds framing the shot, left and right.
  for (const [baseX, count, flip] of [[-8, 15, 1], [W + 8, 13, -1], [548, 6, 1]]) {
    for (let i = 0; i < count; i++) {
      const x = baseX + flip * (seeded(i * 31 + baseX) * 92);
      const hgt = 120 + seeded(i * 37 + baseX) * 150;
      const sway = Math.sin(time * 1.15 + i * 1.6 + baseX) * 8;
      ctx.strokeStyle = i % 3 === 0 ? 'rgba(44,110,74,0.92)' : 'rgba(30,88,66,0.92)';
      ctx.lineWidth = 4.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x, H + 6);
      ctx.quadraticCurveTo(x + sway * 0.35, H - hgt * 0.55, x + sway, H - hgt);
      ctx.stroke();
      if (i % 4 === 1) {
        ctx.fillStyle = '#6b4a2c';
        ctx.save();
        ctx.translate(x + sway, H - hgt - 12);
        ctx.rotate(sway * 0.012);
        roundRect(ctx, -4.5, -17, 9, 34, 4.5);
        ctx.fill();
        ctx.restore();
      }
    }
  }
  // Lily pads with one pink bloom.
  for (const [lx, ly, lr] of [[612, 330, 30], [668, 342, 21], [1058, 326, 26], [1122, 340, 18]]) {
    ctx.fillStyle = 'rgba(46,128,84,0.92)';
    ctx.beginPath();
    ctx.ellipse(lx, ly + Math.sin(time * 1.5 + lx) * 1.6, lr, lr * 0.3, 0, 0.25, Math.PI * 2 - 0.25);
    ctx.lineTo(lx, ly);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(20,70,46,0.6)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(lx, ly);
    ctx.lineTo(lx - lr * 0.7, ly - lr * 0.16);
    ctx.moveTo(lx, ly);
    ctx.lineTo(lx + lr * 0.55, ly - lr * 0.22);
    ctx.stroke();
  }
  ctx.fillStyle = '#f2a8c8';
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + time * 0.15;
    ctx.beginPath();
    ctx.ellipse(612 + Math.cos(a) * 7, 322 + Math.sin(a) * 3.4, 7.5, 4.2, a, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffd75e';
  ctx.beginPath();
  ctx.arc(612, 322, 4.4, 0, Math.PI * 2);
  ctx.fill();
  void pal;
}

export function drawWeatherFx(ctx, weatherId, time, pal) {
  if (weatherId === 'rain') {
    ctx.strokeStyle = 'rgba(190,225,255,0.5)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < 130; i++) {
      const rx = ((seeded(i * 101) * (W + 200) + time * 190) % (W + 200)) - 100;
      const ry = (seeded(i * 103) * H + time * 640) % H;
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 5, ry + 17);
    }
    ctx.stroke();
    ctx.strokeStyle = 'rgba(210,240,255,0.45)';
    for (let i = 0; i < 26; i++) {
      const phase = (time * 0.9 + seeded(i * 107)) % 1;
      const rx = seeded(i * 109) * W;
      ctx.beginPath();
      ctx.ellipse(rx, SURFACE_Y + 8 + seeded(i * 113) * 90, 5 + phase * 17, (5 + phase * 17) * 0.3, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (weatherId === 'fog') {
    for (let i = 0; i < 7; i++) {
      const fy = 210 + i * 34;
      const fx = ((seeded(i * 127) * W + time * (9 + i * 2.4)) % (W + 520)) - 260;
      const fog = ctx.createRadialGradient(fx, fy, 8, fx, fy, 300);
      fog.addColorStop(0, 'rgba(235,244,250,0.34)');
      fog.addColorStop(1, 'rgba(235,244,250,0)');
      ctx.fillStyle = fog;
      ctx.fillRect(fx - 310, fy - 62, 620, 124);
    }
  } else if (weatherId === 'wind') {
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    for (let i = 0; i < 9; i++) {
      const wx = ((seeded(i * 131) * (W + 420) + time * (210 + i * 18)) % (W + 420)) - 210;
      const wy = 92 + seeded(i * 137) * 260;
      ctx.beginPath();
      ctx.moveTo(wx, wy);
      ctx.quadraticCurveTo(wx + 52, wy - 11, wx + 108, wy + Math.sin(time * 3 + i) * 5);
      ctx.stroke();
    }
    // Wind-blown petals.
    for (let i = 0; i < 22; i++) {
      const px = ((seeded(i * 139) * (W + 160) + time * 150) % (W + 160)) - 80;
      const py = 150 + seeded(i * 149) * 330 + Math.sin(time * 2.4 + i * 2.2) * 17;
      ctx.fillStyle = 'rgba(248,196,216,0.85)';
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(time * 2 + i);
      ctx.beginPath();
      ctx.ellipse(0, 0, 5.4, 3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  // Fireflies gather at dusk whatever the weather.
  if (pal.dark > 0.3) {
    for (let i = 0; i < 26; i++) {
      const fx = 60 + seeded(i * 151) * 620 + Math.sin(time * 0.7 + i * 2.4) * 26;
      const fy = 300 + seeded(i * 157) * 190 + Math.cos(time * 0.9 + i * 1.8) * 15;
      const tw = 0.35 + 0.65 * Math.abs(Math.sin(time * 1.9 + i * 2.9));
      const glow = ctx.createRadialGradient(fx, fy, 0.5, fx, fy, 13);
      glow.addColorStop(0, `rgba(255,240,160,${0.9 * tw * pal.dark})`);
      glow.addColorStop(1, 'rgba(255,240,160,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(fx - 14, fy - 14, 28, 28);
    }
  }
}
