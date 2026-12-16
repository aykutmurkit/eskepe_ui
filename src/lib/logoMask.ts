/**
 * Seçilen logoyu yükleyici maskesine çevirir (yalnızca tarayıcıda, hiçbir yere gönderilmez).
 * - auto:   tek tonlu ve şeffaf zeminliyse olduğu gibi kullanır; değilse açık renkleri şeffaf yapar
 *           (koyu zeminli logoda tersini). Beyaz kare/daire arka planlı logolar böylece çalışır.
 * - keep:   alfa kanalını olduğu gibi kullanır.
 * - invert: açık renkleri dolu, koyu renkleri şeffaf yapar.
 * Boş kenarlar kırpılır. Sonuç: PNG veri adresi, en/boy oranı ve SVG'ye çevrilmiş hali
 * (vektör animasyonlar — çizim, iz, ayrılma, dönme — bunu kullanır).
 */
import { traceAlpha, type VectorLogo } from './traceLogo';

export type MaskMode = 'auto' | 'keep' | 'invert';
export type LogoMask = { url: string; ratio: number; vector: VectorLogo };

export async function logoToMask(file: Blob, mode: MaskMode = 'auto'): Promise<LogoMask> {
  const src = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => {
      const i = new Image();
      i.onload = () => res(i); i.onerror = () => rej(new Error('Görsel okunamadı'));
      i.src = src;
    });
    const nw = img.naturalWidth || 256, nh = img.naturalHeight || 256;
    const H = 256, W = Math.max(1, Math.round((nw / nh) * H));
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const ctx = c.getContext('2d', { willReadFrequently: true })!;
    ctx.drawImage(img, 0, 0, W, H);
    const data = ctx.getImageData(0, 0, W, H);
    const px = data.data;

    let clear = 0, opaque = 0, lumSum = 0, light = 0, dark = 0;
    for (let i = 0; i < px.length; i += 4) {
      if (px[i + 3]! < 20) { clear++; continue; }
      opaque++;
      const l = (0.299 * px[i]! + 0.587 * px[i + 1]! + 0.114 * px[i + 2]!) / 255;
      lumSum += l;
      if (l > 0.8) light++; else if (l < 0.4) dark++;
    }
    const total = px.length / 4;
    const hasAlpha = clear / total > 0.08;
    const darkBg = opaque > 0 && lumSum / opaque < 0.5;
    // Şeffaf alan olsa da dolu kısımda hem açık hem koyu varsa (ör. beyaz daire içinde koyu harf), açık kısım arka plandır.
    const twoTone = opaque > 0 && light / opaque > 0.15 && dark / opaque > 0.02;
    const effective: MaskMode = mode !== 'auto' ? mode
      : hasAlpha ? (twoTone ? 'auto' : 'keep')
      : darkBg ? 'invert' : 'auto';

    if (effective !== 'keep') {
      for (let i = 0; i < px.length; i += 4) {
        const lum = (0.299 * px[i]! + 0.587 * px[i + 1]! + 0.114 * px[i + 2]!) / 255;
        const ink = effective === 'invert' ? lum : 1 - lum;
        // Kenarları yumuşak bırakıp kontrastı artır
        const a = Math.min(1, Math.max(0, (ink - 0.15) / 0.7));
        px[i + 3] = Math.round(a * px[i + 3]!);
      }
    }
    // Siyaha boya ve dolu alanın sınırlarını bul (boş kenarlar kırpılır)
    let x0 = W, y0 = H, x1 = -1, y1 = -1;
    for (let i = 0; i < px.length; i += 4) {
      px[i] = px[i + 1] = px[i + 2] = 0;
      if (px[i + 3]! > 24) {
        const p = i / 4, x = p % W, y = (p - x) / W;
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      }
    }
    ctx.putImageData(data, 0, 0);
    if (x1 < 0) { x0 = 0; y0 = 0; x1 = W - 1; y1 = H - 1; }
    const cw = x1 - x0 + 1, ch = y1 - y0 + 1;
    const out = document.createElement('canvas');
    out.width = cw; out.height = ch;
    const octx = out.getContext('2d', { willReadFrequently: true })!;
    octx.drawImage(c, x0, y0, cw, ch, 0, 0, cw, ch);
    const rgba = octx.getImageData(0, 0, cw, ch).data;
    const alpha = new Uint8ClampedArray(cw * ch);
    for (let i = 0; i < alpha.length; i++) alpha[i] = rgba[i * 4 + 3]!;
    return { url: out.toDataURL('image/png'), ratio: cw / ch, vector: traceAlpha(alpha, cw, ch) };
  } finally {
    URL.revokeObjectURL(src);
  }
}
