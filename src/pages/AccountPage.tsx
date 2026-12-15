import { useState, type ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Bell, CreditCard, Download, KeyRound, Laptop, LogOut, Monitor, Plus, ShieldAlert, ShieldCheck, Smartphone, Sparkles, Tablet, Trash2, TriangleAlert, User, type LucideIcon,
} from 'lucide-react';
import {
  Avatar, Badge, Banner, Breadcrumb, Button, Checkbox, CopyField, Modal, PasswordInput, Progress, RadioGroup, Select, Switch, Tabs, TextArea, TextField,
} from '@/components/ui';
import { cn } from '@/lib/cn';
import { useToast } from '@/lib/toast';
import { useMediaQuery } from '@/lib/theme';

type Section = 'profile' | 'security' | 'api' | 'notifications' | 'billing';
const sections: { value: Section; label: string; icon: LucideIcon }[] = [
  { value: 'profile', label: 'Profil', icon: User },
  { value: 'security', label: 'Güvenlik ve oturumlar', icon: ShieldCheck },
  { value: 'api', label: 'API anahtarları', icon: KeyRound },
  { value: 'notifications', label: 'Bildirimler', icon: Bell },
  { value: 'billing', label: 'Plan ve kullanım', icon: CreditCard },
];

/* ───────── Ayar kartı: başlık + içerik + gri alt şerit ───────── */

function SettingsCard({ title, description, children, footer, danger }: { title: string; description?: string; children?: ReactNode; footer?: ReactNode; danger?: boolean }) {
  return (
    <section className={cn('overflow-hidden rounded-lg border bg-bg-grouped-secondary shadow-sm', danger ? 'border-danger/30' : 'border-separator')}>
      <div className="p-5 sm:p-6">
        <h2 className={cn('text-title3 font-semibold', danger && 'text-danger')}>{title}</h2>
        {description && <p className="mt-1 text-subheadline text-label-secondary">{description}</p>}
        {children && <div className="mt-5">{children}</div>}
      </div>
      {footer && <div className={cn('flex flex-wrap items-center justify-between gap-3 border-t px-5 py-3 sm:px-6', danger ? 'border-danger/20 bg-danger/5' : 'border-separator bg-bg-grouped')}>{footer}</div>}
    </section>
  );
}

const Hr = () => <hr className="my-5 border-separator" />;

/**
 * Hesap ayarları (v2): solda dikey bölüm menüsü, sağda alt şeritli ayar kartları.
 * Seçili bölüm adres çubuğunda (?bolum=…) tutulur; dar ekranda menü yatay sekmeye döner.
 */
export function AccountPage() {
  const [params, setParams] = useSearchParams();
  const current = (sections.find((s) => s.value === params.get('bolum'))?.value ?? 'profile') as Section;
  const go = (s: Section) => setParams(s === 'profile' ? {} : { bolum: s }, { replace: true });
  const wide = useMediaQuery('(min-width: 1024px)');

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <header className="flex flex-col gap-2 border-b border-separator pb-6">
        <Breadcrumb items={[{ label: 'Hesap', to: '/profile' }, { label: 'Ayarlar' }, { label: sections.find((s) => s.value === current)!.label }]} />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-large-title font-semibold">Hesap ayarları</h1>
          <code className="rounded-md border border-separator bg-bg-grouped-secondary px-2 py-0.5 font-mono text-caption1 text-label-secondary">src/pages/AccountPage.tsx</code>
        </div>
        <p className="text-subheadline text-label-secondary">Profil, aktif cihaz oturumları, API anahtarı üretimi, bildirim tercihleri ve tehlikeli bölge onayı.</p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[220px_1fr] lg:gap-10">
        {wide ? (
          <nav aria-label="Ayar bölümleri" className="sticky top-20 flex h-fit flex-col gap-0.5">
            {sections.map((s) => (
              <button key={s.value} type="button" onClick={() => go(s.value)} aria-current={current === s.value ? 'page' : undefined}
                className={cn('flex h-9 items-center gap-2.5 rounded-md px-3 text-left text-subheadline transition-colors',
                  current === s.value ? 'bg-fill-secondary font-medium text-label' : 'text-label-secondary hover:bg-fill-tertiary hover:text-label')}>
                <s.icon className={cn('size-4', current === s.value ? 'text-accent' : 'text-label-tertiary')} strokeWidth={1.5} />
                {s.label}
              </button>
            ))}
          </nav>
        ) : (
          <Tabs value={current} onChange={go} items={sections.map((s) => ({ value: s.value, label: s.label, icon: s.icon }))} />
        )}

        <div key={current} className="flex min-w-0 animate-fade-in flex-col gap-6">
          {current === 'profile' && <ProfileSection />}
          {current === 'security' && <SecuritySection />}
          {current === 'api' && <ApiSection />}
          {current === 'notifications' && <NotificationsSection />}
          {current === 'billing' && <BillingSection />}
        </div>
      </div>
    </div>
  );
}

/* ───────── Profil ───────── */

function ProfileSection() {
  const toast = useToast();
  const initial = { name: 'Aykut Mürkit', username: 'aykutmurkit', bio: 'Geliştirici araçları ve özenli arayüz kitleri hazırlayan tasarım mühendisi.', tz: 'Europe/Istanbul' };
  const [form, setForm] = useState(initial);
  const [saved, setSaved] = useState('Bugün, 14:22');
  const [del, setDel] = useState(false);
  const [confirm, setConfirm] = useState('');
  const dirty = JSON.stringify(form) !== JSON.stringify(initial) && saved === 'Bugün, 14:22';

  return (
    <>
      <SettingsCard title="Genel profil" description="Ekip üyelerinin ve kayıtlarda görünecek profil bilgileri."
        footer={<>
          <span className="text-footnote text-label-secondary">Son güncelleme: {saved}</span>
          <Button disabled={!dirty} onClick={() => { setSaved('Az önce'); toast({ title: 'Profil kaydedildi' }); }}>Değişiklikleri kaydet</Button>
        </>}>
        <div className="flex flex-wrap items-center gap-4">
          <Avatar name={form.name} size={64} />
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center gap-2">
              <Button variant="gray" size="sm" onClick={() => toast({ title: 'Dosya seçici yakında', tone: 'info' })}>Fotoğraf değiştir</Button>
              <Badge tone="accent" icon={Sparkles}>Pro üye</Badge>
            </div>
            <p className="text-footnote text-label-tertiary">JPG, PNG ya da WebP · en çok 2 MB</p>
          </div>
        </div>
        <Hr />
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField label="Ad soyad" value={form.name} onChange={(v) => setForm({ ...form, name: v })} />
          <TextField label="Kullanıcı adı" value={form.username} onChange={(v) => setForm({ ...form, username: v.toLowerCase().replace(/[^a-z0-9_.]/g, '') })}
            className="[&_input]:font-mono" hint={`eskepe.com/@${form.username || '…'}`} />
          <div className="sm:col-span-2"><TextArea label="Biyografi" rows={3} value={form.bio} onChange={(v) => setForm({ ...form, bio: v.slice(0, 160) })} /></div>
          <Select label="Saat dilimi" className="sm:w-60" value={form.tz} onChange={(v) => setForm({ ...form, tz: v })}
            options={['Europe/Istanbul', 'Europe/Berlin', 'Europe/London', 'America/New_York', 'Asia/Tokyo'].map((z) => ({ value: z, label: z }))} />
        </div>
      </SettingsCard>

      <SettingsCard danger title="Tehlikeli bölge" description="Hesabınızı sildiğinizde tüm projeler ve API anahtarları kalıcı olarak kaldırılır."
        footer={<>
          <span className="text-footnote text-label-secondary">Bu işlem geri alınamaz.</span>
          <Button destructive onClick={() => setDel(true)}>Hesabı sil</Button>
        </>} />

      <Modal open={del} onClose={() => { setDel(false); setConfirm(''); }} title="Hesabı kalıcı olarak sil" size="sm"
        footer={<>
          <Button variant="gray" onClick={() => { setDel(false); setConfirm(''); }}>Vazgeç</Button>
          <Button destructive disabled={confirm !== form.username} onClick={() => { setDel(false); setConfirm(''); toast({ title: 'Hesap silme talebi alındı', message: 'Demo: hiçbir şey silinmedi.', tone: 'danger' }); }}>Hesabı sil</Button>
        </>}>
        <div className="flex flex-col gap-4">
          <Banner tone="danger" icon={TriangleAlert} title="Bu işlem geri alınamaz">3 proje, 4 API anahtarı ve tüm sipariş geçmişi silinecek.</Banner>
          <TextField label={`Onaylamak için "${form.username}" yazın`} value={confirm} onChange={setConfirm} className="[&_input]:font-mono" autoFocus />
        </div>
      </Modal>
    </>
  );
}

/* ───────── Güvenlik ───────── */

const deviceIcon = { laptop: Laptop, phone: Smartphone, tablet: Tablet, desktop: Monitor };
const initialSessions = [
  { id: 1, device: 'laptop' as const, name: 'Chrome · Windows 11', place: 'İzmir, Türkiye', ip: '88.241.12.4', last: 'Şu an etkin', current: true },
  { id: 2, device: 'phone' as const, name: 'Safari · iPhone 16', place: 'İzmir, Türkiye', ip: '88.241.12.9', last: '2 saat önce' },
  { id: 3, device: 'desktop' as const, name: 'Firefox · macOS', place: 'İstanbul, Türkiye', ip: '176.88.40.21', last: '3 gün önce' },
  { id: 4, device: 'tablet' as const, name: 'Uygulama · iPad', place: 'Ankara, Türkiye', ip: '95.10.7.112', last: '2 hafta önce' },
];

function SecuritySection() {
  const toast = useToast();
  const [cur, setCur] = useState('');
  const [next, setNext] = useState('');
  const [twoFA, setTwoFA] = useState(true);
  const [alerts, setAlerts] = useState(true);
  const [sessions, setSessions] = useState(initialSessions);

  return (
    <>
      <SettingsCard title="Parola" description="Güçlü ve başka yerde kullanmadığınız bir parola seçin."
        footer={<>
          <span className="text-footnote text-label-secondary">Son değişiklik: 3 ay önce</span>
          <Button disabled={!cur || next.length < 8} onClick={() => { setCur(''); setNext(''); toast({ title: 'Parola güncellendi' }); }}>Parolayı güncelle</Button>
        </>}>
        <div className="grid gap-5 sm:grid-cols-2">
          <PasswordInput label="Mevcut parola" value={cur} onChange={setCur} />
          <PasswordInput label="Yeni parola" meter value={next} onChange={setNext} />
        </div>
      </SettingsCard>

      <SettingsCard title="Giriş güvenliği">
        <div className="flex flex-col divide-y divide-separator">
          <div className="flex items-start gap-4 pb-4">
            <ShieldCheck className="mt-0.5 size-5 shrink-0 text-label-tertiary" strokeWidth={1.5} />
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-2 text-subheadline font-medium">İki adımlı doğrulama {twoFA && <Badge tone="success" dot>Etkin</Badge>}</p>
              <p className="text-footnote text-label-secondary">Girişte doğrulayıcı uygulamadan 6 haneli kod istenir.</p>
            </div>
            <Switch label="İki adımlı doğrulama" checked={twoFA} onChange={(v) => { setTwoFA(v); toast({ title: v ? 'İki adımlı doğrulama açıldı' : 'İki adımlı doğrulama kapatıldı', tone: v ? 'success' : 'warning' }); }} />
          </div>
          <div className="flex items-start gap-4 pt-4">
            <ShieldAlert className="mt-0.5 size-5 shrink-0 text-label-tertiary" strokeWidth={1.5} />
            <div className="min-w-0 flex-1">
              <p className="text-subheadline font-medium">Yeni cihaz uyarıları</p>
              <p className="text-footnote text-label-secondary">Tanınmayan bir cihazdan giriş olduğunda e-posta gönder.</p>
            </div>
            <Switch label="Yeni cihaz uyarıları" checked={alerts} onChange={setAlerts} />
          </div>
        </div>
      </SettingsCard>

      <SettingsCard title="Aktif oturumlar" description="Hesabınıza şu anda giriş yapılmış cihazlar."
        footer={<>
          <span className="text-footnote text-label-secondary">{sessions.length} oturum</span>
          <Button variant="gray" destructive icon={LogOut} disabled={sessions.length < 2}
            onClick={() => { setSessions((s) => s.filter((x) => x.current)); toast({ title: 'Diğer oturumlar kapatıldı' }); }}>Diğer tüm oturumları kapat</Button>
        </>}>
        <ul className="-my-1 divide-y divide-separator">
          {sessions.map((s) => {
            const I = deviceIcon[s.device];
            return (
              <li key={s.id} className="flex items-center gap-4 py-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-md border border-separator bg-bg-grouped"><I className="size-[18px] text-label-secondary" strokeWidth={1.5} /></span>
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-2 text-subheadline font-medium">{s.name}{s.current && <Badge tone="accent">Bu cihaz</Badge>}</p>
                  <p className="truncate text-footnote text-label-secondary">{s.place} · <span className="font-mono">{s.ip}</span> · {s.last}</p>
                </div>
                {!s.current && <Button variant="plain" size="sm" onClick={() => { setSessions((x) => x.filter((y) => y.id !== s.id)); toast({ title: 'Oturum kapatıldı', message: s.name }); }}>Kapat</Button>}
              </li>
            );
          })}
        </ul>
      </SettingsCard>
    </>
  );
}

/* ───────── API anahtarları ───────── */

type ApiKey = { id: string; name: string; prefix: string; scope: 'read' | 'write' | 'admin'; created: string; used: string };
const scopeLabel = { read: 'Okuma', write: 'Okuma-yazma', admin: 'Tam yetki' };

function ApiSection() {
  const toast = useToast();
  const [keys, setKeys] = useState<ApiKey[]>([
    { id: 'k1', name: 'Üretim sunucusu', prefix: 'sk_live_4f2a', scope: 'write', created: '12 Eki 2026', used: '3 dk önce' },
    { id: 'k2', name: 'Raporlama betiği', prefix: 'sk_live_9c01', scope: 'read', created: '2 Kas 2026', used: 'Dün' },
    { id: 'k3', name: 'Yerel geliştirme', prefix: 'sk_test_77be', scope: 'admin', created: '28 Kas 2026', used: 'Hiç' },
  ]);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [scope, setScope] = useState<ApiKey['scope']>('read');
  const [created, setCreated] = useState<string | null>(null);

  const create = () => {
    const secret = `sk_live_${Math.random().toString(36).slice(2, 10)}${Math.random().toString(36).slice(2, 14)}`;
    setKeys((k) => [{ id: secret, name: name || 'Adsız anahtar', prefix: secret.slice(0, 12), scope, created: '15 Ara 2026', used: 'Hiç' }, ...k]);
    setCreated(secret);
  };
  const close = () => { setOpen(false); setCreated(null); setName(''); setScope('read'); };

  return (
    <>
      <SettingsCard title="API anahtarları" description="Sunucularınızın eskepe API'sine erişmesi için gizli anahtarlar. Anahtarı kimseyle paylaşmayın."
        footer={<>
          <span className="text-footnote text-label-secondary">{keys.length} anahtar · en çok 10</span>
          <Button icon={Plus} onClick={() => setOpen(true)}>Yeni anahtar oluştur</Button>
        </>}>
        <div className="-mx-5 overflow-x-auto sm:-mx-6">
          <table className="w-full min-w-[560px] text-left">
            <thead>
              <tr className="border-y border-separator bg-bg-grouped text-footnote text-label-secondary">
                <th className="py-2 pl-5 font-medium sm:pl-6">Ad</th><th className="px-3 py-2 font-medium">Anahtar</th><th className="px-3 py-2 font-medium">Yetki</th>
                <th className="px-3 py-2 font-medium">Son kullanım</th><th className="py-2 pr-5 sm:pr-6" />
              </tr>
            </thead>
            <tbody>
              {keys.map((k) => (
                <tr key={k.id} className="border-b border-separator last:border-0">
                  <td className="py-3 pl-5 sm:pl-6"><p className="text-subheadline font-medium">{k.name}</p><p className="text-caption1 text-label-tertiary">{k.created}</p></td>
                  <td className="px-3 py-3 font-mono text-footnote text-label-secondary">{k.prefix}••••••••</td>
                  <td className="px-3 py-3"><Badge tone={k.scope === 'admin' ? 'warning' : 'gray'}>{scopeLabel[k.scope]}</Badge></td>
                  <td className="px-3 py-3 text-footnote text-label-secondary">{k.used}</td>
                  <td className="py-3 pr-5 text-right sm:pr-6">
                    <Button variant="plain" size="sm" destructive icon={Trash2} onClick={() => {
                      setKeys((s) => s.filter((x) => x.id !== k.id));
                      toast({ title: 'Anahtar iptal edildi', message: k.name, action: { label: 'Geri al', onClick: () => setKeys((s) => [k, ...s]) } });
                    }}>İptal et</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SettingsCard>

      <Modal open={open} onClose={close} title={created ? 'Anahtar oluşturuldu' : 'Yeni API anahtarı'}
        footer={created ? <Button onClick={close}>Tamam, kaydettim</Button> : <><Button variant="gray" onClick={close}>Vazgeç</Button><Button onClick={create}>Oluştur</Button></>}>
        {created ? (
          <div className="flex flex-col gap-4">
            <Banner tone="warning" icon={TriangleAlert} title="Bu anahtarı şimdi kopyalayın">Güvenliğiniz için anahtarın tamamı bir daha gösterilmeyecek.</Banner>
            <CopyField value={created} />
          </div>
        ) : (
          <div className="flex flex-col gap-5">
            <TextField label="Anahtar adı" placeholder="Ör. Üretim sunucusu" value={name} onChange={setName} autoFocus />
            <div className="flex flex-col gap-2">
              <span className="text-subheadline font-medium">Yetki</span>
              <RadioGroup label="Yetki" value={scope} onChange={setScope} options={[
                { value: 'read', label: 'Okuma', description: 'Sipariş, ürün ve raporları okuyabilir.' },
                { value: 'write', label: 'Okuma-yazma', description: 'Kayıt oluşturup güncelleyebilir.' },
                { value: 'admin', label: 'Tam yetki', description: 'Kullanıcı ve faturalama dahil her şey.' },
              ]} />
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}

/* ───────── Bildirimler ───────── */

const channels = ['email', 'push', 'sms'] as const;
const channelLabel = { email: 'E-posta', push: 'Anlık', sms: 'SMS' };
const events = [
  { k: 'orders', title: 'Yeni sipariş', desc: 'Her yeni siparişte' },
  { k: 'stock', title: 'Stok uyarısı', desc: 'Ürün 10 adedin altına inince' },
  { k: 'returns', title: 'İade talepleri', desc: 'Müşteri iade açtığında' },
  { k: 'security', title: 'Güvenlik', desc: 'Yeni cihaz, parola değişikliği' },
  { k: 'product', title: 'Ürün haberleri', desc: 'Yeni özellikler ve ipuçları' },
];

function NotificationsSection() {
  const toast = useToast();
  const [m, setM] = useState<Record<string, boolean>>({
    'orders:email': true, 'orders:push': true, 'stock:email': true, 'stock:push': true, 'stock:sms': true,
    'returns:email': true, 'security:email': true, 'security:sms': true, 'product:email': false,
  });
  const [digest, setDigest] = useState<'instant' | 'daily' | 'weekly'>('daily');
  const [quiet, setQuiet] = useState(true);
  const toggleAll = (c: string) => {
    const on = events.every((e) => m[`${e.k}:${c}`]);
    setM((s) => ({ ...s, ...Object.fromEntries(events.map((e) => [`${e.k}:${c}`, !on])) }));
  };

  return (
    <>
      <SettingsCard title="Bildirim tercihleri" description="Hangi olayın hangi kanaldan size ulaşacağını seçin."
        footer={<>
          <span className="text-footnote text-label-secondary">Güvenlik bildirimleri e-postadan kapatılamaz.</span>
          <Button onClick={() => toast({ title: 'Tercihler kaydedildi' })}>Kaydet</Button>
        </>}>
        <div className="-mx-5 overflow-x-auto sm:-mx-6">
          <table className="w-full min-w-[480px] text-left">
            <thead>
              <tr className="border-y border-separator bg-bg-grouped text-footnote text-label-secondary">
                <th className="py-2 pl-5 font-medium sm:pl-6">Olay</th>
                {channels.map((c) => (
                  <th key={c} className="w-24 px-3 py-2 text-center font-medium">
                    <button type="button" onClick={() => toggleAll(c)} className="hover:text-label" title="Tümünü aç / kapat">{channelLabel[c]}</button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {events.map((e) => (
                <tr key={e.k} className="border-b border-separator last:border-0">
                  <td className="py-3 pl-5 sm:pl-6"><p className="text-subheadline font-medium">{e.title}</p><p className="text-footnote text-label-secondary">{e.desc}</p></td>
                  {channels.map((c) => {
                    const key = `${e.k}:${c}`;
                    const locked = e.k === 'security' && c === 'email';
                    return (
                      <td key={c} className={cn('px-3 py-3 text-center', locked && 'opacity-50')}>
                        <span className="inline-flex"><Checkbox checked={!!m[key] || locked} onChange={(v) => !locked && setM((s) => ({ ...s, [key]: v }))} label={undefined} /></span>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SettingsCard>

      <SettingsCard title="Özet e-postası" description="Bildirimleri tek tek yerine toplu almak için.">
        <RadioGroup variant="card" label="Özet sıklığı" value={digest} onChange={setDigest} options={[
          { value: 'instant', label: 'Anında', description: 'Her olayda ayrı e-posta' },
          { value: 'daily', label: 'Günlük', description: 'Her sabah 09:00' },
          { value: 'weekly', label: 'Haftalık', description: 'Pazartesi 09:00' },
        ]} />
        <Hr />
        <div className="flex items-start gap-4">
          <div className="min-w-0 flex-1">
            <p className="text-subheadline font-medium">Sessiz saatler</p>
            <p className="text-footnote text-label-secondary">22:00–08:00 arası anlık bildirim ve SMS gönderme (güvenlik hariç).</p>
          </div>
          <Switch label="Sessiz saatler" checked={quiet} onChange={setQuiet} />
        </div>
      </SettingsCard>
    </>
  );
}

/* ───────── Plan ve kullanım ───────── */

function BillingSection() {
  const toast = useToast();
  const usage = [
    { label: 'API istekleri', used: 812_400, limit: 1_000_000, fmt: (n: number) => n.toLocaleString('tr-TR') },
    { label: 'Depolama', used: 14.2, limit: 20, fmt: (n: number) => `${n.toLocaleString('tr-TR')} GB` },
    { label: 'Ekip üyeleri', used: 4, limit: 5, fmt: (n: number) => String(n) },
    { label: 'Ürün sayısı', used: 1_284, limit: 5_000, fmt: (n: number) => n.toLocaleString('tr-TR') },
  ];
  const invoices = [
    { no: 'INV-2026-012', date: '1 Ara 2026', amount: '₺490', status: 'Ödendi' },
    { no: 'INV-2026-011', date: '1 Kas 2026', amount: '₺490', status: 'Ödendi' },
    { no: 'INV-2026-010', date: '1 Eki 2026', amount: '₺490', status: 'Ödendi' },
  ];
  return (
    <>
      <SettingsCard title="Mevcut plan"
        footer={<>
          <span className="text-footnote text-label-secondary">Sonraki ödeme: 1 Ocak 2027 · Visa •••• 4242</span>
          <div className="flex gap-2"><Button variant="gray" onClick={() => toast({ title: 'Ödeme yöntemi düzenleyici yakında', tone: 'info' })}>Ödeme yöntemi</Button><Button icon={Sparkles} onClick={() => toast({ title: 'Kurumsal plan için satış ekibi sizi arayacak', tone: 'info' })}>Planı yükselt</Button></div>
        </>}>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="flex items-center gap-2 text-title2 font-semibold">Pro <Badge tone="accent">Aylık</Badge></p>
            <p className="mt-1 text-subheadline text-label-secondary">5 kullanıcı, 1 milyon API isteği ve 20 GB depolama.</p>
          </div>
          <p className="text-title1 font-semibold tabular-nums">₺490<span className="text-subheadline font-normal text-label-secondary"> /ay</span></p>
        </div>
      </SettingsCard>

      <SettingsCard title="Kullanım" description="Bu fatura dönemi: 1–31 Aralık 2026">
        <div className="grid gap-5 sm:grid-cols-2">
          {usage.map((u) => {
            const pct = Math.round((u.used / u.limit) * 100);
            return (
              <div key={u.label}>
                <div className="mb-2 flex items-baseline justify-between gap-2">
                  <span className="text-subheadline font-medium">{u.label}</span>
                  <span className="text-footnote text-label-secondary tabular-nums">{u.fmt(u.used)} / {u.fmt(u.limit)}</span>
                </div>
                <Progress value={pct} tone={pct >= 80 ? 'warning' : 'accent'} />
                {pct >= 80 && <p className="mt-1.5 text-footnote text-warning">Sınırın %{pct}'ine ulaştınız.</p>}
              </div>
            );
          })}
        </div>
      </SettingsCard>

      <SettingsCard title="Faturalar">
        <ul className="-my-1 divide-y divide-separator">
          {invoices.map((i) => (
            <li key={i.no} className="flex items-center gap-4 py-3">
              <span className="min-w-0 flex-1"><span className="block font-mono text-footnote">{i.no}</span><span className="text-footnote text-label-secondary">{i.date}</span></span>
              <span className="text-subheadline font-medium tabular-nums">{i.amount}</span>
              <Badge tone="success" dot>{i.status}</Badge>
              <Button variant="plain" size="sm" icon={Download} onClick={() => toast({ title: `${i.no}.pdf indiriliyor`, tone: 'info' })}>PDF</Button>
            </li>
          ))}
        </ul>
      </SettingsCard>
    </>
  );
}
