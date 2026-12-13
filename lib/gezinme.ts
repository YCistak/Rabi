/**
 * Alt menüdeki beş sekme.
 *
 * Bir süre dörttü: Pomodoro, Soru ve Deneme kart menüsüne taşınmış, yerlerine
 * Oyunlar ve Ayarlar gelmişti — beş sekmede yazılar sıkışıyordu ve Ayarlar
 * iki dokunuş uzaktaydı. Beşinci sekme (Harita, ders haritası) sonradan
 * geldi: harita ana sayfada kendi bölümüyle açılıyordu, kullanıcı onu alt
 * menüye istedi. Sekme adı kısa ("Harita") ki beşli sırada yazı sıkışmasın.
 * Son sekme Ayarlar'dı; yerini Sayfam aldı, Ayarlar onun altından açılıyor
 * (kullanıcı istedi, 2026-12-10).
 */
export type Sekme = 'ana' | 'oyunlar' | 'harita' | 'daha' | 'sayfam'

/**
 * Alt menüde yeri olmayan, kart menüsünden açılan ekranlar.
 * `yeni-deneme` ve `gun` gibi alt ekranlar burada değil; onları sahibi ekran yönetir.
 */
export type Ekran =
  | 'pomodoro'
  | 'notlar'
  | 'soru'
  | 'deneme'
  | 'siralama'
  | 'yanlis-banka'
  | 'devamsizlik'
  | 'okul'
  | 'hedef'
  | 'rozetler'
  | 'istatistik'
  | 'oyun-bankasi'
  /** Kaynak Takibi — test kitaplarında bitirilen konular (`lib/kaynak-takibi/`). */
  | 'kaynak-takibi'
  | 'soru-bankasi'
  /** Gizlilik ve Koşullar — yalnızca Ayarlar'dan açılıyor, kart menüsünde yok. */
  | 'yasal'
  /** Öneri ve hata bildir — o da yalnızca Ayarlar'dan. */
  | 'geri-bildirim'
  /** Ayarlar — Sayfam'dan. */
  | 'ayarlar'
  /** Hesap, Arkadaşlar, Haftalık sıralama — Sayfam'dan ve yalnız `NEXT_PUBLIC_BULUT_ACIK=1` iken. */
  | 'hesap'
  | 'arkadaslar'
  | 'haftalik-siralama'
  /** Birlikte çalışma odası — Pomodoro'dan ya da davetle; aynı bayrakla. */
  | 'birlikte'

/** Sekmeden değil başka bir ekrandan açılanlar; geri onları o ekrana döndürür. */
const UST_EKRAN: Partial<Record<Ekran, Ekran>> = {
  yasal: 'ayarlar',
  'geri-bildirim': 'ayarlar',
  birlikte: 'pomodoro',
}

/** Geri gidince açılacak ekran; `null` ise sekmenin kendisi. */
export function ustEkran(ekran: Ekran | null): Ekran | null {
  return ekran === null ? null : (UST_EKRAN[ekran] ?? null)
}

/** Kutucuk zeminleri — tasarımdaki aileler. */
export type KartRengi = 'mavi' | 'pembe' | 'krem' | 'nane' | 'lavanta' | 'deniz'

export type KartTanimi = {
  id: Ekran
  ad: string
  aciklama: string
  /**
   * Kartın yüzü — emoji.
   *
   * Önce `lucide` çizgi simgesiydi. Araçlar ve Oyunlar sekmeleri aynı kart
   * biçimini paylaşıyor ama biri çizgi simge biri emoji gösterince yan yana
   * iki farklı uygulamadan alınmış gibi duruyordu. Oyun tanımlarındaki
   * `ikon` alanıyla aynı iş.
   */
  ikon: string
  renk: KartRengi
}

/**
 * "Araçlar" sekmesindeki kart menüsü. Sıra önem taşıyor: ana sayfadaki "Araçlar"
 * bölümü bu listenin ilk dördünü gösteriyor, o yüzden en sık açılanlar başta.
 *
 * İlk dört Pomodoro, Yapılacaklar, Soru Takibi, Denemeler: kullanıcı
 * değerlendirmesinde günlük akışın bu dördü olduğu söylendi (çalış, planla,
 * soruyu gir, denemeyi gir). Yanlış Soru, Devamsızlık ve Sıralama bir süre
 * ilk dörtteydi; geri kalanların kendi arasındaki sırası korunuyor.
 */
export const KARTLAR: KartTanimi[] = [
  {
    id: 'pomodoro',
    ad: 'Pomodoro',
    aciklama: 'Sayaçlı çalışma seansı',
    ikon: '⏱️',
    renk: 'krem',
  },
  {
    id: 'notlar',
    ad: 'Yapılacaklar',
    aciklama: 'Günü planla, istersen saat ver',
    ikon: '🗒️',
    renk: 'deniz',
  },
  {
    id: 'soru',
    ad: 'Soru Takibi',
    aciklama: 'Günlük çözdüğün sorular',
    ikon: '✏️',
    renk: 'mavi',
  },
  {
    id: 'deneme',
    ad: 'Denemeler',
    aciklama: 'Net ve gidişat',
    ikon: '📝',
    renk: 'pembe',
  },
  {
    id: 'yanlis-banka',
    ad: 'Yanlış Soru',
    aciklama: 'Zorlandığın soruların fotoğrafı',
    ikon: '📸',
    renk: 'pembe',
  },
  {
    id: 'devamsizlik',
    ad: 'Devamsızlık',
    aciklama: 'Kalan gün hakkın',
    ikon: '📅',
    renk: 'nane',
  },
  {
    id: 'siralama',
    ad: 'Sıralama',
    aciklama: 'Denemeden tahmini YKS sırası',
    ikon: '📈',
    renk: 'lavanta',
  },
  {
    id: 'okul',
    ad: 'Okul Notları',
    aciklama: 'Dönem notları ve OBP',
    ikon: '🎓',
    renk: 'krem',
  },
  { id: 'hedef', ad: 'Hedefim', aciklama: 'Üniversite ve bölüm', ikon: '🎯', renk: 'nane' },
  { id: 'rozetler', ad: 'Başarımlar', aciklama: 'Kazandıkların', ikon: '🏅', renk: 'krem' },
  {
    id: 'istatistik',
    ad: 'İstatistik',
    aciklama: 'Ders bazlı gidişat',
    ikon: '📊',
    renk: 'mavi',
  },
  /*
    Listenin sonunda: ana sayfadaki ilk dört kutucuk yeni kullanıcıya bu
    sıradan doluyor ve yeni bir aracın, alışılmış dördün yerini kendiliğinden
    alması gerekmiyor — kullanıldıkça zaten öne geçiyor (`son-kullanilan.ts`).
  */
  {
    id: 'kaynak-takibi',
    ad: 'Kaynak Takibi',
    aciklama: 'Test kitaplarında bitirdiğin konular',
    ikon: '📘',
    renk: 'mavi',
  },
  { id: 'soru-bankasi', ad: 'Soru Bankası', aciklama: 'Karalayarak çoktan seçmeli soru çöz', ikon: '✍️', renk: 'mavi' },
]
