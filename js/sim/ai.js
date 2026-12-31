// Judaea Universalis — monthly AI (SPEC §6.3). Gathers stacks, marches on the
// enemy, sieges, retreats from bad odds, recruits toward aiHints.targetRegiments.
// DOM-free.

import {
  num, clamp, B, devTotal, levyOf, regCount, armiesOf, armiesInProv, isHostile,
  issueMove, recruitRegiment, bfsDistances,
  resolveTagMult,
  breakAllianceCore, assaultInfo, doAssault,
  peaceDealInfo, evaluatePeaceDeal as evaluatePeaceDealCore, executePeaceDeal, monthsBetween,
  coalitionAgainst, forceLimitOf, vassalsOf, sideLeaderOf,
  PETITION, warPetitionPressure,
  declareWar, truceActive, opinionOf, casusBelli, successionClaim, addOpinion, areRivals, recognized,
  modernizeInfo, modernizeArmyCore, switchTagCore,
  hasAirfield, airWingsAt, airWingsOf, raiseAirWing, raidTargets, airRaidCore,
  tagGen, mechanicOn, tagDef, resolveTagAdd, armsGate,
  establishRuleTerms, applyEstablishRule, reservesTerms, callReservesCore, buildingFace, isHumanChair,
  fortUpkeep, mothballFortCore, capitalProvince, fortOnBorder,
} from './military.js';
import { modernizeFleetInfo, modernizeFleetCore, navalUpkeep, layUpCore, fleetUpkeep, LAID_UP_UPKEEP } from './navy.js';
import { aiTrade } from './trade.js';
// Candidate search only needs prices and acceptance. Regional consequences are
// calculated for the player preview and again when the actual treaty executes.
const evaluatePeaceDeal = (ctx, war, tag, deal) => evaluatePeaceDealCore(ctx, war, tag, deal, { consequences: false });
import { deference } from './standing.js';
import { institutionMult } from './institutions.js';
import { attentionThreat } from './weather.js';
import { aiNavalOperation, reservedForNavalOp } from './invasion.js';
import { fireEvent } from './events.js';
import { planWar } from './ai_war.js';
import { IDEA_TREES, ideaCost, applyReformsToTag } from '../data/ideas.js';
import { eraIdeaGroupsFor, eraIdeaUnlocked, eraIdeaCost } from '../data/era_ideas.js';
import { TECH_CATEGORIES, TECH_MAX, techCost, eraBaseline, aheadMult, techCeiling, genUpkeepMult } from '../data/tech.js';
import { FORMABLES } from '../data/formables.js';
import { LOAN_SIZE, LOAN_INTEREST_PER_MONTH, developCore, developInfo, DEV_KINDS } from './economy.js';
import { popTotal, popTension } from './population.js';
import { queuedUnitCount, queuedUnitsOf } from './recruitment.js';
import { emptyQuarter, outlawsRisen } from './outlaws.js';
import { monthlyCourtPlans, courtWarPlan, courtBudget } from './court_plans.js';
import { monthlyCourtDiplomacy, courtIndependenceSupport, honorCourtIndependence } from './court_diplomacy.js';
import { monthlyAlliedOrders } from './allied_orders.js';

const _warned = new Set();
function warnOnce(key, ...args) {
  if (_warned.has(key)) return;
  _warned.add(key);
  console.warn('[sim/ai]', ...args);
}

function personality(ctx, tag) {
  const P = ctx.DEFINES.PERSONALITIES || {};
  const base = P[tag] || { aggression: 1, caution: 1 };
  const ruler = ctx.game.tags[tag]?.courtPlan?.ruler;
  return ruler ? { ...base, aggression: ruler.aggression, caution: ruler.caution } : base;
}

function hasAiPassive(ctx, tag) {
  const t = ctx.game.tags[tag];
  if (!t) return false;
  for (const mod of t.modifiers || []) {
    if (mod && mod.effects && mod.effects.aiPassive) return true;
  }
  return false;
}
function hasTagEffect(ctx, tag, key) {
  const t = ctx.game.tags[tag];
  if (!t) return false;
  return (t.modifiers || []).some((mod) => mod && mod.effects && mod.effects[key]);
}
function pickRecruitProv(ctx, tag, hints) {
  const g = ctx.game;
  // The muster hall yields to the slipway (SPEC §82): a province queue is
  // FIFO, so drilling recruits where a hull is building would bury the ship
  // behind months of infantry. Recruit somewhere else while the yard works.
  const shipBuilding = (p) => (p.unitQueue || []).some((o) => o && o.tag === tag && o.type === 'ship');
  const names = (hints && hints.rally) || [];
  for (const n of names) {
    const p = ctx.prov(n);
    if (p && p.controller === tag && !shipBuilding(p)
        && !armiesInProv(ctx, p.id).some((a) => isHostile(ctx, tag, a.tag))) return p.id;
  }
  const capName = tagDef(ctx, tag).capital || null;
  const cap = capName ? ctx.prov(capName) : null;
  if (cap && cap.owner === tag && cap.controller === tag && !shipBuilding(cap)) return cap.id;
  let fallback = 0;
  for (let i = 1; i < g.provinces.length; i++) {
    const p = g.provinces[i];
    if (!p || p.impassable || p.owner !== tag || p.controller !== tag) continue;
    if (!shipBuilding(p)) return i;
    if (!fallback) fallback = i; // a one-port realm still recruits, behind its hulls
  }
  return fallback;
}
function aiRecruit(ctx, tag, hints, fraction) {
  const t = ctx.game.tags[tag];
  // Affordability governor (balance harness, SPEC §21): the hint is an
  // ambition, the treasury is a fact. Cap the standing army at what ~75% of
  // gross income can maintain — small realms stop drilling themselves into
  // debt spirals.
  // What a NEW regiment will actually cost this court per month: the flat
  // rate × its current pattern's upkeep (SPEC §52) × tag tuning, plus the
  // fuel a mechanized pattern burns (import-priced when it has no oil).
  let maintPerReg = ((ctx.DEFINES.BASE && ctx.DEFINES.BASE.maintPerReg) || 0.35)
    * genUpkeepMult(tagGen(ctx, tag))
    * resolveTagMult(ctx, tag, 'maintMult');
  const F = ctx.DEFINES.FUEL;
  if (F && tagGen(ctx, tag) >= num(F.gen, 5)) {
    maintPerReg += num(F.perReg, 0.2) * num(F.importMult, 2); // budget for the dear case
  }
  // 0.65 of income may go to upkeep — the rest is headroom for the day war
  // occupation halves the tax rolls (tech-boosted incomes made 0.75 too greedy).
  // Half of what the markets pay counts (SPEC §292): a raider, a rival's
  // merchant or a lost market town can take it in a month, and an army sized
  // to it is an army the treasury cannot keep when it goes.
  const steady = num(t.income) - 0.5 * Math.max(0, num(t.marketTrade));
  // The fleet and the walls are paid first (SPEC §293): what is left of the
  // 0.65 is what the regiments may cost.
  let fixed = 0;
  try { fixed = navalUpkeep(ctx, tag) + fortUpkeep(ctx, tag); } catch (e) { fixed = 0; }
  const affordable = Math.max(3, Math.floor((steady * 0.65 - fixed) / maintPerReg));
  let desired = num(hints && hints.targetRegiments, 20);
  // The establishment grows with the realm (SPEC §21 extended): the bookmark
  // hint is a floor frozen at start, not a ceiling — a court that has doubled
  // its lands garrisons them, and the player's neighbors keep pace with the
  // decades instead of fielding 167 BCE armies in 150.
  let ownDev = 0;
  for (let i = 1; i < ctx.game.provinces.length; i++) {
    const p = ctx.game.provinces[i];
    // Levy-weighted (SPEC §173): the AI garrisons the realm it can draw on,
    // through the same lens as the force limit that caps this below.
    if (p && !p.impassable && p.owner === tag) ownDev += devTotal(p) * levyOf(p);
  }
  desired = Math.max(desired, Math.ceil(ownDev * 0.3));
  // Arms race: a neighbor wearing real infamy (>= 20) is armed against,
  // whoever they are — the answer to the conqueror who felt safe because
  // nobody dared match his host.
  const nbTags = new Set();
  const geoNb = ctx.geom && ctx.geom.neighbors;
  if (geoNb) {
    for (let i = 1; i < ctx.game.provinces.length; i++) {
      const p = ctx.game.provinces[i];
      if (!p || p.impassable || p.owner !== tag || !geoNb[i]) continue;
      for (const nb of geoNb[i]) {
        const q = ctx.byId(nb);
        if (q && !q.impassable && q.owner !== tag && ctx.game.tags[q.owner]) nbTags.add(q.owner);
      }
    }
  }
  for (const nb of nbTags) {
    if (nb === 'REB') continue;
    const et = ctx.game.tags[nb];
    if (!et || !et.alive || num(et.aggression) < 20) continue;
    let theirRegs = 0;
    for (const a of armiesOf(ctx, nb)) theirRegs += regCount(a);
    desired = Math.max(desired, Math.ceil(theirRegs * 0.7));
  }
  // Modern deterrence: once a bookmark opens a rearmament phase, countries
  // with threatRearm size their establishment partly against hostile armies,
  // bounded by a scenario-specific ceiling. This prevents rich postwar states
  // from banking thousands while their army target remains frozen forever.
  if (hints && hints.threatRearm && ctx.game.flags && ctx.game.flags.postwarRearmament) {
    let hostileRegs = 0;
    for (const other of Object.keys(ctx.game.tags)) {
      if (other === tag || other === 'REB') continue;
      const ot = ctx.game.tags[other];
      if (!ot || !ot.alive) continue;
      if (num(t.opinion && t.opinion[other]) > -75) continue;
      for (const a of armiesOf(ctx, other)) hostileRegs += regCount(a);
    }
    const escalation = ctx.game.flags.armsRaceEscalated ? 1.15 : 1;
    const threatTarget = Math.ceil(hostileRegs * num(hints.threatShare, 0.75) * escalation);
    desired = Math.max(desired, Math.min(num(hints.maxThreatRegiments, desired * 1.75), threatTarget));
  }
  // Never past what the land itself can sustain — the AI does not pay the
  // overlimit surcharge the player may choose to.
  desired = Math.min(desired, forceLimitOf(ctx, tag));
  const target = Math.ceil(Math.min(desired, affordable) * (fraction || 1));
  let cur = 0;
  for (const a of armiesOf(ctx, tag)) cur += regCount(a);
  cur += queuedUnitsOf(ctx, tag, ['inf', 'cav', 'art']);
  // The establishment it is aiming at (SPEC §191): three quarters foot, and
  // the rest split between the horse and the shot. The AI raises whichever
  // arm it is furthest below rather than counting regiments off a residue —
  // a court whose muster happened to land on the wrong number would otherwise
  // field a host of one arm, which the triangle answers outright.
  const have = { inf: 0, cav: 0, art: 0 };
  for (const a of armiesOf(ctx, tag)) {
    const r = (a && a.regiments) || {};
    have.inf += num(r.inf); have.cav += num(r.cav); have.art += num(r.art);
  }
  have.inf += queuedUnitsOf(ctx, tag, ['inf']);
  have.cav += queuedUnitsOf(ctx, tag, ['cav']);
  have.art += queuedUnitsOf(ctx, tag, ['art']);
  const MIX = { inf: 0.75, cav: 0.15, art: 0.10 };
  // What each arm costs this court right now — armor prices apart (§181).
  const armorNow = tagGen(ctx, tag) >= num((ctx.DEFINES.ARMOR || {}).minGen, 5);
  const costs = (ctx.DEFINES.BASE && ctx.DEFINES.BASE.regCost) || {};
  const priceOf = (type) => (type === 'cav' && armorNow
    ? num((ctx.DEFINES.ARMOR || {}).cost, 50)
    : num(costs[type], type === 'cav' ? 25 : type === 'art' ? 18 : 10));
  const pickArm = () => {
    let best = 'inf', bestGap = -Infinity;
    const total = Math.max(1, have.inf + have.cav + have.art);
    for (const type of ['inf', 'cav', 'art']) {
      // Armor is an import (SPEC §181): a client with no live pipeline skips
      // the mounted arm rather than stalling the whole muster on a shut
      // market. The foot is never gated, so the muster always has an answer.
      if (type === 'cav' && armorNow && armsGate(ctx, tag, 'armor')) continue;
      // A treasury that cannot bear the dearer arms buys the cheap one.
      if (num(t.treasury) < priceOf(type) * 3) continue;
      const gap = MIX[type] - have[type] / total;
      if (gap > bestGap) { bestGap = gap; best = type; }
    }
    return best;
  };
  let guard = 0;
  while (cur < target && num(t.treasury) > 50 && num(t.manpower) >= B(ctx, 'regSize', 1000) && guard++ < 5) {
    const pid = pickRecruitProv(ctx, tag, hints);
    if (!pid) break;
    const type = pickArm();
    const res = recruitRegiment(ctx, tag, pid, type);
    if (!res.ok) break;
    have[type]++;
    cur++;
  }
}

// A realm drowning in debt at peace pays off its soldiers: one regiment a
// month from the smallest army until the books balance. Wartime armies fight
// on — debt is cheaper than conquest.
function aiShedUnaffordable(ctx, tag) {
  const g = ctx.game;
  const t = g.tags[tag];
  if (!t) return;
  if (num(t.income) >= num(t.expenses)) return;
  const atWar = (t.atWarWith || []).some((e) => g.tags[e] && g.tags[e].alive);
  // At peace, shed before the debt starts; at war, only when deep in it
  // (deserters) — a war chest running dry is normal, a collapse is not. But
  // a court at war that can no longer borrow sheds as soon as it is in the
  // red (SPEC §284): every month below zero heats the bankruptcy crisis, and
  // a host the books cannot carry melts into the crisis's desertions anyway.
  const floor = atWar ? (canBorrow(t) ? -150 : -30) : 25;
  if (num(t.treasury) > floor) return;
  const armies = armiesOf(ctx, tag).filter((a) => regCount(a) > 0 && !a.inBattle);
  if (!armies.length) return;
  // Desertion scales with the hole in the treasury: one regiment a month,
  // plus one more per hundred talents of debt (cap 3) — a deep-broke army
  // melts fast enough to matter.
  const shed = Math.min(3, 1 + Math.max(0, Math.floor(-num(t.treasury) / 100)));
  const regSize = B(ctx, 'regSize', 1000);
  for (let k = 0; k < shed; k++) {
    armies.sort((a, b) => a.men - b.men);
    const a = armies[0];
    if (!a) break;
    // Paid off in order of what costs most to keep standing (SPEC §191):
    // the horse first, then the guns, and the foot last of all.
    const regs = a.regiments || {};
    if ((regs.cav | 0) > 0) regs.cav--;
    else if ((regs.art | 0) > 0) regs.art--;
    else if ((regs.inf | 0) > 0) regs.inf--;
    a.men = Math.max(0, num(a.men) - regSize);
    t.manpower = num(t.manpower) + Math.round(regSize * 0.5); // half go home to the rolls
    if (regCount(a) <= 0 || a.men <= 0) {
      delete g.armies[a.id];
      armies.shift();
    }
  }
}
function busy(a) {
  return a.inBattle || a.retreating || (a.path && a.path.length > 0);
}

// A band that has arrived somewhere worth stopping (SPEC §217): ownerless
// frontier at the rim, held, strong enough to be a garrison, and a campaign
// that has not already produced its robbers' court.
function canSettleWaste(ctx, army, p) {
  if (!emptyQuarter(ctx, p)) return false;
  const min = Math.max(1, num((ctx.DEFINES.OUTLAW || {}).men, 1000));
  if (num(army.men) < min) return false;
  return !outlawsRisen(ctx);
}

export function runRebelAI(ctx) {
  const g = ctx.game;
  for (const a of armiesOf(ctx, 'REB')) {
    if (busy(a) || a.men <= 0) continue;
    const here = ctx.byId(a.prov);
    if (here && here.controller !== 'REB') continue; // siege in place
    // …and a band that has taken ownerless frontier at the rim of the world
    // has arrived (SPEC §217). There is no crown here to rise against, no
    // garrison coming, and nothing on the far side worth the march: it stays,
    // and if it stays long enough it stops being a band at all.
    //
    // Only a band that could actually found something, and only until this
    // campaign has had its one court. Both halves are load-bearing rather than
    // decorative: ownerless ground is where §112's burn-out does NOT reach, so
    // anything parked there is parked for good, and a parked band holds one of
    // the eight ownerless-host slots `raiseRising` allows the whole world.
    // Stragglers wander on exactly as they did, and once the robbers have
    // risen everybody reverts to the old rule — which is why the balance
    // harness cannot tell this section is here.
    if (here && canSettleWaste(ctx, a, here)) continue;
    const dists = bfsDistances(ctx, a.prov, () => true, 8);
    let best = 0, bestDist = Infinity;
    for (let i = 1; i < g.provinces.length; i++) {
      const p = g.provinces[i];
      if (!p || p.impassable || p.controller === 'REB') continue;
      const d = dists.has(i) ? dists.get(i) : Infinity;
      if (d < bestDist) { bestDist = d; best = i; }
    }
    if (best) issueMove(ctx, a, best);
  }
}

// Credit a court can service (SPEC §284): the next loan's interest, with
// the ones already owed, must stay under a quarter of its income. A rising
// that earns a talent a month used to take three loans and pay nine a month
// in interest on them, which is not a war chest but the bankruptcy itself.
function canBorrow(t) {
  const loans = num(t.loans);
  return loans < 3 && num(t.income) * 0.25 >= LOAN_INTEREST_PER_MONTH * (loans + 1);
}

// Wartime credit: borrow when the campaign chest runs dry (never past 3 loans
// — the AI keeps headroom the player may spend to 5), settle debts in plenty.
function aiLoans(ctx, tag) {
  const t = ctx.game.tags[tag];
  if (!t) return;
  if (num(t.treasury) > 400 && num(t.loans) > 0) {
    t.treasury = num(t.treasury) - LOAN_SIZE;
    t.loans = num(t.loans) - 1;
    return;
  }
  const atWar = (t.atWarWith || []).some((e) => ctx.game.tags[e] && ctx.game.tags[e].alive);
  if (atWar && num(t.treasury) < -50 && canBorrow(t)) {
    t.treasury = num(t.treasury) + LOAN_SIZE;
    t.loans = num(t.loans) + 1;
  }
}

// Historical stormings: once the breach is wide (>= 2) and the besiegers can
// soak the blood price (3x the garrison), the AI assaults rather than let a
// long siege stall out.
function aiAssaults(ctx, tag) {
  const g = ctx.game;
  for (let i = 1; i < g.provinces.length; i++) {
    const p = g.provinces[i];
    if (!p || !p.siege || p.siege.by !== tag) continue;
    if (num(p.siege.breach) < 2) continue;
    const info = assaultInfo(ctx, p, tag);
    if (!info.can) continue;
    if (info.besiegerMen < 3 * Math.max(1, num(p.garrison))) continue;
    doAssault(ctx, p, tag);
  }
}

function aiSpendPoints(ctx, tag) {
  const t = ctx.game.tags[tag];
  if (!t || !t.points) return;
  // A settled court is worth keeping settled (SPEC §284): the AI buys back to
  // +1 whenever it can, and on to +2 once governance is plentiful — the
  // player sits at +3 while the old AI sat at +1 and bled unrest for it.
  if (t.stability < 1 && num(t.points.gov) >= 100) { t.points.gov -= 75; t.stability = clamp(t.stability + 1, -3, 3); }
  else if (t.stability < 2 && num(t.points.gov) >= 250) { t.points.gov -= 75; t.stability = clamp(t.stability + 1, -3, 3); }
  if (num(t.manpower) < num(t.maxManpower) * 0.2 && num(t.points.mar) >= 100 && reservesTerms(ctx, tag).can) {
    t.points.mar -= 50;
    callReservesCore(ctx, tag);
  }
}

// Peacetime statecraft: the AI assimilates its conquests exactly like the
// player — lowering autonomy with spare governance, converting the biggest
// wrong-faith province with spare influence, drilling when flush at war.
// One act per pool per month, always keeping a reserve for the basics.
function aiIntegration(ctx, tag) {
  const g = ctx.game;
  const t = g.tags[tag];
  if (!t || !t.points) return;
  if (num(t.points.gov) >= 125) {
    let best = null;
    for (let i = 1; i < g.provinces.length; i++) {
      const p = g.provinces[i];
      if (!p || p.impassable || p.owner !== tag || p.controller !== tag) continue;
      const au = num(p.autonomy, 0.25);
      if (au > 0.3 && (!best || au > num(best.autonomy, 0)) && establishRuleTerms(ctx, p).can) best = p;
    }
    const terms = best ? establishRuleTerms(ctx, best) : null;
    if (best && num(t.points.gov) >= terms.cost + 100) {
      t.points.gov -= terms.cost;
      applyEstablishRule(ctx, best);
    }
  }
  // Integration (SPEC §56): with governance to spare, the AI runs the
  // program in its most valuable restless province — the only tool it has
  // where missionary conversion is era-gated off.
  if (num(t.points.gov) >= 150) {
    let best = null;
    for (let i = 1; i < g.provinces.length; i++) {
      const p = g.provinces[i];
      if (!p || p.impassable || p.owner !== tag || p.controller !== tag) continue;
      if (p.integrating || num(p.integration) >= 1) continue;
      const tension = popTotal(p) > 0 ? popTension(ctx, p, t) : null;
      if (!tension || (tension.minority + tension.foreignCulture) < 0.15) continue;
      if (!best || devTotal(p) > devTotal(best)) best = p;
    }
    if (best) {
      t.points.gov -= 25;
      best.integrating = { by: tag, monthsLeft: 12 };
      best.modifiers = (best.modifiers || []).filter((m) => m && m.id !== 'reforms_resented');
      best.modifiers.push({ id: 'reforms_resented', name: 'Reforms Resented', months: 12, effects: { unrest: 1 } });
    }
  }
  if (num(t.points.infl) >= 100 && t.religion && mechanicOn(ctx, 'conversion')) {
    let best = null;
    for (let i = 1; i < g.provinces.length; i++) {
      const p = g.provinces[i];
      if (!p || p.impassable || p.owner !== tag || p.controller !== tag) continue;
      if (p.religion === t.religion || p.conversion) continue;
      if (!best || devTotal(p) > devTotal(best)) best = p;
    }
    if (best) {
      t.points.infl -= 50;
      best.conversion = { by: tag, monthsLeft: 12 };
      best.modifiers = (best.modifiers || []).filter((m) => m && m.id !== 'religious_tension');
      best.modifiers.push({ id: 'religious_tension', name: 'Religious Tension', months: 12, effects: { unrest: 3 } });
    }
  }
  const atWar = (t.atWarWith || []).some((e) => g.tags[e] && g.tags[e].alive);
  if (atWar && num(t.points.mar) >= 150
      && !(t.modifiers || []).some((m) => m && m.id === 'drilled_ranks')) {
    t.points.mar -= 50;
    t.modifiers.push({ id: 'drilled_ranks', name: 'Drilled Ranks', months: 18, effects: { disciplineMult: 1.05 } });
  }
}

// Reciprocity: an ally whose opinion of the player has sunk below -25 walks
// away from the alliance (breakAllianceCore handles the mutual removal and
// the player's -50 opinion of the deserter).
function aiDiploReciprocity(ctx, tag) {
  const g = ctx.game;
  const t = g.tags[tag];
  const player = g.playerTag;
  if (!t || !player || tag === player || !g.tags[player]) return;
  if ((t.allies || []).indexOf(player) < 0) return;
  if (num(t.opinion && t.opinion[player]) >= -25) return;
  if (breakAllianceCore(ctx, tag, player)) {
    ctx.bus.emit('notify', {
      title: 'Alliance broken',
      text: (t.name || tag) + ' renounces its alliance with us — our standing at their court has sunk too low.',
      type: 'bad',
    });
  }
}

function runTagAI(ctx, tag) {
  const g = ctx.game;
  const t = g.tags[tag];
  aiSpendPoints(ctx, tag);
  aiIntegration(ctx, tag);
  aiLoans(ctx, tag);
  const enemies = (t.atWarWith || []).filter((e) => g.tags[e] && g.tags[e].alive);
  const hints = (ctx.bookmark && ctx.bookmark.aiHints && ctx.bookmark.aiHints[tag]) || {};
  // Peace keeps half the wartime establishment under arms — no nation stands
  // naked just because nobody has attacked it yet (v2.1 harness finding).
  const rearmingAtPeace = !enemies.length && hints.threatRearm
    && g.flags && g.flags.postwarRearmament;
  try { aiUpkeep(ctx, tag, enemies.length > 0); } catch (e) { warnOnce('upkeep:' + tag, 'upkeep AI failed for', tag, e); }
  const budget = courtBudget(ctx, tag);
  const preparing = budget.priority === 'military' || budget.priority === 'defense';
  aiRecruit(ctx, tag, hints, enemies.length || rearmingAtPeace || preparing ? 1 : 0.5);
  aiShedUnaffordable(ctx, tag);
  // The sea has its own clock (SPEC §82): an armada mid-crossing keeps
  // sailing even after a peace or under a scripted lull — passivity plans
  // nothing NEW, and peace turns the fleets for home inside the module.
  try { aiNavalOperation(ctx, tag, hasAiPassive(ctx, tag)); } catch (e) { warnOnce('naval:' + tag, 'naval operation failed for', tag, e); }
  // Trade (SPEC §292): merchants built and posted, squadrons set to guard the
  // lanes, raid the enemy's, or hunt the raiders in our own.
  try { aiTrade(ctx, tag, { passive: hasAiPassive(ctx, tag) }); } catch (e) { warnOnce('trade:' + tag, 'trade AI failed for', tag, e); }
  // A court at peace holds its garrisons and waits — unless rebels hold its
  // towns or march on its land (SPEC §284): the planner hunts them exactly as
  // it would a foreign army, because an occupied province is lost income and
  // a rising left alone is how a realm unravels.
  if (!enemies.length && !rebelsOnOurLand(ctx, tag)) return;
  // Storming an already-invested fortress is siege prosecution, not a new
  // offensive — it runs even under aiPassive so scripted lulls don't freeze
  // half-finished sieges forever.
  aiAssaults(ctx, tag);
  // Armies hold, no new offensives — but an army that would be destroyed
  // where it stands still steps aside (SPEC §284).
  if (hasAiPassive(ctx, tag)) { planWar(ctx, tag, { passive: true }); return; }
  // The field is the war planner's (SPEC §284): what each army is for is
  // decided by what it buys in war score — relief, recovery, a battle the
  // forecast says it wins, a siege nobody can break — not by one stack
  // marching at the nearest cheap province.
  planWar(ctx, tag);
}

// The walls and the fleet in peace and war (SPEC §293). At war, or with
// rebels on our land, every mothballed fort is manned and every squadron laid
// up is recommissioned. At peace a fort deep inside the realm is mothballed
// (no court but ours, our clients or our overlord borders it), the capital's
// excepted; a court in the red mothballs its border forts too, and lays up
// the squadrons idle in its harbors. A court back in surplus recommissions.
export function aiUpkeep(ctx, tag, atWar) {
  const g = ctx.game;
  const t = g.tags[tag];
  if (!t || !t.alive || tag === 'REB') return;
  const danger = atWar || rebelsOnOurLand(ctx, tag);
  const broke = num(t.income) < num(t.expenses) && num(t.treasury) < 50;
  const cap = capitalProvince(ctx, tag);
  for (let i = 1; i < g.provinces.length; i++) {
    const p = g.provinces[i];
    if (!p || p.owner !== tag || p.controller !== tag || p.siege || !((p.fort | 0) > 0)) continue;
    if (danger) {
      if (p.mothballed) mothballFortCore(ctx, tag, i, false);
      continue;
    }
    if (p.mothballed || (cap && cap.id === i)) continue;
    if (broke || !fortOnBorder(ctx, tag, i)) mothballFortCore(ctx, tag, i, true);
  }
  const fleets = Object.values(g.fleets || {}).filter((f) => f && f.tag === tag && f.ships > 0);
  if (!fleets.length) return;
  if (danger) {
    for (const f of fleets) if (f.laidUp) layUpCore(ctx, tag, f, false);
    return;
  }
  if (broke) {
    for (const f of fleets) {
      if (f.laidUp || f.mission || (f.path && f.path.length)) continue;
      layUpCore(ctx, tag, f, true);
    }
    return;
  }
  // back in surplus: recommission while the books can carry the full upkeep
  let spare = num(t.income) - num(t.expenses);
  if (num(t.treasury) < 150) return;
  for (const f of fleets) {
    if (!f.laidUp) continue;
    const extra = fleetUpkeep(ctx, f) * (1 / LAID_UP_UPKEEP - 1);
    if (spare < 3 * extra) continue;
    if (layUpCore(ctx, tag, f, false).ok) spare -= extra;
  }
}

function rebelsOnOurLand(ctx, tag) {
  const g = ctx.game;
  for (const id in g.armies) {
    const a = g.armies[id];
    if (!a || a.tag !== 'REB' || a.men <= 0) continue;
    const p = ctx.byId(a.prov);
    if (p && p.owner === tag) return true;
  }
  for (let i = 1; i < g.provinces.length; i++) {
    const p = g.provinces[i];
    if (p && p.owner === tag && p.controller === 'REB') return true;
  }
  return false;
}

// The second look (SPEC §284): between monthly councils a court at war with
// a human re-reads the field every five days, so it answers a march the week
// it starts. Wars between AI courts only are looked at again mid-month — a
// long all-AI century spends its time where a player can see it. Scripted
// lulls (aiPassive) only step aside, as in the monthly pass.
export function runTacticalAI(ctx) {
  const g = ctx.game;
  const midMonth = g.date.d === 16;
  for (const tag of Object.keys(g.tags)) {
    const t = g.tags[tag];
    if (!t || !t.alive || !t.ai || tag === 'REB') continue;
    const foes = (t.atWarWith || []).filter((e) => g.tags[e] && g.tags[e].alive);
    if (!foes.length) continue;
    if (!midMonth && !foes.some((e) => isHumanChair(g, e))) continue;
    try { planWar(ctx, tag, { passive: hasAiPassive(ctx, tag) }); } catch (e) { warnOnce('plan:' + tag, 'war planner failed for', tag, e); }
  }
}

// Opportunistic wars (monthly). A stable, unengaged AI power that despises a
// weaker neighbor — especially one already bleeding in another war — may
// strike. Gated hard: strength ratio, opinion, stability, and a dice roll, so
// peace is the norm and a war of opportunity is an event.
function aiConsiderWar(ctx, tag) {
  const g = ctx.game;
  const t = g.tags[tag];
  if (!t || t.overlord) return; // clients follow their overlord to war, never lead
  if (courtBudget(ctx, tag).priority === 'recovery') return;
  if (hasTagEffect(ctx, tag, 'noOpportunisticWars')) return;
  if ((t.atWarWith || []).some((e) => g.tags[e] && g.tags[e].alive)) return;
  // Wars of opportunity want a settled court (stability >= 1); a war on the
  // era's standing rival (SPEC §73) is the one adventure a merely-unshaken
  // court (>= 0) will still ride out for.
  if (num(t.warExhaustion) > 5 || num(t.stability) < 0) return;
  if (num(t.aggression) > 40) return; // the world is watching: digest first
  const strength = (k) => armiesOf(ctx, k).reduce((s, a) => s + num(a.men), 0) + num(g.tags[k].manpower) * 0.5;
  const myMen = strength(tag);
  if (myMen <= 0) return;
  // Realms adjacent to ours, by province adjacency.
  const nbTags = new Set();
  for (let i = 1; i < g.provinces.length; i++) {
    const p = g.provinces[i];
    if (!p || p.impassable || p.owner !== tag) continue;
    const set = ctx.geom && ctx.geom.neighbors ? ctx.geom.neighbors[i] : null;
    if (!set) continue;
    for (const nb of set) {
      const q = ctx.byId(nb);
      if (q && !q.impassable && q.owner !== tag && g.tags[q.owner]) nbTags.add(q.owner);
    }
  }
  for (const tgt of nbTags) {
    if (tgt === 'REB') continue;
    const e = g.tags[tgt];
    if (!e || !e.alive) continue;
    const plan = courtWarPlan(ctx, tag, tgt);
    if (plan.wanted && !plan.ready) continue;
    if (!plan.wanted && myMen < 8000) continue;
    if (truceActive(ctx, tag, tgt)) continue;
    if (recognized(ctx, tag, tgt)) continue; // a recognized peace is not raided (SPEC §96)
    if ((t.allies || []).indexOf(tgt) >= 0 || e.overlord === tag || t.overlord === tgt) continue;
    // A court does not raid a realm whose independence it has pledged, or one
    // that has pledged its own (SPEC §224). Without this the Arab League's
    // joint defence read as a target list: every member was a neighbour, every
    // member guaranteed every other, and the pact's own signatories opened
    // wars of opportunity on each other that the pact then called the rest of
    // the bloc into on both sides.
    if ((t.guarantees || []).indexOf(tgt) >= 0 || (e.guarantees || []).indexOf(tag) >= 0) continue;
    // A disputed throne is its own invitation (SPEC §98): a court that holds a
    // succession claim rides for it whatever it thinks of the neighbors —
    // wars of succession were fought between houses that liked each other.
    const succession = successionClaim(ctx, tag, tgt);
    if (!succession && !plan.wanted && opinionOf(ctx, tag, tgt) > -50) continue;
    const rival = areRivals(ctx, tag, tgt);
    if (!succession && !rival && num(t.stability) < 1) continue; // only the old enmity moves an unsettled court
    const busyElsewhere = (e.atWarWith || []).some((x) => g.tags[x] && g.tags[x].alive);
    const enemyMen = strength(tgt);
    const ratio = enemyMen > 0 ? myMen / enemyMen : 99;
    const pers = personality(ctx, tag);
    // A ponderous empire moves only for a sure thing; a firebrand jumps early
    // — and against the era's standing rival the bar drops a notch: these are
    // the wars both courts have been drilling for.
    // …and the standing of the two courts tunes the same margin (SPEC §165):
    // a border kingdom with a lucky levy does not treat an empire as a fair
    // fight just because this season's muster says so, and a great power does
    // not agonise over a minor. Clamped to ±55%/−15% inside `deference`, so it
    // can only lean on the judgement below, never replace it.
    const needed = (pers.ponderous ? 1.9 : 1.6) * (0.7 + 0.3 * num(pers.caution, 1))
      * (rival ? num(B(ctx, 'rivalRatioMult', 0.85)) : 1)
      * (succession ? 0.85 : 1) // a claim is worth a slightly thinner margin
      * deference(ctx, tag, tgt)
      // …and a realm the great powers have started calling a problem (SPEC
      // §170) is one they will move against on a thinner margin than they
      // would otherwise accept. `attentionThreat` returns exactly 1 for every
      // court except the player's, and exactly 1 for a player who has taken
      // nothing from anybody — so a quiet campaign runs on the numbers this
      // line had before the file existed.
      / attentionThreat(ctx, tgt)
      // …and a state whose desert hums (SPEC §182) is one nobody starts a
      // war of opportunity against on the old arithmetic. Zero everywhere
      // until the one arc that sets it; scripted declarations never ask.
      * (1 + 0.6 * resolveTagAdd(ctx, tgt, 'deterrent'));
    if (!(ratio >= needed || (busyElsewhere && ratio >= needed * 0.75))) continue;
    if (!ctx.rng.chance((plan.wanted ? 0.3 : succession ? 0.12 : 0.08) * num(pers.aggression, 1))) continue;
    const cb = casusBelli(ctx, tag, tgt);
    t.stability = clamp(num(t.stability) - (cb ? (cb.type === 'claim' ? 0 : 1) : 2), -3, 3);
    declareWar(ctx, tag, tgt, null, cb || 'conquest');
    return; // at most one declaration a month, per power
  }
}

// The yoke thrown off (SPEC §61). An AI client that despises its overlord
// (opinion <= revoltOpinion), with the strength to dare — its own host plus
// every fellow client angry enough to seize the moment — severs the bond and
// declares its war of independence. The severing is immediate: they ARE free
// unless the overlord wins the war and puts the yoke back on at the table
// (the subjugation clause). Works against AI and human overlords alike.
function vassalIndependence(ctx) {
  const g = ctx.game;
  const V = ctx.DEFINES.VASSALS || {};
  const strength = (k) => armiesOf(ctx, k).reduce((s, a) => s + num(a.men), 0) + num(g.tags[k].manpower) * 0.5;
  for (const k of Object.keys(g.tags)) {
    const t = g.tags[k];
    if (!t || !t.alive || !t.ai || !t.overlord) continue;
    const lordTag = t.overlord;
    const lord = g.tags[lordTag];
    if (!lord || !lord.alive) continue;
    if (opinionOf(ctx, k, lordTag) > num(V.revoltOpinion, -75)) continue;
    if ((t.atWarWith || []).some((e) => g.tags[e] && g.tags[e].alive)) continue;
    if (truceActive(ctx, k, lordTag)) continue;
    // Fellow clients angry enough to rise with them.
    const coRebels = vassalsOf(ctx, lordTag).filter((v) => {
      if (v === k) return false;
      const vt = g.tags[v];
      return vt && vt.ai && opinionOf(ctx, v, lordTag) < num(V.loyalOpinion, -25)
        && !(vt.atWarWith || []).some((e) => g.tags[e] && g.tags[e].alive);
    });
    let ours = strength(k);
    for (const v of coRebels) ours += strength(v);
    for (const sponsor of courtIndependenceSupport(ctx, k)) if (!coRebels.includes(sponsor)) ours += strength(sponsor);
    if (ours < strength(lordTag) * num(V.revoltStrength, 0.4)) continue;
    // a client as large as its lord is readier to dare (SPEC §298)
    const rise = t.chafe && t.chafe.by === lordTag ? Math.max(1, num(t.chafe.rise, 1)) : 1;
    if (!ctx.rng.chance(Math.min(1, num(V.revoltChance, 0.04) * rise))) continue;
    // The bond breaks first — free courts declare, clients cannot.
    t.overlord = null;
    for (const v of coRebels) g.tags[v].overlord = null;
    const war = declareWar(ctx, k, lordTag,
      (t.name || k) + '’s War of Independence', 'independence');
    if (war) {
      honorCourtIndependence(ctx, k, war);
      for (const v of coRebels) {
        if (war.attackers.indexOf(v) >= 0 || war.defenders.indexOf(v) >= 0) continue;
        war.attackers.push(v);
        for (const d of war.defenders) {
          const vt = g.tags[v], dt = g.tags[d];
          if (vt && vt.atWarWith.indexOf(d) < 0) vt.atWarWith.push(d);
          if (dt && dt.atWarWith.indexOf(v) < 0) dt.atWarWith.push(v);
        }
      }
      if (lordTag === g.playerTag) {
        ctx.bus.emit('notify', {
          title: 'The clients rise!',
          text: (t.name || k) + (coRebels.length ? ' and ' + coRebels.map((v) => (g.tags[v] && g.tags[v].name) || v).join(', ') : '')
            + ' cast off our yoke and declare independence. Win this war and the subjugation clause at the table can bind them again.',
          type: 'war',
        });
      }
      return; // one rising a month is plenty
    }
    // The declaration failed (a truce surfaced): restore the bond.
    t.overlord = lordTag;
    for (const v of coRebels) g.tags[v].overlord = lordTag;
  }
}

// The coalition marches (SPEC §21 extended). Against a HUMAN conqueror whose
// infamy has leagued the world together, the coalition does not wait to be
// attacked: once its combined strength clearly overmatches the expander, it
// declares a punitive war of its own. AI expanders keep the old
// defensive-only coalition — their conquests are the scripted arcs' business,
// and all-AI harness runs must not unmake history.
function coalitionPunitiveWars(ctx) {
  const g = ctx.game;
  const bal = ctx.DEFINES.BALANCE || {};
  const humans = (Array.isArray(g.humanTags) && g.humanTags.length ? g.humanTags : [g.playerTag])
    .filter((k) => g.tags[k] && g.tags[k].alive && !g.tags[k].ai);
  const strength = (k) => armiesOf(ctx, k).reduce((s, a) => s + num(a.men), 0) + num(g.tags[k].manpower) * 0.5;
  for (const target of humans) {
    const t = g.tags[target];
    if (!coalitionAgainst(ctx, target).length) continue;
    const free = coalitionAgainst(ctx, target).filter((k) => {
      const m = g.tags[k];
      if (!m || !m.alive || m.overlord) return false;
      if (truceActive(ctx, k, target)) return false;
      if (recognized(ctx, k, target)) return false; // a recognized peace holds (SPEC §96)
      if ((m.atWarWith || []).some((e) => g.tags[e] && g.tags[e].alive)) return false; // busy courts sit out
      return true;
    });
    if (free.length < 2) continue; // a league of one is just a war
    let ours = 0, leader = free[0];
    for (const m of free) {
      const s = strength(m);
      ours += s;
      if (s > strength(leader)) leader = m;
    }
    if (ours < strength(target) * num(bal.coalitionStrength, 1.2)) continue;
    if (!ctx.rng.chance(num(bal.coalitionChance, 0.1))) continue;
    const war = declareWar(ctx, leader, target,
      'The Coalition against ' + (t.name || target), 'coalition');
    if (war) return; // one league a month is plenty
  }
}

// Great-power containment (SPEC §21 extended). The era's ponderous empires
// watch the HUMAN player's share of the settled world's development. Past
// containDevShare their courts sour month by month; past containWarShare a
// watching power that is not hopelessly outmatched may open a war of
// containment — the ratio gates that protect ordinary neighbors do not
// protect a hegemon-in-the-making. This is the answer to "beat the scripted
// enemy, then snowball unopposed."
function hegemonContainment(ctx) {
  const g = ctx.game;
  const bal = ctx.DEFINES.BALANCE || {};
  const player = g.playerTag;
  const pt = g.tags[player];
  // The gate is that a HUMAN IS PLAYING, not that the human is the hegemon.
  //
  // §59 wrote it the second way — `pt.ai` returned early, and `mine` counted
  // only the player's own bloc — so an AI that ran away with the world was
  // never measured and never contained. That is not a harness concern, it is
  // the game: a player who is Israel in 1948 watches a Ba'athist Iraq eat the
  // whole Near East with every ponderous court in the world doing nothing,
  // because containment was only ever looking at Israel.
  //
  // Keeping the check here preserves exactly what §59 was protecting:
  // autorun makes every tag AI (`game.tags[playable].ai = true`), so no
  // all-AI history can fire this and every accepted anomaly family stands.
  if (!pt || !pt.alive || pt.ai) return;

  // Attribute every province to its BLOC — a client's development counts for
  // its overlord, which is how a hegemon actually grows.
  const blocOf = (tag) => {
    const t = g.tags[tag];
    return (t && t.overlord && g.tags[t.overlord] && g.tags[t.overlord].alive) ? t.overlord : tag;
  };
  const bloc = Object.create(null);
  let world = 0;
  for (let i = 1; i < g.provinces.length; i++) {
    const p = g.provinces[i];
    const o = g.tags[p && p.owner];
    if (!p || p.impassable || !o || !o.alive) continue;
    // Levy-weighted (SPEC §173): the census counts the world the wars are
    // fought with. Un-weighted, the owned west would grow the denominator by
    // a third and quietly loosen a tuned anti-snowball lever — a player's
    // share of the settled world must mean what it meant before the west
    // had owners.
    const d = devTotal(p) * levyOf(p);
    world += d;
    const root = blocOf(p.owner);
    bloc[root] = num(bloc[root]) + d;
  }
  if (!(world > 0)) return;
  if (!g.flags) g.flags = {};

  // EVERY bloc over the line, not merely the biggest. The threshold is a
  // share of the world (0.25), so more than one realm can be over it at once,
  // and "the largest" is the wrong question: a human at 30% beside a Rome at
  // 40% is still a hegemon-in-the-making and §59 contained it. Contain them
  // all, strongest first, and let the one-war-a-month cap below do the rest.
  const over = Object.keys(bloc)
    .filter((k) => k !== 'REB' && k !== 'WASTE' && g.tags[k] && g.tags[k].alive)
    .map((k) => ({ tag: k, share: bloc[k] / world }))
    .filter((r) => r.share >= num(bal.containDevShare, 0.25))
    .sort((a, b) => b.share - a.share);
  if (!over.length) {
    delete g.flags.containmentWatch;
    delete g.flags.containmentSeen;
    return;
  }
  g.flags.containmentWatch = true;
  const seen = Array.isArray(g.flags.containmentSeen) ? g.flags.containmentSeen : [];
  g.flags.containmentSeen = seen;

  const P = ctx.DEFINES.PERSONALITIES || {};
  for (const { tag: hegemon, share } of over) {
    if (containOne(hegemon, share)) return; // one hegemon war a month, world-wide
  }
  return;

  // Returns true when it has spent this month's single containment war.
  function containOne(hegemon, share) {
    const ht = g.tags[hegemon];
    const watchers = [];
    for (const k of Object.keys(g.tags)) {
      if (k === hegemon || k === 'REB') continue;
      const o = g.tags[k];
      if (!o || !o.alive || !o.ai) continue;        // the human is never conscripted as a watcher
      if (!(P[k] && P[k].ponderous)) continue;
      if (o.overlord === hegemon || ht.overlord === k) continue;
      if ((ht.allies || []).indexOf(k) >= 0) continue;
      watchers.push(k);
    }
    if (!watchers.length) return false;
    if (seen.indexOf(hegemon) < 0) {
      seen.push(hegemon);
      ctx.bus.emit('notify', {
        title: 'The powers take notice',
        text: hegemon === player
          ? 'Our realm now spans ' + Math.round(share * 100) + '% of the settled world. '
            + 'In the courts of the great powers they have begun to speak of containment.'
          : (ht.name || hegemon) + ' now spans ' + Math.round(share * 100) + '% of the settled '
            + 'world. In the courts of the great powers they have begun to speak of containment.',
        type: 'bad',
      });
    }
    for (const k of watchers) addOpinion(ctx, k, hegemon, -num(bal.containOpinionDrift, 2));
    if (share < num(bal.containWarShare, 0.32)) return false;
    const strength = (k) => armiesOf(ctx, k).reduce((s, a) => s + num(a.men), 0) + num(g.tags[k].manpower) * 0.5;
    for (const k of watchers) {
      const o = g.tags[k];
      if ((o.atWarWith || []).some((e) => g.tags[e] && g.tags[e].alive)) continue;
      if (truceActive(ctx, k, hegemon)) continue;
      if (recognized(ctx, k, hegemon)) continue; // ...including against the hegemon
      if (num(o.stability) < 0 || num(o.warExhaustion) > 8) continue;
      if (strength(k) < strength(hegemon) * 0.7) continue; // not suicidal, merely resolved
      if (!ctx.rng.chance(num(bal.containChance, 0.06) * num(personality(ctx, k).aggression, 1))) continue;
      declareWar(ctx, k, hegemon, (o.name || k) + '’s War of Containment', 'containment');
      return true;
    }
    return false;
  }
}

function blankAiDeal(enemyTag) {
  const deal = {
    provinces: [], gold: 0, humiliate: false, subjugate: false, unifyCrown: false,
    reparations: false, release: [], transferVassals: [],
  };
  if (enemyTag) deal.enemy = enemyTag;
  return deal;
}

function copyAiDeal(deal) {
  return {
    ...deal,
    provinces: (deal.provinces || []).slice(),
    release: (deal.release || []).slice(),
    transferVassals: (deal.transferVassals || []).slice(),
  };
}

// Test one additional clause through the same validator the player's table
// uses. A planner never gets a private discount, ignores the dismemberment
// cap, or submits a term the scoped congress does not own.
function legalAiCandidate(ctx, war, winner, budget, candidate, kept) {
  const ev = evaluatePeaceDeal(ctx, war, winner, candidate);
  if (!ev.acceptable || ev.cost > budget || (kept && !kept(ev))) return null;
  return { deal: candidate, ev };
}

function provincePreference(a, b) {
  const rank = (row) => row.goalAligned ? 0
    : row.discount === 'claim' ? 1 : row.discount === 'faith' ? 2 : row.goalReason ? 4 : 3;
  return rank(a) - rank(b)
    || (b.dev / Math.max(1, b.cost)) - (a.dev / Math.max(1, a.cost))
    || b.dev - a.dev
    || a.name.localeCompare(b.name);
}

function releasePreference(a, b) {
  const rank = (row) => row.kind === 'restore' ? 0 : row.kind === 'return' ? 1 : 2;
  return rank(a) - rank(b)
    || (b.dev / Math.max(1, b.cost)) - (a.dev / Math.max(1, a.cost))
    || a.cost - b.cost
    || a.name.localeCompare(b.name);
}

// One treaty mind for every AI peace path (SPEC §77). The court's temperament
// determines what victory means:
//   * a claimant or firebrand takes land;
//   * a wary/ponderous power dismantles rivals and containment targets;
//   * an overlord wins an independence war by restoring the yoke;
//   * spare score buys prestige, reparations and an indemnity.
// Every attempted addition is re-priced live, so mixed clauses share the
// ordinary war-score and development budgets.
export function buildAiPeaceDeal(ctx, war, winner, enemyTag, opts) {
  const info = peaceDealInfo(ctx, war, winner, enemyTag);
  const options = opts || {};
  const budget = Math.max(0, Math.min(num(info.myWs), num(options.budget, info.myWs)));
  let deal = blankAiDeal(enemyTag);
  if (budget <= 0) return deal;

  const pers = personality(ctx, winner);
  const rival = !!info.enemyLeader && areRivals(ctx, winner, info.enemyLeader);
  const cb = war.cb || '';
  const dismantle = !info.separate && !info.exit && (
    cb === 'containment' || cb === 'coalition'
    || (rival && (!!pers.ponderous || num(pers.caution, 1) >= num(pers.aggression, 1)))
  );

  const accept = (candidate, kept) => {
    const tested = legalAiCandidate(ctx, war, winner, budget, candidate, kept);
    if (!tested) return false;
    deal = tested.deal;
    return true;
  };
  const addProvince = (row) => {
    const candidate = copyAiDeal(deal);
    candidate.provinces.push(row.id);
    return accept(candidate, (ev) => ev.provinces.includes(row.id));
  };
  const addRelease = (row) => {
    const candidate = copyAiDeal(deal);
    candidate.release.push(row.tag);
    return accept(candidate, (ev) => ev.release.includes(row.tag));
  };
  const addTransfer = (row) => {
    const candidate = copyAiDeal(deal);
    candidate.transferVassals.push(row.tag);
    return accept(candidate, (ev) => ev.transferVassals.includes(row.tag));
  };

  // The crown war has one answer and every claimant wants it (SPEC §226): if
  // the score covers the whole kingdom, the kingdom is what the treaty says.
  // Nothing else on the table is worth a clause beside it, so this is decided
  // first and, when it takes, decided alone.
  if (info.canUnifyCrown && num(options.budget, 100) >= info.unifyCrownCost) {
    const candidate = copyAiDeal(deal);
    candidate.unifyCrown = true;
    // Let the treaty validator count enthusiasm even when military score alone falls short.
    const crown = legalAiCandidate(ctx, war, winner, info.unifyCrownCost, candidate, ev => ev.unifyCrown);
    if (crown) return crown.deal;
  }

  // An independence war has a political objective more exact than annexation.
  // Very aggressive courts also prefer a manageable client to many restive
  // provinces, but only when the yoke is cheap enough to be a plausible prize.
  const onDefendingSide = war.defenders.indexOf(winner) >= 0;
  const restoreYoke = cb === 'independence' && onDefendingSide && info.canSubjugate;
  const pressSuccession = cb === 'succession' && !onDefendingSide && info.canSubjugate;
  const seekSmallClient = !info.separate && !info.exit && info.canSubjugate
    && cb !== 'independence' && cb !== 'containment' && cb !== 'coalition'
    && cb !== 'holy' && cb !== 'liberation'
    && num(pers.aggression, 1) >= 1.25 && info.subjugateCost <= 60
    && budget >= info.subjugateCost + 10;
  if (restoreYoke || pressSuccession || seekSmallClient) {
    const candidate = copyAiDeal(deal);
    candidate.subjugate = true;
    accept(candidate, (ev) => ev.subjugate);
  }

  if (!deal.subjugate) {
    const provinces = (info.provinces || []).slice().sort(provincePreference);
    const releases = (info.releasable || []).slice().sort(releasePreference);
    const transfers = (info.transferableVassals || []).slice()
      .sort((a, b) => (b.dev / Math.max(1, b.cost)) - (a.dev / Math.max(1, a.cost))
        || a.cost - b.cost || a.name.localeCompare(b.name));

    if (dismantle) {
      // Restoration is legitimate statecraft; newly invented partition states
      // are reserved for explicit containment/coalition wars.
      const eligible = releases.filter((row) => row.kind !== 'create'
        || cb === 'containment' || cb === 'coalition');
      let freed = 0;
      for (const row of eligible) {
        if (addRelease(row) && ++freed >= (cb === 'containment' || cb === 'coalition' ? 2 : 1)) break;
      }
      if (transfers.length) addTransfer(transfers[0]);
      // A wary victor still presses clear claims and welcomes co-religionists;
      // it does not automatically swallow every alien occupation.
      const preferred = provinces.filter((row) => row.discount === 'claim' || row.discount === 'faith');
      for (const row of preferred) addProvince(row);
    } else {
      // A conqueror first takes the land its soldiers actually hold.
      for (const row of provinces) addProvince(row);
      if (transfers.length) addTransfer(transfers[0]);
      // With no cession available, an old court's restoration is a useful
      // lesser victory. Ordinary wars do not manufacture arbitrary new states.
      if (!deal.provinces.length && !deal.transferVassals.length) {
        const historic = releases.find((row) => row.kind !== 'create');
        if (historic) addRelease(historic);
      }
    }
  }

  // Cautious courts demand reliable income; bellicose courts demand public
  // submission. Rivals are humiliated whenever the remaining score permits.
  const tryReparations = () => {
    if (deal.reparations) return;
    const candidate = copyAiDeal(deal);
    candidate.reparations = true;
    accept(candidate, (ev) => ev.reparations);
  };
  const tryHumiliation = () => {
    if (deal.humiliate) return;
    const candidate = copyAiDeal(deal);
    candidate.humiliate = true;
    accept(candidate, (ev) => ev.humiliate);
  };
  if (num(pers.caution, 1) >= num(pers.aggression, 1)) tryReparations();
  if (rival || num(pers.aggression, 1) > 1.1) tryHumiliation();
  if (!deal.reparations) tryReparations();

  // Fill the last affordable part of the score with a rounded indemnity.
  if (info.maxGold >= info.goldStep) {
    const current = evaluatePeaceDeal(ctx, war, winner, deal);
    const spare = Math.max(0, budget - current.cost);
    let gold = Math.min(info.maxGold,
      Math.floor((spare * 100 / Math.max(1, info.goldCostPer100)) / info.goldStep) * info.goldStep);
    while (gold >= info.goldStep) {
      const candidate = copyAiDeal(deal);
      candidate.gold = gold;
      if (accept(candidate, (ev) => ev.gold > 0)) break;
      gold -= info.goldStep;
    }
  }
  return deal;
}

export function describeAiPeaceDeal(ctx, war, winner, deal) {
  const info = peaceDealInfo(ctx, war, winner, deal && deal.enemy);
  const ev = evaluatePeaceDeal(ctx, war, winner, deal);
  const clauses = [];
  if (ev.unifyCrown) clauses.push('the crown renounced and the whole kingdom surrendered');
  if (ev.subjugate) clauses.push('submission as a client kingdom');
  if (ev.provinces.length) {
    clauses.push('the cession of ' + ev.provinces.map((id) => {
      const p = ctx.byId(id);
      const name = (p && p.name) || ('#' + id);
      const to = ev.provinceTo && ev.provinceTo[id];
      const tt = to && ctx.game.tags[to];
      return to ? name + ' (to ' + ((tt && tt.name) || to) + ')' : name;
    }).join(', '));
  }
  for (const row of ev.releaseRows || []) {
    if (row.kind === 'return') clauses.push(row.name + '’s old lands returned');
    else if (row.kind === 'create') clauses.push('recognition of ' + row.name);
    else clauses.push('the restoration of ' + row.name);
  }
  for (const row of ev.transferRows || []) clauses.push('the fealty of ' + row.name);
  if (ev.reparations) clauses.push('two years of reparations');
  if (ev.humiliate) clauses.push('a public humiliation');
  if (ev.gold > 0) clauses.push(ev.gold + ' talents');
  return {
    info, ev,
    text: clauses.length ? clauses.join('; ') : 'a return to the old borders',
  };
}

// A rejected maximal demand can produce a real counteroffer rather than a
// red toast. The loser only pares back clauses the player actually proposed,
// preferring money and prestige costs to permanent losses of sovereignty.
export function buildAiCounteroffer(ctx, war, byTag, submitted) {
  const asked = submitted || {};
  const info = peaceDealInfo(ctx, war, byTag, asked.enemy);
  const budget = Math.max(0, num(info.myWs));
  if (budget <= 0) return null;
  let deal = blankAiDeal(asked.enemy);
  // Directed spoils survive the pare-back: whatever demanded provinces make
  // it into the counteroffer keep the client the player named for them
  // (evaluatePeaceDeal re-validates recipients live).
  if (asked.provinceTo && typeof asked.provinceTo === 'object') deal.provinceTo = { ...asked.provinceTo };
  const accept = (candidate, kept) => {
    const tested = legalAiCandidate(ctx, war, byTag, budget, candidate, kept);
    if (!tested) return false;
    deal = tested.deal;
    return true;
  };

  // Gold is the least politically damaging concession, so a solvent loser
  // offers as much of the requested indemnity as the victor's score supports.
  let gold = Math.min(info.maxGold, Math.max(0, num(asked.gold)));
  gold = Math.floor(gold / info.goldStep) * info.goldStep;
  while (gold >= info.goldStep) {
    const candidate = copyAiDeal(deal);
    candidate.gold = gold;
    if (accept(candidate, (ev) => ev.gold > 0)) break;
    gold -= info.goldStep;
  }
  if (asked.reparations) {
    const candidate = copyAiDeal(deal);
    candidate.reparations = true;
    accept(candidate, (ev) => ev.reparations);
  }
  if (asked.humiliate) {
    const candidate = copyAiDeal(deal);
    candidate.humiliate = true;
    accept(candidate, (ev) => ev.humiliate);
  }

  const provinceRows = (info.provinces || []).filter((row) => (asked.provinces || []).includes(row.id))
    .sort((a, b) => a.cost - b.cost || a.dev - b.dev || a.name.localeCompare(b.name));
  for (const row of provinceRows) {
    const candidate = copyAiDeal(deal);
    candidate.provinces.push(row.id);
    accept(candidate, (ev) => ev.provinces.includes(row.id));
  }
  const releaseRows = (info.releasable || []).filter((row) => (asked.release || []).includes(row.tag))
    .sort((a, b) => a.cost - b.cost || a.dev - b.dev || a.name.localeCompare(b.name));
  for (const row of releaseRows) {
    const candidate = copyAiDeal(deal);
    candidate.release.push(row.tag);
    accept(candidate, (ev) => ev.release.includes(row.tag));
  }
  const transferRows = (info.transferableVassals || [])
    .filter((row) => (asked.transferVassals || []).includes(row.tag))
    .sort((a, b) => a.cost - b.cost || a.dev - b.dev || a.name.localeCompare(b.name));
  for (const row of transferRows) {
    const candidate = copyAiDeal(deal);
    candidate.transferVassals.push(row.tag);
    accept(candidate, (ev) => ev.transferVassals.includes(row.tag));
  }
  if (asked.subjugate) {
    const candidate = copyAiDeal(deal);
    candidate.subjugate = true;
    accept(candidate, (ev) => ev.subjugate);
  }

  const ev = evaluatePeaceDeal(ctx, war, byTag, deal);
  return ev.acceptable && ev.cost > 0 ? deal : null;
}

export function sendAiCounteroffer(ctx, war, byTag, submitted) {
  if (!ctx.dynEvents || !war) return false;
  const deal = buildAiCounteroffer(ctx, war, byTag, submitted);
  if (!deal) return false;
  const summary = describeAiPeaceDeal(ctx, war, byTag, deal);
  const enemy = summary.info.enemyName || 'The enemy';
  const g = ctx.game;
  g.flags._dynEvN = num(g.flags._dynEvN, 0) + 1;
  const ev = {
    id: 'dyn_peace_counter_' + g.flags._dynEvN,
    title: 'Counteroffer from ' + enemy,
    desc: 'Their envoys refuse the full demand, but do not leave the hall. They offer '
      + summary.text + ' instead. This is the most our present position can compel.',
    forTag: g.playerTag,
    major: true,
    aiOption: 1,
    options: [
      {
        label: 'Accept the counteroffer',
        tooltip: 'The treaty is signed for ' + summary.text + '.',
        effects: () => {
          const live = g.wars.find((w) => w && w.id === war.id);
          if (!live) return;
          const priced = evaluatePeaceDeal(ctx, live, byTag, deal);
          if (priced.acceptable) executePeaceDeal(ctx, live, byTag, deal);
          else ctx.bus.emit('notify', {
            title: 'The offer has lapsed',
            text: 'The front changed before the seals were set. The envoys withdraw.',
            type: 'bad',
          });
        },
      },
      {
        label: 'Refuse — our full terms stand',
        tooltip: 'The war continues. Their court will not receive another mission for six months.',
        effects: () => {},
      },
    ],
  };
  ctx.dynEvents.set(ev.id, ev);
  fireEvent(ctx, ev);
  return true;
}

function separatePeaceThreshold(ctx, tag) {
  return clamp(Math.round(45 / Math.max(0.6, num(personality(ctx, tag).caution, 1))), 20, 60);
}

// A coalition member whose own fields are lost may knock at the victor's door
// without waiting for the player to discover the separate-peace chip.
function sendSeparatePeaceOffer(ctx, war, player) {
  const g = ctx.game;
  const congress = peaceDealInfo(ctx, war, player);
  if (congress.exit || congress.separateTargets.length < 2 || !ctx.dynEvents) return false;
  const rows = congress.separateTargets.slice().sort((a, b) => b.ws - a.ws);
  for (const row of rows) {
    const t = g.tags[row.tag];
    if (!t || !t.alive || !t.ai) continue;
    const weary = num(t.warExhaustion);
    // Same two roads, same asymmetry (SPEC §144). A member whose own fields
    // are genuinely lost (ws past its threshold) knocks whenever that happens.
    // The weariness clause fires at ws >= 0 — i.e. at a standing start — so
    // without a grace period a coalition member who arrived tired offers to
    // buy its way out of a war nobody has fought yet, for nothing.
    const graceMet = monthsBetween(war.started, g.date)
      >= num(B(ctx, 'warSueGraceMonths', 12));
    const beaten = row.ws >= separatePeaceThreshold(ctx, row.tag);
    if (!beaten && !(weary >= 15 && row.ws >= 0 && graceMet)) continue;
    const last = war._separateOfferCd && war._separateOfferCd[row.tag];
    if (last && monthsBetween(last, g.date) < 8) continue;
    const deal = buildAiPeaceDeal(ctx, war, player, row.tag);
    const summary = describeAiPeaceDeal(ctx, war, player, deal);
    if (!summary.ev.acceptable) continue;
    if (!war._separateOfferCd) war._separateOfferCd = {};
    war._separateOfferCd[row.tag] = { ...g.date };
    g.flags._dynEvN = num(g.flags._dynEvN, 0) + 1;
    const ev = {
      id: 'dyn_separate_peace_' + g.flags._dynEvN,
      title: (t.name || row.tag) + ' seeks a separate peace',
      desc: 'Its allies may fight on, but this court has had enough. Its envoy offers '
        + summary.text + ' and a five-year truce in exchange for leaving ' + war.name + '.'
        // A crown signs for the clients standing beside it (SPEC §265), so the
        // offer says whose war it ends — the collar chain goes home with it.
        + ((row.withNames && row.withNames.length)
          ? ' ' + row.withNames.join(', ') + ' leave under the same signature: a client'
            + ' follows its lord out of a war as it followed him in.'
          : ''),
      forTag: player,
      major: true,
      aiOption: 1,
      options: [
        {
          label: 'Let them leave the war',
          tooltip: 'Accept ' + summary.text + '; the rest of the coalition fights on.',
          effects: () => {
            const live = g.wars.find((w) => w && w.id === war.id);
            if (!live) return;
            const priced = evaluatePeaceDeal(ctx, live, player, deal);
            if (priced.acceptable) executePeaceDeal(ctx, live, player, deal);
            else ctx.bus.emit('notify', {
              title: 'The corridor closes',
              text: 'The battlefield changed before the separate treaty could be sealed.',
              type: 'bad',
            });
          },
        },
        {
          label: 'No — they answer with their allies',
          tooltip: 'The war continues against the whole coalition.',
          effects: () => {},
        },
      ],
    };
    ctx.dynEvents.set(ev.id, ev);
    fireEvent(ctx, ev);
    return true;
  }
  return false;
}

// In wars without a human belligerent, coalition members use the same
// bilateral ledger and treaty planner. One corridor may close per month.
function settleAiSeparatePeace(ctx, war) {
  const g = ctx.game;
  const leaders = [
    sideLeaderOf(ctx, war, war.attackers),
    sideLeaderOf(ctx, war, war.defenders),
  ].filter(Boolean);
  for (const winner of leaders) {
    const info = peaceDealInfo(ctx, war, winner);
    if (info.exit || info.separateTargets.length < 2) continue;
    const targets = info.separateTargets.slice().sort((a, b) => b.ws - a.ws);
    for (const row of targets) {
      const t = g.tags[row.tag];
      if (!t || !t.alive || !t.ai) continue;
      if (row.ws < separatePeaceThreshold(ctx, row.tag)
          && !(num(t.warExhaustion) >= 15 && row.ws >= 0)) continue;
      const last = war._aiSeparateCd && war._aiSeparateCd[row.tag];
      if (last && monthsBetween(last, g.date) < 8) continue;
      if (!war._aiSeparateCd) war._aiSeparateCd = {};
      war._aiSeparateCd[row.tag] = { ...g.date };
      const deal = buildAiPeaceDeal(ctx, war, winner, row.tag);
      const ev = evaluatePeaceDeal(ctx, war, winner, deal);
      if (!ev.acceptable) continue;
      executePeaceDeal(ctx, war, winner, deal);
      return true;
    }
  }
  return false;
}

// Peace feelers (monthly). A losing AI leader sues the player for peace — a
// nudge to open the dove dialog and dictate terms. Wars between two AI powers
// resolve themselves once one side clearly prevails or both sides tire.
// A winning enemy dictates (SPEC §33/§77): a dynamic event card carrying a
// personality-aware, fully priced package. Accept and the deal executes as if
// we had signed it at the table; refuse and the war goes on.
function sendUltimatum(ctx, w, leader, ws) {
  const g = ctx.game;
  if (!ctx.dynEvents) return;
  const lt = g.tags[leader];
  const deal = buildAiPeaceDeal(ctx, w, leader);
  const priced = describeAiPeaceDeal(ctx, w, leader, deal);
  if (!priced.ev.acceptable) return;
  const demandTxt = priced.text;
  g.flags._dynEvN = num(g.flags._dynEvN, 0) + 1;
  const ev = {
    id: 'dyn_ultimatum_' + g.flags._dynEvN,
    title: 'Terms from ' + (lt.name || leader),
    desc: 'Their herald reads the terms without looking up: ' + demandTxt + '. '
      + 'The war stands at ' + Math.round(ws) + '% against us. We may take these terms '
      + 'and end it — or send the herald home and trust the next campaign to answer him.',
    forTag: g.playerTag,
    major: true,
    options: [
      {
        label: 'Accept their terms',
        tooltip: 'The war ends on their terms: ' + demandTxt + '.',
        effects: () => {
          try { executePeaceDeal(ctx, w, leader, deal); } catch (e) { warnOnce('ultimatum-accept', 'ultimatum accept failed', e); }
        },
      },
      {
        label: 'Send the herald home',
        tooltip: 'The war goes on. They will not ask again soon.',
        effects: () => {},
      },
    ],
  };
  ctx.dynEvents.set(ev.id, ev);
  try { fireEvent(ctx, ev); } catch (e) { warnOnce('ultimatum', 'ultimatum card failed', e); }
}

function monthlyWarDiplomacy(ctx) {
  const g = ctx.game;
  const player = g.playerTag;
  for (const w of (g.wars || []).slice()) {
    if (!w || w.noNegotiation) continue;
    // Only a HUMAN holds up auto-settlement — if the player tag is
    // AI-driven (balance autoruns, an abandoned multiplayer realm), its wars
    // settle like anyone else's. ANY human belligerent counts (v5.8 fix):
    // a multiplayer guest's war must not settle behind their back either.
    const humans = (Array.isArray(g.humanTags) && g.humanTags.length ? g.humanTags : [player])
      .filter((t) => g.tags[t] && !g.tags[t].ai);
    // A client keeps no foreign policy (SPEC §248), so a human sitting in a
    // client's chair does not hold up its lord's war (SPEC §265): where the
    // lord stands on the same side, the lord signs, and the client is told.
    // Agrippa's Great Revolt used to run for as long as the campaign did,
    // because a client could not send envoys and the table would not settle
    // over a human.
    const speaksFor = (t) => {
      const c = g.tags[t];
      const lordTag = c && c.overlord;
      if (!lordTag || !g.tags[lordTag] || !g.tags[lordTag].alive) return false;
      const side = w.attackers.indexOf(t) >= 0 ? w.attackers : w.defenders.indexOf(t) >= 0 ? w.defenders : null;
      return !!side && side.indexOf(lordTag) >= 0;
    };
    const humanIn = humans.some((t) => (w.attackers.indexOf(t) >= 0 || w.defenders.indexOf(t) >= 0) && !speaksFor(t));
    const playerIn = humanIn && (w.attackers.indexOf(player) >= 0 || w.defenders.indexOf(player) >= 0)
      && g.tags[player] && !g.tags[player].ai && !speaksFor(player);
    if (humanIn && !playerIn) continue; // a guest's war: no auto-deal, their own cards come via MP
    if (playerIn) {
      const theirSide = w.attackers.indexOf(player) >= 0 ? w.defenders : w.attackers;
      const leader = sideLeaderOf(ctx, w, theirSide);
      if (!leader) continue;
      const lt = g.tags[leader];
      const ws = num(w.warscore && w.warscore[leader]);
      // The enemy is WINNING (SPEC §33): every eight months they send an
      // ultimatum card — accept their demands (they take what they hold, up
      // to their score) or fight on. Losing wars now have an exit the enemy
      // opens, not just the one the player begs for.
      if (ws >= 40) {
        if (w._demandCd && monthsBetween(w._demandCd, g.date) < 8) continue;
        w._demandCd = { ...g.date };
        sendUltimatum(ctx, w, leader, ws);
        continue;
      }
      // The enemy leader may still believe in the coalition while one of its
      // members has lost its own war. That member now comes to us directly.
      if (sendSeparatePeaceOffer(ctx, w, player)) continue;
      const sueAt = 15 / Math.max(0.5, num(personality(ctx, leader).caution, 1));
      // Two roads out, and only one of them is open on day one (SPEC §144).
      // A court being ROUTED (ws <= -40) may sue whenever the rout happens.
      // A court that is merely TIRED may not, until this war has actually run
      // — because `warExhaustion` is a standing quantity, not this war's
      // ledger, so a power that entered already weary from somewhere else
      // could declare a war and ask to be let out of it the following month.
      // The Seleucids did exactly that: their wars in 167 are scripted, which
      // bypasses the exhaustion gate on `aiConsiderWar`, so they arrived at 18
      // weariness, lost one skirmish, and sued.
      const grace = num(B(ctx, 'warSueGraceMonths', 12));
      const runFor = monthsBetween(w.started, g.date);
      const routed = ws <= -40;
      const weary = ws <= -10 && num(lt.warExhaustion) >= sueAt && runFor >= grace;
      if (!routed && !weary) continue;
      if (w._sueCd && monthsBetween(w._sueCd, g.date) < 6) continue;
      w._sueCd = { ...g.date };
      ctx.bus.emit('notify', {
        title: (lt.name || leader) + ' sues for peace',
        text: 'Their envoys ask what terms we would set. Open the war in the outliner to dictate them.',
        type: 'good',
      });
    } else {
      // Before the two leaders settle the whole war, let an exhausted member
      // leave through its own bilateral corridor.
      if (settleAiSeparatePeace(ctx, w)) continue;
      const attLead = sideLeaderOf(ctx, w, w.attackers);
      const defLead = sideLeaderOf(ctx, w, w.defenders);
      if (!attLead || !defLead) continue;
      const wsAtt = num(w.warscore && w.warscore[attLead]);
      const months = monthsBetween(w.started, g.date);
      // A war may carry its own settlement horizon (w.settleMonths): the
      // scripted conquest campaigns (the Rashidun wars for Iraq and the
      // Levant) are generational struggles that must not white-peace out on
      // the default three-year clock while history still expects Yarmouk,
      // Qadisiyyah and the fall of Ctesiphon. A decisive score still settles
      // any war early.
      // SPEC §275: the clients are asking. A petition does not end a war —
      // it moves the bar the lord's own council settles at, so each standing
      // petition buys the war a shorter clock and a smaller margin, and four
      // of them turn a decisive-score-or-three-years war into one that can
      // be closed on eighteen points in a year.
      const press = warPetitionPressure(ctx, w);
      const scoreBar = 50 - PETITION.scorePerPress * press;
      const monthBar = num(w.settleMonths, 36) - PETITION.monthsPerPress * press;
      if (Math.abs(wsAtt) < scoreBar && months < monthBar) continue;
      const winner = wsAtt >= 0 ? attLead : defLead;
      const deal = buildAiPeaceDeal(ctx, w, winner);
      const clientChair = (w.attackers.indexOf(player) >= 0 || w.defenders.indexOf(player) >= 0)
        && g.tags[player] && !g.tags[player].ai;
      const lordName = clientChair && g.tags[player].overlord
        ? ((g.tags[g.tags[player].overlord] || {}).name || g.tags[player].overlord) : '';
      executePeaceDeal(ctx, w, winner, deal);
      if (clientChair) {
        ctx.bus.emit('notify', {
          title: 'Our lord has signed',
          text: (w.name || 'The war') + ' is settled at ' + lordName + '\'s table, not ours — a client keeps '
            + 'no foreign policy. What our own standards held, we keep.',
          type: 'info',
        });
      }
    }
  }
}

// Public works (SPEC §284). The AI never built anything, so every court but
// the player's stood still in peacetime while the player's markets compounded.
// A solvent court now lays one work at a time: a market in its richest town,
// or a shrine where the streets are restless — only from a treasury that
// covers the work and a year of its own running costs besides, only with
// its books in the black, and never with a war on.
function aiBuild(ctx, tag) {
  const g = ctx.game;
  const t = g.tags[tag];
  if (!t) return;
  if ((t.atWarWith || []).some((e) => g.tags[e] && g.tags[e].alive)) return;
  if (num(t.income) < num(t.expenses)) return;
  const B2 = ctx.DEFINES.BUILDINGS || {};
  const budget = courtBudget(ctx, tag);
  const reserve = Math.max(30, num(t.expenses) * 6, num(budget.reserve));
  let busy = false;
  let market = null, shrine = null;
  for (let i = 1; i < g.provinces.length; i++) {
    const p = g.provinces[i];
    if (!p || p.impassable || p.owner !== tag) continue;
    if (p.construction) { busy = true; break; }
    if (p.controller !== tag || p.siege) continue;
    const has = (k) => Array.isArray(p.buildings) && p.buildings.indexOf(k) >= 0;
    if (!has('market') && devTotal(p) >= 6 && (!market || devTotal(p) > devTotal(market))) market = p;
    if (!has('shrine') && num(p.unrest) >= 3 && (!shrine || num(p.unrest) > num(shrine.unrest))) shrine = p;
  }
  if (busy) return;
  const preferred = ctx.byId(budget.targetProvince);
  const eligible = preferred && preferred.owner === tag && preferred.controller === tag
    && !preferred.siege && !preferred.construction;
  const has = key => Array.isArray(preferred?.buildings) && preferred.buildings.includes(key);
  let strategic = null;
  if (eligible && budget.priority === 'defense' && num(preferred.fort) < 3 && !has('walls') && B2.walls)
    strategic = { p: preferred, key: 'walls' };
  if (eligible && budget.priority === 'trade' && !has('shipyard') && B2.shipyard
      && ctx.geom?.coastal?.[preferred.id]) strategic = { p: preferred, key: 'shipyard' };
  const pick = strategic || (shrine && B2.shrine ? { p: shrine, key: 'shrine' } : market && B2.market ? { p: market, key: 'market' } : null);
  if (!pick) return;
  const b = B2[pick.key];
  if (num(t.treasury) < num(b.cost) + reserve) return;
  const face = buildingFace(b, num(t.tech && t.tech.mar));
  t.treasury = num(t.treasury) - num(b.cost);
  pick.p.construction = { key: pick.key, monthsLeft: Math.max(1, num(face.months, num(b.months, 1))) };
}

// With a healthy surplus the AI enacts the next reform tier — one per month,
// keeping a buffer so it can still develop, drill and convert. The era ideas
// (SPEC §179) queue behind the universal trees on the same one-a-month
// cadence: a court flush enough to think buys what its ladders have opened,
// paying the same institutions surcharge the player pays. Exported for the
// §179 regression suite.
export function aiReforms(ctx, tag) {
  const t = ctx.game.tags[tag];
  if (!t) return;
  if (!t.reforms) t.reforms = { mil: 0, civ: 0, rel: 0 };
  for (const key of Object.keys(IDEA_TREES)) {
    const tree = IDEA_TREES[key];
    const owned = t.reforms[key] | 0;
    if (owned >= tree.tiers.length) continue;
    const cost = ideaCost(owned);
    if (num(t.points[tree.point]) < cost + 150) continue;
    t.points[tree.point] -= cost;
    t.reforms[key] = owned + 1;
    applyReformsToTag(ctx.DEFINES, t, tag);
    return; // one tier a month
  }
  if (!t.eraIdeas) t.eraIdeas = {};
  const instMult = institutionMult(ctx, tag);
  for (const gdef of eraIdeaGroupsFor(ctx.bookmark, tag, t)) {
    const owned = t.eraIdeas[gdef.key] | 0;
    if (owned >= gdef.tiers.length) continue;
    if (!eraIdeaUnlocked(t, gdef)) continue;
    const cost = Math.round(eraIdeaCost(owned) * instMult);
    if (num(t.points[gdef.point]) < cost + 150) continue;
    t.points[gdef.point] -= cost;
    t.eraIdeas[gdef.key] = owned + 1;
    applyReformsToTag(ctx.DEFINES, t, tag);
    return; // still one tier a month
  }
}

// Keep pace with the age (SPEC §22): the AI buys the cheapest affordable tech
// level each month — never racing ahead of the era (the +50%/level penalty is
// a trap for computers), always catching up when behind.
function aiTech(ctx, tag) {
  const t = ctx.game.tags[tag];
  if (!t || !t.tech) return;
  const bm = ctx.bookmark;
  const eraBase = eraBaseline(num(bm && bm.techBase, 3) | 0,
    monthsBetween((bm && bm.startDate) || ctx.game.date, ctx.game.date));
  // …and a court that has not taken up what the world is doing pays the same
  // surcharge the player pays for it (SPEC §166). Because the guard below
  // never lets the AI buy ahead of the age, `aheadMult` is always 1 here —
  // so this is the ONLY thing that ever makes one court's ladder dearer than
  // another's, which is exactly the geography of backwardness it is for.
  const instMult = institutionMult(ctx, tag);
  let best = null;
  for (const key of Object.keys(TECH_CATEGORIES)) {
    const level = num(t.tech[key]) | 0;
    const next = level + 1;
    // Never ahead of the age — and never past what the age itself knew (§99).
    if (next > TECH_MAX || next > eraBase + 1 || next > techCeiling(bm)) continue;
    const cost = Math.round(techCost(next) * aheadMult(next, eraBase) * instMult);
    if (num(t.points[TECH_CATEGORIES[key].point]) < cost + 100) continue;
    if (!best || cost < best.cost) best = { key, next, cost };
  }
  if (!best) return;
  t.points[TECH_CATEGORIES[best.key].point] -= best.cost;
  t.tech[best.key] = best.next;
  applyReformsToTag(ctx.DEFINES, t, tag);
}

// A crown within reach is taken (SPEC §22): the AI forms its greater nation
// the month the requirements are met. Returns true if the tag changed — the
// caller must stop touching the old tag object.
function aiFormNation(ctx, tag) {
  const g = ctx.game;
  for (const f of FORMABLES) {
    if (!f.ai) continue; // scripted arcs reference the dynasts by tag — only opted-in formables are AI-safe
    if (f.from !== tag) continue;
    if (f.bookmarks && ctx.bookmark && f.bookmarks.indexOf(ctx.bookmark.id) < 0) continue;
    if (g.tags[f.to]) continue;
    let met = true;
    for (const r of f.requires || []) {
      try { if (!r.check(ctx, tag)) { met = false; break; } } catch (e) { met = false; break; }
    }
    if (!met) continue;
    const oldName = (g.tags[tag] && g.tags[tag].name) || tag;
    if (!switchTagCore(ctx, tag, f.to)) return false;
    const nt = g.tags[f.to];
    applyReformsToTag(ctx.DEFINES, nt, f.to);
    const b = f.bonus || {};
    if (Number.isFinite(b.legitimacy)) nt.legitimacy = clamp(num(nt.legitimacy) + b.legitimacy, 0, 100);
    if (Number.isFinite(b.stability)) nt.stability = clamp(num(nt.stability) + b.stability, -3, 3);
    for (const mod of [b.modifier, b.modifier2]) {
      if (!mod) continue;
      nt.modifiers = (nt.modifiers || []).filter((m) => m && m.id !== mod.id);
      nt.modifiers.push(JSON.parse(JSON.stringify(mod)));
    }
    if (b.grant) {
      if (Number.isFinite(b.grant.treasury)) nt.treasury = num(nt.treasury) + b.grant.treasury;
      if (Number.isFinite(b.grant.manpower)) nt.manpower = Math.max(0, num(nt.manpower) + b.grant.manpower);
      for (const k of ['gov', 'infl', 'mar']) {
        if (Number.isFinite(b.grant[k])) nt.points[k] = clamp(num(nt.points[k]) + b.grant[k], 0, 999);
      }
    }
    // The crown's own hand (SPEC §276), honoured on this road too. No formable
    // that carries one is AI-opted today, so this changes nothing now — it is
    // here so that opting one in later does not silently drop half of what the
    // crown is, which is exactly the kind of divergence these two paths invite.
    if (typeof b.onForm === 'function') {
      try { b.onForm(ctx, f.to); }
      catch (e) { warnOnce('aiForm:onForm:' + f.id, 'the crown\'s own hand failed', e); }
    }
    if (Array.isArray(f.missions) && f.missions.length) { nt.missionIdx = 0; nt.missionsDone = []; }
    ctx.bus.emit('tagSwitched', { from: tag, to: f.to });
    ctx.bus.emit('provinceOwner', {});
    ctx.bus.emit('notify', {
      title: 'News from abroad',
      text: oldName + ' proclaims itself ' + (nt.name || f.to) + '.',
      type: 'info',
    });
    return true;
  }
  return false;
}

// Points that would otherwise hit the 999 cap go into the land (SPEC §24):
// with a fat pool the AI develops its best integrated province, capital first.
function aiDevelop(ctx, tag) {
  const g = ctx.game;
  const t = g.tags[tag];
  if (!t) return;
  const capital = tagDef(ctx, tag).capital;
  const budget = courtBudget(ctx, tag);
  for (const kind of Object.keys(DEV_KINDS)) {
    const pool = DEV_KINDS[kind];
    if (num(t.points[pool]) < 500) continue; // tech and reforms eat first
    let best = null, bestScore = -1;
    for (let i = 1; i < g.provinces.length; i++) {
      const p = g.provinces[i];
      if (!p || p.impassable || p.owner !== tag || p.controller !== tag || p.siege) continue;
      const score = devTotal(p) + ((p.canon || p.name) === capital ? 100 : 0)
        + (p.id === budget.targetProvince ? 120 : 0) - num(p.autonomy, 0.25) * 20;
      if (score > bestScore) { bestScore = score; best = i; }
    }
    if (best && developInfo(ctx, tag, best, kind).can) developCore(ctx, tag, best, kind);
    return; // one improvement a month
  }
}

// How many wings this court should want (SPEC §155). The old answer was TWO,
// nationally, forever — which was fine while air power was a boolean worth one
// pip, and became the whole problem the moment §154 made it a quantity. A
// scale that only a human can climb is not a scale: with two wings apiece and
// a fighter each, every AI ring tied 1–1, both sides' bombers flew, and net
// came out zero. §154 shipped thresholds at 3 and 4 net wings that no AI court
// in the game could reach.
//
// Air scales with what a realm can actually pay for. The fuel line (SPEC §52)
// already punishes a fleet of aircraft a treasury cannot feed, so this is a
// want, not a guarantee — the treasury guard below still has the last word.
function airTarget(ctx, tag) {
  const t = ctx.game.tags[tag];
  const AIR = ctx.DEFINES.AIR || {};
  const inc = num(t && t.income, 0);
  return clamp(2 + Math.floor(inc / 12), 2, num(AIR.aiWingCap, 8));
}

// Fighters first, but only as many as the sky is being contested by. Buying a
// third fighter against an enemy who owns one is 90 talents that will never
// drop a bomb; buying none at all means the first court that does owns your
// sky for free. One is the floor, matching theirs is the ceiling.
function wantedWingKind(ctx, tag) {
  const g = ctx.game;
  const mine = airWingsOf(ctx, tag);
  const myFighters = mine.filter((w) => w && w.kind === 'fighter').length;
  if (!myFighters) return 'fighter';
  let enemyFighters = 0;
  for (const e of (g.tags[tag].atWarWith || [])) {
    if (!g.tags[e] || !g.tags[e].alive) continue;
    enemyFighters = Math.max(enemyFighters,
      airWingsOf(ctx, e).filter((w) => w && w.kind === 'fighter').length);
  }
  return myFighters < enemyFighters ? 'fighter' : 'strike';
}

// The best owned province without a runway — where the next airfield goes once
// the capital's hangars are full. An air force on one field is an air force
// one siege away from not existing (wings die on the ground when the field
// falls), so spreading it is survival as much as reach.
function nextAirfieldSite(ctx, tag) {
  const g = ctx.game;
  let best = null; let bestDev = -1;
  for (let i = 1; i < g.provinces.length; i++) {
    const p = g.provinces[i];
    if (!p || p.impassable || p.owner !== tag || p.controller !== tag) continue;
    if (hasAirfield(p) || p.construction || p.siege) continue;
    const d = (p.dev ? num(p.dev.tax) + num(p.dev.prod) + num(p.dev.mp) : 0);
    if (d > bestDev) { bestDev = d; best = p; }
  }
  return best;
}

// Air power (SPEC §29, rescaled §155): once the age of flight arrives, a
// solvent AI lays a runway, then fills the hangars, then lays another — one
// act a month.
function aiAirPower(ctx, tag) {
  const g = ctx.game;
  const t = g.tags[tag];
  if (!t || num(t.tech && t.tech.mar) < 19) return;
  // Aircraft are an import (SPEC §181): with the market shut — and no
  // aircraft works of our own (SPEC §213) — there is no squadron to buy and
  // no point pouring a runway for one.
  if (armsGate(ctx, tag, 'wing')) return;
  const AIR = ctx.DEFINES.AIR || {};
  const capName = tagDef(ctx, tag).capital;
  const cap = capName && ctx.prov ? ctx.prov(capName) : null;
  if (!cap || cap.owner !== tag || cap.controller !== tag) return;
  if (!hasAirfield(cap)) {
    const b = (ctx.DEFINES.BUILDINGS || {}).airfield;
    if (!b || cap.construction || num(t.treasury) < num(b.cost) + 150) return;
    t.treasury = num(t.treasury) - num(b.cost);
    cap.construction = { key: 'airfield', monthsLeft: Math.max(1, num(b.months, 1)) };
    return;
  }
  const have = airWingsOf(ctx, tag).length + queuedUnitsOf(ctx, tag, ['wing']);
  const target = airTarget(ctx, tag);
  const perField = num(AIR.wingsPerField, 2);
  const capFull = airWingsAt(ctx, cap.id).length + queuedUnitCount(ctx, cap.id, 'wing', tag) >= perField;
  if (have < target && num(t.treasury) > num(AIR.wingCost, 90) + 120) {
    // Somewhere with room: the capital first, then any other field we hold.
    let field = capFull ? null : cap;
    if (!field) {
      for (let i = 1; i < g.provinces.length && !field; i++) {
        const p = g.provinces[i];
        if (!p || p.impassable || p.owner !== tag || p.controller !== tag || !hasAirfield(p)) continue;
        if (airWingsAt(ctx, p.id).length + queuedUnitCount(ctx, p.id, 'wing', tag) < perField) field = p;
      }
    }
    if (field) {
      raiseAirWing(ctx, tag, field.id, wantedWingKind(ctx, tag));
      return;
    }
    // Every hangar is full and we still want more: lay another runway.
    const b = (ctx.DEFINES.BUILDINGS || {}).airfield;
    const site = b ? nextAirfieldSite(ctx, tag) : null;
    if (site && num(t.treasury) > num(b.cost) + 250) {
      t.treasury = num(t.treasury) - num(b.cost);
      site.construction = { key: 'airfield', monthsLeft: Math.max(1, num(b.months, 1)) };
      return;
    }
  }
  // At war, every rearmed wing flies against the richest target in reach.
  if ((t.atWarWith || []).some((e) => g.tags[e] && g.tags[e].alive)) {
    for (const w of airWingsOf(ctx, tag)) {
      if ((w.raidCd | 0) > 0) continue;
      const tgts = raidTargets(ctx, w);
      if (tgts.length) airRaidCore(ctx, tag, w.id, tgts[0].id);
    }
  }
}

// Re-equip old-pattern armies (and re-rig old fleets, SPEC §31) when the
// coffers allow — cheapest first, one a month.
function aiModernize(ctx, tag) {
  const t = ctx.game.tags[tag];
  if (!t || num(t.treasury) < 100) return;
  let best = null;
  for (const a of armiesOf(ctx, tag)) {
    const mi = modernizeInfo(ctx, a);
    if (!mi.can || mi.cost > num(t.treasury) - 60) continue;
    if (!best || mi.cost < best.cost) best = { a, cost: mi.cost };
  }
  if (!best) {
    for (const f of Object.values(ctx.game.fleets || {})) {
      if (!f || f.tag !== tag) continue;
      const mi = modernizeFleetInfo(ctx, f);
      if (!mi.can || mi.cost > num(t.treasury) - 60) continue;
      if (!best || mi.cost < best.cost) best = { f, cost: mi.cost };
    }
    if (best) { modernizeFleetCore(ctx, best.f); return; }
    return;
  }
  if (best) modernizeArmyCore(ctx, best.a);
}

export function runMonthlyAI(ctx) {
  const g = ctx.game;
  monthlyCourtPlans(ctx);
  monthlyCourtDiplomacy(ctx);
  monthlyAlliedOrders(ctx);
  for (const tag of Object.keys(g.tags)) {
    try {
      const t = g.tags[tag];
      if (!t || !t.alive || !t.ai) continue;
      if (tag === 'REB') { runRebelAI(ctx); continue; }
      aiDiploReciprocity(ctx, tag);
      aiConsiderWar(ctx, tag);
      runTagAI(ctx, tag);
      aiTech(ctx, tag);
      aiReforms(ctx, tag);
      aiModernize(ctx, tag);
      aiAirPower(ctx, tag);
      aiDevelop(ctx, tag);
      aiBuild(ctx, tag);
      // Last in the sequence: if the tag forms a greater nation the old key is
      // gone and nothing may touch it again this month.
      aiFormNation(ctx, tag);
    } catch (e) { warnOnce('ai:' + tag, 'AI failed for', tag, e); }
  }
  try { vassalIndependence(ctx); } catch (e) { warnOnce('vassalWar', 'independence rising failed', e); }
  try { coalitionPunitiveWars(ctx); } catch (e) { warnOnce('coalWar', 'punitive coalition failed', e); }
  try { hegemonContainment(ctx); } catch (e) { warnOnce('contain', 'containment failed', e); }
  try { monthlyWarDiplomacy(ctx); } catch (e) { warnOnce('warDiplo', 'war diplomacy failed', e); }
}
