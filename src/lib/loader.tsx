import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { BrandLoaderOverlay, type LoaderVariant } from '@/components/ui/BrandLoader';

/**
 * Global yükleyici yönetimi:
 * - variant: tüm yükleyicilerin varsayılan animasyonu (kart, tablo, sayfa geçişi, tam ekran).
 *   Bileşene `variant` verilirse o kullanılır. localStorage'da saklanır.
 * - delay: demo verisi için yapay gecikme (ms). 0 = kapalı. useMockLoad bunu kullanır.
 * - show/hide/track: tam ekran katmanı. Üst üste çağrılar sayılır; hepsi bitince kapanır.
 */
type Ctx = {
  variant: LoaderVariant; setVariant: (v: LoaderVariant) => void;
  delay: number; setDelay: (ms: number) => void;
  show: (label?: string) => () => void;
  track: <T>(work: Promise<T> | (() => Promise<T>), label?: string) => Promise<T>;
};

const LoaderCtx = createContext<Ctx | null>(null);
const KEY_V = 'esk.loader';
const KEY_D = 'esk.loaderDelay';

export function LoaderProvider({ children }: { children: ReactNode }) {
  const [variant, setV] = useState<LoaderVariant>(() => (localStorage.getItem(KEY_V) as LoaderVariant) || 'shimmer');
  const [delay, setD] = useState(() => Number(localStorage.getItem(KEY_D) ?? 900));
  const [jobs, setJobs] = useState<{ id: number; label?: string }[]>([]);
  const seq = useRef(0);

  const show = useCallback((label?: string) => {
    const id = ++seq.current;
    setJobs((j) => [...j, { id, label }]);
    return () => setJobs((j) => j.filter((x) => x.id !== id));
  }, []);
  const track = useCallback(async <T,>(work: Promise<T> | (() => Promise<T>), label?: string) => {
    const done = show(label);
    try { return await (typeof work === 'function' ? work() : work); } finally { done(); }
  }, [show]);

  const value = useMemo<Ctx>(() => ({
    variant, delay, show, track,
    setVariant: (v) => { setV(v); localStorage.setItem(KEY_V, v); },
    setDelay: (ms) => { setD(ms); localStorage.setItem(KEY_D, String(ms)); },
  }), [variant, delay, show, track]);

  const top = jobs[jobs.length - 1];
  return (
    <LoaderCtx.Provider value={value}>
      {children}
      <BrandLoaderOverlay open={!!top} label={top?.label} />
    </LoaderCtx.Provider>
  );
}

const fallback: Ctx = {
  variant: 'shimmer', setVariant: () => {}, delay: 0, setDelay: () => {},
  show: () => () => {}, track: (w) => (typeof w === 'function' ? w() : w),
};

export function useLoader() { return useContext(LoaderCtx) ?? fallback; }

/** Bekleme yardımcısı (demo). */
export const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/**
 * Demo verisini "sunucudan geliyormuş gibi" yükler: ilk açılışta ve reload() çağrılınca
 * global gecikme kadar loading=true döner. Gerçek bir API'ye geçince fetch ile değiştirilir.
 */
export function useMockLoad(scale = 1): [loading: boolean, reload: () => void] {
  const { delay } = useLoader();
  const [n, setN] = useState(0);
  const [loading, setLoading] = useState(delay > 0);
  useEffect(() => {
    const ms = Math.round(delay * scale);
    if (ms <= 0) { setLoading(false); return; }
    setLoading(true);
    const t = setTimeout(() => setLoading(false), ms);
    return () => clearTimeout(t);
  }, [n, delay, scale]);
  return [loading, useCallback(() => setN((x) => x + 1), [])];
}
