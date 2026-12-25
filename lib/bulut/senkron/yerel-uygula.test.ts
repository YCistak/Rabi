import { describe, expect, it } from 'vitest'
import { ANAHTARLAR } from '../../depo'
import { yerelUygulayiciOlustur } from './yerel-uygula'

function saklamaOlustur(baslangic: Record<string, unknown>) {
  const m = new Map<string, string>(Object.entries(baslangic).map(([k, v]) => [k, JSON.stringify(v)]))
  return {
    m,
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
  }
}

describe('geri yüklemenin yerel tarafı', () => {
  it('önce eski hâli saklar, sonra yedek yolundan yazar; fotoğrafı olmayan yanlış soru elenir', async () => {
    const saklama = saklamaOlustur({
      [ANAHTARLAR.ayarlar]: { ad: 'Cihaz', gunlukHedef: 300 },
      [ANAHTARLAR.oyunModu]: 'turbo',
      [ANAHTARLAR.kaynakTakibi]: [],
    })
    const saklanan: Array<Record<string, string | null>> = []
    const uygula = yerelUygulayiciOlustur({
      saklama,
      oncekiniSakla: async (k) => void saklanan.push(k.degerler),
      resimVarMi: async (id) => id === 'var',
    })
    const s = await uygula({
      ayarlar: { ad: 'Bulut', gunlukHedef: 150, buYilSinif: 11 },
      yanlisSorular: [
        { id: 'y1', ders: 'mat', tarih: '2026-01-01', resimId: 'var', cozuldu: false },
        { id: 'y2', ders: 'mat', tarih: '2026-01-02', resimId: 'yok', cozuldu: false },
      ],
      denemeler: [{ id: 'd', sablonId: 'tyt', ad: 'D', tarih: '2026-01-01', sonuclar: [] }],
    })
    expect(s.elenenYanlisSoru).toBe(1)
    expect(saklanan[0][ANAHTARLAR.ayarlar]).toContain('Cihaz')
    const ayarlar = JSON.parse(saklama.m.get(ANAHTARLAR.ayarlar) as string)
    expect(ayarlar.ad).toBe('Bulut')
    expect(JSON.parse(saklama.m.get(ANAHTARLAR.yanlisSorular) as string).map((y: { id: string }) => y.id)).toEqual(['y1'])
    expect(JSON.parse(saklama.m.get(ANAHTARLAR.denemeler) as string)).toHaveLength(1)
    // Cihaza özgü tercih dokunulmadı.
    expect(saklama.m.get(ANAHTARLAR.oyunModu)).toBe('"turbo"')
  })

  it('eski hâl saklanamazsa hiçbir şey yazılmaz', async () => {
    const saklama = saklamaOlustur({ [ANAHTARLAR.ayarlar]: { ad: 'Cihaz' } })
    const uygula = yerelUygulayiciOlustur({
      saklama,
      oncekiniSakla: async () => {
        throw new Error('IndexedDB yok')
      },
      resimVarMi: async () => true,
    })
    await expect(uygula({ ayarlar: { ad: 'Bulut' } })).rejects.toThrow()
    expect(saklama.m.get(ANAHTARLAR.ayarlar)).toContain('Cihaz')
  })
})

describe('geri yükleme hazırlanırken yeni yerel kayıt', () => {
  const yeniDeneme = { id: 'yeni', sablonId: 'tyt', ad: 'Yeni deneme', tarih: '2026-01-03', sonuclar: [] }
  const bulutDeneme = { id: 'bulut', sablonId: 'tyt', ad: 'Buluttaki deneme', tarih: '2026-01-01', sonuclar: [] }

  it.each(['yedek', 'fotoğraf'] as const)('%s beklenirken yapılan değişim eski görüntüyle ezilmez', async (adim) => {
    const saklama = saklamaOlustur({ [ANAHTARLAR.ayarlar]: { ad: 'Cihaz' }, [ANAHTARLAR.denemeler]: [] })
    const denemeEkle = () => saklama.setItem(ANAHTARLAR.denemeler, JSON.stringify([yeniDeneme]))
    const uygula = yerelUygulayiciOlustur({
      saklama,
      oncekiniSakla: async () => { if (adim === 'yedek') denemeEkle() },
      resimVarMi: async () => {
        if (adim === 'fotoğraf') denemeEkle()
        return true
      },
    })
    await expect(uygula({
      ayarlar: { ad: 'Bulut' },
      denemeler: [bulutDeneme],
      yanlisSorular: [{ id: 'y1', ders: 'mat', tarih: '2026-01-02', resimId: 'r1', cozuldu: false }],
    })).rejects.toMatchObject({ kod: 'cakisma' })
    expect(JSON.parse(saklama.getItem(ANAHTARLAR.denemeler)!)).toEqual([yeniDeneme])
    expect(JSON.parse(saklama.getItem(ANAHTARLAR.ayarlar)!)).toEqual({ ad: 'Cihaz' })
  })
})
