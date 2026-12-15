import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  AlignCenter, AlignLeft, AlignRight, Bold, Building2, Copy, CreditCard, Download, Italic, Layers, Package, Pencil, Rocket, Share, Trash2, Truck, Underline, User, Wallet,
} from 'lucide-react';
import {
  Accordion, Avatar, Breadcrumb, Button, ButtonGroup, Calendar, Card, CodeBlock, ColorPicker, Combobox, ContextMenu, CopyField, DatePicker, DescriptionList,
  FileDrop, GroupButton, HoverCard, InputGroup, Kanban, Kbd, NumberInput, OtpInput, Pagination, PasswordInput, Popover, RadioGroup, Rating, Separator, Status,
  StepLoader, Steps, Tabs, TimePicker, DateTimePicker, RangeSlider, TreeView, PhoneInput, GeoMap, DensityLegend, Segmented, type TreeNode, type MapMarker, type MapPreset, type MapDensity, TagsInput, TextField, Timeline, ToggleGroup, Tooltip, UptimeBar, Badge, type DateRange, type KanbanCard, type StatusKind, type UploadFile,
} from '@/components/ui';
import { useToast } from '@/lib/toast';
import { cn } from '@/lib/cn';
import { NOW } from '@/data/mock';

export function Demo({ id, title, desc, children }: { id: string; title: string; desc: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-28">
      <h2 className="text-title2 font-semibold">{title}</h2>
      <p className="mt-1 mb-4 text-subheadline text-label-secondary">{desc}</p>
      {children}
    </section>
  );
}

export function Row({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div className="grid gap-3 border-separator py-4 not-last:border-b md:grid-cols-[140px_1fr] md:items-center">
      <span className="text-footnote font-medium text-label-secondary">{label}</span>
      <div className={cn('flex flex-wrap items-center gap-3', className)}>{children}</div>
    </div>
  );
}

const cities = ['İstanbul', 'Ankara', 'İzmir', 'Bursa', 'Antalya', 'Konya', 'Adana', 'Trabzon', 'Eskişehir', 'Gaziantep'].map((c, i) => ({ value: c, label: c, hint: `${(i * 7 + 6) % 81 + 1}` }));
const categories: TreeNode[] = [
  { id: 'elektronik', label: 'Elektronik', children: [
    { id: 'telefon', label: 'Telefon', meta: 128 },
    { id: 'bilgisayar', label: 'Bilgisayar', children: [{ id: 'dizustu', label: 'Dizüstü', meta: 64 }, { id: 'masaustu', label: 'Masaüstü', meta: 21 }, { id: 'tablet', label: 'Tablet', meta: 37 }] },
    { id: 'aksesuar', label: 'Aksesuar', meta: 412 },
  ] },
  { id: 'ev', label: 'Ev ve yaşam', children: [{ id: 'mutfak', label: 'Mutfak', meta: 96 }, { id: 'aydinlatma', label: 'Aydınlatma', meta: 48 }] },
  { id: 'kamp', label: 'Kamp ve outdoor', children: [{ id: 'cadir', label: 'Çadır', meta: 18 }, { id: 'fener', label: 'Fener', meta: 9 }] },
];

const regions: MapMarker[] = [
  { id: 'fra', lng: 8.6821, lat: 50.1109, title: 'Orta Avrupa (Frankfurt)', subtitle: 'Birincil veritabanı · eu-central-1', badge: 'Birincil', tone: 'accent', pulse: true, body: <span className="text-label-secondary">12 ms · %99,99 çalışma · 4 vCPU / 16 GB</span> },
  { id: 'ist', lng: 28.9784, lat: 41.0082, title: 'Türkiye kenar sunucusu', subtitle: 'Edge · İstanbul', badge: 'Edge', tone: 'success', pulse: true, body: <span className="text-label-secondary">4 ms · önbellek isabeti %94</span> },
  { id: 'lon', lng: -0.1276, lat: 51.5072, title: 'Batı Avrupa (Londra)', subtitle: 'Okuma kopyası · eu-west-2', badge: 'Kopya', tone: 'success', body: <span className="text-label-secondary">19 ms · gecikme 0,4 sn</span> },
  { id: 'iad', lng: -77.4874, lat: 39.0438, title: 'Doğu ABD (Virginia)', subtitle: 'Okuma kopyası · us-east-1', badge: 'Kopya', tone: 'warning', body: <span className="text-warning">Gecikme yüksek: 2,1 sn</span> },
  { id: 'nrt', lng: 139.6917, lat: 35.6895, title: 'Kuzeydoğu Asya (Tokyo)', subtitle: 'Okuma kopyası · ap-northeast-1', badge: 'Kopya', tone: 'success', body: <span className="text-label-secondary">31 ms · gecikme 0,6 sn</span> },
  { id: 'sin', lng: 103.8198, lat: 1.3521, title: 'Güneydoğu Asya (Singapur)', subtitle: 'Bakımda · ap-southeast-1', badge: 'Bakım', tone: 'gray', body: <span className="text-label-secondary">Planlı bakım 02:00–04:00</span> },
];
const istanbulPresets: MapPreset[] = [
  { label: 'Galata', lng: 28.9741, lat: 41.0256, zoom: 16.2, pitch: 60, bearing: -20 },
  { label: 'Levent', lng: 29.0112, lat: 41.0811, zoom: 15.6, pitch: 62, bearing: 30 },
  { label: 'Beşiktaş', lng: 29.0056, lat: 41.0422, zoom: 15.8, pitch: 55, bearing: -40 },
  { label: 'Kadıköy', lng: 29.0263, lat: 40.9903, zoom: 15.8, pitch: 55, bearing: 15 },
];
const istanbulMarkers: MapMarker[] = [
  { id: 'g', lng: 28.9741, lat: 41.0256, title: 'Galata Mağazası', subtitle: 'Beyoğlu · Galata Kulesi’ne 180 m', label: '₺46K', badge: 'Bugün' },
  { id: 'l', lng: 29.0108, lat: 41.0789, title: 'Levent Kanyon', subtitle: 'İş merkezi ve gökdelenler', label: '₺31K', badge: 'Bugün' },
  { id: 'b', lng: 29.0056, lat: 41.0422, title: 'Beşiktaş Teslim Noktası', subtitle: 'Çarşı', label: '₺12K', badge: 'Bugün' },
  { id: 'k', lng: 29.0261, lat: 40.9862, title: 'Moda Teslim Noktası', subtitle: 'Kadıköy', label: '₺18K', badge: 'Bugün' },
];

/** Demo: İstanbul'da sıcak noktalar çevresinde 2.400 sipariş noktası (deterministik). */
const densityPoints: [number, number][] = (() => {
  let seed = 11; const r = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const g = () => Math.sqrt(-2 * Math.log(r() || 1e-9)) * Math.cos(2 * Math.PI * r());
  const hot: [number, number, number][] = [[28.98, 41.04, 1], [29.03, 40.99, 0.8], [29.01, 41.08, 0.7], [28.87, 40.99, 0.5], [29.12, 40.99, 0.6], [28.82, 41.05, 0.4], [29.19, 40.89, 0.35]];
  return Array.from({ length: 2400 }, () => { const h = hot[Math.floor(r() * hot.length)]!; const s = 0.035 / h[2]!; return [h[0] + g() * s * 0.5, h[1] + g() * s * 0.35] as [number, number]; });
})();

const uptime: StatusKind[] = Array.from({ length: 60 }, (_, i) => (i === 17 ? 'down' : i === 41 || i === 42 ? 'degraded' : i === 52 ? 'maintenance' : 'online'));

export function MoreDemos() {
  const toast = useToast();
  const [tab, setTab] = useState<'overview' | 'orders' | 'invoices' | 'logs'>('overview');
  const [pill, setPill] = useState<'d' | 'w' | 'm'>('w');
  const [page, setPage] = useState(4);
  const [step, setStep] = useState(1);
  const [running, setRunning] = useState(false);
  const [url, setUrl] = useState('eskepe');
  const [price, setPrice] = useState('1499');
  const [pwd, setPwd] = useState('');
  const [otp, setOtp] = useState('');
  const [tags, setTags] = useState(['kampanya', 'yeni']);
  const [qty, setQty] = useState(3);
  const [city, setCity] = useState<string[]>(['İzmir']);
  const [multi, setMulti] = useState<string[]>(['Ankara', 'Bursa']);
  const [date, setDate] = useState<Date | null>(NOW);
  const [range, setRange] = useState<DateRange>({ from: new Date(2026, 11, 8), to: new Date(2026, 11, 14) });
  const [time, setTime] = useState('14:30');
  const [slot, setSlot] = useState('');
  const [meeting, setMeeting] = useState<Date | null>(new Date(2026, 11, 18, 10, 30));
  const [priceRange, setPriceRange] = useState<[number, number]>([250, 1800]);
  const [cats, setCats] = useState<string[]>(['telefon', 'dizustu', 'masaustu']);
  const [folder, setFolder] = useState('dizustu');
  const [phone, setPhone] = useState({ country: 'TR', number: '5321234567' });
  const [region, setRegion] = useState<string | null>('fra');
  const [spot, setSpot] = useState<string | null>(null);
  const [hexRes, setHexRes] = useState<'7' | '8' | '9'>('8');
  const density = useMemo<MapDensity>(() => ({ points: densityPoints, resolution: Number(hexRes), extrude: true, unit: 'sipariş' }), [hexRes]);
  const [color, setColor] = useState('#4f46e5');
  const [files, setFiles] = useState<UploadFile[]>([{ name: 'fatura-aralik.pdf', size: 248000, progress: 100 }]);
  const [plan, setPlan] = useState<'starter' | 'pro' | 'team'>('pro');
  const [ship, setShip] = useState<'std' | 'fast' | 'pickup'>('std');
  const [rating, setRating] = useState(4);
  const [fmt, setFmt] = useState<string[]>(['bold']);
  const [align, setAlign] = useState<string[]>(['left']);
  const [view, setView] = useState('grid');
  const [cards, setCards] = useState<KanbanCard[]>([
    { id: 'K-1', column: 'todo', title: 'Teklif hazırla', priority: 'medium', assignee: 'Ayşe Yılmaz' },
    { id: 'K-2', column: 'todo', title: 'Müşteriyi ara', priority: 'high', tags: ['Satış'] },
    { id: 'K-3', column: 'doing', title: 'Sözleşme taslağı', priority: 'urgent', assignee: 'Can Demir', due: 'Yarın' },
    { id: 'K-4', column: 'done', title: 'Toplantı notları', priority: 'low' },
  ]);

  // Dosya yükleme benzetimi
  useEffect(() => {
    if (!files.some((f) => f.progress < 100)) return;
    const t = setInterval(() => setFiles((s) => s.map((f) => (f.progress < 100 ? { ...f, progress: Math.min(100, f.progress + 9) } : f))), 160);
    return () => clearInterval(t);
  }, [files]);

  const onDone = useCallback(() => { setRunning(false); toast({ title: 'Kurulum tamamlandı', message: 'Mağazanız yayında.' }); }, [toast]);

  return (
    <>
      <Demo id="navigation" title="Gezinme" desc="Sekmeler (çizgili / gri), kırıntı yolu ve sayfalama.">
        <Card>
          <Row label="Sekmeler" className="block">
            <Tabs value={tab} onChange={setTab} items={[
              { value: 'overview', label: 'Genel bakış' }, { value: 'orders', label: 'Siparişler', count: 12 },
              { value: 'invoices', label: 'Faturalar' }, { value: 'logs', label: 'Kayıtlar', disabled: true },
            ]} />
            <p className="pt-3 text-footnote text-label-secondary">Seçili sekme: <span className="font-medium text-label">{tab}</span></p>
          </Row>
          <Row label="Gri sekmeler"><Tabs variant="pill" value={pill} onChange={setPill} items={[{ value: 'd', label: 'Gün' }, { value: 'w', label: 'Hafta' }, { value: 'm', label: 'Ay' }]} /></Row>
          <Row label="Kırıntı">
            <Breadcrumb items={[{ label: 'Ana sayfa', to: '/' }, { label: 'Yönetim', to: '/orders' }, { label: 'Siparişler', to: '/orders' }, { label: 'Ayrıntı', to: '/orders' }, { label: '#24890' }]} />
          </Row>
          <Row label="Sayfalama"><Pagination page={page} pages={12} onChange={setPage} /></Row>
        </Card>
      </Demo>

      <Demo id="steps" title="Adımlar" desc="Yatay / dikey adım göstergesi, adım yükleyici ve zaman çizelgesi.">
        <div className="grid gap-4 xl:grid-cols-2">
          <Card className="xl:col-span-2">
            <Steps current={step} steps={[
              { title: 'Hesap', description: 'Giriş bilgileri' }, { title: 'Mağaza', description: 'Ad ve adres' },
              { title: 'Ödeme', description: 'Kart ve fatura' }, { title: 'Yayın', description: 'Gözden geçir' },
            ]} />
            <div className="mt-6 flex justify-between border-t border-separator pt-4">
              <Button variant="gray" disabled={step === 0} onClick={() => setStep((s) => s - 1)}>Geri</Button>
              <Button onClick={() => (step >= 4 ? setStep(0) : setStep((s) => s + 1))}>{step >= 4 ? 'Baştan' : step === 3 ? 'Bitir' : 'İleri'}</Button>
            </div>
          </Card>
          <Card>
            <h3 className="mb-4 text-headline font-semibold">Dikey · hata durumlu</h3>
            <Steps orientation="vertical" current={2} steps={[
              { title: 'Sipariş alındı', description: '14 Ara, 09:12' }, { title: 'Ödeme onaylandı', description: '14 Ara, 09:13' },
              { title: 'Kargoya veriliyor', description: 'Paketleniyor', state: 'loading' }, { title: 'Teslim edildi' },
            ]} />
            <Separator className="my-5" />
            <Steps orientation="vertical" current={1} steps={[{ title: 'Dosya yüklendi' }, { title: 'Doğrulama başarısız', description: '3 satırda geçersiz e-posta', state: 'error' }, { title: 'İçe aktar' }]} />
          </Card>
          <Card>
            <div className="mb-4 flex items-center justify-between gap-3">
              <h3 className="text-headline font-semibold">Adım yükleyici</h3>
              <Button size="sm" icon={Rocket} loading={running} onClick={() => setRunning(true)}>Mağazayı kur</Button>
            </div>
            <StepLoader running={running} onDone={onDone} steps={['Veritabanı hazırlanıyor', 'Ürünler içe aktarılıyor', 'Ödeme sağlayıcısı bağlanıyor', 'Alan adı yapılandırılıyor', 'Önbellek ısıtılıyor']} />
            <Separator className="my-5" label="Zaman çizelgesi" />
            <Timeline items={[
              { title: 'Sipariş #24890 oluşturuldu', time: '09:12', icon: Package, tone: 'accent' },
              { title: 'Ödeme alındı', time: '09:13', icon: CreditCard, tone: 'success', body: '₺8.713 · Kredi kartı' },
              { title: 'Kargoya verildi', time: '14:40', icon: Truck, tone: 'gray', body: 'Takip no: 7741 2281 09' },
            ]} />
          </Card>
        </div>
      </Demo>

      <Demo id="notify" title="Bildirimler" desc="Eylemli, kapatılabilir, yükleniyor → sonuç (promise) bildirimleri. Üst çubuktaki zil bildirim kutusunu açar.">
        <Card>
          <Row label="Türler">
            <Button variant="gray" onClick={() => toast({ title: 'Değişiklikler kaydedildi' })}>Başarılı</Button>
            <Button variant="gray" onClick={() => toast({ title: 'Yeni sürüm hazır', message: 'Yenilemek için sayfayı tazeleyin.', tone: 'info' })}>Bilgi</Button>
            <Button variant="gray" onClick={() => toast({ title: 'Stok azalıyor', message: 'Kamp feneri · 3 adet kaldı', tone: 'warning' })}>Uyarı</Button>
            <Button variant="gray" destructive onClick={() => toast({ title: 'Ödeme reddedildi', message: 'Kart sağlayıcısı işlemi onaylamadı.', tone: 'danger' })}>Hata</Button>
          </Row>
          <Row label="Eylemli">
            <Button variant="gray" icon={Trash2} onClick={() => toast({ title: '3 sipariş arşivlendi', action: { label: 'Geri al', onClick: () => toast({ title: 'Geri alındı', tone: 'info' }) } })}>Geri alınabilir</Button>
            <Button variant="gray" onClick={() => toast({ title: 'Oturum süresi doluyor', message: '2 dakika içinde çıkış yapılacak.', tone: 'warning', duration: 0, action: { label: 'Uzat', onClick: () => toast({ title: 'Oturum uzatıldı' }) } })}>Kalıcı</Button>
          </Row>
          <Row label="Yükleniyor">
            <Button variant="gray" icon={Download} onClick={() => toast.promise(new Promise((r) => setTimeout(r, 1800)), { loading: 'Rapor hazırlanıyor…', success: 'Rapor indirildi', error: 'Rapor oluşturulamadı' }).catch(() => {})}>Başarılı söz</Button>
            <Button variant="gray" onClick={() => toast.promise(new Promise((_, j) => setTimeout(j, 1800)), { loading: 'Senkronize ediliyor…', success: 'Tamam', error: 'Sunucuya ulaşılamadı' }).catch(() => {})}>Başarısız söz</Button>
          </Row>
        </Card>
      </Demo>

      <Demo id="advanced" title="Gelişmiş form" desc="Önek / sonek, parola gücü, doğrulama kodu, etiket, sayı, aranabilir seçim, renk ve dosya yükleme.">
        <Card className="grid gap-6 md:grid-cols-2">
          <InputGroup label="Mağaza adresi" prefix="https://" suffix=".eskepe.com" value={url} onChange={setUrl} />
          <InputGroup label="Fiyat" prefix="₺" suffix="KDV dahil" value={price} onChange={setPrice} hint="Kuruş için virgül kullanın" />
          <PasswordInput meter value={pwd} onChange={setPwd} />
          <div className="flex flex-col gap-1.5"><span className="text-subheadline font-medium">Doğrulama kodu</span><OtpInput value={otp} onChange={setOtp} separatorAfter={3} /></div>
          <TagsInput label="Etiketler" value={tags} onChange={setTags} max={6} />
          <NumberInput label="Adet" value={qty} onChange={setQty} min={0} max={20} />
          <Combobox label="Şehir" options={cities} value={city} onChange={setCity} />
          <Combobox label="Depolar (çoklu)" multiple options={cities} value={multi} onChange={setMulti} placeholder="Depo seçin" />
          <ColorPicker label="Marka rengi" value={color} onChange={setColor} />
          <div className="flex flex-col gap-1.5"><span className="text-subheadline font-medium">Ekler</span>
            <FileDrop files={files} onRemove={(n) => setFiles((s) => s.filter((f) => f.name !== n))}
              onFiles={(fs) => setFiles((s) => [...s, ...fs.filter((f) => !s.some((x) => x.name === f.name)).map((f) => ({ name: f.name, size: f.size, progress: 0 }))])} />
          </div>
        </Card>
      </Demo>

      <Demo id="dates" title="Tarih ve saat" desc="Tarih, aralık, saat ve tarih-saat seçiciler; Pazartesi başlangıçlı takvim, bugün vurgulu.">
        <Card className="mb-4 flex flex-wrap items-start gap-8">
          <TimePicker label="Teslimat saati" value={time} onChange={setTime} hint="Yazabilir ya da listeden seçebilirsiniz" />
          <TimePicker label="Mesai içi randevu" value={slot} onChange={setSlot} step={15} min="09:00" max="18:00" hint="09:00–18:00, 15 dk aralık" />
          <div className="w-72"><DateTimePicker label="Toplantı" value={meeting} onChange={setMeeting} today={NOW} /></div>
        </Card>
        <Card className="flex flex-wrap items-start gap-8">
          <div className="flex w-64 flex-col gap-5">
            <DatePicker label="Teslim tarihi" value={date} onChange={setDate} today={NOW} />
            <DatePicker label="Rapor aralığı" range={range} onRangeChange={setRange} today={NOW} />
          </div>
          <div className="rounded-lg border border-separator p-3"><Calendar mode="range" range={range} onRangeChange={setRange} today={NOW} /></div>
          <div className="rounded-lg border border-separator p-3"><Calendar value={date} onChange={setDate} today={NOW} min={NOW} /></div>
        </Card>
      </Demo>

      <Demo id="choices" title="Seçenekler" desc="Radyo grubu, puanlama, geçiş düğmeleri, düğme grubu, aralık kaydırıcısı, telefon ve ağaç.">
        <Card>
          <Row label="Fiyat aralığı"><RangeSlider label="Fiyat" min={0} max={5000} step={50} value={priceRange} onChange={setPriceRange} format={(n) => `₺${n.toLocaleString('tr-TR')}`} /></Row>
          <Row label="Telefon"><div className="w-72"><PhoneInput value={phone} onChange={setPhone} hint="Ülke kodunu seçin" /></div></Row>
          <Row label="Ağaç (onaylı)" className="block">
            <div className="w-full max-w-sm">
              <TreeView nodes={categories} defaultOpen={['elektronik', 'bilgisayar']} checked={cats} onCheckedChange={setCats} />
              <p className="mt-2 text-footnote text-label-secondary">{cats.length} kategori seçili</p>
            </div>
          </Row>
          <Row label="Ağaç (seçim)" className="block">
            <div className="w-full max-w-sm"><TreeView nodes={categories} defaultOpen={['elektronik', 'bilgisayar']} selected={folder} onSelect={setFolder} /></div>
          </Row>
          <Row label="Radyo" className="block">
            <RadioGroup label="Kargo" value={ship} onChange={setShip} options={[
              { value: 'std', label: 'Standart kargo', description: '2–4 iş günü · Ücretsiz' },
              { value: 'fast', label: 'Hızlı kargo', description: 'Ertesi gün · ₺49' },
              { value: 'pickup', label: 'Mağazadan teslim', description: 'Stok yok', disabled: true },
            ]} />
          </Row>
          <Row label="Kart radyo" className="block">
            <RadioGroup variant="card" label="Plan" value={plan} onChange={setPlan} options={[
              { value: 'starter', label: 'Başlangıç', description: '₺0 · 1 kullanıcı', icon: User },
              { value: 'pro', label: 'Pro', description: '₺490/ay · 5 kullanıcı', icon: Layers },
              { value: 'team', label: 'Kurumsal', description: 'Özel fiyat · sınırsız', icon: Building2 },
            ]} />
          </Row>
          <Row label={`Puan · ${rating}`}><Rating value={rating} onChange={setRating} /><Rating value={3.6} readOnly size={14} /><span className="text-footnote text-label-secondary">3,6 · 128 değerlendirme</span></Row>
          <Row label="Geçiş">
            <ToggleGroup multiple label="Biçim" value={fmt} onChange={setFmt} options={[{ value: 'bold', label: 'Kalın', icon: Bold }, { value: 'italic', label: 'İtalik', icon: Italic }, { value: 'underline', label: 'Altı çizili', icon: Underline }]} />
            <ToggleGroup label="Hizalama" value={align} onChange={setAlign} options={[{ value: 'left', label: 'Sola', icon: AlignLeft }, { value: 'center', label: 'Ortala', icon: AlignCenter }, { value: 'right', label: 'Sağa', icon: AlignRight }]} />
          </Row>
          <Row label="Düğme grubu">
            <ButtonGroup label="Görünüm">{['grid', 'list', 'board'].map((v) => <GroupButton key={v} active={view === v} onClick={() => setView(v)}>{{ grid: 'Izgara', list: 'Liste', board: 'Pano' }[v]}</GroupButton>)}</ButtonGroup>
            <ButtonGroup label="Eylemler"><GroupButton icon={Pencil}>Düzenle</GroupButton><GroupButton icon={Copy}>Çoğalt</GroupButton><GroupButton icon={Share}>Paylaş</GroupButton></ButtonGroup>
          </Row>
        </Card>
      </Demo>

      <Demo id="popovers" title="Açılır kutular" desc="İpucu, tıklayınca açılan kutu, üstüne gelince kart ve sağ tık menüsü.">
        <Card>
          <Row label="İpucu">
            <Tooltip content="Kaydet" kbd="Ctrl S"><Button variant="gray">Üst</Button></Tooltip>
            <Tooltip content="Sağda açılır" side="right"><Button variant="gray">Sağ</Button></Tooltip>
            <Tooltip content="Altta açılır" side="bottom"><Button variant="gray">Alt</Button></Tooltip>
          </Row>
          <Row label="Açılır kutu">
            <Popover trigger={(p) => <Button variant="gray" {...p}>Boyutları düzenle</Button>}>
              {(close) => (
                <div className="flex flex-col gap-3">
                  <div><p className="text-subheadline font-semibold">Boyutlar</p><p className="text-footnote text-label-secondary">Kutu ölçülerini ayarlayın.</p></div>
                  <TextField label="Genişlik" value="320 px" onChange={() => {}} />
                  <TextField label="Yükseklik" value="240 px" onChange={() => {}} />
                  <div className="flex justify-end gap-2"><Button size="sm" variant="gray" onClick={close}>Vazgeç</Button><Button size="sm" onClick={() => { close(); toast({ title: 'Boyutlar kaydedildi' }); }}>Kaydet</Button></div>
                </div>
              )}
            </Popover>
          </Row>
          <Row label="Üstüne gelince">
            <span className="text-subheadline">Siparişi hazırlayan:{' '}
              <HoverCard trigger={<a href="#popovers" className="font-medium text-accent hover:underline">@zeynepkaya</a>}>
                <div className="flex gap-3">
                  <Avatar name="Zeynep Kaya" size={40} status="online" />
                  <div className="min-w-0">
                    <p className="text-subheadline font-semibold">Zeynep Kaya</p>
                    <p className="text-footnote text-label-secondary">Destek ekibi · İzmir</p>
                    <p className="mt-2 text-footnote">Bu ay 142 siparişi çözdü, ortalama yanıt süresi 6 dk.</p>
                    <div className="mt-2 flex gap-1.5"><Badge tone="success" dot>Çevrimiçi</Badge><Badge>Editör</Badge></div>
                  </div>
                </div>
              </HoverCard>
            </span>
          </Row>
          <Row label="Sağ tık" className="block">
            <ContextMenu items={[
              { label: 'Düzenle', icon: Pencil, onSelect: () => toast({ title: 'Düzenle', tone: 'info' }) },
              { label: 'Çoğalt', icon: Copy, onSelect: () => toast({ title: 'Çoğaltıldı' }) },
              { label: 'Paylaş', icon: Share, onSelect: () => toast({ title: 'Bağlantı kopyalandı' }) },
              'divider',
              { label: 'Sil', icon: Trash2, destructive: true, onSelect: () => toast({ title: 'Silindi', tone: 'danger' }) },
            ]}>
              <div className="grid h-28 place-items-center rounded-lg border border-dashed border-border-strong bg-bg-grouped text-subheadline text-label-secondary">Bu alana sağ tıklayın</div>
            </ContextMenu>
          </Row>
        </Card>
      </Demo>

      <Demo id="disclosure" title="Akordeon" desc="Tek ya da çoklu açılan bölümler; yükseklik animasyonlu.">
        <Card className="py-1">
          <Accordion defaultOpen={['a']} items={[
            { id: 'a', title: 'İade süresi ne kadar?', content: 'Teslimattan itibaren 14 gün içinde, kullanılmamış ürünler için iade talebi açabilirsiniz.' },
            { id: 'b', title: 'Kargo ücreti kime ait?', content: '₺750 üzeri siparişlerde kargo ücretsizdir; altındaki siparişlerde ₺49 alınır.' },
            { id: 'c', title: 'Faturayı nereden indirebilirim?', content: 'Siparişler → Ayrıntı → Fatura bölümünden PDF olarak indirebilirsiniz.' },
          ]} />
        </Card>
      </Demo>

      <Demo id="data" title="Veri" desc="Tanım listesi, durum ve çalışma süresi, kopyalanabilir alan, kod bloğu, klavye tuşu ve ayırıcı.">
        <div className="grid gap-4 xl:grid-cols-2">
          <Card>
            <h3 className="mb-2 text-headline font-semibold">Sipariş #24890</h3>
            <DescriptionList items={[
              { label: 'Müşteri', value: 'Kerem Öztürk' }, { label: 'Durum', value: <Badge tone="success" dot>Ödendi</Badge> },
              { label: 'Tutar', value: <span className="tabular-nums">₺8.713</span> }, { label: 'Ödeme', value: <span className="inline-flex items-center gap-1.5"><Wallet className="size-4 text-label-tertiary" strokeWidth={1.5} />Kredi kartı · 4242</span> },
              { label: 'Kimlik', value: <span className="font-mono text-footnote">ord_01JF8K2M9X</span> },
            ]} />
          </Card>
          <Card className="flex flex-col gap-5">
            <div className="flex flex-wrap gap-x-6 gap-y-2"><Status kind="online" /><Status kind="degraded" /><Status kind="down" /><Status kind="maintenance" /><Status kind="offline" /></div>
            <div>
              <div className="mb-2 flex justify-between text-footnote"><span className="font-medium">API · son 60 gün</span><span className="text-label-secondary tabular-nums">%99,94</span></div>
              <UptimeBar days={uptime} />
            </div>
            <div className="flex flex-col gap-1.5"><span className="text-subheadline font-medium">API anahtarı</span><CopyField value="sk_live_51Hx9eskepe7Qa2LmP0" mask /></div>
            <p className="flex flex-wrap items-center gap-1.5 text-subheadline text-label-secondary">Komut paleti için <Kbd>Ctrl</Kbd><Kbd>K</Kbd>, kapatmak için <Kbd>Esc</Kbd>.</p>
          </Card>
          <div className="xl:col-span-2">
            <CodeBlock title="src/lib/toast.ts" lang="ts" code={`const toast = useToast();\n\ntoast({ title: '3 sipariş arşivlendi', action: { label: 'Geri al', onClick: undo } });\n\nawait toast.promise(saveReport(), {\n  loading: 'Rapor hazırlanıyor…',\n  success: 'Rapor indirildi',\n  error: 'Rapor oluşturulamadı',\n});`} />
          </div>
        </div>
      </Demo>

      <Demo id="map" title="Harita" desc="OpenFreeMap + MapLibre GL: 3B binalar, küre görünümü, pusula, tema uyumu ve nabız atan işaretçiler. Ctrl + sürükle ile döndürün. Tam sayfa örneği: Genel → Mağazalar ve depolar.">
        <div className="grid gap-4 2xl:grid-cols-2">
          <Card>
            <p className="text-subheadline font-semibold">Küresel bölgeler</p>
            <p className="mb-3 text-footnote text-label-secondary">Küre projeksiyonu açık; bir bölgeye tıklayın.</p>
            <GeoMap initial={{ lng: 25, lat: 35, zoom: 1.6 }} globe buildings={false} markers={regions} selected={region} onSelect={setRegion} flyZoom={2.4} height={380} />
          </Card>
          <Card>
            <p className="text-subheadline font-semibold">İstanbul · 3B binalar</p>
            <p className="mb-3 text-footnote text-label-secondary">Eğimli kamera ve bina ekstrüzyonu; işaretçiler bugünkü ciroyu gösteriyor.</p>
            <GeoMap initial={istanbulPresets[0]!} presets={istanbulPresets} markers={istanbulMarkers} selected={spot} onSelect={setSpot} height={380} />
          </Card>
          <Card className="2xl:col-span-2">
            <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-subheadline font-semibold">Sipariş yoğunluğu · H3 petekleri</p>
                <p className="text-footnote text-label-secondary">Uber H3 ile {densityPoints.length.toLocaleString('tr-TR')} sipariş altıgenlere toplanır; yükseklik ve renk yoğunluğu gösterir. Peteğin üstüne gelin.</p>
              </div>
              <Segmented size="sm" label="Petek boyutu" value={hexRes} onChange={setHexRes}
                options={[{ value: '7', label: '≈5 km²' }, { value: '8', label: '≈0,7 km²' }, { value: '9', label: '≈0,1 km²' }]} />
            </div>
            <div className="relative">
              <GeoMap initial={{ lng: 28.98, lat: 41.0, zoom: 10.4, pitch: 50, bearing: -15 }} buildings={false} density={density} height={440} />
              <DensityLegend className="absolute bottom-12 left-3 z-30" />
            </div>
          </Card>
        </div>
      </Demo>

      <Demo id="kanban" title="Kanban" desc="Kartları sütunlar arasında ve sütun içinde sürükleyin. Tam sayfa örneği: Yönetim → Görevler.">
        <Kanban cards={cards} onChange={setCards}
          columns={[{ id: 'todo', title: 'Yapılacak', dot: 'var(--sys-blue)' }, { id: 'doing', title: 'Sürüyor', dot: 'var(--sys-orange)', limit: 2 }, { id: 'done', title: 'Bitti', dot: 'var(--sys-green)' }]} />
      </Demo>
    </>
  );
}
