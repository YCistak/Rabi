import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

/** Firestore sahtesi: çözülmeyen okuma/yazma (iOS WebKit, çevrimdışı) kurulabilir. */
const durum = { okumaAsili: false, yazmaAsili: false, cevrimdisi: false }
const sayac = { okuma: 0, commit: 0, islem: 0 }
const asili = () => new Promise<never>(() => {})

vi.mock('./baslat', () => ({ firestoreAl: () => ({}) }))
vi.mock('firebase/firestore', () => {
  const sunucudan = async () => {
    sayac.okuma += 1
    if (durum.okumaAsili) return asili()
    if (durum.cevrimdisi) throw { code: 'unavailable' }
    return { docs: [{ id: 'x', ref: {} }], exists: () => false, data: () => undefined }
  }
  // Gerçek `getDocs` bağlantı yokken hata vermez, boş önbelleği döndürür.
  const onbellekten = async () => ({ docs: [], exists: () => false, data: () => undefined })
  return {
    Timestamp: class {},
    doc: () => ({}),
    collection: () => ({}),
    collectionGroup: () => ({}),
    query: () => ({}),
    where: () => ({}),
    getDoc: onbellekten,
    getDocs: onbellekten,
    getDocFromServer: sunucudan,
    getDocsFromServer: sunucudan,
    addDoc: vi.fn(),
    deleteDoc: vi.fn(),
    setDoc: vi.fn(),
    serverTimestamp: () => 'zs',
    runTransaction: async () => void (sayac.islem += 1),
    writeBatch: () => ({
      delete: () => {},
      commit: async () => {
        sayac.commit += 1
        if (durum.yazmaAsili) return asili()
      },
    }),
  }
})

import { yazimlariDurdur } from '../silme-kapisi'
import { firebaseArkadasOlustur } from './arkadas'
import { firebaseDepoOlustur } from './depo'
import { SILME_ADIMI_ZAMAN_ASIMI_MS } from './silme-adimi'

const servisler = [
  ['bulut yedeği', () => firebaseDepoOlustur('u1', 1).tumunuSil()],
  ['arkadaş verisi', () => firebaseArkadasOlustur('u1', () => true).hesapVerisiniSil()],
] as const

beforeEach(() => {
  vi.useFakeTimers()
  Object.assign(durum, { okumaAsili: false, yazmaAsili: false, cevrimdisi: false })
  Object.assign(sayac, { okuma: 0, commit: 0, islem: 0 })
})
afterEach(() => vi.useRealTimers())

describe.each(servisler)('hesap silmede %s', (_ad, sil) => {
  it('yanıt gelirse silinir', async () => {
    expect((await sil()).tamam).toBe(true)
    expect(sayac.commit).toBeGreaterThan(0)
  })

  it.each(['okumaAsili', 'yazmaAsili'] as const)('%s: süre dolunca Türkçe hata döner, sonraki adıma geçmez, tekrar denenebilir', async (tur) => {
    durum[tur] = true
    const is = sil()
    await vi.advanceTimersByTimeAsync(SILME_ADIMI_ZAMAN_ASIMI_MS)
    const s = await is
    expect(!s.tamam && s.hata.kod).toBe('cevrimdisi')
    expect(!s.tamam && s.hata.message).toContain('Hesabın duruyor')
    expect(sayac.commit).toBe(tur === 'yazmaAsili' ? 1 : 0)
    durum[tur] = false
    expect((await sil()).tamam).toBe(true)
  })

  it('bağlantı yokken boş önbelleğe bakıp "silindi" demez', async () => {
    durum.cevrimdisi = true
    const s = await sil()
    expect(!s.tamam && s.hata.kod).toBe('cevrimdisi')
  })
})

it('hesap silinirken senkron silinen yedeği yeniden yazamaz', async () => {
  const depo = firebaseDepoOlustur('u1', 1)
  const yazim = {
    zarf: { anahtar: 'ayarlar', semaSurumu: 1, surum: 1, icerik: '{}', boyut: 2 },
    beklenenSurum: null,
  }
  const ac = yazimlariDurdur('u1')
  expect((await depo.yazToplu([yazim])).tamam).toBe(false)
  expect(sayac.islem).toBe(0)
  ac()
  expect((await depo.yazToplu([yazim])).tamam).toBe(true)
  expect(sayac.islem).toBe(1)
})
