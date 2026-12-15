import { useEffect, useId, useRef, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { cn } from '@/lib/cn';
import { fieldShell, Label } from './Inputs';

const monthName = new Intl.DateTimeFormat('tr-TR', { month: 'long', year: 'numeric' });
const longDate = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
const shortDate = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'short', year: 'numeric' });
const weekDays = ['Pt', 'Sa', 'Ça', 'Pe', 'Cu', 'Ct', 'Pz'];

const sameDay = (a?: Date | null, b?: Date | null) => !!a && !!b && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
const startOf = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

export type DateRange = { from: Date | null; to: Date | null };

/**
 * Takvim: Pazartesi ile başlayan ay görünümü. `mode="single"` tek gün,
 * `mode="range"` başlangıç–bitiş aralığı seçer. `today` vurgulanır.
 */
export function Calendar({ mode = 'single', value, range, onChange, onRangeChange, today = new Date(), min, max }: {
  mode?: 'single' | 'range'; value?: Date | null; range?: DateRange; onChange?: (d: Date) => void; onRangeChange?: (r: DateRange) => void;
  today?: Date; min?: Date; max?: Date;
}) {
  const anchor = (mode === 'single' ? value : range?.from) ?? today;
  const [view, setView] = useState(new Date(anchor.getFullYear(), anchor.getMonth(), 1));
  const [hover, setHover] = useState<Date | null>(null);

  const first = new Date(view.getFullYear(), view.getMonth(), 1);
  const offset = (first.getDay() + 6) % 7;
  const days = Array.from({ length: 42 }, (_, i) => new Date(view.getFullYear(), view.getMonth(), i - offset + 1));

  const pick = (d: Date) => {
    if (mode === 'single') return onChange?.(d);
    const r = range ?? { from: null, to: null };
    if (!r.from || r.to) onRangeChange?.({ from: d, to: null });
    else onRangeChange?.(d < r.from ? { from: d, to: r.from } : { from: r.from, to: d });
  };

  const end = range?.to ?? (range?.from && hover ? hover : null);
  const lo = range?.from && end ? (end < range.from ? end : range.from) : null;
  const hi = range?.from && end ? (end < range.from ? range.from : end) : null;

  return (
    <div className="w-[252px] select-none">
      <div className="mb-2 flex items-center justify-between">
        <button type="button" aria-label="Önceki ay" onClick={() => setView(new Date(view.getFullYear(), view.getMonth() - 1, 1))} className="grid size-7 place-items-center rounded-md border border-separator text-label-secondary hover:bg-fill-tertiary"><ChevronLeft className="size-4" strokeWidth={1.5} /></button>
        <span className="text-subheadline font-medium capitalize">{monthName.format(view)}</span>
        <button type="button" aria-label="Sonraki ay" onClick={() => setView(new Date(view.getFullYear(), view.getMonth() + 1, 1))} className="grid size-7 place-items-center rounded-md border border-separator text-label-secondary hover:bg-fill-tertiary"><ChevronRight className="size-4" strokeWidth={1.5} /></button>
      </div>
      <div className="grid grid-cols-7 text-center">
        {weekDays.map((w) => <span key={w} className="py-1.5 text-caption2 font-medium text-label-tertiary">{w}</span>)}
        {days.map((d) => {
          const out = d.getMonth() !== view.getMonth();
          const disabled = (min && d < startOf(min)) || (max && d > startOf(max));
          const selected = mode === 'single' ? sameDay(d, value) : sameDay(d, lo) || sameDay(d, hi) || sameDay(d, range?.from);
          const inRange = mode === 'range' && lo && hi && d > lo && d < hi;
          return (
            <div key={d.toISOString()} className={cn('py-px', inRange && 'bg-accent-tint', sameDay(d, lo) && hi && !sameDay(lo, hi) && 'rounded-l-md bg-accent-tint', sameDay(d, hi) && lo && !sameDay(lo, hi) && 'rounded-r-md bg-accent-tint')}>
              <button type="button" disabled={!!disabled} onClick={() => pick(d)} onMouseEnter={() => setHover(d)}
                aria-label={longDate.format(d)} aria-pressed={selected}
                className={cn('mx-auto grid size-8 place-items-center rounded-md text-subheadline tabular-nums transition-colors disabled:pointer-events-none disabled:opacity-30',
                  selected ? 'bg-accent font-medium text-on-accent' : inRange ? 'text-accent' : out ? 'text-label-quaternary hover:bg-fill-tertiary' : 'hover:bg-fill-tertiary',
                  !selected && sameDay(d, today) && 'font-semibold text-accent ring-1 ring-accent/40 ring-inset')}>
                {d.getDate()}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** Tarih seçici: çerçeveli alana tıklayınca takvim açılır. `range` ile aralık seçer. */
export function DatePicker({ label, value, onChange, range, onRangeChange, placeholder = 'Tarih seçin', today }: {
  label?: string; value?: Date | null; onChange?: (d: Date | null) => void; range?: DateRange; onRangeChange?: (r: DateRange) => void; placeholder?: string; today?: Date;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const isRange = !!onRangeChange;
  useEffect(() => {
    if (!open) return;
    const on = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const key = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', on);
    document.addEventListener('keydown', key);
    return () => { document.removeEventListener('mousedown', on); document.removeEventListener('keydown', key); };
  }, [open]);

  const text = isRange
    ? range?.from ? `${shortDate.format(range.from)} – ${range.to ? shortDate.format(range.to) : '…'}` : ''
    : value ? longDate.format(value) : '';
  const clear = () => (isRange ? onRangeChange?.({ from: null, to: null }) : onChange?.(null));

  return (
    <div className="flex flex-col gap-1.5">
      {label && <Label htmlFor={id}>{label}</Label>}
      <div ref={ref} className="relative">
        <div className={cn(fieldShell, 'h-9 gap-2 pr-1 pl-2.5', open && 'border-accent ring-3 ring-accent/15')}>
          <CalendarDays className="size-4 shrink-0 text-label-tertiary" strokeWidth={1.5} />
          <button id={id} type="button" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen((o) => !o)}
            className={cn('h-full min-w-0 flex-1 truncate text-left text-subheadline', !text && 'text-label-tertiary')}>{text || placeholder}</button>
          {text && <button type="button" aria-label="Temizle" onClick={clear} className="grid size-7 place-items-center rounded-xs text-label-tertiary hover:bg-fill-tertiary hover:text-label"><X className="size-3.5" strokeWidth={1.75} /></button>}
        </div>
        {open && (
          <div className="glass absolute top-full left-0 z-50 mt-1.5 animate-pop-in rounded-lg p-3">
            <Calendar mode={isRange ? 'range' : 'single'} value={value} range={range} today={today}
              onChange={(d) => { onChange?.(d); setOpen(false); }}
              onRangeChange={(r) => { onRangeChange?.(r); if (r.from && r.to) setOpen(false); }} />
          </div>
        )}
      </div>
    </div>
  );
}
