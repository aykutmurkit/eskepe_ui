import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import {
  Activity, Bike, History, Hexagon, Car, Clock, Gauge, Layers, MapPin, Maximize, Minimize, Navigation, Package, Pause, Phone, Play, Route, Ruler, Search, Send, Truck, Warehouse, X, type LucideIcon,
} from 'lucide-react';
import { Avatar, Badge, Button, CtrlBtn, IconButton, DensityLegend, GeoMap, Progress, Switch, Tabs, type MapDensity, type MapMarker, type MapRoute, type MapTone } from '@/components/ui';
import { cn } from '@/lib/cn';
import { useMediaQuery } from '@/lib/theme';
import { useToast } from '@/lib/toast';
import { RoutePanel, useRoutePlanner } from './RoutePlanner';
import { MapSearch, useFound } from './MapSearch';
import { HistoryPanel, HistoryPlayer, useTrackHistory } from './TrackHistory';
import { useMapDraw } from '@/lib/useMapDraw';
import { MeasureCard, type MeasureKind } from './MeasureTool';

/* ───────── Veri: Istanbul'da dağıtım araçları (deterministik, canlı ilerler) ───────── */

type VState = 'moving' | 'idle' | 'delayed' | 'offline';
type VKind = 'van' | 'car' | 'moto';
type Vehicle = {
  id: string; plate: string; driver: string; phone: string; kind: VKind; state: VState;
  route: [number, number][]; stops: string[]; progress: number; speed: number; delivered: number; total: number; depot: string;
};
type Depot = { id: string; name: string; lng: number; lat: number; vehicles: number; queue: number };

const depots: Depot[] = [
  { id: 'tuzla', name: 'Tuzla Ana Depo', lng: 29.3061, lat: 40.8318, vehicles: 8, queue: 214 },
  { id: 'ikitelli', name: 'İkitelli Aktarma', lng: 28.7951, lat: 41.0716, vehicles: 6, queue: 132 },
  { id: 'umraniye', name: 'Ümraniye Mikro Depo', lng: 29.1204, lat: 41.0256, vehicles: 4, queue: 61 },
];

/** Gerçek semt koordinatları: rotalar karada kalsın. */
const stopsGeo: { name: string; at: [number, number] }[] = [
  { name: 'Kadıköy Moda', at: [29.0263, 40.9842] }, { name: 'Beşiktaş Çarşı', at: [29.0056, 41.0430] }, { name: 'Levent Kanyon', at: [29.0108, 41.0789] },
  { name: 'Şişli Mecidiyeköy', at: [28.9952, 41.0672] }, { name: 'Üsküdar Meydan', at: [29.0153, 41.0260] }, { name: 'Ataşehir Batı', at: [29.1135, 40.9920] },
  { name: 'Bakırköy İncirli', at: [28.8722, 40.9905] }, { name: 'Maltepe Sahil', at: [29.1310, 40.9235] }, { name: 'Kartal Merkez', at: [29.1880, 40.8915] },
  { name: 'Pendik Marina', at: [29.2330, 40.8760] }, { name: 'Bağcılar Güneşli', at: [28.8235, 41.0420] }, { name: 'Esenyurt Cumhuriyet', at: [28.6760, 41.0300] },
  { name: 'Sarıyer İstinye', at: [29.0560, 41.1140] }, { name: 'Beykoz Kavacık', at: [29.0890, 41.0920] }, { name: 'Fatih Aksaray', at: [28.9515, 41.0115] },
  { name: 'Zeytinburnu Merkezefendi', at: [28.9180, 41.0040] }, { name: 'Ümraniye Çarşı', at: [29.1230, 41.0270] }, { name: 'Kağıthane Merkez', at: [28.9720, 41.0800] },
];
const drivers = ['Murat Demir', 'Elif Arslan', 'Can Yıldız', 'Zeynep Kaya', 'Burak Şahin', 'Selin Aydın', 'Emre Koç', 'Deniz Çelik', 'Kerem Öztürk', 'Ayşe Polat',
  'Mert Kılıç', 'Ece Doğan', 'Onur Aksoy', 'Gizem Er', 'Tolga Yalçın', 'İrem Taş', 'Serkan Uçar', 'Buse Kurt'];

// Basit tohumlu rastgele: her yenilemede aynı filo.
function rng(seed: number) { return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646; }

const fleet: Vehicle[] = (() => {
  const r = rng(42);
  const states: VState[] = ['moving', 'moving', 'moving', 'moving', 'moving', 'idle', 'idle', 'delayed', 'offline'];
  return drivers.map((driver, i) => {
    const depot = depots[i % depots.length]!;
    const n = 3 + Math.floor(r() * 3);
    // Depoya en yakın duraklardan başlayıp sırayla en yakın sonrakine giden kısa bir tur.
    const pool = [...stopsGeo].sort(() => r() - 0.5).slice(0, n + 3);
    const picked: typeof stopsGeo = [];
    let cur: [number, number] = [depot.lng, depot.lat];
    for (let k = 0; k < n; k++) {
      pool.sort((a, b) => Math.hypot(a.at[0] - cur[0], a.at[1] - cur[1]) - Math.hypot(b.at[0] - cur[0], b.at[1] - cur[1]));
      const next = pool.shift()!; picked.push(next); cur = next.at;
    }
    const route: [number, number][] = [[depot.lng, depot.lat], ...picked.map((p) => p.at)];
    const total = 8 + Math.floor(r() * 14);
    const state = states[i % states.length]!;
    return {
      id: `v${i + 1}`, plate: `34 ${String.fromCharCode(65 + (i % 26))}${String.fromCharCode(70 + ((i * 3) % 20))} ${100 + Math.floor(r() * 899)}`,
      driver, phone: `0532 ${100 + i * 7} ${10 + i} ${20 + i}`, kind: (['van', 'van', 'car', 'moto'] as VKind[])[i % 4]!, state,
      route, stops: picked.map((p) => p.name),
      progress: 0.15 + r() * 0.6, speed: state === 'moving' ? 18 + Math.floor(r() * 42) : 0,
      delivered: Math.floor(total * (0.2 + r() * 0.6)), total, depot: depot.name,
    };
  });
})();

/** Bugünkü siparişlerin konumları: semt sıcak noktaları çevresinde normal dağılım (deterministik). */
const orderPoints: [number, number, number][] = (() => {
  const r = rng(7);
  const gauss = () => { let u = 0, v = 0; while (!u) u = r(); while (!v) v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  const out: [number, number, number][] = [];
  stopsGeo.forEach((s, i) => {
    const n = 60 + ((i * 37) % 140);
    const spread = 0.012 + (i % 4) * 0.006;
    for (let k = 0; k < n; k++) out.push([s.at[0] + gauss() * spread * 1.3, s.at[1] + gauss() * spread, 1]);
  });
  return out;
})();

/** a'dan b'ye pusula yönü (derece, 0 = kuzey, saat yönünde). */
function bearing(a: [number, number], b: [number, number]) {
  const k = Math.cos((a[1] * Math.PI) / 180);
  return (Math.atan2((b[0] - a[0]) * k, b[1] - a[1]) * 180) / Math.PI;
}

/** Rota üzerinde 0..1 ilerlemeye karşılık gelen nokta, o ana kadarki kısım ve gidiş yönü. */
function along(route: [number, number][], t: number) {
  const seg = route.slice(1).map((p, i) => Math.hypot(p[0] - route[i]![0], p[1] - route[i]![1]));
  const total = seg.reduce((a, b) => a + b, 0);
  let d = t * total;
  const done: [number, number][] = [route[0]!];
  for (let i = 0; i < seg.length; i++) {
    const a = route[i]!, b = route[i + 1]!;
    if (d <= seg[i]!) { const k = seg[i] ? d / seg[i]! : 0; const p: [number, number] = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; done.push(p); return { pos: p, done, stopIdx: i, heading: bearing(a, b) }; }
    d -= seg[i]!; done.push(b);
  }
  return { pos: route[route.length - 1]!, done, stopIdx: seg.length - 1, heading: bearing(route[route.length - 2]!, route[route.length - 1]!) };
}

const stateMeta: Record<VState, { label: string; tone: MapTone; badge: 'success' | 'accent' | 'warning' | 'gray' }> = {
  moving: { label: 'Yolda', tone: 'success', badge: 'success' },
  idle: { label: 'Bekliyor', tone: 'accent', badge: 'accent' },
  delayed: { label: 'Gecikmede', tone: 'warning', badge: 'warning' },
  offline: { label: 'Çevrimdışı', tone: 'gray', badge: 'gray' },
};
const kindIcon: Record<VKind, LucideIcon> = { van: Truck, car: Car, moto: Bike };
const kindLabel: Record<VKind, string> = { van: 'Panelvan', car: 'Binek', moto: 'Motosiklet' };

/* ───────── Sağdaki ikon menüsü ───────── */

type PanelKey = 'vehicles' | 'route' | 'history' | 'depots' | 'layers' | 'events';
const rail: { key: PanelKey; label: string; icon: LucideIcon }[] = [
  { key: 'vehicles', label: 'Araçlar', icon: Truck },
  { key: 'route', label: 'Rota planla', icon: Route },
  { key: 'history', label: 'Geçmiş izleme', icon: History },
  { key: 'depots', label: 'Depolar', icon: Warehouse },
  { key: 'layers', label: 'Katmanlar', icon: Layers },
  { key: 'events', label: 'Olaylar', icon: Activity },
];

function RailButton({ label, icon: I, active, onClick, badge }: { label: string; icon: LucideIcon; active?: boolean; onClick: () => void; badge?: number }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} aria-pressed={active}
      className={cn('group relative grid size-9 place-items-center rounded-md transition-colors', active ? 'bg-accent-tint text-accent' : 'text-label-secondary hover:bg-fill-tertiary hover:text-label')}>
      <I className="size-[18px]" strokeWidth={1.5} />
      {badge != null && badge > 0 && <span className="absolute -top-1 -right-1 grid h-4 min-w-4 place-items-center rounded-full bg-warning px-1 text-[10px] leading-none font-semibold text-white tabular-nums ring-2 ring-bg-grouped">{badge}</span>}
      {/* İpucu: sola doğru açılır */}
      <span className="pointer-events-none absolute right-full mr-2 rounded-md bg-label px-2 py-1 text-footnote font-medium whitespace-nowrap text-bg opacity-0 shadow-md transition-opacity delay-300 group-hover:opacity-100">{label}</span>
    </button>
  );
}

function PanelSection({ title, children, right }: { title: string; children: ReactNode; right?: ReactNode }) {
  return (
    <section className="border-b border-separator px-4 py-3 last:border-0">
      <div className="mb-2 flex items-center justify-between"><h3 className="text-caption1 font-semibold tracking-wide text-label-tertiary uppercase">{title}</h3>{right}</div>
      {children}
    </section>
  );
}

/* ───────── Sayfa ───────── */

/**
 * Gelişmiş harita: araç çubuğunun altını tamamen kaplayan harita, sağda ikon menüsü ve
 * açılır paneller (araçlar, depolar, katmanlar, olaylar). Bir araca tıklanınca detay paneli
 * haritanın sağında, menü panelinin yanında açılır. Yolda olan araçlar canlı ilerler.
 */
export function MapPage() {
  const toast = useToast();
  const root = useRef<HTMLDivElement>(null);
  const [panel, setPanel] = useState<PanelKey | null>('vehicles');
  const [selected, setSelected] = useState<string | null>(null);
  const [progress, setProgress] = useState(() => Object.fromEntries(fleet.map((v) => [v.id, v.progress])));
  const [q, setQ] = useState('');
  const [states, setStates] = useState<VState[]>([]);
  const [layers, setLayers] = useState({ vehicles: true, depots: true, routes: true, labels: false, density: false });
  const [hexRes, setHexRes] = useState<'7' | '8'>('8');
  const [hex3d, setHex3d] = useState(false);
  const density = useMemo<MapDensity | null>(() => (layers.density ? { points: orderPoints, resolution: Number(hexRes), extrude: hex3d, unit: 'sipariş' } : null), [layers.density, hexRes, hex3d]);
  const [full, setFull] = useState(false);
  const rp = useRoutePlanner();
  const [found, setFoundPlace] = useFound();
  // Geçmiş izleme: paneli açıkken canlı filo gizlenir, seçilen aracın izi oynatılır.
  const hist = useTrackHistory(panel === 'history', fleet.map((v) => v.plate));
  const histOn = hist.on;
  // Geçmiş izlemede bölge (geofence) araması için tek bir alan çizimi
  const fence = useMapDraw({ tools: ['polygon', 'rectangle', 'circle'], single: true, enabled: histOn, afterFinish: 'select' });
  // Ölçüm: mesafe (çizgi) ya da alan (poligon); tek ölçüm, bittikten sonra köşeleri düzenlenebilir
  const [measureKind, setMeasureKind] = useState<MeasureKind | null>(null);
  const measure = useMapDraw({ id: 'esk-measure', tools: ['linestring', 'polygon'], single: true, enabled: measureKind != null, afterFinish: 'select' });
  const { setTool: setMeasureTool, clear: clearMeasure } = measure;
  const startMeasure = (k: MeasureKind) => { clearMeasure(); setMeasureKind(k); setMeasureTool(k === 'area' ? 'polygon' : 'linestring'); };
  // Çizim katmanı hazır olunca aracı seç (ilk açılış)
  useEffect(() => { if (measureKind) setMeasureTool(measureKind === 'area' ? 'polygon' : 'linestring'); }, [measureKind, setMeasureTool]);
  // Kadraj: en son hesaplanan rota ya da aranan yer (hangisi daha yeniyse)
  const [fit, setFit] = useState<{ key: string; coords: [number, number][] } | null>(null);
  useEffect(() => { if (rp.fit) setFit(rp.fit); }, [rp.fit]);
  useEffect(() => { if (hist.fit) setFit(hist.fit); }, [hist.fit]);
  const fp = found?.place, fb = found?.boundary;
  useEffect(() => {
    if (!fp) return;
    if (fb) setFit({ key: `area-${fp.id}`, coords: [[fb.bbox[0], fb.bbox[1]], [fb.bbox[2], fb.bbox[3]]] });
    else { const [x, y] = fp.coord, d = 0.004; setFit({ key: `pt-${fp.id}`, coords: [[x - d, y - d], [x + d, y + d]] }); }
  }, [fp, fb]);
  const [clock, setClock] = useState(() => new Date());
  // Canlı akış: durdurulunca araçlar yerinde kalır (incelemek, tıklamak için).
  const [paused, setPaused] = useState(false);
  // Geniş ekranda paneller haritayı iter; daha darda haritanın üstünde yüzer.
  const roomy = useMediaQuery('(min-width: 1536px)');
  const narrow = !useMediaQuery('(min-width: 1280px)');

  /* Canlı: yolda olanlar rotada ilerler; saat akar. */
  useEffect(() => {
    if (paused) return;
    const t = setInterval(() => {
      setProgress((p) => Object.fromEntries(fleet.map((v) => [v.id, v.state === 'moving' ? (p[v.id]! + 0.004 + v.speed / 40000) % 1 : p[v.id]!])));
      setClock(new Date());
    }, 1500);
    return () => clearInterval(t);
  }, [paused]);

  useEffect(() => {
    const on = () => setFull(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', on);
    return () => document.removeEventListener('fullscreenchange', on);
  }, []);
  const toggleFull = () => (document.fullscreenElement ? document.exitFullscreen() : root.current?.requestFullscreen());

  const live = useMemo(() => fleet.map((v) => ({ ...v, ...along(v.route, progress[v.id]!) })), [progress]);
  const list = useMemo(() => live.filter((v) => (!states.length || states.includes(v.state)) &&
    `${v.plate} ${v.driver}`.toLocaleLowerCase('tr').includes(q.toLocaleLowerCase('tr'))), [live, states, q]);
  const sel = live.find((v) => v.id === selected) ?? null;
  const count = (s: VState) => fleet.filter((v) => v.state === s).length;

  // Bellekte tut: her çizimde yeni dizi haritayı gereksiz yere yeniden hesaplatır.
  const markers = useMemo<MapMarker[]>(() => [
    ...(layers.depots ? depots.map((d) => ({ id: d.id, lng: d.lng, lat: d.lat, title: d.name, subtitle: `${d.vehicles} araç · ${d.queue} paket`, icon: Warehouse, tone: 'gray' as MapTone })) : []),
    ...(layers.vehicles && !histOn ? list.map((v) => ({
      id: v.id, lng: v.pos[0], lat: v.pos[1], title: v.plate, icon: kindIcon[v.kind], tone: stateMeta[v.state].tone, subtitle: `${v.driver} · ${stateMeta[v.state].label}${v.speed ? ` · ${v.speed} km/sa` : ''}`,
      pulse: v.state === 'delayed', label: layers.labels ? v.plate : undefined,
      // Yalnızca hareket eden (ya da gecikmeli ilerleyen) araçlarda yön oku.
      heading: v.state === 'moving' || v.state === 'delayed' ? v.heading : undefined,
    })) : []),
    ...rp.markers,
    ...hist.markers,
    ...(fp ? [{ id: 'found', lng: fp.coord[0], lat: fp.coord[1], title: fp.name, subtitle: fp.kind, icon: MapPin, tone: 'accent' as MapTone }] : []),
  ], [list, layers.depots, layers.vehicles, layers.labels, rp.markers, hist.markers, histOn, fp]);
  const routes = useMemo<MapRoute[]>(() => [
    ...(layers.routes && sel && !histOn ? [{ id: sel.id, coords: sel.route, done: sel.done }] : []),
    ...rp.routes,
    ...hist.routes,
  ], [layers.routes, sel, rp.routes, hist.routes, histOn]);

  const select = (id: string | null) => {
    if (id?.startsWith('wp-') || id?.startsWith('hist-') || id === 'found') return; // rota noktaları ve arama sonucu seçilmez
    if (id && depots.some((d) => d.id === id)) { setPanel('depots'); setSelected(null); return; }
    setSelected(id);
    // Dar ekranda iki panel haritayı kapatmasın: detay açılınca liste paneli kapanır.
    if (id && narrow) setPanel(null);
  };
  const toggleState = (s: VState) => setStates((x) => (x.includes(s) ? x.filter((y) => y !== s) : [...x, s]));

  return (
    <div ref={root} className="relative isolate flex h-full overflow-hidden bg-bg-grouped">
      {/* Seçili aracın detayı: solda, sağdaki panel gibi kenara yaslı ayrı pencere */}
      {sel && <VehicleDetail v={sel} onClose={() => setSelected(null)} onAction={(t) => toast({ title: t, message: `${sel.plate} · ${sel.driver}` })}
        onHistory={() => { hist.setPlate(sel.plate); setSelected(null); setPanel('history'); }} />}

      {/* Harita + üzerindeki katmanlar */}
      <div className="@container relative min-w-0 flex-1">
        <GeoMap bare className="h-full" height="100%" initial={{ lng: 29.03, lat: 41.02, zoom: 10.3 }} markers={markers} routes={routes} density={density}
          selected={selected} onSelect={select} popup={false} flyZoom={13}
          // Paneller haritanın üstündeyse, görünen alanın ortasına uç ve kontrolleri panelin dışına al.
          flyOffset={roomy ? [0, 0] : [((selected ? 340 : 0) - (panel ? 340 : 0)) / 2, 0]} insetRight={!roomy && panel ? 340 : 0}
          // Rota planlayıcı: tıklama nokta ekler, alternatif rotalar seçilebilir, yeni rota kadraja sığdırılır.
          onMapClick={panel === 'route' ? rp.mapClick : undefined} picking={panel === 'route' && rp.pickIdx != null}
          onRouteClick={rp.onRouteClick} fit={fit} area={fb?.geometry ?? null}
          onMap={(m) => { fence.bind(m); measure.bind(m); }} clickTools={() => measureKind == null && !(histOn && fence.busy())}
          extraControls={<CtrlBtn label="Ölç" active={measureKind != null} onClick={() => (measureKind ? setMeasureKind(null) : startMeasure('line'))}><Ruler className="size-4" strokeWidth={1.5} /></CtrlBtn>}
          follow={hist.followAt} panTo={hist.panTo} onUserPan={() => hist.follow && hist.setFollow(false)}
          // Arama kartı (sağ üst) açıkken alan kartın solunda kalsın.
          fitPadding={{ top: 72, bottom: 72, left: 60 + (!roomy && sel ? 352 : 0), right: 70 + (!roomy && panel ? 340 : 0) + (fp ? 330 : 0) }} />

        {/* Sol üst: filo özeti */}
        {/* Sağ üst: yer arama (harita kontrollerinin solunda) */}
        <div className="pointer-events-none absolute top-3 z-40 transition-[right] duration-200" style={{ right: 54 + (!roomy && panel ? 340 : 0) }}>
          <MapSearch found={found} onPick={setFoundPlace} onRoute={(role, pl) => { rp.placeAt(role, pl); setPanel('route'); }} />
        </div>

        {/* Harita darsa (arama kutusuyla aynı satıra sığmıyorsa) aramanın altına iner. */}
        <div style={{ left: !roomy && sel ? 352 : 12, '--r1': `${54 + 330 + (!roomy && panel ? 340 : 0)}px`, '--r2': `${54 + (!roomy && panel ? 340 : 0)}px` } as CSSProperties}
          className={cn('pointer-events-none absolute top-3 right-(--r1) z-30 flex flex-wrap gap-2 transition-[left] duration-200',
            !roomy && panel ? '@max-[74rem]:top-14 @max-[74rem]:right-(--r2)' : '@max-[52rem]:top-14 @max-[52rem]:right-(--r2)')}>
          {!histOn && <>
          <div className="pointer-events-auto flex min-h-9 flex-wrap items-center gap-x-3 gap-y-1 self-start rounded-md border border-separator bg-bg-grouped-secondary/95 px-3 py-1.5 shadow-sm backdrop-blur-sm">
            <span className="text-subheadline font-semibold tabular-nums">{fleet.length} araç</span>
            <span className="h-4 w-px bg-separator" />
            {(['moving', 'idle', 'delayed', 'offline'] as VState[]).map((s) => (
              <button key={s} type="button" onClick={() => toggleState(s)} aria-pressed={states.includes(s)}
                className={cn('flex items-center gap-1.5 rounded-xs px-1 text-footnote transition-colors', states.includes(s) ? 'bg-fill-secondary text-label' : 'text-label-secondary hover:text-label')}>
                <span className={cn('size-2 rounded-full', { moving: 'bg-success', idle: 'bg-accent', delayed: 'bg-warning', offline: 'bg-label-tertiary' }[s])} />
                {stateMeta[s].label} <span className="tabular-nums">{count(s)}</span>
              </button>
            ))}
          </div>
          {/* Canlı akışı durdur / sürdür */}
          <button type="button" aria-pressed={paused} onClick={() => setPaused((p) => !p)}
            title={paused ? 'Canlı güncellemeyi sürdür' : 'Canlı güncellemeyi durdur'}
            className={cn('pointer-events-auto flex h-9 items-center gap-1.5 self-start rounded-md border px-2.5 text-footnote font-medium shadow-sm backdrop-blur-sm transition-colors',
              paused ? 'border-warning/40 bg-warning/12 text-warning' : 'border-separator bg-bg-grouped-secondary/95 text-label-secondary hover:text-label')}>
            {paused ? <Play className="size-3.5 fill-current" strokeWidth={1.75} /> : (
              <span className="relative grid size-3.5 place-items-center"><span className="absolute size-2.5 animate-ping rounded-full bg-success/50" /><span className="size-2 rounded-full bg-success" /></span>
            )}
            {paused ? 'Durduruldu' : 'Canlı'}
            {!paused && <Pause className="size-3.5 text-label-tertiary" strokeWidth={1.75} />}
          </button>
          {/* Hızlı katman: H3 yoğunluk (ayrıntılı ayarlar Katmanlar panelinde) */}
          <button type="button" aria-pressed={layers.density} onClick={() => setLayers((l) => ({ ...l, density: !l.density }))}
            className={cn('pointer-events-auto flex h-9 items-center gap-1.5 self-start rounded-md border px-2.5 text-footnote font-medium shadow-sm backdrop-blur-sm transition-colors',
              layers.density ? 'border-transparent bg-primary text-on-primary' : 'border-separator bg-bg-grouped-secondary/95 text-label-secondary hover:text-label')}>
            <Hexagon className="size-3.5" strokeWidth={1.75} />Yoğunluk
          </button>
          </>}
        </div>

        {/* Ölçüm kartı: sağ altta, kontrollerin hizasında (geçmiş oynatıcı açıksa onun üstünde) */}
        {measureKind && (
          <div className="pointer-events-none absolute z-40 transition-[right,bottom] duration-200"
            style={{ right: 12 + (!roomy && panel ? 340 : 0), bottom: histOn ? 150 : 40 }}>
            <MeasureCard m={measure} kind={measureKind} onKind={startMeasure} onClose={() => setMeasureKind(null)} />
          </div>
        )}

        {/* Alt orta: geçmiş oynatma çubuğu */}
        {histOn && (
          <div className="pointer-events-none absolute bottom-11 z-30 flex justify-center px-3 transition-[left,right] duration-200"
            style={{ left: !roomy && sel ? 352 : 0, right: 48 + (!roomy && panel ? 340 : 0) }}>
            <HistoryPlayer h={hist} className="w-full max-w-[600px]" />
          </div>
        )}

        {/* Sol alt: hız göstergesi ya da yoğunluk göstergesi */}
        {histOn ? null : layers.density ? <DensityLegend className="absolute bottom-12 z-30 transition-[left] duration-200 max-sm:hidden" style={{ left: !roomy && sel ? 352 : 12 }} /> : (
        <div style={{ left: !roomy && sel ? 352 : 12 }} className="absolute bottom-12 z-30 w-56 transition-[left] duration-200 rounded-md border border-separator bg-bg-grouped-secondary/95 p-2.5 shadow-sm backdrop-blur-sm max-sm:hidden">
          <div className="mb-1.5 flex justify-between text-caption1 font-medium"><span>Anlık hız</span><span className="text-label-tertiary">km/sa</span></div>
          <div className="h-1.5 rounded-full bg-gradient-to-r from-label-tertiary via-success to-warning" />
          <div className="mt-1 flex justify-between text-caption2 text-label-tertiary tabular-nums"><span>0</span><span>30</span><span>60+</span></div>
        </div>
        )}

      </div>

      {/* Açılır panel */}
      {panel && (
        <aside className="flex w-[340px] shrink-0 animate-slide-in-right flex-col border-l border-separator bg-bg-grouped-secondary max-2xl:absolute max-2xl:inset-y-0 max-2xl:right-12 max-2xl:z-40 max-2xl:shadow-xl" aria-label={rail.find((r) => r.key === panel)!.label}>
          <header className="flex h-12 shrink-0 items-center justify-between border-b border-separator pr-2 pl-4">
            <h2 className="text-headline font-semibold">{rail.find((r) => r.key === panel)!.label}</h2>
            <button type="button" aria-label="Paneli kapat" onClick={() => setPanel(null)} className="grid size-7 place-items-center rounded-md text-label-tertiary hover:bg-fill-tertiary hover:text-label"><X className="size-4" strokeWidth={1.75} /></button>
          </header>
          <div className="min-h-0 flex-1 overflow-y-auto">
            {panel === 'route' && <RoutePanel rp={rp} />}
            {panel === 'history' && <HistoryPanel h={hist} fence={fence} />}
            {panel === 'vehicles' && (
              <>
                <PanelSection title="Arama">
                  <label className="flex h-8 items-center gap-2 rounded-md border border-border-strong bg-bg-grouped-secondary px-2.5 focus-within:border-accent focus-within:ring-3 focus-within:ring-accent/15">
                    <Search className="size-3.5 text-label-tertiary" strokeWidth={1.5} />
                    <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Plaka ya da sürücü" aria-label="Araç ara" className="min-w-0 flex-1 bg-transparent text-subheadline outline-none placeholder:text-label-tertiary" />
                  </label>
                </PanelSection>
                <PanelSection title={`Araçlar · ${list.length}`} right={states.length > 0 && <button type="button" onClick={() => setStates([])} className="text-footnote text-accent hover:underline">Filtreyi temizle</button>}>
                  <ul className="-mx-2 flex flex-col">
                    {list.map((v) => {
                      const I = kindIcon[v.kind];
                      return (
                        <li key={v.id}>
                          <button type="button" onClick={() => select(v.id === selected ? null : v.id)} aria-pressed={v.id === selected}
                            className={cn('flex w-full items-center gap-3 rounded-md px-2 py-2 text-left transition-colors', v.id === selected ? 'bg-accent-tint' : 'hover:bg-fill-tertiary')}>
                            <span className="relative grid size-8 shrink-0 place-items-center rounded-md border border-separator bg-bg-grouped">
                              <I className="size-4 text-label-secondary" strokeWidth={1.5} />
                              <span className={cn('absolute -right-0.5 -bottom-0.5 size-2.5 rounded-full ring-2 ring-bg-grouped-secondary', { moving: 'bg-success', idle: 'bg-accent', delayed: 'bg-warning', offline: 'bg-label-tertiary' }[v.state])} />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block font-mono text-subheadline font-medium">{v.plate}</span>
                              <span className="block truncate text-footnote text-label-secondary">{v.driver} · {stateMeta[v.state].label}{v.speed ? ` · ${v.speed} km/sa` : ''}</span>
                            </span>
                            <span className="text-caption1 text-label-tertiary tabular-nums">{v.delivered}/{v.total}</span>
                          </button>
                        </li>
                      );
                    })}
                    {list.length === 0 && <li className="px-2 py-6 text-center text-subheadline text-label-secondary">Eşleşen araç yok.</li>}
                  </ul>
                </PanelSection>
              </>
            )}

            {panel === 'depots' && (
              <PanelSection title="Depolar">
                <ul className="flex flex-col gap-2">
                  {depots.map((d) => (
                    <li key={d.id} className="rounded-md border border-separator p-3">
                      <div className="flex items-center gap-2"><Warehouse className="size-4 text-label-tertiary" strokeWidth={1.5} /><p className="flex-1 text-subheadline font-medium">{d.name}</p></div>
                      <div className="mt-2 grid grid-cols-2 gap-2 text-footnote">
                        <div><p className="text-label-tertiary">Bağlı araç</p><p className="font-semibold tabular-nums">{d.vehicles}</p></div>
                        <div><p className="text-label-tertiary">Kuyruktaki paket</p><p className="font-semibold tabular-nums">{d.queue}</p></div>
                      </div>
                      <Progress size="sm" className="mt-2" value={Math.min(100, d.queue / 2.5)} tone={d.queue > 200 ? 'warning' : 'accent'} />
                    </li>
                  ))}
                </ul>
              </PanelSection>
            )}

            {panel === 'layers' && (
              <PanelSection title="Görünür katmanlar">
                {([
                  ['vehicles', 'Araçlar', 'Canlı konum ve durum', Truck],
                  ['depots', 'Depolar', 'Depo ve aktarma merkezleri', Warehouse],
                  ['routes', 'Rota', 'Seçili aracın planlanan ve tamamlanan yolu', Route],
                  ['labels', 'Plaka etiketleri', 'Aracın altında plakasını göster', MapPin],
                  ['density', 'Sipariş yoğunluğu', 'Bugünkü siparişler H3 peteklerinde', Hexagon],
                ] as const).map(([k, t, d, I]) => (
                  <div key={k} className="flex items-center gap-3 py-2">
                    <I className="size-4 shrink-0 text-label-tertiary" strokeWidth={1.5} />
                    <div className="min-w-0 flex-1"><p className="text-subheadline font-medium">{t}</p><p className="text-footnote text-label-secondary">{d}</p></div>
                    <Switch label={t} checked={layers[k]} onChange={(v) => setLayers((l) => ({ ...l, [k]: v }))} />
                  </div>
                ))}
                {layers.density && (
                  <div className="mt-1 flex flex-col gap-3 rounded-md border border-separator bg-bg-grouped p-3">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-footnote font-medium">Petek boyutu</span>
                      <Tabs variant="pill" value={hexRes} onChange={setHexRes} items={[{ value: '7', label: 'Geniş' }, { value: '8', label: 'İnce' }]} />
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-footnote font-medium">3B sütunlar</span>
                      <Switch label="3B sütunlar" checked={hex3d} onChange={setHex3d} />
                    </div>
                    <p className="text-caption1 text-label-tertiary">H3 çözünürlüğü {hexRes} · {hexRes === '7' ? '≈5 km²' : '≈0,7 km²'} petek · {orderPoints.length.toLocaleString('tr-TR')} sipariş</p>
                  </div>
                )}
                <p className="mt-2 text-footnote text-label-tertiary">3B binalar ve küre görünümü haritanın sağ üstündeki düğmelerde.</p>
              </PanelSection>
            )}

            {panel === 'events' && (
              <PanelSection title="Son olaylar">
                <ol className="flex flex-col">
                  {[
                    ['warning', '34 HK 512 gecikmede', 'Maltepe Sahil teslimatı 18 dk geç', '2 dk'],
                    ['success', 'Teslimat tamamlandı', 'Levent Kanyon · 34 BH 233', '4 dk'],
                    ['accent', 'Rota güncellendi', 'Kadıköy Moda için yeni rota', '9 dk'],
                    ['gray', '34 IN 718 çevrimdışı', 'Son sinyal Bağcılar Güneşli', '14 dk'],
                    ['success', 'Depodan çıkış', 'Tuzla Ana Depo · 6 araç', '31 dk'],
                  ].map(([tone, t, d, ago], i) => (
                    <li key={i} className="flex gap-3 border-separator py-2.5 not-last:border-b">
                      <span className={cn('mt-1.5 size-2 shrink-0 rounded-full', { warning: 'bg-warning', success: 'bg-success', accent: 'bg-accent', gray: 'bg-label-tertiary' }[tone!])} />
                      <div className="min-w-0 flex-1"><p className="text-subheadline font-medium">{t}</p><p className="text-footnote text-label-secondary">{d}</p></div>
                      <span className="text-caption1 text-label-tertiary">{ago}</span>
                    </li>
                  ))}
                </ol>
              </PanelSection>
            )}
          </div>
        </aside>
      )}

      {/* Sağdaki ikon menüsü */}
      <nav aria-label="Harita menüsü" className="relative z-50 flex w-12 shrink-0 flex-col items-center gap-1 border-l border-separator bg-bg-grouped py-2">
        {rail.map((r) => (
          <RailButton key={r.key} label={r.label} icon={r.icon} active={panel === r.key} onClick={() => setPanel((p) => (p === r.key ? null : r.key))}
            badge={r.key === 'events' ? count('delayed') : undefined} />
        ))}
        <div className="flex-1" />
        <RailButton label={full ? 'Tam ekrandan çık' : 'Tam ekran'} icon={full ? Minimize : Maximize} onClick={toggleFull} />
        <span className="mt-1 font-mono text-caption2 text-label-tertiary tabular-nums">{clock.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}</span>
      </nav>
    </div>
  );
}

/* ───────── Araç detay paneli ───────── */

function VehicleDetail({ v, onClose, onAction, onHistory }: { v: Vehicle & { stopIdx: number }; onClose: () => void; onAction: (t: string) => void; onHistory: () => void }) {
  const I = kindIcon[v.kind];
  const eta = v.state === 'moving' ? `${8 + ((v.total - v.delivered) % 7) * 4} dk` : '—';
  return (
    <aside aria-label={`${v.plate} detayı`}
      className="flex w-[340px] shrink-0 animate-slide-in-left flex-col border-r border-separator bg-bg-grouped-secondary max-2xl:absolute max-2xl:inset-y-0 max-2xl:left-0 max-2xl:z-40 max-2xl:shadow-xl max-sm:w-[calc(100%-3rem)]">
      <header className="flex items-start gap-3 border-b border-separator p-4">
        <span className="grid size-10 shrink-0 place-items-center rounded-md border border-separator bg-bg-grouped"><I className="size-5 text-label-secondary" strokeWidth={1.5} /></span>
        <div className="min-w-0 flex-1">
          <p className="font-mono text-headline font-semibold">{v.plate}</p>
          <p className="text-footnote text-label-secondary">{kindLabel[v.kind]} · {v.depot}</p>
        </div>
        <button type="button" aria-label="Detayı kapat" onClick={onClose} className="grid size-7 place-items-center rounded-md text-label-tertiary hover:bg-fill-tertiary hover:text-label"><X className="size-4" strokeWidth={1.75} /></button>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="flex items-center gap-3 border-b border-separator p-4">
          <Avatar name={v.driver} size={36} status={v.state === 'offline' ? undefined : 'online'} />
          <div className="min-w-0 flex-1"><p className="text-subheadline font-medium">{v.driver}</p><p className="font-mono text-footnote text-label-secondary">{v.phone}</p></div>
          <Badge tone={stateMeta[v.state].badge} dot>{stateMeta[v.state].label}</Badge>
        </div>

        <div className="grid grid-cols-3 divide-x divide-separator border-b border-separator">
          {([[Gauge, `${v.speed}`, 'km/sa'], [Clock, eta, 'Sonraki durak'], [Package, `${v.delivered}/${v.total}`, 'Teslimat']] as const).map(([Ic, val, l]) => (
            <div key={l} className="flex flex-col items-center gap-0.5 py-3">
              <Ic className="mb-0.5 size-4 text-label-tertiary" strokeWidth={1.5} />
              <span className="text-subheadline font-semibold tabular-nums">{val}</span>
              <span className="text-caption2 text-label-tertiary">{l}</span>
            </div>
          ))}
        </div>

        <div className="border-b border-separator p-4">
          <div className="mb-2 flex justify-between text-footnote"><span className="font-medium">Günlük ilerleme</span><span className="text-label-secondary tabular-nums">%{Math.round((v.delivered / v.total) * 100)}</span></div>
          <Progress value={(v.delivered / v.total) * 100} tone={v.state === 'delayed' ? 'warning' : 'accent'} />
        </div>

        <div className="p-4">
          <p className="mb-2 text-caption1 font-semibold tracking-wide text-label-tertiary uppercase">Duraklar</p>
          <ol className="relative flex flex-col gap-3 before:absolute before:top-2 before:bottom-2 before:left-[5px] before:w-px before:bg-separator">
            {[v.depot, ...v.stops].map((s, i) => {
              const done = i <= v.stopIdx, current = i === v.stopIdx + 1;
              return (
                <li key={i} className="relative flex items-start gap-3 pl-0">
                  <span className={cn('relative mt-1 size-[11px] shrink-0 rounded-full border-2', done ? 'border-accent bg-accent' : current ? 'border-accent bg-bg-grouped-secondary' : 'border-separator bg-bg-grouped-secondary')} />
                  <div className="min-w-0 flex-1">
                    <p className={cn('text-subheadline', done ? 'text-label-secondary' : 'font-medium')}>{s}</p>
                    <p className="text-caption1 text-label-tertiary">{i === 0 ? 'Çıkış' : done ? 'Teslim edildi' : current ? `Yolda · ${eta}` : 'Planlandı'}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </div>

      {/* Tek satır ve sol menünün kullanıcı bölümüyle aynı yükseklik (h-14): üst çizgiler hizalı kalsın.
          İkincil eylemler simge düğmesi (adı üstüne gelince), ana eylem kalan genişlikte. */}
      <footer className="flex h-14 shrink-0 items-center gap-2 border-t border-separator bg-bg-grouped px-3">
        <IconButton icon={Phone} label="Ara" onClick={() => onAction('Sürücü aranıyor')} />
        <IconButton icon={Send} label="Mesaj gönder" onClick={() => onAction('Mesaj gönderildi')} />
        <IconButton icon={History} label="Geçmiş" onClick={onHistory} />
        <Button size="sm" icon={Navigation} className="ml-1 flex-1" onClick={() => onAction('Rota sürücüye gönderildi')}>Rota gönder</Button>
      </footer>
    </aside>
  );
}
