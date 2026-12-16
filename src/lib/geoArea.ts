import type { LngLat, Place } from './routing';

/**
 * Yerin sınırı (il, ilçe, mahalle…) — Nominatim (OpenStreetMap), anahtarsız.
 * Photon'dan gelen kayıt bir ilişki/alan ise doğrudan sınırı alınır; mahalle gibi yalnızca nokta
 * olarak işaretlenmiş yerlerde ad + şehirle aranıp bulunan idari sınır kullanılır.
 * Not: Nominatim kullanım kuralı saniyede en fazla 1 istektir; yoğun kullanımda kendi sunucunuzu kurun.
 */
export type Area = { type: 'Polygon' | 'MultiPolygon'; coordinates: number[][][] | number[][][][] };
export type Boundary = { geometry: Area; km2: number; perimeterKm: number; bbox: [number, number, number, number] };

const NOMINATIM = 'https://nominatim.openstreetmap.org';
const AREA_VALUES = ['province', 'state', 'city', 'town', 'district', 'county', 'municipality', 'suburb', 'quarter', 'neighbourhood', 'village', 'island', 'administrative'];

/** Bu yer için sınır aramaya değer mi? */
const isPlaceKind = (p: Place) => (p.osm?.key === 'place' || p.osm?.key === 'boundary') && AREA_VALUES.includes(p.osm.value ?? '');
/** Bu yer için sınır aramaya değer mi? Yollar çizgidir, alan değildir; noktalarda yalnızca yer adları (il, mahalle…) aranır. */
export const hasArea = (p: Place) => !!p.osm && p.osm.key !== 'highway' && (p.osm.type !== 'N' || isPlaceKind(p));

type NFeature = { geometry: { type: string; coordinates: unknown }; properties: { osm_type?: string; name?: string } };

export async function fetchBoundary(p: Place, signal?: AbortSignal): Promise<Boundary | null> {
  if (!p.osm) return null;
  const opts = '&format=geojson&polygon_geojson=1&polygon_threshold=0.0003&accept-language=tr';
  let feats: NFeature[] = [];
  if (p.osm.type !== 'N') {
    const r = await fetch(`${NOMINATIM}/lookup?osm_ids=${p.osm.type}${p.osm.id}${opts}`, { signal });
    feats = ((await r.json()) as { features: NFeature[] }).features ?? [];
  }
  if (!feats.some(isArea) && isPlaceKind(p)) {
    const q = [p.name, p.context].filter(Boolean).join(', ');
    const r = await fetch(`${NOMINATIM}/search?q=${encodeURIComponent(q)}&limit=3${opts}`, { signal });
    feats = ((await r.json()) as { features: NFeature[] }).features ?? [];
  }
  // Ad eşleşmeli: "Moda" gibi resmî olmayan semtlerde başka bir mahallenin sınırı gelmesin.
  const norm = (x: string) => x.toLocaleLowerCase('tr').replace(/\s+(mahallesi|mah\.?|ili|ilçesi)$/u, '').trim();
  const want = norm(p.name);
  const f = feats.find((x) => isArea(x) && (!x.properties?.name || norm(x.properties.name) === want || norm(x.properties.name).startsWith(want)));
  if (!f) return null;
  const g = f.geometry as Area;
  const polys = (g.type === 'Polygon' ? [g.coordinates] : g.coordinates) as number[][][][];
  let km2 = 0, per = 0, w = 180, s = 90, e = -180, n = -90;
  for (const poly of polys) {
    poly.forEach((ring, i) => { km2 += (i === 0 ? 1 : -1) * ringArea(ring); });
    per += ringLength(poly[0]!);
    for (const [x, y] of poly[0]!) { w = Math.min(w, x!); e = Math.max(e, x!); s = Math.min(s, y!); n = Math.max(n, y!); }
  }
  return { geometry: g, km2, perimeterKm: per, bbox: [w, s, e, n] };
}

const isArea = (f: NFeature) => f.geometry?.type === 'Polygon' || f.geometry?.type === 'MultiPolygon';

const R = 6371.0088; // km
const rad = (d: number) => (d * Math.PI) / 180;
/** Küresel halka alanı (km²). */
function ringArea(ring: number[][]): number {
  let sum = 0;
  for (let i = 0; i < ring.length - 1; i++) {
    const [x1, y1] = ring[i]!, [x2, y2] = ring[i + 1]!;
    sum += rad(x2! - x1!) * (2 + Math.sin(rad(y1!)) + Math.sin(rad(y2!)));
  }
  return Math.abs((sum * R * R) / 2);
}
function ringLength(ring: number[][]): number {
  let d = 0;
  for (let i = 0; i < ring.length - 1; i++) d += haversine(ring[i] as LngLat, ring[i + 1] as LngLat);
  return d;
}
function haversine([x1, y1]: LngLat, [x2, y2]: LngLat) {
  const a = Math.sin(rad(y2 - y1) / 2) ** 2 + Math.cos(rad(y1)) * Math.cos(rad(y2)) * Math.sin(rad(x2 - x1) / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

export const fmtArea = (km2: number) =>
  km2 >= 1 ? `${km2.toLocaleString('tr-TR', { maximumFractionDigits: km2 >= 100 ? 0 : 1 })} km²` : `${Math.round(km2 * 100).toLocaleString('tr-TR')} hektar`;
