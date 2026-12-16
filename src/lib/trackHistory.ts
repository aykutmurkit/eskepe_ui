/**
 * Geçmiş izleme için örnek (mock) GPS izi.
 *
 * Her gün iki standart sefer: sabah Kartal Depo → Ataşehir (teslimat) → Bayrampaşa, öğleden sonra dönüş.
 * Yol geometrisi OSRM'den alınır (yoksa kaba bir yedek çizgi kullanılır); hız, duraklar,
 * trafik ve olaylar bu geometri üzerinde, seçilen araç ve güne göre deterministik üretilir.
 * Gerçek sistemde bu dosyanın yerini araç takip API'sinden gelen kayıtlar alır.
 */
import { getRoutes, type LngLat } from './routing';

/** 5 saniyede bir alınan konum kaydı. */
export type TrackSample = { t: number; lng: number; lat: number; speed: number; heading: number; ign: boolean; stop?: number };
export type TrackEventKind = 'ignition-on' | 'start' | 'speeding' | 'traffic' | 'stop' | 'arrive' | 'ignition-off';
export type TrackEvent = { t: number; kind: TrackEventKind; title: string; detail: string; at: LngLat; until?: number };
export type TrackStop = { name: string; at: LngLat; from: number; to: number };
export type Track = {
  samples: TrackSample[]; coords: LngLat[]; events: TrackEvent[]; stops: TrackStop[];
  start: number; end: number; distance: number; driveMs: number; stopMs: number; maxSpeed: number; avgSpeed: number;
  /** Bu güzergâhta uyarı verilen hız sınırı (km/sa). */
  limit: number;
  /** Kayıt olan aralıklar (seferler). Aradaki boşluklar zaman ekseninde daraltılır. */
  segs: { from: number; to: number }[];
  /** Aralık birden fazla güne yayılıyor mu (etiketlerde tarih gösterilir). */
  multiDay: boolean;
};

/** Seferin durakları: başlangıç, ara teslimat, varış. */
export const STOPS: { name: string; at: LngLat; dwellMin?: number }[] = [
  // (gidiş sırası; dönüş seferi bunu tersten izler)
  { name: 'Kartal Depo', at: [29.1878, 40.8885] },
  { name: 'Ataşehir · Teslimat', at: [29.1110, 40.9925], dwellMin: 11 },
  { name: 'Bayrampaşa · Teslimat', at: [28.9010, 41.0440] },
];

export const TRIP = STOPS;

/** OSRM'e ulaşılamazsa: karada kalan kaba bir güzergâh (D-100 → 15 Temmuz Köprüsü → Bayrampaşa). */
const FALLBACK: LngLat[] = [
  [29.1878, 40.8885], [29.1640, 40.9050], [29.1300, 40.9250], [29.1000, 40.9550], [29.0950, 40.9800], [29.1110, 40.9925],
  [29.0700, 41.0100], [29.0400, 41.0270], [29.0340, 41.0450], [29.0090, 41.0560], [28.9930, 41.0670], [28.9600, 41.0650],
  [28.9300, 41.0500], [28.9010, 41.0440],
];

const STEP = 5; // sn
const LIMIT = 82;

let geomCache: Promise<{ coords: LngLat[]; legEnds: number[] }> | null = null;

/** Yol geometrisini bir kez getirir ve saklar. */
function loadGeometry(): Promise<{ coords: LngLat[]; legEnds: number[] }> {
  geomCache ??= getRoutes(STOPS.map((s) => s.at), 'car')
    .then((r) => {
      const best = r[0];
      if (!best || best.coords.length < 2) throw new Error('rota yok');
      // Bacak sonlarını mesafeye göre bul.
      let acc = 0; const legEnds = best.legs.map((l) => (acc += l.distance));
      return { coords: best.coords, legEnds };
    })
    .catch(() => {
      const d = cumDist(FALLBACK);
      const idx = FALLBACK.findIndex((c) => c === FALLBACK[5]);
      return { coords: FALLBACK, legEnds: [d[idx]!, d[d.length - 1]!] };
    });
  return geomCache;
}

/* ───────── Yardımcılar ───────── */

const R = 6371008.8, rad = Math.PI / 180;
export function haversine(a: LngLat, b: LngLat) {
  const dLat = (b[1] - a[1]) * rad, dLng = (b[0] - a[0]) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[1] * rad) * Math.cos(b[1] * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
function bearing(a: LngLat, b: LngLat) {
  const y = Math.sin((b[0] - a[0]) * rad) * Math.cos(b[1] * rad);
  const x = Math.cos(a[1] * rad) * Math.sin(b[1] * rad) - Math.sin(a[1] * rad) * Math.cos(b[1] * rad) * Math.cos((b[0] - a[0]) * rad);
  return (Math.atan2(y, x) / rad + 360) % 360;
}
function cumDist(c: LngLat[]) {
  const d = [0];
  for (let i = 1; i < c.length; i++) d.push(d[i - 1]! + haversine(c[i - 1]!, c[i]!));
  return d;
}
function mulberry(seed: number) {
  return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const hash = (s: string) => [...s].reduce((h, ch) => (Math.imul(h, 31) + ch.charCodeAt(0)) | 0, 7);

/** Çizgi üzerinde s metredeki nokta ve yön. */
function pointAt(c: LngLat[], d: number[], s: number, hint = 0): { at: LngLat; heading: number; i: number } {
  let i = Math.max(1, hint);
  while (i < d.length - 1 && d[i]! < s) i++;
  const a = c[i - 1]!, b = c[i]!, seg = d[i]! - d[i - 1]! || 1, f = Math.min(1, Math.max(0, (s - d[i - 1]!) / seg));
  return { at: [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f], heading: bearing(a, b), i };
}

/** Konuma göre hedef hız: şehir içi, otoyol, köprü trafiği. */
function targetSpeed(at: LngLat, s: number, total: number, legEnds: number[], rnd: () => number) {
  // Duraklara yaklaşırken ve çıkarken yavaş
  const near = Math.min(s, ...legEnds.map((e) => Math.abs(e - s)), total - s);
  if (near < 400) return 18 + rnd() * 8;
  if (near < 1200) return 32 + rnd() * 10;
  // 15 Temmuz Şehitler Köprüsü ve bağlantıları: sabah trafiği
  if (at[0] > 28.995 && at[0] < 29.045 && at[1] > 41.035 && at[1] < 41.075) return 10 + rnd() * 16;
  // D-100 / TEM: otoyol
  return 60 + rnd() * 18;
}

/** Bir seferi üretir: sabah gidiş (Kartal → Bayrampaşa) ya da öğleden sonra dönüş. */
async function buildTrip(vehicle: string, dayOffset: number, back: boolean): Promise<Track> {
  const geo = await loadGeometry();
  const coords = back ? [...geo.coords].reverse() : geo.coords;
  const d = cumDist(coords), total = d[d.length - 1]!;
  const legEnds = back ? [...geo.legEnds.slice(0, -1).reverse().map((e) => total - e), total] : geo.legEnds;
  const TRIP = back ? [...STOPS].reverse() : STOPS;
  const rnd = mulberry(hash(`${vehicle}|${dayOffset}${back ? '|b' : ''}`));

  // Başlangıç: gidiş 08:20–08:50, dönüş 15:00–15:40
  const day = new Date(); day.setHours(back ? 15 : 8, (back ? 0 : 20) + Math.floor(rnd() * (back ? 40 : 30)), 0, 0); day.setDate(day.getDate() - dayOffset);
  let t = day.getTime();

  const samples: TrackSample[] = [];
  const events: TrackEvent[] = [];
  const stops: TrackStop[] = [];
  const push = (at: LngLat, speed: number, heading: number, ign: boolean, stop?: number) => samples.push({ t, lng: at[0], lat: at[1], speed: Math.round(speed), heading, ign, stop });

  // Kalkıştan önce depoda 3 dk rölanti (kontak açık)
  const first = pointAt(coords, d, 0);
  events.push({ t, kind: 'ignition-on', title: 'Kontak açıldı', detail: TRIP[0]!.name, at: first.at });
  for (let k = 0; k < 36; k++) { push(first.at, 0, first.heading, true, 0); t += STEP * 1000; }
  events.push({ t, kind: 'start', title: 'Harekete geçti', detail: TRIP[0]!.name, at: first.at });

  let s = 0, v = 0, hint = 1, leg = 0;
  // Otoyolda bir kez kısa süreli hız aşımı
  const spikeAt = legEnds[0]! * 0.45 + rnd() * legEnds[0]! * 0.2;
  let spiked = false;
  let target = 0, retarget = 0;
  while (s < total) {
    const p = pointAt(coords, d, s, hint); hint = p.i;
    if (--retarget <= 0) { target = targetSpeed(p.at, s, total, legEnds, rnd); retarget = 4 + Math.floor(rnd() * 6); }
    if (!spiked && s > spikeAt) { target = 94 + rnd() * 6; retarget = 7; spiked = true; }
    // Kırmızı ışık / sıkışma: şehir içinde ara sıra kısa duruş
    if (target < 40 && rnd() < 0.012) { target = 0; retarget = 6 + Math.floor(rnd() * 8); }
    // Hızlanma sınırı: 5 sn'de en çok +14 / −22 km/sa
    v += Math.max(-22, Math.min(14, target - v));
    v = Math.max(0, v);
    push(p.at, v, p.heading, true);
    s += (v / 3.6) * STEP;
    t += STEP * 1000;

    // Ara durak
    if (leg < legEnds.length - 1 && s >= legEnds[leg]!) {
      const st = TRIP[leg + 1]!, at = pointAt(coords, d, legEnds[leg]!).at;
      const from = t, dwell = (st.dwellMin ?? 8) * 60 + Math.floor(rnd() * 180);
      for (let k = 0; k < dwell / STEP; k++) { push(at, 0, p.heading, k < 12 || k > dwell / STEP - 12, leg + 1); t += STEP * 1000; }
      stops.push({ name: st.name, at, from, to: t });
      events.push({ t: from, kind: 'stop', title: 'Durak', detail: `${st.name} · ${Math.round(dwell / 60)} dk`, at, until: t });
      s = legEnds[leg]! + 1; v = 0; leg++;
    }
  }
  const last = coords[coords.length - 1]!;
  events.push({ t, kind: 'arrive', title: 'Varış', detail: TRIP[TRIP.length - 1]!.name, at: last });
  for (let k = 0; k < 18; k++) { push(last, 0, samples[samples.length - 1]!.heading, true, TRIP.length - 1); t += STEP * 1000; }
  events.push({ t, kind: 'ignition-off', title: 'Kontak kapandı', detail: TRIP[TRIP.length - 1]!.name, at: last });
  push(last, 0, samples[samples.length - 1]!.heading, false, TRIP.length - 1);
  stops.unshift({ name: TRIP[0]!.name, at: first.at, from: samples[0]!.t, to: samples[35]!.t });
  stops.push({ name: TRIP[TRIP.length - 1]!.name, at: last, from: events.find((e) => e.kind === 'arrive')!.t, to: t });

  // Olaylar: hız aşımı ve yavaş trafik aralıkları
  let i = 0;
  while (i < samples.length) {
    if (samples[i]!.speed > LIMIT) {
      let j = i, max = 0; while (j < samples.length && samples[j]!.speed > LIMIT) { max = Math.max(max, samples[j]!.speed); j++; }
      events.push({ t: samples[i]!.t, kind: 'speeding', title: 'Hız aşımı', detail: `${max} km/sa · sınır ${LIMIT}`, at: [samples[i]!.lng, samples[i]!.lat], until: samples[j - 1]!.t });
      i = j; continue;
    }
    if (samples[i]!.stop == null && samples[i]!.speed < 26) {
      let j = i; while (j < samples.length && samples[j]!.stop == null && samples[j]!.speed < 30) j++;
      if ((j - i) * STEP >= 240) {
        const avg = Math.round(samples.slice(i, j).reduce((a, x) => a + x.speed, 0) / (j - i));
        events.push({ t: samples[i]!.t, kind: 'traffic', title: 'Yoğun trafik', detail: `${Math.round(((j - i) * STEP) / 60)} dk · ort. ${avg} km/sa`, at: [samples[i]!.lng, samples[i]!.lat], until: samples[j - 1]!.t });
      }
      i = j; continue;
    }
    i++;
  }
  events.sort((a, b) => a.t - b.t);

  const moving = samples.filter((x) => x.stop == null);
  const driveMs = moving.length * STEP * 1000;
  return {
    samples, coords, events, stops, limit: LIMIT,
    start: samples[0]!.t, end: t, distance: total, driveMs, stopMs: t - samples[0]!.t - driveMs,
    maxSpeed: Math.max(...samples.map((x) => x.speed)),
    avgSpeed: Math.round(total / 1000 / (driveMs / 3600000)),
    segs: [{ from: samples[0]!.t, to: t }], multiDay: false,
  };
}

const DAY = 864e5;
const tripCache = new Map<string, Promise<Track>>();
const trip = (v: string, off: number, back: boolean) => {
  const k = `${v}|${off}|${back}`;
  if (!tripCache.has(k)) tripCache.set(k, buildTrip(v, off, back));
  return tripCache.get(k)!;
};

/**
 * [from, to] aralığındaki kayıtlar: o günlerin seferleri aralığa (ve şimdiye) göre kırpılıp tek izde birleşir.
 * Aralıkta hiç kayıt yoksa null.
 */
export async function loadRange(vehicle: string, from: number, to: number): Promise<Track | null> {
  const now = Date.now();
  to = Math.min(to, now);
  if (to <= from) return null;
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const first = Math.max(0, Math.ceil((today.getTime() - from) / DAY)), last = Math.max(0, Math.ceil((today.getTime() - to) / DAY));
  const parts: Track[] = [];
  for (let off = Math.min(first, 60); off >= last; off--) for (const back of [false, true]) {
    const tr = await trip(vehicle, off, back);
    if (tr.end < from || tr.start > to) continue;
    parts.push(tr.start >= from && tr.end <= to ? tr : clip(tr, from, to));
  }
  const ok = parts.filter((p) => p.samples.length > 1);
  if (!ok.length) return null;
  if (ok.length === 1) return ok[0]!;
  const samples = ok.flatMap((p) => p.samples);
  const driveMs = ok.reduce((a, p) => a + p.driveMs, 0), distance = ok.reduce((a, p) => a + p.distance, 0);
  const start = samples[0]!.t, end = samples[samples.length - 1]!.t;
  return {
    samples, coords: ok.flatMap((p) => p.coords), events: ok.flatMap((p) => p.events), stops: ok.flatMap((p) => p.stops), limit: LIMIT,
    start, end, distance, driveMs, stopMs: ok.reduce((a, p) => a + p.stopMs, 0),
    maxSpeed: Math.max(...ok.map((p) => p.maxSpeed)), avgSpeed: driveMs ? Math.round(distance / 1000 / (driveMs / 3600000)) : 0,
    segs: ok.flatMap((p) => p.segs), multiDay: new Date(start).toDateString() !== new Date(end).toDateString(),
  };
}

/** Seferi [from, to] aralığına kırpar; mesafe ve süreler kırpılan kısma göre yeniden hesaplanır. */
function clip(tr: Track, from: number, to: number): Track {
  const samples = tr.samples.filter((x) => x.t >= from && x.t <= to);
  if (samples.length < 2) return { ...tr, samples };
  const start = samples[0]!.t, end = samples[samples.length - 1]!.t;
  let distance = 0;
  for (let i = 1; i < samples.length; i++) distance += haversine([samples[i - 1]!.lng, samples[i - 1]!.lat], [samples[i]!.lng, samples[i]!.lat]);
  const moving = samples.filter((x) => x.stop == null);
  const driveMs = moving.length * STEP * 1000;
  const coords: LngLat[] = [];
  for (const x of samples) { const p = coords[coords.length - 1]; if (!p || p[0] !== x.lng || p[1] !== x.lat) coords.push([x.lng, x.lat]); }
  return {
    ...tr, samples, coords, distance, driveMs, stopMs: end - start - driveMs, start, end,
    events: tr.events.filter((e) => e.t >= start && e.t <= end),
    stops: tr.stops.filter((x) => x.to >= start && x.from <= end).map((x) => ({ ...x, from: Math.max(x.from, start), to: Math.min(x.to, end) })),
    maxSpeed: Math.max(...samples.map((x) => x.speed)), avgSpeed: driveMs ? Math.round(distance / 1000 / (driveMs / 3600000)) : 0,
    segs: [{ from: start, to: end }],
  };
}

/** Bir günün tüm kayıtları (gidiş + dönüş). */
export async function loadTrack(vehicle: string, dayOffset: number): Promise<Track | null> {
  const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - dayOffset);
  return loadRange(vehicle, d.getTime(), d.getTime() + DAY - 1);
}

/* ───────── Zaman ekseni: seferler arası boşluklar daraltılır ───────── */

/** Boşluklar eksende sabit, kısa bir pay alır (toplam kayıt süresinin %4'ü). */
function axis(tr: Track) {
  const active = tr.segs.reduce((a, s) => a + (s.to - s.from), 0) || 1;
  const gap = tr.segs.length > 1 ? active * 0.04 : 0;
  return { total: active + gap * (tr.segs.length - 1), gap };
}
/** t anının eksendeki yeri (0–1). */
export function frac(tr: Track, t: number) {
  const { total, gap } = axis(tr);
  let u = 0;
  for (const [i, s] of tr.segs.entries()) {
    if (t <= s.to) return Math.max(0, (u + Math.max(0, t - s.from)) / total);
    u += s.to - s.from + (i < tr.segs.length - 1 ? gap : 0);
    const next = tr.segs[i + 1];
    if (next && t < next.from) return (u - gap) / total; // boşlukta: bir önceki seferin sonu
  }
  return 1;
}
/** Eksendeki yer (0–1) → zaman; boşluğa düşerse sonraki seferin başı. */
export function atFrac(tr: Track, f: number) {
  const { total, gap } = axis(tr);
  let u = Math.max(0, Math.min(1, f)) * total;
  for (const [i, s] of tr.segs.entries()) {
    const len = s.to - s.from;
    if (u <= len) return s.from + u;
    u -= len;
    if (i < tr.segs.length - 1) { if (u <= gap) return tr.segs[i + 1]!.from; u -= gap; }
  }
  return tr.end;
}
/** Oynatırken boşluğa girilirse sonraki seferin başına atla. */
export function skipGap(tr: Track, t: number) {
  for (let i = 0; i < tr.segs.length - 1; i++) if (t > tr.segs[i]!.to && t < tr.segs[i + 1]!.from) return tr.segs[i + 1]!.from;
  return t;
}

/** t anındaki konum: iki kayıt arasında doğrusal ara değer. */
export function sampleAt(tr: Track, t: number): TrackSample & { idx: number } {
  const ss = tr.samples;
  if (t <= ss[0]!.t) return { ...ss[0]!, idx: 0 };
  if (t >= ss[ss.length - 1]!.t) return { ...ss[ss.length - 1]!, idx: ss.length - 1 };
  let lo = 0, hi = ss.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (ss[m]!.t <= t) lo = m; else hi = m; }
  const i = lo, a = ss[i]!, b = ss[i + 1]!;
  // Seferler arası boşlukta konum sabit kalır
  if (b.t - a.t > STEP * 1000 * 3) return { ...a, idx: i };
  const f = (t - a.t) / (b.t - a.t || 1);
  return { ...a, lng: a.lng + (b.lng - a.lng) * f, lat: a.lat + (b.lat - a.lat) * f, speed: Math.round(a.speed + (b.speed - a.speed) * f), idx: i };
}

/** İzi CSV olarak indirir. */
export function downloadCsv(tr: Track, plate: string) {
  const rows = ['zaman;enlem;boylam;hiz_kmsa;yon;kontak', ...tr.samples.map((x) =>
    `${new Date(x.t).toISOString()};${x.lat.toFixed(6)};${x.lng.toFixed(6)};${x.speed};${Math.round(x.heading)};${x.ign ? 1 : 0}`)];
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8' }));
  a.download = `iz-${plate.replace(/\s+/g, '')}-${new Date(tr.start).toISOString().slice(0, 10)}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
