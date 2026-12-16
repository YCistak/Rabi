/**
 * Hedefim ekranının net hesabı: hedefin başarı sırası kaç net daha istiyor.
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

import { turTestleri, yerlestirmePuani, type Netler } from './puan'
import { OSYM_TEST_SORU } from './sablonlar'
import { siralamaTahmini } from './siralama'
import type { PuanTuru } from './types'

/** Bu kadar netten fazlasını isteyen program "Çok çalışman gerek" grubunda. */
export const COK_CALISMA_NETI = 30

export type NetDurumu = {
  tur: PuanTuru
  /** Denemelerden gelen, gerçek sınav ölçeğindeki netler (`Tahmin.netler`). */
  netler: Netler
  obp: number | null
}

export type HedefNeti = {
  /** Puan türünün testlerindeki şu anki toplam net. */
  simdi: number
  /** Hedefin sırasını tutan toplam net. */
  gereken: number
  eksik: number
}

const topla = (netler: Netler) => Object.values(netler).reduce((t, n) => t + (n ?? 0), 0)

/** Yalnız puan türünün testleri; türün dışındaki net toplamı şişirmesin. */
function turNetleri({ tur, netler }: NetDurumu): Netler {
  return Object.fromEntries(turTestleri(tur).map((t) => [t, netler[t] ?? 0])) as Netler
}

/** Her testteki boşluğun `oran` kadarı kapanınca çıkan netler (0 şimdi, 1 tam net). */
function boslukKapat(netler: Netler, oran: number): Netler {
  return Object.fromEntries(
    Object.entries(netler).map(([test, net]) => [
      test,
      net + oran * (OSYM_TEST_SORU[test as keyof typeof OSYM_TEST_SORU] - net),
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

/**
 * TYT ile ikinci oturum (AYT, Dil'de YDT) denemelerinden hangisi eksik; ikisi
 * de varsa `null`. Biri yokken o testlerin neti sıfır sayılıyor ve eksik net
 * olduğundan kat kat fazla çıkıyor; ekran o sayıyı yazmak yerine denemeyi istiyor.
 */
export function eksikOturum({ tur, netler }: NetDurumu): 'tyt' | 'ayt' | 'ydt' | null {
  const testler = turTestleri(tur)
  if (!testler.some((t) => t.startsWith('tyt-') && netler[t] !== undefined)) return 'tyt'
  if (!testler.some((t) => !t.startsWith('tyt-') && netler[t] !== undefined)) {
    return tur === 'dil' ? 'ydt' : 'ayt'
  }
  return null
}

/**
 * Hedefin sırası için gereken net. `null`: tam net bile yetmiyor. Bu,
 * diploma notunu girmemiş öğrencide oluyor (OBP katkısı 60 puana varıyor).
 */
export function hedefNeti(durum: NetDurumu, hedefSira: number): HedefNeti | null {
  const netler = turNetleri(durum)
  const simdi = topla(netler)
  if (sirasi(durum, netler) <= hedefSira) return { simdi, gereken: simdi, eksik: 0 }
  if (sirasi(durum, boslukKapat(netler, 1)) > hedefSira) return null

  // Sıra oranla tekdüze iyileşiyor; 30 yarılama, netin milyonda birine iniyor.
  let alt = 0
  let ust = 1
  for (let i = 0; i < 30; i++) {
    const orta = (alt + ust) / 2
    if (sirasi(durum, boslukKapat(netler, orta)) <= hedefSira) ust = orta
    else alt = orta
  }
  const gereken = topla(boslukKapat(netler, ust))
  return { simdi, gereken, eksik: gereken - simdi }
}

/**
 * "Çok çalışman gerek" ile "Çalışman gerek" arasındaki sıra: öğrenci
 * `COK_CALISMA_NETI` net artınca nereye gelirdi. Listenin her satırı için ayrı
 * net aramak yerine sınır bir kez hesaplanıyor.
 */
export function cokCalismaSiniri(durum: NetDurumu): number {
  const netler = turNetleri(durum)
  const bosluk = topla(boslukKapat(netler, 1)) - topla(netler)
  const oran = bosluk <= 0 ? 1 : Math.min(1, COK_CALISMA_NETI / bosluk)
  return sirasi(durum, boslukKapat(netler, oran))
}

export type Yakinlik = 'cok-calis' | 'calis' | 'yetiyor'

/** Programın grubu; sırası öğrencininkinden büyük ya da eşitse sıra yetiyor. */
export function yakinlik(programSirasi: number, siram: number, sinir: number): Yakinlik {
  if (siram <= programSirasi) return 'yetiyor'
  return programSirasi < sinir ? 'cok-calis' : 'calis'
}

/**
 * Sınava kadar haftada kaç net artmalı. Son iki haftada `null`: "haftada 17
 * net" yol gösteren değil korkutan bir sayı.
 */
export function haftalikNet(eksik: number, kalanGun: number): number | null {
  if (eksik <= 0 || kalanGun < 14) return null
  // Yukarı yuvarlanıyor: aşağısı yazılsa öğrenci söyleneni yapıp yetişemezdi.
  return Math.ceil((eksik / (kalanGun / 7)) * 10) / 10
}
