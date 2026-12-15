import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';

/** Sayfa başlığı: kırıntı + 22px yarı kalın başlık + eylemler. */
export function PageHeader({ title, subtitle, crumbs, actions }: { title: string; subtitle?: ReactNode; crumbs?: { label: string; to?: string }[]; actions?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
      <div className="min-w-0">
        {crumbs && (
          <nav aria-label="Konum" className="mb-1 flex items-center gap-1 text-footnote text-label-secondary">
            {crumbs.map((c, i) => (
              <span key={c.label} className="inline-flex items-center gap-1">
                {i > 0 && <ChevronRight className="size-3 text-label-tertiary" />}
                {c.to ? <Link to={c.to} className="hover:text-label">{c.label}</Link> : <span>{c.label}</span>}
              </span>
            ))}
          </nav>
        )}
        <h1 className="text-large-title font-semibold">{title}</h1>
        {subtitle && <p className="mt-1 text-subheadline text-label-secondary">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}
