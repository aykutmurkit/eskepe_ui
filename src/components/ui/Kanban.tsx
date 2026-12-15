import { useState, type ReactNode } from 'react';
import { CalendarDays, GripVertical, MessageSquare, Plus } from 'lucide-react';
import { cn } from '@/lib/cn';
import { Avatar } from './Avatar';

export type KanbanCard = {
  id: string; column: string; title: string; tags?: string[]; assignee?: string; due?: string; comments?: number;
  priority?: 'low' | 'medium' | 'high' | 'urgent';
};
export type KanbanColumn = { id: string; title: string; dot?: string; limit?: number };

const priority = {
  low: { label: 'Düşük', cls: 'text-label-tertiary' },
  medium: { label: 'Orta', cls: 'text-info' },
  high: { label: 'Yüksek', cls: 'text-warning' },
  urgent: { label: 'Acil', cls: 'text-danger' },
};

function Bars({ level }: { level: keyof typeof priority }) {
  const n = { low: 1, medium: 2, high: 3, urgent: 3 }[level];
  return (
    <span className={cn('inline-flex items-end gap-[2px]', priority[level].cls)} title={priority[level].label} aria-label={`Öncelik: ${priority[level].label}`}>
      {[0, 1, 2].map((i) => <span key={i} className={cn('w-[3px] rounded-[1px]', i < n ? 'bg-current' : 'bg-label-quaternary')} style={{ height: 5 + i * 3 }} />)}
    </span>
  );
}

/**
 * Kanban panosu: kartlar sütunlar arasında ve sütun içinde sürüklenerek taşınır (HTML5 sürükle-bırak).
 * Durum dışarıda tutulur; her taşımada `onChange` yeni dizilimle çağrılır.
 */
export function Kanban({ columns, cards, onChange, onAdd, renderCard }: {
  columns: KanbanColumn[]; cards: KanbanCard[]; onChange: (cards: KanbanCard[]) => void; onAdd?: (column: string) => void;
  renderCard?: (c: KanbanCard) => ReactNode;
}) {
  const [drag, setDrag] = useState<string | null>(null);
  const [over, setOver] = useState<{ column: string; index: number } | null>(null);

  const drop = (column: string, index: number) => {
    if (!drag) return;
    const moving = cards.find((c) => c.id === drag)!;
    const rest = cards.filter((c) => c.id !== drag);
    const colCards = rest.filter((c) => c.column === column);
    const before = colCards[index];
    const at = before ? rest.indexOf(before) : (() => { const last = colCards[colCards.length - 1]; return last ? rest.indexOf(last) + 1 : rest.length; })();
    rest.splice(at, 0, { ...moving, column });
    onChange(rest);
    setDrag(null); setOver(null);
  };

  return (
    <div className="flex gap-4 overflow-x-auto pb-2">
      {columns.map((col) => {
        const list = cards.filter((c) => c.column === col.id);
        const overLimit = col.limit != null && list.length > col.limit;
        return (
          <section key={col.id} aria-label={col.title}
            className={cn('flex w-72 shrink-0 flex-col rounded-lg border bg-bg-grouped transition-colors', over?.column === col.id && drag ? 'border-accent/40 bg-accent-tint' : 'border-separator')}
            onDragOver={(e) => { e.preventDefault(); if (over?.column !== col.id || over.index !== list.length) if (!(e.target as HTMLElement).closest('[data-card]')) setOver({ column: col.id, index: list.length }); }}
            onDrop={(e) => { e.preventDefault(); drop(col.id, over?.column === col.id ? over.index : list.length); }}>
            <header className="flex h-11 items-center gap-2 px-3">
              <span className="size-2 rounded-full" style={{ background: col.dot ?? 'var(--label-tertiary)' }} />
              <h3 className="flex-1 text-subheadline font-semibold">{col.title}</h3>
              <span className={cn('text-footnote tabular-nums', overLimit ? 'font-medium text-danger' : 'text-label-tertiary')}>{list.length}{col.limit != null && `/${col.limit}`}</span>
              {onAdd && <button type="button" aria-label={`${col.title} sütununa kart ekle`} onClick={() => onAdd(col.id)} className="grid size-6 place-items-center rounded-md text-label-tertiary hover:bg-fill-tertiary hover:text-label"><Plus className="size-4" strokeWidth={1.5} /></button>}
            </header>
            <ol className="flex min-h-24 flex-1 flex-col gap-2 px-2 pb-2">
              {list.map((c, i) => (
                <li key={c.id} data-card draggable
                  onDragStart={(e) => { setDrag(c.id); e.dataTransfer.effectAllowed = 'move'; }}
                  onDragEnd={() => { setDrag(null); setOver(null); }}
                  onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); const r = e.currentTarget.getBoundingClientRect(); const idx = e.clientY < r.top + r.height / 2 ? i : i + 1; if (over?.column !== col.id || over.index !== idx) setOver({ column: col.id, index: idx }); }}
                  onDrop={(e) => { e.preventDefault(); e.stopPropagation(); drop(col.id, over?.index ?? i); }}
                  className={cn('relative', drag === c.id && 'opacity-40')}>
                  {over?.column === col.id && over.index === i && drag && drag !== c.id && <span className="absolute -top-[5px] right-1 left-1 h-0.5 rounded-full bg-accent" />}
                  {renderCard ? renderCard(c) : <DefaultCard card={c} />}
                  {over?.column === col.id && over.index === list.length && i === list.length - 1 && drag && drag !== c.id && <span className="absolute right-1 -bottom-[5px] left-1 h-0.5 rounded-full bg-accent" />}
                </li>
              ))}
              {list.length === 0 && <li className="grid flex-1 place-items-center rounded-md border border-dashed border-separator py-6 text-footnote text-label-tertiary">Kartı buraya bırakın</li>}
            </ol>
          </section>
        );
      })}
    </div>
  );
}

function DefaultCard({ card: c }: { card: KanbanCard }) {
  return (
    <article className="group cursor-grab rounded-md border border-separator bg-bg-grouped-secondary p-3 shadow-sm transition-[border-color,box-shadow] hover:border-border-strong hover:shadow-md active:cursor-grabbing">
      <div className="flex items-start gap-2">
        <p className="flex-1 text-subheadline font-medium">{c.title}</p>
        <GripVertical className="size-4 shrink-0 text-label-quaternary opacity-0 transition-opacity group-hover:opacity-100" strokeWidth={1.5} />
      </div>
      {c.tags && c.tags.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
          {c.tags.map((t) => <span key={t} className="rounded-xs border border-separator px-1.5 text-caption2 leading-[18px] text-label-secondary">{t}</span>)}
        </div>
      )}
      <div className="mt-3 flex items-center gap-3 text-caption1 text-label-tertiary">
        <span className="font-mono">{c.id}</span>
        {c.priority && <Bars level={c.priority} />}
        {c.due && <span className="inline-flex items-center gap-1"><CalendarDays className="size-3.5" strokeWidth={1.5} />{c.due}</span>}
        {c.comments ? <span className="inline-flex items-center gap-1"><MessageSquare className="size-3.5" strokeWidth={1.5} />{c.comments}</span> : null}
        <span className="flex-1" />
        {c.assignee && <Avatar name={c.assignee} size={20} />}
      </div>
    </article>
  );
}
