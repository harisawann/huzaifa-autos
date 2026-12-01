import { formatPKR } from "@/lib/utils";

/** Simple SVG area chart of daily sales. Colours come from the palette tokens (chart line / fill / grid). */
export function SalesChart({ days }: { days: { label: string; total: number }[] }) {
  const W = 720, H = 240, L = 56, R = 16, T = 16, B = 28;
  const max = Math.max(...days.map((d) => d.total), 0);
  const niceMax = max <= 0 ? 1 : Math.ceil(max / 1000) * 1000 || max;
  const x = (i: number) => L + (i * (W - L - R)) / Math.max(days.length - 1, 1);
  const y = (v: number) => T + (H - T - B) * (1 - v / niceMax);
  const line = days.map((d, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(d.total).toFixed(1)}`).join(" ");
  const area = `${line} L${x(days.length - 1).toFixed(1)},${y(0)} L${x(0)},${y(0)} Z`;
  const total = days.reduce((s, d) => s + d.total, 0);
  const best = days.reduce((b, d) => (d.total > b.total ? d : b), days[0] ?? { label: "", total: 0 });
  const ticks = [0, 0.25, 0.5, 0.75, 1];
  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={`Sales over the last ${days.length} days. Total ${formatPKR(total)}.`}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={L} x2={W - R} y1={y(niceMax * t)} y2={y(niceMax * t)} stroke="var(--color-chart-grid)" strokeWidth="1" />
            <text x={L - 8} y={y(niceMax * t) + 4} textAnchor="end" fontSize="11" fill="var(--color-ink-2)">{niceMax * t >= 1000 ? `${Math.round((niceMax * t) / 1000)}k` : Math.round(niceMax * t)}</text>
          </g>
        ))}
        {total > 0 && <path d={area} fill="var(--color-chart-fill)" />}
        <path d={line} fill="none" stroke="var(--color-chart-line)" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
        {days.map((d, i) => d.total > 0 && <circle key={i} cx={x(i)} cy={y(d.total)} r="3" fill="var(--color-chart-line)"><title>{`${d.label}: ${formatPKR(d.total)}`}</title></circle>)}
        {days.map((d, i) => (i % 5 === 0 || i === days.length - 1) && <text key={`l${i}`} x={x(i)} y={H - 8} textAnchor="middle" fontSize="11" fill="var(--color-ink-2)">{d.label}</text>)}
      </svg>
      <figcaption className="mt-2 text-sm text-ink-2">
        Last {days.length} days (cancelled orders excluded): <strong className="text-ink">{formatPKR(total)}</strong>
        {best.total > 0 && <> · best day {best.label} ({formatPKR(best.total)})</>}
      </figcaption>
    </figure>
  );
}
