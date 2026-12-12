/**
 * Çok mesajlı sohbet sınavı: gerçekçi 2–6 mesajlık konuşmalar bileşendeki
 * `mesajGonder` akışıyla (sesliMetniCoz → takipMesajiniBagla → sonrakiBaglam →
 * rabiCevabi → birikimeEkle) sırayla işlenir. Her senaryonun sonunda birikim,
 * her adımda Rabi'nin cevabı denetlenir.
 *
 * Adım beklentileri:
 * - varsayılan: cevapta "anlayamadım" yok, kip dışı yönlendirme yok.
 * - `sorar`: desteklenmeyen ya da belirsiz mesaj; Rabi anlamadığını söyler ya da
 *   eksik olanı sorar, birikim DEĞİŞMEZ (yanlış kayıt yok).
 * - `kipDisi`: öbür kipe ait içerik; yönlendirme cümlesi gelir, birikim değişmez.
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

type Adim = string | { m: string; sorar?: true; kipDisi?: true; icerir?: RegExp }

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
  {
    ad: 'parça parça: ders → sayı → yanlış → ikinci ders',
    kip: 'soru',
    adimlar: ['matematik', '40', '5 yanlış', 'bir de fizik 20'],
    sorular: [
      { ders: 'Matematik', toplam: 40, dogru: 35, yanlis: 5 },
      { ders: 'Fizik', toplam: 20, dogru: 0, yanlis: 0 },
    ],
  },
  {
    ad: 'selamla başlayıp vedayla biten, hepsi doğru',
    kip: 'soru',
    adimlar: ['selam rabi', 'fizik', '25 soru', 'hepsi doğru', 'teşekkürler görüşürüz'],
    sorular: [{ ders: 'Fizik', toplam: 25, dogru: 25, yanlis: 0 }],
  },
  {
    ad: 'toplam düzeltmesi ve iyi geceler',
    kip: 'soru',
    adimlar: ['merhaba', 'bugün matematik 40 soru çözdüm', 'yok 40 değil 45', 'iyi geceler'],
    sorular: [{ ders: 'Matematik', toplam: 45, dogru: 0, yanlis: 0 }],
  },
  {
    ad: 'ders düzeltmesi: fizik değil kimyaydı',
    kip: 'soru',
    adimlar: ['fizik 20 soru 4 yanlış', 'yok fizik değil kimyaydı'],
    sorular: [{ ders: 'Kimya', toplam: 20, dogru: 16, yanlis: 4 }],
  },
  {
    ad: 'desteklenmeyen silme: matematiği sil',
    kip: 'soru',
    adimlar: ['matematik 30', 'fizik 20', { m: 'matematiği sil', sorar: true }],
    sorular: [
      { ders: 'Matematik', toplam: 30, dogru: 0, yanlis: 0 },
      { ders: 'Fizik', toplam: 20, dogru: 0, yanlis: 0 },
    ],
  },
  {
    ad: 'aynı ders iki mesajda: öğlen ve akşam',
    kip: 'soru',
    adimlar: ['matematik 20 soru', 'akşam bir 20 daha matematik çözdüm'],
    sorular: [{ ders: 'Matematik', toplam: 40, dogru: 0, yanlis: 0 }],
  },
  {
    ad: 'aynı ders iki mesajda sonuçlarıyla',
    kip: 'soru',
    adimlar: ['türkçe 40 soru 6 yanlış', 'türkçe 20 soru daha 2 yanlış'],
    sorular: [{ ders: 'Türkçe', toplam: 60, dogru: 52, yanlis: 8 }],
  },
  {
    ad: 'sayı önce, ders sonra',
    kip: 'soru',
    adimlar: ['30 soru', 'biyoloji'],
    sorular: [{ ders: 'Biyoloji', toplam: 30, dogru: 0, yanlis: 0 }],
  },
  {
    ad: 'dikte dolgulu parça parça',
    kip: 'soru',
    adimlar: ['ıı kimyadan', 'eee 30 tane çözdüm', '5 i yanlış'],
    sorular: [{ ders: 'Kimya', toplam: 30, dogru: 25, yanlis: 5 }],
  },
  {
    ad: 'sayısız ders sözü, sonra sayı',
    kip: 'soru',
    adimlar: ['bugün geometri çalıştım', '25 soru'],
    sorular: [{ ders: 'Matematik', toplam: 25, dogru: 0, yanlis: 0 }],
  },
  {
    ad: 'kip dışı deneme sonucu araya giriyor',
    kip: 'soru',
    adimlar: ['matematik 40', { m: 'tyt denemesinde türkçe 30 doğru 5 yanlış', kipDisi: true }, 'fizik 15'],
    sorular: [
      { ders: 'Matematik', toplam: 40, dogru: 0, yanlis: 0 },
      { ders: 'Fizik', toplam: 15, dogru: 0, yanlis: 0 },
    ],
  },
  {
    ad: 'yazıyla sayı takibi',
    kip: 'soru',
    adimlar: ['fizik', 'on beş'],
    sorular: [{ ders: 'Fizik', toplam: 15, dogru: 0, yanlis: 0 }],
  },
  {
    ad: 'yazıyla toplam, ekli yanlış',
    kip: 'soru',
    adimlar: ['kimya yirmi', 'üçü yanlış'],
    sorular: [{ ders: 'Kimya', toplam: 20, dogru: 17, yanlis: 3 }],
  },
  {
    ad: 'iki dersten sonra dersi belirsiz sonuç bağlanmaz',
    kip: 'soru',
    adimlar: ['mat 40 fiz 20', { m: '5 yanlış', sorar: true }],
    sorular: [
      { ders: 'Matematik', toplam: 40, dogru: 0, yanlis: 0 },
      { ders: 'Fizik', toplam: 20, dogru: 0, yanlis: 0 },
    ],
  },
  {
    ad: 'paragraf + dil bilgisi Türkçe’de birleşir',
    kip: 'soru',
    adimlar: ['paragraf 20 soru', 'dil bilgisi 15 soru'],
    sorular: [{ ders: 'Türkçe', toplam: 35, dogru: 0, yanlis: 0 }],
  },
  {
    ad: 'hal hatır sonra veri',
    kip: 'soru',
    adimlar: ['selam', 'nasılsın', 'iyiyim ben de 50 paragraf çözdüm'],
    sorular: [{ ders: 'Türkçe', toplam: 50, dogru: 0, yanlis: 0 }],
  },
  {
    ad: 'doğru sayısı düzeltmesi',
    kip: 'soru',
    adimlar: ['biyoloji 30 soru 25 doğru', 'yok 25 değil 27'],
    sorular: [{ ders: 'Biyoloji', toplam: 30, dogru: 27, yanlis: 0 }],
  },
  {
    ad: 'kayda yanlış ve boş birlikte',
    kip: 'soru',
    adimlar: ['tarih 20', '3 yanlış 2 boş'],
    sorular: [{ ders: 'Tarih', toplam: 20, dogru: 15, yanlis: 3 }],
  },
  {
    ad: 'ders sonra soru + yanlış',
    kip: 'soru',
    adimlar: ['coğrafya', '12 soru 2 yanlış'],
    sorular: [{ ders: 'Coğrafya', toplam: 12, dogru: 10, yanlis: 2 }],
  },
  {
    ad: 'ingilizce → Yabancı Dil',
    kip: 'soru',
    adimlar: ['ingilizce', '30'],
    sorular: [{ ders: 'Yabancı Dil', toplam: 30, dogru: 0, yanlis: 0 }],
  },
  {
    ad: 'felsefe + psikoloji Felsefe’de birleşir',
    kip: 'soru',
    adimlar: ['felsefe 10 soru', 'psikoloji 10 soru'],
    sorular: [{ ders: 'Felsefe', toplam: 20, dogru: 0, yanlis: 0 }],
  },
  {
    ad: '“kimyayı 18 yap” değiştirir',
    kip: 'soru',
    adimlar: ['kimya 15', 'biyoloji 20', 'kimyayı 18 yap'],
    sorular: [
      { ders: 'Kimya', toplam: 18, dogru: 0, yanlis: 0 },
      { ders: 'Biyoloji', toplam: 20, dogru: 0, yanlis: 0 },
    ],
  },
  {
    ad: 'iki ders, her birine ayrı takip sonucu',
    kip: 'soru',
    adimlar: ['matematik 40 tane', 'hepsi doğru', 'fizik 10 tane', '2 yanlış'],
    sorular: [
      { ders: 'Matematik', toplam: 40, dogru: 40, yanlis: 0 },
      { ders: 'Fizik', toplam: 10, dogru: 8, yanlis: 2 },
    ],
  },
  {
    ad: 'süre söyledi, sonra soru sayısı',
    kip: 'soru',
    adimlar: ['bugün 3 saat çalıştım', 'matematik 60 soru'],
    sorular: [{ ders: 'Matematik', toplam: 60, dogru: 0, yanlis: 0 }],
  },
  {
    ad: 'test adedi → ders → toplam',
    kip: 'soru',
    adimlar: ['2 test çözdüm', 'fizikten', 'toplam 26 soru'],
    sorular: [{ ders: 'Fizik', toplam: 26, dogru: 0, yanlis: 0 }],
  },
  {
    ad: 'kip dışı net sözü araya giriyor',
    kip: 'soru',
    adimlar: ['türkçe 30', { m: 'ayt denemem 50 net geldi', kipDisi: true }, 'tarih 10'],
    sorular: [
      { ders: 'Türkçe', toplam: 30, dogru: 0, yanlis: 0 },
      { ders: 'Tarih', toplam: 10, dogru: 0, yanlis: 0 },
    ],
  },
  {
    ad: 'tam kayıt + teşekkür',
    kip: 'soru',
    adimlar: ['matematik 40 soru 30 doğru 10 yanlış', 'teşekkürler'],
    sorular: [{ ders: 'Matematik', toplam: 40, dogru: 30, yanlis: 10 }],
  },
  {
    ad: 'dikte, büyük harf, yazıyla sayılar',
    kip: 'soru',
    adimlar: ['Matematik kırk soru çözdüm beşi yanlış Fizik yirmi soru', 'Kimya on beş hepsi doğru'],
    sorular: [
      { ders: 'Matematik', toplam: 40, dogru: 35, yanlis: 5 },
      { ders: 'Fizik', toplam: 20, dogru: 0, yanlis: 0 },
      { ders: 'Kimya', toplam: 15, dogru: 15, yanlis: 0 },
    ],
  },
  {
    ad: 'klavye kısaltmaları satır satır',
    kip: 'soru',
    adimlar: ['mat 40 5y', 'fiz 20 3y', 'biyo 15 0y'],
    sorular: [
      { ders: 'Matematik', toplam: 40, dogru: 35, yanlis: 5 },
      { ders: 'Fizik', toplam: 20, dogru: 17, yanlis: 3 },
      { ders: 'Biyoloji', toplam: 15, dogru: 15, yanlis: 0 },
    ],
  },
  {
    ad: 'yanlış sayısı düzeltmesi',
    kip: 'soru',
    adimlar: ['fizik 20 soru', "5'i yanlış", 'yok 5 değil 4'],
    sorular: [{ ders: 'Fizik', toplam: 20, dogru: 16, yanlis: 4 }],
  },
  {
    ad: 'hocam merhaba, edebiyat, eyvallah',
    kip: 'soru',
    adimlar: ['hocam merhaba', 'edebiyat 25 soru 3 yanlış', 'eyvallah'],
    sorular: [{ ders: 'Türkçe', toplam: 25, dogru: 22, yanlis: 3 }],
  },
  {
    ad: 'selam, parça parça, bu kadar, görüşürüz',
    kip: 'soru',
    adimlar: ['selam', 'geometri 30', '2 yanlış', 'tamam bu kadar', 'görüşürüz'],
    sorular: [{ ders: 'Matematik', toplam: 30, dogru: 28, yanlis: 2 }],
  },

  // ───────────── DENEME KİPİ ─────────────
  {
    ad: 'TYT ders ders tek tek, toplu fen/sosyal, bu kadar',
    kip: 'deneme',
    sablon: 'tyt',
    adimlar: ['türkçe 30 5', 'matematik 25 8', 'fen 10 4', 'sosyal 15 2', 'bu kadar'],
    deneme: {
      dersler: [
        { dersId: 'turkce', dogru: 30, yanlis: 5 },
        { dersId: 'matematik', dogru: 25, yanlis: 8 },
      ],
      toplu: [
        { grup: 'fen', dogru: 10, yanlis: 4 },
        { grup: 'sosyal', dogru: 15, yanlis: 2 },
      ],
    },
  },
  {
    ad: 'ders adı ve sayılar ayrı mesajlarda',
    kip: 'deneme',
    sablon: 'tyt',
    adimlar: ['türkçe', '32 4', 'matematik', '28 6'],
    deneme: {
      dersler: [
        { dersId: 'turkce', dogru: 32, yanlis: 4 },
        { dersId: 'matematik', dogru: 28, yanlis: 6 },
      ],
    },
  },
  {
    ad: 'sonuç önce ders sonra, ardından tam satır',
    kip: 'deneme',
    sablon: 'tyt',
    adimlar: ['30 doğru 5 yanlış', 'türkçe', 'matematik 20 doğru 10 yanlış'],
    deneme: {
      dersler: [
        { dersId: 'turkce', dogru: 30, yanlis: 5 },
        { dersId: 'matematik', dogru: 20, yanlis: 10 },
      ],
    },
  },
  {
    ad: 'denemede doğru sayısı düzeltmesi',
    kip: 'deneme',
    sablon: 'tyt',
    adimlar: ['türkçe 30 doğru 4 yanlış', 'yok 30 değil 33'],
    deneme: { dersler: [{ dersId: 'turkce', dogru: 33, yanlis: 4 }] },
  },
  {
    ad: 'denemede ders taşıma',
    kip: 'deneme',
    sablon: 'tyt',
    adimlar: ['matematik 25 doğru 5 yanlış', 'yok matematik değil türkçe'],
    deneme: { dersler: [{ dersId: 'turkce', dogru: 25, yanlis: 5 }] },
  },
  {
    ad: 'AYT sayısal dört ders tek tek',
    kip: 'deneme',
    sablon: 'ayt-say',
    adimlar: ['matematik 20 10', 'fizik 8 3', 'kimya 7 2', 'biyoloji 9 1'],
    deneme: {
      dersler: [
        { dersId: 'matematik', dogru: 20, yanlis: 10 },
        { dersId: 'fizik', dogru: 8, yanlis: 3 },
        { dersId: 'kimya', dogru: 7, yanlis: 2 },
        { dersId: 'biyoloji', dogru: 9, yanlis: 1 },
      ],
    },
  },
  {
    ad: 'selam, tür sözü, iki ders, teşekkür',
    kip: 'deneme',
    sablon: 'tyt',
    adimlar: ['selam', "tyt'ye girdim", 'türkçe 33 4', 'matematik 22 6', 'teşekkürler'],
    deneme: {
      dersler: [
        { dersId: 'turkce', dogru: 33, yanlis: 4 },
        { dersId: 'matematik', dogru: 22, yanlis: 6 },
      ],
    },
  },
  {
    ad: 'yalnız doğru / yalnız yanlış',
    kip: 'deneme',
    sablon: 'tyt',
    adimlar: ['türkçe 35 doğru', 'matematik 6 yanlış'],
    deneme: {
      dersler: [
        { dersId: 'turkce', dogru: 35, yanlis: 0 },
        { dersId: 'matematik', dogru: 0, yanlis: 6 },
      ],
    },
  },
  {
    ad: 'TYT fen dersleri tek tek',
    kip: 'deneme',
    sablon: 'tyt',
    adimlar: ['fizik 5 2', 'kimya 4 1', 'biyoloji 6 0'],
    deneme: {
      dersler: [
        { dersId: 'fizik', dogru: 5, yanlis: 2 },
        { dersId: 'kimya', dogru: 4, yanlis: 1 },
        { dersId: 'biyoloji', dogru: 6, yanlis: 0 },
      ],
    },
  },
  {
    ad: 'denemede günlük soru sözü araya giriyor',
    kip: 'deneme',
    sablon: 'tyt',
    adimlar: ['türkçe 30 5', { m: 'bugün de 40 soru matematik çözdüm', kipDisi: true }, 'matematik 20 10'],
    deneme: {
      dersler: [
        { dersId: 'turkce', dogru: 30, yanlis: 5 },
        { dersId: 'matematik', dogru: 20, yanlis: 10 },
      ],
    },
  },
  {
    ad: 'dikte, yazıyla sayılar',
    kip: 'deneme',
    sablon: 'tyt',
    adimlar: ['Türkçe otuz iki doğru dört yanlış', 'Matematik on sekiz doğru on iki yanlış'],
    deneme: {
      dersler: [
        { dersId: 'turkce', dogru: 32, yanlis: 4 },
        { dersId: 'matematik', dogru: 18, yanlis: 12 },
      ],
    },
  },
  {
    ad: 'ders neti sorulur, sonra doğru/yanlış gelir',
    kip: 'deneme',
    sablon: 'tyt',
    adimlar: [{ m: 'türkçe 30 net', sorar: true }, 'türkçe 32 doğru 8 yanlış'],
    deneme: { dersler: [{ dersId: 'turkce', dogru: 32, yanlis: 8 }] },
  },
  {
    ad: 'önce toplam net, sonra ders',
    kip: 'deneme',
    sablon: 'tyt',
    adimlar: ['toplam 75 net yaptım', 'türkçe 30 5'],
    deneme: { dersler: [{ dersId: 'turkce', dogru: 30, yanlis: 5 }], toplamNet: 75 },
  },
  {
    ad: 'soru sayısını aşan sonuç uyarılır, sonra düzgünü',
    kip: 'deneme',
    sablon: 'tyt',
    adimlar: [{ m: 'matematik 45 doğru', icerir: /en fazla 40/ }, 'matematik 35 doğru'],
    deneme: { dersler: [{ dersId: 'matematik', dogru: 35, yanlis: 0 }] },
  },
  {
    ad: 'boş sayısı söylenir ama ders düşmez',
    kip: 'deneme',
    sablon: 'tyt',
    adimlar: ['türkçe 30 doğru 5 yanlış 5 boş', 'matematik 20 doğru 5 yanlış 15 boş'],
    deneme: {
      dersler: [
        { dersId: 'turkce', dogru: 30, yanlis: 5 },
        { dersId: 'matematik', dogru: 20, yanlis: 5 },
      ],
    },
  },
  {
    ad: 'denemede desteklenmeyen silme',
    kip: 'deneme',
    sablon: 'tyt',
    adimlar: ['türkçe 30 5', 'matematik 20 10', { m: 'matematiği sil', sorar: true }],
    deneme: {
      dersler: [
        { dersId: 'turkce', dogru: 30, yanlis: 5 },
        { dersId: 'matematik', dogru: 20, yanlis: 10 },
      ],
    },
  },
  {
    ad: 'AYT eşit ağırlık kısaltmalarla',
    kip: 'deneme',
    sablon: 'ayt-ea',
    adimlar: ['edebiyat 18 4', 'tarih 7 2', 'coğrafya 4 1', 'mat 25 5'],
    deneme: {
      dersler: [
        { dersId: 'edebiyat', dogru: 18, yanlis: 4 },
        { dersId: 'tarih1', dogru: 7, yanlis: 2 },
        { dersId: 'cografya1', dogru: 4, yanlis: 1 },
        { dersId: 'matematik', dogru: 25, yanlis: 5 },
      ],
    },
  },
  {
    ad: 'AYT sözel numaralı dersler',
    kip: 'deneme',
    sablon: 'ayt-soz',
    adimlar: ['edebiyat 20 3', 'tarih 1 8 1', 'coğrafya 1 5 0', 'felsefe 9 2'],
    deneme: {
      dersler: [
        { dersId: 'edebiyat', dogru: 20, yanlis: 3 },
        { dersId: 'tarih1', dogru: 8, yanlis: 1 },
        { dersId: 'cografya1', dogru: 5, yanlis: 0 },
        { dersId: 'felsefe', dogru: 9, yanlis: 2 },
      ],
    },
  },
  {
    ad: 'YDT ingilizce + teşekkür',
    kip: 'deneme',
    sablon: 'ydt',
    adimlar: ['ingilizce 65 8', 'teşekkürler'],
    deneme: { dersler: [{ dersId: 'ydt', dogru: 65, yanlis: 8 }] },
  },
  {
    ad: 'selam, toplu gruplar önce, vedayla biter',
    kip: 'deneme',
    sablon: 'tyt',
    adimlar: ['selam rabi', 'sosyal 14 3', 'fen 9 5', 'türkçe 29 7', 'mat 19 9', 'görüşürüz'],
    deneme: {
      dersler: [
        { dersId: 'turkce', dogru: 29, yanlis: 7 },
        { dersId: 'matematik', dogru: 19, yanlis: 9 },
      ],
      toplu: [
        { grup: 'fen', dogru: 9, yanlis: 5 },
        { grup: 'sosyal', dogru: 14, yanlis: 3 },
      ],
    },
  },
  {
    ad: 'klavye: 28d 6y',
    kip: 'deneme',
    sablon: 'tyt',
    adimlar: ['turkce 28d 6y', 'mat 17d 10y'],
    deneme: {
      dersler: [
        { dersId: 'turkce', dogru: 28, yanlis: 6 },
        { dersId: 'matematik', dogru: 17, yanlis: 10 },
      ],
    },
  },
  {
    ad: 'klavye: eğik çizgi ve tire',
    kip: 'deneme',
    sablon: 'tyt',
    adimlar: ['tr 31/4', 'mat 24-8', 'fen 11/5'],
    deneme: {
      dersler: [
        { dersId: 'turkce', dogru: 31, yanlis: 4 },
        { dersId: 'matematik', dogru: 24, yanlis: 8 },
      ],
      toplu: [{ grup: 'fen', dogru: 11, yanlis: 5 }],
    },
  },
  {
    ad: 'ders → yazıyla sonuç, iki kez',
    kip: 'deneme',
    sablon: 'tyt',
    adimlar: ['türkçe', 'otuz bir doğru', 'matematik', 'yirmi doğru sekiz yanlış'],
    deneme: {
      dersler: [
        { dersId: 'turkce', dogru: 31, yanlis: 0 },
        { dersId: 'matematik', dogru: 20, yanlis: 8 },
      ],
    },
  },
  {
    ad: 'kayıtlı derse dersi söylenmemiş sonuç bağlanmaz',
    kip: 'deneme',
    sablon: 'tyt',
    adimlar: ['matematik 20 doğru', { m: '3 yanlış', sorar: true }],
    deneme: { dersler: [{ dersId: 'matematik', dogru: 20, yanlis: 0 }] },
  },
  {
    ad: '“türkçe 30 doğru mu?” sorusuna tam cevap',
    kip: 'deneme',
    sablon: 'tyt',
    adimlar: ['eee türkçe otuz', 'otuz doğru beş yanlış'],
    deneme: { dersler: [{ dersId: 'turkce', dogru: 30, yanlis: 5 }] },
  },
  {
    ad: 'evet / hayır başka yok',
    kip: 'deneme',
    sablon: 'tyt',
    adimlar: ['türkçe 30 5', 'evet', 'matematik 20 5', 'hayır başka yok'],
    deneme: {
      dersler: [
        { dersId: 'turkce', dogru: 30, yanlis: 5 },
        { dersId: 'matematik', dogru: 20, yanlis: 5 },
      ],
    },
  },
  {
    ad: 'moral sözüyle toplu fen, ardından sosyal',
    kip: 'deneme',
    sablon: 'tyt',
    adimlar: ['fen kötü geçti 6 doğru 8 yanlış', 'sosyal 12 3'],
    deneme: {
      toplu: [
        { grup: 'fen', dogru: 6, yanlis: 8 },
        { grup: 'sosyal', dogru: 12, yanlis: 3 },
      ],
    },
  },
  {
    ad: 'sınav adlı toplam net, ardından dersler',
    kip: 'deneme',
    sablon: 'tyt',
    adimlar: ['tyt 80 net', 'türkçe 33 5', 'matematik 30 6'],
    deneme: {
      dersler: [
        { dersId: 'turkce', dogru: 33, yanlis: 5 },
        { dersId: 'matematik', dogru: 30, yanlis: 6 },
      ],
      toplamNet: 80,
    },
  },
]

describe('çok mesajlı sohbet senaryoları', () => {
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
      if ('kipDisi' in adim && adim.kipDisi) {
        if (!kipDisiYon.test(cevap)) hatalar.push(`${etiket}: kip dışı yönlendirme yok`)
        if (/anlayamadım/i.test(cevap)) hatalar.push(`${etiket}: kip dışı içerik "anlayamadım" aldı`)
        if (JSON.stringify(ozet(onceki)) !== JSON.stringify(ozet(sonraki))) hatalar.push(`${etiket}: kip dışı içerik kayda girdi`)
      } else if ('sorar' in adim && adim.sorar) {
        // Silme isteğinde Rabi silemez; soru sormadan işin yapıldığı yeri (✕) söyler.
        if (!/anlayamadım|\?|✕/.test(cevap)) hatalar.push(`${etiket}: anlamadığını söylemedi / sormadı / yeri söylemedi`)
        if (JSON.stringify(ozet(onceki)) !== JSON.stringify(ozet(sonraki))) hatalar.push(`${etiket}: belirsiz mesaj kaydı değiştirdi`)
      } else {
        if (/anlayamadım/i.test(cevap)) hatalar.push(`${etiket}: gereksiz "anlayamadım"`)
        if (kipDisiYon.test(cevap)) hatalar.push(`${etiket}: gereksiz kip dışı yönlendirme`)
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
