import type { HaritaParca, HaritaTur } from './tip'

export type HaritaCevabi = {
  secilen: readonly string[]
  eslesmeler: Readonly<Record<string, string>>
  sayilar: readonly (number | null)[]
}

export const ayniSira = <T>(a: readonly T[], b: readonly T[]) =>
  a.length === b.length && a.every((deger, i) => deger === b[i])

const ayniKume = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && new Set(a).size === a.length && a.every((id) => b.includes(id))

export function turCozulduMu(tur: HaritaTur, cevap: HaritaCevabi): boolean {
  switch (tur.tur) {
    case 'sec':
    case 'harita': return ayniKume(cevap.secilen, tur.dogru)
    case 'sirala': return ayniSira(cevap.secilen, tur.dogru)
    case 'esle': return tur.parcalar.every(({ id }) => cevap.eslesmeler[id] === tur.dogru[id])
    case 'sayi': return tur.alanlar.every(({ dogru }, i) => {
      const deger = cevap.sayilar[i]
      return typeof deger === 'number' && Number.isFinite(deger) && Math.abs(deger - dogru) < 1e-9
    })
  }
}

export function sayiyiOku(metin: string): number | null {
  const sade = metin.trim().replace(',', '.').replace(/^−/, '-')
  if (!/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(sade)) return null
  const sayi = Number(sade)
  return Number.isFinite(sayi) ? sayi : null
}

export function secimiDegistir(eski: string[], id: string, tekSecim = false): string[] {
  if (tekSecim) return eski[0] === id ? [] : [id]
  return eski.includes(id) ? eski.filter((x) => x !== id) : [...eski, id]
}

export function siradaTasi(eski: string[], id: string, hedef: string): string[] {
  const i = eski.indexOf(id)
  const j = eski.indexOf(hedef)
  if (i < 0 || j < 0 || i === j) return eski
  const yeni = [...eski]
  yeni.splice(i, 1)
  yeni.splice(j, 0, id)
  return yeni
}

export function karisikParcalar(parcalar: readonly HaritaParca[], donus: number): HaritaParca[] {
  const liste = [...parcalar]
  let tohum = donus >>> 0
  for (let i = liste.length - 1; i > 0; i--) {
    tohum = (Math.imul(tohum, 1664525) + 1013904223) >>> 0
    const j = Math.floor(tohum / 4294967296 * (i + 1))
    ;[liste[i], liste[j]] = [liste[j], liste[i]]
  }
  return liste
}

export function baslangicSirasi(tur: Extract<HaritaTur, { tur: 'sirala' }>, donus: number): string[] {
  const ids = karisikParcalar(tur.parcalar, donus).map(({ id }) => id)
  return ids.length > 1 && ayniSira(ids, tur.dogru) ? [...ids.slice(1), ids[0]] : ids
}

export function turCevabiMetni(tur: HaritaTur): string {
  switch (tur.tur) {
    case 'sayi': return tur.alanlar.map((a) => `${a.ad}: ${String(a.dogru).replace('.', ',')}`).join(' · ')
    case 'esle': return tur.parcalar.map((p) =>
      `${p.ad} → ${tur.hedefler.find((h) => h.id === tur.dogru[p.id])?.ad ?? ''}`).join(' · ')
    case 'harita': return tur.dogru.map((id) => tur.noktalar.find((p) => p.id === id)?.ad).join(' · ')
    default: return tur.dogru.map((id) => tur.parcalar.find((p) => p.id === id)?.ad).join(tur.tur === 'sirala' ? ' → ' : ' · ')
  }
}
