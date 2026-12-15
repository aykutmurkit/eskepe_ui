import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Home, Lock, LogIn, RotateCw, SearchX, ServerCrash, ShieldOff } from 'lucide-react';
import { Button, Card } from '@/components/ui';

function Status({ icon: I, code, title, message, extra, actions }: { icon: typeof Home; code: string; title: string; message: string; extra?: React.ReactNode; actions?: React.ReactNode }) {
  const nav = useNavigate();
  return (
    <div className="grid min-h-[60vh] place-items-center">
      <Card className="flex w-full max-w-md flex-col items-center gap-4 px-8 py-12 text-center">
        <span className="grid size-12 place-items-center rounded-lg border border-separator bg-bg-grouped-secondary shadow-sm"><I className="size-6 text-label-tertiary" strokeWidth={1.5} /></span>
        <p className="text-footnote font-semibold text-label-secondary tabular-nums">{code}</p>
        <div>
          <h1 className="text-title2 font-semibold">{title}</h1>
          <p className="mt-2 text-subheadline text-label-secondary">{message}</p>
        </div>
        {extra}
        <div className="mt-2 flex flex-wrap justify-center gap-2">
          {actions ?? <>
            <Button variant="gray" icon={ArrowLeft} onClick={() => nav(-1)}>Geri</Button>
            <Button icon={Home} onClick={() => nav('/')}>Ana sayfa</Button>
          </>}
        </div>
      </Card>
    </div>
  );
}

export function NotFoundPage() {
  return <Status icon={SearchX} code="404" title="Sayfa bulunamadı" message="Aradığınız sayfa taşınmış ya da hiç var olmamış olabilir. Ctrl K ile arayabilirsiniz." />;
}

export function ForbiddenPage() {
  return (
    <Status icon={ShieldOff} code="403" title="Bu sayfaya erişiminiz yok" message="Bu bölümü görmek için gerekli izne sahip değilsiniz."
      extra={<code className="rounded-sm bg-fill-tertiary px-2.5 py-1 font-mono text-footnote">faturalama:görüntüle</code>}
    />
  );
}


export function UnauthorizedPage() {
  const nav = useNavigate();
  return (
    <Status icon={Lock} code="401" title="Oturum açmanız gerekiyor" message="Oturumunuzun süresi dolmuş ya da hiç açılmamış. Devam etmek için yeniden giriş yapın."
      actions={<>
        <Button variant="gray" icon={Home} onClick={() => nav('/')}>Ana sayfa</Button>
        <Button icon={LogIn} onClick={() => nav('/login')}>Oturum aç</Button>
      </>}
    />
  );
}

export function ServerErrorPage() {
  const nav = useNavigate();
  return (
    <Status icon={ServerCrash} code="500" title="Sunucu hatası" message="Bir şeyler ters gitti; ekip bilgilendirildi. Birkaç saniye sonra yeniden deneyin."
      extra={<code className="rounded-sm bg-fill-tertiary px-2.5 py-1 font-mono text-footnote text-label-secondary">istek no: 7f3a-91c2-e04b</code>}
      actions={<>
        <Button variant="gray" icon={Home} onClick={() => nav('/')}>Ana sayfa</Button>
        <Button icon={RotateCw} onClick={() => window.location.reload()}>Yeniden dene</Button>
      </>}
    />
  );
}
