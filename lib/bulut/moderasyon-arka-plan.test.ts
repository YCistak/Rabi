import { beforeEach, describe, expect, it, vi } from 'vitest'

const jeton = vi.hoisted(() => ({ jetonuKaydet: vi.fn(async () => true), jetonuSil: vi.fn(async () => undefined) }))
vi.mock('./kablolama', () => ({
  istekBildirimiAl: async () => jeton,
  kimlikSaglayiciAl: async () => null,
  moderasyonServisiAl: async () => null,
}))
const profil = vi.hoisted(() => ({ var: true }))
vi.mock('./yerel-profil', () => ({ yerelProfilIpucu: { var: () => profil.var, herhangiVar: () => profil.var } }))

import { basarisiz } from './hata'
import { moderasyonuOku, moderasyonuSifirla, moderasyonuYaz } from './moderasyon'
import { istekJetonunuEsitle } from './moderasyon-arka-plan'
import { bosModerasyon } from './sozlesme/moderasyon'

beforeEach(() => {
  vi.clearAllMocks()
  profil.var = true
  moderasyonuSifirla()
})

describe('istek bildirimi jetonu askı durumuna uyar', () => {
  it('engelsiz hesapta yazılır', async () => {
    moderasyonuYaz('A', bosModerasyon, null)
    await istekJetonunuEsitle('A')
    expect(jeton.jetonuKaydet).toHaveBeenCalledWith('A')
    expect(jeton.jetonuSil).not.toHaveBeenCalled()
  })

  it('askıda ve zorunlu ad değişiminde silinir, yazılmaz', async () => {
    moderasyonuYaz('A', { ...bosModerasyon, askida: true }, null)
    await istekJetonunuEsitle('A')
    moderasyonuYaz('A', { ...bosModerasyon, adDegistirTarihi: 1000 }, 500)
    await istekJetonunuEsitle('A')
    expect(jeton.jetonuSil).toHaveBeenCalledTimes(2)
    expect(jeton.jetonuKaydet).not.toHaveBeenCalled()
  })

  it('durum okunamadıysa (çevrimdışı) engel yok sayılır', async () => {
    expect(await moderasyonuOku('A', { oku: async () => basarisiz('cevrimdisi', 'yok') })).toBe(false)
    await istekJetonunuEsitle('A')
    expect(jeton.jetonuKaydet).toHaveBeenCalledWith('A')
  })

  it('kullanıcı adı olmayan hesapta yazılmaz', async () => {
    profil.var = false
    await istekJetonunuEsitle('A')
    expect(jeton.jetonuKaydet).not.toHaveBeenCalled()
  })
})
