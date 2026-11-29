// The ledger — cargo, Doubloons and the shipyard. Every trade is a real
// tradeoff: a full hold pays, but each ton costs speed and turn, and every
// gun costs speed and a crew to serve it.
import { GOODS, PORT_MARKETS } from './catalog.js';

export function cargoTons(cargo) {
  let t = 0;
  for (const k of Object.keys(cargo)) t += cargo[k] || 0;
  return t;
}

export function priceOf(port, goodId, side) {
  const good = GOODS[goodId];
  const market = PORT_MARKETS[port.id] || { cheap: [], dear: [] };
  let mult = side === 'buy' ? port.buy : port.sell;
  if (market.cheap.includes(goodId)) mult *= 0.75;
  if (market.dear.includes(goodId)) mult *= 1.3;
  return Math.max(1, Math.round(good.base * mult));
}

export function buyGood(state, port, goodId, tons) {
  const cost = priceOf(port, goodId, 'buy') * tons;
  if (state.doubloons < cost) return { ok: false, why: 'Not enough Doubloons.' };
  if (cargoTons(state.cargo) + tons > state.player.holdMax) return { ok: false, why: 'The hold is full.' };
  state.doubloons -= cost;
  state.cargo[goodId] = (state.cargo[goodId] || 0) + tons;
  state.player.cargoTons = cargoTons(state.cargo);
  return { ok: true, why: `Bought ${tons}t ${GOODS[goodId].name} for ${cost} Doubloons.` };
}

export function sellGood(state, port, goodId, tons) {
  const have = state.cargo[goodId] || 0;
  if (have < tons) return { ok: false, why: `No ${GOODS[goodId].name} in the hold.` };
  const gain = priceOf(port, goodId, 'sell') * tons;
  state.doubloons += gain;
  state.cargo[goodId] = have - tons;
  if (state.cargo[goodId] <= 0) delete state.cargo[goodId];
  state.player.cargoTons = cargoTons(state.cargo);
  return { ok: true, why: `Sold ${tons}t ${GOODS[goodId].name} for ${gain} Doubloons.` };
}

export function repairCost(ship) {
  return Math.ceil((ship.maxHull - ship.hull) * 5);
}

export function repairShip(state, ship) {
  const cost = repairCost(ship);
  if (cost <= 0) return { ok: false, why: 'The hull is already sound.' };
  if (state.doubloons < cost) return { ok: false, why: 'Not enough Doubloons.' };
  state.doubloons -= cost;
  ship.hull = ship.maxHull;
  return { ok: true, why: `Hull repaired for ${cost} Doubloons.` };
}

export function hireCrew(state, ship, n = 1) {
  const cost = 20 * n;
  if (ship.crew + n > ship.maxCrew) return { ok: false, why: 'No more berths.' };
  if (state.doubloons < cost) return { ok: false, why: 'Not enough Doubloons.' };
  state.doubloons -= cost;
  ship.crew += n;
  return { ok: true, why: `Hired ${n} hand${n > 1 ? 's' : ''} for ${cost} Doubloons.` };
}

export function buyCannon(state, ship, n = 1) {
  const cost = 150 * n;
  if (ship.cannons + n > ship.gunSlots) return { ok: false, why: 'No more gun ports.' };
  if (state.doubloons < cost) return { ok: false, why: 'Not enough Doubloons.' };
  state.doubloons -= cost;
  ship.cannons += n;
  return { ok: true, why: `Mounted ${n} gun${n > 1 ? 's' : ''} for ${cost} Doubloons.` };
}

export function upgradeHold(state, ship) {
  if (ship.holdMax >= 36) return { ok: false, why: 'The hold is already at 36t.' };
  if (state.doubloons < 800) return { ok: false, why: 'Not enough Doubloons.' };
  state.doubloons -= 800;
  ship.holdMax = 36;
  return { ok: true, why: 'Hold enlarged to 36t for 800 Doubloons.' };
}

// Live tradeoff readouts for the ledger panel.
export function tradeoffReadout(ship) {
  const tons = ship.cargoTons;
  const speedLoss = Math.round(Math.min(30, tons * 1.25));
  const turnLoss = Math.round(Math.min(30, tons * 0.7));
  const need = ship.cannons * 1.5;
  const reloadPenalty = ship.crew >= need ? 0 : Math.round(80 * (1 - ship.crew / need));
  return { tons, speedLoss, turnLoss, need, reloadPenalty };
}
