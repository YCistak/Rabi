import { afterEach, describe, expect, it, vi } from 'vitest'
import { ANAHTARLAR, paylasilanDepoyuGuncelle } from './depo'
import { ROZETLER, rozetleriKaydet } from './rozetler'
import type { KazanilanRozet } from './types'

const TARIH = '2026-12-26'
const adaylar = ROZETLER.filter((r) => ['deneme-10', 'deneme-25'].includes(r.id))

function cihaz(ilk: KazanilanRozet[] = []) {
  let ham = JSON.stringify(ilk)
  let hata = false
  const yaz = vi.fn((_anahtar: string, deger: string) => {
    if (hata) throw new Error('QuotaExceededError')
    ham = deger
  })
  vi.stubGlobal('localStorage', { getItem: () => ham, setItem: yaz })
  return {
    kaydet: (islem: (onceki: KazanilanRozet[]) => KazanilanRozet[]) =>
      paylasilanDepoyuGuncelle(ANAHTARLAR.rozetler, [] as KazanilanRozet[], islem).degisti,
    oku: () => JSON.parse(ham) as KazanilanRozet[],
    hata: (deger: boolean) => { hata = deger },
    yaz,
  }
}

afterEach(() => vi.unstubAllGlobals())

describe('gerçek rozet kazanımı', () => {
  it('yazım başarısızsa kutlamaz, sonraki başarılı kontrolde hepsini bir kez kaydeder', () => {
    const depo = cihaz()
    depo.hata(true)
    expect(rozetleriKaydet(adaylar, TARIH, depo.kaydet)).toEqual([])
    expect(depo.oku()).toEqual([])
    depo.hata(false)
    expect(rozetleriKaydet(adaylar, TARIH, depo.kaydet).map((r) => r.id)).toEqual(['deneme-25'])
    expect(depo.oku()).toEqual(adaylar.map((r) => ({ rozetId: r.id, tarih: TARIH })))
    expect(rozetleriKaydet(adaylar, TARIH, depo.kaydet)).toEqual([])
    expect(depo.yaz).toHaveBeenCalledTimes(2)
  })

  it('eski ekranda olmayan, depoda bulunan rozetin eski tarihini korur', () => {
    const eski = { rozetId: 'deneme-25', tarih: '2026-12-01' }
    const depo = cihaz([eski])
    expect(rozetleriKaydet(adaylar, TARIH, depo.kaydet).map((r) => r.id)).toEqual(['deneme-10'])
    expect(depo.oku()).toEqual([eski, { rozetId: 'deneme-10', tarih: TARIH }])
  })

  it('hiç aday yoksa depoya erişmez', () => {
    const kaydet = vi.fn()
    expect(rozetleriKaydet([], TARIH, kaydet)).toEqual([])
    expect(kaydet).not.toHaveBeenCalled()
  })

  it('bozuk depo içeriğini silmez ve kutlama göndermez', () => {
    const yaz = vi.fn()
    vi.stubGlobal('localStorage', { getItem: () => '[yarım', setItem: yaz })
    expect(rozetleriKaydet(adaylar, TARIH, (islem) =>
      paylasilanDepoyuGuncelle(ANAHTARLAR.rozetler, [] as KazanilanRozet[], islem).degisti,
    )).toEqual([])
    expect(yaz).not.toHaveBeenCalled()
  })
})
