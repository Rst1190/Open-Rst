import React from 'react';
import {
  Crown,
  Landmark,
  TrendingUp,
  TrendingDown,
  Shield,
  Zap,
  Wheat,
  Droplets,
  HeartPulse,
  Compass,
  SlidersHorizontal,
  AlertTriangle,
  Wallet,
} from 'lucide-react';
import {
  DEV_PLANS,
  PERSONALITIES,
  QUICK_CASH,
  REGION_SPECIALTY,
  SPECIALTIES,
  TITLES,
} from '../../game/constants';
import {
  RAW_BY_ID,
  applyQuickCash,
  calcPower,
  getAdvisorTips,
  getRel,
} from '../../game/engine';
import {
  GOV_LABELS,
  L,
  POLICY_LABELS,
  REGION_FA,
  fmtMoney,
  fmtPop,
} from '../../game/i18n';
import type { ActivePolicies, Country, GameState, NavTab } from '../../game/types';

interface SharedProps {
  state: GameState;
  country: Country;
  me: Country | null;
  lang: 'en' | 'fa';
  onMutate: (fn: (s: GameState) => string | void, toast?: string) => void;
  onNavigate: (tab: NavTab) => void;
  onCrown: (c: Country, title: keyof typeof TITLES) => void;
  onSelectCountry: (id: string) => void;
}

const StatTile: React.FC<{ label: string; value: string; sub?: string; tone?: 'pos' | 'neg' | 'warn' | 'neutral' }> = ({
  label,
  value,
  sub,
  tone = 'neutral',
}) => {
  const toneCls =
    tone === 'pos'
      ? 'text-emerald-600 dark:text-emerald-400'
      : tone === 'neg'
        ? 'text-rose-600 dark:text-rose-400'
        : tone === 'warn'
          ? 'text-amber-600 dark:text-amber-400'
          : 'text-[var(--ink)]';
  return (
    <div className="liquid-card rounded-2xl p-3">
      <div className="text-[11px] font-medium text-[var(--ink-subtle)]">{label}</div>
      <div className={`mt-1 font-mono-num text-base font-semibold tracking-tight ${toneCls}`}>{value}</div>
      {sub && <div className="mt-0.5 text-[10px] text-[var(--ink-subtle)] tabular-nums">{sub}</div>}
    </div>
  );
};

export const OverviewPanel: React.FC<SharedProps> = ({
  state,
  country: c,
  me,
  lang,
  onMutate,
  onNavigate,
  onCrown,
}) => {
  const isMe = me?.id === c.id;
  const raw = RAW_BY_ID[c.id];
  const spec = SPECIALTIES[c.id] || REGION_SPECIALTY[c.gr] || REGION_SPECIALTY.Asia;
  const pers = PERSONALITIES[c.personality];
  const gov = GOV_LABELS[c.gov];
  const tips = getAdvisorTips(state, c, lang);

  return (
    <div className="space-y-3">
      {/* Header identity card */}
      <div className="liquid-card rounded-2xl p-3.5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="text-3xl leading-none">{c.f}</span>
            <div>
              <h2 className="text-lg font-bold leading-tight tracking-tight">
                {lang === 'fa' ? c.fa : c.n}
              </h2>
              <div className="mt-0.5 text-xs text-[var(--ink-muted)]">
                {c.cap} · {lang === 'fa' ? REGION_FA[c.gr] || c.gr : c.gr} ·{' '}
                {gov ? L(lang, gov.en, gov.fa) : c.gov}
              </div>
            </div>
          </div>
          {isMe && (
            <span className="inline-flex items-center gap-1 rounded-full bg-sky-500/15 px-2.5 py-1 text-[11px] font-semibold text-sky-600 dark:text-sky-300">
              <Crown className="h-3 w-3" />
              {c.title ? L(lang, TITLES[c.title].en, TITLES[c.title].fa) : L(lang, 'Leader', 'رهبر')}
            </span>
          )}
        </div>

        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 border-t border-[var(--divider)] pt-2.5 text-[11px] text-[var(--ink-muted)]">
          <span>
            {L(lang, 'Personality', 'شخصیت')}: <strong className="text-[var(--ink)]">{L(lang, pers.en, pers.fa)}</strong>
          </span>
          <span>
            {L(lang, 'Specialty', 'ویژگی')}: <strong className="text-[var(--ink)]">{L(lang, spec.en, spec.fa)}</strong>
          </span>
          {raw && (
            <span>
              {L(lang, 'Currency', 'واحد پول')}: <strong className="text-[var(--ink)]">{raw.cur.split('،')[0]}</strong>
            </span>
          )}
          <span>
            {L(lang, 'Coast', 'دسترسی دریایی')}:{' '}
            <strong className="text-[var(--ink)]">{c.coastal ? L(lang, 'Coastal', 'ساحلی') : L(lang, 'Landlocked', 'محصور در خشکی')}</strong>
          </span>
        </div>

        {me && !isMe && (
          <div className="mt-2.5 flex items-center justify-between border-t border-[var(--divider)] pt-2.5 text-xs">
            <span className="text-[var(--ink-muted)]">{L(lang, 'Bilateral Relations', 'روابط دوجانبه')}</span>
            <span
              className={`font-mono-num font-semibold ${
                getRel(me, c) > 20
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : getRel(me, c) < -20
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-[var(--ink)]'
              }`}
            >
              {Math.round(getRel(me, c))} / 100
            </span>
          </div>
        )}
      </div>

      {/* Lead / Crown selector when not leading this nation */}
      {!isMe && (
        <div className="liquid-card rounded-2xl p-3.5">
          <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold">
            <Crown className="h-3.5 w-3.5 text-amber-500" />
            {L(lang, 'Take command as:', 'هدایت این کشور با عنوان:')}
          </div>
          <div className="grid grid-cols-2 gap-2">
            {(Object.keys(TITLES) as (keyof typeof TITLES)[]).map((k) => (
              <button
                key={k}
                onClick={() => onCrown(c, k)}
                className="glass-btn flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-semibold"
              >
                {L(lang, TITLES[k].en, TITLES[k].fa)}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Core Macro KPIs */}
      <div className="grid grid-cols-2 gap-2">
        <StatTile
          label={L(lang, 'GDP', 'تولید ناخالص')}
          value={fmtMoney(c.gdp)}
          sub={`${c.growth >= 0 ? '+' : ''}${c.growth.toFixed(1)}% ${L(lang, 'growth', 'رشد')}`}
          tone={c.growth > 1.5 ? 'pos' : c.growth < 0 ? 'neg' : 'neutral'}
        />
        <StatTile
          label={L(lang, 'Treasury', 'خزانه')}
          value={fmtMoney(c.cash)}
          sub={`${L(lang, 'Debt', 'بدهی')}: ${c.debt.toFixed(0)}%`}
          tone={c.debt > 110 ? 'warn' : 'neutral'}
        />
        <StatTile
          label={L(lang, 'Inflation', 'تورم')}
          value={`${c.inf.toFixed(1)}%`}
          sub={`${L(lang, 'Rate', 'نرخ بهره')}: ${c.rate.toFixed(1)}%`}
          tone={c.inf > 10 ? 'neg' : c.inf > 5 ? 'warn' : 'pos'}
        />
        <StatTile
          label={L(lang, 'Population', 'جمعیت')}
          value={fmtPop(c.pop)}
          sub={`${L(lang, 'Unemp', 'بیکاری')}: ${c.un.toFixed(1)}%`}
        />
        <StatTile
          label={L(lang, 'Approval', 'محبوبیت')}
          value={`${Math.round(c.appr)}%`}
          sub={`${L(lang, 'Stability', 'ثبات')}: ${Math.round(c.stab)}%`}
          tone={c.appr >= 60 ? 'pos' : c.appr < 38 ? 'neg' : 'neutral'}
        />
        <StatTile
          label={L(lang, 'Military Power', 'قدرت نظامی')}
          value={Math.round(calcPower(c)).toLocaleString('en')}
          sub={`${L(lang, 'Tech', 'فناوری')}: ${c.tech.toFixed(2)}×`}
        />
      </div>

      {/* Advisor Recommendations */}
      {isMe && (
        <div className="liquid-card rounded-2xl p-3.5">
          <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold">
            <Compass className="h-3.5 w-3.5 text-sky-500" />
            {L(lang, 'Advisor · Next Steps', 'مشاور · قدم‌های بعدی')}
          </div>
          <div className="space-y-1.5">
            {tips.map((tip, i) => (
              <button
                key={i}
                onClick={() => onNavigate(tip.tab as NavTab)}
                className="glass-btn flex w-full items-center justify-between rounded-xl px-3 py-2 text-start text-xs"
              >
                <span>{tip.text}</span>
                <span className="text-[10px] text-[var(--ink-subtle)]">{lang === 'fa' ? '←' : '→'}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Strategic Reserves */}
      <div className="liquid-card rounded-2xl p-3.5">
        <div className="mb-2.5 flex items-center justify-between text-xs font-semibold">
          <span>{L(lang, 'Strategic Reserves', 'ذخایر راهبردی')}</span>
          <span className="text-[10px] font-normal text-[var(--ink-subtle)]">
            {L(lang, 'months of cover', 'ماه پوشش')}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2.5 text-xs">
          {[
            { icon: Droplets, label: L(lang, 'Oil', 'نفت'), val: c.reserves.oil, color: '#f59e0b' },
            { icon: Zap, label: L(lang, 'Gas', 'گاز'), val: c.reserves.gas, color: '#38bdf8' },
            { icon: Wheat, label: L(lang, 'Food', 'غذا'), val: c.reserves.food, color: '#22c55e' },
            { icon: HeartPulse, label: L(lang, 'Medical', 'دارو'), val: c.reserves.medical, color: '#a855f7' },
          ].map((r) => (
            <div key={r.label} className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1 text-[11px] text-[var(--ink-muted)]">
                  <r.icon className="h-3 w-3" style={{ color: r.color }} />
                  {r.label}
                </span>
                <span className="font-mono-num text-[11px] font-semibold">{r.val.toFixed(1)}m</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--divider)]">
                <div
                  className="h-full rounded-full"
                  style={{ width: `${Math.min(100, (r.val / 24) * 100)}%`, background: r.color }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* National Development Plan */}
      {isMe && (
        <div className="liquid-card rounded-2xl p-3.5">
          <div className="mb-2 text-xs font-semibold">
            {L(lang, 'National Development Plan', 'برنامه توسعه ملی')}
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {DEV_PLANS.map((dp) => {
              const active = c.devPlan === dp.id;
              return (
                <button
                  key={dp.id}
                  onClick={() =>
                    onMutate(
                      (s) => {
                        if (s.countries[c.id]) s.countries[c.id].devPlan = dp.id;
                      },
                      L(lang, `Plan: ${dp.en}`, `برنامه: ${dp.fa}`)
                    )
                  }
                  className={`rounded-xl border px-2.5 py-2 text-start text-[11px] transition ${
                    active
                      ? 'border-sky-500/60 bg-sky-500/15 font-semibold text-sky-700 dark:text-sky-200'
                      : 'glass-btn'
                  }`}
                >
                  <div>{L(lang, dp.en, dp.fa)}</div>
                  <div className="mt-0.5 text-[10px] font-normal text-[var(--ink-subtle)]">
                    {L(lang, dp.descEn, dp.descFa)}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Diplomatic Relations Snapshot */}
      <div className="liquid-card rounded-2xl p-3.5 text-xs">
        <div className="mb-2 font-semibold">{L(lang, 'International Ties', 'روابط بین‌المللی')}</div>
        <div className="space-y-1.5 text-[var(--ink-muted)]">
          <div className="flex justify-between">
            <span>{L(lang, 'Allies', 'متحدان')}</span>
            <span className="font-mono-num font-semibold text-emerald-600 dark:text-emerald-400">{c.ally.length}</span>
          </div>
          <div className="flex justify-between">
            <span>{L(lang, 'Trade Agreements', 'توافق‌های تجاری')}</span>
            <span className="font-mono-num font-semibold text-[var(--ink)]">{c.trade.length}</span>
          </div>
          <div className="flex justify-between">
            <span>{L(lang, 'Active Wars', 'جنگ‌های فعال')}</span>
            <span className={`font-mono-num font-semibold ${Object.keys(c.war).length ? 'text-rose-500' : 'text-[var(--ink)]'}`}>
              {Object.keys(c.war).length}
            </span>
          </div>
          <div className="flex justify-between">
            <span>{L(lang, 'Diplomatic Influence', 'نفوذ دیپلماتیک')}</span>
            <span className="font-mono-num font-semibold text-[var(--ink)]">{Math.round(c.influence)} / 100</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export const EconomyPanel: React.FC<SharedProps> = ({ state, country: c, me, lang, onMutate }) => {
  const isMe = me?.id === c.id;
  const nowYm = state.year * 12 + state.month;

  const setField = (key: 'tax' | 'mil' | 'social' | 'infraSpend' | 'rdSpend' | 'rate' | 'sub' | 'tariffDefault', val: number) => {
    onMutate((s) => {
      if (s.countries[c.id]) s.countries[c.id][key] = val;
    });
  };

  const togglePolicy = (k: keyof ActivePolicies) => {
    onMutate((s) => {
      const target = s.countries[c.id];
      if (target) target.policies[k] = !target.policies[k];
    });
  };

  return (
    <div className="space-y-3">
      {c.recession && (
        <div className="flex items-center gap-2 rounded-2xl border border-rose-500/35 bg-rose-500/12 px-3 py-2 text-xs text-rose-700 dark:text-rose-300">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{L(lang, 'Active Recession — growth is negative. Consider stimulus or lower rates.', 'رکود اقتصادی فعال است. کاهش نرخ بهره یا بسته محرک را بررسی کنید.')}</span>
        </div>
      )}

      {/* Fiscal Ledger */}
      <div className="liquid-card rounded-2xl p-3.5">
        <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold">
          <Landmark className="h-3.5 w-3.5 text-sky-500" />
          {L(lang, 'Fiscal Ledger & Balance', 'ترازنامه بودجه ملی')}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <StatTile label={L(lang, 'Annual Revenue', 'درآمد سالانه')} value={fmtMoney(c.rev)} tone="pos" />
          <StatTile label={L(lang, 'Annual Spending', 'هزینه سالانه')} value={fmtMoney(c.spend)} />
          <StatTile
            label={c.deficit > 0 ? L(lang, 'Fiscal Deficit', 'کسری بودجه') : L(lang, 'Fiscal Surplus', 'مازاد بودجه')}
            value={`${Math.abs(c.deficit).toFixed(1)}%`}
            sub={L(lang, 'of GDP', 'از تولید ناخالص')}
            tone={c.deficit > 4 ? 'neg' : c.deficit > 0 ? 'warn' : 'pos'}
          />
          <StatTile
            label={L(lang, 'Trade Balance', 'تراز تجاری')}
            value={fmtMoney(c.tradeBalance)}
            tone={c.tradeBalance >= 0 ? 'pos' : 'neg'}
          />
        </div>

        {/* Interconnected real sector indicators */}
        <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-[var(--divider)] pt-3 text-xs">
          {[
            { label: L(lang, 'Industry Index', 'شاخص صنعت'), val: `${Math.round(c.industryIdx)}`, icon: TrendingUp },
            { label: L(lang, 'Consumption', 'مصرف داخلی'), val: `${Math.round(c.consumption)}`, icon: Wallet },
            { label: L(lang, 'Energy Balance', 'تراز انرژی'), val: `${c.energyBal >= 0 ? '+' : ''}${Math.round(c.energyBal)}%`, icon: Zap },
            { label: L(lang, 'Food Balance', 'تراز غذا'), val: `${c.foodBal >= 0 ? '+' : ''}${Math.round(c.foodBal)}%`, icon: Wheat },
            { label: L(lang, 'Infrastructure', 'زیرساخت'), val: `${Math.round(c.infra)}/100`, icon: Shield },
            { label: L(lang, 'FX Strength', 'قدرت ارز'), val: `${c.cur.toFixed(2)}×`, icon: TrendingDown },
          ].map((x) => (
            <div key={x.label} className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1 text-[11px] text-[var(--ink-muted)]">
                <x.icon className="h-3 w-3 text-[var(--ink-subtle)]" />
                {x.label}
              </span>
              <span className="font-mono-num text-[11px] font-semibold">{x.val}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Budget & Monetary Controls */}
      {isMe ? (
        <div className="liquid-card rounded-2xl p-3.5">
          <div className="mb-3 flex items-center gap-1.5 text-xs font-semibold">
            <SlidersHorizontal className="h-3.5 w-3.5 text-sky-500" />
            {L(lang, 'Ministry of Finance & Central Bank', 'وزارت اقتصاد و بانک مرکزی')}
          </div>
          <div className="space-y-3">
            {[
              { key: 'tax' as const, label: L(lang, 'Tax Rate', 'نرخ مالیات'), min: 10, max: 55, step: 0.5, unit: '%', val: c.tax },
              { key: 'rate' as const, label: L(lang, 'Interest Rate', 'نرخ بهره'), min: 0.5, max: 35, step: 0.5, unit: '%', val: c.rate },
              { key: 'mil' as const, label: L(lang, 'Defense Budget', 'بودجه دفاعی'), min: 0.5, max: 20, step: 0.25, unit: '% GDP', val: c.mil },
              { key: 'social' as const, label: L(lang, 'Social & Welfare', 'رفاه و آموزش'), min: 4, max: 35, step: 0.5, unit: '% GDP', val: c.social },
              { key: 'infraSpend' as const, label: L(lang, 'Infrastructure Spend', 'بودجه زیرساخت'), min: 0.5, max: 10, step: 0.25, unit: '% GDP', val: c.infraSpend },
              { key: 'rdSpend' as const, label: L(lang, 'R&D & Tech Spend', 'تحقیق و توسعه'), min: 0.2, max: 8, step: 0.2, unit: '% GDP', val: c.rdSpend },
              { key: 'sub' as const, label: L(lang, 'Subsidies', 'یارانه‌ها'), min: 0, max: 10, step: 0.25, unit: '% GDP', val: c.sub },
              { key: 'tariffDefault' as const, label: L(lang, 'Default Tariff', 'تعرفه پایه'), min: 0, max: 40, step: 1, unit: '%', val: c.tariffDefault },
            ].map((s) => (
              <div key={s.key} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[var(--ink-muted)]">{s.label}</span>
                  <span className="font-mono-num font-semibold">
                    {s.val.toFixed(s.step < 1 ? 1 : 0)}
                    {s.unit === '%' ? '%' : ` ${s.unit}`}
                  </span>
                </div>
                <input
                  type="range"
                  min={s.min}
                  max={s.max}
                  step={s.step}
                  value={s.val}
                  onChange={(e) => setField(s.key, Number(e.target.value))}
                  className="glass-range w-full"
                />
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="liquid-card rounded-2xl p-3 text-center text-xs text-[var(--ink-subtle)]">
          {L(lang, 'Take command of this nation to adjust fiscal policy.', 'برای تنظیم بودجه و مالیات، هدایت این کشور را بر عهده بگیرید.')}
        </div>
      )}

      {/* Quick Treasury Actions */}
      {isMe && (
        <div className="liquid-card rounded-2xl p-3.5">
          <div className="mb-2 text-xs font-semibold">{L(lang, 'Treasury Operations', 'تأمین سریع خزانه')}</div>
          <div className="grid grid-cols-1 gap-1.5">
            {QUICK_CASH.map((a) => {
              const rem = Math.max(0, (c.cd[a.id] || 0) - nowYm);
              return (
                <button
                  key={a.id}
                  disabled={rem > 0}
                  onClick={() =>
                    onMutate((s) => {
                      const meC = s.countries[c.id];
                      return meC ? applyQuickCash(s, meC, a.id, lang).msg : undefined;
                    })
                  }
                  className="glass-btn flex items-center justify-between rounded-xl px-3 py-2 text-xs"
                >
                  <div className="text-start">
                    <div className="font-semibold">{L(lang, a.en, a.fa)}</div>
                    <div className="text-[10px] text-[var(--ink-subtle)]">{L(lang, a.noteEn, a.noteFa)}</div>
                  </div>
                  <span className="font-mono-num text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                    {rem > 0 ? `${rem}m` : `+${fmtMoney(c.gdp * a.pct)}`}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Government Economic Policies */}
      {isMe && (
        <div className="liquid-card rounded-2xl p-3.5">
          <div className="mb-2 text-xs font-semibold">{L(lang, 'National Policies', 'سیاست‌های کلان دولت')}</div>
          <div className="grid grid-cols-1 gap-1.5">
            {(Object.keys(POLICY_LABELS) as (keyof ActivePolicies)[]).map((k) => {
              const meta = POLICY_LABELS[k];
              const on = c.policies[k];
              return (
                <button
                  key={k}
                  onClick={() => togglePolicy(k)}
                  className={`flex items-center justify-between rounded-xl border px-3 py-2 text-start text-xs transition ${
                    on
                      ? 'border-sky-500/50 bg-sky-500/15 text-[var(--ink)]'
                      : 'glass-btn'
                  }`}
                >
                  <div>
                    <div className="font-semibold">{L(lang, meta.en, meta.fa)}</div>
                    <div className="text-[10px] text-[var(--ink-subtle)]">{L(lang, meta.descEn, meta.descFa)}</div>
                  </div>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      on ? 'bg-sky-500 text-white' : 'bg-[var(--divider)] text-[var(--ink-subtle)]'
                    }`}
                  >
                    {on ? L(lang, 'ON', 'فعال') : L(lang, 'OFF', 'خاموش')}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
