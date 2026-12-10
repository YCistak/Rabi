/**
 * Rabi sesli sohbetinin durum birikimi ve kurallı cevap mantığı.
 *
 * Kullanıcının art arda girdiği sesli/yazılı mesajlar birikimde toplanır,
 * Rabi yalnızca anladığı bilgileri özetleyen ve uydurma yapmayan kurallı
 * yanıtlar döner (yapay zekâ veya dış ağ bağımlılığı yoktur).
 */

import type { Sablon } from './types'
import { sayilariRakamaCevir, type SesliCozum, type SesliDeneme, type SesliKip, type SesliSoru, type TopluGrup } from './sesli-giris'
import { SESLI_AD_TABLOSU, type SesliAd } from './sesli-adlar'
import { sadelestir } from './metin'
import { dersinGrubu } from './toplu-grup'

export type SohbetBirikimi = { sorular: SesliSoru[]; deneme: SesliDeneme | null }

export const BOS_BIRIKIM: SohbetBirikimi = {
  sorular: [],
  deneme: null,
}

/** Rabi'nin pencere açılınca ilk sorusu. */
export const ACILIS_SORUSU = 'Bugün ne çözdün?'

/** Denemeler sohbeti, tür seçilmeden sonuç anlatımına başlamaz. */
export const DENEME_ACILIS_SORUSU = 'Hangi denemeye girdin?'

/** Seviye tespit seçildiğinde sınıfı sorar. */
export const SEVIYE_SINIF_SORUSU = 'Kaçıncı sınıf seviye tespiti?'

/** 11 veya 12. sınıf seviye tespitinde alan seçilmemişse alanı sorar. */
export const SEVIYE_ALAN_SORUSU = 'Hangi alan?'

/** Seçilen deneme türünü kısa ve değişmeyen bir cümleyle onaylar. */
export function denemeTuruSecildi(sablonAdi: string): string {
  return `${sablonAdi}, tamam. Ders ders doğru ve yanlışlarını anlat.`
}

const KAPANIS_SORULARI = [
  'Başka?',
  'Başka ne çözdün?',
  'Eklemek istediğin başka bir şey var mı?',
] as const

const DENEME_KAPANIS_SORULARI = [
  'Başka ders var mı?',
  'Kalan dersleri de söyler misin?',
  "Bitince Denemeye geç'e basabilirsin.",
] as const

/**
 * Sayı söylenmiş ama çözücü onu bilerek kayıt dışı bırakmış (kıyas, ortalama, puan,
 * yüzdelik, geçmiş): mesaj anlaşıldı, yalnız kayda girecek bir şey yok. "Anlayamadım"
 * yerine sayının neden yazılmadığı söylenip asıl sonuç sorulur.
 */
const KAYIT_DISI_SAYI_CEVABI = 'Bu sayıyı kayda geçirmiyorum; bugün çözdüğün soruları yazıyorum. Hangi dersten kaç soru çözdün?'
const DENEME_KAYIT_DISI_SAYI_CEVABI =
  'Bu sayıyı kayda geçirmiyorum; denemeyi ders ders doğru ve yanlışla yazıyorum. Hangi derste kaç doğru, kaç yanlış yaptın?'

const ANLASILMAYAN_ORNEK_CEVAP =
  'Bunu anlayamadım. Mesela “80 matematik” ya da “TYT Türkçe 33 doğru 4 yanlış” diyebilirsin.'

export type SohbetNiyeti =
  | 'selam'
  | 'orada'
  | 'hal'
  | 'tesekkur'
  | 'veda'
  | 'cozmedim'
  | 'moral'
  | 'yardim'
  | 'onay'
  | 'bitti'
  | 'plan'

const SOHBET_CEVAPLARI: Record<SohbetNiyeti, readonly string[]> = {
  selam: [
    'Merhaba!',
    'Selam!',
    'Merhaba, anlat bakalım.',
    'Selam, hoş geldin.',
    'Merhaba, dinliyorum.',
  ],
  orada: [
    'Buradayım!',
    'Buradayım, dinliyorum.',
    'Evet, buradayım.',
    'Buradayım, seni dinliyorum.',
  ],
  hal: [
    'İyiyim, teşekkür ederim. Sen nasılsın?',
    'İyiyim, sağ ol. Senin günün nasıl geçiyor?',
    'İyiyim. Bugün ne yaptın?',
    'Hazırım, sen nasılsın?',
    'Gayet iyiyim. Sende durumlar nasıl?',
  ],
  tesekkur: [
    'Rica ederim!',
    'Ne demek, her zaman.',
    'Rica ederim, kolay gelsin.',
    'İşe yaradıysa ne mutlu.',
    'Bir şey değil, her zaman.',
  ],
  veda: [
    'Görüşürüz, kolay gelsin.',
    'İyi dinlenmeler.',
    'Görüşürüz, yarın devam ederiz.',
    'Hoşça kal, iyi çalışmalar.',
    'Kendine iyi bak, görüşürüz.',
  ],
  cozmedim: [
    'Olsun, her gün aynı geçmez. Yarın küçük bir hedefle başlayalım mı?',
    'Bugün dinlenmek de gerekliydi. Yarın 10 soruyla başlayabilirsin.',
    'Bir gün boş geçmesi her şeyi bozmaz. Yarın yeniden başlarız.',
    'Kendine yüklenme. Küçük bir başlangıç yeter.',
    'Canın sağ olsun. Yarın kaldığımız yerden devam ederiz.',
  ],
  moral: [
    'Mola vermek de çalışmanın parçası. Kısa bir Pomodoro denemek ister misin?',
    'Zorlanman normal. Beş dakika ara verip küçük bir soruyla dönebilirsin.',
    'Bugünü kusursuz yapmak zorunda değilsin. Biraz nefes al.',
    'Yalnız değilsin. En kolay dersten kısa bir turla başlayalım mı?',
    'Bazen yorulmak çok doğal. Biraz dinlenip öyle devam edebilirsin.',
  ],
  // Yardım isteyen öğrenci ne söyleyeceğini bilmiyor: her cevapta örnek cümle olur.
  yardim: [
    'Çözdüğün soruları ders ders söyle; mesela “matematikten 40 soru çözdüm, 5’i yanlış”.',
    'Mesela “fizik 20 soru 15 doğru 5 yanlış” de, ben not alırım.',
    'Ders adı ve soru sayısı yeter; mesela “Türkçe 30, kimya 20”.',
  ],
  onay: [
    'Tamam! Hangi dersten kaç soru çözdün?',
    'Tamam. Ders ders kaç soru çözdüğünü söyler misin?',
    'Peki! Hangi dersten kaç soru?',
  ],
  bitti: [
    'Tamam. Bitince özetteki ‘Kaydet’e basabilirsin.',
    'Peki. Özeti kontrol edip ‘Kaydet’e basabilirsin.',
  ],
  plan: [
    'Kolay gelsin! Çözünce buraya anlatırsın.',
    'Kolay gelsin, bitince bana anlat.',
  ],
}

/** Deneme kipinde aynı niyetin denemeye uygun söylenişi; olmayanlar genel cevabı kullanır. */
const DENEME_SOHBET_CEVAPLARI: Partial<Record<SohbetNiyeti, readonly string[]>> = {
  yardim: [
    'Ders ders doğru ve yanlışlarını söyle; mesela “Türkçe 30 doğru 5 yanlış, matematik 25 doğru 8 yanlış”.',
    'Mesela “fen 12 doğru 4 yanlış” ya da “Türkçe 32 4” diyebilirsin.',
  ],
  onay: [
    'Tamam! Hangi derste kaç doğru, kaç yanlış?',
    'Peki. Ders ders doğru ve yanlışlarını söyler misin?',
  ],
  bitti: [
    "Tamam. Bitince Denemeye geç'e basabilirsin.",
    "Peki. Özeti kontrol edip Denemeye geç'e basabilirsin.",
  ],
  plan: [
    'Kolay gelsin! Bitince sonuçlarını burada anlatırsın.',
    'Kolay gelsin, sonuçlar çıkınca bana anlat.',
  ],
}

/** Kötü geçen deneme moral bozukluğunun en sık sebebi; Pomodoro önermek yerine denemeye değinilir. */
const DENEME_MORAL_CEVAPLARI = [
  'Bir deneme seni tanımlamaz. Yanlışlarına bakınca bir sonraki daha iyi geçer.',
  'Kötü geçen deneme de çok şey öğretir. Biraz dinlen, sonra yanlışlarına bakarız.',
  'Moralini bozma, her deneme bir prova. Asıl gün henüz gelmedi.',
] as const

/** Sorulan şeyi yapmadığını söylüyor ama gün boş değil (konu çalışmış vb.). */
const KONU_CALISTIM_CEVAPLARI = [
  'Konu çalışmak da çalışmak! Soru çözünce buraya anlatırsın.',
  'Güzel, konu da önemli. Soru çözdüğünde bana anlat.',
] as const

/** Yalnız deneme yapılmadıysa sorun yok; günlük soru veya sonraki deneme için kapı açık kalır. */
const DENEME_YOK_CEVAPLARI = [
  'Tamam, sorun değil. Denemeye girince sonuçlarını burada anlatırsın.',
  'Olsun. Girdiğin gün sonuçlarını bana anlatırsın.',
] as const

/**
 * Karşılaştırma için sadeleştirir: küçük harf, Türkçe harfler ASCII, emoji ve
 * noktalama boşluk. Konuşma tanıma da klavye de aynı sözcüğü iki yazımla
 * verebildiği için (`çözmedim`/`cozmedim`) kurallar tek yazıma bakar.
 */
function sohbetSade(metin: string): string {
  return sadelestir(metin)
    .replace(/[’‘`]/g, "'")
    .replace(/[^a-z0-9' ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Harf ya da rakam yoksa mesaj yalnız emoji/işarettir. */
function yalnizIsaretMi(metin: string): boolean {
  return metin.trim().length > 0 && !/[\p{L}\p{N}]/u.test(metin)
}

const OLUMSUZ_CALISMA =
  /\b(?:coz|calis|bak|gir|yap|oku|ugras|otur)(?:[ea]m[ea]d[iu]m|m[ea]d[iu]m|m[ea]d[iu]k|[ea]m[ea]d[iu]k)\b/
const GELECEK_ZAMAN =
  /\b(?:coz|calis|bak|gir|yap|oku|bitir|ugras|otur)(?:[ea]c[ea]g[iu]m|[ea]c[ea]m|[iu]c[ea]m|[ea]c[ea]z|[iu]c[ea]z|[ea]c[ea]g[iu]z)\b/
// Varsayım ("yarın 50 fizik çözsem yeter mi") da henüz yapılmamış işi anlatır: plandır.
const VARSAYIM = /\b(?:coz|calis|bak|gir|yap|oku|bitir|ugras|otur)s[ea](?:m|k)\b/
// "Bugün soru yok, konu çalıştım": soru çözülmediğini söyler; tek başına "soru yok"
// ise "Başka?" sorusuna kapanış olabileceğinden zaman/hiç sözü aranır.
const SORU_YOK = /\b(?:bugun|hic)(?: de)? (?:soru|test) yok\b/

/** Gündelik sohbeti, veriyi çözmeye çalışmadan kısa niyetlere ayırır. */
export function sohbetNiyeti(metin: string): SohbetNiyeti | null {
  if (yalnizIsaretMi(metin)) {
    // Emoji tek başına gönderilebilir; anlamı açık olanlar karşılık bulur.
    if (/🙏/u.test(metin)) return 'tesekkur'
    if (/[😢😭😔😩😞😫😣😖🥲😓☹🙁💔]/u.test(metin)) return 'moral'
    if (/^[\s?¿.…!]*\?[\s?¿.…!]*$/u.test(metin)) return 'yardim'
    return 'onay'
  }
  const sade = sohbetSade(metin)
  if (/(?:hic soru cozmedim|bir sey yapmadim|bos gecti)/.test(sade) || SORU_YOK.test(sade) || OLUMSUZ_CALISMA.test(sade)) return 'cozmedim'
  if (
    /(?:yoruldum|sikildim|canim sikkin|yapamiyorum|motivasyonum yok|stresliyim|moral\w* (?:cok |hic )?bozu|moralim sifir|kotu gecti|berbat|rezalet|felaket|uzgunum|uzuldum|bunaldim|daraldim|mahvoldum|tukendim|beceremiyorum|kafam karisik)/.test(sade)
  ) return 'moral'
  if (
    /(?:ne yapabilirsin|nasil kullan|yardim|\bne (?:yaz(?!ik)\w*|soyle\w*|diy\w*|deyi\w*|demem\w*|demeli\w*|dicem)|\bnasil (?:yap(?:iyoruz|iyorum|ilir|iliyor|acagim|icam|alim)|calisiyor|yaz\w*|soyle\w*|anlat\w*)|^anlamadim\b|ornek ver)/.test(sade)
  ) return 'yardim'
  if (/(?:sag ?ol|tesekkur|eyvallah)/.test(sade)) return 'tesekkur'
  if (/(?:gorusuruz|iyi geceler|bay bay|hosca kal)/.test(sade)) return 'veda'
  if (/(?:orada misin|burada misin)/.test(sade)) return 'orada'
  if (/(?:nasilsin|ne haber|iyi misin)/.test(sade)) return 'hal'
  if (/(?:merhaba|selam|naber|\bhey\b|gunaydin|iyi aksamlar|\babi\b|\bkanka\b|\bhocam\b)/.test(sade)) return 'selam'
  // Kısa kapanış kalıpları ("tamam bu kadar", "hayır başka yok", "yok o kadar", "şimdilik bu kadar").
  if (
    /^(?:(?:tamam|peki|evet|yok|hayir|simdilik|bugunluk|su an|yani|ee+)\s+){0,2}(?:bu kadar(?:di)?|o kadar(?:di)?|bitti|baska(?:\s+(?:bir\s+sey|ders|soru))?\s+yok|(?:yok|hayir)\s+baska(?:\s+(?:bir\s+sey|ders|soru))?|hepsi\s+bu(?:\s+kadar)?|yok(?:\s+yok)?|hayir)$/.test(
      sade,
    )
  ) {
    return 'bitti'
  }
  if (/^(?:evet|tamam|tamamdir|ok|okey|olur|peki|anladim|aynen|he|hi hi|tabi|tabii)$/.test(sade)) return 'onay'
  if (GELECEK_ZAMAN.test(sade) || VARSAYIM.test(sade)) return 'plan'
  return null
}

/** Gelecek zamanlı söz (ör. "yarın denemeye gireceğim") sonuç değil, plandır. */
function gelecekZamanMi(metin: string): boolean {
  return GELECEK_ZAMAN.test(sohbetSade(metin))
}

/** Yalnız sohbet edilen (veri taşımayan) cümlede kalan niyetler; veri özetinin başına gelmez. */
const YALNIZ_VERISIZ_NIYETLER: ReadonlySet<SohbetNiyeti> = new Set(['cozmedim', 'moral', 'yardim', 'onay', 'bitti', 'plan'])

function niyetCevabi(niyet: SohbetNiyeti, mesajSirasi: number, metin?: string, kip?: SesliKip): string {
  const baslangic = metin?.trim().toLocaleLowerCase('tr-TR') ?? ''
  if (niyet === 'selam' && /^(?:merhaba)(?:\s|$)/.test(baslangic)) return 'Merhaba!'
  if (niyet === 'selam' && /^(?:selam)(?:\s|$)/.test(baslangic)) return 'Selam!'
  const sade = sohbetSade(metin ?? '')
  const denemeSozu = /\bdeneme/.test(sade)
  let cevaplar: readonly string[] = (kip === 'deneme' ? DENEME_SOHBET_CEVAPLARI[niyet] : undefined) ?? SOHBET_CEVAPLARI[niyet]
  if (niyet === 'moral' && (kip === 'deneme' || denemeSozu)) cevaplar = DENEME_MORAL_CEVAPLARI
  if (niyet === 'cozmedim') {
    // "Test çözmedim konu çalıştım" boş gün değildir; teselli değil takdir ister.
    if (/\bkonu\w* (?:calis|cal|tekrar|ozet)\w*|\bkonu anlatim/.test(sade)) cevaplar = KONU_CALISTIM_CEVAPLARI
    else if (denemeSozu) cevaplar = DENEME_YOK_CEVAPLARI
    else {
      const ders = metindekiIlkDers(sade)
      if (ders) {
        const ad = ders.soruDersi ?? ders.ad
        return `Tamam, ${ad} başka güne kaldı. Çözdüğün başka ders var mı?`
      }
    }
  }
  if (niyet === 'plan' && kip !== 'deneme' && denemeSozu) {
    cevaplar = ["Kolay gelsin! Bitince sonuçlarını Denemeler'deki ‘Rabi'ye anlat’tan girersin."]
  }
  return cevaplar[Math.floor(Math.abs(mesajSirasi)) % cevaplar.length]!
}

/** Anlaşılmayan parçayı en çok 40 karakter olacak şekilde tırnak içinde biçimlendirir. */
function anlasilmayanMetni(parca: string): string {
  const kirpilmis = parca.trim()
  const gorunen = kirpilmis.length > 40 ? `${kirpilmis.slice(0, 40)}…` : kirpilmis
  return `“${gorunen}” kısmını anlayamadım.`
}

/** Şablon adını bulur; 'deneme' içermiyorsa sonuna 'denemesi' ekler. Bulunamazsa kimliği kullanır. */
function sablonBasligiBul(sablonlar: readonly Sablon[], sablonId: string): string {
  const sablon = sablonlar.find((s) => s.id === sablonId)
  const hamAd = sablon?.ad ?? sablonId
  const kucuk = hamAd.toLocaleLowerCase('tr-TR')
  if (kucuk.includes('deneme')) {
    return hamAd
  }
  return `${hamAd} denemesi`
}

/** Net sayısını Türkçe ondalık virgülle biçimlendirir (ör. 85.5 -> "85,5"). */
function netMetni(net: number): string {
  return String(net).replace('.', ',')
}

/** Çözülen soru listesini tek veya çok ders kurallarına göre metne döker. */
function soruOzetiUret(sorular: readonly SesliSoru[]): string {
  if (sorular.length === 0) return ''

  if (sorular.length === 1) {
    const s = sorular[0]!
    if (s.dogru > 0 || s.yanlis > 0) {
      return `${s.ders} ${s.toplam} soru, ${s.dogru} doğru ${s.yanlis} yanlış. Not aldım.`
    }
    return `${s.ders} ${s.toplam} soru, not aldım.`
  }

  const ilkDersler = sorular.slice(0, 4)
  const dersMetinleri = ilkDersler.map((s) => `${s.ders} ${s.toplam}`).join(', ')
  const kalanDersSayisi = sorular.length - ilkDersler.length

  if (kalanDersSayisi > 0) {
    return `${dersMetinleri} soru ve ${kalanDersSayisi} ders daha. Not aldım.`
  }

  return `${dersMetinleri} soru. Not aldım.`
}

/** Deneme çözümünü ders doğru/yanlışları veya toplam nete göre özetler. */
function denemeOzetiUret(deneme: SesliDeneme, sablonlar: readonly Sablon[], kip?: SesliKip): string {
  const baslik = sablonBasligiBul(sablonlar, deneme.sablonId)

  if (deneme.dersler.length === 0 && (deneme.toplu?.length ?? 0) === 0) {
    if (deneme.toplamNet !== null) {
      return kip === 'deneme'
        ? `Toplam ${netMetni(deneme.toplamNet)} net.`
        : `${baslik}, toplam ${netMetni(deneme.toplamNet)} net.`
    }
    return ''
  }

  const sablon = sablonlar.find((s) => s.id === deneme.sablonId)
  const parcalar = deneme.dersler.map((d) => {
    const sablonDersi = sablon?.dersler.find((sd) => sd.id === d.dersId)
    const dersAdi = sablonDersi?.ad ?? d.dersId
    return `${dersAdi} ${d.dogru} doğru ${d.yanlis} yanlış`
  })

  const grupAdi: Record<TopluGrup, string> = { sosyal: 'Sosyal', fen: 'Fen' }
  for (const sonuc of deneme.toplu ?? []) {
    parcalar.push(`${grupAdi[sonuc.grup]} ${sonuc.dogru} doğru ${sonuc.yanlis} yanlış (toplu)`)
  }
  const toplamEk = deneme.toplamNet !== null ? `, toplam ${netMetni(deneme.toplamNet)} net` : ''
  const ozet = `${parcalar.join(', ')}${toplamEk}.`
  return kip === 'deneme' ? ozet : `${baslik}: ${ozet}`
}

function yanlisYerYonu(yanlisYer: SesliCozum['yanlisYer']): string {
  if (yanlisYer === 'deneme') return "Denemeleri buradan giremezsin, Denemeler'deki ‘Rabi'ye anlat’tan girebilirsin."
  if (yanlisYer === 'soru') return "Günlük çözdüğün soruları Soru Takibi'ndeki ‘Rabi'ye anlat’tan ekleyebilirsin."
  return ''
}

/** Yeni çözümü birikime ekler (saf fonksiyon, girdileri değiştirmez). */
export function birikimeEkle(birikim: SohbetBirikimi, cozum: SesliCozum): SohbetBirikimi {
  const yeniSorular: SesliSoru[] = birikim.sorular.map((s) => ({ ...s }))

  for (const soru of cozum.sorular) {
    const indeks = yeniSorular.findIndex((s) => s.ders === soru.ders)
    if (indeks !== -1) {
      const eski = yeniSorular[indeks]!
      yeniSorular[indeks] = {
        ders: eski.ders,
        toplam: eski.toplam + soru.toplam,
        dogru: eski.dogru + soru.dogru,
        yanlis: eski.yanlis + soru.yanlis,
      }
    } else {
      yeniSorular.push({ ...soru })
    }
  }

  let yeniDeneme: SesliDeneme | null = null

  if (cozum.deneme === null) {
    yeniDeneme = birikim.deneme
      ? {
          sablonId: birikim.deneme.sablonId,
          dersler: birikim.deneme.dersler.map((d) => ({ ...d })),
          toplu: (birikim.deneme.toplu ?? []).map((sonuc) => ({ ...sonuc })),
          toplamNet: birikim.deneme.toplamNet,
        }
      : null
  } else if (birikim.deneme === null) {
    yeniDeneme = {
      sablonId: cozum.deneme.sablonId,
      dersler: cozum.deneme.dersler.map((d) => ({ ...d })),
      toplu: (cozum.deneme.toplu ?? []).map((sonuc) => ({ ...sonuc })),
      toplamNet: cozum.deneme.toplamNet,
    }
  } else if (birikim.deneme.sablonId === cozum.deneme.sablonId) {
    const yeniDersler = birikim.deneme.dersler.map((d) => ({ ...d }))
    const yeniToplu = (birikim.deneme.toplu ?? []).map((sonuc) => ({ ...sonuc }))
    for (const d of cozum.deneme.dersler) {
      const dIndeks = yeniDersler.findIndex((x) => x.dersId === d.dersId)
      if (dIndeks !== -1) {
        yeniDersler[dIndeks] = { ...d }
      } else {
        yeniDersler.push({ ...d })
      }
    }
    for (const sonuc of cozum.deneme.toplu ?? []) {
      const indeks = yeniToplu.findIndex((eski) => eski.grup === sonuc.grup)
      if (indeks === -1) yeniToplu.push({ ...sonuc })
      else yeniToplu[indeks] = { ...sonuc }
    }
    yeniDeneme = {
      sablonId: birikim.deneme.sablonId,
      dersler: yeniDersler,
      toplu: yeniToplu,
      toplamNet: cozum.deneme.toplamNet !== null ? cozum.deneme.toplamNet : birikim.deneme.toplamNet,
    }
  } else {
    // Farklı şablon geldiğinde yeni şablon eskisinin yerine geçer
    yeniDeneme = {
      sablonId: cozum.deneme.sablonId,
      dersler: cozum.deneme.dersler.map((d) => ({ ...d })),
      toplu: (cozum.deneme.toplu ?? []).map((sonuc) => ({ ...sonuc })),
      toplamNet: cozum.deneme.toplamNet,
    }
  }

  return {
    sorular: yeniSorular,
    deneme: yeniDeneme,
  }
}

/** Bu mesaja Rabi'nin cevabı: 1–2 kısa balon döner. */
export function rabiCevabi(
  cozum: SesliCozum,
  secenek: { sablonlar: Sablon[]; mesajSirasi: number; hedefeKalan?: number | null; metin?: string; kip?: SesliKip },
): string[] {
  const soruOzeti = soruOzetiUret(cozum.sorular)
  const denemeOzeti = cozum.deneme ? denemeOzetiUret(cozum.deneme, secenek.sablonlar, secenek.kip) : ''
  const anlasilanVar = soruOzeti.length > 0 || denemeOzeti.length > 0
  const niyet = secenek.metin ? sohbetNiyeti(secenek.metin) : null
  // "Yarın denemeye gireceğim" bir plandır: sonuç anlatılmadığı için yanlış yere yönlendirme gereksiz.
  const plan = !anlasilanVar && niyet !== 'plan' && secenek.metin !== undefined && gelecekZamanMi(secenek.metin)
  const yonlendirme = plan || niyet === 'plan' ? '' : yanlisYerYonu(cozum.yanlisYer)
  const denemedeYokUyarisi = cozum.denemedeYok?.length ? `${cozum.denemedeYok.join(', ')} bu denemede yok.` : ''
  const fazlaSoruUyarisi = cozum.fazlaSoru?.length ? `${cozum.fazlaSoru.map((ders) => `${ders.ad} en fazla ${ders.soruSayisi} soru`).join(', ')}.` : ''

  if (!anlasilanVar) {
    if (denemedeYokUyarisi || fazlaSoruUyarisi) return [[denemedeYokUyarisi, fazlaSoruUyarisi].filter(Boolean).join(' ')]
    const niyetMetni = niyet ? niyetCevabi(niyet, secenek.mesajSirasi, secenek.metin, secenek.kip) : ''
    const planMetni = plan && !YALNIZ_VERISIZ_NIYETLER.has(niyet!) ? niyetCevabi('plan', secenek.mesajSirasi, secenek.metin, secenek.kip) : ''
    const eksik = secenek.metin ? eksikBilgiSorusu(secenek.metin, secenek.kip, secenek.sablonlar, cozum.deneme?.sablonId) : null
    const turOnayi =
      !eksik && secenek.kip === 'deneme' && secenek.metin && cozum.anlasilmayan.length === 0 && !yonlendirme
        ? denemeTurOnayi(secenek.metin, secenek.sablonlar, cozum.deneme?.sablonId)
        : null
    if (niyet || yonlendirme) {
      if (niyet && !YALNIZ_VERISIZ_NIYETLER.has(niyet) && !yonlendirme && (eksik || turOnayi)) {
        return [[niyetMetni, planMetni, eksik ?? turOnayi].filter(Boolean).join(' ')]
      }
      return [[niyetMetni, planMetni, yonlendirme].filter(Boolean).join(' ')]
    }
    if (eksik) return [eksik]
    if (turOnayi) return [turOnayi]
    if (cozum.anlasilmayan.length > 0) {
      const anlasilmayan = cozum.anlasilmayan[0]!
      if (/(?:sosyal|fen)\w*\s+\d+(?:[.,]\d+)?\s+net/i.test(secenek.metin ?? '')) {
        const grup = /sosyal/i.test(secenek.metin ?? '') ? 'Sosyal' : 'Fen'
        return [`${grup} için doğru ve yanlış sayısını söyler misin?`]
      }
      if (/(?:sosyal|fen)/i.test(anlasilmayan) && /(?:20|30|40|50|60|70|80|90)/.test(anlasilmayan) && /(?:deneme|tyt|ayt|ydt)/i.test(secenek.metin ?? '')) {
        const grup = /sosyal/i.test(anlasilmayan) ? 'Sosyal' : 'Fen'
        return [`${grup} için doğru ve yanlış toplamı soru sayısını aşıyor.`]
      }
      if (/(?:sosyal|fen)/i.test(anlasilmayan)) {
        return [/(?:sosyal)/i.test(anlasilmayan) ? 'Sosyal derslerden hangisi olduğunu söyler misin?' : 'Fen derslerinden hangisi olduğunu söyler misin?']
      }
      return [anlasilmayanMetni(anlasilmayan)]
    }
    if (secenek.metin && takipSozcukleri(secenek.metin).some((sozcuk) => /\d/.test(sozcuk))) {
      return [secenek.kip === 'deneme' ? DENEME_KAYIT_DISI_SAYI_CEVABI : KAYIT_DISI_SAYI_CEVABI]
    }
    return [ANLASILMAYAN_ORNEK_CEVAP]
  }

  const karsilama = niyet && !YALNIZ_VERISIZ_NIYETLER.has(niyet) ? niyetCevabi(niyet, secenek.mesajSirasi, secenek.metin, secenek.kip) : ''
  let ilkBalon = [karsilama, soruOzeti, denemeOzeti].filter(Boolean).join(' ')
  if (denemedeYokUyarisi) ilkBalon += ` ${denemedeYokUyarisi}`
  if (fazlaSoruUyarisi) ilkBalon += ` ${fazlaSoruUyarisi}`

  const buMesajdakiToplamSoru = cozum.sorular.reduce((toplam, s) => toplam + s.toplam, 0)
  if (
    typeof secenek.hedefeKalan === 'number' &&
    secenek.hedefeKalan > 0 &&
    buMesajdakiToplamSoru >= secenek.hedefeKalan
  ) {
    ilkBalon += ' Bugünkü hedefin tamam!'
  }

  let eksikDersSorusu: string | null = null
  if (cozum.anlasilmayan.length > 0) {
    const anlasilmayan = cozum.anlasilmayan[0]!
    const sablon = cozum.deneme?.sablonId ? secenek.sablonlar.find((s) => s.id === cozum.deneme!.sablonId) : undefined
    const eksikAd =
      cozum.anlasilmayan.length === 1 && !/\b(?:sil|kaldir|iptal|cikar|vazgec)\b/.test(sohbetSade(secenek.metin ?? ''))
        ? yalnizDers(takipSozcukleri(anlasilmayan))
        : null
    const eksikDersKimlik = eksikAd ? baglamDersi(eksikAd, secenek.kip, sablon) : null

    if (/(?:sosyal|fen)\w*\s+\d+(?:[.,]\d+)?\s+net/i.test(secenek.metin ?? '')) {
      const grup = /sosyal/i.test(secenek.metin ?? '') ? 'Sosyal' : 'Fen'
      ilkBalon += ` ${grup} için doğru ve yanlış sayısını söyler misin?`
    } else if (/(?:sosyal|fen)/i.test(anlasilmayan) && /(?:20|30|40|50|60|70|80|90)/.test(anlasilmayan)) {
      const grup = /sosyal/i.test(anlasilmayan) ? 'Sosyal' : 'Fen'
      ilkBalon += ` ${grup} için bu doğru ve yanlış sayısı soru sayısını aşıyor.`
    } else if (eksikAd && eksikDersKimlik) {
      const ad = gorunenAd(eksikAd, secenek.kip, sablon)
      eksikDersSorusu =
        secenek.kip === 'deneme'
          ? `${adaEkle(ad, 'de')} kaç doğru, kaç yanlış yaptın?`
          : `${adaEkle(ad, 'den')} kaç soru çözdün?`
    } else {
      ilkBalon += ` ${anlasilmayanMetni(anlasilmayan)}`
    }
  }

  if (yonlendirme) ilkBalon += ` ${yonlendirme}`

  if (cozum.deneme?.toplu?.some((toplu) => cozum.deneme!.dersler.some((ders) => {
    return dersinGrubu(ders.dersId) === toplu.grup
  }))) {
    ilkBalon += ' Toplu grup sonucu ile ayrı ders sonucu birlikte kaydedildi.'
  }

  if (eksikDersSorusu) return [ilkBalon, eksikDersSorusu]

  const kapanisSorulari = secenek.kip === 'deneme' ? DENEME_KAPANIS_SORULARI : KAPANIS_SORULARI
  const sira = Math.floor(Math.abs(secenek.mesajSirasi)) % kapanisSorulari.length
  const kapanisSorusu = kapanisSorulari[sira]!

  return [ilkBalon, kapanisSorusu]
}

// --- Eksik bilgi ve çok mesajlı takip ---
//
// Sohbet çok mesajlıdır: öğrenci "matematik" deyip durabilir, Rabi sayıyı sorar,
// sonraki mesaj yalnız "40" olur. Çözücü her mesajı tek başına okur; bağlantıyı
// burada, yalnız tek anlamlı durumlarda kurarız (uydurma yok: emin olunmayan
// takip mesajı bağlanmaz, Rabi eksik olanı sorar).

/** Dolgu sözcükleri: takip mesajının anlamını değiştirmez. */
const DOLGU = new Set([
  'ya', 'yaa', 'abi', 'abla', 'hocam', 'rabi', 'kanka', 'sey', 'peki', 'tamam', 'e', 'ee', 'eee', 'i', 'ii', 'iii',
  'hmm', 'hm', 'of', 'iste', 'yani', 'aslinda', 'pardon', 'bugun', 'sadece', 'bu', 'da', 'de', 've', 'ama', 'onu', 'olarak',
])

/** Ders adına gelebilecek ekler (ünsüz yumuşaması ayrıca denenir): -den, -de, -e, -i, -dı, -ymış… */
const DERS_EKI = /^'?(?:n?[dt][ae]n?|[dt][iu]r?|y?[ae]|y?[iu]|n?[iu]n|y?[dt][iu]|y?m[iu]s)?$/

/** Bir sözcük öbeği yalnız bir ders adı (ekli olabilir) mı? En uzun ad önce denenir. */
function dersAdiMi(parca: string): SesliAd | null {
  for (const ad of SESLI_AD_TABLOSU) {
    if (ad.grup !== null || (ad.soruDersi === null && ad.dersKimlikleri.length === 0)) continue
    const govdeler = [ad.ad, ad.ad.replace(/k$/, 'g').replace(/p$/, 'b').replace(/t$/, 'd')]
    for (const govde of govdeler) {
      if (parca.startsWith(govde) && DERS_EKI.test(parca.slice(govde.length))) return ad
    }
  }
  return null
}

/** Sade metinde geçen ilk ders adı (cevapta "Kimya başka güne kaldı" demek için). */
function metindekiIlkDers(sade: string): SesliAd | null {
  const sozcukler = sade.split(' ')
  for (let i = 0; i < sozcukler.length; i++) {
    for (const uzunluk of [3, 2, 1]) {
      const parca = sozcukler.slice(i, i + uzunluk).join(' ')
      if (sozcukler.length - i < uzunluk) continue
      const ad = dersAdiMi(parca)
      if (ad) return ad
    }
  }
  return null
}

/** Takip mesajlarının okunacağı biçim: yazıyla sayılar rakam, dolgular atılmış. */
function takipSozcukleri(metin: string): string[] {
  return sohbetSade(sayilariRakamaCevir(metin))
    .split(' ')
    .filter((s) => s && !DOLGU.has(s))
}

/** Mesajın tamamı tek ders adı mı ("matematik", "kimyaya", "din kültürü")? */
function yalnizDers(sozcukler: readonly string[]): SesliAd | null {
  if (sozcukler.length === 0 || sozcukler.length > 3) return null
  return dersAdiMi(sozcukler.join(' '))
}

const CALISMA_SOZLERI = new Set([
  'bir', 'ayrica', 'sonra', 'ondan', 'arti', 'ile', 'hem', 'ise', 'simdi', 'biraz', 'yalniz', 'tek',
  'merhaba', 'selam', 'rabi',
  'dun', 'bugun', 'sabah', 'oglen', 'ogle', 'ikindi', 'aksam', 'gece',
  'ders', 'dersi', 'dersim', 'dersini', 'dersinden', 'konu', 'konusu', 'konusunu', 'konusundan',
  'calistim', 'calistik', 'calistigim', 'cozdum', 'cozduk', 'baktim', 'baktik', 'yaptim', 'yaptik',
  'bitirdim', 'bitirdik', 'hallettim', 'halletim', 'hallettik', 'okudum', 'okuduk', 'ugrastim', 'ugrastik',
])

/**
 * Bağlaç, zaman zarfı ve olumlu çalışma fiili eşliğindeki sayısız ders sözünü
 * ("bugün geometri çalıştım", "bir de kimya") tanır; "matematiği sil" gibi
 * komutlarda `null` döner.
 */
function sayisizDers(sozcukler: readonly string[]): SesliAd | null {
  const dogrudan = yalnizDers(sozcukler)
  if (dogrudan) return dogrudan
  const suzulmus = sozcukler.filter((s) => !CALISMA_SOZLERI.has(s))
  return suzulmus.length > 0 && suzulmus.length < sozcukler.length ? yalnizDers(suzulmus) : null
}

/**
 * Takip mesajında anlamını bozmadan atlanabilecek dolgu, "toplam"/"tane" ve
 * olumlu çalışma/sonuç fiilleri. Olumsuz/düzeltme sözleri (`yok`, `değil`) ve
 * süre/test/net birimleri asla burada yer almaz.
 */
const SONUC_ATLANAN = new Set([
  'tane', 'tanesi', 'tanesini', 'tanesinde', 'tanesinden',
  'soru', 'sorusu', 'soruyu', 'sorular', 'sorulari', 'sorunun', 'sorudan',
  'toplam', 'toplamda', 'kalan', 'kalani', 'kalanlari', 'kalanlar', 'geri', 'gerisi', 'gerisini', 'digerleri',
  'hepsi', 'ise', 'icinde', 'icinden', 'arasindan', 'yaklasik', 'civari', 'civarinda', 'kadar', 'falan', 'filan', 'gibi', 'daha',
  'bir', 'var', 'vardi',
  'cozdum', 'cozduk', 'yaptim', 'yaptik', 'baktim', 'baktik', 'bitirdim', 'bitirdik',
  'hallettim', 'halletim', 'hallettik', 'cikti', 'geldi', 'oldu', 'olmus', 'kaldi',
  'biraktim', 'biraktik', 'gectim', 'gectik', 'isaretledim', 'ettim', 'etti', 'okudum', 'ugrastim',
])

type SonucParcasi = {
  toplam?: number
  dogru?: number
  yanlis?: number
  bos?: number
  hepsiDogru: boolean
  ciplak: number[]
}

/**
 * Yalnız sayı ve sonuç sözcüklerinden oluşan mesajı okur ("5 yanlış", "40 soru
 * 3'ü yanlış", "hepsi doğru", "8 2"). Ders adı ya da tanınmayan bir sözcük varsa
 * `null`: o mesaj takip değil, çözücünün işi.
 */
function sonucParcala(sozcukler: readonly string[]): SonucParcasi | null {
  const s: SonucParcasi = { hepsiDogru: false, ciplak: [] }
  let anlamli = false
  for (let i = 0; i < sozcukler.length; i++) {
    const sozcuk = sozcukler[i]!
    const kisa = /^(\d+)([dyb])$/.exec(sozcuk)
    if (kisa) {
      const n = Number(kisa[1])
      if (kisa[2] === 'd') s.dogru = n
      else if (kisa[2] === 'y') s.yanlis = n
      else s.bos = n
      anlamli = true
      continue
    }
    const sayi = /^(\d+)(?:'?[a-z]{0,6})?$/.exec(sozcuk)
    if (sayi) {
      const n = Number(sayi[1])
      let j = i + 1
      while (j < sozcukler.length && /^(?:tane(?:si(?:n[iu]|nd[ae])?)?|s?[iu](?:n[iu]|nd[ae])?|ise)$/.test(sozcukler[j]!)) {
        j++
      }
      const sonraki = sozcukler[j] ?? ''
      if (/^soru/.test(sonraki)) s.toplam = n
      else if (/^(?:dogru|d)$|^dogru/.test(sonraki)) s.dogru = n
      else if (/^(?:yanlis|y)$|^yanlis/.test(sonraki)) s.yanlis = n
      else if (/^(?:bos|b)$|^bos/.test(sonraki)) s.bos = n
      else if (/^(?:net|test|saat|dakika|dk|sayfa|sinif)\w*$/.test(sonraki)) return null
      else {
        s.ciplak.push(n)
        j = i
      }
      i = j
      anlamli = true
      continue
    }
    if (sozcuk === 'hepsi' && /^dogru/.test(sozcukler[i + 1] ?? '')) {
      s.hepsiDogru = true
      anlamli = true
      i++
      continue
    }
    if (/^(?:yanlis|bos)\w*$/.test(sozcuk) && (sozcukler[i + 1] === 'yok' || sozcukler[i + 1] === 'yoktu')) {
      if (sozcuk.startsWith('yanlis')) s.yanlis = 0
      else s.bos = 0
      anlamli = true
      i++
      continue
    }
    if (SONUC_ATLANAN.has(sozcuk)) continue
    return null
  }
  return anlamli ? s : null
}

/** Soru kipi kuralları (sesli-giris.md): yalnız yanlış → doğru = toplam − yanlış − boş; yalnız doğru → yanlış 0. */
function soruSonucu(toplam: number, s: SonucParcasi): { dogru: number; yanlis: number } | null {
  const bos = s.bos ?? 0
  if (s.hepsiDogru) return s.dogru === undefined && s.yanlis === undefined ? { dogru: toplam, yanlis: 0 } : null
  const { dogru, yanlis } = s
  if (dogru !== undefined && yanlis !== undefined) return dogru + yanlis + bos <= toplam ? { dogru, yanlis } : null
  if (yanlis !== undefined) return yanlis + bos <= toplam ? { dogru: toplam - yanlis - bos, yanlis } : null
  if (dogru !== undefined) {
    if (dogru + bos > toplam) return null
    return { dogru, yanlis: s.bos !== undefined ? toplam - dogru - bos : 0 }
  }
  return { dogru: 0, yanlis: 0 }
}

/** Deneme kipi kuralı: yalnız doğru → yanlış 0, yalnız yanlış → doğru 0, iki çıplak sayı = doğru yanlış. */
function denemeSonucu(s: SonucParcasi): { dogru: number; yanlis: number } | null {
  if (s.toplam !== undefined || s.hepsiDogru) return null
  if (s.ciplak.length === 2 && s.dogru === undefined && s.yanlis === undefined) return { dogru: s.ciplak[0]!, yanlis: s.ciplak[1]! }
  if (s.ciplak.length > 0) return null
  if (s.dogru === undefined && s.yanlis === undefined) return null
  return { dogru: s.dogru ?? 0, yanlis: s.yanlis ?? 0 }
}

/** Deneme kipinde ders adını seçili şablonun tek dersine bağlar; birden çok aday varsa belirsizdir. */
function sablonDersi(ad: SesliAd, sablon: Sablon | undefined): Sablon['dersler'][number] | null {
  if (!sablon) return null
  const adaylar = sablon.dersler.filter((d) => ad.dersKimlikleri.includes(d.id))
  return adaylar.length === 1 ? adaylar[0]! : null
}

/** Türkçe ayrılma (-den) ya da bulunma (-de) ekini kesme işaretiyle ekler: Kimya'dan, Fizik'te, Din Kültürü'nde. */
function adaEkle(ad: string, ek: 'den' | 'de'): string {
  const kucuk = ad.toLocaleLowerCase('tr-TR')
  const sonUnlu = kucuk.match(/[aeıioöuü]/g)?.at(-1) ?? 'e'
  const sonHarf = kucuk.at(-1) ?? ''
  const unlu = 'aıou'.includes(sonUnlu) ? 'a' : 'e'
  const unluyleBiter = 'aeıioöuü'.includes(sonHarf)
  // Tamlama (Din Kültürü) iyelik "n"si alır; tek sözcük ünlüyle bitse de almaz (Kimya'da).
  const n = unluyleBiter && /\s/.test(ad) ? 'n' : ''
  const d = !n && 'çfhkpsşt'.includes(sonHarf) ? 't' : 'd'
  return `${ad}'${n}${d}${unlu}${ek === 'den' ? 'n' : ''}`
}

/** Rabi'nin ders için kullanacağı görünen ad: denemede şablondaki ad, soruda kanonik ad. */
function gorunenAd(ad: SesliAd, kip: SesliKip | undefined, sablon: Sablon | undefined): string {
  if (kip === 'deneme') {
    const ders = sablonDersi(ad, sablon)
    if (ders) return ders.ad
  }
  return ad.soruDersi ?? ad.ad
}

const DUZELTME_SAYI = /^(?:yok |hayir )?(\d+)(?: soru| tane| dogru| yanlis)? degil(?: de)? (\d+)(?: soru| tane| dogru| yanlis)?$/
const DUZELTME_DERS = /^(?:yok )?(.+?) degil(?: de)? (.+)$/

/** Deneme kipinde veri ve ders adı olmadan söylenen tür/deneme sözünü onaylar ("tyt'ye girdim"). */
function denemeTurOnayi(
  metin: string,
  sablonlar: readonly Sablon[],
  sablonId: string | undefined,
): string | null {
  const sade = sohbetSade(metin)
  if (!sade || /\d/.test(sade)) return null
  if (!/\b(?:tyt|ayt|ydt|deneme\w*|seviye\s+tespit\w*|okul\s+deneme\w*)\b/.test(sade)) return null
  if (metindekiIlkDers(sade)) return null
  const sablon = sablonId ? sablonlar.find((s) => s.id === sablonId) : undefined
  if (!sablon) return null
  const istenenTur = /\btyt\b/.test(sade)
    ? 'tyt'
    : /\bayt\b/.test(sade)
      ? 'ayt'
      : /\bydt\b/.test(sade)
        ? 'ydt'
        : /\b(?:seviye|okul)\b/.test(sade)
          ? 'okul'
          : null
  if (istenenTur === null || istenenTur === sablon.tur) {
    return denemeTuruSecildi(sablon.ad)
  }
  return `Şu an ${sablon.ad} seçili. Ders ders doğru ve yanlışlarını anlat ya da yukarıdan türü değiştir.`
}

/**
 * Veri çıkmayan kısa mesajda eksik olanı soran yönlendirici cevap. "Anlayamadım"
 * yerine öğrenciye ne söylemesi gerektiğini gösterir; bulunamazsa `null`.
 */
function eksikBilgiSorusu(
  metin: string,
  kip: SesliKip | undefined,
  sablonlar: readonly Sablon[],
  sablonId: string | undefined,
): string | null {
  const sozcukler = takipSozcukleri(metin)
  if (sozcukler.length === 0) return null
  const sablon = sablonId ? sablonlar.find((s) => s.id === sablonId) : undefined
  const sade = sozcukler.join(' ')
  const deneme = kip === 'deneme'

  // Süre ve test adedi soru sayısı değildir (sesli-giris.md); kayıt için gereken soru sayısını sor.
  if (!deneme && /\b\d+ (?:saat|dakika|dk)\b/.test(sade)) {
    return 'Emeğine sağlık! Süreyi değil soru sayısını not alıyorum; hangi dersten kaç soru çözdün?'
  }
  if (!deneme && /\b\d+ (?:tane )?test\b/.test(sade)) {
    return 'Test sayısını değil soru sayısını not alıyorum. Toplam kaç soruydu, hangi dersten?'
  }

  const ders = sayisizDers(sozcukler)
  if (ders) {
    const ad = gorunenAd(ders, kip, sablon)
    return deneme ? `${adaEkle(ad, 'de')} kaç doğru, kaç yanlış yaptın?` : `${adaEkle(ad, 'den')} kaç soru çözdün?`
  }

  // Ders + tek çıplak sayı denemede doğru mu net mi belirsizdir.
  if (deneme && sozcukler.length >= 2) {
    const sonSayi = /^\d+$/.test(sozcukler.at(-1)!) ? sozcukler.at(-1)! : null
    const dersParcasi = sonSayi ? yalnizDers(sozcukler.slice(0, -1)) : null
    if (sonSayi && dersParcasi) {
      const ad = gorunenAd(dersParcasi, kip, sablon)
      return `${ad} ${sonSayi} doğru mu? Doğruyla yanlışı birlikte söyler misin, mesela “${ad} ${sonSayi} doğru 5 yanlış”.`
    }
  }

  const sayiDuzeltme = DUZELTME_SAYI.exec(sade)
  if (sayiDuzeltme) {
    return deneme
      ? `Hangi dersi düzelteyim? Dersiyle söyler misin, mesela “matematik ${sayiDuzeltme[2]} doğru 5 yanlış”.`
      : `Hangi dersi düzelteyim? Dersiyle söyler misin, mesela “matematik ${sayiDuzeltme[2]}”.`
  }
  const dersDuzeltme = DUZELTME_DERS.exec(sade)
  if (dersDuzeltme) {
    const yeni = dersAdiMi(dersDuzeltme[2]!)
    if (yeni && dersAdiMi(dersDuzeltme[1]!)) {
      const ad = gorunenAd(yeni, kip, sablon)
      return deneme ? `${adaEkle(ad, 'de')} kaç doğru, kaç yanlış yaptın?` : `${adaEkle(ad, 'den')} kaç soru çözdün?`
    }
  }

  const sonuc = sonucParcala(sozcukler)
  if (sonuc) {
    if (!deneme && sonuc.ciplak.length === 1 && sonuc.dogru === undefined && sonuc.yanlis === undefined && !sonuc.hepsiDogru) {
      return `${sonuc.ciplak[0]} soru hangi dersten?`
    }
    if (!deneme && sonuc.toplam !== undefined && sonuc.dogru === undefined && sonuc.yanlis === undefined) {
      return `${sonuc.toplam} soru hangi dersten?`
    }
    return deneme
      ? 'Hangi dersin sonucu bu? Dersiyle söyler misin, mesela “matematik 30 doğru 5 yanlış”.'
      : 'Hangi derste? Dersiyle söyler misin, mesela “matematik 40 soru 5 yanlış”.'
  }
  return null
}

/**
 * Önceki mesajlardan kalan, bir sonraki kısa mesajın bağlanabileceği tek bilgi.
 * - `ders`: yalnız ders adı söylendi, Rabi sayısını sordu.
 * - `sayi`: (soru kipi) yalnız sayı söylendi, Rabi dersini sordu.
 * - `sonuc`: (deneme kipi) dersi söylenmemiş doğru/yanlış.
 * - `kayit`: son mesaj tam olarak tek derse kayıt yazdı.
 * Soru kipinde `ders` kanonik ders adı, deneme kipinde şablondaki ders kimliğidir.
 */
export type SohbetBaglami =
  | { tur: 'ders'; ders: string }
  | { tur: 'sayi'; sayi: number }
  | { tur: 'sonuc'; dogru: number; yanlis: number }
  | { tur: 'kayit'; ders: string }
  | null

type TakipGirdisi = {
  metin: string
  cozum: SesliCozum
  birikim: SohbetBirikimi
  baglam: SohbetBaglami
  kip: SesliKip | undefined
  sablonlar: readonly Sablon[]
}

/** Ders adını kipe göre bağlamda tutulan kimliğe çevirir. */
function baglamDersi(ad: SesliAd, kip: SesliKip | undefined, sablon: Sablon | undefined): string | null {
  if (kip === 'deneme') return sablonDersi(ad, sablon)?.id ?? null
  return ad.soruDersi
}

function veriVar(cozum: SesliCozum): boolean {
  return cozum.sorular.length > 0 || (cozum.deneme?.dersler.length ?? 0) > 0 || (cozum.deneme?.toplu?.length ?? 0) > 0 || cozum.deneme?.toplamNet != null
}

function soruCozumu(cozum: SesliCozum, soru: SesliSoru): SesliCozum {
  return { ...cozum, sorular: [soru], anlasilmayan: [] }
}

function denemeCozumu(cozum: SesliCozum, sablonId: string, ders: { dersId: string; dogru: number; yanlis: number }): SesliCozum {
  return {
    ...cozum,
    sorular: [],
    deneme: { sablonId, dersler: [ders], toplu: [], toplamNet: null },
    anlasilmayan: [],
  }
}

/** Birikimde bir soru kaydını yerine koyar (toplamaz). */
function soruyuDegistir(birikim: SohbetBirikimi, eskiDers: string, yeni: SesliSoru): SohbetBirikimi {
  return {
    sorular: birikim.sorular.map((s) => (s.ders === eskiDers ? { ...yeni } : { ...s })),
    deneme: birikim.deneme,
  }
}

/** Birikimde bir deneme dersini yerine koyar ya da başka derse taşır. */
function denemeDersiniDegistir(birikim: SohbetBirikimi, eskiId: string, yeni: { dersId: string; dogru: number; yanlis: number }): SohbetBirikimi {
  if (!birikim.deneme) return birikim
  return {
    sorular: birikim.sorular.map((s) => ({ ...s })),
    deneme: { ...birikim.deneme, dersler: birikim.deneme.dersler.map((d) => (d.dersId === eskiId ? { ...yeni } : { ...d })) },
  }
}

/**
 * Önceki mesaja bağlanan kısa takip mesajını çözer. Bağlanamıyorsa `null`
 * döner ve mesaj olduğu gibi `birikimeEkle` ile işlenir. Dönen `cozum` Rabi'nin
 * cevabı içindir (yalnız bu mesajla değişen ders), `birikim` yeni birikimdir.
 */
export function takipMesajiniBagla(girdi: TakipGirdisi): { cozum: SesliCozum; birikim: SohbetBirikimi } | null {
  const { metin, cozum, birikim, baglam, kip, sablonlar } = girdi
  const deneme = kip === 'deneme'
  const sablonId = cozum.deneme?.sablonId ?? birikim.deneme?.sablonId
  const sablon = sablonId ? sablonlar.find((s) => s.id === sablonId) : undefined
  const sozcukler = takipSozcukleri(metin)
  const sade = sozcukler.join(' ')

  // "fiziği 25 yap": kayıtlı dersin sayısını değiştirir, eklemez.
  if (!deneme && cozum.sorular.length === 1 && cozum.anlasilmayan.length === 0 && /\b(?:yap|olsun|olacak|olacakti|duzelt)\w*$/.test(sade)) {
    const yeni = cozum.sorular[0]!
    const eski = birikim.sorular.find((s) => s.ders === yeni.ders)
    if (!eski) return null
    const sonucVar = yeni.dogru > 0 || yeni.yanlis > 0
    const eskiSigar = eski.dogru + eski.yanlis <= yeni.toplam
    const kayit: SesliSoru = sonucVar
      ? { ...yeni }
      : { ders: yeni.ders, toplam: yeni.toplam, dogru: eskiSigar ? eski.dogru : 0, yanlis: eskiSigar ? eski.yanlis : 0 }
    return { cozum: soruCozumu(cozum, kayit), birikim: soruyuDegistir(birikim, yeni.ders, kayit) }
  }

  if (veriVar(cozum) || sozcukler.length === 0) return null

  // "yok matematik değil fizikti": kayıtlı tek dersi başka derse taşır.
  const dersDuzeltme = DUZELTME_DERS.exec(sade)
  if (dersDuzeltme && !DUZELTME_SAYI.test(sade)) {
    const eskiAd = dersAdiMi(dersDuzeltme[1]!)
    const yeniAd = dersAdiMi(dersDuzeltme[2]!)
    if (!eskiAd || !yeniAd) return null
    const eskiDers = baglamDersi(eskiAd, kip, sablon)
    const yeniDers = baglamDersi(yeniAd, kip, sablon)
    if (!eskiDers || !yeniDers || eskiDers === yeniDers) return null
    if (deneme) {
      const eski = birikim.deneme?.dersler.find((d) => d.dersId === eskiDers)
      const yeniDersBilgisi = sablon?.dersler.find((d) => d.id === yeniDers)
      if (!eski || !sablonId || !yeniDersBilgisi || birikim.deneme!.dersler.some((d) => d.dersId === yeniDers)) return null
      if (eski.dogru + eski.yanlis > yeniDersBilgisi.soruSayisi) return null
      const kayit = { ...eski, dersId: yeniDers }
      return { cozum: denemeCozumu(cozum, sablonId, kayit), birikim: denemeDersiniDegistir(birikim, eskiDers, kayit) }
    }
    const eski = birikim.sorular.find((s) => s.ders === eskiDers)
    if (!eski || birikim.sorular.some((s) => s.ders === yeniDers)) return null
    const kayit = { ...eski, ders: yeniDers }
    return { cozum: soruCozumu(cozum, kayit), birikim: soruyuDegistir(birikim, eskiDers, kayit) }
  }

  // "yok 30 değil 35": son kayıttaki tek eşleşen sayıyı düzeltir.
  const sayiDuzeltme = DUZELTME_SAYI.exec(sade)
  if (sayiDuzeltme) {
    if (baglam?.tur !== 'kayit') return null
    const eskiSayi = Number(sayiDuzeltme[1])
    const yeniSayi = Number(sayiDuzeltme[2])
    if (deneme) {
      const eski = birikim.deneme?.dersler.find((d) => d.dersId === baglam.ders)
      const ders = sablon?.dersler.find((d) => d.id === baglam.ders)
      if (!eski || !ders || !sablonId) return null
      const dogruEsit = eski.dogru === eskiSayi
      const yanlisEsit = eski.yanlis === eskiSayi
      if (dogruEsit === yanlisEsit) return null
      const kayit = dogruEsit ? { ...eski, dogru: yeniSayi } : { ...eski, yanlis: yeniSayi }
      if (kayit.dogru + kayit.yanlis > ders.soruSayisi) return null
      return { cozum: denemeCozumu(cozum, sablonId, kayit), birikim: denemeDersiniDegistir(birikim, eski.dersId, kayit) }
    }
    const eski = birikim.sorular.find((s) => s.ders === baglam.ders)
    if (!eski) return null
    const toplamEsit = eski.toplam === eskiSayi
    const dogruEsit = eski.dogru === eskiSayi
    const yanlisEsit = eski.yanlis === eskiSayi
    const eslesmeSayisi = Number(toplamEsit) + Number(dogruEsit) + Number(yanlisEsit)
    if (eslesmeSayisi !== 1) return null

    let kayit: SesliSoru
    if (toplamEsit) {
      if (yeniSayi <= 0) return null
      const sigar = eski.dogru + eski.yanlis <= yeniSayi
      kayit = { ...eski, toplam: yeniSayi, dogru: sigar ? eski.dogru : 0, yanlis: sigar ? eski.yanlis : 0 }
    } else if (dogruEsit) {
      if (yeniSayi < 0 || yeniSayi + eski.yanlis > eski.toplam) return null
      kayit = { ...eski, dogru: yeniSayi }
    } else {
      // Daha önce boş bırakılmamışsa (doğru + yanlış === toplam), yanlış değiştiğinde
      // toplam sabit tutulup doğru yeniden hesaplanır.
      if (yeniSayi < 0 || yeniSayi > eski.toplam) return null
      if (eski.dogru + eski.yanlis === eski.toplam) {
        kayit = { ...eski, dogru: eski.toplam - yeniSayi, yanlis: yeniSayi }
      } else {
        if (eski.dogru + yeniSayi > eski.toplam) return null
        kayit = { ...eski, yanlis: yeniSayi }
      }
    }
    return { cozum: soruCozumu(cozum, kayit), birikim: soruyuDegistir(birikim, eski.ders, kayit) }
  }

  // Ders sorulmuştu, şimdi sayı/sonuç geldi ("matematik" → "40", "kimya" → "8 doğru 2 yanlış").
  if (baglam?.tur === 'ders') {
    const sonuc = sonucParcala(sozcukler)
    if (!sonuc) return null
    if (deneme) {
      const ders = sablon?.dersler.find((d) => d.id === baglam.ders)
      const ds = denemeSonucu(sonuc)
      if (!ders || !ds || !sablonId || ds.dogru + ds.yanlis > ders.soruSayisi) return null
      const kayit = { dersId: ders.id, ...ds }
      return { cozum: denemeCozumu(cozum, sablonId, kayit), birikim: birikimeEkle(birikim, denemeCozumu(cozum, sablonId, kayit)) }
    }
    if (sonuc.ciplak.length > 1 || (sonuc.ciplak.length === 1 && sonuc.toplam !== undefined)) return null
    const toplam = sonuc.toplam ?? sonuc.ciplak[0]
    if (toplam === undefined || toplam <= 0) return null
    const ds = soruSonucu(toplam, sonuc)
    if (!ds) return null
    const yeni = soruCozumu(cozum, { ders: baglam.ders, toplam, ...ds })
    return { cozum: yeni, birikim: birikimeEkle(birikim, yeni) }
  }

  // Sayı ya da sonuç söylenmişti, şimdi dersi geldi ("40" → "matematik").
  if (baglam?.tur === 'sayi' || baglam?.tur === 'sonuc') {
    const ad = sayisizDers(sozcukler)
    if (!ad) return null
    const ders = baglamDersi(ad, kip, sablon)
    if (!ders) return null
    if (baglam.tur === 'sayi' && !deneme) {
      const yeni = soruCozumu(cozum, { ders, toplam: baglam.sayi, dogru: 0, yanlis: 0 })
      return { cozum: yeni, birikim: birikimeEkle(birikim, yeni) }
    }
    if (baglam.tur === 'sonuc' && deneme && sablonId) {
      const bilgi = sablon?.dersler.find((d) => d.id === ders)
      if (!bilgi || baglam.dogru + baglam.yanlis > bilgi.soruSayisi) return null
      const yeni = denemeCozumu(cozum, sablonId, { dersId: ders, dogru: baglam.dogru, yanlis: baglam.yanlis })
      return { cozum: yeni, birikim: birikimeEkle(birikim, yeni) }
    }
    return null
  }

  // Son kayıttaki derse sonradan sonuç ("matematik 40" → "5 yanlış"). Yalnız soru
  // kipinde ve ders henüz sonuçsuzken: sonuç zaten varsa bu bir düzeltme mi yeni
  // sonuç mu bilinemez. Denemede dersi söylenmemiş sonuç bir sonraki dersin de olabilir.
  if (baglam?.tur === 'kayit' && !deneme) {
    const sonuc = sonucParcala(sozcukler)
    if (!sonuc || sonuc.toplam !== undefined || sonuc.ciplak.length > 0) return null
    const eski = birikim.sorular.find((s) => s.ders === baglam.ders)
    if (!eski || eski.dogru > 0 || eski.yanlis > 0) return null
    const ds = soruSonucu(eski.toplam, sonuc)
    if (!ds || (ds.dogru === 0 && ds.yanlis === 0)) return null
    const kayit = { ...eski, ...ds }
    return { cozum: soruCozumu(cozum, kayit), birikim: soruyuDegistir(birikim, eski.ders, kayit) }
  }

  return null
}

/** Bu mesajdan sonra bir sonraki mesajın bağlanabileceği bağlam. */
export function sonrakiBaglam(girdi: {
  onceki: SohbetBaglami
  metin: string
  cozum: SesliCozum
  kip: SesliKip | undefined
  sablonlar: readonly Sablon[]
}): SohbetBaglami {
  const { onceki, metin, cozum, kip, sablonlar } = girdi
  const deneme = kip === 'deneme'
  const sablonId = cozum.deneme?.sablonId
  const sablon = sablonId ? sablonlar.find((s) => s.id === sablonId) : undefined
  if (veriVar(cozum)) {
    if (
      cozum.anlasilmayan.length === 1 &&
      !/\b(?:sil|kaldir|iptal|cikar|vazgec)\b/.test(sohbetSade(metin))
    ) {
      const eksikAd = yalnizDers(takipSozcukleri(cozum.anlasilmayan[0]!))
      const eksikDers = eksikAd ? baglamDersi(eksikAd, kip, sablon) : null
      if (eksikDers) return { tur: 'ders', ders: eksikDers }
    }
    if (deneme) {
      const dersler = cozum.deneme?.dersler ?? []
      return dersler.length === 1 && (cozum.deneme?.toplu?.length ?? 0) === 0 ? { tur: 'kayit', ders: dersler[0]!.dersId } : null
    }
    return cozum.sorular.length === 1 ? { tur: 'kayit', ders: cozum.sorular[0]!.ders } : null
  }
  const niyet = sohbetNiyeti(metin)
  if (niyet && YALNIZ_VERISIZ_NIYETLER.has(niyet)) return onceki
  const sozcukler = takipSozcukleri(metin)
  const ad = sayisizDers(sozcukler)
  if (ad) {
    const ders = baglamDersi(ad, kip, sablon)
    return ders ? { tur: 'ders', ders } : null
  }
  // Denemede "türkçe 30" → "Türkçe 30 doğru mu?" sorusundan sonra gelecek tam cevabı derse bağla.
  if (deneme && sozcukler.length >= 2) {
    const sonSayi = /^\d+$/.test(sozcukler.at(-1)!) ? sozcukler.at(-1)! : null
    const dersParcasi = sonSayi ? yalnizDers(sozcukler.slice(0, -1)) : null
    if (sonSayi && dersParcasi) {
      const ders = baglamDersi(dersParcasi, kip, sablon)
      if (ders) return { tur: 'ders', ders }
    }
  }
  const sonuc = sozcukler.length > 0 ? sonucParcala(sozcukler) : null
  if (sonuc) {
    if (!deneme && sonuc.ciplak.length === 1 && sonuc.dogru === undefined && sonuc.yanlis === undefined && sonuc.toplam === undefined && !sonuc.hepsiDogru) {
      return { tur: 'sayi', sayi: sonuc.ciplak[0]! }
    }
    if (!deneme && sonuc.toplam !== undefined && sonuc.ciplak.length === 0 && sonuc.dogru === undefined && sonuc.yanlis === undefined) {
      return { tur: 'sayi', sayi: sonuc.toplam }
    }
    if (deneme) {
      const ds = denemeSonucu(sonuc)
      if (ds) return { tur: 'sonuc', ...ds }
    }
    return null
  }
  // Selam, teşekkür gibi sohbet sözleri bağlamı koparmaz.
  return niyet ? onceki : null
}
