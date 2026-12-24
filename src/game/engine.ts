import rawCountries from '../data/countries.json';
import {
  ARSENAL_BY_ID,
  ARSENAL_ITEMS,
  AUTH_SET,
  BRICS_LIST,
  DEV_PLANS,
  EU_LIST,
  G7_LIST,
  GOOD_BY_ID,
  GOODS,
  GOALS,
  INF_BASE,
  MIL_BASE,
  MON_SET,
  MONTHS_EN,
  MONTHS_FA,
  NATO_LIST,
  NAVAL_UNITS,
  NUKE_BASE,
  PARL_MON_SET,
  PERSONALITY_MAP,
  PRES_SET,
  PROJECT_BY_ID,
  PROJECTS,
  QUICK_CASH,
  REAL_DEBT_UN,
  SCENARIOS,
  TITLES,
  UNIT_BATCH,
  UNIT_COSTS,
  VITAL_GOODS,
  getScenarioBasePrice,
} from './constants';
import { sfx } from './audio';
import { fmtMoney } from './i18n';
import type {
  ActivePolicies,
  Country,
  GameSettings,
  GameState,
  GoodDef,
  HistoryPoint,
  OperationReport,
  Personality,
  RawCountry,
  SanctionSector,
  TimelineEvent,
  TradeDeal,
  TradeDirection,
  WorldMarket,
} from './types';

export const RAW_COUNTRIES: RawCountry[] = rawCountries as RawCountry[];
export const RAW_BY_ID: Record<string, RawCountry> = Object.fromEntries(RAW_COUNTRIES.map((d) => [d.i, d]));
export const RAW_BY_NUM: Record<string, RawCountry> = Object.fromEntries(RAW_COUNTRIES.map((d) => [d.num, d]));

export const clamp = (v: number, lo = 0, hi = 100): number =>
  Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : lo;

const rand = () => Math.random();
const pick = <T,>(arr: T[]): T => arr[Math.floor(rand() * arr.length)];

const atHistory = (h: [number, number][], y: number): number => {
  if (!h.length) return 0;
  let v = h[0][1];
  for (const [yr, val] of h) {
    if (yr <= y) v = val;
  }
  return v;
};

const defaultTax = (id: string): number => {
  if (MON_SET.has(id)) return 22;
  if (['FRA', 'DNK', 'SWE', 'NOR', 'BEL', 'FIN', 'AUT', 'ITA', 'DEU'].includes(id)) return 42;
  return 28;
};

const defaultPersonality = (id: string, open: number, agg: number): Personality => {
  if (PERSONALITY_MAP[id]) return PERSONALITY_MAP[id];
  if (agg > 0.45) return 'expansionist';
  if (open > 0.65) return 'mercantile';
  if (open < 0.25) return 'isolationist';
  return 'pragmatic';
};

const defaultPolicies = (): ActivePolicies => ({
  austerity: false,
  stimulus: false,
  industrialDrive: false,
  greenTransition: false,
  educationBoost: false,
  tradeLiberalization: false,
  antiCorruption: false,
  conscription: false,
  borderSecurity: false,
  priceControls: false,
});

const hasIn = (arr: string[], id: string) => arr.includes(id);
const addUnique = (arr: string[], id: string) => {
  if (!arr.includes(id)) arr.push(id);
};
const removeItem = (arr: string[], id: string) => {
  const idx = arr.indexOf(id);
  if (idx !== -1) arr.splice(idx, 1);
};

export const getRel = (a: Country, b: Country): number => a.rel[b.id] ?? 0;
export const shiftRel = (a: Country, b: Country, delta: number) => {
  if (a.id === b.id) return;
  const v = clamp(getRel(a, b) + delta, -100, 100);
  a.rel[b.id] = v;
  b.rel[a.id] = v;
};

export const linkBoth = (
  a: Country,
  b: Country,
  key: 'ally' | 'nap' | 'trade' | 'pact' | 'econ' | 'milcoop',
  on = true
) => {
  if (a.id === b.id) return;
  if (on) {
    addUnique(a[key], b.id);
    addUnique(b[key], a.id);
  } else {
    removeItem(a[key], b.id);
    removeItem(b[key], a.id);
  }
};

export const hasSectorSanction = (from: Country, to: Country, sector: SanctionSector): boolean =>
  (from.sec[to.id] || []).includes(sector);

const goodToSector = (goodId: string): SanctionSector | null => {
  const g = GOOD_BY_ID[goodId];
  if (!g) return null;
  if (g.category === 'energy') return 'energy';
  if (g.category === 'food' || g.category === 'agri') return 'food';
  if (g.category === 'medical') return 'med';
  if (g.category === 'tech') return 'tech';
  return null;
};

export const isSectorBlocked = (a: Country, b: Country, goodId: string): boolean => {
  const sec = goodToSector(goodId);
  if (!sec) return false;
  return hasSectorSanction(a, b, sec) || hasSectorSanction(b, a, sec);
};

export const areOpenForTrade = (a: Country, b: Country): boolean =>
  a.id !== b.id &&
  !hasIn(a.sanc, b.id) &&
  !hasIn(b.sanc, a.id) &&
  !hasIn(a.embargo, b.id) &&
  !hasIn(b.embargo, a.id) &&
  a.war[b.id] === undefined;

const makeEvent = (
  state: GameState,
  ev: Omit<TimelineEvent, 'id' | 'ym' | 'date'>
): TimelineEvent => {
  const item: TimelineEvent = {
    ...ev,
    id: `${state.year}-${state.month}-${Math.random().toString(36).slice(2, 8)}`,
    ym: state.year * 12 + state.month,
    date: `${MONTHS_EN[state.month]} ${state.year}`,
  };
  state.timeline.unshift(item);
  if (state.timeline.length > 180) state.timeline.length = 180;
  return item;
};

export const dateLabel = (state: GameState, lang: 'en' | 'fa'): string => {
  const m = lang === 'fa' ? MONTHS_FA[state.month] : MONTHS_EN[state.month];
  return `${state.day} ${m} ${state.year}`;
};

export const calcPower = (c: Country): number => {
  const u = c.u;
  const conventional =
    (u.Tanks || 0) +
    (u['Armoured vehicles'] || 0) * 0.3 +
    (u.Artillery || 0) * 0.6 +
    (u['Mechanised infantry brigades'] || 0) * 22 +
    ((u.Fighters || 0) + (u.Multirole || 0)) * 3 +
    (u.Bombers || 0) * 8 +
    (u.Helicopters || 0) * 1.2 +
    (u.Drones || 0) * 0.25 +
    (u.Carriers || 0) * 90 +
    (u.Destroyers || 0) * 22 +
    (u.Frigates || 0) * 10 +
    (u.Submarines || 0) * 32 +
    (u['Air defence'] || 0) * 6 +
    (u['Missile assets'] || 0) * 5;
  const inv = calcInventoryPower(c);
  const troopFactor = Math.sqrt(Math.max(1000, c.personnel)) * 0.08;
  return inv + (conventional + troopFactor) * (c.readiness / 100) * (0.4 + c.supply / 160) * c.tech + c.pop / 1.5e6;
};

export const calcInventoryPower = (c: Country): number => {
  let sum = 0;
  for (const [id, q] of Object.entries(c.inv)) {
    const it = ARSENAL_BY_ID[id];
    if (!it || q <= 0) continue;
    const weight = it.cat === 'n' ? 8 : it.cat === 'a' ? 3 : it.cat === 's' ? 4 : it.cat === 'm' ? 2.5 : it.cat === 'g' ? 1.5 : 0.4;
    sum += q * weight * (0.5 + Math.sqrt(it.unitPriceM) * 0.08);
  }
  return sum * 0.14;
};

export const getBranchBreakdown = (c: Country) => {
  const u = c.u;
  const army = Math.round(((u.Tanks || 0) * 1 + (u['Armoured vehicles'] || 0) * 0.3 + (u.Artillery || 0) * 0.6 + (u['Mechanised infantry brigades'] || 0) * 22) * c.tech);
  const air = Math.round((((u.Fighters || 0) + (u.Multirole || 0)) * 3 + (u.Bombers || 0) * 8 + (u.Helicopters || 0) * 1.2 + (u.Drones || 0) * 0.25) * c.tech);
  const navy = Math.round(((u.Carriers || 0) * 90 + (u.Destroyers || 0) * 22 + (u.Frigates || 0) * 10 + (u.Submarines || 0) * 32) * c.tech);
  const defense = Math.round(((u['Air defence'] || 0) * 6 + (u['Missile assets'] || 0) * 5 + (u.Radar || 0) * 2 + (u.Intelligence || 0) * 3) * c.tech);
  return { army, air, navy, defense };
};

export const calcUnitUpkeep = (c: Country): number => {
  let s = 0;
  for (const [n, q] of Object.entries(c.u)) {
    s += q * (UNIT_COSTS[n] || 0) * 0.028;
  }
  s += c.personnel * 1400; // per-soldier annual cost
  return s;
};

export const getUnitPrice = (state: GameState, goodId: string): number => {
  const base = getScenarioBasePrice(goodId, state.startYear);
  const idx = state.market.prices[goodId] ?? 100;
  return base * (idx / 100);
};

export const goodValueUsd = (state: GameState, goodId: string, volume: number): number => {
  const g = GOOD_BY_ID[goodId];
  if (!g || !Number.isFinite(volume)) return 0;
  return volume * g.mult * getUnitPrice(state, goodId);
};

export const prodOf = (state: GameState, c: Country, g: GoodDef): number => {
  const tp = Math.max(1, state.market.totalPop);
  const rank = g.producers.indexOf(c.id);
  const denom = g.producers.reduce((s, _, j) => s + 1 / (j + 1.5), 0) || 1;
  let q = rank < 0 ? 0 : g.worldVol / (rank + 1.5) / denom;
  if (g.blend) {
    q = q * 0.5 + g.worldVol * 0.5 * (c.pop / tp);
  }
  // Real economic couplings: infrastructure, industry, energy/food balances, wars
  const infraFactor = 0.72 + (c.infra / 100) * 0.52;
  const techFactor = g.category === 'tech' || g.category === 'industry' ? 0.7 + c.tech * 0.3 : 1;
  const energyDrag = g.category === 'industry' && c.energyBal < -15 ? Math.max(0.6, 1 + (c.energyBal + 15) / 140) : 1;
  const warDrag = Object.keys(c.war).length > 0 ? 0.78 : 1;
  return q * infraFactor * techFactor * energyDrag * warDrag * (g.category === 'energy' && c.lv.ref ? 1 + c.lv.ref * 0.08 : 1);
};

export const useOf = (state: GameState, c: Country, g: GoodDef): number => {
  const tg = Math.max(1, state.market.totalGdp);
  const tp = Math.max(1, state.market.totalPop);
  const w = g.demandGdpWeight;
  const base = g.worldVol * (w * (c.gdp / tg) + (1 - w) * (c.pop / tp));
  const indBonus = g.category === 'energy' || g.category === 'raw' ? 0.8 + (c.industryIdx / 100) * 0.3 : 1;
  return base * indBonus;
};

export const netGood = (state: GameState, c: Country, goodId: string): number => {
  const g = GOOD_BY_ID[goodId];
  if (!g) return 0;
  return prodOf(state, c, g) - useOf(state, c, g);
};

export const refreshMarket = (state: GameState) => {
  let tg = 0;
  let tp = 0;
  const list = Object.values(state.countries);
  for (const c of list) {
    tg += c.gdp;
    tp += c.pop;
  }
  state.market.totalGdp = Math.max(1, tg);
  state.market.totalPop = Math.max(1, tp);

  const exporters: Record<string, { id: string; surplus: number }[]> = {};
  for (const g of GOODS) {
    const arr: { id: string; surplus: number }[] = [];
    for (const c of list) {
      const surplus = prodOf(state, c, g) - useOf(state, c, g);
      if (surplus > g.worldVol * 1e-5) {
        arr.push({ id: c.id, surplus });
      }
    }
    arr.sort((a, b) => b.surplus - a.surplus);
    exporters[g.id] = arr;
  }
  state.market.exporters = exporters;
};

export interface FlowSlice {
  partnerId: string;
  volume: number;
  usd: number;
  fixed: boolean;
  tariffPct: number;
}

export const computeGoodFlows = (
  state: GameState,
  buyer: Country,
  goodId: string
): { need: number; covered: number; shortage: number; flows: FlowSlice[] } => {
  const g = GOOD_BY_ID[goodId];
  if (!g) return { need: 0, covered: 0, shortage: 0, flows: [] };
  const need = Math.max(0, useOf(state, buyer, g) - prodOf(state, buyer, g));
  if (need <= 0) return { need: 0, covered: 0, shortage: 0, flows: [] };

  const out: FlowSlice[] = [];
  let remaining = need;

  // Fixed active import contracts first
  const fixedDeals = buyer.deals.filter(
    (d) => d.t === 'i' && d.r === goodId && state.countries[d.id] && areOpenForTrade(buyer, state.countries[d.id]) && !isSectorBlocked(buyer, state.countries[d.id], goodId)
  );
  for (const d of fixedDeals) {
    if (remaining <= 0) break;
    const partner = state.countries[d.id];
    const avail = Math.min(remaining, d.q);
    const tariffPct = buyer.tariffs[partner.id]?.rate ?? buyer.tariffDefault;
    out.push({
      partnerId: partner.id,
      volume: avail,
      usd: goodValueUsd(state, goodId, avail) * d.priceMult * (1 + tariffPct / 100),
      fixed: true,
      tariffPct,
    });
    remaining -= avail;
  }

  // Spot market allocation weighted by partner surplus & relations
  if (remaining > 0) {
    const cands = (state.market.exporters[goodId] || []).filter((x) => {
      const s = state.countries[x.id];
      return s && areOpenForTrade(buyer, s) && !isSectorBlocked(buyer, s, goodId);
    });
    if (cands.length > 0) {
      const weights = cands.map((x) => {
        const s = state.countries[x.id];
        const relBonus = 1 + clamp(getRel(buyer, s), -60, 80) / 200;
        const treatyBonus = hasIn(buyer.trade, s.id) ? 1.45 : 1;
        return Math.max(0.01, x.surplus * relBonus * treatyBonus);
      });
      const wSum = weights.reduce((a, b) => a + b, 0) || 1;
      for (let i = 0; i < cands.length; i++) {
        if (remaining <= 0) break;
        const share = Math.min(remaining, Math.min(cands[i].surplus * 0.65, (need - (need - remaining)) * (weights[i] / wSum)));
        if (share <= g.worldVol * 1e-6) continue;
        const tariffPct = buyer.tariffs[cands[i].id]?.rate ?? buyer.tariffDefault;
        out.push({
          partnerId: cands[i].id,
          volume: share,
          usd: goodValueUsd(state, goodId, share) * (1 + tariffPct / 100),
          fixed: false,
          tariffPct,
        });
        remaining -= share;
      }
    }
  }

  const covered = need - Math.max(0, remaining);
  return { need, covered, shortage: Math.max(0, remaining), flows: out };
};

export const getTradeItems = (state: GameState, c: Country, dir: TradeDirection): { goodId: string; volume: number; usd: number }[] => {
  const out: { goodId: string; volume: number; usd: number }[] = [];
  for (const g of GOODS) {
    const net = netGood(state, c, g.id);
    const vol = dir === 'i' ? -net : net;
    if (vol > g.worldVol * 1e-5) {
      out.push({ goodId: g.id, volume: vol, usd: goodValueUsd(state, g.id, vol) });
    }
  }
  return out.sort((a, b) => b.usd - a.usd);
};

export const getNeedCoverage = (state: GameState, c: Country, goodId: string) => {
  const need = Math.max(0, -netGood(state, c, goodId));
  const contracted = c.deals.filter((d) => d.t === 'i' && d.r === goodId).reduce((s, d) => s + d.q, 0);
  const f = computeGoodFlows(state, c, goodId);
  return { need, contracted: Math.min(need, contracted), covered: f.covered, shortage: f.shortage, pct: need > 0 ? clamp((f.covered / need) * 100) : 100 };
};

export const makeHistoryPoint = (state: GameState, c: Country): HistoryPoint => ({
  t: `${MONTHS_EN[state.month]} ${state.year}`,
  ym: state.year * 12 + state.month,
  gdp: c.gdp,
  growth: Number(c.growth.toFixed(2)),
  inf: Number(c.inf.toFixed(2)),
  debt: Number(c.debt.toFixed(1)),
  un: Number(c.un.toFixed(1)),
  pop: c.pop,
  tradeBal: c.tradeBalance,
  milSpend: c.gdp * (c.mil / 100),
  energyBal: Number(c.energyBal.toFixed(1)),
  appr: Number(c.appr.toFixed(1)),
  stab: Number(c.stab.toFixed(1)),
});

export const createInitialState = (year: number): GameState => {
  const countries: Record<string, Country> = {};
  for (const d of RAW_COUNTRIES) {
    if (year < 1992 && !d.p.length) continue;
    const id = d.i;
    const pop = Math.max(10000, atHistory(d.p, year) || 10000);
    const gdp = Math.max(1e7, atHistory(d.g, year) || pop * 3000);
    const mil = MIL_BASE[id] ?? 1.2 + rand() * 0.8;
    const gov = MON_SET.has(id)
      ? 'Absolute monarchy'
      : AUTH_SET.has(id)
        ? 'Authoritarian state'
        : PARL_MON_SET.has(id)
          ? 'Parliamentary monarchy'
          : PRES_SET.has(id)
            ? 'Presidential republic'
            : 'Parliamentary republic';
    const gdpPerCap = gdp / pop;
    const tech = clamp(0.55 + Math.log10(Math.max(100, gdpPerCap)) / 5.2, 0.55, 1.65);
    const agg = ['RUS', 'PRK', 'ISR', 'IRN', 'USA'].includes(id) ? 0.65 : rand() * 0.42;
    const open = clamp(0.35 + (tech - 0.8) * 0.5 + (rand() - 0.3) * 0.35, 0.1, 0.95);
    const baseInf = year >= 2022 && INF_BASE[id] !== undefined ? INF_BASE[id] : 2.5 + rand() * 1.4;
    const realPair = year >= 2022 ? REAL_DEBT_UN[id] : undefined;
    const debt = realPair ? realPair[0] : clamp(28 + rand() * 48 + (id === 'JPN' ? 140 : id === 'USA' ? 50 : 0), 8, 240);
    const un = realPair ? realPair[1] : clamp(4 + rand() * 8, 2, 28);
    const bud = gdp * (mil / 100);
    const k = Math.sqrt(bud / 1e9) * tech;
    const coastal = d.land !== 0;

    const u: Record<string, number> = {
      Tanks: Math.floor(k * 60),
      'Armoured vehicles': Math.floor(k * 180),
      'Mechanised infantry brigades': Math.floor(k * 3),
      Artillery: Math.floor(k * 90),
      'Engineer & logistics units': Math.floor(k * 4),
      Fighters: Math.floor(k * 12),
      Multirole: Math.floor(k * 6),
      Bombers: k > 8 ? Math.floor(k / 3) : 0,
      Helicopters: Math.floor(k * 14),
      Reconnaissance: Math.floor(k * 2),
      Drones: Math.floor(k * 18),
      Carriers: id === 'USA' ? 11 : ['CHN', 'GBR', 'FRA', 'IND', 'ITA'].includes(id) ? (year >= 2015 ? 2 : 1) : 0,
      Destroyers: coastal ? Math.floor(k / 1.5) : 0,
      Frigates: coastal ? Math.floor(k * 1.2) : 0,
      Submarines: coastal ? Math.floor(k * 0.8) : 0,
      'Amphibious ships': coastal ? Math.floor(k * 0.5) : 0,
      'Patrol fleets': coastal ? Math.floor(k * 2.5) : 0,
      Radar: Math.floor(k * 4),
      'Air defence': Math.floor(k * 2.5),
      'Missile assets': Math.floor(k * 4),
      'Early warning': Math.floor(k * 1.5),
      Intelligence: Math.floor(k * 3),
    };
    if (!coastal) {
      for (const n of NAVAL_UNITS) u[n] = 0;
    }

    const res = GOODS.filter((g) => g.producers.includes(id)).map((g) => g.id);
    const hasEnergy = res.includes('Oil') || res.includes('Natural gas') || res.includes('Coal');
    const hasFood = res.includes('Food') || res.includes('Rice');

    const inv: Record<string, number> = {};
    for (const item of ARSENAL_ITEMS) {
      if (item.seller === id && item.year <= year) {
        inv[item.id] = item.baseStock;
      }
    }

    const personnel = Math.round(clamp(pop * (mil / 100) * 0.0022, 2000, 2200000));
    const infra = clamp(32 + Math.log10(Math.max(500, gdpPerCap)) * 12 + (rand() - 0.5) * 10, 22, 92);

    const c: Country = {
      id,
      n: d.n,
      fa: d.fa,
      f: d.f,
      cap: d.c,
      gr: d.r,
      coastal,
      pop,
      gdp,
      g0: gdp,
      gov,
      party: pick(['Unity', 'Reform', 'Labour', 'National', 'Progressive', 'Civic']),
      personality: defaultPersonality(id, open, agg),
      mil,
      social: 18,
      infraSpend: 3.5,
      rdSpend: clamp(tech * 1.2, 0.5, 4.5),
      tax: defaultTax(id),
      rate: baseInf > 10 ? clamp(baseInf * 0.85, 6, 35) : 4.5,
      sub: 0,
      debt,
      cash: gdp * 0.055,
      rev: gdp * (defaultTax(id) / 100),
      spend: gdp * ((18 + mil + 3.5 + 1.2 + 5) / 100),
      deficit: 2,
      cpi: 100,
      base: baseInf,
      inf: baseInf + rand() * 0.8,
      un,
      growth: gdpPerCap < 15000 ? 3.4 : 2.1,
      cur: 1,
      appr: clamp(50 + (rand() - 0.5) * 18, 28, 78),
      stab: clamp(58 + (tech - 0.8) * 20 + (rand() - 0.5) * 16, 25, 92),
      influence: clamp(Math.log10(Math.max(1e8, gdp)) * 7.2 - 50, 5, 95),
      infra,
      industryIdx: clamp(55 + (tech - 0.7) * 40, 25, 115),
      energyBal: hasEnergy ? 32 : -18,
      foodBal: hasFood ? 22 : -10,
      consumption: clamp(65 + (gdpPerCap / 30000) * 35, 35, 120),
      tradeBalance: 0,
      tariffDefault: id === 'SGP' ? 1 : MON_SET.has(id) ? 5 : 8,
      crisis: year === 2020 ? 8 : 0,
      recession: year === 2020,
      next: year + (gov.startsWith('Pres') ? 5 : 4),
      devPlan: 'balanced',
      tech,
      readiness: 64,
      supply: 74,
      personnel,
      recruiting: false,
      upkeep: 0,
      defIndustry: clamp(Object.keys(inv).length * 9 + tech * 22, 10, 96),
      intelLevel: clamp(25 + tech * 28 + (['USA', 'CHN', 'RUS', 'GBR', 'FRA', 'ISR'].includes(id) ? 20 : 0), 15, 96),
      nukes: NUKE_BASE[id] || 0,
      u,
      inv,
      queue: [],
      orders: [],
      res,
      lv: {},
      proj: [],
      reserves: {
        oil: hasEnergy ? 12 : 4,
        gas: hasEnergy ? 12 : 3.5,
        food: hasFood ? 10 : 4.5,
        medical: tech > 1.1 ? 8 : 4,
      },
      policies: defaultPolicies(),
      techTracks: {
        industry: clamp(Math.round(tech * 2), 1, 4),
        energy: clamp(Math.round(tech * 1.8), 1, 4),
        digital: clamp(Math.round(tech * 2), 1, 4),
        defense: clamp(Math.round(tech * 1.9), 1, 4),
        agri: clamp(Math.round(tech * 1.6), 1, 4),
        medicine: clamp(Math.round(tech * 1.9), 1, 4),
      },
      cd: {},
      deals: [],
      tariffs: {},
      land: [],
      done: [],
      agg,
      open,
      rel: {},
      ally: [],
      nap: [],
      trade: [],
      pact: [],
      econ: [],
      milcoop: [],
      sanc: [],
      embargo: [],
      sec: {},
      war: {},
      disputes: [],
      docs: [],
      history: [],
    };
    c.upkeep = calcUnitUpkeep(c);
    countries[id] = c;
  }

  const mem = (str: string) =>
    str
      .split(' ')
      .map((x) => x.split(':'))
      .filter(([i, yr]) => Number(yr) <= year && countries[i])
      .map(([i]) => i);

  // Fix 1991 EU UK edge case: only include UK if EU exists (>= 1993) and year < 2020
  const euMembers =
    year < 1993
      ? []
      : Array.from(new Set([...mem(EU_LIST).filter((i) => i !== 'GBR' || year < 2020), ...(year < 2020 && countries.GBR ? ['GBR'] : [])]));

  const orgs: Record<string, string[]> = {
    'United Nations': Object.keys(countries).filter((i) => i !== 'VAT' && i !== 'PSE'),
    NATO: mem(NATO_LIST),
    'European Union': euMembers,
    BRICS: mem(BRICS_LIST),
    G7: G7_LIST.filter((i) => countries[i]),
    'African Union': Object.values(countries)
      .filter((c) => c.gr === 'Africa')
      .map((c) => c.id),
  };

  for (const [orgName, ids] of Object.entries(orgs)) {
    if (orgName === 'United Nations' || orgName === 'African Union') continue;
    for (let i = 0; i < ids.length; i++) {
      for (let j = i + 1; j < ids.length; j++) {
        const a = countries[ids[i]];
        const b = countries[ids[j]];
        if (!a || !b) continue;
        shiftRel(a, b, orgName === 'NATO' ? 45 : orgName === 'European Union' ? 40 : orgName === 'G7' ? 30 : 20);
        if (orgName === 'NATO') linkBoth(a, b, 'ally', true);
        if (orgName === 'European Union') {
          linkBoth(a, b, 'trade', true);
          linkBoth(a, b, 'econ', true);
        }
      }
    }
  }

  const tie = (aId: string, bId: string, val: number, ally = false, dispute = false) => {
    const a = countries[aId];
    const b = countries[bId];
    if (!a || !b) return;
    shiftRel(a, b, val);
    if (ally) linkBoth(a, b, 'ally', true);
    if (dispute) {
      addUnique(a.disputes, bId);
      addUnique(b.disputes, aId);
    }
  };

  tie('USA', 'JPN', 60, true);
  tie('USA', 'KOR', 60, true);
  tie('USA', 'ISR', 65, true);
  tie('USA', 'AUS', 55, true);
  tie('PRK', 'KOR', -70, false, true);
  tie('PRK', 'USA', -70);
  tie('IND', 'PAK', -45, false, true);
  tie('IND', 'CHN', -20, false, true);
  tie('CHN', 'RUS', 35);
  tie('IRN', 'RUS', 30);
  tie('IRN', 'USA', -68);
  tie('IRN', 'ISR', -85);
  tie('ARM', 'AZE', -45, false, true);
  tie('RUS', 'UKR', year >= 2014 ? -65 : 15, false, year >= 2014);

  if (year === 2020) {
    for (const c of Object.values(countries)) {
      c.stab = clamp(c.stab - 8);
      c.appr = clamp(c.appr - 4);
    }
  }

  const prices: Record<string, number> = {};
  for (const g of GOODS) prices[g.id] = 100;
  const shocks: Record<string, number> =
    year === 2020
      ? { Oil: -0.28 }
      : year === 2022
        ? { Oil: 0.35, 'Natural gas': 0.65, Food: 0.25 }
        : {};

  const state: GameState = {
    version: 2,
    startYear: year,
    year,
    month: 0,
    day: 1,
    speed: 0,
    countries,
    meId: null,
    selId: null,
    orgs,
    market: { prices, shocks, totalGdp: 1, totalPop: 1, exporters: {} },
    timeline: [],
    lastReport: null,
    ended: '',
  };

  if ((year === 2022 || year === 2026) && countries.RUS && countries.UKR) {
    declareWar(state, countries.RUS, countries.UKR, true);
  }
  if (year === 2001 && countries.USA && countries.AFG) {
    tie('USA', 'AFG', -70);
    declareWar(state, countries.USA, countries.AFG, true);
  }

  refreshMarket(state);

  // Seed initial 6 months of realistic history points so charts render immediately
  for (const c of Object.values(countries)) {
    const baseHist: HistoryPoint[] = [];
    for (let back = 6; back >= 0; back--) {
      const ym = year * 12 - back;
      const y = Math.floor(ym / 12);
      const m = ym % 12;
      const factor = 1 - (back * c.growth) / 1200;
      baseHist.push({
        t: `${MONTHS_EN[m]} ${y}`,
        ym,
        gdp: c.gdp * factor,
        growth: Number((c.growth + (back % 2 === 0 ? 0.15 : -0.15)).toFixed(2)),
        inf: Number(clamp(c.inf + (back % 3 === 0 ? 0.25 : -0.15), 0.1, 200).toFixed(2)),
        debt: Number(clamp(c.debt - back * 0.15, 0, 400).toFixed(1)),
        un: Number(clamp(c.un + (back % 2 === 0 ? 0.1 : -0.1), 1, 60).toFixed(1)),
        pop: c.pop * (1 - (back * (c.gr === 'Africa' ? 0.022 : 0.006)) / 12),
        tradeBal: c.tradeBalance,
        milSpend: c.gdp * factor * (c.mil / 100),
        energyBal: c.energyBal,
        appr: Number(clamp(c.appr + (back % 2 === 0 ? 1 : -1), 0, 100).toFixed(1)),
        stab: Number(clamp(c.stab, 0, 100).toFixed(1)),
      });
    }
    c.history = baseHist;
  }

  const sc = SCENARIOS[year] || { en: `Year ${year}`, fa: `سال ${year}` };
  makeEvent(state, {
    category: 'politics',
    severity: 'info',
    titleEn: `${year}: ${sc.en}`,
    titleFa: `${year}: ${sc.fa}`,
    detailEn: 'Choose a nation on the map to lead or observe global developments.',
    detailFa: 'یک کشور را روی نقشه انتخاب کنید تا هدایت آن را بر عهده بگیرید.',
  });

  return state;
};

export const declareWar = (state: GameState, a: Country, b: Country, quiet = false, settings?: GameSettings) => {
  if (a.id === b.id || a.war[b.id] !== undefined) return;
  for (const k of ['ally', 'nap', 'trade', 'pact', 'econ', 'milcoop'] as const) {
    linkBoth(a, b, k, false);
  }
  a.war[b.id] = 0;
  b.war[a.id] = 0;
  shiftRel(a, b, -60);
  if (!quiet) {
    sfx.war();
    makeEvent(state, {
      category: 'war',
      severity: 'critical',
      titleEn: `${a.f} ${a.n} declared war on ${b.f} ${b.n}`,
      titleFa: `${a.f} ${a.fa} به ${b.f} ${b.fa} اعلان جنگ داد`,
      detailEn: 'All trade, treaties, and partnerships between the two nations are suspended.',
      detailFa: 'تمام توافق‌های تجاری و دیپلماتیک بین دو کشور تعلیق شد.',
      countryIds: [a.id, b.id],
    });
    if (b.id === state.meId && settings?.pauseOnAttack) {
      state.speed = 0;
    }
    // Allies may join
    for (const allyId of [...b.ally]) {
      const ally = state.countries[allyId];
      if (!ally || ally.id === a.id || ally.id === state.meId || hasIn(a.ally, allyId)) continue;
      if (getRel(ally, b) > 35 && calcPower(ally) > calcPower(a) * 0.28) {
        declareWar(state, ally, a, true);
        makeEvent(state, {
          category: 'war',
          severity: 'warning',
          titleEn: `${ally.f} ${ally.n} joined defense of ${b.f} ${b.n}`,
          titleFa: `${ally.f} ${ally.fa} برای دفاع از ${b.f} ${b.fa} وارد جنگ شد`,
          detailEn: 'Collective defense obligations triggered.',
          detailFa: 'تعهدات دفاع جمعی فعال شد.',
          countryIds: [ally.id, b.id, a.id],
        });
      }
    }
    for (const x of Object.values(state.countries)) {
      if (x.id !== a.id && x.id !== b.id) shiftRel(x, a, -4);
    }
    if (b.nukes > 0) a.stab = clamp(a.stab - 10);
  }
};

export const makePeace = (state: GameState, a: Country, b: Country, withTerms = true) => {
  if (a.war[b.id] === undefined) return;
  const score = a.war[b.id];
  delete a.war[b.id];
  delete b.war[a.id];
  linkBoth(a, b, 'nap', true);
  shiftRel(a, b, 24);
  if (withTerms && Math.abs(score) > 25) {
    const win = score > 0 ? a : b;
    const lose = score > 0 ? b : a;
    const rep = Math.min(lose.gdp * 0.04, win.gdp * 0.1);
    win.cash += rep;
    lose.debt = clamp(lose.debt + (rep / Math.max(1, lose.gdp)) * 100, 0, 400);
    lose.gdp = Math.max(1e7, lose.gdp * 0.985);
    win.stab = clamp(win.stab + 4);
  }
  sfx.peace();
  makeEvent(state, {
    category: 'diplomacy',
    severity: 'positive',
    titleEn: `Peace treaty: ${a.f} ${a.n} & ${b.f} ${b.n}`,
    titleFa: `پیمان صلح: ${a.f} ${a.fa} و ${b.f} ${b.fa}`,
    detailEn: 'Hostilities ceased and a non-aggression pact took effect.',
    detailFa: 'درگیری‌ها متوقف شد و پیمان عدم تعرض امضا گردید.',
    countryIds: [a.id, b.id],
  });
};

export const payFromTreasury = (c: Country, amount: number) => {
  c.cash -= amount;
  if (c.cash < 0) {
    c.debt = clamp(c.debt + (-c.cash / Math.max(1, c.gdp)) * 100, 0, 400);
    c.cash = 0;
  }
};

export const isWillAccept = (target: Country, actor: Country, need: number): boolean => {
  const personalityBonus =
    target.personality === 'mercantile'
      ? 10
      : target.personality === 'isolationist'
        ? -12
        : target.personality === 'ideological'
          ? getRel(target, actor) > 25
            ? 8
            : -16
          : 0;
  return getRel(target, actor) + (actor.gdp > target.gdp ? 7 : 0) + actor.influence * 0.18 + target.open * 14 + personalityBonus > need;
};

export type DipActionId =
  | 'improve'
  | 'trade'
  | 'econ'
  | 'nap'
  | 'milcoop'
  | 'pact'
  | 'ally'
  | 'leave_ally'
  | 'pressure'
  | 'sanction'
  | 'lift_sanc'
  | 'embargo'
  | 'lift_embargo'
  | 'coalition'
  | 'un_res'
  | 'aid'
  | 'dispute'
  | 'resolve_dispute'
  | 'peace_conf'
  | 'war'
  | 'peace';

export const performDiplomacy = (
  state: GameState,
  actor: Country,
  target: Country,
  action: DipActionId,
  lang: 'en' | 'fa'
): { ok: boolean; msg: string } => {
  if (actor.id === target.id) return { ok: false, msg: lang === 'fa' ? 'کشور دیگری را انتخاب کنید' : 'Select another nation' };
  const T = (en: string, fa: string) => (lang === 'fa' ? fa : en);

  switch (action) {
    case 'improve': {
      const cost = actor.gdp * 0.0005;
      payFromTreasury(actor, cost);
      shiftRel(actor, target, 8);
      actor.influence = clamp(actor.influence + 0.4);
      sfx.confirm();
      return { ok: true, msg: T('Envoys sent (+8 relations)', 'هیئت دیپلماتیک اعزام شد (+۸ روابط)') };
    }
    case 'trade': {
      if (hasIn(actor.trade, target.id)) return { ok: false, msg: T('Already active', 'قبلاً فعال است') };
      if (!areOpenForTrade(actor, target)) return { ok: false, msg: T('Blocked by war or sanctions', 'به دلیل جنگ یا تحریم ممکن نیست') };
      if (!isWillAccept(target, actor, 8)) return { ok: false, msg: T('Declined — improve relations first', 'رد شد؛ ابتدا روابط را بهتر کنید') };
      linkBoth(actor, target, 'trade', true);
      shiftRel(actor, target, 7);
      sfx.trade();
      return { ok: true, msg: T('Free trade agreement signed', 'توافق تجارت آزاد امضا شد') };
    }
    case 'econ': {
      if (hasIn(actor.econ, target.id)) return { ok: false, msg: T('Already partners', 'شریک اقتصادی هستید') };
      if (!isWillAccept(target, actor, 22)) return { ok: false, msg: T('Declined — higher trust required', 'رد شد؛ اعتماد بیشتری لازم است') };
      linkBoth(actor, target, 'econ', true);
      shiftRel(actor, target, 10);
      actor.growth += 0.1;
      target.growth += 0.1;
      sfx.trade();
      return { ok: true, msg: T('Economic partnership established', 'شراکت اقتصادی برقرار شد') };
    }
    case 'nap': {
      if (hasIn(actor.nap, target.id)) return { ok: false, msg: T('Already signed', 'قبلاً امضا شده') };
      if (!isWillAccept(target, actor, 4)) return { ok: false, msg: T('Declined', 'رد شد') };
      linkBoth(actor, target, 'nap', true);
      shiftRel(actor, target, 5);
      sfx.confirm();
      return { ok: true, msg: T('Non-aggression pact signed', 'پیمان عدم تعرض امضا شد') };
    }
    case 'milcoop': {
      if (hasIn(actor.milcoop, target.id)) return { ok: false, msg: T('Already cooperating', 'همکاری فعال است') };
      if (!isWillAccept(target, actor, 28)) return { ok: false, msg: T('Declined', 'رد شد') };
      linkBoth(actor, target, 'milcoop', true);
      actor.readiness = clamp(actor.readiness + 3);
      target.readiness = clamp(target.readiness + 3);
      shiftRel(actor, target, 8);
      sfx.confirm();
      return { ok: true, msg: T('Defense cooperation launched', 'همکاری نظامی آغاز شد') };
    }
    case 'pact': {
      if (hasIn(actor.pact, target.id)) return { ok: false, msg: T('Already active', 'قبلاً فعال است') };
      if (!isWillAccept(target, actor, 30)) return { ok: false, msg: T('Declined — need warmer ties', 'رد شد؛ روابط بهتری لازم است') };
      linkBoth(actor, target, 'pact', true);
      actor.tech = clamp(actor.tech + 0.02, 0.5, 2.2);
      target.tech = clamp(target.tech + 0.01, 0.5, 2.2);
      shiftRel(actor, target, 9);
      sfx.confirm();
      return { ok: true, msg: T('Military partnership agreed (+tech)', 'شراکت نظامی امضا شد') };
    }
    case 'ally': {
      if (hasIn(actor.ally, target.id)) return { ok: false, msg: T('Already allied', 'متحد هستید') };
      if (!isWillAccept(target, actor, 52)) return { ok: false, msg: T('Declined — relations too low', 'رد شد؛ روابط کافی نیست') };
      linkBoth(actor, target, 'ally', true);
      shiftRel(actor, target, 14);
      actor.influence = clamp(actor.influence + 2.5);
      sfx.confirm();
      makeEvent(state, {
        category: 'diplomacy',
        severity: 'positive',
        titleEn: `Alliance formed: ${actor.f} ${actor.n} & ${target.f} ${target.n}`,
        titleFa: `ائتلاف جدید: ${actor.f} ${actor.fa} و ${target.f} ${target.fa}`,
        detailEn: 'Mutual defense obligations are now active.',
        detailFa: 'تعهدات دفاع متقابل فعال شد.',
        countryIds: [actor.id, target.id],
      });
      return { ok: true, msg: T('Alliance formed!', 'ائتلاف تشکیل شد!') };
    }
    case 'leave_ally': {
      if (!hasIn(actor.ally, target.id)) return { ok: false, msg: T('Not allied', 'متحد نیستید') };
      linkBoth(actor, target, 'ally', false);
      shiftRel(actor, target, -25);
      sfx.alert();
      return { ok: true, msg: T('Alliance dissolved', 'ائتلاف لغو شد') };
    }
    case 'pressure': {
      if (actor.influence < target.influence * 0.65) {
        shiftRel(actor, target, -12);
        return { ok: false, msg: T('Insufficient diplomatic clout', 'نفوذ دیپلماتیک کافی نیست') };
      }
      target.stab = clamp(target.stab - 3);
      shiftRel(actor, target, -14);
      actor.influence = clamp(actor.influence - 2);
      sfx.alert();
      return { ok: true, msg: T('Political pressure applied (−3 target stability)', 'فشار سیاسی اعمال شد (−۳ ثبات)') };
    }
    case 'sanction': {
      if (hasIn(actor.sanc, target.id)) return { ok: false, msg: T('Already sanctioned', 'قبلاً تحریم شده') };
      addUnique(actor.sanc, target.id);
      linkBoth(actor, target, 'trade', false);
      linkBoth(actor, target, 'econ', false);
      shiftRel(actor, target, -25);
      sfx.alert();
      makeEvent(state, {
        category: 'diplomacy',
        severity: 'warning',
        titleEn: `${actor.f} ${actor.n} sanctioned ${target.f} ${target.n}`,
        titleFa: `${actor.f} ${actor.fa} کشور ${target.f} ${target.fa} را تحریم کرد`,
        detailEn: 'Full bilateral trade halted.',
        detailFa: 'تجارت دوجانبه متوقف شد.',
        countryIds: [actor.id, target.id],
      });
      return { ok: true, msg: T('Sanctions imposed', 'تحریم کامل اعمال شد') };
    }
    case 'lift_sanc': {
      if (!hasIn(actor.sanc, target.id)) return { ok: false, msg: T('No active sanctions', 'تحریمی وجود ندارد') };
      removeItem(actor.sanc, target.id);
      shiftRel(actor, target, 12);
      sfx.confirm();
      return { ok: true, msg: T('Sanctions lifted', 'تحریم‌ها لغو شد') };
    }
    case 'embargo': {
      if (hasIn(actor.embargo, target.id)) return { ok: false, msg: T('Already embargoed', 'قبلاً محاصره تجاری شده') };
      addUnique(actor.embargo, target.id);
      linkBoth(actor, target, 'trade', false);
      shiftRel(actor, target, -32);
      sfx.alert();
      return { ok: true, msg: T('Trade embargo enacted', 'محاصره تجاری اعمال شد') };
    }
    case 'lift_embargo': {
      removeItem(actor.embargo, target.id);
      shiftRel(actor, target, 10);
      sfx.confirm();
      return { ok: true, msg: T('Embargo lifted', 'محاصره تجاری برداشته شد') };
    }
    case 'coalition': {
      let joined = 0;
      for (const x of Object.values(state.countries)) {
        if (x.id === actor.id || x.id === target.id) continue;
        if (getRel(x, actor) > 32 && getRel(x, target) < 0 && !hasIn(x.sanc, target.id)) {
          addUnique(x.sanc, target.id);
          shiftRel(x, target, -12);
          joined++;
        }
      }
      if (joined > 0) {
        sfx.alert();
        makeEvent(state, {
          category: 'diplomacy',
          severity: 'warning',
          titleEn: `${joined} nations joined ${actor.f} ${actor.n} sanctions on ${target.f} ${target.n}`,
          titleFa: `${joined} کشور به ائتلاف تحریمی علیه ${target.f} ${target.fa} پیوستند`,
          detailEn: 'Coordinated international pressure mounted.',
          detailFa: 'فشار هماهنگ بین‌المللی افزایش یافت.',
          countryIds: [actor.id, target.id],
        });
      }
      return { ok: joined > 0, msg: T(`${joined} nations joined coalition`, `${joined} کشور به ائتلاف پیوستند`) };
    }
    case 'un_res': {
      let yes = 0;
      let no = 0;
      const vetoes: string[] = [];
      const p5 = new Set(['USA', 'RUS', 'CHN', 'FRA', 'GBR']);
      for (const id of state.orgs['United Nations'] || []) {
        const x = state.countries[id];
        if (!x) continue;
        if (x.id === actor.id) { yes++; continue; }
        if (x.id === target.id) { no++; continue; }
        const score = getRel(x, actor) - getRel(x, target) + (Object.keys(target.war).length ? 15 : 0);
        if (score > 10) yes++;
        else if (score < -10) {
          no++;
          if (p5.has(x.id)) vetoes.push(x.n);
        }
      }
      if (vetoes.length > 0) {
        sfx.alert();
        return { ok: false, msg: T(`UN Resolution vetoed by ${vetoes.join(', ')} (${yes}-${no})`, `قطعنامه وتو شد: ${vetoes.join('، ')} (${yes}-${no})`) };
      }
      const passed = yes > no;
      if (passed) {
        target.stab = clamp(target.stab - 4);
        target.influence = clamp(target.influence - 5);
        addUnique(target.sanc, actor.id); // diplomatic chill
        sfx.confirm();
        makeEvent(state, {
          category: 'diplomacy',
          severity: 'warning',
          titleEn: `UN passed resolution against ${target.f} ${target.n} (${yes}-${no})`,
          titleFa: `قطعنامه سازمان ملل علیه ${target.f} ${target.fa} تصویب شد (${yes}-${no})`,
          detailEn: 'Target loses diplomatic influence and domestic stability.',
          detailFa: 'کشور هدف نفوذ دیپلماتیک و ثبات خود را از دست داد.',
          countryIds: [actor.id, target.id],
        });
      }
      return { ok: passed, msg: T(`UN vote ${yes}-${no}: ${passed ? 'PASSED' : 'FAILED'}`, `رای سازمان ملل ${yes}-${no}: ${passed ? 'تصویب شد' : 'رد شد'}`) };
    }
    case 'aid': {
      const amt = Math.min(actor.cash * 0.25, target.gdp * 0.012);
      if (amt < 1e7) return { ok: false, msg: T('Insufficient treasury funds', 'موجودی خزانه کافی نیست') };
      payFromTreasury(actor, amt);
      target.cash += amt;
      shiftRel(actor, target, 14);
      actor.influence = clamp(actor.influence + 1.5);
      sfx.trade();
      return { ok: true, msg: T(`Sent ${fmtMoney(amt)} economic aid (+14 ties)`, `کمک اقتصادی ${fmtMoney(amt)} ارسال شد`) };
    }
    case 'dispute': {
      if (hasIn(actor.disputes, target.id)) return { ok: false, msg: T('Dispute already active', 'اختلاف مرزی فعال است') };
      addUnique(actor.disputes, target.id);
      addUnique(target.disputes, actor.id);
      shiftRel(actor, target, -20);
      sfx.alert();
      return { ok: true, msg: T('Border claim filed (−20 relations)', 'ادعای مرزی ثبت شد') };
    }
    case 'resolve_dispute': {
      if (!hasIn(actor.disputes, target.id)) return { ok: false, msg: T('No active border dispute', 'اختلاف مرزی فعال نیست') };
      removeItem(actor.disputes, target.id);
      removeItem(target.disputes, actor.id);
      shiftRel(actor, target, 18);
      actor.stab = clamp(actor.stab + 2);
      target.stab = clamp(target.stab + 2);
      sfx.peace();
      return { ok: true, msg: T('Border dispute resolved peacefully', 'اختلاف مرزی به‌صورت مسالمت‌آمیز حل شد') };
    }
    case 'peace_conf': {
      const foes = Object.keys(target.war);
      if (!foes.length || target.war[actor.id] !== undefined) {
        return { ok: false, msg: T('Target not in an external war', 'هدف در جنگ خارجی نیست') };
      }
      const other = state.countries[foes[0]];
      if (!other) return { ok: false, msg: T('Invalid war target', 'هدف نامعتبر') };
      if (getRel(target, actor) + getRel(other, actor) + actor.influence * 0.5 > 20) {
        makePeace(state, target, other, false);
        shiftRel(actor, target, 8);
        shiftRel(actor, other, 8);
        actor.influence = clamp(actor.influence + 5);
        return { ok: true, msg: T('Peace conference succeeded!', 'کنفرانس صلح موفق بود!') };
      }
      return { ok: false, msg: T('Both sides rejected mediation', 'هر دو طرف میانجی‌گری را رد کردند') };
    }
    case 'war': {
      if (target.war[actor.id] !== undefined) return { ok: false, msg: T('Already at war', 'در حال جنگ هستید') };
      if (hasIn(actor.ally, target.id)) return { ok: false, msg: T('Leave alliance first', 'ابتدا ائتلاف را ترک کنید') };
      if (hasIn(actor.nap, target.id)) actor.stab = clamp(actor.stab - 10);
      actor.appr = clamp(actor.appr - 8);
      declareWar(state, actor, target);
      return { ok: true, msg: T('War declared', 'اعلان جنگ صادر شد') };
    }
    case 'peace': {
      if (actor.war[target.id] === undefined) return { ok: false, msg: T('Not at war', 'در جنگ نیستید') };
      if (actor.war[target.id] < -12) return { ok: false, msg: T('They refused peace — gain war score first', 'صلح رد شد؛ ابتدا برتری کسب کنید') };
      makePeace(state, actor, target, true);
      return { ok: true, msg: T('Peace treaty accepted', 'پیمان صلح پذیرفته شد') };
    }
  }
};

export const toggleSectorSanction = (state: GameState, actor: Country, target: Country, sector: SanctionSector) => {
  actor.sec[target.id] = actor.sec[target.id] || [];
  const list = actor.sec[target.id];
  if (list.includes(sector)) {
    removeItem(list, sector);
    shiftRel(actor, target, 4);
  } else {
    list.push(sector);
    shiftRel(actor, target, -6);
    sfx.alert();
  }
  if (!list.length) delete actor.sec[target.id];
  refreshMarket(state);
};

export const signTradeContract = (
  state: GameState,
  me: Country,
  partner: Country,
  dir: TradeDirection,
  goodId: string,
  qty: number,
  priceMult: number,
  months = 24,
  lang: 'en' | 'fa' = 'en'
): { ok: boolean; msg: string } => {
  const T = (en: string, fa: string) => (lang === 'fa' ? fa : en);
  if (!(qty > 0)) return { ok: false, msg: T('Enter a valid quantity', 'مقدار معتبر وارد کنید') };
  if (!areOpenForTrade(me, partner) || isSectorBlocked(me, partner, goodId)) {
    return { ok: false, msg: T('Trade blocked by war or sanctions', 'تجارت به دلیل جنگ یا تحریم مسدود است') };
  }
  const pMult = clamp(priceMult, 0.8, 1.35);
  // If pricing is too predatory, partner may reject
  if (dir === 'e' && pMult > 1.22 && getRel(partner, me) < 40) {
    return { ok: false, msg: T('Partner rejected high export price', 'شریک قیمت بالا را نپذیرفت') };
  }
  const relOk = getRel(partner, me) + me.influence * 0.15 + (dir === 'i' ? (pMult - 1) * 40 : (1 - pMult) * 40);
  if (relOk < -25) return { ok: false, msg: T('Partner refused due to poor relations', 'به دلیل روابط ضعیف رد شد') };

  const ym = state.year * 12 + state.month + months;
  const existing = me.deals.find((d) => d.id === partner.id && d.r === goodId && d.t === dir);
  if (existing) {
    existing.q = qty;
    existing.priceMult = pMult;
    existing.until = ym;
    existing.routeStatus = 'open';
  } else {
    me.deals.push({ id: partner.id, r: goodId, t: dir, q: qty, priceMult: pMult, until: ym, routeStatus: 'open' });
  }
  shiftRel(me, partner, 3);
  sfx.trade();
  return { ok: true, msg: T('Trade contract signed', 'قرارداد تجاری امضا شد') };
};

export const buyMilitaryUnit = (c: Country, unitName: string, lang: 'en' | 'fa'): { ok: boolean; msg: string } => {
  const T = (en: string, fa: string) => (lang === 'fa' ? fa : en);
  if (!c.coastal && NAVAL_UNITS.has(unitName)) {
    return { ok: false, msg: T('Landlocked nation cannot operate naval units', 'کشور محصور در خشکی نیروی دریایی نمی‌تواند بسازد') };
  }
  const q = UNIT_BATCH(unitName);
  const price = (UNIT_COSTS[unitName] || 1e8) * q;
  if (c.gdp * 0.08 < price) return { ok: false, msg: T('Exceeds procurement capacity', 'بیش از توان خرید اقتصاد است') };
  if (c.queue.length >= 8) return { ok: false, msg: T('Production queue full (max 8)', 'صف تولید پر است') };
  payFromTreasury(c, price);
  c.queue.push({ n: unitName, q, t: unitName === 'Carriers' ? 36 : (UNIT_COSTS[unitName] || 0) > 5e8 ? 16 : 6 });
  sfx.confirm();
  return { ok: true, msg: T(`Ordered ${q} × ${unitName}`, `سفارش ${q} × ${unitName} ثبت شد`) };
};

export const orderArsenalItem = (
  state: GameState,
  me: Country,
  itemId: string,
  qty: number,
  lang: 'en' | 'fa'
): { ok: boolean; msg: string } => {
  const T = (en: string, fa: string) => (lang === 'fa' ? fa : en);
  const it = ARSENAL_BY_ID[itemId];
  if (!it || qty <= 0) return { ok: false, msg: T('Invalid item or quantity', 'مورد یا تعداد نامعتبر') };
  const seller = state.countries[it.seller];
  if (!seller) return { ok: false, msg: T('Supplier unavailable', 'فروشنده در دسترس نیست') };
  if (seller.id !== me.id && (!areOpenForTrade(me, seller) || hasSectorSanction(seller, me, 'arms') || getRel(me, seller) < 15)) {
    return { ok: false, msg: T('Supplier refused arms export', 'فروشنده فروش سلاح را نپذیرفت') };
  }
  const total = it.unitPriceM * 1e6 * qty;
  if (me.gdp * 0.08 < total) return { ok: false, msg: T('Too expensive right now', 'هزینه بیش از حد توان است') };
  payFromTreasury(me, total);
  if (seller.id !== me.id) seller.cash += total * 0.85;
  me.orders.push({ n: it.id, q: qty, t: Math.max(3, Math.min(24, Math.ceil(qty / 4) + 3)), from: seller.id });
  sfx.confirm();
  return { ok: true, msg: T(`Ordered ${qty} × ${it.id} (${fmtMoney(total)})`, `سفارش ${qty} × ${it.id} ثبت شد`) };
};

export const startProject = (c: Country, projId: string, lang: 'en' | 'fa'): { ok: boolean; msg: string } => {
  const T = (en: string, fa: string) => (lang === 'fa' ? fa : en);
  const p = PROJECT_BY_ID[projId];
  if (!p) return { ok: false, msg: T('Invalid project', 'پروژه نامعتبر') };
  if (c.proj.some((x) => x.k === projId)) return { ok: false, msg: T('Already under construction', 'در حال ساخت است') };
  if (c.proj.length >= 10) return { ok: false, msg: T('Maximum 10 active projects', 'حداکثر ۱۰ پروژه همزمان') };
  const cost = c.gdp * p.costPct;
  payFromTreasury(c, cost);
  c.proj.push({ k: projId, t: p.months, total: p.months });
  sfx.project();
  return { ok: true, msg: T(`Started ${p.en} (${fmtMoney(cost)})`, `شروع ${p.fa} (${fmtMoney(cost)})`) };
};

export const applyQuickCash = (state: GameState, c: Country, id: string, lang: 'en' | 'fa'): { ok: boolean; msg: string } => {
  const T = (en: string, fa: string) => (lang === 'fa' ? fa : en);
  const a = QUICK_CASH.find((x) => x.id === id);
  if (!a) return { ok: false, msg: '' };
  const now = state.year * 12 + state.month;
  if ((c.cd[id] || 0) > now) {
    const rem = c.cd[id] - now;
    return { ok: false, msg: T(`Cooldown: ${rem} months left`, `${rem} ماه تا استفاده مجدد`) };
  }
  const gained = c.gdp * a.pct;
  c.cash += gained;
  if (id === 'bond') c.debt = clamp(c.debt + 3, 0, 400);
  if (id === 'priv') c.appr = clamp(c.appr - 4);
  if (id === 'gold') c.cur = clamp(c.cur * 0.98, 0.3, 3);
  if (id === 'fest') c.appr = clamp(c.appr + 2);
  if (id === 'tax') c.stab = clamp(c.stab + 1);
  c.cd[id] = now + a.cd;
  sfx.trade();
  return { ok: true, msg: T(`+${fmtMoney(gained)} added to treasury`, `+${fmtMoney(gained)} به خزانه افزوده شد`) };
};

export const executeStrike = (
  state: GameState,
  me: Country,
  target: Country,
  plan: Record<string, number>,
  aim: { mil: number; eco: number; inf: number },
  lang: 'en' | 'fa'
): { ok: boolean; msg: string; report?: OperationReport } => {
  const entries = Object.entries(plan).filter(([, q]) => q > 0);
  if (!entries.length) return { ok: false, msg: lang === 'fa' ? 'حداقل یک سامانه انتخاب کنید' : 'Select at least one system' };

  if (me.war[target.id] === undefined) {
    declareWar(state, me, target);
  }

  let strikePower = 0;
  for (const [id, q] of entries) {
    const it = ARSENAL_BY_ID[id];
    if (!it) continue;
    const avail = me.inv[id] || 0;
    const used = Math.min(avail, q);
    me.inv[id] = avail - used;
    const w = it.cat === 'm' ? 1.4 : it.cat === 'a' ? 2.1 : it.cat === 'd' ? 0.5 : it.cat === 'n' ? 4 : 1.0;
    strikePower += used * w * (0.6 + Math.sqrt(it.unitPriceM) * 0.14);
  }

  const defFactor = clamp((target.u['Air defence'] || 0) * 0.015 + (target.u.Radar || 0) * 0.008 + target.tech * 0.08, 0.05, 0.72);
  const luck = 0.8 + rand() * 0.4;
  const eff = strikePower * (1 - defFactor) * luck * (0.6 + me.readiness / 180);
  const damagePct = clamp(eff / (Math.sqrt(calcPower(target) + 1) * 4 + 12), 0.01, 0.48);

  const moneyLoss = Math.min(target.gdp * 0.25, target.gdp * damagePct * (aim.eco / 100) * 0.35);
  const powerLoss = damagePct * (aim.mil / 100) * 1.4;
  const stabLoss = damagePct * (aim.inf / 100) * 35;

  target.gdp = Math.max(1e7, target.gdp - moneyLoss);
  target.stab = clamp(target.stab - stabLoss);
  target.infra = clamp(target.infra - damagePct * (aim.inf / 100) * 18);
  target.supply = clamp(target.supply - damagePct * 25);

  const killed: string[] = [];
  for (const [uName, count] of Object.entries(target.u)) {
    if (count <= 0) continue;
    const lost = Math.floor(count * Math.min(0.45, powerLoss * (0.3 + rand() * 0.5)));
    if (lost > 0) {
      target.u[uName] = count - lost;
      if (killed.length < 4) killed.push(`${lost} ${uName}`);
    }
  }

  const retalRatio = Math.max(0, 1 - damagePct * 2) * clamp(calcPower(target) / (calcPower(me) + 1), 0, 1.8) * 0.025 * luck;
  if (retalRatio > 0.004) {
    for (const uName of Object.keys(me.u)) {
      me.u[uName] = Math.floor(me.u[uName] * (1 - retalRatio * 0.4));
    }
    me.stab = clamp(me.stab - retalRatio * 65);
  }

  me.war[target.id] = clamp((me.war[target.id] || 0) + damagePct * 95, -100, 100);
  target.war[me.id] = -me.war[target.id];

  const report: OperationReport = {
    id: Math.random().toString(36).slice(2, 9),
    targetId: target.id,
    date: `${MONTHS_EN[state.month]} ${state.year}`,
    grade: damagePct > 0.2 ? 'major' : damagePct > 0.08 ? 'partial' : 'weak',
    damagePct: Number((damagePct * 100).toFixed(1)),
    moneyLoss,
    powerLoss: Number((powerLoss * 100).toFixed(1)),
    interceptPct: Math.round(defFactor * 100),
    friendlyLossPct: Number((retalRatio * 100).toFixed(1)),
    retaliation: retalRatio > 0.004,
    killedSummary: killed.join(', ') || (lang === 'fa' ? 'ناچیز' : 'Minimal'),
  };
  state.lastReport = report;
  sfx.war();
  makeEvent(state, {
    category: 'war',
    severity: 'critical',
    titleEn: `Strategic operation on ${target.f} ${target.n} (${report.damagePct}% dmg)`,
    titleFa: `عملیات راهبردی علیه ${target.f} ${target.fa} (${report.damagePct}٪ خسارت)`,
    detailEn: `Air defence intercepted ${report.interceptPct}%. Estimated loss: ${fmtMoney(moneyLoss)}.`,
    detailFa: `پدافند هوایی ${report.interceptPct}٪ را رهگیری کرد. خسارت مالی: ${fmtMoney(moneyLoss)}.`,
    countryIds: [me.id, target.id],
  });
  return { ok: true, msg: lang === 'fa' ? 'عملیات اجرا شد' : 'Operation completed', report };
};

export const annexCountry = (state: GameState, me: Country, target: Country, lang: 'en' | 'fa'): { ok: boolean; msg: string } => {
  const score = me.war[target.id];
  if (score === undefined || score < 55) {
    return { ok: false, msg: lang === 'fa' ? 'ابتدا امتیاز جنگ را به ۵۵+ برسانید' : 'Reach +55 war score first' };
  }
  const id = target.id;
  me.land = Array.from(new Set([...me.land, id, ...target.land]));
  me.pop += target.pop;
  me.gdp += target.gdp * 0.72;
  me.cash += target.cash * 0.5;
  me.stab = clamp(me.stab - 8);
  me.appr = clamp(me.appr - 4);
  for (const r of target.res) addUnique(me.res, r);

  // Full cleanup of references across all countries
  for (const c of Object.values(state.countries)) {
    delete c.war[id];
    delete c.rel[id];
    delete c.sec[id];
    delete c.tariffs[id];
    removeItem(c.ally, id);
    removeItem(c.nap, id);
    removeItem(c.trade, id);
    removeItem(c.pact, id);
    removeItem(c.econ, id);
    removeItem(c.milcoop, id);
    removeItem(c.sanc, id);
    removeItem(c.embargo, id);
    removeItem(c.disputes, id);
    c.deals = c.deals.filter((d) => d.id !== id);
    c.docs = c.docs.filter((d) => d.id !== id);
    c.orders = c.orders.filter((o) => o.from !== id);
    if (c.id !== me.id) shiftRel(c, me, -18);
  }
  for (const orgName of Object.keys(state.orgs)) {
    removeItem(state.orgs[orgName], id);
  }
  delete state.countries[id];
  state.selId = me.id;
  refreshMarket(state);
  sfx.war();
  makeEvent(state, {
    category: 'war',
    severity: 'critical',
    titleEn: `${me.f} ${me.n} annexed ${target.f} ${target.n}`,
    titleFa: `${me.f} ${me.fa} کشور ${target.f} ${target.fa} را ضمیمه کرد`,
    detailEn: 'Global relations fell sharply due to territorial expansion.',
    detailFa: 'روابط جهانی به دلیل تغییر مرزها دچار تنش شدید شد.',
    countryIds: [me.id],
  });
  return { ok: true, msg: lang === 'fa' ? 'کشور ضمیمه شد' : 'Territory annexed' };
};

export const autoCoverVitalNeeds = (state: GameState, me: Country): number => {
  refreshMarket(state);
  let signed = 0;
  for (const goodId of VITAL_GOODS) {
    const cov = getNeedCoverage(state, me, goodId);
    let left = cov.need - cov.contracted;
    if (left <= 0) continue;
    const cands = (state.market.exporters[goodId] || [])
      .map((x) => ({ c: state.countries[x.id], s: x.surplus }))
      .filter((x) => x.c && x.c.id !== me.id && areOpenForTrade(me, x.c) && !isSectorBlocked(me, x.c, goodId))
      .sort((a, b) => getRel(me, b.c) - getRel(me, a.c));
    for (const cand of cands) {
      if (left <= 0) break;
      const chunk = Math.min(left, cand.s * 0.55);
      if (chunk <= 0) continue;
      const res = signTradeContract(state, me, cand.c, 'i', goodId, Number(chunk.toFixed(2)), 1.0, 24);
      if (res.ok) {
        left -= chunk;
        signed++;
      }
    }
  }
  return signed;
};

export const autoSellSurpluses = (state: GameState, me: Country): { count: number; estUsd: number } => {
  refreshMarket(state);
  let count = 0;
  let estUsd = 0;
  const exports = getTradeItems(state, me, 'e').slice(0, 8);
  for (const item of exports) {
    const already = me.deals.filter((d) => d.t === 'e' && d.r === item.goodId).reduce((s, d) => s + d.q, 0);
    const left = item.volume - already;
    if (left <= 0) continue;
    const buyers = Object.values(state.countries)
      .filter((b) => b.id !== me.id && areOpenForTrade(me, b) && !isSectorBlocked(me, b, item.goodId) && netGood(state, b, item.goodId) < 0)
      .sort((a, b) => getRel(me, b) - getRel(me, a))
      .slice(0, 2);
    for (const b of buyers) {
      const want = Math.min(left * 0.45, Math.abs(netGood(state, b, item.goodId)) * 0.6);
      if (want <= 0) continue;
      const r = signTradeContract(state, me, b, 'e', item.goodId, Number(want.toFixed(2)), 1.0, 18);
      if (r.ok) {
        count++;
        estUsd += goodValueUsd(state, item.goodId, want);
      }
    }
  }
  return { count, estUsd };
};

export const getAdvisorTips = (state: GameState, c: Country, lang: 'en' | 'fa'): { text: string; tab: string }[] => {
  const T = (en: string, fa: string) => (lang === 'fa' ? fa : en);
  const tips: { text: string; tab: string }[] = [];
  if (Object.keys(c.war).length > 0) {
    tips.push({ text: T('Active war — manage forces or seek peace', 'جنگ فعال — نیروها را مدیریت کنید یا صلح کنید'), tab: 'military' });
  }
  if (c.inf > 10) {
    tips.push({ text: T(`Inflation high (${c.inf.toFixed(1)}%) — raise central bank rate`, `تورم بالا (${c.inf.toFixed(1)}٪) — نرخ بهره را بالا ببرید`), tab: 'economy' });
  }
  if (c.energyBal < -15) {
    tips.push({ text: T('Energy deficit dragging industry — build power plants or import', 'کمبود انرژی — نیروگاه بسازید یا وارد کنید'), tab: 'projects' });
  }
  if (c.foodBal < -12) {
    tips.push({ text: T('Food shortage risk — secure grain/food import contracts', 'خطر کمبود غذا — قرارداد واردات ببندید'), tab: 'trade' });
  }
  if (c.debt > 110) {
    tips.push({ text: T(`High debt (${c.debt.toFixed(0)}% GDP) — trim spending or enable austerity`, `بدهی بالا (${c.debt.toFixed(0)}٪) — هزینه‌ها را کاهش دهید`), tab: 'economy' });
  }
  if (c.appr < 40) {
    tips.push({ text: T('Low public approval — boost subsidies or social projects', 'محبوبیت پایین — یارانه یا مسکن را تقویت کنید'), tab: 'politics' });
  }
  if (c.proj.length === 0) {
    tips.push({ text: T('No active projects — invest in infrastructure or chips', 'هیچ پروژه‌ای فعال نیست — روی زیرساخت سرمایه‌گذاری کنید'), tab: 'projects' });
  }
  if (!tips.length) {
    tips.push({ text: T('Economy stable — expand trade deals & alliances', 'اقتصاد پایدار است — توافق‌های تجاری و ائتلاف‌ها را گسترش دهید'), tab: 'diplomacy' });
  }
  return tips.slice(0, 4);
};

export const forecastEconomy = (c: Country, months = 12) => {
  const pts: { label: string; gdp: number; inf: number; debt: number }[] = [];
  let gdp = c.gdp;
  let inf = c.inf;
  let debt = c.debt;
  for (let i = 1; i <= months; i++) {
    gdp *= 1 + c.growth / 1200;
    inf = clamp(inf + (c.base - (c.rate - 5) * 0.45 - inf) * 0.08, 0.2, 200);
    debt = clamp(debt + c.deficit / 12, 0, 400);
    pts.push({ label: `+${i}m`, gdp, inf: Number(inf.toFixed(2)), debt: Number(debt.toFixed(1)) });
  }
  return pts;
};

const runDynamicEvents = (state: GameState, settings: GameSettings) => {
  const list = Object.values(state.countries);
  if (!list.length) return;
  const rolls = settings.eventRate === 2 ? 2 : 1;
  for (let r = 0; r < rolls; r++) {
    const chance = settings.eventRate === 0.5 ? 0.07 : settings.eventRate === 1 ? 0.14 : 0.24;
    if (rand() > chance) continue;
    const t = pick(list);
    const kind = Math.floor(rand() * 10);

    if (kind === 0) {
      state.market.shocks.Oil = clamp((state.market.shocks.Oil || 0) + 0.35, -0.4, 0.9);
      makeEvent(state, {
        category: 'economy',
        severity: 'warning',
        titleEn: 'Global Energy Supply Shock',
        titleFa: 'شوک جهانی عرضه انرژی',
        detailEn: 'Strait disruptions drove oil and shipping costs higher across importers.',
        detailFa: 'اختلال در خطوط انرژی باعث جهش قیمت نفت شد.',
      });
    } else if (kind === 1) {
      state.market.shocks.Food = clamp((state.market.shocks.Food || 0) + 0.28, -0.3, 0.8);
      makeEvent(state, {
        category: 'disaster',
        severity: 'warning',
        titleEn: `Drought & harvest shortfall in ${t.f} ${t.n}`,
        titleFa: `خشکسالی و افت محصول در ${t.f} ${t.fa}`,
        detailEn: 'Global food prices ticked upward and domestic approval dipped.',
        detailFa: 'قیمت جهانی غذا افزایش یافت.',
        countryIds: [t.id],
      });
      t.foodBal = clamp(t.foodBal - 12, -100, 100);
      t.appr = clamp(t.appr - 3);
    } else if (kind === 2) {
      t.tech = clamp(t.tech + 0.06, 0.5, 2.2);
      t.gdp *= 1.01;
      makeEvent(state, {
        category: 'tech',
        severity: 'positive',
        titleEn: `Tech breakthrough in ${t.f} ${t.n}`,
        titleFa: `پیشرفت فناوری در ${t.f} ${t.fa}`,
        detailEn: 'Domestic R&D boosted productivity and industrial output.',
        detailFa: 'نوآوری باعث افزایش بهره‌وری و رشد صنعتی شد.',
        countryIds: [t.id],
      });
    } else if (kind === 3) {
      for (const c of list) {
        c.growth -= 0.9;
        c.crisis = Math.max(c.crisis, 5);
      }
      makeEvent(state, {
        category: 'economy',
        severity: 'critical',
        titleEn: 'Global Financial Volatility',
        titleFa: 'نوسانات مالی جهانی',
        detailEn: 'Credit tightening slowed GDP growth across major economies.',
        detailFa: 'انقباض اعتباری رشد اقتصادی جهان را کاهش داد.',
      });
    } else if (kind === 4) {
      t.gdp *= 0.975;
      t.stab = clamp(t.stab - 6);
      t.infra = clamp(t.infra - 3, 20, 100);
      makeEvent(state, {
        category: 'disaster',
        severity: 'critical',
        titleEn: `Natural disaster struck ${t.f} ${t.n}`,
        titleFa: `بلای طبیعی در ${t.f} ${t.fa}`,
        detailEn: 'Infrastructure repair costs weighed on GDP and stability.',
        detailFa: 'هزینه‌های بازسازی بر اقتصاد و ثبات فشار آورد.',
        countryIds: [t.id],
      });
    } else if (kind === 5) {
      t.industryIdx = clamp(t.industryIdx + 10, 20, 150);
      t.gdp *= 1.015;
      t.un = clamp(t.un - 0.8, 1, 50);
      makeEvent(state, {
        category: 'economy',
        severity: 'positive',
        titleEn: `Industrial expansion boom in ${t.f} ${t.n}`,
        titleFa: `جهش تولید صنعتی در ${t.f} ${t.fa}`,
        detailEn: 'New manufacturing hubs expanded jobs and export capacity.',
        detailFa: 'شهرک‌های صنعتی جدید اشتغال و صادرات را تقویت کردند.',
        countryIds: [t.id],
      });
    } else if (kind === 6) {
      state.market.shocks.Chips = clamp((state.market.shocks.Chips || 0) + 0.3, -0.3, 0.7);
      makeEvent(state, {
        category: 'trade',
        severity: 'warning',
        titleEn: 'Semiconductor supply bottleneck',
        titleFa: 'گلوگاه زنجیره تأمین تراشه',
        detailEn: 'High-tech manufacturing faced component delays and higher prices.',
        detailFa: 'تولید فناوری پیشرفته با تأخیر و افزایش قیمت روبه‌رو شد.',
      });
    } else if (kind === 7) {
      const n2 = pick(list);
      if (n2.id !== t.id) {
        addUnique(t.disputes, n2.id);
        addUnique(n2.disputes, t.id);
        shiftRel(t, n2, -16);
        makeEvent(state, {
          category: 'diplomacy',
          severity: 'warning',
          titleEn: `Border tension: ${t.f} ${t.n} & ${n2.f} ${n2.n}`,
          titleFa: `تنش مرزی: ${t.f} ${t.fa} و ${n2.f} ${n2.fa}`,
          detailEn: 'Diplomatic relations dipped amid territorial friction.',
          detailFa: 'روابط دو کشور به دلیل اختلافات مرزی سرد شد.',
          countryIds: [t.id, n2.id],
        });
      }
    } else if (kind === 8) {
      t.stab = clamp(t.stab - 8);
      t.appr = clamp(t.appr - 6);
      makeEvent(state, {
        category: 'politics',
        severity: 'warning',
        titleEn: `Political unrest in ${t.f} ${t.n}`,
        titleFa: `ناآرامی سیاسی در ${t.f} ${t.fa}`,
        detailEn: 'Protests pressured leadership to reform subsidies and taxes.',
        detailFa: 'اعتراضات داخلی فشار بر دولت را افزایش داد.',
        countryIds: [t.id],
      });
    } else {
      t.pop *= 1.008;
      t.energyBal = clamp(t.energyBal + 6, -100, 100);
      makeEvent(state, {
        category: 'tech',
        severity: 'positive',
        titleEn: `Clean energy grid milestone in ${t.f} ${t.n}`,
        titleFa: `پیشرفت انرژی پاک در ${t.f} ${t.fa}`,
        detailEn: 'Renewable capacity reduced fuel import dependency.',
        detailFa: 'ظرفیت تجدیدپذیر وابستگی به واردات سوخت را کاهش داد.',
        countryIds: [t.id],
      });
    }
  }
};

const runSmartAI = (state: GameState, settings: GameSettings) => {
  const list = Object.values(state.countries);
  const sampleCount = Math.min(list.length, 32);
  for (let i = 0; i < sampleCount; i++) {
    const a = pick(list);
    if (!a || a.id === state.meId) continue;

    // 1. Monetary policy: hike rates when inflation is high, cut in recession
    if (a.inf > 8) a.rate = clamp(a.rate + 0.5, 0.5, 35);
    else if (a.inf < 2.2 && a.growth < 1.5) a.rate = clamp(a.rate - 0.4, 0.5, 35);

    // 2. Fiscal response: manage debt & stability
    if (a.debt > 125 && a.tax < 40) a.tax = clamp(a.tax + 0.4, 10, 55);
    if (a.appr < 38 && a.sub < 4) a.sub = clamp(a.sub + 0.3, 0, 10);
    if (a.debt > 110 && a.sub > 1) a.sub = clamp(a.sub - 0.3, 0, 10);

    // 3. Smart development plan & infrastructure
    if (a.energyBal < -18) a.devPlan = 'energy';
    else if (a.foodBal < -15) a.devPlan = 'welfare';
    else if (a.personality === 'mercantile') a.devPlan = 'industry';
    else if (a.personality === 'expansionist' && Object.keys(a.war).length > 0) a.devPlan = 'defense';
    else if (a.tech > 1.2) a.devPlan = 'tech';

    if (a.proj.length < 2 && a.cash > a.gdp * 0.025 && rand() < 0.22) {
      const candidateProj =
        a.energyBal < -15 ? 'solar' : a.foodBal < -15 ? 'farm' : a.infra < 55 ? 'rail' : a.tech < 1.0 ? 'uni' : 'ind';
      startProject(a, candidateProj, 'en');
    }

    // 4. Diplomacy & Trade based on personality & interests
    const b = pick(list);
    if (!b || b.id === a.id || b.id === state.meId) continue;
    const r = getRel(a, b);
    if (r > 18 && !hasIn(a.trade, b.id) && areOpenForTrade(a, b) && (a.personality === 'mercantile' || rand() < 0.45)) {
      linkBoth(a, b, 'trade', true);
      shiftRel(a, b, 3);
    } else if (r > 52 && !hasIn(a.ally, b.id) && rand() < 0.14) {
      linkBoth(a, b, 'ally', true);
    } else if (r < -42 && !hasIn(a.sanc, b.id) && a.gdp > b.gdp * 0.4 && rand() < 0.12) {
      addUnique(a.sanc, b.id);
      linkBoth(a, b, 'trade', false);
    }

    // 5. Peace & War calculation (not random)
    const wars = Object.keys(a.war);
    if (wars.length > 0) {
      const foe = state.countries[wars[0]];
      if (foe && foe.id !== state.meId && (a.war[foe.id] < -35 || a.stab < 28 || rand() < 0.05)) {
        makePeace(state, a, foe, true);
      } else if (foe) {
        const adv = calcPower(a) / Math.max(1, calcPower(foe));
        a.war[foe.id] = clamp((a.war[foe.id] || 0) + (adv - 1) * 4 + (rand() - 0.45) * 3, -100, 100);
        foe.war[a.id] = -a.war[foe.id];
      }
    } else if (
      settings.aiAggression > 0 &&
      (a.personality === 'expansionist' || a.agg > 0.5) &&
      r < -62 &&
      a.stab > 55 &&
      calcPower(a) > calcPower(b) * 1.45 &&
      !b.nukes &&
      rand() < (settings.aiAggression === 2 ? 0.055 : 0.018)
    ) {
      declareWar(state, a, b, false, settings);
    }
  }
};

export const advanceMonth = (state: GameState, settings: GameSettings) => {
  if (state.ended) return;
  state.month += 1;
  if (state.month > 11) {
    state.month = 0;
    state.year += 1;
  }
  state.day = 1;

  // Decay shocks and update commodity prices
  for (const g of GOODS) {
    const sh = state.market.shocks[g.id] || 0;
    if (Math.abs(sh) > 0.005) {
      state.market.shocks[g.id] = sh * 0.9;
    } else {
      delete state.market.shocks[g.id];
    }
    const warCount = g.producers.filter((id) => state.countries[id] && Object.keys(state.countries[id].war).length > 0).length;
    const supplyHit = g.producers.length ? warCount / g.producers.length : 0;
    const targetIdx = clamp(100 * (1 + (state.market.shocks[g.id] || 0) + supplyHit * 0.35 + (rand() - 0.5) * 0.04), 45, 290);
    state.market.prices[g.id] = (state.market.prices[g.id] || 100) * 0.78 + targetIdx * 0.22;
  }

  refreshMarket(state);

  // Compute global sanctions impact
  const sancHitByGdp: Record<string, number> = {};
  for (const c of Object.values(state.countries)) {
    for (const tid of c.sanc) {
      sancHitByGdp[tid] = (sancHitByGdp[tid] || 0) + c.gdp;
    }
    for (const tid of c.embargo) {
      sancHitByGdp[tid] = (sancHitByGdp[tid] || 0) + c.gdp * 1.2;
    }
  }

  const worldGdp = Math.max(1, state.market.totalGdp);
  const nowYm = state.year * 12 + state.month;

  for (const c of Object.values(state.countries)) {
    const wars = Object.keys(c.war).length;
    const plan = DEV_PLANS.find((p) => p.id === c.devPlan) || DEV_PLANS[0];
    const sancDrag = ((sancHitByGdp[c.id] || 0) / worldGdp) * 7.5;
    const oilPriceRatio = (state.market.prices.Oil || 100) / 100;
    const foodPriceRatio = (state.market.prices.Food || 100) / 100;

    // Resource energy & food balances
    const hasOil = c.res.includes('Oil') || c.res.includes('Natural gas');
    const energyTarget = (hasOil ? 28 : -16) + (c.lv.solar || 0) * 9 + (c.lv.nuke || 0) * 18 + (c.lv.ref || 0) * 10 + (c.policies.greenTransition ? 10 : 0) - (c.policies.industrialDrive ? 10 : 0) + plan.energyDelta * 8 - wars * 8;
    c.energyBal = clamp(c.energyBal + (energyTarget - c.energyBal) * 0.14, -100, 100);
    const hasFood = c.res.includes('Food') || c.res.includes('Rice');
    const foodTarget = (hasFood ? 22 : -10) + (c.lv.farm || 0) * 12 + (c.lv.dam || 0) * 6 + plan.foodDelta * 8 - wars * 7;
    c.foodBal = clamp(c.foodBal + (foodTarget - c.foodBal) * 0.14, -100, 100);

    // Strategic reserves update
    c.reserves.oil = clamp(c.reserves.oil + (c.energyBal > 0 ? 0.18 : -0.14), 0, 24);
    c.reserves.gas = clamp(c.reserves.gas + (c.energyBal > 0 ? 0.16 : -0.14), 0, 24);
    c.reserves.food = clamp(c.reserves.food + (c.foodBal > 0 ? 0.16 : -0.12), 0, 24);
    c.reserves.medical = clamp(c.reserves.medical + (c.lv.med || 0) * 0.15 + (c.tech > 1.1 ? 0.05 : -0.05), 0, 24);

    // Policy modifiers
    const polGrowth =
      (c.policies.stimulus ? 0.75 : 0) -
      (c.policies.austerity ? 0.6 : 0) +
      (c.policies.industrialDrive ? 0.55 : 0) +
      (c.policies.tradeLiberalization ? 0.45 : 0) +
      (c.policies.priceControls ? -0.35 : 0);
    const polInf =
      (c.policies.stimulus ? 0.75 : 0) -
      (c.policies.priceControls ? 1.1 : 0) +
      (c.policies.austerity ? -0.35 : 0);
    const polRev = (c.policies.antiCorruption ? 1.2 : 0) - (c.policies.tradeLiberalization ? 0.4 : 0);
    const polSpend =
      (c.policies.stimulus ? 1.4 : 0) -
      (c.policies.austerity ? 2.0 : 0) +
      (c.policies.educationBoost ? 0.5 : 0) +
      (c.policies.greenTransition ? 0.4 : 0) +
      (c.policies.borderSecurity ? 0.35 : 0);

    // Trade balance approximation from active contracts & top flows
    let netTradeUsd = 0;
    for (const d of c.deals) {
      if (d.until <= nowYm || !state.countries[d.id] || !areOpenForTrade(c, state.countries[d.id])) {
        d.routeStatus = 'blocked';
        continue;
      }
      d.routeStatus = 'open';
      const val = goodValueUsd(state, d.r, d.q) * d.priceMult;
      netTradeUsd += d.t === 'e' ? val : -val;
    }
    const expBoost = c.res.length * 0.16;
    c.tradeBalance = netTradeUsd + c.gdp * ((expBoost - (hasOil ? 0 : (oilPriceRatio - 1) * 1.4) + (c.open - 0.45) * 1.2) / 100);

    // Interconnected GDP growth
    const basePotential = c.gdp / c.pop < 15000 ? 3.5 : 2.0;
    const energyPenalty = c.energyBal < -20 ? Math.abs(c.energyBal + 20) * 0.045 : 0;
    const foodPenalty = c.foodBal < -20 ? Math.abs(c.foodBal + 20) * 0.035 : 0;
    const taxDrag = Math.max(0, c.tax - 30) * 0.075;
    const debtDrag = Math.max(0, c.debt - 90) * 0.025;
    const rateDrag = Math.max(0, c.rate - 6) * 0.11;
    const tradeBonus = Math.min(c.trade.length, 30) * 0.028 + Math.min(c.econ.length, 10) * 0.06;
    const infraBonus = (c.infra - 55) * 0.02;
    const recessionDrag = c.crisis > 0 ? -1.4 : 0;

    c.growth = clamp(
      basePotential +
        tradeBonus +
        expBoost +
        infraBonus +
        plan.growthBonus +
        polGrowth +
        recessionDrag -
        energyPenalty -
        foodPenalty -
        taxDrag -
        debtDrag -
        rateDrag -
        sancDrag -
        wars * 2.1,
      -9.5,
      11.5
    );
    if (c.crisis > 0) c.crisis -= 1;
    c.recession = c.growth < -0.5;

    c.gdp = Math.max(1e7, c.gdp * (1 + (c.growth + (rand() - 0.5) * 0.6) / 1200));
    c.pop *= 1 + (c.gr === 'Africa' ? 0.022 : c.gr === 'Europe' ? 0.002 : 0.007) / 12;

    // Fiscal accounting (unified with treasury cash!)
    const projIncome = c.gdp * Object.entries(c.lv).reduce((s, [k, n]) => s + (PROJECT_BY_ID[k]?.annualIncomePct || 0) * n, 0);
    const revPct = c.tax + polRev + (c.trade.length * 0.04);
    const interestPct = c.debt * (0.025 + Math.max(0, c.rate - 2) * 0.0018);
    const spendPct = Math.max(6, c.social + c.mil + c.infraSpend + c.rdSpend + c.sub + interestPct + 5 + polSpend);
    c.rev = c.gdp * (revPct / 100) + projIncome;
    c.spend = c.gdp * (spendPct / 100);
    const defPct = ((c.spend - c.rev) / Math.max(1, c.gdp)) * 100;
    c.deficit = defPct;
    const monthlyCashFlow = (c.rev - c.spend) / 12 + (c.id === state.meId ? netTradeUsd * 0.04 / 12 : 0);
    c.cash += monthlyCashFlow;
    if (c.cash < 0) {
      c.debt = clamp(c.debt + (-c.cash / Math.max(1, c.gdp)) * 100, 0, 400);
      c.cash = 0;
    }

    // Inflation dynamics (demand-pull + cost-push + monetary rate)
    const energyInf = c.energyBal < -10 ? Math.abs(c.energyBal + 10) * 0.08 : 0;
    const foodInf = Math.max(0, (foodPriceRatio - 1) * 4);
    const targetInf =
      c.base -
      (c.rate - 5) * 0.55 -
      c.sub * 0.45 +
      energyInf +
      foodInf +
      Math.max(0, defPct - 3) * 0.45 +
      sancDrag * 0.9 +
      wars * 2.5 +
      plan.infDelta +
      polInf;
    c.inf = clamp(c.inf + (targetInf - c.inf) * 0.09, 0.2, 180);
    c.cpi *= 1 + c.inf / 1200;

    // Industrial production, consumption, unemployment, infrastructure
    const indTarget = clamp(65 + c.growth * 4.5 + (c.policies.industrialDrive ? 12 : 0) + (c.energyBal < -20 ? c.energyBal * 0.35 : 0) + (c.lv.ind || 0) * 5, 20, 150);
    c.industryIdx += (indTarget - c.industryIdx) * 0.1;
    const unTarget = clamp(c.un - (c.growth - 2.2) * 0.25 - (c.policies.industrialDrive ? 0.3 : 0) + (c.policies.austerity ? 0.25 : 0), 1.8, 42);
    c.un = unTarget;
    c.consumption = clamp(c.consumption + (c.growth * 0.3 - (c.inf - 4) * 0.14 - (c.tax - 30) * 0.05) * 0.25, 25, 150);
    c.infra = clamp(c.infra + (c.infraSpend - 2.5) * 0.045 - wars * 0.25, 20, 100);

    // Tech progression
    const rdGain = (c.rdSpend * 0.0012 + (c.policies.educationBoost ? 0.0015 : 0) + plan.techDelta * 0.15) * (c.id === state.meId ? 1.15 : 0.6);
    c.tech = clamp(c.tech + rdGain, 0.5, 2.2);
    if (c.rdSpend > 2.2 && rand() < 0.04) {
      const tracks = Object.keys(c.techTracks) as (keyof Country['techTracks'])[];
      const tk = pick(tracks);
      if (c.techTracks[tk] < 5) c.techTracks[tk] += 1;
    }

    // Approval, stability, influence
    const apprDelta =
      c.sub * 0.22 +
      (c.growth - 2) * 0.24 -
      (c.inf - 4) * 0.11 -
      (c.un - 7) * 0.07 -
      (c.tax - 30) * 0.05 +
      (c.social - 18) * 0.05 -
      wars * 0.75 +
      plan.apprDelta +
      (c.policies.austerity ? -0.25 : 0) +
      (c.policies.conscription ? -0.22 : 0) +
      (c.policies.greenTransition ? 0.12 : 0) +
      (50 - c.appr) * 0.03;
    c.appr = clamp(c.appr + apprDelta, 5, 98);

    const stabDelta =
      (c.appr - 48) * 0.04 -
      (c.inf - 10) * 0.05 -
      wars * 0.65 +
      (c.policies.antiCorruption ? 0.12 : 0) +
      (c.policies.borderSecurity ? 0.1 : 0) +
      (c.policies.educationBoost ? 0.08 : 0) +
      (62 - c.stab) * 0.025;
    c.stab = clamp(c.stab + stabDelta, 5, 98);
    c.influence = clamp(Math.log10(Math.max(1e8, c.gdp)) * 6.8 - 46 + c.ally.length * 1.4 + (c.nukes > 0 ? 9 : 0) + calcPower(c) * 0.008, 4, 100);

    // Military upkeep, readiness, recruitment, queues
    c.upkeep = calcUnitUpkeep(c);
    const fundRatio = (c.gdp * (c.mil / 100)) / Math.max(1, c.upkeep);
    c.readiness = clamp(c.readiness + (clamp(38 + fundRatio * 28, 22, 98) - c.readiness) * 0.09 - wars * 0.8 + (c.policies.conscription ? 0.35 : 0), 15, 100);
    c.supply = clamp(c.supply + ((wars ? 48 : 78) + (c.u['Engineer & logistics units'] || 0) / 16 - c.supply) * 0.1, 20, 100);
    if (c.recruiting || c.policies.conscription) {
      c.personnel = Math.min(Math.round(c.pop * 0.022), Math.round(c.personnel * 1.015 + 1500));
    }

    // Complete unit queue
    for (const q of c.queue) {
      q.t -= 1;
      if (q.t <= 0) {
        c.u[q.n] = (c.u[q.n] || 0) + q.q;
        if (c.id === state.meId) {
          sfx.confirm();
          makeEvent(state, {
            category: 'player',
            severity: 'positive',
            titleEn: `Delivered: ${q.q} × ${q.n}`,
            titleFa: `تحویل شد: ${q.q} × ${q.n}`,
            detailEn: 'Units deployed to national forces.',
            detailFa: 'یگان‌ها به نیروهای مسلح اضافه شدند.',
            countryIds: [c.id],
          });
        }
      }
    }
    c.queue = c.queue.filter((q) => q.t > 0);

    // Complete arms orders
    for (const o of c.orders) {
      o.t -= 1;
      if (o.t <= 0) {
        c.inv[o.n] = (c.inv[o.n] || 0) + o.q;
        if (c.id === state.meId) {
          sfx.confirm();
          makeEvent(state, {
            category: 'player',
            severity: 'positive',
            titleEn: `Arms delivered: ${o.q} × ${o.n}`,
            titleFa: `تحویل تسلیحات: ${o.q} × ${o.n}`,
            detailEn: 'Added to strategic arsenal.',
            detailFa: 'به زرادخانه راهبردی افزوده شد.',
            countryIds: [c.id],
          });
        }
      }
    }
    c.orders = c.orders.filter((o) => o.t > 0);

    // Complete projects
    for (const p of c.proj) {
      p.t -= 1;
      if (p.t <= 0) {
        const def = PROJECT_BY_ID[p.k];
        if (def) {
          c.lv[p.k] = (c.lv[p.k] || 0) + 1;
          if (def.fx.tech) c.tech = clamp(c.tech + def.fx.tech, 0.5, 2.2);
          if (def.fx.gdp) c.gdp *= 1 + def.fx.gdp;
          if (def.fx.un) c.un = clamp(c.un + def.fx.un, 1.8, 45);
          if (def.fx.appr) c.appr = clamp(c.appr + def.fx.appr, 0, 100);
          if (def.fx.stab) c.stab = clamp(c.stab + def.fx.stab, 0, 100);
          if (def.fx.infra) c.infra = clamp(c.infra + def.fx.infra, 20, 100);
          if (def.fx.energy) c.energyBal = clamp(c.energyBal + def.fx.energy, -100, 100);
          if (def.fx.food) c.foodBal = clamp(c.foodBal + def.fx.food, -100, 100);
          if (def.fx.arms) c.defIndustry = clamp(c.defIndustry + 8, 10, 100);
          if (c.id === state.meId) {
            sfx.project();
            makeEvent(state, {
              category: 'player',
              severity: 'positive',
              titleEn: `Project completed: ${def.en}`,
              titleFa: `پروژه تکمیل شد: ${def.fa}`,
              detailEn: `Level ${c.lv[p.k]} operational.`,
              detailFa: `سطح ${c.lv[p.k]} به بهره‌برداری رسید.`,
              countryIds: [c.id],
            });
          }
        }
      }
    }
    c.proj = c.proj.filter((p) => p.t > 0);

    // Expire trade contracts
    c.deals = c.deals.filter((d) => {
      if (d.until > nowYm) return true;
      if (c.id === state.meId) {
        const pn = state.countries[d.id]?.n || d.id;
        makeEvent(state, {
          category: 'trade',
          severity: 'info',
          titleEn: `Trade contract expired with ${pn} (${d.r})`,
          titleFa: `انقضای قرارداد تجاری با ${pn} (${d.r})`,
          detailEn: 'Renew the contract to maintain stable supply.',
          detailFa: 'برای تداوم تأمین، قرارداد را تمدید کنید.',
        });
      }
      return false;
    });

    // Elections in democracies
    const isDemo = !/Absolute|Authoritarian/.test(c.gov);
    if (state.month === 10 && isDemo && state.year >= c.next) {
      c.next = state.year + (c.gov.startsWith('Pres') ? 5 : 4);
      if (c.appr < 32 + rand() * 26) {
        c.party = pick(['Unity', 'Reform', 'Labour', 'National', 'Green', 'Civic']);
        c.stab = clamp(c.stab + 5);
        c.appr = clamp(c.appr + 8);
        if (c.id === state.meId || c.gdp > 1.5e12) {
          makeEvent(state, {
            category: 'politics',
            severity: 'info',
            titleEn: `Election victory for ${c.party} in ${c.f} ${c.n}`,
            titleFa: `پیروزی حزب ${c.party} در انتخابات ${c.f} ${c.fa}`,
            detailEn: 'New mandate temporarily boosted stability and approval.',
            detailFa: 'تغییر دولت موقتاً ثبات و محبوبیت را بهبود داد.',
            countryIds: [c.id],
          });
        }
      }
    }

    // Collapse risk
    if (c.stab < 14 && rand() < 0.04) {
      c.stab = 44;
      c.appr = 48;
      c.gdp = Math.max(1e7, c.gdp * 0.94);
      makeEvent(state, {
        category: 'politics',
        severity: 'critical',
        titleEn: `Government collapse in ${c.f} ${c.n}`,
        titleFa: `سقوط دولت در ${c.f} ${c.fa}`,
        detailEn: 'Emergency transition initiated following prolonged instability.',
        detailFa: 'دولت انتقالی پس از بی‌ثباتی شدید شکل گرفت.',
        countryIds: [c.id],
      });
      if (c.id === state.meId) {
        state.ended = 'collapse';
        state.endReasonEn = 'Your government collapsed due to prolonged instability.';
        state.endReasonFa = 'دولت شما به دلیل بی‌ثباتی شدید سقوط کرد.';
        state.speed = 0;
      }
    }

    // Save history point monthly (keep last 60 months)
    c.history.push(makeHistoryPoint(state, c));
    if (c.history.length > 60) c.history.shift();
  }

  // Evaluate player goals
  if (state.meId && state.countries[state.meId]) {
    const me = state.countries[state.meId];
    GOALS.forEach((g, idx) => {
      if (!me.done.includes(idx) && g.check(me, state)) {
        me.done.push(idx);
        sfx.project();
        makeEvent(state, {
          category: 'player',
          severity: 'positive',
          titleEn: `Goal completed: ${g.en}`,
          titleFa: `مأموریت انجام شد: ${g.fa}`,
          detailEn: `${me.done.length}/${GOALS.length} strategic objectives achieved.`,
          detailFa: `${me.done.length}/${GOALS.length} هدف راهبردی محقق شد.`,
          countryIds: [me.id],
        });
      }
    });
    if (me.done.length >= GOALS.length && !state.ended) {
      state.ended = 'victory';
      state.endReasonEn = 'You achieved every strategic national goal and shaped the modern world!';
      state.endReasonFa = 'تمام اهداف راهبردی کشور را با موفقیت محقق کردید!';
      state.speed = 0;
    }
  }

  runDynamicEvents(state, settings);
  runSmartAI(state, settings);
};

export const crownLeader = (state: GameState, c: Country, title: keyof typeof TITLES) => {
  state.meId = c.id;
  state.selId = c.id;
  c.title = title;
  c.gov = TITLES[title].gov;
  c.next = state.year + (title === 'President' ? 5 : 4);
  if (title === 'King') {
    c.stab = clamp(c.stab + 6);
    c.appr = clamp(c.appr - 2);
  }
  if (title === 'President') c.appr = clamp(c.appr + 5);
  if (title === 'Prime Minister') c.growth += 0.2;
  if (title === 'Leader') {
    c.mil = clamp(c.mil + 0.5, 0.5, 25);
    c.stab = clamp(c.stab + 4);
  }
  sfx.confirm();
  makeEvent(state, {
    category: 'player',
    severity: 'positive',
    titleEn: `Assumed office as ${title} of ${c.f} ${c.n}`,
    titleFa: `آغاز رهبری ${c.f} ${c.fa} با عنوان ${TITLES[title].fa}`,
    detailEn: 'National administration is now under your command.',
    detailFa: 'مدیریت کلان کشور اکنون در اختیار شماست.',
    countryIds: [c.id],
  });
};

// Compact localStorage save/load using sparse rel encoding
const SAVE_KEY = 'realworld_v2_save';

export const saveGame = (state: GameState): boolean => {
  try {
    const compactCountries: Record<string, Record<string, unknown>> = {};
    for (const [id, c] of Object.entries(state.countries)) {
      const sparseRel: Record<string, number> = {};
      for (const [rid, val] of Object.entries(c.rel)) {
        if (Math.abs(val) >= 1) sparseRel[rid] = Math.round(val);
      }
      compactCountries[id] = { ...c, rel: sparseRel, history: c.history.slice(-24) };
    }
    const payload = {
      version: 2,
      startYear: state.startYear,
      year: state.year,
      month: state.month,
      day: state.day,
      meId: state.meId,
      selId: state.selId,
      orgs: state.orgs,
      market: { prices: state.market.prices, shocks: state.market.shocks },
      timeline: state.timeline.slice(0, 60),
      lastReport: state.lastReport,
      ended: state.ended,
      endReasonEn: state.endReasonEn,
      endReasonFa: state.endReasonFa,
      countries: compactCountries,
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
};

export const loadGame = (): GameState | null => {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const p = JSON.parse(raw);
    if (!p || !p.countries || typeof p.year !== 'number') return null;
    const state: GameState = {
      version: 2,
      startYear: p.startYear || 2026,
      year: p.year,
      month: p.month || 0,
      day: p.day || 1,
      speed: 0,
      countries: p.countries,
      meId: p.meId || null,
      selId: p.selId || p.meId || null,
      orgs: p.orgs || {},
      market: {
        prices: p.market?.prices || {},
        shocks: p.market?.shocks || {},
        totalGdp: 1,
        totalPop: 1,
        exporters: {},
      },
      timeline: p.timeline || [],
      lastReport: p.lastReport || null,
      ended: p.ended || '',
      endReasonEn: p.endReasonEn,
      endReasonFa: p.endReasonFa,
    };
    refreshMarket(state);
    return state;
  } catch {
    return null;
  }
};

export const hasSavedGame = (): boolean => {
  try {
    return Boolean(localStorage.getItem(SAVE_KEY));
  } catch {
    return false;
  }
};
