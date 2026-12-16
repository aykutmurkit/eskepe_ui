import { useEffect, useId, useLayoutEffect, useRef, useState, type InputHTMLAttributes, type KeyboardEvent, type ReactNode } from 'react';
import { Check, ChevronsUpDown, Search, X, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/cn';

type FieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'size'> & {
  label?: string;
  hint?: string;
  error?: string;
  icon?: LucideIcon;
  value: string;
  onChange: (v: string) => void;
  trailing?: ReactNode;
};

/** Metin alanı: 1px çerçeve, 6px köşe, odakta marka rengi çerçeve + soluk halka. */
export function TextField({ label, hint, error, icon: I, value, onChange, trailing, className, id, ...rest }: FieldProps) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      {label && <label htmlFor={fid} className="text-subheadline font-medium">{label}</label>}
      <div className={cn('flex h-9 items-center gap-2 rounded-md px-2.5 border border-border-strong bg-bg-grouped-secondary shadow-sm transition-[border-color,box-shadow] focus-within:border-accent focus-within:ring-3 focus-within:ring-accent/15',
        error && 'border-danger focus-within:border-danger focus-within:ring-danger/15')}>
        {I && <I className="size-4 shrink-0 text-label-tertiary" strokeWidth={1.5} />}
        <input {...rest} id={fid} value={value} onChange={(e) => onChange(e.target.value)} aria-invalid={!!error}
          className="h-full min-w-0 flex-1 bg-transparent text-subheadline outline-none placeholder:text-label-tertiary" />
        {trailing}
      </div>
      {(error || hint) && <p className={cn('text-footnote', error ? 'text-danger' : 'text-label-tertiary')}>{error ?? hint}</p>}
    </div>
  );
}

/** Arama kutusu: çerçeveli, büyüteç, temizle düğmesi. */
export function SearchField({ value, onChange, placeholder = 'Ara', className, autoFocus }: { value: string; onChange: (v: string) => void; placeholder?: string; className?: string; autoFocus?: boolean }) {
  return (
    <div className={cn('flex h-8 items-center gap-2 rounded-md px-2.5 border border-border-strong bg-bg-grouped-secondary shadow-sm transition-[border-color,box-shadow] focus-within:border-accent focus-within:ring-3 focus-within:ring-accent/15', className)}>
      <Search className="size-4 shrink-0 text-label-tertiary" strokeWidth={1.5} />
      <input value={value} autoFocus={autoFocus} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder}
        className="h-full min-w-0 flex-1 bg-transparent text-subheadline outline-none placeholder:text-label-tertiary" />
      {value && (
        <button type="button" onClick={() => onChange('')} aria-label="Temizle" className="grid size-5 place-items-center rounded-xs text-label-tertiary hover:bg-fill-tertiary hover:text-label">
          <X className="size-3.5" strokeWidth={1.75} />
        </button>
      )}
    </div>
  );
}

/** Anahtar: 36×20, marka renginde. */
export function Switch({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label?: string; disabled?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} disabled={disabled} onClick={() => onChange(!checked)}
      className={cn('relative h-5 w-9 shrink-0 rounded-full transition-colors duration-150', checked ? 'bg-accent' : 'bg-label-quaternary', disabled && 'opacity-40')}>
      {/* Konum yalnızca transform ile: %125 gibi kesirli ekran ölçeklerinde top/left yuvarlanıp topu kaydırmasın. */}
      <span className="absolute top-0 left-0 size-4 rounded-full bg-white shadow-[0_1px_2px_rgba(0,0,0,.2)] transition-transform duration-150"
        style={{ transform: `translate(${checked ? 18 : 2}px, 2px)` }} />
    </button>
  );
}

export function Checkbox({ checked, onChange, label, indeterminate }: { checked: boolean; onChange: (v: boolean) => void; label?: ReactNode; indeterminate?: boolean }) {
  const on = checked || indeterminate;
  return (
    <label className="inline-flex cursor-pointer items-center gap-2.5 select-none">
      <button type="button" role="checkbox" aria-checked={indeterminate ? 'mixed' : checked} onClick={() => onChange(!checked)}
        aria-label={typeof label === 'string' ? label : undefined}
        className={cn('grid size-4 shrink-0 place-items-center rounded-xs border transition-colors',
          on ? 'border-accent bg-accent text-on-accent' : 'border-border-strong bg-bg-grouped-secondary hover:border-label-tertiary')}>
        {indeterminate ? <span className="h-0.5 w-2 rounded bg-current" /> : checked && <Check className="size-3" strokeWidth={3} />}
      </button>
      {label && <span className="text-subheadline">{label}</span>}
    </label>
  );
}

export type SegOption<T extends string> = { value: T; label?: string; icon?: LucideIcon };

/** Segment seçici: gri zeminde kare köşeli, çerçeveli seçili dilim. */
export function Segmented<T extends string>({ value, onChange, options, size = 'md', className, label }: { value: T; onChange: (v: T) => void; options: SegOption<T>[]; size?: 'sm' | 'md'; className?: string; label?: string }) {
  const idx = Math.max(0, options.findIndex((o) => o.value === value));
  return (
    <div role="radiogroup" aria-label={label} className={cn('relative inline-grid rounded-md bg-fill-tertiary p-0.5', size === 'sm' ? 'h-7' : 'h-8', className)}
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
      <span className="absolute top-0.5 bottom-0.5 left-0.5 rounded-[5px] bg-bg-grouped-secondary shadow-sm ring-1 ring-separator transition-transform duration-200 ease-spring dark:bg-bg-grouped-tertiary"
        style={{ width: `calc((100% - 4px) / ${options.length})`, transform: `translateX(${idx * 100}%)` }} />
      {options.map((o) => {
        const I = o.icon;
        const active = o.value === value;
        return (
          <button key={o.value} type="button" role="radio" aria-checked={active} aria-label={o.label} title={o.label} onClick={() => onChange(o.value)}
            className={cn('relative z-10 inline-flex items-center justify-center gap-1.5 rounded-[5px] font-medium whitespace-nowrap transition-colors',
              size === 'sm' ? 'px-2.5 text-footnote' : 'px-3 text-subheadline', active ? 'text-label' : 'text-label-secondary hover:text-label')}>
            {I && <I className="size-4" strokeWidth={1.5} />}
            {o.label && (!I || options.every((x) => x.label)) && <span className={cn(I && 'max-xl:hidden')}>{o.label}</span>}
          </button>
        );
      })}
    </div>
  );
}

/**
 * Açılır seçim: yerel <select> yerine temaya uyan liste.
 * Klavye: ↑ ↓ Home End ile gez, Enter / Space ile seç, Esc ile kapat, harfe basınca o harfle başlayan seçeneğe atla.
 */
export function Select({ label, options, value, onChange, className, 'aria-label': ariaLabel, disabled }: {
  label?: string; options: { value: string; label: string }[]; value: string; onChange: (v: string) => void;
  className?: string; 'aria-label'?: string; disabled?: boolean;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [idx, setIdx] = useState(0);
  const [up, setUp] = useState(false);
  const [alignRight, setAlignRight] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const cur = options.findIndex((o) => o.value === value);

  useEffect(() => {
    if (!open) return;
    const on = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', on);
    return () => document.removeEventListener('mousedown', on);
  }, [open]);
  useEffect(() => { if (open) listRef.current?.children[idx]?.scrollIntoView({ block: 'nearest' }); }, [open, idx]);
  // Liste, içinde bulunduğu kaydırılan kutunun (panel, kart) ya da ekranın sağından taşıyorsa sağa hizala.
  useLayoutEffect(() => {
    if (!open) { setAlignRight(false); return; }
    const list = listRef.current, b = btn.current;
    if (!list || !b) return;
    let edge = window.innerWidth - 8;
    for (let el = b.parentElement; el; el = el.parentElement) {
      const o = getComputedStyle(el).overflowX;
      if (o === 'auto' || o === 'hidden' || o === 'scroll' || o === 'clip') { edge = Math.min(edge, el.getBoundingClientRect().right - 8); break; }
    }
    setAlignRight(b.getBoundingClientRect().left + list.offsetWidth > edge);
  }, [open]);

  const show = () => {
    const r = btn.current?.getBoundingClientRect();
    setUp(!!r && window.innerHeight - r.bottom < 260 && r.top > window.innerHeight - r.bottom);
    setIdx(Math.max(0, cur)); setOpen(true);
  };
  const pick = (i: number) => { const o = options[i]; if (o) onChange(o.value); setOpen(false); btn.current?.focus(); };
  const onKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    const k = e.key;
    if (!open) {
      if (k === 'ArrowDown' || k === 'ArrowUp' || k === 'Enter' || k === ' ') { e.preventDefault(); show(); }
      return;
    }
    if (k === 'ArrowDown') { e.preventDefault(); setIdx((i) => Math.min(options.length - 1, i + 1)); }
    else if (k === 'ArrowUp') { e.preventDefault(); setIdx((i) => Math.max(0, i - 1)); }
    else if (k === 'Home') { e.preventDefault(); setIdx(0); }
    else if (k === 'End') { e.preventDefault(); setIdx(options.length - 1); }
    else if (k === 'Enter' || k === ' ') { e.preventDefault(); pick(idx); }
    else if (k === 'Escape' || k === 'Tab') setOpen(false);
    else if (k.length === 1) {
      const c = k.toLocaleLowerCase('tr-TR');
      const n = options.findIndex((o, i) => i > idx && o.label.toLocaleLowerCase('tr-TR').startsWith(c));
      const m = n >= 0 ? n : options.findIndex((o) => o.label.toLocaleLowerCase('tr-TR').startsWith(c));
      if (m >= 0) setIdx(m);
    }
  };

  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      {label && <label htmlFor={id} className="text-subheadline font-medium">{label}</label>}
      <div ref={ref} className="relative">
        <button ref={btn} id={id} type="button" disabled={disabled} aria-label={ariaLabel} aria-haspopup="listbox" aria-expanded={open}
          aria-controls={`${id}-list`} aria-activedescendant={open ? `${id}-${idx}` : undefined}
          onClick={() => (open ? setOpen(false) : show())} onKeyDown={onKey}
          className={cn('flex h-9 w-full items-center gap-2 rounded-md border border-border-strong bg-bg-grouped-secondary pr-2.5 pl-2.5 text-left text-subheadline shadow-sm outline-none transition-[border-color,box-shadow] focus-visible:border-accent focus-visible:ring-3 focus-visible:ring-accent/15 disabled:opacity-50',
            open && 'border-accent ring-3 ring-accent/15')}>
          <span className="min-w-0 flex-1 truncate">{options[cur]?.label ?? ''}</span>
          <ChevronsUpDown className="size-3.5 shrink-0 text-label-tertiary" strokeWidth={1.5} />
        </button>
        {open && (
          <ul ref={listRef} id={`${id}-list`} role="listbox" aria-labelledby={label ? undefined : id}
            className={cn('glass absolute z-50 max-h-60 w-max max-w-[min(20rem,calc(100vw-1rem))] min-w-full animate-pop-in overflow-auto rounded-lg p-1', up ? 'bottom-10' : 'top-10', alignRight ? 'right-0' : 'left-0')}>
            {options.map((o, i) => (
              <li key={o.value} id={`${id}-${i}`} role="option" aria-selected={i === cur} onMouseMove={() => setIdx(i)}
                onMouseDown={(e) => e.preventDefault()} onClick={() => pick(i)}
                className={cn('flex h-8 cursor-pointer items-center gap-2 rounded-md pr-3 pl-2 text-subheadline', i === idx && 'bg-fill-tertiary')}>
                <Check className={cn('size-4 shrink-0 text-accent', i !== cur && 'invisible')} strokeWidth={2} />
                <span className="flex-1 truncate">{o.label}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

export function Slider({ value, onChange, min = 0, max = 100, step = 1, label }: { value: number; onChange: (v: number) => void; min?: number; max?: number; step?: number; label?: string }) {
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <input type="range" aria-label={label} min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))}
      className="esk-range h-5 w-full cursor-pointer appearance-none bg-transparent"
      style={{ ['--pct' as string]: `${pct}%` }} />
  );
}

export function TextArea({ label, value, onChange, rows = 4, placeholder }: { label?: string; value: string; onChange: (v: string) => void; rows?: number; placeholder?: string }) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      {label && <label htmlFor={id} className="text-subheadline font-medium">{label}</label>}
      <textarea id={id} rows={rows} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)}
        className="resize-y rounded-md border border-border-strong bg-bg-grouped-secondary px-2.5 py-2 text-subheadline shadow-sm outline-none transition-[border-color,box-shadow] placeholder:text-label-tertiary focus:border-accent focus:ring-3 focus:ring-accent/15" />
    </div>
  );
}
