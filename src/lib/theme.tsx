import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

/** warm: göz yormayan, kırık beyaz (krem) zeminli sıcak açık tema. */
export type ColorMode = 'light' | 'warm' | 'dark' | 'system';
export type AccentKey = 'indigo' | 'emerald' | 'blue' | 'graphite' | 'clay';
/** Görünen palet: açık, sıcak ya da koyu. (`resolved` haritalar vb. için yalnızca açık/koyu söyler.) */
export type Palette = 'light' | 'warm' | 'dark';

/** Marka rengi: odak halkası, linkler, seçili menü göstergesi, grafikler. Ana butonlar antrasittir (--primary). */
export const accents: Record<AccentKey, { name: string; light: string; dark: string }> = {
  indigo: { name: 'Koyu indigo', light: '#4F46E5', dark: '#6366F1' },
  emerald: { name: 'Koyu zümrüt', light: '#047857', dark: '#10B981' },
  blue: { name: 'Lacivert', light: '#1D4ED8', dark: '#3B82F6' },
  graphite: { name: 'Grafit', light: '#374151', dark: '#9CA3AF' },
  clay: { name: 'Kil', light: '#B5532F', dark: '#D97757' },
};

type ThemeCtx = {
  colorMode: ColorMode;
  setColorMode: (m: ColorMode) => void;
  resolved: 'light' | 'dark';
  accent: AccentKey;
  setAccent: (a: AccentKey) => void;
  palette: Palette;
  /** Renk körü dostu durum renkleri (Okabe–Ito): yeşil/kırmızı yerine mavi/turuncu. */
  colorBlind: boolean;
  setColorBlind: (v: boolean) => void;
};

const Ctx = createContext<ThemeCtx | null>(null);
const store = <T extends string>(key: string, fallback: T): T => (localStorage.getItem(key) as T) || fallback;

function useSystemDark() {
  const q = '(prefers-color-scheme: dark)';
  const [dark, setDark] = useState(() => window.matchMedia(q).matches);
  useEffect(() => {
    const m = window.matchMedia(q);
    const on = () => setDark(m.matches);
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);
  return dark;
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [colorMode, setColorMode] = useState<ColorMode>(() => store('esk.mode', 'system'));
  const [accent, setAccent] = useState<AccentKey>(() => {
    const k = store<AccentKey>('esk.accent', 'indigo');
    return k in accents ? k : 'indigo';
  });
  const [colorBlind, setColorBlind] = useState(() => localStorage.getItem('esk.cvd') === '1');
  const sysDark = useSystemDark();
  const palette: Palette = colorMode === 'system' ? (sysDark ? 'dark' : 'light') : colorMode;
  const resolved: 'light' | 'dark' = palette === 'dark' ? 'dark' : 'light';

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', resolved === 'dark');
    root.classList.toggle('warm', palette === 'warm');
    root.classList.toggle('cvd', colorBlind);
    localStorage.setItem('esk.cvd', colorBlind ? '1' : '0');
    const a = accents[accent];
    root.style.setProperty('--accent', a[resolved]);
    root.style.setProperty('--on-accent', accent === 'graphite' && resolved === 'dark' ? '#0F1115' : '#FFFFFF');
    localStorage.setItem('esk.mode', colorMode);
    localStorage.setItem('esk.accent', accent);
  }, [resolved, palette, accent, colorMode, colorBlind]);

  const value = useMemo(() => ({ colorMode, setColorMode, resolved, accent, setAccent, palette, colorBlind, setColorBlind }), [colorMode, resolved, accent, palette, colorBlind]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useTheme() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useTheme: ThemeProvider eksik');
  return c;
}

export function useMediaQuery(query: string) {
  const [match, setMatch] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const m = window.matchMedia(query);
    const on = () => setMatch(m.matches);
    on();
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, [query]);
  return match;
}
