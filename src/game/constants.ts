import type { ArsenalItem, DevPlanDef, GoalDef, GoodDef, Personality, ProjectDef, SanctionSector } from './types';

export const SCENARIOS: Record<number, { en: string; fa: string }> = {
  1991: { en: 'End of the Cold War', fa: 'پایان جنگ سرد' },
  2001: { en: 'Post-9/11 World', fa: 'جهان پس از ۱۱ سپتامبر' },
  2010: { en: 'Geopolitical Transition', fa: 'گذار ژئوپلیتیک' },
  2014: { en: 'International Tensions', fa: 'تنش‌های بین‌المللی' },
  2020: { en: 'Global Pandemic', fa: 'همه‌گیری جهانی' },
  2022: { en: 'Major Crisis', fa: 'بحران بزرگ' },
  2026: { en: 'Contemporary World', fa: 'جهان معاصر' },
};

export const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const MONTHS_FA = ['ژانویه', 'فوریه', 'مارس', 'آوریل', 'مه', 'ژوئن', 'ژوئیه', 'اوت', 'سپتامبر', 'اکتبر', 'نوامبر', 'دسامبر'];

export const MIL_BASE: Record<string, number> = {
  USA: 3.4, CHN: 1.8, RUS: 4.0, IND: 2.4, SAU: 7.0, GBR: 2.2, FRA: 2.0, DEU: 1.4,
  JPN: 1.2, KOR: 2.7, ISR: 5.0, PAK: 3.5, IRN: 2.5, TUR: 2.0, UKR: 3.0, PRK: 20.0,
  EGY: 1.5, BRA: 1.3, POL: 2.4, DZA: 5.0,
};

export const NUKE_BASE: Record<string, number> = {
  USA: 100, RUS: 100, CHN: 60, FRA: 40, GBR: 35, IND: 30, PAK: 30, ISR: 25, PRK: 15,
};

export const INF_BASE: Record<string, number> = {
  IRN: 36, TUR: 30, ARG: 30, VEN: 95, SDN: 65, ZWE: 18, NGA: 16, EGY: 14,
  LBN: 16, RUS: 6.5, USA: 2.8, CHN: 1.1, JPN: 2.4, DEU: 2.2, FRA: 1.7, SAU: 2.0, ARE: 2.1,
};

export const REAL_DEBT_UN: Record<string, [number, number]> = {
  USA: [125, 4.3], CHN: [95, 5.1], JPN: [230, 2.5], DEU: [65, 3.8], IND: [81, 7.0],
  GBR: [103, 5.0], FRA: [116, 7.6], ITA: [137, 6.0], BRA: [90, 6.0], CAN: [111, 6.8],
  RUS: [22, 2.3], IRN: [37, 7.8], TUR: [25, 8.5], SAU: [30, 3.5], KOR: [53, 2.8],
  ESP: [101, 10.5], ZAF: [77, 32.0], PAK: [72, 7.0], EGY: [87, 6.5], ARG: [80, 7.0],
};

export const PRES_SET = new Set('USA BRA MEX ARG COL CHL PER VEN ECU BOL PRY URY IDN PHL KOR NGA KEN GHA ZAF RUS BLR KAZ UZB TKM TJK AZE TUR EGY DZA IRN SYR FRA CYP AGO MOZ TZA UGA RWA ZMB ZWE MWI SEN CIV CMR COD COG GAB SLE LBR NAM GTM HND SLV NIC CRI PAN DOM AFG KGZ LKA UKR'.split(' '));
export const MON_SET = new Set('SAU ARE QAT KWT OMN BHR JOR MAR BRN SWZ VAT'.split(' '));
export const PARL_MON_SET = new Set('GBR JPN ESP NLD BEL SWE NOR DNK THA MYS KHM CAN AUS NZL LUX BTN LSO'.split(' '));
export const AUTH_SET = new Set('CHN PRK CUB VNM LAO ERI RUS BLR IRN SYR TKM TJK UZB SAU ARE QAT OMN'.split(' '));

export const NATO_LIST = 'USA:1949 CAN:1949 GBR:1949 FRA:1949 ITA:1949 NLD:1949 BEL:1949 LUX:1949 NOR:1949 DNK:1949 ISL:1949 PRT:1949 GRC:1952 TUR:1952 DEU:1955 ESP:1982 POL:1999 CZE:1999 HUN:1999 BGR:2004 ROU:2004 SVK:2004 SVN:2004 EST:2004 LVA:2004 LTU:2004 ALB:2009 HRV:2009 MNE:2017 MKD:2020 FIN:2023 SWE:2024';
export const EU_LIST = 'DEU:1958 FRA:1958 ITA:1958 NLD:1958 BEL:1958 LUX:1958 DNK:1973 IRL:1973 GRC:1981 ESP:1986 PRT:1986 AUT:1995 FIN:1995 SWE:1995 POL:2004 CZE:2004 SVK:2004 HUN:2004 SVN:2004 EST:2004 LVA:2004 LTU:2004 CYP:2004 MLT:2004 BGR:2007 ROU:2007 HRV:2013';
export const BRICS_LIST = 'BRA:2009 RUS:2009 IND:2009 CHN:2009 ZAF:2010 EGY:2024 ETH:2024 IRN:2024 ARE:2024 IDN:2025';
export const G7_LIST = 'USA CAN GBR FRA DEU ITA JPN'.split(' ');

export const PERSONALITIES: Record<Personality, { en: string; fa: string; descEn: string; descFa: string }> = {
  pragmatic: { en: 'Pragmatic', fa: 'عمل‌گرا', descEn: 'Balances trade, growth, and measured diplomacy.', descFa: 'تعادل بین تجارت، رشد و دیپلماسی سنجیده.' },
  mercantile: { en: 'Mercantile', fa: 'تجارت‌محور', descEn: 'Prioritizes exports, free trade zones, and stability.', descFa: 'اولویت صادرات، مناطق آزاد و ثبات اقتصادی.' },
  expansionist: { en: 'Expansionist', fa: 'توسعه‌طلب', descEn: 'Invests heavily in defense and regional influence.', descFa: 'سرمایه‌گذاری سنگین روی دفاع و نفوذ منطقه‌ای.' },
  isolationist: { en: 'Isolationist', fa: 'انزواگرا', descEn: 'Favors self-reliance, tariffs, and cautious pacts.', descFa: 'ترجیح خودکفایی، تعرفه و پیمان‌های محتاطانه.' },
  ideological: { en: 'Ideological', fa: 'ایدئولوژیک', descEn: 'Forms tight blocs and resists rival coalitions.', descFa: 'تشکیل بلوک‌های نزدیک و مقاومت در برابر رقبا.' },
};

export const PERSONALITY_MAP: Record<string, Personality> = {
  USA: 'pragmatic', CHN: 'mercantile', DEU: 'mercantile', JPN: 'mercantile', KOR: 'mercantile',
  SGP: 'mercantile', NLD: 'mercantile', CHE: 'mercantile', ARE: 'mercantile',
  RUS: 'expansionist', PRK: 'ideological', IRN: 'ideological', CUB: 'ideological', VEN: 'ideological',
  TUR: 'expansionist', ISR: 'expansionist', IND: 'pragmatic', BRA: 'pragmatic', FRA: 'pragmatic',
  GBR: 'pragmatic', SAU: 'pragmatic', EGY: 'pragmatic', PAK: 'expansionist',
};

const YEAR_PRICE_OVERRIDES: Record<number, Record<string, number>> = {
  1991: { Oil: 20, 'Natural gas': 1.6, Coal: 40, Uranium: 9, Iron: 33, Gold: 362, Lithium: 4000, 'Rare earths': 15, Food: 130 },
  2001: { Oil: 24, 'Natural gas': 4, Coal: 33, Uranium: 9, Iron: 30, Gold: 271, Lithium: 2000, 'Rare earths': 10, Food: 127 },
  2010: { Oil: 80, 'Natural gas': 4.4, Coal: 99, Uranium: 46, Iron: 147, Gold: 1225, Lithium: 5200, 'Rare earths': 40, Food: 224 },
  2014: { Oil: 99, 'Natural gas': 4.4, Coal: 70, Uranium: 33, Iron: 97, Gold: 1266, Lithium: 6500, 'Rare earths': 65, Food: 285 },
  2020: { Oil: 42, 'Natural gas': 2, Coal: 61, Uranium: 30, Iron: 109, Gold: 1770, Lithium: 8000, 'Rare earths': 50, Food: 232 },
  2022: { Oil: 99, 'Natural gas': 6.5, Coal: 344, Uranium: 50, Iron: 121, Gold: 1800, Lithium: 37000, 'Rare earths': 130, Food: 430 },
  2026: { Oil: 90, 'Natural gas': 3.6, Coal: 110, Uranium: 90, Iron: 89, Gold: 3750, Lithium: 12500, 'Rare earths': 75, Food: 210 },
};

export const GOODS: GoodDef[] = [
  // Energy
  { id: 'Oil', fa: 'نفت', worldVol: 36500, unitEn: 'M bbl', unitFa: 'میلیون بشکه', mult: 1e6, priceUnit: 'bbl', basePrice: 90, category: 'energy', vital: true, demandGdpWeight: 0.65, producers: 'USA SAU RUS CAN IRQ CHN IRN ARE BRA KWT VEN NGA NOR KAZ LBY DZA QAT AGO MEX'.split(' '), importGroup: 'Oil', exportGroup: 'Energy' },
  { id: 'Natural gas', fa: 'گاز طبیعی', worldVol: 4100, unitEn: 'bcm', unitFa: 'میلیارد مترمکعب', mult: 35.3e6, priceUnit: 'MMBtu', basePrice: 3.6, category: 'energy', vital: true, demandGdpWeight: 0.65, producers: 'USA RUS IRN QAT CHN CAN AUS NOR DZA SAU TKM'.split(' '), importGroup: 'Natural gas', exportGroup: 'Energy' },
  { id: 'Electricity', fa: 'برق', worldVol: 30000, unitEn: 'TWh', unitFa: 'تراوات‌ساعت', mult: 1e9, priceUnit: 'kWh', basePrice: 0.11, category: 'energy', vital: true, blend: true, demandGdpWeight: 0.68, producers: 'CHN USA IND RUS JPN BRA CAN KOR DEU FRA NOR SWE PAR'.split(' '), importGroup: 'Electricity', exportGroup: 'Energy' },
  { id: 'Coal', fa: 'زغال‌سنگ', worldVol: 8800, unitEn: 'Mt', unitFa: 'میلیون تن', mult: 1e6, priceUnit: 't', basePrice: 110, category: 'energy', demandGdpWeight: 0.65, producers: 'CHN IND IDN USA AUS RUS ZAF KAZ POL COL'.split(' '), importGroup: 'Raw materials', exportGroup: 'Energy' },
  { id: 'Uranium', fa: 'اورانیوم', worldVol: 132, unitEn: 'M lb', unitFa: 'میلیون پوند', mult: 1e6, priceUnit: 'lb', basePrice: 90, category: 'energy', demandGdpWeight: 0.72, producers: 'KAZ CAN NAM AUS UZB RUS NER'.split(' '), importGroup: 'Raw materials', exportGroup: 'Minerals' },

  // Food & Agriculture
  { id: 'Food', fa: 'غذا', worldVol: 2900, unitEn: 'Mt', unitFa: 'میلیون تن', mult: 1e6, priceUnit: 't', basePrice: 210, category: 'food', vital: true, blend: true, demandGdpWeight: 0.3, producers: 'USA CHN IND BRA ARG RUS UKR FRA CAN AUS THA VNM'.split(' '), importGroup: 'Food', exportGroup: 'Agricultural products' },
  { id: 'Rice', fa: 'برنج', worldVol: 520, unitEn: 'Mt', unitFa: 'میلیون تن', mult: 1e6, priceUnit: 't', basePrice: 500, category: 'food', vital: true, blend: true, demandGdpWeight: 0.25, producers: 'CHN IND BGD IDN VNM THA PAK'.split(' '), importGroup: 'Food', exportGroup: 'Agricultural products' },
  { id: 'Meat', fa: 'گوشت', worldVol: 360, unitEn: 'Mt', unitFa: 'میلیون تن', mult: 1e6, priceUnit: 't', basePrice: 4000, category: 'food', blend: true, demandGdpWeight: 0.38, producers: 'CHN USA BRA IND ARG AUS'.split(' '), importGroup: 'Food', exportGroup: 'Agricultural products' },
  { id: 'Fruit', fa: 'میوه', worldVol: 900, unitEn: 'Mt', unitFa: 'میلیون تن', mult: 1e6, priceUnit: 't', basePrice: 900, category: 'agri', blend: true, demandGdpWeight: 0.32, producers: 'CHN IND BRA TUR IRN MEX ESP'.split(' '), importGroup: 'Food', exportGroup: 'Agricultural products' },
  { id: 'Sugar', fa: 'شکر', worldVol: 180, unitEn: 'Mt', unitFa: 'میلیون تن', mult: 1e6, priceUnit: 't', basePrice: 450, category: 'agri', blend: true, demandGdpWeight: 0.3, producers: 'BRA IND THA CHN'.split(' '), importGroup: 'Food', exportGroup: 'Agricultural products' },
  { id: 'Coffee', fa: 'قهوه', worldVol: 11, unitEn: 'Mt', unitFa: 'میلیون تن', mult: 1e6, priceUnit: 't', basePrice: 5000, category: 'agri', demandGdpWeight: 0.55, producers: 'BRA VNM COL IDN ETH'.split(' '), importGroup: 'Food', exportGroup: 'Agricultural products' },
  { id: 'Pistachios', fa: 'پسته', worldVol: 1100, unitEn: 'kt', unitFa: 'هزار تن', mult: 1e3, priceUnit: 't', basePrice: 8000, category: 'agri', demandGdpWeight: 0.6, producers: 'USA IRN TUR SYR'.split(' '), importGroup: 'Food', exportGroup: 'Agricultural products' },
  { id: 'Saffron', fa: 'زعفران', worldVol: 500, unitEn: 't', unitFa: 'تن', mult: 1e3, priceUnit: 'kg', basePrice: 1500, category: 'agri', demandGdpWeight: 0.6, producers: 'IRN AFG IND ESP'.split(' '), importGroup: 'Food', exportGroup: 'Agricultural products' },
  { id: 'Dates', fa: 'خرما', worldVol: 10, unitEn: 'Mt', unitFa: 'میلیون تن', mult: 1e6, priceUnit: 't', basePrice: 1200, category: 'agri', demandGdpWeight: 0.35, producers: 'EGY SAU IRN DZA IRQ PAK'.split(' '), importGroup: 'Food', exportGroup: 'Agricultural products' },
  { id: 'Fertiliser', fa: 'کود کشاورزی', worldVol: 200, unitEn: 'Mt', unitFa: 'میلیون تن', mult: 1e6, priceUnit: 't', basePrice: 400, category: 'agri', demandGdpWeight: 0.48, producers: 'CHN RUS CAN USA IND SAU'.split(' '), importGroup: 'Raw materials', exportGroup: 'Agricultural products' },

  // Raw Materials & Minerals
  { id: 'Iron', fa: 'سنگ آهن', worldVol: 2500, unitEn: 'Mt', unitFa: 'میلیون تن', mult: 1e6, priceUnit: 't', basePrice: 89, category: 'raw', demandGdpWeight: 0.65, producers: 'AUS BRA CHN IND RUS UKR SWE ZAF'.split(' '), importGroup: 'Raw materials', exportGroup: 'Minerals' },
  { id: 'Gold', fa: 'طلا', worldVol: 116, unitEn: 'M oz', unitFa: 'میلیون اونس', mult: 1e6, priceUnit: 'oz', basePrice: 3750, category: 'raw', demandGdpWeight: 0.7, producers: 'CHN RUS AUS CAN USA GHA ZAF PER UZB'.split(' '), importGroup: 'Raw materials', exportGroup: 'Minerals' },
  { id: 'Lithium', fa: 'لیتیوم', worldVol: 1200, unitEn: 'kt', unitFa: 'هزار تن', mult: 1e3, priceUnit: 't', basePrice: 12500, category: 'raw', demandGdpWeight: 0.78, producers: 'AUS CHL CHN ARG ZWE BOL'.split(' '), importGroup: 'Raw materials', exportGroup: 'Minerals' },
  { id: 'Rare earths', fa: 'عناصر نادر خاکی', worldVol: 390, unitEn: 'kt', unitFa: 'هزار تن', mult: 1e6, priceUnit: 'kg', basePrice: 75, category: 'raw', demandGdpWeight: 0.8, producers: 'CHN USA MMR AUS THA IND'.split(' '), importGroup: 'Raw materials', exportGroup: 'Minerals' },
  { id: 'Copper', fa: 'مس', worldVol: 22, unitEn: 'Mt', unitFa: 'میلیون تن', mult: 1e6, priceUnit: 't', basePrice: 11000, category: 'raw', demandGdpWeight: 0.66, producers: 'CHL PER CHN COD USA IRN'.split(' '), importGroup: 'Raw materials', exportGroup: 'Minerals' },
  { id: 'Aluminium', fa: 'آلومینیوم', worldVol: 70, unitEn: 'Mt', unitFa: 'میلیون تن', mult: 1e6, priceUnit: 't', basePrice: 2600, category: 'raw', demandGdpWeight: 0.65, producers: 'CHN IND RUS CAN ARE'.split(' '), importGroup: 'Raw materials', exportGroup: 'Minerals' },
  { id: 'Steel', fa: 'فولاد', worldVol: 1900, unitEn: 'Mt', unitFa: 'میلیون تن', mult: 1e6, priceUnit: 't', basePrice: 600, category: 'industry', blend: true, demandGdpWeight: 0.62, producers: 'CHN IND JPN USA RUS KOR IRN TUR'.split(' '), importGroup: 'Raw materials', exportGroup: 'Manufactured products' },

  // Industry, Vehicles & Manufactured
  { id: 'Machinery', fa: 'ماشین‌آلات صنعتی', worldVol: 2500, unitEn: 'B$', unitFa: 'میلیارد دلار', mult: 1e9, priceUnit: '$', basePrice: 1, category: 'industry', demandGdpWeight: 0.72, producers: 'CHN DEU USA JPN ITA KOR'.split(' '), importGroup: 'Industrial machinery', exportGroup: 'Industrial equipment' },
  { id: 'Cars', fa: 'خودرو و وسایل نقلیه', worldVol: 93, unitEn: 'M units', unitFa: 'میلیون دستگاه', mult: 1e6, priceUnit: 'unit', basePrice: 28000, category: 'industry', demandGdpWeight: 0.68, producers: 'CHN USA JPN IND DEU KOR MEX ESP BRA THA IRN'.split(' '), importGroup: 'Vehicles', exportGroup: 'Manufactured products' },
  { id: 'Textiles', fa: 'پوشاک و نساجی', worldVol: 900, unitEn: 'B$', unitFa: 'میلیارد دلار', mult: 1e9, priceUnit: '$', basePrice: 1, category: 'industry', blend: true, demandGdpWeight: 0.36, producers: 'CHN IND BGD VNM TUR PAK ITA'.split(' '), importGroup: 'Industrial machinery', exportGroup: 'Manufactured products' },
  { id: 'Carpets', fa: 'فرش', worldVol: 5, unitEn: 'B$', unitFa: 'میلیارد دلار', mult: 1e9, priceUnit: '$', basePrice: 1, category: 'industry', demandGdpWeight: 0.45, producers: 'IRN TUR IND CHN PAK'.split(' '), importGroup: 'Industrial machinery', exportGroup: 'Manufactured products' },
  { id: 'Aircraft', fa: 'هواپیمای مسافربری', worldVol: 1600, unitEn: 'units', unitFa: 'فروند', mult: 1, priceUnit: 'unit', basePrice: 9e7, category: 'industry', demandGdpWeight: 0.75, producers: 'USA FRA DEU CAN BRA'.split(' '), importGroup: 'Industrial machinery', exportGroup: 'Industrial equipment' },

  // Medical
  { id: 'Medicine', fa: 'تجهیزات و دارو', worldVol: 1500, unitEn: 'B$', unitFa: 'میلیارد دلار', mult: 1e9, priceUnit: '$', basePrice: 1, category: 'medical', vital: true, blend: true, demandGdpWeight: 0.42, producers: 'USA CHE DEU IND CHN FRA GBR'.split(' '), importGroup: 'Medical equipment', exportGroup: 'Technology' },

  // Electronics & Advanced Technology
  { id: 'Electronics', fa: 'الکترونیک', worldVol: 3000, unitEn: 'B$', unitFa: 'میلیارد دلار', mult: 1e9, priceUnit: '$', basePrice: 1, category: 'tech', demandGdpWeight: 0.7, producers: 'CHN KOR USA JPN VNM MEX MYS'.split(' '), importGroup: 'Electronics', exportGroup: 'Technology' },
  { id: 'Chips', fa: 'فناوری پیشرفته و تراشه', worldVol: 600, unitEn: 'B$', unitFa: 'میلیارد دلار', mult: 1e9, priceUnit: '$', basePrice: 1, category: 'tech', demandGdpWeight: 0.82, producers: 'KOR USA JPN CHN NLD MYS DEU'.split(' '), importGroup: 'Advanced technology', exportGroup: 'Technology' },
];

export const GOOD_BY_ID: Record<string, GoodDef> = Object.fromEntries(GOODS.map((g) => [g.id, g]));
export const VITAL_GOODS = GOODS.filter((g) => g.vital).map((g) => g.id);

export const getScenarioBasePrice = (goodId: string, startYear: number): number => {
  const override = YEAR_PRICE_OVERRIDES[startYear]?.[goodId];
  return override ?? GOOD_BY_ID[goodId]?.basePrice ?? 1;
};

export const UNIT_COSTS: Record<string, number> = {
  // Army
  Tanks: 8e6,
  'Armoured vehicles': 3e6,
  'Mechanised infantry brigades': 3e8,
  Artillery: 5e6,
  'Engineer & logistics units': 1e8,
  // Air Force
  Fighters: 8e7,
  Multirole: 1e8,
  Bombers: 6e8,
  Helicopters: 3e7,
  Reconnaissance: 1.5e8,
  Drones: 2e7,
  // Navy
  Carriers: 12e9,
  Destroyers: 2e9,
  Frigates: 8e8,
  Submarines: 2.5e9,
  'Amphibious ships': 1e9,
  'Patrol fleets': 3e8,
  // Strategic / Defense / Intel
  Radar: 1e8,
  'Air defence': 5e8,
  'Missile assets': 3e8,
  'Early warning': 5e8,
  Intelligence: 2e8,
};

export const UNIT_BRANCH: Record<string, 'army' | 'air' | 'navy' | 'defense'> = {
  Tanks: 'army',
  'Armoured vehicles': 'army',
  'Mechanised infantry brigades': 'army',
  Artillery: 'army',
  'Engineer & logistics units': 'army',
  Fighters: 'air',
  Multirole: 'air',
  Bombers: 'air',
  Helicopters: 'air',
  Reconnaissance: 'air',
  Drones: 'air',
  Carriers: 'navy',
  Destroyers: 'navy',
  Frigates: 'navy',
  Submarines: 'navy',
  'Amphibious ships': 'navy',
  'Patrol fleets': 'navy',
  Radar: 'defense',
  'Air defence': 'defense',
  'Missile assets': 'defense',
  'Early warning': 'defense',
  Intelligence: 'defense',
};

export const UNIT_BATCH = (n: string) => {
  const c = UNIT_COSTS[n] || 1e8;
  return c < 1e7 ? 50 : c < 5e7 ? 10 : 1;
};

export const NAVAL_UNITS = new Set([
  'Carriers', 'Destroyers', 'Frigates', 'Submarines', 'Amphibious ships', 'Patrol fleets',
]);

const ARS_RAW: Record<string, string> = {
  USA: 'Tomahawk:m:2:4000:1983;ATACMS:m:2:2000:1991;Minuteman III:m:60:400:1970;F-16:a:65:800:1980;F-35:a:100:450:2015;B-2 Spirit:a:900:20:1997;MQ-9 Reaper:d:30:250:2007;Gerald R. Ford carrier:n:13000:1:2017;Arleigh Burke destroyer:n:2000:70:1991;M1 Abrams:g:10:2500:1980;Patriot:s:1000:60:1984',
  RUS: 'Iskander:m:4:600:2006;Kalibr:m:2:800:2012;Kinzhal:m:10:100:2018;Su-35:a:85:110:2014;Su-57:a:120:20:2020;Tu-160:a:300:16:1987;Borei submarine:n:2000:7:2013;T-90:g:5:600:1993;S-400:s:600:55:2007',
  CHN: 'DF-21:m:10:300:1991;DF-17:m:15:100:2019;J-10:a:40:500:2005;J-20:a:110:200:2017;Type 055 destroyer:n:900:8:2020;Fujian carrier:n:9000:1:2025;Type 99 tank:g:5:1200:2001;HQ-9:s:300:80:2001;Wing Loong:d:3:300:2011',
  IRN: 'Shahab-3:m:3:300:2003;Sejjil:m:5:150:2014;Fattah:m:6:80:2023;Soumar cruise missile:m:2:200:2015;Shahed-136:d:0.05:3000:2021;Mohajer-6:d:2:200:2018;F-14 Tomcat:a:40:40:1976;Fateh submarine:n:200:2:2019;Karrar tank:g:4:400:2017;Bavar-373:s:300:12:2019',
  ISR: 'Jericho III:m:30:50:2011;F-15I:a:100:25:1998;F-35I Adir:a:110:40:2017;Heron TP:d:15:80:2010;Merkava IV:g:8:500:2004;Iron Dome:s:100:12:2011;Arrow 3:s:300:6:2017',
  TUR: 'Bayraktar TB2:d:5:250:2015;Akinci:d:20:40:2021;SOM cruise missile:m:1:200:2012;Altay tank:g:10:30:2025',
  FRA: 'SCALP:m:2:400:2003;Rafale:a:110:220:2001;Charles de Gaulle carrier:n:4000:1:2001;Leclerc:g:12:220:1993',
  GBR: 'Storm Shadow:m:2:500:2003;Typhoon:a:110:130:2003;Queen Elizabeth carrier:n:4000:2:2017;Challenger 2:g:8:220:1998',
  DEU: 'Taurus:m:1:500:2005;Leopard 2:g:11:300:1980;Type 212 submarine:n:500:6:2005;IRIS-T SLM:s:150:8:2022',
  IND: 'BrahMos:m:4:500:2007;Agni-V:m:30:40:2018;Su-30MKI:a:70:260:2002;Arjun tank:g:6:120:2004',
  PAK: 'Shaheen-III:m:10:60:2015;JF-17:a:30:150:2007;Al-Khalid tank:g:5:300:2001',
  KOR: 'Hyunmoo:m:3:500:2010;KF-21:a:90:20:2026;K2 Black Panther:g:9:260:2014',
  PRK: 'Hwasong-15:m:20:30:2017;KN-23:m:3:150:2019',
  SWE: 'Gripen:a:60:100:1997;RBS-15:m:1:200:1989',
  UKR: 'Neptune:m:1:200:2021;Magura sea drone:d:0.3:100:2023',
};

export const ARSENAL_ITEMS: ArsenalItem[] = Object.entries(ARS_RAW).flatMap(([seller, raw]) =>
  raw.split(';').map((entry) => {
    const [id, cat, price, stock, yr] = entry.split(':');
    return {
      id,
      seller,
      cat: cat as ArsenalItem['cat'],
      unitPriceM: Number(price),
      baseStock: Number(stock),
      year: Number(yr),
    };
  })
);
export const ARSENAL_BY_ID: Record<string, ArsenalItem> = Object.fromEntries(ARSENAL_ITEMS.map((i) => [i.id, i]));

export const PROJECTS: ProjectDef[] = [
  { id: 'uni', en: 'Universities & Research', fa: 'دانشگاه و پژوهش', icon: '🎓', category: 'tech', costPct: 0.012, months: 18, annualIncomePct: 0, fx: { tech: 0.08, infra: 2 } },
  { id: 'ind', en: 'Industrial Park', fa: 'شهرک صنعتی', icon: '🏭', category: 'industry', costPct: 0.02, months: 24, annualIncomePct: 0.004, fx: { gdp: 0.03, un: -1.5, infra: 2 } },
  { id: 'hos', en: 'National Hospitals', fa: 'بیمارستان‌ها', icon: '🏥', category: 'social', costPct: 0.01, months: 12, annualIncomePct: 0, fx: { appr: 7, stab: 5 } },
  { id: 'rail', en: 'High-Speed Railways', fa: 'راه‌آهن سراسری', icon: '🚆', category: 'infra', costPct: 0.015, months: 24, annualIncomePct: 0.002, fx: { infra: 5, gdp: 0.01 } },
  { id: 'def', en: 'Defense Industry', fa: 'صنایع دفاعی', icon: '🛡️', category: 'defense', costPct: 0.012, months: 18, annualIncomePct: 0.002, fx: { arms: 1, tech: 0.03 } },
  { id: 'tour', en: 'Tourism Resorts', fa: 'گردشگری', icon: '🏖️', category: 'social', costPct: 0.006, months: 9, annualIncomePct: 0.003, fx: { un: -0.5, appr: 2 } },
  { id: 'free', en: 'Free Trade Zone', fa: 'منطقه آزاد تجاری', icon: '🏬', category: 'infra', costPct: 0.01, months: 12, annualIncomePct: 0.004, fx: { gdp: 0.012, infra: 2 } },
  { id: 'port', en: 'Mega Port', fa: 'بندر بزرگ', icon: '⚓', category: 'infra', costPct: 0.012, months: 18, annualIncomePct: 0.004, fx: { infra: 4, gdp: 0.01 } },
  { id: 'air', en: 'International Airport', fa: 'فرودگاه بین‌المللی', icon: '✈️', category: 'infra', costPct: 0.008, months: 15, annualIncomePct: 0.0025, fx: { gdp: 0.008, infra: 3 } },
  { id: 'ref', en: 'Refinery & Petrochem', fa: 'پالایشگاه و پتروشیمی', icon: '🛢️', category: 'energy', costPct: 0.018, months: 24, annualIncomePct: 0.007, fx: { gdp: 0.015, energy: 12 } },
  { id: 'mine', en: 'Modern Mines', fa: 'معادن مدرن', icon: '⛏️', category: 'industry', costPct: 0.009, months: 12, annualIncomePct: 0.004, fx: { un: -0.4, gdp: 0.006 } },
  { id: 'farm', en: 'Modern Farming', fa: 'کشاورزی مدرن', icon: '🌾', category: 'social', costPct: 0.007, months: 12, annualIncomePct: 0.0022, fx: { appr: 3, stab: 2, food: 14 } },
  { id: 'solar', en: 'Solar Power Grid', fa: 'نیروگاه خورشیدی', icon: '☀️', category: 'energy', costPct: 0.01, months: 15, annualIncomePct: 0.003, fx: { appr: 2, energy: 10 } },
  { id: 'nuke', en: 'Nuclear Power Plant', fa: 'نیروگاه هسته‌ای برق', icon: '⚛️', category: 'energy', costPct: 0.025, months: 36, annualIncomePct: 0.006, fx: { tech: 0.05, energy: 22 } },
  { id: 'dam', en: 'Dams & Water Supply', fa: 'سد و آبرسانی', icon: '🌊', category: 'infra', costPct: 0.012, months: 30, annualIncomePct: 0.002, fx: { stab: 6, food: 8, energy: 6 } },
  { id: 'chip', en: 'Semiconductor Fab', fa: 'کارخانه تراشه', icon: '💾', category: 'tech', costPct: 0.03, months: 36, annualIncomePct: 0.01, fx: { tech: 0.1, gdp: 0.02 } },
  { id: 'car', en: 'Automotive Industry', fa: 'خودروسازی', icon: '🚗', category: 'industry', costPct: 0.015, months: 20, annualIncomePct: 0.005, fx: { un: -1.0, gdp: 0.01 } },
  { id: 'med', en: 'Pharma Industry', fa: 'صنعت دارو', icon: '💊', category: 'social', costPct: 0.008, months: 15, annualIncomePct: 0.003, fx: { appr: 3, stab: 2 } },
  { id: 'it', en: 'Technology City', fa: 'شهر فناوری', icon: '💻', category: 'tech', costPct: 0.012, months: 18, annualIncomePct: 0.005, fx: { tech: 0.06, gdp: 0.01 } },
  { id: 'fin', en: 'Financial Center', fa: 'مرکز مالی', icon: '🏦', category: 'infra', costPct: 0.014, months: 24, annualIncomePct: 0.0055, fx: { gdp: 0.012 } },
  { id: 'space', en: 'Space Programme', fa: 'برنامه فضایی', icon: '🚀', category: 'tech', costPct: 0.02, months: 36, annualIncomePct: 0.003, fx: { tech: 0.12, appr: 4 } },
  { id: 'home', en: 'National Housing', fa: 'مسکن ملی', icon: '🏘️', category: 'social', costPct: 0.02, months: 18, annualIncomePct: 0, fx: { appr: 9, un: -1.0, stab: 3 } },
  { id: 'school', en: 'Schools Upgrade', fa: 'مدارس نوین', icon: '🏫', category: 'social', costPct: 0.008, months: 12, annualIncomePct: 0, fx: { tech: 0.04, stab: 4 } },
  { id: 'net', en: 'Broadband Fiber', fa: 'اینترنت پرسرعت', icon: '📡', category: 'tech', costPct: 0.006, months: 9, annualIncomePct: 0.002, fx: { tech: 0.03, appr: 3, infra: 2 } },
  { id: 'film', en: 'Film & Media Hub', fa: 'سینما و رسانه', icon: '🎬', category: 'social', costPct: 0.003, months: 9, annualIncomePct: 0.0012, fx: { appr: 3 } },
  { id: 'sport', en: 'Stadiums & Games', fa: 'ورزشگاه و المپیک', icon: '🏟️', category: 'social', costPct: 0.01, months: 24, annualIncomePct: 0.002, fx: { appr: 8 } },
];
export const PROJECT_BY_ID: Record<string, ProjectDef> = Object.fromEntries(PROJECTS.map((p) => [p.id, p]));

export const DEV_PLANS: DevPlanDef[] = [
  { id: 'balanced', en: 'Balanced Growth', fa: 'رشد متوازن', descEn: 'Steady fiscal, social, and industrial expansion.', descFa: 'توسعه متعادل مالی، اجتماعی و صنعتی.', growthBonus: 0.25, infDelta: 0, apprDelta: 0.05, energyDelta: 0.05, foodDelta: 0.05, techDelta: 0.002, milDelta: 0, rdDelta: 0 },
  { id: 'industry', en: 'Industrial Leap', fa: 'جهش صنعتی', descEn: 'Boost manufacturing & jobs; raises energy demand.', descFa: 'تقویت تولید و اشتغال؛ افزایش مصرف انرژی.', growthBonus: 0.9, infDelta: 0.4, apprDelta: -0.05, energyDelta: -0.35, foodDelta: -0.05, techDelta: 0.006, milDelta: 0, rdDelta: 0.1 },
  { id: 'energy', en: 'Energy Sovereignty', fa: 'خودکفایی انرژی', descEn: 'Focus investment on power, gas, and grids.', descFa: 'تمرکز سرمایه‌گذاری روی برق، گاز و شبکه.', growthBonus: 0.3, infDelta: -0.2, apprDelta: 0.05, energyDelta: 0.85, foodDelta: 0, techDelta: 0.003, milDelta: 0, rdDelta: 0 },
  { id: 'welfare', en: 'Social Welfare Pact', fa: 'پیمان رفاه اجتماعی', descEn: 'Maximize approval, food security, and stability.', descFa: 'افزایش محبوبیت، امنیت غذایی و ثبات.', growthBonus: -0.1, infDelta: 0.2, apprDelta: 0.25, energyDelta: 0, foodDelta: 0.5, techDelta: 0, milDelta: 0, rdDelta: 0 },
  { id: 'tech', en: 'Innovation Economy', fa: 'اقتصاد دانش‌بنیان', descEn: 'Accelerate R&D, chips, and productivity.', descFa: 'شتاب‌دهی به پژوهش، تراشه و بهره‌وری.', growthBonus: 0.55, infDelta: -0.1, apprDelta: 0.04, energyDelta: -0.1, foodDelta: 0, techDelta: 0.015, milDelta: 0, rdDelta: 0.4 },
  { id: 'defense', en: 'Strategic Deterrence', fa: 'بازدارندگی راهبردی', descEn: 'Prioritize defense industry and readiness.', descFa: 'اولویت صنایع دفاعی و آمادگی رزمی.', growthBonus: -0.25, infDelta: 0.3, apprDelta: -0.06, energyDelta: -0.1, foodDelta: -0.05, techDelta: 0.005, milDelta: 0.5, rdDelta: 0.15 },
];

export const SECTORS: Record<SanctionSector, { en: string; fa: string; icon: string }> = {
  med: { en: 'Medicine', fa: 'دارو', icon: '💊' },
  arms: { en: 'Arms', fa: 'سلاح', icon: '🔫' },
  tech: { en: 'Technology', fa: 'فناوری', icon: '💻' },
  energy: { en: 'Energy', fa: 'انرژی', icon: '🛢️' },
  food: { en: 'Food', fa: 'غذا', icon: '🌾' },
  bank: { en: 'Banking', fa: 'بانکداری', icon: '🏦' },
};

export const TITLES: Record<'King' | 'President' | 'Prime Minister' | 'Leader', { en: string; fa: string; gov: string }> = {
  King: { en: 'King', fa: 'شاه', gov: 'Absolute monarchy' },
  President: { en: 'President', fa: 'رئیس‌جمهور', gov: 'Presidential republic' },
  'Prime Minister': { en: 'Prime Minister', fa: 'نخست‌وزیر', gov: 'Parliamentary republic' },
  Leader: { en: 'Leader', fa: 'رهبر', gov: 'Authoritarian state' },
};

export const QUICK_CASH = [
  { id: 'bond', en: 'Sell Bonds', fa: 'فروش اوراق قرضه', noteEn: 'Debt +3%', noteFa: 'بدهی +۳٪', cd: 12, pct: 0.03 },
  { id: 'priv', en: 'Privatise Assets', fa: 'خصوصی‌سازی', noteEn: 'Approval −4', noteFa: 'محبوبیت −۴', cd: 24, pct: 0.025 },
  { id: 'gold', en: 'Sell Gold Reserves', fa: 'فروش ذخایر طلا', noteEn: 'Currency −2%', noteFa: 'ارزش پول −۲٪', cd: 24, pct: 0.012 },
  { id: 'fest', en: 'Tourism Festival', fa: 'جشنواره گردشگری', noteEn: 'Approval +2', noteFa: 'محبوبیت +۲', cd: 12, pct: 0.004 },
  { id: 'tax', en: 'Audit Tax Evasion', fa: 'مبارزه با فرار مالیاتی', noteEn: 'Stability +1', noteFa: 'ثبات +۱', cd: 12, pct: 0.008 },
];

export const GOALS: GoalDef[] = [
  { id: 'gdp20', en: 'Grow GDP by 20%', fa: 'اقتصاد را ۲۰٪ بزرگ کن', check: (c) => c.gdp >= (c.g0 || c.gdp) * 1.2 },
  { id: 'inf4', en: 'Get inflation under 4%', fa: 'تورم را زیر ۴٪ بیاور', check: (c) => c.inf < 4 },
  { id: 'ally3', en: 'Form 3 alliances', fa: '۳ متحد پیدا کن', check: (c) => c.ally.length >= 3 },
  { id: 'trade10', en: 'Sign 10 trade agreements', fa: '۱۰ توافق تجاری ببند', check: (c) => c.trade.length >= 10 },
  { id: 'appr70', en: 'Reach 70% public approval', fa: 'محبوبیت ۷۰٪', check: (c) => c.appr >= 70 },
  { id: 'deals3', en: 'Hold 3 active trade contracts', fa: '۳ قرارداد کالا ببند', check: (c) => c.deals.length >= 3 },
  { id: 'infra80', en: 'Reach 80 Infrastructure Index', fa: 'زیرساخت را به ۸۰ برسان', check: (c) => c.infra >= 80 },
  { id: 'annex1', en: 'Annex a territory', fa: 'یک کشور را تصرف کن', check: (c) => c.land.length > 0 },
];

export const SPECIALTIES: Record<string, { en: string; fa: string }> = {
  IRN: { en: 'Saffron, pistachios, carpets', fa: 'زعفران، پسته، فرش' },
  CHE: { en: 'Watches, finance, pharma', fa: 'ساعت، بانکداری، دارو' },
  JPN: { en: 'Cars, robotics', fa: 'خودرو، رباتیک' },
  KOR: { en: 'Chips, displays, ships', fa: 'تراشه، نمایشگر، کشتی' },
  DEU: { en: 'Luxury cars, machinery', fa: 'خودرو، ماشین‌آلات' },
  FRA: { en: 'Aviation, luxury, wine', fa: 'هوانوردی، کالاهای لوکس' },
  ITA: { en: 'Fashion, design, cars', fa: 'مد، طراحی، خودرو' },
  ESP: { en: 'Tourism, olive oil', fa: 'گردشگری، روغن زیتون' },
  USA: { en: 'Software, chips, planes', fa: 'نرم‌افزار، تراشه، هواپیما' },
  CHN: { en: 'Manufacturing, EVs, tech', fa: 'تولید صنعتی، فناوری' },
  IND: { en: 'Software, drugs, spices', fa: 'نرم‌افزار، دارو، ادویه' },
  RUS: { en: 'Gas, weapons, wheat', fa: 'گاز، سلاح، گندم' },
  TUR: { en: 'Drones, textiles, tourism', fa: 'پهپاد، نساجی، گردشگری' },
  SAU: { en: 'Oil, petrochemicals', fa: 'نفت، پتروشیمی' },
  ARE: { en: 'Trade, tourism, finance', fa: 'تجارت، گردشگری، مالی' },
  BRA: { en: 'Coffee, soy, planes', fa: 'قهوه، سویا، هواپیما' },
  EGY: { en: 'Suez Canal, cotton', fa: 'کانال سوئز، پنبه' },
  IRQ: { en: 'Dates, oil', fa: 'خرما، نفت' },
  AFG: { en: 'Dried fruit, saffron', fa: 'خشکبار، زعفران' },
  PAK: { en: 'Textiles, rice', fa: 'نساجی، برنج' },
  ISR: { en: 'Security & cyber tech', fa: 'فناوری امنیتی' },
  CUB: { en: 'Cigars, medicine', fa: 'سیگار برگ، پزشکی' },
  COL: { en: 'Coffee, flowers', fa: 'قهوه، گل' },
  ZAF: { en: 'Platinum, gold', fa: 'پلاتین، طلا' },
  CHL: { en: 'Copper, lithium', fa: 'مس، لیتیوم' },
  THA: { en: 'Rice, tourism', fa: 'برنج، گردشگری' },
  VNM: { en: 'Electronics, coffee', fa: 'الکترونیک، قهوه' },
  NOR: { en: 'Energy, seafood', fa: 'انرژی، ماهی' },
  QAT: { en: 'LNG, aviation, funds', fa: 'گاز مایع، هوانوردی' },
  MEX: { en: 'Cars, avocados', fa: 'خودرو، آووکادو' },
  GRC: { en: 'Shipping, tourism', fa: 'کشتیرانی، گردشگری' },
};

export const REGION_SPECIALTY: Record<string, { en: string; fa: string }> = {
  Asia: { en: 'Manufacturing & textiles', fa: 'صنایع دستی و منسوجات' },
  Africa: { en: 'Agriculture & mining', fa: 'کشاورزی و معدن' },
  Europe: { en: 'Industry & tourism', fa: 'صنعت و گردشگری' },
  Americas: { en: 'Agriculture & energy', fa: 'محصولات کشاورزی و انرژی' },
  Oceania: { en: 'Mining, fisheries & tourism', fa: 'شیلات، معدن و گردشگری' },
};
