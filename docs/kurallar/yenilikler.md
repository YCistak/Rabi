# Yenilikler penceresi

Rabi proje kurallarının bir parçası — dizin ve genel kurallar: [AGENTS.md](../../AGENTS.md).

`lib/yenilikler.ts` (içerik), `components/yenilikler-penceresi.tsx` (alttan çıkan
sayfada yana kaydırılan kartlar). Güncellemeden sonra ana sayfada bir kez açılır,
Ayarlar → Destek → Yenilikler'den tekrar açılır; ilk kurulumda açılmaz.

- **Her mağaza güncellemesinde kartlar yenilenir** (kullanıcı istedi, 2026-12-10):
  yeni ana/ara sürümde (2.0 → 2.1) kartlar o sürümde gelenlere göre yeniden yazılır,
  `YENILIKLER_SURUMU` o sürüme çekilir. Unutulursa `lib/yenilikler.test.ts` düşer,
  `npm run surum` da uyarır. Hata düzeltme sürümü (2.0.1) kart istemez ve pencereyi
  yeniden açmaz.
- **Üstteki "Sürüm …" yazısı elle yazılmaz:** `package.json` sürümünden gelir
  (`surumEtiketi`, sondaki `.0` düşer: 2.0.0 → "2.0"). Sürümü yalnız `npm run surum`
  yükseltir; build.gradle, package.json ve iOS aynı numarayı taşır.
- **2.0 kartlarında "Rabi'yi Giydir" yok** (kullanıcı kaldırttı, 2026-12-22): özellik sürümde yok.
- Sürüm yazısı sade: başta küçük nokta, rozet/emoji/çerçeve yok; altında çizgi.
- Kart zemininde Ders Haritası'ndaki gibi soluk simgeler (`--yenilik-simge`, iki
  temada); Rabi'nin, başlığın ve açıklamanın çevresinde, yazının üstüne binmez.
  Yeni kartın simgeleri kartın konusundan seçilir.
