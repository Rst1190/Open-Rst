export interface RawCountry {
  i: string; // ISO3
  num: string; // ISO numeric
  n: string; // English name
  fa: string; // Persian name
  f: string; // Flag emoji
  c: string; // Capital
  r: string; // Region
  ll: [number, number]; // [lat, lon]
  area: number;
  b: string[]; // Border ISO3 codes
  cur: string; // Currency
  lg: string; // Languages
  land: number; // 0 = landlocked, 1 = coastal
  p: [number, number][]; // Population history [year, value]
  g: [number, number][]; // GDP history [year, value]
}

export type MapMode =
  | 'rel'
  | 'gdp'
  | 'growth'
  | 'inf'
  | 'res'
  | 'pop'
  | 'army'
  | 'stab'
  | 'trade';

export type NavTab =
  | 'overview'
  | 'economy'
  | 'trade'
  | 'diplomacy'
  | 'military'
  | 'politics'
  | 'projects'
  | 'analytics'
  | 'timeline'
  | 'goals'
  | 'settings';

export type TradeDirection = 'i' | 'e';
export type GoodCategory =
  | 'energy'
  | 'food'
  | 'industry'
  | 'tech'
  | 'raw'
  | 'medical'
  | 'agri';

export type Personality =
  | 'pragmatic'
  | 'mercantile'
  | 'expansionist'
  | 'isolationist'
  | 'ideological';

export type SanctionSector = 'med' | 'arms' | 'tech' | 'energy' | 'food' | 'bank';

export interface GoodDef {
  id: string;
  fa: string;
  worldVol: number;
  unitEn: string;
  unitFa: string;
  mult: number;
  priceUnit: string;
  basePrice: number;
  category: GoodCategory;
  blend?: boolean;
  vital?: boolean;
  demandGdpWeight: number;
  producers: string[];
  importGroup: string;
  exportGroup: string;
}

export interface TradeDeal {
  id: string; // partner ISO3
  r: string; // good id
  t: TradeDirection; // 'i' import, 'e' export
  q: number; // volume in good's unit
  priceMult: number; // 0.8..1.35 pricing modifier
  until: number; // month index (Y*12 + M)
  routeStatus: 'open' | 'contested' | 'blocked';
}

export interface TariffRule {
  partnerId: string;
  rate: number; // 0..60 %
  embargo: boolean;
}

export interface ActiveDoc {
  id: string; // partner ISO3
  k: 'trade' | 'nap' | 'pact' | 'ally' | 'econ' | 'milcoop';
  until: number; // Y*12+M
}

export interface ProjectProgress {
  k: string;
  t: number; // months remaining
  total: number;
}

export interface ArmsOrder {
  n: string;
  q: number;
  t: number; // months remaining
  from: string;
}

export interface UnitOrder {
  n: string;
  q: number;
  t: number;
}

export interface MilitaryUnits {
  [unitName: string]: number;
}

export interface HistoryPoint {
  t: string; // "Jan 2026"
  ym: number;
  gdp: number;
  growth: number;
  inf: number;
  debt: number;
  un: number;
  pop: number;
  tradeBal: number;
  milSpend: number;
  energyBal: number;
  appr: number;
  stab: number;
}

export interface ReserveState {
  oil: number; // months of cover (0..24)
  gas: number;
  food: number;
  medical: number;
}

export interface ActivePolicies {
  austerity: boolean;
  stimulus: boolean;
  industrialDrive: boolean;
  greenTransition: boolean;
  educationBoost: boolean;
  tradeLiberalization: boolean;
  antiCorruption: boolean;
  conscription: boolean;
  borderSecurity: boolean;
  priceControls: boolean;
}

export interface TechTracks {
  industry: number; // 1..5
  energy: number;
  digital: number;
  defense: number;
  agri: number;
  medicine: number;
}

export interface Country {
  id: string;
  n: string;
  fa: string;
  f: string;
  cap: string;
  gr: string; // region
  coastal: boolean;
  pop: number;
  gdp: number;
  g0: number; // starting GDP for goal tracking
  gov: string;
  title?: 'King' | 'President' | 'Prime Minister' | 'Leader';
  party: string;
  personality: Personality;

  // Fiscal & Macro
  mil: number; // % of GDP
  social: number; // % of GDP
  infraSpend: number; // % of GDP
  rdSpend: number; // % of GDP
  tax: number; // % of GDP
  rate: number; // central bank interest rate %
  sub: number; // subsidies % of GDP
  debt: number; // % of GDP
  cash: number; // treasury in USD
  rev: number; // annual revenue USD
  spend: number; // annual spending USD
  deficit: number; // % of GDP (+ = deficit, - = surplus)
  cpi: number;
  base: number; // baseline inflation %
  inf: number; // inflation %
  un: number; // unemployment %
  growth: number; // annual GDP growth %
  cur: number; // FX index (1.0 = baseline)
  appr: number; // approval 0..100
  stab: number; // stability 0..100
  influence: number; // diplomatic influence 0..100
  infra: number; // infrastructure index 20..100
  industryIdx: number; // industrial output index 0..150
  energyBal: number; // -100..+100 surplus/shortage %
  foodBal: number; // -100..+100 surplus/shortage %
  consumption: number; // domestic consumption index 0..150
  tradeBalance: number; // annual USD net exports
  tariffDefault: number; // 0..40 %
  crisis: number; // months of active recession/crisis
  recession: boolean;
  next: number; // next election year
  devPlan: string; // active national development plan id

  // Military
  tech: number; // 0.5..2.2
  readiness: number; // 0..100
  supply: number; // 0..100
  personnel: number; // active troops
  recruiting: boolean;
  upkeep: number; // annual USD
  defIndustry: number; // 0..100
  intelLevel: number; // 0..100
  nukes: number;
  u: MilitaryUnits;
  inv: Record<string, number>;
  queue: UnitOrder[];
  orders: ArmsOrder[];

  // Economy extras
  res: string[];
  lv: Record<string, number>; // completed project levels
  proj: ProjectProgress[];
  reserves: ReserveState;
  policies: ActivePolicies;
  techTracks: TechTracks;
  cd: Record<string, number>; // quick-cash cooldowns
  deals: TradeDeal[];
  tariffs: Record<string, TariffRule>;
  land: string[]; // annexed ISO3 territories
  done: number[]; // completed goal indices
  agg: number; // 0..1 aggression propensity
  open: number; // 0..1 openness

  // Diplomacy
  rel: Record<string, number>; // bilateral -100..100
  ally: string[];
  nap: string[];
  trade: string[];
  pact: string[];
  econ: string[]; // economic partnerships
  milcoop: string[]; // military cooperation
  sanc: string[]; // full sanctions imposed by this country
  embargo: string[]; // trade embargoes imposed by this country
  sec: Record<string, SanctionSector[]>; // sectoral sanctions
  war: Record<string, number>; // war score -100..100
  disputes: string[]; // active border disputes
  docs: ActiveDoc[];

  // History for analytics
  history: HistoryPoint[];
}

export interface TimelineEvent {
  id: string;
  ym: number;
  date: string;
  category: 'war' | 'diplomacy' | 'economy' | 'disaster' | 'politics' | 'tech' | 'trade' | 'player';
  severity: 'info' | 'warning' | 'critical' | 'positive';
  titleEn: string;
  titleFa: string;
  detailEn: string;
  detailFa: string;
  countryIds?: string[];
  impactEn?: string;
  impactFa?: string;
}

export interface OperationReport {
  id: string;
  targetId: string;
  date: string;
  grade: 'major' | 'partial' | 'weak';
  damagePct: number;
  moneyLoss: number;
  powerLoss: number;
  interceptPct: number;
  friendlyLossPct: number;
  retaliation: boolean;
  killedSummary: string;
}

export interface GameSettings {
  lang: 'en' | 'fa';
  theme: 'auto' | 'light' | 'dark';
  glass: boolean;
  labels: boolean;
  routes: boolean;
  pauseOnAttack: boolean;
  sound: boolean;
  difficulty: 0 | 1 | 2; // easy / normal / hard
  eventRate: 0.5 | 1 | 2;
  aiAggression: 0 | 1 | 2; // peaceful / normal / aggressive
}

export interface WorldMarket {
  prices: Record<string, number>; // index where 100 = scenario baseline
  shocks: Record<string, number>; // -0.5..+1.0 temporary shock
  totalGdp: number;
  totalPop: number;
  exporters: Record<string, { id: string; surplus: number }[]>;
}

export interface GameState {
  version: number;
  startYear: number;
  year: number;
  month: number; // 0..11
  day: number; // 1..30
  speed: 0 | 1 | 3 | 5 | 10;
  countries: Record<string, Country>;
  meId: string | null;
  selId: string | null;
  orgs: Record<string, string[]>;
  market: WorldMarket;
  timeline: TimelineEvent[];
  lastReport: OperationReport | null;
  ended: '' | 'collapse' | 'victory' | 'defeat';
  endReasonEn?: string;
  endReasonFa?: string;
}

export interface ProjectDef {
  id: string;
  en: string;
  fa: string;
  icon: string;
  category: 'infra' | 'industry' | 'energy' | 'social' | 'tech' | 'defense';
  costPct: number; // % of GDP (0.01 = 1%)
  months: number;
  annualIncomePct: number; // % of GDP
  fx: {
    tech?: number;
    gdp?: number;
    un?: number;
    appr?: number;
    stab?: number;
    infra?: number;
    arms?: number;
    energy?: number;
    food?: number;
  };
}

export interface ArsenalItem {
  id: string;
  seller: string;
  cat: 'm' | 'a' | 'd' | 'n' | 'g' | 's'; // missile, air, drone, naval, ground, air-def
  unitPriceM: number; // millions USD
  baseStock: number;
  year: number;
}

export interface DevPlanDef {
  id: string;
  en: string;
  fa: string;
  descEn: string;
  descFa: string;
  growthBonus: number;
  infDelta: number;
  apprDelta: number;
  energyDelta: number;
  foodDelta: number;
  techDelta: number;
  milDelta: number;
  rdDelta: number;
}

export interface GoalDef {
  id: string;
  en: string;
  fa: string;
  check: (c: Country, state: GameState) => boolean;
}
