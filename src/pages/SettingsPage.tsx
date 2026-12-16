import { useState } from 'react';
import { Bell, Check, CreditCard, Eye, Globe, Mail, Monitor, Moon, Palette, Plug, Smartphone, Store, Sun, Sunset, Trash2, Truck, Webhook } from 'lucide-react';
import { Alert, Button, Card, CardHeader, ListRow, PageHeader, Section, Segmented, Select, Slider, Switch, TextField } from '@/components/ui';
import { accents, useTheme, type AccentKey, type ColorMode } from '@/lib/theme';
import { cn } from '@/lib/cn';
import { useToast } from '@/lib/toast';

type Tab = 'general' | 'appearance' | 'notifications' | 'integrations';

export function SettingsPage() {
  const [tab, setTab] = useState<Tab>('general');
  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6">
      <PageHeader title="Ayarlar" subtitle="Mağaza, görünüm ve bildirim tercihleri" />
      <div className="overflow-x-auto">
        <Segmented<Tab> value={tab} onChange={setTab} className="min-w-[480px]" options={[
          { value: 'general', label: 'Genel' }, { value: 'appearance', label: 'Görünüm' }, { value: 'notifications', label: 'Bildirimler' }, { value: 'integrations', label: 'Entegrasyonlar' },
        ]} />
      </div>
      {tab === 'general' && <General />}
      {tab === 'appearance' && <Appearance />}
      {tab === 'notifications' && <Notifications />}
      {tab === 'integrations' && <Integrations />}
    </div>
  );
}

function General() {
  const toast = useToast();
  const [name, setName] = useState('eskepe Store');
  const [domain, setDomain] = useState('magaza.eskepe.com');
  const [currency, setCurrency] = useState('TRY');
  const [lang, setLang] = useState('tr');
  const [del, setDel] = useState(false);
  return (
    <>
      <Card>
        <CardHeader title="Mağaza" subtitle="Müşterilerin gördüğü temel bilgiler" />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Mağaza adı" icon={Store} value={name} onChange={setName} />
          <TextField label="Alan adı" icon={Globe} value={domain} onChange={setDomain} hint="DNS kaydı doğrulandı" />
          <Select label="Para birimi" value={currency} onChange={setCurrency} options={[{ value: 'TRY', label: 'Türk lirası (₺)' }, { value: 'EUR', label: 'Euro (€)' }, { value: 'USD', label: 'ABD doları ($)' }]} />
          <Select label="Dil" value={lang} onChange={setLang} options={[{ value: 'tr', label: 'Türkçe' }, { value: 'en', label: 'English' }, { value: 'de', label: 'Deutsch' }]} />
        </div>
        <div className="mt-5 flex justify-end"><Button onClick={() => toast({ title: 'Ayarlar kaydedildi' })}>Kaydet</Button></div>
      </Card>
      <Section title="Mağaza işlemleri">
        <ListRow icon={CreditCard} tone="success" title="Ödeme yöntemleri" value="3 etkin" to="/settings" />
        <ListRow icon={Truck} tone="orange" title="Kargo ve teslimat" value="2 firma" to="/settings" />
        <ListRow icon={Mail} tone="accent" title="E-posta şablonları" to="/settings" />
      </Section>
      <Section title="Tehlikeli bölge" footer="Mağaza silinirse tüm siparişler, ürünler ve müşteri verileri kalıcı olarak kaldırılır.">
        <ListRow icon={Trash2} tone="danger" title="Mağazayı sil" destructive onClick={() => setDel(true)} />
      </Section>
      <Alert open={del} onClose={() => setDel(false)} destructive title="Mağaza silinsin mi?" message="Bu işlem geri alınamaz." confirmLabel="Sil"
        onConfirm={() => toast({ title: 'Bu bir demo — hiçbir şey silinmedi', tone: 'info' })} />
    </>
  );
}

function Appearance() {
  const { colorMode, setColorMode, accent, setAccent, resolved, colorBlind, setColorBlind } = useTheme();
  const [density, setDensity] = useState(50);
  const modes: { value: ColorMode; label: string; icon: typeof Sun }[] = [
    { value: 'light', label: 'Açık', icon: Sun }, { value: 'warm', label: 'Gece', icon: Sunset }, { value: 'dark', label: 'Koyu', icon: Moon }, { value: 'system', label: 'Sistem', icon: Monitor },
  ];
  // Önizleme renkleri: zemin, kart, kenarlık
  const pv = (v: ColorMode) => v === 'dark' ? ['#0F1115', '#16181D', '#262A31'] : v === 'warm' ? ['#F4F1E8', '#FAF8F2', '#E7E2D6'] : ['#F8F9FA', '#FFFFFF', '#E5E7EB'];
  return (
    <>
      <Card>
        <CardHeader title="Görünüm" subtitle="Panel genelinde geçerli" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {modes.map((m) => (
            <button key={m.value} type="button" onClick={() => setColorMode(m.value)} className="pressable flex flex-col items-center gap-2">
              <span className={cn('relative h-24 w-full overflow-hidden rounded-lg border', colorMode === m.value ? 'border-accent ring-3 ring-accent/15' : 'border-separator')}
                style={{ background: m.value === 'system' ? 'linear-gradient(90deg,#F8F9FA 50%,#0F1115 50%)' : pv(m.value)[0] }}>
                <span className="absolute top-3 bottom-3 left-3 w-8 rounded-xs border" style={{ background: pv(m.value === 'system' ? 'light' : m.value)[1], borderColor: pv(m.value === 'system' ? 'light' : m.value)[2] }} />
                <span className="absolute top-3 right-3 left-14 h-12 rounded-xs border" style={{ background: pv(m.value === 'system' ? 'dark' : m.value)[1], borderColor: pv(m.value === 'system' ? 'dark' : m.value)[2] }} />
              </span>
              <span className="inline-flex items-center gap-1.5 text-subheadline"><m.icon className="size-4 text-label-tertiary" strokeWidth={1.5} />{m.label}</span>
            </button>
          ))}
        </div>
      </Card>
      <Card>
        <CardHeader title="Erişilebilirlik" />
        <div className="flex items-center gap-3">
          <Eye className="size-4 text-label-secondary" strokeWidth={1.75} />
          <span className="flex-1 text-subheadline font-medium">Renk Körlüğü</span>
          <Switch checked={colorBlind} onChange={setColorBlind} label="Renk Körlüğü" />
        </div>
      </Card>
      <Card>
        <CardHeader title="Marka rengi" subtitle="Bağlantılar, odak halkası, seçili öğeler ve grafikler. Ana butonlar antrasit kalır." />
        <div className="flex flex-wrap gap-3">
          {(Object.keys(accents) as AccentKey[]).map((k) => (
            <button key={k} type="button" onClick={() => setAccent(k)} className="pressable flex flex-col items-center gap-1.5">
              <span className={cn('grid size-9 place-items-center rounded-md', accent === k && 'ring-2 ring-offset-2 ring-offset-bg-grouped-secondary')}
                style={{ background: accents[k][resolved], ['--tw-ring-color' as string]: accents[k][resolved] }}>
                {accent === k && <Check className="size-4 text-on-accent" strokeWidth={2.5} />}
              </span>
              <span className="text-caption1 text-label-secondary">{accents[k].name}</span>
            </button>
          ))}
        </div>
      </Card>
      <Card>
        <CardHeader title="Tablo yoğunluğu" subtitle={density < 34 ? 'Sıkı' : density < 67 ? 'Normal' : 'Rahat'} />
        <Slider value={density} onChange={setDensity} label="Tablo yoğunluğu" />
      </Card>
    </>
  );
}

function Notifications() {
  const [s, setS] = useState({ orders: true, stock: true, users: false, security: true, weekly: true, push: true, sms: false });
  const t = (k: keyof typeof s) => ({ checked: s[k], onChange: (v: boolean) => setS((x) => ({ ...x, [k]: v })) });
  return (
    <>
      <Section title="Olaylar" footer="Güvenlik uyarıları her zaman e-posta ile de gönderilir.">
        <ListRow icon={Bell} tone="accent" title="Yeni sipariş" trailing={<Switch label="Yeni sipariş" {...t('orders')} />} />
        <ListRow icon={Store} tone="orange" title="Stok uyarısı" subtitle="10 adedin altına düşünce" trailing={<Switch label="Stok uyarısı" {...t('stock')} />} />
        <ListRow icon={Palette} tone="purple" title="Yeni üye" trailing={<Switch label="Yeni üye" {...t('users')} />} />
        <ListRow icon={Bell} tone="danger" title="Güvenlik" trailing={<Switch label="Güvenlik" {...t('security')} />} />
      </Section>
      <Section title="Kanallar">
        <ListRow icon={Mail} tone="accent" title="Haftalık özet e-postası" trailing={<Switch label="Haftalık özet" {...t('weekly')} />} />
        <ListRow icon={Smartphone} tone="green" title="Anlık bildirim" trailing={<Switch label="Anlık bildirim" {...t('push')} />} />
        <ListRow icon={Smartphone} tone="gray" title="SMS" trailing={<Switch label="SMS" {...t('sms')} />} />
      </Section>
    </>
  );
}

function Integrations() {
  const toast = useToast();
  const [on, setOn] = useState<Record<string, boolean>>({ stripe: true, slack: true, mailchimp: false, analytics: true, webhook: false });
  const list = [
    { k: 'stripe', name: 'Stripe', desc: 'Kart ve Apple Pay ile ödeme', color: '#635BFF' },
    { k: 'slack', name: 'Slack', desc: 'Sipariş bildirimlerini kanala gönder', color: '#4A154B' },
    { k: 'mailchimp', name: 'Mailchimp', desc: 'Bülten aboneliklerini eşitle', color: '#FFE01B' },
    { k: 'analytics', name: 'Analitik', desc: 'Ziyaret ve dönüşüm izleme', color: '#F9AB00' },
  ];
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        {list.map((i) => (
          <Card key={i.k} className="flex items-start gap-4">
            <span className="grid size-9 shrink-0 place-items-center rounded-md font-semibold text-white" style={{ background: i.color, color: i.k === 'mailchimp' ? '#000' : '#fff' }}>{i.name[0]}</span>
            <div className="min-w-0 flex-1">
              <p className="text-headline font-semibold">{i.name}</p>
              <p className="text-footnote text-label-secondary">{i.desc}</p>
            </div>
            <Switch label={i.name} checked={on[i.k]!} onChange={(v) => { setOn((s) => ({ ...s, [i.k]: v })); toast({ title: `${i.name} ${v ? 'bağlandı' : 'bağlantısı kesildi'}`, tone: v ? 'success' : 'warning' }); }} />
          </Card>
        ))}
      </div>
      <Section title="Geliştirici">
        <ListRow icon={Webhook} tone="indigo" title="Webhook'lar" value="0 uç nokta" onClick={() => toast({ title: 'Webhook düzenleyici yakında', tone: 'info' })} chevron />
        <ListRow icon={Plug} tone="gray" title="API anahtarları" value="2 etkin" onClick={() => toast({ title: 'API anahtarları', message: 'Anahtarlar yalnız sunucuda tutulur.', tone: 'info' })} chevron />
      </Section>
    </>
  );
}
