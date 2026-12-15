import { useState } from 'react';
import { Fingerprint, KeyRound, Laptop, LogOut, Mail, MapPin, Phone, Smartphone, Tablet } from 'lucide-react';
import { Avatar, Badge, Button, Card, CardHeader, ListRow, PageHeader, Section, Switch, TextField } from '@/components/ui';
import { useToast } from '@/lib/toast';

export function ProfilePage() {
  const toast = useToast();
  const [form, setForm] = useState({ name: 'Aykut Mürkit', email: 'aykut@eskepe.com', phone: '+90 555 000 00 00', city: 'İstanbul' });
  const [twoFA, setTwoFA] = useState(true);
  const [passkey, setPasskey] = useState(false);
  const set = (k: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [k]: v }));

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Profil" subtitle="Kişisel bilgiler ve hesap güvenliği" />
      <div className="grid gap-6 xl:grid-cols-[340px_1fr]">
        <div className="flex flex-col gap-6">
          <Card className="flex flex-col items-center gap-3 py-8 text-center">
            <Avatar name={form.name} size={96} status="online" />
            <div>
              <p className="text-title2 font-semibold">{form.name}</p>
              <p className="text-subheadline text-label-secondary">Kurucu · Yönetici</p>
            </div>
            <div className="flex gap-2"><Badge tone="purple">Yönetici</Badge><Badge tone="success" dot>Doğrulandı</Badge></div>
            <div className="mt-3 grid w-full grid-cols-3 gap-2">
              {[['1.284', 'Sipariş'], ['64', 'Üye'], ['3 yıl', 'Kıdem']].map(([v, l]) => (
                <div key={l} className="rounded-md bg-fill-quaternary py-3"><p className="text-headline tabular-nums">{v}</p><p className="text-caption1 text-label-secondary">{l}</p></div>
              ))}
            </div>
          </Card>
          <Section title="Aktif oturumlar" footer="Tanımadığınız bir cihaz görürseniz oturumu kapatın ve şifrenizi değiştirin.">
            <ListRow icon={Laptop} tone="accent" title="MacBook Pro" subtitle="İstanbul · Safari · Bu cihaz" trailing={<Badge tone="success">Şimdi</Badge>} />
            <ListRow icon={Smartphone} tone="green" title="iPhone 17 Pro" subtitle="İstanbul · eskepe uygulaması · 2 sa önce" />
            <ListRow icon={Tablet} tone="gray" title="iPad Air" subtitle="İzmir · Safari · 3 gün önce" trailing={<Button size="sm" variant="plain" destructive onClick={() => toast({ title: 'Oturum kapatıldı', message: 'iPad Air', tone: 'warning' })}>Kapat</Button>} />
          </Section>
        </div>
        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader title="Kişisel bilgiler" subtitle="Ekip üyeleri adınızı ve e-postanızı görebilir" />
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField label="Ad soyad" value={form.name} onChange={set('name')} />
              <TextField label="E-posta" icon={Mail} value={form.email} onChange={set('email')} />
              <TextField label="Telefon" icon={Phone} value={form.phone} onChange={set('phone')} />
              <TextField label="Şehir" icon={MapPin} value={form.city} onChange={set('city')} />
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <Button variant="gray">Vazgeç</Button>
              <Button onClick={() => toast({ title: 'Profil güncellendi' })}>Kaydet</Button>
            </div>
          </Card>
          <Section title="Güvenlik">
            <ListRow icon={KeyRound} tone="orange" title="Şifre" subtitle="Son değişiklik 42 gün önce" onClick={() => toast({ title: 'Şifre sıfırlama bağlantısı gönderildi', tone: 'info' })} chevron />
            <ListRow icon={Fingerprint} tone="success" title="İki adımlı doğrulama" subtitle="Doğrulayıcı uygulama" trailing={<Switch checked={twoFA} onChange={setTwoFA} label="İki adımlı doğrulama" />} />
            <ListRow icon={KeyRound} tone="accent" title="Geçiş anahtarı (passkey)" subtitle="Face ID / Touch ID ile giriş" trailing={<Switch checked={passkey} onChange={setPasskey} label="Geçiş anahtarı" />} />
          </Section>
          <Section>
            <ListRow icon={LogOut} tone="danger" title="Tüm cihazlarda çıkış yap" destructive onClick={() => toast({ title: 'Diğer oturumlar kapatıldı', tone: 'warning' })} />
          </Section>
        </div>
      </div>
    </div>
  );
}
