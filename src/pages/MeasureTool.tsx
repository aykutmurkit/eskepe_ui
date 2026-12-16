import { useEffect, useRef } from 'react';
import type { Marker } from 'maplibre-gl';
import { Pentagon, Ruler, Spline, Trash2, X } from 'lucide-react';
import { Segmented } from '@/components/ui';
import { cn } from '@/lib/cn';
import { area, areaUnits, fmtDonum, fmtLen, length, lenUnits, type Geom } from '@/lib/geo';
import type { MapDraw } from '@/lib/useMapDraw';

export type MeasureKind = 'line' | 'area';

/** Ölçülen geometri: çizilmekte olan ya da bitmiş (düzenlenebilir) şekil. */
const current = (m: MapDraw): Geom | null => m.live ?? m.features[0]?.geometry ?? null;

/** Ölçüm kartı: mesafe (m, km) ve alan (m², dönüm, hektar, km²). */
export function MeasureCard({ m, kind, onKind, onClose, className, style }: {
  m: MapDraw; kind: MeasureKind; onKind: (k: MeasureKind) => void; onClose: () => void; className?: string; style?: React.CSSProperties;
}) {
  const g = current(m);
  const isArea = kind === 'area';
  const a = g && g.type === 'Polygon' ? area(g) : 0;
  const l = g ? length(g) : 0;
  useMeasureLabel(m, kind);

  return (
    <div style={style} className={cn('pointer-events-auto w-[320px] animate-pop-in rounded-lg border border-separator bg-bg-grouped-secondary/97 shadow-lg backdrop-blur-sm', className)}>
      <div className="flex items-center gap-2 border-b border-separator py-2 pr-2 pl-3">
        <Ruler className="size-4 text-label-secondary" strokeWidth={1.75} />
        <span className="text-subheadline font-semibold">Ölçüm</span>
        <Segmented<MeasureKind> size="sm" className="ml-auto w-40" label="Ölçüm türü" value={kind} onChange={onKind}
          options={[{ value: 'line', label: 'Mesafe' }, { value: 'area', label: 'Alan' }]} />
        <button type="button" aria-label="Temizle" title="Temizle" disabled={!g} onClick={() => { m.clear(); m.setTool(isArea ? 'polygon' : 'linestring'); }}
          className="grid size-7 place-items-center rounded-md text-label-tertiary hover:bg-fill-tertiary hover:text-label disabled:opacity-35"><Trash2 className="size-3.5" strokeWidth={1.75} /></button>
        <button type="button" aria-label="Kapat" title="Kapat" onClick={onClose}
          className="grid size-7 place-items-center rounded-md text-label-tertiary hover:bg-fill-tertiary hover:text-label"><X className="size-4" strokeWidth={1.75} /></button>
      </div>

      <div className="px-3 py-2.5">
        {!g || (isArea && a === 0) ? (
          <p className="flex items-center gap-2 text-footnote text-label-secondary">
            {isArea ? <Pentagon className="size-4 shrink-0" strokeWidth={1.75} /> : <Spline className="size-4 shrink-0" strokeWidth={1.75} />}
            {isArea ? 'Köşelere tıkla · ilk köşeye tıkla: kapat' : 'Tıkla · basılı tut ve sürükle: eğri · Enter: bitir'}
          </p>
        ) : isArea ? (
          <>
            <p className="text-title3 font-semibold tabular-nums">{fmtDonum(a)}</p>
            <div className="mt-2 grid grid-cols-2 gap-1.5">
              {areaUnits(a).map((x) => <Unit key={x.u} v={x.v} u={x.u} />)}
            </div>
            <p className="mt-2 text-caption1 text-label-secondary tabular-nums">Çevre {fmtLen(l)}</p>
          </>
        ) : (
          <>
            <p className="text-title3 font-semibold tabular-nums">{fmtLen(l)}</p>
            <div className="mt-2 grid grid-cols-2 gap-1.5">
              {lenUnits(l).map((x) => <Unit key={x.u} v={x.v} u={x.u} />)}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function Unit({ v, u }: { v: string; u: string }) {
  return (
    <div className="flex items-baseline justify-between gap-2 rounded-md bg-fill-quaternary px-2.5 py-1.5">
      <span className="truncate text-subheadline font-semibold tabular-nums">{v}</span>
      <span className="shrink-0 text-caption1 text-label-secondary">{u}</span>
    </div>
  );
}

/** Haritada ölçülen şeklin üstünde kısa etiket: çizginin ucunda uzunluk, alanın ortasında dönüm. */
function useMeasureLabel(m: MapDraw, kind: MeasureKind) {
  const marker = useRef<Marker | null>(null);
  const g = current(m);
  useEffect(() => {
    const map = m.getMap();
    const txt = !g ? '' : kind === 'area' ? (g.type === 'Polygon' && area(g) > 0 ? fmtDonum(area(g)) : '') : fmtLen(length(g));
    const at = !g ? null : g.type === 'Polygon' ? centroid(g.coordinates[0] as number[][]) : g.type === 'LineString' ? (g.coordinates[g.coordinates.length - 1] as number[]) : null;
    if (!map || !txt || !at) { marker.current?.remove(); marker.current = null; return; }
    let alive = true;
    // maplibre harita ile birlikte yüklendi; burada yalnızca modülü alıyoruz
    import('maplibre-gl').then(({ Marker: MK }) => {
      if (!alive) return;
      if (!marker.current) {
        const el = document.createElement('div');
        el.className = 'pointer-events-none rounded-md bg-label px-1.5 py-0.5 text-caption1 font-semibold text-bg-grouped-secondary shadow-md tabular-nums whitespace-nowrap';
        marker.current = new MK({ element: el, anchor: kind === 'area' ? 'center' : 'bottom-left', offset: kind === 'area' ? [0, 0] : [8, -8] });
      }
      marker.current.getElement().textContent = txt;
      marker.current.setLngLat(at as [number, number]).addTo(map);
    });
    return () => { alive = false; };
  }, [m, g, kind]);
  useEffect(() => () => { marker.current?.remove(); marker.current = null; }, [kind]);
}

function centroid(r: number[][]) {
  const n = r.length > 1 && r[0]![0] === r[r.length - 1]![0] && r[0]![1] === r[r.length - 1]![1] ? r.length - 1 : r.length;
  let x = 0, y = 0;
  for (let i = 0; i < n; i++) { x += r[i]![0]!; y += r[i]![1]!; }
  return [x / n, y / n];
}
