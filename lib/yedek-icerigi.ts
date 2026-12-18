import { cizimAnahtari } from './cizim'
import type { Yedek } from './types'
import { mevcutSoruResimleri } from './yanlis-soru-kaynak'
import { yeniId } from './utils'

/** Fotoğrafı ve varsa çizimini birlikte, mevcut dosyaya dokunmayacak kimliğe taşı. */
export function yedekResimleriniAyir(yedek: Yedek, kok = `yedek-${Date.now()}-${yeniId()}`): Yedek {
  const resimler = yedek.resimler ?? {}
  const yeniResimler: [string, string][] = []
  const kimlikler = new Map<string, string>()
  const tasi = (id: string): string => {
    const onceki = kimlikler.get(id)
    if (onceki) return onceki
    const yeni = `${kok}-${kimlikler.size}`
    kimlikler.set(id, yeni)
    yeniResimler.push([yeni, resimler[id]])
    const cizim = resimler[cizimAnahtari(id)]
    if (typeof cizim === 'string') yeniResimler.push([cizimAnahtari(yeni), cizim])
    return yeni
  }
  const yanlisSorular = yedek.yanlisSorular.flatMap((soru) => {
    if (!soru) return []
    const kalan = mevcutSoruResimleri(soru, (id) => Object.hasOwn(resimler, id) && typeof resimler[id] === 'string')
    if (!kalan) return []
    const { cozumResimId: _cozum, yalnizCozum: _yalniz, ...diger } = soru
    return [{
      ...diger,
      ...kalan,
      resimId: tasi(kalan.resimId),
      ...(kalan.cozumResimId && { cozumResimId: tasi(kalan.cozumResimId) }),
    }]
  })
  return { ...yedek, yanlisSorular, resimler: Object.fromEntries(yeniResimler) }
}
