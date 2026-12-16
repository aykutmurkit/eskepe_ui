import { useMemo, useState } from 'react';
import { Copy, LayoutGrid, List, MoreHorizontal, Pencil, Plus, Star, Trash2 } from 'lucide-react';
import { Badge, Button, Card, DataTable, IconButton, Menu, Modal, PageHeader, SearchField, Segmented, Select, Switch, TextField, type Column } from '@/components/ui';
import { products as seed, type Product } from '@/data/mock';
import { tl } from '@/lib/cn';
import { useToast } from '@/lib/toast';

const categories = ['Tümü', ...Array.from(new Set(seed.map((p) => p.category)))];

function stockBadge(p: Product) {
  if (p.stock === 0) return <Badge tone="danger">Tükendi</Badge>;
  if (p.stock < 10) return <Badge tone="warning">Az · {p.stock}</Badge>;
  return <Badge tone="success">{p.stock} adet</Badge>;
}

function Thumb({ p, size = 44 }: { p: Product; size?: number }) {
  return (
    <span className="grid shrink-0 place-items-center rounded-md font-semibold" style={{ width: size, height: size, fontSize: size * 0.4, background: `color-mix(in srgb, oklch(0.62 0.12 ${p.hue}) 14%, var(--bg-grouped-secondary))`, color: `oklch(0.58 0.12 ${p.hue})` }}>
      {p.name[0]}
    </span>
  );
}

import { useMockLoad } from '@/lib/loader';

export function ProductsPage() {
  const [loading] = useMockLoad(1.4);
  const toast = useToast();
  const [rows, setRows] = useState(seed);
  const [view, setView] = useState<'grid' | 'list'>('grid');
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('Tümü');
  const [edit, setEdit] = useState<Product | null>(null);

  const visible = useMemo(() => {
    const s = q.trim().toLocaleLowerCase('tr-TR');
    return rows.filter((p) => (cat === 'Tümü' || p.category === cat) && (!s || p.name.toLocaleLowerCase('tr-TR').includes(s)));
  }, [rows, q, cat]);

  const save = (p: Product) => {
    setRows((r) => (r.some((x) => x.id === p.id) ? r.map((x) => (x.id === p.id ? p : x)) : [p, ...r]));
    setEdit(null);
    toast({ title: 'Ürün kaydedildi', message: p.name });
  };
  const remove = (p: Product) => { setRows((r) => r.filter((x) => x.id !== p.id)); toast({ title: 'Ürün silindi', message: p.name, tone: 'danger' }); };
  const newProduct = (): Product => ({ id: `P-${Date.now() % 100000}`, name: '', category: 'Ev', price: 0, stock: 0, sold: 0, rating: 0, active: true, hue: Math.floor(Math.random() * 360) });

  const menu = (p: Product) => (
    <Menu trigger={(t) => <IconButton {...t} icon={MoreHorizontal} label="Eylemler" variant="plain" size="sm" />} items={[
      { label: 'Düzenle', icon: Pencil, onSelect: () => setEdit(p) },
      { label: 'Kopyala', icon: Copy, onSelect: () => save({ ...p, id: `P-${Date.now() % 100000}`, name: `${p.name} (kopya)` }) },
      'divider',
      { label: 'Sil', icon: Trash2, destructive: true, onSelect: () => remove(p) },
    ]} />
  );

  const columns: Column<Product>[] = [
    { key: 'name', header: 'Ürün', sort: (p) => p.name, cell: (p) => <span className="flex items-center gap-3"><Thumb p={p} size={36} /><span><span className="block font-medium">{p.name}</span><span className="text-footnote text-label-secondary">{p.id}</span></span></span> },
    { key: 'category', header: 'Kategori', hideBelow: 'md', sort: (p) => p.category, cell: (p) => <span className="text-label-secondary">{p.category}</span> },
    { key: 'stock', header: 'Stok', sort: (p) => p.stock, cell: stockBadge },
    { key: 'sold', header: 'Satış', align: 'right', hideBelow: 'lg', sort: (p) => p.sold, cell: (p) => p.sold.toLocaleString('tr-TR') },
    { key: 'price', header: 'Fiyat', align: 'right', sort: (p) => p.price, cell: (p) => <span className="font-semibold">{tl.format(p.price)}</span> },
    { key: 'active', header: 'Yayında', align: 'center', hideBelow: 'sm', cell: (p) => <span onClick={(e) => e.stopPropagation()}><Switch label="Yayında" checked={p.active} onChange={(v) => setRows((r) => r.map((x) => (x.id === p.id ? { ...x, active: v } : x)))} /></span> },
    { key: 'menu', header: '', cell: (p) => <span onClick={(e) => e.stopPropagation()}>{menu(p)}</span> },
  ];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Ürünler" subtitle={`${rows.length} ürün · ${rows.filter((p) => p.stock < 10).length} stok uyarısı`} crumbs={[{ label: 'Yönetim' }, { label: 'Ürünler' }]}
        actions={<Button icon={Plus} onClick={() => setEdit(newProduct())}>Ürün ekle</Button>} />

      <div className="flex flex-wrap items-center gap-3">
        <SearchField value={q} onChange={setQ} placeholder="Ürün ara" className="w-full sm:w-64" />
        <div className="flex flex-wrap gap-1">
          {categories.map((c) => (
            <button key={c} type="button" onClick={() => setCat(c)}
              className={`pressable h-7 rounded-md border px-2.5 text-footnote font-medium ${cat === c ? 'border-border-strong bg-bg-grouped-secondary text-label shadow-sm' : 'border-transparent text-label-secondary hover:bg-fill-tertiary hover:text-label'}`}>{c}</button>
          ))}
        </div>
        <div className="ml-auto">
          <Segmented size="sm" label="Görünüm" value={view} onChange={setView} options={[{ value: 'grid', icon: LayoutGrid, label: 'Izgara' }, { value: 'list', icon: List, label: 'Liste' }]} />
        </div>
      </div>

      {view === 'grid' ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {visible.map((p) => (
            <Card key={p.id} loading={loading} padded={false} className={`group overflow-hidden transition-shadow hover:shadow-md ${p.active ? '' : 'opacity-60'}`}>
              <div className="relative grid h-36 place-items-center" style={{ background: `linear-gradient(135deg, oklch(0.9 0.06 ${p.hue}), oklch(0.8 0.1 ${p.hue + 40}))` }}>
                <Thumb p={p} size={64} />
                <div className="absolute top-3 left-3">{stockBadge(p)}</div>
                <div className="absolute top-2 right-2 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">{menu(p)}</div>
              </div>
              <div className="flex flex-col gap-1 p-4">
                <p className="text-caption1 text-label-secondary">{p.category}</p>
                <p className="truncate text-headline">{p.name}</p>
                <div className="mt-1 flex items-center justify-between">
                  <span className="text-title3 font-semibold tabular-nums">{tl.format(p.price)}</span>
                  <span className="inline-flex items-center gap-1 text-footnote text-label-secondary"><Star className="size-3.5 fill-label-tertiary text-label-tertiary" />{p.rating.toLocaleString('tr-TR')} · {p.sold} satış</span>
                </div>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Card padded={false}><DataTable loading={loading} rows={visible} columns={columns} rowKey={(p) => p.id} onRowClick={setEdit} pageSize={12} /></Card>
      )}

      {edit && <ProductForm product={edit} isNew={!rows.some((r) => r.id === edit.id)} onClose={() => setEdit(null)} onSave={save} />}
    </div>
  );
}

function ProductForm({ product, isNew, onClose, onSave }: { product: Product; isNew: boolean; onClose: () => void; onSave: (p: Product) => void }) {
  const [p, setP] = useState(product);
  const [touched, setTouched] = useState(false);
  const nameErr = touched && !p.name.trim() ? 'Ürün adı gerekli' : undefined;
  return (
    <Modal open onClose={onClose} title={isNew ? 'Yeni ürün' : 'Ürünü düzenle'}
      footer={<>
        <Button variant="gray" onClick={onClose}>Vazgeç</Button>
        <Button onClick={() => { setTouched(true); if (p.name.trim()) onSave(p); }}>Kaydet</Button>
      </>}>
      <div className="flex flex-col gap-4">
        <TextField label="Ürün adı" value={p.name} onChange={(v) => setP({ ...p, name: v })} error={nameErr} placeholder="ör. Seramik kupa" autoFocus />
        <Select label="Kategori" value={p.category} onChange={(v) => setP({ ...p, category: v })} options={categories.slice(1).map((c) => ({ value: c, label: c }))} />
        <div className="grid grid-cols-2 gap-3">
          <TextField label="Fiyat (₺)" inputMode="numeric" value={String(p.price)} onChange={(v) => setP({ ...p, price: Number(v.replace(/\D/g, '')) || 0 })} />
          <TextField label="Stok" inputMode="numeric" value={String(p.stock)} onChange={(v) => setP({ ...p, stock: Number(v.replace(/\D/g, '')) || 0 })} />
        </div>
        <div className="flex items-center justify-between rounded-md bg-bg-grouped-secondary px-4 py-3">
          <div>
            <p className="text-body">Yayında</p>
            <p className="text-footnote text-label-secondary">Kapalıysa mağazada görünmez</p>
          </div>
          <Switch checked={p.active} onChange={(v) => setP({ ...p, active: v })} label="Yayında" />
        </div>
      </div>
    </Modal>
  );
}
