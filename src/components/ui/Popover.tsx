import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/cn';
import type { MenuItem } from './Overlay';

/* ───────── Ortak: dışarı tıklayınca / Esc ile kapat ───────── */

function useDismiss(open: boolean, ref: React.RefObject<HTMLElement | null>, close: () => void) {
  useEffect(() => {
    if (!open) return;
    const down = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) close(); };
    const key = (e: KeyboardEvent) => e.key === 'Escape' && close();
    document.addEventListener('mousedown', down);
    document.addEventListener('keydown', key);
    return () => { document.removeEventListener('mousedown', down); document.removeEventListener('keydown', key); };
  }, [open, ref, close]);
}

type Side = 'top' | 'bottom' | 'left' | 'right';
const sidePos: Record<Side, string> = {
  top: 'bottom-full left-1/2 mb-2 -translate-x-1/2',
  bottom: 'top-full left-1/2 mt-2 -translate-x-1/2',
  left: 'right-full top-1/2 mr-2 -translate-y-1/2',
  right: 'left-full top-1/2 ml-2 -translate-y-1/2',
};

/* ───────── İpucu ───────── */

/** İpucu: üstüne gelince ya da odaklanınca kısa açıklama. Koyu, küçük, gecikmeli. */
export function Tooltip({ content, side = 'top', children, kbd }: { content: ReactNode; side?: Side; children: ReactNode; kbd?: string }) {
  const id = useId();
  return (
    <span className="group/tt relative inline-flex" aria-describedby={id}>
      {children}
      <span id={id} role="tooltip"
        className={cn('pointer-events-none absolute z-50 inline-flex items-center gap-2 rounded-md bg-[#111827] px-2 py-1 text-footnote font-medium whitespace-nowrap text-white opacity-0 shadow-md transition-opacity delay-0 duration-100 group-focus-within/tt:opacity-100 group-hover/tt:opacity-100 group-hover/tt:delay-300 dark:bg-[#e5e7eb] dark:text-[#0f1115]', sidePos[side])}>
        {content}
        {kbd && <kbd className="rounded-xs bg-white/15 px-1 font-mono text-[10px] dark:bg-black/10">{kbd}</kbd>}
      </span>
    </span>
  );
}

/* ───────── Açılır kutu ───────── */

/** Açılır kutu: tetikleyiciye tıklayınca altında içerik kartı. */
export function Popover({ trigger, children, align = 'start', width = 288, className }: {
  trigger: (p: { onClick: () => void; 'aria-expanded': boolean }) => ReactNode; children: ReactNode | ((close: () => void) => ReactNode);
  align?: 'start' | 'end' | 'center'; width?: number; className?: string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const close = () => setOpen(false);
  useDismiss(open, ref, close);
  return (
    <div ref={ref} className="relative inline-block">
      {trigger({ onClick: () => setOpen((o) => !o), 'aria-expanded': open })}
      {open && (
        <div role="dialog" style={{ width }}
          className={cn('glass absolute top-full z-50 mt-1.5 animate-pop-in rounded-lg p-4', align === 'end' ? 'right-0' : align === 'center' ? 'left-1/2 -translate-x-1/2' : 'left-0', className)}>
          {typeof children === 'function' ? children(close) : children}
        </div>
      )}
    </div>
  );
}

/* ───────── Üstüne gelince kart ───────── */

/** Üstüne gelince kart: bağlantı / kullanıcı adı üstünde kısa önizleme. */
export function HoverCard({ trigger, children, width = 300 }: { trigger: ReactNode; children: ReactNode; width?: number }) {
  const [open, setOpen] = useState(false);
  const t = useRef<ReturnType<typeof setTimeout>>(undefined);
  const enter = () => { clearTimeout(t.current); t.current = setTimeout(() => setOpen(true), 350); };
  const leave = () => { clearTimeout(t.current); t.current = setTimeout(() => setOpen(false), 150); };
  return (
    <span className="relative inline-block" onMouseEnter={enter} onMouseLeave={leave} onFocus={enter} onBlur={leave}>
      {trigger}
      {open && (
        <div className="glass absolute top-full left-0 z-50 mt-2 animate-pop-in rounded-lg p-4" style={{ width }}>{children}</div>
      )}
    </span>
  );
}

/* ───────── Sağ tık menüsü ───────── */

/** Sağ tık menüsü: alana sağ tıklayınca imlecin yerinde açılır. */
export function ContextMenu({ items, children, className }: { items: MenuItem[]; children: ReactNode; className?: string }) {
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const close = () => setPos(null);
  useDismiss(pos != null, ref, close);
  useEffect(() => {
    if (!pos) return;
    window.addEventListener('scroll', close, true);
    return () => window.removeEventListener('scroll', close, true);
  }, [pos]);
  return (
    <div className={className} onContextMenu={(e) => { e.preventDefault(); setPos({ x: Math.min(e.clientX, innerWidth - 220), y: Math.min(e.clientY, innerHeight - items.length * 34 - 16) }); }}>
      {children}
      {pos && createPortal(
        <div ref={ref} role="menu" className="glass fixed z-[100] min-w-48 animate-pop-in rounded-lg p-1" style={{ left: pos.x, top: pos.y }}>
          {items.map((it, i) => it === 'divider' ? <div key={i} className="-mx-1 my-1 border-t border-separator" /> : (
            <button key={i} type="button" role="menuitem" onClick={() => { close(); it.onSelect(); }}
              className={cn('flex h-8 w-full items-center gap-2.5 rounded-md px-2 text-left text-subheadline hover:bg-fill-tertiary', it.destructive && 'text-danger')}>
              {it.icon && <it.icon className={cn('size-4', !it.destructive && 'text-label-tertiary')} strokeWidth={1.5} />}
              <span className="flex-1">{it.label}</span>
            </button>
          ))}
        </div>,
        document.body,
      )}
    </div>
  );
}

/* ───────── Akordeon / açılır bölüm ───────── */

/** Yükseklik animasyonlu aç / kapa. */
export function Collapsible({ open, children }: { open: boolean; children: ReactNode }) {
  return (
    <div className={cn('grid transition-[grid-template-rows] duration-250 ease-spring', open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]')} inert={!open}>
      <div className="min-h-0 overflow-hidden">{children}</div>
    </div>
  );
}

/** Akordeon: başlığa tıklayınca açılan bölümler. `multiple` ile birden çok bölüm açık kalabilir. */
export function Accordion({ items, multiple, defaultOpen = [], className }: {
  items: { id: string; title: ReactNode; content: ReactNode }[]; multiple?: boolean; defaultOpen?: string[]; className?: string;
}) {
  const [open, setOpen] = useState<string[]>(defaultOpen);
  const toggle = (id: string) => setOpen((o) => (o.includes(id) ? o.filter((x) => x !== id) : multiple ? [...o, id] : [id]));
  return (
    <div className={cn('divide-y divide-separator', className)}>
      {items.map((it) => {
        const isOpen = open.includes(it.id);
        return (
          <div key={it.id}>
            <button type="button" aria-expanded={isOpen} onClick={() => toggle(it.id)}
              className="flex w-full items-center gap-3 py-3.5 text-left text-subheadline font-medium transition-colors hover:text-accent">
              <span className="flex-1">{it.title}</span>
              <ChevronDown className={cn('size-4 shrink-0 text-label-tertiary transition-transform duration-200', isOpen && 'rotate-180')} strokeWidth={1.5} />
            </button>
            <Collapsible open={isOpen}><div className="pb-4 text-subheadline text-label-secondary">{it.content}</div></Collapsible>
          </div>
        );
      })}
    </div>
  );
}
