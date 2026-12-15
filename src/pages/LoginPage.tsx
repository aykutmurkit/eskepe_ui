import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { Button, Checkbox, TextField } from '@/components/ui';
import { BrandMark } from '@/layout/Shell';
import { useToast } from '@/lib/toast';

/** Giriş: renkli zemin üstünde cam kart. Demo — herhangi bir geçerli e-posta ve 6+ karakter şifre kabul edilir. */
export function LoginPage() {
  const nav = useNavigate();
  const toast = useToast();
  const [email, setEmail] = useState('');
  const [pass, setPass] = useState('');
  const [show, setShow] = useState(false);
  const [remember, setRemember] = useState(true);
  const [tried, setTried] = useState(false);
  const [loading, setLoading] = useState(false);
  const emailErr = tried && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? 'Geçerli bir e-posta girin' : undefined;
  const passErr = tried && pass.length < 6 ? 'Şifre en az 6 karakter olmalı' : undefined;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || pass.length < 6) return;
    setLoading(true);
    setTimeout(() => { setLoading(false); toast({ title: 'Hoş geldiniz', message: email }); nav('/'); }, 900);
  };

  return (
    <div className="relative grid min-h-screen place-items-center overflow-hidden p-4">
      <div className="absolute inset-0 -z-10 bg-bg-grouped [background-image:radial-gradient(var(--separator)_1px,transparent_1px)] [background-size:20px_20px]" />
      <form onSubmit={submit} noValidate className="w-full max-w-sm animate-pop-in rounded-lg border border-separator bg-bg-grouped-secondary p-7 shadow-md">
        <div className="mb-6 flex flex-col items-center gap-3 text-center">
          <BrandMark size={36} />
          <div>
            <h1 className="text-title2 font-semibold">Oturum açın</h1>
            <p className="mt-1 text-subheadline text-label-secondary">eskepe yönetim paneline devam edin</p>
          </div>
        </div>
        <div className="flex flex-col gap-4">
          <TextField label="E-posta" type="email" autoComplete="email" icon={Mail} value={email} onChange={setEmail} error={emailErr} placeholder="ad@ornek.com" />
          <TextField label="Şifre" type={show ? 'text' : 'password'} autoComplete="current-password" icon={Lock} value={pass} onChange={setPass} error={passErr}
            trailing={<button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? 'Şifreyi gizle' : 'Şifreyi göster'} className="text-label-secondary">{show ? <EyeOff className="size-[18px]" /> : <Eye className="size-[18px]" />}</button>} />
          <div className="flex items-center justify-between">
            <Checkbox checked={remember} onChange={setRemember} label="Beni hatırla" />
            <button type="button" className="text-subheadline text-accent" onClick={() => toast({ title: 'Sıfırlama bağlantısı gönderildi', tone: 'info' })}>Şifremi unuttum</button>
          </div>
          <Button type="submit" size="lg" full loading={loading}>Giriş yap</Button>
          <Button type="button" variant="gray" size="lg" full onClick={() => nav('/')}>Panele dön</Button>
        </div>
      </form>
    </div>
  );
}
