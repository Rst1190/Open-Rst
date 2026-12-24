import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  Trophy,
  Newspaper,
  Settings as SettingsIcon,
  Save,
  FolderOpen,
  RotateCcw,
  CheckCircle2,
  Circle,
  Download,
} from 'lucide-react';
import { GOALS, SCENARIOS } from '../../game/constants';
import { calcPower, forecastEconomy, loadGame, saveGame } from '../../game/engine';
import { L, fmtMoney, fmtPop } from '../../game/i18n';
import type { Country, GameSettings, GameState, TimelineEvent } from '../../game/types';
import { BarCompare, LineChart } from '../Charts';

interface AnalyticsProps {
  state: GameState;
  country: Country;
  lang: 'en' | 'fa';
  onSelectCountry: (id: string) => void;
}

export const AnalyticsPanel: React.FC<AnalyticsProps> = ({ state, country: c, lang, onSelectCountry }) => {
  const [metric, setMetric] = useState<'gdp' | 'inf' | 'debt' | 'tradeBal' | 'milSpend' | 'pop'>('gdp');
  const [rankBy, setRankBy] = useState<'gdp' | 'power' | 'growth' | 'inf' | 'pop'>('gdp');

  const labels = c.history.map((h) => h.t);
  const fc = useMemo(() => forecastEconomy(c, 12), [c]);

  const seriesCfg = (() => {
    if (metric === 'gdp') {
      const hist = c.history.map((h) => h.gdp / 1e9);
      const proj = [...hist.slice(-1), ...fc.map((f) => f.gdp / 1e9)];
      return {
        title: L(lang, 'GDP History & 12m Forecast ($B)', 'روند و پیش‌بینی تولید ناخالص ($B)'),
        fmt: (v: number) => `$${v >= 1000 ? `${(v / 1000).toFixed(1)}T` : `${v.toFixed(0)}B`}`,
        series: [
          { label: L(lang, 'Historical', 'گذشته'), color: '#0ea5e9', values: hist },
          { label: L(lang, 'Forecast', 'پیش‌بینی'), color: '#10b981', values: proj, dashed: true },
        ],
      };
    }
    if (metric === 'inf') {
      return {
        title: L(lang, 'Inflation Rate (%)', 'روند نرخ تورم (٪)'),
        fmt: (v: number) => `${v.toFixed(1)}%`,
        series: [{ label: L(lang, 'Inflation', 'تورم'), color: '#f59e0b', values: c.history.map((h) => h.inf) }],
      };
    }
    if (metric === 'debt') {
      return {
        title: L(lang, 'Public Debt (% GDP)', 'بدهی عمومی (٪ تولید)'),
        fmt: (v: number) => `${v.toFixed(0)}%`,
        series: [{ label: L(lang, 'Debt', 'بدهی'), color: '#ef4444', values: c.history.map((h) => h.debt) }],
      };
    }
    if (metric === 'tradeBal') {
      return {
        title: L(lang, 'Trade Balance ($B)', 'تراز تجاری ($B)'),
        fmt: (v: number) => `${v.toFixed(0)}B`,
        series: [{ label: L(lang, 'Balance', 'تراز'), color: '#10b981', values: c.history.map((h) => h.tradeBal / 1e9) }],
      };
    }
    if (metric === 'milSpend') {
      return {
        title: L(lang, 'Military Spending ($B/yr)', 'هزینه نظامی ($B)'),
        fmt: (v: number) => `${v.toFixed(1)}B`,
        series: [{ label: L(lang, 'Defense', 'دفاع'), color: '#a855f7', values: c.history.map((h) => h.milSpend / 1e9) }],
      };
    }
    return {
      title: L(lang, 'Population (M)', 'جمعیت (میلیون)'),
      fmt: (v: number) => `${v.toFixed(1)}M`,
      series: [{ label: L(lang, 'Pop', 'جمعیت'), color: '#6366f1', values: c.history.map((h) => h.pop / 1e6) }],
    };
  })();

  const ranked = useMemo(() => {
    const list = Object.values(state.countries);
    const valOf = (x: Country) =>
      rankBy === 'gdp' ? x.gdp : rankBy === 'power' ? calcPower(x) : rankBy === 'growth' ? x.growth : rankBy === 'inf' ? x.inf : x.pop;
    return list.sort((a, b) => valOf(b) - valOf(a)).slice(0, 12);
  }, [state.countries, rankBy]);

  return (
    <div className="space-y-3">
      {/* Metric chart */}
      <div className="liquid-card rounded-2xl p-3.5 space-y-2.5">
        <div className="flex items-center gap-1.5 text-xs font-semibold">
          <BarChart3 className="h-3.5 w-3.5 text-sky-500" />
          {seriesCfg.title}
        </div>
        <div className="flex flex-wrap gap-1">
          {(
            [
              { id: 'gdp', en: 'GDP', fa: 'تولید' },
              { id: 'inf', en: 'Inflation', fa: 'تورم' },
              { id: 'debt', en: 'Debt', fa: 'بدهی' },
              { id: 'tradeBal', en: 'Trade', fa: 'تجارت' },
              { id: 'milSpend', en: 'Military', fa: 'نظامی' },
              { id: 'pop', en: 'Population', fa: 'جمعیت' },
            ] as const
          ).map((m) => (
            <button
              key={m.id}
              onClick={() => setMetric(m.id)}
              className={`rounded-lg px-2 py-1 text-[10px] font-semibold transition ${
                metric === m.id ? 'bg-[var(--accent)] text-white' : 'glass-btn'
              }`}
            >
              {L(lang, m.en, m.fa)}
            </button>
          ))}
        </div>
        <LineChart labels={labels} series={seriesCfg.series} valueFmt={seriesCfg.fmt} />
      </div>

      {/* Top economies bar compare */}
      <div className="liquid-card rounded-2xl p-3.5 space-y-2.5">
        <div className="text-xs font-semibold">{L(lang, 'Global GDP Comparison', 'مقایسه اقتصادهای برتر')}</div>
        <BarCompare
          items={Object.values(state.countries)
            .sort((a, b) => b.gdp - a.gdp)
            .slice(0, 6)
            .map((x) => ({
              label: `${x.f} ${lang === 'fa' ? x.fa : x.n}`,
              value: x.gdp,
              color: x.id === c.id ? '#0ea5e9' : '#64748b',
            }))}
          valueFmt={fmtMoney}
        />
      </div>

      {/* Global Rankings */}
      <div className="liquid-card rounded-2xl p-3.5 space-y-2">
        <div className="flex items-center justify-between text-xs font-semibold">
          <span>{L(lang, 'Global Rankings', 'رده‌بندی جهانی')}</span>
          <select
            value={rankBy}
            onChange={(e) => setRankBy(e.target.value as typeof rankBy)}
            className="rounded-lg border border-[var(--divider)] bg-[var(--glass-bg-strong)] px-2 py-1 text-[10px] outline-none"
          >
            <option value="gdp">{L(lang, 'GDP', 'تولید ناخالص')}</option>
            <option value="power">{L(lang, 'Military Power', 'قدرت نظامی')}</option>
            <option value="growth">{L(lang, 'GDP Growth', 'رشد اقتصادی')}</option>
            <option value="inf">{L(lang, 'Inflation', 'تورم')}</option>
            <option value="pop">{L(lang, 'Population', 'جمعیت')}</option>
          </select>
        </div>
        <div className="space-y-1">
          {ranked.map((x, idx) => (
            <button
              key={x.id}
              onClick={() => onSelectCountry(x.id)}
              className="flex w-full items-center justify-between rounded-xl px-2 py-1.5 text-xs hover:bg-[var(--surface-hover)]"
            >
              <span className="flex items-center gap-2">
                <span className="w-5 font-mono-num text-[10px] text-[var(--ink-subtle)]">#{idx + 1}</span>
                <span>{x.f} {lang === 'fa' ? x.fa : x.n}</span>
              </span>
              <span className="font-mono-num text-[11px] font-semibold">
                {rankBy === 'gdp'
                  ? fmtMoney(x.gdp)
                  : rankBy === 'power'
                    ? Math.round(calcPower(x)).toLocaleString('en')
                    : rankBy === 'growth'
                      ? `${x.growth.toFixed(1)}%`
                      : rankBy === 'inf'
                        ? `${x.inf.toFixed(1)}%`
                        : fmtPop(x.pop)}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export const TimelinePanel: React.FC<{ state: GameState; lang: 'en' | 'fa' }> = ({ state, lang }) => {
  const [cat, setCat] = useState<'all' | TimelineEvent['category']>('all');
  const filtered = state.timeline.filter((e) => cat === 'all' || e.category === cat);

  const sevColor = (sev: TimelineEvent['severity']) =>
    sev === 'critical'
      ? 'border-rose-500/40 bg-rose-500/10'
      : sev === 'warning'
        ? 'border-amber-500/40 bg-amber-500/10'
        : sev === 'positive'
          ? 'border-emerald-500/40 bg-emerald-500/10'
          : 'border-[var(--divider)] bg-[var(--glass-bg-subtle)]';

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-1">
        {(
          [
            { id: 'all', en: 'All', fa: 'همه' },
            { id: 'war', en: 'War', fa: 'جنگ' },
            { id: 'diplomacy', en: 'Diplomacy', fa: 'دیپلماسی' },
            { id: 'economy', en: 'Economy', fa: 'اقتصاد' },
            { id: 'disaster', en: 'Disaster', fa: 'بلایا' },
            { id: 'tech', en: 'Tech', fa: 'فناوری' },
            { id: 'player', en: 'Mine', fa: 'کشور من' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            onClick={() => setCat(t.id)}
            className={`rounded-lg px-2 py-1 text-[10px] font-semibold transition ${
              cat === t.id ? 'bg-[var(--accent)] text-white' : 'glass-btn'
            }`}
          >
            {L(lang, t.en, t.fa)}
          </button>
        ))}
      </div>

      <div className="space-y-2">
        {filtered.length === 0 ? (
          <div className="liquid-card rounded-2xl p-6 text-center text-xs text-[var(--ink-subtle)]">
            <Newspaper className="mx-auto mb-1.5 h-5 w-5" />
            {L(lang, 'No events in this category yet.', 'هنوز رویدادی ثبت نشده است.')}
          </div>
        ) : (
          filtered.map((ev) => (
            <div key={ev.id} className={`rounded-2xl border p-3 text-xs ${sevColor(ev.severity)}`}>
              <div className="flex items-center justify-between gap-2 text-[10px] text-[var(--ink-subtle)]">
                <span className="uppercase tracking-wider">{ev.category}</span>
                <span className="font-mono-num">{ev.date}</span>
              </div>
              <div className="mt-1 font-semibold">{L(lang, ev.titleEn, ev.titleFa)}</div>
              <div className="mt-0.5 text-[11px] text-[var(--ink-muted)]">{L(lang, ev.detailEn, ev.detailFa)}</div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export const GoalsPanel: React.FC<{ state: GameState; country: Country; lang: 'en' | 'fa' }> = ({
  state,
  country: c,
  lang,
}) => {
  return (
    <div className="space-y-3">
      <div className="liquid-card rounded-2xl p-3.5">
        <div className="mb-2.5 flex items-center justify-between text-xs font-semibold">
          <span className="inline-flex items-center gap-1.5">
            <Trophy className="h-4 w-4 text-amber-500" />
            {L(lang, 'Strategic Objectives', 'اهداف راهبردی')}
          </span>
          <span className="font-mono-num text-[var(--ink-muted)]">
            {c.done.length} / {GOALS.length}
          </span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--divider)]">
          <div
            className="h-full rounded-full bg-amber-500 transition-all"
            style={{ width: `${(c.done.length / GOALS.length) * 100}%` }}
          />
        </div>
      </div>

      <div className="space-y-2">
        {GOALS.map((g, idx) => {
          const done = c.done.includes(idx) || g.check(c, state);
          return (
            <div
              key={g.id}
              className={`liquid-card flex items-center gap-2.5 rounded-2xl p-3 text-xs ${
                done ? 'border-emerald-500/40 bg-emerald-500/10' : ''
              }`}
            >
              {done ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
              ) : (
                <Circle className="h-4 w-4 shrink-0 text-[var(--ink-subtle)]" />
              )}
              <span className={done ? 'font-semibold text-emerald-700 dark:text-emerald-300' : ''}>
                {L(lang, g.en, g.fa)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

interface SettingsPanelProps {
  state: GameState;
  settings: GameSettings;
  onUpdateSettings: (patch: Partial<GameSettings>) => void;
  onLoadState: (s: GameState) => void;
  onNewScenario: (year: number) => void;
  onToast: (msg: string) => void;
}

export const SettingsPanel: React.FC<SettingsPanelProps> = ({
  state,
  settings,
  onUpdateSettings,
  onLoadState,
  onNewScenario,
  onToast,
}) => {
  const lang = settings.lang;

  const toggleBtn = (active: boolean, onClick: () => void, label: string) => (
    <button
      onClick={onClick}
      className={`rounded-xl border px-2.5 py-1.5 text-[11px] font-semibold transition ${
        active ? 'border-sky-500/50 bg-[var(--accent)] text-white' : 'glass-btn'
      }`}
    >
      {label}
    </button>
  );

  return (
    <div className="space-y-3 text-xs">
      <div className="liquid-card rounded-2xl p-3.5 space-y-3">
        <div className="flex items-center gap-1.5 font-semibold">
          <SettingsIcon className="h-3.5 w-3.5 text-sky-500" />
          {L(lang, 'Appearance & Interface', 'ظاهر و رابط کاربری')}
        </div>

        <div className="space-y-1.5">
          <div className="text-[11px] text-[var(--ink-muted)]">{L(lang, 'Language', 'زبان')}</div>
          <div className="grid grid-cols-2 gap-1.5">
            {toggleBtn(settings.lang === 'en', () => onUpdateSettings({ lang: 'en' }), 'English')}
            {toggleBtn(settings.lang === 'fa', () => onUpdateSettings({ lang: 'fa' }), 'فارسی (RTL)')}
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="text-[11px] text-[var(--ink-muted)]">{L(lang, 'Theme', 'پوسته')}</div>
          <div className="grid grid-cols-3 gap-1.5">
            {toggleBtn(settings.theme === 'auto', () => onUpdateSettings({ theme: 'auto' }), L(lang, 'Auto', 'خودکار'))}
            {toggleBtn(settings.theme === 'light', () => onUpdateSettings({ theme: 'light' }), L(lang, 'Light', 'روشن'))}
            {toggleBtn(settings.theme === 'dark', () => onUpdateSettings({ theme: 'dark' }), L(lang, 'Dark', 'تیره'))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1.5 pt-1">
          {toggleBtn(settings.glass, () => onUpdateSettings({ glass: !settings.glass }), L(lang, 'Liquid Glass', 'افکت شیشه‌ای'))}
          {toggleBtn(settings.labels, () => onUpdateSettings({ labels: !settings.labels }), L(lang, 'Map Labels', 'نام کشورها'))}
          {toggleBtn(settings.routes, () => onUpdateSettings({ routes: !settings.routes }), L(lang, 'Trade Routes', 'مسیرهای تجاری'))}
          {toggleBtn(settings.sound, () => onUpdateSettings({ sound: !settings.sound }), L(lang, 'Sound FX', 'جلوه صوتی'))}
          {toggleBtn(settings.pauseOnAttack, () => onUpdateSettings({ pauseOnAttack: !settings.pauseOnAttack }), L(lang, 'Pause on War', 'توقف هنگام حمله'))}
        </div>
      </div>

      <div className="liquid-card rounded-2xl p-3.5 space-y-3">
        <div className="font-semibold">{L(lang, 'Simulation Tuning', 'تنظیمات شبیه‌سازی')}</div>
        <div className="space-y-1.5">
          <div className="text-[11px] text-[var(--ink-muted)]">{L(lang, 'World Events Frequency', 'فراوانی رویدادها')}</div>
          <div className="grid grid-cols-3 gap-1.5">
            {toggleBtn(settings.eventRate === 0.5, () => onUpdateSettings({ eventRate: 0.5 }), L(lang, 'Low', 'کم'))}
            {toggleBtn(settings.eventRate === 1, () => onUpdateSettings({ eventRate: 1 }), L(lang, 'Normal', 'عادی'))}
            {toggleBtn(settings.eventRate === 2, () => onUpdateSettings({ eventRate: 2 }), L(lang, 'High', 'زیاد'))}
          </div>
        </div>
        <div className="space-y-1.5">
          <div className="text-[11px] text-[var(--ink-muted)]">{L(lang, 'AI Aggression', 'تهاجمی بودن هوش مصنوعی')}</div>
          <div className="grid grid-cols-3 gap-1.5">
            {toggleBtn(settings.aiAggression === 0, () => onUpdateSettings({ aiAggression: 0 }), L(lang, 'Peaceful', 'صلح‌طلب'))}
            {toggleBtn(settings.aiAggression === 1, () => onUpdateSettings({ aiAggression: 1 }), L(lang, 'Normal', 'عادی'))}
            {toggleBtn(settings.aiAggression === 2, () => onUpdateSettings({ aiAggression: 2 }), L(lang, 'Aggressive', 'تهاجمی'))}
          </div>
        </div>
      </div>

      <div className="liquid-card rounded-2xl p-3.5 space-y-2">
        <div className="font-semibold">{L(lang, 'Scenario & Saves', 'سناریو و ذخیره‌سازی')}</div>
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => {
              const ok = saveGame(state);
              onToast(ok ? L(lang, 'Game saved', 'بازی ذخیره شد') : L(lang, 'Save failed', 'ذخیره ناموفق بود'));
            }}
            className="glass-btn inline-flex items-center justify-center gap-1.5 rounded-xl py-2 font-semibold"
          >
            <Save className="h-3.5 w-3.5" />
            {L(lang, 'Save', 'ذخیره')}
          </button>
          <button
            onClick={() => {
              const loaded = loadGame();
              if (loaded) {
                onLoadState(loaded);
                onToast(L(lang, 'Game loaded', 'بازی بارگذاری شد'));
              } else {
                onToast(L(lang, 'No saved game found', 'ذخیره‌ای یافت نشد'));
              }
            }}
            className="glass-btn inline-flex items-center justify-center gap-1.5 rounded-xl py-2 font-semibold"
          >
            <FolderOpen className="h-3.5 w-3.5" />
            {L(lang, 'Load', 'بارگذاری')}
          </button>
        </div>
        <div className="flex flex-wrap gap-1 pt-1">
          {Object.keys(SCENARIOS).map((yr) => (
            <button
              key={yr}
              onClick={() => onNewScenario(Number(yr))}
              className={`rounded-lg px-2 py-1 text-[11px] font-mono-num font-semibold transition ${
                state.startYear === Number(yr) ? 'bg-[var(--accent)] text-white' : 'glass-btn'
              }`}
            >
              {yr}
            </button>
          ))}
        </div>
        <button
          onClick={() => onNewScenario(state.startYear)}
          className="glass-btn inline-flex w-full items-center justify-center gap-1.5 rounded-xl py-2 font-semibold text-rose-500"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          {L(lang, 'Reset Current Scenario', 'شروع مجدد سناریو')}
        </button>
        {typeof window !== 'undefined' && window.location.protocol !== 'file:' && (
          <a
            href="/Realworld.html"
            download="Realworld.html"
            className="glass-btn-primary inline-flex w-full items-center justify-center gap-1.5 rounded-xl py-2 font-semibold"
          >
            <Download className="h-3.5 w-3.5" />
            {L(lang, 'Download Standalone HTML', 'دانلود نسخه کامل HTML')}
          </a>
        )}
      </div>
    </div>
  );
};
