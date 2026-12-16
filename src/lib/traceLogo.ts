/**
 * Siyah-beyaz bir logoyu (alfa maskesi) SVG yollarına çevirir — tarayıcıda, kütüphanesiz.
 * 1. Dolu pikselleri sınırlayan kenarlar yönlü olarak toplanır ve kapalı halkalara bağlanır
 *    (dış hatlar saat yönünde, delikler ters yönde).
 * 2. Merdiven görüntüsü kenar orta noktalarıyla yumuşatılır, Douglas–Peucker ile sadeleştirilir.
 * 3. Delikler içinde bulundukları dış hatla birleştirilir: her parça bir harf/şekil olur.
 * Parçalar soldan sağa sıralanır; animasyonlar (çizim, iz, ayrılma, dönme) parça başına çalışır.
 */
export type VectorPiece = { d: string; cx: number; cy: number };
export type VectorLogo = { viewBox: string; w: number; h: number; pieces: VectorPiece[] };

type Pt = [number, number];

export function traceAlpha(alpha: Uint8ClampedArray, W: number, H: number, threshold = 128): VectorLogo {
  const on = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H && alpha[y * W + x]! >= threshold;
  const VW = W + 1;
  const out = new Map<number, number[]>();
  const add = (x0: number, y0: number, x1: number, y1: number) => {
    const k = y0 * VW + x0, e = y1 * VW + x1;
    const l = out.get(k);
    if (l) l.push(e); else out.set(k, [e]);
  };
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (!on(x, y)) continue;
      if (!on(x, y - 1)) add(x, y, x + 1, y);
      if (!on(x + 1, y)) add(x + 1, y, x + 1, y + 1);
      if (!on(x, y + 1)) add(x + 1, y + 1, x, y + 1);
      if (!on(x - 1, y)) add(x, y + 1, x, y);
    }
  }

  // Kenarları kapalı halkalara bağla
  const loops: Pt[][] = [];
  for (const start of [...out.keys()]) {
    while (out.has(start)) {
      const ring: Pt[] = [];
      let cur = start;
      for (let guard = 0; guard < 1e6; guard++) {
        ring.push([cur % VW, Math.floor(cur / VW)]);
        const l = out.get(cur);
        if (!l) break;
        const n = l.pop()!;
        if (!l.length) out.delete(cur);
        cur = n;
        if (cur === start) break;
      }
      if (ring.length >= 4) loops.push(ring);
    }
  }

  // Yumuşat + sadeleştir, alanı hesapla
  const rings = loops.map((r) => {
    const mid: Pt[] = r.map((p, i) => { const q = r[(i + 1) % r.length]!; return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; });
    const pts = simplifyClosed(mid, Math.max(0.6, H / 300));
    return { pts, area: signedArea(pts) };
  }).filter((r) => r.pts.length >= 3 && Math.abs(r.area) > Math.max(4, (W * H) / 40000));

  // Delikleri dış hatlara bağla
  const outers = rings.filter((r) => r.area > 0).map((r) => ({ ...r, holes: [] as Pt[][] }));
  for (const h of rings.filter((r) => r.area < 0)) {
    const host = outers.filter((o) => inside(h.pts[0]!, o.pts)).sort((a, b) => a.area - b.area)[0];
    if (host) host.holes.push(h.pts);
  }

  const pieces = outers.map((o) => {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const [x, y] of o.pts) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    return { d: [o.pts, ...o.holes].map(toPath).join(' '), cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 };
  }).sort((a, b) => a.cx - b.cx);

  return { viewBox: `0 0 ${W} ${H}`, w: W, h: H, pieces };
}

const r1 = (n: number) => Math.round(n * 10) / 10;
const toPath = (pts: Pt[]) => `M${pts.map(([x, y]) => `${r1(x)} ${r1(y)}`).join('L')}Z`;

function signedArea(p: Pt[]) {
  let s = 0;
  for (let i = 0; i < p.length; i++) { const a = p[i]!, b = p[(i + 1) % p.length]!; s += a[0] * b[1] - b[0] * a[1]; }
  return s / 2;
}

function inside([x, y]: Pt, poly: Pt[]) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i]!, [xj, yj] = poly[j]!;
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}

function simplifyClosed(p: Pt[], eps: number): Pt[] {
  if (p.length < 8) return p;
  // En uzak iki noktadan böl, iki yarıyı ayrı sadeleştir
  let far = 0, best = -1;
  for (let i = 1; i < p.length; i++) { const d = (p[i]![0] - p[0]![0]) ** 2 + (p[i]![1] - p[0]![1]) ** 2; if (d > best) { best = d; far = i; } }
  const a = rdp(p.slice(0, far + 1), eps), b = rdp([...p.slice(far), p[0]!], eps);
  return [...a.slice(0, -1), ...b.slice(0, -1)];
}

function rdp(p: Pt[], eps: number): Pt[] {
  if (p.length < 3) return p;
  const [ax, ay] = p[0]!, [bx, by] = p[p.length - 1]!;
  const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy) || 1;
  let idx = 0, max = 0;
  for (let i = 1; i < p.length - 1; i++) {
    const d = Math.abs(dy * p[i]![0] - dx * p[i]![1] + bx * ay - by * ax) / len;
    if (d > max) { max = d; idx = i; }
  }
  if (max <= eps) return [p[0]!, p[p.length - 1]!];
  return [...rdp(p.slice(0, idx + 1), eps).slice(0, -1), ...rdp(p.slice(idx), eps)];
}
