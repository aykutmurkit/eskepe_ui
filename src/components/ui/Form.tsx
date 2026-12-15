import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from 'react';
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

export function Select({ label, options, value, onChange, className, ...rest }: Omit<SelectHTMLAttributes<HTMLSelectElement>, 'onChange'> & { label?: string; options: { value: string; label: string }[]; value: string; onChange: (v: string) => void }) {
  const id = useId();
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      {label && <label htmlFor={id} className="text-subheadline font-medium">{label}</label>}
      <div className="relative">
        <select {...rest} id={id} value={value} onChange={(e) => onChange(e.target.value)}
          className="h-9 w-full appearance-none rounded-md border border-border-strong bg-bg-grouped-secondary pr-8 pl-2.5 text-subheadline shadow-sm outline-none transition-[border-color,box-shadow] focus:border-accent focus:ring-3 focus:ring-accent/15">
          {options.map((o) => <option key={o.value} value={o.value} className="bg-bg-secondary">{o.label}</option>)}
        </select>
        <ChevronsUpDown className="pointer-events-none absolute top-1/2 right-2.5 size-3.5 -translate-y-1/2 text-label-tertiary" strokeWidth={1.5} />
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
