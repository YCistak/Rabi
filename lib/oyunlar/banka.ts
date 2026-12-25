/**
 * Oyun Bankası — mini oyunlarda karıştırılan soruların biriktiği havuz.
 *
 * Fotoğraflı **Yanlış Soru Bankası**'ndan (`lib/resim-depo.ts`) bilerek ayrı:
 * o, kullanıcının kendi çektiği fotoğraflar; burası oyunların kendi soruları.
 * Metin olarak duruyorlar, o yüzden yeniden oynanabiliyorlar — fotoğrafa
 * bakmakla soruyu tekrar çözmek arasındaki fark bu.
 *
 * Kayıt kendi kendine yeter: soruyu ekrana çizmek ve doğrusunu bilmek için
 * gereken her şey içinde. Havuzdaki sıraya (indekse) bağlanmadı, çünkü havuza
 * yeni soru eklendiğinde bütün banka kayarrdı.
 */

import { tytKimligi, type TytOyun, type TytSoru } from './tyt-soru'
import type { OyunId } from '../types'
import type { KelimeSorusu } from './ingilizce/havuz'
import { ANTLASMA_HAVUZU, antlasmaMaddeKimligi, antlasmaMaddesiniGuncelle } from './antlasma-havuzu'
import { ACI_KURALI_ADI, aciGecmisKimligi, type AciSorusu } from './aci'
import type { IslemTuru } from './islem'
import type { NoktalamaIsareti, NoktalamaSorusu } from './noktalama-havuzu'
import { OLAY_ADI, type SesOlayi } from './ses-havuzu'
import { OGE_ADI, type OgeTuru } from './oge-havuzu'
import type { BolunmeTipi } from './bolunme'
import type { HaritaTipi } from './harita'
import { iklimBul } from './iklim'
import { IKLIM_ADI } from './iklim-havuzu'
import { SEKIL_ADI, type IzohipsSorusu } from './izohips'
import type { SozKonusu, SozTuru } from './soz-havuzu'
import { ucgenCevabi, ucgenKimligi, ucgenOzeti, kenarMetni, type UcgenSorusu } from './ucgen'
import { trigCevabi, trigKimligi, trigMetni, type TrigSorusu } from './trigonometri'
import { BOZUKLUK_ADI, type BozuklukTuru } from './anlatim-havuzu'
import { altSinir, ustSinir, type KokluSorusu } from './koklu'
import type { BiyolojiSorusu } from './biyoloji'
import { BITKI_BESLENME_SORUSU, ESKI_BITKI_BESLENME_METNI } from './siniflandirma-havuzu'
import type { HucreKaydi, OrganelSorusu } from './hucre-havuzu'
import { kayittanSoru } from './hucre'
import type { SiraliOlay } from './sirala-havuzu'
import { dogruSira, yilMetni, type SiralamaSorusu } from './sirala'
import type { TuzakKurali } from './tuzak-havuzu'
import type { TuzakSorusu } from './tuzak'
import { elementBul, type PeriyodikTipi } from './periyodik'
import { SINIF_ADI } from './periyodik-havuzu'
import { denklemDuzYazi, tepkimeBul } from './tepkime'
import { TUR_ADI as TEPKIME_TURU_ADI } from './tepkime-havuzu'

/**
 * Bankanın en fazla tutacağı kayıt.
 *
 * Sınırsız olsaydı aylar sonra yüzlerce kayıt birikir, "sadece bunlardan bir
 * tur" da rastgele bir tura dönerdi. Sınır aşılınca **en eski** kayıt düşer:
 * yeni yapılan hata, aylar önce yapılandan daha çok ilgi hak ediyor.
 */
export const BANKA_SINIRI = 100

import type { DilbilgisiOyunId } from './dilbilgisi-havuzu'

export type BankaSorusu =
  | { oyun: 'kelime'; kelime: KelimeSorusu }
  | {
      oyun: 'yazim'
      tyt?: TytSoru
      dogru: string
      yanlis: string
      kural: string
    }
  /*
    Noktalama kayıtları bir süre `yazim` kimliğiyle duruyordu (ikisi tek
    oyundu) ve `isaretler` alanıyla ayırt ediliyordu. Oyunlar ayrılınca eski
    kayıtlar `eskiNoktalamayiTasi` ile buraya taşınıyor.
  */
  | {
      oyun: 'noktalama'
      tyt?: TytSoru
      /** Cümlenin doğru hâli. */
      dogru: string
      /** Hatalı cümle — sorunun kendisi. */
      yanlis: string
      kural: string
      isaretler: { yanlis: NoktalamaIsareti; dogru: NoktalamaIsareti }
    }
  | { oyun: 'islem'; islemTuru: IslemTuru; metin: string; sonuc: number }
  | { oyun: 'edebiyat'; eser: string; yazar: string }
  | { oyun: 'ses'; kelime: string; olusum: string; olay: SesOlayi }
  | { oyun: 'oge'; once: string; oge: string; sonra: string; ogeTuru: OgeTuru }
  // Cevap saklanmıyor, `sayi % bolen` ile hesaplanıyor: kayıtta duran bir
  // cevap sayıyla çelişebilirdi, türetilen cevap çelişemez.
  | { oyun: 'bolunme'; sayi: number; bolen: number; bolunmeTipi: BolunmeTipi }
  | { oyun: 'soz'; soz: string; anlam: string; sozTuru: SozTuru; konu: SozKonusu }
  // İlin yalnızca adı saklanıyor: sınırı, merkezi ve zorluğu havuzda duruyor ve
  // harita yenilendiğinde kayıtla çelişmemeleri gerekiyor.
  | { oyun: 'harita'; il: string; haritaTipi: HaritaTipi }
  /**
   * Geometri soruları sorunun kendisini olduğu gibi taşıyor.
   *
   * Ötekiler gibi alanlara açılmadılar çünkü ikisi de zaten küçük ve **kendi
   * şekillerini üretebilen** veri: `aciSekli`/`ucgenSekli` bu nesneden çizimi
   * yeniden kuruyor, bankaya koordinat yazmak gerekmiyor.
   */
  /*
    İklimde yalnızca bölgenin adı saklanıyor.

    İklimin kendisi, haritadaki yeri ve açıklaması havuzda duruyor
    (`iklim-havuzu.ts`) ve havuz düzeltildiğinde kayıtla çelişmemeleri
    gerekiyor: kayda yazılmış bir iklim tipi, havuz düzeltildikten sonra da
    yanlış cevabı doğru diye öğretmeye devam ederdi.
  */
  | { oyun: 'iklim'; bolge: string }
  /*
    İzohips haritası bir görsel değil, tohumdan yeniden çizilen bir hesap
    (`izohips.ts`): kayıtta tohum, zorluk ve cevap duruyor, harita bankada
    açılırken birebir aynı çiziliyor.
  */
  | { oyun: 'izohips'; izohips: IzohipsSorusu }
  | { oyun: 'aci'; aci: AciSorusu }
  | { oyun: 'ucgen'; ucgen: UcgenSorusu }
  | { oyun: 'antlasma'; madde: string; antlasma: string }
  | { oyun: 'kavram'; kavram: string; tanim: string }
  | {
      oyun: 'anlatim'
      cumle: string
      duzeltme: string
      bozuklukTuru: BozuklukTuru
    }
  // Cevap saklanmıyor, √sayı'dan hesaplanıyor: kayıtta duran bir aralık
  // sayıyla çelişebilirdi, türetilen aralık çelişemez.
  | { oyun: 'koklu'; sayi: number }
  /**
   * Biyolojinin iki çoktan seçmeli oyunu tek dalda duruyor.
   *
   * Soru şekilleri birebir aynı (soru, doğru, üç çeldirici, açıklama); ayrı
   * dallar yazılsaydı aynı alanlar iki kez sıralanır ve her yeni alan iki
   * yerde birden güncellenmeyi beklerdi. Kimlik yine ayrı: banka turu oyuna
   * göre açıldığı için `oyun` alanı ikisini ayırmaya yetiyor.
   *
   * Soru nesnesi olduğu gibi taşınıyor — şıkları yeniden kurmak için hepsi
   * gerekiyor ve şıklar soruya ait, ortak bir listeden gelmiyor.
   */
  | { oyun: 'ortak' | 'siniflandirma'; biyoloji: BiyolojiSorusu }
  | { oyun: DilbilgisiOyunId; dilbilgisi: BiyolojiSorusu }
  /*
    Kayıt havuz satırının kopyası, ama okunurken havuzdaki güncel hâli
    kullanılıyor (`kayittanSoru`). Tip `HucreKaydi`: ipuçlu kart döneminden
    kalan kayıtlarda `soru` yok, `ipuclari` var; kimlik ikisinde de organel
    adı olduğu için eski kayıtlar yeni oyunda kaldığı yerden soruluyor.
  */
  | { oyun: 'hucre'; hucre: HucreKaydi }
  /**
   * Sıralama sorusu beş olayı birden taşıyor.
   *
   * Soru tek bir bilgi değil, olaylar **arasındaki** ilişki: tek olay
   * saklansaydı bankadan yeniden kurulan soru başka bir soru olurdu. Kartların
   * kayıttaki sırası önemsiz — banka turu onları yeniden karıştırıyor.
   */
  | { oyun: 'sirala'; olaylar: SiraliOlay[] }
  /**
   * Kural kaydında sorunun hangi yüzü sorulduğu yok, kuralın kendisi var.
   *
   * Aynı kuralın doğru ve yanlış hâli aynı bilgi; ayrı kayıt açsalardı öğrenci
   * aynı kuralı iki kez düşürmek zorunda kalırdı. Banka turu yüzü yeniden
   * atıyor.
   */
  | { oyun: 'tuzak'; kural: TuzakKurali }
  /*
    Elementin yalnızca sembolü saklanıyor.

    Adı, tablodaki yeri, ailesi ve zorluğu havuzda duruyor
    (`periyodik-havuzu.ts`); kayda yazılmış bir aile, havuz düzeltildikten
    sonra da yanlış cevabı doğru diye öğretmeye devam ederdi. Tip de kayıtta:
    aynı element hem "tabloda bul" hem "ailesi hangisi" olarak geçebiliyor ve
    ikisi ayrı beceri.
  */
  | { oyun: 'periyodik'; sembol: string; periyodikTipi: PeriyodikTipi }
  | { oyun: 'formul'; formul: string; ad: string }
  /*
    Yalnızca denklem saklanıyor, türü değil.

    Tür ve `ayrica` havuzda duruyor (`tepkime-havuzu.ts`); kayda yazılmış bir
    tür, havuz düzeltildikten sonra da yanlış cevabı doğru diye öğretmeye
    devam ederdi — periyodik tablodaki sembol kaydının gerekçesi.
  */
  | { oyun: 'tepkime'; denklem: string }
  /*
    Sorunun kendisi saklanıyor, Özel Üçgenler'deki gibi: sorular üretiliyor,
    bir havuzda aranacak kayıtları yok. Cevap kayda yazılmıyor, kenarlardan
    her açılışta yeniden hesaplanıyor (`trigCevabi`).
  */
  | { oyun: 'trigonometri'; trig: TrigSorusu }

/**
 * Genel testin o anki turu: o oyunun bankadaki bütün sorularıyla.
 *
 * Bir süre bankadan elle de tur açılabiliyordu ("sadece bunlardan bir tur",
 * hatta `kayit` alanıyla tek soruluk turlar); ikisi de kaldırıldı. Genel test
 * soruları zaten kendi oyunlarının ekranında soruyor
 * (`lib/oyunlar/genel-test.ts`) ve yanında duran ikinci bir tur düğmesi,
 * hangisinin kaydı düşürdüğünü belirsiz bırakıyordu.
 */
export type BankaTuru = {
  oyun: OyunId
  /**
   * Genel testin ilk oyunu mu. Test 3 · 2 · 1 sayımıyla başlıyor; sonraki
   * oyunlar arka arkaya, sayımsız geliyor — her oyunun başında bir sayım,
   * tek bir testi parçalara bölerdi.
   */
  ilk?: boolean
}

export type BankaKaydi = {
  /** Soru içeriğinden türetilen kimlik; aynı soru iki kez eklenmez. */
  id: string
  soru: BankaSorusu
  /** Kaç kez yanlış bilindi. "3 kez" rozeti bunu gösteriyor. */
  kacKez: number
  /** İlk eklenme (ISO tarih) — sınır aşılınca en eskisi düşsün diye. */
  eklenme: string
  /** Son yanlış bilinme tarihi (ISO). */
  sonYanlis: string
}

/** Bir turda verilen cevap; hem doğrular hem yanlışlar bankaya bildirilir. */
export type BankaCevabi = {
  soru: BankaSorusu
  dogruMu: boolean
}

// ---------------------------------------------------------------------------
// Oyunların kendi soru tiplerinden banka sorusuna çevirim
//
// Dönüştürücüler burada, oyun dosyalarında değil: banka üç oyunun da soru
// şeklini bilmek zorunda, ama oyunların bankayı bilmesine gerek yok.
// ---------------------------------------------------------------------------

/** Yeni bağlam sorusunu tüm şıklarıyla sakla; eski kayıtların biçimi değişmez. */
export function tytdenBanka(oyun: TytOyun, tyt: TytSoru): BankaSorusu {
  const icerik = { tyt, dogru: tyt.dogru, yanlis: tyt.metin, kural: tyt.kural }
  if (oyun === 'yazim') return { oyun, ...icerik }
  return { oyun, ...icerik, isaretler: { yanlis: 'virgul', dogru: 'nokta' } }
}

export function yazimdanBanka(soru: {
  dogru: string
  yanlis: string
  kural: string
}): BankaSorusu {
  return { oyun: 'yazim', dogru: soru.dogru, yanlis: soru.yanlis, kural: soru.kural }
}

export function noktalamadanBanka(soru: NoktalamaSorusu): BankaSorusu {
  return {
    oyun: 'noktalama',
    // Cümlenin doğru hâli "doğru cevap", hatalı hâli sorunun kendisi.
    dogru: soru.duzeltme,
    yanlis: soru.cumle,
    kural: soru.kural,
    isaretler: { yanlis: soru.yanlisIsaret, dogru: soru.dogruIsaret },
  }
}

export function islemdenBanka(soru: {
  tur: IslemTuru
  metin: string
  sonuc: number
}): BankaSorusu {
  return { oyun: 'islem', islemTuru: soru.tur, metin: soru.metin, sonuc: soru.sonuc }
}

export function edebiyattanBanka(es: { eser: string; yazar: string }): BankaSorusu {
  return { oyun: 'edebiyat', eser: es.eser, yazar: es.yazar }
}

export function sestenBanka(soru: {
  kelime: string
  olusum: string
  olay: SesOlayi
}): BankaSorusu {
  return { oyun: 'ses', kelime: soru.kelime, olusum: soru.olusum, olay: soru.olay }
}

export function sozdenBanka(soru: {
  soz: string
  anlam: string
  tur: SozTuru
  konu: SozKonusu
}): BankaSorusu {
  return { oyun: 'soz', soz: soru.soz, anlam: soru.anlam, sozTuru: soru.tur, konu: soru.konu }
}

export function ogedenBanka(soru: {
  once: string
  oge: string
  sonra: string
  tur: OgeTuru
}): BankaSorusu {
  return {
    oyun: 'oge',
    once: soru.once,
    oge: soru.oge,
    sonra: soru.sonra,
    ogeTuru: soru.tur,
  }
}

export function bolunmedenBanka(soru: {
  tip: BolunmeTipi
  sayi: number
  bolen: number
}): BankaSorusu {
  return { oyun: 'bolunme', sayi: soru.sayi, bolen: soru.bolen, bolunmeTipi: soru.tip }
}

/** Kayıt yalnızca adı taşıyor; iklimi ve haritadaki yeri havuz veriyor. */
export function iklimdenBanka(soru: { ad: string }): BankaSorusu {
  return { oyun: 'iklim', bolge: soru.ad }
}

export function izohipstenBanka(soru: IzohipsSorusu): BankaSorusu {
  return { oyun: 'izohips', izohips: soru }
}

export function acidanBanka(soru: AciSorusu): BankaSorusu {
  return { oyun: 'aci', aci: soru }
}

export function ucgendenBanka(soru: UcgenSorusu): BankaSorusu {
  return { oyun: 'ucgen', ucgen: soru }
}

export function haritadanBanka(soru: { tip: HaritaTipi; il: { ad: string } }): BankaSorusu {
  return { oyun: 'harita', il: soru.il.ad, haritaTipi: soru.tip }
}

export function antlasmadanBanka(es: { madde: string; antlasma: string }): BankaSorusu {
  return { oyun: 'antlasma', madde: es.madde, antlasma: es.antlasma }
}

export function kavramdanBanka(es: { kavram: string; tanim: string }): BankaSorusu {
  return { oyun: 'kavram', kavram: es.kavram, tanim: es.tanim }
}

export function anlatimdanBanka(soru: {
  cumle: string
  duzeltme: string
  tur: BozuklukTuru
}): BankaSorusu {
  return {
    oyun: 'anlatim',
    cumle: soru.cumle,
    duzeltme: soru.duzeltme,
    bozuklukTuru: soru.tur,
  }
}

export function kokludenBanka(soru: KokluSorusu): BankaSorusu {
  return { oyun: 'koklu', sayi: soru.sayi }
}

/** Oyun kimliği dışarıdan geliyor: aynı soru şeklini iki oyun paylaşıyor. */
export function biyolojidenBanka(
  oyun: 'ortak' | 'siniflandirma',
  soru: BiyolojiSorusu,
): BankaSorusu {
  return { oyun, biyoloji: soru }
}

export function dilbilgisindenBanka(oyun: DilbilgisiOyunId, soru: BiyolojiSorusu): BankaSorusu {
  return { oyun, dilbilgisi: soru }
}

export function hucredenBanka(soru: OrganelSorusu): BankaSorusu {
  return { oyun: 'hucre', hucre: soru }
}

/** Kayıt doğru sırayla yazılıyor: listede okunan şey doğru cevap. */
export function siraladanBanka(soru: SiralamaSorusu): BankaSorusu {
  return { oyun: 'sirala', olaylar: dogruSira(soru) }
}

export function tuzaktanBanka(soru: TuzakSorusu): BankaSorusu {
  return { oyun: 'tuzak', kural: soru.kural }
}

export function periyodiktenBanka(soru: {
  tip: PeriyodikTipi
  element: { sembol: string }
}): BankaSorusu {
  return { oyun: 'periyodik', sembol: soru.element.sembol, periyodikTipi: soru.tip }
}

export function formuldenBanka(es: { formul: string; ad: string }): BankaSorusu {
  return { oyun: 'formul', formul: es.formul, ad: es.ad }
}

export function tepkimedenBanka(soru: { denklem: string }): BankaSorusu {
  return { oyun: 'tepkime', denklem: soru.denklem }
}

export function trigdenBanka(soru: TrigSorusu): BankaSorusu {
  return { oyun: 'trigonometri', trig: soru }
}

/**
 * Kayıt kimliği.
 *
 * Soru metninden üretiliyor, rastgele değil: aynı kelimeyi ikinci kez
 * karıştırdığında yeni kayıt açılmamalı, mevcut kaydın sayacı artmalı.
 */
export function bankaKimligi(soru: BankaSorusu): string {
  switch (soru.oyun) {
    case 'kelime': return `kelime:${soru.kelime.kimlik}`
    case 'yazim':
      return soru.tyt ? tytKimligi(soru.oyun, soru.tyt.id) : `yazim:${soru.dogru}`
    case 'noktalama':
      return soru.tyt ? tytKimligi(soru.oyun, soru.tyt.id) : `noktalama:${soru.dogru}`
    case 'islem':
      return `islem:${soru.metin}`
    case 'edebiyat':
      return `edebiyat:${soru.eser}`
    case 'ses':
      return `ses:${soru.kelime}`
    // Aynı cümle farklı ögesi sorularak iki kez geçebiliyor; kimlik yalnız
    // cümleden üretilseydi ikisi tek kayda düşerdi.
    case 'oge':
      return `oge:${soru.once}[${soru.oge}]${soru.sonra}`
    case 'soz':
      return `soz:${soru.soz}`
    // Aynı sayı hem "bölünür mü" hem "kalan kaç" olarak sorulabiliyor; tip
    // kimliğe girmeseydi ikisi tek kayda düşer, biri diğerini düşürürdü.
    case 'bolunme':
      return `bolunme:${soru.bolunmeTipi}:${soru.sayi}/${soru.bolen}`
    // Şekil sorularında kimlik verilen açılardan/kenarlardan geliyor: aynı
    // kuralın 40°'lik hâli ile 65°'lik hâli ayrı sorular.
    case 'aci':
      return aciGecmisKimligi(soru.aci)
    case 'ucgen':
      return `ucgen:${ucgenKimligi(soru.ucgen)}`
    // Aynı il hem "haritada bul" hem "adını seç" olarak geçebiliyor; ikisi
    // ayrı beceri, ayrı kayıt.
    case 'harita':
      return `harita:${soru.haritaTipi}:${soru.il}`
    case 'iklim':
      return `iklim:${soru.bolge}`
    // Kimlik tohumdan: aynı tohum aynı harita demek, aynı harita da aynı soru.
    case 'izohips':
      return `izohips:${soru.izohips.tohum}`
    // Eşleştirme oyunlarında kimlik sorulan taraftan geliyor: aynı antlaşmanın
    // iki farklı maddesi iki ayrı soru.
    case 'antlasma':
      return antlasmaMaddeKimligi(soru.madde)
    case 'kavram':
      return `kavram:${soru.kavram}`
    case 'anlatim':
      return `anlatim:${soru.cumle}`
    case 'koklu':
      return `koklu:${soru.sayi}`
    // İki biyoloji oyunu tek dalda; kimlik oyun adıyla başlıyor ki aynı soru
    // metni iki oyunda da geçse kayıtlar karışmasın.
    case 'ortak':
      return `${soru.oyun}:${soru.biyoloji.soru}`
    case 'siniflandirma':
      return `${soru.oyun}:${soru.biyoloji.soru === BITKI_BESLENME_SORUSU.soru ? ESKI_BITKI_BESLENME_METNI : soru.biyoloji.soru}`
    case 'cumle-turleri':
    case 'fiiller':
    case 'isim-soylu':
      return `${soru.oyun}:${soru.dilbilgisi.soru}`
    case 'hucre':
      return `hucre:${soru.hucre.organel}`
    // Olay adları sıralanarak birleşiyor: aynı beş olay farklı karışık düzenle
    // gelse de aynı soru sayılmalı.
    case 'sirala':
      return `sirala:${[...soru.olaylar].map((o) => o.olay).sort().join('|')}`
    // Kimlik kuralın doğru hâlinden: iki yüzü tek kayıt.
    case 'tuzak':
      return `tuzak:${soru.kural.dogru}`
    // Aynı element üç ayrı tiple sorulabiliyor; tip kimliğe girmeseydi
    // "tabloda bul"u öğrenen öğrenci ailesini de öğrenmiş sayılırdı.
    case 'periyodik':
      return `periyodik:${soru.periyodikTipi}:${soru.sembol}`
    case 'formul':
      return `formul:${soru.formul}`
    case 'tepkime':
      return `tepkime:${soru.denklem}`
    case 'trigonometri':
      return `trigonometri:${trigKimligi(soru.trig)}`
  }
}

/** Listede görünen soru metni. */
export function bankaSorusuMetni(soru: BankaSorusu): string {
  switch (soru.oyun) {
    case 'kelime': return soru.kelime.kimlik
    case 'yazim':
    case 'noktalama':
      return soru.yanlis
    case 'islem':
      return soru.metin
    case 'edebiyat':
      return soru.eser
    case 'ses':
      return soru.kelime
    case 'oge':
      return `“${soru.oge}” · ${soru.once}${soru.oge}${soru.sonra}`
    case 'soz':
      return soru.soz
    case 'bolunme':
      return soru.bolunmeTipi === 'kalan'
        ? `${soru.sayi} ÷ ${soru.bolen} · kalan?`
        : `${soru.sayi} · ${soru.bolen}’e bölünür mü?`
    case 'aci':
      return `${ACI_KURALI_ADI[soru.aci.kural]} · ${soru.aci.a}°${soru.aci.b === null ? '' : ` · ${soru.aci.b}°`}`
    case 'ucgen':
      return ucgenOzeti(soru.ucgen)
    case 'harita':
      return soru.haritaTipi === 'bul' ? `${soru.il} nerede?` : 'Haritada işaretlenen il'
    case 'iklim':
      return `${soru.bolge} · hangi iklim?`
    // Listede haritanın kendisi yok, ne sorulduğu var: küçültülmüş bir izohips
    // haritası satır içinde okunmuyor.
    case 'izohips':
      return 'Daire içindeki yer şekli'
    case 'antlasma':
      return antlasmaMaddesiniGuncelle(soru.madde)
    case 'kavram':
      return soru.kavram
    case 'anlatim':
      return soru.cumle
    case 'koklu':
      return `√${soru.sayi}`
    case 'ortak':
    case 'siniflandirma':
      return soru.biyoloji.soru
    case 'cumle-turleri':
    case 'fiiller':
    case 'isim-soylu':
      return soru.dilbilgisi.soru
    // Havuzdaki güncel soru; havuzdan düşmüş eski bir kaydın elinde yalnızca
    // ipuçları varsa sonuncusu — cevabı en çok anlatan o.
    case 'hucre': {
      const { ipuclari } = soru.hucre
      return (
        kayittanSoru(soru.hucre)?.soru ??
        (ipuclari && ipuclari.length > 0 ? ipuclari[ipuclari.length - 1] : soru.hucre.organel)
      )
    }
    // Listede olaylar yılsız duruyor: yıl cevabın kendisi.
    case 'sirala':
      return soru.olaylar.map((o) => o.olay).join(' · ')
    // Kartta kuralın **yanlış** hâli yazıyor: bankada hatırlanması gereken şey
    // tuzağın nasıl göründüğü, doğru hâli hemen altında cevap olarak duruyor.
    case 'tuzak':
      return soru.kural.yanlis
    /*
      Havuzdan düşmüş bir sembolün kaydı cevapsız kalıyor; o kayıt zaten
      sorulamıyor (banka turu havuzdan kuruluyor) ve listede sembolün kendisi,
      uydurulmuş bir addan iyidir.
    */
    case 'periyodik': {
      const element = elementBul(soru.sembol)
      const ad = element?.ad ?? soru.sembol
      if (soru.periyodikTipi === 'bul') return `${ad} tabloda nerede?`
      if (soru.periyodikTipi === 'sinif') return `${ad} hangi ailede?`
      return 'Tabloda işaretlenen element'
    }
    // Formül düz yazı duruyor: alt indis bir çizim ayrıntısı ve listede tek
    // satırlık metin isteniyor (`formul.ts`).
    case 'formul':
      return soru.formul
    case 'tepkime':
      return denklemDuzYazi(soru.denklem)
    case 'trigonometri':
      return trigMetni(soru.trig)
  }
}

/** Listede görünen doğru cevap. */
export function bankaCevabiMetni(soru: BankaSorusu): string {
  switch (soru.oyun) {
    case 'kelime': return soru.kelime.anlam
    case 'yazim':
    case 'noktalama':
      return soru.dogru
    case 'islem':
      return String(soru.sonuc)
    case 'edebiyat':
      return soru.yazar
    case 'ses':
      return OLAY_ADI[soru.olay]
    case 'oge':
      return OGE_ADI[soru.ogeTuru]
    case 'soz':
      return soru.anlam
    case 'bolunme':
      return soru.bolunmeTipi === 'kalan'
        ? String(soru.sayi % soru.bolen)
        : soru.sayi % soru.bolen === 0
          ? 'Evet'
          : 'Hayır'
    case 'aci':
      return `${soru.aci.cevap}°`
    case 'ucgen':
      return kenarMetni(ucgenCevabi(soru.ucgen))
    case 'harita':
      return soru.il
    /*
      İklimin adı havuzdan okunuyor.

      Havuzdan düşmüş bir bölgenin kaydı cevapsız kalıyor; o kayıt zaten
      sorulamıyor (banka turu havuzdan kuruluyor) ve listede boş bir satır,
      yanlış bir cevaptan iyidir.
    */
    case 'iklim': {
      const bolge = iklimBul(soru.bolge)
      return bolge ? IKLIM_ADI[bolge.iklim] : '—'
    }
    case 'izohips':
      return SEKIL_ADI[soru.izohips.sekil]
    // Kayıttaki ad eski olabilir (aynı adlı antlaşmalara taraf eklendi);
    // gösterilen ad güncel havuzdan, madde metniyle bulunuyor. Havuzdan
    // kalkmış madde kayıttaki adla gösterilir.
    case 'antlasma':
      return ANTLASMA_HAVUZU.find((e) => e.madde === antlasmaMaddesiniGuncelle(soru.madde))?.antlasma ?? soru.antlasma
    case 'kavram':
      return soru.tanim
    case 'anlatim':
      return BOZUKLUK_ADI[soru.bozuklukTuru]
    case 'koklu':
      return `${altSinir(soru)} – ${ustSinir(soru)}`
    case 'ortak':
    case 'siniflandirma':
      return soru.biyoloji.dogru
    case 'cumle-turleri':
    case 'fiiller':
    case 'isim-soylu':
      return soru.dilbilgisi.dogru
    case 'hucre':
      return soru.hucre.organel
    case 'sirala':
      return soru.olaylar.map((o) => yilMetni(o.yil)).join(' → ')
    case 'tuzak':
      return soru.kural.dogru
    case 'periyodik': {
      const element = elementBul(soru.sembol)
      if (!element) return '—'
      return soru.periyodikTipi === 'sinif' ? SINIF_ADI[element.sinif] : element.ad
    }
    case 'formul':
      return soru.ad
    // Havuzdan düşmüş denklemin kaydı cevapsız kalıyor; periyodik ile aynı.
    case 'tepkime': {
      const tepkime = tepkimeBul(soru.denklem)
      return tepkime ? TEPKIME_TURU_ADI[tepkime.tur] : '—'
    }
    case 'trigonometri':
      return trigCevabi(soru.trig)
  }
}

/**
 * Biten turun cevaplarını bankaya işler: **yalnızca yanlışları**.
 *
 * Doğru cevap bankaya hiç dokunmuyor. Eskiden bir kayıt turlarda üst üste üç
 * kez doğru bilinince kendiliğinden düşüyordu; o sayaç kaldırıldı. Sebep
 * ölçtüğü şey: sayaç turun kendi havuzunda dağılıyordu — soru turda bir daha
 * hiç gelmeyebiliyor, geldiğinde de şıkları ezberden tanınabiliyordu. Bankadan
 * kazanılan çıkışın tek yolu artık genel test (`genel-test.ts`): bankadaki
 * oyunlar karışık sırayla arka arkaya oynanır, doğru bilinen kayıt düşer.
 *
 * Saf: girdiyi değiştirmiyor, yeni dizi döndürüyor.
 */
export function bankayiGuncelle(
  banka: readonly BankaKaydi[],
  cevaplar: readonly BankaCevabi[],
  bugunIso: string,
): BankaKaydi[] {
  const harita = new Map(banka.map((k) => [k.id, { ...k }]))

  for (const cevap of cevaplar) {
    if (cevap.dogruMu) continue

    const id = bankaKimligi(cevap.soru)
    const mevcut = harita.get(id)

    if (mevcut) {
      harita.set(id, {
        ...mevcut,
        // Soru güncelleniyor: havuzdaki kural metni sonradan düzeltilmiş olabilir.
        soru: cevap.soru,
        kacKez: mevcut.kacKez + 1,
        sonYanlis: bugunIso,
      })
    } else {
      harita.set(id, {
        id,
        soru: cevap.soru,
        kacKez: 1,
        eklenme: bugunIso,
        sonYanlis: bugunIso,
      })
    }
  }

  const hepsi = [...harita.values()]
  if (hepsi.length <= BANKA_SINIRI) return hepsi

  // Sınır aşıldı: en eski eklenenler düşer.
  return [...hepsi].sort((a, b) => a.eklenme.localeCompare(b.eklenme)).slice(-BANKA_SINIRI)
}

/** Eski bir noktalama kaydı mı: `yazim` kimliğinde ama işaretleri var. */
function eskiNoktalamaMi(soru: BankaSorusu): boolean {
  return soru.oyun === 'yazim' && 'isaretler' in soru && soru.isaretler != null
}

/**
 * Yazım Ustası'ndan ayrılmadan önce yazılmış noktalama kayıtlarını
 * `noktalama` oyununa taşır.
 *
 * O kayıtlar `yazim` kimliğiyle duruyordu; taşınmasalar Yazım Ustası'nın banka
 * turu onları artık sormuyor, Noktalama'nınki de hiç görmüyor — bankada durup
 * hiçbir turda çıkmayan kayıtlar olurlardı. Kimlik de yeniden üretiliyor;
 * aynı cümle taşındıktan sonra yeniden yanlış bilinirse ikinci bir kayıt
 * açılmasın. Taşınacak bir şey yoksa aynı dizi dönüyor (çağıran bunu "yazmaya
 * gerek yok" diye okuyabilsin).
 */
export function eskiNoktalamayiTasi(banka: BankaKaydi[]): BankaKaydi[] {
  const iptal = (soru: BankaSorusu) =>
    (soru.oyun === 'noktalama' || eskiNoktalamaMi(soru)) &&
    'kural' in soru && soru.kural === 'noktali-virgul-cumle'
  if (!banka.some((k) => eskiNoktalamaMi(k.soru) || iptal(k.soru))) return banka

  const harita = new Map<string, BankaKaydi>()
  for (const kayit of banka) {
    if (iptal(kayit.soru)) continue
    let yeni = kayit
    if (eskiNoktalamaMi(kayit.soru)) {
      const eski = kayit.soru as Extract<BankaSorusu, { oyun: 'yazim' }> & {
        isaretler: { yanlis: NoktalamaIsareti; dogru: NoktalamaIsareti }
      }
      const soru: BankaSorusu = {
        oyun: 'noktalama',
        dogru: eski.dogru,
        yanlis: eski.yanlis,
        kural: eski.kural,
        isaretler: eski.isaretler,
      }
      yeni = { ...kayit, id: bankaKimligi(soru), soru }
    }
    // Aynı kimliğe iki kayıt düşerse sayaçları birleşiyor, ilki yerinde kalıyor.
    const mevcut = harita.get(yeni.id)
    harita.set(
      yeni.id,
      mevcut
        ? {
            ...mevcut,
            kacKez: mevcut.kacKez + yeni.kacKez,
            sonYanlis: mevcut.sonYanlis > yeni.sonYanlis ? mevcut.sonYanlis : yeni.sonYanlis,
          }
        : yeni,
    )
  }
  return [...harita.values()]
}

/** Kayıtta tüm soru saklandığı için düzeltilen metin eski yedeklerde de yenilenir. */
export function bankadakiSorulariGuncelle(banka: BankaKaydi[]): BankaKaydi[] {
  const tasinan = eskiNoktalamayiTasi(banka)
  const eskiBitkiSorusuMu = (kayit: BankaKaydi) =>
    kayit.soru.oyun === 'siniflandirma' && kayit.soru.biyoloji?.soru === ESKI_BITKI_BESLENME_METNI
  const eskiAntlasmaSorusuMu = (kayit: BankaKaydi) =>
    kayit.soru.oyun === 'antlasma' && antlasmaMaddesiniGuncelle(kayit.soru.madde) !== kayit.soru.madde
  if (!tasinan.some((kayit) => eskiBitkiSorusuMu(kayit) || eskiAntlasmaSorusuMu(kayit))) return tasinan
  // Kimlik, tarihler ve yanlış sayısı aynen kalır; yalnız hatalı soru içeriği yenilenir.
  return tasinan.map((kayit) => {
    if (eskiBitkiSorusuMu(kayit))
      return { ...kayit, soru: biyolojidenBanka('siniflandirma', BITKI_BESLENME_SORUSU) }
    if (kayit.soru.oyun === 'antlasma' && eskiAntlasmaSorusuMu(kayit))
      return { ...kayit, soru: { ...kayit.soru, madde: antlasmaMaddesiniGuncelle(kayit.soru.madde) } }
    return kayit
  })
}

/**
 * Genel testin sonucunu işler: doğru bilinenler düşer.
 *
 * Yanlış bilinenlere **hiç dokunulmuyor** — ne sayaçları artıyor ne tarihleri
 * yenileniyor. Soru zaten bankada duruyor; testte bir kez daha karıştırmak onu
 * ikinci bir hata yapmıyor, yalnızca hâlâ öğrenilmediğini gösteriyor.
 * `bankayiGuncelle` bu yüzden kullanılmıyor: o, oyun turundan gelen **yeni**
 * hatayı sayıyor.
 */
export function testiIsle(
  banka: readonly BankaKaydi[],
  dogruIdler: readonly string[],
): BankaKaydi[] {
  const dusenler = new Set(dogruIdler)
  return banka.filter((k) => !dusenler.has(k.id))
}

/**
 * Bütün oyunların kimlikleri — **tek kaynak**.
 *
 * Bu liste dört ayrı yerde elle yazılıydı (banka dağılımı, en kalabalık oyun,
 * banka ekranının süzgeci, oyun geçmişi doğrulaması) ve dördüncü oyun
 * eklendiğinde hiçbiri güncellenmedi: yeni oyunun soruları bankaya giriyor ama
 * tur açılamıyor, süzgeçte görünmüyor, tur geçmişi sessizce siliniyordu.
 *
 * Kaynak bir `Record<OyunId, …>` olduğu için TypeScript eksik kalanı derleme
 * anında yakalıyor — yeni bir oyun kimliği eklenince burası hata verene kadar
 * proje derlenmiyor.
 */
const BOS_DAGILIM: Record<OyunId, number> = {
  yazim: 0,
  noktalama: 0,
  'cumle-turleri': 0,
  fiiller: 0,
  'isim-soylu': 0,
  ses: 0,
  oge: 0,
  soz: 0,
  islem: 0,
  bolunme: 0,
  edebiyat: 0,
  harita: 0,
  iklim: 0,
  izohips: 0,
  aci: 0,
  ucgen: 0,
  antlasma: 0,
  kavram: 0,
  anlatim: 0,
  koklu: 0,
  ortak: 0,
  siniflandirma: 0,
  hucre: 0,
  sirala: 0,
  tuzak: 0,
  periyodik: 0,
  formul: 0,
  tepkime: 0,
  trigonometri: 0,
  kelime: 0,
}

export const OYUN_KIMLIKLERI = Object.keys(BOS_DAGILIM) as OyunId[]

export function bankaDagilimi(banka: readonly BankaKaydi[]): Record<OyunId, number> {
  const dagilim = { ...BOS_DAGILIM }
  for (const kayit of banka) dagilim[kayit.soru.oyun]++
  return dagilim
}

/** Belirli bir oyunun kayıtları, en son yanlış bilinen en üstte. */
/** Son soru kaldırılınca görünmeyen bir filtrede takılı kalma. */
export function etkinBankaSuzgeci(
  secilen: OyunId | 'tumu',
  dagilim: Partial<Record<OyunId, number>>,
): OyunId | 'tumu' {
  return secilen === 'tumu' || (dagilim[secilen] ?? 0) > 0 ? secilen : 'tumu'
}

export function bankaSuz(banka: readonly BankaKaydi[], oyun: OyunId | 'tumu'): BankaKaydi[] {
  const secilen = oyun === 'tumu' ? [...banka] : banka.filter((k) => k.soru.oyun === oyun)
  return secilen.sort((a, b) => b.sonYanlis.localeCompare(a.sonYanlis) || b.kacKez - a.kacKez)
}

