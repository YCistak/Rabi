import { cizimAnahtari } from './cizim'
import type { Deneme, YanlisSoru } from './types'

export type SoruDenemesi = NonNullable<YanlisSoru['deneme']>
export type SoruResimleri = Pick<YanlisSoru, 'resimId' | 'cozumResimId' | 'yalnizCozum'>
export type SoruKaynagi = 'hepsi' | 'ders' | 'deneme'

export function soruResimleriniBelirle(soru?: string, cozum?: string): SoruResimleri | null {
  if (soru) return cozum ? { resimId: soru, cozumResimId: cozum } : { resimId: soru }
  return cozum ? { resimId: cozum, yalnizCozum: true } : null
}

export function soruFotografKimlikleri(soru: SoruResimleri): string[] {
  return [soru.resimId, soru.cozumResimId].filter((id): id is string => typeof id === 'string' && id !== '')
}

export function soruResimAnahtarlari(soru: SoruResimleri): string[] {
  return soruFotografKimlikleri(soru).flatMap((id) => [id, cizimAnahtari(id)])
}

export function kayitliSoruDenemesi(soru: Pick<YanlisSoru, 'deneme'>): SoruDenemesi | undefined {
  const d = soru.deneme
  return d && typeof d.id === 'string' && d.id && typeof d.ad === 'string' && typeof d.tarih === 'string'
    ? d : undefined
}

export function soruDenemesi(soru: Pick<YanlisSoru, 'deneme'>, denemeler: SoruDenemesi[]): SoruDenemesi | undefined {
  const kayit = kayitliSoruDenemesi(soru)
  return kayit && (denemeler.find((d) => d.id === kayit.id) ?? kayit)
}

export function denemeBilgisi(deneme: SoruDenemesi | Deneme): SoruDenemesi {
  return { id: deneme.id, ad: deneme.ad, tarih: deneme.tarih }
}

export function kaynaklaSuz(sorular: YanlisSoru[], kaynak: SoruKaynagi): YanlisSoru[] {
  return sorular.filter((soru) =>
    kaynak === 'hepsi' || (kaynak === 'deneme' ? Boolean(kayitliSoruDenemesi(soru)) : !kayitliSoruDenemesi(soru)),
  )
}

/** Yedeğin yalnızca bir fotoğrafı varsa kartı, kalan fotoğrafıyla koru. */
export function mevcutSoruResimleri(soru: SoruResimleri, varMi: (id: string) => boolean): SoruResimleri | null {
  const birincil = typeof soru.resimId === 'string' && varMi(soru.resimId) ? soru.resimId : undefined
  const ikincil = typeof soru.cozumResimId === 'string' && varMi(soru.cozumResimId) ? soru.cozumResimId : undefined
  return soru.yalnizCozum === true
    ? soruResimleriniBelirle(undefined, birincil ?? ikincil)
    : soruResimleriniBelirle(birincil, ikincil)
}

/** Fotoğrafları ancak soru kaydı kalıcı olarak silindiyse temizlemeye aday göster. */
export function soruSilmeSonrasiResimler(
  soruId: string,
  kaydet: (guncelle: (onceki: YanlisSoru[]) => YanlisSoru[]) => boolean,
): string[] | null {
  let anahtarlar: string[] = []
  const kaydedildi = kaydet((onceki) => {
    const silinenler = onceki.filter((s) => s.id === soruId)
    if (!silinenler.length) return onceki
    const kalan = onceki.filter((s) => s.id !== soruId)
    const kullanilan = new Set(kalan.flatMap(soruResimAnahtarlari))
    anahtarlar = [...new Set(silinenler.flatMap(soruResimAnahtarlari))].filter((id) => !kullanilan.has(id))
    return kalan
  })
  return kaydedildi ? anahtarlar : null
}
