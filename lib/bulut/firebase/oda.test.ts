import { beforeEach, describe, expect, it, vi } from 'vitest'
import { OdadanCikarilma } from '../arayuzler/oda'
import { BulutHatasi } from '../hata'
import { firebaseOdaOlustur, odaHatasiniEsle } from './oda'

const db = vi.hoisted(() => ({
  get: vi.fn(),
  set: vi.fn(),
  update: vi.fn(),
  onValue: vi.fn(),
  deleteDoc: vi.fn(async () => {}),
}))
vi.mock('firebase/database', () => ({
  child: (yol: string, alt: string) => `${yol}/${alt}`,
  ref: (_db: unknown, yol = '') => yol,
  serverTimestamp: () => ({ '.sv': 'timestamp' }),
  get: db.get,
  set: db.set,
  update: db.update,
  onValue: db.onValue,
}))
vi.mock('firebase/firestore', async (gercek) => ({
  ...await gercek<typeof import('firebase/firestore')>(),
  doc: (_db: unknown, ...yol: string[]) => yol.join('/'),
  deleteDoc: db.deleteDoc,
}))
vi.mock('./veritabani', () => ({ veritabaniAl: () => ({}) }))
vi.mock('./baslat', () => ({ firestoreAl: () => ({}) }))

describe('odaHatasiniEsle', () => {
  it('RTDB (alt çizgili) ve Firestore (tireli) izin hataları "yetki" olur', () => {
    expect(odaHatasiniEsle({ code: 'PERMISSION_DENIED', message: 'PERMISSION_DENIED: Permission denied' }).kod).toBe('yetki')
    expect(odaHatasiniEsle({ code: 'permission-denied' }).kod).toBe('yetki')
  })

  it('çevrimdışı ve zaman aşımı "cevrimdisi" olur', () => {
    expect(odaHatasiniEsle(new Error('Client is offline.')).kod).toBe('cevrimdisi')
    expect(odaHatasiniEsle(new BulutHatasi('cevrimdisi', 'x')).kod).toBe('cevrimdisi')
  })

  it('bilinmeyen hata ortak eşlemeye düşer; BulutHatasi olduğu gibi geçer', () => {
    expect(odaHatasiniEsle({ code: 'garip' }).kod).toBe('bilinmeyen')
    const h = new BulutHatasi('zatenVar', 'z')
    expect(odaHatasiniEsle(h)).toBe(h)
  })
})

describe('Firebase oda işlemleri', () => {
  const kod = 'ABCDEF2345'
  const odaYolu = `odalar/${kod}`
  const baslangic = 1_700_000_000_000
  const izinli = { u0: 'A', u1: 'B', u2: 'B' }
  const oda = {
    sahip: 'A',
    olusturma: baslangic,
    izinli,
    uyeler: {
      A: { ad: 'asaf', durum: 'calisiyor', katilma: baslangic },
      B: { ad: 'bora', durum: 'calisiyor', katilma: baslangic },
    },
    sayac: {
      durum: 'calisiyor', asama: 'calisma', toplam_sn: 1500, kalan_sn: 1500,
      baslangic, tur_baslangic: baslangic, surum: 1,
    },
  }
  const hizmet = (uid: string) => {
    const servis = firebaseOdaOlustur(uid, 'uye', () => true)
    vi.spyOn(servis, 'sunucuSimdi').mockReturnValue(baslangic + 60_000)
    return servis
  }

  beforeEach(() => {
    vi.clearAllMocks()
    db.get.mockImplementation(async (yol: string) => ({ val: () => yol.endsWith('/izinli') ? izinli : oda }))
  })

  it('katılımcı kendi öneri adresine sunucu zamanıyla yazar', async () => {
    const sonuc = await hizmet('B').sureOner(kod, 1, 1800)
    expect(sonuc.tamam).toBe(true)
    expect(db.set).toHaveBeenCalledExactlyOnceWith(`odaSureOnerileri/${kod}/B`, {
      kimlik: expect.stringMatching(/^[a-f0-9-]{36}$/), zaman: { '.sv': 'timestamp' }, surum: 1, toplamSn: 1800,
    })
    expect(db.update).not.toHaveBeenCalled()
  })

  it('kabul öneriyi siler, doğrulama kaydını özel adrese yazar ve aynı turu uzatır', async () => {
    const kimlik = '12345678-1234-4234-8234-123456789abc'
    const sonuc = await hizmet('A').sureOnerisiniYanitla(kod, {
      uid: 'B', kimlik, zaman: baslangic, surum: 1, toplamSn: 1800,
    }, true)
    expect(sonuc.tamam).toBe(true)
    expect(db.update).toHaveBeenCalledExactlyOnceWith('', {
      [`odaSureOnerileri/${kod}/B`]: null,
      [`odaSureKabulleri/${kod}`]: { uid: 'B', kimlik, baslangic },
      [`${odaYolu}/sayac`]: {
        ...oda.sayac, toplam_sn: 1800, kalan_sn: 1740, baslangic: { '.sv': 'timestamp' },
      },
    })
  })

  it('üye aynı yazımla çıkarılır ve iki izin slotu da silinir', async () => {
    expect((await hizmet('A').uyeCikar(kod, 'B')).tamam).toBe(true)
    expect(db.update).toHaveBeenCalledExactlyOnceWith('', {
      [`${odaYolu}/atilan/B`]: { '.sv': 'timestamp' },
      [`${odaYolu}/izinli/u1`]: null,
      [`${odaYolu}/izinli/u2`]: null,
      [`${odaYolu}/uyeler/B`]: null,
      [`${odaYolu}/kopuk/B`]: null,
      [`${odaYolu}/resim/B`]: null,
      [`odaSureOnerileri/${kod}/B`]: null,
      [`odaJetonlari/${kod}/B`]: null,
    })
  })

  it('kişisel çıkarılma kaydı oda dinleyicisinden önce gelirse eski oda görünümü verilmez', () => {
    const birak = vi.fn()
    db.onValue.mockReturnValue(birak)
    const bildir = vi.fn()
    const kapat = hizmet('B').odayiDinle(kod, bildir)
    expect(db.onValue.mock.calls[0]?.[0]).toBe(`${odaYolu}/atilan/B`)
    db.onValue.mock.calls[0]?.[1]({ exists: () => true })
    db.onValue.mock.calls[1]?.[1]({ val: () => oda })
    expect(bildir).toHaveBeenCalledExactlyOnceWith(null, expect.any(OdadanCikarilma))
    kapat()
    expect(birak).toHaveBeenCalledTimes(2)
  })
})
