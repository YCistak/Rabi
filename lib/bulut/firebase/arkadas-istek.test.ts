import { beforeEach, describe, expect, it, vi } from 'vitest'

/** Firestore sahtesi: yol → belge verisi; `setDoc` hatası ayarlanabilir. */
const belgeler = new Map<string, Record<string, unknown>>()
let yazHatasi: unknown = null

vi.mock('./baslat', () => ({ firestoreAl: () => ({}) }))
vi.mock('firebase/firestore', () => ({
  Timestamp: class {},
  doc: (_db: unknown, ...p: string[]) => ({ yol: p.join('/') }),
  getDoc: async (r: { yol: string }) => ({ exists: () => belgeler.has(r.yol), data: () => belgeler.get(r.yol) }),
  setDoc: async (r: { yol: string }, v: Record<string, unknown>) => {
    if (yazHatasi) throw yazHatasi
    belgeler.set(r.yol, v)
  },
  serverTimestamp: () => 'zs',
  addDoc: vi.fn(),
  collection: vi.fn(),
  collectionGroup: vi.fn(),
  deleteDoc: vi.fn(),
  getDocs: vi.fn(),
  query: vi.fn(),
  where: vi.fn(),
  writeBatch: vi.fn(),
}))

import { firebaseArkadasOlustur } from './arkadas'

beforeEach(() => {
  belgeler.clear()
  yazHatasi = null
  belgeler.set('kullanicilar/A', { kullanici_adi: 'ayse', kod: 'AAAA2345' })
  belgeler.set('kodlar/BBBB2345', { uid: 'B' })
})

describe('istek gönderilince anlık bildirim', () => {
  it('istek yazılınca alıcının uid ile bir kez çağrılır', async () => {
    const istekGonderildi = vi.fn()
    const s = firebaseArkadasOlustur('A', () => true, { istekGonderildi })
    const r = await s.kodlaIstekGonder('bbbb-2345')
    expect(r.tamam).toBe(true)
    expect(belgeler.has('istekler/B/gelen/A')).toBe(true)
    expect(istekGonderildi).toHaveBeenCalledTimes(1)
    expect(istekGonderildi).toHaveBeenCalledWith('B')
  })

  it('yazım reddedilirse (engel) çağrılmaz', async () => {
    const istekGonderildi = vi.fn()
    yazHatasi = { code: 'permission-denied' }
    const s = firebaseArkadasOlustur('A', () => true, { istekGonderildi })
    const r = await s.kodlaIstekGonder('BBBB2345')
    expect(!r.tamam && r.hata.kod).toBe('bulunamadi')
    expect(istekGonderildi).not.toHaveBeenCalled()
  })
})
