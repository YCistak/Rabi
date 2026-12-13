import type { OdaGorunumu } from '../arayuzler/oda'

/**
 * Ortak turun kilit ekranındaki hâli (iOS canlı etkinlik ve Dynamic Island,
 * Android ön plan bildirimi). Tek başına Pomodoro'nun yerli sayacı kullanılır;
 * fark, yanında odadakilerin görünmesi.
 */
export type OdaSayacGosterimi = {
  /** `kod:surum` */
  anahtar: string
  /** Bu telefonun saatine göre; duraklatılmışsa `null`. */
  bitisZamani: number | null
  kalanSaniye: number
  toplamSaniye: number
  mola: boolean
  /** Duraklat/Devam yalnız oda sahibinde; Ayrıl herkeste. */
  sahip: boolean
  /** Ben dahil kişi sayısı. */
  kisi: number
  /** Odadakilerin baş harfleri; yerli taraf en çok dördünü çizer. */
  harfler: string[]
  /**
   * `harfler` ile aynı sırada profil resmi kimlikleri (`rabi-07`); resmi
   * olmayan ya da bu sürümün tanımadığı kişide boş metin, yerli taraf harfi çizer.
   */
  resimler: string[]
  /** "@mert07 ve 1 kişiyle"; odada yalnızsam boş. */
  kiminle: string
  /**
   * Anlık bildirim açık (Worker adresi var): iOS etkinliği push jetonlu
   * başlatır ki kart uygulama uyurken de güncellensin. Yoksa bugünkü gibi.
   */
  anlik?: boolean
}

const SAPMA_MS = 2000

/**
 * Karttaki düğmeler uygulamayı açan birer bağlantı: `rabi://oda/duraklat?tur=KOD:3`.
 * Askıdaki uygulama odaya ulaşamaz; düğme arkada çalışsaydı sayaç yalnız bu
 * telefonda dururdu. Adresi yerli taraf kurar (`KilitSayaci.swift`, `OdakServisi.kt`).
 */
export type OdaKomutu = { komut: 'duraklat' | 'devam' | 'ayril'; tur: string }

export function odaKomutuCoz(adres: string): OdaKomutu | null {
  const e = /^rabi:\/\/oda\/(duraklat|devam|ayril)\?tur=([A-Z0-9]+:\d+)$/.exec(adres)
  return e ? { komut: e[1] as OdaKomutu['komut'], tur: e[2]! } : null
}

/**
 * Turdaki kişiler. Telefonu kilitlenen arkadaşın bağlantısı kopar ve `uyeler`den
 * düşer ama izni durur; odadan çıkanın izni de gider. Görülmüş ve izni duran
 * kişi bu yüzden turda sayılır.
 */
export function turdakiler(o: OdaGorunumu, benUid: string, gorulen: ReadonlyMap<string, string>): Array<{ uid: string; ad: string }> {
  const adlar = new Map<string, string>()
  for (const uid of o.izinli) {
    const ad = o.uyeler.find((u) => u.uid === uid)?.kullaniciAdi ?? gorulen.get(uid)
    if (ad) adlar.set(uid, ad)
  }
  return [...adlar].map(([uid, ad]) => ({ uid, ad })).sort((a, b) => Number(b.uid === benUid) - Number(a.uid === benUid))
}

export function kiminleYaz(digerleri: readonly string[]): string {
  const [ilk, ...kalan] = digerleri
  if (!ilk) return ''
  return kalan.length > 0 ? `@${ilk} ve ${kalan.length} kişiyle` : `@${ilk} ile`
}

export class TurGosterimi {
  private son: OdaSayacGosterimi | null = null

  constructor(private readonly p: { goster: (g: OdaSayacGosterimi) => void; bitir: () => void; simdi: () => number }) {}

  /** `g`: süren ya da duraklatılmış tur; bitti ya da odada değilse `null`. */
  guncelle(g: OdaSayacGosterimi | null, gorunur: boolean): void {
    const s = this.son
    if (g) {
      if (s && ayni(s, g)) return
      this.son = g
      this.p.goster(g)
      return
    }
    if (!s) return
    // Arka planda doldu: kart "Süre doldu" desin, uygulamaya dönünce kalkar.
    if (!gorunur && s.bitisZamani !== null && this.p.simdi() >= s.bitisZamani - 1000) return
    this.son = null
    this.p.bitir()
  }
}

function ayni(a: OdaSayacGosterimi, b: OdaSayacGosterimi): boolean {
  const zaman =
    a.bitisZamani === null || b.bitisZamani === null
      ? a.bitisZamani === b.bitisZamani && a.kalanSaniye === b.kalanSaniye
      : Math.abs(a.bitisZamani - b.bitisZamani) <= SAPMA_MS
  return zaman && a.anahtar === b.anahtar && a.mola === b.mola && a.sahip === b.sahip && a.kisi === b.kisi && a.kiminle === b.kiminle && a.harfler.join() === b.harfler.join() && a.resimler.join() === b.resimler.join()
}
