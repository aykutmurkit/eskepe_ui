import { useMemo, useState } from 'react';
import { Ban, Mail, MoreHorizontal, RotateCcw, Send, ShieldCheck, UserPlus } from 'lucide-react';
import { Avatar, Badge, Button, Card, DataTable, IconButton, Menu, Modal, PageHeader, SearchField, Select, StatTile, TextField, type Column, type Tone } from '@/components/ui';
import { relTime, users as seed, type Role, type User, type UserStatus } from '@/data/mock';
import { dateFmt, tl } from '@/lib/cn';
import { useToast } from '@/lib/toast';
import { Users, UserCheck, Clock } from 'lucide-react';

const statusInfo: Record<UserStatus, { label: string; tone: Tone }> = {
  active: { label: 'Etkin', tone: 'success' },
  invited: { label: 'Davetli', tone: 'info' },
  suspended: { label: 'Askıda', tone: 'danger' },
};
const roleTone: Record<Role, Tone> = { Yönetici: 'purple', Editör: 'accent', Destek: 'teal', Görüntüleyici: 'gray' };
const roles: Role[] = ['Yönetici', 'Editör', 'Destek', 'Görüntüleyici'];

import { useMockLoad } from '@/lib/loader';

export function UsersPage() {
  const [loading] = useMockLoad(1.4);
  const toast = useToast();
  const [rows, setRows] = useState(seed);
  const [q, setQ] = useState('');
  const [role, setRole] = useState('all');
  const [invite, setInvite] = useState(false);

  const visible = useMemo(() => {
    const s = q.trim().toLocaleLowerCase('tr-TR');
    return rows.filter((u) => (role === 'all' || u.role === role) && (!s || `${u.name} ${u.email} ${u.city}`.toLocaleLowerCase('tr-TR').includes(s)));
  }, [rows, q, role]);

  const update = (id: string, patch: Partial<User>) => setRows((r) => r.map((u) => (u.id === id ? { ...u, ...patch } : u)));

  const columns: Column<User>[] = [
    {
      key: 'name', header: 'Kullanıcı', sort: (u) => u.name, cell: (u) => (
        <span className="flex items-center gap-3">
          <Avatar name={u.name} size={36} status={u.online} />
          <span className="min-w-0"><span className="block truncate font-medium">{u.name}</span><span className="block truncate text-footnote text-label-secondary">{u.email}</span></span>
        </span>
      ),
    },
    { key: 'role', header: 'Rol', sort: (u) => u.role, cell: (u) => <Badge tone={roleTone[u.role]}>{u.role}</Badge> },
    { key: 'status', header: 'Durum', sort: (u) => u.status, cell: (u) => <Badge tone={statusInfo[u.status].tone} dot>{statusInfo[u.status].label}</Badge> },
    { key: 'city', header: 'Şehir', hideBelow: 'lg', sort: (u) => u.city, cell: (u) => <span className="text-label-secondary">{u.city}</span> },
    { key: 'seen', header: 'Son görülme', hideBelow: 'md', sort: (u) => u.lastSeen.getTime(), cell: (u) => <span className="text-label-secondary">{u.online === 'online' ? 'Çevrimiçi' : relTime(u.lastSeen)}</span> },
    { key: 'spent', header: 'Harcama', align: 'right', hideBelow: 'lg', sort: (u) => u.spent, cell: (u) => tl.format(u.spent) },
    {
      key: 'menu', header: '', cell: (u) => (
        <Menu trigger={(t) => <IconButton {...t} icon={MoreHorizontal} label="Eylemler" variant="plain" size="sm" />} items={[
          { label: 'E-posta gönder', icon: Mail, onSelect: () => toast({ title: 'E-posta taslağı açıldı', message: u.email, tone: 'info' }) },
          { label: 'Yönetici yap', icon: ShieldCheck, onSelect: () => { update(u.id, { role: 'Yönetici' }); toast({ title: 'Rol güncellendi', message: `${u.name} → Yönetici` }); } },
          ...(u.status === 'invited' ? [{ label: 'Daveti yeniden gönder', icon: Send, onSelect: () => toast({ title: 'Davet gönderildi', message: u.email }) }] : []),
          'divider',
          u.status === 'suspended'
            ? { label: 'Askıyı kaldır', icon: RotateCcw, onSelect: () => { update(u.id, { status: 'active' }); toast({ title: 'Hesap etkinleştirildi' }); } }
            : { label: 'Askıya al', icon: Ban, destructive: true, onSelect: () => { update(u.id, { status: 'suspended', online: 'offline' }); toast({ title: 'Hesap askıya alındı', message: u.name, tone: 'warning' }); } },
        ]} />
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Kullanıcılar" crumbs={[{ label: 'Yönetim' }, { label: 'Kullanıcılar' }]} subtitle="Ekip üyeleri ve müşteri hesapları"
        actions={<Button icon={UserPlus} onClick={() => setInvite(true)}>Kullanıcı davet et</Button>} />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatTile icon={Users} label="Toplam" value={rows.length} tone="accent" />
        <StatTile icon={UserCheck} label="Şu an çevrimiçi" value={rows.filter((u) => u.online === 'online').length} tone="success" />
        <StatTile icon={Clock} label="Bekleyen davet" value={rows.filter((u) => u.status === 'invited').length} tone="warning" />
      </div>

      <Card padded={false}>
        <div className="flex flex-wrap items-center gap-3 p-4">
          <SearchField value={q} onChange={setQ} placeholder="Ad, e-posta, şehir" className="w-full sm:w-72" />
          <Select className="w-48" value={role} onChange={setRole} aria-label="Rol" options={[{ value: 'all', label: 'Tüm roller' }, ...roles.map((r) => ({ value: r, label: r }))]} />
          <span className="ml-auto text-footnote text-label-secondary">{visible.length} sonuç</span>
        </div>
        <DataTable loading={loading} rows={visible} columns={columns} rowKey={(u) => u.id} pageSize={10} />
      </Card>

      <InviteModal open={invite} onClose={() => setInvite(false)} onInvite={(name, email, r) => {
        setRows((rs) => [{ id: `U-${Date.now() % 100000}`, name, email, role: r, status: 'invited', city: '—', joined: new Date(), lastSeen: new Date(), orders: 0, spent: 0, online: 'offline' }, ...rs]);
        toast({ title: 'Davet gönderildi', message: email });
      }} />
    </div>
  );
}

function InviteModal({ open, onClose, onInvite }: { open: boolean; onClose: () => void; onInvite: (name: string, email: string, role: Role) => void }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<Role>('Editör');
  const [tried, setTried] = useState(false);
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  const submit = () => {
    setTried(true);
    if (!name.trim() || !emailOk) return;
    onInvite(name.trim(), email.trim(), role);
    setName(''); setEmail(''); setTried(false);
    onClose();
  };
  return (
    <Modal open={open} onClose={onClose} title="Kullanıcı davet et" size="sm"
      footer={<><Button variant="gray" onClick={onClose}>Vazgeç</Button><Button icon={Send} onClick={submit}>Davet gönder</Button></>}>
      <div className="flex flex-col gap-4">
        <p className="text-subheadline text-label-secondary">Davet bağlantısı 7 gün geçerli olur. Kullanıcı ilk girişte şifresini belirler.</p>
        <TextField label="Ad soyad" value={name} onChange={setName} error={tried && !name.trim() ? 'Ad gerekli' : undefined} autoFocus />
        <TextField label="E-posta" type="email" value={email} onChange={setEmail} icon={Mail} error={tried && !emailOk ? 'Geçerli bir e-posta girin' : undefined} />
        <Select label="Rol" value={role} onChange={(v) => setRole(v as Role)} options={roles.map((r) => ({ value: r, label: r }))} />
        <p className="text-footnote text-label-secondary">Kayıt tarihi: {dateFmt.format(new Date())}</p>
      </div>
    </Modal>
  );
}
