import type {
  Deneme,
  GunlukKayit,
  KazanilanRozet,
  OyunKayitlari,
  PomodoroSeans,
  Sablon,
  YanlisSoru,
} from './types'
import { enUzunSeri, enUzunYukselis, gunOzeti, haftalikToplamlar } from './hesap'
import { oyunToplami } from './oyunlar/tanim'
import { tariheCevir, tariheYaz } from './utils'
import type { KonuIlerlemeleri } from './konu/ilerleme'
import type { OkumaSeansi } from './konu/okuma-suresi'
import { kaynakIlerlemesi, type Kaynak } from './kaynak-takibi/kaynak'
import { DAVET_ODULU } from './davet-odulu'

/**
 * Rozetler — saf mantık.
 *
 * Rozet bir kez kazanılınca kalıcıdır: veri sonradan düşse bile (deneme silinir,
 * not düzeltilir) rozet geri alınmaz. Bunun sebebi rozetin bir ödül olması, anlık
 * bir durum göstergesi değil. Kazanılanlar `rabi-rozetler` altında tarihiyle
 * saklanıyor.
 *
 * ## Ölçü seçiminin kuralı
 *
 * Soru sayıları **elle giriliyor** — Soru Takibi'ne "500" yazıp çıkmak bir
 * saniye sürüyor. Bu yüzden günlük/haftalık rozetler eşiği bir kez aşmayı
 * değil, **kaç ayrı gün/hafta aşıldığını** sayıyor (`olcut` = eşik, `esik` =
 * kaç kez). Bir kez 300 yazmak bedava; on ayrı gün 300 yazmak on gün sürüyor.
 *
 * Aynı sebeple değerli rozetler uydurulamayan ölçülerden geliyor: seri günü,
 * pomodoro dakikası, bankadan düşen soru. Zaman hızlandırılamıyor.
 */

export type RozetTuru =
  | 'seri'
  | 'pomodoro-seans'
  | 'pomodoro-dakika'
  | 'pomodoro-gun'
  | 'gunluk-soru'
  | 'haftalik-soru'
  | 'deneme'
  | 'deneme-yukselis'
  | 'diploma'
  | 'yanlis-ekleme'
  | 'yanlis-cozme'
  | 'banka-dusen'
  | 'banka-temiz'
  | 'oyun-tur'
  | 'oyun-rekor'
  | 'oyun-hatasiz'
  | 'oyun-dogru'
  | 'oyun-seri'
  | 'konu-bitti'
  | 'harita-konu'
  | 'konu-okuma'
  | 'davet'
  | 'birlikte-odak'
  | 'arkadas'
  | 'hafta-sonu'
  | 'geri-donus'
  | 'sabah'
  | 'kaynak-bitti'
  | 'aylik-gun'
  | 'odak-koruma'
  | 'aylik-yanlis-cozme'

/**
 * Rozetin nadirliği. Hepsi aynı görünürken 100 saatlik odak ile ilk pomodoro
 * aynı kutudaydı; kademe bunu ayırıyor — ekranda görsel ağırlık, kutlamada
 * şiddet farkı.
 */
export type RozetKademesi = 'bronz' | 'gumus' | 'altin' | 'efsane'

export type Rozet = {
  id: string
  tur: RozetTuru
  ad: string
  aciklama: string
  /** Kazanmak için ulaşılması gereken değer. */
  esik: number
  /**
   * Tekrar sayan rozetlerde günün/haftanın aşması gereken soru sayısı.
   * `esik` o zaman "kaç kez" anlamına gelir.
   */
  olcut?: number
  kademe: RozetKademesi
  ikon: string
  /** Kaldırılan araçların eski rozetleri yalnız kazanılmışsa gösterilir. */
  gizli?: boolean
}

export const KADEME_ADI: Record<RozetKademesi, string> = {
  bronz: 'Bronz',
  gumus: 'Gümüş',
  altin: 'Altın',
  efsane: 'Efsane',
}

/** Kademe sıralaması — büyük sayı daha değerli. */
export const KADEME_SIRASI: Record<RozetKademesi, number> = {
  bronz: 0,
  gumus: 1,
  altin: 2,
  efsane: 3,
}

/**
 * Diploma notu rozetleri.
 *
 * İstek "OBP 90 ve 95 üstü" diyordu ama OBP 250–500 aralığında bir sayı; 90/95
 * ancak **diploma notu** ölçeğinde (0–100) anlamlı. Rozet diploma notu üzerine
 * kuruldu, açıklamasında OBP karşılığı da yazıyor (diploma × 5).
 */
export const ROZETLER: Rozet[] = [
  // --- Seri: uygulamanın en değerli ölçüsü ---
  // Otuz günlük seri otuz gün sürer, kısayolu yok. Rozetlerin ağırlık merkezi
  // bilerek burada.
  { id: 'seri-3', tur: 'seri', esik: 3, kademe: 'bronz', ikon: '🌱', ad: 'Üç gün üst üste', aciklama: 'Günlük hedefini üç gün arka arkaya tutturdun' },
  { id: 'seri-7', tur: 'seri', esik: 7, kademe: 'gumus', ikon: '📅', ad: 'Tam bir hafta', aciklama: 'Yedi gün boyunca hedefini hiç kaçırmadın' },
  { id: 'seri-14', tur: 'seri', esik: 14, kademe: 'gumus', ikon: '🗓️', ad: 'İki hafta', aciklama: 'On dört gün arka arkaya hedefindesin' },
  { id: 'seri-30', tur: 'seri', esik: 30, kademe: 'altin', ikon: 'ates', ad: 'Bir ay kesintisiz', aciklama: 'Otuz gün boyunca hedefini hiç kaçırmadın' },
  { id: 'seri-60', tur: 'seri', esik: 60, kademe: 'efsane', ikon: '💫', ad: 'İki ay kesintisiz', aciklama: 'Altmış gün arka arkaya hedefini tutturdun' },

  // --- Pomodoro ---
  // Eşikler dakika cinsinden tutuluyor, açıklamada saat yazıyor: ilerleme çubuğu
  // saat dolmadan da kıpırdasın diye.
  { id: 'pomodoro-ilk', tur: 'pomodoro-seans', esik: 1, kademe: 'bronz', ikon: '🍅', ad: 'İlk pomodoro', aciklama: 'İlk çalışma seansını tamamladın' },
  { id: 'pomodoro-10s', tur: 'pomodoro-dakika', esik: 600, kademe: 'gumus', ikon: '⏳', ad: '10 saat odak', aciklama: 'Pomodoroda toplam 10 saat çalıştın' },
  { id: 'pomodoro-50s', tur: 'pomodoro-dakika', esik: 3000, kademe: 'altin', ikon: '⌛', ad: '50 saat odak', aciklama: 'Pomodoroda toplam 50 saat çalıştın' },
  { id: 'pomodoro-100s', tur: 'pomodoro-dakika', esik: 6000, kademe: 'efsane', ikon: '🏔️', ad: '100 saat odak', aciklama: 'Pomodoroda toplam 100 saat çalıştın' },
  { id: 'pomodoro-gun-8', tur: 'pomodoro-gun', esik: 8, kademe: 'altin', ikon: '🔂', ad: 'Sekiz turluk gün', aciklama: 'Bir günde sekiz pomodoro turu tamamladın' },

  // --- Günlük soru: kaç ayrı gün ---
  { id: 'gun-200-x5', tur: 'gunluk-soru', olcut: 200, esik: 5, kademe: 'bronz', ikon: '☕', ad: 'Beş kez 200', aciklama: 'Beş ayrı gün 200 soruyu geçtin' },
  { id: 'gun-300-x10', tur: 'gunluk-soru', olcut: 300, esik: 10, kademe: 'gumus', ikon: '🔆', ad: 'On kez 300', aciklama: 'On ayrı gün 300 soruyu geçtin' },
  { id: 'gun-400-x10', tur: 'gunluk-soru', olcut: 400, esik: 10, kademe: 'altin', ikon: '⚡', ad: 'On kez 400', aciklama: 'On ayrı gün 400 soruyu geçtin' },
  { id: 'gun-500-x5', tur: 'gunluk-soru', olcut: 500, esik: 5, kademe: 'efsane', ikon: '🚀', ad: 'Beş kez 500', aciklama: 'Beş ayrı gün 500 soruyu geçtin' },

  // --- Haftalık soru: kaç ayrı hafta ---
  // Eski 5000'lik rozet haftada 714 soru/gün demekti; kimsenin ulaşamayacağı
  // rozet motive etmiyor, süs oluyor. Tavan 3500'e indi.
  { id: 'hafta-1500-x4', tur: 'haftalik-soru', olcut: 1500, esik: 4, kademe: 'gumus', ikon: '🥕', ad: 'Dört hafta 1500', aciklama: 'Dört ayrı hafta 1500 soruyu geçtin' },
  { id: 'hafta-2500-x4', tur: 'haftalik-soru', olcut: 2500, esik: 4, kademe: 'altin', ikon: '💪', ad: 'Dört hafta 2500', aciklama: 'Dört ayrı hafta 2500 soruyu geçtin' },
  { id: 'hafta-3500-x2', tur: 'haftalik-soru', olcut: 3500, esik: 2, kademe: 'efsane', ikon: '🏆', ad: 'İki hafta 3500', aciklama: 'İki ayrı hafta 3500 soruyu geçtin' },

  // --- Deneme sayısı ---
  { id: 'deneme-10', tur: 'deneme', esik: 10, kademe: 'bronz', ikon: '📝', ad: 'Isınma turu', aciklama: '10 deneme çözdün' },
  { id: 'deneme-25', tur: 'deneme', esik: 25, kademe: 'gumus', ikon: '📚', ad: 'Alıştın artık', aciklama: '25 deneme çözdün' },
  { id: 'deneme-50', tur: 'deneme', esik: 50, kademe: 'gumus', ikon: '🎯', ad: 'Yarı yol', aciklama: '50 deneme çözdün' },
  { id: 'deneme-100', tur: 'deneme', esik: 100, kademe: 'altin', ikon: '🏅', ad: 'Yüzler kulübü', aciklama: '100 deneme çözdün' },
  { id: 'deneme-200', tur: 'deneme', esik: 200, kademe: 'efsane', ikon: '👑', ad: 'Deneme ustası', aciklama: '200 deneme çözdün' },

  // --- Deneme gelişimi: sayı değil, yön ---
  { id: 'yukselis-3', tur: 'deneme-yukselis', esik: 3, kademe: 'gumus', ikon: '📈', ad: 'Üç deneme yükseliş', aciklama: 'Aynı denemede netin üç kez üst üste yükseldi' },
  { id: 'yukselis-5', tur: 'deneme-yukselis', esik: 5, kademe: 'efsane', ikon: '📊', ad: 'Beş deneme yükseliş', aciklama: 'Aynı denemede netin beş kez üst üste yükseldi' },

  // --- Okul notu ---
  { id: 'diploma-85', tur: 'diploma', esik: 85, kademe: 'bronz', ikon: '🎓', ad: 'Diploma 85+', aciklama: 'Diploma notun 85’i geçti (OBP 425+)' },
  { id: 'diploma-90', tur: 'diploma', esik: 90, kademe: 'altin', ikon: '🌟', ad: 'Diploma 90+', aciklama: 'Diploma notun 90’ı geçti (OBP 450+)' },
  { id: 'diploma-95', tur: 'diploma', esik: 95, kademe: 'efsane', ikon: '🎖️', ad: 'Diploma 95+', aciklama: 'Diploma notun 95’i geçti (OBP 475+)' },

  // --- Yanlış Soru Bankası ---
  // Fotoğraf çekmek yazı yazmaktan zor: bu rozetler elle şişirilemiyor.
  { id: 'yanlis-10', tur: 'yanlis-ekleme', esik: 10, kademe: 'bronz', ikon: '📷', ad: 'On yanlış', aciklama: 'Bankaya 10 yanlış soru ekledin' },
  { id: 'yanlis-50', tur: 'yanlis-ekleme', esik: 50, kademe: 'altin', ikon: '🗂️', ad: 'Elli yanlış', aciklama: 'Bankaya 50 yanlış soru ekledin' },
  { id: 'yanlis-coz-25', tur: 'yanlis-cozme', esik: 25, kademe: 'gumus', ikon: '✅', ad: 'Yirmi beş çözüm', aciklama: 'Bankadaki 25 soruyu çözdüm diye işaretledin' },
  { id: 'yanlis-coz-100', tur: 'yanlis-cozme', esik: 100, kademe: 'efsane', ikon: '🧹', ad: 'Yüz çözüm', aciklama: 'Bankadaki 100 soruyu çözdüm diye işaretledin' },

  // --- Oyun Bankası: karıştırılan sorunun öğrenilmesi ---
  { id: 'banka-1', tur: 'banka-dusen', esik: 1, kademe: 'bronz', ikon: '🎈', ad: 'İlk düşen', aciklama: 'Bir soruyu bankadan düşürdün — genel testte doğru bildin' },
  { id: 'banka-25', tur: 'banka-dusen', esik: 25, kademe: 'altin', ikon: '🧺', ad: 'Yirmi beş düşen', aciklama: 'Oyun Bankası’ndan 25 soru düşürdün' },
  { id: 'banka-temiz', tur: 'banka-temiz', esik: 1, kademe: 'efsane', ikon: '✨', ad: 'Banka tertemiz', aciklama: 'En az 20 soru düşürdükten sonra bankayı tamamen boşalttın' },

  // --- Mini oyunlar ---
  // Oyun mola aktivitesi, ana iş değil: rozetlerin küçük bir azınlığı burada ve
  // hepsi gerçekten zor olanlardan seçildi. Ölçüler tek bir oyuna değil bütün
  // oyunların toplamına bakıyor; yeni oyun eklenince kendiliğinden sayılır.
  { id: 'oyun-tur-50', tur: 'oyun-tur', esik: 50, kademe: 'bronz', ikon: '🎲', ad: '50 tur', aciklama: 'Mini oyunlarda 50 tur oynadın' },
  { id: 'oyun-rekor-25', tur: 'oyun-rekor', esik: 25, kademe: 'gumus', ikon: '📖', ad: 'Tek turda 25', aciklama: 'Bir turda 25 doğru bildin' },
  { id: 'oyun-hatasiz-5', tur: 'oyun-hatasiz', esik: 5, kademe: 'gumus', ikon: '💎', ad: '5 hatasız tur', aciklama: 'Beş turu hiç yanlış yapmadan bitirdin' },
  { id: 'oyun-rekor-40', tur: 'oyun-rekor', esik: 40, kademe: 'altin', ikon: '🧠', ad: 'Tek turda 40', aciklama: 'Bir turda 40 doğru bildin' },
  { id: 'oyun-dogru-1000', tur: 'oyun-dogru', esik: 1000, kademe: 'altin', ikon: '📜', ad: '1000 doğru', aciklama: 'Mini oyunlarda toplam 1000 doğru cevap' },
  { id: 'oyun-seri-25', tur: 'oyun-seri', esik: 25, kademe: 'efsane', ikon: '☄️', ad: '25 seri', aciklama: 'Üst üste 25 doğru cevap verdin' },

  // --- Konu haritası ---
  // Deste ancak kartları tek tek geçilerek biter; okuma süresi de yalnız
  // uygulama öndeyken akar. İkisi de elle yazılamıyor, bu yüzden altına kadar
  // kademe alabiliyor.
  { id: 'harita-10', tur: 'harita-konu', esik: 10, kademe: 'bronz', ikon: '🗺️', ad: 'Haritada on konu', aciklama: 'Haritada 10 konunun kartlarını sonuna kadar okudun' },
  { id: 'harita-50', tur: 'harita-konu', esik: 50, kademe: 'altin', ikon: '🧭', ad: 'Haritada elli konu', aciklama: 'Haritada 50 konunun kartlarını sonuna kadar okudun' },
  { id: 'okuma-10s', tur: 'konu-okuma', esik: 600, kademe: 'gumus', ikon: '📘', ad: '10 saat konu okuma', aciklama: 'Haritada kart okuyarak toplam 10 saat geçirdin' },

  // --- 2026-12-16 eklenenler (Ai_Output/rabi/planlar/2026-12-16/basarim-onerisi.md) ---
  // Davet: kademeler, metinler ve açılan profil resmi tek yerde (`lib/davet-odulu.ts`).
  ...DAVET_ODULU.kademeler.map((k): Rozet => ({ ...k, tur: 'davet' })),
  ...DAVET_ODULU.eskiKademeler.map((k): Rozet => ({ ...k, tur: 'davet', gizli: true })),
  // Birlikte çalış odasında, en az bir kişiyle birlikte sonuna kadar biten çalışma turu.
  { id: 'birlikte-1', tur: 'birlikte-odak', esik: 1, kademe: 'gumus', ikon: '🤝', ad: 'Birlikte odak', aciklama: 'Odada bir arkadaşınla bir turu sonuna kadar çalıştın' },
  { id: 'birlikte-10', tur: 'birlikte-odak', esik: 10, kademe: 'altin', ikon: '👯', ad: 'On ortak tur', aciklama: 'Odada arkadaşlarınla on turu sonuna kadar çalıştın' },
  { id: 'arkadas-1', tur: 'arkadas', esik: 1, kademe: 'bronz', ikon: '👋', ad: 'İlk arkadaş', aciklama: 'İlk arkadaşını ekledin' },
  { id: 'arkadas-5', tur: 'arkadas', esik: 5, kademe: 'gumus', ikon: '🫂', ad: 'Arkadaş çevresi', aciklama: 'Beş arkadaşın oldu' },
  // Cumartesi ve Pazar ikisinde de günlük hedef: seri en çok hafta sonu kırılıyor.
  { id: 'hafta-sonu-1', tur: 'hafta-sonu', esik: 1, kademe: 'gumus', ikon: '🏖️', ad: 'Hafta sonu savaşçısı', aciklama: 'Bir hafta sonunun iki gününde de hedefini tutturdun' },
  { id: 'hafta-sonu-4', tur: 'hafta-sonu', esik: 4, kademe: 'altin', ikon: '🛡️', ad: 'Dört hafta sonu', aciklama: 'Dört ayrı hafta sonunun iki gününde de hedefini tutturdun' },
  { id: 'geri-donus', tur: 'geri-donus', esik: 1, kademe: 'gumus', ikon: '🔁', ad: 'Geri dönüş', aciklama: 'Serin kırıldıktan sonra yeniden yedi gün hedefini tutturdun' },
  // 05.00-08.00 arası başlayan, en az 25 dakikalık pomodoro olan ayrı gün.
  { id: 'sabah-5', tur: 'sabah', esik: 5, kademe: 'bronz', ikon: '🌅', ad: 'Gün doğmadan', aciklama: 'Beş ayrı sabah 08.00’den önce pomodoroya oturdun' },
  { id: 'sabah-20', tur: 'sabah', esik: 20, kademe: 'gumus', ikon: '🐓', ad: 'Erkenci', aciklama: 'Yirmi ayrı sabah 08.00’den önce pomodoroya oturdun' },
  // Elle işaretlendiği için küçük kitaplar sayılmaz: en az KAYNAK_EN_AZ_KONU konu.
  { id: 'kaynak-bitir-1', tur: 'kaynak-bitti', esik: 1, kademe: 'gumus', ikon: '📗', ad: 'Kitap bitti', aciklama: 'Kaynak Takibi’nde bir kitabın bütün konularını bitirdin' },
  { id: 'kaynak-bitir-5', tur: 'kaynak-bitti', esik: 5, kademe: 'altin', ikon: '📕', ad: 'Beş kitap bitti', aciklama: 'Kaynak Takibi’nde beş kitabın bütün konularını bitirdin' },
  { id: 'aylik-20-gun', tur: 'aylik-gun', esik: 20, kademe: 'altin', ikon: '📆', ad: 'Dönemin çalışkanı', aciklama: 'Bir takvim ayında 20 ayrı gün çalıştın' },
  { id: 'odak-koruma-10', tur: 'odak-koruma', esik: 10, kademe: 'gumus', ikon: '🔒', ad: 'Odak koruması sadık', aciklama: 'Odak koruması açıkken on turu kilidi kırmadan bitirdin' },
  { id: 'aylik-yanlis-15', tur: 'aylik-yanlis-cozme', esik: 15, kademe: 'altin', ikon: '🥊', ad: 'Yanlışla yüzleşen', aciklama: 'Bir ayda Yanlış Soru Bankası’ndan 15 soruyu çözdün' },

  // Kimlikler eski kayıtlardaki kazanımları görünür tutar; araç kaldırıldığı
  // için yenisi hesaplanmaz ve kazanılmamışsa listelenmez.
  { id: 'konu-bitti-10', tur: 'konu-bitti', esik: 10, kademe: 'bronz', ikon: '📌', ad: 'On konu bitti', aciklama: 'Konu Takibi’nde 10 konuyu bitirdin', gizli: true },
  { id: 'konu-bitti-50', tur: 'konu-bitti', esik: 50, kademe: 'gumus', ikon: '🗃️', ad: 'Elli konu bitti', aciklama: 'Konu Takibi’nde 50 konuyu bitirdin', gizli: true },
]

export const TUR_ADI: Record<RozetTuru, string> = {
  seri: 'Seri',
  'pomodoro-seans': 'Pomodoro',
  'pomodoro-dakika': 'Pomodoro — toplam süre',
  'pomodoro-gun': 'Pomodoro — tek gün',
  'gunluk-soru': 'Günlük soru',
  'haftalik-soru': 'Haftalık soru',
  deneme: 'Deneme',
  'deneme-yukselis': 'Deneme — yükseliş',
  diploma: 'Okul notu',
  'yanlis-ekleme': 'Yanlış Soru Bankası — biriktirme',
  'yanlis-cozme': 'Yanlış Soru Bankası — çözme',
  'banka-dusen': 'Oyun Bankası',
  'banka-temiz': 'Oyun Bankası — temizlik',
  'oyun-tur': 'Mini oyun — oynanan tur',
  'oyun-rekor': 'Mini oyun — tek tur rekoru',
  'oyun-hatasiz': 'Mini oyun — hatasız tur',
  'oyun-dogru': 'Mini oyun — toplam doğru',
  'oyun-seri': 'Mini oyun — ardışık doğru',
  'konu-bitti': 'Konu Takibi — biten konu',
  'harita-konu': 'Konu haritası — okunan deste',
  'konu-okuma': 'Konu haritası — okuma süresi',
  davet: 'Davet',
  'birlikte-odak': 'Birlikte çalış — ortak tur',
  arkadas: 'Arkadaş',
  'hafta-sonu': 'Hafta sonu',
  'geri-donus': 'Seri — geri dönüş',
  sabah: 'Pomodoro — sabah',
  'kaynak-bitti': 'Kaynak Takibi — biten kitap',
  'aylik-gun': 'Ay boyu çalışma',
  'odak-koruma': 'Pomodoro — odak koruması',
  'aylik-yanlis-cozme': 'Yanlış Soru Bankası — aylık çözüm',
}

/** Kaynak Bitirici'de sayılan kitabın en az konu sayısı (elle işaretleniyor; küçük kitap ucuz). */
export const KAYNAK_EN_AZ_KONU = 10
/** Gün Doğmadan: başlangıç saati aralığı [05, 08) ve en kısa seans (dk). */
export const SABAH_ARALIGI = { bas: 5, bit: 8, enAzDakika: 25 } as const
/** Geri dönüş: kırılan seri en az bu kadar sürmüş, ara en az bu kadar, yeni seri en az bu kadar gün. */
export const GERI_DONUS = { oncekiSeri: 3, ara: 3, yeniSeri: 7 } as const

/** Arkadaş sayısı ve davet linkini açan kişi sayısı (`lib/sosyal-sayac.ts`; çevrimdışıyken son bilinen). */
export type SosyalSayac = { arkadas: number; davet: number }

/**
 * Rozet kontrolünün baktığı özet.
 *
 * Günlük ve haftalık toplamlar sayı olarak değil **liste** olarak duruyor:
 * rozet "kaç ayrı gün eşiği geçtin" diye soruyor, cevabı listeyi süzmek.
 */
export type RozetDurumu = {
  denemeSayisi: number
  denemeYukselisi: number
  diplomaNotu: number | null
  gunToplamlari: number[]
  haftaToplamlari: number[]
  enUzunSeri: number
  pomodoroSeansi: number
  pomodoroDakikasi: number
  pomodoroEnIyiGun: number
  yanlisEklenen: number
  yanlisCozulen: number
  bankaDusen: number
  bankaTemiz: boolean
  oyunTuru: number
  oyunRekoru: number
  oyunHatasiz: number
  oyunDogru: number
  oyunSerisi: number
  haritaKonu: number
  /** Konu kartlarında geçen toplam süre, dakika. */
  konuOkumaDakikasi: number
  /** Kabul edilmiş davet (davet edenin arkadaş listesinde `davet: true`). */
  davetSayisi: number
  arkadasSayisi: number
  /** Odada en az iki kişiyle biten çalışma turu. */
  birlikteTur: number
  /** İki gününde de günlük hedefin tutturulduğu hafta sonu sayısı. */
  haftaSonu: number
  geriDonus: boolean
  /** Sabah pomodorosu olan ayrı gün sayısı. */
  sabahGunu: number
  /** Bütün konuları bitmiş (en az `KAYNAK_EN_AZ_KONU` konulu) kitap. */
  kaynakBitti: number
  /** Bir takvim ayındaki en çok çalışılan gün sayısı (soru ya da pomodoro). */
  enIyiAyGunu: number
  /** Odak koruması açıkken biten çalışma turu. */
  odakKorumaTuru: number
  /** Bir takvim ayında "çözdüm" işaretlenen en çok yanlış soru. */
  enIyiAyCozum: number
}

const GUN_MS = 86_400_000
const gunFarki = (a: string, b: string) => Math.round((tariheCevir(b).getTime() - tariheCevir(a).getTime()) / GUN_MS)

/** Hedef tutturulan günlerin ardışık dizileri: [ilk gün, uzunluk]. */
function hedefDizileri(kayitlar: GunlukKayit[], hedef: number): Array<{ bas: string; son: string; uzunluk: number }> {
  if (hedef <= 0) return []
  const gunler = [...new Set(kayitlar.filter((k) => gunOzeti(k).toplam >= hedef).map((k) => k.tarih))].sort()
  const diziler: Array<{ bas: string; son: string; uzunluk: number }> = []
  for (const g of gunler) {
    const son = diziler[diziler.length - 1]
    if (son && gunFarki(son.son, g) === 1) {
      son.son = g
      son.uzunluk++
    } else diziler.push({ bas: g, son: g, uzunluk: 1 })
  }
  return diziler
}

/** Cumartesi + Pazar ikisinde de hedef tutturulan hafta sonu sayısı. */
export function hedefliHaftaSonlari(kayitlar: GunlukKayit[], hedef: number): number {
  if (hedef <= 0) return 0
  const tutan = new Set(kayitlar.filter((k) => gunOzeti(k).toplam >= hedef).map((k) => k.tarih))
  let sayi = 0
  for (const g of tutan) {
    // Cumartesiden başla; ertesi gün (Pazar) de tutmuşsa bir hafta sonu.
    if (tariheCevir(g).getDay() !== 6) continue
    const pazar = tariheCevir(g)
    pazar.setDate(pazar.getDate() + 1)
    if (tutan.has(tariheYaz(pazar))) sayi++
  }
  return sayi
}

/**
 * Seri kırılıp (en az `GERI_DONUS.oncekiSeri` günlük bir seriden sonra en az
 * `GERI_DONUS.ara` gün hedefsiz) yeniden en az `GERI_DONUS.yeniSeri` günlük seri.
 */
export function geriDonusVarMi(kayitlar: GunlukKayit[], hedef: number): boolean {
  const d = hedefDizileri(kayitlar, hedef)
  let oncekiSeriVar = false
  for (let i = 0; i < d.length; i++) {
    if (i > 0 && oncekiSeriVar && gunFarki(d[i - 1].son, d[i].bas) - 1 >= GERI_DONUS.ara && d[i].uzunluk >= GERI_DONUS.yeniSeri) return true
    if (d[i].uzunluk >= GERI_DONUS.oncekiSeri) oncekiSeriVar = true
  }
  return false
}

/** Değer başına sayım haritasının en büyüğü (boşsa 0). */
const enBuyuk = (m: Map<string, Set<string>> | Map<string, number>) => {
  let en = 0
  for (const v of m.values()) en = Math.max(en, typeof v === 'number' ? v : v.size)
  return en
}

export function rozetDurumu({
  denemeler,
  sablonlar = [],
  gunlukKayitlar,
  gunlukHedef = 0,
  diplomaNotu,
  pomodoroGecmis = [],
  yanlisSorular = [],
  oyunlar = {},
  bankaDusen = 0,
  bankaBoyutu = 0,
  haritaIlerleme = {},
  okumaGecmisi = [],
  kaynaklar = [],
  sosyal = { arkadas: 0, davet: 0 },
}: {
  denemeler: Deneme[]
  sablonlar?: Sablon[]
  gunlukKayitlar: GunlukKayit[]
  gunlukHedef?: number
  diplomaNotu: number | null
  pomodoroGecmis?: PomodoroSeans[]
  yanlisSorular?: YanlisSoru[]
  oyunlar?: OyunKayitlari
  /** Oyun Bankası'ndan şimdiye kadar düşen toplam soru. */
  bankaDusen?: number
  /** Bankada şu an duran soru sayısı. */
  bankaBoyutu?: number
  /** Konu haritasının deste kayıtları. */
  haritaIlerleme?: KonuIlerlemeleri
  okumaGecmisi?: OkumaSeansi[]
  /** Kaynak Takibi kitapları. */
  kaynaklar?: Kaynak[]
  /** Arkadaş ve davet sayısı (buluttan, son bilinen). */
  sosyal?: SosyalSayac
}): RozetDurumu {
  const oyun = oyunToplami(oyunlar)

  // Bir günde biten tur sayısı: seanslar gün gün toplanıp en yükseği alınıyor.
  // `baslangic` UTC damgası; gün yerel saate çevrilerek bulunuyor. İlk on
  // karakteri okumak Türkiye'de gece 03.00'e kadar başlayan seansları bir
  // önceki güne yazıyordu ve gece yarısını geçen bir çalışma iki güne
  // bölünüp "sekiz turluk gün"e hiç ulaşmıyordu (aylık özet aynı çeviriyi
  // yapıyor, `lib/ozet.ts`).
  const gunlukSeans = new Map<string, number>()
  for (const seans of pomodoroGecmis) {
    const gun = tariheYaz(new Date(seans.baslangic))
    gunlukSeans.set(gun, (gunlukSeans.get(gun) ?? 0) + 1)
  }

  // Sabah günleri ve ay ay çalışılan günler (pomodoro + soru). Saat yerel.
  const sabahlar = new Set<string>()
  const ayGunleri = new Map<string, Set<string>>()
  const ayaEkle = (gun: string) => {
    const ay = gun.slice(0, 7)
    if (!ayGunleri.has(ay)) ayGunleri.set(ay, new Set())
    ayGunleri.get(ay)!.add(gun)
  }
  for (const seans of pomodoroGecmis) {
    const t = new Date(seans.baslangic)
    if (Number.isNaN(t.getTime())) continue
    const gun = tariheYaz(t)
    ayaEkle(gun)
    const saat = t.getHours()
    if (saat >= SABAH_ARALIGI.bas && saat < SABAH_ARALIGI.bit && seans.dakika >= SABAH_ARALIGI.enAzDakika) sabahlar.add(gun)
  }
  for (const k of gunlukKayitlar) if (gunOzeti(k).toplam > 0 && /^\d{4}-\d{2}-\d{2}$/.test(k.tarih)) ayaEkle(k.tarih)

  const ayCozum = new Map<string, number>()
  for (const s of yanlisSorular) {
    if (!s.cozuldu || typeof s.cozulmeTarihi !== 'string') continue
    const ay = s.cozulmeTarihi.slice(0, 7)
    ayCozum.set(ay, (ayCozum.get(ay) ?? 0) + 1)
  }

  return {
    denemeSayisi: denemeler.length,
    denemeYukselisi: enUzunYukselis(denemeler, sablonlar),
    diplomaNotu,
    gunToplamlari: gunlukKayitlar.map((k) => gunOzeti(k).toplam),
    haftaToplamlari: [...haftalikToplamlar(gunlukKayitlar).values()],
    enUzunSeri: enUzunSeri(gunlukKayitlar, gunlukHedef),
    pomodoroSeansi: pomodoroGecmis.length,
    pomodoroDakikasi: pomodoroGecmis.reduce((t, s) => t + s.dakika, 0),
    pomodoroEnIyiGun: gunlukSeans.size > 0 ? Math.max(...gunlukSeans.values()) : 0,
    yanlisEklenen: yanlisSorular.length,
    yanlisCozulen: yanlisSorular.filter((s) => s.cozuldu).length,
    bankaDusen,
    // "Temizledin" demek için bankanın bir zamanlar dolmuş olması şart; boş bir
    // bankayla hiç oynamamak temizlik sayılmaz.
    bankaTemiz: bankaBoyutu === 0 && bankaDusen >= 20,
    oyunTuru: oyun.oynananTur,
    oyunRekoru: oyun.enIyiDogru,
    oyunHatasiz: oyun.hatasizTur,
    oyunDogru: oyun.toplamDogru,
    oyunSerisi: oyun.enIyiSeri,
    // Deste sonuna kadar okunmuş konular. Yoklama oranı içerik dosyası
    // gerektiriyor (`konuTamam`); rozet bu yüzden yalnız desteye bakıyor ve
    // açıklaması da "kartlarını okudun" diyor, "konuyu bitirdin" değil.
    haritaKonu: Object.values(haritaIlerleme).filter((k) => k?.bitti === true).length,
    // Geçmiş `OKUMA_GECMIS_SINIRI` kadar seans tutuyor; çok eski seanslar
    // düşünce toplam azalabilir ama kazanılmış rozet geri alınmıyor.
    konuOkumaDakikasi: Math.floor(okumaGecmisi.reduce((t, s) => t + s.saniye, 0) / 60),
    davetSayisi: sosyal.davet,
    arkadasSayisi: sosyal.arkadas,
    // Oda turunun kimliği `oda-` ile başlar (`odaSeansKimligi`); `kisi` tur biterken odadaki kişi sayısı.
    birlikteTur: pomodoroGecmis.filter((s) => s.id.startsWith('oda-') && (s.kisi ?? 0) >= 2).length,
    haftaSonu: hedefliHaftaSonlari(gunlukKayitlar, gunlukHedef),
    geriDonus: geriDonusVarMi(gunlukKayitlar, gunlukHedef),
    sabahGunu: sabahlar.size,
    kaynakBitti: kaynaklar.filter((k) => {
      const { biten, toplam } = kaynakIlerlemesi(k)
      return toplam >= KAYNAK_EN_AZ_KONU && biten === toplam
    }).length,
    enIyiAyGunu: enBuyuk(ayGunleri),
    odakKorumaTuru: pomodoroGecmis.filter((s) => s.kilitli === true).length,
    enIyiAyCozum: enBuyuk(ayCozum),
  }
}

/** Bir rozetin dayandığı ölçüdeki güncel değer. Diploma notu girilmemişse 0. */
export function rozetDegeri(rozet: Rozet, durum: RozetDurumu): number {
  switch (rozet.tur) {
    case 'seri':
      return durum.enUzunSeri
    case 'pomodoro-seans':
      return durum.pomodoroSeansi
    case 'pomodoro-dakika':
      return durum.pomodoroDakikasi
    case 'pomodoro-gun':
      return durum.pomodoroEnIyiGun
    case 'gunluk-soru':
      return durum.gunToplamlari.filter((t) => t >= (rozet.olcut ?? 0)).length
    case 'haftalik-soru':
      return durum.haftaToplamlari.filter((t) => t >= (rozet.olcut ?? 0)).length
    case 'deneme':
      return durum.denemeSayisi
    case 'deneme-yukselis':
      return durum.denemeYukselisi
    case 'diploma':
      return durum.diplomaNotu ?? 0
    case 'yanlis-ekleme':
      return durum.yanlisEklenen
    case 'yanlis-cozme':
      return durum.yanlisCozulen
    case 'banka-dusen':
      return durum.bankaDusen
    case 'banka-temiz':
      return durum.bankaTemiz ? 1 : 0
    case 'oyun-tur':
      return durum.oyunTuru
    case 'oyun-rekor':
      return durum.oyunRekoru
    case 'oyun-hatasiz':
      return durum.oyunHatasiz
    case 'oyun-dogru':
      return durum.oyunDogru
    case 'oyun-seri':
      return durum.oyunSerisi
    // Kaldırılan Konu Takibi rozetleri eski kayıtta kalır, ama yeniden hesaplanmaz.
    case 'konu-bitti':
      return 0
    case 'harita-konu':
      return durum.haritaKonu
    case 'konu-okuma':
      return durum.konuOkumaDakikasi
    case 'davet':
      return durum.davetSayisi
    case 'birlikte-odak':
      return durum.birlikteTur
    case 'arkadas':
      return durum.arkadasSayisi
    case 'hafta-sonu':
      return durum.haftaSonu
    case 'geri-donus':
      return durum.geriDonus ? 1 : 0
    case 'sabah':
      return durum.sabahGunu
    case 'kaynak-bitti':
      return durum.kaynakBitti
    case 'aylik-gun':
      return durum.enIyiAyGunu
    case 'odak-koruma':
      return durum.odakKorumaTuru
    case 'aylik-yanlis-cozme':
      return durum.enIyiAyCozum
  }
}

export function hakEdildiMi(rozet: Rozet, durum: RozetDurumu): boolean {
  return !rozet.gizli && rozetDegeri(rozet, durum) >= rozet.esik
}

/** Duruma göre hak edilen bütün rozetler. */
export function hakEdilenler(durum: RozetDurumu): Rozet[] {
  return ROZETLER.filter((r) => hakEdildiMi(r, durum))
}

/**
 * Hak edilmiş ama daha önce kazanılmamış rozetler — kutlama bunlar için çıkar.
 * Boş dizi dönerse yeni bir şey yok.
 */
export function yeniRozetler(durum: RozetDurumu, kazanilmis: KazanilanRozet[]): Rozet[] {
  const varOlan = new Set(kazanilmis.map((k) => k.rozetId))
  return hakEdilenler(durum).filter((r) => !varOlan.has(r.id))
}

/** İki rozetten hangisi daha değerli: önce kademe, eşitse yüksek eşik. */
function ustunMu(aday: Rozet, mevcut: Rozet): boolean {
  const fark = KADEME_SIRASI[aday.kademe] - KADEME_SIRASI[mevcut.kademe]
  return fark !== 0 ? fark > 0 : aday.esik > mevcut.esik
}

/**
 * Aynı anda kazanılan rozetlerden **bildirilecek** olanlar.
 *
 * Bir eşik geçildiğinde altındakiler de birlikte geliyor: kurulumda 97 diploma
 * notu yazan öğrenci diploma-85 (bronz), diploma-90 (altın) ve diploma-95
 * (efsane) rozetlerinin üçünü birden kazanıyor. Üçünü de duyurmak aynı haberi
 * üç kez vermek ve en değerlisini ötekilerin arasında kaybetmek: kullanıcı
 * "Diploma 95+" aldığını biliyorsa "Diploma 85+" bir haber değil.
 *
 * O yüzden her **tür**den yalnızca en değerlisi bildiriliyor. Türler
 * birleştirilmiyor: aynı anda gelen bir seri rozeti ile bir diploma rozeti
 * ayrı iki başarı ve biri ötekinin alt basamağı değil — ikisi de sırayla
 * duyuruluyor.
 *
 * Eleme yalnızca **bildirimde**: `yeniRozetler` hepsini döndürmeye devam
 * ediyor ve hepsi kayda giriyor. Kazanılmış bir rozeti duyurmamak başka,
 * vermemek başka; Başarımlar ekranında üçü de duruyor.
 *
 * Sıra değerliden değersize: kuyruğun ilk bildirimi en değerli olanı olsun.
 */
export function bildirilecekler(yeniler: Rozet[]): Rozet[] {
  const enIyi = new Map<RozetTuru, Rozet>()
  for (const rozet of yeniler) {
    const mevcut = enIyi.get(rozet.tur)
    if (mevcut === undefined || ustunMu(rozet, mevcut)) enIyi.set(rozet.tur, rozet)
  }
  return [...enIyi.values()].sort((a, b) => KADEME_SIRASI[b.kademe] - KADEME_SIRASI[a.kademe])
}

/** Kutlama yalnızca cihazda gerçekten yeni kaydedilen kazanımlar içindir. */
export function rozetleriKaydet(
  adaylar: Rozet[],
  tarih: string,
  guncelle: (islem: (onceki: KazanilanRozet[]) => KazanilanRozet[]) => boolean,
): Rozet[] {
  if (adaylar.length === 0) return []
  let yeniler: Rozet[] = []
  // Depoda arada bir başka kayıt belirdiyse eski görünümünden tekrar kazanma.
  const kaydedildi = guncelle((onceki) => {
    const varOlan = new Set(onceki.map((r) => r.rozetId))
    yeniler = adaylar.filter((r) => !varOlan.has(r.id))
    if (yeniler.length === 0) return onceki
    return [...onceki, ...yeniler.map((r) => ({ rozetId: r.id, tarih }))]
  })
  return kaydedildi ? bildirilecekler(yeniler) : []
}

export type RozetIlerlemesi = {
  rozet: Rozet
  kazanildi: boolean
  /** Kazanıldığı tarih ('YYYY-AA-GG'); kazanılmamışsa null. */
  tarih: string | null
  mevcut: number
  oran: number
}

/**
 * Rozet ekranının listesi: kazanılanlar önce (yeniden eskiye), sonra kazanılmamışlar
 * eşiğe yakınlıklarına göre. Yakın olanı üste almak, "şuna az kaldı" hissini veriyor.
 */
export function rozetListesi(
  durum: RozetDurumu,
  kazanilmis: KazanilanRozet[],
): RozetIlerlemesi[] {
  const tarihler = new Map(kazanilmis.map((k) => [k.rozetId, k.tarih]))

  const liste = ROZETLER.filter((rozet) => !rozet.gizli || tarihler.has(rozet.id)).map((rozet) => {
    const mevcut = rozetDegeri(rozet, durum)
    const tarih = tarihler.get(rozet.id) ?? null
    return {
      rozet,
      // Kazanılmış olması esas: veri sonradan düşse bile rozet duruyor.
      kazanildi: tarih !== null || hakEdildiMi(rozet, durum),
      tarih,
      mevcut,
      oran: rozet.esik > 0 ? Math.min(1, mevcut / rozet.esik) : 0,
    }
  })

  return liste.sort((a, b) => {
    if (a.kazanildi !== b.kazanildi) return a.kazanildi ? -1 : 1
    if (a.kazanildi) return (b.tarih ?? '').localeCompare(a.tarih ?? '')
    return b.oran - a.oran || a.rozet.esik - b.rozet.esik
  })
}

/** Kazanılan rozetlerin kademe kademe sayımı — rozet ekranının üst özeti. */
export function kademeSayimi(liste: RozetIlerlemesi[]): Record<RozetKademesi, number> {
  const sayim: Record<RozetKademesi, number> = { bronz: 0, gumus: 0, altin: 0, efsane: 0 }
  for (const satir of liste) {
    if (satir.kazanildi) sayim[satir.rozet.kademe]++
  }
  return sayim
}
