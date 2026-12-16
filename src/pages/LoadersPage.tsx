import { useEffect, useRef, useState } from 'react';
import { Check, Download, Maximize2, RefreshCw, Upload } from 'lucide-react';
import {
  Avatar, Badge, BRAND, BrandLoader, BrandLoaderOverlay, Button, Card, CardHeader, DataTable, LOADER_VARIANTS, LoadingArea, PageHeader, Segmented, type Column,
} from '@/components/ui';
import { cn } from '@/lib/cn';
import { useLoader, useMockLoad, wait } from '@/lib/loader';
import { logoToMask, type LogoMask, type MaskMode } from '@/lib/logoMask';
import type { VectorLogo } from '@/lib/traceLogo';

type Row = { id: number; name: string; city: string; orders: number; status: string };
const ROWS: Row[] = [
  { id: 1, name: 'Elif Kaya', city: 'İstanbul', orders: 42, status: 'Aktif' },
  { id: 2, name: 'Mert Demir', city: 'Ankara', orders: 17, status: 'Aktif' },
  { id: 3, name: 'Zeynep Arslan', city: 'İzmir', orders: 8, status: 'Beklemede' },
  { id: 4, name: 'Can Yıldız', city: 'Bursa', orders: 31, status: 'Aktif' },
  { id: 5, name: 'Ayşe Şahin', city: 'Antalya', orders: 5, status: 'Pasif' },
];
const cols: Column<Row>[] = [
  { key: 'name', header: 'Müşteri', cell: (r) => <span className="flex items-center gap-2"><Avatar name={r.name} size={24} />{r.name}</span> },
  { key: 'city', header: 'Şehir', cell: (r) => r.city },
  { key: 'orders', header: 'Sipariş', align: 'right', cell: (r) => r.orders },
  { key: 'status', header: 'Durum', cell: (r) => <Badge tone={r.status === 'Aktif' ? 'success' : r.status === 'Pasif' ? 'gray' : 'warning'}>{r.status}</Badge> },
];

const DELAYS = [
  { value: '0', label: 'Kapalı' }, { value: '600', label: '0,6 sn' }, { value: '900', label: '0,9 sn' },
  { value: '1500', label: '1,5 sn' }, { value: '3000', label: '3 sn' },
];

/** Yükleyiciler: 11 marka animasyonu, global varsayılan seçimi ve gerçek kullanım örnekleri. */
export function LoadersPage() {
  const { variant, setVariant, delay, setDelay, track } = useLoader();
  const [cardLoading, reloadCard] = useMockLoad(1.6);
  const [tableLoading, reloadTable] = useMockLoad(2);
  const [areaLoading, reloadArea] = useMockLoad(1.3);
  // Denenen logo yalnızca bu sayfanın durumunda tutulur; sayfadan çıkınca kaybolur.
  const [raw, setRaw] = useState<File | null>(null);
  const [mode, setMode] = useState<MaskMode>('auto');
  const [logo, setLogo] = useState<(LogoMask & { name: string }) | null>(null);
  const [logoErr, setLogoErr] = useState('');
  const [preview, setPreview] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!raw) return;
    let live = true;
    setLogoErr('');
    logoToMask(raw, mode).then((m) => live && setLogo({ ...m, name: raw.name }), () => live && setLogoErr('Bu dosya okunamadı. SVG, PNG ya da WebP dene.'));
    return () => { live = false; };
  }, [raw, mode]);

  const fullscreen = () => track(wait(Math.max(delay, 600) * 2.4), 'Veriler yükleniyor');

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Yükleyiciler" subtitle="Seçtiğin animasyon kartlarda, tablolarda, sayfa geçişlerinde ve tam ekran katmanında kullanılır."
        actions={<Button icon={Maximize2} onClick={fullscreen}>Tam ekranı dene</Button>} />

      <Card>
        <CardHeader title="Varsayılan animasyon" subtitle="Birine tıkla, tüm uygulamada o kullanılır. Seçim tarayıcıda saklanır." />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-6">
          {LOADER_VARIANTS.map((v) => {
            const on = v.id === variant;
            return (
              <button key={v.id} type="button" onClick={() => setVariant(v.id)} aria-pressed={on}
                className={cn('pressable group relative flex flex-col items-center gap-3 rounded-lg border p-4 pt-6 text-center transition-colors',
                  on ? 'border-accent bg-accent-tint ring-3 ring-accent/15' : 'border-separator bg-bg-grouped hover:border-border-strong')}>
                {on && <span className="absolute top-2 right-2 grid size-5 place-items-center rounded-full bg-accent text-white"><Check className="size-3" strokeWidth={3} /></span>}
                <span className="grid h-16 place-items-center"><BrandLoader variant={v.id} size={44} /></span>
                <span>
                  <span className="block text-subheadline font-semibold">{v.title}</span>
                  <span className="mt-0.5 block text-caption1 text-label-secondary">{v.desc}</span>
                </span>
                {v.vector && <span className="text-caption2 text-label-tertiary">Vektör · logo SVG'ye çevrilir</span>}
              </button>
            );
          })}
        </div>
      </Card>

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-headline font-semibold">Yapay gecikme</h3>
            <p className="mt-0.5 text-subheadline text-label-secondary">Demo verisi anında geldiği için yüklenmeyi taklit eder. Gösterge paneli, Siparişler, Ürünler ve Kullanıcılar da bunu kullanır.</p>
          </div>
          <Segmented label="Gecikme" value={String(delay)} onChange={(v) => setDelay(Number(v))} options={DELAYS} />
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card loading={cardLoading && 'Özet hesaplanıyor'}>
          <CardHeader title="Kart" subtitle={<code className="text-footnote">{'<Card loading>'}</code>}
            action={<Button size="sm" variant="gray" icon={RefreshCw} onClick={reloadCard}>Yeniden yükle</Button>} />
          <div className="grid grid-cols-3 gap-3">
            {[['Gelir', '₺362.000'], ['Sipariş', '1.284'], ['Dönüşüm', '%2,91']].map(([l, v]) => (
              <div key={l} className="rounded-md bg-fill-quaternary p-3">
                <p className="text-footnote text-label-secondary">{l}</p>
                <p className="mt-1 text-title3 font-semibold tabular-nums">{v}</p>
              </div>
            ))}
          </div>
        </Card>
        <Card>
          <CardHeader title="Herhangi bir alan" subtitle={<code className="text-footnote">{'<LoadingArea loading>'}</code>}
            action={<Button size="sm" variant="gray" icon={RefreshCw} onClick={reloadArea}>Yeniden yükle</Button>} />
          <LoadingArea loading={areaLoading} size={32}>
            <ul className="flex flex-col gap-2">
              {['Stok senkronize edildi', 'Fatura #2041 kesildi', '3 yeni yorum'].map((t) => (
                <li key={t} className="flex items-center gap-2 rounded-md border border-separator px-3 py-2 text-subheadline"><span className="size-1.5 rounded-full bg-accent" />{t}</li>
              ))}
            </ul>
          </LoadingArea>
        </Card>
      </div>

      <Card padded={false}>
        <div className="flex items-center justify-between gap-3 px-5 pt-5 pb-4">
          <div>
            <h3 className="text-headline font-semibold">Tablo</h3>
            <code className="text-footnote text-label-secondary">{'<DataTable loading>'}</code>
          </div>
          <Button size="sm" variant="gray" icon={RefreshCw} onClick={reloadTable}>Yeniden yükle</Button>
        </div>
        <DataTable rows={ROWS} columns={cols} rowKey={(r) => String(r.id)} loading={tableLoading} />
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Boyut, renk ve yazı logosu" />
          <div className="flex flex-col gap-5">
            <div className="flex flex-wrap items-end gap-5">
              {[16, 24, 32, 48, 64].map((s) => <BrandLoader key={s} size={s} />)}
            </div>
            <div className="flex flex-wrap items-center gap-5">
              <BrandLoader size={36} className="text-accent" />
              <BrandLoader size={36} className="text-success" />
              <BrandLoader size={36} className="text-warning" />
              <BrandLoader size={36} className="text-danger" />
              <span className="grid size-16 place-items-center rounded-lg bg-primary"><BrandLoader size={36} className="text-on-primary" /></span>
            </div>
            <div className="flex flex-wrap items-center gap-8">
              <BrandLoader src={BRAND.wordmark} size={30} />
              <BrandLoader src={BRAND.wordmark} size={30} variant="wave" />
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader title="Kendi logonu dene" subtitle="SVG, PNG ya da WebP seç; açık arka plan otomatik şeffaf yapılır. Dosya hiçbir yere gönderilmez ve kaydedilmez, sayfadan çıkınca silinir."
            action={<div className="flex gap-2">
              {logo && <Button size="sm" variant="plain" onClick={() => { setRaw(null); setLogo(null); }}>Temizle</Button>}
              <Button size="sm" variant="gray" icon={Upload} onClick={() => file.current?.click()}>{logo ? 'Başka logo' : 'Logo seç'}</Button>
            </div>} />
          <input ref={file} type="file" accept="image/svg+xml,image/png,image/webp" className="hidden"
            onChange={(e) => { const f = e.target.files?.[0]; if (f) { setMode('auto'); setRaw(f); } e.target.value = ''; }} />
          {logoErr && <p className="mb-3 text-footnote text-danger">{logoErr}</p>}
          {logo ? (<>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <span className="flex min-w-0 items-center gap-3">
                <span className="grid h-10 shrink-0 place-items-center rounded-md border border-separator bg-bg-grouped px-2"><BrandLoader src={logo.url} ratio={logo.ratio} size={24} variant="pulse" /></span>
                <span className="truncate text-footnote text-label-secondary">{logo.name}</span>
              </span>
              <Segmented size="sm" label="Maske" value={mode} onChange={setMode}
                options={[{ value: 'auto', label: 'Otomatik' }, { value: 'keep', label: 'Olduğu gibi' }, { value: 'invert', label: 'Ters çevir' }]} />
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {LOADER_VARIANTS.map((v) => (
                <div key={v.id} className="flex flex-col items-center gap-2 rounded-md border border-separator p-3">
                  <span className="grid h-14 place-items-center"><BrandLoader src={logo.url} vector={logo.vector} variant={v.id} size={Math.min(40, Math.round(52 / logo.ratio))} ratio={logo.ratio} /></span>
                  <span className="text-caption1 text-label-secondary">{v.title}</span>
                </div>
              ))}
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <Button size="sm" variant="gray" icon={Maximize2} onClick={() => { setPreview(true); setTimeout(() => setPreview(false), 2600); }}>Bu logoyla tam ekran</Button>
              <Button size="sm" variant="gray" icon={Download} onClick={() => downloadSvg(logo.vector, logo.name)}>SVG olarak indir</Button>
              <span className="text-footnote text-label-tertiary">{logo.vector.pieces.length} parça vektöre çevrildi</span>
            </div>
            <BrandLoaderOverlay open={preview} src={logo.url} ratio={logo.ratio} vector={logo.vector} variant="draw" size={logo.ratio > 1.6 ? 44 : 64} label="Veriler yükleniyor" />
          </>) : (
            <button type="button" onClick={() => file.current?.click()}
              className="grid h-40 w-full place-items-center rounded-lg border border-dashed border-border-strong text-subheadline text-label-secondary hover:bg-fill-quaternary">
              Logo dosyasını seçmek için tıkla
            </button>
          )}
        </Card>
      </div>

      <Card>
        <CardHeader title="Kullanım" />
        <pre className="overflow-x-auto rounded-md bg-fill-quaternary p-4 font-mono text-footnote leading-relaxed">{`// Kart ve tablo — varsayılan (global) animasyonla
<Card loading={isLoading}>…</Card>
<DataTable rows={rows} columns={cols} loading={isLoading} />
<LoadingArea loading={isLoading} label="Yükleniyor">…</LoadingArea>

// Tam ekran — iş bitince kendiliğinden kapanır
const { track } = useLoader();
await track(api.save(form), 'Kaydediliyor');

// Tek bir yükleyici, istenen animasyonla
<BrandLoader variant="wave" size={32} />`}</pre>
      </Card>
    </div>
  );
}

/** Çevrilen vektörü tek renkli SVG dosyası olarak indir (tarayıcıda oluşturulur). */
function downloadSvg(v: VectorLogo, name: string) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${v.viewBox}">${v.pieces.map((p) => `<path fill="#000" fill-rule="evenodd" d="${p.d}"/>`).join('')}</svg>`;
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  const a = document.createElement('a');
  a.href = url; a.download = name.replace(/\.[^.]+$/, '') + '.svg';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
