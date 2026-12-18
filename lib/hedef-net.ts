/**
 * Hedefim ekranının net hesabı: hedefin başarı sırası TYT'de ve AYT'de kaç net
 * daha istiyor.
 *
 * "68.802 sıra uzaktasın" öğrenciye ne yapacağını söylemiyor; elindeki ölçü
 * net. Burada `guncelTahmin`in ileri yöndeki hesabı (net → puan → sıra)
 * tersinden çözülüyor. Tersinin tek cevabı yok — aynı puan sonsuz farklı net
 * dağılımıyla tutuyor. Varsayım: eksik net testlere, **her testteki boşlukla
 * orantılı** paylaşılır (Matematik'te 14, Fen'de 8 net boşluk varsa artış da o
 * oranda). Bu yüzden sonuç tahmindir ve ekranda "~" ile yazılır.
 *
 * Saf ve React'ten bağımsız.
 */

import {
  eksikOturumuTamamla,
  turTestleri,
  yerlestirmePuani,
  type Kapsam,
  type Netler,
} from './puan'
import { OSYM_TEST_SORU } from './sablonlar'
import { siralamaTahmini } from './siralama'
import type { OsymTest, PuanTuru } from './types'

export type NetDurumu = {
  tur: PuanTuru
  /** Denemelerden gelen, gerçek sınav ölçeğindeki netler (`Tahmin.netler`). */
  netler: Netler
  obp: number | null
  kapsam: Kapsam
}

export type OturumNeti = {
  ad: 'TYT' | 'AYT' | 'YDT'
  /** Oturumun testlerindeki şu anki toplam net. */
  simdi: number
  /** Hedefin sırası için bu oturumda eklenmesi gereken net. */
  eksik: number
}

export type HedefNeti = {
  /** Yalnız denemesi olan oturumlar; önce TYT. */
  oturumlar: OturumNeti[]
  /** `false`: tam net bile o sırayı tutmuyor (çoğunlukla diploma notu girilmemiş). */
  ulasilir: boolean
}

const tytMi = (test: OsymTest) => test.startsWith('tyt-')

/** Puan türünün testleri; denemesi olmayan oturum ötekiyle aynı seviyede dolu. */
function tamNetler({ tur, netler }: NetDurumu): Netler {
  const dolu = eksikOturumuTamamla(tur, netler)?.netler ?? {}
  return Object.fromEntries(turTestleri(tur).map((t) => [t, dolu[t] ?? 0])) as Netler
}

/** Her testteki boşluğun `oran` kadarı kapanınca çıkan netler (0 şimdi, 1 tam net). */
function boslukKapat(netler: Netler, oran: number): Netler {
  return Object.fromEntries(
    Object.entries(netler).map(([test, net]) => [
      test,
      net + oran * (OSYM_TEST_SORU[test as OsymTest] - net),
    ]),
  ) as Netler
}

/**
 * Netlerin tahminî sırası; uygulamanın her yerinde yazan `enKotu` ile aynı.
 * Puan bütün yılların tablosunu aşıyorsa `enKotu` yok, tablonun ucu okunuyor.
 */
function sirasi({ tur, obp }: NetDurumu, netler: Netler): number {
  const s = siralamaTahmini(yerlestirmePuani(tur, netler, obp), tur)
  return s.enKotu ?? Math.max(...s.yillar.map((y) => y.siralama))
}

/** Öğrencinin şu anki tahminî sırası. Hangi oturuma göre olduğu `kapsam`da. */
export function tahminiSira(durum: NetDurumu): number {
  return sirasi(durum, tamNetler(durum))
}

/** Hedefin sırası için oturum oturum gereken net. */
export function hedefNeti(durum: NetDurumu, hedefSira: number): HedefNeti {
  const netler = tamNetler(durum)
  const ulasilir = sirasi(durum, boslukKapat(netler, 1)) <= hedefSira
  let oran = 1
  if (sirasi(durum, netler) <= hedefSira) oran = 0
  else if (ulasilir) {
    // Sıra oranla tekdüze iyileşiyor; 30 yarılama, netin milyonda birine iniyor.
    let alt = 0
    for (let i = 0; i < 30; i++) {
      const orta = (alt + oran) / 2
      if (sirasi(durum, boslukKapat(netler, orta)) <= hedefSira) oran = orta
      else alt = orta
    }
  }

  const gereken = boslukKapat(netler, oran)
  const oturum = (ad: OturumNeti['ad'], testler: OsymTest[]): OturumNeti => {
    const topla = (n: Netler) => testler.reduce((t, test) => t + (n[test] ?? 0), 0)
    const simdi = topla(netler)
    return { ad, simdi, eksik: topla(gereken) - simdi }
  }
  const testler = turTestleri(durum.tur)
  const oturumlar: OturumNeti[] = []
  if (durum.kapsam === 'ikisi' || durum.kapsam === 'tyt') {
    oturumlar.push(oturum('TYT', testler.filter(tytMi)))
  }
  if (durum.kapsam !== 'tyt') {
    oturumlar.push(
      oturum(
        durum.tur === 'dil' ? 'YDT' : 'AYT',
        testler.filter((t) => !tytMi(t)),
      ),
    )
  }
  return { oturumlar, ulasilir }
}

/** Bir oturumun kart değerleri; sıfır net farkı zorla bire yuvarlanmaz. */
export function oturumCubuguDegerleri(oturum: OturumNeti, hedefeYetiyor: boolean) {
  const simdi = Math.round(oturum.simdi)
  const yeterli = hedefeYetiyor || oturum.eksik <= 0
  const gereken = yeterli ? simdi : Math.round(oturum.simdi + oturum.eksik)
  const yuzde = yeterli ? 100 : oturum.simdi <= 0 ? 0
    : (oturum.simdi / (oturum.simdi + oturum.eksik)) * 100
  return { simdi, gereken, eksik: gereken - simdi, yeterli, yuzde }
}

/** "TYT'ye göre"; iki oturum da varsa "TYT ve AYT'ye göre". */
export function kapsamYaz(kapsam: Kapsam, tur: PuanTuru): string {
  if (kapsam === 'ikisi') return `TYT ve ${tur === 'dil' ? 'YDT' : 'AYT'}'ye göre`
  return `${kapsam.toUpperCase()}'ye göre`
}
