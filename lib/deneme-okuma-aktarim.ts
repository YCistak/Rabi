import type { OkunanDers } from './deneme-okuma'
import type { SablonGrubu } from './toplu-grup'
import type { TopluGrup } from './types'

type Giris = { dogru: string; yanlis: string }

export type DenemeOkumaAktarimi = {
  dersler: OkunanDers[]
  korunacakGruplar: TopluGrup[]
  ayrilacakGruplar: TopluGrup[]
  mevcutDegisecek: boolean
}

function dolu(giris: Giris | undefined): giris is Giris {
  return giris !== undefined && (giris.dogru !== '' || giris.yanlis !== '')
}

/** Toplu sonuç, grubun tamamı okunana kadar ders değerleriyle değiştirilmez. */
export function denemeOkumaAktariminiHazirla(
  okunanlar: readonly OkunanDers[],
  dersIdleri: readonly string[],
  gruplar: readonly SablonGrubu[],
  toplu: Partial<Record<TopluGrup, Giris>>,
  girisler: Partial<Record<string, Giris>>,
): DenemeOkumaAktarimi {
  const gecerliDersler = new Set(dersIdleri)
  const okunan = new Map(okunanlar.filter((d) => gecerliDersler.has(d.dersId)).map((d) => [d.dersId, d]))
  const korunacakGruplar: TopluGrup[] = []
  const ayrilacakGruplar: TopluGrup[] = []
  const korunacakDersler = new Set<string>()

  for (const grup of gruplar) {
    if (!dolu(toplu[grup.grup]) || !grup.dersIdleri.some((id) => okunan.has(id))) continue
    if (grup.dersIdleri.every((id) => okunan.has(id))) ayrilacakGruplar.push(grup.grup)
    else {
      korunacakGruplar.push(grup.grup)
      for (const id of grup.dersIdleri) korunacakDersler.add(id)
    }
  }

  const dersler = [...okunan.values()].filter((d) => !korunacakDersler.has(d.dersId))
  return {
    dersler,
    korunacakGruplar,
    ayrilacakGruplar,
    mevcutDegisecek: ayrilacakGruplar.length > 0 || dersler.some((d) => {
      const eski = girisler[d.dersId]
      return dolu(eski) && (eski.dogru !== String(d.dogru) || eski.yanlis !== String(d.yanlis))
    }),
  }
}
