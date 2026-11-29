// The Sundial Reach — every name, faction, good, ship class, port and
// landmark in Brass & Brine. All original; no commercial pirate IP.
export const WORLD_SIZE = 6000;
export const WORLD_HALF = WORLD_SIZE / 2;

export const FACTIONS = {
  crown: { name: 'Meridian Crown', colors: { hull: '#1d3a5f', trim: '#c7933b', sail: '#e8e0c8', accent: '#274b73' } },
  corsair: { name: 'Cinder Corsairs', colors: { hull: '#26221f', trim: '#c0392b', sail: '#7a1f16', accent: '#3a3a3a' } },
  guild: { name: 'Saffron Guild', colors: { hull: '#5a3a22', trim: '#2d6f7e', sail: '#efe2c4', accent: '#c7933b' } },
  free: { name: 'Free Captains', colors: { hull: '#4a2f1d', trim: '#a02318', sail: '#d9a441', accent: '#332114' } },
};

// Goods: base price per ton in Doubloons. Ports buy and sell at a multiplier.
export const GOODS = {
  saffron: { name: 'Saffron', base: 40, color: '#d98a1f' },
  indigo: { name: 'Indigo Silk', base: 60, color: '#3a4a8a' },
  ambergris: { name: 'Ambergris', base: 120, color: '#8a7a5a' },
  bullion: { name: 'Royal Bullion', base: 200, color: '#ffd466' },
  rum: { name: 'Spiced Rum', base: 25, color: '#7a3a12' },
  timber: { name: 'Timber', base: 8, color: '#6a4a2a' },
};

export const SHIP_CLASSES = {
  brigantine: {
    label: 'Brigantine', length: 66, beam: 20, masts: 2, maxHull: 100,
    maxCrew: 18, gunSlots: 8, baseSpeed: 13.5, turn: 0.55, sailKind: 'square',
  },
  xebec: {
    label: 'Xebec', length: 58, beam: 15, masts: 2, maxHull: 55,
    maxCrew: 14, gunSlots: 6, baseSpeed: 15.5, turn: 0.75, sailKind: 'lateen',
  },
  galleon: {
    label: 'Galleon', length: 110, beam: 32, masts: 3, maxHull: 260,
    maxCrew: 34, gunSlots: 12, baseSpeed: 9.5, turn: 0.30, sailKind: 'square',
  },
  fluyt: {
    label: 'Fluyt', length: 78, beam: 26, masts: 2, maxHull: 90,
    maxCrew: 12, gunSlots: 4, baseSpeed: 10.5, turn: 0.40, sailKind: 'striped',
  },
  sloop: {
    label: 'Sloop-of-War', length: 48, beam: 14, masts: 1, maxHull: 70,
    maxCrew: 12, gunSlots: 6, baseSpeed: 14.0, turn: 0.65, sailKind: 'gaff',
  },
};

export const PORTS = [
  { id: 'saltlantern', name: 'Saltlantern Anchorage', x: 0, z: 0, region: 'Centre', buy: 1.0, sell: 1.0, services: ['repair', 'crew', 'guns', 'hold'] },
  { id: 'mirelle', name: 'Port Mirelle', x: 0, z: 1800, region: 'Saffron Isles', buy: 0.8, sell: 1.25, services: ['repair', 'crew', 'guns', 'hold'] },
  { id: 'valen', name: 'Fort Valen', x: 0, z: -1900, region: 'Crown Lanes', buy: 1.15, sell: 0.9, services: ['repair', 'crew', 'guns'] },
  { id: 'cinderhook', name: 'Cinderhook Spire', x: 1900, z: 300, region: 'Cinder Shoals', buy: 0.9, sell: 1.35, services: ['repair', 'crew'] },
  { id: 'dreadwatch', name: 'Dreadwatch Light', x: -1900, z: -400, region: 'Iron Eddy', buy: 1.1, sell: 1.1, services: ['repair'] },
];

// Port price flavour: which goods each port wants (sell high) and sells cheap.
export const PORT_MARKETS = {
  saltlantern: { cheap: ['timber', 'rum'], dear: ['bullion'] },
  mirelle: { cheap: ['saffron', 'rum'], dear: ['ambergris', 'bullion'] },
  valen: { cheap: ['bullion', 'indigo'], dear: ['saffron', 'rum'] },
  cinderhook: { cheap: ['ambergris'], dear: ['timber', 'saffron'] },
  dreadwatch: { cheap: ['timber'], dear: ['indigo', 'rum'] },
};

export const LANDMARKS = [
  { id: 'saltlantern', name: 'Saltlantern Anchorage', x: 0, z: 0, region: 'Centre', kind: 'port' },
  { id: 'silverwake', name: 'Silverwake Strait', x: -600, z: -1400, region: 'Crown Lanes', kind: 'strait' },
  { id: 'fortvalen', name: 'Fort Valen', x: 0, z: -1900, region: 'Crown Lanes', kind: 'port' },
  { id: 'obsidian', name: 'Obsidian Arch', x: 1500, z: 900, region: 'Cinder Shoals', kind: 'arch' },
  { id: 'cinderhook', name: 'Cinderhook Spire', x: 1900, z: 300, region: 'Cinder Shoals', kind: 'port' },
  { id: 'veridian', name: 'Veridian Cay', x: 600, z: 1500, region: 'Saffron Isles', kind: 'cay' },
  { id: 'mirelle', name: 'Port Mirelle', x: 0, z: 1800, region: 'Saffron Isles', kind: 'port' },
  { id: 'smugglers', name: "Smuggler's Cove", x: -900, z: 1700, region: 'Saffron Isles', kind: 'cove' },
  { id: 'tempest', name: 'Tempest Shelf', x: -1500, z: -1200, region: 'Iron Eddy', kind: 'shelf' },
  { id: 'dreadwatch', name: 'Dreadwatch Light', x: -1900, z: -400, region: 'Iron Eddy', kind: 'port' },
];

export const WRECKS = [
  { id: 'wreck-gull', name: 'Wreck of the Gull', x: 1450, z: 250, salvage: 'ambergris' },
  { id: 'wreck-ibis', name: 'Wreck of the Ibis', x: 1750, z: 1000, salvage: 'indigo' },
  { id: 'wreck-heron', name: 'Wreck of the Heron', x: 1200, z: -350, salvage: 'bullion' },
];

export const REGIONS = [
  { name: 'CROWN LANES', x: 0, z: -1500, tint: '#274b73' },
  { name: 'CINDER SHOALS', x: 1500, z: 500, tint: '#7a2a1a' },
  { name: 'SAFFRON ISLES', x: 0, z: 1500, tint: '#a4761f' },
  { name: 'IRON EDDY', x: -1500, z: -500, tint: '#284552' },
];

export const AMMO = {
  round: { name: 'Round Shot', note: 'hull', dmg: 9 },
  chain: { name: 'Chain Shot', note: 'sails', dmg: 5 },
  grape: { name: 'Grapeshot', note: 'crew', dmg: 4 },
};

export const STANCES = {
  1: { name: 'Hands Aloft', note: 'speed +15%, turn +15%, reload +25%' },
  2: { name: 'Balanced', note: 'steady as she goes' },
  3: { name: 'Run Out Guns', note: 'reload -30%, speed -10%' },
  4: { name: 'Patch & Pump', note: 'repairs hull, uses timber, speed -20%' },
};
