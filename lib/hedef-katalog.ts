/**
 * Hedef kataloğu — üniversite + bölüm seçiminden başarı sırası ve taban puan.
 *
 * Kullanıcı eskiden hedef ekranında dört kutuyu da elle dolduruyordu: bölüm
 * adı, üniversite adı, taban puan, başarı sırası. Son iki sayıyı bilen kimse
 * yoktu; hedef ya boş kalıyordu ya da rastgele bir sayıyla kaydediliyordu ve
 * "hedefine ne kadar kaldı" cümlesi ölçtüğü şeyi kaybediyordu. Artık kullanıcı
 * yalnızca **arayıp seçiyor**, sayıları katalog dolduruyor.
 *
 * ## Sıra artık tahmin değil
 *
 * Eskiden sıra, üniversitenin 1–5 arası "kademesi" ile bölümün iki ucu
 * arasında geometrik iç değerle **tahmin ediliyordu**; model tek boyutluydu ve
 * bir üniversitenin her bölümde aynı yerde olduğunu varsayıyordu. Artık
 * `veri/katalog.ts` her programın kılavuzdaki **gerçek** başarı sırasını
 * taşıyor.
 *
 * ## Puan hâlâ hesaplanıyor
 *
 * Kılavuzda taban puan da yazıyor ama kataloğa girmiyor; puan `siralamadanPuan`
 * ile o yılın yerleştirme dağılımından geri hesaplanıyor. Sebep değişmedi:
 * sıra yıldan yıla neredeyse yerinde duruyor, puan sınavın zorluğuyla oynuyor.
 * Yeni yılın dağılımı geldiğinde puan kendiliğinden güncelleniyor; kataloğa
 * yazılmış olsaydı bir yıl eskimiş sayıyı göstermeye devam ederdi.
 *
 * Saf ve React'ten bağımsız.
 */

import { SON_VERI_YILI } from './puan'
import type { PuanTuru } from './types'
import { siralamadanPuan } from './siralama'
import {
  UNIVERSITELER,
  sadelestir,
  tumProgramlar,
  universiteninBolumleri,
  type Bolum,
  type Universite,
} from './veri/katalog'

export { sadelestir, VERI_YILI as KATALOG_VERI_YILI } from './veri/katalog'
export type { Bolum, Universite }

export type Tahmin = {
  /** Programın kılavuzdaki başarı sırası. */
  siralama: number
  /** O sıranın son veri yılındaki yerleştirme puanı karşılığı. */
  tabanPuan: number
}

/** Aramada en fazla kaç sonuç gösteriliyor — liste uzayınca seçilmez oluyor. */
export const EN_COK_SONUC = 40

/**
 * Üniversite + bölüm → başarı sırası ve taban puan.
 *
 * Sıra katalogdan olduğu gibi geliyor; yuvarlanmıyor. Eskiden sıra bir
 * tahmindi ve "47.213" gibi kesin görünen bir sayı hak etmediği güveni
 * veriyordu, o yüzden kabalaştırılıyordu. Artık sayı ÖSYM'nin kendi yayımladığı
 * değer — yuvarlamak onu daha dürüst değil, yalnızca daha yanlış yapardı.
 * Arayüzdeki belirsizlik bandı `siralama.ts`'teki `bantYaz`ın işi.
 */
export function tahminEt(_universite: Universite, bolum: Bolum): Tahmin {
  const { puan } = siralamadanPuan(bolum.basariSirasi, bolum.puanTuru, SON_VERI_YILI)
  return { siralama: bolum.basariSirasi, tabanPuan: Math.round(puan * 10) / 10 }
}

/**
 * Üniversitenin açtığı bölümler.
 *
 * Eskiden burada iki süzgeç vardı (fakülte grubu var mı, bölüm bu kademede
 * açılıyor mu) çünkü liste bütün bölümlerin çarpımından türetiliyordu. Katalog
 * artık gerçek programları taşıyor: bir üniversitede listelenen her bölüm o
 * üniversitede gerçekten açık.
 *
 * `alan` verilirse liste öğrencinin **girebileceği** programlara iniyor: sözel
 * öğrenciye Bilgisayar Mühendisliği göstermek, giremeyeceği bir bölümü hedef
 * olarak kaydettirmek demek ve "hedefine ne kadar kaldı" cümlesi orada ölçtüğü
 * şeyi kaybediyor. Süzgeç isteğe bağlı çünkü alan seçmemiş kullanıcı da var
 * (`Ayarlar.puanTuru` `null` olabiliyor) ve alan dışını görmek isteyen de --
 * ekranlar süzgeci kapatan bir anahtar sunuyor.
 *
 * `bolumBul` bu süzgeci **kullanmıyor**: kayıtlı bir hedef alan dışındaysa
 * (alan sonradan değiştiyse ya da eski sürümde seçildiyse) bulunamaz olur ve
 * ekran onu silinmiş gibi gösterirdi.
 */
export function bolumleriGetir(universite: Universite, alan: PuanTuru | null = null): Bolum[] {
  const hepsi = universiteninBolumleri(universite)
  return alan === null ? hepsi : hepsi.filter((b) => b.puanTuru === alan)
}

/**
 * Arama: sadeleştirilmiş metinde geçen kayıtlar, baştan eşleşenler önde.
 *
 * "ege" yazan kullanıcı Ege Üniversitesi'ni ilk sırada görmeli; "Gebze"nin
 * içinde de "ge" geçtiği için sıralama olmadan liste anlamsızlaşıyor.
 * Sözcük başı eşleşmesi ortada geçenden önce geliyor: "teknik" araması
 * "İstanbul Teknik"i "Teknik"siz bir addan önce getirsin.
 */
function sirala<T>(kayitlar: readonly T[], sorgu: string, metni: (k: T) => string): T[] {
  const aranan = sadelestir(sorgu.trim())
  if (aranan === '') return [...kayitlar]

  const puanla = (metin: string): number => {
    const yer = metin.indexOf(aranan)
    if (yer < 0) return -1
    if (yer === 0) return 2
    return metin[yer - 1] === ' ' || metin[yer - 1] === '-' ? 1 : 0
  }

  return kayitlar
    .map((kayit) => ({ kayit, agirlik: puanla(sadelestir(metni(kayit))) }))
    .filter((k) => k.agirlik >= 0)
    .sort((a, b) => b.agirlik - a.agirlik)
    .map((k) => k.kayit)
}

/**
 * Üniversite araması — ad ve şehir birlikte taranıyor ("ankara" şehri de bulur).
 *
 * KKTC üniversiteleri şehirleriyle (Lefkoşa, Girne…) duruyor ama arayan
 * öğrenci "kıbrıs" yazıyor; o yüzden aranan metne ülke adı da ekleniyor.
 *
 * Boş sorgu **boş liste** veriyor: harf yazılmadan alfabetik ilk 40
 * üniversiteyi dökmek, aradığı üniversiteyi yazacak kullanıcıya bir duvar
 * gösteriyordu (kullanıcı kaldırttı). Bölüm araması bu kurala uymuyor — bir
 * üniversitenin bölümleri zaten sınırlı ve göz gezdirerek seçiliyor.
 */
export function universiteAra(sorgu: string, alan: PuanTuru | null = null): Universite[] {
  if (sadelestir(sorgu.trim()) === '') return []
  /*
    Alan verilmişse o alanda hiç programı olmayan üniversite listeye girmiyor.
    Bölüm listesi alana göre süzülürken üniversite listesi süzülmüyordu: Dil
    öğrencisi çoğu üniversiteyi seçip "alanına uyan bölüm bulamadım"
    çıkmazına düşüyordu. Süzgecin kapısı bölümünkiyle aynı anahtar.
  */
  const adaylar =
    alan === null ? UNIVERSITELER : UNIVERSITELER.filter((u) => bolumleriGetir(u, alan).length > 0)
  return sirala(adaylar, sorgu, (u) =>
    u.tur === 'kktc' ? `${u.ad} ${u.sehir} KKTC Kıbrıs` : `${u.ad} ${u.sehir}`,
  ).slice(0, EN_COK_SONUC)
}

/** Bölüm araması — yalnızca o üniversitenin açtıkları, istenirse alana göre süzülü. */
export function bolumAra(
  universite: Universite,
  sorgu: string,
  alan: PuanTuru | null = null,
): Bolum[] {
  return sirala(bolumleriGetir(universite, alan), sorgu, (b) => b.ad)
}

/** Bir üniversitedeki bir program; Hedefim'in seçim listesinin satırı. */
export type Program = { universite: Universite; bolum: Bolum }

/**
 * Bölüm adının parantezsiz hâli: "Bilgisayar Mühendisliği (İngilizce)" →
 * "Bilgisayar Mühendisliği". Seçim listesi türleri bir arada gösteriyor; ad
 * birebir eşleşseydi bölümü arayan öğrenci onu yalnız İngilizce açan ODTÜ ve
 * Boğaziçi'ni hiç göremezdi.
 */
export function bolumKoku(ad: string): string {
  return ad.replace(/\s*\(.*$/, '').trim()
}

/** Adın parantezdeki ekleri: "X (İngilizce) (Burslu)" → "İngilizce, Burslu". */
export function bolumEki(ad: string): string {
  return [...ad.matchAll(/\(([^)]*)\)/g)].map((e) => e[1]).join(', ')
}

/**
 * Bütün katalogda bölüm araması; her kök ad bir kez, çok yerde açılan önde.
 * Boş sorgu boş liste, gerekçesi `universiteAra`daki gibi.
 */
export function bolumKokuAra(sorgu: string, alan: PuanTuru | null = null): string[] {
  if (sadelestir(sorgu.trim()) === '') return []
  const sayilar = new Map<string, number>()
  for (const { bolum } of tumProgramlar()) {
    if (alan !== null && bolum.puanTuru !== alan) continue
    const kok = bolumKoku(bolum.ad)
    sayilar.set(kok, (sayilar.get(kok) ?? 0) + 1)
  }
  const adlar = [...sayilar].sort((a, b) => b[1] - a[1]).map(([ad]) => ad)
  return sirala(adlar, sorgu, (ad) => ad).slice(0, EN_COK_SONUC)
}

const sirayaGore = (a: Program, b: Program) => a.bolum.basariSirasi - b.bolum.basariSirasi

/** Bu bölümü (bütün türleriyle) açan programlar, başarı sırası iyi olan önde. */
export function bolumuAcanlar(kok: string, alan: PuanTuru | null = null): Program[] {
  const aranan = sadelestir(kok)
  return tumProgramlar()
    .filter(
      ({ bolum }) =>
        (alan === null || bolum.puanTuru === alan) && sadelestir(bolumKoku(bolum.ad)) === aranan,
    )
    .sort(sirayaGore)
}

/** Üniversitenin programları aynı satır biçiminde, başarı sırası iyi olan önde. */
export function universiteProgramlari(
  universite: Universite,
  alan: PuanTuru | null = null,
): Program[] {
  return bolumleriGetir(universite, alan)
    .map((bolum) => ({ universite, bolum }))
    .sort(sirayaGore)
}

export interface ProgramKumesi {
  id: string
  programlar: Program[]
}

/**
 * Listede her üniversite bir satır: "(Burslu)", "(%50 İndirimli)" türleri aynı adla
 * alt alta dizilince satırlar birbirinden ayırt edilemiyordu. Üniversitenin kendi
 * listesinde (`'universite'`) aynı iş bölümün kök adıyla yapılır. Sıra korunur.
 */
export function programlariTopla(
  programlar: readonly Program[],
  tur: 'bolum' | 'universite',
): ProgramKumesi[] {
  const kumeler = new Map<string, Program[]>()
  for (const p of programlar) {
    const id = tur === 'bolum' ? p.universite.id : bolumKoku(p.bolum.ad)
    const kume = kumeler.get(id)
    if (kume) kume.push(p)
    else kumeler.set(id, [p])
  }
  return [...kumeler].map(([id, liste]) => ({ id, programlar: liste }))
}

/**
 * Program listesini üniversite, şehir ya da bölüm adıyla süzer; sıra korunur
 * (öğrenci listeye başarı sırasına göre göz gezdiriyor).
 */
export function programAra(programlar: readonly Program[], sorgu: string): Program[] {
  const aranan = sadelestir(sorgu.trim())
  if (aranan === '') return [...programlar]
  return programlar.filter(({ universite: u, bolum }) =>
    sadelestir(`${u.ad} ${u.sehir} ${u.tur === 'kktc' ? 'KKTC Kıbrıs' : ''} ${bolum.ad}`).includes(
      aranan,
    ),
  )
}

/**
 * Kayıtlı hedefin üniversitesini katalogda bulur.
 *
 * `Hedef` üniversiteyi kimlikle değil **adla** tutuyor: alan eskiden serbest
 * metindi ve elle yazılmış hedefler kayıtta duruyor. Ada bakan bir arama,
 * kataloğa girmeyen o kayıtları da olduğu gibi çalıştırıyor.
 */
export function universiteBul(ad: string): Universite | null {
  const aranan = sadelestir(ad.trim())
  if (aranan === '') return null
  return UNIVERSITELER.find((u) => sadelestir(u.ad) === aranan) ?? null
}

/**
 * Kayıtlı hedefin bölümünü katalogda bulur; bulamazsa `null`.
 *
 * Üniversite parametresi şart: bölüm artık evrensel bir kayıt değil, o
 * üniversitedeki bir program ve başarı sırası üniversiteden üniversiteye
 * değişiyor. Üniversitesiz bir arama, "Tıp"ın sırasını rastgele bir
 * üniversiteden okurdu.
 */
export function bolumBul(universite: Universite | null, ad: string): Bolum | null {
  if (universite === null) return null
  const aranan = sadelestir(ad.trim())
  if (aranan === '') return null
  return bolumleriGetir(universite).find((b) => sadelestir(b.ad) === aranan) ?? null
}

/** Üniversite türünün ekranda görünen adı. */
export function turAdi(universite: Universite): string {
  if (universite.tur === 'kktc') return 'KKTC'
  return universite.tur === 'vakif' ? 'Vakıf' : 'Devlet'
}

/**
 * Üniversitenin kısa adı — "Orta Doğu Teknik Üniversitesi" → "ODTÜ".
 *
 * Ana sayfadaki hedef panelinde bölüm ile üniversite tek satırda duruyor ve
 * tasarımda üniversite kısa yazılı. Katalogdaki tam adlar o satıra sığmıyor:
 * "Bilgisayar Mühendisliği · Orta Doğu Teknik Üniversitesi" en geniş telefonda
 * bile kırpılıyor ve kırpılan yer tam da üniversitenin adı oluyordu.
 *
 * Kural, öğrencilerin kendi kullandığı kısaltmayı üretiyor: "Üniversitesi" eki
 * atılıyor, geriye **birden çok** kelime kalıyorsa baş harfleri alınıp sonuna
 * "Ü" ekleniyor (ODTÜ, İTÜ, YTÜ, DEÜ, KTÜ, DAÜ). Tek kelime kalıyorsa o kelime
 * zaten kısa ve tanınan ad — "Boğaziçi Üniversitesi" için "BÜ" demek adı
 * tanınmaz hâle getirirdi, o yüzden "Boğaziçi" kalıyor.
 *
 * Yalnızca **gösterim** için: kayıttaki ad tam hâliyle duruyor, çünkü katalog
 * eşleşmesi (`universiteBul`) tam ada bakıyor.
 */
export function universiteKisaAdi(ad: string): string {
  const govde = ad.replace(/\s*Üniversitesi\s*$/i, '').trim()
  if (govde === '') return ad.trim()

  const kelimeler = govde.split(/\s+/)
  if (kelimeler.length < 2) return govde

  // `toLocaleUpperCase('tr')` şart: "istanbul" → "İSTANBUL", "i" değil "İ".
  return kelimeler.map((k) => k[0].toLocaleUpperCase('tr')).join('') + 'Ü'
}

/*
  Elle kontrol adımının sınırları.

  Katalogdan seçilen hedefin sırası ve puanı kaydetmeden önce kullanıcıya
  gösteriliyor ve düzeltilebiliyor: ETL bir satırı yanlış okumuş olabilir,
  puan da zaten sıradan geri hesaplanan bir tahmin. Ama elle yazılan sayı
  "hedefine ne kadar kaldı" cümlesini doğrudan besliyor; sıfır ya da yanlışlıkla
  bir hane fazla yazılmış bir sayı o cümleyi saçmalatırdı. Sınırlar bu yüzden
  kaba: yalnızca imkânsız olanı eliyor.

  - Puan: YKS yerleştirme puanı 100–560 aralığında (ÖSYM puan ölçeği).
  - Sıra: bir puan türünde sıralanan aday sayısı üç milyonu aşmıyor.
*/
export const EN_DUSUK_TABAN_PUAN = 100
export const EN_YUKSEK_TABAN_PUAN = 560
export const EN_BUYUK_BASARI_SIRASI = 3_000_000

/**
 * Kutudaki metni sayıya çevirir; boş ya da sayı olmayan metin `null`.
 *
 * Ondalık ayraç virgül de olabiliyor ("452,3"): arayüz puanı virgülle
 * yazıyor, `Number` virgüllü metni NaN yapardı.
 */
export function sayiOku(metin: string): number | null {
  const temiz = metin.replace(',', '.').trim()
  if (temiz === '') return null
  const sayi = Number(temiz)
  return Number.isFinite(sayi) ? sayi : null
}

/** Taban puan kaydedilebilir mi — boş, sıfır ya da ölçek dışı değil. */
export function tabanPuanGecerli(puan: number | null): puan is number {
  return puan !== null && puan >= EN_DUSUK_TABAN_PUAN && puan <= EN_YUKSEK_TABAN_PUAN
}

/** Başarı sırası kaydedilebilir mi — pozitif tam sayı, aday sayısını aşmıyor. */
export function basariSirasiGecerli(sira: number | null): sira is number {
  return sira !== null && Number.isInteger(sira) && sira >= 1 && sira <= EN_BUYUK_BASARI_SIRASI
}

/** Kontrol kutularındaki iki metin de kaydedilebilir mi. */
export function hedefSayilariGecerli(tabanPuan: string, basariSirasi: string): boolean {
  return tabanPuanGecerli(sayiOku(tabanPuan)) && basariSirasiGecerli(sayiOku(basariSirasi))
}

/** Kutudaki puan metni: ondalık ayraç virgül, arayüzün geri kalanıyla aynı. */
export function puanMetni(puan: number): string {
  return puan.toString().replace('.', ',')
}
