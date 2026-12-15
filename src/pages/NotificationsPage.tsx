import { useMemo, useState } from 'react';
import { BellOff, CheckCheck, Server, ShieldAlert, ShoppingBag, Trash2, UserPlus, type LucideIcon } from 'lucide-react';
import { Button, Card, EmptyState, IconButton, IconTile, PageHeader, Segmented, type Tone } from '@/components/ui';
import { notifications as seed, relTime, type Notification } from '@/data/mock';
import { cn } from '@/lib/cn';

const kind: Record<Notification['kind'], { icon: LucideIcon; tone: Tone }> = {
  order: { icon: ShoppingBag, tone: 'accent' },
  user: { icon: UserPlus, tone: 'purple' },
  system: { icon: Server, tone: 'gray' },
  security: { icon: ShieldAlert, tone: 'danger' },
};

export function NotificationsPage() {
  const [items, setItems] = useState(seed);
  const [tab, setTab] = useState<'all' | 'unread'>('all');
  const shown = useMemo(() => (tab === 'unread' ? items.filter((n) => !n.read) : items), [items, tab]);
  const unread = items.filter((n) => !n.read).length;

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <PageHeader title="Bildirimler" subtitle={unread ? `${unread} okunmamış` : 'Hepsi okundu'}
        actions={<Button variant="gray" icon={CheckCheck} disabled={!unread} onClick={() => setItems((s) => s.map((n) => ({ ...n, read: true })))}>Tümünü okundu yap</Button>} />
      <Segmented value={tab} onChange={setTab} className="w-full sm:w-80" options={[{ value: 'all', label: 'Tümü' }, { value: 'unread', label: `Okunmamış (${unread})` }]} />
      <Card padded={false}>
        {shown.length === 0 ? <EmptyState icon={BellOff} title="Bildirim yok" message="Yeni bir şey olduğunda burada göreceksiniz." /> : (
          <ul>
            {shown.map((n) => {
              const k = kind[n.kind];
              return (
                <li key={n.id} className="group flex items-start gap-3 py-3.5 pr-3 pl-4 transition-colors not-last:hairline-b hover:bg-fill-quaternary">
                  <span className={cn('mt-3 size-2 shrink-0 rounded-full', n.read ? 'bg-transparent' : 'bg-accent')} />
                  <IconTile icon={k.icon} tone={k.tone} />
                  <button type="button" className="min-w-0 flex-1 text-left" onClick={() => setItems((s) => s.map((x) => (x.id === n.id ? { ...x, read: !x.read } : x)))}>
                    <span className="flex items-baseline justify-between gap-2">
                      <span className={cn('text-subheadline', !n.read && 'font-semibold')}>{n.title}</span>
                      <span className="shrink-0 text-caption1 text-label-secondary">{relTime(n.at)}</span>
                    </span>
                    <span className="block text-footnote text-label-secondary">{n.body}</span>
                  </button>
                  <IconButton icon={Trash2} label="Sil" variant="plain" size="sm" className="opacity-0 group-hover:opacity-100 focus:opacity-100"
                    onClick={() => setItems((s) => s.filter((x) => x.id !== n.id))} />
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
}
