import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import type { Map as MLMap } from 'maplibre-gl';
import { Box, Compass, Globe, LocateFixed, MapPin, Minus, Plus, TriangleAlert, X } from 'lucide-react';
import { cn } from '@/lib/cn';
import { useTheme } from '@/lib/theme';

/* OpenFreeMap: anahtarsız, ücretsiz vektör karolar. Açık temada Positron, koyu temada Dark stili. */
const STYLE = { light: 'https://tiles.openfreemap.org/styles/positron', dark: 'https://tiles.openfreemap.org/styles/dark' };
const BUILDING = { light: '#D9DCE1', dark: '#30353F' };

export type MapTone = 'accent' | 'success' | 'warning' | 'danger' | 'gray';
export type MapMarker = {
  id: string; lng: number; lat: number; title: string;
  subtitle?: string; badge?: string; tone?: MapTone; pulse?: boolean;
  /** Seçilince açılan kartın gövdesi. */
  body?: ReactNode;
  /** İşaretçinin içinde gösterilecek kısa etiket (ör. fiyat). Verilmezse nokta çizilir. */
  label?: string;
};
export type MapCamera = { lng: number; lat: number; zoom: number; pitch?: number; bearing?: number };
export type MapPreset = MapCamera & { label: string };

const toneCls: Record<MapTone, { dot: string; ring: string; pill: string; soft: string }> = {
  accent: { dot: 'bg-accent', ring: 'bg-accent/40', pill: 'bg-accent text-on-accent', soft: 'bg-accent-tint text-accent' },
  success: { dot: 'bg-success', ring: 'bg-success/40', pill: 'bg-success text-white', soft: 'bg-success/12 text-success' },
  warning: { dot: 'bg-warning', ring: 'bg-warning/40', pill: 'bg-warning text-white', soft: 'bg-warning/12 text-warning' },
  danger: { dot: 'bg-danger', ring: 'bg-danger/40', pill: 'bg-danger text-white', soft: 'bg-danger/12 text-danger' },
  gray: { dot: 'bg-label-tertiary', ring: 'bg-label-tertiary/40', pill: 'bg-label text-bg', soft: 'bg-fill-secondary text-label-secondary' },
};

const fmtCoord = (lat: number, lng: number) => `${Math.abs(lat).toFixed(4)}° ${lat >= 0 ? 'K' : 'G'}, ${Math.abs(lng).toFixed(4)}° ${lng >= 0 ? 'D' : 'B'}`;

function webglOk() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
}

/** 3B bina katmanını (fill-extrusion) ilk yazı katmanının altına ekler. */
function addBuildings(map: MLMap, theme: 'light' | 'dark', visible: boolean) {
  if (map.getLayer('esk-buildings-3d')) map.removeLayer('esk-buildings-3d');
  const firstSymbol = map.getStyle().layers?.find((l) => l.type === 'symbol')?.id;
  map.addLayer({
    id: 'esk-buildings-3d', type: 'fill-extrusion', source: 'openmaptiles', 'source-layer': 'building', minzoom: 13,
    layout: { visibility: visible ? 'visible' : 'none' },
    paint: {
      'fill-extrusion-color': BUILDING[theme],
      'fill-extrusion-height': ['interpolate', ['linear'], ['zoom'], 13, 0, 14.5, ['coalesce', ['get', 'render_height'], 8]],
      'fill-extrusion-base': ['interpolate', ['linear'], ['zoom'], 13, 0, 14.5, ['coalesce', ['get', 'render_min_height'], 0]],
      'fill-extrusion-opacity': 0.9,
    },
  }, firstSymbol);
}

function CtrlBtn({ label, active, onClick, children }: { label: string; active?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" aria-label={label} title={label} aria-pressed={active} onClick={onClick}
      className={cn('grid size-8 place-items-center transition-colors not-last:border-b not-last:border-separator',
        active ? 'bg-accent-tint text-accent' : 'text-label-secondary hover:bg-fill-tertiary hover:text-label')}>
      {children}
    </button>
  );
}

/**
 * OpenFreeMap + MapLibre GL harita. 3B bina ekstrüzyonu, küre (globe) projeksiyonu,
 * pusula, açık/koyu tema uyumu, nabız atan işaretçiler ve seçilince açılan kart.
 * maplibre-gl yalnızca harita ekrana geldiğinde yüklenir.
 */
export function GeoMap({
  initial, markers = [], selected, onSelect, presets, height = 420, buildings = true, globe: globeInit = false, className, flyZoom,
}: {
  initial: MapCamera; markers?: MapMarker[]; selected?: string | null; onSelect?: (id: string | null) => void;
  presets?: MapPreset[]; height?: number | string; buildings?: boolean; globe?: boolean; className?: string;
  /** Seçilen işaretçiye uçarken kullanılacak yakınlık; verilmezse mevcut yakınlık korunur. */
  flyZoom?: number;
}) {
  const { resolved } = useTheme();
  const box = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MLMap | null>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);
  const [cam, setCam] = useState({ lng: initial.lng, lat: initial.lat, zoom: initial.zoom, pitch: initial.pitch ?? 0, bearing: initial.bearing ?? 0 });
  const [pts, setPts] = useState<Record<string, { x: number; y: number }>>({});
  const [is3d, setIs3d] = useState(buildings && (initial.pitch ?? 0) > 0);
  const [isGlobe, setIsGlobe] = useState(globeInit);
  const [preset, setPreset] = useState(presets?.[0]?.label);
  const opts = useRef({ is3d, isGlobe, theme: resolved, markers, onSelect });
  opts.current = { is3d, isGlobe, theme: resolved, markers, onSelect };

  const project = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;
    const c = map.getCenter();
    setCam({ lng: c.lng, lat: c.lat, zoom: map.getZoom(), pitch: map.getPitch(), bearing: map.getBearing() });
    const next: Record<string, { x: number; y: number }> = {};
    for (const m of opts.current.markers) { const p = map.project([m.lng, m.lat]); next[m.id] = { x: p.x, y: p.y }; }
    setPts(next);
  }, []);

  /* Haritayı bir kez kur. */
  useEffect(() => {
    if (!webglOk()) { setFailed('Tarayıcınız WebGL desteklemiyor.'); return; }
    let map: MLMap | null = null;
    let alive = true;
    (async () => {
      const [ml, worker] = await Promise.all([
        import('maplibre-gl'),
        // MapLibre 6 işçisini kendi dosyasının yanında arar; Vite paketlediği için adresini açıkça veriyoruz.
        import('maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'),
        import('maplibre-gl/dist/maplibre-gl.css'),
      ]);
      if (!alive || !box.current) return;
      ml.setWorkerUrl(worker.default);
      const m = new ml.Map({
        container: box.current, style: STYLE[opts.current.theme], center: [initial.lng, initial.lat], zoom: initial.zoom,
        pitch: initial.pitch ?? 0, bearing: initial.bearing ?? 0, maxPitch: 75, attributionControl: false, dragRotate: true,
      });
      map = m;
      mapRef.current = m;
      m.on('style.load', () => {
        const o = opts.current;
        if (buildings) addBuildings(m, o.theme, o.is3d);
        m.setProjection({ type: o.isGlobe ? 'globe' : 'mercator' });
        setReady(true);
        project();
      });
      m.on('move', project);
      m.on('resize', project);
      m.on('click', () => opts.current.onSelect?.(null));
      m.on('error', (e) => { if (String(e.error?.message ?? '').includes('Failed to fetch')) setFailed('Harita karoları yüklenemedi. Bağlantınızı kontrol edin.'); });
    })().catch(() => setFailed('Harita yüklenemedi.'));
    return () => { alive = false; map?.remove(); mapRef.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* Tema değişince stili değiştir (3B katman ve projeksiyon style.load'da yeniden eklenir). */
  const firstTheme = useRef(resolved);
  useEffect(() => {
    if (!mapRef.current || firstTheme.current === resolved) return;
    firstTheme.current = resolved;
    mapRef.current.setStyle(STYLE[resolved]);
  }, [resolved]);

  useEffect(() => { project(); }, [markers, project]);

  /* Seçilen işaretçiye uç. */
  useEffect(() => {
    const map = mapRef.current, m = markers.find((x) => x.id === selected);
    if (!map || !m) return;
    map.flyTo({ center: [m.lng, m.lat], zoom: flyZoom ?? Math.max(map.getZoom(), 12), offset: [0, 60], duration: 1100, essential: true });
  }, [selected, markers, flyZoom, ready]);

  const toggle3d = () => {
    const map = mapRef.current; if (!map) return;
    const on = !is3d; setIs3d(on);
    if (map.getLayer('esk-buildings-3d')) map.setLayoutProperty('esk-buildings-3d', 'visibility', on ? 'visible' : 'none');
    map.easeTo({ pitch: on ? 58 : 0, bearing: on ? (map.getBearing() || -18) : 0, zoom: on ? Math.max(map.getZoom(), 15) : map.getZoom(), duration: 900 });
  };
  const toggleGlobe = () => {
    const map = mapRef.current; if (!map) return;
    const on = !isGlobe; setIsGlobe(on);
    map.setProjection({ type: on ? 'globe' : 'mercator' });
    if (on && map.getZoom() > 4) map.easeTo({ zoom: 2.2, pitch: 0, duration: 1000 });
  };
  const fly = (v: MapCamera) => {
    const map = mapRef.current; if (!map) return;
    // Eğimli bir görünüme uçarken 3B binaları da aç.
    if ((v.pitch ?? 0) > 0 && map.getLayer('esk-buildings-3d')) { map.setLayoutProperty('esk-buildings-3d', 'visibility', 'visible'); setIs3d(true); }
    map.flyTo({ center: [v.lng, v.lat], zoom: v.zoom, pitch: v.pitch ?? 0, bearing: v.bearing ?? 0, duration: 1400, essential: true });
  };
  const sel = markers.find((m) => m.id === selected);
  // İşaretçi üst kenara yakınsa kart altına açılır.
  const below = !!(sel && pts[sel.id] && pts[sel.id]!.y < 190);

  return (
    <div className={cn('flex flex-col gap-3', className)}>
      {presets && (
        <div className="flex flex-wrap gap-1.5">
          {presets.map((p) => (
            <button key={p.label} type="button" onClick={() => { setPreset(p.label); fly(p); }}
              className={cn('flex h-7 items-center gap-1.5 rounded-md border px-2.5 text-footnote font-medium transition-colors',
                preset === p.label ? 'border-transparent bg-primary text-on-primary' : 'border-separator bg-bg-grouped-secondary text-label-secondary hover:text-label')}>
              <MapPin className="size-3.5" strokeWidth={1.5} />{p.label}
            </button>
          ))}
        </div>
      )}

      <div className="relative isolate overflow-hidden rounded-lg border border-separator bg-bg-grouped" style={{ height }}>
        {/* maplibre-gl.css kapsayıcıya position: relative verir; satır içi stil onu ezer. */}
        <div ref={box} style={{ position: 'absolute', inset: 0 }} />

        {!ready && !failed && <div className="absolute inset-0 grid place-items-center bg-bg-grouped"><span className="size-5 animate-spin rounded-full border-2 border-separator border-t-accent" /></div>}
        {failed && (
          <div className="absolute inset-0 grid place-items-center bg-bg-grouped p-6 text-center">
            <div className="flex flex-col items-center gap-2"><TriangleAlert className="size-5 text-warning" strokeWidth={1.5} /><p className="text-subheadline text-label-secondary">{failed}</p></div>
          </div>
        )}

        {/* İşaretçiler */}
        {ready && markers.map((m) => {
          const p = pts[m.id]; if (!p) return null;
          const t = toneCls[m.tone ?? 'accent'];
          const active = m.id === selected;
          return (
            <button key={m.id} type="button" aria-label={m.title} aria-pressed={active}
              onClick={(e) => { e.stopPropagation(); onSelect?.(active ? null : m.id); }}
              className={cn('absolute top-0 left-0 grid place-items-center', active ? 'z-20' : 'z-10')}
              style={{ transform: `translate(${p.x}px, ${p.y}px) translate(-50%, -50%)` }}>
              {m.label ? (
                <span className={cn('rounded-md px-2 py-0.5 text-caption1 font-semibold whitespace-nowrap shadow-md ring-2 ring-bg-grouped-secondary transition-transform tabular-nums',
                  active ? cn(t.pill, 'scale-110') : 'bg-bg-grouped-secondary text-label hover:scale-105')}>{m.label}</span>
              ) : (
                <span className="relative grid size-5 place-items-center">
                  {(m.pulse || active) && <span className={cn('absolute inset-0 animate-ping rounded-full', t.ring)} />}
                  <span className={cn('relative size-3 rounded-full shadow-sm ring-2 ring-white transition-transform dark:ring-bg-grouped-secondary', t.dot, active && 'scale-125')} />
                </span>
              )}
            </button>
          );
        })}

        {/* Seçili işaretçinin kartı */}
        {ready && sel && pts[sel.id] && (
          <div className="pointer-events-none absolute top-0 left-0 z-30"
            style={{ transform: `translate(${pts[sel.id]!.x}px, ${pts[sel.id]!.y}px) ${below ? `translate(-50%, ${sel.label ? 18 : 14}px)` : `translate(-50%, calc(-100% - ${sel.label ? 18 : 14}px))`}` }}>
            <div className="glass pointer-events-auto relative w-60 animate-pop-in rounded-lg p-3">
              <button type="button" aria-label="Kapat" onClick={() => onSelect?.(null)} className="absolute top-2 right-2 grid size-6 place-items-center rounded-xs text-label-tertiary hover:bg-fill-tertiary hover:text-label"><X className="size-3.5" strokeWidth={1.75} /></button>
              <div className="flex items-center gap-2 pr-6">
                <p className="truncate text-subheadline font-semibold">{sel.title}</p>
                {sel.badge && <span className={cn('shrink-0 rounded-xs px-1.5 py-px text-caption2 font-semibold', toneCls[sel.tone ?? 'accent'].soft)}>{sel.badge}</span>}
              </div>
              {sel.subtitle && <p className="mt-0.5 text-footnote text-label-secondary">{sel.subtitle}</p>}
              {sel.body && <div className="mt-2 text-footnote">{sel.body}</div>}
              <p className="mt-2 font-mono text-caption2 text-label-tertiary">{fmtCoord(sel.lat, sel.lng)}</p>
              <span className={cn('absolute left-1/2 size-2.5 -translate-x-1/2 rotate-45 bg-bg-grouped-secondary', below ? '-top-[5px] border-t border-l border-separator' : '-bottom-[5px] border-r border-b border-separator')} />
            </div>
          </div>
        )}

        {/* Kontroller */}
        {ready && (
          <div className="absolute top-3 right-3 z-30 flex flex-col gap-2">
            <div className="flex flex-col overflow-hidden rounded-md border border-separator bg-bg-grouped-secondary shadow-sm">
              <CtrlBtn label="Yakınlaştır" onClick={() => mapRef.current?.zoomIn()}><Plus className="size-4" strokeWidth={1.75} /></CtrlBtn>
              <CtrlBtn label="Uzaklaştır" onClick={() => mapRef.current?.zoomOut()}><Minus className="size-4" strokeWidth={1.75} /></CtrlBtn>
              <CtrlBtn label="Başlangıca dön" onClick={() => { fly(initial); onSelect?.(null); }}><LocateFixed className="size-4" strokeWidth={1.5} /></CtrlBtn>
            </div>
            <div className="flex flex-col overflow-hidden rounded-md border border-separator bg-bg-grouped-secondary shadow-sm">
              {buildings && <CtrlBtn label="3B binalar" active={is3d} onClick={toggle3d}><Box className="size-4" strokeWidth={1.5} /></CtrlBtn>}
              <CtrlBtn label="Küre görünümü" active={isGlobe} onClick={toggleGlobe}><Globe className="size-4" strokeWidth={1.5} /></CtrlBtn>
              <CtrlBtn label="Kuzeye çevir" onClick={() => mapRef.current?.easeTo({ bearing: 0, pitch: is3d ? cam.pitch : 0, duration: 600 })}>
                <Compass className="size-4" strokeWidth={1.5} style={{ transform: `rotate(${-cam.bearing - 45}deg)` }} />
              </CtrlBtn>
            </div>
          </div>
        )}

        {/* Durum şeridi + atıf */}
        {ready && (
          <>
            <div className="absolute bottom-3 left-3 z-30 hidden items-center gap-1.5 rounded-md border border-separator bg-bg-grouped-secondary/90 px-2 py-1 font-mono text-caption2 text-label-secondary shadow-sm backdrop-blur-sm sm:flex">
              <span className="size-1.5 rounded-full bg-success" />
              <span className="tabular-nums">{fmtCoord(cam.lat, cam.lng)}</span>
              <span className="text-label-quaternary">·</span><span className="tabular-nums">z{cam.zoom.toFixed(1)}</span>
              {cam.pitch > 1 && <><span className="text-label-quaternary">·</span><span className="text-accent tabular-nums">3B {Math.round(cam.pitch)}°</span></>}
            </div>
            <div className="absolute right-3 bottom-3 z-30 rounded-xs bg-bg-grouped-secondary/80 px-1.5 py-0.5 text-caption2 text-label-secondary backdrop-blur-sm">
              <a href="https://openfreemap.org" target="_blank" rel="noreferrer" className="hover:text-label">OpenFreeMap</a>{' '}
              <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer" className="hover:text-label">© OpenStreetMap</a>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
