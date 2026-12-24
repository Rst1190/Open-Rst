import React from 'react';

interface Series {
  label: string;
  color: string;
  values: number[];
  dashed?: boolean;
}

interface LineChartProps {
  labels: string[];
  series: Series[];
  height?: number;
  valueFmt?: (v: number) => string;
}

export const LineChart: React.FC<LineChartProps> = ({
  labels,
  series,
  height = 175,
  valueFmt = (v) => v.toFixed(1),
}) => {
  const allVals = series.flatMap((s) => s.values).filter((v) => Number.isFinite(v));
  if (allVals.length < 2) {
    return (
      <div className="flex h-36 items-center justify-center text-xs text-[var(--ink-subtle)]">
        Collecting data…
      </div>
    );
  }
  const minV = Math.min(...allVals);
  const maxV = Math.max(...allVals);
  const pad = Math.max(0.001, (maxV - minV) * 0.14);
  const lo = minV - pad;
  const hi = maxV + pad;
  const W = 420;
  const H = height;
  const pl = 44;
  const pr = 12;
  const pt = 14;
  const pb = 26;
  const iw = W - pl - pr;
  const ih = H - pt - pb;

  const xOf = (i: number, len: number) => (len <= 1 ? pl : pl + (i / (len - 1)) * iw);
  const yOf = (v: number) => pt + (1 - (v - lo) / (hi - lo)) * ih;

  const ticks = [lo, (lo + hi) / 2, hi];

  return (
    <div className="w-full">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full overflow-visible">
        <defs>
          {series.map((s, idx) => (
            <linearGradient key={s.label} id={`grad-${idx}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={s.color} stopOpacity="0.22" />
              <stop offset="100%" stopColor={s.color} stopOpacity="0.01" />
            </linearGradient>
          ))}
        </defs>
        {ticks.map((t, i) => (
          <g key={i}>
            <line
              x1={pl}
              x2={W - pr}
              y1={yOf(t)}
              y2={yOf(t)}
              stroke="var(--divider)"
              strokeWidth="1"
              strokeDasharray="3 3"
            />
            <text
              x={pl - 6}
              y={yOf(t) + 3}
              textAnchor="end"
              fontSize="9"
              fill="var(--ink-subtle)"
              className="font-mono-num"
            >
              {valueFmt(t)}
            </text>
          </g>
        ))}
        {series.map((s, idx) => {
          if (s.values.length < 2) return null;
          const d = s.values
            .map((v, i) => `${i === 0 ? 'M' : 'L'}${xOf(i, s.values.length).toFixed(1)},${yOf(v).toFixed(1)}`)
            .join(' ');
          const area = `${d} L${xOf(s.values.length - 1, s.values.length).toFixed(1)},${pt + ih} L${pl},${pt + ih} Z`;
          return (
            <g key={s.label}>
              {!s.dashed && idx === 0 && <path d={area} fill={`url(#grad-${idx})`} />}
              <path
                d={d}
                fill="none"
                stroke={s.color}
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray={s.dashed ? '5 4' : undefined}
              />
            </g>
          );
        })}
        {labels.length > 0 && (
          <>
            <text x={pl} y={H - 7} fontSize="9" fill="var(--ink-subtle)">
              {labels[0]}
            </text>
            <text x={W - pr} y={H - 7} textAnchor="end" fontSize="9" fill="var(--ink-subtle)">
              {labels[labels.length - 1]}
            </text>
          </>
        )}
      </svg>
      {series.length > 1 && (
        <div className="mt-1 flex flex-wrap items-center gap-3 text-[11px] text-[var(--ink-muted)]">
          {series.map((s) => (
            <span key={s.label} className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full" style={{ background: s.color }} />
              {s.label}
            </span>
          ))}
        </div>
      )}
    </div>
  );
};

interface BarCompareProps {
  items: { label: string; value: number; color: string; sub?: string }[];
  maxVal?: number;
  valueFmt?: (v: number) => string;
}

export const BarCompare: React.FC<BarCompareProps> = ({
  items,
  maxVal,
  valueFmt = (v) => v.toFixed(1),
}) => {
  const max = maxVal ?? Math.max(1, ...items.map((x) => Math.abs(x.value)));
  return (
    <div className="space-y-2">
      {items.map((it) => {
        const pct = Math.min(100, (Math.abs(it.value) / max) * 100);
        return (
          <div key={it.label} className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="truncate font-medium text-[var(--ink)]">{it.label}</span>
              <span className="font-mono-num text-[var(--ink-muted)]">{valueFmt(it.value)}</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--divider)]">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{ width: `${pct}%`, background: it.color }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
};
