// Lanterntide data: every species, spot, weather and shop item in the game.
// All names are invented for this pier; weights are kilograms, values are coins.

export const RARITY = {
  common:    { label: 'Common',    color: '#b8d8e8', glow: 'rgba(150,200,230,0.0)' },
  uncommon:  { label: 'Uncommon',  color: '#7fe0a8', glow: 'rgba(90,220,150,0.25)' },
  rare:      { label: 'Rare',      color: '#5ec8ff', glow: 'rgba(70,180,255,0.35)' },
  epic:      { label: 'Epic',      color: '#c792ff', glow: 'rgba(180,120,255,0.45)' },
  legendary: { label: 'Legendary', color: '#ffd75e', glow: 'rgba(255,200,60,0.55)' },
};

// depth: 0 surface .. 1 lake bed. spotBias favours shallows(0), reeds(1), deep drop(2).
// fight: how hard it pulls. speed: surge frequency. valuePerKg scales the sale price.
export const SPECIES = [
  { id:'glassling',  name:'Glassling Minnow',  rarity:'common',    weight:[0.08,0.35], len:[9,16],   valuePerKg:14,  depth:0.18, spotBias:[3,1,0.4], fight:0.35, speed:0.7, body:'#a9d6e5', belly:'#eaf7ff', fin:'#6fb3cc', pattern:'stripe' },
  { id:'ember',      name:'Ember Perch',       rarity:'common',    weight:[0.3,1.1],   len:[16,28],  valuePerKg:19,  depth:0.38, spotBias:[2,2,1],   fight:0.55, speed:0.8, body:'#e8843c', belly:'#ffd9a8', fin:'#b85a1e', pattern:'bars' },
  { id:'moss',       name:'Mossback Dace',     rarity:'common',    weight:[0.25,0.9],  len:[15,26],  valuePerKg:16,  depth:0.55, spotBias:[1,3,1],   fight:0.5,  speed:0.75, body:'#6f9e5a', belly:'#d8ecc0', fin:'#4c7340', pattern:'spots' },
  { id:'silt',       name:'Silt Catfish',      rarity:'common',    weight:[0.8,2.6],  len:[28,48],  valuePerKg:13,  depth:0.9,  spotBias:[0.6,1,2.0], fight:0.85, speed:0.45, body:'#7a6a8a', belly:'#cbbcd8', fin:'#55466b', pattern:'plain', whiskers:true },
  { id:'reed',       name:'Reed Pikelet',      rarity:'uncommon',  weight:[0.6,1.9],  len:[30,52],  valuePerKg:26,  depth:0.42, spotBias:[0.7,3,1], fight:0.9,  speed:1.1, body:'#4f9e7a', belly:'#e6f2c8', fin:'#2f6e52', pattern:'stripe', long:true },
  { id:'copper',     name:'Copper Bream',      rarity:'uncommon',  weight:[0.5,1.6],  len:[22,36],  valuePerKg:29,  depth:0.5,  spotBias:[2,1.6,1], fight:0.7,  speed:0.7, body:'#c97e4a', belly:'#ffe3c0', fin:'#9a5a2e', pattern:'scales', round:true },
  { id:'dusk',       name:'Duskfin Trout',     rarity:'uncommon',  weight:[0.7,2.2],  len:[28,46],  valuePerKg:32,  depth:0.3,  spotBias:[1.4,1.4,1.6], fight:1.0, speed:1.2, body:'#5a7fb8', belly:'#f2c9d8', fin:'#3c5a8a', pattern:'spots' },
  { id:'lantern',    name:'Lantern Fry',       rarity:'uncommon',  weight:[0.15,0.5],  len:[11,19],  valuePerKg:52,  depth:0.25, spotBias:[2.4,1,0.8], fight:0.45, speed:1.0, body:'#ffd75e', belly:'#fff3c0', fin:'#e8a83c', pattern:'glow' },
  { id:'violet',     name:'Violet Eel',        rarity:'rare',      weight:[0.9,3.0],  len:[55,95],  valuePerKg:43,  depth:0.82, spotBias:[0.4,1.2,2.2], fight:1.15, speed:0.9, body:'#7a4fb8', belly:'#d8b8ff', fin:'#552f8a', pattern:'glow', eel:true },
  { id:'mirror',     name:'Mirror Carp',       rarity:'rare',      weight:[1.6,4.8],  len:[38,66],  valuePerKg:40,  depth:0.62, spotBias:[1,2,1.6], fight:1.25, speed:0.6, body:'#d8b86a', belly:'#fff0cc', fin:'#b08a3c', pattern:'scales', round:true },
  { id:'storm',      name:'Stormscale Bass',   rarity:'rare',      weight:[1.2,3.8],  len:[34,58],  valuePerKg:46,  depth:0.45, spotBias:[1,1,2.2], fight:1.45, speed:1.25, body:'#3c6e8a', belly:'#cfe8f2', fin:'#24485e', pattern:'bars' },
  { id:'pearl',      name:'Pearl Koi-kin',     rarity:'epic',      weight:[1.4,4.2],  len:[40,68],  valuePerKg:82, depth:0.35, spotBias:[2.2,1.4,0.8], fight:1.35, speed:0.95, body:'#f4e8f2', belly:'#ffffff', fin:'#e8a8c8', pattern:'spots' },
  { id:'abyss',      name:'Abyss Lanternfish', rarity:'epic',      weight:[1.0,3.4],  len:[36,62],  valuePerKg:92, depth:0.95, spotBias:[0.2,0.6,2.4], fight:1.55, speed:0.85, body:'#24365e', belly:'#5e7fb8', fin:'#16233e', pattern:'glow', lantern:true },
  { id:'comet',      name:'Comet Gar',         rarity:'epic',      weight:[2.2,6.0],  len:[70,118], valuePerKg:77, depth:0.3,  spotBias:[0.8,1,1.9], fight:1.7,  speed:1.4, body:'#8ad8d0', belly:'#eafffa', fin:'#4fa8a0', pattern:'stripe', long:true },
  { id:'moon',       name:'Moonwake Leviathan',rarity:'legendary', weight:[6,14],     len:[110,170],valuePerKg:132, depth:0.7,  spotBias:[0.5,0.8,2.2], fight:2.1,  speed:1.05, body:'#cfe0ff', belly:'#ffffff', fin:'#8aa8e8', pattern:'glow', round:true },
  { id:'sun',        name:'Sunken Sunfish',    rarity:'legendary', weight:[4,10],     len:[70,105], valuePerKg:146, depth:0.55, spotBias:[1.6,1.6,1.2], fight:1.9,  speed:0.8, body:'#ffb83c', belly:'#fff0b8', fin:'#e07a1e', pattern:'scales', round:true },
];

// Base encounter weights by rarity before spot, lure, weather and time-of-day modifiers.
export const RARITY_WEIGHT = { common: 58, uncommon: 26, rare: 11, epic: 4, legendary: 1 };

export const SPOTS = [
  { name: 'Lantern Shallows', x: 205, depth: 0.3,  note: 'small bright fish, gentle fights' },
  { name: 'Reed Garden',      x: 315, depth: 0.55, note: 'balanced water, pikelets hide here' },
  { name: 'The Deep Drop',    x: 425, depth: 0.85, note: 'heavy shadows, snapped lines' },
];

export const WEATHERS = [
  { id:'clear',  name:'Clear & Calm',  icon:'☀', bite:1.0,  rare:1.0,  note:'a fair day on the pier' },
  { id:'rain',   name:'Silver Rain',   icon:'☂', bite:1.35, rare:1.15, note:'fish rise to the rain rings' },
  { id:'wind',   name:'West Wind',     icon:'≋', bite:0.9,  rare:1.3,  note:'hard casting, bold fish' },
  { id:'fog',    name:'Low Fog',       icon:'☁', bite:1.15, rare:1.45, note:'rare shapes drift close' },
  { id:'moon',   name:'Moonlit Tide',  icon:'☾', bite:1.1,  rare:1.8,  note:'the water glows; legends stir' },
];

export const ROD_TIERS = [
  { name:'Bent Willow Rod',   cost:0,    reel:1.0,  tension:1.0,  cast:1.0 },
  { name:'Cedar Pier Rod',    cost:220,  reel:1.22, tension:0.88, cast:1.12 },
  { name:'Carbon Tide Rod',   cost:620,  reel:1.48, tension:0.76, cast:1.25 },
  { name:'Moonwood Master Rod', cost:1500, reel:1.8, tension:0.62, cast:1.4 },
];
export const LINE_TIERS = [
  { name:'Twine Line',        cost:0,   strength:1.0 },
  { name:'Braided Silk Line', cost:160,  strength:1.35 },
  { name:'Spiderglass Line',  cost:470, strength:1.8 },
  { name:'Starweave Line',    cost:1150, strength:2.5 },
];
export const LURE_TIERS = [
  { name:'Bread Crumb',       cost:0,   rare:1.0,  bite:1.0 },
  { name:'Copper Spinner',    cost:150,  rare:1.35, bite:1.15 },
  { name:'Glow Shrimp',       cost:420, rare:1.8,  bite:1.3 },
  { name:'Moonmoth Fly',      cost:1000, rare:2.6,  bite:1.45 },
];
export const CREEL_TIERS = [
  { name:'Wicker Creel',      cost:0,   capacity:6 },
  { name:'Deep Creel',        cost:130,  capacity:10 },
  { name:'Iced Creel',        cost:360, capacity:16 },
  { name:'Tidechest',         cost:880, capacity:26 },
];

export const DAY_SECONDS = 210;          // one full dawn-to-dusk day of fishing
export const DAY_START_HOUR = 6;         // 06:00
export const DAY_END_HOUR = 20;          // 20:00, lanterns lit
export const GOAL_BASE = 380;            // day-1 coin goal, grows each day

export function speciesById(id) { return SPECIES.find((s) => s.id === id); }

export function rollSpecies(rng, spotIndex, rareBoost, depthBias) {
  let total = 0;
  const weights = SPECIES.map((s) => {
    const rarityW = RARITY_WEIGHT[s.rarity] * (s.rarity === 'common' ? 1 : Math.pow(rareBoost, s.rarity === 'legendary' ? 1.4 : 1));
    const spotW = s.spotBias[spotIndex];
    const depthW = 1.25 - Math.abs(s.depth - depthBias) * 0.9;
    const w = Math.max(0.02, rarityW * spotW * depthW);
    total += w;
    return w;
  });
  let roll = rng() * total;
  for (let i = 0; i < SPECIES.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return SPECIES[i];
  }
  return SPECIES[0];
}

export function rollCatch(rng, species) {
  // Weight skews small; a trophy roll occasionally pushes toward the top of the range.
  const t = Math.pow(rng(), 1.35);
  const trophy = rng() < 0.06 ? 0.35 + rng() * 0.3 : 0;
  const frac = Math.min(1, t + trophy);
  const weight = species.weight[0] + (species.weight[1] - species.weight[0]) * frac;
  const length = Math.round(species.len[0] + (species.len[1] - species.len[0]) * Math.sqrt(frac));
  const value = Math.max(2, Math.round(weight * species.valuePerKg * (0.9 + rng() * 0.25)));
  return { speciesId: species.id, weight: Math.round(weight * 100) / 100, length, value, trophy: frac > 0.82 };
}
