// Lanterntide: one pier, one glowing tide.
// Charge a cast, read the bobber, hook the bite, then reel against a tension
// meter while the fish surges. Sell the creel, upgrade rod, line, lure and
// creel, and see what each dawn-to-dusk day on the pier was worth.

import {
  SPECIES, RARITY, SPOTS, WEATHERS, ROD_TIERS, LINE_TIERS, LURE_TIERS, CREEL_TIERS,
  DAY_SECONDS, DAY_START_HOUR, DAY_END_HOUR, GOAL_BASE,
  speciesById, rollSpecies, rollCatch,
} from './data.js';
import {
  W, H, SURFACE_Y, DECK_Y, paletteAt, roundRect, glassPanel, drawText, seeded,
  drawSky, drawHills, drawWater, drawPier, drawAngler, drawFish, drawReeds, drawWeatherFx,
} from './art.js';
import { PierAudio } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const audio = new PierAudio();
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');
const SEED = Number(params.get('seed') || 20261213);

function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rng = mulberry32(SEED);
const rand = (lo, hi) => lo + rng() * (hi - lo);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, t) => a + (b - a) * t;

const state = {
  mode: 'title',
  help: false,
  paused: false,
  time: 0,
  day: 1,
  dayT: 0.06,
  weather: WEATHERS[0],
  coins: 40,
  creel: [],
  todayLog: [],
  todayCaught: 0,
  todaySold: 0,
  todayEarned: 0,
  totalCaught: 0,
  records: {},
  gear: { rod: 0, line: 0, lure: 0, creel: 0 },
  spot: 1,
  depthOffset: 0,
  power: 0,
  powerDir: 1,
  cast: null,
  bobber: null,
  bite: null,
  fight: null,
  caughtCard: null,
  daySummary: null,
  message: '',
  messageTimer: 0,
  holding: false,
  shopIndex: 0,
  ambient: [],
  particles: [],
  ripples: [],
  floaters: [],
  buttons: [],
  pendingDayEnd: false,
  reelTickTimer: 0,
  splashTimer: 0,
  muted: false,
};

const rod = () => ROD_TIERS[state.gear.rod];
const lineGear = () => LINE_TIERS[state.gear.line];
const lure = () => LURE_TIERS[state.gear.lure];
const creelGear = () => CREEL_TIERS[state.gear.creel];
const creelWorth = () => state.creel.reduce((sum, c) => sum + c.value, 0);
const dayGoal = () => GOAL_BASE + (state.day - 1) * 160;
const anglerX = () => SPOTS[state.spot].x;
const clockText = () => {
  const hourFloat = DAY_START_HOUR + state.dayT * (DAY_END_HOUR - DAY_START_HOUR);
  const hh = Math.floor(hourFloat);
  const mm = Math.floor((hourFloat - hh) * 60);
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
};
const phaseName = () => state.dayT < 0.14 ? 'Dawn' : state.dayT < 0.42 ? 'Morning' : state.dayT < 0.68 ? 'Afternoon' : state.dayT < 0.88 ? 'Golden hour' : 'Lantern dusk';

function say(text, seconds = 3.2) {
  state.message = text;
  state.messageTimer = seconds;
  statusEl.textContent = text;
}

function saveGame() {
  if (SHOT) return;
  try {
    localStorage.setItem('lanterntide-save-v1', JSON.stringify({
      coins: state.coins, gear: state.gear, day: state.day,
      totalCaught: state.totalCaught, records: state.records,
    }));
  } catch { /* private mode: the pier forgets, the fishing continues */ }
}
function loadGame() {
  if (SHOT) return;
  try {
    const raw = localStorage.getItem('lanterntide-save-v1');
    if (!raw) return;
    const saved = JSON.parse(raw);
    if (typeof saved.coins === 'number') state.coins = saved.coins;
    if (saved.gear) state.gear = { ...state.gear, ...saved.gear };
    if (typeof saved.day === 'number') state.day = saved.day;
    if (typeof saved.totalCaught === 'number') state.totalCaught = saved.totalCaught;
    if (saved.records) state.records = saved.records;
  } catch { /* a corrupt save never sinks the pier */ }
}

function spawnAmbient() {
  state.ambient = [];
  for (let i = 0; i < 15; i++) {
    const pool = SPECIES.filter((s) => s.rarity === 'common' || s.rarity === 'uncommon');
    const species = pool[Math.floor(rng() * pool.length)];
    const dir = rng() < 0.5 ? 1 : -1;
    state.ambient.push({
      species,
      x: rand(520, 1240),
      y: SURFACE_Y + 55 + species.depth * 300 + rand(-24, 24),
      dir,
      speed: rand(14, 38),
      size: rand(0.5, 0.95),
      phase: rand(0, Math.PI * 2),
    });
  }
}

function splash(x, y, count, power = 1) {
  for (let i = 0; i < count; i++) {
    state.particles.push({
      x: x + rand(-8, 8), y,
      vx: rand(-95, 95) * power, vy: rand(-230, -70) * power,
      life: rand(0.35, 0.8), maxLife: 0.8,
      size: rand(1.6, 4.2), color: 'rgba(215,245,255,',
      gravity: 620,
    });
  }
  state.ripples.push({ x, y: SURFACE_Y + 4, r: 6, maxR: 46 * power + 22, life: 1 });
}
function sparkles(x, y, count, color = 'rgba(255,215,110,') {
  for (let i = 0; i < count; i++) {
    const a = rng() * Math.PI * 2;
    const v = rand(24, 130);
    state.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 46,
      life: rand(0.5, 1.15), maxLife: 1.15,
      size: rand(1.8, 4.6), color, gravity: -34,
    });
  }
}
function floater(x, y, text, color = '#ffe9a8', size = 24) {
  state.floaters.push({ x, y, text, color, size, life: 1.7 });
}

// ---------- the fishing loop ----------

function startDay(keepCreel = true) {
  state.dayT = 0.03;
  state.weather = WEATHERS[Math.floor(rng() * WEATHERS.length)];
  state.todayLog = [];
  state.todayCaught = 0;
  state.todaySold = 0;
  state.todayEarned = 0;
  state.pendingDayEnd = false;
  if (!keepCreel) state.creel = [];
  state.mode = 'idle';
  state.cast = null;
  state.bobber = null;
  state.bite = null;
  state.fight = null;
  spawnAmbient();
  say(`Day ${state.day} — ${state.weather.name}. ${state.weather.note}. Goal: ${dayGoal()} coins.`, 4.6);
}

function beginCharge() {
  if (state.mode !== 'idle') return;
  state.mode = 'charging';
  state.power = 0;
  state.powerDir = 1;
}

function releaseCast() {
  if (state.mode !== 'charging') return;
  const targetX = clamp(585 + state.power * 545 * rod().cast, 590, 1195);
  state.cast = {
    t: 0, dur: 0.82,
    fromX: anglerX() + 205, fromY: DECK_Y - 168,
    toX: targetX, toY: SURFACE_Y + 3,
    power: state.power,
  };
  state.mode = 'flying';
  audio.cast();
}

function landCast() {
  const spot = SPOTS[state.spot];
  const lureDepth = clamp(spot.depth + state.depthOffset, 0.08, 1);
  const lureY = SURFACE_Y + 62 + lureDepth * 268;
  state.bobber = { x: state.cast.toX, y: SURFACE_Y + 3, lureY, lureDepth, power: state.cast.power };
  state.cast = null;
  splash(state.bobber.x, SURFACE_Y + 2, 26, 0.85);
  audio.plop();

  const duskBoost = state.dayT > 0.8 ? 1.45 : state.dayT < 0.14 ? 1.25 : 1;
  const rareBoost = lure().rare * state.weather.rare * duskBoost;
  const species = rollSpecies(rng, state.spot, rareBoost, lureDepth);
  const wait = rand(2.4, 5.6) / (state.weather.bite * lure().bite);
  state.bite = {
    species,
    timer: wait,
    totalWait: wait,
    nibbled: false,
    window: 0,
    fishX: state.bobber.x + rand(210, 330),
    fishY: lureY + rand(-16, 44),
  };
  state.mode = 'waiting';
  say(`Cast into ${spot.name}. Watch the bobber…`, 2.4);
}

function scareFish(reason) {
  if (state.bite) splash(state.bite.fishX, SURFACE_Y + 2, 14, 0.7);
  state.bite = null;
  state.bobber = null;
  state.mode = 'idle';
  audio.escape();
  say(reason, 2.8);
}

function hookFish() {
  const species = state.bite.species;
  const caught = rollCatch(rng, species);
  const startDist = 7 + state.bobber.power * 15;
  state.fight = {
    species,
    caught,
    dist: startDist,
    startDist,
    maxDist: startDist + 7.5,
    tension: 18,
    phase: 'calm',
    phaseTimer: rand(1.5, 2.6),
    x: state.bobber.x,
    y: state.bobber.lureY,
    leapTimer: rand(1.2, 2.4),
  };
  state.bite = null;
  state.mode = 'fighting';
  splash(state.fight.x, SURFACE_Y + 2, 34, 1.15);
  audio.hook();
  audio.splash(true);
  const sizeWord = species.fight > 1.6 ? 'Something enormous' : species.fight > 1.05 ? 'Something strong' : species.fight > 0.65 ? 'A lively one' : 'A small one';
  say(`${sizeWord} is on! Hold to reel, ease off when it surges.`, 3.4);
}

function landFish() {
  const { species, caught } = state.fight;
  state.fight = null;
  state.bobber = null;
  state.todayCaught += 1;
  state.totalCaught += 1;
  const prevRecord = state.records[species.id] || 0;
  const isRecord = caught.weight > prevRecord;
  if (isRecord) state.records[species.id] = caught.weight;
  const kept = state.creel.length < creelGear().capacity;
  const entry = { ...caught, kept, day: state.day };
  if (kept) state.creel.push(entry);
  state.todayLog.push(entry);
  state.caughtCard = { species, caught, kept, isRecord, timer: 0 };
  state.mode = 'caught';
  sparkles(anglerX() + 90, DECK_Y - 120, species.rarity === 'legendary' || species.rarity === 'epic' ? 70 : 34);
  splash(anglerX() + 120, SURFACE_Y + 40, 30, 1);
  audio.catchFanfare(species.rarity === 'rare' || species.rarity === 'epic' || species.rarity === 'legendary');
  say(`Caught ${species.name} — ${caught.weight.toFixed(2)} kg, worth ${caught.value} coins. Catch #${state.todayCaught} today.`, 4);
  saveGame();
}

function loseFish(reason, snapped) {
  const f = state.fight;
  if (f) splash(f.x, SURFACE_Y + 2, snapped ? 20 : 30, 1);
  state.fight = null;
  state.bobber = null;
  state.mode = 'idle';
  if (snapped) audio.snap(); else audio.escape();
  say(reason, 3.4);
  if (state.pendingDayEnd) endDay();
}

function endDay() {
  const worth = creelWorth();
  const dayValue = state.todayEarned + worth;
  const goalMet = dayValue >= dayGoal();
  const bonus = goalMet ? 40 + state.day * 15 : 0;
  state.coins += bonus;
  const best = state.todayLog.reduce((acc, c) => (!acc || c.value > acc.value ? c : acc), null);
  state.daySummary = {
    day: state.day, caught: state.todayCaught, sold: state.todaySold,
    earned: state.todayEarned, creelWorth: worth, dayValue,
    goal: dayGoal(), goalMet, bonus, best,
  };
  state.mode = 'dayend';
  state.pendingDayEnd = false;
  audio.dayBell();
  saveGame();
}

// ---------- shop ----------

const SHOP_ROWS = [
  { key: 'sell',   label: 'Sell the whole creel', tiers: null },
  { key: 'rod',    label: 'Rod',    tiers: ROD_TIERS },
  { key: 'line',   label: 'Line',   tiers: LINE_TIERS },
  { key: 'lure',   label: 'Lure',   tiers: LURE_TIERS },
  { key: 'creel',  label: 'Creel',  tiers: CREEL_TIERS },
];

function shopAction(rowKey) {
  if (rowKey === 'sell') {
    if (state.creel.length === 0) { audio.denied(); say('The creel is empty — nothing to sell yet.', 2.4); return; }
    const worth = creelWorth();
    const count = state.creel.length;
    state.coins += worth;
    state.todayEarned += worth;
    state.todaySold += count;
    state.creel = [];
    audio.coin();
    floater(880, 210, `+${worth} coins`, '#ffd75e', 30);
    sparkles(880, 240, 36);
    say(`Sold ${count} fish for ${worth} coins. The day has earned ${state.todayEarned} so far.`, 3.4);
    saveGame();
    return;
  }
  const tiers = SHOP_ROWS.find((r) => r.key === rowKey).tiers;
  const current = state.gear[rowKey];
  if (current >= tiers.length - 1) { audio.denied(); say('Already the finest the pier shop stocks.', 2.4); return; }
  const next = tiers[current + 1];
  if (state.coins < next.cost) {
    audio.denied();
    say(`${next.name} costs ${next.cost} coins — you have ${state.coins}. Sell fish or catch more.`, 3);
    return;
  }
  state.coins -= next.cost;
  state.gear[rowKey] = current + 1;
  audio.buy();
  sparkles(880, 300, 30, 'rgba(140,230,255,');
  say(`Bought the ${next.name}. The pier approves.`, 3);
  saveGame();
}

// ---------- update ----------

function updateAmbient(dt) {
  for (const fish of state.ambient) {
    fish.x += fish.dir * fish.speed * dt;
    fish.y += Math.sin(state.time * 1.3 + fish.phase) * 7 * dt;
    if (fish.x > 1330) { fish.x = 1330; fish.dir = -1; }
    if (fish.x < 480) { fish.x = 480; fish.dir = 1; }
  }
}

function updateFx(dt) {
  for (const p of state.particles) {
    p.life -= dt;
    p.vy += p.gravity * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
  for (const r of state.ripples) {
    r.life -= dt * 0.85;
    r.r += (r.maxR - r.r) * dt * 2.6;
  }
  state.ripples = state.ripples.filter((r) => r.life > 0);
  for (const f of state.floaters) {
    f.life -= dt;
    f.y -= 42 * dt;
  }
  state.floaters = state.floaters.filter((f) => f.life > 0);
  if (state.messageTimer > 0) state.messageTimer -= dt;
}

function updateFight(dt) {
  const f = state.fight;
  const s = f.species;
  f.phaseTimer -= dt;
  if (f.phaseTimer <= 0) {
    if (f.phase === 'calm') { f.phase = 'telegraph'; f.phaseTimer = 0.55; }
    else if (f.phase === 'telegraph') {
      f.phase = 'surge';
      f.phaseTimer = rand(1.05, 1.75) * (0.75 + s.speed * 0.3);
      splash(f.x, SURFACE_Y + 2, 18, 0.9);
      audio.splash(false);
    } else { f.phase = 'calm'; f.phaseTimer = rand(1.5, 2.9) / s.speed; }
  }
  const surging = f.phase === 'surge';
  if (state.holding) {
    const reelRate = rod().reel * (3.4 - Math.min(1.4, s.fight * 0.5)) * (surging ? 0.32 : 1);
    f.dist -= reelRate * dt;
    f.tension += (12 + s.fight * 11 + (surging ? 32 : 0)) * rod().tension / lineGear().strength * dt;
    state.reelTickTimer -= dt;
    if (state.reelTickTimer <= 0) {
      audio.reelTick(f.tension);
      state.reelTickTimer = clamp(0.16 - f.tension * 0.0011, 0.045, 0.16);
    }
  } else {
    f.tension -= 46 * dt;
    f.dist += (surging ? s.fight * 1.15 : s.fight * 0.22) * dt;
  }
  f.tension = clamp(f.tension, 0, 112);
  f.dist = Math.max(0, f.dist);

  const frac = clamp(f.dist / f.startDist, 0, 1.25);
  f.x = lerp(anglerX() + 150, state.bobber.x, clamp(frac, 0, 1)) + Math.sin(state.time * 2.2) * 9;
  const targetY = surging
    ? SURFACE_Y + 46 + Math.sin(state.time * 5) * 16
    : state.bobber.lureY + Math.sin(state.time * 2.6) * 15;
  f.y = lerp(f.y, targetY, Math.min(1, dt * 2.4));

  state.splashTimer -= dt;
  if (f.y < SURFACE_Y + 78 && state.splashTimer <= 0) {
    splash(f.x, SURFACE_Y + 2, surging ? 16 : 8, surging ? 1.05 : 0.7);
    state.splashTimer = surging ? 0.32 : 0.7;
  }
  if (f.tension >= 100) {
    loseFish(`SNAP! The ${s.name} broke your ${lineGear().name}. Ease off during surges — or buy stronger line.`, true);
    return;
  }
  if (f.dist >= f.maxDist) {
    loseFish(`The ${s.name} ran to the deep and slipped the hook. Reel during the calm.`, false);
    return;
  }
  if (f.dist <= 0.05) landFish();
}

function update(dt) {
  if (state.paused || state.help) return;
  state.time += dt;
  updateAmbient(dt);
  updateFx(dt);

  const fishingModes = ['idle', 'charging', 'flying', 'waiting', 'bite', 'fighting'];
  if (fishingModes.includes(state.mode)) {
    state.dayT += dt / DAY_SECONDS;
    if (state.dayT >= 1) {
      state.dayT = 1;
      state.pendingDayEnd = true;
      if (state.mode === 'idle') { endDay(); return; }
    }
  }

  if (state.mode === 'charging') {
    state.power += state.powerDir * dt * 0.95;
    if (state.power >= 1) { state.power = 1; state.powerDir = -1; }
    if (state.power <= 0) { state.power = 0; state.powerDir = 1; }
  } else if (state.mode === 'flying') {
    state.cast.t += dt / state.cast.dur;
    if (state.cast.t >= 1) landCast();
  } else if (state.mode === 'waiting') {
    const b = state.bite;
    b.timer -= dt;
    const approach = 1 - clamp(b.timer / b.totalWait, 0, 1);
    b.fishX = lerp(b.fishX, state.bobber.x + 44, Math.min(1, dt * (0.35 + approach * 1.5)));
    b.fishY = lerp(b.fishY, state.bobber.lureY + Math.sin(state.time * 3.1) * 8, Math.min(1, dt * 2));
    if (!b.nibbled && b.timer < b.totalWait * 0.42) {
      b.nibbled = true;
      state.ripples.push({ x: state.bobber.x, y: SURFACE_Y + 4, r: 4, maxR: 30, life: 0.9 });
      audio.nibble();
      say('A nibble… wait for the real bite.', 1.8);
    }
    if (b.timer <= 0) {
      state.mode = 'bite';
      b.window = 0.92;
      splash(state.bobber.x, SURFACE_Y + 2, 16, 0.8);
      audio.bite();
      say('BITE! Press SPACE or click to hook it!', 1.4);
    }
  } else if (state.mode === 'bite') {
    state.bite.window -= dt;
    state.bite.fishX = state.bobber.x + 30 + Math.sin(state.time * 14) * 7;
    if (state.bite.window <= 0) scareFish('Too slow — it felt the hook and vanished into the reeds.');
  } else if (state.mode === 'fighting') {
    updateFight(dt);
  } else if (state.mode === 'caught') {
    state.caughtCard.timer += dt;
  }
}

// ---------- drawing: HUD and panels ----------

function addButton(x, y, w, h, action, label) {
  state.buttons.push({ x, y, w, h, action, label });
}
function drawButton(x, y, w, h, label, action, opts = {}) {
  const hover = state.mouse && state.mouse.x >= x && state.mouse.x <= x + w && state.mouse.y >= y && state.mouse.y <= y + h;
  roundRect(ctx, x, y, w, h, 12);
  ctx.fillStyle = opts.primary ? (hover ? '#ffb84a' : '#f29a2e') : hover ? 'rgba(70,130,170,0.9)' : 'rgba(24,58,86,0.9)';
  ctx.fill();
  ctx.strokeStyle = opts.primary ? '#ffe3ae' : 'rgba(160,220,255,0.5)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  drawText(ctx, label, x + w / 2, y + h / 2 + 1, opts.size || 18, opts.primary ? '#3a2408' : '#eaf6ff', 'center', 800);
  addButton(x, y, w, h, action, label);
}

function meterBar(x, y, w, h, frac, color, back = 'rgba(255,255,255,0.16)') {
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = back;
  ctx.fill();
  if (frac > 0) {
    roundRect(ctx, x, y, Math.max(h, w * clamp(frac, 0, 1)), h, h / 2);
    ctx.fillStyle = color;
    ctx.fill();
  }
}

function drawHud() {
  // Left: day, clock, weather.
  glassPanel(ctx, 16, 14, 308, 74);
  drawText(ctx, `☀ Day ${state.day} · ${clockText()}`, 34, 38, 23, '#ffffff');
  drawText(ctx, `${phaseName()} · ${state.weather.icon} ${state.weather.name}`, 34, 66, 16.5, '#bfe3f5', 'left', 600);
  // Day progress sun track.
  meterBar(34, 80, 272, 5, state.dayT, '#ffd75e');

  // Centre: coins, creel, catch count.
  glassPanel(ctx, 392, 14, 496, 74);
  drawText(ctx, `● ${state.coins} coins`, 416, 38, 23, '#ffd75e');
  drawText(ctx, `🧺 Creel ${state.creel.length}/${creelGear().capacity} · ${creelWorth()}c`, 592, 38, 20, '#eaf6ff');
  drawText(ctx, `🎣 Caught today: ${state.todayCaught}`, 416, 66, 17, '#bfe3f5', 'left', 650);
  const goalFrac = clamp((state.todayEarned + creelWorth()) / dayGoal(), 0, 1);
  drawText(ctx, `Day goal ${state.todayEarned + creelWorth()}/${dayGoal()}c`, 592, 66, 16.5, goalFrac >= 1 ? '#7fe0a8' : '#bfe3f5', 'left', 650);
  meterBar(748, 61, 116, 9, goalFrac, goalFrac >= 1 ? '#7fe0a8' : '#5ec8ff');

  // Right: spot and gear.
  glassPanel(ctx, 956, 14, 308, 74);
  drawText(ctx, `⚓ ${SPOTS[state.spot].name}`, 974, 38, 20, '#ffffff');
  drawText(ctx, `${rod().name} · ${lure().name}`, 974, 66, 15, '#bfe3f5', 'left', 600);

  if (state.messageTimer > 0 && state.message) {
    const alpha = clamp(state.messageTimer / 0.5, 0, 1);
    ctx.save();
    ctx.globalAlpha = alpha;
    const width = Math.min(880, 60 + state.message.length * 9.4);
    glassPanel(ctx, W / 2 - width / 2, 98, width, 42, 0.78);
    drawText(ctx, state.message, W / 2, 120, 18.5, '#fff6dd', 'center', 700);
    ctx.restore();
  }

  // Contextual controls along the bottom.
  const hints = {
    title: 'Click or press Enter to start fishing',
    idle: 'Hold SPACE / mouse to charge a cast · A/D change spot · W/S lure depth · B shop · L log · H help',
    charging: 'Release to cast — the ring shows where the lure will land',
    flying: '…',
    waiting: 'Wait for the bite… (SPACE reels in early and scares it)',
    bite: 'BITE! SPACE or click NOW to hook!',
    fighting: 'HOLD to reel · RELEASE when it surges · red tension snaps the line',
    caught: 'SPACE or click to keep fishing · B shop · L log',
    shop: 'Click a row or use ↑↓ + Enter · S sells the creel · Esc back to the pier',
    log: 'Esc or L to return to the pier',
    dayend: 'The lanterns are lit. Click for tomorrow.',
  };
  ctx.fillStyle = 'rgba(5,20,36,0.62)';
  ctx.fillRect(0, H - 34, W, 34);
  drawText(ctx, hints[state.mode] || '', W / 2, H - 16, 16.5, '#d8f0ff', 'center', 650);
}

function drawPowerMeter() {
  if (state.mode !== 'charging') return;
  const x = anglerX() + 66, y = DECK_Y - 208, w = 230, h = 20;
  glassPanel(ctx, x - 14, y - 34, w + 28, 76, 0.8);
  drawText(ctx, 'CAST POWER', x + w / 2, y - 16, 15, '#bfe3f5', 'center', 800);
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#5ec8ff');
  grad.addColorStop(0.65, '#7fe0a8');
  grad.addColorStop(0.88, '#ffd75e');
  grad.addColorStop(1, '#ff7a5e');
  meterBar(x, y, w, h, state.power, grad);
  const targetX = clamp(585 + state.power * 545 * rod().cast, 590, 1195);
  ctx.strokeStyle = 'rgba(255,240,190,0.95)';
  ctx.lineWidth = 2.6;
  ctx.setLineDash([7, 6]);
  ctx.beginPath();
  ctx.ellipse(targetX, SURFACE_Y + 5, 44, 11, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  drawText(ctx, '▼', targetX, SURFACE_Y - 22 + Math.sin(state.time * 5) * 4, 20, '#fff0be', 'center', 900);
}

function drawFightHud() {
  if (state.mode !== 'fighting') return;
  const f = state.fight;
  const x = 742, y = 150, w = 478;
  glassPanel(ctx, x, y, w, 118, 0.86);
  const label = f.species.rarity === 'legendary' ? '✦ A LEGEND IS ON THE LINE ✦'
    : f.phase === 'surge' ? '⚠ IT SURGES — EASE OFF!'
    : f.phase === 'telegraph' ? 'It gathers itself…' : 'Reel it in — steady…';
  drawText(ctx, label, x + 22, y + 26, 21, f.phase === 'surge' ? '#ff9a7a' : '#fff6dd');
  drawText(ctx, `${f.dist.toFixed(1)} m away`, x + w - 22, y + 26, 19, '#bfe3f5', 'right', 750);
  drawText(ctx, 'LINE TENSION', x + 22, y + 56, 14.5, '#9fcbe8', 'left', 800);
  // Zoned tension bar.
  const bx = x + 22, by = y + 68, bw = w - 44, bh = 20;
  roundRect(ctx, bx, by, bw, bh, 10);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fill();
  const zones = [[0, 0.55, '#43d68a'], [0.55, 0.78, '#ffd75e'], [0.78, 1, '#ff6a4a']];
  for (const [a, b, color] of zones) {
    ctx.save();
    roundRect(ctx, bx, by, bw, bh, 10);
    ctx.clip();
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.34;
    ctx.fillRect(bx + bw * a, by, bw * (b - a), bh);
    ctx.restore();
  }
  const frac = clamp(f.tension / 100, 0, 1);
  const shake = f.tension > 76 ? Math.sin(state.time * 46) * 2.4 : 0;
  roundRect(ctx, bx + shake, by, Math.max(bh, bw * frac), bh, 10);
  ctx.fillStyle = f.tension > 78 ? '#ff5a3c' : f.tension > 55 ? '#ffcf4a' : '#3fd68a';
  ctx.fill();
  drawText(ctx, `${Math.round(f.tension)}%`, bx + bw / 2, by + bh / 2 + 1, 16, '#10222e', 'center', 900);
  drawText(ctx, 'distance to the pier', x + 22, y + 104, 13.5, '#9fcbe8', 'left', 650);
  meterBar(x + 168, y + 99, w - 190, 9, 1 - clamp(f.dist / f.maxDist, 0, 1), '#5ec8ff');
}

function drawBitePrompt() {
  if (state.mode === 'bite') {
    const b = state.bobber;
    const pulse = 1 + Math.sin(state.time * 16) * 0.14;
    ctx.save();
    ctx.translate(b.x, SURFACE_Y - 58);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = '#ffcf4a';
    ctx.beginPath();
    ctx.arc(0, 0, 27, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff6dd';
    ctx.lineWidth = 3.4;
    ctx.stroke();
    drawText(ctx, '!', 0, 2, 38, '#7a3c08', 'center', 900);
    ctx.restore();
    const frac = clamp(state.bite.window / 0.92, 0, 1);
    ctx.strokeStyle = '#ff7a5e';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(b.x, SURFACE_Y - 58, 36, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
    ctx.stroke();
    drawText(ctx, 'HOOK IT!', b.x, SURFACE_Y - 112, 27, '#ffe9a8', 'center', 900);
  } else if (state.mode === 'waiting' && state.bite && state.bite.nibbled) {
    drawText(ctx, '· · ·', state.bobber.x, SURFACE_Y - 44, 26, 'rgba(255,246,221,0.9)', 'center', 900);
  }
}

function fishSizeFor(species, caught) {
  const base = species.rarity === 'legendary' ? 2.15 : species.rarity === 'epic' ? 1.65 : species.rarity === 'rare' ? 1.35 : 1.05;
  return base * (0.82 + clamp(caught.weight / species.weight[1], 0, 1) * 0.45);
}

function drawCaughtCard() {
  if (state.mode !== 'caught') return;
  const { species, caught, kept, isRecord } = state.caughtCard;
  const rarity = RARITY[species.rarity];
  const pop = clamp(state.caughtCard.timer / 0.32, 0, 1);
  const scale = 0.82 + 0.18 * (1 - Math.pow(1 - pop, 3));
  const cx = 838, cy = 392, w = 560, h = 392;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.translate(-cx, -cy);
  glassPanel(ctx, cx - w / 2, cy - h / 2, w, h, 0.9);
  ctx.strokeStyle = rarity.color;
  ctx.lineWidth = 2.6;
  roundRect(ctx, cx - w / 2, cy - h / 2, w, h, 16);
  ctx.stroke();
  drawText(ctx, kept ? `🎣 CATCH #${state.todayCaught} TODAY` : 'CREEL FULL — RELEASED', cx, cy - h / 2 + 34, 19, '#bfe3f5', 'center', 850);
  // Sunburst behind the fish.
  ctx.save();
  ctx.translate(cx, cy - 58);
  ctx.rotate(state.time * 0.14);
  ctx.fillStyle = rarity.glow;
  for (let i = 0; i < 12; i++) {
    ctx.rotate(Math.PI / 6);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(196, -17);
    ctx.lineTo(196, 17);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  drawFish(ctx, species, cx, cy - 58 + Math.sin(state.time * 2.4) * 5, fishSizeFor(species, caught) * 1.55, 1, state.time, { wiggleSpeed: 4.5 });
  drawText(ctx, species.name, cx, cy + 52, 36, '#ffffff', 'center', 900);
  drawText(ctx, `${rarity.label}${caught.trophy ? ' · ★ TROPHY' : ''}${isRecord ? ' · NEW RECORD!' : ''}`, cx, cy + 86, 19, rarity.color, 'center', 850);
  drawText(ctx, `${caught.weight.toFixed(2)} kg · ${caught.length} cm`, cx, cy + 118, 22, '#d8f0ff', 'center', 700);
  drawText(ctx, kept ? `worth ${caught.value} coins · creel ${state.creel.length}/${creelGear().capacity} (${creelWorth()}c)` : `would have sold for ${caught.value} coins — upgrade the creel!`, cx, cy + 148, 19, '#ffd75e', 'center', 800);
  ctx.restore();
  drawButton(cx - 150, cy + h / 2 + 16, 300, 48, 'Keep fishing →', 'continue', { primary: true });
}

function drawLogPanel(x, y, w, h, title) {
  glassPanel(ctx, x, y, w, h, 0.9);
  drawText(ctx, title, x + 24, y + 32, 24, '#ffffff');
  drawText(ctx, `caught ${state.todayCaught} · sold ${state.todaySold} · earned ${state.todayEarned}c`, x + 24, y + 62, 16, '#bfe3f5', 'left', 650);
  const rows = state.todayLog.slice(-9).reverse();
  if (rows.length === 0) {
    drawText(ctx, 'No fish yet today. The lanterns believe in you.', x + 24, y + 108, 17, '#d8f0ff', 'left', 600);
  }
  rows.forEach((entry, i) => {
    const species = speciesById(entry.speciesId);
    const ry = y + 98 + i * 34;
    drawFish(ctx, species, x + 52, ry, 0.52, 1, state.time, { phase: i * 1.7, wiggleSpeed: 3 });
    drawText(ctx, species.name, x + 104, ry, 17.5, RARITY[species.rarity].color, 'left', 750);
    drawText(ctx, `${entry.weight.toFixed(2)} kg`, x + w - 128, ry, 16.5, '#d8f0ff', 'right', 650);
    drawText(ctx, entry.kept ? `${entry.value}c` : 'released', x + w - 24, ry, 16.5, entry.kept ? '#ffd75e' : '#9fcbe8', 'right', 750);
  });
  const footerY = y + h - 30;
  ctx.strokeStyle = 'rgba(160,220,255,0.3)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(x + 24, footerY - 18);
  ctx.lineTo(x + w - 24, footerY - 18);
  ctx.stroke();
  drawText(ctx, `What the day is worth: ${state.todayEarned + creelWorth()} coins`, x + 24, footerY + 4, 19, '#ffe9a8', 'left', 850);
  drawText(ctx, `goal ${dayGoal()}c`, x + w - 24, footerY + 4, 16.5, '#bfe3f5', 'right', 700);
}

function tierDetail(key, tier) {
  if (key === 'rod') return `reel ×${tier.reel} · tension ×${tier.tension}`;
  if (key === 'line') return `strength ×${tier.strength} — snap far less`;
  if (key === 'lure') return `rare fish ×${tier.rare} · bites faster`;
  if (key === 'creel') return `holds ${tier.capacity} fish`;
  return '';
}

function drawShop() {
  if (state.mode !== 'shop') return;
  drawLogPanel(36, 150, 452, 500, `📜 Day ${state.day} catch log`);
  const x = 520, y = 150, w = 724, h = 500;
  glassPanel(ctx, x, y, w, h, 0.92);
  drawText(ctx, '🏮 Lanterntide Pier Shop', x + 28, y + 38, 29, '#ffffff');
  drawText(ctx, `● ${state.coins} coins`, x + w - 28, y + 38, 24, '#ffd75e', 'right', 850);
  drawText(ctx, 'Sell the creel, then gear up for rarer water.', x + 28, y + 70, 17, '#bfe3f5', 'left', 600);

  SHOP_ROWS.forEach((row, i) => {
    const ry = y + 96 + i * 72;
    const selected = state.shopIndex === i;
    roundRect(ctx, x + 22, ry, w - 44, 62, 13);
    ctx.fillStyle = selected ? 'rgba(94,200,255,0.22)' : 'rgba(255,255,255,0.055)';
    ctx.fill();
    ctx.strokeStyle = selected ? '#5ec8ff' : 'rgba(160,220,255,0.22)';
    ctx.lineWidth = selected ? 2.2 : 1.2;
    ctx.stroke();
    if (row.key === 'sell') {
      drawText(ctx, '🧺 Sell the whole creel', x + 46, ry + 22, 21, '#ffffff');
      drawText(ctx, state.creel.length ? `${state.creel.length} fish waiting` : 'empty — go catch something', x + 46, ry + 46, 15.5, '#bfe3f5', 'left', 600);
      drawText(ctx, creelWorth() > 0 ? `+${creelWorth()}c` : '0c', x + w - 46, ry + 31, 24, '#ffd75e', 'right', 900);
    } else {
      const current = row.tiers[state.gear[row.key]];
      const next = row.tiers[state.gear[row.key] + 1];
      drawText(ctx, `${row.label}: ${current.name}`, x + 46, ry + 22, 20, '#ffffff');
      drawText(ctx, next ? `→ ${next.name} · ${tierDetail(row.key, next)}` : 'the finest on the pier', x + 46, ry + 46, 15.5, '#bfe3f5', 'left', 600);
      // Tier pips.
      for (let p = 0; p < row.tiers.length; p++) {
        ctx.fillStyle = p <= state.gear[row.key] ? '#ffd75e' : 'rgba(255,255,255,0.22)';
        ctx.beginPath();
        ctx.arc(x + w - 196 + p * 20, ry + 31, 6.4, 0, Math.PI * 2);
        ctx.fill();
      }
      drawText(ctx, next ? `${next.cost}c` : 'MAX', x + w - 46, ry + 31, 23, next && state.coins >= next.cost ? '#7fe0a8' : '#ff9a7a', 'right', 900);
    }
    addButton(x + 22, ry, w - 44, 62, `shop:${row.key}`, row.label);
  });
  drawButton(x + w - 238, y + h - 58, 210, 44, 'Back to pier →', 'close-shop', { primary: true, size: 17 });
}

function drawDayEnd() {
  if (state.mode !== 'dayend' || !state.daySummary) return;
  const s = state.daySummary;
  const cx = W / 2, cy = 366, w = 640, h = 452;
  glassPanel(ctx, cx - w / 2, cy - h / 2, w, h, 0.92);
  drawText(ctx, `🌙 Day ${s.day} is done`, cx, cy - h / 2 + 46, 38, '#ffffff', 'center', 900);
  drawText(ctx, 'The lanterns take the watch. Here is what the day was worth:', cx, cy - h / 2 + 84, 18, '#bfe3f5', 'center', 600);
  const lines = [
    ['Fish caught', `${s.caught}`],
    ['Fish sold', `${s.sold} for ${s.earned} coins`],
    ['Still in the creel', `${s.creelWorth} coins`],
    ['Day value', `${s.dayValue} / ${s.goal} coins ${s.goalMet ? '· goal met! ✓' : ''}`],
  ];
  if (s.bonus > 0) lines.push(['Pier bonus', `+${s.bonus} coins`]);
  if (s.best) {
    const bestSpecies = speciesById(s.best.speciesId);
    lines.push(['Best catch', `${bestSpecies.name} · ${s.best.weight.toFixed(2)} kg · ${s.best.value}c`]);
  }
  lines.forEach(([label, value], i) => {
    const ly = cy - 96 + i * 44;
    drawText(ctx, label, cx - w / 2 + 52, ly, 20, '#bfe3f5', 'left', 650);
    drawText(ctx, value, cx + w / 2 - 52, ly, 21, '#ffe9a8', 'right', 850);
  });
  drawButton(cx - 170, cy + h / 2 - 74, 340, 54, `Start day ${s.day + 1} →`, 'next-day', { primary: true, size: 21 });
}

function drawTitle() {
  if (state.mode !== 'title') return;
  ctx.fillStyle = 'rgba(6,20,38,0.34)';
  ctx.fillRect(0, 0, W, H);
  const cx = 856;
  drawText(ctx, 'LANTERNTIDE', cx, 178, 76, '#fff6dd', 'center', 900, 'Georgia, serif');
  drawText(ctx, 'one pier · one glowing tide', cx, 226, 25, '#ffd9a0', 'center', 650, 'Georgia, serif');
  glassPanel(ctx, cx - 262, 262, 524, 218, 0.86);
  const how = [
    '🎣  Hold SPACE to charge, release to cast',
    '🫧  Wait for the bobber — hook the BITE fast',
    '🧵  Hold to reel, ease off when it surges',
    '🧺  Sell the creel, upgrade rod · line · lure',
    '🌙  Each day ends at lantern dusk — beat the goal',
  ];
  how.forEach((line, i) => drawText(ctx, line, cx - 228, 300 + i * 38, 19.5, '#eaf6ff', 'left', 650));
  drawButton(cx - 160, 506, 320, 60, state.totalCaught > 0 ? `Fish day ${state.day} →` : 'Start fishing →', 'start', { primary: true, size: 23 });
  if (state.totalCaught > 0) {
    drawText(ctx, `${state.totalCaught} fish landed all-time · ${state.coins} coins`, cx, 592, 17, '#bfe3f5', 'center', 650);
  }
  drawText(ctx, 'A/D spot · W/S depth · B shop · L log · H help · M sound', cx, 626, 16, 'rgba(216,240,255,0.85)', 'center', 600);
}

function drawHelp() {
  if (!state.help && !state.paused) return;
  ctx.fillStyle = 'rgba(4,16,30,0.66)';
  ctx.fillRect(0, 0, W, H);
  const cx = W / 2, cy = H / 2, w = 700, h = 470;
  glassPanel(ctx, cx - w / 2, cy - h / 2, w, h, 0.95);
  drawText(ctx, state.paused && !state.help ? '⏸ Paused' : '🏮 How to fish Lanterntide', cx, cy - h / 2 + 44, 32, '#ffffff', 'center', 900);
  const lines = [
    ['Cast', 'Hold SPACE or mouse, release at the power you want'],
    ['Spot & depth', 'A/D moves along the pier, W/S sets lure depth'],
    ['Hook', 'A nibble teases; on BITE press SPACE within a blink'],
    ['Fight', 'Hold to reel. Release during surges or the line snaps'],
    ['Sell & upgrade', 'B opens the shop: sell fish, buy rod, line, lure, creel'],
    ['Log', 'L shows today’s catch and what the day is worth'],
    ['Day', 'Dawn to lantern dusk; rare fish stir at first/last light'],
    ['Weather', 'Rain, fog and moonlit tides bring bolder, rarer fish'],
  ];
  lines.forEach(([label, text], i) => {
    const ly = cy - 148 + i * 40;
    drawText(ctx, label, cx - w / 2 + 44, ly, 19, '#ffd75e', 'left', 850);
    drawText(ctx, text, cx - w / 2 + 196, ly, 18, '#eaf6ff', 'left', 600);
  });
  drawText(ctx, 'Press H or Esc to return', cx, cy + h / 2 - 36, 17, '#bfe3f5', 'center', 650);
}

// ---------- drawing: the scene ----------

function rodPose() {
  if (state.mode === 'charging') return { angle: -2.05 + state.power * 0.35, bend: 0.12 + state.power * 0.3, pose: 'cast' };
  if (state.mode === 'flying') return { angle: -0.72, bend: 0.2, pose: 'cast' };
  if (state.mode === 'fighting') {
    const f = state.fight;
    return { angle: -0.95 + clamp(f.tension / 100, 0, 1) * 0.42, bend: 0.25 + clamp(f.tension / 100, 0, 1) * 0.95, pose: 'fight' };
  }
  if (state.mode === 'bite') return { angle: -0.82, bend: 0.55, pose: 'fight' };
  if (state.mode === 'waiting') return { angle: -0.66, bend: 0.16 + Math.sin(state.time * 2.1) * 0.03, pose: 'wait' };
  if (state.mode === 'caught') return { angle: -1.25, bend: 0.1, pose: 'proud' };
  return { angle: -0.58 + Math.sin(state.time * 1.1) * 0.05, bend: 0.06, pose: 'idle' };
}

function drawLineAndBobber(tip) {
  ctx.lineCap = 'round';
  const lineTo = (x, y, sag, alpha = 0.85) => {
    ctx.strokeStyle = `rgba(240,250,255,${alpha})`;
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(tip.tipX, tip.tipY);
    ctx.quadraticCurveTo((tip.tipX + x) / 2, (tip.tipY + y) / 2 + sag, x, y);
    ctx.stroke();
  };
  if (state.mode === 'flying' && state.cast) {
    const c = state.cast;
    const t = c.t;
    const x = lerp(c.fromX, c.toX, t);
    const y = lerp(c.fromY, c.toY, t) - Math.sin(t * Math.PI) * 168;
    lineTo(x, y, 26);
    drawBobber(x, y, 0.9);
    drawLure(x, y + 17);
  } else if ((state.mode === 'waiting' || state.mode === 'bite') && state.bobber) {
    const b = state.bobber;
    const dip = state.mode === 'bite' ? 9 : Math.sin(state.time * 2.6) * 2.6 + (state.bite && state.bite.nibbled ? 3.5 : 0);
    lineTo(b.x, b.y + dip, 34);
    // Leader down to the glowing lure.
    ctx.strokeStyle = 'rgba(220,245,255,0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(b.x, b.y + dip + 6);
    ctx.quadraticCurveTo(b.x + Math.sin(state.time * 1.8) * 9, (b.y + b.lureY) / 2, b.x + 6, b.lureY);
    ctx.stroke();
    drawBobber(b.x, b.y + dip, 1);
    drawLure(b.x + 6, b.lureY);
    // Depth marker.
    drawText(ctx, `${(b.lureDepth * 6).toFixed(1)} m`, b.x + 30, b.lureY, 14.5, 'rgba(200,235,255,0.9)', 'left', 700);
  } else if (state.mode === 'fighting' && state.fight) {
    const f = state.fight;
    const mouthX = f.x - fishSizeFor(f.species, f.caught) * 30;
    const vib = clamp(f.tension / 100, 0, 1) * 3.2;
    ctx.strokeStyle = f.tension > 78 ? 'rgba(255,170,140,0.95)' : 'rgba(240,250,255,0.92)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(tip.tipX, tip.tipY);
    ctx.quadraticCurveTo(
      (tip.tipX + mouthX) / 2,
      (tip.tipY + f.y) / 2 + 8 + Math.sin(state.time * 34) * vib,
      mouthX, f.y,
    );
    ctx.stroke();
    drawLure(mouthX, f.y);
  } else if (state.mode === 'idle' || state.mode === 'charging' || state.mode === 'title') {
    const dangleX = tip.tipX + 8 + Math.sin(state.time * 1.6) * 6;
    const dangleY = tip.tipY + 74;
    lineTo(dangleX, dangleY, 4, 0.7);
    drawLure(dangleX, dangleY + 8);
  }
}

function drawBobber(x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#f4f8ff';
  ctx.beginPath();
  ctx.arc(0, 0, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e84a3c';
  ctx.beginPath();
  ctx.arc(0, 0, 10, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd75e';
  ctx.fillRect(-1.8, -19, 3.6, 10);
  ctx.beginPath();
  ctx.arc(0, -20, 3.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawLure(x, y) {
  const glow = ctx.createRadialGradient(x, y, 1, x, y, 24);
  glow.addColorStop(0, 'rgba(255,220,140,0.85)');
  glow.addColorStop(1, 'rgba(255,220,140,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - 25, y - 25, 50, 50);
  ctx.fillStyle = '#ffb84a';
  ctx.beginPath();
  ctx.ellipse(x, y, 8.5, 4.6, 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#e8eef4';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x + 6, y + 7, 5.4, -0.4, Math.PI * 1.25);
  ctx.stroke();
}

function drawScene() {
  const pal = paletteAt(state.dayT);
  const sunX = 150 + state.dayT * 980;
  drawSky(ctx, pal, state.dayT, state.time, state.weather.id);
  drawHills(ctx, pal);
  drawWater(ctx, pal, state.time, state.weather.id, sunX);

  // Ambient fish drift through the lit water.
  for (const fish of state.ambient) {
    drawFish(ctx, fish.species, fish.x, fish.y + Math.sin(state.time * 1.6 + fish.phase) * 5,
      fish.size, fish.dir, state.time, { phase: fish.phase, alpha: 0.88 });
  }
  // The interested fish circling the lure.
  if ((state.mode === 'waiting' || state.mode === 'bite') && state.bite) {
    const b = state.bite;
    const size = fishSizeFor(b.species, { weight: b.species.weight[1] * 0.55 });
    drawFish(ctx, b.species, b.fishX, b.fishY, size, -1, state.time, { wiggleSpeed: state.mode === 'bite' ? 11 : 6 });
  }
  // The fish on the line, thrashing.
  if (state.mode === 'fighting' && state.fight) {
    const f = state.fight;
    drawFish(ctx, f.species, f.x, f.y, fishSizeFor(f.species, f.caught), -1, state.time,
      { wiggleSpeed: f.phase === 'surge' ? 13 : 8, angle: Math.sin(state.time * 3.4) * 0.09 });
  }

  drawPier(ctx, pal, state.time);
  const pose = rodPose();
  const tip = drawAngler(ctx, anglerX(), state.time, pose.angle, pose.bend, pose.pose);
  drawLineAndBobber(tip);
  drawReeds(ctx, state.time, pal);
  drawWeatherFx(ctx, state.weather.id, state.time, pal);

  // Ripples, particles, floaters.
  for (const r of state.ripples) {
    ctx.strokeStyle = `rgba(220,245,255,${0.55 * clamp(r.life, 0, 1)})`;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r, r.r * 0.27, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (const p of state.particles) {
    ctx.fillStyle = `${p.color}${clamp(p.life / p.maxLife, 0, 1) * 0.95})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const f of state.floaters) {
    ctx.save();
    ctx.globalAlpha = clamp(f.life / 0.6, 0, 1);
    drawText(ctx, f.text, f.x, f.y, f.size, f.color, 'center', 900);
    ctx.restore();
  }
}

function draw() {
  state.buttons = [];
  // Fit the 1280x720 stage into the window, letterboxed.
  const scale = Math.min(canvas.width / W, canvas.height / H);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#07182b';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, (canvas.width - W * scale) / 2, (canvas.height - H * scale) / 2);
  state.viewScale = scale;
  state.viewOffsetX = (canvas.width - W * scale) / 2;
  state.viewOffsetY = (canvas.height - H * scale) / 2;

  drawScene();
  if (state.mode !== 'title') drawHud();
  drawPowerMeter();
  drawFightHud();
  drawBitePrompt();
  if (state.mode === 'log') {
    drawLogPanel(414, 128, 452, 512, `📜 Day ${state.day} catch log`);
    drawButton(524, 656, 232, 42, 'Back to pier →', 'close-log', { primary: true, size: 17 });
  }
  drawShop();
  drawCaughtCard();
  drawDayEnd();
  drawTitle();
  drawHelp();
}

// ---------- input ----------

function pressAction() {
  audio.ensure();
  if (state.help || state.paused) return;
  if (state.mode === 'title') { startDay(); return; }
  if (state.mode === 'idle') beginCharge();
  else if (state.mode === 'waiting') scareFish('You reeled in early — whatever was circling drifted away.');
  else if (state.mode === 'bite') hookFish();
  else if (state.mode === 'caught') dismissCaught();
  else if (state.mode === 'dayend') nextDay();
}
function releaseAction() {
  if (state.mode === 'charging') releaseCast();
}
function dismissCaught() {
  state.caughtCard = null;
  if (state.pendingDayEnd) { endDay(); return; }
  state.mode = 'idle';
}
function nextDay() {
  state.day += 1;
  startDay(true);
  saveGame();
}

function handleButton(action) {
  audio.ensure();
  if (action === 'start') startDay();
  else if (action === 'continue') dismissCaught();
  else if (action === 'next-day') nextDay();
  else if (action === 'close-shop' || action === 'close-log') state.mode = 'idle';
  else if (action.startsWith('shop:')) shopAction(action.slice(5));
}

function toStage(event) {
  const rect = canvas.getBoundingClientRect();
  const px = (event.clientX - rect.left) * (canvas.width / rect.width);
  const py = (event.clientY - rect.top) * (canvas.height / rect.height);
  return {
    x: (px - (state.viewOffsetX || 0)) / (state.viewScale || 1),
    y: (py - (state.viewOffsetY || 0)) / (state.viewScale || 1),
  };
}

canvas.addEventListener('pointermove', (event) => { state.mouse = toStage(event); });
canvas.addEventListener('pointerdown', (event) => {
  const p = toStage(event);
  state.mouse = p;
  const button = [...state.buttons].reverse().find((b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
  if (button) { handleButton(button.action); return; }
  state.holding = true;
  pressAction();
});
window.addEventListener('pointerup', () => {
  state.holding = false;
  releaseAction();
});

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'tab'].includes(key)) event.preventDefault();
  if (event.repeat) return;
  audio.ensure();
  if (key === 'h') { state.help = !state.help; return; }
  if (key === 'p') { state.paused = !state.paused; return; }
  if (key === 'm') {
    state.muted = audio.toggleMute();
    say(state.muted ? 'Sound off.' : 'Sound on.', 1.6);
    return;
  }
  if (key === 'escape') {
    if (state.help) state.help = false;
    else if (state.paused) state.paused = false;
    else if (state.mode === 'shop' || state.mode === 'log') state.mode = 'idle';
    else state.paused = true;
    return;
  }
  if (state.help || state.paused) return;

  if (state.mode === 'shop') {
    if (key === 'arrowdown') state.shopIndex = (state.shopIndex + 1) % SHOP_ROWS.length;
    else if (key === 'arrowup') state.shopIndex = (state.shopIndex + SHOP_ROWS.length - 1) % SHOP_ROWS.length;
    else if (key === 'enter' || key === ' ') shopAction(SHOP_ROWS[state.shopIndex].key);
    else if (key === 's') shopAction('sell');
    else if (key === 'b') state.mode = 'idle';
    return;
  }
  if (key === 'b' && ['idle', 'caught'].includes(state.mode)) { state.mode = 'shop'; state.shopIndex = 0; return; }
  if ((key === 'l' || key === 'tab') && ['idle', 'caught', 'log'].includes(state.mode)) {
    state.mode = state.mode === 'log' ? 'idle' : 'log';
    return;
  }
  if (state.mode === 'idle') {
    if (key === '1' || key === '2' || key === '3') {
      state.spot = Number(key) - 1;
      say(`${SPOTS[state.spot].name} — ${SPOTS[state.spot].note}.`, 2.2);
      return;
    }
    if (key === 'a' || key === 'arrowleft') {
      state.spot = clamp(state.spot - 1, 0, SPOTS.length - 1);
      say(`${SPOTS[state.spot].name} — ${SPOTS[state.spot].note}.`, 2.2);
      return;
    }
    if (key === 'd' || key === 'arrowright') {
      state.spot = clamp(state.spot + 1, 0, SPOTS.length - 1);
      say(`${SPOTS[state.spot].name} — ${SPOTS[state.spot].note}.`, 2.2);
      return;
    }
    if (key === 'w' || key === 'arrowup') {
      state.depthOffset = clamp(state.depthOffset - 0.14, -0.42, 0.42);
      say(`Lure shallower — ${(clamp(SPOTS[state.spot].depth + state.depthOffset, 0.08, 1) * 6).toFixed(1)} m down.`, 1.8);
      return;
    }
    if (key === 's' || key === 'arrowdown') {
      state.depthOffset = clamp(state.depthOffset + 0.14, -0.42, 0.42);
      say(`Lure deeper — ${(clamp(SPOTS[state.spot].depth + state.depthOffset, 0.08, 1) * 6).toFixed(1)} m down.`, 1.8);
      return;
    }
  }
  if (key === ' ' || key === 'enter') {
    state.holding = true;
    pressAction();
  }
});
window.addEventListener('keyup', (event) => {
  if (event.key === ' ' || event.key === 'Enter') {
    state.holding = false;
    releaseAction();
  }
});

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
}
window.addEventListener('resize', resize);
resize();

// ---------- staged screenshots (real renders of this same code) ----------

function stageShot(name) {
  state.time = 12.34;
  spawnAmbient();
  const mkCatch = (id, weight, value) => {
    const species = speciesById(id);
    return { speciesId: id, weight, length: Math.round((species.len[0] + species.len[1]) / 2), value, trophy: false, kept: true, day: state.day };
  };
  if (name === 'fight') {
    state.day = 3; state.dayT = 0.84; state.weather = WEATHERS[4];
    state.coins = 340; state.todayCaught = 7; state.todayEarned = 420; state.todaySold = 5;
    state.gear = { rod: 1, line: 1, lure: 1, creel: 1 };
    state.spot = 2;
    state.creel = [mkCatch('dusk', 1.84, 65), mkCatch('copper', 1.22, 36)];
    state.todayLog = [mkCatch('ember', 0.82, 16), mkCatch('reed', 1.41, 39), mkCatch('dusk', 1.84, 65), ...state.creel];
    const species = speciesById('abyss');
    state.bobber = { x: 1010, y: SURFACE_Y + 3, lureY: 512, lureDepth: 0.85, power: 0.86 };
    state.fight = {
      species, caught: { speciesId: 'abyss', weight: 2.71, length: 54, value: 254, trophy: true },
      dist: 9.4, startDist: 19.9, maxDist: 27.4, tension: 68,
      phase: 'surge', phaseTimer: 1.2, x: 884, y: 452, leapTimer: 1,
    };
    state.mode = 'fighting';
    say('⚠ It surges — ease off the reel!', 9);
  } else if (name === 'cast') {
    state.day = 1; state.dayT = 0.16; state.weather = WEATHERS[1];
    state.coins = 74; state.todayCaught = 2; state.todayEarned = 0;
    state.spot = 1;
    state.creel = [mkCatch('ember', 0.74, 15), mkCatch('glassling', 0.22, 4)];
    state.todayLog = [...state.creel];
    state.bobber = { x: 892, y: SURFACE_Y + 3, lureY: 486, lureDepth: 0.55, power: 0.62 };
    const species = speciesById('reed');
    state.bite = { species, timer: 1.1, totalWait: 3.4, nibbled: true, window: 0, fishX: 968, fishY: 492 };
    state.mode = 'waiting';
    say('A nibble… wait for the real bite.', 9);
    state.ripples.push({ x: 892, y: SURFACE_Y + 4, r: 22, maxR: 48, life: 0.85 });
    state.ripples.push({ x: 892, y: SURFACE_Y + 4, r: 9, maxR: 34, life: 0.95 });
  } else if (name === 'catch') {
    state.day = 2; state.dayT = 0.7; state.weather = WEATHERS[0];
    state.coins = 260; state.todayCaught = 8; state.todayEarned = 210; state.todaySold = 6;
    state.gear = { rod: 1, line: 1, lure: 2, creel: 1 };
    state.spot = 1;
    state.creel = [mkCatch('mirror', 3.1, 125), mkCatch('pearl', 3.46, 292)];
    state.todayLog = [mkCatch('ember', 0.9, 18), mkCatch('storm', 2.2, 105), ...state.creel];
    const species = speciesById('pearl');
    state.caughtCard = {
      species,
      caught: { speciesId: 'pearl', weight: 3.46, length: 61, value: 292, trophy: true },
      kept: true, isRecord: true, timer: 1,
    };
    state.mode = 'caught';
    sparkles(838, 330, 42);
    say('Caught Pearl Koi-kin — 3.46 kg, worth 292 coins. Catch #8 today.', 9);
  } else if (name === 'shop') {
    state.day = 3; state.dayT = 0.93; state.weather = WEATHERS[3];
    state.coins = 642; state.todayCaught = 11; state.todayEarned = 340; state.todaySold = 7;
    state.gear = { rod: 1, line: 1, lure: 1, creel: 1 };
    state.spot = 2;
    state.creel = [mkCatch('violet', 2.14, 95), mkCatch('mirror', 2.86, 116), mkCatch('lantern', 0.41, 23), mkCatch('storm', 1.94, 92)];
    state.todayLog = [
      mkCatch('glassling', 0.24, 5), mkCatch('ember', 0.96, 19), mkCatch('dusk', 1.62, 53),
      mkCatch('reed', 1.18, 32), mkCatch('copper', 1.05, 31), mkCatch('violet', 2.14, 95),
      mkCatch('mirror', 2.86, 116), mkCatch('storm', 1.94, 92),
    ];
    state.mode = 'shop';
    state.shopIndex = 0;
    say('The day is worth 666 coins — sell before the lanterns dim.', 9);
  } else {
    state.dayT = 0.82;
    state.weather = WEATHERS[4];
    state.mode = 'title';
  }
}

loadGame();
spawnAmbient();
if (SHOT) stageShot(SHOT);
window.__lanterntide = { state, startDay, beginCharge, releaseCast, hookFish, shopAction, update, pressAction };

let last = performance.now();
function frame(now) {
  const dt = clamp((now - last) / 1000, 0, 0.05);
  last = now;
  if (!SHOT) update(dt);
  draw();
  requestAnimationFrame(frame);
}
draw();
requestAnimationFrame(frame);
