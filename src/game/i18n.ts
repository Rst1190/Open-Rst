export type Lang = 'en' | 'fa';

export const L = (lang: Lang, en: string, fa: string) => (lang === 'fa' ? fa : en);

export const GOV_LABELS: Record<string, { en: string; fa: string }> = {
  'Absolute monarchy': { en: 'Absolute monarchy', fa: 'پادشاهی مطلقه' },
  'Authoritarian state': { en: 'Authoritarian state', fa: 'حکومت اقتدارگرا' },
  'Parliamentary monarchy': { en: 'Parliamentary monarchy', fa: 'پادشاهی مشروطه' },
  'Presidential republic': { en: 'Presidential republic', fa: 'جمهوری ریاستی' },
  'Parliamentary republic': { en: 'Parliamentary republic', fa: 'جمهوری پارلمانی' },
};

export const UNIT_LABELS: Record<string, { en: string; fa: string }> = {
  Tanks: { en: 'Tanks', fa: 'تانک' },
  'Armoured vehicles': { en: 'Armoured vehicles', fa: 'خودرو زرهی' },
  'Mechanised infantry brigades': { en: 'Mechanised brigades', fa: 'تیپ مکانیزه' },
  Artillery: { en: 'Artillery', fa: 'توپخانه' },
  'Engineer & logistics units': { en: 'Logistics & engineers', fa: 'مهندسی و تدارکات' },
  Fighters: { en: 'Fighters', fa: 'جنگنده' },
  Multirole: { en: 'Multirole jets', fa: 'جنگنده چندمنظوره' },
  Bombers: { en: 'Bombers', fa: 'بمب‌افکن' },
  Helicopters: { en: 'Helicopters', fa: 'بالگرد' },
  Reconnaissance: { en: 'Reconnaissance', fa: 'شناسایی' },
  Drones: { en: 'Drones', fa: 'پهپاد' },
  Carriers: { en: 'Aircraft carriers', fa: 'ناو هواپیمابر' },
  Destroyers: { en: 'Destroyers', fa: 'ناوشکن' },
  Frigates: { en: 'Frigates', fa: 'ناوچه' },
  Submarines: { en: 'Submarines', fa: 'زیردریایی' },
  'Amphibious ships': { en: 'Amphibious ships', fa: 'کشتی آبی‌خاکی' },
  'Patrol fleets': { en: 'Patrol fleets', fa: 'ناوگان گشتی' },
  Radar: { en: 'Radar networks', fa: 'رادار' },
  'Air defence': { en: 'Air defence', fa: 'پدافند هوایی' },
  'Missile assets': { en: 'Missile assets', fa: 'موشک‌ها' },
  'Early warning': { en: 'Early warning', fa: 'هشدار زودهنگام' },
  Intelligence: { en: 'Intelligence', fa: 'اطلاعات' },
};

export const MAP_MODE_LABELS: Record<string, { en: string; fa: string; low: string; high: string }> = {
  rel: { en: 'Political', fa: 'سیاسی', low: 'Rival', high: 'Ally' },
  gdp: { en: 'Economy (GDP)', fa: 'اقتصاد', low: '$1B', high: '$30T+' },
  growth: { en: 'GDP Growth', fa: 'رشد اقتصادی', low: '−4%', high: '+8%' },
  inf: { en: 'Inflation', fa: 'تورم', low: '1%', high: '40%+' },
  res: { en: 'Resources', fa: 'منابع', low: 'Scarce', high: 'Rich' },
  pop: { en: 'Population', fa: 'جمعیت', low: '<1M', high: '1B+' },
  army: { en: 'Military', fa: 'ارتش', low: 'Low', high: 'Superpower' },
  stab: { en: 'Stability', fa: 'ثبات', low: 'Unstable', high: 'Stable' },
  trade: { en: 'Trade Balance', fa: 'تراز تجاری', low: 'Deficit', high: 'Surplus' },
};

export const REGION_FA: Record<string, string> = {
  Asia: 'آسیا',
  Europe: 'اروپا',
  Africa: 'آفریقا',
  Americas: 'آمریکا',
  Oceania: 'اقیانوسیه',
};

export const POLICY_LABELS: Record<string, { en: string; fa: string; descEn: string; descFa: string }> = {
  austerity: { en: 'Austerity Budget', fa: 'ریاضت مالی', descEn: 'Debt ↓, Growth −0.6%, Approval ↓', descFa: 'کاهش بدهی، افت رشد و محبوبیت' },
  stimulus: { en: 'Fiscal Stimulus', fa: 'بسته محرک', descEn: 'Growth +0.8%, Inflation +0.7%, Debt ↑', descFa: 'افزایش رشد، تورم و بدهی' },
  industrialDrive: { en: 'Industrial Drive', fa: 'جهش صنعتی', descEn: 'Industry ↑, Jobs ↑, Energy use ↑', descFa: 'تقویت صنعت، اشتغال و مصرف انرژی' },
  greenTransition: { en: 'Green Transition', fa: 'گذار سبز', descEn: 'Energy balance ↑, Approval ↑, Short-term cost', descFa: 'بهبود انرژی و محبوبیت با هزینه اولیه' },
  educationBoost: { en: 'Education Boost', fa: 'تقویت آموزش', descEn: 'Tech growth ↑, Stability ↑, Cost +0.5% GDP', descFa: 'رشد فناوری و ثبات، هزینه ۰.۵٪ تولید' },
  tradeLiberalization: { en: 'Open Trade', fa: 'آزادسازی تجاری', descEn: 'Exports ↑, Tariffs ↓, Growth +0.4%', descFa: 'رشد صادرات و تولید، کاهش تعرفه' },
  antiCorruption: { en: 'Anti-Corruption', fa: 'مبارزه با فساد', descEn: 'Revenue +1.2% GDP, Stability ↑', descFa: 'افزایش درآمد مالیاتی و ثبات' },
  conscription: { en: 'National Service', fa: 'سربازی اجباری', descEn: 'Personnel ↑, Readiness ↑, Approval ↓', descFa: 'افزایش نیرو و آمادگی، کاهش محبوبیت' },
  borderSecurity: { en: 'Border Security', fa: 'امنیت مرزها', descEn: 'Stability ↑, Intel ↑, Upkeep ↑', descFa: 'افزایش ثبات و اطلاعات، هزینه نگهداری' },
  priceControls: { en: 'Price Controls', fa: 'کنترل قیمت‌ها', descEn: 'Inflation ↓ short-term, Supply ↓', descFa: 'مهار موقت تورم، فشار بر عرضه' },
};

export const fmtMoney = (v: number): string => {
  const s = v < 0 ? '−' : '';
  const a = Math.abs(v);
  if (a >= 1e12) return `${s}$${(a / 1e12).toFixed(2)}T`;
  if (a >= 1e9) return `${s}$${(a / 1e9).toFixed(1)}B`;
  if (a >= 1e6) return `${s}$${(a / 1e6).toFixed(0)}M`;
  return `${s}$${Math.round(a).toLocaleString('en')}`;
};

export const fmtPop = (v: number): string => {
  if (v >= 1e9) return `${(v / 1e9).toFixed(2)}B`;
  if (v >= 1e6) return `${(v / 1e6).toFixed(1)}M`;
  if (v >= 1e3) return `${Math.round(v / 1e3)}K`;
  return `${Math.round(v)}`;
};

export const fmtNum = (v: number, digits = 1): string => {
  if (!Number.isFinite(v)) return '0';
  return v.toLocaleString('en', { maximumFractionDigits: digits, minimumFractionDigits: 0 });
};
