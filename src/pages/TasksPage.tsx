import { useState } from 'react';
import { Filter, Plus } from 'lucide-react';
import { AvatarGroup, Button, Kanban, PageHeader, SearchField, type KanbanCard, type KanbanColumn } from '@/components/ui';
import { useToast } from '@/lib/toast';

const columns: KanbanColumn[] = [
  { id: 'backlog', title: 'Bekleyen', dot: 'var(--label-tertiary)' },
  { id: 'todo', title: 'Yapılacak', dot: 'var(--sys-blue)' },
  { id: 'doing', title: 'Sürüyor', dot: 'var(--sys-orange)', limit: 3 },
  { id: 'review', title: 'İncelemede', dot: 'var(--accent)' },
  { id: 'done', title: 'Tamamlandı', dot: 'var(--sys-green)' },
];

const seed: KanbanCard[] = [
  { id: 'ESK-142', column: 'backlog', title: 'Kargo firması API entegrasyonu', tags: ['Entegrasyon'], priority: 'medium', assignee: 'Can Demir', comments: 2 },
  { id: 'ESK-151', column: 'backlog', title: 'Ürün görselleri için CDN', tags: ['Altyapı'], priority: 'low' },
  { id: 'ESK-137', column: 'todo', title: 'İade formuna fotoğraf yükleme', tags: ['Sipariş', 'UI'], priority: 'high', assignee: 'Zeynep Kaya', due: '18 Ara' },
  { id: 'ESK-139', column: 'todo', title: 'Kampanya kodu raporları', tags: ['Rapor'], priority: 'medium', assignee: 'Ayşe Yılmaz', due: '20 Ara', comments: 4 },
  { id: 'ESK-128', column: 'doing', title: 'Stok uyarı eşiği ayarı', tags: ['Ürün'], priority: 'high', assignee: 'Mehmet Aksoy', due: '16 Ara', comments: 7 },
  { id: 'ESK-131', column: 'doing', title: 'Ödeme sayfasında 3D Secure hatası', tags: ['Ödeme', 'Hata'], priority: 'urgent', assignee: 'Can Demir', due: 'Bugün', comments: 12 },
  { id: 'ESK-124', column: 'review', title: 'Kullanıcı davet e-postası şablonu', tags: ['E-posta'], priority: 'low', assignee: 'Elif Çelik', comments: 3 },
  { id: 'ESK-119', column: 'done', title: 'Koyu mod renk düzeltmeleri', tags: ['UI'], priority: 'medium', assignee: 'Aykut Mürkit' },
  { id: 'ESK-117', column: 'done', title: 'Sipariş CSV dışa aktarımı', tags: ['Sipariş'], priority: 'medium', assignee: 'Ayşe Yılmaz', comments: 1 },
];

/** Görev panosu: Kanban bileşeninin gerçek kullanımı; kartları sürükleyip bırakın. */
export function TasksPage() {
  const toast = useToast();
  const [cards, setCards] = useState(seed);
  const [q, setQ] = useState('');
  const shown = q ? cards.filter((c) => `${c.id} ${c.title} ${c.tags?.join(' ')}`.toLocaleLowerCase('tr-TR').includes(q.toLocaleLowerCase('tr-TR'))) : cards;
  const add = (column: string) => {
    const id = `ESK-${160 + cards.length}`;
    setCards((s) => [...s, { id, column, title: 'Yeni görev', priority: 'medium', tags: ['Taslak'] }]);
    toast({ title: 'Görev eklendi', message: id, action: { label: 'Geri al', onClick: () => setCards((s) => s.filter((c) => c.id !== id)) } });
  };

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title="Görevler" subtitle="Kartları sürükleyerek sütunlar arasında taşıyın." crumbs={[{ label: 'Yönetim' }, { label: 'Görevler' }]}
        actions={<><AvatarGroup names={['Ayşe Yılmaz', 'Can Demir', 'Zeynep Kaya', 'Mehmet Aksoy', 'Elif Çelik']} max={4} size={28} /><Button icon={Plus} onClick={() => add('todo')}>Yeni görev</Button></>} />
      <div className="flex flex-wrap items-center gap-2">
        <SearchField value={q} onChange={setQ} placeholder="Görev ara" className="w-full sm:w-64" />
        <Button variant="gray" icon={Filter} onClick={() => toast({ title: 'Filtreler yakında', tone: 'info' })}>Filtre</Button>
      </div>
      <Kanban columns={columns} cards={shown} onAdd={add}
        onChange={(next) => setCards(q ? [...next, ...cards.filter((c) => !shown.includes(c))] : next)} />
    </div>
  );
}
