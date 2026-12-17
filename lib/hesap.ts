import type {
  Deneme,
  DersSonuc,
  Devamsizlik,
  OkulYili,
  GunlukKayit,
  OsymTest,
  Sablon,
  SablonDers,
  TopluGrup,
} from './types'
import { haftaBasi, tariheCevir, tariheYaz } from './utils'
import { gecerliToplu, sablonGruplari, topluDersIdleri, topluTestDagilimi } from './toplu-grup'

/** Ondalık gösterimde kayan nokta artıklarını temizler (0.30000000000000004 gibi). */
export function yuvarla(sayi: number, basamak = 2): number {
  const carpan = 10 ** basamak
  return Math.round(sayi * carpan) / carpan
}

/** Tek dersin neti: doğru − yanlış / katsayı. */
export function net(dogru: number, yanlis: number, yanlisKatsayi = 4): number {
  if (yanlisKatsayi <= 0) return yuvarla(dogru)
  return yuvarla(dogru - yanlis / yanlisKatsayi)
}

/** Netleri "12,25" gibi Türkçe biçimde yazar. */
export function netYaz(deger: number, basamak = 2): string {
  return deger.toLocaleString('tr-TR', {
    minimumFractionDigits: basamak,
    maximumFractionDigits: basamak,
  })
}

export function tarihYaz(isoTarih: string): string {
  const [yil, ay, gun] = isoTarih.split('-').map(Number)
  if (!yil || !ay || !gun) return isoTarih
  return new Date(yil, ay - 1, gun).toLocaleDateString('tr-TR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

/** Doğru + yanlış, dersin soru sayısını aşamaz; negatif değer de kabul edilmez. */
export function sonucGecerliMi(sonuc: DersSonuc, ders: SablonDers): boolean {
  if (sonuc.dogru < 0 || sonuc.yanlis < 0) return false
  if (!Number.isInteger(sonuc.dogru) || !Number.isInteger(sonuc.yanlis)) return false
  return sonuc.dogru + sonuc.yanlis <= ders.soruSayisi
}

export type DenemeOzeti = {
  /**
   * Ders ders netler. Toplu girilmiş grubun derslerinin anahtarı **yok**:
   * o deneme o dersin serisinde boş kalır, sıfır sayılmaz.
   */
  dersNetleri: Record<string, number>
  /** Toplu girilen grupların neti (`Deneme.toplu`). */
  topluNetleri: Partial<Record<TopluGrup, number>>
  toplamNet: number
  toplamDogru: number
  toplamYanlis: number
  toplamBos: number
  toplamSoru: number
}

/**
 * Bir denemenin ders bazlı netleri ve toplamı. Toplu girilen grup toplamlara
 * tek satır olarak girer; derslerine net yazılmaz (`lib/toplu-grup.ts`).
 */
export function denemeOzeti(deneme: Deneme, sablon: Sablon): DenemeOzeti {
  const dersNetleri: Record<string, number> = {}
  const topluNetleri: Partial<Record<TopluGrup, number>> = {}
  const topluDersler = topluDersIdleri(deneme, sablon)
  let toplamNet = 0
  let toplamDogru = 0
  let toplamYanlis = 0
  let toplamSoru = 0

  for (const ders of sablon.dersler) {
    toplamSoru += ders.soruSayisi
    if (topluDersler.has(ders.id)) continue
    const sonuc = deneme.sonuclar.find((s) => s.dersId === ders.id)
    const dogru = sonuc?.dogru ?? 0
    const yanlis = sonuc?.yanlis ?? 0
    const dersNeti = net(dogru, yanlis, sablon.yanlisKatsayi)

    dersNetleri[ders.id] = dersNeti
    toplamNet += dersNeti
    toplamDogru += dogru
    toplamYanlis += yanlis
  }

  for (const satir of gecerliToplu(deneme, sablon)) {
    const grupNeti = net(satir.dogru, satir.yanlis, sablon.yanlisKatsayi)
    topluNetleri[satir.grup] = grupNeti
    toplamNet += grupNeti
    toplamDogru += satir.dogru
    toplamYanlis += satir.yanlis
  }

  return {
    dersNetleri,
    topluNetleri,
    toplamNet: yuvarla(toplamNet),
    toplamDogru,
    toplamYanlis,
    toplamBos: toplamSoru - toplamDogru - toplamYanlis,
    toplamSoru,
  }
}

/**
 * Bir denemede grubun neti: toplu girildiyse toplu satırın neti;
 * ders ders girildiyse üye derslerin netlerinin toplamı.
 * Grubun hiç verisi yoksa (veya şablonda grup yoksa) null döner.
 */
export function grupNeti(deneme: Deneme, sablon: Sablon, grup: TopluGrup): number | null {
  const gruplar = sablonGruplari(sablon)
  const sablonGrup = gruplar.find((g) => g.grup === grup)
  if (!sablonGrup) return null

  const toplu = gecerliToplu(deneme, sablon).find((t) => t.grup === grup)
  if (toplu) {
    return net(toplu.dogru, toplu.yanlis, sablon.yanlisKatsayi)
  }

  const uyeDersIdleri = new Set(sablonGrup.dersIdleri)
  const uyeSonuclar = deneme.sonuclar.filter((s) => uyeDersIdleri.has(s.dersId))
  if (uyeSonuclar.length === 0) return null

  let toplam = 0
  for (const dersId of sablonGrup.dersIdleri) {
    const sonuc = deneme.sonuclar.find((s) => s.dersId === dersId)
    const dogru = sonuc?.dogru ?? 0
    const yanlis = sonuc?.yanlis ?? 0
    toplam += net(dogru, yanlis, sablon.yanlisKatsayi)
  }
  return yuvarla(toplam)
}

/** Denemeleri tarihe göre eskiden yeniye sıralar (eşitlikte kayıt sırası korunur). */
export function tarihSirala(denemeler: Deneme[]): Deneme[] {
  return [...denemeler].sort((a, b) => a.tarih.localeCompare(b.tarih))
}

export type DersIstatistigi = {
  ders: SablonDers
  ortalama: number
  /** Son 3 denemenin ortalaması — yakın dönemdeki gidişat. */
  sonOrtalama: number
  /** sonOrtalama − ortalama: pozitifse yükselişte. */
  fark: number
  enIyi: number
  enKotu: number
  /** Ortalama netin soru sayısına oranı (%) — dersleri kıyaslamayı sağlar. */
  yuzde: number
}

/**
 * Belirli bir şablonun denemeleri için ders bazlı ortalama ve gidişat. "Son 3"
 * dersin ders ders girildiği son üç denemedir.
 */
export function dersIstatistikleri(denemeler: Deneme[], sablon: Sablon): DersIstatistigi[] {
  const sirali = tarihSirala(denemeler)
  if (sirali.length === 0) return []

  const ozetler = sirali.map((d) => denemeOzeti(d, sablon))

  // Dersin toplu girildiği denemeler serisine girmez (sıfır sayılmaz); hiç
  // ders ders verisi olmayan ders listede yer almaz.
  return sablon.dersler.flatMap((ders) => {
    const netler = ozetler.flatMap((o) =>
      o.dersNetleri[ders.id] === undefined ? [] : [o.dersNetleri[ders.id]],
    )
    if (netler.length === 0) return []
    const sonNetler = netler.slice(-Math.min(3, netler.length))
    const ortalama = yuvarla(netler.reduce((a, b) => a + b, 0) / netler.length)
    const sonOrtalama = yuvarla(sonNetler.reduce((a, b) => a + b, 0) / sonNetler.length)

    return [{
      ders,
      ortalama,
      sonOrtalama,
      fark: yuvarla(sonOrtalama - ortalama),
      enIyi: yuvarla(Math.max(...netler)),
      enKotu: yuvarla(Math.min(...netler)),
      yuzde: ders.soruSayisi > 0 ? yuvarla((ortalama / ders.soruSayisi) * 100, 1) : 0,
    }]
  })
}

export type TrendNoktasi = { deneme: Deneme; toplamNet: number }

/** Toplam net serisi — grafik bunu çizer. */
export function trendSerisi(denemeler: Deneme[], sablon: Sablon): TrendNoktasi[] {
  return tarihSirala(denemeler).map((deneme) => ({
    deneme,
    toplamNet: denemeOzeti(deneme, sablon).toplamNet,
  }))
}

/**
 * Denemenin netlerini ÖSYM test bloklarına toplar — puan hesabının girdisi.
 * Birden çok ders aynı bloğa bağlıysa (TYT Sosyal = Tarih + Coğrafya + Felsefe + Din)
 * netleri toplanır. `osymTesti` verilmemiş dersler dışarıda kalır.
 *
 * Toplu girilen grup (`Deneme.toplu`) testlerine `topluTestDagilimi` ile
 * gider: TYT'de olduğu gibi, AYT'de üye derslerin soru sayısına orantılı —
 * yalnız puan tahmini için, ders netine yazılmaz.
 */
export function osymNetleri(deneme: Deneme, sablon: Sablon): Partial<Record<OsymTest, number>> {
  const ozet = denemeOzeti(deneme, sablon)
  const netler: Partial<Record<OsymTest, number>> = {}

  for (const ders of sablon.dersler) {
    if (!ders.osymTesti) continue
    // Toplu grubun dersinin anahtarı yok; onun payı aşağıda gruptan geliyor.
    if (ozet.dersNetleri[ders.id] === undefined) continue
    const dersNeti = ozet.dersNetleri[ders.id]
    netler[ders.osymTesti] = yuvarla((netler[ders.osymTesti] ?? 0) + dersNeti)
  }

  for (const [grup, grupNeti] of Object.entries(ozet.topluNetleri) as [TopluGrup, number][]) {
    for (const [test, pay] of Object.entries(topluTestDagilimi(grupNeti, grup, sablon)) as [
      OsymTest,
      number,
    ][]) {
      netler[test] = yuvarla((netler[test] ?? 0) + pay)
    }
  }

  return netler
}

// ---------------------------------------------------------------------------
// Okul notları / OBP
// Kaynak: MEB Ortaöğretim Kurumları Yönetmeliği MADDE 51, 53, 54, 55 ve 65.
// ---------------------------------------------------------------------------

/** Yönetmelik: puan hesaplarında bölme işlemi virgülden sonra dört basamak yürütülür. */
const MEB_BASAMAK = 4

/** Yıl sonu notunun tavanı: notlar yüz üzerinden. */
export const NOT_EN_COK = 100
/** OBP'nin tavanı: diploma notunun beş katı, yani 500 üzerinden. */
export const OBP_EN_COK = 500

/**
 * Sayı alanına yazılanı süzer; eksi ya da sınırı aşan giriş **kabul edilmiyor**.
 *
 * `null` dönmesi "bu tuşu yok say" demek: 100'lük bir alana 105 yazılınca
 * sayıyı sessizce 100'e çevirmek, kullanıcının yazdığından başka bir şey
 * kaydetmek olurdu — tuş hiç işlenmiyor ve alanda 10 kalıyor. Yapıştırılan
 * "-85" de aynı sebeple 85'e çevrilmiyor.
 *
 * Yarım yazımlar (`82,`) geçiyor: onlar geçersiz değil, henüz bitmemiş.
 */
export function sayiSuz(ham: string, enCok: number): string | null {
  if (/[-−–]/.test(ham)) return null
  const temiz = ham.replace(/[^0-9,.]/g, '').slice(0, 6)
  if (temiz === '' || temiz === ',' || temiz === '.') return temiz
  const sayi = Number(temiz.replace(',', '.'))
  return Number.isFinite(sayi) && sayi <= enCok ? temiz : null
}

/** Ortaöğretim dört yıldır; diploma notu bu dört yılın ortalamasıdır (MADDE 65). */
export const ORTAOGRETIM_YIL_SAYISI = 4

export const ILK_SINIF = 9
export const SON_SINIF = 12
export const SINIFLAR = [9, 10, 11, 12]

/**
 * Mezun.
 *
 * Ayrı bir alan değil, sınıf değerinin devamı: 12'den sonraki basamak. Ayrı
 * bir `mezun` bayrağı tutulsaydı "12. sınıf **ve** mezun" gibi imkânsız bir
 * durum temsil edilebilir olurdu; tek sayı bunu baştan engelliyor ve sınıf
 * soran her yer (kurulum, ayarlar, okul notları) tek listeyi kullanıyor.
 */
export const MEZUN = 13

/** Sınıf seçiminde gösterilen bütün seçenekler. */
export const SINIF_SECENEKLERI = [...SINIFLAR, MEZUN]

export function mezunMu(sinif: number): boolean {
  return sinif >= MEZUN
}

/** Seçenek metni: 9 → "9. sınıf", mezun → "Mezun". */
export function sinifAdi(sinif: number): string {
  return mezunMu(sinif) ? 'Mezun' : `${sinif}. sınıf`
}

/**
 * Verilen tarihin ait olduğu eğitim-öğretim yılı, başladığı takvim yılıyla:
 * 2025-2026 ders yılı → 2025. Yeni ders yılı eylülde başladığı kabul edilir.
 */
export function egitimYili(tarih: Date = new Date()): number {
  return tarih.getMonth() >= 8 ? tarih.getFullYear() : tarih.getFullYear() - 1
}

/**
 * Kayıtlı sınıfı aradan geçen ders yılı kadar ilerletir: 10. sınıf bir sonraki
 * eylülde 11 olur. 12'de durur, geriye gitmez (telefon saati şaşarsa diye).
 *
 * Mezun da olduğu yerde kalıyor: 12'ye çekilseydi mezun bir kullanıcı her
 * eylülde son sınıfa geri düşerdi. Mezuniyet 12'nin **sonrası**, ilerlemenin
 * son durağı; oraya kendiliğinden geçilmiyor çünkü sınavı kazanıp bırakmakla
 * bir yıl daha hazırlanmak arasındaki farkı uygulama bilemez, kullanıcı bilir.
 */
export function ilerlemisSinif(sinif: number, kayitliYil: number, buYil: number): number {
  if (mezunMu(sinif)) return MEZUN
  const gecen = buYil - kayitliYil
  if (gecen <= 0) return sinif
  return Math.min(SON_SINIF, sinif + gecen)
}

/** Cihaz tarihi geriye giderse işlenen okul yılı geri alınmaz. */
export function sinifYiliGuncelle(sinif: number, kayitliYil: number, tarih: Date) {
  const sinifYili = Math.max(kayitliYil, egitimYili(tarih))
  return { buYilSinif: ilerlemisSinif(sinif, kayitliYil, sinifYili), sinifYili }
}

/** "4 yılın üçü" gibi ifadelerde sayının Türkçe belirtme eki: 3 → "üçü". */
export function yilSayisiYaz(sayi: number): string {
  const yaziyla: Record<number, string> = {
    1: 'biri',
    2: 'ikisi',
    3: 'üçü',
    4: 'dördü',
  }
  return yaziyla[sayi] ?? `${sayi} tanesi`
}

export type ObpSonucu = {
  /** Mezuniyet puanı = diploma notu (MADDE 65). */
  diplomaNotu: number
  obp: number
  /** Verisi girilmiş yıl sayısı (en fazla 4). */
  girilenYil: number
  /** Diploma notunun dayandığı yıl sayısı — her zaman 4. */
  toplamYil: number
  /** Sonuç kesin mi: dört yıl da girili. Aksi hâlde eksik veriye dayanan bir tahmin. */
  tamMi: boolean
}

/** Geçici sınıf düzeltmesi kayıtları silmez, yalnızca hesap kapsamını değiştirir. */
export function okunanSiniflarinNotlari(yillar: OkulYili[], sinif: number): OkulYili[] {
  const son = Math.max(ILK_SINIF, Math.min(sinif, SON_SINIF))
  return yillar.filter((yil) => yil.sinif >= ILK_SINIF && yil.sinif <= son)
}

/**
 * OBP tahmini = diploma notu × 5, 250–500 aralığına kırpılır (ÖSYM).
 *
 * Diploma notu **dört yılın** (9, 10, 11, 12) yıl sonu başarı puanlarının aritmetik
 * ortalamasıdır — MEB Ortaöğretim Kurumları Yönetmeliği MADDE 65. Dört yılın hepsi
 * girilmediyse eksik yılların, girilmiş yılların ortalamasıyla aynı olacağı varsayılır;
 * bu durumda `tamMi` false döner ve arayüz sonucun eksik veriye dayandığını yazar.
 *
 * İçinde bulunulan yıl için ayrı bir kip yok: her yıl için tek bir ortalama
 * giriliyor. 1. dönem sonu notu ayrıca işaretleniyordu ve kaldırıldı — girilen
 * sayının hangi dönemden geldiğini sormak, karnedeki tek sayıyı yazan
 * öğrenciye açıklanması gereken ikinci bir kavram getiriyordu.
 */
export function obpTahmini(yillar: OkulYili[]): ObpSonucu | null {
  const gecerli = yillar.filter((y) => Number.isFinite(y.ortalama))
  if (gecerli.length === 0) return null

  const toplam = gecerli.reduce((a, y) => a + y.ortalama, 0)
  // Eksik yıl varsa girilenlerin ortalaması o yıllara da yazılır; dört yıla bölmek
  // matematiksel olarak girilenlerin ortalamasına eşittir.
  const diplomaNotu = yuvarla(toplam / gecerli.length, MEB_BASAMAK)
  const obp = Math.min(500, Math.max(250, yuvarla(diplomaNotu * 5)))

  return {
    diplomaNotu,
    obp,
    girilenYil: Math.min(gecerli.length, ORTAOGRETIM_YIL_SAYISI),
    toplamYil: ORTAOGRETIM_YIL_SAYISI,
    tamMi: gecerli.length >= ORTAOGRETIM_YIL_SAYISI,
  }
}

/**
 * Elle girilen OBP.
 *
 * Mezun kendi puanını ÖSYM'den biliyor; onu dört yılın notundan yeniden
 * hesaplatmak hem gereksiz hem de hatalı: nakil, sınıf tekrarı ya da açık
 * öğretim gibi durumlarda diploma notu okul ortalamalarından ayrışıyor.
 * Girilen sayı olduğu gibi geçerli sayılıyor, diploma notu ondan geri
 * türetiliyor (OBP = diploma notu × 5).
 */
export function obpBildirilen(obp: number): ObpSonucu {
  const kirpilmis = Math.min(500, Math.max(250, obp))
  return {
    diplomaNotu: yuvarla(kirpilmis / 5, MEB_BASAMAK),
    obp: yuvarla(kirpilmis, 2),
    girilenYil: ORTAOGRETIM_YIL_SAYISI,
    toplamYil: ORTAOGRETIM_YIL_SAYISI,
    // Tahmin değil, bildirilen puan.
    tamMi: true,
  }
}

/**
 * Kullanılacak OBP: elle girildiyse o, yoksa yıl notlarından tahmin.
 *
 * Elle giriş yıl notlarını silmiyor, yalnızca öne geçiyor — kullanıcı elle
 * girdiğini temizlediğinde notlarından hesaplanan değere geri dönülüyor.
 */
export function obpSonucu(yillar: OkulYili[], elleGirilen: number | null): ObpSonucu | null {
  if (elleGirilen !== null && Number.isFinite(elleGirilen)) return obpBildirilen(elleGirilen)
  return obpTahmini(yillar)
}

/**
 * Doğrudan OBP girişi kilitli mi?
 *
 * Mezun tek bir yıl sonu notu bile girdiyse OBP o notlardan hesaplanıyor ve
 * elle yazılan sayı bununla çelişirdi (`obpSonucu` elle girileni öne alıyor,
 * yani notlar sessizce yok sayılırdı). Notların hepsi silinince kilit açılıyor.
 *
 * `elleGirilen` doluyken kilitlenmiyor: eski bir kayıtta (kurulumda ikisi de
 * girilmiş) sayı hâlâ geçerli ve kullanıcı onu temizleyebilmeli, kilit onu
 * çıkmaza sokardı.
 */
export function elleObpKilitliMi(yillar: OkulYili[], elleGirilen: number | null): boolean {
  return elleGirilen === null && yillar.some((y) => Number.isFinite(y.ortalama))
}

/**
 * Bir yıl sonu notu girilince elle yazılmış OBP'ye ne olacağı.
 *
 * Kullanıcı notları girmeye başladığında niyeti hesaplamak; eski sayı kalsaydı
 * kilit hiç devreye girmez, OBP de notlardan değil o sayıdan çıkardı. Girilen
 * not geçersizse (boş ya da sayı değil) hiçbir şey değişmiyor.
 */
export function yilNotuSonrasiElleObp(
  elleGirilen: number | null,
  yeniNot: number | null,
): number | null {
  return yeniNot !== null && Number.isFinite(yeniNot) ? null : elleGirilen
}

// ---------------------------------------------------------------------------
// Soru takibi
// ---------------------------------------------------------------------------

export type GunOzeti = {
  toplam: number
  dogru: number
  yanlis: number
  bos: number
  net: number
}

/**
 * Bir günün soru dökümü. Kullanıcı toplam / doğru / yanlış girer; **boş hesaplanır**.
 * Doğru + yanlış toplamı aşarsa boş negatife düşmesin diye sıfırda tutulur.
 */
export function gunOzeti(kayit: GunlukKayit | undefined): GunOzeti {
  const bos: GunOzeti = { toplam: 0, dogru: 0, yanlis: 0, bos: 0, net: 0 }
  if (!kayit) return bos

  for (const satir of kayit.kayitlar) {
    bos.toplam += satir.toplam
    bos.dogru += satir.dogru
    bos.yanlis += satir.yanlis
  }
  bos.bos = Math.max(0, bos.toplam - bos.dogru - bos.yanlis)
  bos.net = net(bos.dogru, bos.yanlis)
  return bos
}

/** Bir günün soruları ders ders, çoktan aza; sorusu olmayan ders yok. */
export function dersToplamlari(kayit: GunlukKayit | undefined): { ders: string; toplam: number }[] {
  const toplamlar = new Map<string, number>()
  for (const { ders, toplam } of kayit?.kayitlar ?? []) {
    toplamlar.set(ders, (toplamlar.get(ders) ?? 0) + toplam)
  }
  return [...toplamlar]
    .map(([ders, toplam]) => ({ ders, toplam }))
    .filter((d) => d.toplam > 0)
    .sort((a, b) => b.toplam - a.toplam)
}

/** Tek bir ders satırının boş sayısı — girişin hemen altında gösterilir. */
export function bosSayisi(satir: { toplam: number; dogru: number; yanlis: number }): number {
  return Math.max(0, satir.toplam - satir.dogru - satir.yanlis)
}

/** Tarihten kayda hızlı erişim için indeks. */
export function kayitHaritasi(kayitlar: GunlukKayit[]): Map<string, GunlukKayit> {
  return new Map(kayitlar.map((k) => [k.tarih, k]))
}

/** Belirli bir günün toplam soru sayısı. */
export function gunlukToplam(kayitlar: GunlukKayit[], tarih: string): number {
  return gunOzeti(kayitlar.find((k) => k.tarih === tarih)).toplam
}

/** Hafta başı ('YYYY-AA-GG', pazartesi) → o hafta çözülen toplam soru. */
export function haftalikToplamlar(kayitlar: GunlukKayit[]): Map<string, number> {
  const haftalar = new Map<string, number>()
  for (const kayit of kayitlar) {
    const anahtar = haftaBasi(kayit.tarih)
    haftalar.set(anahtar, (haftalar.get(anahtar) ?? 0) + gunOzeti(kayit).toplam)
  }
  return haftalar
}

/**
 * Bugünden geriye doğru hedefin tutturulduğu kesintisiz gün sayısı.
 * Bugün henüz tutturulmadıysa seri dünden sayılır — gün ortasında sıfıra düşmesin.
 */
export function hedefSerisi(kayitlar: GunlukKayit[], hedef: number, bugunIso: string): number {
  if (hedef <= 0) return 0
  const harita = kayitHaritasi(kayitlar)
  const gun = new Date(
    Number(bugunIso.slice(0, 4)),
    Number(bugunIso.slice(5, 7)) - 1,
    Number(bugunIso.slice(8, 10)),
  )

  const iso = (t: Date) =>
    `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`

  // Bugün hedefi tutturulmadıysa seriyi kırmadan dünden başla.
  if (gunOzeti(harita.get(iso(gun))).toplam < hedef) gun.setDate(gun.getDate() - 1)

  let seri = 0
  while (gunOzeti(harita.get(iso(gun))).toplam >= hedef) {
    seri++
    gun.setDate(gun.getDate() - 1)
  }
  return seri
}

// ---------------------------------------------------------------------------
// Devamsızlık
// MEB Ortaöğretim Kurumları Yönetmeliği MADDE 36: özürsüz devamsızlık 10 gün,
// özürlü + özürsüz toplam 30 günü geçemez. Özürlüye ayrı sabit sınır yok; onun
// payı toplamdan özürsüz kullanılanın çıkarılmasıyla kalır.
// ---------------------------------------------------------------------------

/**
 * Şimdiye kadarki **en uzun** kesintisiz hedef serisi.
 *
 * `hedefSerisi` bugünden geriye bakıp *güncel* seriyi veriyor; rozet ise
 * "bir kez 30 gün üst üste tutturdun" diyor. Seri kırılınca rozet geri
 * alınmadığı gibi, kırılmadan önceki en iyi hâlin de unutulmaması gerekiyor.
 *
 * Hedef sonradan değişirse geçmiş **yeni** hedefe göre yeniden ölçülür; eski
 * hedefin ne olduğu saklanmıyor. Hedefi yükselten kişinin serisi kısalabilir,
 * ama kazanılmış rozet zaten duruyor.
 */
export function enUzunSeri(kayitlar: GunlukKayit[], hedef: number): number {
  if (hedef <= 0) return 0

  const gunler = kayitlar
    .filter((k) => gunOzeti(k).toplam >= hedef)
    .map((k) => k.tarih)
    .sort()
  if (gunler.length === 0) return 0

  const ertesiGun = (iso: string) => {
    const t = tariheCevir(iso)
    t.setDate(t.getDate() + 1)
    return tariheYaz(t)
  }

  let enIyi = 1
  let mevcut = 1
  for (let i = 1; i < gunler.length; i++) {
    mevcut = ertesiGun(gunler[i - 1]) === gunler[i] ? mevcut + 1 : 1
    if (mevcut > enIyi) enIyi = mevcut
  }
  return enIyi
}

/**
 * Netin üst üste kaç deneme yükseldiği — en uzun yükseliş dizisi.
 *
 * Karşılaştırma **aynı şablon** içinde yapılıyor: TYT neti ile AYT neti
 * kıyaslanamaz, farklı sayıda soru üzerinden hesaplanıyorlar. Şablonu silinmiş
 * denemeler ölçüye girmez.
 *
 * Dizi uzunluğu deneme sayısıdır, artış sayısı değil: iki denemede bir kez
 * yükselmek "iki deneme üst üste yükseldin" demek.
 */
export function enUzunYukselis(denemeler: Deneme[], sablonlar: Sablon[]): number {
  let enIyi = 0

  for (const sablon of sablonlar) {
    const netler = tarihSirala(denemeler.filter((d) => d.sablonId === sablon.id)).map(
      (d) => denemeOzeti(d, sablon).toplamNet,
    )
    if (netler.length === 0) continue

    let mevcut = 1
    if (mevcut > enIyi) enIyi = mevcut
    for (let i = 1; i < netler.length; i++) {
      mevcut = netler[i] > netler[i - 1] ? mevcut + 1 : 1
      if (mevcut > enIyi) enIyi = mevcut
    }
  }

  return enIyi
}

/** Özürsüz devamsızlık sınırı — MEB Ortaöğretim Kurumları Yönetmeliği Madde 36. */
export const OZURSUZ_SINIR = 10
/**
 * Özürlü ve özürsüz birlikte en fazla 30 gün (Madde 36).
 *
 * Özürlünün kendine ait sabit sınırı yok: özürlü çubuğunun sınırı
 * `TOPLAM_SINIR - kullanılan özürsüz gün`, yani her özürsüz gün özürlü hakkını
 * da düşürür.
 */
export const TOPLAM_SINIR = 30

/** Uyarının sarıya döndüğü oran — sınırın %70'i. */
export const DEVAMSIZLIK_UYARI_ORANI = 0.7

export type DevamsizlikOzeti = {
  ozurlu: number
  ozursuz: number
  /** Özürsüz devamsızlıktan kalan gün. */
  ozursuzKalan: number
  /** Özürlü çubuğunun sınırı: `TOPLAM_SINIR` - kullanılan özürsüz gün. */
  ozurluSinir: number
  /** Özürlü devamsızlıktan kalan gün (toplamdan kalanla aynı). */
  ozurluKalan: number
  /** Toplam devamsızlıktan (özürlü + özürsüz) kalan gün. */
  toplamKalan: number
  /** Herhangi bir sınır aşıldı mı. */
  asildi: boolean
  /** Sınıra yaklaşıldı mı (henüz aşılmadı). */
  uyari: boolean
}

/**
 * Bir ders yılına düşen devamsızlık kayıtları.
 *
 * Hak her ders yılında sıfırlanıyor; geçmiş yılların kaydı listede durur ama
 * sayaca girmez. Süzgeç tek yerde: ana sayfa bir süre bütün yılları sayıyordu
 * ve eylülde, geçen yılın devamsızlığı yüzünden yeni yıla "hakkını aştın"
 * uyarısıyla başlanıyordu — devamsızlık ekranı ise doğru sayıyı gösteriyordu.
 */
export function dersYilininKayitlari(
  kayitlar: Devamsizlik[],
  dersYili: number = egitimYili(),
): Devamsizlik[] {
  return kayitlar.filter((k) => egitimYili(tariheCevir(k.tarih)) === dersYili)
}

export function devamsizlikOzeti(kayitlar: Devamsizlik[]): DevamsizlikOzeti {
  let ozurlu = 0
  let ozursuz = 0

  for (const kayit of kayitlar) {
    const gun = kayit.yarimGun ? 0.5 : 1
    if (kayit.tur === 'ozurlu') ozurlu += gun
    else ozursuz += gun
  }

  const toplam = ozurlu + ozursuz
  const ozursuzKalan = yuvarla(OZURSUZ_SINIR - ozursuz, 1)
  const ozurluSinir = yuvarla(TOPLAM_SINIR - ozursuz, 1)
  const ozurluKalan = yuvarla(ozurluSinir - ozurlu, 1)
  const toplamKalan = yuvarla(TOPLAM_SINIR - toplam, 1)
  const asildi = ozursuzKalan < 0 || toplamKalan < 0

  return {
    ozurlu: yuvarla(ozurlu, 1),
    ozursuz: yuvarla(ozursuz, 1),
    ozursuzKalan,
    ozurluSinir,
    ozurluKalan,
    toplamKalan,
    asildi,
    uyari:
      !asildi &&
      (toplam >= TOPLAM_SINIR * DEVAMSIZLIK_UYARI_ORANI ||
        ozursuz >= OZURSUZ_SINIR * DEVAMSIZLIK_UYARI_ORANI),
  }
}
