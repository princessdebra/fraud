"use client";

import { cn } from "@/lib/cn";
import { riskTier, riskLabel, type RiskTier } from "@/lib/risk";

/* ---------------- Donut score gauge ---------------- */
export function Donut({
  value,
  max = 1,
  size = 148,
  stroke = 14,
  center,
  sub,
}: {
  value: number;
  max?: number;
  size?: number;
  stroke?: number;
  center: React.ReactNode;
  sub?: React.ReactNode;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.min(Math.max(value / (max || 1), 0), 1);
  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#EEF0F3" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="#C4171B"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct)}
        />
      </svg>
      <div className="absolute inset-0 grid place-content-center text-center">
        <div className="text-3xl font-bold tabular-nums text-ink">{center}</div>
        {sub && <div className="mt-0.5 text-xs text-ink-muted">{sub}</div>}
      </div>
    </div>
  );
}

/* ---------------- Trend / distribution line chart (flat, no gradient) ---------------- */
type Series = { name: string; color: string; data: number[] };

export function TrendChart({
  series,
  labels,
  height = 200,
}: {
  series: Series[];
  labels: string[];
  height?: number;
}) {
  const width = 640;
  const pad = { l: 30, r: 12, t: 12, b: 22 };
  const w = width - pad.l - pad.r;
  const h = height - pad.t - pad.b;
  const max = Math.max(1, ...series.flatMap((s) => s.data));
  const n = Math.max(1, (series[0]?.data.length ?? 1) - 1);
  const x = (i: number) => pad.l + (i / n) * w;
  const y = (v: number) => pad.t + h - (v / max) * h;
  const line = (d: number[]) => d.map((v, i) => `${i ? "L" : "M"}${x(i)},${y(v)}`).join(" ");
  const area = (d: number[]) => `${line(d)} L${x(d.length - 1)},${pad.t + h} L${x(0)},${pad.t + h} Z`;

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full" role="img" aria-label="Risk score distribution">
      {[0, 0.5, 1].map((g) => (
        <line key={g} x1={pad.l} x2={width - pad.r} y1={pad.t + h * g} y2={pad.t + h * g} stroke="#EEF0F3" strokeWidth={1} />
      ))}
      {series.map((s, si) => (
        <g key={s.name}>
          {si === 0 && <path d={area(s.data)} fill={s.color} fillOpacity={0.08} />}
          <path d={line(s.data)} fill="none" stroke={s.color} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
        </g>
      ))}
      {labels.map((lb, i) =>
        lb ? (
          <text key={i} x={x(i)} y={height - 6} textAnchor="middle" className="fill-ink-muted" style={{ fontSize: 10 }}>
            {lb}
          </text>
        ) : null
      )}
    </svg>
  );
}

export function Legend({ items }: { items: { name: string; color: string }[] }) {
  return (
    <div className="flex flex-wrap items-center gap-4">
      {items.map((it) => (
        <span key={it.name} className="flex items-center gap-2 text-xs text-ink-soft">
          <span className="h-2 w-2 rounded-full" style={{ background: it.color }} aria-hidden />
          {it.name}
        </span>
      ))}
    </div>
  );
}

/* ---------------- Severity dot for alert rows ---------------- */
const severityColor: Record<RiskTier, string> = {
  low: "text-risk-low",
  medium: "text-risk-medium",
  high: "text-risk-high",
  critical: "text-risk-critical",
};

export function Severity({ score, threshold }: { score: number; threshold?: number }) {
  const tier = riskTier(score, threshold);
  return (
    <span className={cn("inline-flex items-center", severityColor[tier])} title={`${riskLabel[tier]} severity`}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
        <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.6" />
        <path d="M12 7v6M12 16h.01" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
      <span className="sr-only">{riskLabel[tier]}</span>
    </span>
  );
}

/* ---------------- Status pill ---------------- */
const statusTone: Record<string, string> = {
  Monitoring: "text-risk-high",
  Investigating: "text-risk-low",
  "Pending Review": "text-ink-muted",
  Resolved: "text-ink-soft",
};

export function StatusPill({ label }: { label: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-xs font-medium", statusTone[label] ?? "text-ink-soft")}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden />
      {label}
    </span>
  );
}
