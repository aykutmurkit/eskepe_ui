import { useEffect, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Activity, BookOpen, ChevronRight, Mail, MessageCircle, Wrench, X, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/cn';
import { useToast } from '@/lib/toast';
import { IconButton } from '@/components/ui';

export type PanelKey = 'help' | 'whatsnew';

/**
 * Sağ yan panel çerçevesi: geniş ekranda araç çubuğunun altına yapışır ve içeriği sola iter;
 * dar ekranda içeriğin üstüne karartmalı olarak açılır. Esc ile kapanır.
 */
export function RightPanel({ open, docked, onClose, title, badge, children, footer }: {
  open: boolean; docked: boolean; onClose: () => void; title: string; badge?: ReactNode; children: ReactNode; footer?: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const on = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, [open, onClose]);

  return (
    <>
      {!docked && open && <div className="fixed inset-0 z-[70] animate-fade-in bg-overlay" onClick={onClose} />}
      <aside aria-label={title} aria-hidden={!open} inert={!open}
        className={cn('fixed right-0 bottom-0 flex w-[380px] max-w-full flex-col border-l border-separator bg-bg-grouped-secondary transition-transform duration-200 ease-spring',
          docked ? 'top-14 z-20' : 'top-0 z-[75] shadow-xl',
          !open && 'translate-x-full')}>
        <div className="flex h-14 shrink-0 items-center gap-2.5 border-b border-separator pr-3 pl-5">
          <h2 className="text-headline font-semibold">{title}</h2>
          {badge}
          <div className="flex-1" />
          <IconButton icon={X} label="Kapat" size="sm" variant="plain" onClick={onClose} />
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
        {footer && <div className="shrink-0 border-t border-separator p-5">{footer}</div>}
      </aside>
    </>
  );
}

function PanelRow({ icon: I, title, desc, onClick }: { icon: LucideIcon; title: string; desc: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick}
      className="group flex w-full items-start gap-3.5 border-b border-separator px-5 py-4 text-left transition-colors hover:bg-fill-quaternary">
      <I className="mt-px size-[18px] shrink-0 text-label-secondary" strokeWidth={1.5} />
      <span className="min-w-0 flex-1">
        <span className="block text-subheadline font-medium">{title}</span>
        <span className="mt-0.5 block text-footnote text-label-secondary">{desc}</span>
      </span>
      <ChevronRight className="mt-0.5 size-4 shrink-0 text-label-tertiary transition-transform group-hover:translate-x-0.5" strokeWidth={1.5} />
    </button>
  );
}

/** Yardım ve destek: dokümantasyon, sorun giderme, sistem durumu, iletişim + topluluk kartı. */
export function HelpPanel({ open, docked, onClose }: { open: boolean; docked: boolean; onClose: () => void }) {
  const nav = useNavigate();
  const toast = useToast();
  const soon = (t: string) => toast({ title: `${t} yakında`, message: 'Bu bağlantı demo amaçlı.', tone: 'info' });

  return (
    <RightPanel open={open} docked={docked} onClose={onClose} title="Yardım ve destek"
      badge={
        <span className="inline-flex h-6 items-center gap-1.5 rounded-full border border-separator px-2 text-caption2 font-medium text-label-secondary">
          <span className="size-1.5 rounded-full bg-success" />Tüm sistemler çalışıyor
        </span>
      }
      footer={
        <>
          <p className="text-subheadline font-semibold">Topluluk desteği</p>
          <p className="mt-1 text-footnote text-label-secondary">Topluluk kanallarımız kodla ilgili sorularda yardımcı olur; çoğu soru dakikalar içinde yanıtlanır.</p>
          <div className="mt-4 flex items-center justify-between gap-3 rounded-lg p-3"
            style={{ background: 'linear-gradient(110deg, color-mix(in srgb, var(--accent) 92%, #000), color-mix(in srgb, var(--accent) 70%, #a855f7))' }}>
            <button type="button" onClick={() => soon('Discord')}
              className="inline-flex h-8 items-center gap-2 rounded-md bg-white px-3 text-subheadline font-medium text-[#312e81] shadow-sm transition-opacity hover:opacity-90">
              <MessageCircle className="size-4" strokeWidth={1.75} />Discord'a katıl
            </button>
            <span className="text-footnote font-medium text-white/85">eskepe-ui</span>
          </div>
        </>
      }>
      <PanelRow icon={BookOpen} title="Dokümantasyon" desc="Rehberlere, başvuru belgelerine ve ürün dokümantasyonuna göz atın." onClick={() => soon('Dokümantasyon')} />
      <PanelRow icon={Wrench} title="Sorun giderme" desc="Sık karşılaşılan platform sorunlarının ve hataların çözümleri." onClick={() => soon('Sorun giderme')} />
      <PanelRow icon={Activity} title="eskepe durumu" desc="Olaylar, bakım çalışmaları ve çalışma süresi güncellemeleri." onClick={() => nav('/monitoring')} />
      <PanelRow icon={Mail} title="Destek ile iletişim" desc="Hesap ve platform konularında destek ekibine ulaşın." onClick={() => soon('Destek formu')} />
    </RightPanel>
  );
}

const releases = [
  { v: '1.4.0', date: '15 Ara 2026', title: 'İç içe menüler ve hata sayfaları', body: 'Kenar çubuğunda alt menüler; 401, 403, 404 ve 500 sayfaları eklendi.', tag: 'Yeni' },
  { v: '1.3.0', date: '12 Ara 2026', title: 'Yeni görünüm', body: 'Keskin köşeler, 1px kenarlıklı kartlar, kömür tonlu koyu mod ve koyu indigo marka rengi.', tag: 'Tasarım' },
  { v: '1.2.0', date: '2 Ara 2026', title: 'Komut paleti', body: 'Ctrl K ile tüm sayfalara ve hızlı eylemlere klavyeden ulaşın.', tag: 'Yeni' },
  { v: '1.1.2', date: '24 Kas 2026', title: 'Tablo düzeltmeleri', body: 'Sıralama ve sayfalama sırasında seçimin kaybolması giderildi.', tag: 'Düzeltme' },
];

/** Yenilikler: sürüm notları zaman çizelgesi. */
export function WhatsNewPanel({ open, docked, onClose }: { open: boolean; docked: boolean; onClose: () => void }) {
  return (
    <RightPanel open={open} docked={docked} onClose={onClose} title="Yenilikler">
      <ol className="relative px-5 py-5 before:absolute before:top-7 before:bottom-7 before:left-[23px] before:w-px before:bg-separator">
        {releases.map((r, i) => (
          <li key={r.v} className="relative flex gap-4 pb-6 last:pb-0">
            <span className={cn('relative mt-1.5 size-[7px] shrink-0 rounded-full ring-4 ring-bg-grouped-secondary', i === 0 ? 'bg-accent' : 'bg-label-quaternary')} />
            <div className="min-w-0">
              <p className="flex items-center gap-2 text-caption1 text-label-tertiary">
                <span className="font-mono">v{r.v}</span>·<span>{r.date}</span>
                <span className="rounded-xs border border-separator px-1.5 text-caption2 text-label-secondary">{r.tag}</span>
              </p>
              <p className="mt-1 text-subheadline font-medium">{r.title}</p>
              <p className="mt-0.5 text-footnote text-label-secondary">{r.body}</p>
            </div>
          </li>
        ))}
      </ol>
    </RightPanel>
  );
}
