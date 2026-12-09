/**
 * Soru Bankası ekranlarındaki ilerleme sayıları — saf hesap.
 *
 * Hepsi var olan kayıtlardan türetilir, ayrıca saklanmaz: ilk cevaplar
 * (`rabi-soru-bankasi`), bitirilen testlerin son sonucu
 * (`rabi-soru-bankasi-testler`) ve yarım testler
 * (`rabi-soru-bankasi-oturumlar`).
 */
import { konuDersi, type BankaDersi } from './ders'
import { durumAl, ozet, TEST_BOYUTU } from './mantik'
import { oturumAnahtari, type OturumKayitlari, type OturumKaydi } from './oturum-kaydi'
import { testSonucuAl } from './testler'
import type { SoruBankasiKaydi, SoruBankasiTestleri, TestSonucKaydi } from './tip'

export type KonuOlcusu = { id: string; sayi: number }

export function testSayisi(soruSayisi: number, boyut = TEST_BOYUTU): number {
  return soruSayisi > 0 ? Math.ceil(soruSayisi / boyut) : 0
}

/** `test` sıfırdan; son test eksik kalabilir. */
export function testSoruSayisi(soruSayisi: number, test: number, boyut = TEST_BOYUTU): number {
  return Math.max(0, Math.min(boyut, soruSayisi - test * boyut))
}

/** Konunun çözülen soru yüzdesi (0–100). */
export function konuYuzdesi(kayit: SoruBankasiKaydi, konu: string, sayi: number): number {
  if (sayi <= 0) return 0
  return Math.min(100, Math.round((ozet(kayit, konu, sayi).cozulen / sayi) * 100))
}

/** Birden çok konunun (ders + sınıf) birlikte yüzdesi; sorusu olmayan liste için null. */
export function toplamYuzde(kayit: SoruBankasiKaydi, konular: readonly KonuOlcusu[]): number | null {
  const toplam = konular.reduce((t, k) => t + Math.max(0, k.sayi), 0)
  if (toplam === 0) return null
  const cozulen = konular.reduce((t, k) => t + (k.sayi > 0 ? ozet(kayit, k.id, k.sayi).cozulen : 0), 0)
  return Math.round((cozulen / toplam) * 100)
}

export type KonuIstatistigi = {
  cozulen: number
  dogru: number
  yanlis: number
  toplam: number
  /** Doğru / çözülen, 0–100; hiç çözülmediyse null. */
  dogruluk: number | null
  /** Soru başına ortalama saniye; ölçülmüş süre yoksa null. */
  soruBasi: number | null
}

/**
 * Konu ekranının özet kutuları. Süre yalnız ölçüldüğü yerden gelir:
 * bitirilen testlerin son sonucu ve yarım testlerin cevaplanmış soruları.
 */
export function konuIstatistigi(
  kayit: SoruBankasiKaydi,
  testler: SoruBankasiTestleri,
  oturumlar: OturumKayitlari,
  konu: string,
  sayi: number,
): KonuIstatistigi {
  const o = ozet(kayit, konu, sayi)
  let sure = 0
  let soru = 0
  for (const sonuc of Object.values(testler[konu] ?? {})) {
    sure += sonuc.sure
    soru += sonuc.dogru + sonuc.yanlis + sonuc.bos
  }
  for (const [anahtar, oturum] of Object.entries(oturumlar)) {
    if (anahtar.slice(0, anahtar.lastIndexOf('#')) !== konu) continue
    for (const sira of Object.keys(oturum.secimler)) {
      sure += (oturum.sureler[Number(sira)] ?? 0) / 1000
      soru++
    }
  }
  return {
    cozulen: o.cozulen,
    dogru: o.dogru,
    yanlis: o.yanlis,
    toplam: sayi,
    dogruluk: o.cozulen > 0 ? Math.round((o.dogru / o.cozulen) * 100) : null,
    soruBasi: soru > 0 && sure > 0 ? sure / soru : null,
  }
}

export type TestDurumu = {
  /** Bitirilmiş testin son sonucu (soru sayısı değişmişse yok). */
  sonuc?: TestSonucKaydi
  /** Yarım bırakılmış hâli. */
  oturum?: OturumKaydi
}

export function testDurumu(
  testler: SoruBankasiTestleri,
  oturumlar: OturumKayitlari,
  konu: string,
  test: number,
  soruSayisi: number,
): TestDurumu {
  return {
    sonuc: testSonucuAl(testler, konu, test, soruSayisi),
    oturum: oturumlar[oturumAnahtari(konu, test)],
  }
}

/** Yoldaki "sıradaki" test: yarım ya da hiç bitirilmemiş ilk test; hepsi bittiyse null. */
export function siradakiTest(durumlar: readonly TestDurumu[]): number | null {
  const sira = durumlar.findIndex((d) => d.oturum !== undefined || d.sonuc === undefined)
  return sira === -1 ? null : sira
}

export type KaldiginYer = { konu: string; test: number; kayit: OturumKaydi }

/** Dersin en son çalışılan yarım testi (girişteki "Kaldığın yer"). */
export function kaldiginYer(oturumlar: OturumKayitlari, ders: BankaDersi): KaldiginYer | null {
  let son: KaldiginYer | null = null
  for (const [anahtar, kayit] of Object.entries(oturumlar)) {
    const ayrim = anahtar.lastIndexOf('#')
    const konu = anahtar.slice(0, ayrim)
    if (konuDersi(konu) !== ders) continue
    if (!son || kayit.zaman > son.kayit.zaman) son = { konu, test: Number(anahtar.slice(ayrim + 1)) - 1, kayit }
  }
  return son
}

/** Konuda yanlış kaydı olan soruların sıraları. */
export function yanlisSiralari(kayit: SoruBankasiKaydi, konu: string, sayi: number): number[] {
  const siralar: number[] = []
  for (let sira = 0; sira < sayi; sira++) if (durumAl(kayit, konu, sira) === 'y') siralar.push(sira)
  return siralar
}

/** Fisher–Yates; rastgele kaynağı dışarıdan (testte sabit). */
export function karistir<T>(liste: readonly T[], rastgele: () => number = Math.random): T[] {
  const sonuc = liste.slice()
  for (let i = sonuc.length - 1; i > 0; i--) {
    const j = Math.floor(rastgele() * (i + 1))
    ;[sonuc[i], sonuc[j]] = [sonuc[j], sonuc[i]]
  }
  return sonuc
}

/**
 * Karışık test: önce hiç çözülmemiş sorular, yetmezse çözülmüşler; her
 * grup kendi içinde karışık.
 */
export function karisikSec<T>(
  havuz: readonly T[],
  adet: number,
  cozulmemis: (oge: T) => boolean,
  rastgele: () => number = Math.random,
): T[] {
  const once = karistir(havuz.filter(cozulmemis), rastgele)
  const sonra = karistir(havuz.filter((oge) => !cozulmemis(oge)), rastgele)
  return karistir([...once, ...sonra].slice(0, Math.max(0, adet)), rastgele)
}

/** Karışık testin "kaç soru" seçenekleri: 5 · 10 · 15 · 20, eldeki soru kadarı. */
export function soruSayisiSecenekleri(eldeki: number): number[] {
  const liste = [5, 10, 15, 20].filter((n) => n <= eldeki)
  return liste.length > 0 ? liste : eldeki > 0 ? [eldeki] : []
}
