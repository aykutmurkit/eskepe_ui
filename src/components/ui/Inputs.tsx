import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { Check, ChevronsUpDown, Eye, EyeOff, FileText, Minus, Plus, Search, Star, UploadCloud, X, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/cn';

/** Çerçeveli alan kabuğu: tüm metin girişlerinde aynı çerçeve, odak ve hata görünümü. */
export const fieldShell = 'flex items-center rounded-md border border-border-strong bg-bg-grouped-secondary shadow-sm transition-[border-color,box-shadow] focus-within:border-accent focus-within:ring-3 focus-within:ring-accent/15';

/* ───────── Etiket ───────── */

export function Label({ children, htmlFor, required, optional, className }: { children: ReactNode; htmlFor?: string; required?: boolean; optional?: boolean; className?: string }) {
  return (
    <label htmlFor={htmlFor} className={cn('inline-flex items-center gap-1 text-subheadline font-medium', className)}>
      {children}
      {required && <span className="text-danger" aria-hidden>*</span>}
      {optional && <span className="font-normal text-label-tertiary">(isteğe bağlı)</span>}
    </label>
  );
}

function Field({ label, hint, error, id, children, required }: { label?: string; hint?: string; error?: string; id: string; children: ReactNode; required?: boolean }) {
  return (
    <div className="flex flex-col gap-1.5">
      {label && <Label htmlFor={id} required={required}>{label}</Label>}
      {children}
      {(error || hint) && <p className={cn('text-footnote', error ? 'text-danger' : 'text-label-tertiary')}>{error ?? hint}</p>}
    </div>
  );
}

/* ───────── Ekli giriş (önek / sonek) ───────── */

/** Önek / sonekli giriş: "https://", "₺", ".com" gibi sabit parçalarla. */
export function InputGroup({ label, prefix, suffix, value, onChange, placeholder, hint, type = 'text' }: {
  label?: string; prefix?: ReactNode; suffix?: ReactNode; value: string; onChange: (v: string) => void; placeholder?: string; hint?: string; type?: string;
}) {
  const id = useId();
  const addon = 'flex h-full items-center bg-bg-grouped px-2.5 text-subheadline text-label-secondary';
  return (
    <Field label={label} hint={hint} id={id}>
      <div className={cn(fieldShell, 'h-9 overflow-hidden')}>
        {prefix && <span className={cn(addon, 'border-r border-separator')}>{prefix}</span>}
        <input id={id} type={type} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder}
          className="h-full min-w-0 flex-1 bg-transparent px-2.5 text-subheadline outline-none placeholder:text-label-tertiary" />
        {suffix && <span className={cn(addon, 'border-l border-separator')}>{suffix}</span>}
      </div>
    </Field>
  );
}

/* ───────── Parola ───────── */

function strength(p: string) {
  let s = 0;
  if (p.length >= 8) s++;
  if (/[A-ZÇĞİÖŞÜ]/.test(p) && /[a-zçğıöşü]/.test(p)) s++;
  if (/\d/.test(p)) s++;
  if (/[^\w\s]/.test(p)) s++;
  return s;
}

/** Parola alanı: göster / gizle ve isteğe bağlı güç göstergesi. */
export function PasswordInput({ label = 'Parola', value, onChange, meter }: { label?: string; value: string; onChange: (v: string) => void; meter?: boolean }) {
  const id = useId();
  const [show, setShow] = useState(false);
  const s = strength(value);
  const names = ['Çok zayıf', 'Zayıf', 'Orta', 'İyi', 'Güçlü'];
  const color = ['bg-danger', 'bg-danger', 'bg-warning', 'bg-accent', 'bg-success'][s];
  return (
    <Field label={label} id={id}>
      <div className={cn(fieldShell, 'h-9 pr-1 pl-2.5')}>
        <input id={id} type={show ? 'text' : 'password'} value={value} onChange={(e) => onChange(e.target.value)} autoComplete="new-password"
          className="h-full min-w-0 flex-1 bg-transparent text-subheadline outline-none placeholder:text-label-tertiary" placeholder="••••••••" />
        <button type="button" onClick={() => setShow((x) => !x)} aria-label={show ? 'Parolayı gizle' : 'Parolayı göster'}
          className="grid size-7 place-items-center rounded-xs text-label-tertiary hover:bg-fill-tertiary hover:text-label">
          {show ? <EyeOff className="size-4" strokeWidth={1.5} /> : <Eye className="size-4" strokeWidth={1.5} />}
        </button>
      </div>
      {meter && value && (
        <div className="flex items-center gap-2">
          <div className="grid flex-1 grid-cols-4 gap-1">
            {[0, 1, 2, 3].map((i) => <span key={i} className={cn('h-1 rounded-full', i < s ? color : 'bg-fill-secondary')} />)}
          </div>
          <span className="w-16 text-right text-caption1 text-label-secondary">{names[s]}</span>
        </div>
      )}
    </Field>
  );
}

/* ───────── Tek kullanımlık kod ───────── */

/** Doğrulama kodu girişi: kutu başına bir hane, yapıştırma ve geri silme desteği. */
export function OtpInput({ length = 6, value, onChange, separatorAfter }: { length?: number; value: string; onChange: (v: string) => void; separatorAfter?: number }) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const set = (i: number, ch: string) => {
    const arr = value.padEnd(length, ' ').split('');
    arr[i] = ch || ' ';
    onChange(arr.join('').trimEnd());
  };
  return (
    <div className="flex items-center gap-2" onPaste={(e) => {
      const d = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, length);
      if (d) { e.preventDefault(); onChange(d); refs.current[Math.min(d.length, length - 1)]?.focus(); }
    }}>
      {Array.from({ length }, (_, i) => (
        <div key={i} className="flex items-center gap-2">
          <input ref={(el) => { refs.current[i] = el; }} inputMode="numeric" maxLength={1} aria-label={`${i + 1}. hane`}
            value={value[i]?.trim() ?? ''}
            onChange={(e) => { const c = e.target.value.replace(/\D/g, '').slice(-1); set(i, c); if (c) refs.current[i + 1]?.focus(); }}
            onKeyDown={(e) => {
              if (e.key === 'Backspace' && !value[i]?.trim()) refs.current[i - 1]?.focus();
              if (e.key === 'ArrowLeft') refs.current[i - 1]?.focus();
              if (e.key === 'ArrowRight') refs.current[i + 1]?.focus();
            }}
            className="size-10 rounded-md border border-border-strong bg-bg-grouped-secondary text-center font-mono text-title3 shadow-sm outline-none transition-[border-color,box-shadow] focus:border-accent focus:ring-3 focus:ring-accent/15" />
          {separatorAfter === i + 1 && i < length - 1 && <span className="h-px w-3 bg-label-tertiary" />}
        </div>
      ))}
    </div>
  );
}

/* ───────── Etiket girişi ───────── */

/** Etiket girişi: Enter ya da virgülle ekle, × ya da geri silme ile kaldır. */
export function TagsInput({ label, value, onChange, placeholder = 'Etiket ekle…', max }: { label?: string; value: string[]; onChange: (v: string[]) => void; placeholder?: string; max?: number }) {
  const id = useId();
  const [draft, setDraft] = useState('');
  const add = () => {
    const t = draft.trim().replace(/,$/, '');
    if (t && !value.includes(t) && (!max || value.length < max)) onChange([...value, t]);
    setDraft('');
  };
  return (
    <Field label={label} id={id} hint={max ? `${value.length}/${max} etiket` : undefined}>
      <div className={cn(fieldShell, 'min-h-9 flex-wrap gap-1.5 px-1.5 py-1.5')} onClick={() => document.getElementById(id)?.focus()}>
        {value.map((t) => (
          <span key={t} className="inline-flex h-6 items-center gap-1 rounded-xs border border-separator bg-bg-grouped pr-1 pl-2 text-footnote font-medium">
            {t}
            <button type="button" aria-label={`${t} etiketini kaldır`} onClick={() => onChange(value.filter((x) => x !== t))} className="grid size-4 place-items-center rounded-xs text-label-tertiary hover:bg-fill-secondary hover:text-label">
              <X className="size-3" strokeWidth={2} />
            </button>
          </span>
        ))}
        <input id={id} value={draft} placeholder={value.length ? '' : placeholder}
          onChange={(e) => (e.target.value.endsWith(',') ? (setDraft(e.target.value), setTimeout(add)) : setDraft(e.target.value))}
          onKeyDown={(e) => {
            if (e.key === 'Enter') { e.preventDefault(); add(); }
            if (e.key === 'Backspace' && !draft && value.length) onChange(value.slice(0, -1));
          }}
          onBlur={add}
          className="h-6 min-w-24 flex-1 bg-transparent px-1 text-subheadline outline-none placeholder:text-label-tertiary" />
      </div>
    </Field>
  );
}

/* ───────── Sayı girişi ───────── */

/** Sayı girişi: − / + düğmeleri, sınırlar ve adım. */
export function NumberInput({ label, value, onChange, min = -Infinity, max = Infinity, step = 1, suffix }: {
  label?: string; value: number; onChange: (v: number) => void; min?: number; max?: number; step?: number; suffix?: string;
}) {
  const id = useId();
  const clamp = (v: number) => Math.max(min, Math.min(max, v));
  const btn = 'grid h-full w-8 place-items-center text-label-secondary transition-colors hover:bg-fill-tertiary hover:text-label disabled:opacity-30';
  return (
    <Field label={label} id={id}>
      <div className={cn(fieldShell, 'h-9 w-36 overflow-hidden')}>
        <button type="button" aria-label="Azalt" disabled={value <= min} onClick={() => onChange(clamp(value - step))} className={cn(btn, 'border-r border-separator')}><Minus className="size-3.5" strokeWidth={1.75} /></button>
        <input id={id} inputMode="decimal" value={value} onChange={(e) => { const n = Number(e.target.value.replace(',', '.')); if (!Number.isNaN(n)) onChange(clamp(n)); }}
          className="h-full min-w-0 flex-1 bg-transparent text-center text-subheadline tabular-nums outline-none" />
        {suffix && <span className="pr-1 text-footnote text-label-tertiary">{suffix}</span>}
        <button type="button" aria-label="Artır" disabled={value >= max} onClick={() => onChange(clamp(value + step))} className={cn(btn, 'border-l border-separator')}><Plus className="size-3.5" strokeWidth={1.75} /></button>
      </div>
    </Field>
  );
}

/* ───────── Radyo grubu ───────── */

export type RadioOption<T extends string> = { value: T; label: string; description?: string; icon?: LucideIcon; disabled?: boolean };

/** Radyo grubu: düz liste ya da kart görünümü. */
export function RadioGroup<T extends string>({ value, onChange, options, variant = 'list', label, columns = 3 }: {
  value: T; onChange: (v: T) => void; options: RadioOption<T>[]; variant?: 'list' | 'card'; label?: string; columns?: number;
}) {
  return (
    <div role="radiogroup" aria-label={label} className={cn(variant === 'card' ? 'grid gap-3' : 'flex flex-col gap-3')}
      style={variant === 'card' ? { gridTemplateColumns: `repeat(auto-fit, minmax(${Math.floor(600 / columns)}px, 1fr))` } : undefined}>
      {options.map((o) => {
        const on = o.value === value;
        const dot = (
          <span className={cn('grid size-4 shrink-0 place-items-center rounded-full border transition-colors', on ? 'border-accent bg-accent' : 'border-border-strong bg-bg-grouped-secondary')}>
            {on && <span className="size-1.5 rounded-full bg-on-accent" />}
          </span>
        );
        return (
          <button key={o.value} type="button" role="radio" aria-checked={on} disabled={o.disabled} onClick={() => onChange(o.value)}
            className={cn('flex text-left disabled:opacity-40',
              variant === 'card'
                ? cn('items-start gap-3 rounded-lg border bg-bg-grouped-secondary p-3.5 shadow-sm transition-[border-color,box-shadow]', on ? 'border-accent ring-3 ring-accent/15' : 'border-separator hover:border-border-strong')
                : 'items-start gap-2.5')}>
            {variant === 'card' && o.icon ? <o.icon className={cn('mt-px size-[18px] shrink-0', on ? 'text-accent' : 'text-label-tertiary')} strokeWidth={1.5} /> : <span className="mt-px">{dot}</span>}
            <span className="min-w-0 flex-1">
              <span className="block text-subheadline font-medium">{o.label}</span>
              {o.description && <span className="mt-0.5 block text-footnote text-label-secondary">{o.description}</span>}
            </span>
            {variant === 'card' && o.icon && <span className="mt-px">{dot}</span>}
          </button>
        );
      })}
    </div>
  );
}

/* ───────── Aranabilir seçim ───────── */

export type ComboOption = { value: string; label: string; hint?: string };

/** Aranabilir seçim (combobox): yazdıkça süzülen liste; `multiple` ile çoklu seçim. */
export function Combobox({ label, options, value, onChange, placeholder = 'Seçin…', multiple }: {
  label?: string; options: ComboOption[]; value: string[]; onChange: (v: string[]) => void; placeholder?: string; multiple?: boolean;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [idx, setIdx] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const list = useMemo(() => {
    const s = q.trim().toLocaleLowerCase('tr-TR');
    return s ? options.filter((o) => `${o.label} ${o.hint ?? ''}`.toLocaleLowerCase('tr-TR').includes(s)) : options;
  }, [q, options]);
  useEffect(() => {
    if (!open) return;
    const on = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', on);
    return () => document.removeEventListener('mousedown', on);
  }, [open]);
  useEffect(() => setIdx(0), [q]);

  const pick = (v: string) => {
    if (multiple) onChange(value.includes(v) ? value.filter((x) => x !== v) : [...value, v]);
    else { onChange([v]); setOpen(false); }
    setQ('');
  };
  const selected = options.filter((o) => value.includes(o.value));
  const display = multiple ? (selected.length ? `${selected.length} seçili` : '') : selected[0]?.label ?? '';

  return (
    <Field label={label} id={id}>
      <div ref={ref} className="relative">
        <button id={id} type="button" aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen((o) => !o)}
          className={cn(fieldShell, 'h-9 w-full gap-2 px-2.5 text-left text-subheadline', open && 'border-accent ring-3 ring-accent/15')}>
          <span className={cn('min-w-0 flex-1 truncate', !display && 'text-label-tertiary')}>{display || placeholder}</span>
          <ChevronsUpDown className="size-3.5 shrink-0 text-label-tertiary" strokeWidth={1.5} />
        </button>
        {multiple && selected.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {selected.map((o) => (
              <span key={o.value} className="inline-flex h-6 items-center gap-1 rounded-xs border border-separator bg-bg-grouped pr-1 pl-2 text-footnote font-medium">
                {o.label}
                <button type="button" aria-label={`${o.label} kaldır`} onClick={() => pick(o.value)} className="grid size-4 place-items-center rounded-xs text-label-tertiary hover:bg-fill-secondary hover:text-label"><X className="size-3" strokeWidth={2} /></button>
              </span>
            ))}
          </div>
        )}
        {open && (
          <div className="glass absolute top-10 right-0 left-0 z-50 animate-pop-in overflow-hidden rounded-lg">
            <div className="flex items-center gap-2 border-b border-separator px-2.5">
              <Search className="size-3.5 text-label-tertiary" strokeWidth={1.5} />
              <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ara…" aria-label="Seçeneklerde ara"
                onKeyDown={(e) => {
                  if (e.key === 'ArrowDown') { e.preventDefault(); setIdx((i) => Math.min(list.length - 1, i + 1)); }
                  if (e.key === 'ArrowUp') { e.preventDefault(); setIdx((i) => Math.max(0, i - 1)); }
                  if (e.key === 'Enter' && list[idx]) { e.preventDefault(); pick(list[idx]!.value); }
                  if (e.key === 'Escape') setOpen(false);
                }}
                className="h-9 flex-1 bg-transparent text-subheadline outline-none placeholder:text-label-tertiary" />
            </div>
            <ul role="listbox" aria-multiselectable={multiple} className="max-h-60 overflow-auto p-1">
              {list.map((o, i) => {
                const on = value.includes(o.value);
                return (
                  <li key={o.value} role="option" aria-selected={on} onMouseMove={() => setIdx(i)} onClick={() => pick(o.value)}
                    className={cn('flex h-8 cursor-pointer items-center gap-2 rounded-md px-2 text-subheadline', i === idx && 'bg-fill-tertiary')}>
                    <Check className={cn('size-4 shrink-0 text-accent', !on && 'invisible')} strokeWidth={2} />
                    <span className="flex-1 truncate">{o.label}</span>
                    {o.hint && <span className="text-footnote text-label-tertiary">{o.hint}</span>}
                  </li>
                );
              })}
              {list.length === 0 && <li className="px-2 py-6 text-center text-footnote text-label-tertiary">Sonuç yok</li>}
            </ul>
          </div>
        )}
      </div>
    </Field>
  );
}

/* ───────── Puanlama ───────── */

/** Yıldız puanlama: üstüne gelince önizleme; `readOnly` ile yalnız gösterim. */
export function Rating({ value, onChange, max = 5, readOnly, size = 18 }: { value: number; onChange?: (v: number) => void; max?: number; readOnly?: boolean; size?: number }) {
  const [hover, setHover] = useState<number | null>(null);
  const shown = hover ?? value;
  return (
    <div className="inline-flex items-center gap-0.5" role={readOnly ? 'img' : 'radiogroup'} aria-label={`${value} / ${max} puan`} onMouseLeave={() => setHover(null)}>
      {Array.from({ length: max }, (_, i) => {
        const filled = i + 1 <= Math.round(shown);
        const icon = <Star style={{ width: size, height: size }} strokeWidth={1.5} className={cn('transition-colors', filled ? 'fill-[#f59e0b] text-[#f59e0b]' : 'text-label-quaternary')} />;
        return readOnly ? <span key={i}>{icon}</span> : (
          <button key={i} type="button" role="radio" aria-checked={i + 1 === value} aria-label={`${i + 1} yıldız`}
            onMouseEnter={() => setHover(i + 1)} onClick={() => onChange?.(i + 1 === value ? 0 : i + 1)} className="rounded-xs p-0.5">
            {icon}
          </button>
        );
      })}
    </div>
  );
}

/* ───────── Geçiş düğmesi grubu ───────── */

/** Geçiş düğmeleri: bitişik, çerçeveli; tekli ya da çoklu seçim (ör. kalın / italik / altı çizili). */
export function ToggleGroup<T extends string>({ value, onChange, options, multiple, label }: {
  value: T[]; onChange: (v: T[]) => void; options: { value: T; label?: string; icon?: LucideIcon }[]; multiple?: boolean; label?: string;
}) {
  return (
    <div role="group" aria-label={label} className="inline-flex overflow-hidden rounded-md border border-border-strong bg-bg-grouped-secondary shadow-sm">
      {options.map((o, i) => {
        const on = value.includes(o.value);
        return (
          <button key={o.value} type="button" aria-pressed={on} aria-label={o.label} title={o.label}
            onClick={() => onChange(multiple ? (on ? value.filter((x) => x !== o.value) : [...value, o.value]) : [o.value])}
            className={cn('inline-flex h-8 items-center gap-1.5 px-2.5 text-subheadline font-medium transition-colors', i > 0 && 'border-l border-separator',
              on ? 'bg-fill-secondary text-label' : 'text-label-secondary hover:bg-fill-tertiary hover:text-label')}>
            {o.icon && <o.icon className="size-4" strokeWidth={1.5} />}
            {o.label && !o.icon && o.label}
          </button>
        );
      })}
    </div>
  );
}

/* ───────── Renk seçici ───────── */

const swatches = ['#111827', '#4f46e5', '#2563eb', '#0891b2', '#059669', '#65a30d', '#ca8a04', '#ea580c', '#dc2626', '#db2777', '#9333ea', '#64748b'];

/** Renk seçici: hazır paletten ya da HEX koduyla. */
export function ColorPicker({ value, onChange, label }: { value: string; onChange: (v: string) => void; label?: string }) {
  const id = useId();
  const valid = /^#[0-9a-f]{6}$/i.test(value);
  return (
    <Field label={label} id={id}>
      <div className="flex flex-col gap-3">
        <div className="grid w-fit grid-cols-6 gap-1.5">
          {swatches.map((c) => (
            <button key={c} type="button" aria-label={c} aria-pressed={value.toLowerCase() === c} onClick={() => onChange(c)}
              className={cn('grid size-7 place-items-center rounded-md ring-1 ring-black/10 ring-inset', value.toLowerCase() === c && 'outline-2 outline-offset-2 outline-accent')} style={{ background: c }}>
              {value.toLowerCase() === c && <Check className="size-3.5 text-white" strokeWidth={2.5} />}
            </button>
          ))}
        </div>
        <div className={cn(fieldShell, 'h-9 w-44 gap-2 pr-1 pl-1')}>
          <label className="relative size-7 shrink-0 cursor-pointer overflow-hidden rounded-xs ring-1 ring-black/10 ring-inset" style={{ background: valid ? value : 'transparent' }}>
            <input type="color" value={valid ? value : '#000000'} onChange={(e) => onChange(e.target.value)} className="absolute inset-0 opacity-0" aria-label="Özel renk" />
          </label>
          <input id={id} value={value} onChange={(e) => onChange(e.target.value)} spellCheck={false} maxLength={7}
            className={cn('h-full min-w-0 flex-1 bg-transparent font-mono text-subheadline uppercase outline-none', !valid && 'text-danger')} />
        </div>
      </div>
    </Field>
  );
}

/* ───────── Dosya yükleme ───────── */

export type UploadFile = { name: string; size: number; progress: number };

/** Dosya bırakma alanı: sürükle-bırak ya da tıklayıp seç; yükleme ilerlemesi listelenir. */
export function FileDrop({ files, onFiles, onRemove, accept, hint = 'PNG, JPG ya da PDF · en çok 10 MB' }: {
  files: UploadFile[]; onFiles: (f: File[]) => void; onRemove: (name: string) => void; accept?: string; hint?: string;
}) {
  const [drag, setDrag] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const size = (b: number) => (b > 1e6 ? `${(b / 1e6).toLocaleString('tr-TR', { maximumFractionDigits: 1 })} MB` : `${Math.max(1, Math.round(b / 1e3))} KB`);
  return (
    <div className="flex flex-col gap-3">
      <button type="button" onClick={() => input.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); onFiles([...e.dataTransfer.files]); }}
        className={cn('flex flex-col items-center gap-2 rounded-lg border border-dashed px-6 py-8 text-center transition-colors',
          drag ? 'border-accent bg-accent-tint' : 'border-border-strong bg-bg-grouped hover:border-label-tertiary')}>
        <span className="grid size-10 place-items-center rounded-lg border border-separator bg-bg-grouped-secondary shadow-sm"><UploadCloud className="size-5 text-label-secondary" strokeWidth={1.5} /></span>
        <span className="text-subheadline"><span className="font-medium text-accent">Dosya seçin</span> ya da buraya sürükleyin</span>
        <span className="text-footnote text-label-tertiary">{hint}</span>
      </button>
      <input ref={input} type="file" multiple accept={accept} hidden onChange={(e) => { onFiles([...(e.target.files ?? [])]); e.target.value = ''; }} />
      {files.length > 0 && (
        <ul className="flex flex-col gap-2">
          {files.map((f) => (
            <li key={f.name} className="flex items-center gap-3 rounded-md border border-separator bg-bg-grouped-secondary px-3 py-2.5">
              <FileText className="size-5 shrink-0 text-label-tertiary" strokeWidth={1.5} />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="truncate text-subheadline font-medium">{f.name}</p>
                  <span className="shrink-0 text-caption1 text-label-tertiary tabular-nums">{f.progress < 100 ? `${f.progress}%` : size(f.size)}</span>
                </div>
                <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-fill-tertiary">
                  <div className={cn('h-full rounded-full transition-[width] duration-300', f.progress < 100 ? 'bg-accent' : 'bg-success')} style={{ width: `${f.progress}%` }} />
                </div>
              </div>
              <button type="button" aria-label={`${f.name} kaldır`} onClick={() => onRemove(f.name)} className="grid size-7 place-items-center rounded-md text-label-tertiary hover:bg-fill-tertiary hover:text-label"><X className="size-4" strokeWidth={1.5} /></button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
