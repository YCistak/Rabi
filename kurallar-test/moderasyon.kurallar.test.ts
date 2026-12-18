import { readFileSync } from 'node:fs'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestContext,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing'
import { Timestamp, collection, deleteDoc, doc, getDoc, getDocs, serverTimestamp, setDoc, updateDoc, writeBatch } from 'firebase/firestore'

// Gerçek istemci kodu (hesap silme, ad koyma) emülatöre kural denetimli oturumla bağlanır.
const istemci = vi.hoisted(() => ({ db: null as unknown }))
vi.mock('../lib/bulut/firebase/baslat', () => ({ firestoreAl: () => istemci.db }))

import { firebaseArkadasOlustur } from '../lib/bulut/firebase/arkadas'
import { haftalikOzetHesapla } from '../lib/bulut/arkadas/ozet-hesap'
import { firebaseDepoOlustur } from '../lib/bulut/firebase/depo'

/**
 * Moderasyon (sözleşme §6) kural testleri: yönetici konsoldan
 * `kullanicilar/{uid}/moderasyon/durum`a alan yazar (burada kural dışı
 * tohumlamayla taklit edilir); kullanıcı okur ama yazamaz, askıdaki ya da
 * yeni ad seçmesi istenen hesap arkadaş/oda daveti/özet yazamaz.
 * Yalnız emülatörde: `npm run test:kurallar`.
 */

let ortam: RulesTestEnvironment
const [HOST, PORT] = (process.env.FIRESTORE_EMULATOR_HOST ?? '127.0.0.1:8085').split(':')

beforeAll(async () => {
  ortam = await initializeTestEnvironment({
    projectId: 'demo-rabi',
    firestore: { rules: readFileSync('firestore.rules', 'utf8'), host: HOST, port: Number(PORT) },
  })
})
afterAll(async () => {
  await ortam?.cleanup()
})
beforeEach(async () => {
  await ortam.clearFirestore()
})

function hesap(uid: string, dogrulandi = true, saglayici = 'password'): RulesTestContext {
  return ortam.authenticatedContext(uid, { email_verified: dogrulandi, firebase: { sign_in_provider: saglayici } } as never)
}

const GUN = 86_400_000
const KOD_A = 'AAAA2222'
const KOD_B = 'BBBB3333'

async function tohumla(uid: string, ad: string, kod: string, adDegisim = Timestamp.fromMillis(Date.now() - 30 * GUN)) {
  await ortam.withSecurityRulesDisabled(async (c) => {
    const db = c.firestore()
    await setDoc(doc(db, 'kullanicilar', uid), { kullanici_adi: ad, kod, ad_degisim: adDegisim, sema_surumu: 1 })
    await setDoc(doc(db, 'kullanici_adlari', ad), { uid, olusturma: Timestamp.now() })
    await setDoc(doc(db, 'kodlar', kod), { uid, olusturma: Timestamp.now() })
  })
}

/** Yöneticinin konsoldan yazdığı belge. */
async function moderasyonYaz(uid: string, alanlar: Record<string, unknown>) {
  await ortam.withSecurityRulesDisabled(async (c) => {
    await setDoc(doc(c.firestore(), 'kullanicilar', uid, 'moderasyon', 'durum'), alanlar)
  })
}

const modRef = (c: RulesTestContext, uid: string) => doc(c.firestore(), 'kullanicilar', uid, 'moderasyon', 'durum')
const istekRef = (c: RulesTestContext, hedef: string, gonderen: string) => doc(c.firestore(), 'istekler', hedef, 'gelen', gonderen)
const bagRef = (c: RulesTestContext, uid: string, diger: string) => doc(c.firestore(), 'arkadaslar', uid, 'liste', diger)
const davetRef = (c: RulesTestContext, alici: string, kod: string) => doc(c.firestore(), 'oda_davetleri', alici, 'liste', kod)
const ozetRef = (c: RulesTestContext, uid: string) => doc(c.firestore(), 'ozetler', uid, 'haftalar', '2026-12-07')

const ALANLAR = ['st', 'sb', 'oy', 'pdk', 'pad', 'tur', 'osn'] as const
const gunlerDizgesi = Array.from({ length: 7 }, (_, i) => ALANLAR.map((a) => (i === 0 && a === 'st' ? 40 : 0)).join(',')).join(';')
const ozet = (ad: string) => ({
  kullanici_adi: ad,
  baslangic: Timestamp.fromMillis(Date.now() - 2 * GUN),
  gunler: gunlerDizgesi,
  rozet_sayisi: 5,
  seri: 3,
  rekorlar: [{ o: 'islem', d: 20 }],
  guncelleme: serverTimestamp(),
})

function istekGonder(c: RulesTestContext, hedef: string, gonderen: string, ad: string) {
  return setDoc(istekRef(c, hedef, gonderen), { gonderen_adi: ad, olusturma: serverTimestamp() })
}

function kabulBatch(c: RulesTestContext, kabulEden: string, gonderen: string, gonderenAdi: string, kabulEdenAdi: string) {
  const b = writeBatch(c.firestore())
  b.set(bagRef(c, kabulEden, gonderen), { ad: gonderenAdi, olusturma: serverTimestamp() })
  b.set(bagRef(c, gonderen, kabulEden), { ad: kabulEdenAdi, olusturma: serverTimestamp() })
  b.delete(istekRef(c, kabulEden, gonderen))
  return b.commit()
}

/** A ile B kabul edilmiş arkadaş (kural dışı). */
async function arkadasTohumla() {
  await ortam.withSecurityRulesDisabled(async (c) => {
    const db = c.firestore()
    await setDoc(doc(db, 'arkadaslar', 'A', 'liste', 'B'), { ad: 'berk', olusturma: Timestamp.now() })
    await setDoc(doc(db, 'arkadaslar', 'B', 'liste', 'A'), { ad: 'ayse', olusturma: Timestamp.now() })
  })
}

async function ikiProfil() {
  await tohumla('A', 'ayse', KOD_A)
  await tohumla('B', 'berk', KOD_B)
}

describe('moderasyon belgesi: okuma ve yazma', () => {
  it('sahibi kendi belgesini okur', async () => {
    await tohumla('A', 'ayse', KOD_A)
    await moderasyonYaz('A', { uyari: 'Uygunsuz ad.', uyari_tarihi: Timestamp.now(), askida: false })
    await assertSucceeds(getDoc(modRef(hesap('A'), 'A')))
  })

  it('belge yokken de okuma izinlidir (olağan kullanıcıda belge yok)', async () => {
    await assertSucceeds(getDoc(modRef(hesap('A'), 'A')))
  })

  it('başkasının belgesini okuyamaz', async () => {
    await moderasyonYaz('A', { askida: true })
    await assertFails(getDoc(modRef(hesap('B'), 'A')))
  })

  it('girişsiz okuyamaz', async () => {
    await moderasyonYaz('A', { askida: true })
    await assertFails(getDoc(modRef(ortam.unauthenticatedContext(), 'A')))
  })

  it('doğrulanmamış hesap da kendi belgesini okur (askı bilgisi görünsün)', async () => {
    await moderasyonYaz('A', { askida: true })
    await assertSucceeds(getDoc(modRef(hesap('A', false), 'A')))
  })

  it('sahibi bile yazamaz, güncelleyemez, silemez; liste de kapalı', async () => {
    await moderasyonYaz('A', { askida: true, uyari: 'x', uyari_tarihi: Timestamp.now() })
    const a = hesap('A')
    await assertFails(setDoc(modRef(a, 'A'), { askida: false }))
    await assertFails(updateDoc(modRef(a, 'A'), { askida: false }))
    await assertFails(deleteDoc(modRef(a, 'A')))
    await assertFails(getDocs(collection(a.firestore(), 'kullanicilar', 'A', 'moderasyon')))
  })

  it('belge yokken de istemci oluşturamaz; başkası da yazamaz', async () => {
    await assertFails(setDoc(modRef(hesap('A'), 'A'), { askida: true }))
    await assertFails(setDoc(modRef(hesap('B'), 'A'), { askida: true }))
  })

  it('başka bir belge adı okunamaz', async () => {
    await ortam.withSecurityRulesDisabled(async (c) => {
      await setDoc(doc(c.firestore(), 'kullanicilar', 'A', 'moderasyon', 'baska'), { x: 1 })
    })
    await assertFails(getDoc(doc(hesap('A').firestore(), 'kullanicilar', 'A', 'moderasyon', 'baska')))
  })
})

describe('askıdaki hesap', () => {
  beforeEach(async () => {
    await ikiProfil()
  })

  it('arkadaş isteği gönderemez; askıda olmayan gönderebilir', async () => {
    await moderasyonYaz('A', { askida: true, askida_nedeni: 'Sahte hesap' })
    await assertFails(istekGonder(hesap('A'), 'B', 'A', 'ayse'))
    await assertSucceeds(istekGonder(hesap('B'), 'A', 'B', 'berk'))
  })

  it('askı kalkınca (askida: false) yeniden istek gönderebilir', async () => {
    await moderasyonYaz('A', { askida: false })
    await assertSucceeds(istekGonder(hesap('A'), 'B', 'A', 'ayse'))
  })

  it('isteği kabul edemez', async () => {
    await ortam.withSecurityRulesDisabled(async (c) => {
      await setDoc(istekRef(c, 'B', 'A'), { gonderen_adi: 'ayse', olusturma: Timestamp.now() })
    })
    await moderasyonYaz('B', { askida: true })
    await assertFails(kabulBatch(hesap('B'), 'B', 'A', 'ayse', 'berk'))
  })

  it('askıdaki gönderenin bekleyen isteği kabul edilemez (bağ kurulmaz)', async () => {
    await ortam.withSecurityRulesDisabled(async (c) => {
      await setDoc(istekRef(c, 'B', 'A'), { gonderen_adi: 'ayse', olusturma: Timestamp.now() })
    })
    await moderasyonYaz('A', { askida: true })
    await assertFails(kabulBatch(hesap('B'), 'B', 'A', 'ayse', 'berk'))
  })

  it('askıda olmayan çift normal arkadaş olur (kural bozulmadı)', async () => {
    await assertSucceeds(istekGonder(hesap('A'), 'B', 'A', 'ayse'))
    await assertSucceeds(kabulBatch(hesap('B'), 'B', 'A', 'ayse', 'berk'))
  })

  it('haftalık özet yazamaz; arkadaşı da özetini okuyamaz', async () => {
    await arkadasTohumla()
    await assertSucceeds(setDoc(ozetRef(hesap('A'), 'A'), ozet('ayse')))
    await moderasyonYaz('A', { askida: true })
    await assertFails(setDoc(ozetRef(hesap('A'), 'A'), ozet('ayse')))
    await assertFails(getDoc(ozetRef(hesap('B'), 'A')))
    // Sahibi kendi eski özetini okuyabilir (kendi verisi).
    await assertSucceeds(getDoc(ozetRef(hesap('A'), 'A')))
  })

  it('arkadaşının özetini okuyamaz', async () => {
    await arkadasTohumla()
    await assertSucceeds(setDoc(ozetRef(hesap('B'), 'B'), ozet('berk')))
    await moderasyonYaz('A', { askida: true })
    await assertFails(getDoc(ozetRef(hesap('A'), 'B')))
  })

  it('oda daveti gönderemez', async () => {
    await arkadasTohumla()
    const davet = { gonderen: 'A', gonderen_ad: 'ayse', zaman: serverTimestamp() }
    await moderasyonYaz('A', { askida: true })
    await assertFails(setDoc(davetRef(hesap('A'), 'B', 'ABCDEFGHJK'), davet))
    await moderasyonYaz('A', { askida: false })
    await assertSucceeds(setDoc(davetRef(hesap('A'), 'B', 'ABCDEFGHJK'), davet))
  })

  it('kendi yedeğini (bulut yedeği) yazıp okuyabilir', async () => {
    await moderasyonYaz('A', { askida: true })
    const a = hesap('A')
    await assertSucceeds(
      setDoc(doc(a.firestore(), 'kullanicilar', 'A', 'belgeler', 'ayarlar'), {
        anahtar: 'ayarlar', yil: null, sema_surumu: 1, surum: 1, icerik: '{}', boyut: 2, guncelleme: serverTimestamp(), riza_surumu: 1,
      }),
    )
    await assertSucceeds(getDoc(doc(a.firestore(), 'kullanicilar', 'A', 'belgeler', 'ayarlar')))
  })

  it('kendi profilini okur; hesabını silebilir (hesap silme yolu açık)', async () => {
    await moderasyonYaz('A', { askida: true })
    const a = hesap('A')
    await assertSucceeds(getDoc(doc(a.firestore(), 'kullanicilar', 'A')))
    await assertSucceeds(deleteDoc(doc(a.firestore(), 'kullanicilar', 'A')))
  })

  it('bozuk alan türü (askida: "evet") askı sayılmaz', async () => {
    await moderasyonYaz('A', { askida: 'evet' })
    await assertSucceeds(istekGonder(hesap('A'), 'B', 'A', 'ayse'))
  })
})

describe('askı ve davet (davet_eden) birlikte', () => {
  /** Yeni hesap N: profili dün `olusturma` ile açılmış, davet penceresi açık. */
  async function yeniHesap() {
    await tohumla('X', 'xavi', KOD_A)
    await tohumla('N', 'nur', KOD_B)
    await ortam.withSecurityRulesDisabled(async (c) => {
      const t = Timestamp.fromMillis(Date.now() - GUN)
      await updateDoc(doc(c.firestore(), 'kullanicilar', 'N'), { olusturma: t, ad_degisim: t })
    })
  }
  function davetliIstek(c: RulesTestContext) {
    const b = writeBatch(c.firestore())
    b.set(istekRef(c, 'X', 'N'), { gonderen_adi: 'nur', olusturma: serverTimestamp(), davet: true })
    b.update(doc(c.firestore(), 'kullanicilar', 'N'), { davet_eden: 'X' })
    return b.commit()
  }
  function davetliKabul(c: RulesTestContext) {
    const b = writeBatch(c.firestore())
    b.set(bagRef(c, 'X', 'N'), { ad: 'nur', olusturma: serverTimestamp(), davet: true })
    b.set(bagRef(c, 'N', 'X'), { ad: 'xavi', olusturma: serverTimestamp() })
    b.delete(istekRef(c, 'X', 'N'))
    return b.commit()
  }

  it.each([
    ['askıda', { askida: true }],
    ['ad değişimi bekliyor', { ad_degistir_tarihi: Timestamp.now() }],
  ])('%s: davetli istek gönderemez; eski isteğe dayanıp davet_eden de yazamaz', async (_ad, alanlar) => {
    await yeniHesap()
    await moderasyonYaz('N', alanlar)
    await assertFails(davetliIstek(hesap('N')))
    await ortam.withSecurityRulesDisabled(async (c) => {
      await setDoc(istekRef(c, 'X', 'N'), { gonderen_adi: 'nur', olusturma: Timestamp.now() })
    })
    const n = hesap('N')
    await assertFails(updateDoc(doc(n.firestore(), 'kullanicilar', 'N'), { davet_eden: 'X' }))
    await moderasyonYaz('N', { askida: false })
    await assertSucceeds(updateDoc(doc(n.firestore(), 'kullanicilar', 'N'), { davet_eden: 'X' }))
  })

  it('davetli istekten sonra askıya alınan gönderenle bağ kurulamaz, davet sayılmaz', async () => {
    await yeniHesap()
    await assertSucceeds(davetliIstek(hesap('N')))
    await moderasyonYaz('N', { askida: true })
    await assertFails(davetliKabul(hesap('X')))
  })

  it('iki tarafın da engel koymayan moderasyon belgesi varken davetli akış sürer (değerlendirme sınırı aşılmaz)', async () => {
    await yeniHesap()
    const eski = { uyari: 'x', uyari_tarihi: Timestamp.now(), askida: false, ad_degistir_tarihi: Timestamp.fromMillis(Date.now() - 60 * GUN) }
    await moderasyonYaz('N', eski)
    await moderasyonYaz('X', eski)
    await assertSucceeds(davetliIstek(hesap('N')))
    await assertSucceeds(davetliKabul(hesap('X')))
  })

  it('moderasyon belgesi varken en dolu özet (üç tireli rekor, netler, resim) yazılır', async () => {
    await yeniHesap()
    await moderasyonYaz('N', { askida: false, ad_degistir_tarihi: Timestamp.fromMillis(Date.now() - 60 * GUN) })
    const net = Array.from({ length: 6 }, () => '20261201:-100.25').join(',')
    await assertSucceeds(
      setDoc(ozetRef(hesap('N'), 'N'), {
        ...ozet('nur'),
        gunler: Array.from({ length: 7 }, () => '1500,1500,5000,720,48,400,14400').join(';'),
        rekorlar: [{ o: 'cumle-turleri', d: 1000 }, { o: 'isim-soylu', d: 1000 }, { o: 'islem', d: 1000 }],
        denemeler: `T,${net};A,${net}`,
        resim: 'rabi-07',
      }),
    )
  })
})

describe('hesap silme (gerçek istemci kodu, emülatörde)', () => {
  it.each([
    ['askıda', { askida: true, askida_nedeni: 'Sahte hesap' }],
    ['ad değişimi bekliyor', { ad_degistir_tarihi: Timestamp.now() }],
  ])('%s: yedek ve arkadaş verisi silinir, yalnız moderasyon belgesi kalır', async (_ad, alanlar) => {
    await ikiProfil()
    await arkadasTohumla()
    await ortam.withSecurityRulesDisabled(async (c) => {
      const db = c.firestore()
      await setDoc(doc(db, 'kullanicilar', 'A', 'belgeler', 'ayarlar'), { icerik: '{}' })
      await setDoc(doc(db, 'ozetler', 'A', 'haftalar', '2026-12-07'), { kullanici_adi: 'ayse' })
      await setDoc(doc(db, 'engeller', 'A', 'liste', 'C'), { ad: 'can', olusturma: Timestamp.now() })
      await setDoc(istekRef(c, 'A', 'D'), { gonderen_adi: 'deniz', olusturma: Timestamp.now() })
      await setDoc(istekRef(c, 'E', 'A'), { gonderen_adi: 'ayse', olusturma: Timestamp.now() })
    })
    await moderasyonYaz('A', alanlar)
    istemci.db = hesap('A').firestore()
    expect(await firebaseDepoOlustur('A', 1).tumunuSil()).toMatchObject({ tamam: true })
    expect(await firebaseArkadasOlustur('A', () => true).hesapVerisiniSil()).toMatchObject({ tamam: true })
    await ortam.withSecurityRulesDisabled(async (c) => {
      const var_ = async (...y: [string, ...string[]]) => (await getDoc(doc(c.firestore(), ...y))).exists()
      expect(await var_('kullanicilar', 'A')).toBe(false)
      expect(await var_('kullanici_adlari', 'ayse')).toBe(false)
      expect(await var_('kodlar', KOD_A)).toBe(false)
      expect(await var_('kullanicilar', 'A', 'belgeler', 'ayarlar')).toBe(false)
      expect(await var_('ozetler', 'A', 'haftalar', '2026-12-07')).toBe(false)
      expect(await var_('arkadaslar', 'A', 'liste', 'B')).toBe(false)
      expect(await var_('arkadaslar', 'B', 'liste', 'A')).toBe(false)
      expect(await var_('engeller', 'A', 'liste', 'C')).toBe(false)
      expect(await var_('istekler', 'A', 'gelen', 'D')).toBe(false)
      expect(await var_('istekler', 'E', 'gelen', 'A')).toBe(false)
      expect(await var_('kullanicilar', 'A', 'moderasyon', 'durum')).toBe(true)
    })
  })

  it('kod kartı: eski kod tamamlanır, ad ve resim izlenir, hesapla birlikte silinir', async () => {
    await tohumla('A', 'ayse', KOD_A)
    await tohumla('B', 'berk', KOD_B)
    const ozetYaz = (resim?: string) => {
      const a = new Date()
      a.setHours(0, 0, 0, 0)
      a.setDate(a.getDate() - ((a.getDay() + 6) % 7))
      const iso = `${a.getFullYear()}-${String(a.getMonth() + 1).padStart(2, '0')}-${String(a.getDate()).padStart(2, '0')}`
      const o = haftalikOzetHesapla({ gunlukKayitlar: [], soruSayaci: {}, oyunGecmisi: [], pomodoroGecmis: [], oyunlar: {}, rozetSayisi: 0, gunlukHedef: 0, denemeler: [], sablonlar: [], denemePaylas: false, profilResmi: resim ?? null }, iso, 'A')
      istemci.db = hesap('A').firestore()
      return s.ozetYaz(o)
    }
    const s = firebaseArkadasOlustur('A', () => true)
    const gor = () => {
      istemci.db = hesap('B').firestore()
      return firebaseArkadasOlustur('B', () => true).kodKarti(KOD_A)
    }
    expect(await gor()).toEqual({ tamam: true, deger: { uid: 'A' } })
    expect(await ozetYaz('rabi-07')).toMatchObject({ tamam: true })
    expect(await gor()).toEqual({ tamam: true, deger: { uid: 'A', kullaniciAdi: 'ayse', resim: 'rabi-07' } })
    istemci.db = hesap('A').firestore()
    expect(await s.kullaniciAdiKoy('ayse_yeni')).toMatchObject({ tamam: true })
    expect(await gor()).toEqual({ tamam: true, deger: { uid: 'A', kullaniciAdi: 'ayse_yeni', resim: 'rabi-07' } })
    expect(await ozetYaz()).toMatchObject({ tamam: true })
    expect(await gor()).toEqual({ tamam: true, deger: { uid: 'A', kullaniciAdi: 'ayse_yeni' } })

    await moderasyonYaz('A', { askida: true })
    expect(await gor()).toMatchObject({ tamam: false, hata: { kod: 'yetki', message: 'Bu hesaba şu anda istek gönderilemiyor.' } })
    istemci.db = hesap('A').firestore()
    expect(await s.hesapVerisiniSil()).toMatchObject({ tamam: true })
    expect(await gor()).toMatchObject({ tamam: false, hata: { kod: 'bulunamadi' } })
    await ortam.withSecurityRulesDisabled(async (c) => {
      expect((await getDoc(doc(c.firestore(), 'kodlar', KOD_A))).exists()).toBe(false)
    })
  })

  it('zorunlu ad değişimi, davet alanlı yeni profilde gerçek istemciyle 7 gün dolmadan biter', async () => {
    await tohumla('A', 'ayse', KOD_A)
    await ortam.withSecurityRulesDisabled(async (c) => {
      const t = Timestamp.fromMillis(Date.now() - GUN)
      await updateDoc(doc(c.firestore(), 'kullanicilar', 'A'), { olusturma: t, ad_degisim: t, davet_eden: 'X' })
    })
    await moderasyonYaz('A', { ad_degistir_tarihi: Timestamp.now() })
    istemci.db = hesap('A').firestore()
    const s = firebaseArkadasOlustur('A', () => true)
    expect(await s.kullaniciAdiKoy('yeni_ad')).toMatchObject({ tamam: false })
    expect(await s.kullaniciAdiKoy('yeni_ad', true)).toMatchObject({ tamam: true, deger: { kullaniciAdi: 'yeni_ad' } })
    await ortam.withSecurityRulesDisabled(async (c) => {
      expect((await getDoc(doc(c.firestore(), 'kullanicilar', 'A'))).get('davet_eden')).toBe('X')
    })
  })
})

describe('zorunlu ad değişimi', () => {
  const degistir = (c: RulesTestContext, uid: string, yeni: string, eski: string) => {
    const db = c.firestore()
    const b = writeBatch(db)
    b.set(doc(db, 'kullanici_adlari', yeni), { uid, olusturma: serverTimestamp() })
    b.delete(doc(db, 'kullanici_adlari', eski))
    b.update(doc(db, 'kullanicilar', uid), { kullanici_adi: yeni, ad_degisim: serverTimestamp() })
    return b.commit()
  }

  it('ad değişimi istenmişken çevrimiçi yazımlar kapalıdır', async () => {
    await ikiProfil()
    await arkadasTohumla()
    await moderasyonYaz('A', { ad_degistir_tarihi: Timestamp.now() })
    await assertFails(istekGonder(hesap('A'), 'B', 'A', 'ayse'))
    await assertFails(setDoc(ozetRef(hesap('A'), 'A'), ozet('ayse')))
    await assertFails(setDoc(davetRef(hesap('A'), 'B', 'ABCDEFGHJK'), { gonderen: 'A', gonderen_ad: 'ayse', zaman: serverTimestamp() }))
  })

  it('ad değişimi istenmişken 7 gün dolmamış olsa bile ad değişir (bekleme aranmaz)', async () => {
    await tohumla('A', 'ayse', KOD_A, Timestamp.fromMillis(Date.now() - 1 * GUN))
    await moderasyonYaz('A', { ad_degistir_tarihi: Timestamp.now() })
    await assertSucceeds(degistir(hesap('A'), 'A', 'yeni_ad', 'ayse'))
  })

  it('istek yokken 7 gün dolmamış ad değişmez (bekleme kuralı bozulmadı)', async () => {
    await tohumla('A', 'ayse', KOD_A, Timestamp.fromMillis(Date.now() - 1 * GUN))
    await moderasyonYaz('A', { uyari: 'sadece uyarı', uyari_tarihi: Timestamp.now() })
    await assertFails(degistir(hesap('A'), 'A', 'yeni_ad', 'ayse'))
  })

  it('yeni ad seçilince istemci alanı silmeden yazımlar yeniden açılır', async () => {
    await ikiProfil()
    await moderasyonYaz('A', { ad_degistir_tarihi: Timestamp.fromMillis(Date.now() - 60_000) })
    await assertFails(istekGonder(hesap('A'), 'B', 'A', 'ayse'))
    await assertSucceeds(degistir(hesap('A'), 'A', 'yeni_ad', 'ayse'))
    await assertSucceeds(istekGonder(hesap('A'), 'B', 'A', 'yeni_ad'))
  })

  it('bekleme istisnası yalnız istek olan hesapta: başkası 7 gün dolmadan değişemez', async () => {
    await tohumla('A', 'ayse', KOD_A, Timestamp.fromMillis(Date.now() - 1 * GUN))
    await tohumla('B', 'berk', KOD_B, Timestamp.fromMillis(Date.now() - 1 * GUN))
    await moderasyonYaz('A', { ad_degistir_tarihi: Timestamp.now() })
    await assertFails(degistir(hesap('B'), 'B', 'yeni_b', 'berk'))
  })

  it('profili olmayan hesapta ad değişimi isteği engel koymaz (belge okunamaz sorun çıkarmaz)', async () => {
    await moderasyonYaz('Z', { ad_degistir_tarihi: Timestamp.now() })
    await assertSucceeds(getDoc(modRef(hesap('Z'), 'Z')))
  })
})
