import type { HTMLAttributes, ReactNode } from 'react';
import { ChevronRight, type LucideIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { cn } from '@/lib/cn';
import { BrandLoader } from './BrandLoader';
import { IconTile, type Tone } from './Feedback';

/** Kart: kırık beyaz / kömür zemin üstünde 1px kenarlıklı yüzey, 8px köşe. */
/** Kart. `loading` verilirse içerik bulanıklaşır, ortada global marka yükleyicisi döner (string ise altına yazılır). */
export function Card({ className, children, padded = true, loading, ...rest }: HTMLAttributes<HTMLDivElement> & { padded?: boolean; loading?: boolean | string }) {
  return (
    <div {...rest} aria-busy={!!loading || undefined} className={cn('rounded-lg border border-separator bg-bg-grouped-secondary shadow-sm', padded && 'p-5', loading && 'relative overflow-hidden', className)}>
      {children}
      {loading && (
        <div className="absolute inset-0 z-10 flex animate-fade-in flex-col items-center justify-center gap-3 bg-bg-grouped-secondary/70 backdrop-blur-[3px]">
          <BrandLoader size={36} />
          {typeof loading === 'string' && <span className="text-footnote font-medium text-label-secondary">{loading}</span>}
        </div>
      )}
    </div>
  );
}

export function CardHeader({ title, subtitle, action, className }: { title: ReactNode; subtitle?: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cn('mb-4 flex items-start justify-between gap-3', className)}>
      <div className="min-w-0">
        <h3 className="text-headline font-semibold">{title}</h3>
        {subtitle && <p className="mt-0.5 text-footnote text-label-secondary">{subtitle}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

/** Liste bölümü: üst başlık + çerçeveli blok + alt not. */
export function Section({ title, footer, children, className }: { title?: ReactNode; footer?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={className}>
      {title && <h4 className="mb-2 text-footnote font-medium text-label-secondary">{title}</h4>}
      <div className="overflow-hidden rounded-lg border border-separator bg-bg-grouped-secondary shadow-sm">{children}</div>
      {footer && <p className="mt-2 text-footnote text-label-tertiary">{footer}</p>}
    </section>
  );
}

type RowProps = {
  icon?: LucideIcon;
  tone?: Tone;
  title: ReactNode;
  subtitle?: ReactNode;
  value?: ReactNode;
  trailing?: ReactNode;
  to?: string;
  onClick?: () => void;
  destructive?: boolean;
  chevron?: boolean;
};

/** Liste hücresi: simge · başlık/alt satır · değer · ok. Ayırıcı simgenin sağından başlar. */
export function ListRow({ icon, tone = 'gray', title, subtitle, value, trailing, to, onClick, destructive, chevron }: RowProps) {
  const showChevron = chevron ?? Boolean(to);
  const inner = (
    <>
      {icon && <span className="py-2"><IconTile icon={icon} tone={tone} size="sm" /></span>}
      <span className="flex min-h-11 min-w-0 flex-1 items-center gap-3 py-2 pr-4">
        <span className="min-w-0 flex-1">
          <span className={cn('block truncate text-subheadline font-medium', destructive && 'text-danger')}>{title}</span>
          {subtitle && <span className="block truncate text-footnote text-label-secondary">{subtitle}</span>}
        </span>
        {value != null && <span className="shrink-0 text-subheadline text-label-secondary tabular-nums">{value}</span>}
        {trailing}
        {showChevron && <ChevronRight className="size-4 shrink-0 text-label-tertiary" strokeWidth={1.5} />}
      </span>
    </>
  );
  const cls = cn('group flex w-full items-center gap-3 pl-4 text-left [&:not(:last-child)]:border-b [&:not(:last-child)]:border-separator', (to || onClick) && 'transition-colors hover:bg-fill-quaternary');
  if (to) return <Link to={to} className={cls}>{inner}</Link>;
  if (onClick) return <button type="button" onClick={onClick} className={cls}>{inner}</button>;
  return <div className={cls}>{inner}</div>;
}
