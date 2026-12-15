import { useEffect, useState } from 'react';
import { CheckCircle2, Cpu, Database, Globe, HardDrive, RefreshCw, TriangleAlert, Zap } from 'lucide-react';
import { Badge, Banner, Button, Card, CardHeader, LineChart, PageHeader, Progress, Ring, StatTile, type Tone } from '@/components/ui';
import { servers } from '@/data/mock';

const seed = Array.from({ length: 40 }, (_, i) => 40 + Math.round(Math.sin(i / 3) * 8 + (i % 4) * 2));

/** Canlı izleme: her 2 sn'de bir gecikme serisi kayar. */
export function MonitoringPage() {
  const [latency, setLatency] = useState(seed);
  const [live, setLive] = useState(true);
  useEffect(() => {
    if (!live) return;
    const t = setInterval(() => setLatency((s) => [...s.slice(1), Math.max(18, Math.min(90, s[s.length - 1]! + Math.round((Math.random() - 0.5) * 14)))]), 2000);
    return () => clearInterval(t);
  }, [live]);
  const last = latency[latency.length - 1]!;
  const tone = (v: number): Tone => (v > 80 ? 'danger' : v > 65 ? 'warning' : 'success');

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Sistem durumu" subtitle="Altyapı ve servislerin canlı görünümü"
        actions={<Button variant={live ? 'tinted' : 'gray'} icon={RefreshCw} onClick={() => setLive((l) => !l)}>{live ? 'Canlı · duraklat' : 'Devam et'}</Button>} />

      <Banner tone="warning" icon={TriangleAlert} title="api-tr-1 yüksek işlemci kullanımı">
        Son 15 dakikada ortalama %81. Otomatik ölçekleme yeni bir örnek başlatıyor.
      </Banner>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile icon={CheckCircle2} tone="success" label="Çalışma süresi" value="99,98%" footnote="Son 90 gün" />
        <StatTile icon={Zap} tone="accent" label="Gecikme (p50)" value={`${last} ms`} footnote="Canlı" />
        <StatTile icon={Globe} tone="teal" label="İstek / dk" value="12,4 B" delta={3.2} />
        <StatTile icon={TriangleAlert} tone="danger" label="Hata oranı" value="0,12%" delta={-0.03} />
      </div>

      <Card>
        <CardHeader title="API gecikmesi" subtitle={live ? 'Canlı · 2 sn aralıkla' : 'Duraklatıldı'}
          action={<span className="inline-flex items-center gap-2 text-footnote text-label-secondary">{live && <span className="size-2 animate-pulse rounded-full bg-success" />}{last} ms</span>} />
        <LineChart labels={latency.map((_, i) => `${(latency.length - i) * 2} sn`)} series={[{ name: 'Gecikme', data: latency }]} format={(v) => `${v} ms`} height={220} />
      </Card>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {servers.map((s) => (
          <Card key={s.name}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-mono text-subheadline font-semibold">{s.name}</p>
                <p className="text-footnote text-label-secondary">{s.region} · {s.latency} ms</p>
              </div>
              <Badge tone={s.status === 'ok' ? 'success' : 'warning'} dot>{s.status === 'ok' ? 'Sağlıklı' : 'Yoğun'}</Badge>
            </div>
            <div className="mt-5 flex items-center gap-5">
              <Ring value={s.cpu} tone={tone(s.cpu)} size={64}>
                <span className="text-footnote font-semibold tabular-nums">{s.cpu}%</span>
              </Ring>
              <div className="flex flex-1 flex-col gap-3">
                <Meter icon={Cpu} label="İşlemci" value={s.cpu} tone={tone(s.cpu)} />
                <Meter icon={HardDrive} label="Bellek" value={s.mem} tone={tone(s.mem)} />
              </div>
            </div>
          </Card>
        ))}
        <Card>
          <div className="flex items-center gap-3">
            <Database className="size-5 text-label-secondary" />
            <p className="text-headline">Depolama</p>
          </div>
          <p className="mt-4 text-title1 font-semibold">1,42 TB <span className="text-subheadline font-normal text-label-secondary">/ 2 TB</span></p>
          <div className="mt-3 flex h-2 gap-px overflow-hidden rounded-xs bg-fill-tertiary">
            <span className="bg-accent" style={{ width: '38%' }} />
            <span className="bg-accent/55" style={{ width: '21%' }} />
            <span className="bg-label-tertiary" style={{ width: '12%' }} />
          </div>
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-footnote text-label-secondary">
            <span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-xs bg-accent" />Veritabanı</span>
            <span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-xs bg-accent/55" />Medya</span>
            <span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-xs bg-label-tertiary" />Yedek</span>
          </div>
        </Card>
      </div>
    </div>
  );
}

function Meter({ icon: I, label, value, tone }: { icon: typeof Cpu; label: string; value: number; tone: Tone }) {
  return (
    <div>
      <div className="mb-1 flex items-center gap-1.5 text-footnote text-label-secondary">
        <I className="size-3.5" />
        <span className="flex-1">{label}</span>
        <span className="font-semibold text-label tabular-nums">{value}%</span>
      </div>
      <Progress size="sm" value={value} tone={tone} />
    </div>
  );
}
