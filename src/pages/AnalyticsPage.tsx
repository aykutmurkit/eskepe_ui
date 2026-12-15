import { useState } from 'react';
import { Clock, MousePointerClick, Repeat, Smartphone, Users } from 'lucide-react';
import { BarChart, Card, CardHeader, DonutChart, Legend, LineChart, PageHeader, Progress, Segmented, StatTile } from '@/components/ui';
import { days30, signups30, visitors30 } from '@/data/mock';

const funnel = [
  { step: 'Ziyaret', value: 44050 },
  { step: 'Ürün görüntüleme', value: 21380 },
  { step: 'Sepete ekleme', value: 5420 },
  { step: 'Ödeme başlatma', value: 2140 },
  { step: 'Sipariş', value: 1284 },
];

const pages = [
  { path: '/', views: 18420, time: '1:42' },
  { path: '/urunler/seramik-kupa', views: 6210, time: '2:18' },
  { path: '/kampanyalar/aralik', views: 5380, time: '1:05' },
  { path: '/urunler/yun-battaniye', views: 4120, time: '2:41' },
  { path: '/sepet', views: 3290, time: '3:12' },
];

const hours = Array.from({ length: 24 }, (_, h) => `${h}`);
const heat = Array.from({ length: 7 }, (_, d) => hours.map((_, h) => Math.max(0, Math.sin(((h - 6) / 24) * Math.PI * 2 - 0.6) * 0.8 + 0.25 + (d >= 5 ? 0.15 : 0) + ((h * 7 + d * 3) % 5) * 0.04)));

export function AnalyticsPage() {
  const [metric, setMetric] = useState<'visitors' | 'signups'>('visitors');
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Analitik" subtitle="Son 30 günün trafik ve dönüşüm verileri" crumbs={[{ label: 'Genel', to: '/' }, { label: 'Analitik' }]} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile icon={Users} tone="accent" label="Tekil ziyaretçi" value="31.204" delta={9.8} />
        <StatTile icon={Clock} tone="teal" label="Ort. oturum" value="2:36" delta={4.2} />
        <StatTile icon={MousePointerClick} tone="purple" label="Hemen çıkma" value="38,2%" delta={-2.1} />
        <StatTile icon={Repeat} tone="success" label="Geri gelen" value="27,5%" delta={1.3} />
      </div>

      <Card>
        <CardHeader title={metric === 'visitors' ? 'Günlük ziyaretçi' : 'Günlük kayıt'} subtitle="Son 30 gün"
          action={<Segmented size="sm" value={metric} onChange={setMetric} options={[{ value: 'visitors', label: 'Ziyaretçi' }, { value: 'signups', label: 'Kayıt' }]} />} />
        <LineChart height={280} labels={days30} series={[{ name: metric === 'visitors' ? 'Ziyaretçi' : 'Kayıt', data: metric === 'visitors' ? visitors30 : signups30 }]} />
      </Card>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader title="Dönüşüm hunisi" subtitle="Ziyaretten siparişe" />
          <div className="flex flex-col gap-3.5">
            {funnel.map((f, i) => {
              const pct = (f.value / funnel[0]!.value) * 100;
              const drop = i > 0 ? 100 - (f.value / funnel[i - 1]!.value) * 100 : 0;
              return (
                <div key={f.step}>
                  <div className="mb-1.5 flex items-baseline justify-between gap-2">
                    <span className="text-subheadline font-medium">{f.step}</span>
                    <span className="text-footnote text-label-secondary tabular-nums">
                      {f.value.toLocaleString('tr-TR')} · <span className="font-semibold text-label">{pct.toFixed(1)}%</span>
                      {i > 0 && <span className="ml-2 text-danger">−{drop.toFixed(0)}%</span>}
                    </span>
                  </div>
                  <div className="h-7 overflow-hidden rounded-sm bg-fill-quaternary">
                    <div className="h-full rounded-sm bg-accent transition-[width] duration-700 ease-spring" style={{ width: `${pct}%`, opacity: 1 - i * 0.14 }} />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
        <Card>
          <CardHeader title="Cihazlar" subtitle="Oturumların dağılımı" action={<Smartphone className="size-5 text-label-tertiary" />} />
          <DonutChart label="oturum" data={[{ name: 'iPhone', value: 15820 }, { name: 'Android', value: 9340 }, { name: 'Mac', value: 7110 }, { name: 'Windows', value: 6950 }, { name: 'iPad', value: 2410 }]} />
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-5">
        <Card className="xl:col-span-3">
          <CardHeader title="Saatlik yoğunluk" subtitle="Gün × saat, oturum sayısı" />
          <div className="overflow-x-auto">
            <div className="grid min-w-[560px] gap-1" style={{ gridTemplateColumns: '36px repeat(24, minmax(0, 1fr))' }}>
              {['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'].map((d, di) => (
                <div key={d} className="contents">
                  <span className="self-center text-caption1 text-label-secondary">{d}</span>
                  {heat[di]!.map((v, h) => (
                    <span key={h} title={`${d} ${h}:00`} className="aspect-square rounded-[4px] bg-accent" style={{ opacity: 0.08 + Math.min(1, v) * 0.92 }} />
                  ))}
                </div>
              ))}
              <span />
              {hours.map((h) => <span key={h} className="text-center text-caption2 text-label-tertiary">{Number(h) % 3 === 0 ? h : ''}</span>)}
            </div>
          </div>
        </Card>
        <Card className="xl:col-span-2">
          <CardHeader title="En çok görüntülenen" subtitle="Sayfa · ort. süre" />
          <ul className="flex flex-col gap-3">
            {pages.map((p) => (
              <li key={p.path}>
                <div className="mb-1 flex justify-between gap-3 text-subheadline">
                  <span className="truncate font-mono text-footnote">{p.path}</span>
                  <span className="shrink-0 tabular-nums text-label-secondary">{p.views.toLocaleString('tr-TR')} · {p.time}</span>
                </div>
                <Progress size="sm" value={(p.views / pages[0]!.views) * 100} />
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <Card>
        <CardHeader title="Yeni ve geri gelen kullanıcılar" subtitle="Haftalık" action={<Legend items={[{ name: 'Yeni' }, { name: 'Geri gelen' }]} />} />
        <BarChart labels={['H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'H7', 'H8']} series={[{ name: 'Yeni', data: [820, 910, 870, 1040, 1120, 990, 1210, 1340] }, { name: 'Geri gelen', data: [410, 430, 480, 470, 520, 560, 590, 640] }]} />
      </Card>
    </div>
  );
}
