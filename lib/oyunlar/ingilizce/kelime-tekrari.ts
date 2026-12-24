import type { KelimeSorusu } from './havuz'

/** Önceki harita sürümünün kayıt anahtarı değişmez. */
export const KELIME_TEKRAR_ANAHTARI = 'rabi-kelime-tekrari-v1:harita-ingilizce-kelime'

// Eski 10 soruluk kayıtları kaybetmeden yeni sonsuz akışa taşı.
const OTURUM_UZUNLUGU = 10

/** Sürüm 1 tur, sürüm 2 yanıtlanan soru sayısı kullanır. */
type Kart = [basamak: number, vade: number]
type Akis = { yeniSeri: number; yakin: string[] }
export type KelimeTekrari = { sonTur: number; kartlar: Map<string, Kart>; akis?: Akis }

const ARALIK = [1, 2, 5, 12, 25, 50] as const
const TEKRAR_KOTASI = 3
const YOGUN_TEKRAR_KOTASI = 5

// Son yanıt ile yeni soru arasındaki uzaklık; 4 = araya 3 soru girer.
const SORU_ARALIGI = [4, 14, 34, 74, 144, 304] as const
const KART_SINIRI = 10_000
const YAKIN_SINIRI = 3
const YENI_ADAY_SINIRI = 100
const KIMLIK = /^(?:[a-z]{2,23}|ing-(?:cumle|gramer)-[a-z0-9-]{1,48})$/
const AKIS_YENI_SINIRI = 2

export function kelimeTekrariOku(kayit: string | null): KelimeTekrari {
  const kartlar = new Map<string, Kart>()
  try {
    const veri = JSON.parse(kayit ?? 'null') as {
      surum?: number; sonTur?: number; kartlar?: unknown[]; yeniSeri?: number; yakin?: unknown[]
    } | null
    const sonTur = veri?.sonTur
    const soruBirimi = veri?.surum === 2
    const enUzunAralik = soruBirimi ? SORU_ARALIGI[SORU_ARALIGI.length - 1] : ARALIK[ARALIK.length - 1]
    if (typeof sonTur !== 'number' || !Number.isSafeInteger(sonTur) || sonTur < 0
      || sonTur > (soruBirimi ? 1_000_000_000_000 : 1_000_000_000)) return { sonTur: 0, kartlar }
    for (const satir of Array.isArray(veri?.kartlar) ? veri.kartlar.slice(0, KART_SINIRI) : []) {
      if (!Array.isArray(satir) || satir.length !== 3) continue
      const [id, basamak, sonrakiTur] = satir
      if (typeof id === 'string' && KIMLIK.test(id) && Number.isInteger(basamak)
        && basamak >= 0 && basamak < ARALIK.length && Number.isSafeInteger(sonrakiTur)
        && sonrakiTur > 0 && sonrakiTur <= sonTur + enUzunAralik) kartlar.set(id, [basamak, sonrakiTur])
    }
    if (!soruBirimi) return { sonTur, kartlar }
    const yeniSeri = veri?.yeniSeri
    const yakin = Array.isArray(veri?.yakin)
      ? veri.yakin.slice(-YAKIN_SINIRI).filter((id): id is string => typeof id === 'string' && kartlar.has(id))
      : []
    return {
      sonTur, kartlar,
      akis: { yakin, yeniSeri: typeof yeniSeri === 'number' && Number.isInteger(yeniSeri)
        && yeniSeri >= 0 && yeniSeri <= AKIS_YENI_SINIRI ? yeniSeri : 0 },
    }
  } catch {
    return { sonTur: 0, kartlar }
  }
}

export function kelimeTekrariYaz(veri: KelimeTekrari): string {
  return JSON.stringify({
    ...(veri.akis ? { surum: 2, yeniSeri: veri.akis.yeniSeri, yakin: veri.akis.yakin } : {}),
    sonTur: veri.sonTur, kartlar: [...veri.kartlar].slice(-KART_SINIRI).map(([id, kart]) => [id, ...kart]),
  })
}

export function kelimeCevapla(veri: KelimeTekrari, id: string, tur: number, dogru: boolean) {
  const onceki = veri.kartlar.get(id)?.[0] ?? 0
  const basamak = dogru ? Math.min(onceki + 1, ARALIK.length - 1) : 0
  veri.kartlar.set(id, [basamak, tur + ARALIK[basamak]])
  veri.sonTur = Math.max(veri.sonTur, tur)
}

/** İlk sonsuz akış açılışında eski tur sayılarını yaklaşık soru konumuna çevirir. */
function akisiBaslat(veri: KelimeTekrari): Akis {
  if (veri.akis) return veri.akis
  veri.sonTur *= OTURUM_UZUNLUGU
  for (const [id, [basamak, vade]] of veri.kartlar) {
    const ilkSoru = (vade - 1) * OTURUM_UZUNLUGU + 1
    veri.kartlar.set(id, [basamak, Math.min(ilkSoru, veri.sonTur + SORU_ARALIGI[SORU_ARALIGI.length - 1])])
  }
  return veri.akis = { yeniSeri: 0, yakin: [] }
}

/** Saat yalnızca bir cevap verildiğinde ilerler; ekranı açıp kapatmak süre sayılmaz. */
export function kelimeAkisCevapla(veri: KelimeTekrari, id: string, dogru: boolean): void {
  if (!KIMLIK.test(id)) return
  const akis = akisiBaslat(veri)
  const kart = veri.kartlar.get(id)
  const basamak = dogru ? Math.min((kart?.[0] ?? 0) + 1, SORU_ARALIGI.length - 1) : 0
  veri.sonTur++
  // Bir üst sınırda, en uzun zamandır cevap verilmemiş kaydı at.
  veri.kartlar.delete(id)
  veri.kartlar.set(id, [basamak, veri.sonTur + SORU_ARALIGI[basamak]])
  while (veri.kartlar.size > KART_SINIRI) {
    const ilk = veri.kartlar.keys().next().value
    if (ilk === undefined) break
    veri.kartlar.delete(ilk)
  }
  akis.yakin = [...akis.yakin, id].slice(-YAKIN_SINIRI)
  akis.yeniSeri = kart ? 0 : Math.min(AKIS_YENI_SINIRI, akis.yeniSeri + 1)
}

type Aday = { gorev: KelimeSorusu; kart: Kart }
function onceGelen(eski: Aday | undefined, gorev: KelimeSorusu, kart: Kart): Aday {
  return !eski || kart[1] < eski.kart[1] || (kart[1] === eski.kart[1] && kart[0] < eski.kart[0])
    ? { gorev, kart } : eski
}

/**
 * Yeni sorularla vadeli tekrarları dengeler. Vade dolmadan tekrar, yalnızca
 * hiç yeni/vadesi gelmiş kart kalmadığında akışı açık tutmak için yapılır.
 */
export function kelimeSiradaki(
  havuz: readonly KelimeSorusu[], veri: KelimeTekrari, rastgele: () => number = Math.random,
): KelimeSorusu | undefined {
  const akis = akisiBaslat(veri)
  const son = akis.yakin[akis.yakin.length - 1]
  const sira = veri.sonTur + 1
  const yeni: KelimeSorusu[] = []
  let vadesiGelen: Aday | undefined
  let vadesiGelenYanlis: Aday | undefined
  let bekleyen: Aday | undefined
  let yakinBekleyen: Aday | undefined
  let sonGorev: KelimeSorusu | undefined
  for (const gorev of havuz) {
    const id = gorev.kimlik
    if (!id || !KIMLIK.test(id)) continue
    if (id === son) {
      sonGorev ??= gorev
      continue
    }
    const kart = veri.kartlar.get(id)
    if (!kart) {
      if (yeni.length < YENI_ADAY_SINIRI) yeni.push(gorev)
    } else if (akis.yakin.includes(id)) {
      yakinBekleyen = onceGelen(yakinBekleyen, gorev, kart)
    } else {
      if (kart[1] <= sira) {
        vadesiGelen = onceGelen(vadesiGelen, gorev, kart)
        if (kart[0] === 0) vadesiGelenYanlis = onceGelen(vadesiGelenYanlis, gorev, kart)
      }
      bekleyen = onceGelen(bekleyen, gorev, kart)
    }
  }
  if (yeni.length === 0) return (vadesiGelen ?? bekleyen ?? yakinBekleyen)?.gorev ?? sonGorev
  // İki yeni karttan sonra en eski vadeye öncelik vererek birikmiş doğru
  // kartların aç kalmasını önle. Tek yeni karttan sonra yalnızca yanlış dönebilir.
  if (akis.yeniSeri >= AKIS_YENI_SINIRI && vadesiGelen) return vadesiGelen.gorev
  if (akis.yeniSeri > 0 && vadesiGelenYanlis) return vadesiGelenYanlis.gorev
  const indis = Math.max(0, Math.min(yeni.length - 1, Math.floor(rastgele() * yeni.length)))
  return yeni[indis]
}

/** Tur sayısı esas alınır. Vadesi gelmeyen kart, tur doldurmak için öne çekilmez. */
export function kelimeOturumu(
  havuz: readonly KelimeSorusu[], veri: KelimeTekrari, rastgele: () => number = Math.random,
): KelimeSorusu[] {
  const tur = veri.sonTur + 1
  const yeni: KelimeSorusu[] = []
  const tekrar: { gorev: KelimeSorusu; kart: Kart }[] = []
  for (const gorev of havuz) {
    const id = gorev.kimlik
    if (!id) continue
    const kart = veri.kartlar.get(id)
    if (!kart) {
      if (yeni.length < 100) yeni.push(gorev)
    } else if (kart[1] <= tur) tekrar.push({ gorev, kart })
  }
  tekrar.sort((a, b) => a.kart[1] - b.kart[1] || a.kart[0] - b.kart[0])
  // Bir önceki turdaki yanlışlara yer ayır; birikmiş tekrarları da aç bırakma.
  const yanlislar = tekrar.filter(({ kart }) => kart[0] === 0)
  const secilen = new Set([
    ...(yeni.length > 0 ? yanlislar.slice(0, 2) : []),
    ...tekrar,
  ])
  const kota = yeni.length === 0 ? OTURUM_UZUNLUGU
    : tekrar.length >= 12 ? YOGUN_TEKRAR_KOTASI : TEKRAR_KOTASI
  const inceleme = [...secilen].slice(0, kota)
    .map(({ gorev }) => gorev)
  const ilk = karistir(yeni, rastgele).slice(0, OTURUM_UZUNLUGU - inceleme.length)
  // Başlangıçta birden fazla tekrar üst üste yığılmasın.
  for (let i = 0; i < inceleme.length; i++) {
    ilk.splice(Math.floor((i + 1) * (ilk.length + 1) / (inceleme.length + 1)), 0, inceleme[i])
  }
  return ilk
}

function karistir<T>(liste: T[], rastgele: () => number): T[] {
  for (let i = liste.length - 1; i > 0; i--) {
    const j = Math.floor(rastgele() * (i + 1))
    ;[liste[i], liste[j]] = [liste[j], liste[i]]
  }
  return liste
}
