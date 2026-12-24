import React, { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Globe2,
  Handshake,
  Package,
  ShieldAlert,
  Sparkles,
  Ban,
  CheckCircle2,
} from 'lucide-react';
import { GOOD_BY_ID, GOODS, SECTORS, VITAL_GOODS } from '../../game/constants';
import {
  autoCoverVitalNeeds,
  autoSellSurpluses,
  computeGoodFlows,
  getNeedCoverage,
  getRel,
  getTradeItems,
  goodValueUsd,
  performDiplomacy,
  refreshMarket,
  signTradeContract,
  toggleSectorSanction,
} from '../../game/engine';
import type { DipActionId } from '../../game/engine';
import { L, fmtMoney, fmtNum } from '../../game/i18n';
import type { Country, GameState, SanctionSector, TradeDirection } from '../../game/types';

interface PanelProps {
  state: GameState;
  country: Country;
  me: Country | null;
  lang: 'en' | 'fa';
  onMutate: (fn: (s: GameState) => string | void, toast?: string) => void;
  onSelectCountry: (id: string) => void;
}

export const TradePanel: React.FC<PanelProps> = ({ state, country: c, me, lang, onMutate }) => {
  const isMe = me?.id === c.id;
  const [sub, setSub] = useState<'imports' | 'exports' | 'needs' | 'contracts'>('imports');
  const [selectedGood, setSelectedGood] = useState<string>('Oil');
  const [partnerId, setPartnerId] = useState<string>('');
  const [qty, setQty] = useState<string>('5');
  const [priceMult, setPriceMult] = useState<number>(1.0);
  const [tariffPartner, setTariffPartner] = useState<string>('');
  const [tariffVal, setTariffVal] = useState<number>(c.tariffDefault);

  const imports = useMemo(() => getTradeItems(state, c, 'i'), [state, c]);
  const exports = useMemo(() => getTradeItems(state, c, 'e'), [state, c]);
  const activeList = sub === 'exports' ? exports : imports;
  const currentGood = activeList.some((x) => x.goodId === selectedGood)
    ? selectedGood
    : activeList[0]?.goodId || GOODS[0].id;
  const goodDef = GOOD_BY_ID[currentGood];
  const dir: TradeDirection = sub === 'exports' ? 'e' : 'i';

  const candidates = useMemo(() => {
    refreshMarket(state);
    if (dir === 'i') {
      return (state.market.exporters[currentGood] || [])
        .map((x) => ({ c: state.countries[x.id], vol: x.surplus }))
        .filter((x) => x.c && x.c.id !== c.id)
        .slice(0, 20);
    }
    return Object.values(state.countries)
      .filter((x) => x.id !== c.id)
      .map((x) => ({ c: x, vol: getNeedCoverage(state, x, currentGood).need }))
      .sort((a, b) => b.vol - a.vol || b.c.gdp - a.c.gdp)
      .slice(0, 20);
  }, [state, c.id, currentGood, dir]);

  const activePartner = partnerId && state.countries[partnerId] ? partnerId : candidates[0]?.c?.id || '';
  const flows = useMemo(() => computeGoodFlows(state, c, currentGood), [state, c, currentGood]);

  return (
    <div className="space-y-3">
      {/* Sub-navigation */}
      <div className="grid grid-cols-4 gap-1 rounded-2xl bg-[var(--glass-bg-subtle)] p-1 border border-[var(--divider)]">
        {[
          { id: 'imports' as const, label: L(lang, 'Imports', 'واردات') },
          { id: 'exports' as const, label: L(lang, 'Exports', 'صادرات') },
          { id: 'needs' as const, label: L(lang, 'Needs', 'نیازها') },
          { id: 'contracts' as const, label: L(lang, 'Deals', 'قرارداد') },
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

      {/* Trade Balance Summary */}
      <div className="liquid-card flex items-center justify-between rounded-2xl p-3 text-xs">
        <div>
          <div className="text-[10px] text-[var(--ink-subtle)]">{L(lang, 'Annual Trade Balance', 'تراز تجاری سالانه')}</div>
          <div className={`font-mono-num text-base font-bold ${c.tradeBalance >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
            {fmtMoney(c.tradeBalance)}
          </div>
        </div>
        {isMe && (
          <div className="flex gap-1.5">
            <button
              onClick={() => {
                onMutate((s) => {
                  const m = s.countries[c.id];
                  if (!m) return;
                  const n = autoCoverVitalNeeds(s, m);
                  return n > 0
                    ? L(lang, `Signed ${n} vital import contract(s)`, `${n} قرارداد واردات حیاتی امضا شد`)
                    : L(lang, 'All vital supplies covered or no open sellers', 'کالاهای حیاتی تأمین شده‌اند');
                });
              }}
              className="glass-btn inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-[11px] font-semibold"
            >
              <Sparkles className="h-3 w-3 text-sky-500" />
              {L(lang, 'Auto-Cover', 'تأمین فوری')}
            </button>
            <button
              onClick={() => {
                onMutate((s) => {
                  const m = s.countries[c.id];
                  if (!m) return;
                  const r = autoSellSurpluses(s, m);
                  return r.count > 0
                    ? L(lang, `Signed ${r.count} export deals (${fmtMoney(r.estUsd)})`, `${r.count} قرارداد صادرات (${fmtMoney(r.estUsd)})`)
                    : L(lang, 'No new surplus buyers found', 'خریدار جدیدی برای مازاد یافت نشد');
                });
              }}
              className="glass-btn inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-[11px] font-semibold"
            >
              {L(lang, 'Sell Surplus', 'فروش مازاد')}
            </button>
          </div>
        )}
      </div>

      {(sub === 'imports' || sub === 'exports') && (
        <>
          <div className="liquid-card rounded-2xl p-3.5 space-y-2.5">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="inline-flex items-center gap-1.5">
                <ArrowLeftRight className="h-3.5 w-3.5 text-sky-500" />
                {sub === 'imports' ? L(lang, 'Import Goods', 'کالاهای وارداتی') : L(lang, 'Export Goods', 'کالاهای صادراتی')}
              </span>
              <span className="text-[10px] font-normal text-[var(--ink-subtle)]">{activeList.length} {L(lang, 'items', 'کالا')}</span>
            </div>

            <div className="glass-scroll max-h-44 space-y-1 overflow-y-auto pe-1">
              {activeList.slice(0, 18).map((item) => {
                const g = GOOD_BY_ID[item.goodId];
                const active = item.goodId === currentGood;
                return (
                  <button
                    key={item.goodId}
                    onClick={() => {
                      setSelectedGood(item.goodId);
                      setQty(Math.max(0.5, item.volume * 0.25).toFixed(1));
                    }}
                    className={`flex w-full items-center justify-between rounded-xl px-2.5 py-1.5 text-xs transition ${
                      active ? 'bg-sky-500/18 text-[var(--ink)] font-semibold border border-sky-500/40' : 'hover:bg-[var(--surface-hover)] border border-transparent'
                    }`}
                  >
                    <div className="text-start">
                      <div>{lang === 'fa' ? g.fa : g.id}</div>
                      <div className="text-[10px] font-normal text-[var(--ink-subtle)]">
                        {sub === 'imports' ? g.importGroup : g.exportGroup}
                      </div>
                    </div>
                    <div className="text-end font-mono-num">
                      <div>{fmtMoney(item.usd)}</div>
                      <div className="text-[10px] text-[var(--ink-subtle)]">
                        {fmtNum(item.volume, 1)} {lang === 'fa' ? g.unitFa : g.unitEn}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Contract builder */}
          {isMe && goodDef && (
            <div className="liquid-card rounded-2xl p-3.5 space-y-2.5 text-xs">
              <div className="flex items-center justify-between font-semibold">
                <span>
                  {sub === 'imports' ? L(lang, 'Sign Import Contract', 'عقد قرارداد واردات') : L(lang, 'Sign Export Contract', 'عقد قرارداد صادرات')}
                </span>
                <span className="text-[11px] text-sky-600 dark:text-sky-400">
                  {lang === 'fa' ? goodDef.fa : goodDef.id}
                </span>
              </div>

              <label className="block space-y-1">
                <span className="text-[11px] text-[var(--ink-muted)]">{L(lang, 'Trading Partner', 'کشور شریک')}</span>
                <select
                  value={activePartner}
                  onChange={(e) => setPartnerId(e.target.value)}
                  className="w-full rounded-xl border border-[var(--divider)] bg-[var(--glass-bg-strong)] px-2.5 py-2 text-xs outline-none"
                >
                  {candidates.map((cand) => (
                    <option key={cand.c.id} value={cand.c.id}>
                      {cand.c.f} {lang === 'fa' ? cand.c.fa : cand.c.n} ({L(lang, 'rel', 'روابط')} {Math.round(getRel(c, cand.c))})
                    </option>
                  ))}
                </select>
              </label>

              <div className="grid grid-cols-2 gap-2">
                <label className="block space-y-1">
                  <span className="text-[11px] text-[var(--ink-muted)]">
                    {L(lang, 'Volume', 'حجم')} ({lang === 'fa' ? goodDef.unitFa : goodDef.unitEn})
                  </span>
                  <input
                    type="number"
                    min="0.1"
                    step="0.5"
                    value={qty}
                    onChange={(e) => setQty(e.target.value)}
                    className="font-mono-num w-full rounded-xl border border-[var(--divider)] bg-[var(--glass-bg-strong)] px-2.5 py-2 text-xs outline-none"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-[11px] text-[var(--ink-muted)]">
                    {L(lang, 'Price Factor', 'ضریب قیمت')}: {Math.round(priceMult * 100)}%
                  </span>
                  <input
                    type="range"
                    min="0.85"
                    max="1.25"
                    step="0.05"
                    value={priceMult}
                    onChange={(e) => setPriceMult(Number(e.target.value))}
                    className="glass-range mt-2.5 w-full"
                  />
                </label>
              </div>

              <div className="flex items-center justify-between text-[11px] text-[var(--ink-muted)]">
                <span>{L(lang, 'Estimated Annual Value', 'ارزش سالانه تخمینی')}</span>
                <span className="font-mono-num font-semibold text-[var(--ink)]">
                  {fmtMoney(goodValueUsd(state, currentGood, Number(qty) || 0) * priceMult)}
                </span>
              </div>

              <button
                onClick={() => {
                  const partner = state.countries[activePartner];
                  if (!partner) return;
                  onMutate((s) => {
                    const meC = s.countries[c.id];
                    const pC = s.countries[partner.id];
                    if (meC && pC) {
                      return signTradeContract(s, meC, pC, dir, currentGood, Number(qty), priceMult, 24, lang).msg;
                    }
                  });
                }}
                className="glass-btn-primary w-full rounded-xl py-2.5 text-xs font-semibold"
              >
                {L(lang, 'Confirm 24-Month Contract', 'تأیید قرارداد ۲۴ ماهه')}
              </button>
            </div>
          )}

          {/* Live supply flows for imports */}
          {sub === 'imports' && flows.flows.length > 0 && (
            <div className="liquid-card rounded-2xl p-3.5 text-xs">
              <div className="mb-2 flex items-center justify-between font-semibold">
                <span>{L(lang, 'Active Supply Flows', 'جریان تأمین فعلی')}</span>
                {flows.shortage > 0 && (
                  <span className="text-[10px] font-semibold text-rose-500">
                    {L(lang, 'Shortage', 'کمبود')}: {fmtNum(flows.shortage, 1)}
                  </span>
                )}
              </div>
              <div className="space-y-1.5">
                {flows.flows.slice(0, 6).map((fl, i) => {
                  const p = state.countries[fl.partnerId];
                  return (
                    <div key={`${fl.partnerId}-${i}`} className="flex items-center justify-between text-[11px]">
                      <span>
                        {p?.f} {lang === 'fa' ? p?.fa : p?.n}{' '}
                        <span className="text-[var(--ink-subtle)]">({fl.fixed ? L(lang, 'Contract', 'قرارداد') : L(lang, 'Spot', 'آزاد')})</span>
                      </span>
                      <span className="font-mono-num">{fmtMoney(fl.usd)}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}

      {sub === 'needs' && (
        <div className="liquid-card rounded-2xl p-3.5 space-y-2.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold">
            <Package className="h-3.5 w-3.5 text-amber-500" />
            {L(lang, 'Critical Supply Coverage', 'پوشش کالاهای حیاتی')}
          </div>
          {VITAL_GOODS.map((gid) => {
            const g = GOOD_BY_ID[gid];
            const cov = getNeedCoverage(state, c, gid);
            return (
              <div key={gid} className="space-y-1 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-medium">{lang === 'fa' ? g.fa : g.id}</span>
                  <span className={`font-mono-num text-[11px] font-semibold ${cov.pct >= 90 ? 'text-emerald-600 dark:text-emerald-400' : cov.pct >= 60 ? 'text-amber-500' : 'text-rose-500'}`}>
                    {cov.need <= 0 ? L(lang, 'Self-sufficient', 'خودکفا') : `${Math.round(cov.pct)}%`}
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--divider)]">
                  <div
                    className={`h-full rounded-full ${cov.pct >= 90 ? 'bg-emerald-500' : cov.pct >= 60 ? 'bg-amber-500' : 'bg-rose-500'}`}
                    style={{ width: `${Math.min(100, cov.need <= 0 ? 100 : cov.pct)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {sub === 'contracts' && (
        <div className="space-y-3">
          <div className="liquid-card rounded-2xl p-3.5 space-y-2">
            <div className="text-xs font-semibold">
              {L(lang, 'Active Contracts', 'قراردادهای فعال')} ({c.deals.length})
            </div>
            {c.deals.length === 0 ? (
              <div className="py-3 text-center text-xs text-[var(--ink-subtle)]">
                {L(lang, 'No active trade contracts yet.', 'هنوز قرارداد فعالی ثبت نشده است.')}
              </div>
            ) : (
              <div className="space-y-1.5">
                {c.deals.map((d, i) => {
                  const p = state.countries[d.id];
                  const g = GOOD_BY_ID[d.r];
                  const monthsLeft = Math.max(0, d.until - (state.year * 12 + state.month));
                  return (
                    <div key={`${d.id}-${d.r}-${i}`} className="flex items-center justify-between rounded-xl border border-[var(--divider)] px-2.5 py-2 text-xs">
                      <div>
                        <div className="font-semibold">
                          {d.t === 'e' ? '↗' : '↙'} {p?.f} {lang === 'fa' ? p?.fa : p?.n} · {lang === 'fa' ? g?.fa : d.r}
                        </div>
                        <div className="text-[10px] text-[var(--ink-subtle)] tabular-nums">
                          {fmtNum(d.q, 1)} · {monthsLeft}m · {d.routeStatus === 'blocked' ? L(lang, 'Blocked', 'مسدود') : L(lang, 'Open', 'باز')}
                        </div>
                      </div>
                      {isMe && (
                        <button
                          onClick={() =>
                            onMutate((s) => {
                              const m = s.countries[c.id];
                              if (m) m.deals = m.deals.filter((_, idx) => idx !== i);
                            }, L(lang, 'Contract cancelled', 'قرارداد لغو شد'))
                          }
                          className="glass-btn rounded-lg px-2 py-1 text-[10px] text-rose-500"
                        >
                          {L(lang, 'End', 'لغو')}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {isMe && (
            <div className="liquid-card rounded-2xl p-3.5 space-y-2 text-xs">
              <div className="font-semibold">{L(lang, 'Bilateral Tariffs & Restrictions', 'تعرفه و محدودیت‌های تجاری')}</div>
              <select
                value={tariffPartner}
                onChange={(e) => {
                  setTariffPartner(e.target.value);
                  setTariffVal(c.tariffs[e.target.value]?.rate ?? c.tariffDefault);
                }}
                className="w-full rounded-xl border border-[var(--divider)] bg-[var(--glass-bg-strong)] px-2.5 py-2 text-xs outline-none"
              >
                <option value="">{L(lang, 'Select country…', 'انتخاب کشور…')}</option>
                {Object.values(state.countries)
                  .filter((x) => x.id !== c.id)
                  .sort((a, b) => b.gdp - a.gdp)
                  .slice(0, 40)
                  .map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.f} {lang === 'fa' ? x.fa : x.n}
                    </option>
                  ))}
              </select>
              {tariffPartner && (
                <div className="space-y-2 pt-1">
                  <div className="flex justify-between text-[11px]">
                    <span>{L(lang, 'Import Tariff', 'تعرفه واردات')}</span>
                    <span className="font-mono-num font-semibold">{tariffVal}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="60"
                    value={tariffVal}
                    onChange={(e) => setTariffVal(Number(e.target.value))}
                    className="glass-range w-full"
                  />
                  <button
                    onClick={() =>
                      onMutate((s) => {
                        const m = s.countries[c.id];
                        if (m) m.tariffs[tariffPartner] = { partnerId: tariffPartner, rate: tariffVal, embargo: m.embargo.includes(tariffPartner) };
                      }, L(lang, 'Tariff updated', 'تعرفه به‌روزرسانی شد'))
                    }
                    className="glass-btn w-full rounded-xl py-2 text-xs font-semibold"
                  >
                    {L(lang, 'Apply Tariff', 'اعمال تعرفه')}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export const DiplomacyPanel: React.FC<PanelProps> = ({ state, country: c, me, lang, onMutate, onSelectCountry }) => {
  const [search, setSearch] = useState('');
  const isMe = me && me.id !== c.id;

  const exec = (action: DipActionId) => {
    if (!me || me.id === c.id) return;
    onMutate((s) => {
      const a = s.countries[me.id];
      const t = s.countries[c.id];
      if (a && t) {
        return performDiplomacy(s, a, t, action, lang).msg;
      }
    });
  };

  const quickList = useMemo(() => {
    return Object.values(state.countries)
      .filter((x) => !me || x.id !== me.id)
      .filter((x) => {
        if (!search.trim()) return true;
        const q = search.toLowerCase();
        return x.n.toLowerCase().includes(q) || x.fa.includes(q);
      })
      .sort((a, b) => b.gdp - a.gdp)
      .slice(0, 12);
  }, [state.countries, me, search]);

  const actions: { id: DipActionId; en: string; fa: string; danger?: boolean; show: boolean }[] = me && isMe ? [
    { id: 'improve', en: 'Send Envoys (+8)', fa: 'اعزام هیئت (+۸)', show: true },
    { id: 'aid', en: 'Economic Aid', fa: 'کمک اقتصادی', show: true },
    { id: 'trade', en: 'Trade Agreement', fa: 'توافق تجاری', show: !me.trade.includes(c.id) },
    { id: 'econ', en: 'Economic Partnership', fa: 'شراکت اقتصادی', show: !me.econ.includes(c.id) },
    { id: 'nap', en: 'Non-Aggression Pact', fa: 'پیمان عدم تعرض', show: !me.nap.includes(c.id) },
    { id: 'milcoop', en: 'Defense Cooperation', fa: 'همکاری دفاعی', show: !me.milcoop.includes(c.id) },
    { id: 'pact', en: 'Military Partnership', fa: 'شراکت نظامی', show: !me.pact.includes(c.id) },
    { id: 'ally', en: 'Form Alliance', fa: 'تشکیل ائتلاف', show: !me.ally.includes(c.id) },
    { id: 'leave_ally', en: 'Leave Alliance', fa: 'خروج از ائتلاف', danger: true, show: me.ally.includes(c.id) },
    { id: 'pressure', en: 'Political Pressure', fa: 'فشار سیاسی', show: true },
    { id: 'sanction', en: 'Impose Sanctions', fa: 'تحریم کامل', danger: true, show: !me.sanc.includes(c.id) },
    { id: 'lift_sanc', en: 'Lift Sanctions', fa: 'لغو تحریم', show: me.sanc.includes(c.id) },
    { id: 'embargo', en: 'Trade Embargo', fa: 'محاصره تجاری', danger: true, show: !me.embargo.includes(c.id) },
    { id: 'lift_embargo', en: 'Lift Embargo', fa: 'رفع محاصره', show: me.embargo.includes(c.id) },
    { id: 'coalition', en: 'Build Sanctions Coalition', fa: 'ائتلاف تحریمی', danger: true, show: true },
    { id: 'un_res', en: 'UN Resolution', fa: 'قطعنامه سازمان ملل', show: true },
    { id: 'dispute', en: 'Raise Border Dispute', fa: 'طرح اختلاف مرزی', show: !me.disputes.includes(c.id) },
    { id: 'resolve_dispute', en: 'Resolve Border Dispute', fa: 'حل اختلاف مرزی', show: me.disputes.includes(c.id) },
    { id: 'peace_conf', en: 'Mediate Peace', fa: 'میانجی‌گری صلح', show: Object.keys(c.war).length > 0 && c.war[me.id] === undefined },
    { id: 'war', en: 'Declare War', fa: 'اعلان جنگ', danger: true, show: me.war[c.id] === undefined && !me.ally.includes(c.id) },
    { id: 'peace', en: 'Offer Peace', fa: 'پیشنهاد صلح', show: me.war[c.id] !== undefined },
  ] : [];

  return (
    <div className="space-y-3">
      {/* Bilateral actions card */}
      {isMe ? (
        <div className="liquid-card rounded-2xl p-3.5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-xl">{c.f}</span>
              <div>
                <div className="text-sm font-bold">{lang === 'fa' ? c.fa : c.n}</div>
                <div className="text-[11px] text-[var(--ink-subtle)]">
                  {L(lang, 'Relations', 'روابط')}: <span className="font-mono-num font-semibold text-[var(--ink)]">{Math.round(getRel(me, c))}</span>
                </div>
              </div>
            </div>
            {me.ally.includes(c.id) && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="h-3 w-3" /> {L(lang, 'Ally', 'متحد')}
              </span>
            )}
            {me.war[c.id] !== undefined && (
              <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 px-2 py-0.5 text-[10px] font-semibold text-rose-500">
                <ShieldAlert className="h-3 w-3" /> {L(lang, 'At War', 'در جنگ')} ({Math.round(me.war[c.id])})
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            {actions.filter((a) => a.show).map((a) => (
              <button
                key={a.id}
                onClick={() => exec(a.id)}
                className={
                  a.danger
                    ? 'rounded-xl border border-rose-500/35 bg-rose-500/12 px-2.5 py-2 text-[11px] font-semibold text-rose-700 transition hover:bg-rose-500/20 dark:text-rose-300'
                    : 'glass-btn rounded-xl px-2.5 py-2 text-[11px] font-semibold'
                }
              >
                {L(lang, a.en, a.fa)}
              </button>
            ))}
          </div>

          {/* Sectoral Sanctions */}
          <div className="border-t border-[var(--divider)] pt-2.5">
            <div className="mb-1.5 flex items-center gap-1 text-[11px] font-semibold text-[var(--ink-muted)]">
              <Ban className="h-3 w-3 text-amber-500" />
              {L(lang, 'Sectoral Sanctions', 'تحریم‌های بخشی')}
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {(Object.keys(SECTORS) as SanctionSector[]).map((sk) => {
                const active = (me.sec[c.id] || []).includes(sk);
                return (
                  <button
                    key={sk}
                    onClick={() =>
                      onMutate((s) => {
                        const a = s.countries[me.id];
                        const t = s.countries[c.id];
                        if (a && t) toggleSectorSanction(s, a, t, sk);
                      })
                    }
                    className={`rounded-lg border px-2 py-1.5 text-[10px] font-semibold transition ${
                      active ? 'border-amber-500/50 bg-amber-500/20 text-amber-700 dark:text-amber-300' : 'glass-btn'
                    }`}
                  >
                    {SECTORS[sk].icon} {L(lang, SECTORS[sk].en, SECTORS[sk].fa)}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        <div className="liquid-card rounded-2xl p-3.5 text-center text-xs text-[var(--ink-muted)]">
          <Handshake className="mx-auto mb-1.5 h-5 w-5 text-sky-500" />
          {L(lang, 'Select another country below or on the map to negotiate.', 'برای مذاکره، کشور دیگری را از فهرست یا روی نقشه انتخاب کنید.')}
        </div>
      )}

      {/* International Organizations */}
      <div className="liquid-card rounded-2xl p-3.5 text-xs">
        <div className="mb-2 flex items-center gap-1.5 font-semibold">
          <Globe2 className="h-3.5 w-3.5 text-sky-500" />
          {L(lang, 'International Organizations', 'سازمان‌های بین‌المللی')}
        </div>
        <div className="space-y-1.5">
          {Object.entries(state.orgs).map(([org, members]) => {
            const isMem = members.includes(c.id);
            return (
              <div key={org} className="flex items-center justify-between text-[11px]">
                <span className="text-[var(--ink-muted)]">{org}</span>
                <span className="font-mono-num">
                  {members.length} ·{' '}
                  <strong className={isMem ? 'text-emerald-600 dark:text-emerald-400' : 'text-[var(--ink-subtle)]'}>
                    {isMem ? L(lang, 'Member', 'عضو') : '—'}
                  </strong>
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Quick Target Picker */}
      <div className="liquid-card rounded-2xl p-3.5 space-y-2">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={L(lang, 'Search nations to negotiate…', 'جستجوی کشور برای دیپلماسی…')}
          className="w-full rounded-xl border border-[var(--divider)] bg-[var(--glass-bg-strong)] px-3 py-2 text-xs outline-none"
        />
        <div className="glass-scroll max-h-48 space-y-1 overflow-y-auto">
          {quickList.map((x) => (
            <button
              key={x.id}
              onClick={() => onSelectCountry(x.id)}
              className={`flex w-full items-center justify-between rounded-xl px-2.5 py-1.5 text-xs transition ${
                c.id === x.id ? 'bg-sky-500/18 font-semibold' : 'hover:bg-[var(--surface-hover)]'
              }`}
            >
              <span>
                {x.f} {lang === 'fa' ? x.fa : x.n}
              </span>
              {me && (
                <span
                  className={`font-mono-num text-[11px] font-semibold ${
                    getRel(me, x) > 25 ? 'text-emerald-600 dark:text-emerald-400' : getRel(me, x) < -25 ? 'text-rose-500' : 'text-[var(--ink-subtle)]'
                  }`}
                >
                  {Math.round(getRel(me, x))}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
