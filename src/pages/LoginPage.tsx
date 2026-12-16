import { useEffect, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft, BarChart3, Building2, CheckCircle2, Eye, EyeOff, Fingerprint, KeyRound, Lock, Mail, MailCheck, MapPinned, ShieldCheck, Users, type LucideIcon,
} from 'lucide-react';
import { BrandLoader, Button, Checkbox, OtpInput, TextField } from '@/components/ui';
import { BrandMark } from '@/layout/Shell';
import { cn } from '@/lib/cn';
import { useLoader, wait } from '@/lib/loader';
import { useToast } from '@/lib/toast';

/**
 * Giriş akışı (mock): giriş → iki adımlı doğrulama → panel; ayrıca şifre sıfırlama.
 * Hiçbir alan zorunlu değil — boş bırakıp devam edilebilir. Gerçek API'ye geçince
 * her adımdaki `wait` çağrısı ilgili istekle değiştirilir.
 */
type Step = 'signin' | 'otp' | 'forgot' | 'sent' | 'reset' | 'done';

export function LoginPage() {
  const nav = useNavigate();
  const toast = useToast();
  const { track } = useLoader();
  const [step, setStep] = useState<Step>('signin');
  const [busy, setBusy] = useState(false);
  const [email, setEmail] = useState('');
  const [pass, setPass] = useState('');
  const [show, setShow] = useState(false);
  const [remember, setRemember] = useState(true);
  const [code, setCode] = useState('');
  const [backup, setBackup] = useState(false);
  const [trust, setTrust] = useState(true);
  const [p1, setP1] = useState('');
  const [p2, setP2] = useState('');
  const mail = email || 'demo@eskepe.com';

  /** Düğmede kısa bir bekleme, sonra sonraki adım. */
  const go = async (next: Step, ms = 700) => { setBusy(true); await wait(ms); setBusy(false); setStep(next); };
  const finish = async () => {
    setBusy(true);
    await track(wait(1800), 'Paneliniz hazırlanıyor');
    toast({ title: 'Hoş geldiniz', message: mail });
    nav('/');
  };

  // 6 hane girilince kendiliğinden doğrula
  useEffect(() => { if (step === 'otp' && !backup && code.length === 6 && !busy) void finish(); }, [code]);

  return (
    <div className="grid min-h-screen bg-bg-grouped lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      {/* Sol: form */}
      <div className="flex min-h-screen flex-col px-6 py-6 sm:px-10">
        <div className="flex items-center gap-2">
          <BrandMark size={28} />
          <span className="text-headline font-semibold tracking-tight">eskepe</span>
        </div>

        <div className="mx-auto flex w-full max-w-[380px] flex-1 flex-col justify-center py-10">
          <div key={step} className="animate-pop-in">
            {step === 'signin' && (
              <form onSubmit={(e) => { e.preventDefault(); void go('otp'); }} noValidate>
                <Title title="Tekrar hoş geldin" sub="eskepe yönetim paneline giriş yap." />
                <div className="grid grid-cols-2 gap-2">
                  <Button type="button" variant="gray" size="lg" icon={Fingerprint} onClick={() => void go('otp', 500)}>Geçiş anahtarı</Button>
                  <Button type="button" variant="gray" size="lg" icon={Building2} onClick={() => void go('otp', 500)}>Kurumsal SSO</Button>
                </div>
                <Divider>veya e-posta ile</Divider>
                <div className="flex flex-col gap-4">
                  <TextField label="E-posta" type="email" autoComplete="email" icon={Mail} value={email} onChange={setEmail} placeholder="demo@eskepe.com" />
                  <TextField label="Şifre" type={show ? 'text' : 'password'} autoComplete="current-password" icon={Lock} value={pass} onChange={setPass} placeholder="••••••••"
                    trailing={<button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? 'Şifreyi gizle' : 'Şifreyi göster'} className="text-label-tertiary hover:text-label">{show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}</button>} />
                  <div className="flex items-center justify-between">
                    <Checkbox checked={remember} onChange={setRemember} label="Beni hatırla" />
                    <LinkBtn onClick={() => setStep('forgot')}>Şifremi unuttum</LinkBtn>
                  </div>
                  <Button type="submit" size="lg" full loading={busy}>Giriş yap</Button>
                </div>
                <DemoNote>Demo: alanları boş bırakıp doğrudan giriş yapabilirsin.</DemoNote>
              </form>
            )}

            {step === 'otp' && (
              <form onSubmit={(e) => { e.preventDefault(); void finish(); }} noValidate>
                <Back onClick={() => { setStep('signin'); setCode(''); }} />
                <Title icon={ShieldCheck} title="İki adımlı doğrulama"
                  sub={backup ? 'Hesabını oluştururken kaydettiğin yedek kodlardan birini gir.' : 'Doğrulama uygulamandaki 6 haneli kodu gir.'} />
                <div className="flex flex-col gap-4">
                  {backup ? (
                    <TextField label="Yedek kod" icon={KeyRound} value={code} onChange={setCode} placeholder="XXXX-XXXX" autoFocus />
                  ) : (
                    <div className="flex justify-center"><OtpInput value={code} onChange={setCode} separatorAfter={3} /></div>
                  )}
                  <Checkbox checked={trust} onChange={setTrust} label="Bu cihazda 30 gün boyunca sorma" />
                  <Button type="submit" size="lg" full loading={busy}>Doğrula</Button>
                  <div className="flex items-center justify-between text-subheadline">
                    <Resend label="Kodu SMS ile gönder" onSend={() => toast({ title: 'Kod gönderildi', message: '+90 5•• ••• •• 42', tone: 'info' })} />
                    <LinkBtn onClick={() => { setBackup((b) => !b); setCode(''); }}>{backup ? 'Uygulama kodu kullan' : 'Yedek kod kullan'}</LinkBtn>
                  </div>
                </div>
                <DemoNote>Demo: herhangi bir kod çalışır, boş da bırakabilirsin.{' '}
                  <LinkBtn onClick={() => setCode('428913')}>Kodu doldur</LinkBtn>
                </DemoNote>
              </form>
            )}

            {step === 'forgot' && (
              <form onSubmit={(e) => { e.preventDefault(); void go('sent'); }} noValidate>
                <Back onClick={() => setStep('signin')} />
                <Title icon={KeyRound} title="Şifreni sıfırla" sub="Hesabına bağlı e-posta adresini gir, sana bir sıfırlama bağlantısı gönderelim." />
                <div className="flex flex-col gap-4">
                  <TextField label="E-posta" type="email" icon={Mail} value={email} onChange={setEmail} placeholder="demo@eskepe.com" autoFocus />
                  <Button type="submit" size="lg" full loading={busy}>Bağlantı gönder</Button>
                </div>
              </form>
            )}

            {step === 'sent' && (
              <div>
                <Title icon={MailCheck} title="E-postanı kontrol et" sub={<>Sıfırlama bağlantısını <b className="font-semibold text-label">{mail}</b> adresine gönderdik. Bağlantı 30 dakika geçerli.</>} />
                <div className="flex flex-col gap-3">
                  <Button size="lg" full onClick={() => setStep('reset')}>Bağlantıyı aç (demo)</Button>
                  <Button size="lg" variant="gray" full onClick={() => setStep('signin')}>Girişe dön</Button>
                  <p className="text-center text-subheadline text-label-secondary">E-posta gelmedi mi? <Resend label="Tekrar gönder" onSend={() => toast({ title: 'Bağlantı yeniden gönderildi', tone: 'info' })} /></p>
                </div>
              </div>
            )}

            {step === 'reset' && (
              <form onSubmit={(e) => { e.preventDefault(); void go('done'); }} noValidate>
                <Title icon={Lock} title="Yeni şifre belirle" sub="Daha önce kullanmadığın güçlü bir şifre seç." />
                <div className="flex flex-col gap-4">
                  <TextField label="Yeni şifre" type="password" icon={Lock} value={p1} onChange={setP1} autoFocus />
                  <Strength value={p1} />
                  <TextField label="Yeni şifre (tekrar)" type="password" icon={Lock} value={p2} onChange={setP2}
                    hint={p2 && p1 !== p2 ? 'Şifreler eşleşmiyor (demo: yine de devam edebilirsin)' : undefined} />
                  <Button type="submit" size="lg" full loading={busy}>Şifreyi güncelle</Button>
                </div>
              </form>
            )}

            {step === 'done' && (
              <div className="text-center">
                <span className="mx-auto mb-5 grid size-14 place-items-center rounded-full bg-success/12 text-success"><CheckCircle2 className="size-7" strokeWidth={1.75} /></span>
                <h1 className="text-title1 font-semibold tracking-tight">Şifren güncellendi</h1>
                <p className="mt-2 mb-7 text-subheadline text-label-secondary">Diğer cihazlardaki oturumların kapatıldı. Yeni şifrenle giriş yapabilirsin.</p>
                <Button size="lg" full onClick={() => { setP1(''); setP2(''); setStep('signin'); }}>Girişe dön</Button>
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between text-footnote text-label-tertiary">
          <span>© 2026 eskepe</span>
          <span className="flex gap-4"><a className="hover:text-label" href="#">Gizlilik</a><a className="hover:text-label" href="#">Koşullar</a><a className="hover:text-label" href="#" onClick={(e) => { e.preventDefault(); nav('/'); }}>Panele dön</a></span>
        </div>
      </div>

      {/* Sağ: marka paneli (her temada koyu) */}
      <aside className="relative hidden overflow-hidden bg-[#0F1115] text-white lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div className="pointer-events-none absolute inset-0 opacity-60 [background-image:radial-gradient(rgba(255,255,255,0.09)_1px,transparent_1px)] [background-size:22px_22px]" />
        <div className="pointer-events-none absolute -top-40 -right-40 size-[520px] rounded-full bg-[#4F46E5]/25 blur-[120px]" />
        <div className="pointer-events-none absolute -bottom-48 -left-24 size-[440px] rounded-full bg-[#6366F1]/15 blur-[120px]" />

        <div className="relative flex items-center gap-2 text-footnote text-white/60">
          <span className="size-1.5 rounded-full bg-emerald-400" /> Tüm sistemler çalışıyor
        </div>

        <div className="relative">
          <BrandLoader size={64} className="text-white" label="eskepe" />
          <h2 className="mt-8 max-w-md text-[34px] leading-[1.15] font-semibold tracking-tight">Siparişten teslimata, operasyonun tek panelde.</h2>
          <p className="mt-4 max-w-md text-body text-white/60">Mağazaların, filon ve ekibin için canlı harita, görev panosu ve raporlar.</p>
          <ul className="mt-8 flex flex-col gap-3">
            {([[MapPinned, 'Canlı filo takibi ve H3 yoğunluk haritası'], [BarChart3, 'Gelir, sipariş ve dönüşüm raporları'], [Users, 'Rol bazlı yetki ve iki adımlı doğrulama']] as [LucideIcon, string][]).map(([I, t]) => (
              <li key={t} className="flex items-center gap-3 text-subheadline text-white/80">
                <span className="grid size-8 place-items-center rounded-md border border-white/10 bg-white/5"><I className="size-4" strokeWidth={1.5} /></span>{t}
              </li>
            ))}
          </ul>
        </div>

        <figure className="relative max-w-md rounded-lg border border-white/10 bg-white/5 p-5 backdrop-blur">
          <blockquote className="text-subheadline text-white/80">"Üç depo ve 18 aracı tek ekrandan yönetiyoruz; sabah toplantıları yarıya indi."</blockquote>
          <figcaption className="mt-3 text-footnote text-white/50">Operasyon müdürü · demo müşteri</figcaption>
        </figure>
      </aside>
    </div>
  );
}

function Title({ title, sub, icon: I }: { title: string; sub: ReactNode; icon?: LucideIcon }) {
  return (
    <div className="mb-7">
      {I && <span className="mb-5 grid size-11 place-items-center rounded-lg border border-separator bg-bg-grouped-secondary shadow-sm"><I className="size-5 text-accent" strokeWidth={1.75} /></span>}
      <h1 className="text-title1 font-semibold tracking-tight">{title}</h1>
      <p className="mt-1.5 text-subheadline text-label-secondary">{sub}</p>
    </div>
  );
}

function Divider({ children }: { children: ReactNode }) {
  return (
    <div className="my-5 flex items-center gap-3 text-footnote text-label-tertiary">
      <span className="h-px flex-1 bg-separator" />{children}<span className="h-px flex-1 bg-separator" />
    </div>
  );
}

function LinkBtn({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return <button type="button" onClick={onClick} className="font-medium text-accent hover:underline">{children}</button>;
}

function Back({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="mb-6 inline-flex items-center gap-1.5 text-subheadline text-label-secondary hover:text-label">
      <ArrowLeft className="size-4" strokeWidth={1.75} /> Geri
    </button>
  );
}

function DemoNote({ children }: { children: ReactNode }) {
  return <p className="mt-6 rounded-md border border-dashed border-separator px-3 py-2 text-center text-footnote text-label-secondary">{children}</p>;
}

/** Yeniden gönder: 30 sn geri sayım. */
function Resend({ label, onSend }: { label: string; onSend: () => void }) {
  const [left, setLeft] = useState(0);
  useEffect(() => {
    if (!left) return;
    const t = setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);
  return left ? (
    <span className="text-label-tertiary tabular-nums">{label} · 0:{String(left).padStart(2, '0')}</span>
  ) : (
    <LinkBtn onClick={() => { onSend(); setLeft(30); }}>{label}</LinkBtn>
  );
}

/** Şifre gücü: 4 çubuk ve kural listesi. */
function Strength({ value }: { value: string }) {
  const rules = [
    { ok: value.length >= 8, t: 'En az 8 karakter' },
    { ok: /[A-ZÇĞİÖŞÜ]/.test(value) && /[a-zçğıöşü]/.test(value), t: 'Büyük ve küçük harf' },
    { ok: /\d/.test(value), t: 'En az bir rakam' },
    { ok: /[^\w\sçğıöşüÇĞİÖŞÜ]/.test(value), t: 'En az bir sembol' },
  ];
  const score = rules.filter((r) => r.ok).length;
  const tone = ['bg-fill-secondary', 'bg-danger', 'bg-warning', 'bg-accent', 'bg-success'][score];
  return (
    <div className="-mt-1 flex flex-col gap-2.5">
      <div className="grid grid-cols-4 gap-1.5">
        {[0, 1, 2, 3].map((i) => <span key={i} className={cn('h-1 rounded-full transition-colors', i < score ? tone : 'bg-fill-secondary')} />)}
      </div>
      <ul className="grid grid-cols-2 gap-x-3 gap-y-1">
        {rules.map((r) => (
          <li key={r.t} className={cn('flex items-center gap-1.5 text-footnote', r.ok ? 'text-success' : 'text-label-tertiary')}>
            <CheckCircle2 className="size-3.5" strokeWidth={2} />{r.t}
          </li>
        ))}
      </ul>
    </div>
  );
}
