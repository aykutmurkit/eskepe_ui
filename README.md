# eskepe UI · Apple — Admin Panel (Vite + React + TypeScript + Tailwind v4)

`eskepe-kitchensink` projesindeki onaylı tasarım dilinin admin paneline uyarlaması:
iOS 26 Liquid Glass, Inter yazı tipi, açık / koyu / sistem modu, çalışma anında değişen vurgu rengi, ⌘K / Ctrl K komut paleti.

## Çalıştırma

```powershell
npm install
npm run dev      # http://localhost:5180
npm run build    # tip denetimi + production derlemesi
```

## Yayın

`main` dalına her push, sunucudaki Coolify'da otomatik olarak yayına çıkar: https://panel.45.131.1.205.sslip.io

- Derleme: `Dockerfile` (Node 22 → nginx), ayar `deploy/nginx.conf`, sağlık kontrolü `/healthz`.
- Kesintisiz: yeni sürüm sağlık kontrolünü geçmeden trafik ona verilmez; derleme patlarsa eski sürüm çalışmaya devam eder.
- Geri alma: Coolify → Eskepe → panel → Deployments → Rollback.
- Diğer dallar canlıya gitmez.

## Yapı

```
src/
  index.css            Tokenlar (renk, tipografi, köşe, gölge, cam) → Tailwind @theme
  lib/                 theme (mod + vurgu), toast, cn ve biçimlendiriciler
  components/ui/       Button, IconButton, Card, Section/ListRow, Badge, IconTile, TextField, SearchField,
                       Switch, Checkbox, Segmented, Select, Slider, TextArea, Modal, Drawer, Alert, Menu,
                       Avatar, Progress, Ring, Spinner, Skeleton, Banner, EmptyState, DataTable,
                       StatTile, Sparkline, LineChart, BarChart, DonutChart, PageHeader
  layout/              Shell (yüzen cam navbar + yan menü / mobil çekmece), Sidebar, CommandPalette, AccentPicker
  pages/               Gösterge paneli, Analitik, Sistem durumu, Siparişler, Ürünler, Kullanıcılar,
                       Roller, Bildirimler, Profil, Ayarlar, Bileşenler (kitchen sink), Temeller, Giriş, 403/404
  data/mock.ts         Deterministik örnek veri
```

## Tokenlar

Ham renkler yalnız `src/index.css`'te CSS değişkeni olarak durur; `.dark` sınıfı koyu değerleri yazar.
`@theme inline` bunları Tailwind'e bağlar, bileşenler yalnız sınıf kullanır:

| Sınıf | Anlamı |
|---|---|
| `bg-bg-grouped`, `bg-bg-grouped-secondary` | Sayfa zemini, kart zemini |
| `text-label`, `text-label-secondary` | Birincil / ikincil metin |
| `bg-fill-tertiary` … | Gri dolgular (alan, düğme) |
| `bg-accent`, `text-accent`, `bg-accent-tint` | Vurgu rengi (çalışma anında değişir) |
| `text-success/warning/danger`, `bg-ios-*` | Sistem renkleri |
| `text-large-title` … `text-caption2` | Apple yazı ölçeği |
| `rounded-xs` … `rounded-2xl` | 6 · 10 · 14 · 20 · 26 · 34 px |
| `.glass`, `.glass-thick` | Liquid Glass yüzeyi |
| `hairline-b`, `hairline-t` | iOS ince ayırıcı |
