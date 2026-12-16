import {
  Activity, AppWindow, BarChart3, Bell, BellRing, Boxes, Bug, CalendarDays, ChartPie, ClipboardList, Component, Database, FileX, FormInput, Inbox, KanbanSquare,
  KeyRound, LayoutDashboard, Loader, Map as MapIcon, MapPinned, List, ListChecks, ListCollapse, Lock, PenTool, LogIn, MessageSquare, MousePointerClick, Navigation, Palette, ServerCrash, Settings,
  SlidersHorizontal, SquareMousePointer, Tag, TextCursorInput, ToggleRight, UserCog, UserX, Users, UserRound, type LucideIcon,
} from 'lucide-react';

/** Tıklanınca sayfaya giden menü satırı. */
export type NavLeaf = { to: string; title: string; icon: LucideIcon; description: string; badge?: number };
/** İç içe menü: tıklanınca altındaki satırları açıp kapatır. */
export type NavParent = { key: string; title: string; icon: LucideIcon; children: NavLeaf[] };
export type NavItem = NavLeaf | NavParent;
export type NavGroup = { key: string; title: string; items: NavItem[] };

export const isParent = (i: NavItem): i is NavParent => 'children' in i;

/** Bileşenler sayfasının bölümleri — sayfadaki sırayla. Hem üstteki bölüm çubuğu hem sol menü bunu kullanır. */
export const componentSections: { id: string; title: string; icon: LucideIcon }[] = [
  { id: 'buttons', title: 'Düğmeler', icon: MousePointerClick },
  { id: 'inputs', title: 'Form', icon: TextCursorInput },
  { id: 'selection', title: 'Seçim', icon: ToggleRight },
  { id: 'badges', title: 'Rozet ve avatar', icon: Tag },
  { id: 'lists', title: 'Liste', icon: List },
  { id: 'feedback', title: 'Geri bildirim', icon: MessageSquare },
  { id: 'overlays', title: 'Pencereler', icon: AppWindow },
  { id: 'navigation', title: 'Gezinme', icon: Navigation },
  { id: 'steps', title: 'Adımlar', icon: ListChecks },
  { id: 'notify', title: 'Bildirimler', icon: BellRing },
  { id: 'advanced', title: 'Gelişmiş form', icon: FormInput },
  { id: 'dates', title: 'Tarih ve saat', icon: CalendarDays },
  { id: 'choices', title: 'Seçenekler', icon: SlidersHorizontal },
  { id: 'popovers', title: 'Açılır kutular', icon: SquareMousePointer },
  { id: 'disclosure', title: 'Akordeon', icon: ListCollapse },
  { id: 'data', title: 'Veri', icon: Database },
  { id: 'map', title: 'Harita', icon: MapIcon },
  { id: 'kanban', title: 'Kanban', icon: KanbanSquare },
  { id: 'charts', title: 'Grafikler', icon: ChartPie },
  { id: 'empty', title: 'Boş durum', icon: Inbox },
];

export const navTree: NavGroup[] = [
  {
    key: 'overview', title: 'Genel', items: [
      { to: '/', title: 'Gösterge paneli', icon: LayoutDashboard, description: 'Gelir, sipariş, ziyaretçi ve son etkinlik özeti.' },
      { to: '/analytics', title: 'Analitik', icon: BarChart3, description: 'Trafik, dönüşüm, kanal ve kaynak grafikleri.' },
      { to: '/monitoring', title: 'Sistem durumu', icon: Activity, description: 'Sunucu ölçerleri, gecikme ve çalışma süresi.' },
      { to: '/map', title: 'Gelişmiş harita', icon: MapPinned, description: 'Tam ekran canlı filo haritası; ikon menüsü, paneller ve araç detayı.' },
      { to: '/map-draw', title: 'Harita çizimi', icon: PenTool, description: 'Nokta, çizgi, poligon, daire ve çoklu geometri çiz; düzenle; GeoJSON içe/dışa aktar.' },
      { to: '/locations', title: 'Mağazalar ve depolar', icon: MapIcon, description: 'Konum listesi ve eşzamanlı 3B harita (OpenFreeMap).' },
    ],
  },
  {
    key: 'manage', title: 'Yönetim', items: [
      { to: '/orders', title: 'Siparişler', icon: ClipboardList, description: 'Arama, durum filtresi, toplu işlem, ayrıntı paneli.', badge: 6 },
      { to: '/tasks', title: 'Görevler', icon: KanbanSquare, description: 'Sürükle-bırak kanban panosu.' },
      { to: '/products', title: 'Ürünler', icon: Boxes, description: 'Katalog, stok durumu, fiyat ve satış.' },
      { to: '/users', title: 'Kullanıcılar', icon: Users, description: 'Üye listesi, roller, davet ve askıya alma.' },
      { to: '/roles', title: 'Roller ve yetkiler', icon: KeyRound, description: 'Kaynak-eylem izin tablosu.' },
      { to: '/notifications', title: 'Bildirimler', icon: Bell, description: 'Okunmamışlar, türe göre süzme.', badge: 3 },
    ],
  },
  {
    key: 'account', title: 'Hesap', items: [
      { to: '/profile', title: 'Profil', icon: UserRound, description: 'Kişisel bilgiler, güvenlik ve oturumlar.' },
      { to: '/account', title: 'Hesap ayarları', icon: UserCog, description: 'v2: profil, oturumlar, API anahtarları, bildirimler, plan.' },
      { to: '/settings', title: 'Ayarlar', icon: Settings, description: 'Görünüm, bildirimler, mağaza ve entegrasyonlar.' },
    ],
  },
  {
    key: 'kit', title: 'Kitchen Sink', items: [
      {
        key: 'components', title: 'Bileşenler', icon: Component,
        children: componentSections.map((c) => ({ to: `/components#${c.id}`, title: c.title, icon: c.icon, description: `Bileşenler · ${c.title}` })),
      },
      { to: '/loaders', title: 'Yükleyiciler', icon: Loader, description: '11 marka animasyonu, global varsayılan, kart/tablo/tam ekran kullanımı.' },
      { to: '/foundations', title: 'Temeller', icon: Palette, description: 'Renk, tipografi, köşe ve materyal tokenları.' },
      { to: '/login', title: 'Giriş ekranı', icon: LogIn, description: 'Giriş, iki adımlı doğrulama ve şifre sıfırlama (mock).' },
      {
        key: 'errors', title: 'Hatalar', icon: Bug, children: [
          { to: '/errors/401', title: 'Unauthorized', icon: Lock, description: '401 · Oturum açılmamış.' },
          { to: '/errors/403', title: 'Forbidden', icon: UserX, description: '403 · Erişim izni yok.' },
          { to: '/errors/404', title: 'Not Found', icon: FileX, description: '404 · Sayfa bulunamadı.' },
          { to: '/errors/500', title: 'Internal Server Error', icon: ServerCrash, description: '500 · Sunucu hatası.' },
        ],
      },
    ],
  },
];

/** Komut paleti için düz liste: iç içe menülerin yaprakları "Grup · Üst menü" altında. */
export const flatNav = navTree.flatMap((g) =>
  g.items.flatMap((i) => (isParent(i) ? i.children.map((c) => ({ ...c, group: `${g.title} · ${i.title}` })) : [{ ...i, group: g.title }])),
);
