import { useEffect, useRef, useState } from 'react';
import { Check, Eye, Monitor, Moon, SunMedium, Sunset } from 'lucide-react';
import { cn } from '@/lib/cn';
import { accents, useTheme, type AccentKey, type ColorMode } from '@/lib/theme';

const modes: { value: ColorMode; label: string; icon: typeof Moon }[] = [
  { value: 'light', label: 'Açık', icon: SunMedium },
  { value: 'warm', label: 'Gece', icon: Sunset },
  { value: 'dark', label: 'Koyu', icon: Moon },
  { value: 'system', label: 'Sistem', icon: Monitor },
];

/** Görünüm menüsü: tek ikon düğme; içinde açık/koyu/sistem ve marka rengi. */
export function AccentPicker() {
  const { accent, setAccent, resolved, colorMode, setColorMode, palette, colorBlind, setColorBlind } = useTheme();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const on = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const key = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', on);
    document.addEventListener('keydown', key);
    return () => { document.removeEventListener('mousedown', on); document.removeEventListener('keydown', key); };
  }, [open]);

  const Current = palette === 'dark' ? Moon : palette === 'warm' ? Sunset : SunMedium;

  return (
    <div ref={ref} className="relative">
      <button type="button" aria-label="Görünüm" title="Görünüm" aria-expanded={open} onClick={() => setOpen((o) => !o)}
        className={cn('pressable grid size-8 place-items-center rounded-md text-label-secondary hover:bg-fill-tertiary hover:text-label', open && 'bg-fill-tertiary text-label')}>
        <Current className="size-[18px]" strokeWidth={1.5} />
      </button>
      {open && (
        <div className="glass absolute top-full right-0 z-50 mt-1.5 w-60 origin-top-right animate-pop-in rounded-lg p-1.5">
          <p className="px-2 pt-1.5 pb-1 text-caption2 font-medium text-label-tertiary">Tema</p>
          {modes.map((m) => (
            <button key={m.value} type="button" onClick={() => setColorMode(m.value)}
              className="flex h-8 w-full items-center gap-2.5 rounded-md px-2 text-subheadline hover:bg-fill-tertiary">
              <m.icon className="size-4 text-label-secondary" strokeWidth={1.5} />
              <span className="flex-1 text-left">{m.label}</span>
              {colorMode === m.value && <Check className="size-4 text-accent" strokeWidth={2} />}
            </button>
          ))}
          <div className="my-1.5 border-t border-separator" />
          <p className="px-2 pt-1 pb-1 text-caption2 font-medium text-label-tertiary">Erişilebilirlik</p>
          <button type="button" role="switch" aria-checked={colorBlind} onClick={() => setColorBlind(!colorBlind)}
            className="flex h-8 w-full items-center gap-2.5 rounded-md px-2 text-left text-subheadline hover:bg-fill-tertiary">
            <Eye className="size-4 shrink-0 text-label-secondary" strokeWidth={1.5} />
            <span className="flex-1">Renk Körlüğü</span>
            <span className={cn('relative h-5 w-8 shrink-0 rounded-full transition-colors', colorBlind ? 'bg-accent' : 'bg-fill')}>
              <span className={cn('absolute top-0.5 size-4 rounded-full bg-white shadow-sm transition-[left]', colorBlind ? 'left-3.5' : 'left-0.5')} />
            </span>
          </button>
          <div className="my-1.5 border-t border-separator" />
          <p className="px-2 pt-1 pb-1 text-caption2 font-medium text-label-tertiary">Marka rengi</p>
          {(Object.keys(accents) as AccentKey[]).map((k) => (
            <button key={k} type="button" onClick={() => setAccent(k)} aria-pressed={k === accent}
              className="flex h-8 w-full items-center gap-2.5 rounded-md px-2 text-subheadline hover:bg-fill-tertiary">
              <span className="size-3.5 rounded-full" style={{ background: accents[k][resolved] }} />
              <span className="flex-1 text-left">{accents[k].name}</span>
              {k === accent && <Check className="size-4 text-accent" strokeWidth={2} />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
