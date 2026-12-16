import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import type { GeoJSONSource, Map as MLMap } from 'maplibre-gl';
import { Box, Check, Compass, Crosshair, Globe, Info, LocateFixed, MapPin, Minus, Plus, TriangleAlert, X, type LucideIcon } from 'lucide-react';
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
  /** Verilirse nokta yerine ton renginde, içinde bu ikon olan yuvarlak çizilir (ör. araç). */
  icon?: LucideIcon;
  /** Gidiş yönü (derece, 0 = kuzey, saat yönünde). Verilirse dairenin kenarında yön oku çizilir. */
  heading?: number;
  /** Rota noktası: ton renginde, içinde bu kısa metin (A, 1, B…) olan yuvarlak iğne. */
  pin?: string;
};
/**
 * H3 (Uber) altıgen yoğunluk katmanı: noktalar verilen çözünürlükteki peteklere toplanır.
 * Çözünürlük 7 ≈ 5 km², 8 ≈ 0,7 km², 9 ≈ 0,1 km² petek.
 */
export type MapDensity = { points: [number, number, number?][]; resolution: number; extrude?: boolean; unit?: string };
/** Haritada çizilecek rota. `done` kısmı düz, kalan kısım kesikli çizilir. */
/** plan: kesikli plan çizgisi (done ile tamamlanan kısım dolu) · solid: dolu, çerçeveli rota · alt: gri alternatif (tıklanabilir). */
export type MapRoute = { id: string; coords: [number, number][]; done?: [number, number][]; color?: string; variant?: 'plan' | 'solid' | 'alt' };
/** Haritada vurgulanacak alan (ör. il/mahalle sınırı), GeoJSON geometri. */
export type MapArea = { type: 'Polygon' | 'MultiPolygon'; coordinates: number[][][] | number[][][][] };
export type MapCamera = { lng: number; lat: number; zoom: number; pitch?: number; bearing?: number };
export type MapPreset = MapCamera & { label: string };

const toneCls: Record<MapTone, { dot: string; ring: string; pill: string; soft: string }> = {
  accent: { dot: 'bg-accent', ring: 'bg-accent/40', pill: 'bg-accent text-on-accent', soft: 'bg-accent-tint text-accent' },
  success: { dot: 'bg-success', ring: 'bg-success/40', pill: 'bg-success text-white', soft: 'bg-success/12 text-success' },
  warning: { dot: 'bg-warning', ring: 'bg-warning/40', pill: 'bg-warning text-white', soft: 'bg-warning/12 text-warning' },
  danger: { dot: 'bg-danger', ring: 'bg-danger/40', pill: 'bg-danger text-white', soft: 'bg-danger/12 text-danger' },
  gray: { dot: 'bg-label-tertiary', ring: 'bg-label-tertiary/40', pill: 'bg-label text-bg', soft: 'bg-fill-secondary text-label-secondary' },
};

const arrowCls: Record<MapTone, string> = {
  accent: 'fill-accent', success: 'fill-success', warning: 'fill-warning', danger: 'fill-danger', gray: 'fill-label-tertiary',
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

/**
 * Kendi katmanlarımızın ekleneceği yer: altlık haritanın son çizgi/dolgu katmanından sonraki ilk yazı katmanı.
 * (Koyu stilde ilk yazı katmanı yollardan önce gelir; ona göre eklemek izi yolların altında bırakır.)
 */
function overlayBefore(map: MLMap): string | undefined {
  const ls = map.getStyle().layers ?? [];
  let last = -1;
  ls.forEach((l, i) => { if (!l.id.startsWith('esk-') && (l.type === 'line' || l.type === 'fill')) last = i; });
  return ls.slice(last + 1).find((l) => l.type === 'symbol' && !l.id.startsWith('esk-'))?.id;
}

const ROUTE_SRC = 'esk-routes';
/** Rotaları tek bir GeoJSON kaynağına yazar; katmanlar yoksa ekler. */
function syncRoutes(map: MLMap, routes: MapRoute[]) {
  const accent = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#4F46E5';
  const features = routes.flatMap((r) => r.variant === 'solid' || r.variant === 'alt' ? [
    { type: 'Feature' as const, properties: { kind: r.variant === 'alt' ? 'alt' : 'done', id: r.id, color: r.color ?? accent }, geometry: { type: 'LineString' as const, coordinates: r.coords } },
  ] : [
    { type: 'Feature' as const, properties: { kind: 'plan', color: r.color ?? accent }, geometry: { type: 'LineString' as const, coordinates: r.coords } },
    ...(r.done && r.done.length > 1 ? [{ type: 'Feature' as const, properties: { kind: 'done', color: r.color ?? accent }, geometry: { type: 'LineString' as const, coordinates: r.done } }] : []),
  ]);
  const data = { type: 'FeatureCollection' as const, features };
  const src = map.getSource(ROUTE_SRC) as GeoJSONSource | undefined;
  if (src) { src.setData(data); return; }
  map.addSource(ROUTE_SRC, { type: 'geojson', data });
  const before = overlayBefore(map);
  map.addLayer({ id: 'esk-routes-alt-casing', type: 'line', source: ROUTE_SRC, filter: ['==', ['get', 'kind'], 'alt'],
    layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#ffffff', 'line-width': 7, 'line-opacity': 0.8 } }, before);
  map.addLayer({ id: 'esk-routes-alt', type: 'line', source: ROUTE_SRC, filter: ['==', ['get', 'kind'], 'alt'],
    layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#94A3B8', 'line-width': 4.5 } }, before);
  map.addLayer({ id: 'esk-routes-plan', type: 'line', source: ROUTE_SRC, filter: ['==', ['get', 'kind'], 'plan'],
    layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': ['get', 'color'], 'line-width': 3, 'line-opacity': 0.55, 'line-dasharray': [1.5, 1.5] } }, before);
  map.addLayer({ id: 'esk-routes-casing', type: 'line', source: ROUTE_SRC, filter: ['==', ['get', 'kind'], 'done'],
    layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#ffffff', 'line-width': 7, 'line-opacity': 0.9 } }, before);
  map.addLayer({ id: 'esk-routes-done', type: 'line', source: ROUTE_SRC, filter: ['==', ['get', 'kind'], 'done'],
    layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': ['get', 'color'], 'line-width': 4 } }, before);
}

const AREA_SRC = 'esk-area';
/** Seçilen yerin sınırı: soluk dolgu + çizgi. */
function syncArea(map: MLMap, area: MapArea | null) {
  const accent = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#4F46E5';
  const data = { type: 'FeatureCollection' as const, features: area ? [{ type: 'Feature' as const, properties: {}, geometry: area }] : [] };
  const src = map.getSource(AREA_SRC) as GeoJSONSource | undefined;
  if (src) { src.setData(data as never); return; }
  map.addSource(AREA_SRC, { type: 'geojson', data: data as never });
  const before = overlayBefore(map);
  map.addLayer({ id: 'esk-area-fill', type: 'fill', source: AREA_SRC, paint: { 'fill-color': accent, 'fill-opacity': 0.1 } }, before);
  map.addLayer({ id: 'esk-area-casing', type: 'line', source: AREA_SRC, layout: { 'line-join': 'round' }, paint: { 'line-color': '#ffffff', 'line-width': 4.5, 'line-opacity': 0.85 } }, before);
  map.addLayer({ id: 'esk-area-line', type: 'line', source: AREA_SRC, layout: { 'line-join': 'round' }, paint: { 'line-color': accent, 'line-width': 2.2 } }, before);
}

/* Petek renk rampası: az → çok (vurgu tonundan sıcak renklere). */
const HEX_RAMP = ['#E0E7FF', '#A5B4FC', '#6366F1', '#F59E0B', '#EF4444'];
type HexGeo = { type: 'FeatureCollection'; features: { type: 'Feature'; properties: { v: number; t: number }; geometry: { type: 'Polygon'; coordinates: [number, number][][] } }[] };

async function buildHex(d: MapDensity): Promise<HexGeo> {
  const h3 = await import('h3-js');
  const sum = new Map<string, number>();
  for (const [lng, lat, w = 1] of d.points) { const c = h3.latLngToCell(lat, lng, d.resolution); sum.set(c, (sum.get(c) ?? 0) + w); }
  const max = Math.max(1, ...sum.values());
  return {
    type: 'FeatureCollection',
    features: [...sum].map(([c, v]) => ({
      type: 'Feature', properties: { v: Math.round(v), t: v / max },
      geometry: { type: 'Polygon', coordinates: [h3.cellToBoundary(c, true) as [number, number][]] },
    })),
  };
}

const HEX_SRC = 'esk-hex';
function syncHex(map: MLMap, geo: HexGeo | null, extrude: boolean) {
  const data = geo ?? { type: 'FeatureCollection' as const, features: [] };
  const src = map.getSource(HEX_SRC) as GeoJSONSource | undefined;
  const color = ['interpolate', ['linear'], ['get', 't'], 0, HEX_RAMP[0], 0.25, HEX_RAMP[1], 0.5, HEX_RAMP[2], 0.75, HEX_RAMP[3], 1, HEX_RAMP[4]] as unknown as string;
  if (src) src.setData(data);
  else {
    map.addSource(HEX_SRC, { type: 'geojson', data });
    const before = overlayBefore(map);
    map.addLayer({ id: 'esk-hex-fill', type: 'fill', source: HEX_SRC, paint: { 'fill-color': color, 'fill-opacity': 0.55 } }, before);
    map.addLayer({ id: 'esk-hex-line', type: 'line', source: HEX_SRC, paint: { 'line-color': '#ffffff', 'line-width': 0.6, 'line-opacity': 0.5 } }, before);
    map.addLayer({ id: 'esk-hex-3d', type: 'fill-extrusion', source: HEX_SRC,
      paint: { 'fill-extrusion-color': color, 'fill-extrusion-height': ['*', ['get', 't'], 2500], 'fill-extrusion-opacity': 0.85 } });
  }
  map.setLayoutProperty('esk-hex-fill', 'visibility', extrude ? 'none' : 'visible');
  map.setLayoutProperty('esk-hex-line', 'visibility', extrude ? 'none' : 'visible');
  map.setLayoutProperty('esk-hex-3d', 'visibility', extrude ? 'visible' : 'none');
}

/** Petek katmanının renk göstergesi. */
export function DensityLegend({ unit = 'sipariş', className, style }: { unit?: string; className?: string; style?: CSSProperties }) {
  return (
    <div style={style} className={cn('w-56 rounded-md border border-separator bg-bg-grouped-secondary/95 p-2.5 shadow-sm backdrop-blur-sm', className)}>
      <div className="mb-1.5 flex justify-between text-caption1 font-medium"><span>Yoğunluk · H3</span><span className="text-label-tertiary">{unit}</span></div>
      <div className="h-1.5 rounded-full" style={{ background: `linear-gradient(90deg, ${HEX_RAMP.join(',')})` }} />
      <div className="mt-1 flex justify-between text-caption2 text-label-tertiary"><span>Az</span><span>Çok</span></div>
    </div>
  );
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
/* Sabit boş diziler: varsayılan `[]` her çizimde yeni dizi olur ve etkileri sonsuz döngüye sokar. */
const NO_MARKERS: MapMarker[] = [];
const NO_ROUTES: MapRoute[] = [];

export function GeoMap({
  initial, markers = NO_MARKERS, selected, onSelect, presets, height = 420, buildings = true, globe: globeInit = false, className, flyZoom,
  routes = NO_ROUTES, popup = true, bare = false, flyOffset = [0, 60], insetRight = 0, density = null,
  fit = null, fitPadding, onMapClick, onRouteClick, picking = false, area = null, follow = null, onUserPan, panTo = null, onMap, clickTools = true,
}: {
  initial: MapCamera; markers?: MapMarker[]; selected?: string | null; onSelect?: (id: string | null) => void;
  presets?: MapPreset[]; height?: number | string; buildings?: boolean; globe?: boolean; className?: string;
  /** Seçilen işaretçiye uçarken kullanılacak yakınlık; verilmezse mevcut yakınlık korunur. */
  flyZoom?: number;
  routes?: MapRoute[];
  /** false: seçilince harita üstünde kart açılmaz (detay dışarıda gösterilir). */
  popup?: boolean;
  /** Kenarlık ve köşe yuvarlaması olmadan, kapsayıcıyı doldurur. */
  bare?: boolean;
  /** Seçilen işaretçiye uçarken merkez kaydırması (px). Sağda panel varsa negatif x verin. */
  flyOffset?: [number, number];
  /** Sağ kenarı bir panel kaplıyorsa kontroller ve atıf bu kadar (px) içeri alınır. */
  insetRight?: number;
  /** H3 petek yoğunluk katmanı; null ise gizli. */
  density?: MapDensity | null;
  /** key değişince haritayı bu noktaları kapsayacak şekilde kadrajlar (ör. yeni hesaplanan rota). */
  fit?: { key: string; coords: [number, number][] } | null;
  fitPadding?: { top: number; right: number; bottom: number; left: number };
  /** Boş bir yere tıklanınca koordinat. */
  onMapClick?: (c: [number, number]) => void;
  /** Gri alternatif rotaya tıklanınca rota kimliği. */
  onRouteClick?: (id: string) => void;
  /** Nokta seçme modu: imleç artı işaretine döner. */
  picking?: boolean;
  /** Vurgulanan alan (sınır); null ise gizli. */
  area?: MapArea | null;
  /** Verilirse kamera bu noktayı izler (ör. geçmiş oynatmada araç). */
  follow?: [number, number] | null;
  /** Kullanıcı haritayı elle sürükleyince (ör. takibi bırakmak için). */
  onUserPan?: () => void;
  /** key değişince yakınlığı koruyarak bu noktaya kayar (gerekirse biraz yakınlaşır). */
  panTo?: { key: string; at: [number, number] } | null;
  /** Harita (ve her stil yüklenişinde yeniden) hazır olunca MapLibre örneği; kaldırılırken null. Çizim gibi eklentiler için. */
  onMap?: (map: MLMap | null) => void;
  /** false: tıklamada koordinat kopyalama ve tıklama izi kapalı (ör. çizim yaparken). */
  clickTools?: boolean | (() => boolean);
}) {
  const { resolved } = useTheme();
  const box = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MLMap | null>(null);
  // Stil (ve kaynaklarımızı ekleyebileceğimiz an) hazır mı? isStyleLoaded() karolar yüklenirken
  // de false döndüğü için kullanılmaz; aksi halde canlı haritada katmanlar çizilmeden atlanır.
  const styleOk = useRef(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);
  const [cam, setCam] = useState({ lng: initial.lng, lat: initial.lat, zoom: initial.zoom, pitch: initial.pitch ?? 0, bearing: initial.bearing ?? 0 });
  const [pts, setPts] = useState<Record<string, { x: number; y: number }>>({});
  const [is3d, setIs3d] = useState(buildings && (initial.pitch ?? 0) > 0);
  const [isGlobe, setIsGlobe] = useState(globeInit);
  const [preset, setPreset] = useState(presets?.[0]?.label);
  const [hexGeo, setHexGeo] = useState<HexGeo | null>(null);
  const [hexHover, setHexHover] = useState<{ x: number; y: number; v: number } | null>(null);
  // İmlecin altındaki konum (sağ altta gösterilir); tıklayınca panoya kopyalanır.
  const [ptr, setPtr] = useState<{ lng: number; lat: number } | null>(null);
  const [copied, setCopied] = useState(false);
  const copiedT = useRef<ReturnType<typeof setTimeout>>(undefined);
  // Tıklanan noktalarda kısa süre kalan kırmızı imleç izi.
  const [marks, setMarks] = useState<{ id: number; lng: number; lat: number }[]>([]);
  const opts = useRef({ is3d, isGlobe, theme: resolved, markers, onSelect, routes, flyZoom, flyOffset, hexGeo, extrude: !!density?.extrude, onMapClick, onRouteClick, area, onUserPan, onMap, clickTools });
  opts.current = { is3d, isGlobe, theme: resolved, markers, onSelect, routes, flyZoom, flyOffset, hexGeo, extrude: !!density?.extrude, onMapClick, onRouteClick, area, onUserPan, onMap, clickTools };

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
        styleOk.current = true;
        const o = opts.current;
        if (buildings) addBuildings(m, o.theme, o.is3d);
        m.setProjection({ type: o.isGlobe ? 'globe' : 'mercator' });
        syncArea(m, o.area);
        syncRoutes(m, o.routes);
        syncHex(m, o.hexGeo, o.extrude);
        setReady(true);
        project();
        o.onMap?.(m);
      });
      m.on('move', project);
      m.on('dragstart', () => opts.current.onUserPan?.());
      for (const id of ['esk-hex-fill', 'esk-hex-3d']) {
        m.on('mousemove', id, (e) => { const v = e.features?.[0]?.properties?.v; if (v != null) setHexHover({ x: e.point.x, y: e.point.y, v: Number(v) }); });
        m.on('mouseleave', id, () => setHexHover(null));
      }
      m.on('resize', project);
      // İmleç konumu: kare başına bir kez güncelle.
      let raf = 0;
      m.on('mousemove', (e) => {
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => setPtr({ lng: e.lngLat.lng, lat: e.lngLat.lat }));
      });
      m.getCanvas().addEventListener('mouseleave', () => { cancelAnimationFrame(raf); setPtr(null); });
      m.on('click', (e) => {
        const ct = opts.current.clickTools;
        if (!(typeof ct === 'function' ? ct() : ct)) { opts.current.onMapClick?.([e.lngLat.lng, e.lngLat.lat]); return; }
        const mk = { id: Date.now() + Math.random(), lng: e.lngLat.lng, lat: e.lngLat.lat };
        setMarks((x) => [...x.slice(-4), mk]);
        setTimeout(() => setMarks((x) => x.filter((y) => y !== mk)), 3400);
        // Tıklanan noktanın koordinatını panoya kopyala (enlem, boylam: haritalara yapıştırılabilir biçim).
        const txt = `${e.lngLat.lat.toFixed(6)}, ${e.lngLat.lng.toFixed(6)}`;
        navigator.clipboard?.writeText(txt).then(() => {
          setCopied(true); clearTimeout(copiedT.current);
          copiedT.current = setTimeout(() => setCopied(false), 1400);
        }).catch(() => {});
        opts.current.onSelect?.(null);
        const alt = m.getLayer('esk-routes-alt') ? m.queryRenderedFeatures([[e.point.x - 6, e.point.y - 6], [e.point.x + 6, e.point.y + 6]], { layers: ['esk-routes-alt'] })[0] : undefined;
        if (alt) { opts.current.onRouteClick?.(String(alt.properties?.id)); return; }
        opts.current.onMapClick?.([e.lngLat.lng, e.lngLat.lat]);
      });
      m.on('mouseenter', 'esk-routes-alt', () => { m.getCanvas().style.cursor = 'pointer'; });
      m.on('mouseleave', 'esk-routes-alt', () => { m.getCanvas().style.cursor = ''; });
      m.on('error', (e) => { if (String(e.error?.message ?? '').includes('Failed to fetch')) setFailed('Harita karoları yüklenemedi. Bağlantınızı kontrol edin.'); });
    })().catch(() => setFailed('Harita yüklenemedi.'));
    return () => { alive = false; opts.current.onMap?.(null); map?.remove(); mapRef.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* Tema değişince stili değiştir (3B katman ve projeksiyon style.load'da yeniden eklenir). */
  const firstTheme = useRef(resolved);
  useEffect(() => {
    if (!mapRef.current || firstTheme.current === resolved) return;
    firstTheme.current = resolved;
    styleOk.current = false;
    mapRef.current.setStyle(STYLE[resolved]);
  }, [resolved]);

  useEffect(() => { project(); }, [markers, project]);
  useEffect(() => { if (ready && styleOk.current && mapRef.current) syncRoutes(mapRef.current, routes); }, [routes, ready]);
  useEffect(() => { if (ready && styleOk.current && mapRef.current) syncArea(mapRef.current, area); }, [area, ready]);

  /* Kadrajla: yeni rota gelince hepsini kapsayacak şekilde sığdır. */
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready || !fit || fit.coords.length < 2) return;
    let w = Infinity, s = Infinity, e = -Infinity, n = -Infinity;
    for (const [x, y] of fit.coords) { w = Math.min(w, x); e = Math.max(e, x); s = Math.min(s, y); n = Math.max(n, y); }
    map.resize();
    map.fitBounds([[w, s], [e, n]], { padding: fitPadding ?? 60, duration: 1200, maxZoom: 15, pitch: map.getPitch() });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fit?.key, ready]);

  useEffect(() => { const c = mapRef.current?.getCanvas(); if (c) c.style.cursor = picking ? 'crosshair' : ''; }, [picking, ready]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready || !panTo) return;
    // Sağdaki panel ve alttaki oynatma çubuğunun altında kalmasın diye görünen alanın ortasına.
    map.easeTo({ center: panTo.at, zoom: Math.max(map.getZoom(), 13), duration: 700, offset: [-insetRight / 2, -50] });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [panTo?.key, ready]);

  /* Takip: kamera noktayı yumuşakça izler (sık güncellemede her çağrı bir öncekini devralır). */
  const followed = useRef(false);
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready || !follow) { followed.current = false; return; }
    // İlk takipte yakınlaş, sonra yalnızca merkezi kaydır.
    if (!followed.current) { followed.current = true; map.easeTo({ center: follow, zoom: Math.max(map.getZoom(), 14), duration: 700 }); return; }
    if (!map.isZooming()) map.easeTo({ center: follow, duration: 250, easing: (x) => x });
  }, [follow?.[0], follow?.[1], ready]);

  /* Yoğunluk: noktaları H3 peteklerine topla (h3-js yalnızca gerekince yüklenir). */
  useEffect(() => {
    let alive = true;
    if (!density) { setHexGeo(null); return; }
    buildHex(density).then((g) => alive && setHexGeo(g));
    return () => { alive = false; };
  }, [density]);
  useEffect(() => {
    if (ready && styleOk.current && mapRef.current) syncHex(mapRef.current, hexGeo, !!density?.extrude);
    if (!hexGeo) setHexHover(null);
  }, [hexGeo, density?.extrude, ready]);

  /* Seçilen işaretçiye uç (işaretçiler canlı hareket etse de yalnızca seçim değişince). */
  useEffect(() => {
    const map = mapRef.current, o = opts.current, m = o.markers.find((x) => x.id === selected);
    if (!map || !m) return;
    map.resize(); // yan panel açılıp kapanınca kapsayıcı boyutu değişmiş olabilir
    map.flyTo({ center: [m.lng, m.lat], zoom: o.flyZoom ?? Math.max(map.getZoom(), 12), offset: o.flyOffset, duration: 1100, essential: true });
  }, [selected, ready]);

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

      <div className={cn('esk-geomap relative isolate overflow-hidden bg-bg-grouped', !bare && 'rounded-lg border border-separator')} style={{ height }}>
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
              className={cn('group absolute top-0 left-0 grid place-items-center hover:z-30', active ? 'z-20' : 'z-10')}
              style={{ transform: `translate(${p.x}px, ${p.y}px) translate(-50%, -50%)` }}>
              {/* Üstüne gelince ad ipucu (seçiliyken kart/panel zaten gösterir) */}
              {!active && (!m.label || m.icon) && (
                <span className="pointer-events-none absolute bottom-full left-1/2 mb-2 -translate-x-1/2 rounded-md bg-label px-2 py-1 text-caption1 font-medium whitespace-nowrap text-bg opacity-0 shadow-md transition-opacity duration-150 group-hover:opacity-100">
                  {m.title}{m.subtitle && <span className="ml-1.5 font-normal opacity-70">{m.subtitle}</span>}
                </span>
              )}
              {m.pin ? (
                <span className={cn('relative grid size-7 place-items-center rounded-full text-caption1 font-bold text-white shadow-md ring-[2.5px] ring-white transition-transform', t.dot, active && 'scale-125')}>{m.pin}</span>
              ) : m.icon ? (
                <span className="relative grid size-8 place-items-center">
                  {(m.pulse || active) && <span className={cn('absolute inset-0 animate-ping rounded-full', t.ring)} />}
                  {m.heading != null && (
                    // Yön oku: dairenin dışında, haritanın dönüşü düşülerek ekrana göre çevrilir.
                    // SVG: dairenin halkasıyla aynı beyaz (koyu temada panel rengi) çerçeveyi alabilsin diye.
                    <span aria-hidden className={cn('pointer-events-none absolute transition-[transform,inset] duration-700 ease-out', active ? '-inset-3.5' : '-inset-2')}
                      style={{ transform: `rotate(${m.heading - cam.bearing}deg)` }}>
                      <svg viewBox="0 0 14 10" className="absolute top-0 left-1/2 h-2.5 w-3.5 -translate-x-1/2 overflow-visible drop-shadow-sm">
                        <path d="M7 1 L13 9 L1 9 Z" strokeWidth={2} strokeLinejoin="round"
                          className={cn('stroke-white', arrowCls[m.tone ?? 'accent'])} />
                      </svg>
                    </span>
                  )}
                  <span className={cn('relative grid size-7 place-items-center rounded-full text-white shadow-md ring-2 ring-white transition-transform', t.dot, active && 'scale-125')}>
                    <m.icon className="size-3.5" strokeWidth={2} />
                  </span>
                  {/* İkonlu işaretçide etiket (ör. plaka) dairenin altında */}
                  {m.label && (
                    <span className={cn('pointer-events-none absolute top-full left-1/2 mt-1 -translate-x-1/2 rounded-xs px-1.5 py-px font-mono text-[10.5px] leading-4 font-semibold whitespace-nowrap shadow-sm ring-1 ring-black/5',
                      active ? t.pill : 'bg-bg-grouped-secondary/95 text-label')}>{m.label}</span>
                  )}
                </span>
              ) : m.label ? (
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
        {popup && ready && sel && pts[sel.id] && (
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

        {/* Tıklama izi: imlecin kırmızı kopyası 2 sn kalır, sonra yavaşça söner */}
        {ready && mapRef.current && marks.map((k) => {
          const p = mapRef.current!.project([k.lng, k.lat]);
          return (
            <svg key={k.id} aria-hidden viewBox="0 0 28 28" className="esk-click-mark pointer-events-none absolute top-0 left-0 z-20 size-7"
              style={{ transform: `translate(${p.x - 14}px, ${p.y - 14}px)` }}>
              <g fill="none" strokeLinecap="round">
                <g stroke="white" strokeWidth={4} strokeOpacity={0.95}><path d="M14 2.5v6.5M14 19v6.5M2.5 14h6.5M19 14h6.5" /><circle cx="14" cy="14" r="3.4" /></g>
                <g className="stroke-danger" strokeWidth={1.9}><path d="M14 2.5v6.5M14 19v6.5M2.5 14h6.5M19 14h6.5" /><circle cx="14" cy="14" r="3.4" /></g>
              </g>
            </svg>
          );
        })}

        {/* Petek ipucu */}
        {hexHover && (
          <div className="pointer-events-none absolute top-0 left-0 z-30 rounded-md bg-label px-2 py-1 text-caption1 font-medium whitespace-nowrap text-bg shadow-md tabular-nums"
            style={{ transform: `translate(${hexHover.x}px, ${hexHover.y}px) translate(-50%, calc(-100% - 10px))` }}>
            {hexHover.v.toLocaleString('tr-TR')} {density?.unit ?? 'sipariş'}
          </div>
        )}

        {/* Kontroller */}
        {ready && (
          <div className="absolute top-3 z-30 flex flex-col gap-2 transition-[right] duration-200" style={{ right: 12 + insetRight }}>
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
            {/* Sağ alt: imlecin konumu (tıklayınca kopyalanır) + atıf düğmesi */}
            <div style={{ right: 12 + insetRight }} className="absolute bottom-3 z-30 flex items-center gap-1.5 transition-[right] duration-200">
              {(ptr || copied) && (
                <div aria-live="polite"
                  className={cn('pointer-events-none flex h-6 items-center gap-1.5 rounded-md border px-2 font-mono text-caption2 shadow-sm backdrop-blur-sm transition-colors duration-200 max-sm:hidden',
                    copied ? 'border-transparent bg-success text-white' : 'border-separator bg-bg-grouped-secondary/90 text-label-secondary')}>
                  {copied ? <Check className="size-3" strokeWidth={2.5} /> : <Crosshair className="size-3 text-accent" strokeWidth={2} />}
                  {copied ? <span className="font-sans font-medium">Konum kopyalandı</span> : ptr && (
                    <>
                      <span className="text-label tabular-nums">{ptr.lat.toFixed(5)}, {ptr.lng.toFixed(5)}</span>
                      <span className="text-label-quaternary">·</span><span className="font-sans text-label-tertiary">tıkla, kopyala</span>
                    </>
                  )}
                </div>
              )}
              {/* Atıf: OpenStreetMap lisansı gereği sayfada kalır; yalnızca üstüne gelince açılır. */}
              <div className="group relative">
                <button type="button" aria-label="Harita verisi kaynağı" className="grid size-6 place-items-center rounded-full border border-separator bg-bg-grouped-secondary/90 text-label-tertiary shadow-sm backdrop-blur-sm hover:text-label">
                  <Info className="size-3.5" strokeWidth={1.75} />
                </button>
                <div className="invisible absolute right-0 bottom-full mb-1.5 rounded-md border border-separator bg-bg-grouped-secondary px-2 py-1 text-caption2 whitespace-nowrap text-label-secondary opacity-0 shadow-md transition-opacity group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
                  <a href="https://openfreemap.org" target="_blank" rel="noreferrer" className="hover:text-label">OpenFreeMap</a>{' '}
                  <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer" className="hover:text-label">© OpenStreetMap</a>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
