/** Küresel (WGS84) ölçümler ve geometri testleri: çizim sayfası ve bölge (geofence) araması için. */
export type Pos = [number, number];
type Geom =
  | { type: 'Point'; coordinates: number[] }
  | { type: 'LineString'; coordinates: number[][] }
  | { type: 'Polygon'; coordinates: number[][][] }
  | { type: 'MultiPoint'; coordinates: number[][] }
  | { type: 'MultiLineString'; coordinates: number[][][] }
  | { type: 'MultiPolygon'; coordinates: number[][][][] };

const R = 6371008.8, rad = Math.PI / 180;

export function distance(a: number[], b: number[]) {
  const dLat = (b[1]! - a[1]!) * rad, dLng = (b[0]! - a[0]!) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[1]! * rad) * Math.cos(b[1]! * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Halka alanı (m²), küresel yaklaşım. */
function ringArea(r: number[][]) {
  let a = 0;
  for (let i = 0; i < r.length - 1; i++) {
    const p = r[i]!, q = r[i + 1]!;
    a += (q[0]! - p[0]!) * rad * (2 + Math.sin(p[1]! * rad) + Math.sin(q[1]! * rad));
  }
  return Math.abs((a * R * R) / 2);
}
const polyArea = (p: number[][][]) => p.reduce((s, r, i) => s + (i === 0 ? ringArea(r) : -ringArea(r)), 0);
const lineLen = (l: number[][]) => l.slice(1).reduce((s, c, i) => s + distance(l[i]!, c), 0);

/** Alan (m²); çizgi ve noktada 0. */
export function area(g: Geom): number {
  if (g.type === 'Polygon') return polyArea(g.coordinates);
  if (g.type === 'MultiPolygon') return g.coordinates.reduce((s, p) => s + polyArea(p), 0);
  return 0;
}
/** Uzunluk (m): çizgide boy, poligonda çevre. */
export function length(g: Geom): number {
  if (g.type === 'LineString') return lineLen(g.coordinates);
  if (g.type === 'MultiLineString') return g.coordinates.reduce((s, l) => s + lineLen(l), 0);
  if (g.type === 'Polygon') return lineLen(g.coordinates[0] ?? []);
  if (g.type === 'MultiPolygon') return g.coordinates.reduce((s, p) => s + lineLen(p[0] ?? []), 0);
  return 0;
}

export const fmtArea = (m2: number) =>
  m2 >= 1e6 ? `${(m2 / 1e6).toLocaleString('tr-TR', { maximumFractionDigits: m2 >= 1e8 ? 0 : 2 })} km²`
    : m2 >= 1e4 ? `${(m2 / 1e4).toLocaleString('tr-TR', { maximumFractionDigits: 1 })} ha`
      : `${Math.round(m2).toLocaleString('tr-TR')} m²`;
const nf = (v: number, d: number) => v.toLocaleString('tr-TR', { maximumFractionDigits: d });
/** 1 dönüm = 1.000 m². */
export const fmtDonum = (m2: number) => `${nf(m2 / 1000, m2 >= 1e6 ? 0 : m2 >= 1e4 ? 1 : 2)} dönüm`;
/** Alanı birkaç birimde: m², dönüm, hektar, km². */
export const areaUnits = (m2: number) => [
  { v: nf(Math.round(m2), 0), u: 'm²' },
  { v: nf(m2 / 1000, m2 >= 1e6 ? 0 : 2), u: 'dönüm' },
  { v: nf(m2 / 1e4, m2 >= 1e7 ? 0 : 2), u: 'hektar' },
  { v: nf(m2 / 1e6, m2 >= 1e8 ? 0 : 3), u: 'km²' },
];
/** Uzunluğu metre ve km olarak. */
export const lenUnits = (m: number) => [{ v: nf(Math.round(m), 0), u: 'm' }, { v: nf(m / 1000, 3), u: 'km' }];
export const fmtLen = (m: number) => (m >= 1000 ? `${(m / 1000).toLocaleString('tr-TR', { maximumFractionDigits: 2 })} km` : `${Math.round(m)} m`);

/** Işın yöntemiyle nokta–halka testi. */
function inRing(p: number[], r: number[][]) {
  let inside = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const a = r[i]!, b = r[j]!;
    if ((a[1]! > p[1]!) !== (b[1]! > p[1]!) && p[0]! < ((b[0]! - a[0]!) * (p[1]! - a[1]!)) / (b[1]! - a[1]!) + a[0]!) inside = !inside;
  }
  return inside;
}
/** Nokta poligonun (deliklerin dışında) içinde mi? */
export function inPolygon(p: number[], g: Geom): boolean {
  const polys = g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [];
  return polys.some((poly) => inRing(p, poly[0] ?? []) && !poly.slice(1).some((h) => inRing(p, h)));
}

/** Geometrinin sınır kutusu [batı, güney, doğu, kuzey]. */
export function bbox(g: Geom): [number, number, number, number] {
  let w = Infinity, s = Infinity, e = -Infinity, n = -Infinity;
  const walk = (c: unknown): void => {
    if (typeof (c as number[])[0] === 'number') { const [x, y] = c as number[]; w = Math.min(w, x!); e = Math.max(e, x!); s = Math.min(s, y!); n = Math.max(n, y!); return; }
    (c as unknown[]).forEach(walk);
  };
  walk(g.coordinates);
  return [w, s, e, n];
}
export type { Geom };
