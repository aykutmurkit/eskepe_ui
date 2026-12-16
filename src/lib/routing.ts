/**
 * Açık kaynak, anahtarsız servisler:
 * - Adres arama ve ters arama: Photon (komoot, OpenStreetMap verisi) — https://photon.komoot.io
 * - Rota: OSRM, FOSSGIS sunucusu (araç/bisiklet/yaya) — https://routing.openstreetmap.de
 * Bunlar ücretsiz demo sunucularıdır; yoğun kullanımda kendi Photon/OSRM sunucunuzu kurup
 * aşağıdaki adresleri değiştirin.
 */
export type LngLat = [number, number];
export type Place = {
  id: string; name: string; detail: string; coord: LngLat;
  /** OSM kaydı (ör. R223465) ve türü — sınır çizmek için. */
  osm?: { type: 'N' | 'W' | 'R'; id: number; key?: string; value?: string };
  /** Türkçe tür etiketi: İl, İlçe, Mahalle, Sokak… */
  kind?: string;
  /** Sınır aramasında bağlam (şehir/il). */
  context?: string;
};
export type Profile = 'car' | 'bike' | 'foot';
export type RouteStep = { text: string; type: string; modifier?: string; distance: number; duration: number; name: string };
export type RouteResult = { coords: LngLat[]; distance: number; duration: number; steps: RouteStep[]; legs: { distance: number; duration: number }[] };

const PHOTON = 'https://photon.komoot.io';
const OSRM: Record<Profile, string> = {
  car: 'https://routing.openstreetmap.de/routed-car',
  bike: 'https://routing.openstreetmap.de/routed-bike',
  foot: 'https://routing.openstreetmap.de/routed-foot',
};

type PhotonFeature = { properties: Record<string, string | undefined> & { osm_id?: number; osm_type?: string }; geometry: { coordinates: LngLat } };

function toPlace(f: PhotonFeature): Place {
  const p = f.properties;
  const name = p.name ?? [p.street, p.housenumber].filter(Boolean).join(' ') ?? 'Konum';
  const detail = [p.district, p.city ?? p.county, p.state, p.country].filter((x, i, a) => x && x !== name && a.indexOf(x) === i).join(', ');
  return {
    id: `${p.osm_type}${p.osm_id}`, name: name || 'Konum', detail, coord: f.geometry.coordinates,
    osm: p.osm_type && p.osm_id ? { type: p.osm_type as 'N' | 'W' | 'R', id: Number(p.osm_id), key: p.osm_key, value: p.osm_value } : undefined,
    kind: kindLabel(p.osm_key, p.osm_value, p.type), context: [p.city ?? p.county, p.state].filter((x) => x && x !== name).join(', '),
  };
}

/** OSM etiketlerinden Türkçe tür adı. */
function kindLabel(key?: string, value?: string, type?: string): string {
  const v = value ?? '';
  if (key === 'place' || key === 'boundary') {
    return ({ province: 'İl', state: 'İl', city: 'Şehir', town: 'İlçe', district: 'İlçe', county: 'İlçe', municipality: 'İlçe', suburb: 'Mahalle', quarter: 'Mahalle',
      neighbourhood: 'Mahalle', village: 'Köy', hamlet: 'Mezra', island: 'Ada', country: 'Ülke', administrative: 'İdari bölge' } as Record<string, string>)[v] ?? 'Yer';
  }
  if (key === 'highway') return 'Yol';
  if (type === 'street') return 'Sokak';
  if (type === 'house') return 'Adres';
  if (key === 'amenity' || key === 'shop' || key === 'tourism' || key === 'leisure') return 'Mekân';
  return ({ state: 'İl', county: 'İlçe', city: 'Şehir', district: 'Mahalle', locality: 'Mahalle' } as Record<string, string>)[type ?? ''] ?? 'Yer';
}

/** Adres/yer arama; Türkiye ve verilen noktaya yakın sonuçlar öne çıkar.
 *  "Edirne" gibi il adlarında Photon önce il sınırının ortasını döndürür; bu yüzden şehir katmanı
 *  ayrıca sorgulanır ve eşleşen şehir merkezleri listenin başına alınır. */
export async function searchPlaces(q: string, near?: LngLat, signal?: AbortSignal): Promise<Place[]> {
  const url = (extra: Record<string, string>) => {
    const u = new URL(`${PHOTON}/api/`);
    u.searchParams.set('q', q);
    u.searchParams.set('lang', 'default'); // yerel adlar: Türkiye, İstanbul
    if (near) { u.searchParams.set('lon', String(near[0])); u.searchParams.set('lat', String(near[1])); }
    for (const [k, v] of Object.entries(extra)) u.searchParams.set(k, v);
    return u;
  };
  const get = async (u: URL) => {
    const r = await fetch(u, { signal });
    if (!r.ok) throw new Error('Adres araması başarısız');
    return ((await r.json()) as { features: PhotonFeature[] }).features;
  };
  const [main, cities] = await Promise.all([get(url({ limit: '6' })), get(url({ limit: '3', layer: 'city' })).catch(() => [])]);
  const lq = q.toLocaleLowerCase('tr');
  const top = cities.filter((f) => (f.properties.name ?? '').toLocaleLowerCase('tr').startsWith(lq) && (!f.properties.countrycode || f.properties.countrycode === 'TR'))
    .map((f) => ({ ...toPlace(f), kind: 'Şehir', detail: ['Şehir merkezi', f.properties.state !== f.properties.name ? f.properties.state : '', f.properties.country].filter(Boolean).join(', ') }));
  const rest = main.map((f) => (f.properties.type === 'state' ? { ...toPlace(f), kind: 'İl', detail: `İl, ${f.properties.country ?? ''}`.replace(/, $/, '') } : toPlace(f)));
  const seen = new Set<string>();
  return [...top, ...rest].filter((p) => (seen.has(p.id) || seen.has(p.name + p.detail) ? false : (seen.add(p.id), seen.add(p.name + p.detail), true))).slice(0, 7);
}

/** Haritada tıklanan noktanın adını bul. */
export async function reversePlace(c: LngLat, signal?: AbortSignal): Promise<Place> {
  const fallback: Place = { id: c.join(','), name: `${c[1].toFixed(5)}, ${c[0].toFixed(5)}`, detail: 'Seçilen nokta', coord: c };
  try {
    const r = await fetch(`${PHOTON}/reverse?lon=${c[0]}&lat=${c[1]}&limit=1&lang=default`, { signal });
    const j = (await r.json()) as { features: PhotonFeature[] };
    return j.features[0] ? { ...toPlace(j.features[0]), coord: c } : fallback;
  } catch (e) {
    if ((e as Error).name === 'AbortError') throw e;
    return fallback;
  }
}

type OsrmStep = { distance: number; duration: number; name: string; ref?: string; maneuver: { type: string; modifier?: string; exit?: number } };
type OsrmRoute = { distance: number; duration: number; geometry: { coordinates: LngLat[] }; legs: { distance: number; duration: number; steps: OsrmStep[] }[] };

/** Noktalar arasında rota (2 noktada alternatiflerle birlikte, en fazla 3). */
export async function getRoutes(points: LngLat[], profile: Profile, signal?: AbortSignal): Promise<RouteResult[]> {
  const path = points.map((p) => `${p[0].toFixed(6)},${p[1].toFixed(6)}`).join(';');
  const alt = points.length === 2 ? 'true' : 'false';
  const r = await fetch(`${OSRM[profile]}/route/v1/driving/${path}?overview=full&geometries=geojson&steps=true&alternatives=${alt}`, { signal });
  const j = (await r.json()) as { code: string; message?: string; routes?: OsrmRoute[] };
  if (j.code !== 'Ok' || !j.routes?.length) throw new Error(j.code === 'NoRoute' ? 'Bu noktalar arasında rota bulunamadı.' : 'Rota hesaplanamadı. Biraz sonra yeniden dene.');
  return j.routes.slice(0, 3).map((rt) => ({
    coords: rt.geometry.coordinates, distance: rt.distance, duration: rt.duration,
    legs: rt.legs.map((l) => ({ distance: l.distance, duration: l.duration })),
    steps: rt.legs.flatMap((l, li) => l.steps
      .filter((s, i) => !(li > 0 && i === 0 && s.maneuver.type === 'depart'))
      .map((s) => ({ text: instruction(s, li < rt.legs.length - 1), type: s.maneuver.type, modifier: s.maneuver.modifier, distance: s.distance, duration: s.duration, name: s.name || s.ref || '' }))),
  }));
}

const DIR: Record<string, string> = {
  left: 'sola', right: 'sağa', 'slight left': 'hafif sola', 'slight right': 'hafif sağa',
  'sharp left': 'keskin sola', 'sharp right': 'keskin sağa', straight: 'düz', uturn: 'geri',
};

/** OSRM manevrasını Türkçe yönergeye çevir. */
function instruction(s: OsrmStep, viaArrive: boolean): string {
  const m = s.maneuver, road = s.name || s.ref;
  const on = road ? `${road} yönüne` : '';
  const d = m.modifier ? DIR[m.modifier] ?? '' : '';
  switch (m.type) {
    case 'depart': return road ? `${road} üzerinde yola çık` : 'Yola çık';
    case 'arrive': return viaArrive ? 'Ara durağa ulaştın' : 'Varış noktasına ulaştın';
    case 'roundabout': case 'rotary': return `Dönel kavşaktan ${m.exit ? `${m.exit}. çıkıştan` : ''} çık${road ? `, ${road}` : ''}`.replace('  ', ' ');
    case 'exit roundabout': case 'exit rotary': return `Kavşaktan çık${road ? `, ${road}` : ''}`;
    case 'merge': return `${road ? `${road} yoluna` : 'Yola'} katıl`;
    case 'on ramp': return `${d ? `${d[0]!.toUpperCase()}${d.slice(1)} ` : ''}bağlantı yoluna gir${road ? ` (${road})` : ''}`;
    case 'off ramp': return `Çıkışı kullan${road ? `, ${road}` : ''}`;
    case 'fork': return `Ayrımda ${d || 'yolu'} devam et${road ? `, ${road}` : ''}`;
    case 'end of road': return `Yolun sonunda ${d} dön${road ? `, ${road}` : ''}`;
    case 'continue': case 'new name': return m.modifier && m.modifier !== 'straight' ? `${d[0]!.toUpperCase()}${d.slice(1)} devam et${road ? `, ${road}` : ''}` : `${road ? `${road} üzerinde ` : ''}düz devam et`;
    default:
      if (m.modifier === 'straight') return `Düz devam et${road ? `, ${road}` : ''}`;
      if (m.modifier === 'uturn') return 'U dönüşü yap';
      return `${d ? `${d[0]!.toUpperCase()}${d.slice(1)} dön` : 'Dön'}${on ? `, ${on}` : ''}`.replace(/, (.+) yönüne$/, ', $1');
  }
}

export const fmtKm = (m: number) => (m >= 1000 ? `${(m / 1000).toLocaleString('tr-TR', { maximumFractionDigits: m >= 100000 ? 0 : 1 })} km` : `${Math.round(m / 10) * 10} m`);
export const fmtDur = (s: number) => {
  const h = Math.floor(s / 3600), m = Math.round((s % 3600) / 60);
  return h ? `${h} sa ${m ? `${m} dk` : ''}`.trim() : `${Math.max(1, m)} dk`;
};
