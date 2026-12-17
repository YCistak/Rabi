import { describe, expect, it } from 'vitest'
import { gorevGoruldu, gorevKimligi, OTURUM_UZUNLUGU, oturumHazirla } from './oturum'
import { baslangicSirasi } from './tur'
import type { HaritaTur } from './tip'

const havuzOlustur = (n: number): HaritaTur[] => Array.from({ length: n }, (_, i) => ({
  tur: 'sayi',
  soru: `İşlem ${i + 1}`,
  aciklama: 'Açıklama',
  zorluk: ([3, 1, 2] as const)[i % 3],
  alanlar: [{ ad: 'Sonuç', min: 0, max: n, dogru: i }],
}))
const kimlikler = (havuz: HaritaTur[]) => havuz.map(gorevKimligi)
const sabit = () => 0.5

describe('Tekrar oynanabilir harita oyunları', () => {
  it('kısa oturum seçer, aynı soruyu aynı turda iki defa vermez ve güçlüğü yükseltir', () => {
    const havuz = havuzOlustur(30)
    const tur = oturumHazirla([...havuz, havuz[0]], [], sabit)
    expect(tur).toHaveLength(OTURUM_UZUNLUGU)
    expect(new Set(kimlikler(tur)).size).toBe(tur.length)
    expect(tur.map((g) => g.zorluk)).toEqual(tur.map((g) => g.zorluk).sort())
  })

  it('yeniden girince görülmemiş soruları öne alır', () => {
    const havuz = havuzOlustur(30)
    let gecmis: string[] = []
    for (let i = 0; i < 3; i++) {
      const kimlik = kimlikler(oturumHazirla(havuz, gecmis, sabit))
      expect(kimlik.some((id) => gecmis.includes(id))).toBe(false)
      gecmis = [...gecmis, ...kimlik]
    }
    expect(gecmis).toHaveLength(havuz.length)
  })

  it('havuz bittiğinde son sorular yerine en eski soruları seçer', () => {
    const havuz = havuzOlustur(21)
    const gecmis = kimlikler(havuz)
    const tur = kimlikler(oturumHazirla(havuz, gecmis, sabit))
    expect(new Set(tur)).toEqual(new Set(gecmis.slice(0, OTURUM_UZUNLUGU)))
  })

  it('yarım bırakılan turdan sadece gösterilen soruyu kaydeder', () => {
    const havuz = havuzOlustur(11)
    const tur = oturumHazirla(havuz, [], sabit)
    const ilk = gorevKimligi(tur[0])
    const gecmis = gorevGoruldu([], ilk, havuz.length)
    expect(gecmis).toEqual([ilk])
    expect(kimlikler(oturumHazirla(havuz, gecmis, sabit))).not.toContain(ilk)
  })

  it('sıralama kartları yalnızca kaydırılmaz ve doğru sırada başlamaz', () => {
    const ids = ['a', 'b', 'c', 'd', 'e']
    const soru = { tur: 'sirala', soru: 'Sırala', aciklama: 'Açıklama', dogru: ids, parcalar: ids.map((id) => ({ id, ad: id })) } as const
    const permutasyonlar = Array.from({ length: 40 }, (_, i) => baslangicSirasi(soru, Math.imul(i, 2654435761)))
    expect(new Set(permutasyonlar.map((sira) => sira.join(''))).size).toBeGreaterThan(ids.length)
    for (const sira of permutasyonlar) {
      expect([...sira].sort()).toEqual(ids)
      expect(sira).not.toEqual(ids)
    }
  })

  it('aynı soruyu yeniden görünce eskisini kayıttan kaldırır', () => {
    expect(gorevGoruldu(['a', 'b', 'c'], 'b', 2)).toEqual(['c', 'b'])
  })
})
