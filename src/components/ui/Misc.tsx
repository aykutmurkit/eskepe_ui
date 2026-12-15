import { Children, useState, type ReactNode } from 'react';
import { Check, Copy, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/cn';

/* ───────── Düğme grubu ───────── */

/** Bitişik düğmeler: tek çerçeve, aralarında 1px ayırıcı. */
export function ButtonGroup({ children, label }: { children: ReactNode; label?: string }) {
  return (
    <div role="group" aria-label={label}
      className="inline-flex overflow-hidden rounded-md border border-border-strong bg-bg-grouped-secondary shadow-sm [&>*]:rounded-none [&>*]:border-0 [&>*]:shadow-none [&>*+*]:border-l [&>*+*]:border-separator">
      {Children.toArray(children)}
    </div>
  );
}

/** Grup içi düğme: ButtonGroup'un çocuğu olarak kullanılır. */
export function GroupButton({ icon: I, children, onClick, active }: { icon?: LucideIcon; children?: ReactNode; onClick?: () => void; active?: boolean }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={active}
      className={cn('inline-flex h-8 items-center gap-1.5 px-3 text-subheadline font-medium transition-colors', active ? 'bg-fill-secondary text-label' : 'text-label-secondary hover:bg-fill-tertiary hover:text-label')}>
      {I && <I className="size-4" strokeWidth={1.5} />}
      {children}
    </button>
  );
}

/* ───────── Kopyala ───────── */

/** Panoya kopyala: tıklayınca 1.5 sn onay işareti gösterir. */
export function CopyButton({ text, label = 'Kopyala', className }: { text: string; label?: string; className?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button type="button" aria-label={done ? 'Kopyalandı' : label} title={done ? 'Kopyalandı' : label}
      onClick={async () => { try { await navigator.clipboard.writeText(text); } catch { /* izin yoksa sessiz geç */ } setDone(true); setTimeout(() => setDone(false), 1500); }}
      className={cn('grid size-7 shrink-0 place-items-center rounded-md transition-colors', done ? 'text-success' : 'text-label-tertiary hover:bg-fill-tertiary hover:text-label', className)}>
      {done ? <Check className="size-3.5" strokeWidth={2.5} /> : <Copy className="size-3.5" strokeWidth={1.5} />}
    </button>
  );
}

/** Kopyalanabilir değer: API anahtarı, kimlik vb. */
export function CopyField({ value, mask }: { value: string; mask?: boolean }) {
  return (
    <div className="flex h-9 items-center gap-2 rounded-md border border-separator bg-bg-grouped pr-1 pl-3">
      <code className="min-w-0 flex-1 truncate font-mono text-footnote text-label-secondary">{mask ? `${value.slice(0, 7)}${'•'.repeat(18)}${value.slice(-4)}` : value}</code>
      <CopyButton text={value} />
    </div>
  );
}

/* ───────── Klavye tuşu ───────── */

export function Kbd({ children }: { children: ReactNode }) {
  return <kbd className="inline-grid h-5 min-w-5 place-items-center rounded-xs border border-b-2 border-border-strong bg-bg-grouped-secondary px-1 font-mono text-[11px] leading-none text-label-secondary">{children}</kbd>;
}

/* ───────── Ayırıcı ───────── */

export function Separator({ label, vertical, className }: { label?: string; vertical?: boolean; className?: string }) {
  if (vertical) return <span role="separator" aria-orientation="vertical" className={cn('inline-block h-4 w-px self-center bg-separator', className)} />;
  if (!label) return <hr className={cn('border-separator', className)} />;
  return (
    <div role="separator" className={cn('flex items-center gap-3 text-caption1 text-label-tertiary', className)}>
      <span className="h-px flex-1 bg-separator" />{label}<span className="h-px flex-1 bg-separator" />
    </div>
  );
}

/* ───────── Durum göstergesi ───────── */

export type StatusKind = 'online' | 'degraded' | 'down' | 'maintenance' | 'offline';
const statusMeta: Record<StatusKind, { label: string; dot: string; text: string }> = {
  online: { label: 'Çalışıyor', dot: 'bg-success', text: 'text-success' },
  degraded: { label: 'Yavaş', dot: 'bg-warning', text: 'text-warning' },
  down: { label: 'Kesinti', dot: 'bg-danger', text: 'text-danger' },
  maintenance: { label: 'Bakımda', dot: 'bg-info', text: 'text-info' },
  offline: { label: 'Çevrimdışı', dot: 'bg-label-tertiary', text: 'text-label-secondary' },
};

/** Durum: renkli nokta (canlı ise nabız atar) ve etiket. */
export function Status({ kind, label, pulse = kind === 'online' || kind === 'down' }: { kind: StatusKind; label?: string; pulse?: boolean }) {
  const m = statusMeta[kind];
  return (
    <span className="inline-flex items-center gap-2 text-subheadline">
      <span className="relative grid size-2 place-items-center">
        {pulse && <span className={cn('absolute inline-flex size-full animate-ping rounded-full opacity-60', m.dot)} />}
        <span className={cn('relative size-2 rounded-full', m.dot)} />
      </span>
      <span className={cn('font-medium', m.text)}>{label ?? m.label}</span>
    </span>
  );
}

/** Çalışma süresi çubuğu: son N günün her biri için ince bir sütun. */
export function UptimeBar({ days }: { days: StatusKind[] }) {
  return (
    <div className="flex h-8 items-stretch gap-[2px]" aria-label="Çalışma süresi geçmişi">
      {days.map((d, i) => <span key={i} title={statusMeta[d].label} className={cn('flex-1 rounded-[2px] transition-opacity hover:opacity-70', statusMeta[d].dot)} />)}
    </div>
  );
}

/* ───────── Tanım listesi ───────── */

/** Tanım listesi (data list): solda etiket, sağda değer; satırlar arasında 1px çizgi. */
export function DescriptionList({ items, columns = 1 }: { items: { label: string; value: ReactNode }[]; columns?: 1 | 2 }) {
  return (
    <dl className={cn('grid', columns === 2 && 'sm:grid-cols-2 sm:gap-x-8')}>
      {items.map((it) => (
        <div key={it.label} className="grid grid-cols-[minmax(110px,40%)_1fr] gap-3 border-b border-separator py-2.5 last:border-0 sm:[&:nth-last-child(2)]:border-0">
          <dt className="text-subheadline text-label-secondary">{it.label}</dt>
          <dd className="min-w-0 text-subheadline font-medium break-words">{it.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/* ───────── Kod bloğu ───────── */

/** Kod bloğu: başlık şeridi, dil etiketi, satır numaraları ve kopyala düğmesi. */
export function CodeBlock({ code, lang, title }: { code: string; lang?: string; title?: string }) {
  const lines = code.replace(/\n$/, '').split('\n');
  return (
    <div className="overflow-hidden rounded-lg border border-separator bg-bg-grouped">
      <div className="flex h-9 items-center gap-2 border-b border-separator bg-bg-grouped-secondary pr-1 pl-3">
        <span className="flex-1 truncate font-mono text-footnote text-label-secondary">{title ?? ''}</span>
        {lang && <span className="rounded-xs border border-separator px-1.5 font-mono text-[10px] text-label-tertiary uppercase">{lang}</span>}
        <CopyButton text={code} />
      </div>
      <pre className="overflow-x-auto py-3 font-mono text-footnote leading-5">
        {lines.map((l, i) => (
          <div key={i} className="flex">
            <span className="w-10 shrink-0 pr-3 text-right text-label-quaternary select-none">{i + 1}</span>
            <code className="pr-4 whitespace-pre text-label">{l || ' '}</code>
          </div>
        ))}
      </pre>
    </div>
  );
}
