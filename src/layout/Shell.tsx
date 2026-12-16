import { Suspense, useCallback, useEffect, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { CircleHelp, Lightbulb, LogOut, PanelLeft, Search, Settings, UserRound } from 'lucide-react';
import { useMediaQuery } from '@/lib/theme';
import { cn } from '@/lib/cn';
import { Avatar, BrandLoader, IconButton, Menu } from '@/components/ui';
import { Sidebar } from './Sidebar';
import { AccentPicker } from './AccentPicker';
import { CommandPalette, useCommandPalette } from './CommandPalette';
import { HelpPanel, WhatsNewPanel, type PanelKey } from './RightPanel';
import { NotificationsPopover } from './NotificationsPopover';

export { BrandMark } from './BrandMark';

/**
 * SaaS düzeni: solda pencere kenarına yapışık, sağında 1px çizgi olan düz kenar çubuğu;
 * sağda alt çizgili düz araç çubuğu ve içerik. Dar ekranda kenar çubuğu soldan açılır.
 */
/** Kenar boşluğu olmadan tüm alanı kaplayan sayfalar. */
const FULL_BLEED = ['/map', '/map-draw'];

export function Shell() {
  const wide = useMediaQuery('(min-width: 1024px)');
  const palette = useCommandPalette();
  const [drawer, setDrawer] = useState(false);
  const [hidden, setHidden] = useState(() => localStorage.getItem('esk.sidebar.hidden') === '1');
  const loc = useLocation();
  const fullBleed = FULL_BLEED.includes(loc.pathname);
  const nav = useNavigate();
  const showSidebar = wide && !hidden;
  // Sağ panel: 1280px ve üstünde içeriği iter, altında üstüne açılır.
  const docked = useMediaQuery('(min-width: 1280px)');
  const [panel, setPanel] = useState<PanelKey | null>(null);
  const togglePanel = (k: PanelKey) => setPanel((p) => (p === k ? null : k));
  const closePanel = useCallback(() => setPanel(null), []);

  useEffect(() => { window.scrollTo({ top: 0 }); setDrawer(false); }, [loc.pathname]);
  useEffect(() => localStorage.setItem('esk.sidebar.hidden', hidden ? '1' : '0'), [hidden]);

  const toggleSidebar = () => (wide ? setHidden((h) => !h) : setDrawer(true));

  return (
    // Tam ekran sayfalarda belge hiç kaymasın (kaydırma yalnızca panellerin içinde).
    <div className={cn('min-h-screen', fullBleed && 'h-dvh overflow-hidden')}>
      {/* Düz kenar çubuğu (masaüstü) */}
      {wide && (
        <aside aria-label="Kenar çubuğu"
          className={cn('fixed inset-y-0 left-0 z-40 w-60 border-r border-separator bg-bg-grouped transition-transform duration-200 ease-spring',
            hidden && 'pointer-events-none -translate-x-full')}>
          <Sidebar onHide={() => setHidden(true)} />
        </aside>
      )}

      <div className={cn('transition-[padding] duration-200 ease-spring', showSidebar && 'pl-60')}>
        {/* Araç çubuğu */}
        <header className="sticky top-0 z-30 border-b border-separator bg-bg-grouped/95 supports-[backdrop-filter]:bg-bg-grouped/85 supports-[backdrop-filter]:backdrop-blur-sm">
          <div className="mx-auto flex h-14 max-w-[1440px] items-center gap-1.5 px-4 sm:px-6">
            {!showSidebar && <IconButton icon={PanelLeft} label="Kenar çubuğunu göster" variant="plain" onClick={toggleSidebar} />}
            <button type="button" onClick={() => palette.setOpen(true)}
              className="flex h-8 items-center gap-2 rounded-md border border-separator bg-bg-grouped-secondary pr-1.5 pl-2.5 text-subheadline text-label-tertiary transition-colors hover:border-border-strong hover:text-label-secondary md:w-72">
              <Search className="size-4" strokeWidth={1.5} />
              <span className="flex-1 text-left max-md:hidden">Ara veya komut çalıştır…</span>
              <kbd className="rounded-xs border border-separator px-1.5 font-mono text-[11px] leading-[18px] text-label-tertiary max-md:hidden">Ctrl K</kbd>
            </button>
            <div className="flex-1" />
            <IconButton icon={Lightbulb} label="Yenilikler" variant={panel === 'whatsnew' ? 'filled' : 'plain'} aria-pressed={panel === 'whatsnew'} onClick={() => togglePanel('whatsnew')} />
            <IconButton icon={CircleHelp} label="Yardım ve destek" variant={panel === 'help' ? 'filled' : 'plain'} aria-pressed={panel === 'help'} onClick={() => togglePanel('help')} />
            <AccentPicker />
            <NotificationsPopover />
            <div className="mx-1.5 h-5 w-px bg-separator" />
            <Menu
              trigger={(p) => (
                <button type="button" {...p} aria-label="Hesap menüsü" className="rounded-full">
                  <Avatar name="Aykut Mürkit" size={28} />
                </button>
              )}
              items={[
                { label: 'Profil', icon: UserRound, onSelect: () => nav('/profile') },
                { label: 'Ayarlar', icon: Settings, onSelect: () => nav('/settings') },
                'divider',
                { label: 'Çıkış yap', icon: LogOut, destructive: true, onSelect: () => nav('/login') },
              ]}
            />
          </div>
        </header>

        <div className={cn('transition-[padding] duration-200 ease-spring', docked && panel && 'pr-[380px]')}>
        {/* Tam ekran sayfalar (ör. gelişmiş harita) kenar boşluğu olmadan araç çubuğunun altını doldurur. */}
        {/* Araç çubuğu 56 px + 1 px alt kenarlık = 57 px; eksik düşülürse sayfa 1 px taşar ve kaydırma çubuğu çıkar. */}
        <main className={fullBleed ? 'h-[calc(100dvh-3.5rem-1px)] overflow-hidden' : 'mx-auto max-w-[1440px] px-4 pt-6 pb-12 sm:px-6'}>
          <Suspense fallback={<div className={cn('grid place-items-center', fullBleed ? 'h-full' : 'h-64')}><BrandLoader size={40} label="Sayfa yükleniyor" /></div>}>
            <div key={loc.pathname} className={cn('animate-fade-in', fullBleed && 'h-full')}>
              <Outlet />
            </div>
          </Suspense>
        </main>
        </div>
      </div>

      <HelpPanel open={panel === 'help'} docked={docked} onClose={closePanel} />
      <WhatsNewPanel open={panel === 'whatsnew'} docked={docked} onClose={closePanel} />

      {!wide && drawer && (
        <div className="fixed inset-0 z-[80]" role="dialog" aria-modal="true" aria-label="Kenar çubuğu">
          <div className="absolute inset-0 animate-fade-in bg-overlay" onClick={() => setDrawer(false)} />
          <aside className="absolute inset-y-0 left-0 w-[264px] max-w-[85%] animate-slide-in-left border-r border-separator bg-bg-grouped shadow-xl">
            <Sidebar onNavigate={() => setDrawer(false)} onHide={() => setDrawer(false)} />
          </aside>
        </div>
      )}

      <CommandPalette open={palette.open} onClose={() => palette.setOpen(false)} />
    </div>
  );
}

