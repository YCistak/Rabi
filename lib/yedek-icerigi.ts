import { cizimAnahtari } from './cizim'
import type { Yedek } from './types'
import { yeniId } from './utils'

/** Fotoğrafı ve varsa çizimini birlikte, mevcut dosyaya dokunmayacak kimliğe taşı. */
export function yedekResimleriniAyir(yedek: Yedek, kok = `yedek-${Date.now()}-${yeniId()}`): Yedek {
  const resimler = yedek.resimler ?? {}
  const yeniResimler: [string, string][] = []
  const kimlikler = new Map<string, string>()
  const yanlisSorular = yedek.yanlisSorular.flatMap((soru) => {
    if (!soru || typeof soru.resimId !== 'string') return []
    const kaynak = resimler[soru.resimId]
    if (typeof kaynak !== 'string') return []
    let yeni = kimlikler.get(soru.resimId)
    if (!yeni) {
      yeni = `${kok}-${kimlikler.size}`
      kimlikler.set(soru.resimId, yeni)
      yeniResimler.push([yeni, kaynak])
      const cizim = resimler[cizimAnahtari(soru.resimId)]
      if (typeof cizim === 'string') yeniResimler.push([cizimAnahtari(yeni), cizim])
    }
    return [{ ...soru, resimId: yeni }]
  })
  return { ...yedek, yanlisSorular, resimler: Object.fromEntries(yeniResimler) }
}
