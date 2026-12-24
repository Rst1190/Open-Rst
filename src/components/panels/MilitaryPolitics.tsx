import React, { useMemo, useState } from 'react';
import {
  Crosshair,
  Shield,
  ShoppingBag,
  Vote,
  Hammer,
  Cpu,
  Plane,
  Anchor,
  Flag,
} from 'lucide-react';
import {
  ARSENAL_ITEMS,
  PROJECTS,
  PROJECT_BY_ID,
  UNIT_BATCH,
  UNIT_BRANCH,
  UNIT_COSTS,
} from '../../game/constants';
import {
  annexCountry,
  buyMilitaryUnit,
  calcPower,
  clamp,
  executeStrike,
  getBranchBreakdown,
  makePeace,
  orderArsenalItem,
  startProject,
} from '../../game/engine';
import { GOV_LABELS, L, UNIT_LABELS, fmtMoney, fmtPop } from '../../game/i18n';
import type { Country, GameState } from '../../game/types';

interface PanelProps {
  state: GameState;
  country: Country;
  me: Country | null;
  lang: 'en' | 'fa';
  onMutate: (fn: (s: GameState) => string | void, toast?: string) => void;
}

export const MilitaryPanel: React.FC<PanelProps> = ({ state, country: c, me, lang, onMutate }) => {
  const isMe = me?.id === c.id;
  const [sub, setSub] = useState<'forces' | 'ops' | 'market'>('forces');
  const [branch, setBranch] = useState<'army' | 'air' | 'navy' | 'defense'>('army');
  const [sellerFilter, setSellerFilter] = useState<string>('USA');
  const [orderQty, setOrderQty] = useState<number>(2);
  const [plan, setPlan] = useState<Record<string, number>>({});
  const [aim, setAim] = useState({ mil: 50, eco: 30, inf: 20 });

  const bd = getBranchBreakdown(c);
  const sellers = useMemo(
    () => Array.from(new Set(ARSENAL_ITEMS.map((i) => i.seller))).filter((id) => state.countries[id]),
    [state.countries]
  );

  const marketItems = useMemo(
    () => ARSENAL_ITEMS.filter((i) => i.seller === sellerFilter && i.year <= state.year),
    [sellerFilter, state.year]
  );

  const branchUnits = Object.keys(UNIT_COSTS).filter((u) => UNIT_BRANCH[u] === branch);
  const targetable = me && me.id !== c.id;

  return (
    <div className="space-y-3">
      {/* Sub-navigation */}
      <div className="grid grid-cols-3 gap-1 rounded-2xl bg-[var(--glass-bg-subtle)] p-1 border border-[var(--divider)]">
        {[
          { id: 'forces' as const, label: L(lang, 'Forces', 'نیروها') },
          { id: 'ops' as const, label: L(lang, 'Operations', 'عملیات') },
          { id: 'market' as const, label: L(lang, 'Arms Market', 'بازار سلاح') },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setSub(t.id)}
            className={`rounded-xl py-1.5 text-[11px] font-semibold transition ${
              sub === t.id ? 'bg-[var(--accent)] text-white shadow-sm' : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Defense overview */}
      <div className="liquid-card rounded-2xl p-3.5">
        <div className="grid grid-cols-3 gap-2 text-center">
          <div>
            <div className="text-[10px] text-[var(--ink-subtle)]">{L(lang, 'Power', 'قدرت')}</div>
            <div className="font-mono-num text-base font-bold">{Math.round(calcPower(c)).toLocaleString('en')}</div>
          </div>
          <div>
            <div className="text-[10px] text-[var(--ink-subtle)]">{L(lang, 'Personnel', 'نیروها')}</div>
            <div className="font-mono-num text-base font-bold">{fmtPop(c.personnel)}</div>
          </div>
          <div>
            <div className="text-[10px] text-[var(--ink-subtle)]">{L(lang, 'Readiness', 'آمادگی')}</div>
            <div className="font-mono-num text-base font-bold text-emerald-600 dark:text-emerald-400">{Math.round(c.readiness)}%</div>
          </div>
        </div>
        <div className="mt-2.5 grid grid-cols-2 gap-x-4 gap-y-1 border-t border-[var(--divider)] pt-2 text-[11px] text-[var(--ink-muted)]">
          <div className="flex justify-between">
            <span>{L(lang, 'Upkeep / yr', 'هزینه سالانه')}</span>
            <span className="font-mono-num text-[var(--ink)]">{fmtMoney(c.upkeep)}</span>
          </div>
          <div className="flex justify-between">
            <span>{L(lang, 'Supply', 'تدارکات')}</span>
            <span className="font-mono-num text-[var(--ink)]">{Math.round(c.supply)}%</span>
          </div>
          <div className="flex justify-between">
            <span>{L(lang, 'Def Industry', 'صنعت دفاعی')}</span>
            <span className="font-mono-num text-[var(--ink)]">{Math.round(c.defIndustry)}</span>
          </div>
          <div className="flex justify-between">
            <span>{L(lang, 'Intelligence', 'اطلاعات')}</span>
            <span className="font-mono-num text-[var(--ink)]">{Math.round(c.intelLevel)}</span>
          </div>
        </div>
        {c.nukes > 0 && (
          <div className="mt-2 rounded-xl bg-amber-500/12 px-2.5 py-1 text-center text-[11px] font-semibold text-amber-700 dark:text-amber-300">
            ☢ {L(lang, 'Nuclear deterrence active', 'بازدارندگی هسته‌ای فعال')} ({c.nukes})
          </div>
        )}
      </div>

      {sub === 'forces' && (
        <>
          {/* Branch breakdown tiles */}
          <div className="grid grid-cols-4 gap-1.5 text-[11px]">
            {[
              { id: 'army' as const, icon: Shield, label: L(lang, 'Army', 'زمینی'), val: bd.army },
              { id: 'air' as const, icon: Plane, label: L(lang, 'Air', 'هوایی'), val: bd.air },
              { id: 'navy' as const, icon: Anchor, label: L(lang, 'Navy', 'دریایی'), val: bd.navy },
              { id: 'defense' as const, icon: Crosshair, label: L(lang, 'Defense', 'پدافند'), val: bd.defense },
            ].map((b) => (
              <button
                key={b.id}
                onClick={() => setBranch(b.id)}
                className={`rounded-xl border p-2 text-center transition ${
                  branch === b.id
                    ? 'border-sky-500/50 bg-sky-500/18 font-semibold text-[var(--ink)]'
                    : 'glass-btn'
                }`}
              >
                <b.icon className="mx-auto mb-0.5 h-3.5 w-3.5" />
                <div>{b.label}</div>
                <div className="font-mono-num text-[10px] text-[var(--ink-subtle)]">{b.val}</div>
              </button>
            ))}
          </div>

          {isMe && (
            <div className="flex gap-2">
              <button
                onClick={() =>
                  onMutate((s) => {
                    const m = s.countries[c.id];
                    if (m) m.recruiting = !m.recruiting;
                  }, L(lang, c.recruiting ? 'Recruitment paused' : 'Recruitment drive started', c.recruiting ? 'جذب نیرو متوقف شد' : 'جذب نیرو آغاز شد'))
                }
                className={`flex-1 rounded-xl border py-2 text-xs font-semibold transition ${
                  c.recruiting ? 'border-emerald-500/50 bg-emerald-500/18 text-emerald-700 dark:text-emerald-300' : 'glass-btn'
                }`}
              >
                {c.recruiting ? L(lang, 'Recruitment: ON', 'جذب نیرو: فعال') : L(lang, 'Start Recruitment', 'شروع جذب نیرو')}
              </button>
              <button
                onClick={() =>
                  onMutate((s) => {
                    const m = s.countries[c.id];
                    if (m && m.cash >= m.gdp * 0.008) {
                      m.cash -= m.gdp * 0.008;
                      m.tech = clamp(m.tech + 0.04, 0.5, 2.2);
                      m.readiness = clamp(m.readiness + 5);
                    }
                  }, L(lang, 'Equipment modernized', 'تجهیزات نوسازی شد'))
                }
                className="glass-btn flex-1 rounded-xl py-2 text-xs font-semibold"
              >
                {L(lang, 'Modernize', 'نوسازی')} ({fmtMoney(c.gdp * 0.008)})
              </button>
            </div>
          )}

          {/* Unit list & procurement */}
          <div className="liquid-card rounded-2xl p-3 space-y-1.5">
            {branchUnits.map((uName) => {
              const count = c.u[uName] || 0;
              const batch = UNIT_BATCH(uName);
              const price = (UNIT_COSTS[uName] || 0) * batch;
              return (
                <div key={uName} className="flex items-center justify-between rounded-xl px-2 py-1.5 text-xs hover:bg-[var(--surface-hover)]">
                  <div>
                    <div className="font-medium">{UNIT_LABELS[uName] ? L(lang, UNIT_LABELS[uName].en, UNIT_LABELS[uName].fa) : uName}</div>
                    <div className="font-mono-num text-[10px] text-[var(--ink-subtle)]">
                      {count.toLocaleString('en')} {L(lang, 'active', 'فعال')}
                    </div>
                  </div>
                  {isMe && (
                    <button
                      onClick={() =>
                        onMutate((s) => {
                          const m = s.countries[c.id];
                          return m ? buyMilitaryUnit(m, uName, lang).msg : undefined;
                        })
                      }
                      className="glass-btn rounded-lg px-2.5 py-1 text-[10px] font-semibold font-mono-num"
                    >
                      +{batch} · {fmtMoney(price)}
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {c.queue.length > 0 && (
            <div className="liquid-card rounded-2xl p-3 text-xs space-y-1">
              <div className="font-semibold text-[var(--ink-muted)]">{L(lang, 'Production Queue', 'صف تولید')} ({c.queue.length})</div>
              {c.queue.map((q, i) => (
                <div key={i} className="flex justify-between text-[11px]">
                  <span>{q.q} × {q.n}</span>
                  <span className="font-mono-num text-[var(--ink-subtle)]">{q.t}m</span>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {sub === 'ops' && (
        <div className="space-y-3">
          {targetable && me ? (
            <div className="liquid-card rounded-2xl p-3.5 space-y-3 text-xs">
              <div className="flex items-center justify-between font-semibold">
                <span>
                  {L(lang, 'Target:', 'هدف:')} {c.f} {lang === 'fa' ? c.fa : c.n}
                </span>
                {me.war[c.id] !== undefined && (
                  <span className="font-mono-num text-rose-500">
                    {L(lang, 'War Score', 'امتیاز جنگ')}: {Math.round(me.war[c.id])}
                  </span>
                )}
              </div>

              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold text-[var(--ink-muted)]">{L(lang, 'Allocate Arsenal Systems', 'تخصیص تسلیحات')}</div>
                {Object.entries(me.inv).filter(([, q]) => q > 0).length === 0 ? (
                  <div className="text-[11px] text-[var(--ink-subtle)]">
                    {L(lang, 'Buy systems from the Arms Market first.', 'ابتدا از بازار سلاح تجهیز خریداری کنید.')}
                  </div>
                ) : (
                  Object.entries(me.inv)
                    .filter(([, q]) => q > 0)
                    .slice(0, 10)
                    .map(([id, maxQ]) => (
                      <div key={id} className="flex items-center justify-between gap-2">
                        <span className="truncate">{id} ({maxQ})</span>
                        <input
                          type="number"
                          min={0}
                          max={maxQ}
                          value={plan[id] || 0}
                          onChange={(e) => setPlan({ ...plan, [id]: Math.max(0, Math.min(maxQ, Number(e.target.value) || 0)) })}
                          className="font-mono-num w-16 rounded-lg border border-[var(--divider)] bg-[var(--glass-bg-strong)] px-2 py-1 text-end text-[11px]"
                        />
                      </div>
                    ))
                )}
              </div>

              <div className="space-y-1.5 border-t border-[var(--divider)] pt-2">
                <div className="text-[11px] text-[var(--ink-muted)]">{L(lang, 'Target Priority', 'اولویت هدف')}</div>
                {[
                  { k: 'mil' as const, label: L(lang, 'Military', 'نظامی') },
                  { k: 'eco' as const, label: L(lang, 'Economy', 'اقتصادی') },
                  { k: 'inf' as const, label: L(lang, 'Infrastructure', 'زیرساخت') },
                ].map((x) => (
                  <div key={x.k} className="flex items-center gap-2 text-[11px]">
                    <span className="w-24 text-[var(--ink-muted)]">{x.label}</span>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={aim[x.k]}
                      onChange={(e) => setAim({ ...aim, [x.k]: Number(e.target.value) })}
                      className="glass-range flex-1"
                    />
                    <span className="w-8 text-end font-mono-num">{aim[x.k]}%</span>
                  </div>
                ))}
              </div>

              <button
                onClick={() => {
                  onMutate((s) => {
                    const a = s.countries[me.id];
                    const t = s.countries[c.id];
                    return a && t ? executeStrike(s, a, t, plan, aim, lang).msg : undefined;
                  });
                  setPlan({});
                }}
                className="glass-btn-danger w-full rounded-xl py-2.5 text-xs font-semibold"
              >
                {L(lang, 'Launch Strategic Operation', 'اجرای عملیات راهبردی')}
              </button>

              {me.war[c.id] !== undefined && (
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    onClick={() =>
                      onMutate((s) => {
                        const a = s.countries[me.id];
                        const t = s.countries[c.id];
                        if (a && t) makePeace(s, a, t, true);
                        return L(lang, 'Peace treaty signed', 'پیمان صلح امضا شد');
                      })
                    }
                    className="glass-btn rounded-xl py-2 text-xs font-semibold"
                  >
                    {L(lang, 'Make Peace', 'صلح')}
                  </button>
                  <button
                    disabled={me.war[c.id] < 55}
                    onClick={() =>
                      onMutate((s) => {
                        const a = s.countries[me.id];
                        const t = s.countries[c.id];
                        return a && t ? annexCountry(s, a, t, lang).msg : undefined;
                      })
                    }
                    className="glass-btn rounded-xl py-2 text-xs font-semibold text-amber-600 dark:text-amber-400"
                  >
                    {L(lang, 'Annex (55+)', 'ضمیمه (۵۵+)')}
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="liquid-card rounded-2xl p-4 text-center text-xs text-[var(--ink-muted)]">
              <Flag className="mx-auto mb-1.5 h-5 w-5 text-sky-500" />
              {L(lang, 'Select another country on the map to plan operations.', 'برای برنامه‌ریزی عملیات، کشور دیگری را روی نقشه انتخاب کنید.')}
            </div>
          )}

          {state.lastReport && (
            <div className="liquid-card rounded-2xl p-3.5 text-xs space-y-1">
              <div className="font-semibold">
                {L(lang, 'Last Operation Report', 'گزارش آخرین عملیات')} · {state.lastReport.date}
              </div>
              <div className="text-[var(--ink-muted)] tabular-nums">
                {L(lang, 'Damage', 'خسارت')}: <strong>{state.lastReport.damagePct}%</strong> ·{' '}
                {L(lang, 'Intercepted', 'رهگیری')}: <strong>{state.lastReport.interceptPct}%</strong> ·{' '}
                {L(lang, 'Loss', 'خسارت مالی')}: <strong>{fmtMoney(state.lastReport.moneyLoss)}</strong>
              </div>
              <div className="text-[11px] text-[var(--ink-subtle)]">{state.lastReport.killedSummary}</div>
            </div>
          )}
        </div>
      )}

      {sub === 'market' && (
        <div className="liquid-card rounded-2xl p-3.5 space-y-2.5 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 font-semibold">
              <ShoppingBag className="h-3.5 w-3.5 text-sky-500" />
              {L(lang, 'Supplier', 'فروشنده')}
            </span>
            <select
              value={sellerFilter}
              onChange={(e) => setSellerFilter(e.target.value)}
              className="rounded-xl border border-[var(--divider)] bg-[var(--glass-bg-strong)] px-2.5 py-1.5 text-xs outline-none"
            >
              {sellers.map((id) => (
                <option key={id} value={id}>
                  {state.countries[id]?.f} {lang === 'fa' ? state.countries[id]?.fa : state.countries[id]?.n}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-[var(--ink-muted)]">{L(lang, 'Order Quantity', 'تعداد سفارش')}</span>
            <input
              type="number"
              min={1}
              max={50}
              value={orderQty}
              onChange={(e) => setOrderQty(Math.max(1, Number(e.target.value) || 1))}
              className="font-mono-num w-20 rounded-lg border border-[var(--divider)] bg-[var(--glass-bg-strong)] px-2 py-1 text-end"
            />
          </div>
          <div className="glass-scroll max-h-64 space-y-1.5 overflow-y-auto pe-1">
            {marketItems.map((it) => (
              <div key={it.id} className="flex items-center justify-between rounded-xl border border-[var(--divider)] px-2.5 py-2">
                <div>
                  <div className="font-semibold">{it.id}</div>
                  <div className="font-mono-num text-[10px] text-[var(--ink-subtle)]">
                    ${it.unitPriceM}M / unit · {it.year}
                  </div>
                </div>
                {me && (
                  <button
                    onClick={() =>
                      onMutate((s) => {
                        const m = s.countries[me.id];
                        return m ? orderArsenalItem(s, m, it.id, orderQty, lang).msg : undefined;
                      })
                    }
                    className="glass-btn rounded-lg px-2.5 py-1.5 text-[10px] font-semibold"
                  >
                    {L(lang, 'Buy', 'خرید')}
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export const PoliticsPanel: React.FC<PanelProps> = ({ state, country: c, me, lang, onMutate }) => {
  const isMe = me?.id === c.id;
  const gov = GOV_LABELS[c.gov];
  const isDemo = !/Absolute|Authoritarian/.test(c.gov);

  return (
    <div className="space-y-3">
      <div className="liquid-card rounded-2xl p-3.5 space-y-2.5 text-xs">
        <div className="flex items-center gap-1.5 font-semibold">
          <Vote className="h-3.5 w-3.5 text-sky-500" />
          {L(lang, 'Governance & Stability', 'ساختار سیاسی و ثبات')}
        </div>
        <div className="grid grid-cols-2 gap-2 text-[11px]">
          <div className="rounded-xl bg-[var(--glass-bg-subtle)] p-2.5">
            <div className="text-[var(--ink-subtle)]">{L(lang, 'System', 'نظام')}</div>
            <div className="mt-0.5 font-semibold">{gov ? L(lang, gov.en, gov.fa) : c.gov}</div>
          </div>
          <div className="rounded-xl bg-[var(--glass-bg-subtle)] p-2.5">
            <div className="text-[var(--ink-subtle)]">{L(lang, 'Ruling Party', 'حزب حاکم')}</div>
            <div className="mt-0.5 font-semibold">{c.party}</div>
          </div>
          <div className="rounded-xl bg-[var(--glass-bg-subtle)] p-2.5">
            <div className="text-[var(--ink-subtle)]">{L(lang, 'Public Approval', 'محبوبیت')}</div>
            <div className="mt-0.5 font-mono-num font-semibold">{Math.round(c.appr)}%</div>
          </div>
          <div className="rounded-xl bg-[var(--glass-bg-subtle)] p-2.5">
            <div className="text-[var(--ink-subtle)]">{L(lang, 'Next Election', 'انتخابات بعدی')}</div>
            <div className="mt-0.5 font-mono-num font-semibold">{isDemo ? c.next : L(lang, 'None', 'ندارد')}</div>
          </div>
        </div>

        <div className="space-y-1.5 pt-1">
          <div className="flex justify-between text-[11px]">
            <span>{L(lang, 'Political Stability', 'ثبات سیاسی')}</span>
            <span className="font-mono-num font-semibold">{Math.round(c.stab)}%</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--divider)]">
            <div
              className={`h-full rounded-full ${c.stab >= 60 ? 'bg-emerald-500' : c.stab >= 35 ? 'bg-amber-500' : 'bg-rose-500'}`}
              style={{ width: `${c.stab}%` }}
            />
          </div>
        </div>

        {isMe && (
          <div className="grid grid-cols-2 gap-1.5 pt-1">
            <button
              onClick={() =>
                onMutate((s) => {
                  const m = s.countries[c.id];
                  if (m) {
                    m.appr = clamp(m.appr + 4);
                    m.cash = Math.max(0, m.cash - m.gdp * 0.002);
                  }
                }, L(lang, 'Public address boosted approval', 'سخنرانی عمومی محبوبیت را افزایش داد'))
              }
              className="glass-btn rounded-xl py-2 text-[11px] font-semibold"
            >
              {L(lang, 'Public Campaign', 'کارزار عمومی')}
            </button>
            <button
              onClick={() =>
                onMutate((s) => {
                  const m = s.countries[c.id];
                  if (m) {
                    m.stab = clamp(m.stab + 5);
                    m.appr = clamp(m.appr - 1);
                  }
                }, L(lang, 'Institutional reforms passed', 'اصلاحات نهادی تصویب شد'))
              }
              className="glass-btn rounded-xl py-2 text-[11px] font-semibold"
            >
              {L(lang, 'Pass Reform', 'اصلاحات ساختاری')}
            </button>
          </div>
        )}
      </div>

      {/* R&D Technology Tracks */}
      <div className="liquid-card rounded-2xl p-3.5 space-y-2.5 text-xs">
        <div className="flex items-center justify-between font-semibold">
          <span className="inline-flex items-center gap-1.5">
            <Cpu className="h-3.5 w-3.5 text-sky-500" />
            {L(lang, 'Research & Technology Tracks', 'شاخه‌های فناوری و پژوهش')}
          </span>
          <span className="font-mono-num text-[11px] text-sky-600 dark:text-sky-400">{c.tech.toFixed(2)}×</span>
        </div>
        <div className="space-y-2">
          {(
            [
              { k: 'industry', en: 'Industry', fa: 'صنعت' },
              { k: 'energy', en: 'Energy', fa: 'انرژی' },
              { k: 'digital', en: 'Digital & AI', fa: 'دیجیتال' },
              { k: 'defense', en: 'Defense', fa: 'دفاع' },
              { k: 'agri', en: 'Agriculture', fa: 'کشاورزی' },
              { k: 'medicine', en: 'Medicine', fa: 'پزشکی' },
            ] as const
          ).map((tr) => {
            const lvl = c.techTracks[tr.k];
            return (
              <div key={tr.k} className="space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span>{L(lang, tr.en, tr.fa)}</span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono-num text-[var(--ink-subtle)]">Lv {lvl}/5</span>
                    {isMe && lvl < 5 && (
                      <button
                        onClick={() =>
                          onMutate((s) => {
                            const m = s.countries[c.id];
                            const cost = m.gdp * 0.008;
                            if (m && m.cash >= cost) {
                              m.cash -= cost;
                              m.techTracks[tr.k] = Math.min(5, m.techTracks[tr.k] + 1);
                              m.tech = clamp(m.tech + 0.05, 0.5, 2.2);
                            }
                          }, L(lang, `${tr.en} upgraded!`, `${tr.fa} ارتقا یافت!`))
                        }
                        className="glass-btn rounded-md px-1.5 py-0.5 text-[10px] font-semibold"
                      >
                        +
                      </button>
                    )}
                  </div>
                </div>
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <span
                      key={n}
                      className={`h-1.5 flex-1 rounded-full ${n <= lvl ? 'bg-sky-500' : 'bg-[var(--divider)]'}`}
                    />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* State & Year Metadata */}
      <div className="liquid-card rounded-2xl p-3 text-[11px] text-[var(--ink-muted)] flex justify-between">
        <span>{L(lang, 'Scenario Start', 'آغاز سناریو')}</span>
        <span className="font-mono-num font-semibold text-[var(--ink)]">{state.startYear}</span>
      </div>
    </div>
  );
};

export const ProjectsPanel: React.FC<PanelProps> = ({ country: c, me, lang, onMutate }) => {
  const isMe = me?.id === c.id;
  const [cat, setCat] = useState<'all' | 'infra' | 'industry' | 'energy' | 'social' | 'tech' | 'defense'>('all');
  const filtered = PROJECTS.filter((p) => cat === 'all' || p.category === cat);

  return (
    <div className="space-y-3">
      {/* Active builds */}
      {c.proj.length > 0 && (
        <div className="liquid-card rounded-2xl p-3.5 space-y-2">
          <div className="text-xs font-semibold">
            {L(lang, 'Under Construction', 'در حال ساخت')} ({c.proj.length}/10)
          </div>
          {c.proj.map((p) => {
            const def = PROJECT_BY_ID[p.k];
            const pct = Math.round(((p.total - p.t) / Math.max(1, p.total)) * 100);
            return (
              <div key={p.k} className="space-y-1 text-xs">
                <div className="flex justify-between">
                  <span>{def?.icon} {def ? L(lang, def.en, def.fa) : p.k}</span>
                  <span className="font-mono-num text-[11px] text-[var(--ink-subtle)]">{p.t}m</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--divider)]">
                  <div className="h-full rounded-full bg-sky-500 transition-all" style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Category Filter */}
      <div className="flex flex-wrap gap-1">
        {(
          [
            { id: 'all', en: 'All', fa: 'همه' },
            { id: 'infra', en: 'Infra', fa: 'زیرساخت' },
            { id: 'energy', en: 'Energy', fa: 'انرژی' },
            { id: 'industry', en: 'Industry', fa: 'صنعت' },
            { id: 'tech', en: 'Tech', fa: 'فناوری' },
            { id: 'social', en: 'Social', fa: 'اجتماعی' },
            { id: 'defense', en: 'Defense', fa: 'دفاع' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            onClick={() => setCat(t.id)}
            className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
              cat === t.id ? 'bg-[var(--accent)] text-white' : 'glass-btn'
            }`}
          >
            {L(lang, t.en, t.fa)}
          </button>
        ))}
      </div>

      {/* Project catalog */}
      <div className="space-y-2">
        {filtered.map((p) => {
          const lvl = c.lv[p.id] || 0;
          const active = c.proj.some((x) => x.k === p.id);
          const cost = c.gdp * p.costPct;
          const annualInc = c.gdp * p.annualIncomePct;
          return (
            <div key={p.id} className="liquid-card flex items-center justify-between gap-2 rounded-2xl p-3 text-xs">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 font-semibold">
                  <span>{p.icon}</span>
                  <span className="truncate">{L(lang, p.en, p.fa)}</span>
                  {lvl > 0 && <span className="font-mono-num text-[10px] text-emerald-600 dark:text-emerald-400">Lv.{lvl}</span>}
                </div>
                <div className="mt-0.5 text-[10px] text-[var(--ink-subtle)] tabular-nums">
                  {fmtMoney(cost)} · {p.months}m
                  {annualInc > 0 ? ` · +${fmtMoney(annualInc)}/yr` : ''}
                </div>
              </div>
              {isMe && (
                <button
                  disabled={active || c.proj.length >= 10}
                  onClick={() =>
                    onMutate((s) => {
                      const m = s.countries[c.id];
                      return m ? startProject(m, p.id, lang).msg : undefined;
                    })
                  }
                  className="glass-btn inline-flex shrink-0 items-center gap-1 rounded-xl px-2.5 py-1.5 text-[11px] font-semibold"
                >
                  <Hammer className="h-3 w-3" />
                  {active ? L(lang, 'Building', 'در حال ساخت') : L(lang, 'Build', 'ساخت')}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
