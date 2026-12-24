import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useGeriBildirim } from './geri-bildirim-kolu'
import type { GeriBildirim } from './geri-bildirim'

const { kaliciGuncelle, listeyiYaz, gonder } = vi.hoisted(() => ({
  kaliciGuncelle: vi.fn<(islem: (liste: GeriBildirim[]) => GeriBildirim[]) => boolean>(),
  listeyiYaz: vi.fn(),
  gonder: vi.fn(),
}))

vi.mock('react', () => ({
  useState: (olustur: () => unknown) => [olustur(), vi.fn()],
  useRef: (deger: unknown) => ({ current: deger }),
  useMemo: (hesapla: () => unknown) => hesapla(),
  useCallback: (islem: unknown) => islem,
  useEffect: () => {},
  useLayoutEffect: () => {},
}))
vi.mock('./depo', () => ({
  ANAHTARLAR: { geriBildirimler: 'rabi-geri-bildirimler' },
  useYerelDepo: () => [[], listeyiYaz, true, kaliciGuncelle],
}))
vi.mock('./gorunurluk', () => ({ useUygulamaGorunur: () => true }))
vi.mock('./bildirim-gunu', () => ({
  useBildirimGunu: () => '2026-12-21',
  bildirimYenilenmeYazisi: () => '',
}))
vi.mock('./hata-gonder', () => ({ geriBildirimleriGonder: gonder }))

describe('geri bildirimin cihaz kuyruğuna alınması', () => {
  beforeEach(() => vi.resetAllMocks())

  it('yazım başarısızsa beklemeye alındığını söylemez ve göndermez', async () => {
    kaliciGuncelle.mockReturnValue(false)
    const sonuc = await useGeriBildirim().onGonder('hata', 'Ekran açılırken takılıyor.')
    expect(sonuc).toBe('kaydedilemedi')
    expect(gonder).not.toHaveBeenCalled()
    expect(listeyiYaz).not.toHaveBeenCalled()
  })

  it('tekrar denendiğinde kalıcı kuyruğa bir kez yazar, bağlantı yoksa bekler', async () => {
    let saklanan: GeriBildirim[] = []
    kaliciGuncelle.mockReturnValueOnce(false).mockImplementation((islem) => {
      saklanan = islem(saklanan)
      return true
    })
    gonder.mockResolvedValue({ gonderilen: [], basarisiz: [] })
    const kol = useGeriBildirim()
    const metin = 'Ekran açılırken takılıyor.'
    expect(await kol.onGonder('hata', metin)).toBe('kaydedilemedi')
    expect(await kol.onGonder('hata', metin)).toBe('bekliyor')
    expect(saklanan).toHaveLength(1)
    expect(saklanan[0]).toMatchObject({ metin, gonderildi: false })
    expect(gonder).toHaveBeenCalledExactlyOnceWith(saklanan)
  })
})
