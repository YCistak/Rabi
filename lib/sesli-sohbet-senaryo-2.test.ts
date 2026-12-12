/**
 * Çok mesajlı sohbet sınavı, 2. tur: `sesli-sohbet-senaryo.test.ts`teki akışla
 * (sesliMetniCoz → takipMesajiniBagla → sonrakiBaglam → rabiCevabi → birikimeEkle)
 * yeni açılar: Rabi'nin sorusuna kısa cevaplar, yanlış derse yazılanın
 * düzeltilmesi, farklı biçimde sayı düzeltmeleri, silme isteği, uzun ara sonrası
 * yeni konu, kip değişimi istekleri, "Kalan dersleri de söyler misin?" sorusuna
 * kapanış cevapları, iki mesaja bölünmüş cümleler, aynı dersin iki kez anılması,
 * dikte bölünmeleri, emoji ve tek kelime mesajlar.
 *
 * Adım beklentileri:
 * - varsayılan: cevapta "anlayamadım" yok, kip dışı yönlendirme yok.
 * - `sorar`: desteklenmeyen ya da belirsiz mesaj; Rabi anlamadığını söyler ya da
 *   eksik olanı sorar, birikim DEĞİŞMEZ (yanlış kayıt yok).
 * - `bos`: veri taşımayan sohbet cevabı ("bilmiyorum", "fen yok", "tmm"); birikim
 *   DEĞİŞMEZ ve Rabi "anlayamadım" demez (sesli-giris.md: niyet/eksik bilgi
 *   anlaşılmayana dönüşmez).
 * - `kipDisi`: öbür kipe ait içerik ya da istek; yönlendirme cümlesi gelir, birikim değişmez.
 * - `serbest`: dikte bölünmesinin ilk yarısı; adımda cevap denetlenmez, yalnız sonuç.
 *
 * Aynı ders iki kez: soru kipinde toplanır (sesli-konusma-kaliplari.md →
 * Kesinlik kuralları); deneme kipinde bir dersin tek sonucu olduğundan sonraki
 * söyleyiş öncekinin yerine geçer (düzeltme).
 */
import { describe, expect, it } from 'vitest'
import { HAZIR_SABLONLAR, secilebilirSablonlar } from './sablonlar'
import { sesliMetniCoz, type SesliKip, type SesliSoru } from './sesli-giris'
import {
  BOS_BIRIKIM,
  birikimeEkle,
  rabiCevabi,
  sonrakiBaglam,
  takipMesajiniBagla,
  type SohbetBaglami,
  type SohbetBirikimi,
} from './sesli-sohbet'
import { aileDeseni } from './sesli-cevap-havuzu'
import type { Sablon } from './types'

const sablonlar: Sablon[] = secilebilirSablonlar(HAZIR_SABLONLAR, 12, null)

type Adim =
  | string
  | { m: string; sorar?: true; kipDisi?: true; bos?: true; serbest?: true; icerir?: RegExp }

type DenemeBeklentisi = {
  dersler?: { dersId: string; dogru: number; yanlis: number }[]
  toplu?: { grup: string; dogru: number; yanlis: number }[]
  toplamNet?: number | null
}

type Senaryo = {
  ad: string
  kip: SesliKip
  sablon?: string
  adimlar: Adim[]
  sorular?: SesliSoru[]
  deneme?: DenemeBeklentisi
}

// Yönlendirme cümleleri havuzdan gelir (lib/sesli-cevap-havuzu.ts); desen ailenin tüm söyleyişlerini yakalar.
const DENEME_YONU = aileDeseni('yanlisYerDeneme')
const SORU_YONU = aileDeseni('yanlisYerSoru')

/** Bileşendeki `mesajGonder` akışının saf kopyası; her adımın cevabını ve sonrasındaki birikimi döner. */
function sohbet(mesajlar: string[], kip: SesliKip, sablonId: string) {
  let birikim: SohbetBirikimi = BOS_BIRIKIM
  let baglam: SohbetBaglami = null
  const adimlar: { cevap: string; onceki: SohbetBirikimi; sonraki: SohbetBirikimi }[] = []
  mesajlar.forEach((metin, sira) => {
    const ham = sesliMetniCoz(metin, { sablonlar, varsayilanSablonId: sablonId, kip })
    const takip = takipMesajiniBagla({ metin, cozum: ham, birikim, baglam, kip, sablonlar })
    const cozum = takip?.cozum ?? ham
    baglam = sonrakiBaglam({ onceki: baglam, metin, cozum, kip, sablonlar })
    const cevap = rabiCevabi(cozum, {
      sablonlar,
      mesajSirasi: sira,
      hedefeKalan: null,
      metin,
      kip,
    }).join(' ')
    const yeni = takip?.birikim ?? birikimeEkle(birikim, cozum)
    adimlar.push({ cevap, onceki: birikim, sonraki: yeni })
    birikim = yeni
  })
  return { birikim, adimlar }
}

const sirala = <T extends Record<string, unknown>>(dizi: T[], anahtar: keyof T) =>
  [...dizi].sort((a, b) => String(a[anahtar]).localeCompare(String(b[anahtar])))

/** Birikimin karşılaştırmaya uygun hâli (sıra bağımsız). */
function ozet(b: SohbetBirikimi) {
  return {
    sorular: sirala(b.sorular, 'ders'),
    dersler: sirala(b.deneme?.dersler ?? [], 'dersId'),
    toplu: sirala((b.deneme?.toplu ?? []) as { grup: string; dogru: number; yanlis: number }[], 'grup'),
    toplamNet: b.deneme?.toplamNet ?? null,
  }
}

const SENARYOLAR: Senaryo[] = [
  // ───────────── SORU KİPİ ─────────────
  // Rabi'nin sorusuna kısa cevaplar
  {
    ad: 'kısa cevap: hepsi doğruydu',
    kip: 'soru',
    adimlar: ['kimya', '20 tane', 'hepsi doğruydu'],
    sorular: [{ ders: 'Kimya', toplam: 20, dogru: 20, yanlis: 0 }],
  },
  {
    ad: 'bilmiyorum, sonra yaklaşık sayı',
    kip: 'soru',
    adimlar: ['fizik', { m: 'bilmiyorum tam saymadım', bos: true }, '15 civarı'],
    sorular: [{ ders: 'Fizik', toplam: 15, dogru: 0, yanlis: 0 }],
  },
  {
    ad: 'yanlış sayısını hatırlamıyorum',
    kip: 'soru',
    adimlar: ['matematik 40 soru', { m: 'kaç yanlış hatırlamıyorum', bos: true }],
    sorular: [{ ders: 'Matematik', toplam: 40, dogru: 0, yanlis: 0 }],
  },
  {
    ad: 'sonra söylerim, ardından başka ders',
    kip: 'soru',
    adimlar: ['türkçe 30 soru', { m: 'yanlışları sonra söylerim', bos: true }, 'tarih 15 soru'],
    sorular: [
      { ders: 'Türkçe', toplam: 30, dogru: 0, yanlis: 0 },
      { ders: 'Tarih', toplam: 15, dogru: 0, yanlis: 0 },
    ],
  },
  {
    ad: 'sorulan dersi “geç”',
    kip: 'soru',
    adimlar: ['kimya', { m: 'geç', bos: true }, 'biyoloji 20'],
    sorular: [{ ders: 'Biyoloji', toplam: 20, dogru: 0, yanlis: 0 }],
  },
  {
    ad: 'evet araya girer, sonuç yine son derse',
    kip: 'soru',
    adimlar: ['coğrafya 18 soru', 'evet', '2 yanlış'],
    sorular: [{ ders: 'Coğrafya', toplam: 18, dogru: 16, yanlis: 2 }],
  },
  {
    ad: 'hatırlamıyorum, sonra hatırladı',
    kip: 'soru',
    adimlar: ['din kültürü 20 soru', { m: 'yanlışları hatırlamıyorum', bos: true }, 'ha 3 yanlıştı'],
    sorular: [{ ders: 'Din Kültürü', toplam: 20, dogru: 17, yanlis: 3 }],
  },

  // Yanlış derse yazılınca düzeltme
  {
    ad: 'ders düzeltmesi: o fizik değil kimyaydı',
    kip: 'soru',
    adimlar: ['fizik 25 soru 5 yanlış', 'o fizik değil kimyaydı'],
    sorular: [{ ders: 'Kimya', toplam: 25, dogru: 20, yanlis: 5 }],
  },
  {
    ad: 'ders düzeltmesi: matematiği türkçe yap',
    kip: 'soru',
    adimlar: ['matematik 30 soru', 'matematiği türkçe yap'],
    sorular: [{ ders: 'Türkçe', toplam: 30, dogru: 0, yanlis: 0 }],
  },
  {
    ad: 'ders düzeltmesi: kimya yazmışsın biyoloji olacak',
    kip: 'soru',
    adimlar: ['kimya 20 soru 2 yanlış', 'kimya yazmışsın biyoloji olacak'],
    sorular: [{ ders: 'Biyoloji', toplam: 20, dogru: 18, yanlis: 2 }],
  },
  {
    ad: 'iki ders varken birinin dersi düzeltilir',
    kip: 'soru',
    adimlar: ['matematik 40 fizik 20', 'pardon fizik değil kimya'],
    sorular: [
      { ders: 'Matematik', toplam: 40, dogru: 0, yanlis: 0 },
      { ders: 'Kimya', toplam: 20, dogru: 0, yanlis: 0 },
    ],
  },

  // Sayı düzeltmeleri farklı biçimlerde
  {
    ad: 'sayı düzeltmesi: 45 olacak',
    kip: 'soru',
    adimlar: ['matematik 40 soru', '45 olacak'],
    sorular: [{ ders: 'Matematik', toplam: 45, dogru: 0, yanlis: 0 }],
  },
  {
    ad: "sayı düzeltmesi: yanlış söyledim 45'ti",
    kip: 'soru',
    adimlar: ['geometri 40 tane', "yanlış söyledim 45'ti"],
    sorular: [{ ders: 'Matematik', toplam: 45, dogru: 0, yanlis: 0 }],
  },
  {
    ad: 'sayı düzeltmesi: pardon 45',
    kip: 'soru',
    adimlar: ['türkçe 40 soru', 'pardon 45'],
    sorular: [{ ders: 'Türkçe', toplam: 45, dogru: 0, yanlis: 0 }],
  },
  {
    ad: 'yanlış sayısı düzeltmesi: yanlış 6 olacak',
    kip: 'soru',
    adimlar: ['fizik 30 soru 5 yanlış', 'yanlış 6 olacak'],
    sorular: [{ ders: 'Fizik', toplam: 30, dogru: 24, yanlis: 6 }],
  },
  {
    ad: 'doğru sayısı düzeltmesi: 28 doğruydu aslında',
    kip: 'soru',
    adimlar: ['biyoloji 35 soru 25 doğru', '28 doğruydu aslında'],
    sorular: [{ ders: 'Biyoloji', toplam: 35, dogru: 28, yanlis: 0 }],
  },
  {
    ad: 'yazıyla düzeltme: yok otuz beş',
    kip: 'soru',
    adimlar: ['kimya otuz soru', 'yok otuz beş'],
    sorular: [{ ders: 'Kimya', toplam: 35, dogru: 0, yanlis: 0 }],
  },

  // Silme isteği (desteklenmiyor: kayıt değişmez)
  {
    ad: 'silme: fiziği çıkar',
    kip: 'soru',
    adimlar: ['matematik 40', 'fizik 20', { m: 'fiziği çıkar', sorar: true }],
    sorular: [
      { ders: 'Matematik', toplam: 40, dogru: 0, yanlis: 0 },
      { ders: 'Fizik', toplam: 20, dogru: 0, yanlis: 0 },
    ],
  },
  {
    ad: 'silme: kimyayı kaldır yanlış girdim',
    kip: 'soru',
    adimlar: ['kimya 15 soru', { m: 'kimyayı kaldır yanlış girdim', sorar: true }],
    sorular: [{ ders: 'Kimya', toplam: 15, dogru: 0, yanlis: 0 }],
  },
  {
    ad: 'silme: hepsini sil baştan',
    kip: 'soru',
    adimlar: ['türkçe 20', 'tarih 10', { m: 'hepsini sil baştan anlatıcam', sorar: true }],
    sorular: [
      { ders: 'Türkçe', toplam: 20, dogru: 0, yanlis: 0 },
      { ders: 'Tarih', toplam: 10, dogru: 0, yanlis: 0 },
    ],
  },

  // Uzun ara sonrası yeni konu
  {
    ad: 'ara verip yeni ders: bu arada akşam da',
    kip: 'soru',
    adimlar: ['matematik 30 soru 4 yanlış', 'tamam', 'bu arada akşam da biyolojiden 20 soru çözdüm'],
    sorular: [
      { ders: 'Matematik', toplam: 30, dogru: 26, yanlis: 4 },
      { ders: 'Biyoloji', toplam: 20, dogru: 0, yanlis: 0 },
    ],
  },
  {
    ad: 'gidiyorum dedikten sonra unuttuğu ders',
    kip: 'soru',
    adimlar: ['fizik 10', { m: 'neyse ben kaçtım', bos: true }, 'ha unuttum kimyadan da 25 tane çözmüştüm'],
    sorular: [
      { ders: 'Fizik', toplam: 10, dogru: 0, yanlis: 0 },
      { ders: 'Kimya', toplam: 25, dogru: 0, yanlis: 0 },
    ],
  },

  // Kip değişimi isteği
  {
    ad: 'soru kipinde “denemeye geçelim”',
    kip: 'soru',
    adimlar: ['türkçe 25', { m: 'şimdi denemeye geçelim', kipDisi: true }],
    sorular: [{ ders: 'Türkçe', toplam: 25, dogru: 0, yanlis: 0 }],
  },

  // İki mesaja bölünmüş tek cümle
  {
    ad: 'bölünmüş: kimyadan 30 / soru çözdüm 6 yanlış',
    kip: 'soru',
    adimlar: ['kimyadan 30', 'soru çözdüm 6 yanlış'],
    sorular: [{ ders: 'Kimya', toplam: 30, dogru: 24, yanlis: 6 }],
  },
  {
    ad: 'dikte bölünmesi: kırk soru beşi / yanlış',
    kip: 'soru',
    adimlar: [{ m: 'matematik kırk soru beşi', serbest: true }, 'yanlış'],
    sorular: [{ ders: 'Matematik', toplam: 40, dogru: 35, yanlis: 5 }],
  },

  // Aynı dersi iki kez söyleme: soru kipinde toplanır
  {
    ad: 'aynı ders öğlen ve akşam, sonuçlarıyla',
    kip: 'soru',
    adimlar: ['öğleden sonra fizik 20 2 yanlış', 'akşam yine fizik 15 tane hepsi doğru'],
    sorular: [{ ders: 'Fizik', toplam: 35, dogru: 33, yanlis: 2 }],
  },
  {
    ad: 'matematik + geometri ayrı mesajda toplanır',
    kip: 'soru',
    adimlar: ['matematik 30 soru 3 yanlış', 'geometriden de 10 soru 1 yanlış'],
    sorular: [{ ders: 'Matematik', toplam: 40, dogru: 36, yanlis: 4 }],
  },

  // Emoji / tek kelime
  {
    ad: 'klavye kısaltmaları: slm / tşk',
    kip: 'soru',
    adimlar: [{ m: 'slm', bos: true }, 'mat 25', { m: 'tşk', bos: true }],
    sorular: [{ ders: 'Matematik', toplam: 25, dogru: 0, yanlis: 0 }],
  },
  {
    ad: 'moral emojisi, veri, güç emojisi',
    kip: 'soru',
    adimlar: [{ m: '😭', bos: true }, 'matematik 20 soru 12 yanlış', { m: '💪', bos: true }],
    sorular: [{ ders: 'Matematik', toplam: 20, dogru: 8, yanlis: 12 }],
  },
  {
    ad: 'yalnız “hmm”, sonra ders ve sayı',
    kip: 'soru',
    adimlar: [{ m: 'hmm', bos: true }, 'kimya', '12'],
    sorular: [{ ders: 'Kimya', toplam: 12, dogru: 0, yanlis: 0 }],
  },
  {
    ad: 'noktalı dikte: Tarih. / 20 soru. / Hepsi doğru.',
    kip: 'soru',
    adimlar: ['Tarih.', '20 soru.', 'Hepsi doğru.'],
    sorular: [{ ders: 'Tarih', toplam: 20, dogru: 20, yanlis: 0 }],
  },

  // ───────────── DENEME KİPİ ─────────────
  // Deneme kapanış sorusuna ("Kalan dersleri de söyler misin?" vb.) cevaplar
  {
    ad: 'kalan dersler: o kadar',
    kip: 'deneme',
    sablon: 'tyt',
    adimlar: ['türkçe 30 5', { m: 'matematik 25 6', icerir: aileDeseni('denemeKapanis') }, 'o kadar'],
    deneme: {
      dersler: [
        { dersId: 'turkce', dogru: 30, yanlis: 5 },
        { dersId: 'matematik', dogru: 25, yanlis: 6 },
      ],
    },
  },
  {
    ad: 'kalan dersler: diğerlerini boş bıraktım',
    kip: 'deneme',
    sablon: 'tyt',
    adimlar: ['türkçe 28 7', { m: 'matematik 15 3', icerir: aileDeseni('denemeKapanis') }, { m: 'diğerlerini boş bıraktım', bos: true }],
    deneme: {
      dersler: [
        { dersId: 'turkce', dogru: 28, yanlis: 7 },
        { dersId: 'matematik', dogru: 15, yanlis: 3 },
      ],
    },
  },
  {
    ad: 'kalan dersler: fen yok, sosyal var',
    kip: 'deneme',
    sablon: 'tyt',
    adimlar: ['türkçe 33 4', 'matematik 20 8', { m: 'fen yok', bos: true }, 'sosyal 12 4'],
    deneme: {
      dersler: [
        { dersId: 'turkce', dogru: 33, yanlis: 4 },
        { dersId: 'matematik', dogru: 20, yanlis: 8 },
      ],
      toplu: [{ grup: 'sosyal', dogru: 12, yanlis: 4 }],
    },
  },
  {
    ad: 'kalan dersler: sosyale girmedim, fen var',
    kip: 'deneme',
    sablon: 'tyt',
    adimlar: ['türkçe 31 6', 'matematik 18 10', { m: 'sosyale girmedim', bos: true }, 'fen 8 4'],
    deneme: {
      dersler: [
        { dersId: 'turkce', dogru: 31, yanlis: 6 },
        { dersId: 'matematik', dogru: 18, yanlis: 10 },
      ],
      toplu: [{ grup: 'fen', dogru: 8, yanlis: 4 }],
    },
  },
  {
    ad: 'AYT EA: tarih coğrafya yok',
    kip: 'deneme',
    sablon: 'ayt-ea',
    adimlar: ['matematik 28 6', 'edebiyat 17 5', { m: 'tarih coğrafya yok', bos: true }],
    deneme: {
      dersler: [
        { dersId: 'matematik', dogru: 28, yanlis: 6 },
        { dersId: 'edebiyat', dogru: 17, yanlis: 5 },
      ],
    },
  },
  {
    ad: 'YDT: hepsi bu',
    kip: 'deneme',
    sablon: 'ydt',
    adimlar: ['ydt 62 doğru 10 yanlış', 'hepsi bu'],
    deneme: { dersler: [{ dersId: 'ydt', dogru: 62, yanlis: 10 }] },
  },

  // Rabi'nin sorusuna kısa cevap
  {
    ad: '“Türkçe 30 doğru mu?” → evet',
    kip: 'deneme',
    sablon: 'tyt',
    adimlar: [{ m: 'türkçe 30', sorar: true }, 'evet', 'matematik 22 7'],
    deneme: {
      dersler: [
        { dersId: 'turkce', dogru: 30, yanlis: 0 },
        { dersId: 'matematik', dogru: 22, yanlis: 7 },
      ],
    },
  },
  {
    ad: 'sorulan derse “hepsi doğru”',
    kip: 'deneme',
    sablon: 'tyt',
    adimlar: ['fizik', 'hepsi doğru'],
    deneme: { dersler: [{ dersId: 'fizik', dogru: 7, yanlis: 0 }] },
  },
  {
    ad: 'sorulan derse “hatırlamıyorum”, sonra başka ders',
    kip: 'deneme',
    sablon: 'tyt',
    adimlar: ['kimya', { m: 'hatırlamıyorum ki', bos: true }, 'biyoloji 5 1'],
    deneme: { dersler: [{ dersId: 'biyoloji', dogru: 5, yanlis: 1 }] },
  },

  // Yanlış derse yazılınca düzeltme
  {
    ad: 'ders düzeltmesi: o tarih değil coğrafyaydı',
    kip: 'deneme',
    sablon: 'tyt',
    adimlar: ['tarih 4 1', 'o tarih değil coğrafyaydı'],
    deneme: { dersler: [{ dersId: 'cografya', dogru: 4, yanlis: 1 }] },
  },
  {
    ad: 'ders düzeltmesi: matematiği türkçe yap',
    kip: 'deneme',
    sablon: 'tyt',
    adimlar: ['matematik 30 5', 'matematiği türkçe yap'],
    deneme: { dersler: [{ dersId: 'turkce', dogru: 30, yanlis: 5 }] },
  },
  {
    ad: 'AYT SAY: pardon fizik değil kimya',
    kip: 'deneme',
    sablon: 'ayt-say',
    adimlar: ['fizik 9 3', 'pardon fizik değil kimya'],
    deneme: { dersler: [{ dersId: 'kimya', dogru: 9, yanlis: 3 }] },
  },

  // Sayı düzeltmeleri
  {
    ad: 'doğru 33 olacak',
    kip: 'deneme',
    sablon: 'tyt',
    adimlar: ['türkçe 30 doğru 4 yanlış', 'doğru 33 olacak'],
    deneme: { dersler: [{ dersId: 'turkce', dogru: 33, yanlis: 4 }] },
  },
  {
    ad: 'pardon 5 yanlış',
    kip: 'deneme',
    sablon: 'tyt',
    adimlar: ['matematik 22 doğru 4 yanlış', 'pardon 5 yanlış'],
    deneme: { dersler: [{ dersId: 'matematik', dogru: 22, yanlis: 5 }] },
  },
  {
    ad: "yanlışlar 6'ydı",
    kip: 'deneme',
    sablon: 'tyt',
    adimlar: ['türkçe 34 5', "yanlışlar 6'ydı"],
    deneme: { dersler: [{ dersId: 'turkce', dogru: 34, yanlis: 6 }] },
  },
  {
    ad: 'türkçeyi 34 4 yap',
    kip: 'deneme',
    sablon: 'tyt',
    adimlar: ['türkçe 30 4', 'türkçeyi 34 4 yap'],
    deneme: { dersler: [{ dersId: 'turkce', dogru: 34, yanlis: 4 }] },
  },

  // Aynı dersi iki kez: denemede sonraki geçerli
  {
    ad: 'aynı ders iki kez farklı sayıyla: sonraki geçerli',
    kip: 'deneme',
    sablon: 'tyt',
    adimlar: ['matematik 20 8', 'matematik 23 7'],
    deneme: { dersler: [{ dersId: 'matematik', dogru: 23, yanlis: 7 }] },
  },
  {
    ad: 'aynı ders önce eksik sonra tam (dikte)',
    kip: 'deneme',
    sablon: 'tyt',
    adimlar: ['Türkçe otuz bir doğru', 'Türkçe otuz bir doğru beş yanlış'],
    deneme: { dersler: [{ dersId: 'turkce', dogru: 31, yanlis: 5 }] },
  },

  // Silme isteği
  {
    ad: 'silme: fiziği çıkar',
    kip: 'deneme',
    sablon: 'tyt',
    adimlar: ['fizik 4 2', 'kimya 3 1', { m: 'fiziği çıkar', sorar: true }],
    deneme: {
      dersler: [
        { dersId: 'fizik', dogru: 4, yanlis: 2 },
        { dersId: 'kimya', dogru: 3, yanlis: 1 },
      ],
    },
  },
  {
    ad: 'silme: sosyali sil',
    kip: 'deneme',
    sablon: 'tyt',
    adimlar: ['sosyal 15 3', 'türkçe 30 6', { m: 'sosyali sil', sorar: true }],
    deneme: {
      dersler: [{ dersId: 'turkce', dogru: 30, yanlis: 6 }],
      toplu: [{ grup: 'sosyal', dogru: 15, yanlis: 3 }],
    },
  },

  // Kip / tür değişimi isteği
  {
    ad: 'deneme kipinde günlük soru girme isteği',
    kip: 'deneme',
    sablon: 'tyt',
    adimlar: ['türkçe 29 6', { m: 'bugün çözdüğüm soruları da gireyim', kipDisi: true }],
    deneme: { dersler: [{ dersId: 'turkce', dogru: 29, yanlis: 6 }] },
  },
  {
    ad: 'seçili tür TYT iken “aslında ayt’ye girmiştim”',
    kip: 'deneme',
    sablon: 'tyt',
    adimlar: ['türkçe 30 5', { m: "aslında ayt'ye girmiştim", bos: true, icerir: /seçili/ }, 'matematik 20 5'],
    deneme: {
      dersler: [
        { dersId: 'turkce', dogru: 30, yanlis: 5 },
        { dersId: 'matematik', dogru: 20, yanlis: 5 },
      ],
    },
  },

  // Emoji / tek kelime
  {
    ad: 'yorgun emoji, veri, el birleştirme',
    kip: 'deneme',
    sablon: 'tyt',
    adimlar: [{ m: '😩', bos: true }, 'türkçe 22 12', { m: '🙏', bos: true }],
    deneme: { dersler: [{ dersId: 'turkce', dogru: 22, yanlis: 12 }] },
  },
  {
    ad: 'klavye: tmm / eyv',
    kip: 'deneme',
    sablon: 'tyt',
    adimlar: ['mat 26 8', { m: 'tmm', bos: true }, 'fen 12 6', { m: 'eyv', bos: true }],
    deneme: {
      dersler: [{ dersId: 'matematik', dogru: 26, yanlis: 8 }],
      toplu: [{ grup: 'fen', dogru: 12, yanlis: 6 }],
    },
  },

  // Uzun bekleme sonrası devam
  {
    ad: 'bi dakika… karneyi buldum, devam',
    kip: 'deneme',
    sablon: 'tyt',
    adimlar: ['türkçe 30 5', { m: 'bi dakika', bos: true }, { m: 'tamam buldum karneyi', bos: true }, 'matematik 24 9'],
    deneme: {
      dersler: [
        { dersId: 'turkce', dogru: 30, yanlis: 5 },
        { dersId: 'matematik', dogru: 24, yanlis: 9 },
      ],
    },
  },

  // İki mesaja bölünmüş tek cümle / dikte bölünmesi
  {
    ad: 'bölünmüş: türkçe 32 / doğru 4 yanlış',
    kip: 'deneme',
    sablon: 'tyt',
    adimlar: [{ m: 'türkçe 32', sorar: true }, 'doğru 4 yanlış'],
    deneme: { dersler: [{ dersId: 'turkce', dogru: 32, yanlis: 4 }] },
  },
  {
    ad: 'bölünmüş: türkçe otuz iki / dört yanlış',
    kip: 'deneme',
    sablon: 'tyt',
    adimlar: [{ m: 'türkçe otuz iki', sorar: true }, 'dört yanlış'],
    deneme: { dersler: [{ dersId: 'turkce', dogru: 32, yanlis: 4 }] },
  },
  {
    ad: 'dikte bölünmesi: yirmi beş doğru altı / yanlış',
    kip: 'deneme',
    sablon: 'tyt',
    adimlar: [{ m: 'matematik yirmi beş doğru altı', serbest: true }, 'yanlış'],
    deneme: { dersler: [{ dersId: 'matematik', dogru: 25, yanlis: 6 }] },
  },
  {
    ad: 'noktalı dikte: Fen. / 11 doğru 6 yanlış.',
    kip: 'deneme',
    sablon: 'tyt',
    adimlar: ['Fen.', '11 doğru 6 yanlış.'],
    deneme: { toplu: [{ grup: 'fen', dogru: 11, yanlis: 6 }] },
  },
]

describe('çok mesajlı sohbet senaryoları, 2. tur', () => {
  it('60 senaryo', () => {
    expect(SENARYOLAR).toHaveLength(60)
  })

  it.each(SENARYOLAR.map((s, i) => [`${String(i + 1).padStart(2, '0')} [${s.kip}] ${s.ad}`, s] as const))('%s', (_ad, s) => {
    const sablonId = s.sablon ?? 'tyt'
    const mesajlar = s.adimlar.map((a) => (typeof a === 'string' ? a : a.m))
    const { birikim, adimlar } = sohbet(mesajlar, s.kip, sablonId)
    const hatalar: string[] = []

    s.adimlar.forEach((a, i) => {
      const adim = typeof a === 'string' ? { m: a } : a
      const { cevap, onceki, sonraki } = adimlar[i]!
      const etiket = `adım ${i + 1} "${adim.m}" → "${cevap}"`
      const kipDisiYon = s.kip === 'soru' ? DENEME_YONU : SORU_YONU
      const degismedi = JSON.stringify(ozet(onceki)) === JSON.stringify(ozet(sonraki))
      if ('serbest' in adim && adim.serbest) {
        // Dikte bölünmesinin ilk yarısı: yalnız sonuç denetlenir.
      } else if ('kipDisi' in adim && adim.kipDisi) {
        if (!kipDisiYon.test(cevap)) hatalar.push(`${etiket}: kip dışı yönlendirme yok`)
        if (/anlayamadım/i.test(cevap)) hatalar.push(`${etiket}: kip dışı içerik "anlayamadım" aldı`)
        if (!degismedi) hatalar.push(`${etiket}: kip dışı içerik kayda girdi`)
      } else if ('sorar' in adim && adim.sorar) {
        // Silme isteğinde Rabi silemez; soru sormadan işin yapıldığı yeri (✕) söyler.
        if (!/anlayamadım|\?|✕/.test(cevap)) hatalar.push(`${etiket}: anlamadığını söylemedi / sormadı / yeri söylemedi`)
        if (!degismedi) hatalar.push(`${etiket}: belirsiz mesaj kaydı değiştirdi`)
      } else {
        if (/anlayamadım/i.test(cevap)) hatalar.push(`${etiket}: gereksiz "anlayamadım"`)
        if (kipDisiYon.test(cevap)) hatalar.push(`${etiket}: gereksiz kip dışı yönlendirme`)
        if ('bos' in adim && adim.bos && !degismedi) hatalar.push(`${etiket}: veri taşımayan mesaj kaydı değiştirdi`)
      }
      if ('icerir' in adim && adim.icerir && !adim.icerir.test(cevap)) hatalar.push(`${etiket}: ${adim.icerir} yok`)
    })

    const gercek = ozet(birikim)
    const beklenen = {
      sorular: sirala(s.sorular ?? [], 'ders'),
      dersler: sirala(s.deneme?.dersler ?? [], 'dersId'),
      toplu: sirala(s.deneme?.toplu ?? [], 'grup'),
      toplamNet: s.deneme?.toplamNet ?? null,
    }
    expect({ birikim: gercek, hatalar }).toEqual({ birikim: beklenen, hatalar: [] })
  })
})
