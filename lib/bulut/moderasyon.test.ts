import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { ModerasyonServisi } from './arayuzler/moderasyon'
import { basarisiz, tamam } from './hata'
import {
  GORULDU_ANAHTARI,
  adSecildiIsaretle,
  moderasyonuAl,
  moderasyonuOku,
  moderasyonuSifirla,
  moderasyonuYaz,
  yerelUyariGorulduDeposu,
} from './moderasyon'
import { bosModerasyon } from './sozlesme/moderasyon'

beforeEach(() => {
  const depo = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => depo.get(k) ?? null,
    setItem: (k: string, v: string) => void depo.set(k, v),
    removeItem: (k: string) => void depo.delete(k),
  })
  moderasyonuSifirla()
})

describe('moderasyon durumu', () => {
  it('okunmadan engel yok', () => {
    const g = moderasyonuAl()
    expect(g.okundu).toBe(false)
    expect(g.cevrimiciEngelli).toBe(false)
  })

  it('askı çevrimiçiyi kapatır; sıfırlayınca açılır (çıkış)', () => {
    moderasyonuYaz('A', { ...bosModerasyon, askida: true, askidaNedeni: 'Sahte hesap' }, null)
    expect(moderasyonuAl()).toMatchObject({ okundu: true, uid: 'A', askida: true, cevrimiciEngelli: true })
    moderasyonuSifirla()
    expect(moderasyonuAl().cevrimiciEngelli).toBe(false)
  })

  it('zorunlu ad değişimi, yeni ad seçilince istemci alanı silmeden biter', () => {
    moderasyonuYaz('A', { ...bosModerasyon, adDegistirTarihi: 1000 }, 500)
    expect(moderasyonuAl()).toMatchObject({ adDegistirmeZorunlu: true, cevrimiciEngelli: true })
    adSecildiIsaretle(2000)
    expect(moderasyonuAl()).toMatchObject({ adDegistirmeZorunlu: false, cevrimiciEngelli: false })
    // Yönetici tarihi hâlâ yerinde (belgeye dokunulmadı).
    expect(moderasyonuAl().durum.adDegistirTarihi).toBe(1000)
  })

  it('hesap yokken ad seçildi işareti bir şey yapmaz', () => {
    adSecildiIsaretle(5)
    expect(moderasyonuAl().uid).toBeNull()
  })

  it('servisten okur; hata olursa önceki durum kalır', async () => {
    const iyi: ModerasyonServisi = { oku: async () => tamam({ durum: { ...bosModerasyon, askida: true }, adDegisim: null }) }
    expect(await moderasyonuOku('A', iyi)).toBe(true)
    expect(moderasyonuAl().askida).toBe(true)
    const kotu: ModerasyonServisi = { oku: async () => basarisiz('cevrimdisi', 'Bağlantı yok') }
    expect(await moderasyonuOku('A', kotu)).toBe(false)
    expect(moderasyonuAl().askida).toBe(true)
  })
})

describe('uyarı görüldü kaydı (cihazda)', () => {
  it('hesap başına tarih tutar, siler', () => {
    expect(yerelUyariGorulduDeposu.oku('A')).toBeNull()
    yerelUyariGorulduDeposu.yaz('A', 100)
    yerelUyariGorulduDeposu.yaz('B', 200)
    expect(yerelUyariGorulduDeposu.oku('A')).toBe(100)
    yerelUyariGorulduDeposu.sil('A')
    expect(yerelUyariGorulduDeposu.oku('A')).toBeNull()
    expect(yerelUyariGorulduDeposu.oku('B')).toBe(200)
    yerelUyariGorulduDeposu.sil('B')
    expect(localStorage.getItem(GORULDU_ANAHTARI)).toBeNull()
  })

  it('bozuk kayıt çökertmez', () => {
    localStorage.setItem(GORULDU_ANAHTARI, '{bozuk')
    expect(yerelUyariGorulduDeposu.oku('A')).toBeNull()
    localStorage.setItem(GORULDU_ANAHTARI, '[1,2]')
    expect(yerelUyariGorulduDeposu.oku('A')).toBeNull()
  })
})
