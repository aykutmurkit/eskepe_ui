import { useMemo, useState } from 'react';
import { CheckCheck, Download, Mail, Package, Printer, Truck, X } from 'lucide-react';
import { Alert, Avatar, Badge, Button, Card, DataTable, Drawer, ListRow, PageHeader, Section, SearchField, Segmented, type Column } from '@/components/ui';
import { orderStatus, orders as seed, type Order, type OrderStatus } from '@/data/mock';
import { dateFmt, timeFmt, tl } from '@/lib/cn';
import { useToast } from '@/lib/toast';

type Filter = 'all' | 'open' | 'delivered' | 'closed';
const filterMatch: Record<Filter, (s: OrderStatus) => boolean> = {
  all: () => true,
  open: (s) => s === 'pending' || s === 'paid' || s === 'shipped',
  delivered: (s) => s === 'delivered',
  closed: (s) => s === 'cancelled' || s === 'refunded',
};

import { useMockLoad } from '@/lib/loader';

export function OrdersPage() {
  const [loading] = useMockLoad(1.4);
  const toast = useToast();
  const [rows, setRows] = useState(seed);
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [detail, setDetail] = useState<Order | null>(null);
  const [confirmCancel, setConfirmCancel] = useState(false);

  const visible = useMemo(() => {
    const s = q.trim().toLocaleLowerCase('tr-TR');
    return rows.filter((o) => filterMatch[filter](o.status) && (!s || `${o.id} ${o.customer} ${o.email}`.toLocaleLowerCase('tr-TR').includes(s)));
  }, [rows, q, filter]);

  const counts = useMemo(() => Object.fromEntries((Object.keys(filterMatch) as Filter[]).map((f) => [f, rows.filter((o) => filterMatch[f](o.status)).length])) as Record<Filter, number>, [rows]);

  const setStatus = (ids: Set<string>, status: OrderStatus) => {
    setRows((r) => r.map((o) => (ids.has(o.id) ? { ...o, status } : o)));
    setDetail((d) => (d && ids.has(d.id) ? { ...d, status } : d));
  };

  const exportCsv = () => {
    const head = 'Sipariş,Müşteri,E-posta,Ürün,Tutar,Durum,Tarih,Kanal\n';
    const body = visible.map((o) => [o.id, o.customer, o.email, o.items, o.total, orderStatus[o.status].label, o.date.toISOString(), o.channel].join(',')).join('\n');
    const url = URL.createObjectURL(new Blob(['﻿' + head + body], { type: 'text/csv;charset=utf-8' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: 'siparisler.csv' });
    a.click();
    URL.revokeObjectURL(url);
    toast({ title: 'CSV indirildi', message: `${visible.length} sipariş` });
  };

  const columns: Column<Order>[] = [
    { key: 'id', header: 'Sipariş', cell: (o) => <span className="font-semibold tabular-nums">{o.id}</span>, sort: (o) => o.id },
    {
      key: 'customer', header: 'Müşteri', sort: (o) => o.customer, cell: (o) => (
        <span className="flex items-center gap-3">
          <Avatar name={o.customer} size={30} />
          <span className="min-w-0">
            <span className="block truncate font-medium">{o.customer}</span>
            <span className="block truncate text-footnote text-label-secondary">{o.email}</span>
          </span>
        </span>
      ),
    },
    { key: 'date', header: 'Tarih', hideBelow: 'md', sort: (o) => o.date.getTime(), cell: (o) => <span className="text-label-secondary">{dateFmt.format(o.date)}</span> },
    { key: 'channel', header: 'Kanal', hideBelow: 'lg', cell: (o) => o.channel },
    { key: 'status', header: 'Durum', sort: (o) => o.status, cell: (o) => <Badge tone={orderStatus[o.status].tone} dot>{orderStatus[o.status].label}</Badge> },
    { key: 'total', header: 'Tutar', align: 'right', sort: (o) => o.total, cell: (o) => <span className="font-semibold">{tl.format(o.total)}</span> },
  ];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Siparişler" subtitle={`${rows.length} sipariş · ${counts.open} açık`} crumbs={[{ label: 'Yönetim' }, { label: 'Siparişler' }]}
        actions={<Button variant="gray" icon={Download} onClick={exportCsv}>CSV indir</Button>} />

      <Card padded={false}>
        <div className="flex flex-wrap items-center gap-3 p-4">
          <SearchField value={q} onChange={setQ} placeholder="Sipariş no, müşteri, e-posta" className="w-full sm:w-72" />
          <div className="max-w-full overflow-x-auto">
            <Segmented<Filter> size="sm" value={filter} onChange={setFilter} options={[
              { value: 'all', label: `Tümü ${counts.all}` },
              { value: 'open', label: `Açık ${counts.open}` },
              { value: 'delivered', label: `Teslim ${counts.delivered}` },
              { value: 'closed', label: `Kapalı ${counts.closed}` },
            ]} />
          </div>
        </div>

        {selected.size > 0 && (
          <div className="mx-4 mb-3 flex animate-fade-in flex-wrap items-center gap-2 rounded-md bg-accent-tint px-4 py-2">
            <span className="mr-auto text-subheadline font-semibold text-accent">{selected.size} sipariş seçildi</span>
            <Button size="sm" variant="plain" icon={Truck} onClick={() => { setStatus(selected, 'shipped'); toast({ title: 'Kargoya verildi', message: `${selected.size} sipariş` }); setSelected(new Set()); }}>Kargoya ver</Button>
            <Button size="sm" variant="plain" icon={CheckCheck} onClick={() => { setStatus(selected, 'delivered'); toast({ title: 'Teslim edildi olarak işaretlendi' }); setSelected(new Set()); }}>Teslim edildi</Button>
            <Button size="sm" variant="plain" destructive icon={X} onClick={() => setConfirmCancel(true)}>İptal et</Button>
          </div>
        )}

        <DataTable loading={loading} rows={visible} columns={columns} rowKey={(o) => o.id} selectable selected={selected} onSelectedChange={setSelected} onRowClick={setDetail} />
      </Card>

      <Drawer open={!!detail} onClose={() => setDetail(null)} title={detail ? `Sipariş ${detail.id}` : ''}
        footer={detail && <>
          <Button variant="gray" icon={Printer} full onClick={() => toast({ title: 'Fatura yazdırılıyor', tone: 'info' })}>Fatura</Button>
          {detail.status !== 'delivered' && detail.status !== 'cancelled' && (
            <Button icon={detail.status === 'shipped' ? CheckCheck : Truck} full onClick={() => { setStatus(new Set([detail.id]), detail.status === 'shipped' ? 'delivered' : 'shipped'); toast({ title: 'Durum güncellendi' }); }}>
              {detail.status === 'shipped' ? 'Teslim edildi' : 'Kargoya ver'}
            </Button>
          )}
        </>}>
        {detail && (
          <div className="flex flex-col gap-5">
            <div className="flex items-center gap-3">
              <Avatar name={detail.customer} size={48} />
              <div className="min-w-0 flex-1">
                <p className="text-headline">{detail.customer}</p>
                <p className="truncate text-footnote text-label-secondary">{detail.email}</p>
              </div>
              <Badge tone={orderStatus[detail.status].tone} dot>{orderStatus[detail.status].label}</Badge>
            </div>
            <div className="rounded-lg border border-separator bg-bg-grouped p-4">
              <p className="text-footnote text-label-secondary">Toplam</p>
              <p className="text-large-title font-semibold tabular-nums">{tl.format(detail.total)}</p>
              <p className="text-footnote text-label-secondary">{detail.items} ürün · {detail.payment}</p>
            </div>
            <Section title="Ayrıntılar">
              <ListRow icon={Package} tone="accent" title="Tarih" value={`${dateFmt.format(detail.date)} ${timeFmt.format(detail.date)}`} />
              <ListRow icon={Truck} tone="teal" title="Kanal" value={detail.channel} />
              <ListRow icon={Mail} tone="purple" title="Müşteriye yaz" onClick={() => toast({ title: 'E-posta taslağı açıldı', tone: 'info' })} chevron />
            </Section>
            <Section title="Zaman çizelgesi">
              {(['pending', 'paid', 'shipped', 'delivered'] as OrderStatus[]).map((s, i, arr) => {
                const reached = arr.indexOf(detail.status) >= i || (detail.status === 'delivered');
                return <ListRow key={s} title={orderStatus[s].label} trailing={<span className={reached ? 'text-success' : 'text-label-tertiary'}>{reached ? '✓' : '—'}</span>} />;
              })}
            </Section>
          </div>
        )}
      </Drawer>

      <Alert open={confirmCancel} onClose={() => setConfirmCancel(false)} destructive confirmLabel="İptal et" cancelLabel="Vazgeç"
        title={`${selected.size} sipariş iptal edilsin mi?`} message="Müşterilere iptal bildirimi gönderilir. Bu işlem geri alınamaz."
        onConfirm={() => { setStatus(selected, 'cancelled'); toast({ title: 'Siparişler iptal edildi', tone: 'danger' }); setSelected(new Set()); }} />
    </div>
  );
}
