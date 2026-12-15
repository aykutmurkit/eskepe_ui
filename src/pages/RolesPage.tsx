import { useState } from 'react';
import { Check, Crown, Eye, Headset, PenLine, Save, type LucideIcon } from 'lucide-react';
import { AvatarGroup, Button, Card, IconTile, PageHeader, type Tone } from '@/components/ui';
import { cn } from '@/lib/cn';
import { users } from '@/data/mock';
import { useToast } from '@/lib/toast';

type RoleKey = 'Yönetici' | 'Editör' | 'Destek' | 'Görüntüleyici';
const roleMeta: Record<RoleKey, { icon: LucideIcon; tone: Tone; desc: string }> = {
  Yönetici: { icon: Crown, tone: 'purple', desc: 'Her şeye tam erişim' },
  Editör: { icon: PenLine, tone: 'accent', desc: 'İçerik ve ürün yönetimi' },
  Destek: { icon: Headset, tone: 'teal', desc: 'Sipariş ve müşteri desteği' },
  Görüntüleyici: { icon: Eye, tone: 'gray', desc: 'Yalnız okuma' },
};
const resources = ['Siparişler', 'Ürünler', 'Kullanıcılar', 'Raporlar', 'Ayarlar', 'Faturalama'];
const actions = ['Görüntüle', 'Oluştur', 'Düzenle', 'Sil'] as const;

const initial: Record<RoleKey, Record<string, boolean>> = {
  Yönetici: Object.fromEntries(resources.flatMap((r) => actions.map((a) => [`${r}:${a}`, true]))),
  Editör: Object.fromEntries(resources.flatMap((r) => actions.map((a) => [`${r}:${a}`, ['Siparişler', 'Ürünler', 'Raporlar'].includes(r) && a !== 'Sil']))),
  Destek: Object.fromEntries(resources.flatMap((r) => actions.map((a) => [`${r}:${a}`, (r === 'Siparişler' && a !== 'Sil') || (r === 'Kullanıcılar' && a === 'Görüntüle')]))),
  Görüntüleyici: Object.fromEntries(resources.flatMap((r) => actions.map((a) => [`${r}:${a}`, a === 'Görüntüle' && r !== 'Faturalama' && r !== 'Ayarlar']))),
};

export function RolesPage() {
  const toast = useToast();
  const [perm, setPerm] = useState(initial);
  const [active, setActive] = useState<RoleKey>('Editör');
  const [dirty, setDirty] = useState(false);
  const locked = active === 'Yönetici';
  const toggle = (k: string) => {
    if (locked) return;
    setPerm((p) => ({ ...p, [active]: { ...p[active], [k]: !p[active][k] } }));
    setDirty(true);
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Roller ve yetkiler" subtitle="Hangi rolün neyi yapabileceğini belirleyin" crumbs={[{ label: 'Yönetim' }, { label: 'Roller' }]}
        actions={<Button icon={Save} disabled={!dirty} onClick={() => { setDirty(false); toast({ title: 'Yetkiler kaydedildi' }); }}>Kaydet</Button>} />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {(Object.keys(roleMeta) as RoleKey[]).map((r) => {
          const m = roleMeta[r];
          const members = users.filter((u) => u.role === r).map((u) => u.name);
          const count = Object.values(perm[r]).filter(Boolean).length;
          return (
            <button key={r} type="button" onClick={() => setActive(r)}
              className={cn('pressable flex flex-col gap-3 rounded-lg border bg-bg-grouped-secondary p-4 text-left shadow-sm', active === r ? 'border-accent ring-3 ring-accent/15' : 'border-separator hover:border-border-strong')}>
              <div className="flex items-center gap-3">
                <IconTile icon={m.icon} tone={m.tone} />
                <div className="min-w-0">
                  <p className="text-headline font-semibold">{r}</p>
                  <p className="truncate text-footnote text-label-secondary">{m.desc}</p>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <AvatarGroup names={members} max={4} size={26} />
                <span className="text-footnote text-label-secondary">{count}/{resources.length * actions.length} izin</span>
              </div>
            </button>
          );
        })}
      </div>

      <Card padded={false}>
        <div className="flex items-center justify-between gap-3 p-5 pb-3">
          <div>
            <h3 className="text-headline">{active} izinleri</h3>
            <p className="text-footnote text-label-secondary">{locked ? 'Yönetici rolü kilitli: her izne sahiptir.' : 'Hücreye tıklayarak izni açıp kapatın.'}</p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] text-left">
            <thead>
              <tr className="border-y border-separator bg-bg-grouped">
                <th className="py-2 pl-5 text-footnote font-medium text-label-secondary">Kaynak</th>
                {actions.map((a) => <th key={a} className="px-3 py-2 text-center text-footnote font-medium text-label-secondary">{a}</th>)}
              </tr>
            </thead>
            <tbody>
              {resources.map((r) => (
                <tr key={r} className="not-last:hairline-b">
                  <td className="py-3 pl-5 text-subheadline font-medium">{r}</td>
                  {actions.map((a) => {
                    const k = `${r}:${a}`;
                    const on = perm[active][k];
                    return (
                      <td key={a} className="px-3 py-2 text-center">
                        <button type="button" role="checkbox" aria-checked={on} aria-label={`${r} · ${a}`} disabled={locked} onClick={() => toggle(k)}
                          className={cn('pressable inline-grid size-4 place-items-center rounded-xs border transition-colors',
                            on ? 'border-accent bg-accent text-on-accent' : 'border-border-strong bg-bg-grouped-secondary text-transparent hover:border-label-tertiary', locked && 'opacity-50')}>
                          <Check className="size-3" strokeWidth={3} />
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
