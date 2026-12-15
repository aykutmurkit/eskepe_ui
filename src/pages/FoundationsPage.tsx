import { Card, CardHeader, PageHeader } from '@/components/ui';

const systemColors = ['blue', 'green', 'red', 'orange', 'yellow', 'pink', 'purple', 'indigo', 'teal', 'mint', 'gray'];
const semantic: [string, string][] = [
  ['label', '--label'], ['label-secondary', '--label-secondary'], ['label-tertiary', '--label-tertiary'],
  ['bg-grouped', '--bg-grouped'], ['bg-grouped-secondary', '--bg-grouped-secondary'], ['bg-secondary', '--bg-secondary'],
  ['fill', '--fill'], ['fill-secondary', '--fill-secondary'], ['fill-tertiary', '--fill-tertiary'], ['separator', '--separator'],
];
const type: [string, string, string][] = [
  ['text-large-title font-semibold', 'Sayfa başlığı', '22 / 28'], ['text-title2 font-semibold', 'Title 2', '18 / 24'],
  ['text-title3 font-semibold', 'Title 3', '16 / 22'], ['text-headline font-semibold', 'Kart başlığı', '14 / 20'], ['text-body', 'Gövde', '14 / 20'],
  ['text-subheadline', 'Arayüz metni', '13 / 18'], ['text-footnote', 'Yardımcı', '12 / 16'], ['text-caption2', 'Caption', '11 / 14'],
];
const radii: [string, string, string][] = [
  ['rounded-xs', 'xs · 4', 'Checkbox, kbd'], ['rounded-md', 'md · 6', 'Buton, input, menü öğesi'],
  ['rounded-lg', 'lg · 8', 'Kart, popover'], ['rounded-2xl', '2xl · 12', 'Modal'], ['rounded-full', 'full', 'Yalnızca durum rozeti, avatar'],
];

/** Tasarım tokenları: Tailwind tema değişkenleri olarak. */
export function FoundationsPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Temeller" subtitle="Renk, tipografi, köşe ve materyal — hepsi index.css'teki @theme tokenlarından." crumbs={[{ label: 'Kitchen Sink' }, { label: 'Temeller' }]} />

      <Card>
        <CardHeader title="Durum renkleri" subtitle="Yalnızca işlevsel durumlar için (başarılı, uyarı, hata) · koyu modda açılır" />
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-6 xl:grid-cols-11">
          {systemColors.map((c) => (
            <div key={c} className="flex flex-col gap-1.5">
              <span className="h-14 rounded-md" style={{ background: `var(--sys-${c})` }} />
              <span className="text-caption1 font-medium">{c}</span>
            </div>
          ))}
        </div>
      </Card>

      <Card>
        <CardHeader title="Anlamsal renkler" subtitle="Metin, zemin, dolgu ve ayırıcı" />
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          {semantic.map(([n, v]) => (
            <div key={n} className="flex items-center gap-3 rounded-md bg-bg-grouped p-2">
              <span className="size-10 shrink-0 rounded-sm ring-hairline" style={{ background: `var(${v})` }} />
              <span className="min-w-0"><span className="block truncate text-footnote font-semibold">{n}</span><span className="block font-mono text-caption2 text-label-secondary">{v}</span></span>
            </div>
          ))}
          <div className="flex items-center gap-3 rounded-md bg-bg-grouped p-2">
            <span className="size-10 shrink-0 rounded-sm bg-accent" />
            <span><span className="block text-footnote font-semibold">accent</span><span className="block font-mono text-caption2 text-label-secondary">çalışma anında</span></span>
          </div>
        </div>
      </Card>

      <Card>
        <CardHeader title="Tipografi" subtitle="Inter · Apple yazı ölçeği (boyut / satır yüksekliği, px)" />
        <div className="flex flex-col">
          {type.map(([cls, name, m]) => (
            <div key={name} className="flex items-baseline gap-4 py-2.5 not-last:hairline-b">
              <span className="w-28 shrink-0 text-footnote text-label-secondary">{name}<br /><span className="text-caption2">{m}</span></span>
              <span className={`${cls} truncate`}>Hızlı kahverengi tilki</span>
            </div>
          ))}
        </div>
      </Card>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader title="Köşe yarıçapı" subtitle="Normal yuvarlak köşe, squircle yok" />
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {radii.map(([cls, n, use]) => (
              <div key={n} className="flex flex-col gap-1.5">
                <span className={`h-16 bg-accent-tint ring-2 ring-accent ring-inset ${cls}`} />
                <span className="text-footnote font-semibold">{n}</span>
                <span className="text-caption2 text-label-secondary">{use}</span>
              </div>
            ))}
          </div>
        </Card>
        <Card>
          <h3 className="mb-4 text-headline font-semibold">Yüzey katmanları</h3>
          <div className="grid grid-cols-2 gap-3 rounded-md bg-bg-grouped p-4">
            <div className="grid h-24 place-items-center rounded-lg border border-separator bg-bg-grouped-secondary text-subheadline font-medium shadow-sm">Kart</div>
            <div className="glass grid h-24 place-items-center rounded-lg text-subheadline font-medium">.glass · popover</div>
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader title="Gölgeler" subtitle="Kartlar yalnızca sm + 1px kenar; yüzen öğeler lg / xl" />
        <div className="grid grid-cols-2 gap-6 sm:grid-cols-4">
          {['shadow-sm', 'shadow-md', 'shadow-lg', 'shadow-xl'].map((s) => (
            <div key={s} className={`grid h-20 place-items-center rounded-lg border border-separator bg-bg-grouped-secondary text-footnote font-medium ${s}`}>{s}</div>
          ))}
        </div>
      </Card>
    </div>
  );
}
