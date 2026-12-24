import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Play,
  Pause,
  ZoomIn,
  ZoomOut,
  LocateFixed,
  Volume2,
  VolumeX,
  Sun,
  Moon,
  PanelRightClose,
  PanelRightOpen,
  Globe,
  Landmark,
  ArrowLeftRight,
  Handshake,
  Shield,
  Vote,
  Hammer,
  BarChart3,
  Newspaper,
  Trophy,
  Settings,
  Compass,
  FolderOpen,
  Search,
  Crown,
  Download,
} from 'lucide-react';
import { WorldMap } from './components/WorldMap';
import { EconomyPanel, OverviewPanel } from './components/panels/OverviewEconomy';
import { DiplomacyPanel, TradePanel } from './components/panels/TradeDiplomacy';
import { MilitaryPanel, PoliticsPanel, ProjectsPanel } from './components/panels/MilitaryPolitics';
import { AnalyticsPanel, GoalsPanel, SettingsPanel, TimelinePanel } from './components/panels/AnalyticsMeta';
import { SCENARIOS, TITLES } from './game/constants';
import { sfx, setSoundEnabled } from './game/audio';
import {
  advanceMonth,
  createInitialState,
  crownLeader,
  dateLabel,
  hasSavedGame,
  loadGame,
} from './game/engine';
import { L, MAP_MODE_LABELS, fmtMoney } from './game/i18n';
import type { Country, GameSettings, GameState, MapMode, NavTab } from './game/types';

const DEFAULT_SETTINGS: GameSettings = {
  lang: 'en',
  theme: 'dark',
  glass: true,
  labels: true,
  routes: true,
  pauseOnAttack: true,
  sound: true,
  difficulty: 1,
  eventRate: 1,
  aiAggression: 1,
};

const NAV_ITEMS: { id: NavTab; icon: React.ComponentType<{ className?: string }>; en: string; fa: string }[] = [
  { id: 'overview', icon: Compass, en: 'Overview', fa: 'نمای کلی' },
  { id: 'economy', icon: Landmark, en: 'Economy', fa: 'اقتصاد' },
  { id: 'trade', icon: ArrowLeftRight, en: 'Trade', fa: 'تجارت' },
  { id: 'diplomacy', icon: Handshake, en: 'Diplomacy', fa: 'دیپلماسی' },
  { id: 'military', icon: Shield, en: 'Military', fa: 'نظامی' },
  { id: 'politics', icon: Vote, en: 'Politics', fa: 'سیاست' },
  { id: 'projects', icon: Hammer, en: 'Projects', fa: 'پروژه‌ها' },
  { id: 'analytics', icon: BarChart3, en: 'Analytics', fa: 'آمار' },
  { id: 'timeline', icon: Newspaper, en: 'Timeline', fa: 'رویدادها' },
  { id: 'goals', icon: Trophy, en: 'Goals', fa: 'اهداف' },
  { id: 'settings', icon: Settings, en: 'Settings', fa: 'تنظیمات' },
];

export default function App() {
  const [settings, setSettings] = useState<GameSettings>(() => {
    try {
      const saved = localStorage.getItem('realworld_settings_v2');
      return saved ? { ...DEFAULT_SETTINGS, ...JSON.parse(saved) } : DEFAULT_SETTINGS;
    } catch {
      return DEFAULT_SETTINGS;
    }
  });

  const [state, setState] = useState<GameState>(() => createInitialState(2026));
  const [started, setStarted] = useState(false);
  const [tab, setTab] = useState<NavTab>('overview');
  const [mapMode, setMapMode] = useState<MapMode>('rel');
  const [drawerOpen, setDrawerOpen] = useState(true);
  const [countrySearch, setCountrySearch] = useState('');
  const [titleScenario, setTitleScenario] = useState(2026);
  const [titlePick, setTitlePick] = useState<string>('USA');
  const [focusId, setFocusId] = useState<string | null>(null);
  const [zoomTrigger, setZoomTrigger] = useState<{ type: 'in' | 'out' | 'reset'; seq: number } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  const isDark = useMemo(() => {
    if (settings.theme === 'dark') return true;
    if (settings.theme === 'light') return false;
    return typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches;
  }, [settings.theme]);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', isDark);
    root.classList.toggle('no-glass', !settings.glass);
    root.dir = settings.lang === 'fa' ? 'rtl' : 'ltr';
    root.lang = settings.lang;
    setSoundEnabled(settings.sound);
    try {
      localStorage.setItem('realworld_settings_v2', JSON.stringify(settings));
    } catch {
      // ignore storage quota
    }
  }, [isDark, settings]);

  const showToast = useCallback((msg: string) => {
    if (!msg) return;
    setToast(msg);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  const mutate = useCallback(
    (fn: (s: GameState) => string | void, msg?: string) => {
      setState((prev) => {
        const next: GameState = {
          ...prev,
          countries: { ...prev.countries },
          orgs: { ...prev.orgs },
          market: { ...prev.market, prices: { ...prev.market.prices }, shocks: { ...prev.market.shocks } },
          timeline: [...prev.timeline],
        };
        if (next.meId && next.countries[next.meId]) {
          next.countries[next.meId] = { ...next.countries[next.meId] };
        }
        if (next.selId && next.selId !== next.meId && next.countries[next.selId]) {
          next.countries[next.selId] = { ...next.countries[next.selId] };
        }
        const out = fn(next);
        if (typeof out === 'string' && out) {
          queueMicrotask(() => showToast(out));
        } else if (msg) {
          queueMicrotask(() => showToast(msg));
        }
        return next;
      });
    },
    [showToast]
  );

  // Simulation tick loop
  useEffect(() => {
    if (!started || state.speed === 0 || state.ended) return;
    const msPerDay = state.speed === 1 ? 140 : state.speed === 3 ? 65 : state.speed === 5 ? 36 : 18;
    const id = window.setInterval(() => {
      setState((prev) => {
        if (prev.speed === 0 || prev.ended) return prev;
        const next: GameState = { ...prev };
        if (next.day >= 30) {
          advanceMonth(next, settingsRef.current);
          next.countries = { ...next.countries };
        } else {
          next.day += 1;
        }
        return next;
      });
    }, msPerDay);
    return () => window.clearInterval(id);
  }, [started, state.speed, state.ended]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (!started && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        handleStart();
        return;
      }
      if (e.key === ' ') {
        e.preventDefault();
        setState((s) => ({ ...s, speed: s.speed === 0 ? 1 : 0 }));
      } else if (e.key === '+' || e.key === '=') {
        setZoomTrigger((z) => ({ type: 'in', seq: (z?.seq || 0) + 1 }));
      } else if (e.key === '-') {
        setZoomTrigger((z) => ({ type: 'out', seq: (z?.seq || 0) + 1 }));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [started, titleScenario, titlePick]);

  const handleStart = (pickId?: string) => {
    const fresh = createInitialState(titleScenario);
    const id = pickId ?? titlePick;
    if (id && fresh.countries[id]) {
      const c = fresh.countries[id];
      crownLeader(fresh, c, c.gov.startsWith('Absolute') ? 'King' : c.gov.startsWith('Pres') ? 'President' : 'Prime Minister');
      setFocusId(id);
    }
    fresh.speed = 0;
    setState(fresh);
    setStarted(true);
    setDrawerOpen(true);
    sfx.confirm();
  };

  const handleNewScenario = (year: number) => {
    const fresh = createInitialState(year);
    setState(fresh);
    setTitleScenario(year);
    setTab('overview');
    showToast(L(settings.lang, `Loaded ${year} scenario`, `سناریوی ${year} بارگذاری شد`));
  };

  const handleSelectCountry = useCallback((id: string) => {
    sfx.click();
    setState((prev) => ({ ...prev, selId: id }));
    setDrawerOpen(true);
  }, []);

  const handleCrown = useCallback(
    (c: Country, title: keyof typeof TITLES) => {
      mutate((s) => {
        const target = s.countries[c.id];
        if (target) crownLeader(s, target, title);
      }, L(settings.lang, `Leading ${c.n} as ${title}`, `هدایت ${c.fa} با عنوان ${TITLES[title].fa}`));
      setFocusId(c.id);
    },
    [mutate, settings.lang]
  );

  const me = state.meId ? state.countries[state.meId] || null : null;
  const activeCountry =
    (state.selId && state.countries[state.selId]) || me || state.countries.USA || Object.values(state.countries)[0];

  const filteredCountries = useMemo(() => {
    const list = Object.values(state.countries);
    if (!countrySearch.trim()) return list.sort((a, b) => b.gdp - a.gdp).slice(0, 14);
    const q = countrySearch.toLowerCase();
    return list
      .filter((c) => c.n.toLowerCase().includes(q) || c.fa.includes(q) || c.id.toLowerCase().includes(q))
      .sort((a, b) => b.gdp - a.gdp)
      .slice(0, 18);
  }, [state.countries, countrySearch]);

  const lang = settings.lang;
  const modeMeta = MAP_MODE_LABELS[mapMode];

  return (
    <div className="relative h-full w-full overflow-hidden text-[var(--ink)]">
      {/* Live full-viewport World Map Canvas */}
      <div className="absolute inset-0">
        <WorldMap
          state={state}
          mode={mapMode}
          dark={isDark}
          labels={settings.labels}
          showRoutes={settings.routes}
          lang={lang}
          onSelectCountry={handleSelectCountry}
          focusCountryId={focusId}
          zoomTrigger={zoomTrigger}
        />
      </div>

      {/* Title / Scenario Start Overlay */}
      {!started && (
        <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-slate-950/30 p-4 backdrop-blur-[3px]">
          <div className="liquid-glass-strong w-full max-w-lg rounded-3xl p-6 text-center shadow-2xl sm:p-7">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-500 to-blue-700 text-white shadow-lg">
              <Globe className="h-6 w-6" />
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight">Realworld</h1>
            <p className="mt-1 text-xs text-[var(--ink-muted)]">
              {L(lang, 'Geopolitical Strategy & Macroeconomic Simulator', 'شبیه‌ساز راهبردی ژئوپلیتیک و اقتصاد کلان')}
            </p>

            {/* Scenario selector */}
            <div className="mt-5 text-start">
              <div className="mb-1.5 text-[11px] font-semibold text-[var(--ink-muted)]">
                {L(lang, 'Select Era', 'انتخاب دوره تاریخی')}
              </div>
              <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-7">
                {Object.keys(SCENARIOS).map((yrStr) => {
                  const yr = Number(yrStr);
                  return (
                    <button
                      key={yr}
                      onClick={() => setTitleScenario(yr)}
                      className={`rounded-xl py-2 font-mono-num text-xs font-semibold transition ${
                        titleScenario === yr ? 'bg-[var(--accent)] text-white shadow-md' : 'glass-btn'
                      }`}
                    >
                      {yr}
                    </button>
                  );
                })}
              </div>
              <div className="mt-1 text-[11px] text-[var(--ink-subtle)]">
                {SCENARIOS[titleScenario] ? L(lang, SCENARIOS[titleScenario].en, SCENARIOS[titleScenario].fa) : ''}
              </div>
            </div>

            {/* Quick Nation Pick */}
            <div className="mt-4 text-start">
              <div className="mb-1.5 text-[11px] font-semibold text-[var(--ink-muted)]">
                {L(lang, 'Starting Nation', 'کشور آغازین')}
              </div>
              <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-4">
                {['USA', 'CHN', 'DEU', 'IRN', 'RUS', 'JPN', 'GBR', 'IND'].map((id) => {
                  const c = state.countries[id];
                  if (!c) return null;
                  return (
                    <button
                      key={id}
                      onClick={() => setTitlePick(id)}
                      className={`flex items-center justify-center gap-1 rounded-xl py-1.5 text-xs font-semibold transition ${
                        titlePick === id
                          ? 'border border-sky-500/60 bg-sky-500/18 text-sky-700 dark:text-sky-200'
                          : 'glass-btn'
                      }`}
                    >
                      <span>{c.f}</span>
                      <span className="truncate">{lang === 'fa' ? c.fa : c.id}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Actions */}
            <div className="mt-5 flex flex-col gap-2 sm:flex-row">
              <button
                onClick={() => handleStart()}
                className="glass-btn-primary flex-1 rounded-2xl py-3 text-sm font-bold"
              >
                {L(lang, 'Play', 'شروع بازی')}
              </button>
              <button
                onClick={() => handleStart('')}
                className="glass-btn rounded-2xl px-4 py-3 text-xs font-semibold"
              >
                {L(lang, 'Observe', 'مشاهده')}
              </button>
              {hasSavedGame() && (
                <button
                  onClick={() => {
                    const loaded = loadGame();
                    if (loaded) {
                      setState(loaded);
                      setStarted(true);
                      showToast(L(lang, 'Save loaded', 'بازی بارگذاری شد'));
                    }
                  }}
                  className="glass-btn inline-flex items-center justify-center gap-1.5 rounded-2xl px-4 py-3 text-xs font-semibold"
                >
                  <FolderOpen className="h-4 w-4" />
                  {L(lang, 'Continue', 'ادامه')}
                </button>
              )}
            </div>

            <div className="mt-4 flex items-center justify-center gap-4 text-[11px] text-[var(--ink-subtle)]">
              <span>{L(lang, 'Drag to pan · Scroll to zoom · Space to pause', 'درگ برای حرکت · اسکرول زوم · Space توقف')}</span>
            </div>
            <div className="mt-2 flex justify-center gap-2">
              <button
                onClick={() => setSettings((s) => ({ ...s, lang: s.lang === 'en' ? 'fa' : 'en' }))}
                className="glass-btn rounded-lg px-2.5 py-1 text-[11px] font-semibold"
              >
                {lang === 'en' ? 'فارسی' : 'English'}
              </button>
              <button
                onClick={() => setSettings((s) => ({ ...s, theme: isDark ? 'light' : 'dark' }))}
                className="glass-btn inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold"
              >
                {isDark ? <Sun className="h-3 w-3" /> : <Moon className="h-3 w-3" />}
                {isDark ? L(lang, 'Light', 'روشن') : L(lang, 'Dark', 'تیره')}
              </button>
              {typeof window !== 'undefined' && window.location.protocol !== 'file:' && (
                <a
                  href="/Realworld.html"
                  download="Realworld.html"
                  className="glass-btn inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold"
                >
                  <Download className="h-3 w-3" />
                  {L(lang, 'Download HTML', 'دانلود فایل HTML')}
                </a>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Floating Top HUD Bar */}
      {started && (
        <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-center justify-between gap-2 p-2.5 sm:p-3.5">
          {/* Brand + Date + Active Nation */}
          <div className="liquid-glass pointer-events-auto flex items-center gap-2.5 rounded-2xl px-3 py-1.5 sm:px-3.5 sm:py-2">
            <div className="flex items-center gap-1.5 font-extrabold tracking-tight">
              <Globe className="h-4 w-4 text-sky-500" />
              <span className="hidden text-sm sm:inline">Realworld</span>
            </div>
            <span className="h-4 w-px bg-[var(--divider)]" />
            <span className="font-mono-num text-xs font-semibold sm:text-[13px]">{dateLabel(state, lang)}</span>
            {me && (
              <>
                <span className="hidden h-4 w-px bg-[var(--divider)] md:inline" />
                <button
                  onClick={() => {
                    handleSelectCountry(me.id);
                    setFocusId(me.id);
                  }}
                  className="hidden items-center gap-1.5 text-xs font-semibold hover:opacity-80 md:flex"
                >
                  <span>{me.f}</span>
                  <span>{lang === 'fa' ? me.fa : me.n}</span>
                  <span className="font-mono-num text-[var(--ink-subtle)]">{fmtMoney(me.cash)}</span>
                </button>
              </>
            )}
          </div>

          {/* Speed & Utility Controls */}
          <div className="liquid-glass pointer-events-auto flex items-center gap-1 rounded-2xl p-1">
            <button
              aria-label="Pause"
              onClick={() => setState((s) => ({ ...s, speed: 0 }))}
              className={`rounded-xl p-1.5 transition ${state.speed === 0 ? 'bg-[var(--accent)] text-white' : 'hover:bg-[var(--surface-hover)]'}`}
            >
              <Pause className="h-3.5 w-3.5" />
            </button>
            {([1, 3, 5, 10] as const).map((sp) => (
              <button
                key={sp}
                onClick={() => setState((s) => ({ ...s, speed: sp }))}
                className={`flex items-center gap-0.5 rounded-xl px-2 py-1 font-mono-num text-[11px] font-semibold transition ${
                  state.speed === sp ? 'bg-[var(--accent)] text-white' : 'hover:bg-[var(--surface-hover)]'
                }`}
              >
                {sp === 1 && <Play className="h-3 w-3" />}
                {sp}×
              </button>
            ))}
            <span className="mx-0.5 hidden h-4 w-px bg-[var(--divider)] sm:inline" />
            <button
              aria-label="Language"
              onClick={() => setSettings((s) => ({ ...s, lang: s.lang === 'en' ? 'fa' : 'en' }))}
              className="hidden rounded-xl px-2 py-1 text-[11px] font-semibold hover:bg-[var(--surface-hover)] sm:inline"
            >
              {lang === 'en' ? 'FA' : 'EN'}
            </button>
            <button
              aria-label="Sound"
              onClick={() => setSettings((s) => ({ ...s, sound: !s.sound }))}
              className="hidden rounded-xl p-1.5 hover:bg-[var(--surface-hover)] sm:inline"
            >
              {settings.sound ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5 text-[var(--ink-subtle)]" />}
            </button>
            <button
              aria-label="Theme"
              onClick={() => setSettings((s) => ({ ...s, theme: isDark ? 'light' : 'dark' }))}
              className="rounded-xl p-1.5 hover:bg-[var(--surface-hover)]"
            >
              {isDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            </button>
            <button
              aria-label="Toggle Panel"
              onClick={() => setDrawerOpen((o) => !o)}
              className="rounded-xl p-1.5 hover:bg-[var(--surface-hover)]"
            >
              {drawerOpen ? <PanelRightClose className="h-3.5 w-3.5" /> : <PanelRightOpen className="h-3.5 w-3.5" />}
            </button>
          </div>
        </header>
      )}

      {/* Floating Map Mode & Zoom Dock */}
      {started && (
        <div
          className={`pointer-events-none fixed bottom-3 z-20 flex flex-col gap-2 ${
            lang === 'fa' ? 'right-3 items-end' : 'left-3 items-start'
          }`}
        >
          {/* Legend chip */}
          <div className="liquid-glass pointer-events-auto rounded-2xl px-3 py-1.5 text-[10px]">
            <div className="flex items-center justify-between gap-3 font-semibold">
              <span>{L(lang, modeMeta.en, modeMeta.fa)}</span>
              <span className="text-[var(--ink-subtle)]">
                {modeMeta.low} → {modeMeta.high}
              </span>
            </div>
            <div className="mt-1 h-1.5 w-36 rounded-full bg-gradient-to-r from-rose-500 via-amber-400 to-emerald-500" />
          </div>

          {/* Controls */}
          <div className="liquid-glass pointer-events-auto flex flex-wrap items-center gap-1 rounded-2xl p-1">
            <select
              aria-label="Map mode"
              value={mapMode}
              onChange={(e) => setMapMode(e.target.value as MapMode)}
              className="rounded-xl bg-transparent px-2 py-1 text-[11px] font-semibold outline-none"
            >
              {(Object.keys(MAP_MODE_LABELS) as MapMode[]).map((m) => (
                <option key={m} value={m} className="bg-slate-900 text-white">
                  {L(lang, MAP_MODE_LABELS[m].en, MAP_MODE_LABELS[m].fa)}
                </option>
              ))}
            </select>
            <span className="h-4 w-px bg-[var(--divider)]" />
            <button
              aria-label="Zoom in"
              onClick={() => setZoomTrigger((z) => ({ type: 'in', seq: (z?.seq || 0) + 1 }))}
              className="rounded-xl p-1.5 hover:bg-[var(--surface-hover)]"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
            <button
              aria-label="Zoom out"
              onClick={() => setZoomTrigger((z) => ({ type: 'out', seq: (z?.seq || 0) + 1 }))}
              className="rounded-xl p-1.5 hover:bg-[var(--surface-hover)]"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <button
              aria-label="Reset view"
              onClick={() => setZoomTrigger((z) => ({ type: 'reset', seq: (z?.seq || 0) + 1 }))}
              className="rounded-xl p-1.5 hover:bg-[var(--surface-hover)]"
            >
              <LocateFixed className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Floating Command Drawer (Side Panel on Desktop / Bottom Sheet on Mobile) */}
      {started && drawerOpen && activeCountry && (
        <aside
          className={`liquid-glass fixed z-20 flex flex-col overflow-hidden transition-transform duration-200 ${
            lang === 'fa'
              ? 'bottom-2 inset-x-2 max-h-[58vh] rounded-3xl md:inset-x-auto md:bottom-3 md:left-3 md:top-[68px] md:max-h-none md:w-[390px]'
              : 'bottom-2 inset-x-2 max-h-[58vh] rounded-3xl md:inset-x-auto md:bottom-3 md:right-3 md:top-[68px] md:max-h-none md:w-[390px]'
          }`}
        >
          {/* Country quick search bar */}
          <div className="border-b border-[var(--divider)] p-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute top-2.5 start-2.5 h-3.5 w-3.5 text-[var(--ink-subtle)]" />
              <input
                value={countrySearch}
                onChange={(e) => setCountrySearch(e.target.value)}
                placeholder={L(lang, 'Jump to any country…', 'جستجو و انتخاب کشور…')}
                className="w-full rounded-xl border border-[var(--divider)] bg-[var(--glass-bg-subtle)] py-2 ps-8 pe-3 text-xs outline-none focus:border-sky-500/60"
              />
            </div>
            {countrySearch.trim() && (
              <div className="glass-scroll mt-1.5 flex max-h-28 flex-wrap gap-1 overflow-y-auto">
                {filteredCountries.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => {
                      handleSelectCountry(c.id);
                      setFocusId(c.id);
                      setCountrySearch('');
                    }}
                    className="glass-btn rounded-lg px-2 py-1 text-[11px] font-medium"
                  >
                    {c.f} {lang === 'fa' ? c.fa : c.n}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Horizontal Tab Strip */}
          <nav className="glass-scroll flex gap-1 overflow-x-auto border-b border-[var(--divider)] px-2 py-1.5">
            {NAV_ITEMS.map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    sfx.click();
                    setTab(item.id);
                  }}
                  className={`flex shrink-0 items-center gap-1 rounded-xl px-2.5 py-1.5 text-[11px] font-semibold transition ${
                    active ? 'bg-[var(--accent)] text-white shadow-sm' : 'text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink)]'
                  }`}
                >
                  <item.icon className="h-3.5 w-3.5" />
                  <span>{L(lang, item.en, item.fa)}</span>
                </button>
              );
            })}
          </nav>

          {/* Active Panel Content */}
          <div className="glass-scroll flex-1 overflow-y-auto p-3">
            {tab === 'overview' && (
              <OverviewPanel
                state={state}
                country={activeCountry}
                me={me}
                lang={lang}
                onMutate={mutate}
                onNavigate={setTab}
                onCrown={handleCrown}
                onSelectCountry={handleSelectCountry}
              />
            )}
            {tab === 'economy' && (
              <EconomyPanel
                state={state}
                country={activeCountry}
                me={me}
                lang={lang}
                onMutate={mutate}
                onNavigate={setTab}
                onCrown={handleCrown}
                onSelectCountry={handleSelectCountry}
              />
            )}
            {tab === 'trade' && (
              <TradePanel
                state={state}
                country={activeCountry}
                me={me}
                lang={lang}
                onMutate={mutate}
                onSelectCountry={handleSelectCountry}
              />
            )}
            {tab === 'diplomacy' && (
              <DiplomacyPanel
                state={state}
                country={activeCountry}
                me={me}
                lang={lang}
                onMutate={mutate}
                onSelectCountry={handleSelectCountry}
              />
            )}
            {tab === 'military' && (
              <MilitaryPanel
                state={state}
                country={activeCountry}
                me={me}
                lang={lang}
                onMutate={mutate}
              />
            )}
            {tab === 'politics' && (
              <PoliticsPanel
                state={state}
                country={activeCountry}
                me={me}
                lang={lang}
                onMutate={mutate}
              />
            )}
            {tab === 'projects' && (
              <ProjectsPanel
                state={state}
                country={activeCountry}
                me={me}
                lang={lang}
                onMutate={mutate}
              />
            )}
            {tab === 'analytics' && (
              <AnalyticsPanel
                state={state}
                country={activeCountry}
                lang={lang}
                onSelectCountry={handleSelectCountry}
              />
            )}
            {tab === 'timeline' && <TimelinePanel state={state} lang={lang} />}
            {tab === 'goals' && <GoalsPanel state={state} country={activeCountry} lang={lang} />}
            {tab === 'settings' && (
              <SettingsPanel
                state={state}
                settings={settings}
                onUpdateSettings={(patch) => setSettings((prev) => ({ ...prev, ...patch }))}
                onLoadState={(loaded) => setState(loaded)}
                onNewScenario={handleNewScenario}
                onToast={showToast}
              />
            )}
          </div>
        </aside>
      )}

      {/* Toast feedback */}
      {toast && (
        <div className="liquid-glass-strong pointer-events-none fixed left-1/2 top-16 z-40 -translate-x-1/2 rounded-full px-4 py-1.5 text-xs font-semibold shadow-lg">
          {toast}
        </div>
      )}

      {/* Victory / Collapse modal */}
      {state.ended && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
          <div className="liquid-glass-strong w-full max-w-sm rounded-3xl p-6 text-center shadow-2xl">
            <Crown className="mx-auto mb-2 h-8 w-8 text-amber-400" />
            <h2 className="text-xl font-extrabold">
              {state.ended === 'victory'
                ? L(lang, 'Historic Victory!', 'پیروزی تاریخی!')
                : L(lang, 'Administration Collapsed', 'سقوط دولت')}
            </h2>
            <p className="mt-1.5 text-xs text-[var(--ink-muted)]">
              {L(lang, state.endReasonEn || '', state.endReasonFa || '')}
            </p>
            <div className="mt-5 flex gap-2">
              <button
                onClick={() => setState((s) => ({ ...s, ended: '', speed: 0 }))}
                className="glass-btn flex-1 rounded-xl py-2.5 text-xs font-semibold"
              >
                {L(lang, 'Continue', 'ادامه')}
              </button>
              <button
                onClick={() => handleNewScenario(state.startYear)}
                className="glass-btn-primary flex-1 rounded-xl py-2.5 text-xs font-semibold"
              >
                {L(lang, 'New Game', 'بازی جدید')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
