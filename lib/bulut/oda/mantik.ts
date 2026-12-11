import { basarisiz, tamam, type Sonuc } from '../hata'
import type { OdaGorunumu, OdaSayaci, OdaUyesi, SayacAsamasi, SayacIstegi } from '../arayuzler/oda'
import {
  KOPUK_BEKLEME_MS,
  ODA_KODU_ALFABESI,
  ODA_KODU_UZUNLUGU,
  ODA_OMRU_MS,
  SAYAC_SURE_EN_AZ,
  SAYAC_SURE_EN_COK,
} from '../sozlesme/oda-yollar'

/**
 * Çalışma Odası'nın SDK'sız saf mantığı: sunucu saatine göre geri sayım,
 * sayaç geçişleri, sahip devri, bayat oda. Hem bellek hem RTDB adapter'ı
 * bunları kullanır, böylece iki uygulama aynı kuralla davranır.
 */

/** Üye listesindeki görünüm: `bitti` türetilir, saklanmaz. */
export type SayacGorunumu = {
  durum: 'bekliyor' | 'calisiyor' | 'duraklatildi' | 'bitti'
  asama: SayacAsamasi
  toplamSn: number
  kalanSn: number
  surum: number
}

/**
 * Kalan saniye — YALNIZ sunucu saatinden. `sunucuSimdi` istemci saati +
 * `serverTimeOffset` olmalı (`OdaServisi.sunucuSimdi`); telefon saati kaymış
 * olsa da herkes aynı değeri görür. `simdi < baslangic` (ofset tahmini biraz
 * geride) eksi süre saymaz.
 */
export function sayacHesapla(s: OdaSayaci | null, sunucuSimdi: number): SayacGorunumu {
  if (!s) return { durum: 'bekliyor', asama: 'calisma', toplamSn: 0, kalanSn: 0, surum: 0 }
  const taban = { asama: s.asama, toplamSn: s.toplamSn, surum: s.surum }
  if (s.durum === 'duraklatildi') return { ...taban, durum: 'duraklatildi', kalanSn: s.kalanSn }
  const gecen = Math.max(0, sunucuSimdi - s.baslangic) / 1000
  const kalan = Math.max(0, Math.ceil(s.kalanSn - gecen))
  return { ...taban, durum: kalan === 0 ? 'bitti' : 'calisiyor', kalanSn: kalan }
}

/** Sayaç geçişinin saklanacak alanları; zaman damgalarını adapter (sunucu saati) ekler. */
export type SayacNiyeti = Omit<OdaSayaci, 'baslangic' | 'turBaslangic'> & { yeniTur: boolean }

export function sayacGecisi(onceki: OdaSayaci | null, istek: SayacIstegi, sunucuSimdi: number): Sonuc<SayacNiyeti> {
  if (istek.tur === 'baslat') {
    if (!Number.isInteger(istek.toplamSn) || istek.toplamSn < SAYAC_SURE_EN_AZ || istek.toplamSn > SAYAC_SURE_EN_COK) {
      return basarisiz('gecersiz', 'Süre geçerli aralıkta değil.')
    }
    return tamam({
      durum: 'calisiyor',
      asama: istek.asama,
      toplamSn: istek.toplamSn,
      kalanSn: istek.toplamSn,
      surum: (onceki?.surum ?? 0) + 1,
      yeniTur: true,
    })
  }
  if (!onceki) return basarisiz('gecersiz', 'Önce bir tur başlat.')
  const g = sayacHesapla(onceki, sunucuSimdi)
  if (istek.tur === 'duraklat') {
    if (g.durum !== 'calisiyor') return basarisiz('gecersiz', 'Sayaç çalışmıyor.')
    return tamam({ ...temel(onceki), durum: 'duraklatildi', kalanSn: g.kalanSn, yeniTur: false })
  }
  if (g.durum !== 'duraklatildi') return basarisiz('gecersiz', 'Sayaç duraklatılmış değil.')
  return tamam({ ...temel(onceki), durum: 'calisiyor', kalanSn: onceki.kalanSn, yeniTur: false })
}

function temel(s: OdaSayaci) {
  return { asama: s.asama, toplamSn: s.toplamSn, surum: s.surum }
}

/** Üyeleri katılma sırasına (eşitlikte uid'e) göre dizer; dönen dizi yeni. */
export function uyeleriSirala(uyeler: readonly OdaUyesi[]): OdaUyesi[] {
  return [...uyeler].sort((a, b) => a.katilma - b.katilma || (a.uid < b.uid ? -1 : a.uid > b.uid ? 1 : 0))
}

/**
 * Sahip devri (sahip çıkarsa karar): sahip bağlı değilse EN ESKİ bağlı üye
 * devralır; sayaç olduğu gibi sürer. Herkes aynı sırayı hesapladığı için yalnız
 * bir istemci dener; yine de iki deneme olsa RTDB kuralı ikincisini reddeder
 * (sahip artık bağlı).
 */
export function sahipDevralmaliMi(o: OdaGorunumu, benUid: string): boolean {
  if (o.uyeler.length === 0) return false
  if (o.uyeler.some((u) => u.uid === o.sahip)) return false
  const sirali = uyeleriSirala(o.uyeler)
  return sirali[0]!.uid === benUid
}

/**
 * Kopuk üyenin odadan çıkarılabileceği an (sunucu saati); kopuk değilse
 * `null`. Tur işliyorsa bekleme turun bitişinden başlar (telefonu kilitli
 * çalışan da kopuk görünür). Kural (`database.rules.json` › `izinli`) aynısını hesaplar.
 */
export function kopukSonAni(o: OdaGorunumu, uid: string): number | null {
  const kopma = o.kopuklar[uid]
  if (kopma === undefined || !o.izinli.includes(uid) || o.uyeler.some((u) => u.uid === uid)) return null
  const s = o.sayac
  const bitis = s && s.durum === 'calisiyor' ? s.baslangic + s.kalanSn * 1000 : 0
  return Math.max(kopma, bitis) + KOPUK_BEKLEME_MS
}

/** Odada gerçekten kopuk olanlar (izni duran, bağlı olmayan, kaydı olan). */
export function kopukUyeler(o: OdaGorunumu): string[] {
  return o.izinli.filter((u) => kopukSonAni(o, u) !== null)
}

/** Bağlıysam, süresi dolmuş kopukları çıkarmam gerekir. */
export function cikarilacaklar(o: OdaGorunumu, benUid: string, sunucuSimdi: number): string[] {
  if (!o.uyeler.some((u) => u.uid === benUid)) return []
  return o.izinli.filter((u) => {
    const son = kopukSonAni(o, u)
    return son !== null && son < sunucuSimdi
  })
}

/**
 * Odadan çıkan (üyeliğini silmiş) kişi odayı da silsin mi. Tur başlamışsa ve
 * izni duran, yani çıkmamış ama bağlantısı kopuk biri varsa oda kalır: o kişi
 * dönünce turun duraklatılıp duraklatılmadığını buradan öğrenir. Bekleme süresi
 * dolmuş kopuk sayılmaz: o zaten çıkarılacaktı.
 */
export function sonCikanSilerMi(
  o: OdaGorunumu,
  benUid: string,
  bekleyenDavetler: ReadonlySet<string>,
  sunucuSimdi = 0,
): boolean {
  if (o.uyeler.length > 0) return false
  return !o.sayac || !o.izinli.some((u) => {
    if (u === benUid || bekleyenDavetler.has(u)) return false
    const son = kopukSonAni(o, u)
    return son === null || son >= sunucuSimdi
  })
}

/**
 * Oda kopuklar için bırakılırken yazılacak `kapanis` anı: en geç çıkarılabilecek
 * kopuğun anı. Kaydı olmayan (eski sürüm) biri varsa bekleme şimdiden başlar.
 */
export function kapanisAni(o: OdaGorunumu, benUid: string, bekleyenDavetler: ReadonlySet<string>, sunucuSimdi: number): number {
  let an = 0
  for (const u of o.izinli) {
    if (u === benUid || bekleyenDavetler.has(u)) continue
    an = Math.max(an, kopukSonAni(o, u) ?? sunucuSimdi + KOPUK_BEKLEME_MS)
  }
  return Math.max(an, sunucuSimdi + 1000)
}

export function odaBayatMi(olusturma: number, sunucuSimdi: number): boolean {
  return sunucuSimdi - olusturma >= ODA_OMRU_MS
}

/** Oda kodu: `crypto.getRandomValues` (tahmin edilemesin); alfabe 32 harf, `% 32` önyargısızdır. */
export function odaKoduUret(kaynak: (n: number) => Uint8Array = (n) => crypto.getRandomValues(new Uint8Array(n))): string {
  const bayt = kaynak(ODA_KODU_UZUNLUGU)
  let kod = ''
  for (let i = 0; i < ODA_KODU_UZUNLUGU; i++) kod += ODA_KODU_ALFABESI[bayt[i]! % ODA_KODU_ALFABESI.length]
  return kod
}

export function odaKoduGecerliMi(kod: string): boolean {
  return kod.length === ODA_KODU_UZUNLUGU && [...kod].every((c) => ODA_KODU_ALFABESI.includes(c))
}
