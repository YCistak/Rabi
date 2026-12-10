import { describe, expect, it } from 'vitest'
import paket from '../package.json'
import { YENILIKLER, YENILIKLER_ETIKETI, YENILIKLER_SURUMU, surumEtiketi } from './yenilikler'

describe('yenilikler', () => {
  it('sürüm yazısı uygulamanın sürümünden gelir, sondaki .0 düşer', () => {
    expect(surumEtiketi('2.0.0')).toBe('2.0')
    expect(surumEtiketi('2.1.0')).toBe('2.1')
    expect(surumEtiketi('2.0.3')).toBe('2.0.3')
    expect(surumEtiketi('2.10.0')).toBe('2.10')
    expect(YENILIKLER_ETIKETI).toBe(surumEtiketi(paket.version))
  })

  /*
    Hatırlatıcı: `npm run surum -- 2.1.0` ile yeni ana/ara sürüme geçildiğinde
    bu test düşer. Kartları o sürümde gelenlere göre yeniden yaz ve
    `YENILIKLER_SURUMU`nu o sürüme çek. Hata düzeltme sürümü (2.0.1) düşürmez.
  */
  it('kartlar uygulamanın ana.ara sürümü için yazılmış', () => {
    const anaAra = (s: string) => s.split('.').slice(0, 2).join('.')
    expect(
      anaAra(YENILIKLER_SURUMU),
      `Uygulama ${paket.version} ama yenilik kartları ${YENILIKLER_SURUMU} için: lib/yenilikler.ts'teki kartları bu sürüme göre yeniden yaz.`,
    ).toBe(anaAra(paket.version))
  })

  it('her kartın başlığı ve açıklaması dolu', () => {
    expect(YENILIKLER.length).toBeGreaterThan(0)
    for (const y of YENILIKLER) {
      expect(y.baslik.trim()).not.toBe('')
      expect(y.aciklama.trim()).not.toBe('')
    }
  })
})
