import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/cn';
import { IconButton } from './Button';

function useEscape(open: boolean, onClose: () => void) {
  useEffect(() => {
    if (!open) return;
    const on = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', on);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', on); document.body.style.overflow = prev; };
  }, [open, onClose]);
}

/** Ortada açılan modal: düz yüzey, 1px kenar, 12px köşe. */
export function Modal({ open, onClose, title, children, footer, size = 'md' }: { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode; size?: 'sm' | 'md' | 'lg' }) {
  useEscape(open, onClose);
  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-[90] grid place-items-end sm:place-items-center sm:p-6" role="dialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 animate-fade-in bg-overlay" onClick={onClose} />
      <div className={cn('relative flex max-h-[92vh] w-full animate-slide-up flex-col overflow-hidden rounded-t-2xl border border-separator bg-bg-grouped-secondary shadow-xl sm:animate-pop-in sm:rounded-2xl',
        { sm: 'sm:max-w-sm', md: 'sm:max-w-lg', lg: 'sm:max-w-2xl' }[size])}>
        <div className="flex items-center gap-3 border-b border-separator px-5 py-3.5">
          <h2 className="flex-1 text-headline font-semibold">{title}</h2>
          <IconButton icon={X} label="Kapat" size="sm" variant="plain" onClick={onClose} />
        </div>
        <div className="flex-1 overflow-auto p-5">{children}</div>
        {footer && <div className="flex justify-end gap-2 border-t border-separator bg-bg-grouped px-5 py-3">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}

/** Sağdan kayan ayrıntı paneli. */
export function Drawer({ open, onClose, title, children, footer }: { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode }) {
  useEscape(open, onClose);
  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-[90]" role="dialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 animate-fade-in bg-overlay" onClick={onClose} />
      <aside className="absolute inset-y-0 right-0 flex w-[min(460px,100%)] flex-col overflow-hidden border-l border-separator bg-bg-grouped-secondary shadow-xl [animation:slide-in-right_220ms_var(--ease-spring)]">
        <div className="flex h-14 shrink-0 items-center gap-3 border-b border-separator px-5">
          <h2 className="flex-1 truncate text-headline font-semibold">{title}</h2>
          <IconButton icon={X} label="Kapat" size="sm" variant="plain" onClick={onClose} />
        </div>
        <div className="flex-1 overflow-auto p-5">{children}</div>
        {footer && <div className="flex gap-2 border-t border-separator bg-bg-grouped px-5 py-3">{footer}</div>}
      </aside>
    </div>,
    document.body,
  );
}

/** Onay penceresi: başlık, mesaj, sağa yaslı düğmeler. */
export function Alert({ open, title, message, confirmLabel = 'Tamam', cancelLabel = 'Vazgeç', destructive, onConfirm, onClose }: {
  open: boolean; title: string; message?: string; confirmLabel?: string; cancelLabel?: string; destructive?: boolean; onConfirm: () => void; onClose: () => void;
}) {
  useEscape(open, onClose);
  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-[95] grid place-items-center p-6" role="alertdialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 animate-fade-in bg-overlay" onClick={onClose} />
      <div className="glass-thick relative w-full max-w-[400px] animate-pop-in overflow-hidden rounded-2xl">
        <div className="p-5">
          <p className="text-headline font-semibold">{title}</p>
          {message && <p className="mt-1.5 text-subheadline text-label-secondary">{message}</p>}
        </div>
        <div className="flex justify-end gap-2 border-t border-separator bg-bg-grouped px-5 py-3">
          <button type="button" onClick={onClose} className="h-8 rounded-md border border-border-strong bg-bg-grouped-secondary px-3 text-subheadline font-medium transition-colors hover:bg-fill-tertiary">{cancelLabel}</button>
          <button type="button" onClick={() => { onConfirm(); onClose(); }} className={cn('h-8 rounded-md px-3 text-subheadline font-medium transition-opacity hover:opacity-90', destructive ? 'bg-danger text-white' : 'bg-primary text-on-primary')}>{confirmLabel}</button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

export type MenuItem = { label: string; icon?: LucideIcon; onSelect: () => void; destructive?: boolean } | 'divider';

/** Bağlam menüsü: düz yüzey, 1px kenar, 8px köşe. */
export function Menu({ trigger, items, align = 'end' }: { trigger: (p: { onClick: () => void; 'aria-expanded': boolean }) => ReactNode; items: MenuItem[]; align?: 'start' | 'end' }) {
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
  return (
    <div ref={ref} className="relative inline-block">
      {trigger({ onClick: () => setOpen((o) => !o), 'aria-expanded': open })}
      {open && (
        <div role="menu" className={cn('glass absolute top-full z-50 mt-1.5 min-w-48 origin-top animate-pop-in overflow-hidden rounded-lg p-1', align === 'end' ? 'right-0' : 'left-0')}>
          {items.map((it, i) => it === 'divider' ? <div key={i} className="-mx-1 my-1 border-t border-separator" /> : (
            <button key={i} role="menuitem" type="button" onClick={() => { setOpen(false); it.onSelect(); }}
              className={cn('flex h-8 w-full items-center gap-2.5 rounded-md px-2 text-left text-subheadline transition-colors hover:bg-fill-tertiary', it.destructive && 'text-danger')}>
              {it.icon && <it.icon className={cn('size-4', !it.destructive && 'text-label-tertiary')} strokeWidth={1.5} />}
              <span className="flex-1">{it.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
