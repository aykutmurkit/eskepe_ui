import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/cn';

export type Tone = 'accent' | 'gray' | 'success' | 'warning' | 'danger' | 'info' | 'purple' | 'teal' | 'green' | 'orange' | 'indigo' | 'pink';

const toneText: Record<Tone, string> = {
  accent: 'text-accent', gray: 'text-label-secondary', success: 'text-success', warning: 'text-warning',
  danger: 'text-danger', info: 'text-info', purple: 'text-ios-purple', teal: 'text-ios-teal',
  green: 'text-ios-green', orange: 'text-ios-orange', indigo: 'text-ios-indigo', pink: 'text-ios-pink',
};
const toneBg: Record<Tone, string> = {
  accent: 'bg-accent-tint', gray: 'bg-fill-tertiary', success: 'bg-success/10', warning: 'bg-warning/10',
  danger: 'bg-danger/10', info: 'bg-info/10', purple: 'bg-ios-purple/10', teal: 'bg-ios-teal/10',
  green: 'bg-ios-green/10', orange: 'bg-ios-orange/10', indigo: 'bg-ios-indigo/10', pink: 'bg-ios-pink/10',
};
const toneRing: Record<Tone, string> = {
  accent: 'ring-accent/20', gray: 'ring-separator', success: 'ring-success/20', warning: 'ring-warning/20',
  danger: 'ring-danger/20', info: 'ring-info/20', purple: 'ring-ios-purple/20', teal: 'ring-ios-teal/20',
  green: 'ring-ios-green/20', orange: 'ring-ios-orange/20', indigo: 'ring-ios-indigo/20', pink: 'ring-ios-pink/20',
};
const toneSolid: Record<Tone, string> = {
  accent: 'bg-accent', gray: 'bg-ios-gray', success: 'bg-success', warning: 'bg-warning',
  danger: 'bg-danger', info: 'bg-info', purple: 'bg-ios-purple', teal: 'bg-ios-teal',
  green: 'bg-ios-green', orange: 'bg-ios-orange', indigo: 'bg-ios-indigo', pink: 'bg-ios-pink',
};

/** Rozet / etiket. */
export function Badge({ tone = 'gray', dot, icon: I, children, className }: { tone?: Tone; dot?: boolean; icon?: LucideIcon; children: ReactNode; className?: string }) {
  return (
    <span className={cn('inline-flex h-5 items-center gap-1.5 rounded-full px-2 text-caption2 font-medium whitespace-nowrap ring-1 ring-inset', toneBg[tone], toneText[tone], toneRing[tone], className)}>
      {dot && <span className={cn('size-1.5 rounded-full', toneSolid[tone])} />}
      {I && <I className="size-3" strokeWidth={2} />}
      {children}
    </span>
  );
}

/**
 * Çıplak ikon: renkli kutu yok, ince çizgi, nötr gri.
 * Renk yalnızca işlevsel durumlarda (success/warning/danger) ve `soft` ile istenirse görünür.
 */
export function IconTile({ icon: I, tone = 'gray', size = 'md', soft }: { icon: LucideIcon; tone?: Tone; size?: 'sm' | 'md' | 'lg'; soft?: boolean }) {
  const ico = { sm: 'size-4', md: 'size-[18px]', lg: 'size-5' }[size];
  const functional = tone === 'success' || tone === 'warning' || tone === 'danger';
  return (
    <span className={cn('inline-grid shrink-0 place-items-center', functional || soft ? toneText[tone] : 'text-label-tertiary')}>
      <I className={ico} strokeWidth={1.5} />
    </span>
  );
}

export function Spinner({ size = 20, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={cn('animate-spin', className)} aria-label="Yükleniyor">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.2" strokeWidth="2.5" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

export function Progress({ value, tone = 'accent', className, size = 'md' }: { value: number; tone?: Tone; className?: string; size?: 'sm' | 'md' }) {
  return (
    <div className={cn('w-full overflow-hidden rounded-full bg-fill-tertiary', size === 'sm' ? 'h-1' : 'h-1.5', className)} role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
      <div className={cn('h-full rounded-full transition-[width] duration-500 ease-out', toneSolid[tone])} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  );
}

export function Ring({ value, size = 56, stroke = 6, tone = 'accent', children }: { value: number; size?: number; stroke?: number; tone?: Tone; children?: ReactNode }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative inline-grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--fill-tertiary)" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} strokeLinecap="round"
          className={cn('transition-[stroke-dashoffset] duration-700 ease-out', toneText[tone])} stroke="currentColor"
          strokeDasharray={c} strokeDashoffset={c * (1 - Math.min(100, value) / 100)} />
      </svg>
      <div className="absolute inset-0 grid place-items-center">{children}</div>
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-sm bg-fill-tertiary', className)} />;
}

export function EmptyState({ icon: I, title, message, action }: { icon: LucideIcon; title: string; message?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 px-6 py-14 text-center">
      <span className="grid size-10 place-items-center rounded-lg border border-separator bg-bg-grouped-secondary shadow-sm"><I className="size-5 text-label-tertiary" strokeWidth={1.5} /></span>
      <div>
        <p className="text-headline font-semibold">{title}</p>
        {message && <p className="mx-auto mt-1 max-w-sm text-subheadline text-label-secondary">{message}</p>}
      </div>
      {action}
    </div>
  );
}

export function Banner({ tone = 'info', icon: I, title, children, action }: { tone?: Tone; icon: LucideIcon; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className={cn('flex items-start gap-3 rounded-lg border p-3.5', toneBg[tone], toneRing[tone].replace('ring-', 'border-'))}>
      <I className={cn('mt-px size-4 shrink-0', toneText[tone])} strokeWidth={1.75} />
      <div className="min-w-0 flex-1">
        <p className="text-subheadline font-medium">{title}</p>
        {children && <div className="mt-0.5 text-footnote text-label-secondary">{children}</div>}
      </div>
      {action}
    </div>
  );
}

export { toneBg, toneText, toneSolid };
