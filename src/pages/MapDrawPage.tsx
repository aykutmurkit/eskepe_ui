import { useEffect, useMemo, useRef, useState, type DragEvent, type ReactNode } from 'react';
import {
  Circle, ClipboardCopy, Code2, Combine, Crosshair, Download, MapPin, MousePointer2, PenLine, Pentagon, Redo2, Spline, Split, Square,
  Trash2, Undo2, Upload, type LucideIcon,
} from 'lucide-react';
import { Button, Checkbox, EmptyState, GeoMap } from '@/components/ui';
import { cn } from '@/lib/cn';
import { fmtArea, fmtDonum, fmtLen } from '@/lib/geo';
import { useToast } from '@/lib/toast';
import { DRAW_COLORS, useMapDraw, type DrawFeature, type DrawTool } from '@/lib/useMapDraw';

const TOOLS: { tool: DrawTool; label: string; icon: LucideIcon; key: string; hint?: string }[] = [
  { tool: 'select', label: 'Seç ve düzenle', icon: MousePointer2, key: 'V', hint: 'Şekle tıkla: seç · Köşeyi sürükle · Ara noktadan köşe ekle · Delete: sil' },
  { tool: 'point', label: 'Nokta', icon: MapPin, key: '1', hint: 'Tıkla: nokta ekle' },
  { tool: 'linestring', label: 'Çizgi', icon: Spline, key: '2', hint: 'Tıkla: köşe · Basılı tut ve sürükle: eğri · Son noktaya tıkla ya da Enter: bitir · Backspace: geri' },
  { tool: 'polygon', label: 'Poligon', icon: Pentagon, key: '3', hint: 'Tıkla: köşe ekle · İlk köşeye tıkla: kapat' },
  { tool: 'rectangle', label: 'Dikdörtgen', icon: Square, key: '4', hint: 'Tıkla, sürükle, tıkla' },
  { tool: 'circle', label: 'Daire (yarıçap)', icon: Circle, key: '5', hint: 'Merkeze tıkla, yarıçapı ayarla, tıkla' },
  { tool: 'freehand', label: 'Serbest alan', icon: PenLine, key: '6', hint: 'Tıkla ve çiz · Tekrar tıkla: bitir' },
];

/** Tür etiketi: kullanıcıya GeoJSON adıyla. */
const typeOf = (f: DrawFeature, multi: boolean) =>
  (multi ? 'Multi' : '') + (f.mode === 'circle' ? (multi ? 'Polygon' : 'Daire') : f.mode === 'rectangle' && !multi ? 'Dikdörtgen' : f.geometry.type);

const measure = (f: DrawFeature) =>
  f.mode === 'point' ? `${(f.geometry.coordinates as number[])[1]!.toFixed(5)}, ${(f.geometry.coordinates as number[])[0]!.toFixed(5)}`
    : f.mode === 'linestring' ? fmtLen(f.length)
      : f.radius != null ? `r ${fmtLen(f.radius)} · ${fmtArea(f.area)} · ${fmtDonum(f.area)}`
        : `${fmtArea(f.area)} · ${fmtDonum(f.area)} · çevre ${fmtLen(f.length)}`;

const STORE = 'esk.draw';

/** Örnek: her geometri türünden birer şekil (İstanbul). */
function sample() {
  const circle = (c: [number, number], r: number) => {
    const pts: number[][] = [];
    for (let i = 0; i <= 64; i++) {
      const a = (i / 64) * 2 * Math.PI;
      pts.push([c[0] + (r / (111320 * Math.cos((c[1] * Math.PI) / 180))) * Math.cos(a), c[1] + (r / 110540) * Math.sin(a)]);
    }
    pts[64] = pts[0]!;
    return pts;
  };
  return {
    type: 'FeatureCollection' as const,
    features: [
      { type: 'Feature' as const, properties: { name: 'Kadıköy teslimat bölgesi', color: '#4F46E5' }, geometry: { type: 'Polygon' as const, coordinates: [[[29.018, 40.99], [29.045, 40.995], [29.05, 40.978], [29.025, 40.972], [29.018, 40.99]]] } },
      { type: 'Feature' as const, properties: { name: 'Adalar', color: '#0E9F6E' }, geometry: { type: 'MultiPolygon' as const, coordinates: [
        [[[29.105, 40.867], [29.13, 40.868], [29.133, 40.852], [29.11, 40.848], [29.105, 40.867]]],
        [[[29.083, 40.883], [29.1, 40.884], [29.102, 40.872], [29.085, 40.87], [29.083, 40.883]]],
      ] } },
      { type: 'Feature' as const, properties: { name: 'Sahil yolu', color: '#E8590C' }, geometry: { type: 'LineString' as const, coordinates: [[29.03, 40.98], [29.06, 40.965], [29.09, 40.955], [29.12, 40.93]] } },
      { type: 'Feature' as const, properties: { name: 'Vapur hatları', color: '#1C7ED6' }, geometry: { type: 'MultiLineString' as const, coordinates: [[[29.02, 40.99], [28.977, 41.017]], [[29.008, 41.04], [28.975, 41.02]]] } },
      { type: 'Feature' as const, properties: { name: 'Ümraniye mikro depo', color: '#D6336C' }, geometry: { type: 'Point' as const, coordinates: [29.1204, 41.0256] } },
      { type: 'Feature' as const, properties: { name: '3 km servis alanı', color: '#7048E8', shape: 'circle', radius_m: 3000 }, geometry: { type: 'Polygon' as const, coordinates: [circle([28.98, 41.045], 3000)] } },
    ],
  };
}

/**
 * Harita çizimi: nokta, çizgi, poligon, dikdörtgen, daire ve serbest alan çiz; düzenle;
 * parçaları çoklu geometride birleştir; GeoJSON olarak içe/dışa aktar.
 */
export function MapDrawPage() {
  const toast = useToast();
  const initial = useMemo(() => { try { return JSON.parse(localStorage.getItem(STORE) ?? 'null') ?? undefined; } catch { return undefined; } }, []);
  const d = useMapDraw({ tools: TOOLS.map((t) => t.tool), initial });
  const [checked, setChecked] = useState<string[]>([]);
  const [code, setCode] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  // İçe aktarınca, şekiller listeye düştükten sonra hepsini kadraja al
  const [zoomAll, setZoomAll] = useState(false);
  useEffect(() => { if (zoomAll && d.features.length) { d.zoomTo(d.features.map((f) => f.id), { top: 60, bottom: 60, left: 80, right: 60 }); setZoomAll(false); } }, [zoomAll, d]);
  const file = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const { toGeoJSON, setTool, undo, redo } = d;
  const fc = useMemo(() => toGeoJSON(), [toGeoJSON]);

  // Çizimler sayfa değişince kaybolmasın
  useEffect(() => { localStorage.setItem(STORE, JSON.stringify(fc)); }, [fc]);
  useEffect(() => { setChecked((c) => c.filter((id) => d.features.some((f) => f.id === id))); }, [d.features]);
  // Haritada seçilen şekli listede göster
  useEffect(() => { if (d.selected) list.current?.querySelector(`[data-id="${d.selected}"]`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, [d.selected]);

  /* Kısayollar: V, 1–6, Ctrl+Z / Ctrl+Y */
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (el.closest('input, textarea, [contenteditable]')) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); if (e.shiftKey) redo(); else undo(); return; }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') { e.preventDefault(); redo(); return; }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const t = TOOLS.find((x) => x.key.toLowerCase() === e.key.toLowerCase());
      if (t) setTool(t.tool);
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, [setTool, undo, redo]);

  // Liste: gruplar (çoklu geometri) tek satırda, parçaları altında
  const rows = useMemo(() => {
    const out: { key: string; head: DrawFeature; parts: DrawFeature[] }[] = [];
    const seen = new Set<string>();
    for (const f of d.features) {
      if (!f.group) { out.push({ key: f.id, head: f, parts: [f] }); continue; }
      if (seen.has(f.group)) continue;
      seen.add(f.group);
      const parts = d.features.filter((x) => x.group === f.group);
      out.push({ key: f.group, head: f, parts });
    }
    return out;
  }, [d.features]);

  const sel = d.features.filter((f) => checked.includes(f.id));
  const canCombine = sel.length >= 2 && new Set(sel.map((f) => f.geometry.type)).size === 1;

  const doImport = (text: string, replace = false) => {
    try {
      const j = JSON.parse(text);
      const fcIn = j.type === 'FeatureCollection' ? j : j.type === 'Feature' ? { type: 'FeatureCollection', features: [j] } : { type: 'FeatureCollection', features: [{ type: 'Feature', geometry: j, properties: {} }] };
      if (replace) d.clear();
      const r = d.importGeoJSON(fcIn);
      toast({ title: `${r.added} şekil içe aktarıldı`, message: r.rejected ? `${r.rejected} şekil geçersiz olduğu için atlandı.` : undefined, tone: r.added ? 'success' : 'danger' });
      setZoomAll(true);
      return true;
    } catch {
      toast({ title: 'GeoJSON okunamadı', message: 'Dosya geçerli bir GeoJSON değil.', tone: 'danger' });
      return false;
    }
  };
  const readFile = (f: File) => f.text().then((t) => doImport(t));
  const exportFile = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(fc, null, 2)], { type: 'application/geo+json' }));
    a.download = `cizim-${new Date().toISOString().slice(0, 10)}.geojson`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  const onDrop = (e: DragEvent) => { e.preventDefault(); setDragOver(false); const f = e.dataTransfer.files[0]; if (f) readFile(f); };

  const hint = TOOLS.find((t) => t.tool === d.tool)?.hint;

  return (
    <div className="relative isolate flex h-full overflow-hidden bg-bg-grouped"
      onDragOver={(e) => { if (e.dataTransfer.types.includes('Files')) { e.preventDefault(); setDragOver(true); } }}
      onDragLeave={(e) => { if (e.currentTarget === e.target) setDragOver(false); }} onDrop={onDrop}>
      <div className="relative min-w-0 flex-1">
        <GeoMap bare className="h-full" height="100%" initial={{ lng: 29.04, lat: 40.98, zoom: 11 }} onMap={d.bind} clickTools={false} buildings={false} />

        {/* Sol: çizim araçları */}
        <div className="absolute top-3 left-3 z-30 flex flex-col gap-2">
          <div role="toolbar" aria-label="Çizim araçları" aria-orientation="vertical" className="flex flex-col overflow-hidden rounded-md border border-separator bg-bg-grouped-secondary shadow-sm">
            {TOOLS.map((t, i) => (
              <ToolBtn key={t.tool} label={`${t.label} (${t.key})`} active={d.tool === t.tool} onClick={() => d.setTool(t.tool)} sep={i === 0}>
                <t.icon className="size-4" strokeWidth={1.75} />
              </ToolBtn>
            ))}
          </div>
          <div className="flex flex-col overflow-hidden rounded-md border border-separator bg-bg-grouped-secondary shadow-sm">
            <ToolBtn label="Geri al (Ctrl+Z)" disabled={!d.history.undo} onClick={d.undo}><Undo2 className="size-4" strokeWidth={1.75} /></ToolBtn>
            <ToolBtn label="Yinele (Ctrl+Y)" disabled={!d.history.redo} onClick={d.redo}><Redo2 className="size-4" strokeWidth={1.75} /></ToolBtn>
          </div>
        </div>

        {/* Üst orta: aracın kısa kullanım ipucu */}
        {hint && (
          <div key={d.tool} className="pointer-events-none absolute top-3 left-1/2 z-30 -translate-x-1/2 animate-fade-in rounded-md border border-separator bg-bg-grouped-secondary/95 px-3 py-1.5 text-footnote text-label-secondary shadow-sm backdrop-blur-sm max-md:hidden">
            {hint}
          </div>
        )}

        {dragOver && (
          <div className="pointer-events-none absolute inset-3 z-40 grid place-items-center rounded-lg border-2 border-dashed border-accent bg-accent/8 text-headline font-semibold text-accent">
            GeoJSON dosyasını bırak
          </div>
        )}
      </div>

      {/* Sağ: şekiller */}
      <aside aria-label="Şekiller" className="flex w-[340px] shrink-0 flex-col border-l border-separator bg-bg-grouped-secondary max-md:hidden">
        <header className="flex h-12 shrink-0 items-center gap-1 border-b border-separator pr-2 pl-4">
          <h2 className="flex-1 text-headline font-semibold">Şekiller <span className="font-normal text-label-tertiary tabular-nums">{rows.length}</span></h2>
          <HeadBtn label="İçe aktar (.geojson)" onClick={() => file.current?.click()}><Upload className="size-4" strokeWidth={1.75} /></HeadBtn>
          <HeadBtn label="Dışa aktar (.geojson)" disabled={!rows.length} onClick={exportFile}><Download className="size-4" strokeWidth={1.75} /></HeadBtn>
          <HeadBtn label="GeoJSON'u panoya kopyala" disabled={!rows.length}
            onClick={() => navigator.clipboard?.writeText(JSON.stringify(fc, null, 2)).then(() => toast({ title: 'GeoJSON kopyalandı' }))}><ClipboardCopy className="size-4" strokeWidth={1.75} /></HeadBtn>
          <HeadBtn label="GeoJSON düzenleyici" active={code != null} onClick={() => setCode((c) => (c == null ? JSON.stringify(fc, null, 2) : null))}><Code2 className="size-4" strokeWidth={1.75} /></HeadBtn>
          <input ref={file} type="file" accept=".geojson,.json,application/geo+json,application/json" hidden
            onChange={(e) => { const f = e.target.files?.[0]; if (f) readFile(f); e.target.value = ''; }} />
        </header>

        {code != null ? (
          <div className="flex min-h-0 flex-1 flex-col gap-2 p-3">
            <textarea value={code} onChange={(e) => setCode(e.target.value)} spellCheck={false} aria-label="GeoJSON"
              className="min-h-0 flex-1 resize-none rounded-md border border-border-strong bg-bg-grouped p-2.5 font-mono text-caption1 leading-relaxed outline-none focus:border-accent focus:ring-3 focus:ring-accent/15" />
            <div className="flex gap-2">
              <Button size="sm" variant="gray" onClick={() => setCode(JSON.stringify(fc, null, 2))}>Sıfırla</Button>
              <div className="flex-1" />
              <Button size="sm" variant="gray" onClick={() => doImport(code)}>Ekle</Button>
              <Button size="sm" onClick={() => { if (doImport(code, true)) setCode(null); }}>Değiştir</Button>
            </div>
          </div>
        ) : rows.length === 0 ? (
          <div className="flex-1">
            <EmptyState icon={Pentagon} title="Henüz şekil yok" message="Soldaki araçlarla çiz ya da GeoJSON dosyasını haritaya sürükle."
              action={<Button size="sm" variant="gray" onClick={() => doImport(JSON.stringify(sample()))}>Örnek yükle</Button>} />
          </div>
        ) : (
          <div ref={list} className="min-h-0 flex-1 overflow-y-auto p-2">
            <ul className="flex flex-col gap-0.5">
              {rows.map((r) => {
                const multi = r.parts.length > 1 || !!r.head.group;
                const isSel = r.parts.some((p) => p.id === d.selected);
                const allChecked = r.parts.every((p) => checked.includes(p.id));
                return (
                  <li key={r.key} data-id={r.head.id} className={cn('rounded-md transition-colors', isSel ? 'bg-accent-tint' : 'hover:bg-fill-quaternary')}>
                    <div className="flex items-center gap-2 px-2 py-1.5">
                      <Checkbox checked={allChecked} onChange={(v) => setChecked((c) => (v ? [...new Set([...c, ...r.parts.map((p) => p.id)])] : c.filter((id) => !r.parts.some((p) => p.id === id))))} />
                      <ColorDot color={r.head.color} onPick={(color) => r.parts.forEach((p) => d.update(p.id, { color }))} />
                      <button type="button" onClick={() => d.select(r.parts[0]!.id)} className="min-w-0 flex-1 text-left">
                        <input value={r.head.name} aria-label="Şekil adı" onClick={(e) => e.stopPropagation()}
                          onChange={(e) => r.parts.forEach((p) => d.update(p.id, { name: e.target.value }))}
                          className="w-full truncate rounded-xs bg-transparent text-subheadline font-medium outline-none focus:bg-bg-grouped focus:px-1" />
                        <span className="flex items-center gap-1.5 text-caption1 text-label-secondary">
                          <span className="rounded-xs bg-fill-tertiary px-1 font-mono text-caption2 text-label-secondary">{typeOf(r.head, multi)}</span>
                          <span className="truncate tabular-nums">{multi ? `${r.parts.length} parça · ${summarize(r.parts)}` : measure(r.head)}</span>
                        </span>
                      </button>
                      <RowBtn label="Yakınlaştır" onClick={() => d.zoomTo(r.parts.map((p) => p.id))}><Crosshair className="size-3.5" strokeWidth={1.75} /></RowBtn>
                      {multi && r.head.group && <RowBtn label="Parçalara ayır" onClick={() => d.split(r.head.group!)}><Split className="size-3.5" strokeWidth={1.75} /></RowBtn>}
                      <RowBtn label="Sil" danger onClick={() => d.remove(r.parts.map((p) => p.id))}><Trash2 className="size-3.5" strokeWidth={1.75} /></RowBtn>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {/* Alt: seçili şekiller için toplu işlemler */}
        {code == null && rows.length > 0 && (
          <footer className="flex items-center gap-2 border-t border-separator p-3">
            {checked.length ? (
              <>
                <span className="text-footnote text-label-secondary tabular-nums">{checked.length} seçili</span>
                <div className="flex-1" />
                <Button size="sm" variant="gray" icon={Combine} disabled={!canCombine} onClick={() => { d.combine(checked); setChecked([]); }}
                  title={canCombine ? undefined : 'Aynı türden en az iki şekil seçin'}>
                  {canCombine ? `Multi${sel[0]!.geometry.type} yap` : 'Birleştir'}
                </Button>
                <Button size="sm" variant="gray" icon={Trash2} onClick={() => { d.remove(checked); setChecked([]); }}>Sil</Button>
              </>
            ) : (
              <>
                <span className="text-footnote text-label-tertiary">Birleştirmek için şekilleri işaretle</span>
                <div className="flex-1" />
                <Button size="sm" variant="gray" icon={Trash2} onClick={() => { d.clear(); setChecked([]); }}>Tümünü sil</Button>
              </>
            )}
          </footer>
        )}
      </aside>
    </div>
  );
}

function summarize(ps: DrawFeature[]) {
  const a = ps.reduce((s, p) => s + p.area, 0), l = ps.reduce((s, p) => s + p.length, 0);
  return ps[0]!.mode === 'point' ? 'noktalar' : a > 0 ? `${fmtArea(a)} · ${fmtDonum(a)}` : fmtLen(l);
}

function ToolBtn({ label, active, disabled, onClick, children, sep }: { label: string; active?: boolean; disabled?: boolean; onClick: () => void; children: ReactNode; sep?: boolean }) {
  return (
    <button type="button" aria-label={label} title={label} aria-pressed={active} disabled={disabled} onClick={onClick}
      className={cn('grid size-9 place-items-center transition-colors not-last:border-b not-last:border-separator disabled:opacity-35',
        sep && 'border-b-2!', active ? 'bg-accent text-on-accent' : 'text-label-secondary enabled:hover:bg-fill-tertiary enabled:hover:text-label')}>
      {children}
    </button>
  );
}
function HeadBtn({ label, active, disabled, onClick, children }: { label: string; active?: boolean; disabled?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" aria-label={label} title={label} aria-pressed={active} disabled={disabled} onClick={onClick}
      className={cn('grid size-8 place-items-center rounded-md transition-colors disabled:opacity-35', active ? 'bg-accent-tint text-accent' : 'text-label-secondary enabled:hover:bg-fill-tertiary enabled:hover:text-label')}>
      {children}
    </button>
  );
}
function RowBtn({ label, danger, onClick, children }: { label: string; danger?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" aria-label={label} title={label} onClick={onClick}
      className={cn('grid size-7 shrink-0 place-items-center rounded-xs text-label-tertiary transition-colors hover:bg-fill-tertiary', danger ? 'hover:text-danger' : 'hover:text-label')}>
      {children}
    </button>
  );
}
function ColorDot({ color, onPick }: { color: string; onPick: (c: string) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <button type="button" aria-label="Renk" onClick={() => setOpen((o) => !o)} className="grid size-5 place-items-center rounded-full ring-2 ring-bg-grouped-secondary hover:scale-110" style={{ background: color }} />
      {open && (
        <div className="absolute top-full left-0 z-20 mt-1 grid animate-pop-in grid-cols-4 gap-1.5 rounded-md border border-separator bg-bg-grouped-secondary p-2 shadow-lg" onMouseLeave={() => setOpen(false)}>
          {DRAW_COLORS.map((c) => (
            <button key={c} type="button" aria-label={c} onClick={() => { onPick(c); setOpen(false); }}
              className={cn('size-5 rounded-full hover:scale-110', c.toLowerCase() === color.toLowerCase() && 'ring-2 ring-label ring-offset-1 ring-offset-bg-grouped-secondary')} style={{ background: c }} />
          ))}
        </div>
      )}
    </div>
  );
}
