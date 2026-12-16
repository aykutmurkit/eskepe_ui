import { useId, useMemo, useState, type ReactNode } from 'react';
import { ArrowDownRight, ArrowUpRight, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/cn';
import type { Tone } from './Feedback';

/* Seri renkleri: tek marka rengi ve onun açılan tonları + nötr gri. Renk cümbüşü yok. */
export const seriesColors = [
  'var(--accent)',
  'color-mix(in srgb, var(--accent) 55%, var(--bg-grouped-secondary))',
  'var(--label-tertiary)',
  'color-mix(in srgb, var(--accent) 30%, var(--bg-grouped-secondary))',
  'var(--label-quaternary)',
  'color-mix(in srgb, var(--accent) 80%, var(--label))',
];

function niceMax(v: number) {
  if (v <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(v));
  const n = v / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p;
}

function smoothPath(pts: [number, number][]) {
  if (pts.length < 2) return '';
  let d = `M${pts[0]![0]},${pts[0]![1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i - 1] ?? pts[i]!;
    const [x1, y1] = pts[i]!;
    const [x2, y2] = pts[i + 1]!;
    const [x3, y3] = pts[i + 2] ?? pts[i + 1]!;
    const t = 0.18;
    d += ` C${x1 + (x2 - x0) * t},${y1 + (y2 - y0) * t} ${x2 - (x3 - x1) * t},${y2 - (y3 - y1) * t} ${x2},${y2}`;
  }
  return d;
}

/** Küçük eğilim çizgisi (istatistik kartında). */
export function Sparkline({ data, color = 'var(--accent)', height = 36 }: { data: number[]; color?: string; height?: number }) {
  const id = useId();
  const w = 120;
  const max = Math.max(...data), min = Math.min(...data);
  const pts = data.map((v, i) => [(i / (data.length - 1)) * w, height - 2 - ((v - min) / (max - min || 1)) * (height - 4)] as [number, number]);
  const line = smoothPath(pts);
  return (
    <svg viewBox={`0 0 ${w} ${height}`} preserveAspectRatio="none" className="w-full" style={{ height }} aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor={color} stopOpacity="0.12" />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${line} L${w},${height} L0,${height} Z`} fill={`url(#${id})`} />
      <path d={line} fill="none" stroke={color} strokeWidth="1.5" vectorEffect="non-scaling-stroke" strokeLinecap="round" />
    </svg>
  );
}

/** İstatistik kartı: etiket + çıplak gri ikon, büyük değer, değişim, ince sparkline. */
export function StatTile({ icon: I, label, value, delta, trend, footnote }: { icon: LucideIcon; tone?: Tone; label: string; value: ReactNode; delta?: number; trend?: number[]; footnote?: string }) {
  const up = (delta ?? 0) >= 0;
  return (
    <div className="flex flex-col gap-2 rounded-lg border border-separator bg-bg-grouped-secondary p-4 shadow-sm">
      <div className="flex items-center gap-2">
        <span className="flex-1 truncate text-subheadline font-medium text-label-secondary">{label}</span>
        <I className="size-4 shrink-0 text-label-tertiary" strokeWidth={1.5} />
      </div>
      <div className="flex items-end gap-4">
        <div className="min-w-0 flex-1">
          <p className="text-[26px] leading-8 font-semibold tracking-[-0.5px] tabular-nums">{value}</p>
          <p className="mt-1 flex items-center gap-1.5 text-footnote text-label-tertiary">
            {delta != null && (
              <span className={cn('inline-flex items-center gap-0.5 font-medium tabular-nums', up ? 'text-success' : 'text-danger')}>
                {up ? <ArrowUpRight className="size-3.5" strokeWidth={2} /> : <ArrowDownRight className="size-3.5" strokeWidth={2} />}
                {Math.abs(delta).toLocaleString('tr-TR', { maximumFractionDigits: 1 })}%
              </span>
            )}
            {footnote && <span className="truncate">{footnote}</span>}
          </p>
        </div>
        {trend && <div className="w-20 shrink-0"><Sparkline data={trend} height={32} /></div>}
      </div>
    </div>
  );
}

type Series = { name: string; data: number[]; color?: string };

/** Çizgi / alan grafik: yatay kılavuzlar, imleçle değer balonu. */
export function LineChart({ labels, series, height = 240, format = (v: number) => v.toLocaleString('tr-TR'), area = true }: { labels: string[]; series: Series[]; height?: number; format?: (v: number) => string; area?: boolean }) {
  const gid = useId();
  const [hover, setHover] = useState<number | null>(null);
  // Çizim alanı yatayda esner (preserveAspectRatio="none"); yazılar esnemesin diye SVG dışında, HTML olarak durur.
  const XL = 22; // alt etiket şeridi (px)
  const W = 640, H = height - XL, pl = 6, pr = 6, pt = 10, pb = 2;
  const max = niceMax(Math.max(...series.flatMap((s) => s.data)));
  const x = (i: number) => pl + (i / (labels.length - 1)) * (W - pl - pr);
  const y = (v: number) => pt + (1 - v / max) * (H - pt - pb);
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => t * max);
  const step = Math.ceil(labels.length / 8);
  const pct = (i: number) => `${(x(i) / W) * 100}%`;

  return (
    <div className="flex">
      {/* Sol: değer ekseni */}
      <div aria-hidden className="relative w-11 shrink-0" style={{ height: H }}>
        {ticks.map((t) => (
          <span key={t} className="absolute right-2 -translate-y-1/2 text-caption2 text-label-tertiary tabular-nums" style={{ top: y(t) }}>{compactNum(t)}</span>
        ))}
      </div>

      <div className="relative min-w-0 flex-1">
        <svg viewBox={`0 0 ${W} ${H}`} className="block w-full" style={{ height: H }} preserveAspectRatio="none"
          onMouseLeave={() => setHover(null)}
          onMouseMove={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            const px = ((e.clientX - r.left) / r.width) * W;
            setHover(Math.max(0, Math.min(labels.length - 1, Math.round(((px - pl) / (W - pl - pr)) * (labels.length - 1)))));
          }}>
          <defs>
            {series.map((s, i) => (
              <linearGradient key={i} id={`${gid}-${i}`} x1="0" x2="0" y1="0" y2="1">
                <stop offset="0" stopColor={s.color ?? seriesColors[i]} stopOpacity="0.1" />
                <stop offset="1" stopColor={s.color ?? seriesColors[i]} stopOpacity="0" />
              </linearGradient>
            ))}
          </defs>
          {ticks.map((t) => (
            <line key={t} x1={0} x2={W} y1={y(t)} y2={y(t)} stroke="var(--separator)" strokeOpacity={t === 0 ? 1 : 0.6} strokeWidth="1" vectorEffect="non-scaling-stroke" />
          ))}
          {series.map((s, si) => {
            const pts = s.data.map((v, i) => [x(i), y(v)] as [number, number]);
            const d = smoothPath(pts);
            const c = s.color ?? seriesColors[si];
            return (
              <g key={s.name}>
                {area && si === 0 && <path d={`${d} L${x(s.data.length - 1)},${y(0)} L${x(0)},${y(0)} Z`} fill={`url(#${gid}-${si})`} />}
                <path d={d} fill="none" stroke={c} strokeWidth={si === 0 ? 2 : 1.5} strokeLinecap="round" vectorEffect="non-scaling-stroke" strokeDasharray={si > 0 ? '4 4' : undefined} />
              </g>
            );
          })}
          {hover != null && <line x1={x(hover)} x2={x(hover)} y1={pt} y2={H - pb} stroke="var(--label-quaternary)" strokeWidth="1" vectorEffect="non-scaling-stroke" />}
        </svg>

        {/* Alt: ay etiketleri */}
        <div aria-hidden className="relative" style={{ height: XL }}>
          {labels.map((l, i) => i % step === 0 && (
            <span key={i} className={cn('absolute top-1.5 text-caption2 whitespace-nowrap text-label-tertiary', i === 0 ? '' : i === labels.length - 1 ? '-translate-x-full' : '-translate-x-1/2')}
              style={{ left: pct(i) }}>{l}</span>
          ))}
        </div>

        {hover != null && series.map((s, si) => (
          <span key={s.name} className="pointer-events-none absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-bg-grouped-secondary"
            style={{ left: pct(hover), top: y(s.data[hover]!), background: s.color ?? seriesColors[si] }} />
        ))}
        {hover != null && (
          <div className="glass pointer-events-none absolute top-0 z-10 min-w-36 -translate-x-1/2 rounded-md px-3 py-2"
            style={{ left: `clamp(80px, ${pct(hover)}, calc(100% - 80px))` }}>
            <p className="text-caption1 text-label-secondary">{labels[hover]}</p>
            {series.map((s, si) => (
              <p key={s.name} className="flex items-center gap-2 text-footnote">
                <span className="size-2 rounded-full" style={{ background: s.color ?? seriesColors[si] }} />
                <span className="flex-1 text-label-secondary">{s.name}</span>
                <span className="font-semibold tabular-nums">{format(s.data[hover]!)}</span>
              </p>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function compactNum(v: number) {
  return new Intl.NumberFormat('tr-TR', { notation: 'compact', maximumFractionDigits: 1 }).format(v);
}

/** Sütun grafik (tek ya da yığılmış seri). */
export function BarChart({ labels, series, height = 220, stacked = false }: { labels: string[]; series: Series[]; height?: number; stacked?: boolean }) {
  const [hover, setHover] = useState<number | null>(null);
  const totals = labels.map((_, i) => stacked ? series.reduce((a, s) => a + s.data[i]!, 0) : Math.max(...series.map((s) => s.data[i]!)));
  const max = niceMax(Math.max(...totals));
  return (
    <div className="flex flex-col gap-2">
      <div className="relative flex items-end gap-[3%]" style={{ height }}>
        {[0.25, 0.5, 0.75].map((t) => <div key={t} className="pointer-events-none absolute inset-x-0 border-t border-separator/60" style={{ bottom: `${t * 100}%` }} />)}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 border-t border-separator" />
        {labels.map((l, i) => (
          <div key={i} className="group relative flex h-full flex-1 items-end justify-center gap-[2px]" onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
            {stacked ? (
              <div className="flex w-full max-w-10 flex-col-reverse overflow-hidden rounded-t-[3px] transition-opacity" style={{ height: `${(totals[i]! / max) * 100}%`, opacity: hover == null || hover === i ? 1 : 0.5 }}>
                {series.map((s, si) => <div key={s.name} style={{ height: `${(s.data[i]! / totals[i]!) * 100}%`, background: s.color ?? seriesColors[si] }} />)}
              </div>
            ) : series.map((s, si) => (
              <div key={s.name} className="w-full max-w-7 rounded-t-[3px] transition-[height,opacity] duration-500 ease-out"
                style={{ height: `${(s.data[i]! / max) * 100}%`, background: s.color ?? seriesColors[si], opacity: hover == null || hover === i ? 1 : 0.5 }} />
            ))}
            {hover === i && (
              <div className="glass pointer-events-none absolute bottom-full z-10 mb-2 min-w-32 rounded-md px-3 py-2 whitespace-nowrap">
                <p className="text-caption1 text-label-secondary">{l}</p>
                {series.map((s, si) => (
                  <p key={s.name} className="flex items-center gap-2 text-footnote">
                    <span className="size-2 rounded-full" style={{ background: s.color ?? seriesColors[si] }} />
                    <span className="flex-1 text-label-secondary">{s.name}</span>
                    <span className="font-semibold tabular-nums">{s.data[i]!.toLocaleString('tr-TR')}</span>
                  </p>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
      <div className="flex gap-[3%]">
        {labels.map((l, i) => <span key={i} className="flex-1 text-center text-caption2 text-label-tertiary">{l}</span>)}
      </div>
    </div>
  );
}

/** Halka grafik: ortada toplam, yanında açıklama. */
export function DonutChart({ data, size = 168, center, label }: { data: { name: string; value: number; color?: string }[]; size?: number; center?: ReactNode; label?: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const total = data.reduce((a, d) => a + d.value, 0);
  const stroke = 18, r = (size - stroke) / 2, c = 2 * Math.PI * r, gap = 2;
  const arcs = useMemo(() => {
    let acc = 0;
    return data.map((d, i) => {
      const len = (d.value / total) * c;
      const a = { offset: acc, len: Math.max(0, len - gap), color: d.color ?? seriesColors[i] };
      acc += len;
      return a;
    });
  }, [data, total, c]);
  const shown = hover != null ? data[hover]! : null;
  return (
    <div className="flex flex-wrap items-center gap-6">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          {arcs.map((a, i) => (
            <circle key={i} cx={size / 2} cy={size / 2} r={r} fill="none" stroke={a.color} strokeWidth={hover === i ? stroke + 3 : stroke}
              strokeDasharray={`${a.len} ${c - a.len}`} strokeDashoffset={-a.offset} className="cursor-pointer transition-[stroke-width] duration-200"
              onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} />
          ))}
        </svg>
        <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
          <div>
            <p className="text-title2 font-semibold tabular-nums">{shown ? `${Math.round((shown.value / total) * 100)}%` : center ?? total.toLocaleString('tr-TR')}</p>
            <p className="text-caption1 text-label-secondary">{shown ? shown.name : label}</p>
          </div>
        </div>
      </div>
      <ul className="flex min-w-40 flex-1 flex-col gap-2">
        {data.map((d, i) => (
          <li key={d.name} className={cn('flex items-center gap-2.5 text-subheadline transition-opacity', hover != null && hover !== i && 'opacity-50')}
            onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
            <span className="size-2 rounded-xs" style={{ background: d.color ?? seriesColors[i] }} />
            <span className="flex-1 text-label-secondary">{d.name}</span>
            <span className="font-medium tabular-nums">{d.value.toLocaleString('tr-TR')}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Legend({ items }: { items: { name: string; color?: string; dashed?: boolean }[] }) {
  return (
    <div className="flex flex-wrap gap-4">
      {items.map((it, i) => (
        <span key={it.name} className="inline-flex items-center gap-2 text-footnote text-label-secondary">
          <span className="h-0.5 w-4 rounded" style={{ background: it.dashed ? `repeating-linear-gradient(90deg, ${it.color ?? seriesColors[i]} 0 4px, transparent 4px 7px)` : it.color ?? seriesColors[i] }} />
          {it.name}
        </span>
      ))}
    </div>
  );
}
