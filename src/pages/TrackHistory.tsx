import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as RPointerEvent } from 'react';
import {
  Circle, Crosshair, Download, Flag, Pentagon, Search, Trash2, Truck as TruckIcon, Gauge, KeyRound, Navigation, Pause, Play, Power, RotateCcw, SkipBack, SkipForward, Square, TrafficCone, Truck, type LucideIcon,
} from 'lucide-react';
import { BrandLoader, NumberInput, Segmented, Select, TimePicker, type MapMarker, type MapRoute, type MapTone } from '@/components/ui';
import { cn } from '@/lib/cn';
import { fmtKm } from '@/lib/routing';
import { atFrac, downloadCsv, frac, loadRange, sampleAt, skipGap, TRIP, type Track, type TrackEvent, type TrackEventKind } from '@/lib/trackHistory';
import { area as geoArea, bbox, distance, fmtArea, fmtDonum, fmtLen, inPolygon, type Geom } from '@/lib/geo';
import type { MapDraw } from '@/lib/useMapDraw';

/** Bölge (geofence) içinde geçen bir ziyaret. */
export type Visit = { from: number; to: number; dist: number };

/** İzin bölge içinde kaldığı aralıklar. */
export function visitsIn(tr: Track, g: Geom): Visit[] {
  const [w, s, e, n] = bbox(g);
  const out: Visit[] = [];
  let cur: Visit | null = null, prev: number[] | null = null;
  for (const x of tr.samples) {
    const p = [x.lng, x.lat];
    const inside = p[0]! >= w && p[0]! <= e && p[1]! >= s && p[1]! <= n && inPolygon(p, g);
    if (inside) {
      if (!cur) { cur = { from: x.t, to: x.t, dist: 0 }; out.push(cur); }
      else { cur.to = x.t; if (prev) cur.dist += distance(prev, p); }
    } else cur = null;
    prev = p;
  }
  return out;
}

const RATES = [10, 30, 60, 120, 300] as const;
const dayLabel = (d: number) => (d === 0 ? 'Bugün' : d === 1 ? 'Dün' : new Date(Date.now() - d * 864e5).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', weekday: 'long' }));
const DAYS = Array.from({ length: 7 }, (_, d) => ({ value: String(d), label: dayLabel(d) }));
const SPAN_DAYS = Array.from({ length: 30 }, (_, d) => ({ value: String(d), label: d < 2 ? dayLabel(d) : new Date(Date.now() - d * 864e5).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', weekday: 'short' }) }));

/** Geçmişte bakılacak zaman: bir gün, son N dakika/saat/gün ya da başlangıç–bitiş. */
export type HistRange = { kind: 'day'; day: number } | { kind: 'last'; n: number; unit: Unit } | { kind: 'span'; from: number; to: number };
type Unit = 'm' | 'h' | 'd';
const UNIT_MS: Record<Unit, number> = { m: 60000, h: 3600000, d: 864e5 };
const UNIT_MAX: Record<Unit, number> = { m: 1440, h: 720, d: 30 };
const UNITS = [{ value: 'm', label: 'dakika' }, { value: 'h', label: 'saat' }, { value: 'd', label: 'gün' }];
const QUICK: { n: number; unit: Unit; label: string }[] = [
  { n: 30, unit: 'm', label: '30 dk' }, { n: 2, unit: 'h', label: '2 sa' }, { n: 12, unit: 'h', label: '12 sa' }, { n: 2, unit: 'd', label: '2 gün' }, { n: 7, unit: 'd', label: '7 gün' },
];
const startOf = (off: number) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - off); return d.getTime(); };
export function rangeBounds(r: HistRange): [number, number] {
  if (r.kind === 'day') return [startOf(r.day), startOf(r.day) + 864e5 - 1];
  if (r.kind === 'last') return [Date.now() - r.n * UNIT_MS[r.unit], Date.now()];
  return [r.from, r.to];
}
const dShort = (t: number) => new Date(t).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
/** Kısa zaman etiketi; çok günlü izde tarih de yazılır. */
const when = (tr: Track | null, t: number, sec = false) => (tr?.multiDay ? `${dShort(t)} ${hm(t, sec)}` : hm(t, sec));

const hm = (t: number, sec = false) => new Date(t).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', ...(sec ? { second: '2-digit' } : {}) });
const dur = (ms: number) => { const m = Math.round(ms / 60000); return m >= 60 ? `${Math.floor(m / 60)} sa ${m % 60} dk` : `${m} dk`; };

const eventMeta: Record<TrackEventKind, { icon: LucideIcon; tone: string }> = {
  'ignition-on': { icon: KeyRound, tone: 'bg-fill-secondary text-label-secondary' },
  start: { icon: Navigation, tone: 'bg-success/12 text-success' },
  speeding: { icon: Gauge, tone: 'bg-danger/12 text-danger' },
  traffic: { icon: TrafficCone, tone: 'bg-warning/12 text-warning' },
  stop: { icon: Square, tone: 'bg-accent-tint text-accent' },
  arrive: { icon: Flag, tone: 'bg-success/12 text-success' },
  'ignition-off': { icon: Power, tone: 'bg-fill-secondary text-label-secondary' },
};

/**
 * Geçmiş izleme: seçilen aracın seçilen gündeki izini yükler ve oynatır.
 * Panel açık değilken hiçbir şey yüklemez.
 */
export function useTrackHistory(active: boolean, plates: string[]) {
  const [plate, setPlate] = useState(plates[0] ?? '34 AA 100');
  const [range, setRange] = useState<HistRange>({ kind: 'day', day: 0 });
  const rangeKey = JSON.stringify(range);
  const [track, setTrack] = useState<Track | null>(null);
  const [loading, setLoading] = useState(false);
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [rate, setRate] = useState<(typeof RATES)[number]>(60);
  const [follow, setFollow] = useState(false);
  // Atlanan noktaya haritayı kaydırmak için (sürüklerken değil, bırakınca / tıklayınca)
  const [panTo, setPanTo] = useState<{ key: string; at: [number, number] } | null>(null);
  // Bölge araması: çizilen alan (poligon / dikdörtgen / daire)
  const [fence, setFence] = useState<Geom | null>(null);
  // Başka araca geçince açılışta gidilecek an (ör. bölge aramasından)
  const pending = useRef<number | null>(null);

  useEffect(() => {
    if (!active) { setPlaying(false); return; }
    let alive = true;
    setLoading(true); setPlaying(false);
    loadRange(plate, ...rangeBounds(range)).then((tr) => {
      if (!alive) return;
      if (!tr) { setTrack(null); setLoading(false); pending.current = null; return; }
      const at = pending.current != null ? Math.max(tr.start, Math.min(tr.end, pending.current)) : tr.start;
      setTrack(tr); setT(at); pos.current = at; setLoading(false);
      if (pending.current != null) { const s = sampleAt(tr, at); setPanTo({ key: `open-${at}`, at: [s.lng, s.lat] }); pending.current = null; }
    });
    return () => { alive = false; };
  }, [active, plate, rangeKey]); // eslint-disable-line react-hooks/exhaustive-deps

  /* Oynatma döngüsü: gerçek zamanın `rate` katı hızla ilerler; ekranı saniyede ~30 kez günceller.
     Konum ref'te tutulur: oynarken atlama (seek) döngü tarafından ezilmesin. */
  const pos = useRef(t);
  useEffect(() => {
    if (!playing || !track) return;
    if (pos.current >= track.end) pos.current = track.start;
    let raf = 0, last = performance.now(), lastPaint = 0;
    const loop = (now: number) => {
      pos.current = skipGap(track, Math.min(track.end, pos.current + (now - last) * rate)); last = now;
      if (now - lastPaint > 33 || pos.current >= track.end) { setT(pos.current); lastPaint = now; }
      if (pos.current >= track.end) { setPlaying(false); return; }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [playing, rate, track]);

  const seek = useCallback((x: number, reveal = false) => {
    if (!track) return;
    const v = skipGap(track, Math.max(track.start, Math.min(track.end, x)));
    pos.current = v; setT(v);
    if (reveal) { const s = sampleAt(track, v); setPanTo({ key: `${v}-${Math.random()}`, at: [s.lng, s.lat] }); }
  }, [track]);
  const cur = useMemo(() => (track ? sampleAt(track, t) : null), [track, t]);
  const visits = useMemo(() => (track && fence ? visitsIn(track, fence) : []), [track, fence]);
  /** Başka bir aracın izini aç ve verilen ana git. */
  const openAt = useCallback((p: string, at: number) => {
    if (p === plate && track) { seek(at, true); return; }
    pending.current = at; setPlate(p);
  }, [plate, track, seek]);

  // Geride kalan iz (duran kayıtlar tekrar etmesin diye yalnızca konum değişince eklenir)
  const idx = cur?.idx ?? 0;
  const done = useMemo<[number, number][]>(() => {
    if (!track) return [];
    const out: [number, number][] = [];
    for (let i = 0; i <= idx; i++) { const x = track.samples[i]!; const p = out[out.length - 1]; if (!p || p[0] !== x.lng || p[1] !== x.lat) out.push([x.lng, x.lat]); }
    return out;
  }, [track, idx]);

  const on = active && !!track;
  const routes = useMemo<MapRoute[]>(() => (on && cur ? [{ id: 'hist', coords: track!.coords, done: [...done, [cur.lng, cur.lat]] }] : []), [on, track, done, cur]);
  const markers = useMemo<MapMarker[]>(() => {
    if (!on || !cur) return [];
    const pins = TRIP.map((s, i) => ({
      id: `hist-s${i}`, lng: s.at[0], lat: s.at[1], title: s.name, pin: i === 0 ? 'A' : i === TRIP.length - 1 ? 'B' : String(i),
      tone: (i === 0 ? 'success' : i === TRIP.length - 1 ? 'danger' : 'accent') as MapTone,
    }));
    const tone: MapTone = cur.speed > track!.limit ? 'danger' : cur.speed < 2 ? (cur.ign ? 'accent' : 'gray') : 'success';
    return [...pins, {
      id: 'hist-car', lng: cur.lng, lat: cur.lat, title: plate, subtitle: `${when(track, cur.t, true)} · ${cur.speed} km/sa`,
      icon: Truck, tone, heading: cur.speed > 1 ? cur.heading : undefined, label: plate,
    }];
  }, [on, cur, track, plate]);
  const fit = useMemo(() => (on ? { key: `hist-${plate}-${rangeKey}-${track!.start}`, coords: track!.coords } : null), [on, plate, rangeKey, track]);

  return {
    plate, setPlate, range, setRange, plates, track, loading, t, seek, cur, fence, setFence, visits, openAt, playing, setPlaying, rate, setRate, follow, setFollow,
    on, routes, markers, fit, panTo: on && !follow ? panTo : null, followAt: on && follow && cur ? ([cur.lng, cur.lat] as [number, number]) : null,
  };
}
export type TrackHistory = ReturnType<typeof useTrackHistory>;

/* ───────── Yan panel ───────── */

export function HistoryPanel({ h, fence }: { h: TrackHistory; fence: MapDraw }) {
  const tr = h.track;
  return (
    <div className="flex flex-col">
      <section className="flex flex-col gap-3 border-b border-separator px-4 py-3">
        <Select label="Araç" value={h.plate} onChange={h.setPlate} options={h.plates.map((p) => ({ value: p, label: p }))} />
        <RangePicker value={h.range} onChange={h.setRange} />
      </section>
      <FenceSearch h={h} fence={fence} />

      {h.loading ? (
        <div className="grid place-items-center gap-3 py-16 text-footnote text-label-secondary"><BrandLoader size={34} label="İz yükleniyor" />İz yükleniyor</div>
      ) : !tr ? (
        <p className="px-4 py-12 text-center text-footnote text-label-secondary">Bu aralıkta kayıt yok.</p>
      ) : (
        <>
          <section className="border-b border-separator px-4 py-3">
            <div className="mb-2 flex items-baseline justify-between">
              <p className="text-subheadline font-semibold">{tr.segs.length > 1 ? `${tr.segs.length} sefer` : `${TRIP[0]!.name.split(' ')[0]} ↔ ${TRIP[TRIP.length - 1]!.name.split(' ')[0]}`}</p>
              <p className="text-footnote text-label-secondary tabular-nums">{when(tr, tr.start)} – {when(tr, tr.end)}</p>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              <Stat label="Mesafe" value={fmtKm(tr.distance)} />
              <Stat label="Sürüş" value={dur(tr.driveMs)} />
              <Stat label="Durakta" value={dur(tr.stopMs)} />
              <Stat label="Ort. hız" value={`${tr.avgSpeed} km/sa`} />
              <Stat label="En yüksek" value={`${tr.maxSpeed} km/sa`} warn={tr.maxSpeed > tr.limit} />
              <Stat label="Olay" value={String(tr.events.filter((e) => e.kind === 'speeding' || e.kind === 'traffic').length)} />
            </div>
          </section>

          <section className="border-b border-separator px-4 py-3">
            <div className="mb-1.5 flex items-center justify-between">
              <h3 className="text-caption1 font-semibold tracking-wide text-label-tertiary uppercase">Hız</h3>
              <span className="text-caption2 text-label-tertiary">Sınır {tr.limit} km/sa · tıkla, git</span>
            </div>
            <SpeedChart tr={tr} t={h.t} onSeek={h.seek} bands={h.visits} />
          </section>

          <section className="px-4 py-3">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-caption1 font-semibold tracking-wide text-label-tertiary uppercase">Olaylar · {tr.events.length}</h3>
              <button type="button" onClick={() => downloadCsv(tr, h.plate)} className="flex items-center gap-1 text-footnote text-accent hover:underline"><Download className="size-3.5" strokeWidth={1.75} />CSV</button>
            </div>
            <ol className="relative -mx-2 flex flex-col">
              {tr.events.map((e, i) => <EventRow key={i} e={e} tr={tr} active={h.t >= e.t && h.t <= (e.until ?? e.t + 30000)} onClick={() => h.seek(e.t, true)} />)}
            </ol>
          </section>
        </>
      )}
    </div>
  );
}

function Stat({ label, value, warn }: { label: string; value: string; warn?: boolean }) {
  return (
    <div className="rounded-md bg-fill-quaternary px-2.5 py-1.5">
      <p className="text-caption2 text-label-secondary">{label}</p>
      <p className={cn('text-subheadline font-semibold tabular-nums', warn && 'text-danger')}>{value}</p>
    </div>
  );
}

function EventRow({ e, tr, active, onClick }: { e: TrackEvent; tr: Track; active: boolean; onClick: () => void }) {
  const m = eventMeta[e.kind];
  return (
    <li>
      <button type="button" onClick={onClick} className={cn('flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left transition-colors', active ? 'bg-accent-tint' : 'hover:bg-fill-tertiary')}>
        <span className={cn('grid size-7 shrink-0 place-items-center rounded-full', m.tone)}><m.icon className="size-3.5" strokeWidth={1.9} /></span>
        <span className="min-w-0 flex-1">
          <span className="block text-subheadline font-medium">{e.title}</span>
          <span className="block truncate text-caption1 text-label-secondary">{e.detail}</span>
        </span>
        <span className="shrink-0 font-mono text-caption1 text-label-secondary tabular-nums">{when(tr, e.t)}</span>
      </button>
    </li>
  );
}

/** Seçilen konumdan oynatma zamanı (izgara üzerinde sürükleyerek gezinme). */
function useScrub(tr: Track, onSeek: (t: number, reveal?: boolean) => void) {
  const drag = useRef(false);
  const at = (e: RPointerEvent<HTMLElement | SVGElement>, reveal = false) => {
    const r = e.currentTarget.getBoundingClientRect();
    onSeek(atFrac(tr, Math.max(0, Math.min(r.width, e.clientX - r.left)) / r.width), reveal);
  };
  return {
    onPointerDown: (e: RPointerEvent<HTMLElement | SVGElement>) => { drag.current = true; e.currentTarget.setPointerCapture(e.pointerId); at(e); },
    onPointerMove: (e: RPointerEvent<HTMLElement | SVGElement>) => { if (drag.current) at(e); },
    // Bırakınca harita o noktaya kayar.
    onPointerUp: (e: RPointerEvent<HTMLElement | SVGElement>) => { if (drag.current) at(e, true); drag.current = false; },
  };
}

function SpeedChart({ tr, t, onSeek, bands = [] }: { tr: Track; t: number; onSeek: (t: number, reveal?: boolean) => void; bands?: Visit[] }) {
  const W = 300, H = 84, top = Math.max(100, Math.ceil(tr.maxSpeed / 20) * 20);
  const x = (ms: number) => frac(tr, ms) * W;
  const y = (v: number) => H - (v / top) * (H - 4);
  const path = useMemo(() => {
    const pts = tr.samples.filter((_, i) => i % 3 === 0).map((s) => `${x(s.t).toFixed(1)},${y(s.speed).toFixed(1)}`);
    return { line: `M${pts.join('L')}`, area: `M0,${H}L${pts.join('L')}L${W},${H}Z` };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tr]);
  const scrub = useScrub(tr, onSeek);
  const cur = sampleAt(tr, t);
  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="h-24 w-full cursor-col-resize touch-none overflow-visible" {...scrub}>
        {tr.stops.map((s, i) => <rect key={i} x={x(s.from)} width={Math.max(1, x(s.to) - x(s.from))} y={0} height={H} className="fill-accent/8" />)}
        {bands.map((v, i) => <rect key={`b${i}`} x={x(v.from)} width={Math.max(1.5, x(v.to) - x(v.from))} y={H - 4} height={4} className="fill-success" />)}
        <path d={path.area} className="fill-accent/12" />
        <path d={path.line} fill="none" className="stroke-accent" strokeWidth={1.4} vectorEffect="non-scaling-stroke" />
        <line x1={0} x2={W} y1={y(tr.limit)} y2={y(tr.limit)} className="stroke-danger/70" strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />
        <line x1={x(t)} x2={x(t)} y1={0} y2={H} className="stroke-label" strokeWidth={1.2} vectorEffect="non-scaling-stroke" />
      </svg>
      {/* Oynatma noktası: SVG ölçeklenince bozulmasın diye HTML */}
      <span className="pointer-events-none absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-label ring-2 ring-bg-grouped-secondary"
        style={{ left: `${(x(t) / W) * 100}%`, top: `${(y(cur.speed) / H) * 96}px` }} />
      <div className="mt-1 flex justify-between text-caption2 text-label-tertiary tabular-nums"><span>{when(tr, tr.start)}</span><span>{when(tr, atFrac(tr, 0.5))}</span><span>{when(tr, tr.end)}</span></div>
    </div>
  );
}

/* ───────── Harita üstündeki oynatma çubuğu ───────── */

export function HistoryPlayer({ h, className, style }: { h: TrackHistory; className?: string; style?: React.CSSProperties }) {
  const tr = h.track, c = h.cur;
  if (!tr || !c) return null;
  const pct = frac(tr, h.t) * 100;
  const atEnd = h.t >= tr.end;
  return (
    <div style={style} className={cn('pointer-events-auto flex animate-pop-in flex-col gap-2 rounded-lg border border-separator bg-bg-grouped-secondary/97 p-2.5 shadow-lg backdrop-blur-sm', className)}>
      <div className="flex items-center gap-1.5">
        <IconBtn label="1 dk geri" onClick={() => h.seek(h.t - 60000, true)}><SkipBack className="size-4" strokeWidth={1.75} /></IconBtn>
        <button type="button" aria-label={h.playing ? 'Duraklat' : 'Oynat'} onClick={() => (atEnd ? (h.seek(tr.start), h.setPlaying(true)) : h.setPlaying(!h.playing))}
          className="grid size-9 shrink-0 place-items-center rounded-full bg-primary text-on-primary shadow-sm transition-transform hover:scale-105 active:scale-95">
          {h.playing ? <Pause className="size-4 fill-current" strokeWidth={1.75} /> : atEnd ? <RotateCcw className="size-4" strokeWidth={2} /> : <Play className="ml-0.5 size-4 fill-current" strokeWidth={1.75} />}
        </button>
        <IconBtn label="1 dk ileri" onClick={() => h.seek(h.t + 60000, true)}><SkipForward className="size-4" strokeWidth={1.75} /></IconBtn>

        <div className="ml-1 min-w-0 flex-1">
          <p className="font-mono text-subheadline font-semibold whitespace-nowrap tabular-nums">{hm(h.t, true)}</p>
          <p className="truncate text-caption1 text-label-secondary">
            {tr.multiDay && <span className="tabular-nums">{dShort(h.t)} · </span>}
            <span className={cn('font-medium tabular-nums', c.speed > tr.limit ? 'text-danger' : 'text-label')}>{c.speed} km/sa</span>
            {' · '}{c.stop != null ? (c.ign ? 'Durakta, kontak açık' : 'Durakta, kontak kapalı') : c.speed < 2 ? 'Bekliyor' : 'Yolda'}
          </p>
        </div>

        <div role="radiogroup" aria-label="Oynatma hızı" className="flex rounded-md bg-fill-tertiary p-0.5">
          {RATES.map((r) => (
            <button key={r} type="button" role="radio" aria-checked={h.rate === r} onClick={() => h.setRate(r)}
              className={cn('rounded-[5px] px-1.5 py-0.5 text-caption1 font-medium tabular-nums transition-colors', h.rate === r ? 'bg-bg-grouped-secondary text-label shadow-sm' : 'text-label-secondary hover:text-label')}>
              {r}×
            </button>
          ))}
        </div>
        <IconBtn label={h.follow ? 'Takibi bırak' : 'Aracı takip et'} active={h.follow} onClick={() => h.setFollow(!h.follow)}><Crosshair className="size-4" strokeWidth={1.75} /></IconBtn>
      </div>

      {/* Zaman çizgisi: duraklar mavi, olaylar işaretli; sürükleyerek gezin */}
      <Timeline tr={h.track!} t={h.t} pct={pct} onSeek={h.seek} bands={h.visits} />
    </div>
  );
}

function Timeline({ tr, t, pct, onSeek, bands = [] }: { tr: Track; t: number; pct: number; onSeek: (t: number, reveal?: boolean) => void; bands?: Visit[] }) {
  const scrub = useScrub(tr, onSeek);
  const at = (ms: number) => `${frac(tr, ms) * 100}%`;
  return (
    <div className="px-1">
      <div {...scrub} role="slider" tabIndex={0} aria-label="Zaman" aria-valuemin={tr.start} aria-valuemax={tr.end} aria-valuenow={Math.round(t)} aria-valuetext={when(tr, t, true)}
        onKeyDown={(e) => { if (e.key === 'ArrowRight') onSeek(t + 30000, true); if (e.key === 'ArrowLeft') onSeek(t - 30000, true); }}
        className="group relative h-5 cursor-pointer touch-none outline-none">
        <div className="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 overflow-hidden rounded-full bg-fill-secondary">
          {tr.stops.map((s, i) => <span key={i} className="absolute inset-y-0 bg-accent/30" style={{ left: at(s.from), width: `calc(${at(s.to)} - ${at(s.from)})` }} />)}
          <span className="absolute inset-y-0 left-0 bg-accent" style={{ width: `${pct}%` }} />
          {/* Seferler arası (daraltılmış) boşluklar */}
          {tr.segs.slice(1).map((sg, i) => <span key={`g${i}`} className="absolute inset-y-0 bg-bg-grouped-secondary/80" style={{ left: at(tr.segs[i]!.to), width: `calc(${at(sg.from)} - ${at(tr.segs[i]!.to)})` }} />)}
        </div>
        {/* Bölge içinde geçen aralıklar */}
        {bands.map((v, i) => <span key={i} title={`Bölgede · ${when(tr, v.from)}–${when(tr, v.to)}`} className="absolute bottom-0 h-1 rounded-full bg-success" style={{ left: at(v.from), width: `max(3px, calc(${at(v.to)} - ${at(v.from)}))` }} />)}
        {tr.events.filter((e) => e.kind === 'speeding' || e.kind === 'traffic').map((e, i) => (
          <span key={i} title={`${e.title} · ${when(tr, e.t)}`} className={cn('absolute top-0 h-1.5 w-0.5 -translate-x-1/2 rounded-full', e.kind === 'speeding' ? 'bg-danger' : 'bg-warning')} style={{ left: at(e.t) }} />
        ))}
        <span className="absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-bg-grouped-secondary shadow-md ring-2 ring-accent transition-transform group-focus-visible:scale-125 group-active:scale-125" style={{ left: `${pct}%` }} />
      </div>
      <div className="flex justify-between text-caption2 text-label-tertiary tabular-nums"><span>{when(tr, tr.start)}</span><span>{when(tr, tr.end)}</span></div>
    </div>
  );
}

function IconBtn({ label, active, onClick, children }: { label: string; active?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-label={label} title={label} aria-pressed={active} onClick={onClick}
      className={cn('grid size-8 shrink-0 place-items-center rounded-md transition-colors', active ? 'bg-accent-tint text-accent' : 'text-label-secondary hover:bg-fill-tertiary hover:text-label')}>
      {children}
    </button>
  );
}

/* ───────── Bölge (geofence) araması ───────── */

const FENCE_TOOLS = [
  { tool: 'polygon' as const, label: 'Poligon', icon: Pentagon },
  { tool: 'rectangle' as const, label: 'Dikdörtgen', icon: Square },
  { tool: 'circle' as const, label: 'Daire', icon: Circle },
];

function FenceSearch({ h, fence }: { h: TrackHistory; fence: MapDraw }) {
  const f = fence.features[0];
  const drawing = fence.tool !== 'select';
  const [scope, setScope] = useState<'one' | 'all'>('one');
  const [all, setAll] = useState<{ plate: string; visits: Visit[] }[] | null>(null);
  const [busy, setBusy] = useState(false);

  // Çizilen bölgeyi geçmiş hesabına ver
  const gKey = f ? JSON.stringify(f.geometry.coordinates) : '';
  const g = useMemo(() => f?.geometry ?? null, [gKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const { setFence } = h;
  useEffect(() => { setFence(g); }, [g, setFence]);
  const platesKey = h.plates.join('|');

  // Tüm araçlar: seçilen günün izlerinde bölgeye girenler
  useEffect(() => {
    if (scope !== 'all' || !g) { setAll(null); return; }
    let alive = true;
    setBusy(true);
    const t = setTimeout(async () => {
      const res: { plate: string; visits: Visit[] }[] = [];
      const [from, to] = rangeBounds(h.range);
      for (const p of h.plates) { const tr = await loadRange(p, from, to); if (tr) res.push({ plate: p, visits: visitsIn(tr, g) }); }
      if (!alive) return;
      setAll(res.filter((r) => r.visits.length).sort((a, b) => a.visits[0]!.from - b.visits[0]!.from));
      setBusy(false);
    }, 250);
    return () => { alive = false; clearTimeout(t); };
  }, [scope, g, JSON.stringify(h.range), platesKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const total = (vs: Visit[]) => vs.reduce((s, v) => s + (v.to - v.from), 0);

  return (
    <section className="border-b border-separator px-4 py-3">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-caption1 font-semibold tracking-wide text-label-tertiary uppercase">Bölge araması</h3>
        {f && <button type="button" onClick={() => fence.clear()} className="flex items-center gap-1 text-footnote text-label-secondary hover:text-danger"><Trash2 className="size-3.5" strokeWidth={1.75} />Sil</button>}
      </div>

      {!f ? (
        <>
          <div className="grid grid-cols-3 gap-1.5">
            {FENCE_TOOLS.map((x) => (
              <button key={x.tool} type="button" aria-pressed={fence.tool === x.tool} onClick={() => fence.setTool(fence.tool === x.tool ? 'select' : x.tool)}
                className={cn('flex h-9 items-center justify-center gap-1.5 rounded-md border text-footnote font-medium transition-colors',
                  fence.tool === x.tool ? 'border-accent bg-accent-tint text-accent' : 'border-separator text-label-secondary hover:bg-fill-tertiary hover:text-label')}>
                <x.icon className="size-3.5" strokeWidth={1.75} />{x.label}
              </button>
            ))}
          </div>
          {drawing && <p className="mt-2 text-caption1 text-label-secondary">Haritada çiz · Esc: vazgeç</p>}
        </>
      ) : (
        <>
          <div className="mb-2 flex items-center gap-2 rounded-md bg-fill-quaternary px-2.5 py-2">
            <span className="size-3 shrink-0 rounded-xs" style={{ background: f.color }} />
            <span className="flex-1 text-footnote font-medium">{f.mode === 'circle' ? `Daire · r ${fmtLen(f.radius ?? 0)}` : f.mode === 'rectangle' ? 'Dikdörtgen' : 'Poligon'}</span>
            <span className="text-caption1 text-label-secondary tabular-nums">{fmtArea(geoArea(f.geometry))} · {fmtDonum(geoArea(f.geometry))}</span>
            <button type="button" aria-label="Bölgeye yakınlaştır" title="Bölgeye yakınlaştır" onClick={() => fence.zoomTo([f.id])} className="grid size-6 place-items-center rounded-xs text-label-tertiary hover:bg-fill-tertiary hover:text-label"><Crosshair className="size-3.5" strokeWidth={1.75} /></button>
          </div>
          <div role="radiogroup" aria-label="Arama kapsamı" className="mb-2 grid grid-cols-2 rounded-md bg-fill-tertiary p-0.5">
            {([['one', h.plate], ['all', 'Tüm araçlar']] as const).map(([k, l]) => (
              <button key={k} type="button" role="radio" aria-checked={scope === k} onClick={() => setScope(k)}
                className={cn('flex h-7 items-center justify-center gap-1.5 rounded-[5px] text-footnote font-medium transition-colors', scope === k ? 'bg-bg-grouped-secondary text-label shadow-sm' : 'text-label-secondary hover:text-label')}>
                {k === 'all' ? <Search className="size-3.5" strokeWidth={1.75} /> : <TruckIcon className="size-3.5" strokeWidth={1.75} />}{l}
              </button>
            ))}
          </div>

          {scope === 'one' ? (
            h.visits.length ? (
              <ol className="-mx-2 flex flex-col">
                {h.visits.map((v, i) => (
                  <li key={i}>
                    <button type="button" onClick={() => h.seek(v.from, true)} className="flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left hover:bg-fill-tertiary">
                      <span className="grid size-6 shrink-0 place-items-center rounded-full bg-success/12 text-caption1 font-semibold text-success tabular-nums">{i + 1}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-mono text-subheadline tabular-nums">{when(h.track, v.from, true)} → {hm(v.to, true)}</span>
                        <span className="block text-caption1 text-label-secondary">{dur(v.to - v.from)} · {fmtLen(v.dist)}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ol>
            ) : <p className="py-2 text-footnote text-label-secondary">Bu araç bu aralıkta bölgeye girmedi.</p>
          ) : busy || !all ? (
            <div className="flex items-center gap-2 py-2 text-footnote text-label-secondary"><BrandLoader size={16} label="Aranıyor" />Araçların izleri taranıyor</div>
          ) : all.length ? (
            <ol className="-mx-2 flex flex-col">
              <li className="px-2 pb-1 text-caption1 text-label-tertiary">{all.length} / {h.plates.length} araç bölgeye girdi</li>
              {all.map((r) => (
                <li key={r.plate}>
                  <button type="button" onClick={() => h.openAt(r.plate, r.visits[0]!.from)}
                    className={cn('flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left', r.plate === h.plate ? 'bg-accent-tint' : 'hover:bg-fill-tertiary')}>
                    <span className="min-w-0 flex-1">
                      <span className="block font-mono text-subheadline font-semibold">{r.plate}</span>
                      <span className="block text-caption1 text-label-secondary">{r.visits.length} giriş · toplam {dur(total(r.visits))}</span>
                    </span>
                    <span className="shrink-0 font-mono text-caption1 text-label-secondary tabular-nums">{h.range.kind !== 'day' ? `${dShort(r.visits[0]!.from)} ${hm(r.visits[0]!.from)}` : hm(r.visits[0]!.from)}</span>
                  </button>
                </li>
              ))}
            </ol>
          ) : <p className="py-2 text-footnote text-label-secondary">Bu aralıkta hiçbir araç bölgeye girmedi.</p>}
        </>
      )}
    </section>
  );
}

/* ───────── Zaman seçici ───────── */

const pad2 = (n: number) => String(n).padStart(2, '0');
const offOf = (t: number) => Math.max(0, Math.round((startOf(0) - new Date(t).setHours(0, 0, 0, 0)) / 864e5));
const hhmm = (t: number) => { const d = new Date(t); return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`; };
const compose = (off: number, time: string) => { const [hh, mm] = time.split(':').map(Number); return startOf(off) + ((hh ?? 0) * 60 + (mm ?? 0)) * 60000; };

function RangePicker({ value, onChange }: { value: HistRange; onChange: (r: HistRange) => void }) {
  const setKind = (k: HistRange['kind']) => {
    if (k === value.kind) return;
    if (k === 'day') onChange({ kind: 'day', day: 0 });
    else if (k === 'last') onChange({ kind: 'last', n: 2, unit: 'h' });
    else { const [f, t] = rangeBounds(value); onChange({ kind: 'span', from: f, to: Math.min(t, Date.now()) }); }
  };
  return (
    <div className="flex flex-col gap-2">
      <Segmented<HistRange['kind']> label="Zaman" className="w-full" value={value.kind} onChange={setKind}
        options={[{ value: 'day', label: 'Gün' }, { value: 'last', label: 'Son' }, { value: 'span', label: 'Aralık' }]} />

      {value.kind === 'day' && <Select aria-label="Gün" value={String(value.day)} onChange={(v) => onChange({ kind: 'day', day: Number(v) })} options={DAYS} />}

      {value.kind === 'last' && (
        <>
          <div className="flex items-end gap-2">
            <NumberInput value={value.n} min={1} max={UNIT_MAX[value.unit]} onChange={(n) => onChange({ ...value, n: Math.round(n) || 1 })} />
            <Select aria-label="Birim" className="min-w-0 flex-1" value={value.unit} options={UNITS}
              onChange={(u) => onChange({ kind: 'last', unit: u as Unit, n: Math.min(value.n, UNIT_MAX[u as Unit]) })} />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {QUICK.map((q) => {
              const on = value.n === q.n && value.unit === q.unit;
              return (
                <button key={q.label} type="button" aria-pressed={on} onClick={() => onChange({ kind: 'last', n: q.n, unit: q.unit })}
                  className={cn('h-7 rounded-full border px-2.5 text-footnote font-medium transition-colors', on ? 'border-accent bg-accent-tint text-accent' : 'border-separator text-label-secondary hover:bg-fill-tertiary hover:text-label')}>
                  {q.label}
                </button>
              );
            })}
          </div>
        </>
      )}

      {value.kind === 'span' && (
        <>
          {(['from', 'to'] as const).map((k) => (
            <div key={k} className="flex items-end gap-2">
              <Select label={k === 'from' ? 'Başlangıç' : 'Bitiş'} className="min-w-0 flex-1" value={String(offOf(value[k]))} options={SPAN_DAYS}
                onChange={(d) => onChange({ ...value, [k]: compose(Number(d), hhmm(value[k])) })} />
              <TimePicker value={hhmm(value[k])} onChange={(tm) => onChange({ ...value, [k]: compose(offOf(value[k]), tm) })} />
            </div>
          ))}
          {value.to <= value.from && <p className="text-caption1 text-danger">Bitiş, başlangıçtan sonra olmalı.</p>}
        </>
      )}
    </div>
  );
}
