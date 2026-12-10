import paket from '../package.json'
import type { MaskotPozu } from './maskot'
import { surumYeniMi } from './surum-karsilastir'

/**
 * Aşağıdaki kartların yazıldığı sürüm. Okundu kaydı bununla tutulur:
 * yalnız hata düzeltmesi olan bir sürümde (2.0.1) içerik değişmediği için
 * pencere yeniden açılmaz. Mağazaya yeni ana/ara sürüm (2.1.0) gidiyorsa
 * kartlar yeniden yazılır ve bu sayı o sürüme çekilir —
 * `lib/yenilikler.test.ts` unutulursa hatırlatır.
 */
export const YENILIKLER_SURUMU = '2.0.0'
export const YENILIKLER_YAYINDA = !surumYeniMi(YENILIKLER_SURUMU, paket.version)

/**
 * Pencerenin üstündeki "Sürüm …" yazısı: elle yazılmaz, uygulamanın kendi
 * sürümünden gelir (`npm run surum` package.json'ı build.gradle ile birlikte
 * yükseltir, iki mağaza da oradan okur). Sondaki `.0` düşer: 2.0.0 → "2.0".
 */
export function surumEtiketi(surum: string): string {
  return surum.trim().replace(/\.0$/, '')
}

export const YENILIKLER_ETIKETI = surumEtiketi(paket.version)

/** Zemin simgesinin çizgi ikonu; ad bileşendeki ikon tablosunda karşılanır. */
export type YenilikIkonu =
  | 'havuc' | 'kalem' | 'defter' | 'kitap' | 'cetvel' | 'tisort' | 'gozluk'
  | 'kep' | 'tac' | 'kurdele' | 'harita' | 'pusula' | 'liste'

/**
 * Kartın zeminine serpilen simge: `ikon` çizgi ikon, `yazi` serif italik metin
 * (haritadaki gibi). Konum kartın sol ya da sağ kenarından ve tepesinden piksel;
 * hepsi kenarlarda, ortadaki Rabi'ye ve yazıya değmeyecek yerde.
 */
export type ZeminSimgesi = {
  simge: { tur: 'ikon'; ad: YenilikIkonu } | { tur: 'yazi'; metin: string }
  yan: 'sol' | 'sag'
  kenar: number
  ust: number
  boy: number
  donus: number
}

export type Yenilik = {
  baslik: string
  aciklama: string
  poz: MaskotPozu
  pozEtiketi: string
  zemin: ZeminSimgesi[]
}

const i = (ad: YenilikIkonu, yan: 'sol' | 'sag', kenar: number, ust: number, boy: number, donus = 0): ZeminSimgesi =>
  ({ simge: { tur: 'ikon', ad }, yan, kenar, ust, boy, donus })
const y = (metin: string, yan: 'sol' | 'sag', kenar: number, ust: number, boy: number, donus = 0): ZeminSimgesi =>
  ({ simge: { tur: 'yazi', metin }, yan, kenar, ust, boy, donus })

export const YENILIKLER: Yenilik[] = [
  {
    baslik: 'Soru Bankası geldi',
    aciklama: 'Artık Rabi’de doğrudan soru çözebilir, takıldığın yerde çözüme anında ulaşabilirsin.',
    poz: 'kitapli',
    pozEtiketi: 'kitap okuyor',
    zemin: [
      y('√x', 'sol', 16, 14, 30, -6), i('kalem', 'sol', 64, 56, 30, 14), y('+', 'sol', 14, 108, 34),
      y('x²', 'sol', 72, 142, 20), y('π', 'sag', 22, 12, 34), i('defter', 'sag', 70, 46, 30, -10),
      y('−', 'sag', 18, 98, 34), i('havuc', 'sag', 64, 132, 28, 18),
      y('÷', 'sol', 12, 176, 26), i('kitap', 'sol', 22, 222, 22, -8), y('%', 'sol', 112, 246, 16),
      y('=', 'sag', 14, 180, 26), i('kalem', 'sag', 24, 222, 22, 24), y('1/2', 'sag', 108, 246, 15),
    ],
  },
  {
    baslik: 'Rabi’yi Giydir',
    aciklama: 'Rabi’yi istediğin gibi giydirebilirsin. Hazır görünümler de var.',
    poz: 'alkislayan',
    pozEtiketi: 'alkışlıyor',
    zemin: [
      i('tisort', 'sol', 16, 16, 34, -10), i('kurdele', 'sol', 72, 62, 24, 8), i('gozluk', 'sol', 14, 112, 32),
      i('havuc', 'sol', 74, 144, 22, -16), i('kep', 'sag', 18, 14, 36, 10), i('tac', 'sag', 74, 58, 24, -8),
      y('★', 'sag', 20, 108, 28), i('tisort', 'sag', 70, 140, 20, 12),
      i('tac', 'sol', 12, 178, 22, 10), y('★', 'sol', 26, 224, 20), i('gozluk', 'sol', 110, 246, 16),
      i('havuc', 'sag', 12, 176, 24, -20), i('kurdele', 'sag', 26, 222, 22), y('★', 'sag', 112, 248, 14),
    ],
  },
  {
    baslik: 'Konu Takibi kaldırıldı',
    aciklama: 'Konularını Kaynak Takibi’nde izleyebilirsin. Harita’yı da kullanabilirsin.',
    poz: 'kucak-acan',
    pozEtiketi: 'kucak açıyor',
    zemin: [
      i('harita', 'sol', 16, 16, 32, -6), i('liste', 'sol', 72, 60, 26), i('pusula', 'sol', 14, 112, 30),
      y('∑', 'sol', 76, 142, 22), i('kitap', 'sag', 18, 14, 34, 8), i('cetvel', 'sag', 74, 58, 26, -14),
      i('havuc', 'sag', 20, 106, 30, 20), y('?!', 'sag', 72, 142, 20),
      i('defter', 'sol', 12, 178, 22, 8), y('✓', 'sol', 26, 224, 22), i('kalem', 'sol', 110, 246, 16, -10),
      y('π', 'sag', 14, 176, 24), i('harita', 'sag', 24, 222, 22, 6), y('✓', 'sag', 112, 248, 14),
    ],
  },
]
