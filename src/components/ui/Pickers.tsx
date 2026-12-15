import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { CalendarClock, ChevronDown, ChevronRight, Clock, File, Folder, FolderOpen, X, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/cn';
import { fieldShell, Label } from './Inputs';
import { Calendar } from './Calendar';
import { Checkbox } from './Form';

/* ───────── Ortak: dışarı tıklayınca / Esc ile kapat ───────── */

function useOutside(open: boolean, close: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const down = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) close(); };
    const key = (e: KeyboardEvent) => e.key === 'Escape' && close();
    document.addEventListener('mousedown', down);
    document.addEventListener('keydown', key);
    return () => { document.removeEventListener('mousedown', down); document.removeEventListener('keydown', key); };
  }, [open, close]);
  return ref;
}

const pad = (n: number) => String(n).padStart(2, '0');
/** "14:30" → { h: 14, m: 30 }; geçersizse null. */
export function parseTime(t: string): { h: number; m: number } | null {
  const m = /^(\d{1,2}):?(\d{2})$/.exec(t.trim());
  if (!m) return null;
  const h = Number(m[1]), mm = Number(m[2]);
  return h < 24 && mm < 60 ? { h, m: mm } : null;
}

/* ───────── Saat sütunları (açılır kutunun içi) ───────── */

function TimeColumns({ value, onChange, step, min, max }: { value: string; onChange: (v: string) => void; step: number; min?: string; max?: string }) {
  const cur = parseTime(value);
  const lo = min ? parseTime(min) : null, hi = max ? parseTime(max) : null;
  const toMin = (h: number, m: number) => h * 60 + m;
  const allowed = (h: number, m: number) => (!lo || toMin(h, m) >= toMin(lo.h, lo.m)) && (!hi || toMin(h, m) <= toMin(hi.h, hi.m));
  const hRef = useRef<HTMLDivElement>(null), mRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // Seçili değere, yoksa ilk seçilebilir saate kaydır (yalnızca kutunun içinde).
    for (const col of [hRef.current, mRef.current]) {
      const el = col?.querySelector<HTMLElement>('[aria-selected=true]') ?? col?.querySelector<HTMLElement>('button:not(:disabled)');
      if (col && el) col.scrollTop = el.offsetTop - col.clientHeight / 2 + el.offsetHeight / 2;
    }
  }, []);
  const mins = Array.from({ length: Math.ceil(60 / step) }, (_, i) => i * step);
  const cell = (on: boolean) => cn('h-8 w-full shrink-0 rounded-md text-subheadline tabular-nums transition-colors disabled:pointer-events-none disabled:opacity-25',
    on ? 'bg-accent font-medium text-on-accent' : 'hover:bg-fill-tertiary');
  return (
    <div className="flex gap-1">
      <div ref={hRef} role="listbox" aria-label="Saat" className="relative flex h-56 w-14 flex-col gap-0.5 overflow-y-auto pr-1">
        {Array.from({ length: 24 }, (_, h) => {
          const dis = !mins.some((m) => allowed(h, m));
          return <button key={h} type="button" role="option" aria-selected={cur?.h === h} disabled={dis} className={cell(cur?.h === h)}
            onClick={() => { const m = cur && allowed(h, cur.m) ? cur.m : mins.find((x) => allowed(h, x)) ?? 0; onChange(`${pad(h)}:${pad(m)}`); }}>{pad(h)}</button>;
        })}
      </div>
      <div className="w-px bg-separator" />
      <div ref={mRef} role="listbox" aria-label="Dakika" className="relative flex h-56 w-14 flex-col gap-0.5 overflow-y-auto pl-1">
        {mins.map((m) => {
          const h = cur?.h ?? 9;
          const dis = !allowed(h, m);
          return <button key={m} type="button" role="option" aria-selected={cur?.m === m} disabled={dis} className={cell(cur?.m === m)}
            onClick={() => onChange(`${pad(h)}:${pad(m)}`)}>{pad(m)}</button>;
        })}
      </div>
    </div>
  );
}

/* ───────── Saat seçici ───────── */

/**
 * Saat seçici (24 saat): alana yazılabilir ("1430" → "14:30") ya da açılan kutudaki
 * saat / dakika sütunlarından seçilir. `step` dakika aralığı, `min` / `max` sınırlar.
 */
export function TimePicker({ label, value, onChange, step = 5, min, max, placeholder = 'SS:DD', hint }: {
  label?: string; value: string; onChange: (v: string) => void; step?: number; min?: string; max?: string; placeholder?: string; hint?: string;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(value);
  const ref = useOutside(open, () => setOpen(false));
  useEffect(() => setDraft(value), [value]);
  const commit = () => {
    const t = parseTime(draft);
    if (t) onChange(`${pad(t.h)}:${pad(t.m)}`); else setDraft(value);
  };
  const invalid = draft !== '' && !parseTime(draft);
  const now = () => { const d = new Date(); const m = Math.round(d.getMinutes() / step) * step; onChange(`${pad((d.getHours() + (m >= 60 ? 1 : 0)) % 24)}:${pad(m % 60)}`); setOpen(false); };

  return (
    <div className="flex flex-col gap-1.5">
      {label && <Label htmlFor={id}>{label}</Label>}
      <div ref={ref} className="relative w-fit">
        <div className={cn(fieldShell, 'h-9 w-36 gap-2 pr-1 pl-2.5', (open) && 'border-accent ring-3 ring-accent/15', invalid && 'border-danger')}>
          <Clock className="size-4 shrink-0 text-label-tertiary" strokeWidth={1.5} />
          <input id={id} value={draft} placeholder={placeholder} inputMode="numeric" maxLength={5}
            onChange={(e) => setDraft(e.target.value.replace(/[^\d:]/g, ''))} onBlur={commit} onFocus={() => setOpen(true)}
            onKeyDown={(e) => { if (e.key === 'Enter') { commit(); setOpen(false); } }}
            className="h-full min-w-0 flex-1 bg-transparent font-mono text-subheadline tabular-nums outline-none placeholder:text-label-tertiary" />
          {value && <button type="button" aria-label="Temizle" onClick={() => { onChange(''); setDraft(''); }} className="grid size-7 place-items-center rounded-xs text-label-tertiary hover:bg-fill-tertiary hover:text-label"><X className="size-3.5" strokeWidth={1.75} /></button>}
        </div>
        {open && (
          <div className="glass absolute top-full left-0 z-50 mt-1.5 animate-pop-in rounded-lg p-2">
            <TimeColumns value={value} onChange={(v) => { onChange(v); }} step={step} min={min} max={max} />
            <div className="mt-2 flex justify-between border-t border-separator pt-2">
              <button type="button" onClick={now} className="h-7 rounded-md px-2 text-footnote font-medium text-accent hover:bg-accent-tint">Şimdi</button>
              <button type="button" onClick={() => setOpen(false)} className="h-7 rounded-md bg-primary px-2.5 text-footnote font-medium text-on-primary">Tamam</button>
            </div>
          </div>
        )}
      </div>
      {(invalid || hint) && <p className={cn('text-footnote', invalid ? 'text-danger' : 'text-label-tertiary')}>{invalid ? 'Saati SS:DD biçiminde girin' : hint}</p>}
    </div>
  );
}

/* ───────── Tarih + saat ───────── */

const dtFmt = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });

/** Tarih ve saat seçici: solda takvim, sağda saat sütunları. Değer tek bir Date. */
export function DateTimePicker({ label, value, onChange, today, step = 15, placeholder = 'Tarih ve saat seçin' }: {
  label?: string; value: Date | null; onChange: (d: Date | null) => void; today?: Date; step?: number; placeholder?: string;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const ref = useOutside(open, () => setOpen(false));
  const time = value ? `${pad(value.getHours())}:${pad(value.getMinutes())}` : '09:00';
  const setDate = (d: Date) => { const t = parseTime(time)!; onChange(new Date(d.getFullYear(), d.getMonth(), d.getDate(), t.h, t.m)); };
  const setTime = (v: string) => { const t = parseTime(v)!; const b = value ?? today ?? new Date(); onChange(new Date(b.getFullYear(), b.getMonth(), b.getDate(), t.h, t.m)); };

  return (
    <div className="flex flex-col gap-1.5">
      {label && <Label htmlFor={id}>{label}</Label>}
      <div ref={ref} className="relative">
        <div className={cn(fieldShell, 'h-9 gap-2 pr-1 pl-2.5', open && 'border-accent ring-3 ring-accent/15')}>
          <CalendarClock className="size-4 shrink-0 text-label-tertiary" strokeWidth={1.5} />
          <button id={id} type="button" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen((o) => !o)}
            className={cn('h-full min-w-0 flex-1 truncate text-left text-subheadline', !value && 'text-label-tertiary')}>{value ? dtFmt.format(value) : placeholder}</button>
          {value && <button type="button" aria-label="Temizle" onClick={() => onChange(null)} className="grid size-7 place-items-center rounded-xs text-label-tertiary hover:bg-fill-tertiary hover:text-label"><X className="size-3.5" strokeWidth={1.75} /></button>}
        </div>
        {open && (
          <div className="glass absolute top-full left-0 z-50 mt-1.5 flex animate-pop-in flex-col rounded-lg">
            <div className="flex gap-3 p-3">
              <Calendar value={value} onChange={setDate} today={today} />
              <div className="w-px bg-separator" />
              <div>
                <p className="mb-1.5 flex items-center gap-1.5 px-1 text-caption1 font-medium text-label-tertiary"><Clock className="size-3.5" strokeWidth={1.5} />Saat</p>
                <TimeColumns value={time} onChange={setTime} step={step} />
              </div>
            </div>
            <div className="flex items-center justify-between gap-3 border-t border-separator px-3 py-2">
              <span className="text-footnote text-label-secondary tabular-nums">{value ? dtFmt.format(value) : '—'}</span>
              <button type="button" onClick={() => setOpen(false)} className="h-7 rounded-md bg-primary px-2.5 text-footnote font-medium text-on-primary">Tamam</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ───────── Aralık kaydırıcısı ───────── */

/** İki uçlu aralık kaydırıcısı (ör. fiyat filtresi); altında iki sayı kutusu. */
export function RangeSlider({ min, max, step = 1, value, onChange, format = (n) => n.toLocaleString('tr-TR'), label }: {
  min: number; max: number; step?: number; value: [number, number]; onChange: (v: [number, number]) => void; format?: (n: number) => string; label?: string;
}) {
  const [a, b] = value;
  const pct = (v: number) => ((v - min) / (max - min)) * 100;
  const thumb = '[&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:size-4 [&::-webkit-slider-thumb]:cursor-grab [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border [&::-webkit-slider-thumb]:border-border-strong [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:shadow-sm [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:size-4 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border [&::-moz-range-thumb]:border-border-strong [&::-moz-range-thumb]:bg-white';
  const input = cn('pointer-events-none absolute inset-0 h-5 w-full appearance-none bg-transparent outline-none focus-visible:[&::-webkit-slider-thumb]:ring-3 focus-visible:[&::-webkit-slider-thumb]:ring-accent/30', thumb);
  const box = 'h-8 w-full rounded-md border border-border-strong bg-bg-grouped-secondary px-2 text-subheadline tabular-nums shadow-sm outline-none focus:border-accent focus:ring-3 focus:ring-accent/15';
  return (
    <div className="flex w-full max-w-sm flex-col gap-3" role="group" aria-label={label}>
      <div className="relative h-5">
        <div className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-fill-secondary" />
        <div className="absolute top-1/2 h-1 -translate-y-1/2 rounded-full bg-accent" style={{ left: `${pct(a)}%`, right: `${100 - pct(b)}%` }} />
        <input type="range" aria-label="En az" min={min} max={max} step={step} value={a} onChange={(e) => onChange([Math.min(Number(e.target.value), b - step), b])} className={input} />
        <input type="range" aria-label="En çok" min={min} max={max} step={step} value={b} onChange={(e) => onChange([a, Math.max(Number(e.target.value), a + step)])} className={input} />
      </div>
      <div className="flex items-center gap-2">
        <input aria-label="En az değer" inputMode="numeric" value={a} onChange={(e) => { const n = Number(e.target.value); if (!Number.isNaN(n)) onChange([Math.max(min, Math.min(n, b - step)), b]); }} className={box} />
        <span className="text-label-tertiary">–</span>
        <input aria-label="En çok değer" inputMode="numeric" value={b} onChange={(e) => { const n = Number(e.target.value); if (!Number.isNaN(n)) onChange([a, Math.min(max, Math.max(n, a + step))]); }} className={box} />
      </div>
      <p className="text-footnote text-label-secondary tabular-nums">{format(a)} – {format(b)}</p>
    </div>
  );
}

/* ───────── Ağaç görünümü ───────── */

export type TreeNode = { id: string; label: string; icon?: LucideIcon; children?: TreeNode[]; meta?: ReactNode };

const leaves = (n: TreeNode): string[] => (n.children?.length ? n.children.flatMap(leaves) : [n.id]);

/**
 * Ağaç görünümü: kategori / klasör hiyerarşisi. Düğümler açılıp kapanır; `checkable` ile
 * onay kutuları (üst düğüm alt düğümlerin durumuna göre "kısmen" olur). `selected` tek seçim.
 */
export function TreeView({ nodes, checked, onCheckedChange, selected, onSelect, defaultOpen = [] }: {
  nodes: TreeNode[]; checked?: string[]; onCheckedChange?: (ids: string[]) => void; selected?: string; onSelect?: (id: string) => void; defaultOpen?: string[];
}) {
  const [open, setOpen] = useState<string[]>(defaultOpen);
  const toggle = (id: string) => setOpen((o) => (o.includes(id) ? o.filter((x) => x !== id) : [...o, id]));
  const checkable = !!onCheckedChange;

  const render = (n: TreeNode, depth: number): ReactNode => {
    const kids = n.children ?? [];
    const isOpen = open.includes(n.id);
    const ls = leaves(n);
    const on = checked ? ls.filter((l) => checked.includes(l)).length : 0;
    const I = n.icon ?? (kids.length ? (isOpen ? FolderOpen : Folder) : File);
    return (
      <li key={n.id} role="treeitem" aria-expanded={kids.length ? isOpen : undefined} aria-selected={selected === n.id}>
        <div className={cn('group flex h-8 items-center gap-1.5 rounded-md pr-2 text-subheadline transition-colors', selected === n.id ? 'bg-fill-secondary font-medium' : 'hover:bg-fill-tertiary')}
          style={{ paddingLeft: depth * 18 + 4 }}>
          {kids.length ? (
            <button type="button" aria-label={isOpen ? 'Daralt' : 'Genişlet'} onClick={() => toggle(n.id)} className="grid size-5 shrink-0 place-items-center rounded-xs text-label-tertiary hover:text-label">
              <ChevronRight className={cn('size-3.5 transition-transform duration-150', isOpen && 'rotate-90')} strokeWidth={1.75} />
            </button>
          ) : <span className="size-5 shrink-0" />}
          {checkable && (
            <Checkbox checked={on === ls.length} indeterminate={on > 0 && on < ls.length}
              onChange={() => onCheckedChange!(on === ls.length ? checked!.filter((c) => !ls.includes(c)) : [...new Set([...(checked ?? []), ...ls])])} />
          )}
          <button type="button" onClick={() => (onSelect ? onSelect(n.id) : kids.length && toggle(n.id))} className="flex min-w-0 flex-1 items-center gap-2 text-left">
            <I className={cn('size-4 shrink-0', kids.length ? 'text-accent' : 'text-label-tertiary')} strokeWidth={1.5} />
            <span className="truncate">{n.label}</span>
          </button>
          {n.meta != null && <span className="shrink-0 text-caption1 text-label-tertiary tabular-nums">{n.meta}</span>}
        </div>
        {kids.length > 0 && isOpen && <ul role="group">{kids.map((k) => render(k, depth + 1))}</ul>}
      </li>
    );
  };
  return <ul role="tree" className="flex flex-col gap-px">{nodes.map((n) => render(n, 0))}</ul>;
}

/* ───────── Telefon ───────── */

const countries = [
  { code: 'TR', dial: '+90', flag: '🇹🇷', mask: '### ### ## ##' },
  { code: 'DE', dial: '+49', flag: '🇩🇪', mask: '#### #######' },
  { code: 'GB', dial: '+44', flag: '🇬🇧', mask: '#### ######' },
  { code: 'US', dial: '+1', flag: '🇺🇸', mask: '(###) ###-####' },
  { code: 'NL', dial: '+31', flag: '🇳🇱', mask: '# ########' },
  { code: 'AZ', dial: '+994', flag: '🇦🇿', mask: '## ### ## ##' },
];

function applyMask(digits: string, mask: string) {
  let out = '', i = 0;
  for (const ch of mask) {
    if (i >= digits.length) break;
    out += ch === '#' ? digits[i++] : ch;
  }
  return out;
}

/** Telefon alanı: ülke kodu seçimi ve ülkeye göre biçimlenen numara. Değer: { country, number (yalnız rakam) }. */
export function PhoneInput({ label, value, onChange, hint }: {
  label?: string; value: { country: string; number: string }; onChange: (v: { country: string; number: string }) => void; hint?: string;
}) {
  const id = useId();
  const c = countries.find((x) => x.code === value.country) ?? countries[0]!;
  const maxDigits = c.mask.split('#').length - 1;
  const complete = value.number.length === maxDigits;
  return (
    <div className="flex flex-col gap-1.5">
      {label && <Label htmlFor={id}>{label}</Label>}
      <div className={cn(fieldShell, 'h-9 overflow-hidden')}>
        <div className="relative flex h-full items-center border-r border-separator bg-bg-grouped">
          <select aria-label="Ülke kodu" value={c.code} onChange={(e) => onChange({ country: e.target.value, number: value.number.slice(0, (countries.find((x) => x.code === e.target.value)!.mask.split('#').length - 1)) })}
            className="h-full appearance-none bg-transparent pr-7 pl-2.5 text-subheadline outline-none">
            {countries.map((x) => <option key={x.code} value={x.code} className="bg-bg-secondary">{x.flag} {x.dial}</option>)}
          </select>
          <ChevronDown className="pointer-events-none absolute right-2 size-3.5 text-label-tertiary" strokeWidth={1.5} />
        </div>
        <input id={id} type="tel" inputMode="tel" autoComplete="tel-national" value={applyMask(value.number, c.mask)} placeholder={c.mask.replace(/#/g, '0')}
          onChange={(e) => onChange({ country: c.code, number: e.target.value.replace(/\D/g, '').slice(0, maxDigits) })}
          className="h-full min-w-0 flex-1 bg-transparent px-2.5 font-mono text-subheadline tabular-nums outline-none placeholder:text-label-quaternary" />
      </div>
      <p className={cn('text-footnote', value.number && !complete ? 'text-label-tertiary' : 'text-label-tertiary')}>
        {value.number ? (complete ? `${c.dial} ${applyMask(value.number, c.mask)}` : `${maxDigits - value.number.length} hane eksik`) : hint}
      </p>
    </div>
  );
}
