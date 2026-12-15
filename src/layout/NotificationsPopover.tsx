import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, BellOff, CheckCheck, Server, ShieldAlert, ShoppingBag, UserPlus, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/cn';
import { Tabs } from '@/components/ui';
import { notifications as seed, relTime, type Notification } from '@/data/mock';

const kind: Record<Notification['kind'], { icon: LucideIcon; cls: string }> = {
  order: { icon: ShoppingBag, cls: 'text-label-secondary' },
  user: { icon: UserPlus, cls: 'text-label-secondary' },
  system: { icon: Server, cls: 'text-label-secondary' },
  security: { icon: ShieldAlert, cls: 'text-danger' },
};

/** Zil düğmesi + bildirim kutusu: sekmeler, okunmamış noktası, tümünü okundu yap, tümünü gör. */
export function NotificationsPopover() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState(seed);
  const [tab, setTab] = useState<'all' | 'unread'>('all');
  const ref = useRef<HTMLDivElement>(null);
  const unread = items.filter((n) => !n.read).length;
  const shown = tab === 'unread' ? items.filter((n) => !n.read) : items;

  useEffect(() => {
    if (!open) return;
    const on = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const key = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', on);
    document.addEventListener('keydown', key);
    return () => { document.removeEventListener('mousedown', on); document.removeEventListener('keydown', key); };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button type="button" aria-label={`Bildirimler${unread ? ` (${unread} okunmamış)` : ''}`} title="Bildirimler" aria-expanded={open} onClick={() => setOpen((o) => !o)}
        className={cn('relative grid size-8 place-items-center rounded-md text-label-secondary transition-colors hover:bg-fill-tertiary hover:text-label', open && 'bg-fill-tertiary text-label')}>
        <Bell className="size-[18px]" strokeWidth={1.5} />
        {unread > 0 && <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-accent ring-2 ring-bg-grouped" />}
      </button>

      {open && (
        <div role="dialog" aria-label="Bildirimler"
          className="glass fixed inset-x-3 top-16 z-50 flex animate-pop-in flex-col overflow-hidden rounded-lg sm:absolute sm:inset-x-auto sm:top-full sm:right-0 sm:mt-1.5 sm:w-[380px]">
          <div className="flex items-center gap-2 px-4 pt-3">
            <h2 className="flex-1 text-headline font-semibold">Bildirimler</h2>
            <button type="button" disabled={!unread} onClick={() => setItems((s) => s.map((n) => ({ ...n, read: true })))}
              className="inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-footnote font-medium text-label-secondary hover:bg-fill-tertiary hover:text-label disabled:opacity-40">
              <CheckCheck className="size-3.5" strokeWidth={1.75} />Tümünü okundu yap
            </button>
          </div>
          <Tabs className="mt-1 px-2" value={tab} onChange={setTab} items={[{ value: 'all', label: 'Tümü', count: items.length }, { value: 'unread', label: 'Okunmamış', count: unread }]} />
          <ul className="max-h-[min(420px,60vh)] overflow-y-auto">
            {shown.map((n) => {
              const k = kind[n.kind];
              return (
                <li key={n.id}>
                  <button type="button" onClick={() => setItems((s) => s.map((x) => (x.id === n.id ? { ...x, read: true } : x)))}
                    className="flex w-full items-start gap-3 border-b border-separator px-4 py-3 text-left transition-colors hover:bg-fill-quaternary">
                    <span className={cn('grid size-8 shrink-0 place-items-center rounded-full border border-separator bg-bg-grouped', k.cls)}>
                      <k.icon className="size-4" strokeWidth={1.5} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline gap-2">
                        <span className={cn('flex-1 truncate text-subheadline', n.read ? 'text-label-secondary' : 'font-medium')}>{n.title}</span>
                        <span className="shrink-0 text-caption1 text-label-tertiary">{relTime(n.at)}</span>
                      </span>
                      <span className="mt-0.5 line-clamp-2 block text-footnote text-label-secondary">{n.body}</span>
                    </span>
                    <span className={cn('mt-2 size-2 shrink-0 rounded-full', n.read ? 'bg-transparent' : 'bg-accent')} aria-label={n.read ? undefined : 'Okunmamış'} />
                  </button>
                </li>
              );
            })}
            {shown.length === 0 && (
              <li className="flex flex-col items-center gap-2 px-6 py-10 text-center">
                <BellOff className="size-6 text-label-tertiary" strokeWidth={1.5} />
                <p className="text-subheadline font-medium">Okunmamış bildirim yok</p>
                <p className="text-footnote text-label-secondary">Yeni bir şey olduğunda burada göreceksiniz.</p>
              </li>
            )}
          </ul>
          <Link to="/notifications" onClick={() => setOpen(false)} className="block bg-bg-grouped px-4 py-2.5 text-center text-subheadline font-medium text-accent hover:underline">
            Tüm bildirimleri gör
          </Link>
        </div>
      )}
    </div>
  );
}
