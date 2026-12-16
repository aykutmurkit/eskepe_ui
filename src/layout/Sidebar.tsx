import { useEffect, useMemo, useState } from 'react';
import { Link, matchPath, useLocation } from 'react-router-dom';
import { ChevronDown, ChevronRight, PanelLeft, Search, Settings, X } from 'lucide-react';
import { cn } from '@/lib/cn';
import { Avatar } from '@/components/ui';
import { isParent, navTree, type NavGroup, type NavItem, type NavLeaf, type NavParent } from './nav';
import { BrandMark } from './BrandMark';

const STORE = 'esk.sidebar.closed';

function useCollapsedGroups() {
  const [closed, setClosed] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem(STORE) ?? '[]'); } catch { return []; }
  });
  useEffect(() => localStorage.setItem(STORE, JSON.stringify(closed)), [closed]);
  const toggle = (k: string) => setClosed((c) => (c.includes(k) ? c.filter((x) => x !== k) : [...c, k]));
  return { closed, toggle };
}

/** Açık iç içe menüler; içlerindeki bir sayfa açılınca kendiliğinden açılır. */
function useOpenParents(pathname: string) {
  const [open, setOpen] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem(OPEN_STORE) ?? '[]'); } catch { return []; }
  });
  useEffect(() => localStorage.setItem(OPEN_STORE, JSON.stringify(open)), [open]);
  useEffect(() => {
    const p = navTree.flatMap((g) => g.items).find((i) => isParent(i) && i.children.some((c) => matchPath(leafPath(c.to), pathname)));
    if (p && isParent(p)) setOpen((o) => (o.includes(p.key) ? o : [...o, p.key]));
  }, [pathname]);
  const toggle = (k: string) => setOpen((o) => (o.includes(k) ? o.filter((x) => x !== k) : [...o, k]));
  return { open, toggle };
}

const OPEN_STORE = 'esk.sidebar.open';

/** Bağlantı "/yol#bölüm" ise yol + bölüm birlikte, değilse yalnız yol eşleşir. */
function isLeafActive(to: string, pathname: string, hash: string) {
  const [path, frag] = to.split('#');
  if (!matchPath({ path: path!, end: true }, pathname)) return false;
  return frag ? hash === `#${frag}` : true;
}
const leafPath = (to: string) => to.split('#')[0]!;
const norm = (t: string) => t.toLocaleLowerCase('tr-TR');

/** Aramaya göre ağacı süz: üst menü adı eşleşirse tüm altları kalır, yoksa yalnız eşleşen altlar. */
function filterTree(tree: NavGroup[], q: string): NavGroup[] {
  const s = norm(q.trim());
  if (!s) return tree;
  const hit = (l: NavLeaf) => norm(`${l.title} ${l.description}`).includes(s);
  return tree
    .map((g) => ({
      ...g,
      items: g.items.flatMap((i): NavItem[] => {
        if (!isParent(i)) return hit(i) ? [i] : [];
        if (norm(i.title).includes(s)) return [i];
        const children = i.children.filter(hit);
        return children.length ? [{ ...i, children }] : [];
      }),
    }))
    .filter((g) => g.items.length);
}

/** Collapse: yükseklik animasyonlu aç/kapa sarmalayıcı. */
function Collapse({ open, children }: { open: boolean; children: React.ReactNode }) {
  return (
    <div className={cn('grid transition-[grid-template-rows] duration-300 ease-spring', open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]')} inert={!open}>
      <div className="min-h-0 overflow-hidden">{children}</div>
    </div>
  );
}

const rowCls = 'group/i flex h-8 w-full items-center gap-2.5 rounded-md px-2 text-left transition-colors duration-100';

function LeafRow({ item, onNavigate }: { item: NavLeaf; onNavigate?: () => void }) {
  const { pathname, hash } = useLocation();
  const active = isLeafActive(item.to, pathname, hash);
  return (
    <Link to={item.to} onClick={onNavigate} aria-current={active ? 'page' : undefined}
      className={cn(rowCls, active ? 'is-active bg-accent-tint font-medium text-accent' : 'text-label-secondary hover:bg-fill-tertiary hover:text-label')}>
      <item.icon className="size-4 shrink-0 text-label-tertiary group-[.is-active]/i:text-accent" strokeWidth={1.5} />
      <span className="flex-1 truncate">{item.title}</span>
      {item.badge ? <span className="text-[12px] text-label-tertiary tabular-nums">{item.badge}</span> : null}
    </Link>
  );
}

/** İç içe menü: üst satır aç/kapa; altlar solda ince bir kılavuz çizgisiyle girintili. */
function ParentRow({ item, open, onToggle, onNavigate }: { item: NavParent; open: boolean; onToggle: () => void; onNavigate?: () => void }) {
  const { pathname, hash } = useLocation();
  const containsActive = item.children.some((c) => matchPath(leafPath(c.to), pathname));
  const activeIdx = item.children.findIndex((c) => isLeafActive(c.to, pathname, hash));
  return (
    <>
      <button type="button" onClick={onToggle} aria-expanded={open}
        className={cn(rowCls, containsActive ? 'font-medium text-label' : 'text-label-secondary', 'hover:bg-fill-tertiary hover:text-label')}>
        <item.icon className={cn('size-4 shrink-0', containsActive ? 'text-accent' : 'text-label-tertiary')} strokeWidth={1.5} />
        <span className="flex-1 truncate">{item.title}</span>
        <ChevronRight className={cn('size-3.5 shrink-0 text-label-tertiary transition-transform duration-200', open && 'rotate-90')} strokeWidth={1.5} />
      </button>
      <Collapse open={open}>
        <ul className="relative mt-px ml-[15px] flex flex-col gap-px border-l border-separator pl-2">
          {/* Kılavuz çizgi: üstten seçili satırın sonuna kadar marka renginde */}
          <span aria-hidden className="pointer-events-none absolute -left-px top-0 w-px bg-accent transition-[height] duration-300 ease-spring"
            style={{ height: activeIdx < 0 ? 0 : activeIdx * 33 + 32 }} />
          {item.children.map((c) => <li key={c.to}><LeafRow item={c} onNavigate={onNavigate} /></li>)}
        </ul>
      </Collapse>
    </>
  );
}

/**
 * SaaS kenar çubuğu: küçük gri bölüm başlıkları (üstüne gelince aç/kapa oku),
 * 32px satırlar, nötr gri 1.5px ikonlar; seçili satırda gri zemin ve marka renginde ikon.
 */
export function Sidebar({ onNavigate, onHide }: { onNavigate?: () => void; onHide?: () => void }) {
  const [q, setQ] = useState('');
  const { closed, toggle } = useCollapsedGroups();
  const { pathname } = useLocation();
  const parents = useOpenParents(pathname);
  const searching = q.trim().length > 0;
  const tree = useMemo(() => filterTree(navTree, q), [q]);

  return (
    <div className="flex h-full flex-col text-[13px] leading-4">
      {/* Başlık: marka + kenar çubuğunu gizle */}
      <div className="flex h-14 shrink-0 items-center gap-2 px-4">
        <Link to="/" onClick={onNavigate} className="flex min-w-0 flex-1 items-center gap-2" aria-label="Ana sayfa">
          <BrandMark size={22} />
          <span className="text-[15px] font-semibold tracking-tight">eskepe</span>
          <span className="rounded-xs border border-separator px-1.5 text-[10px] leading-4 font-medium text-label-tertiary">Admin</span>
        </Link>
        {onHide && (
          <button type="button" onClick={onHide} aria-label="Kenar çubuğunu gizle" title="Kenar çubuğunu gizle"
            className="grid size-7 place-items-center rounded-md text-label-tertiary transition-colors hover:bg-fill-tertiary hover:text-label">
            <PanelLeft className="size-4" strokeWidth={1.5} />
          </button>
        )}
      </div>

      {/* Arama */}
      <div className="shrink-0 px-3 pb-3">
        <label className="flex h-8 items-center gap-2 rounded-md border border-separator bg-bg-grouped-secondary px-2.5 transition-colors focus-within:border-accent">
          <Search className="size-3.5 shrink-0 text-label-tertiary" strokeWidth={1.5} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Menüde ara" aria-label="Menüde ara"
            className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-label-tertiary" />
          {q && (
            <button type="button" onClick={() => setQ('')} aria-label="Temizle" className="grid size-3.5 place-items-center rounded-full bg-label-tertiary text-bg">
              <X className="size-2.5" strokeWidth={3.5} />
            </button>
          )}
        </label>
      </div>

      {/* Bölümler */}
      <nav aria-label="Ana menü" className="min-h-0 flex-1 overflow-y-auto px-3 pb-3">
        {tree.map((g) => {
          const open = searching || !closed.includes(g.key);
          return (
            <div key={g.key} className="mt-4 first:mt-0">
              <button type="button" onClick={() => toggle(g.key)} aria-expanded={open}
                className="group/h flex h-6 w-full items-center px-2 text-left">
                <span className="flex-1 text-[11px] font-medium text-label-tertiary">{g.title}</span>
                <ChevronDown className={cn('size-3.5 text-label-tertiary opacity-0 transition-[opacity,transform] duration-200 group-hover/h:opacity-100 group-focus-visible/h:opacity-100', !open && '-rotate-90')} strokeWidth={1.5} />
              </button>
              <Collapse open={open}>
                <ul className="flex flex-col gap-px">
                  {g.items.map((i) => (
                    <li key={isParent(i) ? i.key : i.to}>
                      {isParent(i)
                        ? <ParentRow item={i} open={searching || parents.open.includes(i.key)} onToggle={() => parents.toggle(i.key)} onNavigate={onNavigate} />
                        : <LeafRow item={i} onNavigate={onNavigate} />}
                    </li>
                  ))}
                </ul>
              </Collapse>
            </div>
          );
        })}
        {tree.length === 0 && <p className="px-2 py-4 text-label-tertiary">“{q}” için sonuç yok</p>}
      </nav>

      {/* Alt: kullanıcı */}
      {/* Sabit yükseklik (h-14): tam ekran sayfalardaki panellerin alt çubuklarıyla aynı hizada */}
      <div className="flex h-14 shrink-0 items-center border-t border-separator px-3">
        <div className="flex w-full items-center gap-2.5 px-1">
          <Avatar name="Aykut Mürkit" size={28} />
          <Link to="/profile" onClick={onNavigate} className="min-w-0 flex-1">
            <span className="block truncate font-medium">Aykut Mürkit</span>
            <span className="block truncate text-[11px] text-label-tertiary">Yönetici</span>
          </Link>
          <Link to="/settings" onClick={onNavigate} aria-label="Ayarlar" title="Ayarlar"
            className="grid size-7 place-items-center rounded-md text-label-tertiary transition-colors hover:bg-fill-tertiary hover:text-label">
            <Settings className="size-4" strokeWidth={1.5} />
          </Link>
        </div>
      </div>
    </div>
  );
}
