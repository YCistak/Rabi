import { OTURUM_UZUNLUGU } from './oturum'
import type { HaritaTur } from './tip'

type Kart = [basamak: number, sonrakiTur: number]
export type KelimeTekrari = { sonTur: number; kartlar: Map<string, Kart> }

const ARALIK = [1, 2, 5, 12, 25, 50] as const
const TEKRAR_KOTASI = 3
const YOGUN_TEKRAR_KOTASI = 5

export function kelimeTekrariOku(kayit: string | null): KelimeTekrari {
  const kartlar = new Map<string, Kart>()
  try {
    const veri = JSON.parse(kayit ?? 'null') as { sonTur?: number; kartlar?: unknown[] } | null
    const sonTur = veri?.sonTur
    if (typeof sonTur !== 'number' || !Number.isSafeInteger(sonTur) || sonTur < 0 || sonTur > 1_000_000_000) return { sonTur: 0, kartlar }
    for (const satir of Array.isArray(veri?.kartlar) ? veri.kartlar.slice(0, 10_000) : []) {
      if (!Array.isArray(satir) || satir.length !== 3) continue
      const [id, basamak, sonrakiTur] = satir
      if (typeof id === 'string' && /^[a-z]{2,23}$/.test(id) && Number.isInteger(basamak)
        && basamak >= 0 && basamak < ARALIK.length && Number.isSafeInteger(sonrakiTur)
        && sonrakiTur > 0 && sonrakiTur <= sonTur + ARALIK[ARALIK.length - 1]) kartlar.set(id, [basamak, sonrakiTur])
    }
    return { sonTur, kartlar }
  } catch {
    return { sonTur: 0, kartlar }
  }
}

export function kelimeTekrariYaz(veri: KelimeTekrari): string {
  return JSON.stringify({ sonTur: veri.sonTur, kartlar: [...veri.kartlar].map(([id, kart]) => [id, ...kart]) })
}

export function kelimeCevapla(veri: KelimeTekrari, id: string, tur: number, dogru: boolean) {
  const onceki = veri.kartlar.get(id)?.[0] ?? 0
  const basamak = dogru ? Math.min(onceki + 1, ARALIK.length - 1) : 0
  veri.kartlar.set(id, [basamak, tur + ARALIK[basamak]])
  veri.sonTur = Math.max(veri.sonTur, tur)
}

/** Tur sayısı esas alınır. Vadesi gelmeyen kart, tur doldurmak için öne çekilmez. */
export function kelimeOturumu(
  havuz: readonly HaritaTur[], veri: KelimeTekrari, rastgele: () => number = Math.random,
): HaritaTur[] {
  const tur = veri.sonTur + 1
  const yeni: HaritaTur[] = []
  const tekrar: { gorev: HaritaTur; kart: Kart }[] = []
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
