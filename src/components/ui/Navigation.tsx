import { Fragment, useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Check, ChevronLeft, ChevronRight, MoreHorizontal, X, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/cn';
import { Spinner } from './Feedback';

/* ───────── Sekmeler ───────── */

export type TabItem<T extends string> = { value: T; label: string; icon?: LucideIcon; count?: number; disabled?: boolean };

/** Sekmeler: alt çizgili (line) ya da gri zeminli (pill). */
export function Tabs<T extends string>({ value, onChange, items, variant = 'line', className }: {
  value: T; onChange: (v: T) => void; items: TabItem<T>[]; variant?: 'line' | 'pill'; className?: string;
}) {
  return (
    <div role="tablist" className={cn('flex items-center gap-1 overflow-x-auto', variant === 'line' ? 'border-b border-separator' : 'w-fit rounded-md bg-fill-tertiary p-0.5', className)}>
      {items.map((t) => {
        const active = t.value === value;
        return (
          <button key={t.value} type="button" role="tab" aria-selected={active} disabled={t.disabled} onClick={() => onChange(t.value)}
            className={cn('relative inline-flex shrink-0 items-center gap-1.5 text-subheadline font-medium whitespace-nowrap transition-colors disabled:opacity-40',
              variant === 'line'
                ? cn('h-9 px-2.5', active ? 'text-label after:absolute after:inset-x-1 after:-bottom-px after:h-0.5 after:rounded-full after:bg-accent' : 'text-label-secondary hover:text-label')
                : cn('h-7 rounded-[5px] px-2.5', active ? 'bg-bg-grouped-secondary text-label shadow-sm ring-1 ring-separator dark:bg-bg-grouped-tertiary' : 'text-label-secondary hover:text-label'))}>
            {t.icon && <t.icon className="size-4" strokeWidth={1.5} />}
            {t.label}
            {t.count != null && <span className={cn('rounded-full px-1.5 text-caption2 tabular-nums', active ? 'bg-accent-tint text-accent' : 'bg-fill-tertiary text-label-tertiary')}>{t.count}</span>}
          </button>
        );
      })}
    </div>
  );
}

/* ───────── Kırıntı ───────── */

/** Kırıntı yolu; `max` aşılırsa ortası "…" ile kısalır. */
export function Breadcrumb({ items, max = 4 }: { items: { label: string; to?: string; icon?: LucideIcon }[]; max?: number }) {
  const shown = items.length > max ? [items[0]!, { label: '…' }, ...items.slice(-(max - 2))] : items;
  return (
    <nav aria-label="Konum">
      <ol className="flex flex-wrap items-center gap-1.5 text-subheadline">
        {shown.map((c, i) => {
          const last = i === shown.length - 1;
          return (
            <Fragment key={`${c.label}-${i}`}>
              {i > 0 && <ChevronRight className="size-3.5 text-label-quaternary" strokeWidth={1.5} />}
              <li className="inline-flex items-center gap-1.5">
                {'icon' in c && c.icon && <c.icon className="size-4 text-label-tertiary" strokeWidth={1.5} />}
                {c.label === '…' ? <MoreHorizontal className="size-4 text-label-tertiary" />
                  : 'to' in c && c.to && !last ? <Link to={c.to} className="text-label-secondary transition-colors hover:text-label">{c.label}</Link>
                  : <span className={last ? 'font-medium text-label' : 'text-label-secondary'} aria-current={last ? 'page' : undefined}>{c.label}</span>}
              </li>
            </Fragment>
          );
        })}
      </ol>
    </nav>
  );
}

/* ───────── Sayfalama ───────── */

function pageList(page: number, pages: number): (number | '…')[] {
  if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1);
  const set = new Set([1, pages, page - 1, page, page + 1].filter((p) => p >= 1 && p <= pages));
  const sorted = [...set].sort((a, b) => a - b);
  return sorted.flatMap((p, i) => (i > 0 && p - sorted[i - 1]! > 1 ? ['…' as const, p] : [p]));
}

/** Bağımsız sayfalama: önceki / numaralar / sonraki. Sayfalar 1'den başlar. */
export function Pagination({ page, pages, onChange }: { page: number; pages: number; onChange: (p: number) => void }) {
  const btn = 'inline-grid h-8 min-w-8 place-items-center rounded-md px-2 text-subheadline font-medium tabular-nums transition-colors disabled:pointer-events-none disabled:opacity-40';
  return (
    <nav aria-label="Sayfalama" className="flex items-center gap-1">
      <button type="button" disabled={page <= 1} onClick={() => onChange(page - 1)} className={cn(btn, 'gap-1 pr-2.5 pl-1.5 text-label-secondary hover:bg-fill-tertiary hover:text-label')}>
        <ChevronLeft className="size-4" strokeWidth={1.5} />Önceki
      </button>
      {pageList(page, pages).map((p, i) => p === '…'
        ? <span key={`e${i}`} className="grid h-8 w-8 place-items-center text-label-tertiary"><MoreHorizontal className="size-4" /></span>
        : <button key={p} type="button" aria-current={p === page ? 'page' : undefined} onClick={() => onChange(p)}
            className={cn(btn, p === page ? 'border border-border-strong bg-bg-grouped-secondary text-label shadow-sm' : 'text-label-secondary hover:bg-fill-tertiary hover:text-label')}>{p}</button>)}
      <button type="button" disabled={page >= pages} onClick={() => onChange(page + 1)} className={cn(btn, 'gap-1 pr-1.5 pl-2.5 text-label-secondary hover:bg-fill-tertiary hover:text-label')}>
        Sonraki<ChevronRight className="size-4" strokeWidth={1.5} />
      </button>
    </nav>
  );
}

/* ───────── Adımlar (stepper / adım yükleyici) ───────── */

export type StepState = 'done' | 'current' | 'loading' | 'error' | 'upcoming';
export type Step = { title: string; description?: string; state?: StepState };

function stateOf(s: Step, i: number, current: number): StepState {
  if (s.state) return s.state;
  return i < current ? 'done' : i === current ? 'current' : 'upcoming';
}

function StepDot({ state, n }: { state: StepState; n: number }) {
  return (
    <span className={cn('relative z-10 grid size-7 shrink-0 place-items-center rounded-full border text-footnote font-semibold tabular-nums transition-colors',
      state === 'done' && 'border-accent bg-accent text-on-accent',
      state === 'current' && 'border-accent bg-bg-grouped-secondary text-accent ring-3 ring-accent/15',
      state === 'loading' && 'border-accent bg-bg-grouped-secondary text-accent',
      state === 'error' && 'border-danger bg-danger text-white',
      state === 'upcoming' && 'border-border-strong bg-bg-grouped-secondary text-label-tertiary')}>
      {state === 'done' ? <Check className="size-3.5" strokeWidth={2.5} />
        : state === 'error' ? <X className="size-3.5" strokeWidth={2.5} />
        : state === 'loading' ? <Spinner size={14} />
        : n}
    </span>
  );
}

/**
 * Adım göstergesi: yatay ya da dikey. `current` dizinine göre durum hesaplanır;
 * her adıma `state` verilerek (ör. 'loading', 'error') geçersiz kılınabilir.
 */
export function Steps({ steps, current = 0, orientation = 'horizontal', className }: {
  steps: Step[]; current?: number; orientation?: 'horizontal' | 'vertical'; className?: string;
}) {
  if (orientation === 'vertical') {
    return (
      <ol className={cn('flex flex-col', className)}>
        {steps.map((s, i) => {
          const st = stateOf(s, i, current);
          return (
            <li key={s.title} className="relative flex gap-3 pb-6 last:pb-0">
              {i < steps.length - 1 && <span className={cn('absolute top-7 bottom-0 left-[13.5px] w-px', st === 'done' ? 'bg-accent' : 'bg-separator')} />}
              <StepDot state={st} n={i + 1} />
              <div className="min-w-0 pt-1">
                <p className={cn('text-subheadline font-medium', st === 'upcoming' && 'text-label-tertiary', st === 'error' && 'text-danger')}>{s.title}</p>
                {s.description && <p className="mt-0.5 text-footnote text-label-secondary">{s.description}</p>}
              </div>
            </li>
          );
        })}
      </ol>
    );
  }
  return (
    <ol className={cn('flex w-full items-start', className)}>
      {steps.map((s, i) => {
        const st = stateOf(s, i, current);
        return (
          <li key={s.title} className="relative flex flex-1 flex-col items-center gap-2 px-2 text-center last:flex-none sm:last:flex-1">
            {i < steps.length - 1 && (
              <span className="absolute top-3.5 left-[calc(50%+18px)] h-px w-[calc(100%-36px)] bg-separator">
                <span className={cn('block h-full bg-accent transition-[width] duration-500 ease-out', st === 'done' ? 'w-full' : 'w-0')} />
              </span>
            )}
            <StepDot state={st} n={i + 1} />
            <div className="max-sm:hidden">
              <p className={cn('text-footnote font-medium', st === 'upcoming' && 'text-label-tertiary', st === 'error' && 'text-danger')}>{s.title}</p>
              {s.description && <p className="text-caption2 text-label-tertiary">{s.description}</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/**
 * Adım yükleyici: uzun süren bir işi adım adım gösterir. Adımlar sırayla
 * "yükleniyor" → "tamam" olur; bitince `onDone` çağrılır. `running` false iken başa döner.
 */
export function StepLoader({ steps, running, interval = 1100, onDone }: { steps: string[]; running: boolean; interval?: number; onDone?: () => void }) {
  const [i, setI] = useState(-1);
  useEffect(() => {
    if (!running) { setI(-1); return; }
    setI(0);
  }, [running]);
  useEffect(() => {
    if (i < 0) return;
    if (i >= steps.length) { onDone?.(); return; }
    const t = setTimeout(() => setI((x) => x + 1), interval);
    return () => clearTimeout(t);
  }, [i, steps.length, interval, onDone]);

  const pct = i < 0 ? 0 : Math.min(100, Math.round((i / steps.length) * 100));
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-fill-tertiary">
          <div className="h-full rounded-full bg-accent transition-[width] duration-500 ease-out" style={{ width: `${pct}%` }} />
        </div>
        <span className="w-9 text-right text-footnote text-label-secondary tabular-nums">{pct}%</span>
      </div>
      <ul className="flex flex-col gap-2.5">
        {steps.map((s, k) => {
          const st: StepState = i < 0 ? 'upcoming' : k < i ? 'done' : k === i ? 'loading' : 'upcoming';
          return (
            <li key={s} className="flex items-center gap-2.5 text-subheadline">
              <span className={cn('grid size-5 shrink-0 place-items-center rounded-full border',
                st === 'done' ? 'border-success bg-success text-white' : st === 'loading' ? 'border-transparent text-accent' : 'border-border-strong')}>
                {st === 'done' ? <Check className="size-3" strokeWidth={3} /> : st === 'loading' ? <Spinner size={16} /> : null}
              </span>
              <span className={cn(st === 'upcoming' ? 'text-label-tertiary' : st === 'loading' ? 'font-medium text-label' : 'text-label-secondary')}>{s}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/* ───────── Zaman çizelgesi ───────── */

export type TimelineItem = { title: ReactNode; time?: string; body?: ReactNode; icon?: LucideIcon; tone?: 'accent' | 'success' | 'warning' | 'danger' | 'gray' };

/** Dikey zaman çizelgesi: solda nokta / ikon ve kılavuz çizgisi. */
export function Timeline({ items }: { items: TimelineItem[] }) {
  const tone = { accent: 'text-accent', success: 'text-success', warning: 'text-warning', danger: 'text-danger', gray: 'text-label-tertiary' };
  return (
    <ol className="flex flex-col">
      {items.map((it, i) => (
        <li key={i} className="relative flex gap-3 pb-5 last:pb-0">
          {i < items.length - 1 && <span className="absolute top-7 bottom-0 left-[13.5px] w-px bg-separator" />}
          <span className={cn('relative grid size-7 shrink-0 place-items-center rounded-full border border-separator bg-bg-grouped-secondary', tone[it.tone ?? 'gray'])}>
            {it.icon ? <it.icon className="size-3.5" strokeWidth={1.75} /> : <span className="size-1.5 rounded-full bg-current" />}
          </span>
          <div className="min-w-0 flex-1 pt-1">
            <div className="flex items-baseline justify-between gap-3">
              <p className="text-subheadline font-medium">{it.title}</p>
              {it.time && <span className="shrink-0 text-caption1 text-label-tertiary tabular-nums">{it.time}</span>}
            </div>
            {it.body && <div className="mt-1 text-footnote text-label-secondary">{it.body}</div>}
          </div>
        </li>
      ))}
    </ol>
  );
}
