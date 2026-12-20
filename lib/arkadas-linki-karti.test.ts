import { afterEach, describe, expect, it, vi } from 'vitest'
import { kartDurumu, yenidenDenenir, type KartGirdisi } from './arkadas-linki-karti'
import { bekleyenArkadas } from './bekleyen-arkadas'

const tam: KartGirdisi = {
  cevrimici: true, oturumHazir: true, hesapVar: true, dogrulandi: true, askida: false, yeniAdGerek: false, kendiKodum: 'KLMN2345', linkKodu: 'ABCD2345', kisi: {},
}

describe('arkadaş linki kartı', () => {
  it.each<[string, Partial<KartGirdisi>, string]>([
    ['her şey tamam', {}, 'gonder'],
    ['çevrimdışı', { cevrimici: false }, 'bilgi'],
    ['oturum okunuyor', { oturumHazir: false, hesapVar: false }, 'bekle'],
    ['hesap yok', { hesapVar: false, dogrulandi: false, kendiKodum: undefined }, 'hesap'],
    ['e-posta doğrulanmamış', { dogrulandi: false, kendiKodum: undefined }, 'hesap'],
    ['askıda', { askida: true }, 'bilgi'],
    ['yeni ad gerek', { yeniAdGerek: true }, 'hesap'],
    ['profil okunuyor', { kendiKodum: undefined }, 'bekle'],
    ['kullanıcı adı yok', { kendiKodum: null }, 'hesap'],
    ['profil okunamadı', { kendiKodum: 'hata' }, 'bilgi'],
    ['kendi linki', { kendiKodum: 'ABCD2345', kisi: undefined }, 'bilgi'],
    ['arkadaş okunuyor', { kisi: undefined }, 'bekle'],
    ['silinmiş hesap', { kisi: 'yok' }, 'bilgi'],
    ['askıdaki arkadaş', { kisi: 'kapali' }, 'bilgi'],
  ])('%s', (_ad, g, tur) => expect(kartDurumu({ ...tam, ...g }).tur).toBe(tur))

  it('kesin cevapta düğme kalkar, ağ hatasında yeniden denenir', () => {
    expect(['zatenVar', 'bulunamadi', 'gecersiz'].map(yenidenDenenir)).toEqual([false, false, false])
    expect(['cevrimdisi', 'kota', 'bilinmeyen'].map(yenidenDenenir)).toEqual([true, true, true])
  })
})

describe('bekleyen arkadaş linki', () => {
  afterEach(() => vi.unstubAllGlobals())
  it('saklanır, 7 gün sonra ve bozuksa yok sayılır', () => {
    const depo = new Map<string, string>()
    vi.stubGlobal('window', {})
    vi.stubGlobal('localStorage', { getItem: (k: string) => depo.get(k) ?? null, setItem: (k: string, v: string) => void depo.set(k, v), removeItem: (k: string) => void depo.delete(k) })
    const b = { kod: 'ABCD2345', zaman: 1000, hesapBekliyor: true }
    bekleyenArkadas.yaz(b)
    expect(bekleyenArkadas.oku(2000)).toEqual(b)
    expect(bekleyenArkadas.oku(1000 + 8 * 86_400_000)).toBeNull()
    bekleyenArkadas.yaz({ ...b, kod: '<x>' })
    expect(bekleyenArkadas.oku(2000)).toBeNull()
    bekleyenArkadas.yaz(b)
    bekleyenArkadas.sil()
    expect(bekleyenArkadas.oku(2000)).toBeNull()
  })
})
