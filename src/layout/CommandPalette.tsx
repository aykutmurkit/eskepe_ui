import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { CornerDownLeft, Eye, Moon, Search, Sun, Sunset, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/cn';
import { useTheme } from '@/lib/theme';
import { flatNav } from './nav';

type Cmd = { id: string; title: string; group: string; icon: LucideIcon; hint?: string; run: () => void };

/** ⌘K / Ctrl+K komut paleti: sayfalar ve hızlı eylemler. */
export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const nav = useNavigate();
  const { resolved, setColorMode, palette, colorBlind, setColorBlind } = useTheme();
  const [q, setQ] = useState('');
  const [idx, setIdx] = useState(0);
  const listRef = useRef<HTMLUListElement>(null);

  const all = useMemo<Cmd[]>(() => [
    ...flatNav.map((n) => ({ id: n.to, title: n.title, group: n.group, icon: n.icon, hint: n.description, run: () => nav(n.to) })),
    { id: 'theme', title: resolved === 'dark' ? 'Açık moda geç' : 'Koyu moda geç', group: 'Eylemler', icon: resolved === 'dark' ? Sun : Moon, run: () => setColorMode(resolved === 'dark' ? 'light' : 'dark') },
    { id: 'warm', title: palette === 'warm' ? 'Gece modundan çık' : 'Gece moduna geç', group: 'Eylemler', icon: Sunset, run: () => setColorMode(palette === 'warm' ? 'light' : 'warm') },
    { id: 'cvd', title: colorBlind ? 'Renk Körlüğü modunu kapat' : 'Renk Körlüğü modunu aç', group: 'Eylemler', icon: Eye, run: () => setColorBlind(!colorBlind) },
  ], [nav, resolved, setColorMode, palette, colorBlind, setColorBlind]);

  const items = useMemo(() => {
    const s = q.trim().toLocaleLowerCase('tr-TR');
    return s ? all.filter((c) => `${c.title} ${c.hint ?? ''} ${c.group}`.toLocaleLowerCase('tr-TR').includes(s)) : all;
  }, [q, all]);

  useEffect(() => { if (open) { setQ(''); setIdx(0); } }, [open]);
  useEffect(() => setIdx(0), [q]);
  useEffect(() => {
    listRef.current?.querySelector(`[data-idx="${idx}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [idx]);

  if (!open) return null;
  const run = (c?: Cmd) => { if (!c) return; onClose(); c.run(); };
  let lastGroup = '';

  return createPortal(
    <div className="fixed inset-0 z-[95] flex justify-center px-4 pt-[12vh]" role="dialog" aria-modal="true" aria-label="Komut paleti">
      <div className="absolute inset-0 animate-fade-in bg-overlay" onClick={onClose} />
      <div className="glass-thick relative flex h-fit max-h-[70vh] w-full max-w-xl animate-pop-in flex-col overflow-hidden rounded-2xl"
        onKeyDown={(e) => {
          if (e.key === 'Escape') onClose();
          else if (e.key === 'ArrowDown') { e.preventDefault(); setIdx((i) => Math.min(items.length - 1, i + 1)); }
          else if (e.key === 'ArrowUp') { e.preventDefault(); setIdx((i) => Math.max(0, i - 1)); }
          else if (e.key === 'Enter') run(items[idx]);
        }}>
        <div className="flex items-center gap-3 border-b border-separator px-4 py-3">
          <Search className="size-4 text-label-tertiary" strokeWidth={1.5} />
          <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Sayfa ya da eylem ara…" aria-label="Komut ara"
            className="flex-1 bg-transparent text-body outline-none placeholder:text-label-tertiary" />
          <kbd className="rounded-xs border border-separator px-1.5 font-mono text-[11px] leading-[18px] text-label-tertiary">esc</kbd>
        </div>
        <ul ref={listRef} className="overflow-auto p-1.5" role="listbox">
          {items.map((c, i) => {
            const head = c.group !== lastGroup ? (lastGroup = c.group) : null;
            return (
              <li key={c.id}>
                {head && <p className="px-2.5 pt-2.5 pb-1 text-caption2 font-medium text-label-tertiary">{head}</p>}
                <button type="button" data-idx={i} role="option" aria-selected={i === idx} onMouseMove={() => setIdx(i)} onClick={() => run(c)}
                  className={cn('flex w-full items-center gap-3 rounded-md px-2.5 py-1.5 text-left', i === idx && 'bg-fill-secondary')}>
                  <c.icon className={cn('size-4 shrink-0', i === idx ? 'text-accent' : 'text-label-tertiary')} strokeWidth={1.5} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-subheadline font-medium">{c.title}</span>
                    {c.hint && <span className="block truncate text-caption1 text-label-tertiary">{c.hint}</span>}
                  </span>
                  {i === idx && <CornerDownLeft className="size-3.5 text-label-tertiary" strokeWidth={1.5} />}
                </button>
              </li>
            );
          })}
          {items.length === 0 && <li className="px-3 py-8 text-center text-subheadline text-label-secondary">“{q}” için sonuç yok</li>}
        </ul>
      </div>
    </div>,
    document.body,
  );
}

export function useCommandPalette() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setOpen((o) => !o); }
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, []);
  return { open, setOpen };
}
