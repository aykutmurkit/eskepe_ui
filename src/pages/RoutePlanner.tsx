import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDownUp, ArrowUp, ArrowUpLeft, ArrowUpRight, Bike, Car, Check, Copy, CornerUpLeft, CornerUpRight, Crosshair, Flag, Footprints, GripVertical, LocateFixed,
  Loader2, MapPin, Merge, Plus, RotateCw, Search, Send, Split, Undo2, X, type LucideIcon,
} from 'lucide-react';
import { BrandLoader, Button, Marquee, type MapMarker, type MapRoute, type MapTone } from '@/components/ui';
import { cn } from '@/lib/cn';
import { fmtDur, fmtKm, getRoutes, reversePlace, searchPlaces, type LngLat, type Place, type Profile, type RouteResult, type RouteStep } from '@/lib/routing';
import { useToast } from '@/lib/toast';

/* ───────── Durum: rota planlayıcı (harita ve panel aynı nesneyi kullanır) ───────── */

type Stop = { id: string; place: Place | null };
let seq = 0;
const newStop = (place: Place | null = null): Stop => ({ id: `s${++seq}`, place });
const ISTANBUL: LngLat = [29.0, 41.02];

const P = (name: string, detail: string, coord: LngLat): Place => ({ id: name, name, detail, coord });
const EXAMPLES: { label: string; stops: Place[]; profile?: Profile }[] = [
  { label: 'İstanbul → Edirne', stops: [P('Sultanahmet', 'Fatih, İstanbul', [28.9768, 41.0054]), P('Selimiye Camii', 'Merkez, Edirne', [26.5597, 41.6781])] },
  { label: 'İstanbul → Ankara, Bolu üzerinden', stops: [P('Kadıköy', 'İstanbul', [29.0263, 40.9903]), P('Bolu', 'Merkez, Bolu', [31.6061, 40.7350]), P('Kızılay', 'Çankaya, Ankara', [32.8541, 39.9208])] },
  { label: 'Kadıköy → Sarıyer', stops: [P('Kadıköy İskelesi', 'Kadıköy, İstanbul', [29.0219, 40.9925]), P('Sarıyer', 'İstanbul', [29.0560, 41.1669])] },
  { label: 'Galata → Karaköy (yaya)', profile: 'foot', stops: [P('Galata Kulesi', 'Beyoğlu, İstanbul', [28.9741, 41.0256]), P('Karaköy', 'Beyoğlu, İstanbul', [28.9773, 41.0222])] },
];

export type RoutePlanner = ReturnType<typeof useRoutePlanner>;

export function useRoutePlanner() {
  const [profile, setProfile] = useState<Profile>('car');
  const [stops, setStops] = useState<Stop[]>(() => [newStop(), newStop()]);
  const [pickIdx, setPickIdx] = useState<number | null>(null);
  const [results, setResults] = useState<RouteResult[]>([]);
  const [active, setActive] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [fitKey, setFitKey] = useState(0);

  const filled = useMemo(() => stops.filter((s) => s.place), [stops]);
  const routeKey = filled.map((s) => s.place!.coord.join(',')).join(';') + profile;

  /* İki ya da daha çok nokta varsa rotayı hesapla (eski istek iptal edilir). */
  useEffect(() => {
    if (filled.length < 2) { setResults([]); setError(''); setLoading(false); return; }
    const ac = new AbortController();
    setLoading(true); setError('');
    const t = setTimeout(() => {
      getRoutes(filled.map((s) => s.place!.coord), profile, ac.signal)
        .then((r) => { setResults(r); setActive(0); setFitKey((k) => k + 1); })
        .catch((e: Error) => { if (e.name !== 'AbortError') { setResults([]); setError(e.message || 'Rota hesaplanamadı.'); } })
        .finally(() => { if (!ac.signal.aborted) setLoading(false); });
    }, 200);
    return () => { clearTimeout(t); ac.abort(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routeKey]);

  const setPlace = useCallback((i: number, place: Place | null) => setStops((s) => s.map((x, j) => (j === i ? { ...x, place } : x))), []);
  const addStop = () => setStops((s) => [...s.slice(0, -1), newStop(), s[s.length - 1]!]);
  /** Dışarıdan (harita araması) nokta ver: başlangıç, varış ya da ara durak. */
  const placeAt = (role: 'start' | 'end' | 'via', p: Place) => setStops((s) => {
    if (role === 'start') return s.map((x, i) => (i === 0 ? { ...x, place: p } : x));
    if (role === 'end') return s.map((x, i) => (i === s.length - 1 ? { ...x, place: p } : x));
    const empty = s.findIndex((x, i) => i > 0 && i < s.length - 1 && !x.place);
    return empty > 0 ? s.map((x, i) => (i === empty ? { ...x, place: p } : x)) : [...s.slice(0, -1), newStop(p), s[s.length - 1]!];
  });
  const removeStop = (i: number) => setStops((s) => (s.length > 2 ? s.filter((_, j) => j !== i) : s.map((x, j) => (j === i ? { ...x, place: null } : x))));
  const reverse = () => setStops((s) => [...s].reverse());
  const move = (from: number, to: number) => setStops((s) => { const n = [...s]; const [x] = n.splice(from, 1); n.splice(to, 0, x!); return n; });
  const clear = () => { setStops([newStop(), newStop()]); setPickIdx(null); };
  const loadExample = (i: number) => { const ex = EXAMPLES[i]!; setStops(ex.stops.map((p) => newStop(p))); setProfile(ex.profile ?? 'car'); setPickIdx(null); };

  /** Haritaya tıklama: seçim modundaki noktayı, yoksa ilk boş noktayı doldurur. */
  const mapClick = useCallback((c: LngLat) => {
    const idx = pickIdx ?? stops.findIndex((s) => !s.place);
    if (idx < 0) return;
    const temp: Place = { id: c.join(','), name: 'Adres aranıyor…', detail: `${c[1].toFixed(4)}, ${c[0].toFixed(4)}`, coord: c };
    const id = stops[idx]!.id;
    setStops((s) => s.map((x) => (x.id === id ? { ...x, place: temp } : x)));
    setPickIdx(null);
    reversePlace(c).then((p) => setStops((s) => s.map((x) => (x.id === id && x.place === temp ? { ...x, place: p } : x))));
  }, [pickIdx, stops]);

  const markers = useMemo<MapMarker[]>(() => stops.flatMap((s, i) => {
    if (!s.place) return [];
    const last = i === stops.length - 1, first = i === 0;
    const tone: MapTone = first ? 'success' : last ? 'danger' : 'accent';
    return [{ id: `wp-${s.id}`, lng: s.place.coord[0], lat: s.place.coord[1], title: s.place.name, subtitle: s.place.detail, tone, pin: letter(i) }];
  }), [stops]);

  const routes = useMemo<MapRoute[]>(() => [
    ...results.map((r, i) => ({ id: `alt-${i}`, coords: r.coords, variant: 'alt' as const })).filter((_, i) => i !== active),
    ...(results[active] ? [{ id: 'route', coords: results[active]!.coords, variant: 'solid' as const }] : []),
  ], [results, active]);

  const fit = useMemo(() => (results[0] ? { key: `r${fitKey}`, coords: results.flatMap((r) => r.coords) } : null), [results, fitKey]);
  const onRouteClick = useCallback((id: string) => { const i = Number(id.replace('alt-', '')); if (!Number.isNaN(i)) setActive(i); }, []);

  return {
    profile, setProfile, stops, setPlace, addStop, placeAt, removeStop, reverse, move, clear, loadExample,
    pickIdx, setPickIdx, results, active, setActive, loading, error, mapClick, markers, routes, fit, onRouteClick,
  };
}

const letter = (i: number) => String.fromCharCode(65 + i);

/* ───────── Panel ───────── */

const PROFILES: { id: Profile; label: string; icon: LucideIcon }[] = [
  { id: 'car', label: 'Araç', icon: Car }, { id: 'bike', label: 'Bisiklet', icon: Bike }, { id: 'foot', label: 'Yaya', icon: Footprints },
];

export function RoutePanel({ rp }: { rp: RoutePlanner }) {
  const toast = useToast();
  const [locating, setLocating] = useState(false);
  /** Tarayıcıdan konumu al, adresini bulup başlangıca yaz. */
  const locateMe = () => {
    if (!navigator.geolocation) { toast({ title: 'Tarayıcın konum paylaşmayı desteklemiyor', tone: 'danger' }); return; }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const c: LngLat = [pos.coords.longitude, pos.coords.latitude];
        const p = await reversePlace(c).catch(() => null);
        rp.placeAt('start', { ...(p ?? { id: c.join(','), name: 'Konumum', detail: '', coord: c }), coord: c, kind: 'Konum' });
        setLocating(false);
      },
      (err) => {
        setLocating(false);
        toast({
          title: err.code === err.PERMISSION_DENIED ? 'Konum izni verilmedi' : 'Konum alınamadı',
          message: err.code === err.PERMISSION_DENIED ? 'Tarayıcının adres çubuğundaki konum simgesinden izin verebilirsin.' : 'Biraz sonra yeniden dene ya da adres yaz.',
          tone: 'danger',
        });
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  };
  const [allSteps, setAllSteps] = useState(false);
  const [drag, setDrag] = useState<number | null>(null);
  const r = rp.results[rp.active];
  const n = rp.stops.length;
  useEffect(() => setAllSteps(false), [r]);

  const copySteps = () => {
    if (!r) return;
    const head = `${rp.stops.filter((s) => s.place).map((s) => s.place!.name).join(' → ')} · ${fmtKm(r.distance)} · ${fmtDur(r.duration)}`;
    navigator.clipboard?.writeText([head, '', ...r.steps.map((s, i) => `${i + 1}. ${s.text} (${fmtKm(s.distance)})`)].join('\n'))
      .then(() => toast({ title: 'Yönergeler kopyalandı' }), () => toast({ title: 'Kopyalanamadı', tone: 'danger' }));
  };

  return (
    <div className="flex flex-col">
      <div className="flex flex-col gap-3 border-b border-separator p-4">
        {/* Ulaşım türü */}
        <div className="grid grid-cols-3 gap-1 rounded-md bg-fill-tertiary p-0.5" role="radiogroup" aria-label="Ulaşım türü">
          {PROFILES.map((p) => (
            <button key={p.id} type="button" role="radio" aria-checked={rp.profile === p.id} onClick={() => rp.setProfile(p.id)}
              className={cn('flex h-7 items-center justify-center gap-1.5 rounded-[5px] text-footnote font-medium transition-colors',
                rp.profile === p.id ? 'bg-bg-grouped-secondary text-label shadow-sm' : 'text-label-secondary hover:text-label')}>
              <p.icon className="size-3.5" strokeWidth={1.75} />{p.label}
            </button>
          ))}
        </div>

        {/* Noktalar */}
        <ol className="relative flex flex-col gap-2">
          {/* Noktaları birleştiren kesikli çizgi */}
          <span aria-hidden className="absolute top-4 bottom-4 left-[11px] border-l-2 border-dotted border-separator" />
          {rp.stops.map((s, i) => (
            <li key={s.id} draggable onDragStart={() => setDrag(i)} onDragEnd={() => setDrag(null)}
              onDragOver={(e) => { e.preventDefault(); if (drag != null && drag !== i) { rp.move(drag, i); setDrag(i); } }}
              className={cn('group relative flex items-center gap-2', drag === i && 'opacity-50')}>
              <span className={cn('relative z-10 grid size-6 shrink-0 place-items-center rounded-full text-caption2 font-bold text-white ring-2 ring-bg-grouped-secondary',
                i === 0 ? 'bg-success' : i === n - 1 ? 'bg-danger' : 'bg-accent')}>{letter(i)}</span>
              <PlaceInput place={s.place} onChange={(p) => rp.setPlace(i, p)}
                placeholder={i === 0 ? 'Başlangıç noktası' : i === n - 1 ? 'Varış noktası' : 'Ara durak (ör. Edirne)'} />
              <div className="flex shrink-0 items-center">
                {i === 0 && (
                  <IconBtn label="Konumumu kullan" onClick={locateMe}>
                    {locating ? <Loader2 className="size-3.5 animate-spin" /> : <LocateFixed className="size-3.5" strokeWidth={1.75} />}
                  </IconBtn>
                )}
                <IconBtn label="Haritada seç" active={rp.pickIdx === i} onClick={() => rp.setPickIdx(rp.pickIdx === i ? null : i)}><Crosshair className="size-3.5" strokeWidth={1.75} /></IconBtn>
                {(n > 2 || s.place) && <IconBtn label={n > 2 ? 'Noktayı kaldır' : 'Temizle'} onClick={() => rp.removeStop(i)}><X className="size-3.5" strokeWidth={1.75} /></IconBtn>}
                {n > 2 && <GripVertical aria-hidden className="size-3.5 cursor-grab text-label-tertiary opacity-0 group-hover:opacity-100" />}
              </div>
            </li>
          ))}
        </ol>
        {rp.pickIdx != null && (
          <p className="flex items-center gap-1.5 rounded-md bg-accent-tint px-2.5 py-1.5 text-footnote text-accent">
            <Crosshair className="size-3.5" strokeWidth={1.75} />{letter(rp.pickIdx)} noktası için haritada bir yere tıkla.
          </p>
        )}
        <div className="flex items-center gap-1">
          <Button size="sm" variant="plain" icon={Plus} onClick={rp.addStop} disabled={n >= 8}>Ara durak ekle</Button>
          <Button size="sm" variant="plain" icon={ArrowDownUp} onClick={rp.reverse}>Ters çevir</Button>
          <span className="flex-1" />
          {rp.stops.some((s) => s.place) && <Button size="sm" variant="plain" onClick={rp.clear}>Temizle</Button>}
        </div>
      </div>

      {/* Sonuç */}
      {rp.loading && !r && (
        <div className="flex flex-col items-center gap-3 py-12"><BrandLoader size={36} /><span className="text-footnote text-label-secondary">Rota hesaplanıyor</span></div>
      )}
      {rp.error && <p className="m-4 rounded-md border border-danger/30 bg-danger/8 px-3 py-2 text-footnote text-danger">{rp.error}</p>}

      {!r && !rp.loading && !rp.error && (
        <div className="flex flex-col gap-3 p-4">
          <p className="text-footnote text-label-secondary">Adres yaz ya da haritaya tıkla: ilk tıklama başlangıcı, ikincisi varışı belirler. Ara durak eklemek için "Ara durak ekle"ye bas.</p>
          {!rp.stops[0]?.place && (
            <Button size="sm" variant="gray" icon={locating ? Loader2 : LocateFixed} onClick={locateMe} disabled={locating}>
              {locating ? 'Konum alınıyor' : 'Konumumdan başla'}
            </Button>
          )}
          <div className="flex flex-col gap-1.5">
            <span className="text-caption1 font-medium text-label-tertiary">Örnekler</span>
            {EXAMPLES.map((ex, i) => (
              <button key={ex.label} type="button" onClick={() => rp.loadExample(i)}
                className="flex items-center gap-2 rounded-md border border-separator px-3 py-2 text-left text-subheadline hover:bg-fill-quaternary">
                <MapPin className="size-3.5 text-label-tertiary" strokeWidth={1.75} />{ex.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {r && (
        <div className={cn('flex flex-col transition-opacity', rp.loading && 'opacity-50')}>
          <div className="border-b border-separator p-4">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-title2 font-semibold tabular-nums">{fmtDur(r.duration)}</span>
              <span className="text-subheadline text-label-secondary tabular-nums">{fmtKm(r.distance)}</span>
            </div>
            <p className="mt-0.5 text-footnote text-label-secondary">
              Tahmini varış {new Date(Date.now() + r.duration * 1000).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}
              {rp.loading && <Loader2 className="ml-1.5 inline size-3 animate-spin" />}
            </p>

            {r.legs.length > 1 && (
              <ol className="mt-3 flex flex-col gap-1">
                {r.legs.map((l, i) => {
                  const st = rp.stops.filter((s) => s.place);
                  return (
                    <li key={i} className="flex items-center gap-2 text-footnote">
                      <span className="text-label-secondary">{st[i]?.place?.name} → {st[i + 1]?.place?.name}</span>
                      <span className="flex-1 border-b border-dotted border-separator" />
                      <span className="tabular-nums">{fmtDur(l.duration)} · {fmtKm(l.distance)}</span>
                    </li>
                  );
                })}
              </ol>
            )}

            {rp.results.length > 1 && (
              <div className="mt-3 flex flex-col gap-1.5">
                {rp.results.map((alt, i) => (
                  <button key={i} type="button" onClick={() => rp.setActive(i)} aria-pressed={i === rp.active}
                    className={cn('flex items-center gap-2 rounded-md border px-3 py-2 text-left text-footnote transition-colors',
                      i === rp.active ? 'border-accent bg-accent-tint' : 'border-separator hover:bg-fill-quaternary')}>
                    <span className={cn('h-1 w-4 rounded-full', i === rp.active ? 'bg-accent' : 'bg-label-tertiary')} />
                    <span className="font-medium">Rota {i + 1}</span>
                    {i === 0 && <span className="rounded-xs bg-success/12 px-1.5 text-caption2 font-semibold text-success">En hızlı</span>}
                    <span className="flex-1" />
                    <span className="tabular-nums">{fmtDur(alt.duration)}</span>
                    <span className="text-label-tertiary tabular-nums">{fmtKm(alt.distance)}</span>
                  </button>
                ))}
                <p className="text-caption2 text-label-tertiary">Gri rotalara haritada tıklayarak da geçebilirsin.</p>
              </div>
            )}

            <div className="mt-3 grid grid-cols-2 gap-2">
              <Button size="sm" icon={Send} onClick={() => toast({ title: 'Rota sürücüye gönderildi', message: `${fmtKm(r.distance)} · ${fmtDur(r.duration)}` })}>Sürücüye gönder</Button>
              <Button size="sm" variant="gray" icon={Copy} onClick={copySteps}>Yönergeler</Button>
            </div>
          </div>

          <div className="p-4">
            <h3 className="mb-2 text-footnote font-semibold text-label-secondary">Adım adım · {r.steps.length}</h3>
            <ol className="flex flex-col">
              {(allSteps ? r.steps : r.steps.slice(0, 40)).map((s, i) => <StepRow key={i} s={s} />)}
            </ol>
            {r.steps.length > 40 && !allSteps && (
              <Button className="mt-2" size="sm" variant="plain" full onClick={() => setAllSteps(true)}>Tümünü göster ({r.steps.length - 40} adım daha)</Button>
            )}
          </div>
        </div>
      )}

      <p className="mt-auto border-t border-separator px-4 py-2.5 text-caption2 text-label-tertiary">
        Rota: OSRM (FOSSGIS) · Adres: Photon · Veri © OpenStreetMap katkıcıları
      </p>
    </div>
  );
}

function stepIcon(s: RouteStep): LucideIcon {
  if (s.type === 'depart') return MapPin;
  if (s.type === 'arrive') return Flag;
  if (s.type.includes('roundabout') || s.type.includes('rotary')) return RotateCw;
  if (s.type === 'merge') return Merge;
  if (s.type === 'fork') return Split;
  switch (s.modifier) {
    case 'left': case 'sharp left': return CornerUpLeft;
    case 'right': case 'sharp right': return CornerUpRight;
    case 'slight left': return ArrowUpLeft;
    case 'slight right': return ArrowUpRight;
    case 'uturn': return Undo2;
    default: return ArrowUp;
  }
}

function StepRow({ s }: { s: RouteStep }) {
  const I = stepIcon(s);
  const end = s.type === 'arrive';
  return (
    <li className="flex gap-3 py-2 not-last:border-b not-last:border-separator">
      <span className={cn('grid size-7 shrink-0 place-items-center rounded-md', end ? 'bg-danger/10 text-danger' : 'bg-fill-tertiary text-label-secondary')}>
        {end && s.text.startsWith('Ara') ? <Check className="size-3.5" strokeWidth={2} /> : <I className="size-3.5" strokeWidth={1.75} />}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-subheadline">{s.text}</p>
        {s.distance > 0 && <p className="text-caption1 text-label-tertiary tabular-nums">{fmtKm(s.distance)} · {fmtDur(s.duration)}</p>}
      </div>
    </li>
  );
}

function IconBtn({ label, active, onClick, children }: { label: string; active?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-label={label} title={label} aria-pressed={active} onClick={onClick}
      className={cn('grid size-7 place-items-center rounded-md transition-colors', active ? 'bg-accent-tint text-accent' : 'text-label-tertiary hover:bg-fill-tertiary hover:text-label')}>
      {children}
    </button>
  );
}

/** Otomatik tamamlamalı adres alanı (Photon). `big`: haritanın üstündeki arama kutusu görünümü. */
export function PlaceInput({ place, onChange, placeholder, big, onClear }: { place: Place | null; onChange: (p: Place | null) => void; placeholder: string; big?: boolean; onClear?: () => void }) {
  const [text, setText] = useState(place?.name ?? '');
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Place[]>([]);
  const [busy, setBusy] = useState(false);
  const [hi, setHi] = useState(0);
  const [focused, setFocused] = useState(false);
  const typed = useRef(false);

  // Dışarıdan (haritaya tıklama, örnek, ters çevirme) gelen değeri göster
  useEffect(() => { typed.current = false; setText(place?.name ?? ''); }, [place]);

  useEffect(() => {
    if (!typed.current || text.trim().length < 2) { setItems([]); setBusy(false); return; }
    const ac = new AbortController();
    setBusy(true);
    const t = setTimeout(() => {
      searchPlaces(text.trim(), ISTANBUL, ac.signal).then((r) => { setItems(r); setHi(0); setOpen(true); }).catch(() => {}).finally(() => !ac.signal.aborted && setBusy(false));
    }, 300);
    return () => { clearTimeout(t); ac.abort(); };
  }, [text]);

  const choose = (p: Place) => { onChange(p); setOpen(false); };

  return (
    <div className="esk-mq-host relative min-w-0 flex-1">
      <input value={text} placeholder={placeholder} aria-label={placeholder} aria-expanded={open} aria-autocomplete="list"
        onChange={(e) => { typed.current = true; setText(e.target.value); if (!e.target.value) onChange(null); }}
        onFocus={(e) => { setFocused(true); e.target.select(); if (items.length) setOpen(true); }}
        onBlur={() => { setFocused(false); setTimeout(() => setOpen(false), 150); }}
        onKeyDown={(e) => {
          if (!open || !items.length) return;
          if (e.key === 'ArrowDown') { e.preventDefault(); setHi((h) => (h + 1) % items.length); }
          if (e.key === 'ArrowUp') { e.preventDefault(); setHi((h) => (h - 1 + items.length) % items.length); }
          if (e.key === 'Enter') { e.preventDefault(); choose(items[hi]!); }
          if (e.key === 'Escape') setOpen(false);
        }}
        className={cn('w-full rounded-md border bg-bg-grouped-secondary text-subheadline shadow-sm outline-none placeholder:text-label-tertiary focus:border-accent focus:ring-3 focus:ring-accent/15',
          big ? 'h-9 border-separator pr-8 pl-8 backdrop-blur-sm' : 'h-8 border-border-strong px-2.5 pr-7',
          // Odakta değilken yazıyı üstteki kayan katman gösterir.
          !focused && text && 'text-transparent')} />
      {!focused && text && (
        <span aria-hidden className={cn('pointer-events-none absolute inset-y-px flex items-center text-subheadline', big ? 'right-8 left-8' : 'right-7 left-[11px]')}>
          <Marquee trigger="parent">{text}</Marquee>
        </span>
      )}
      {big && <Search className="pointer-events-none absolute top-2.5 left-2.5 size-4 text-label-tertiary" strokeWidth={1.75} />}
      {busy ? <Loader2 className={cn('absolute right-2 size-4 animate-spin text-label-tertiary', big ? 'top-2.5' : 'top-2')} />
        : big && text && <button type="button" aria-label="Aramayı temizle" onClick={() => { setText(''); setItems([]); onChange(null); onClear?.(); }}
          className="absolute top-1.5 right-1.5 grid size-6 place-items-center rounded-xs text-label-tertiary hover:bg-fill-tertiary hover:text-label"><X className="size-3.5" strokeWidth={1.75} /></button>}
      {open && items.length > 0 && (
        <ul role="listbox" className="absolute top-full right-0 left-0 z-50 mt-1 max-h-72 animate-pop-in overflow-y-auto rounded-md border border-separator bg-bg-grouped-secondary p-1 shadow-lg">
          {items.map((p, i) => (
            <li key={p.id + i} role="option" aria-selected={i === hi}>
              <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => choose(p)} onMouseEnter={() => setHi(i)}
                className={cn('flex w-full items-start gap-2 rounded-xs px-2 py-1.5 text-left', i === hi && 'bg-fill-tertiary')}>
                <MapPin className="mt-0.5 size-3.5 shrink-0 text-label-tertiary" strokeWidth={1.75} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5"><Marquee className="text-subheadline">{p.name}</Marquee>
                    {p.kind && <span className="shrink-0 rounded-xs bg-fill-tertiary px-1 text-caption2 text-label-secondary">{p.kind}</span>}</span>
                  {p.detail && <span className="block truncate text-caption1 text-label-secondary">{p.detail}</span>}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
