import { useEffect, useState } from 'react';
import { Flag, MapPin, Navigation, Plus, X } from 'lucide-react';
import { BrandLoader, Button, Marquee } from '@/components/ui';
import { fetchBoundary, fmtArea, hasArea, type Boundary } from '@/lib/geoArea';
import type { Place } from '@/lib/routing';
import { PlaceInput } from './RoutePlanner';

/** Haritadaki arama sonucu: seçilen yer ve (varsa) sınırı. */
export type Found = { place: Place; boundary: Boundary | null; loading: boolean; missing: boolean };

/** Seçilen yer için sınırı getirir (il, ilçe, mahalle…); nokta yerlerde sınır aranmaz. */
export function useFound() {
  const [found, setFound] = useState<Found | null>(null);
  const place = found?.place;
  useEffect(() => {
    if (!place) return;
    if (!hasArea(place)) { setFound((f) => f && { ...f, loading: false }); return; }
    const ac = new AbortController();
    setFound((f) => f && { ...f, loading: true, boundary: null, missing: false });
    fetchBoundary(place, ac.signal)
      .then((b) => setFound((f) => (f?.place === place ? { ...f, boundary: b, loading: false, missing: !b } : f)))
      .catch((e: Error) => { if (e.name !== 'AbortError') setFound((f) => (f?.place === place ? { ...f, loading: false, missing: true } : f)); });
    return () => ac.abort();
  }, [place]);
  return [found, (p: Place | null) => setFound(p ? { place: p, boundary: null, loading: hasArea(p), missing: false } : null)] as const;
}

/** Haritanın sol üstündeki arama kutusu ve sonuç kartı. */
export function MapSearch({ found, onPick, onRoute }: {
  found: Found | null;
  onPick: (p: Place | null) => void;
  /** Sonucu rota planlayıcıya ver. */
  onRoute: (role: 'start' | 'end' | 'via', p: Place) => void;
}) {
  const p = found?.place;
  return (
    <div className="pointer-events-auto relative w-80 max-w-[calc(100vw-7rem)]">
      <PlaceInput big place={p ?? null} onChange={onPick} placeholder="Yer, il, ilçe, mahalle ya da adres ara" />
      {found && p && (
        <div className="mt-2 animate-pop-in rounded-lg border border-separator bg-bg-grouped-secondary/97 p-3.5 shadow-lg backdrop-blur-sm">
          <div className="flex items-start gap-2.5">
            <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-md bg-accent-tint text-accent"><MapPin className="size-4" strokeWidth={1.75} /></span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <h3 className="min-w-0 text-headline font-semibold"><Marquee>{p.name}</Marquee></h3>
                {p.kind && <span className="shrink-0 rounded-xs bg-fill-tertiary px-1.5 py-px text-caption2 font-medium text-label-secondary">{p.kind}</span>}
              </div>
              {p.detail && <p className="text-footnote text-label-secondary"><Marquee>{p.detail}</Marquee></p>}
            </div>
            <button type="button" aria-label="Sonucu kapat" onClick={() => onPick(null)} className="grid size-6 shrink-0 place-items-center rounded-xs text-label-tertiary hover:bg-fill-tertiary hover:text-label"><X className="size-3.5" strokeWidth={1.75} /></button>
          </div>

          {found.loading && (
            <div className="mt-3 flex items-center gap-2.5 rounded-md bg-fill-quaternary px-3 py-2.5 text-footnote text-label-secondary">
              <BrandLoader size={18} label="Sınır yükleniyor" />Sınır ve yüz ölçümü yükleniyor
            </div>
          )}
          {found.boundary && (
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Stat label="Yüz ölçümü" value={fmtArea(found.boundary.km2)} />
              <Stat label="Sınır uzunluğu" value={`${Math.round(found.boundary.perimeterKm).toLocaleString('tr-TR')} km`} />
            </div>
          )}
          {found.missing && <p className="mt-3 text-footnote text-label-tertiary">Bu yer için çizilmiş bir sınır bulunamadı; konumu işaretlendi.</p>}
          {!hasArea(p) && <p className="mt-3 font-mono text-caption1 text-label-tertiary">{p.coord[1].toFixed(5)}, {p.coord[0].toFixed(5)}</p>}

          <div className="mt-3 grid grid-cols-3 gap-1.5">
            <Button size="sm" variant="gray" icon={Navigation} onClick={() => onRoute('start', p)}>Buradan</Button>
            <Button size="sm" icon={Flag} onClick={() => onRoute('end', p)}>Buraya</Button>
            <Button size="sm" variant="gray" icon={Plus} onClick={() => onRoute('via', p)}>Durak</Button>
          </div>
        </div>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md bg-fill-quaternary px-3 py-2">
      <p className="text-caption1 text-label-secondary">{label}</p>
      <p className="mt-0.5 text-headline font-semibold tabular-nums">{value}</p>
    </div>
  );
}
