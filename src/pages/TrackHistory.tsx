import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as RPointerEvent } from 'react';
import {
  Crosshair, Download, Flag, Gauge, KeyRound, Navigation, Pause, Play, Power, RotateCcw, SkipBack, SkipForward, Square, TrafficCone, Truck, type LucideIcon,
} from 'lucide-react';
import { BrandLoader, Select, type MapMarker, type MapRoute, type MapTone } from '@/components/ui';
import { cn } from '@/lib/cn';
import { fmtKm } from '@/lib/routing';
import { downloadCsv, loadTrack, sampleAt, TRIP, type Track, type TrackEvent, type TrackEventKind } from '@/lib/trackHistory';

const RATES = [10, 30, 60, 120, 300] as const;
const DAYS = [
  { value: '0', label: 'Bugün' }, { value: '1', label: 'Dün' },
  ...[2, 3, 4, 5, 6].map((d) => ({ value: String(d), label: new Date(Date.now() - d * 864e5).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', weekday: 'long' }) })),
];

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
  const [day, setDay] = useState('0');
  const [track, setTrack] = useState<Track | null>(null);
  const [loading, setLoading] = useState(false);
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [rate, setRate] = useState<(typeof RATES)[number]>(60);
  const [follow, setFollow] = useState(false);

  useEffect(() => {
    if (!active) { setPlaying(false); return; }
    let alive = true;
    setLoading(true); setPlaying(false);
    loadTrack(plate, Number(day)).then((tr) => { if (!alive) return; setTrack(tr); setT(tr.start); pos.current = tr.start; setLoading(false); });
    return () => { alive = false; };
  }, [active, plate, day]);

  /* Oynatma döngüsü: gerçek zamanın `rate` katı hızla ilerler; ekranı saniyede ~30 kez günceller.
     Konum ref'te tutulur: oynarken atlama (seek) döngü tarafından ezilmesin. */
  const pos = useRef(t);
  useEffect(() => {
    if (!playing || !track) return;
    if (pos.current >= track.end) pos.current = track.start;
    let raf = 0, last = performance.now(), lastPaint = 0;
    const loop = (now: number) => {
      pos.current = Math.min(track.end, pos.current + (now - last) * rate); last = now;
      if (now - lastPaint > 33 || pos.current >= track.end) { setT(pos.current); lastPaint = now; }
      if (pos.current >= track.end) { setPlaying(false); return; }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [playing, rate, track]);

  // Atlanan noktaya haritayı kaydırmak için (sürüklerken değil, bırakınca / tıklayınca)
  const [panTo, setPanTo] = useState<{ key: string; at: [number, number] } | null>(null);
  const seek = useCallback((x: number, reveal = false) => {
    if (!track) return;
    const v = Math.max(track.start, Math.min(track.end, x));
    pos.current = v; setT(v);
    if (reveal) { const s = sampleAt(track, v); setPanTo({ key: `${v}-${Math.random()}`, at: [s.lng, s.lat] }); }
  }, [track]);
  const cur = useMemo(() => (track ? sampleAt(track, t) : null), [track, t]);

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
      id: 'hist-car', lng: cur.lng, lat: cur.lat, title: plate, subtitle: `${hm(cur.t, true)} · ${cur.speed} km/sa`,
      icon: Truck, tone, heading: cur.speed > 1 ? cur.heading : undefined, label: plate,
    }];
  }, [on, cur, track, plate]);
  const fit = useMemo(() => (on ? { key: `hist-${plate}-${day}-${track!.start}`, coords: track!.coords } : null), [on, plate, day, track]);

  return {
    plate, setPlate, day, setDay, plates, track, loading, t, seek, cur, playing, setPlaying, rate, setRate, follow, setFollow,
    on, routes, markers, fit, panTo: on && !follow ? panTo : null, followAt: on && follow && cur ? ([cur.lng, cur.lat] as [number, number]) : null,
  };
}
export type TrackHistory = ReturnType<typeof useTrackHistory>;

/* ───────── Yan panel ───────── */

export function HistoryPanel({ h }: { h: TrackHistory }) {
  const tr = h.track;
  return (
    <div className="flex flex-col">
      <section className="grid grid-cols-2 gap-2 border-b border-separator px-4 py-3">
        <Select label="Araç" value={h.plate} onChange={h.setPlate} options={h.plates.map((p) => ({ value: p, label: p }))} />
        <Select label="Gün" value={h.day} onChange={h.setDay} options={DAYS} />
      </section>

      {h.loading || !tr ? (
        <div className="grid place-items-center gap-3 py-16 text-footnote text-label-secondary"><BrandLoader size={34} label="İz yükleniyor" />İz yükleniyor</div>
      ) : (
        <>
          <section className="border-b border-separator px-4 py-3">
            <div className="mb-2 flex items-baseline justify-between">
              <p className="text-subheadline font-semibold">{TRIP[0]!.name.split(' ')[0]} → {TRIP[TRIP.length - 1]!.name.split(' ')[0]}</p>
              <p className="text-footnote text-label-secondary tabular-nums">{hm(tr.start)} – {hm(tr.end)}</p>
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
            <SpeedChart tr={tr} t={h.t} onSeek={h.seek} />
          </section>

          <section className="px-4 py-3">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-caption1 font-semibold tracking-wide text-label-tertiary uppercase">Olaylar · {tr.events.length}</h3>
              <button type="button" onClick={() => downloadCsv(tr, h.plate)} className="flex items-center gap-1 text-footnote text-accent hover:underline"><Download className="size-3.5" strokeWidth={1.75} />CSV</button>
            </div>
            <ol className="relative -mx-2 flex flex-col">
              {tr.events.map((e, i) => <EventRow key={i} e={e} active={h.t >= e.t && h.t <= (e.until ?? e.t + 30000)} onClick={() => h.seek(e.t, true)} />)}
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

function EventRow({ e, active, onClick }: { e: TrackEvent; active: boolean; onClick: () => void }) {
  const m = eventMeta[e.kind];
  return (
    <li>
      <button type="button" onClick={onClick} className={cn('flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left transition-colors', active ? 'bg-accent-tint' : 'hover:bg-fill-tertiary')}>
        <span className={cn('grid size-7 shrink-0 place-items-center rounded-full', m.tone)}><m.icon className="size-3.5" strokeWidth={1.9} /></span>
        <span className="min-w-0 flex-1">
          <span className="block text-subheadline font-medium">{e.title}</span>
          <span className="block truncate text-caption1 text-label-secondary">{e.detail}</span>
        </span>
        <span className="shrink-0 font-mono text-caption1 text-label-secondary tabular-nums">{hm(e.t)}</span>
      </button>
    </li>
  );
}

/** Seçilen konumdan oynatma zamanı (izgara üzerinde sürükleyerek gezinme). */
function useScrub(tr: Track, onSeek: (t: number, reveal?: boolean) => void) {
  const drag = useRef(false);
  const at = (e: RPointerEvent<HTMLElement | SVGElement>, reveal = false) => {
    const r = e.currentTarget.getBoundingClientRect();
    onSeek(tr.start + (Math.max(0, Math.min(r.width, e.clientX - r.left)) / r.width) * (tr.end - tr.start), reveal);
  };
  return {
    onPointerDown: (e: RPointerEvent<HTMLElement | SVGElement>) => { drag.current = true; e.currentTarget.setPointerCapture(e.pointerId); at(e); },
    onPointerMove: (e: RPointerEvent<HTMLElement | SVGElement>) => { if (drag.current) at(e); },
    // Bırakınca harita o noktaya kayar.
    onPointerUp: (e: RPointerEvent<HTMLElement | SVGElement>) => { if (drag.current) at(e, true); drag.current = false; },
  };
}

function SpeedChart({ tr, t, onSeek }: { tr: Track; t: number; onSeek: (t: number, reveal?: boolean) => void }) {
  const W = 300, H = 84, top = Math.max(100, Math.ceil(tr.maxSpeed / 20) * 20);
  const x = (ms: number) => ((ms - tr.start) / (tr.end - tr.start)) * W;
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
        <path d={path.area} className="fill-accent/12" />
        <path d={path.line} fill="none" className="stroke-accent" strokeWidth={1.4} vectorEffect="non-scaling-stroke" />
        <line x1={0} x2={W} y1={y(tr.limit)} y2={y(tr.limit)} className="stroke-danger/70" strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />
        <line x1={x(t)} x2={x(t)} y1={0} y2={H} className="stroke-label" strokeWidth={1.2} vectorEffect="non-scaling-stroke" />
      </svg>
      {/* Oynatma noktası: SVG ölçeklenince bozulmasın diye HTML */}
      <span className="pointer-events-none absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-label ring-2 ring-bg-grouped-secondary"
        style={{ left: `${(x(t) / W) * 100}%`, top: `${(y(cur.speed) / H) * 96}px` }} />
      <div className="mt-1 flex justify-between text-caption2 text-label-tertiary tabular-nums"><span>{hm(tr.start)}</span><span>{hm((tr.start + tr.end) / 2)}</span><span>{hm(tr.end)}</span></div>
    </div>
  );
}

/* ───────── Harita üstündeki oynatma çubuğu ───────── */

export function HistoryPlayer({ h, className, style }: { h: TrackHistory; className?: string; style?: React.CSSProperties }) {
  const tr = h.track, c = h.cur;
  if (!tr || !c) return null;
  const pct = ((h.t - tr.start) / (tr.end - tr.start)) * 100;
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
          <p className="font-mono text-subheadline font-semibold tabular-nums">{hm(h.t, true)}</p>
          <p className="truncate text-caption1 text-label-secondary">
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
      <Timeline tr={h.track!} t={h.t} pct={pct} onSeek={h.seek} />
    </div>
  );
}

function Timeline({ tr, t, pct, onSeek }: { tr: Track; t: number; pct: number; onSeek: (t: number, reveal?: boolean) => void }) {
  const scrub = useScrub(tr, onSeek);
  const at = (ms: number) => `${((ms - tr.start) / (tr.end - tr.start)) * 100}%`;
  return (
    <div className="px-1">
      <div {...scrub} role="slider" tabIndex={0} aria-label="Zaman" aria-valuemin={tr.start} aria-valuemax={tr.end} aria-valuenow={Math.round(t)} aria-valuetext={hm(t, true)}
        onKeyDown={(e) => { if (e.key === 'ArrowRight') onSeek(t + 30000, true); if (e.key === 'ArrowLeft') onSeek(t - 30000, true); }}
        className="group relative h-5 cursor-pointer touch-none outline-none">
        <div className="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 overflow-hidden rounded-full bg-fill-secondary">
          {tr.stops.map((s, i) => <span key={i} className="absolute inset-y-0 bg-accent/30" style={{ left: at(s.from), width: `calc(${at(s.to)} - ${at(s.from)})` }} />)}
          <span className="absolute inset-y-0 left-0 bg-accent" style={{ width: `${pct}%` }} />
        </div>
        {tr.events.filter((e) => e.kind === 'speeding' || e.kind === 'traffic').map((e, i) => (
          <span key={i} title={`${e.title} · ${hm(e.t)}`} className={cn('absolute top-0 h-1.5 w-0.5 -translate-x-1/2 rounded-full', e.kind === 'speeding' ? 'bg-danger' : 'bg-warning')} style={{ left: at(e.t) }} />
        ))}
        <span className="absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-bg-grouped-secondary shadow-md ring-2 ring-accent transition-transform group-focus-visible:scale-125 group-active:scale-125" style={{ left: `${pct}%` }} />
      </div>
      <div className="flex justify-between text-caption2 text-label-tertiary tabular-nums"><span>{hm(tr.start)}</span><span>{hm(tr.end)}</span></div>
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
