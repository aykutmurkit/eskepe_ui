import type { ButtonHTMLAttributes, ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/cn';
import { Spinner } from './Feedback';

export type ButtonVariant = 'filled' | 'tinted' | 'gray' | 'plain' | 'glass';
export type ButtonSize = 'sm' | 'md' | 'lg';

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  destructive?: boolean;
  loading?: boolean;
  full?: boolean;
  icon?: LucideIcon;
  iconRight?: LucideIcon;
  children?: ReactNode;
};

const sizes: Record<ButtonSize, string> = {
  sm: 'h-7 px-2.5 gap-1.5 text-footnote font-medium',
  md: 'h-8 px-3 gap-1.5 text-subheadline font-medium',
  lg: 'h-10 px-4 gap-2 text-body font-medium',
};
const iconSizes: Record<ButtonSize, string> = { sm: 'size-3.5', md: 'size-4', lg: 'size-4' };
const outline = 'border border-border-strong bg-bg-grouped-secondary shadow-sm hover:bg-bg-grouped-tertiary';

function variantClass(v: ButtonVariant, destructive: boolean) {
  if (destructive) {
    return {
      filled: 'bg-danger text-white shadow-sm hover:opacity-90',
      tinted: 'bg-danger/10 text-danger hover:bg-danger/15',
      gray: cn(outline, 'text-danger'),
      plain: 'bg-transparent text-danger hover:bg-danger/10',
      glass: cn(outline, 'text-danger'),
    }[v];
  }
  return {
    filled: 'bg-primary text-on-primary shadow-sm hover:opacity-90',
    tinted: 'bg-accent-tint text-accent hover:bg-accent/15',
    gray: cn(outline, 'text-label'),
    plain: 'bg-transparent text-label-secondary hover:bg-fill-tertiary hover:text-label',
    glass: cn(outline, 'text-label'),
  }[v];
}

/** Düğme: filled = antrasit ana aksiyon · tinted = marka rengi soluk · gray/glass = çerçeveli ikincil · plain = hayalet. */
export function Button({ variant = 'filled', size = 'md', destructive = false, loading, full, icon: I, iconRight: IR, className, children, disabled, ...rest }: Props) {
  return (
    <button
      {...rest}
      disabled={disabled || loading}
      className={cn(
        'pressable relative inline-flex items-center justify-center rounded-md whitespace-nowrap select-none',
        sizes[size],
        disabled && !loading ? 'border border-separator bg-fill-tertiary text-label-tertiary' : variantClass(variant, destructive),
        disabled && variant === 'plain' && 'bg-transparent',
        full ? 'w-full min-w-0 flex-1' : 'shrink-0',
        className,
      )}
    >
      <span className={cn('inline-flex items-center gap-[inherit]', loading && 'invisible')}>
        {I && <I className={iconSizes[size]} strokeWidth={1.75} />}
        {children}
        {IR && <IR className={iconSizes[size]} strokeWidth={1.75} />}
      </span>
      {loading && <span className="absolute inset-0 grid place-items-center"><Spinner size={size === 'lg' ? 20 : 16} /></span>}
    </button>
  );
}

type IconBtnProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  icon: LucideIcon;
  label: string;
  variant?: 'gray' | 'plain' | 'tinted' | 'filled' | 'glass';
  size?: 'sm' | 'md' | 'lg';
  badge?: number | boolean;
};

export function IconButton({ icon: I, label, variant = 'gray', size = 'md', badge, className, ...rest }: IconBtnProps) {
  const box = { sm: 'size-7', md: 'size-8', lg: 'size-10' }[size];
  const ico = { sm: 'size-4', md: 'size-[18px]', lg: 'size-5' }[size];
  const tone = {
    gray: cn(outline, 'text-label-secondary hover:text-label'),
    plain: 'text-label-secondary hover:bg-fill-tertiary hover:text-label',
    tinted: 'bg-accent-tint text-accent',
    filled: 'bg-primary text-on-primary',
    glass: cn(outline, 'text-label-secondary hover:text-label'),
  }[variant];
  return (
    <button {...rest} aria-label={label} title={label} className={cn('pressable relative inline-grid shrink-0 place-items-center rounded-md', box, tone, className)}>
      <I className={ico} strokeWidth={1.5} />
      {badge === true ? (
        <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-accent ring-2 ring-bg-grouped" />
      ) : badge ? (
        <span className="absolute -top-1 -right-1 grid h-4 min-w-4 place-items-center rounded-full bg-accent px-1 text-[10px] leading-none font-semibold text-on-accent tabular-nums ring-2 ring-bg-grouped">
          {badge > 99 ? '99+' : badge}
        </span>
      ) : null}
    </button>
  );
}
