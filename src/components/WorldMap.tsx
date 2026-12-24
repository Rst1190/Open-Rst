import React, { useEffect, useMemo, useRef, useState } from 'react';
import { geoNaturalEarth1, geoPath, geoGraticule10 } from 'd3-geo';
import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import topoRaw from '../data/topo.json';
import { RAW_BY_ID, RAW_BY_NUM, calcPower, clamp, getRel } from '../game/engine';
import { fmtMoney, fmtPop } from '../game/i18n';
import type { Country, GameState, MapMode } from '../game/types';

interface MapFeature {
  id?: string | number;
  properties?: Record<string, unknown>;
  iso3?: string;
  path: Path2D;
  centroid: [number, number];
}

interface WorldMapProps {
  state: GameState;
  mode: MapMode;
  dark: boolean;
  labels: boolean;
  showRoutes: boolean;
  lang: 'en' | 'fa';
  onSelectCountry: (id: string) => void;
  focusCountryId?: string | null;
  zoomTrigger?: { type: 'in' | 'out' | 'reset'; seq: number } | null;
}

const BASE_W = 1000;
const BASE_H = 520;

const lerpColor = (t: number, stops: [number, string][]): string => {
  const ct = clamp(t, 0, 1);
  let i = 0;
  while (i < stops.length - 2 && ct > stops[i + 1][0]) i++;
  const [t0, c0] = stops[i];
  const [t1, c1] = stops[i + 1];
  const f = t1 > t0 ? (ct - t0) / (t1 - t0) : 0;
  const p = (hex: string, off: number) => parseInt(hex.slice(off, off + 2), 16);
  const r = Math.round(p(c0, 1) + (p(c1, 1) - p(c0, 1)) * f);
  const g = Math.round(p(c0, 3) + (p(c1, 3) - p(c0, 3)) * f);
  const b = Math.round(p(c0, 5) + (p(c1, 5) - p(c0, 5)) * f);
  return `rgb(${r},${g},${b})`;
};

export const WorldMap: React.FC<WorldMapProps> = ({
  state,
  mode,
  dark,
  labels,
  showRoutes,
  lang,
  onSelectCountry,
  focusCountryId,
  zoomTrigger,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const viewRef = useRef({ x: 0, y: 0, k: 1 });
  const dragRef = useRef<{ active: boolean; moved: boolean; lx: number; ly: number }>({
    active: false,
    moved: false,
    lx: 0,
    ly: 0,
  });
  const hoverRef = useRef<string | null>(null);
  const [hoverInfo, setHoverInfo] = useState<{ id: string; x: number; y: number } | null>(null);
  const rafRef = useRef<number>(0);

  // Build projection and pre-cache Path2D geometry once
  const geo = useMemo(() => {
    const topo = topoRaw as unknown as Topology<{ countries: GeometryCollection }>;
    const fc = feature(topo, topo.objects.countries);
    const proj = geoNaturalEarth1().fitExtent(
      [
        [16, 16],
        [BASE_W - 16, BASE_H - 16],
      ],
      fc
    );
    const pathGen = geoPath(proj);
    const spherePath = new Path2D(pathGen({ type: 'Sphere' }) || '');
    const gridPath = new Path2D(pathGen(geoGraticule10()) || '');

    const features: MapFeature[] = fc.features.map((f) => {
      const rawNum = String(f.id ?? '').padStart(3, '0');
      const raw = RAW_BY_NUM[rawNum];
      const d = pathGen(f) || '';
      const cent = pathGen.centroid(f);
      return {
        id: f.id,
        iso3: raw?.i,
        path: new Path2D(d),
        centroid: Number.isFinite(cent[0]) ? (cent as [number, number]) : [0, 0],
      };
    });

    const coordByIso: Record<string, [number, number]> = {};
    for (const raw of Object.values(RAW_BY_ID)) {
      const p = proj([raw.ll[1], raw.ll[0]]);
      if (p) coordByIso[raw.i] = p as [number, number];
    }

    return { features, spherePath, gridPath, coordByIso };
  }, []);

  // Build O(1) annexation owner map whenever countries change
  const ownerMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const c of Object.values(state.countries)) {
      map[c.id] = c.id;
      for (const lid of c.land) map[lid] = c.id;
    }
    return map;
  }, [state.countries]);

  const getBaseFit = () => {
    const el = containerRef.current;
    const w = el?.clientWidth || 1000;
    const h = el?.clientHeight || 600;
    const s = Math.min(w / BASE_W, h / BASE_H) * 0.98;
    return { w, h, s, ox: (w - BASE_W * s) / 2, oy: (h - BASE_H * s) / 2 };
  };

  const countryColor = (c: Country, me: Country | null): string => {
    if (me && c.id === me.id) return dark ? '#38bdf8' : '#0284c7';
    switch (mode) {
      case 'rel': {
        if (me) {
          if (me.war[c.id] !== undefined) return '#dc2626';
          if (me.ally.includes(c.id)) return dark ? '#22c55e' : '#16a34a';
          const r = getRel(me, c);
          if (r > 35) return dark ? '#34d399' : '#4ade80';
          if (r > 12) return dark ? '#3b6d8c' : '#93c5fd';
          if (r < -35) return dark ? '#b91c1c' : '#ef4444';
          if (r < -12) return dark ? '#7c3f3f' : '#fca5a5';
        }
        if (Object.keys(c.war).length > 0) return dark ? '#991b1b' : '#f87171';
        return dark ? '#2c4159' : '#cbd8e6';
      }
      case 'gdp':
        return lerpColor((Math.log10(Math.max(1e8, c.gdp)) - 9) / 4.5, [
          [0, dark ? '#1e293b' : '#dbeafe'],
          [0.5, dark ? '#0284c7' : '#38bdf8'],
          [1, dark ? '#34d399' : '#065f46'],
        ]);
      case 'growth':
        return lerpColor((c.growth + 4) / 12, [
          [0, '#dc2626'],
          [0.45, dark ? '#334155' : '#e2e8f0'],
          [1, '#10b981'],
        ]);
      case 'inf':
        return lerpColor(Math.log10(Math.max(1, c.inf)) / 1.7, [
          [0, '#10b981'],
          [0.5, '#f59e0b'],
          [1, '#dc2626'],
        ]);
      case 'res':
        return lerpColor(c.res.length / 10, [
          [0, dark ? '#1e293b' : '#e2e8f0'],
          [0.5, '#f59e0b'],
          [1, '#b45309'],
        ]);
      case 'pop':
        return lerpColor((Math.log10(Math.max(1e4, c.pop)) - 5) / 4.3, [
          [0, dark ? '#1e293b' : '#ede9fe'],
          [0.5, '#8b5cf6'],
          [1, '#5b21b6'],
        ]);
      case 'army':
        return lerpColor(Math.log10(calcPower(c) + 1) / 4.4, [
          [0, dark ? '#1e293b' : '#fee2e2'],
          [0.55, '#f97316'],
          [1, '#991b1b'],
        ]);
      case 'stab':
        return lerpColor(c.stab / 100, [
          [0, '#dc2626'],
          [0.5, '#f59e0b'],
          [1, '#10b981'],
        ]);
      case 'trade': {
        const ratio = c.tradeBalance / Math.max(1, c.gdp);
        return lerpColor((ratio + 0.08) / 0.16, [
          [0, '#e11d48'],
          [0.5, dark ? '#334155' : '#e2e8f0'],
          [1, '#0ea5e9'],
        ]);
      }
    }
  };

  const draw = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { w, h, s, ox, oy } = getBaseFit();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Ocean gradient backdrop
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    if (dark) {
      bg.addColorStop(0, '#071220');
      bg.addColorStop(1, '#0d2238');
    } else {
      bg.addColorStop(0, '#cde4f7');
      bg.addColorStop(1, '#b4d3ee');
    }
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const v = viewRef.current;
    ctx.save();
    ctx.translate(ox + v.x, oy + v.y);
    ctx.scale(s * v.k, s * v.k);

    // Globe sphere highlight
    const sphereGrad = ctx.createRadialGradient(BASE_W * 0.45, BASE_H * 0.35, 80, BASE_W * 0.5, BASE_H * 0.5, 560);
    if (dark) {
      sphereGrad.addColorStop(0, '#102a46');
      sphereGrad.addColorStop(1, '#071321');
    } else {
      sphereGrad.addColorStop(0, '#e3f1fc');
      sphereGrad.addColorStop(1, '#b9d6ef');
    }
    ctx.fillStyle = sphereGrad;
    ctx.fill(geo.spherePath);

    ctx.strokeStyle = dark ? 'rgba(148,197,255,0.08)' : 'rgba(20,62,102,0.09)';
    ctx.lineWidth = 0.6 / v.k;
    ctx.stroke(geo.gridPath);

    const me = state.meId ? state.countries[state.meId] || null : null;
    const selId = state.selId;
    const hovId = hoverRef.current;

    // Countries
    for (const f of geo.features) {
      const ownerId = f.iso3 ? ownerMap[f.iso3] : undefined;
      const c = ownerId ? state.countries[ownerId] : undefined;
      ctx.fillStyle = c ? countryColor(c, me) : dark ? '#1a2736' : '#dce4ec';
      ctx.fill(f.path);

      if (c && c.id === selId) {
        ctx.strokeStyle = dark ? '#fde047' : '#0f172a';
        ctx.lineWidth = 2.0 / (s * v.k);
        ctx.stroke(f.path);
      } else if (c && c.id === hovId) {
        ctx.strokeStyle = dark ? '#ffffff' : '#0284c7';
        ctx.lineWidth = 1.4 / (s * v.k);
        ctx.stroke(f.path);
      } else {
        ctx.strokeStyle = dark ? 'rgba(180,210,245,0.2)' : 'rgba(255,255,255,0.78)';
        ctx.lineWidth = 0.5 / (s * v.k);
        ctx.stroke(f.path);
      }
    }

    // Trade route arcs
    if (showRoutes) {
      const focus = (selId && state.countries[selId]) || me;
      if (focus) {
        const p1 = geo.coordByIso[focus.id];
        if (p1) {
          ctx.save();
          ctx.lineWidth = 1.35 / (s * v.k);
          ctx.setLineDash([4 / (s * v.k), 4 / (s * v.k)]);
          const partners = Array.from(
            new Set([
              ...focus.deals.map((d) => d.id),
              ...focus.trade.slice(0, 8),
            ])
          ).slice(0, 14);
          for (const pid of partners) {
            const p2 = geo.coordByIso[pid];
            if (!p2 || pid === focus.id) continue;
            const mx = (p1[0] + p2[0]) / 2;
            const my = (p1[1] + p2[1]) / 2 - Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) * 0.16;
            const deal = focus.deals.find((d) => d.id === pid);
            ctx.strokeStyle =
              deal?.routeStatus === 'blocked'
                ? 'rgba(239,68,68,0.65)'
                : dark
                  ? 'rgba(56,189,248,0.62)'
                  : 'rgba(2,132,199,0.58)';
            ctx.beginPath();
            ctx.moveTo(p1[0], p1[1]);
            ctx.quadraticCurveTo(mx, my, p2[0], p2[1]);
            ctx.stroke();
          }
          ctx.restore();
        }
      }
    }

    // War arcs
    ctx.save();
    ctx.lineWidth = 1.8 / (s * v.k);
    ctx.strokeStyle = '#ef4444';
    ctx.setLineDash([5 / (s * v.k), 3 / (s * v.k)]);
    const drawn = new Set<string>();
    for (const a of Object.values(state.countries)) {
      for (const bid of Object.keys(a.war)) {
        const key = a.id < bid ? `${a.id}-${bid}` : `${bid}-${a.id}`;
        if (drawn.has(key)) continue;
        drawn.add(key);
        const p1 = geo.coordByIso[a.id];
        const p2 = geo.coordByIso[bid];
        if (!p1 || !p2) continue;
        const mx = (p1[0] + p2[0]) / 2;
        const my = (p1[1] + p2[1]) / 2 - Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) * 0.22;
        ctx.beginPath();
        ctx.moveTo(p1[0], p1[1]);
        ctx.quadraticCurveTo(mx, my, p2[0], p2[1]);
        ctx.stroke();
      }
    }
    ctx.restore();

    // Subtle map labels when zoomed or enabled
    if (labels) {
      const fontSize = Math.max(5.5, 9.5 / Math.pow(v.k, 0.55));
      ctx.font = `600 ${fontSize}px "Plus Jakarta Sans", "Vazirmatn", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (const c of Object.values(state.countries)) {
        const show =
          c.id === selId ||
          c.id === state.meId ||
          (v.k >= 1.9 ? c.gdp > 1.5e11 : v.k >= 1.3 ? c.gdp > 6e11 : c.gdp > 2.2e12);
        if (!show) continue;
        const p = geo.coordByIso[c.id];
        if (!p) continue;
        const text = lang === 'fa' ? c.fa : c.n;
        ctx.fillStyle = dark ? 'rgba(7,18,32,0.7)' : 'rgba(255,255,255,0.78)';
        ctx.fillText(text, p[0], p[1] + 0.8);
        ctx.fillStyle = dark ? '#f1f5f9' : '#0f172a';
        ctx.fillText(text, p[0], p[1]);
      }
    }

    ctx.restore();
  };

  const scheduleDraw = () => {
    cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(draw);
  };

  useEffect(() => {
    scheduleDraw();
  }, [state, mode, dark, labels, showRoutes, lang, ownerMap]);

  useEffect(() => {
    const onResize = () => scheduleDraw();
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      cancelAnimationFrame(rafRef.current);
    };
  }, [state, mode, dark, labels, showRoutes, lang]);

  // Focus on specific country when requested
  useEffect(() => {
    if (!focusCountryId) return;
    const pt = geo.coordByIso[focusCountryId];
    if (!pt) return;
    const { w, h, s, ox, oy } = getBaseFit();
    const k = Math.max(2.2, viewRef.current.k);
    viewRef.current = {
      k,
      x: w * 0.42 - ox - pt[0] * s * k,
      y: h * 0.5 - oy - pt[1] * s * k,
    };
    scheduleDraw();
  }, [focusCountryId]);

  // External zoom button trigger
  useEffect(() => {
    if (!zoomTrigger) return;
    const { w, h } = getBaseFit();
    const v = viewRef.current;
    if (zoomTrigger.type === 'reset') {
      viewRef.current = { x: 0, y: 0, k: 1 };
    } else {
      const factor = zoomTrigger.type === 'in' ? 1.35 : 1 / 1.35;
      const nk = clamp(v.k * factor, 0.85, 8);
      const ratio = nk / v.k;
      const cx = w * 0.5;
      const cy = h * 0.5;
      viewRef.current = {
        k: nk,
        x: cx - (cx - v.x) * ratio,
        y: cy - (cy - v.y) * ratio,
      };
    }
    scheduleDraw();
  }, [zoomTrigger]);

  const hitTest = (clientX: number, clientY: number): string | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const px = clientX - rect.left;
    const py = clientY - rect.top;
    const { s, ox, oy } = getBaseFit();
    const v = viewRef.current;
    const gx = (px - ox - v.x) / (s * v.k);
    const gy = (py - oy - v.y) / (s * v.k);

    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    let found: string | null = null;
    for (const f of geo.features) {
      if (ctx.isPointInPath(f.path, gx, gy)) {
        const oid = f.iso3 ? ownerMap[f.iso3] : undefined;
        if (oid && state.countries[oid]) {
          found = oid;
          break;
        }
      }
    }
    ctx.restore();
    return found;
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    const v = viewRef.current;
    const factor = e.deltaY < 0 ? 1.18 : 1 / 1.18;
    const nk = clamp(v.k * factor, 0.85, 8);
    const ratio = nk / v.k;
    const { ox, oy } = getBaseFit();
    viewRef.current = {
      k: nk,
      x: px - ox - (px - ox - v.x) * ratio,
      y: py - oy - (py - oy - v.y) * ratio,
    };
    scheduleDraw();
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    dragRef.current = { active: true, moved: false, lx: e.clientX, ly: e.clientY };
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (dragRef.current.active) {
      const dx = e.clientX - dragRef.current.lx;
      const dy = e.clientY - dragRef.current.ly;
      if (Math.hypot(dx, dy) > 3) dragRef.current.moved = true;
      viewRef.current.x += dx;
      viewRef.current.y += dy;
      dragRef.current.lx = e.clientX;
      dragRef.current.ly = e.clientY;
      scheduleDraw();
      return;
    }
    const id = hitTest(e.clientX, e.clientY);
    if (id !== hoverRef.current) {
      hoverRef.current = id;
      scheduleDraw();
    }
    if (id) {
      setHoverInfo({ id, x: e.clientX, y: e.clientY });
    } else if (hoverInfo) {
      setHoverInfo(null);
    }
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    const moved = dragRef.current.moved;
    dragRef.current.active = false;
    if (!moved) {
      const id = hitTest(e.clientX, e.clientY);
      if (id) onSelectCountry(id);
    }
  };

  const hoverCountry = hoverInfo ? state.countries[hoverInfo.id] : null;
  const me = state.meId ? state.countries[state.meId] : null;

  return (
    <div ref={containerRef} className="relative h-full w-full overflow-hidden">
      <canvas
        ref={canvasRef}
        className="block h-full w-full cursor-grab touch-none active:cursor-grabbing"
        onWheel={handleWheel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={() => {
          dragRef.current.active = false;
          hoverRef.current = null;
          setHoverInfo(null);
          scheduleDraw();
        }}
      />
      {hoverCountry && hoverInfo && !dragRef.current.active && (
        <div
          className="liquid-glass-strong pointer-events-none fixed z-30 min-w-[180px] rounded-2xl px-3 py-2 text-xs shadow-lg"
          style={{
            left: Math.min(window.innerWidth - 205, hoverInfo.x + 14),
            top: Math.max(68, Math.min(window.innerHeight - 110, hoverInfo.y + 14)),
          }}
        >
          <div className="flex items-center gap-1.5 font-semibold">
            <span className="text-sm">{hoverCountry.f}</span>
            <span>{lang === 'fa' ? hoverCountry.fa : hoverCountry.n}</span>
          </div>
          <div className="mt-1 grid grid-cols-2 gap-x-3 gap-y-0.5 text-[11px] text-[var(--ink-muted)] tabular-nums">
            <span>{lang === 'fa' ? 'تولید ناخالص' : 'GDP'}</span>
            <span className="text-right font-mono-num text-[var(--ink)]">{fmtMoney(hoverCountry.gdp)}</span>
            <span>{lang === 'fa' ? 'رشد / تورم' : 'Growth / Inf'}</span>
            <span className="text-right font-mono-num text-[var(--ink)]">
              {hoverCountry.growth.toFixed(1)}% · {hoverCountry.inf.toFixed(1)}%
            </span>
            <span>{lang === 'fa' ? 'جمعیت' : 'Pop'}</span>
            <span className="text-right font-mono-num text-[var(--ink)]">{fmtPop(hoverCountry.pop)}</span>
            {me && hoverCountry.id !== me.id && (
              <>
                <span>{lang === 'fa' ? 'روابط' : 'Relations'}</span>
                <span className="text-right font-mono-num text-[var(--ink)]">{Math.round(getRel(me, hoverCountry))}</span>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
