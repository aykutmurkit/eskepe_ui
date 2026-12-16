/**
 * Harita üzerinde çizim (terra-draw + MapLibre).
 *
 * - Araçlar: nokta, çizgi, poligon, dikdörtgen, daire, serbest çizim; seçip taşıma,
 *   köşe sürükleme, ara nokta ekleme ve köşe silme.
 * - Çoklu geometri: aynı `group` değerini taşıyan parçalar dışa aktarırken
 *   MultiPoint / MultiLineString / MultiPolygon olarak birleşir; içe aktarırken parçalara ayrılır.
 * - Tema değişince MapLibre stili yeniden yüklenir; çizimler korunup yeniden eklenir.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { GeoJSONSource, Map as MLMap, MapMouseEvent } from 'maplibre-gl';
import {
  TerraDraw, TerraDrawCircleMode, TerraDrawFreehandMode, TerraDrawLineStringMode, TerraDrawPointMode, TerraDrawPolygonMode,
  TerraDrawRectangleMode, TerraDrawSelectMode, TerraDrawSessionUndoRedo, type GeoJSONStoreFeatures, type HexColor,
} from 'terra-draw';
import { TerraDrawMapLibreGLAdapter } from 'terra-draw-maplibre-gl-adapter';
import { area, bbox, length, type Geom } from './geo';

export type DrawTool = 'select' | 'point' | 'linestring' | 'polygon' | 'rectangle' | 'circle' | 'freehand';
export type ShapeMode = Exclude<DrawTool, 'select'>;
export type DrawFeature = {
  id: string; mode: ShapeMode; geometry: Geom; name: string; color: string; group?: string;
  /** Daire yarıçapı (m). */
  radius?: number; area: number; length: number;
};
type FC = { type: 'FeatureCollection'; features: { type: 'Feature'; id?: string | number; geometry: Geom; properties?: Record<string, unknown> | null }[] };

/** Şekil renkleri: grup ve tek tek özellikler sırayla bunları alır. */
export const DRAW_COLORS = ['#4F46E5', '#0E9F6E', '#E8590C', '#D6336C', '#1C7ED6', '#7048E8', '#2B8A3E', '#E67700'];
const NAMES: Record<ShapeMode, string> = { point: 'Nokta', linestring: 'Çizgi', polygon: 'Poligon', rectangle: 'Dikdörtgen', circle: 'Daire', freehand: 'Serbest alan' };
const GUIDE = ['selectionPoint', 'midPoint', 'coordinatePoint', 'closingPoint', 'snappingPoint', 'currentlyDrawing', 'provisionalCoordinateCount'];

/** Çizgi aracı terra-draw dışında çalışır; o sırada terra-draw boşta ('static') bekler. */
const terraMode = (t: DrawTool) => (t === 'linestring' ? 'static' : t);

/** Douglas–Peucker: ekran koordinatlarında [x, y, lng, lat] dizisini sadeleştirir. */
function simplify(p: (readonly [number, number, number, number])[], tol: number): [number, number][] {
  if (p.length < 3) return p.map((x) => [x[2], x[3]]);
  const keep = new Uint8Array(p.length); keep[0] = keep[p.length - 1] = 1;
  const stack: [number, number][] = [[0, p.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop()!;
    const [ax, ay] = p[a]!, [bx, by] = p[b]!;
    const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy) || 1;
    let max = 0, idx = -1;
    for (let i = a + 1; i < b; i++) {
      const d = Math.abs(dy * p[i]![0] - dx * p[i]![1] + bx * ay - by * ax) / len;
      if (d > max) { max = d; idx = i; }
    }
    if (max > tol && idx > 0) { keep[idx] = 1; stack.push([a, idx], [idx, b]); }
  }
  return p.filter((_, i) => keep[i]).map((x) => [x[2], x[3]]);
}

/** Tutamaç ölçüleri (px yarıçap): tüm çizim araçlarında ve haritalarda aynı. */
export const HANDLE = { vertex: 7, vertexSmall: 4.5, outline: 3, mid: 5, midOutline: 2, point: 7 } as const;

const uid = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`);
const col = (f: GeoJSONStoreFeatures) => ((f.properties?.color as string) || '#4F46E5') as HexColor;
const round = (c: unknown): unknown => (typeof (c as number[])[0] === 'number' ? (c as number[]).map((x) => Math.round(x * 1e7) / 1e7) : (c as unknown[]).map(round));

function createDraw(map: MLMap, tools: DrawTool[], prefix: string) {
  const shape = { fillColor: col, fillOpacity: 0.16, outlineColor: col, outlineWidth: 2 };
  const edit = { draggable: true, coordinates: { midpoints: true, draggable: true, deletable: true } };
  const has = (t: DrawTool) => tools.includes(t);
  return new TerraDraw({
    adapter: new TerraDrawMapLibreGLAdapter({ map, prefixId: prefix }),
    undoRedo: { sessionLevel: new TerraDrawSessionUndoRedo() },
    modes: [
      new TerraDrawSelectMode({
        flags: {
          point: { feature: { draggable: true } },
          linestring: { feature: edit },
          polygon: { feature: edit },
          freehand: { feature: edit },
          rectangle: { feature: { draggable: true, coordinates: { draggable: true, resizable: 'opposite' } } },
          circle: { feature: { draggable: true, coordinates: { draggable: true, resizable: 'center-fixed' } } },
        },
        styles: {
          selectedPolygonColor: col, selectedPolygonFillOpacity: 0.28, selectedPolygonOutlineColor: col, selectedPolygonOutlineWidth: 3,
          selectedLineStringColor: col, selectedLineStringWidth: 4,
          selectedPointColor: col, selectedPointWidth: HANDLE.point + 1, selectedPointOutlineColor: '#ffffff', selectedPointOutlineWidth: 2,
          selectionPointColor: '#ffffff', selectionPointWidth: (f) => (f.properties?.mode === 'circle' || f.properties?.mode === 'freehand' ? HANDLE.vertexSmall : HANDLE.vertex), selectionPointOutlineColor: col, selectionPointOutlineWidth: HANDLE.outline,
          midPointColor: col, midPointWidth: HANDLE.mid, midPointOutlineColor: '#ffffff', midPointOutlineWidth: HANDLE.midOutline,
        },
      }),
      ...(has('point') ? [new TerraDrawPointMode({ styles: { pointColor: col, pointWidth: HANDLE.point, pointOutlineColor: '#ffffff', pointOutlineWidth: 2 } })] : []),
      ...(has('linestring') ? [new TerraDrawLineStringMode({ styles: { lineStringColor: col, lineStringWidth: 3, closingPointColor: '#ffffff', closingPointOutlineColor: col, closingPointWidth: HANDLE.vertex, closingPointOutlineWidth: HANDLE.outline } })] : []),
      ...(has('polygon') ? [new TerraDrawPolygonMode({ styles: { ...shape, closingPointColor: '#ffffff', closingPointOutlineColor: col, closingPointWidth: HANDLE.vertex, closingPointOutlineWidth: HANDLE.outline, coordinatePointColor: '#ffffff', coordinatePointOutlineColor: col, coordinatePointWidth: HANDLE.vertexSmall, coordinatePointOutlineWidth: HANDLE.midOutline, editedPointColor: '#ffffff', editedPointOutlineColor: col, editedPointWidth: HANDLE.vertex, editedPointOutlineWidth: HANDLE.outline } })] : []),
      ...(has('rectangle') ? [new TerraDrawRectangleMode({ styles: shape })] : []),
      ...(has('circle') ? [new TerraDrawCircleMode({ styles: shape })] : []),
      ...(has('freehand') ? [new TerraDrawFreehandMode({ styles: shape })] : []),
    ],
  });
}

export function useMapDraw({ id = 'esk-draw', tools, single = false, enabled = true, afterFinish = 'stay', initial, onFinish }: {
  /** Aynı haritada birden çok çizim katmanı varsa her birine ayrı ad. */
  id?: string;
  tools: DrawTool[];
  /** Yalnızca tek şekil: yenisi çizilince eskisi silinir (ör. bölge araması). */
  single?: boolean;
  enabled?: boolean;
  /** Çizim bitince: aynı araçla devam et ya da seçme moduna geç. */
  afterFinish?: 'stay' | 'select';
  initial?: FC;
  onFinish?: (f: DrawFeature) => void;
}) {
  const mapRef = useRef<MLMap | null>(null);
  const drawRef = useRef<TerraDraw | null>(null);
  const saved = useRef<GeoJSONStoreFeatures[]>([]);
  const [ver, setVer] = useState(0);
  const [tool, setToolState] = useState<DrawTool>('select');
  const toolRef = useRef(tool); toolRef.current = tool;
  const [features, setFeatures] = useState<DrawFeature[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  /** Çizilmekte olan şeklin anlık geometrisi (canlı ölçüm için). */
  const [live, setLive] = useState<Geom | null>(null);
  const [history, setHistory] = useState({ undo: false, redo: false });
  const colorIdx = useRef(0);
  // Çizim bitirme tıklaması haritada ayrıca 'tıkla, kopyala' yapmasın
  const lastFinish = useRef(0);
  const finished = useRef<(draw: TerraDraw, id: string) => void>(() => {});
  const cb = useRef({ onFinish, single, afterFinish }); cb.current = { onFinish, single, afterFinish };
  const toolsKey = tools.join(',');

  const bind = useCallback((map: MLMap | null) => { mapRef.current = map; setVer((v) => v + 1); }, []);

  const toFeature = (f: GeoJSONStoreFeatures): DrawFeature => {
    const p = f.properties ?? {}, g = f.geometry as Geom;
    const mode = p.mode as ShapeMode;
    return {
      id: String(f.id), mode, geometry: g, name: (p.name as string) || NAMES[mode] || 'Şekil', color: (p.color as string) || DRAW_COLORS[0]!,
      group: (p.group as string) || undefined, radius: p.radiusKilometers != null ? Number(p.radiusKilometers) * 1000 : undefined,
      area: area(g), length: length(g),
    };
  };
  const real = (f: GeoJSONStoreFeatures) => !!f.properties?.mode && f.properties.mode !== 'select' && !GUIDE.some((k) => f.properties?.[k]);

  /* Çizim örneğini kur / yeniden kur (ilk yükleme, tema değişimi, etkinleştirme). */
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !enabled) return;
    const draw = createDraw(map, tools, id);
    drawRef.current = draw;
    let raf = 0;
    const sync = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        if (drawRef.current !== draw) return;
        const snap = draw.getSnapshot();
        setFeatures(snap.filter(real).map(toFeature));
        const cur = snap.find((x) => x.properties?.currentlyDrawing);
        setLive(cur ? (cur.geometry as Geom) : null);
        setHistory({ undo: draw.canUndo(), redo: draw.canRedo() });
      });
    };
    draw.on('ready', () => {
      if (saved.current.length) draw.addFeatures(saved.current);
      else if (initial) importInto(draw, initial);
      saved.current = [];
      draw.clearUndoRedoHistory();
      draw.setMode(terraMode(toolRef.current));
      sync();
    });
    draw.on('change', sync);
    draw.on('select', (id) => setSelected(String(id)));
    draw.on('deselect', () => setSelected(null));
    draw.on('finish', (id, ctx) => {
      if (ctx.action !== 'draw') { sync(); return; }
      finished.current(draw, String(id));
    });
    // Çizim bittikten sonra: renk ve ad ver, tek şekil kuralı, seçim moduna dönüş
    finished.current = (draw: TerraDraw, id: string) => {
      lastFinish.current = performance.now();
      const f = draw.getSnapshotFeature(id);
      if (!f) return;
      // Boş şekil (tek tıkla biten daire / dikdörtgen) eklenmesin
      const g = f.geometry as Geom;
      if (g.type === 'Polygon' && area(g) < 1) { draw.removeFeatures([id]); sync(); return; }
      const color = DRAW_COLORS[colorIdx.current++ % DRAW_COLORS.length]!;
      const n = draw.getSnapshot().filter((x) => real(x) && x.properties?.mode === f.properties?.mode).length;
      draw.updateFeatureProperties(id, { color, name: `${NAMES[f.properties.mode as ShapeMode] ?? 'Şekil'} ${n}` });
      if (cb.current.single) draw.removeFeatures(draw.getSnapshot().filter((x) => real(x) && x.id !== id).map((x) => x.id!));
      if (cb.current.afterFinish === 'select') { draw.setMode('select'); setToolState('select'); }
      sync();
      const done = draw.getSnapshotFeature(id);
      if (done) cb.current.onFinish?.(toFeature(done));
    };
    draw.start();
    return () => {
      cancelAnimationFrame(raf);
      try { saved.current = draw.getSnapshot().filter(real); draw.stop(); } catch { /* stil değişmiş olabilir */ }
      if (drawRef.current === draw) drawRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ver, enabled, toolsKey]);

  /* Çizgi aracı (kendi aracımız): tıkla → köşe; basılı tut ve sürükle → eğri; son noktaya tıkla / Enter → bitir. */
  const [lineDraft, setLineDraft] = useState(0);
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !enabled || tool !== 'linestring') return;
    const SRC = `${id}-line-draft`;
    const color = DRAW_COLORS[colorIdx.current % DRAW_COLORS.length]!;
    let pts: [number, number][] = [];
    let curve: [number, number][] | null = null;
    let cursor: [number, number] | null = null;
    let down: { x: number; y: number } | null = null;
    let timer = 0, skipClick = 0;
    const canvas = map.getCanvasContainer();

    const data = () => {
      const all = curve ? [...pts, ...curve] : pts;
      const fs: GeoJSON.Feature[] = [];
      if (all.length > 1) fs.push({ type: 'Feature', properties: { k: 'line' }, geometry: { type: 'LineString', coordinates: all } });
      if (all.length && cursor && !curve) fs.push({ type: 'Feature', properties: { k: 'rubber' }, geometry: { type: 'LineString', coordinates: [all[all.length - 1]!, cursor] } });
      pts.forEach((p, i) => fs.push({ type: 'Feature', properties: { k: 'pt', last: i === pts.length - 1 ? 1 : 0 }, geometry: { type: 'Point', coordinates: p } }));
      return { type: 'FeatureCollection' as const, features: fs };
    };
    const render = () => {
      (map.getSource(SRC) as GeoJSONSource | undefined)?.setData(data());
      const all = curve ? [...pts, ...curve] : cursor && pts.length ? [...pts, cursor] : pts;
      setLive(all.length > 1 ? { type: 'LineString', coordinates: all } : null);
    };
    map.addSource(SRC, { type: 'geojson', data: data() });
    map.addLayer({ id: `${SRC}-line`, type: 'line', source: SRC, filter: ['==', ['get', 'k'], 'line'], paint: { 'line-color': color, 'line-width': 3 }, layout: { 'line-cap': 'round', 'line-join': 'round' } });
    map.addLayer({ id: `${SRC}-rubber`, type: 'line', source: SRC, filter: ['==', ['get', 'k'], 'rubber'], paint: { 'line-color': color, 'line-width': 2, 'line-dasharray': [2, 2], 'line-opacity': 0.7 } });
    map.addLayer({ id: `${SRC}-pt`, type: 'circle', source: SRC, filter: ['==', ['get', 'k'], 'pt'], paint: { 'circle-radius': ['case', ['==', ['get', 'last'], 1], HANDLE.vertex, HANDLE.vertexSmall], 'circle-color': '#ffffff', 'circle-stroke-color': color, 'circle-stroke-width': HANDLE.midOutline } });
    map.doubleClickZoom.disable();

    const sync = () => { setLineDraft(pts.length); render(); };
    const finish = () => {
      const draw = drawRef.current;
      if (draw && pts.length > 1) {
        const id = uid();
        const res = draw.addFeatures([{ type: 'Feature', id, geometry: { type: 'LineString', coordinates: round(pts) as number[][] }, properties: { mode: 'linestring' } }]);
        if (res[0]?.valid) finished.current(draw, id);
      }
      pts = []; curve = null; sync();
    };
    const px = (p: [number, number]) => map.project(p);
    const ll = (e: MapMouseEvent): [number, number] => [e.lngLat.lng, e.lngLat.lat];

    const onDown = (e: MapMouseEvent) => {
      if (e.originalEvent.button !== 0) return;
      down = { x: e.point.x, y: e.point.y };
      const at = ll(e);
      clearTimeout(timer);
      // Basılı tutunca eğri moduna geç: harita kaymasın, fare izi kaydedilsin
      timer = window.setTimeout(() => {
        curve = [at]; map.dragPan.disable(); canvas.style.cursor = 'crosshair'; render();
      }, 220);
    };
    const onMove = (e: MapMouseEvent) => {
      cursor = ll(e);
      if (down && !curve && Math.hypot(e.point.x - down.x, e.point.y - down.y) > 5) { clearTimeout(timer); down = null; }
      if (curve) {
        const last = px(curve[curve.length - 1]!);
        if (Math.hypot(e.point.x - last.x, e.point.y - last.y) >= 2) curve.push(cursor);
      }
      render();
    };
    const onUp = () => {
      clearTimeout(timer); down = null;
      if (!curve) return;
      // Eğriyi biçimini koruyarak seyrelt (ekranda ~2,5 px sapma)
      const simp = simplify(curve.map((c) => { const p = px(c); return [p.x, p.y, c[0], c[1]] as const; }), 2.5);
      if (simp.length > 1) pts.push(...simp);
      curve = null; skipClick = performance.now();
      map.dragPan.enable(); canvas.style.cursor = '';
      sync();
    };
    const onClick = (e: MapMouseEvent) => {
      if (performance.now() - skipClick < 80) return;
      const last = pts[pts.length - 1];
      if (last && pts.length > 1) { const p = px(last); if (Math.hypot(e.point.x - p.x, e.point.y - p.y) < 10) { finish(); return; } }
      pts.push(ll(e)); sync();
    };
    const onDbl = (e: MapMouseEvent) => { e.preventDefault(); if (pts.length > 1) finish(); };
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest?.('input, textarea, [contenteditable]')) return;
      if (e.key === 'Enter') finish();
      else if (e.key === 'Escape') { pts = []; curve = null; sync(); }
      else if (e.key === 'Backspace' && pts.length) { e.preventDefault(); pts.pop(); sync(); }
    };
    map.on('mousedown', onDown); map.on('mousemove', onMove); map.on('mouseup', onUp); map.on('click', onClick); map.on('dblclick', onDbl);
    window.addEventListener('mouseup', onUp);
    window.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(timer);
      map.off('mousedown', onDown); map.off('mousemove', onMove); map.off('mouseup', onUp); map.off('click', onClick); map.off('dblclick', onDbl);
      window.removeEventListener('mouseup', onUp);
      window.removeEventListener('keydown', onKey);
      try {
        map.dragPan.enable(); map.doubleClickZoom.enable(); canvas.style.cursor = '';
        for (const l of ['line', 'rubber', 'pt']) if (map.getLayer(`${SRC}-${l}`)) map.removeLayer(`${SRC}-${l}`);
        if (map.getSource(SRC)) map.removeSource(SRC);
      } catch { /* stil değişmiş olabilir */ }
      setLineDraft(0); setLive(null);
    };
  }, [ver, enabled, tool]); // eslint-disable-line react-hooks/exhaustive-deps

  /** Haritadaki tıklama çizim içindir (araç açık ya da çizim az önce bitti). */
  const busy = useCallback(() => toolRef.current !== 'select' || performance.now() - lastFinish.current < 400, []);
  const setTool = useCallback((t: DrawTool) => { setToolState(t); try { drawRef.current?.setMode(terraMode(t)); } catch { /* hazır değil */ } }, []);
  const remove = useCallback((ids: string[]) => { drawRef.current?.removeFeatures(ids); setSelected((s) => (s && ids.includes(s) ? null : s)); }, []);
  const clear = useCallback(() => { const d = drawRef.current; if (!d) return; d.removeFeatures(d.getSnapshot().filter(real).map((x) => x.id!)); setSelected(null); }, []);
  const update = useCallback((id: string, props: Record<string, string | null>) => {
    const d = drawRef.current; if (!d) return;
    d.updateFeatureProperties(id, Object.fromEntries(Object.entries(props).map(([k, v]) => [k, v ?? undefined])));
    setFeatures(d.getSnapshot().filter(real).map(toFeature));
  }, []);
  const select = useCallback((id: string) => {
    const d = drawRef.current; if (!d) return;
    if (d.getMode() !== 'select') { d.setMode('select'); setToolState('select'); }
    d.selectFeature(id);
  }, []);
  /** Aynı türden parçaları tek bir çoklu geometride birleştir. */
  const combine = useCallback((ids: string[]) => {
    const g = uid(), first = features.find((f) => f.id === ids[0]);
    for (const id of ids) update(id, { group: g, color: first?.color ?? null });
  }, [features, update]);
  const split = useCallback((group: string) => {
    features.filter((f) => f.group === group).forEach((f, i) => update(f.id, { group: null, color: DRAW_COLORS[(colorIdx.current + i) % DRAW_COLORS.length]! }));
    colorIdx.current += 3;
  }, [features, update]);
  const undo = useCallback(() => { drawRef.current?.undo(); }, []);
  const redo = useCallback(() => { drawRef.current?.redo(); }, []);
  const zoomTo = useCallback((ids: string[], padding: number | { top: number; right: number; bottom: number; left: number } = 80) => {
    const map = mapRef.current; const fs = features.filter((f) => ids.includes(f.id));
    if (!map || !fs.length) return;
    const bs = fs.map((f) => bbox(f.geometry));
    const b: [number, number, number, number] = [Math.min(...bs.map((x) => x[0])), Math.min(...bs.map((x) => x[1])), Math.max(...bs.map((x) => x[2])), Math.max(...bs.map((x) => x[3]))];
    if (b[0] === b[2] && b[1] === b[3]) map.easeTo({ center: [b[0], b[1]], zoom: Math.max(map.getZoom(), 15) });
    else map.fitBounds([[b[0], b[1]], [b[2], b[3]]], { padding, maxZoom: 16, duration: 800 });
  }, [features]);

  /** GeoJSON içe aktar; çoklu geometriler parçalara ayrılır. Eklenen ve reddedilen sayısını döndürür. */
  const importGeoJSON = useCallback((fc: FC) => {
    const d = drawRef.current; if (!d) return { added: 0, rejected: 0 };
    const r = importInto(d, fc);
    setFeatures(d.getSnapshot().filter(real).map(toFeature));
    return r;
  }, []);

  /** Dışa aktarım: gruplar çoklu geometri olur; daire yarıçapı ve şekil türü özelliklerde kalır. */
  const toGeoJSON = useCallback((): FC => {
    const out: FC['features'] = [];
    const groups = new Map<string, DrawFeature[]>();
    for (const f of features) { if (f.group) groups.set(f.group, [...(groups.get(f.group) ?? []), f]); else out.push(single1(f)); }
    for (const [, fs] of groups) {
      const t = fs[0]!.geometry.type;
      const multi = t === 'Point' ? 'MultiPoint' : t === 'LineString' ? 'MultiLineString' : 'MultiPolygon';
      out.push({ type: 'Feature', geometry: { type: multi, coordinates: fs.map((f) => f.geometry.coordinates) } as Geom, properties: { name: fs[0]!.name, color: fs[0]!.color, parts: fs.length } });
    }
    return { type: 'FeatureCollection', features: out };
  }, [features]);

  const stats = useMemo(() => ({ count: features.length, groups: new Set(features.map((f) => f.group).filter(Boolean)).size }), [features]);
  const getMap = useCallback(() => mapRef.current, []);
  return { bind, getMap, busy, lineDraft, live, tool, setTool, features, selected, select, remove, clear, update, combine, split, undo, redo, history, zoomTo, importGeoJSON, toGeoJSON, stats };
}
export type MapDraw = ReturnType<typeof useMapDraw>;

function single1(f: DrawFeature): FC['features'][number] {
  const props: Record<string, unknown> = { name: f.name, color: f.color };
  if (f.mode !== 'point' && f.mode !== 'linestring' && f.mode !== 'polygon') props.shape = f.mode;
  if (f.radius != null) { props.radius_m = Math.round(f.radius); }
  return { type: 'Feature', geometry: f.geometry, properties: props };
}

/** Bir FeatureCollection'u çizim deposuna ekler (çoklu geometriler parçalara bölünür). */
function importInto(d: TerraDraw, fc: FC) {
  const add: GeoJSONStoreFeatures[] = [];
  let skipped = 0;
  fc.features?.forEach((f, i) => {
    const g = f.geometry, p = f.properties ?? {};
    if (!g) { skipped++; return; }
    const color = (typeof p.color === 'string' && /^#[0-9a-f]{6}$/i.test(p.color) ? p.color : DRAW_COLORS[i % DRAW_COLORS.length]) as string;
    const name = typeof p.name === 'string' ? p.name : undefined;
    const mk = (type: 'Point' | 'LineString' | 'Polygon', coords: unknown, group?: string) => {
      const shape = typeof p.shape === 'string' ? p.shape : '';
      const mode = type === 'Point' ? 'point' : type === 'LineString' ? 'linestring' : shape === 'circle' || shape === 'rectangle' || shape === 'freehand' ? shape : 'polygon';
      const props: Record<string, string | number> = { mode, color };
      if (name) props.name = name;
      if (group) props.group = group;
      if (mode === 'circle' && typeof p.radius_m === 'number') props.radiusKilometers = p.radius_m / 1000;
      add.push({ type: 'Feature', id: uid(), geometry: { type, coordinates: round(coords) } as GeoJSONStoreFeatures['geometry'], properties: props });
    };
    if (g.type === 'Point' || g.type === 'LineString' || g.type === 'Polygon') mk(g.type, g.coordinates);
    else if (g.type === 'MultiPoint' || g.type === 'MultiLineString' || g.type === 'MultiPolygon') {
      const grp = uid(), t = g.type.slice(5) as 'Point' | 'LineString' | 'Polygon';
      (g.coordinates as unknown[]).forEach((c) => mk(t, c, grp));
    } else skipped++;
  });
  const res = d.addFeatures(add);
  const rejected = res.filter((r) => !r.valid).length + skipped;
  return { added: res.length - (rejected - skipped), rejected };
}
