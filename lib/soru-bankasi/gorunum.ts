/**
 * Soru sayfasının görünümü — kaydırma ve yakınlaştırma, saf hesap.
 *
 * Sayfa tarayıcının kendi kaydırmasıyla değil, tek bir dönüşümle kayıyor:
 * kalem seçiliyken tek parmak çizerken iki parmağın kaydırması ve kıstırması
 * yerli kaydırmayla yapılamıyor. Değerler CSS pikseli: içerikteki (x, y)
 * noktası ekranda `x * olcek + gorunum.x` yerinde. İçerik görüş alanıyla aynı
 * genişlikte dizildiği için %100'de yatay kayma yok.
 */
export type Nokta = [number, number]

export type Gorunum = { olcek: number; x: number; y: number }

export type GorusOlcusu = {
  /** Görüş alanı (ve %100'deki içerik) genişliği. */
  genislik: number
  yukseklik: number
  /** İçeriğin %100'deki yüksekliği (karalama boşluğu dahil). */
  icerikYukseklik: number
  /**
   * En küçük yakınlık; verilmezse %100. Bölünmüş ekranda soru küçülerek
   * üst bölmeye sığıyor, karalama da %50'ye kadar uzaklaşabiliyor.
   */
  enAzOlcek?: number
}

export const GORUNUM_BASI: Gorunum = { olcek: 1, x: 0, y: 0 }
export const OLCEK_EN_AZ = 1
export const OLCEK_EN_COK = 4
/** Çift dokunmanın yakınlığı. */
export const CIFT_DOKUNMA_OLCEGI = 2

function aralikta(deger: number, enAz: number, enCok: number): number {
  return Math.min(enCok, Math.max(enAz, deger))
}

const enAz = (o: GorusOlcusu) => o.enAzOlcek ?? OLCEK_EN_AZ

/**
 * %100'ün altında dikeyde iki uçta bırakılan boşluk payı: görüş alanı
 * yüksekliğinin `(1 − ölçek) × bu oran` kadarı (%75'te %12,5, %50'de %25).
 * Ölçekle birlikte sıfıra iner, %100'e geçerken sınır sıçramaz.
 */
export const KUCUK_DIKEY_PAY_ORANI = 0.5

/** Görünümün o ölçekte alabileceği kayma aralıkları (x ve y için [en az, en çok]). */
export function kaymaSinirlari(olcek: number, o: GorusOlcusu): { x: [number, number]; y: [number, number] } {
  const bosX = o.genislik - o.genislik * olcek
  const bosY = o.yukseklik - o.icerikYukseklik * olcek
  const pay = Math.max(0, 1 - olcek) * KUCUK_DIKEY_PAY_ORANI * o.yukseklik
  return {
    // Yakınken içerik görüş alanını taşar: kenarı içeri girmesin. Uzakken
    // içerik dar: görüş alanının içinde sağa sola gezer, kenardan taşmaz.
    x: [Math.min(0, bosX), Math.max(0, bosX)],
    // Üst kenar en çok `pay` kadar aşağı, alt kenar en çok `pay` kadar yukarı
    // gelir; içerik kısa ise üstte durur (yine ± pay).
    y: [Math.min(0, bosY) - pay, pay],
  }
}

/**
 * İçeriği kayma sınırlarına çeker (`kaymaSinirlari`). %100 ve üstünde içerik
 * kenarı görüş alanının içine girmez; altında her yöne biraz kayar (eskiden
 * %100'ün altında yatay kilitliydi, üst sınır sıfırdı: içerik ekranın üstüne
 * yapışıyor, yukarı çekmek boşa gidiyordu).
 */
export function gorunumSinirla(g: Gorunum, o: GorusOlcusu): Gorunum {
  const olcek = aralikta(g.olcek, enAz(o), OLCEK_EN_COK)
  const sinir = kaymaSinirlari(olcek, o)
  return { olcek, x: aralikta(g.x, ...sinir.x), y: aralikta(g.y, ...sinir.y) }
}

/** `dx`, `dy` içeriğin ekranda gideceği yön (parmakla aynı yön). */
export function gorunumKaydir(g: Gorunum, dx: number, dy: number, o: GorusOlcusu): Gorunum {
  return gorunumSinirla({ ...g, x: g.x + dx, y: g.y + dy }, o)
}

/** Ölçeği değiştirir; `odak` (görüş alanına göre) altındaki içerik yerinde kalır. */
export function gorunumOlcekle(g: Gorunum, olcek: number, odak: Nokta, o: GorusOlcusu): Gorunum {
  const hedef = aralikta(olcek, enAz(o), OLCEK_EN_COK)
  const oran = hedef / g.olcek
  return gorunumSinirla({ olcek: hedef, x: odak[0] - (odak[0] - g.x) * oran, y: odak[1] - (odak[1] - g.y) * oran }, o)
}

export function icerikNoktasi(g: Gorunum, ekran: Nokta): Nokta {
  return [(ekran[0] - g.x) / g.olcek, (ekran[1] - g.y) / g.olcek]
}

export type TekerlekOlayi = { deltaX: number; deltaY: number; deltaMode: number; shiftKey: boolean }

/**
 * Tekerlek farkını piksele çevirir. Satır kipi (Firefox) 16 px, sayfa kipi
 * görüş alanının %90'ı; Shift basılıyken dikey tekerlek yatay kaydırır.
 */
export function tekerlekFarki(olay: TekerlekOlayi, sayfaYuksekligi: number): { dx: number; dy: number } {
  const carpan = olay.deltaMode === 1 ? 16 : olay.deltaMode === 2 ? sayfaYuksekligi * 0.9 : 1
  const dx = olay.deltaX * carpan
  const dy = olay.deltaY * carpan
  return olay.shiftKey && dx === 0 ? { dx: dy, dy: 0 } : { dx, dy }
}

/**
 * Ctrl+tekerlek (ve dokunmatik yüzeyin kıstırması, tarayıcı onu Ctrl+tekerlek
 * olarak yolluyor) yakınlığı. Üstel: fare tekerleğinin bir çentiği (100 px)
 * ~%22, dokunmatik yüzeyin küçük farkları akıcı adımlar.
 */
export function tekerlekOlcegi(olcek: number, dy: number, enAzOlcek = OLCEK_EN_AZ): number {
  return aralikta(olcek * Math.exp(-dy * 0.002), enAzOlcek, OLCEK_EN_COK)
}

/**
 * − / + düğmeleri: yakınlık hep %25'in katlarında gider (%50, 75, 100 …
 * 400). Kıstırma serbest bir değerde bıraksa da ilk basış en yakın kata
 * oturur.
 */
export function yakinlikAdimi(olcek: number, yon: 1 | -1, enAzOlcek = OLCEK_EN_AZ): number {
  const yuzde = Math.round(olcek * 100)
  const hedef = yon > 0 ? (Math.floor(yuzde / 25) + 1) * 25 : (Math.ceil(yuzde / 25) - 1) * 25
  return aralikta(hedef / 100, enAzOlcek, OLCEK_EN_COK)
}

export type ParmakCifti = { ilk: Nokta; ikinci: Nokta }

function uzaklik(a: Nokta, b: Nokta): number {
  return Math.hypot(b[0] - a[0], b[1] - a[1])
}

function orta(cift: ParmakCifti): Nokta {
  return [(cift.ilk[0] + cift.ikinci[0]) / 2, (cift.ilk[1] + cift.ikinci[1]) / 2]
}

/**
 * İki parmak: aralarındaki uzaklık ölçeği, orta noktaları kaydırmayı verir.
 * Önceki orta noktanın altındaki içerik yeni orta noktanın altına gelir.
 */
export function kistirmaGorunumu(g: Gorunum, onceki: ParmakCifti, sonraki: ParmakCifti, o: GorusOlcusu): Gorunum {
  const oncekiUzaklik = uzaklik(onceki.ilk, onceki.ikinci)
  const oran = oncekiUzaklik < 1 ? 1 : uzaklik(sonraki.ilk, sonraki.ikinci) / oncekiUzaklik
  const olcek = aralikta(g.olcek * oran, enAz(o), OLCEK_EN_COK)
  const [icerikX, icerikY] = icerikNoktasi(g, orta(onceki))
  const [yeniX, yeniY] = orta(sonraki)
  return gorunumSinirla({ olcek, x: yeniX - icerikX * olcek, y: yeniY - icerikY * olcek }, o)
}

/** Çift dokunma/çift tık: %100'deyken dokunulan yere 2x, yakınken %100. */
export function ciftDokunmaGorunumu(g: Gorunum, nokta: Nokta, o: GorusOlcusu): Gorunum {
  if (Math.abs(g.olcek - 1) > 0.05) return gorunumOlcekle(g, 1, nokta, o)
  return gorunumOlcekle(g, CIFT_DOKUNMA_OLCEGI, nokta, o)
}

/**
 * Bırakınca süren kayma: hız her milisaniyede üstel söner (zaman sabiti
 * 325 ms, iOS'un kaydırma hissine yakın). Hız px/ms.
 */
export const ATALET_ZAMAN_SABITI = 325
export const ATALET_EN_AZ_HIZ = 0.02

export function ataletAdimi(hiz: Nokta, dt: number): { hiz: Nokta; kayma: Nokta } {
  const sonum = Math.exp(-dt / ATALET_ZAMAN_SABITI)
  const yeni: Nokta = [hiz[0] * sonum, hiz[1] * sonum]
  // Sönen hızın bu adımda aldığı yol: v·τ·(1 − e^(−dt/τ)).
  const yol = ATALET_ZAMAN_SABITI * (1 - sonum)
  return { hiz: yeni, kayma: [hiz[0] * yol, hiz[1] * yol] }
}

/** Son ~100 ms'deki hareketten hız (px/ms); örnek yoksa sıfır. */
export function hizOlc(ornekler: readonly { x: number; y: number; zaman: number }[], simdi: number): Nokta {
  const yakin = ornekler.filter((ornek) => simdi - ornek.zaman <= 100)
  if (yakin.length < 2) return [0, 0]
  const ilk = yakin[0]
  const son = yakin[yakin.length - 1]
  const sure = son.zaman - ilk.zaman
  if (sure <= 0) return [0, 0]
  return [(son.x - ilk.x) / sure, (son.y - ilk.y) / sure]
}

/**
 * Yatay kaydırmayla soru geçişi (El aracında, %100'de). Ekseni ilk hareket
 * belirler: yatay pay dikeyin 1,2 katını aşmadıkça kaydırma dikeydir (sayfa
 * kayar), soru değişmez. Bırakınca geçiş için ya yeterince uzun (genişliğin
 * %28'i) ya da yeterince hızlı (≥ 0,45 px/ms, en az 40 px) çekilmiş olmalı.
 */
export const YATAY_EKSEN_ORANI = 1.2
export function yatayEksenMi(dx: number, dy: number): boolean {
  return Math.abs(dx) > Math.abs(dy) * YATAY_EKSEN_ORANI
}

/** Bırakılan yatay çekmenin sonucu: 1 sonraki soru, -1 önceki, 0 yerine dön. */
export function yatayGecis(dx: number, hiz: number, genislik: number): 1 | -1 | 0 {
  const uzun = Math.abs(dx) >= genislik * 0.28
  const hizli = Math.abs(dx) >= 40 && Math.abs(hiz) >= 0.45 && Math.sign(hiz) === Math.sign(dx)
  if (!uzun && !hizli) return 0
  return dx < 0 ? 1 : -1
}

/** Sınırdaki soruda (ilk/son) çekme lastik gibi direnir. */
export function lastikPayi(dx: number, gecilebilir: boolean): number {
  if (gecilebilir) return dx
  return Math.sign(dx) * Math.min(64, Math.abs(dx) * 0.25)
}
