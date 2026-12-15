import { cn } from '@/lib/cn';

const palette = ['#4F46E5', '#0F766E', '#B45309', '#BE185D', '#1D4ED8', '#6D28D9', '#475569', '#15803D'];

function hash(s: string) {
  let h = 0;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0;
  return Math.abs(h);
}

export function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]!.toLocaleUpperCase('tr-TR')).join('');
}

/** Baş harfli avatar: soluk renk zemin, renkli harfler. İsteğe bağlı durum noktası. */
export function Avatar({ name, size = 36, status, className }: { name: string; size?: number; status?: 'online' | 'away' | 'offline'; className?: string }) {
  const c = palette[hash(name) % palette.length];
  return (
    <span className={cn('relative inline-grid shrink-0 place-items-center rounded-full font-medium select-none', className)}
      style={{ width: size, height: size, fontSize: size * 0.38, background: `color-mix(in srgb, ${c} 14%, var(--bg-grouped-secondary))`, color: `color-mix(in srgb, ${c} 80%, var(--label))`, boxShadow: `inset 0 0 0 1px color-mix(in srgb, ${c} 22%, transparent)` }} aria-label={name}>
      {initials(name)}
      {status && (
        <span className={cn('absolute right-0 bottom-0 rounded-full ring-2 ring-bg-grouped-secondary',
          status === 'online' ? 'bg-success' : status === 'away' ? 'bg-warning' : 'bg-ios-gray')}
          style={{ width: Math.max(8, size * 0.26), height: Math.max(8, size * 0.26) }} />
      )}
    </span>
  );
}

export function AvatarGroup({ names, max = 4, size = 28 }: { names: string[]; max?: number; size?: number }) {
  const shown = names.slice(0, max);
  const rest = names.length - shown.length;
  return (
    <span className="inline-flex items-center">
      {shown.map((n, i) => <Avatar key={n} name={n} size={size} className={cn('ring-2 ring-bg-grouped-secondary', i > 0 && '-ml-2')} />)}
      {rest > 0 && <span className="-ml-2 grid place-items-center rounded-full bg-bg-grouped-tertiary text-caption2 font-medium text-label-secondary ring-2 ring-bg-grouped-secondary" style={{ width: size, height: size }}>+{rest}</span>}
    </span>
  );
}
