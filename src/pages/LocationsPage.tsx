import { useMemo, useState } from 'react';
import { Clock, Package, Plus, Search, Store, Truck, Warehouse, type LucideIcon } from 'lucide-react';
import { Badge, Button, GeoMap, PageHeader, Progress, Tabs, type MapMarker, type MapTone } from '@/components/ui';
import { cn } from '@/lib/cn';
import { useToast } from '@/lib/toast';

type Kind = 'store' | 'depot' | 'pickup';
type State = 'open' | 'busy' | 'closed';
type Location = {
  id: string; name: string; kind: Kind; district: string; city: string; lng: number; lat: number;
  state: State; hours: string; stock: number; ordersToday: number; staff: number;
};

const kindMeta: Record<Kind, { label: string; icon: LucideIcon }> = {
  store: { label: 'Mağaza', icon: Store },
  depot: { label: 'Depo', icon: Warehouse },
  pickup: { label: 'Teslim noktası', icon: Package },
};
const stateMeta: Record<State, { label: string; tone: MapTone; badge: 'success' | 'warning' | 'gray' }> = {
  open: { label: 'Açık', tone: 'success', badge: 'success' },
  busy: { label: 'Yoğun', tone: 'warning', badge: 'warning' },
  closed: { label: 'Kapalı', tone: 'gray', badge: 'gray' },
};

const locations: Location[] = [
  { id: 'galata', name: 'Galata Mağazası', kind: 'store', district: 'Beyoğlu', city: 'İstanbul', lng: 28.9741, lat: 41.0256, state: 'busy', hours: '10:00–22:00', stock: 82, ordersToday: 46, staff: 7 },
  { id: 'levent', name: 'Levent Kanyon', kind: 'store', district: 'Beşiktaş', city: 'İstanbul', lng: 29.0108, lat: 41.0789, state: 'open', hours: '10:00–22:00', stock: 64, ordersToday: 31, staff: 9 },
  { id: 'kadikoy', name: 'Moda Teslim Noktası', kind: 'pickup', district: 'Kadıköy', city: 'İstanbul', lng: 29.0261, lat: 40.9862, state: 'open', hours: '08:00–20:00', stock: 0, ordersToday: 58, staff: 2 },
  { id: 'tuzla', name: 'Tuzla Ana Depo', kind: 'depot', district: 'Tuzla', city: 'İstanbul', lng: 29.3061, lat: 40.8318, state: 'open', hours: '7/24', stock: 91, ordersToday: 412, staff: 34 },
  { id: 'atasehir', name: 'Ataşehir Mağazası', kind: 'store', district: 'Ataşehir', city: 'İstanbul', lng: 29.1244, lat: 40.9923, state: 'closed', hours: 'Bakımda', stock: 23, ordersToday: 0, staff: 0 },
  { id: 'ankara', name: 'Ankara Depo', kind: 'depot', district: 'Sincan', city: 'Ankara', lng: 32.5739, lat: 39.9668, state: 'busy', hours: '7/24', stock: 37, ordersToday: 188, staff: 21 },
  { id: 'izmir', name: 'Alsancak Mağazası', kind: 'store', district: 'Konak', city: 'İzmir', lng: 27.1428, lat: 38.4375, state: 'open', hours: '10:00–21:00', stock: 71, ordersToday: 27, staff: 6 },
  { id: 'bursa', name: 'Nilüfer Teslim Noktası', kind: 'pickup', district: 'Nilüfer', city: 'Bursa', lng: 28.9789, lat: 40.2163, state: 'open', hours: '09:00–19:00', stock: 0, ordersToday: 19, staff: 2 },
  { id: 'antalya', name: 'Antalya Mağazası', kind: 'store', district: 'Muratpaşa', city: 'Antalya', lng: 30.7133, lat: 36.8865, state: 'open', hours: '10:00–22:00', stock: 55, ordersToday: 22, staff: 5 },
];

/** Mağaza, depo ve teslim noktaları: solda filtrelenebilir liste, sağda eşzamanlı 3B harita. */
export function LocationsPage() {
  const toast = useToast();
  const [kind, setKind] = useState<'all' | Kind>('all');
  const [q, setQ] = useState('');
  const [selected, setSelected] = useState<string | null>(null);

  const list = useMemo(() => locations.filter((l) =>
    (kind === 'all' || l.kind === kind) && `${l.name} ${l.district} ${l.city}`.toLocaleLowerCase('tr').includes(q.toLocaleLowerCase('tr'))), [kind, q]);

  const markers = useMemo<MapMarker[]>(() => list.map((l) => ({
    id: l.id, lng: l.lng, lat: l.lat, title: l.name, tone: stateMeta[l.state].tone, pulse: l.state === 'busy',
    subtitle: `${kindMeta[l.kind].label} · ${l.district}, ${l.city}`, badge: stateMeta[l.state].label,
    body: (
      <div className="grid grid-cols-3 gap-2 border-t border-separator pt-2 text-center">
        <div><p className="text-subheadline font-semibold tabular-nums">{l.ordersToday}</p><p className="text-caption2 text-label-tertiary">Sipariş</p></div>
        <div><p className="text-subheadline font-semibold tabular-nums">{l.kind === 'pickup' ? '—' : `%${l.stock}`}</p><p className="text-caption2 text-label-tertiary">Stok</p></div>
        <div><p className="text-subheadline font-semibold tabular-nums">{l.staff}</p><p className="text-caption2 text-label-tertiary">Personel</p></div>
      </div>
    ),
  })), [list]);

  const count = (k: Kind) => locations.filter((l) => l.kind === k).length;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Mağazalar ve depolar" subtitle="Satış noktaları, depolar ve teslim noktaları; harita listeyle eşzamanlı."
        actions={<Button icon={Plus} onClick={() => toast({ title: 'Yeni konum formu yakında', tone: 'info' })}>Konum ekle</Button>} />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,420px)_1fr]">
        <div className="flex min-w-0 flex-col gap-4">
          <div className="flex h-9 items-center gap-2 rounded-md border border-border-strong bg-bg-grouped-secondary px-2.5 shadow-sm focus-within:border-accent focus-within:ring-3 focus-within:ring-accent/15">
            <Search className="size-4 text-label-tertiary" strokeWidth={1.5} />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Konum, ilçe ya da şehir ara" aria-label="Konum ara"
              className="h-full min-w-0 flex-1 bg-transparent text-subheadline outline-none placeholder:text-label-tertiary" />
          </div>
          <Tabs value={kind} onChange={setKind} variant="pill" items={[
            { value: 'all', label: 'Tümü', count: locations.length },
            { value: 'store', label: 'Mağaza', count: count('store') },
            { value: 'depot', label: 'Depo', count: count('depot') },
            { value: 'pickup', label: 'Teslim', count: count('pickup') },
          ]} />

          <ul className="flex flex-col gap-2">
            {list.map((l) => {
              const K = kindMeta[l.kind].icon;
              const active = selected === l.id;
              return (
                <li key={l.id}>
                  <button type="button" onClick={() => setSelected(active ? null : l.id)} aria-pressed={active}
                    className={cn('w-full rounded-lg border bg-bg-grouped-secondary p-4 text-left shadow-sm transition-colors',
                      active ? 'border-accent ring-3 ring-accent/15' : 'border-separator hover:border-border-strong')}>
                    <div className="flex items-start gap-3">
                      <span className="grid size-9 shrink-0 place-items-center rounded-md border border-separator bg-bg-grouped"><K className="size-[18px] text-label-secondary" strokeWidth={1.5} /></span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="truncate text-subheadline font-semibold">{l.name}</p>
                          <Badge tone={stateMeta[l.state].badge} dot>{stateMeta[l.state].label}</Badge>
                        </div>
                        <p className="text-footnote text-label-secondary">{kindMeta[l.kind].label} · {l.district}, {l.city}</p>
                        <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-footnote text-label-secondary">
                          <span className="flex items-center gap-1.5"><Clock className="size-3.5" strokeWidth={1.5} />{l.hours}</span>
                          <span className="flex items-center gap-1.5 tabular-nums"><Truck className="size-3.5" strokeWidth={1.5} />{l.ordersToday} sipariş bugün</span>
                        </div>
                        {l.kind !== 'pickup' && (
                          <div className="mt-2.5 flex items-center gap-2">
                            <Progress size="sm" value={l.stock} tone={l.stock < 40 ? 'warning' : 'accent'} className="flex-1" />
                            <span className="w-16 text-right text-caption1 text-label-secondary tabular-nums">Stok %{l.stock}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </button>
                </li>
              );
            })}
            {list.length === 0 && <li className="rounded-lg border border-dashed border-border-strong p-8 text-center text-subheadline text-label-secondary">Eşleşen konum yok.</li>}
          </ul>
        </div>

        <div className="xl:sticky xl:top-20 xl:h-fit">
          <GeoMap initial={{ lng: 30.4, lat: 39.6, zoom: 5.2 }} markers={markers} selected={selected} onSelect={setSelected}
            flyZoom={15.4} height="min(640px, calc(100vh - 7rem))" />
        </div>
      </div>
    </div>
  );
}
