import { useMemo, useState, type ReactNode } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Inbox } from 'lucide-react';
import { cn } from '@/lib/cn';
import { Checkbox } from './Form';
import { EmptyState, Skeleton } from './Feedback';
import { LoadingArea } from './BrandLoader';

export type Column<T> = {
  key: string;
  header: string;
  cell: (row: T) => ReactNode;
  sort?: (row: T) => string | number;
  align?: 'left' | 'right' | 'center';
  className?: string;
  hideBelow?: 'sm' | 'md' | 'lg';
};

type Props<T> = {
  rows: T[];
  columns: Column<T>[];
  rowKey: (row: T) => string;
  pageSize?: number;
  selectable?: boolean;
  selected?: Set<string>;
  onSelectedChange?: (s: Set<string>) => void;
  onRowClick?: (row: T) => void;
  empty?: ReactNode;
  /** Yüklenirken iskelet satırlar ve global marka yükleyicisi gösterilir. */
  loading?: boolean;
};

const hide = { sm: 'max-sm:hidden', md: 'max-md:hidden', lg: 'max-lg:hidden' };

/** Sıralanabilir, seçilebilir, sayfalı tablo. */
export function DataTable<T>({ rows, columns, rowKey, pageSize = 10, selectable, selected, onSelectedChange, onRowClick, empty, loading }: Props<T>) {
  const [sort, setSort] = useState<{ key: string; dir: 1 | -1 } | null>(null);
  const [page, setPage] = useState(0);

  const sorted = useMemo(() => {
    if (!sort) return rows;
    const col = columns.find((c) => c.key === sort.key);
    if (!col?.sort) return rows;
    const f = col.sort;
    return [...rows].sort((a, b) => {
      const x = f(a), y = f(b);
      return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'tr')) * sort.dir;
    });
  }, [rows, sort, columns]);

  const pages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const cur = Math.min(page, pages - 1);
  const visible = sorted.slice(cur * pageSize, cur * pageSize + pageSize);
  const sel = selected ?? new Set<string>();
  const allOnPage = visible.length > 0 && visible.every((r) => sel.has(rowKey(r)));
  const someOnPage = visible.some((r) => sel.has(rowKey(r)));

  const toggleAll = () => {
    const n = new Set(sel);
    visible.forEach((r) => (allOnPage ? n.delete(rowKey(r)) : n.add(rowKey(r))));
    onSelectedChange?.(n);
  };
  const toggle = (k: string) => {
    const n = new Set(sel);
    if (n.has(k)) n.delete(k); else n.add(k);
    onSelectedChange?.(n);
  };

  return (
    <div className="flex flex-col">
      <LoadingArea loading={!!loading} label="Kayıtlar yükleniyor" className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-separator bg-bg-grouped">
              {selectable && (
                <th className="w-10 py-2 pl-4"><Checkbox checked={allOnPage} indeterminate={!allOnPage && someOnPage} onChange={toggleAll} /></th>
              )}
              {columns.map((c) => (
                <th key={c.key} className={cn('px-3 py-2 text-footnote font-medium whitespace-nowrap text-label-secondary first:pl-4 last:pr-4', c.hideBelow && hide[c.hideBelow],
                  c.align === 'right' && 'text-right', c.align === 'center' && 'text-center')}>
                  {c.sort ? (
                    <button type="button" className="inline-flex items-center gap-1 hover:text-label" onClick={() => setSort((s) => s?.key === c.key ? (s.dir === 1 ? { key: c.key, dir: -1 } : null) : { key: c.key, dir: 1 })}>
                      {c.header}
                      {sort?.key === c.key ? (sort.dir === 1 ? <ChevronUp className="size-3.5" /> : <ChevronDown className="size-3.5" />) : <ChevronDown className="size-3.5 opacity-0" />}
                    </button>
                  ) : c.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading && Array.from({ length: Math.min(pageSize, 8) }, (_, i) => (
              <tr key={`sk${i}`} className="h-11 not-last:border-b not-last:border-separator">
                {selectable && <td className="py-2 pl-4"><Skeleton className="size-4" /></td>}
                {columns.map((c, j) => <td key={c.key} className={cn('px-3 py-2 first:pl-4 last:pr-4', c.hideBelow && hide[c.hideBelow])}><Skeleton className={cn('h-3', ['w-24', 'w-32', 'w-16', 'w-20'][(i + j) % 4])} /></td>)}
              </tr>
            ))}
            {!loading && visible.map((r) => {
              const k = rowKey(r);
              const isSel = sel.has(k);
              return (
                <tr key={k} onClick={onRowClick ? () => onRowClick(r) : undefined}
                  className={cn('h-11 transition-colors not-last:border-b not-last:border-separator', onRowClick && 'cursor-pointer hover:bg-fill-quaternary', isSel && 'bg-accent-tint hover:bg-accent-tint')}>
                  {selectable && (
                    <td className="py-2 pl-4" onClick={(e) => e.stopPropagation()}><Checkbox checked={isSel} onChange={() => toggle(k)} /></td>
                  )}
                  {columns.map((c) => (
                    <td key={c.key} className={cn('px-3 py-2 text-subheadline first:pl-4 last:pr-4', c.hideBelow && hide[c.hideBelow], c.align === 'right' && 'text-right tabular-nums', c.align === 'center' && 'text-center', c.className)}>
                      {c.cell(r)}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
        {!loading && rows.length === 0 && (empty ?? <EmptyState icon={Inbox} title="Kayıt yok" message="Filtreleri değiştirip yeniden deneyin." />)}
      </LoadingArea>
      {!loading && rows.length > pageSize && (
        <div className="flex items-center justify-between gap-3 border-t border-separator px-4 py-2.5">
          <span className="text-footnote text-label-secondary tabular-nums">
            {cur * pageSize + 1}–{Math.min(sorted.length, (cur + 1) * pageSize)} / {sorted.length}
          </span>
          <div className="flex items-center gap-1">
            <button type="button" aria-label="Önceki sayfa" disabled={cur === 0} onClick={() => setPage(cur - 1)} className="pressable grid size-7 place-items-center rounded-md border border-separator text-label-secondary hover:bg-fill-tertiary disabled:opacity-40"><ChevronLeft className="size-4" strokeWidth={1.5} /></button>
            {Array.from({ length: pages }, (_, i) => i).filter((i) => Math.abs(i - cur) < 3 || i === 0 || i === pages - 1).map((i, idx, arr) => (
              <span key={i} className="flex items-center">
                {idx > 0 && i - arr[idx - 1]! > 1 && <span className="px-1 text-label-tertiary">…</span>}
                <button type="button" onClick={() => setPage(i)} className={cn('h-7 min-w-7 rounded-md px-2 text-footnote font-medium tabular-nums', i === cur ? 'border border-border-strong bg-bg-grouped-secondary text-label shadow-sm' : 'text-label-secondary hover:bg-fill-tertiary')}>{i + 1}</button>
              </span>
            ))}
            <button type="button" aria-label="Sonraki sayfa" disabled={cur >= pages - 1} onClick={() => setPage(cur + 1)} className="pressable grid size-7 place-items-center rounded-md border border-separator text-label-secondary hover:bg-fill-tertiary disabled:opacity-40"><ChevronRight className="size-4" strokeWidth={1.5} /></button>
          </div>
        </div>
      )}
    </div>
  );
}
