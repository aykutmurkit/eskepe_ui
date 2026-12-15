/** Örnek veri — deterministik (her yüklemede aynı). */
function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}
const r = rng(42);
const pick = <T,>(a: readonly T[]) => a[Math.floor(r() * a.length)]!;
const int = (min: number, max: number) => Math.floor(min + r() * (max - min + 1));

const first = ['Ayşe', 'Mehmet', 'Zeynep', 'Can', 'Elif', 'Burak', 'Deniz', 'Selin', 'Emre', 'Ece', 'Kerem', 'Defne', 'Mert', 'İrem', 'Onur', 'Naz', 'Arda', 'Yağmur', 'Kaan', 'Ceren'];
const last = ['Yılmaz', 'Kaya', 'Demir', 'Şahin', 'Çelik', 'Yıldız', 'Aydın', 'Öztürk', 'Arslan', 'Doğan', 'Koç', 'Kurt', 'Aksoy', 'Polat', 'Erdem'];
const cities = ['İstanbul', 'Ankara', 'İzmir', 'Bursa', 'Antalya', 'Eskişehir', 'Konya', 'Trabzon'];

export type Role = 'Yönetici' | 'Editör' | 'Destek' | 'Görüntüleyici';
export type UserStatus = 'active' | 'invited' | 'suspended';
export type User = { id: string; name: string; email: string; role: Role; status: UserStatus; city: string; joined: Date; lastSeen: Date; orders: number; spent: number; online: 'online' | 'away' | 'offline' };

const now = new Date('2026-12-15T14:30:00');
const daysAgo = (d: number) => new Date(now.getTime() - d * 86400000 - int(0, 86399) * 1000);

const slug = (s: string) => s.toLocaleLowerCase('tr-TR').replace(/ı/g, 'i').replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ş/g, 's').replace(/ö/g, 'o').replace(/ç/g, 'c').replace(/İ/g, 'i');

export const users: User[] = Array.from({ length: 64 }, (_, i) => {
  const name = `${pick(first)} ${pick(last)}`;
  const status: UserStatus = i % 11 === 3 ? 'suspended' : i % 7 === 2 ? 'invited' : 'active';
  return {
    id: `U-${1000 + i}`,
    name,
    email: `${slug(name).replace(' ', '.')}@ornek.com`,
    role: i < 3 ? 'Yönetici' : pick(['Editör', 'Destek', 'Görüntüleyici', 'Görüntüleyici'] as const),
    status,
    city: pick(cities),
    joined: daysAgo(int(5, 700)),
    lastSeen: daysAgo(int(0, 30)),
    orders: int(0, 48),
    spent: int(0, 42000),
    online: status !== 'active' ? 'offline' : pick(['online', 'away', 'offline', 'offline'] as const),
  };
});

export type OrderStatus = 'pending' | 'paid' | 'shipped' | 'delivered' | 'cancelled' | 'refunded';
export type Order = { id: string; customer: string; email: string; items: number; total: number; status: OrderStatus; date: Date; channel: 'Web' | 'iOS' | 'Android' | 'Mağaza'; payment: 'Kart' | 'Apple Pay' | 'Havale' };

export const orderStatus: Record<OrderStatus, { label: string; tone: 'warning' | 'info' | 'accent' | 'success' | 'danger' | 'gray' }> = {
  pending: { label: 'Bekliyor', tone: 'warning' },
  paid: { label: 'Ödendi', tone: 'info' },
  shipped: { label: 'Kargoda', tone: 'accent' },
  delivered: { label: 'Teslim edildi', tone: 'success' },
  cancelled: { label: 'İptal', tone: 'danger' },
  refunded: { label: 'İade', tone: 'gray' },
};

export const orders: Order[] = Array.from({ length: 128 }, (_, i) => {
  const u = pick(users);
  const st: OrderStatus = i < 6 ? pick(['pending', 'paid'] as const) : pick(['delivered', 'delivered', 'delivered', 'shipped', 'paid', 'pending', 'cancelled', 'refunded'] as const);
  return {
    id: `#${(24890 - i).toString()}`,
    customer: u.name,
    email: u.email,
    items: int(1, 6),
    total: int(120, 9800),
    status: st,
    date: daysAgo(Math.floor(i / 4)),
    channel: pick(['Web', 'Web', 'iOS', 'iOS', 'Android', 'Mağaza'] as const),
    payment: pick(['Kart', 'Kart', 'Apple Pay', 'Havale'] as const),
  };
});

export type Product = { id: string; name: string; category: string; price: number; stock: number; sold: number; rating: number; active: boolean; hue: number };
const productNames: [string, string][] = [
  ['Seramik kupa', 'Mutfak'], ['Keten masa örtüsü', 'Ev'], ['Bambu kesme tahtası', 'Mutfak'], ['Cam saklama kabı', 'Mutfak'],
  ['Pamuk havlu seti', 'Banyo'], ['Aromaterapi mumu', 'Ev'], ['Deri defter', 'Kırtasiye'], ['Çelik termos', 'Outdoor'],
  ['Yün battaniye', 'Ev'], ['Dolma kalem', 'Kırtasiye'], ['Kamp feneri', 'Outdoor'], ['Bitki çayı seti', 'Gıda'],
  ['Zeytinyağı 1L', 'Gıda'], ['Pişirme eldiveni', 'Mutfak'], ['Duvar saati', 'Ev'], ['Sırt çantası', 'Outdoor'],
  ['Banyo paspası', 'Banyo'], ['Kahve çekirdeği 500g', 'Gıda'], ['Masa lambası', 'Ev'], ['Not kâğıdı seti', 'Kırtasiye'],
];
export const products: Product[] = productNames.map(([name, category], i) => ({
  id: `P-${200 + i}`,
  name,
  category,
  price: int(89, 2400),
  stock: i % 6 === 4 ? 0 : i % 5 === 1 ? int(1, 8) : int(12, 340),
  sold: int(20, 1800),
  rating: Math.round((3.6 + r() * 1.4) * 10) / 10,
  active: i % 9 !== 7,
  hue: int(0, 360),
}));

/* Zaman serileri */
export const months = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
export const revenueThisYear = [182, 196, 214, 205, 238, 262, 251, 279, 301, 296, 334, 362].map((v) => v * 1000);
export const revenueLastYear = [150, 158, 171, 176, 182, 199, 204, 210, 228, 236, 247, 268].map((v) => v * 1000);

export const days30 = Array.from({ length: 30 }, (_, i) => {
  const d = new Date(now.getTime() - (29 - i) * 86400000);
  return `${d.getDate()} ${months[d.getMonth()]}`;
});
export const visitors30 = days30.map((_, i) => Math.round(4200 + Math.sin(i / 2.4) * 700 + i * 55 + (i % 7 === 5 || i % 7 === 6 ? -900 : 0)));
export const signups30 = visitors30.map((v, i) => Math.round(v * (0.045 + (i % 5) * 0.004)));

export const weekDays = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
export const ordersByChannel = [
  { name: 'Web', data: [42, 51, 48, 60, 72, 58, 40] },
  { name: 'iOS', data: [30, 34, 39, 41, 49, 55, 47] },
  { name: 'Android', data: [18, 22, 20, 25, 28, 33, 29] },
];

export const trafficSources = [
  { name: 'Organik arama', value: 18420 },
  { name: 'Doğrudan', value: 11250 },
  { name: 'Sosyal medya', value: 7830 },
  { name: 'E-posta', value: 4310 },
  { name: 'Referans', value: 2240 },
];

export type Activity = { id: number; who: string; what: string; target: string; at: Date; kind: 'order' | 'user' | 'product' | 'system' | 'security' };
export const activity: Activity[] = [
  { id: 1, who: 'Ayşe Yılmaz', what: 'yeni sipariş verdi', target: '#24890', at: new Date(now.getTime() - 4 * 60000), kind: 'order' },
  { id: 2, who: 'Sistem', what: 'stok uyarısı gönderdi', target: 'Kamp feneri', at: new Date(now.getTime() - 22 * 60000), kind: 'product' },
  { id: 3, who: 'Can Demir', what: 'rolünü değiştirdi →', target: 'Editör', at: new Date(now.getTime() - 58 * 60000), kind: 'user' },
  { id: 4, who: 'Zeynep Kaya', what: 'iade talebi açtı', target: '#24871', at: new Date(now.getTime() - 2 * 3600000), kind: 'order' },
  { id: 5, who: 'Güvenlik', what: 'yeni cihazdan giriş algıladı', target: 'MacBook · İzmir', at: new Date(now.getTime() - 5 * 3600000), kind: 'security' },
  { id: 6, who: 'Sistem', what: 'gece yedeğini tamamladı', target: '2,4 GB', at: new Date(now.getTime() - 9 * 3600000), kind: 'system' },
];

export type Notification = { id: number; title: string; body: string; at: Date; read: boolean; kind: 'order' | 'user' | 'system' | 'security' };
export const notifications: Notification[] = [
  { id: 1, title: 'Yeni sipariş', body: 'Ayşe Yılmaz · 3 ürün · ₺1.240', at: new Date(now.getTime() - 4 * 60000), read: false, kind: 'order' },
  { id: 2, title: 'Stok azaldı', body: 'Kamp feneri için 3 adet kaldı.', at: new Date(now.getTime() - 22 * 60000), read: false, kind: 'system' },
  { id: 3, title: 'Yeni üye', body: 'Deniz Arslan kayıt oldu.', at: new Date(now.getTime() - 3600000), read: false, kind: 'user' },
  { id: 4, title: 'Yeni cihazdan giriş', body: 'MacBook · İzmir · Safari', at: new Date(now.getTime() - 5 * 3600000), read: true, kind: 'security' },
  { id: 5, title: 'Yedekleme tamamlandı', body: 'Gece yedeği başarıyla alındı (2,4 GB).', at: new Date(now.getTime() - 9 * 3600000), read: true, kind: 'system' },
  { id: 6, title: 'İade talebi', body: '#24871 için iade istendi.', at: new Date(now.getTime() - 26 * 3600000), read: true, kind: 'order' },
];

export const servers = [
  { name: 'api-eu-1', region: 'Frankfurt', cpu: 42, mem: 61, latency: 38, status: 'ok' as const },
  { name: 'api-eu-2', region: 'Frankfurt', cpu: 57, mem: 68, latency: 41, status: 'ok' as const },
  { name: 'api-tr-1', region: 'İstanbul', cpu: 81, mem: 74, latency: 12, status: 'warn' as const },
  { name: 'worker-1', region: 'Amsterdam', cpu: 23, mem: 45, latency: 55, status: 'ok' as const },
  { name: 'db-primary', region: 'Frankfurt', cpu: 36, mem: 82, latency: 4, status: 'ok' as const },
];

export const NOW = now;

export function relTime(d: Date) {
  const s = Math.round((NOW.getTime() - d.getTime()) / 1000);
  if (s < 60) return 'şimdi';
  if (s < 3600) return `${Math.floor(s / 60)} dk önce`;
  if (s < 86400) return `${Math.floor(s / 3600)} sa önce`;
  if (s < 86400 * 7) return `${Math.floor(s / 86400)} gün önce`;
  return d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
}
