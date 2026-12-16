import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, Boxes, ClipboardList, Download, Eye, Plus, ShieldCheck, ShoppingBag, Server, TrendingUp, UserPlus, Wallet, type LucideIcon } from 'lucide-react';
import { Avatar, Badge, BarChart, Button, Card, CardHeader, DonutChart, IconTile, Legend, LineChart, PageHeader, Progress, Segmented, StatTile, type Tone } from '@/components/ui';
import { activity, months, orderStatus, orders, ordersByChannel, products, relTime, revenueLastYear, revenueThisYear, trafficSources, weekDays, type Activity } from '@/data/mock';
import { compact, tl } from '@/lib/cn';
import { useToast } from '@/lib/toast';
import { useMockLoad } from '@/lib/loader';

const actIcon: Record<Activity['kind'], { icon: LucideIcon; tone: Tone }> = {
  order: { icon: ShoppingBag, tone: 'accent' },
  user: { icon: UserPlus, tone: 'purple' },
  product: { icon: Boxes, tone: 'warning' },
  system: { icon: Server, tone: 'gray' },
  security: { icon: ShieldCheck, tone: 'danger' },
};

export function DashboardPage() {
  const toast = useToast();
  const [l1] = useMockLoad(1);
  const [l2] = useMockLoad(1.5);
  const [l3] = useMockLoad(2);
  const [range, setRange] = useState<'6' | '12'>('12');
  const n = Number(range);
  const recent = orders.slice(0, 6);
  const low = products.filter((p) => p.stock < 10).slice(0, 4);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Gösterge paneli"
        subtitle="Günaydın Aykut — bugün 15 Aralık 2026, işler yolunda görünüyor."
        actions={<>
          <Button variant="gray" icon={Download} onClick={() => toast({ title: 'Rapor hazırlanıyor', message: 'Aralık raporu indirilecek.', tone: 'info' })}>Rapor</Button>
          <Button icon={Plus} onClick={() => toast({ title: 'Taslak oluşturuldu', message: 'Yeni ürün taslağı açıldı.' })}>Yeni ürün</Button>
        </>}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile icon={Wallet} tone="success" label="Aylık gelir" value={tl.format(362000)} delta={8.4} trend={revenueThisYear.slice(-8)} footnote="Kasım: ₺334.000" />
        <StatTile icon={ClipboardList} tone="accent" label="Sipariş" value="1.284" delta={5.1} trend={[30, 34, 31, 38, 42, 40, 47, 52]} footnote="Bu ay" />
        <StatTile icon={Eye} tone="purple" label="Ziyaretçi" value={compact.format(44050)} delta={12.6} trend={[20, 24, 22, 27, 26, 31, 35, 38]} footnote="Son 30 gün" />
        <StatTile icon={TrendingUp} tone="warning" label="Dönüşüm" value="2,91%" delta={-0.4} trend={[3.2, 3.1, 3.0, 3.1, 2.9, 3.0, 2.9, 2.91]} footnote="Ziyaretten siparişe" />
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card loading={l1} className="xl:col-span-2">
          <CardHeader title="Gelir" subtitle="Bu yıl ve geçen yıl, aylık"
            action={<Segmented size="sm" value={range} onChange={setRange} options={[{ value: '6', label: '6 ay' }, { value: '12', label: '12 ay' }]} />} />
          <LineChart labels={months.slice(-n)} format={(v) => tl.format(v)}
            series={[{ name: '2026', data: revenueThisYear.slice(-n) }, { name: '2025', data: revenueLastYear.slice(-n), color: 'var(--label-tertiary)' }]} />
          <div className="mt-3"><Legend items={[{ name: '2026' }, { name: '2025', color: 'var(--label-tertiary)', dashed: true }]} /></div>
        </Card>
        <Card loading={l1}>
          <CardHeader title="Trafik kaynakları" subtitle="Son 30 gün" />
          <DonutChart data={trafficSources} label="ziyaret" center={compact.format(trafficSources.reduce((a, s) => a + s.value, 0))} />
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card loading={l2} className="xl:col-span-2" padded={false}>
          <div className="flex items-center justify-between border-b border-separator px-5 py-4">
            <div>
              <h3 className="text-headline font-semibold">Son siparişler</h3>
              <p className="text-footnote text-label-secondary">Bugün 6 yeni sipariş</p>
            </div>
            <Link to="/orders" className="text-subheadline font-medium text-accent hover:underline">Tümünü gör</Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <tbody>
                {recent.map((o) => (
                  <tr key={o.id} className="not-last:border-b not-last:border-separator">
                    <td className="w-10 py-2.5 pl-5"><Avatar name={o.customer} size={28} /></td>
                    <td className="px-3 py-2.5">
                      <p className="text-subheadline font-medium">{o.customer}</p>
                      <p className="text-footnote text-label-tertiary"><span className="font-mono">{o.id}</span> · {o.items} ürün · {o.channel}</p>
                    </td>
                    <td className="px-3 py-2.5 max-sm:hidden"><Badge tone={orderStatus[o.status].tone} dot>{orderStatus[o.status].label}</Badge></td>
                    <td className="py-2.5 pr-5 text-right text-subheadline font-medium tabular-nums">{tl.format(o.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
        <Card loading={l2}>
          <CardHeader title="Son etkinlik" action={<Bell className="size-4 text-label-tertiary" strokeWidth={1.5} />} />
          <ol className="relative flex flex-col gap-4 before:absolute before:top-2 before:bottom-2 before:left-[13px] before:w-px before:bg-separator">
            {activity.map((a) => {
              const k = actIcon[a.kind];
              return (
                <li key={a.id} className="relative flex gap-3">
                  <span className="relative grid size-7 shrink-0 place-items-center rounded-full border border-separator bg-bg-grouped-secondary"><IconTile icon={k.icon} tone={k.tone} size="sm" /></span>
                  <div className="min-w-0 flex-1">
                    <p className="text-subheadline text-label-secondary"><span className="font-medium text-label">{a.who}</span> {a.what} <span className="font-medium text-label">{a.target}</span></p>
                    <p className="text-caption1 text-label-tertiary">{relTime(a.at)}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card loading={l3}>
          <CardHeader title="Kanala göre siparişler" subtitle="Bu hafta" action={<Legend items={ordersByChannel.map((s) => ({ name: s.name }))} />} />
          <BarChart labels={weekDays} series={ordersByChannel} stacked />
        </Card>
        <Card loading={l3}>
          <CardHeader title="Stok uyarıları" subtitle="10 adedin altındaki ürünler" action={<Link to="/products" className="text-subheadline font-medium text-accent hover:underline">Ürünler</Link>} />
          <ul className="flex flex-col gap-4">
            {low.map((p) => (
              <li key={p.id} className="flex items-center gap-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-md text-subheadline font-semibold" style={{ background: `color-mix(in srgb, oklch(0.62 0.12 ${p.hue}) 14%, var(--bg-grouped-secondary))`, color: `oklch(0.58 0.12 ${p.hue})` }}>{p.name[0]}</span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-subheadline font-medium">{p.name}</p>
                    {p.stock === 0 ? <Badge tone="danger">Tükendi</Badge> : <Badge tone="warning">{p.stock} adet</Badge>}
                  </div>
                  <Progress className="mt-2" value={(p.stock / 10) * 100} tone={p.stock === 0 ? 'danger' : 'warning'} />
                </div>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
