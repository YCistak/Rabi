/**
 * Camdan alt menünün (iOS) hesapları: parmağın hangi sekmenin üstünde
 * olduğu, merceğin yay fiziği (konum, hıza göre esneme, bırakış hedefi) ve
 * menünün arkasındaki rengin cama ne ton vereceği.
 *
 * Bileşen (`components/bottom-nav.tsx`) yalnızca ölçüp çiziyor; sayılar
 * burada, saf ve testli.
 */

/**
 * Parmağın şeritteki konumundan sekme sırası.
 *
 * `x` şeridin sol iç kenarından ölçülüyor. Şeridin dışına taşan parmak en
 * yakın uçtaki sekmede kalıyor — App Store'un çubuğu da öyle: parmak
 * kapsülden çıkınca mercek kenarda bekliyor, kaybolmuyor.
 */
export function parmaktanSira(x: number, genislik: number, adet: number): number {
  if (adet <= 0 || genislik <= 0) return 0
  const sira = Math.floor((x / genislik) * adet)
  return Math.min(adet - 1, Math.max(0, sira))
}

/**
 * Sürüklerken merceğin büyüme oranı. App Store'un çubuğundaki gibi mercek
 * parmağın altında "kalkıyor": kapsülden büyük bir cam damlasına dönüyor ve
 * altındaki simgeyi büyütüyor. Bileşen bu sayıya yayla (`KALKMA_YAYI`)
 * varıyor; konum sınırı da aynı sayıyı kullanmak zorunda (aşağıya bak).
 */
export const SURUKLEME_OLCEGI = 1.4

/**
 * Basılı/sürüklenen merceğin kapsülün **dışına** taşma payı (CSS pikseli).
 * Kullanıcı Liquid Glass'taki gibi merceğin menüden belirli oranda dışarı
 * çıkmasını istedi: boyuna büyüme yalnızca yanlara yayıyordu, damla kapsülün
 * içinde kalıyordu. Enine (telefonda dikey, tablet rayında yatay) taşma
 * buradan; yanlardan taşmayı `mercekKonumu` engelliyor.
 */
export const MERCEK_TASMASI = 7

/**
 * Merceğin enine büyüme oranı: büyümüş mercek kapsülün dış kenarından her iki
 * yana `tasma` kadar çıksın. `kapsul` kapsülün enine dış ölçüsü, `mercek`
 * merceğin büyümemiş enine ölçüsü (ikisi de dönüşümsüz yerleşim ölçüsü,
 * `offsetHeight`/`offsetWidth`). Sabit bir oran yerine ölçüden: telefonda ve
 * tablet rayında mercek kalınlığı farklı, taşma ikisinde de aynı kalıyor.
 * En az boyuna ölçek kadar — damla hiçbir yönde basık görünmesin.
 */
export function enineOlcek(kapsul: number, mercek: number, tasma = MERCEK_TASMASI): number {
  if (mercek <= 0 || kapsul <= 0) return SURUKLEME_OLCEGI
  return Math.max(SURUKLEME_OLCEGI, (kapsul + 2 * tasma) / mercek)
}

/**
 * Sürüklenen merceğin sol kenarı. Mercek parmağı ortasından izliyor ama
 * şeridin dışına çıkmıyor; çıksaydı kapsülün yuvarlak ucunda yarısı kesilirdi.
 *
 * Sınır **büyümüş** merceğe göre: ölçek merkezden büyüttüğü için mercek her
 * iki yana `mercek × (ölçek − 1) / 2` taşıyor. Sınır bir süre büyümemiş
 * merceğe göreydi ve en sağa (ya da sola) çekilen mercek kapsülün dışına
 * birkaç piksel taşıyordu — iPad'de geniş kapsülde göze batıyordu.
 */
export function mercekKonumu(x: number, genislik: number, adet: number, olcek = 1): number {
  return mercekKenari(x - genislik / adet / 2, genislik, adet, olcek)
}

/**
 * Merceğin sol kenarını kapsülün içine sığdırıyor; `olcek` o anki boyuna
 * ölçek (kalkma × hıza göre esneme). Yay merceği sınırın ötesine taşıyabilir
 * (aşma) ya da esneme onu uzatabilir: çizilen konum her karede bununla
 * sınırlanıyor, yoksa uzayan mercek kapsülün yuvarlak ucundan taşardı.
 * Yayın kendi durumu sınırlanmıyor — fizik kesintisiz kalsın.
 */
export function mercekKenari(sol: number, genislik: number, adet: number, olcek = 1): number {
  const mercek = genislik / adet
  const pay = (mercek * (olcek - 1)) / 2
  return Math.min(genislik - mercek - pay, Math.max(pay, sol))
}

/*
  Yay fiziği. Mercek CSS geçişiyle kaydığında hızını bilmiyordu: hıza göre
  uzayamıyor, bırakılınca parmağın hızını devralamıyor, sürüklemede her
  `pointermove`da yeniden çizim gerekiyordu. Artık bileşenin rAF döngüsü her
  karede bu yayı ilerletiyor ve sonucu doğrudan `style.transform`a yazıyor.

  Kütlesi 1 olan sönümlü yay: ivme = −sertlik·(konum − hedef) − sönümleme·hız.
  Sönüm oranı ζ = sönümleme / (2·√sertlik); 1'in altı hafif aşma demek.
*/
export type YayDurumu = { konum: number; hiz: number }
export type YayAyari = { sertlik: number; sonumleme: number }

/** Sekmeden sekmeye geçiş: ζ ≈ 0,67, bir tık aşıp oturuyor. */
export const SEKME_YAYI: YayAyari = { sertlik: 380, sonumleme: 26 }
/**
 * Sürüklemede parmağı izleme: ζ ≈ 0,94, çok sıkı. Gecikmesiz gibi ama
 * kademesiz — parmak olayları kare hızında gelmiyor, yay aradaki boşluğu
 * dolduruyor.
 */
export const SURUKLEME_YAYI: YayAyari = { sertlik: 1400, sonumleme: 70 }
/** Basınca kalkma/bırakınca inme (0 → 1 ölçek oranı): ζ ≈ 0,66, yaylı. */
export const KALKMA_YAYI: YayAyari = { sertlik: 520, sonumleme: 30 }

/**
 * Alt adım. Açık (yarı örtük) Euler sertlik 1400'de ~1/40 s adımda patlar;
 * kare ne kadar uzun gelirse gelsin hesap bu adımlarla yürüyor.
 */
export const YAY_ALT_ADIMI = 1 / 240
/**
 * Bir karede işlenen en uzun süre. Uygulama arka plandan dönünce rAF
 * saniyelerce sonraki bir zaman damgası veriyor; o süre tek seferde
 * işlenseydi mercek ışınlanır (ya da alt adımlar binlerce olurdu).
 */
export const YAY_EN_BUYUK_DT = 1 / 20

/** Yayı `dt` saniye ilerletiyor (sabit alt adımlarla). */
export function yayAdimi(
  konum: number,
  hiz: number,
  hedef: number,
  sertlik: number,
  sonumleme: number,
  dt: number,
): YayDurumu {
  if (!(dt > 0) || !Number.isFinite(konum) || !Number.isFinite(hiz)) {
    return { konum: Number.isFinite(konum) ? konum : hedef, hiz: Number.isFinite(hiz) ? hiz : 0 }
  }
  const sure = Math.min(dt, YAY_EN_BUYUK_DT)
  const adim = Math.ceil(sure / YAY_ALT_ADIMI)
  const h = sure / adim
  for (let i = 0; i < adim; i++) {
    const ivme = -sertlik * (konum - hedef) - sonumleme * hiz
    // Önce hız, sonra yeni hızla konum (yarı örtük Euler): enerji
    // birikmiyor, sert yayda da kararlı.
    hiz += ivme * h
    konum += hiz * h
  }
  return { konum, hiz }
}

/**
 * Yay dinlendi mi: hedefe yakın ve neredeyse durmuş. Konum için varsayılan
 * eşikler yerleşim pikseli (0,1 px görünmez); kalkma oranı gibi birimsiz
 * yaylarda küçük eşik verilir.
 */
export function yayDinlendi(
  konum: number,
  hiz: number,
  hedef: number,
  konumEsigi = 0.1,
  hizEsigi = 4,
): boolean {
  return Math.abs(konum - hedef) < konumEsigi && Math.abs(hiz) < hizEsigi
}

/**
 * Hıza göre esneme (Liquid Glass'ın jöle damlası). Hızlı giden mercek
 * gidiş yönünde uzuyor, enine hafifçe inceliyor; hız düştükçe yayla
 * birlikte normal boyuna dönüyor. Doygun bir eğri (1 − e^−v/ölçü): uzak
 * sekmeye giderken daha belirgin, ama hiçbir hızda sınırı geçmiyor.
 */
export const ESNEME_BOY_EN_COK = 0.22
export const ESNEME_EN_EN_COK = 0.1
/** Esnemenin ~%63'üne ulaşılan hız (yerleşim pikseli/sn). */
export const ESNEME_HIZ_OLCUSU = 1600
export function hizdanEsneme(hiz: number, olcu = ESNEME_HIZ_OLCUSU): { boy: number; en: number } {
  if (!Number.isFinite(hiz) || olcu <= 0) return { boy: 1, en: 1 }
  const t = 1 - Math.exp(-Math.abs(hiz) / olcu)
  return { boy: 1 + ESNEME_BOY_EN_COK * t, en: 1 - ESNEME_EN_EN_COK * t }
}

/**
 * Parmağın hızı (yerleşim pikseli/sn), son örneklerden. En yeni örnekle
 * `pencere` ms içindeki en eski örnek arasındaki eğim; parmak kalkmadan önce
 * durduysa pencerede tek örnek kalıyor ve hız 0 — duran parmak fırlatmasın.
 */
export const HIZ_PENCERESI = 80
export type ParmakOrnegi = { t: number; x: number }
export function parmakHizi(ornekler: readonly ParmakOrnegi[], pencere = HIZ_PENCERESI): number {
  const son = ornekler[ornekler.length - 1]
  if (!son) return 0
  let ilk = son
  for (let i = ornekler.length - 2; i >= 0; i--) {
    if (son.t - ornekler[i].t > pencere) break
    ilk = ornekler[i]
  }
  const sure = son.t - ilk.t
  if (sure <= 0) return 0
  return ((son.x - ilk.x) / sure) * 1000
}

/**
 * Bırakınca merceğin oturacağı sekme. Yavaş bırakışta parmağın altındaki
 * sekme (eski davranış: bırakılan sekme açılıyor). Hızlı fırlatışta parmağın
 * kısa bir süre sonraki tahmini yeri sayılıyor, ama parmağın altındakinden
 * en çok bir sekme öteye: fırlatma komşuya geçirir, menüyü baştan sona
 * atlatmaz. `x` parmağın şeritteki konumu, `hiz` parmağın hızı.
 */
export const FIRLATMA_ESIGI = 350
export const ONGORU_SURESI = 0.08
export function birakisHedefi(x: number, hiz: number, genislik: number, adet: number): number {
  const altindaki = parmaktanSira(x, genislik, adet)
  if (!Number.isFinite(hiz) || Math.abs(hiz) < FIRLATMA_ESIGI) return altindaki
  const ongorulen = parmaktanSira(x + hiz * ONGORU_SURESI, genislik, adet)
  return Math.min(altindaki + 1, Math.max(altindaki - 1, ongorulen))
}

/*
  Önceden hesaplanan yörünge. Parmağın bağlı olmadığı hareketler (bırakış
  sonrası oturma, kısa dokunuşun inişi, dışarıdan sekme değişimi) rAF'te
  değil Web Animations API'de oynuyor: sekme değişince yeni ekran çizilirken
  ana iş parçacığı ~300 ms meşgul kalıyor, rAF karesi gelmiyor ve mercek
  havada donuyordu. Yay burada baştan sona simüle edilip kare listesine
  çevriliyor; bileşen onu `transform` animasyonu olarak kompozitöre veriyor.
*/
export type MercekKaresi = {
  /** Saniye, 0'dan. */
  t: number
  x: number
  xHiz: number
  kalk: number
  kalkHiz: number
}
/** Yörüngenin örnekleme aralığı: 60 Hz; WAAPI aradakini doğrusal dolduruyor. */
export const YORUNGE_KARESI = 1 / 60
/** Dinlenmeyen (bozuk ayarlı) bir yay yörüngeyi sonsuza uzatmasın. */
export const YORUNGE_EN_UZUN = 1.5

/**
 * Konum ve kalkma yaylarını birlikte, dinlenene kadar simüle ediyor. Son kare
 * her zaman tam hedefte ve durgun: animasyon bitince yazılan satır içi değer
 * son kareyle aynı olsun, zıplama olmasın.
 */
export function yayYorungesi(
  baslangic: { x: YayDurumu; kalk: YayDurumu },
  hedef: { x: number; kalk: number },
  xYayi: YayAyari = SEKME_YAYI,
  kalkYayi: YayAyari = KALKMA_YAYI,
  kare = YORUNGE_KARESI,
  enUzun = YORUNGE_EN_UZUN,
): MercekKaresi[] {
  let x = baslangic.x
  let kalk = baslangic.kalk
  const kareler: MercekKaresi[] = [{ t: 0, x: x.konum, xHiz: x.hiz, kalk: kalk.konum, kalkHiz: kalk.hiz }]
  const bitis = { x: hedef.x, xHiz: 0, kalk: hedef.kalk, kalkHiz: 0 }
  const dinlendi = () =>
    yayDinlendi(x.konum, x.hiz, hedef.x) && yayDinlendi(kalk.konum, kalk.hiz, hedef.kalk, 0.001, 0.01)
  if (dinlendi()) return [{ t: 0, ...bitis }]
  // Zaman toplanarak değil kare sayısından: kayan nokta birikip sınırı aşmasın.
  const enCokKare = Math.max(1, Math.round(enUzun / kare))
  let t = 0
  for (let i = 1; i <= enCokKare; i++) {
    x = yayAdimi(x.konum, x.hiz, hedef.x, xYayi.sertlik, xYayi.sonumleme, kare)
    kalk = yayAdimi(kalk.konum, kalk.hiz, hedef.kalk, kalkYayi.sertlik, kalkYayi.sonumleme, kare)
    t = i * kare
    if (dinlendi()) break
    kareler.push({ t, x: x.konum, xHiz: x.hiz, kalk: kalk.konum, kalkHiz: kalk.hiz })
  }
  kareler.push({ t, ...bitis })
  return kareler
}

/**
 * Yörüngede `t` anındaki durum (komşu kareler arası doğrusal). Süren
 * animasyon parmak yeniden inince kesiliyor; mercek tam o anki yerinden,
 * hızıyla devam etsin diye.
 */
export function yorungedeDurum(kareler: readonly MercekKaresi[], t: number): MercekKaresi | null {
  if (kareler.length === 0) return null
  const ilk = kareler[0]
  const son = kareler[kareler.length - 1]
  if (!(t > ilk.t)) return { ...ilk, t: ilk.t }
  if (t >= son.t) return { ...son, t }
  let i = 1
  while (kareler[i].t < t) i++
  const a = kareler[i - 1]
  const b = kareler[i]
  const k = b.t > a.t ? (t - a.t) / (b.t - a.t) : 1
  const ara = (p: number, q: number) => p + (q - p) * k
  return {
    t,
    x: ara(a.x, b.x),
    xHiz: ara(a.xHiz, b.xHiz),
    kalk: ara(a.kalk, b.kalk),
    kalkHiz: ara(a.kalkHiz, b.kalkHiz),
  }
}

const yuvarla = (v: number, basamak: number) => {
  const k = 10 ** basamak
  return Math.round(v * k) / k
}

/**
 * Bir durumun çizimi: merceğin `transform`u ve simgelerin büyüteç ölçekleri.
 * rAF (sürükleme) ve WAAPI kareleri aynı hesaptan geçiyor ki animasyondan
 * parmağa ya da parmaktan animasyona geçişte şekil sıçramasın.
 *
 * Boyuna ölçek = kalkma (1 → `SURUKLEME_OLCEGI`) × hızdan uzama; enine =
 * kalkma (1 → `enine`, kapsülden taşan damla) × hızdan incelme. Konum
 * `mercekKenari` ile o anki ölçeğe göre kapsülün içinde. Büyüteç kalkmayla
 * çarpılıyor: dinlenen mercek hiçbir simgeyi büyütmüyor.
 */
export function mercekCizimi(
  durum: { x: number; xHiz: number; kalk: number },
  olcu: { genislik: number; adet: number; enine: number; dikey: boolean },
  esneme = true,
): { transform: string; buyutecler: number[] } {
  const { genislik, adet, enine, dikey } = olcu
  const sutun = adet > 0 ? genislik / adet : 0
  const e = esneme ? hizdanEsneme(durum.xHiz) : { boy: 1, en: 1 }
  const boy = (1 + (SURUKLEME_OLCEGI - 1) * durum.kalk) * e.boy
  const en = (1 + (enine - 1) * durum.kalk) * e.en
  const kenar = yuvarla(mercekKenari(durum.x, genislik, adet, boy), 2)
  const b = yuvarla(boy, 4)
  const n = yuvarla(en, 4)
  const transform = dikey
    ? `translate3d(0px, ${kenar}px, 0px) scale(${n}, ${b})`
    : `translate3d(${kenar}px, 0px, 0px) scale(${b}, ${n})`
  const merkez = kenar + sutun / 2
  const etki = Math.max(0, durum.kalk)
  const buyutecler: number[] = []
  for (let i = 0; i < adet; i++) {
    const o = 1 + (buyutecOlcegi(merkez - (i + 0.5) * sutun, sutun) - 1) * etki
    buyutecler.push(o < 1.0005 ? 1 : yuvarla(o, 4))
  }
  return { transform, buyutecler }
}

/**
 * Büyüteç: sürüklerken bir sekmenin simgesi ne kadar büyüsün.
 *
 * `uzaklik` merceğin ortası ile sekmenin ortası arasındaki mesafe, `sutun`
 * bir sekmenin genişliği. Tam altındaki sekme en çok büyüyor, uzaklaştıkça
 * yumuşakça normale dönüyor; bir sütundan uzaktakiler hiç etkilenmiyor —
 * mercek yalnızca üstünden geçtiğini büyütüyor.
 */
export const BUYUTEC_EN_COK = 0.28
export function buyutecOlcegi(uzaklik: number, sutun: number): number {
  if (sutun <= 0) return 1
  const yakinlik = Math.max(0, 1 - Math.abs(uzaklik) / sutun)
  // Yumuşak tepe: ortada düz, kenarda sıfıra iniyor (smoothstep).
  const yumusak = yakinlik * yakinlik * (3 - 2 * yakinlik)
  return 1 + BUYUTEC_EN_COK * yumusak
}

export type Ton = { r: number; g: number; b: number }

/**
 * `getComputedStyle`in döndürdüğü renkten ton. Yalnızca `rgb()`/`rgba()`
 * biçimi geliyor (tarayıcı hesaplanmış rengi hep böyle yazıyor). Saydam ya
 * da neredeyse saydam bir zemin `null`: arkasındaki öğeye bakılmalı, yoksa
 * cam şeffaf bir kutunun "rengini" alırdı.
 */
export function rengiCoz(css: string): Ton | null {
  const m = css.match(/rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:[\s,/]+([\d.]+%?))?\s*\)/)
  if (!m) return null
  let alfa = 1
  if (m[4] !== undefined) alfa = m[4].endsWith('%') ? parseFloat(m[4]) / 100 : parseFloat(m[4])
  if (alfa < 0.3) return null
  return { r: Math.round(+m[1]), g: Math.round(+m[2]), b: Math.round(+m[3]) }
}

/**
 * Algılanan parlaklık (WCAG göreli parlaklığı, 0–1). Cam koyu bir yüzeyin
 * üstüne gelince yazıları açığa çeviriyor; eşik bu sayıya bakıyor.
 */
export function parlaklik({ r, g, b }: Ton): number {
  const kanal = (c: number) => {
    const s = c / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * kanal(r) + 0.7152 * kanal(g) + 0.0722 * kanal(b)
}

/**
 * Koyu zemin eşiği. 0,18 orta gri; amber dolgu (#D9622F ≈ 0,22) hâlâ açık
 * sayılıyor, çünkü onun üstünde koyu yazı okunuyor.
 */
export const KOYU_ESIGI = 0.18
