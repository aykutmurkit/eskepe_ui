import type { CSSProperties, ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { useLoader } from '@/lib/loader';
import type { VectorLogo } from '@/lib/traceLogo';

/**
 * Marka yükleyicisi — logo dosyası CSS maskesi olarak kullanılır: logonun dolu (siyah) kısımları
 * `currentColor` ile boyanır, şeffaf kısımları görünmez. Yeni bir tek renkli, şeffaf arka planlı
 * SVG/PNG'yi `public/` altına koyup `src` vermek yeterli. Koyu temada beyaz, açık temada antrasit.
 *
 * `variant` verilmezse global varsayılan (LoaderProvider) kullanılır.
 * Vektör varyantlar (draw, trace, split, spin) logonun yollarını kullanır: "e" işaretinin yolları
 * hazır; başka bir logo için `vector` verilir (logoToMask PNG/SVG'yi tarayıcıda SVG'ye çevirir).
 * Vektör yoksa fill'e düşer.
 */
export type LoaderVariant =
  | 'shimmer' | 'fill' | 'pulse' | 'wave' | 'scan' | 'ripple' | 'orbit'
  | 'draw' | 'trace' | 'split' | 'spin';

export const LOADER_VARIANTS: { id: LoaderVariant; title: string; desc: string; vector?: boolean }[] = [
  { id: 'shimmer', title: 'Parlama', desc: 'Soluk logonun üstünden ışık bandı geçer' },
  { id: 'fill', title: 'Dolma', desc: 'Logo alttan yukarı dolar ve söner' },
  { id: 'pulse', title: 'Nabız', desc: 'Logo nefes alır gibi büyüyüp küçülür' },
  { id: 'wave', title: 'Dalga', desc: 'Logo dalgalı bir sıvıyla dolar' },
  { id: 'scan', title: 'Tarama', desc: 'Yukarıdan aşağı tarama ışığı iner' },
  { id: 'ripple', title: 'Halka', desc: 'Logonun çevresinden halkalar yayılır' },
  { id: 'orbit', title: 'Yörünge', desc: 'Logonun çevresinde bir nokta döner' },
  { id: 'draw', title: 'Çizim', desc: 'Harf önce çizilir, sonra dolar', vector: true },
  { id: 'trace', title: 'İz', desc: 'Kenar boyunca ışık izi dolaşır', vector: true },
  { id: 'split', title: 'Ayrılma', desc: 'İki yay açılıp kapanır', vector: true },
  { id: 'spin', title: 'Dönme', desc: 'İki yay zıt yönlerde döner', vector: true },
];

export const BRAND = {
  /** "e" işareti — beyaz daire olmadan, yalnızca harf (maske için). */
  mark: '/brand/eskepe-mask.svg',
  /** "eskepe" yazı logosu (şeffaf PNG). */
  wordmark: '/brand/eskepe-logo.png',
  wordmarkRatio: 1239 / 415,
};

/* "e" işaretinin vektör yolları. İki yay da logonun merkezi (32,32) etrafında döner. */
export const MARK_VECTOR: VectorLogo = {
  viewBox: '14 14 36 36', w: 36, h: 36,
  pieces: [
    { d: 'M 14 32 A 18 18 0 0 1 50 32 L 14 32 Z M 21.96 26.6 A 11.4 11.4 0 0 1 42.04 26.6 Z', cx: 32, cy: 32 },
    { d: 'M 47.59 41.0 A 18 18 0 0 1 16.41 41.0 L 22.13 37.7 A 11.4 11.4 0 0 0 41.87 37.7 Z', cx: 32, cy: 32 },
  ],
};

export function BrandLoader({
  variant: v, size = 48, src = BRAND.mark, ratio, vector, label = 'Yükleniyor', className,
}: {
  variant?: LoaderVariant; size?: number;
  /** Logonun SVG yolları (vektör varyantlar için). "e" işaretinde gerekmez. */
  vector?: VectorLogo;
  /** Tek renkli, şeffaf arka planlı logo (SVG ya da PNG). */
  src?: string;
  /** Genişlik / yükseklik oranı; yazı logosu için otomatik. Varsayılan 1. */
  ratio?: number;
  label?: string; className?: string;
}) {
  const global = useLoader().variant;
  let variant = v ?? global;
  const vec = vector ?? (src === BRAND.mark ? MARK_VECTOR : undefined);
  if (!vec && LOADER_VARIANTS.find((x) => x.id === variant)?.vector) variant = 'fill';
  const w = size * (ratio ?? (vector ? vector.w / vector.h : src === BRAND.wordmark ? BRAND.wordmarkRatio : 1));
  const box: CSSProperties = { width: w, height: size };
  const wrap = (children: ReactNode) => (
    <span role="status" aria-label={label} className={cn('esk-loader relative inline-block shrink-0 text-label', className)} style={box}>{children}</span>
  );

  /* Vektör varyantlar: logonun SVG yolları, parça (harf) başına */
  if (vec && (variant === 'draw' || variant === 'trace' || variant === 'split' || variant === 'spin')) {
    const u = vec.h / 36; // "e" işaretinin ölçeğine göre birim
    const stroke = variant === 'draw' || variant === 'trace';
    return wrap(
      <svg viewBox={vec.viewBox} width={w} height={size} className="overflow-visible" style={{ ['--u' as string]: `${u}px` }}>
        {variant === 'trace' && vec.pieces.map((p, i) => (
          <path key={`b${i}`} d={p.d} fillRule="evenodd" fill="currentColor" className="esk-base" opacity={0.18} />
        ))}
        <g className={`esk-${variant}`}>
          {vec.pieces.map((p, i) => (
            <path key={i} d={p.d} fillRule="evenodd" pathLength={100}
              fill={variant === 'trace' ? 'none' : 'currentColor'}
              stroke={stroke ? 'currentColor' : undefined} strokeWidth={(variant === 'trace' ? 1.6 : 0.9) * u}
              strokeLinecap="round" strokeLinejoin="round"
              className={cn(i % 2 ? 'esk-b' : 'esk-a', variant === 'trace' ? 'esk-fx' : 'esk-base')}
              style={{ transformOrigin: `${p.cx}px ${p.cy}px` }} />
          ))}
        </g>
      </svg>,
    );
  }

  /* Maske varyantlar: her logoyla çalışır */
  const maskStyle: CSSProperties = {
    maskImage: `url("${src}")`, WebkitMaskImage: `url("${src}")`,
    maskSize: 'contain', WebkitMaskSize: 'contain',
    maskRepeat: 'no-repeat', WebkitMaskRepeat: 'no-repeat',
    maskPosition: 'center', WebkitMaskPosition: 'center',
  };
  const solid = variant === 'pulse' || variant === 'ripple' || variant === 'orbit';
  const masked = (
    <span className={cn('absolute inset-0 overflow-hidden', variant === 'pulse' && 'esk-pulse esk-base')} style={maskStyle}>
      <span className={cn('esk-base absolute inset-0 bg-current', !solid && 'opacity-20')} />
      {variant === 'shimmer' && <span className="esk-fx esk-shimmer absolute inset-y-0 left-0 w-3/5" style={{ background: 'linear-gradient(90deg, transparent, currentColor, transparent)' }} />}
      {variant === 'fill' && <span className="esk-fx esk-fill absolute inset-0 bg-current" />}
      {variant === 'scan' && <span className="esk-fx esk-scan absolute inset-x-0 top-0 h-2/5" style={{ background: 'linear-gradient(180deg, transparent, currentColor 70%, transparent)' }} />}
      {variant === 'wave' && (
        <span className="esk-fx esk-wave absolute inset-0">
          <svg viewBox="0 0 200 100" preserveAspectRatio="none" className="absolute top-0 left-0 h-full w-[200%]">
            <path fill="currentColor" d="M0 8 Q 25 0 50 8 T 100 8 T 150 8 T 200 8 V 100 H 0 Z" />
          </svg>
        </span>
      )}
    </span>
  );

  if (variant === 'ripple') {
    return wrap(<>
      <span className="esk-fx esk-ripple absolute -inset-[15%] rounded-full border-2 border-current" />
      <span className="esk-fx esk-ripple absolute -inset-[15%] rounded-full border-2 border-current" />
      {masked}
    </>);
  }
  if (variant === 'orbit') {
    const dot = Math.max(3, size / 9);
    return wrap(<>
      <span className="esk-fx esk-orbit absolute -inset-[22%]">
        <span className="absolute top-0 left-1/2 -translate-x-1/2 rounded-full bg-current" style={{ width: dot, height: dot }} />
      </span>
      {masked}
    </>);
  }
  return wrap(masked);
}

/** Tam ekran yükleme katmanı: arkadaki sayfa bulanıklaşır, ortada marka yükleyicisi. */
export function BrandLoaderOverlay({ open, variant, label, src, ratio, vector, size = 64 }: {
  open: boolean; variant?: LoaderVariant; label?: string; src?: string; ratio?: number; vector?: VectorLogo; size?: number;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[95] grid animate-fade-in place-items-center bg-bg-grouped/55 backdrop-blur-md" aria-live="polite">
      <div className="flex flex-col items-center gap-4">
        <BrandLoader variant={variant} size={size} src={src} ratio={ratio} vector={vector} label={label} />
        {label && <p className="text-subheadline font-medium text-label-secondary">{label}</p>}
      </div>
    </div>
  );
}

/**
 * Yüklenme alanı: içerik yüklenirken soluklaşıp bulanıklaşır, ortasında marka yükleyicisi döner.
 * İçerik yokken yer tutması için minHeight verilebilir. Kart ve tablo bunu kullanır.
 */
export function LoadingArea({ loading, label, variant, size = 40, minHeight, className, children }: {
  loading: boolean; label?: string; variant?: LoaderVariant; size?: number; minHeight?: number; className?: string; children?: ReactNode;
}) {
  return (
    <div className={cn('relative', className)} style={{ minHeight: loading ? minHeight : undefined }} aria-busy={loading}>
      <div className={cn('transition-[opacity,filter] duration-300', loading && 'pointer-events-none opacity-35 blur-[2px] select-none')}>{children}</div>
      {loading && (
        <div className="absolute inset-0 z-10 flex animate-fade-in flex-col items-center justify-center gap-3">
          <BrandLoader variant={variant} size={size} label={label} />
          {label && <span className="text-footnote font-medium text-label-secondary">{label}</span>}
        </div>
      )}
    </div>
  );
}
