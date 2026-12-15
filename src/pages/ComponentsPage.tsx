import { useState, type ReactNode } from 'react';
import { Bell, Download, Heart, Inbox, Info, Mail, MoreHorizontal, Pencil, Plus, Settings, Share, Star, Trash2, TriangleAlert, Wifi } from 'lucide-react';
import {
  Alert, Avatar, AvatarGroup, Badge, Banner, BarChart, Button, Card, Checkbox, DonutChart, Drawer, EmptyState, IconButton, IconTile, LineChart, ListRow, Menu, Modal,
  PageHeader, Progress, Ring, SearchField, Section, Segmented, Select, Skeleton, Slider, Spinner, StatTile, Switch, TextArea, TextField, type ButtonVariant, type Tone,
} from '@/components/ui';
import { useToast } from '@/lib/toast';
import { cn } from '@/lib/cn';

const sections = [
  ['buttons', 'Düğmeler'], ['inputs', 'Form'], ['selection', 'Seçim'], ['badges', 'Rozet ve avatar'], ['lists', 'Liste'],
  ['feedback', 'Geri bildirim'], ['overlays', 'Pencereler'], ['charts', 'Grafikler'], ['empty', 'Boş durum'],
] as const;

function Demo({ id, title, desc, children }: { id: string; title: string; desc: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-28">
      <h2 className="text-title2 font-semibold">{title}</h2>
      <p className="mt-1 mb-4 text-subheadline text-label-secondary">{desc}</p>
      {children}
    </section>
  );
}

function Row({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div className="grid gap-3 py-4 not-last:hairline-b md:grid-cols-[140px_1fr] md:items-center">
      <span className="text-footnote font-semibold text-label-secondary">{label}</span>
      <div className={cn('flex flex-wrap items-center gap-3', className)}>{children}</div>
    </div>
  );
}

/** Kitchen sink: tüm bileşenler, tüm tür / boyut / durumlarıyla. */
export function ComponentsPage() {
  const toast = useToast();
  const [text, setText] = useState('');
  const [email, setEmail] = useState('yanlis@');
  const [search, setSearch] = useState('');
  const [note, setNote] = useState('');
  const [sel, setSel] = useState('tr');
  const [sw, setSw] = useState({ a: true, b: false });
  const [cb, setCb] = useState({ a: true, b: false });
  const [seg, setSeg] = useState<'day' | 'week' | 'month'>('week');
  const [slider, setSlider] = useState(40);
  const [modal, setModal] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [alert, setAlert] = useState(false);
  const variants: ButtonVariant[] = ['filled', 'tinted', 'gray', 'plain', 'glass'];
  const tones: Tone[] = ['accent', 'success', 'warning', 'danger', 'info', 'purple', 'teal', 'gray'];

  return (
    <div className="flex flex-col gap-10">
      <PageHeader title="Bileşenler" subtitle="Tailwind ile yazılmış eskepe bileşen kütüphanesi — sade SaaS dili, açık/koyu mod ve marka rengine duyarlı." crumbs={[{ label: 'Kitchen Sink' }, { label: 'Bileşenler' }]} />

      <nav className="sticky top-14 z-20 -mx-4 -mt-6 flex gap-1 overflow-x-auto border-b border-separator bg-bg-grouped px-4 py-2 sm:-mx-6 sm:px-6" aria-label="Bölümler">
        {sections.map(([id, t]) => (
          <a key={id} href={`#${id}`} className="shrink-0 rounded-md px-2.5 py-1 text-subheadline font-medium text-label-secondary transition-colors hover:bg-fill-tertiary hover:text-label">{t}</a>
        ))}
      </nav>

      <Demo id="buttons" title="Düğmeler" desc="6px köşe · beş tür · üç boyut · silme rolü · yükleniyor ve pasif durumları.">
        <Card>
          <Row label="Türler">{variants.map((v) => <Button key={v} variant={v}>{v[0]!.toUpperCase() + v.slice(1)}</Button>)}</Row>
          <Row label="Silme rolü">{variants.map((v) => <Button key={v} variant={v} destructive icon={Trash2}>Sil</Button>)}</Row>
          <Row label="Boyutlar"><Button size="sm">Küçük</Button><Button size="md">Orta</Button><Button size="lg">Büyük</Button></Row>
          <Row label="İkonlu"><Button icon={Plus}>Ekle</Button><Button variant="tinted" icon={Download}>İndir</Button><Button variant="gray" iconRight={Share}>Paylaş</Button></Row>
          <Row label="Durumlar"><Button loading>Kaydet</Button><Button disabled>Pasif</Button><Button variant="plain" disabled>Pasif düz</Button></Row>
          <Row label="İkon düğme">
            {(['gray', 'plain', 'tinted', 'filled', 'glass'] as const).map((v) => <IconButton key={v} variant={v} icon={Heart} label={v} />)}
            <IconButton icon={Bell} label="Bildirim" badge={8} />
            <IconButton icon={Settings} label="Ayarlar" size="lg" />
          </Row>
          <Row label="Tam genişlik" className="block"><Button full size="lg">Devam et</Button></Row>
        </Card>
      </Demo>

      <Demo id="inputs" title="Form" desc="Gri dolgulu metin alanı, arama kutusu, seçim listesi, çok satırlı alan; ipucu ve hata durumu.">
        <Card className="grid gap-5 md:grid-cols-2">
          <TextField label="Ad" placeholder="Adınızı yazın" value={text} onChange={setText} hint="Profilinizde görünür" />
          <TextField label="E-posta" icon={Mail} value={email} onChange={setEmail} error={/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? undefined : 'Geçerli bir e-posta girin'} />
          <Select label="Dil" value={sel} onChange={setSel} options={[{ value: 'tr', label: 'Türkçe' }, { value: 'en', label: 'English' }]} />
          <div className="flex flex-col gap-1.5"><span className="px-1 text-footnote font-medium text-label-secondary">Arama</span><SearchField value={search} onChange={setSearch} placeholder="Ara" /></div>
          <div className="md:col-span-2"><TextArea label="Not" value={note} onChange={setNote} placeholder="Siparişe not ekleyin…" /></div>
        </Card>
      </Demo>

      <Demo id="selection" title="Seçim" desc="Anahtar, kare onay kutusu, segment seçici ve kaydırıcı.">
        <Card>
          <Row label="Switch"><Switch checked={sw.a} onChange={(v) => setSw({ ...sw, a: v })} label="A" /><Switch checked={sw.b} onChange={(v) => setSw({ ...sw, b: v })} label="B" /><Switch checked disabled onChange={() => {}} label="Pasif" /></Row>
          <Row label="Checkbox"><Checkbox checked={cb.a} onChange={(v) => setCb({ ...cb, a: v })} label="Seçili" /><Checkbox checked={cb.b} onChange={(v) => setCb({ ...cb, b: v })} label="Seçili değil" /><Checkbox checked={false} indeterminate onChange={() => {}} label="Kısmen" /></Row>
          <Row label="Segmented"><Segmented value={seg} onChange={setSeg} options={[{ value: 'day', label: 'Gün' }, { value: 'week', label: 'Hafta' }, { value: 'month', label: 'Ay' }]} /><Segmented size="sm" value={seg} onChange={setSeg} options={[{ value: 'day', label: 'G' }, { value: 'week', label: 'H' }, { value: 'month', label: 'A' }]} /></Row>
          <Row label={`Slider · ${slider}`} className="max-w-md"><Slider value={slider} onChange={setSlider} label="Slider" /></Row>
        </Card>
      </Demo>

      <Demo id="badges" title="Rozet ve avatar" desc="Durum rozetleri, çıplak simgeler, baş harfli avatarlar.">
        <Card>
          <Row label="Rozet">{tones.map((t) => <Badge key={t} tone={t}>{t}</Badge>)}</Row>
          <Row label="Noktalı / ikonlu"><Badge tone="success" dot>Etkin</Badge><Badge tone="warning" dot>Bekliyor</Badge><Badge tone="danger" icon={TriangleAlert}>Hata</Badge><Badge tone="accent" icon={Star}>Öne çıkan</Badge></Row>
          <Row label="Simge">{tones.map((t) => <IconTile key={t} icon={Wifi} tone={t} />)}<IconTile icon={Wifi} tone="accent" soft /><IconTile icon={Wifi} tone="danger" soft /></Row>
          <Row label="Avatar"><Avatar name="Ayşe Yılmaz" size={28} /><Avatar name="Mehmet Kaya" size={36} status="online" /><Avatar name="Zeynep Demir" size={48} status="away" /><Avatar name="Can Şahin" size={64} status="offline" /></Row>
          <Row label="Grup"><AvatarGroup names={['Ayşe Y', 'Mehmet K', 'Zeynep D', 'Can Ş', 'Elif Ç', 'Burak A']} /></Row>
        </Card>
      </Demo>

      <Demo id="lists" title="Liste" desc="Çerçeveli liste: simge, alt satır, değer, ok ve satır içi denetimler.">
        <div className="grid gap-6 lg:grid-cols-2">
          <Section title="Hesap" footer="Gruplu listenin altında açıklama notu.">
            <ListRow icon={Wifi} tone="accent" title="Wi‑Fi" value="eskepe-5G" to="/components" />
            <ListRow icon={Bell} tone="danger" title="Bildirimler" subtitle="Sesler, rozetler" to="/components" />
            <ListRow icon={Star} tone="warning" title="Sık kullanılanlar" trailing={<Switch checked={sw.a} onChange={(v) => setSw({ ...sw, a: v })} label="Sık kullanılanlar" />} />
          </Section>
          <Section title="Eylemler">
            <ListRow title="Paylaş" onClick={() => toast({ title: 'Paylaşıldı' })} trailing={<Share className="size-4 text-accent" />} />
            <ListRow title="Düzenle" onClick={() => toast({ title: 'Düzenleniyor', tone: 'info' })} trailing={<Pencil className="size-4 text-accent" />} />
            <ListRow title="Sil" destructive onClick={() => setAlert(true)} />
          </Section>
        </div>
      </Demo>

      <Demo id="feedback" title="Geri bildirim" desc="Toast, banner, ilerleme çubuğu, halka, gösterge ve iskelet.">
        <Card>
          <Row label="Toast">
            <Button variant="tinted" onClick={() => toast({ title: 'Kaydedildi', message: 'Değişiklikler uygulandı.' })}>Başarılı</Button>
            <Button variant="tinted" onClick={() => toast({ title: 'Bilgi', message: 'Yeni sürüm hazır.', tone: 'info' })}>Bilgi</Button>
            <Button variant="tinted" onClick={() => toast({ title: 'Dikkat', message: 'Stok azalıyor.', tone: 'warning' })}>Uyarı</Button>
            <Button variant="tinted" destructive onClick={() => toast({ title: 'Hata', message: 'Bağlantı kurulamadı.', tone: 'danger' })}>Hata</Button>
          </Row>
          <Row label="Banner" className="grid gap-3">
            <Banner icon={Info} tone="info" title="Bakım planlandı">Pazar 03:00–04:00 arası kısa kesinti olabilir.</Banner>
            <Banner icon={TriangleAlert} tone="warning" title="Ödeme bilgisi eksik" action={<Button size="sm" variant="plain">Ekle</Button>}>Faturalama için kart ekleyin.</Banner>
          </Row>
          <Row label="İlerleme" className="grid max-w-md gap-3"><Progress value={slider} /><Progress value={72} tone="success" /><Progress value={18} tone="danger" size="sm" /></Row>
          <Row label="Halka"><Ring value={slider}><span className="text-footnote font-semibold">{slider}%</span></Ring><Ring value={86} tone="success" size={72} stroke={8}><span className="text-subheadline font-semibold">86</span></Ring></Row>
          <Row label="Gösterge"><Spinner /><Spinner size={28} className="text-accent" /></Row>
          <Row label="İskelet" className="grid max-w-md gap-2"><div className="flex items-center gap-3"><Skeleton className="size-10 rounded-full" /><div className="flex flex-1 flex-col gap-2"><Skeleton className="h-3 w-2/3" /><Skeleton className="h-3 w-1/3" /></div></div></Row>
        </Card>
      </Demo>

      <Demo id="overlays" title="Pencereler" desc="Modal, yan panel, onay penceresi ve bağlam menüsü.">
        <Card>
          <Row label="Aç">
            <Button variant="gray" onClick={() => setModal(true)}>Sheet</Button>
            <Button variant="gray" onClick={() => setDrawer(true)}>Yan panel</Button>
            <Button variant="gray" destructive onClick={() => setAlert(true)}>Uyarı</Button>
            <Menu align="start" trigger={(p) => <Button variant="gray" iconRight={MoreHorizontal} {...p}>Menü</Button>} items={[
              { label: 'Düzenle', icon: Pencil, onSelect: () => toast({ title: 'Düzenle', tone: 'info' }) },
              { label: 'Paylaş', icon: Share, onSelect: () => toast({ title: 'Paylaş', tone: 'info' }) },
              'divider',
              { label: 'Sil', icon: Trash2, destructive: true, onSelect: () => setAlert(true) },
            ]} />
          </Row>
        </Card>
        <Modal open={modal} onClose={() => setModal(false)} title="Yeni etiket" footer={<><Button variant="gray" onClick={() => setModal(false)}>Vazgeç</Button><Button onClick={() => { setModal(false); toast({ title: 'Etiket eklendi' }); }}>Ekle</Button></>}>
          <TextField label="Etiket adı" value={text} onChange={setText} autoFocus />
        </Modal>
        <Drawer open={drawer} onClose={() => setDrawer(false)} title="Ayrıntılar">
          <Section><ListRow icon={Info} title="Sürüm" value="0.1.0" /><ListRow icon={Star} tone="warning" title="Puan" value="4,9" /></Section>
        </Drawer>
        <Alert open={alert} onClose={() => setAlert(false)} destructive title="Silinsin mi?" message="Bu öğe kalıcı olarak silinecek." confirmLabel="Sil" onConfirm={() => toast({ title: 'Silindi', tone: 'danger' })} />
      </Demo>

      <Demo id="charts" title="Grafikler" desc="SVG ile, bağımlılıksız: istatistik kartı, çizgi, sütun ve halka. İmleçle değer balonu.">
        <div className="grid gap-4 sm:grid-cols-2"><StatTile icon={Heart} tone="pink" label="Beğeni" value="8.412" delta={12} trend={[3, 4, 3, 5, 6, 5, 7, 8]} /><StatTile icon={Inbox} tone="indigo" label="Gelen kutusu" value="23" delta={-4} trend={[9, 8, 8, 7, 6, 7, 5, 4]} /></div>
        <div className="mt-4 grid gap-4 xl:grid-cols-2">
          <Card><LineChart labels={['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz']} series={[{ name: 'Bu hafta', data: [12, 19, 15, 24, 28, 22, 31] }, { name: 'Geçen hafta', data: [10, 14, 13, 18, 20, 19, 22] }]} height={200} /></Card>
          <Card><BarChart labels={['O', 'Ş', 'M', 'N', 'M', 'H']} series={[{ name: 'Gelir', data: [40, 52, 48, 61, 70, 66] }]} height={200} /></Card>
          <Card className="xl:col-span-2"><DonutChart label="toplam" data={[{ name: 'iOS', value: 48 }, { name: 'Android', value: 31 }, { name: 'Web', value: 21 }]} /></Card>
        </div>
      </Demo>

      <Demo id="empty" title="Boş durum" desc="İçerik yokken: ikon, başlık, açıklama ve eylem.">
        <Card><EmptyState icon={Inbox} title="Henüz sipariş yok" message="İlk siparişiniz geldiğinde burada listelenecek." action={<Button icon={Plus}>Ürün ekle</Button>} /></Card>
      </Demo>
    </div>
  );
}
