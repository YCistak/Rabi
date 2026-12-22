import { readFileSync } from 'node:fs'
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest'
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestContext,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing'
import { Timestamp, collection, collectionGroup, limit, orderBy, query, where, deleteDoc, deleteField, doc, getDoc, getDocs, serverTimestamp, setDoc, addDoc, updateDoc, writeBatch } from 'firebase/firestore'

/**
 * Faz 2 (arkadaş, kullanıcı adı, özet, engel, şikâyet) kural testleri.
 * Yalnız emülatörde koşar: `npm run test:kurallar`. `firestore.kurallar.test.ts`
 * ile aynı emülatörü ve proje kimliğini paylaşır; dosyalar sırayla koşar.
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

/** Doğrulanmış (varsayılan) e-posta/şifre hesabı. */
function hesap(uid: string, dogrulandi = true, saglayici = 'password'): RulesTestContext {
  return ortam.authenticatedContext(uid, { email_verified: dogrulandi, firebase: { sign_in_provider: saglayici } } as never)
}

const GUN = 86_400_000

/** Kural dışı tohumlama: bir hesabın profili, adı ve kodu. */
async function tohumla(uid: string, ad: string, kod: string, adDegisim = Timestamp.fromMillis(Date.now() - 30 * GUN)) {
  await ortam.withSecurityRulesDisabled(async (c) => {
    const db = c.firestore()
    await setDoc(doc(db, 'kullanicilar', uid), { kullanici_adi: ad, kod, ad_degisim: adDegisim, sema_surumu: 1 })
    await setDoc(doc(db, 'kullanici_adlari', ad), { uid, olusturma: Timestamp.now() })
    await setDoc(doc(db, 'kodlar', kod), { uid, olusturma: Timestamp.now() })
  })
}

const KOD_A = 'AAAA2222'
const KOD_B = 'BBBB3333'
const KOD_C = 'CCCC4444'

/** Profil + ad + kod: tek yazım (istemcinin yaptığı). */
function profilKur(c: RulesTestContext, uid: string, ad: string, kod: string, ek: Record<string, unknown> = {}) {
  const db = c.firestore()
  const b = writeBatch(db)
  b.set(doc(db, 'kullanici_adlari', ad), { uid, olusturma: serverTimestamp() })
  b.set(doc(db, 'kodlar', kod), { uid, olusturma: serverTimestamp() })
  b.set(doc(db, 'kullanicilar', uid), { kullanici_adi: ad, kod, ad_degisim: serverTimestamp(), sema_surumu: 1, ...ek })
  return b.commit()
}

describe('kullanıcı adı: benzersizlik ve biçim', () => {
  it('doğrulanmış hesap adı, kodu ve profili tek yazımda kurar', async () => {
    await assertSucceeds(profilKur(hesap('A'), 'A', 'ayse', KOD_A))
  })

  it('aynı adı ikinci hesap alamaz', async () => {
    await assertSucceeds(profilKur(hesap('A'), 'A', 'ayse', KOD_A))
    await assertFails(profilKur(hesap('B'), 'B', 'ayse', KOD_B))
  })

  it('aynı kodu ikinci hesap alamaz', async () => {
    await assertSucceeds(profilKur(hesap('A'), 'A', 'ayse', KOD_A))
    await assertFails(profilKur(hesap('B'), 'B', 'berk', KOD_A))
  })

  it('doğrulanmamış e-posta hesabı ad seçemez; Google/Apple seçer', async () => {
    await assertFails(profilKur(hesap('A', false), 'A', 'ayse', KOD_A))
    await assertSucceeds(profilKur(hesap('G', false, 'google.com'), 'G', 'gizem', KOD_B))
    await assertSucceeds(profilKur(hesap('P', false, 'apple.com'), 'P', 'pelin', KOD_C))
  })

  it('profili olmayan (yetim) ad rezervasyonu yapılamaz', async () => {
    const db = hesap('A').firestore()
    await assertFails(setDoc(doc(db, 'kullanici_adlari', 'ayse'), { uid: 'A', olusturma: serverTimestamp() }))
  })

  it('bir hesap iki ad tutamaz (profil yalnız birine işaret eder)', async () => {
    const c = hesap('A')
    const db = c.firestore()
    const b = writeBatch(db)
    b.set(doc(db, 'kullanici_adlari', 'ayse'), { uid: 'A', olusturma: serverTimestamp() })
    b.set(doc(db, 'kullanici_adlari', 'ayse2'), { uid: 'A', olusturma: serverTimestamp() })
    b.set(doc(db, 'kodlar', KOD_A), { uid: 'A', olusturma: serverTimestamp() })
    b.set(doc(db, 'kullanicilar', 'A'), { kullanici_adi: 'ayse', kod: KOD_A, ad_degisim: serverTimestamp(), sema_surumu: 1 })
    await assertFails(b.commit())
  })

  it('başkası adına ad ya da profil yazılamaz', async () => {
    const db = hesap('B').firestore()
    await assertFails(setDoc(doc(db, 'kullanicilar', 'A'), { kullanici_adi: 'ayse', kod: KOD_A, ad_degisim: serverTimestamp(), sema_surumu: 1 }))
    await assertFails(setDoc(doc(db, 'kullanici_adlari', 'ayse'), { uid: 'A', olusturma: serverTimestamp() }))
  })

  it.each([
    ['büyük harf', 'Ayse'],
    ['çok kısa', 'ab'],
    ['21 karakter', 'a'.repeat(21)],
    ['boşluk', 'ali veli'],
    ['baş alt çizgi', '_ali'],
    ['son nokta', 'ali.'],
    ['art arda nokta', 'ali..veli'],
    ['7 ardışık rakam', 'ali1234567'],
    ['Türkçe karakter', 'çağrı'],
  ])('geçersiz ad reddedilir: %s', async (_ad, ad) => {
    await assertFails(profilKur(hesap('A'), 'A', ad, KOD_A))
  })

  it('geçerli sınır adları kabul edilir (3, 20 karakter, nokta ve alt çizgi)', async () => {
    await assertSucceeds(profilKur(hesap('A'), 'A', 'abc', KOD_A))
    await assertSucceeds(profilKur(hesap('B'), 'B', 'a'.repeat(20), KOD_B))
    await assertSucceeds(profilKur(hesap('C'), 'C', 'a_b.c_9', KOD_C))
  })

  it('alanlar sayılı: fazla alan (eski yas_grubu dahil) ya da geçersiz kod biçimi reddedilir', async () => {
    await assertFails(profilKur(hesap('A'), 'A', 'ayse', KOD_A, { fazla: 'x' }))
    await assertFails(profilKur(hesap('A'), 'A', 'ayse', KOD_A, { yas_grubu: '18+' }))
    await assertFails(profilKur(hesap('A'), 'A', 'ayse', 'ABC0O1I2')) // alfabede olmayan karakterler
    await assertFails(profilKur(hesap('A'), 'A', 'ayse', 'abcd2222')) // küçük harf
  })

  it('ad → uid araması yok: kullanici_adlari okunamaz; profili yalnız sahibi okur', async () => {
    await tohumla('A', 'ayse', KOD_A)
    const b = hesap('B')
    await assertFails(getDoc(doc(b.firestore(), 'kullanici_adlari', 'ayse')))
    await assertFails(getDoc(doc(b.firestore(), 'kullanicilar', 'A')))
    await assertSucceeds(getDoc(doc(hesap('A').firestore(), 'kullanicilar', 'A')))
  })

  it('arkadaş kodu: doğrulanmış hesap tek belge okur, liste yok; doğrulanmamış okuyamaz', async () => {
    await tohumla('A', 'ayse', KOD_A)
    await assertSucceeds(getDoc(doc(hesap('B').firestore(), 'kodlar', KOD_A)))
    await assertFails(getDocs(collection(hesap('B').firestore(), 'kodlar')))
    await assertFails(getDoc(doc(hesap('B', false).firestore(), 'kodlar', KOD_A)))
  })
})

describe('kod kartı: ad ve resim', () => {
  const kodRef = (c: RulesTestContext, kod = KOD_A) => doc(c.firestore(), 'kodlar', kod)
  /** Yeni istemcinin ad değişikliği; `kartAdi` yoksa eski istemci. */
  function adDegistir(c: RulesTestContext, kartAdi?: string) {
    const db = c.firestore()
    const b = writeBatch(db)
    b.set(doc(db, 'kullanici_adlari', 'ayse2'), { uid: 'A', olusturma: serverTimestamp() })
    b.delete(doc(db, 'kullanici_adlari', 'ayse'))
    b.set(doc(db, 'kullanicilar', 'A'), { kullanici_adi: 'ayse2', kod: KOD_A, ad_degisim: serverTimestamp(), sema_surumu: 1 })
    if (kartAdi) b.update(doc(db, 'kodlar', KOD_A), { ad: kartAdi })
    return b.commit()
  }
  beforeEach(async () => {
    await tohumla('A', 'ayse', KOD_A)
    await tohumla('B', 'berk', KOD_B)
  })

  it('profil açılırken kart yazılır; başkasının adıyla açılamaz', async () => {
    const kur = (ad: string) => {
      const db = hesap('C').firestore()
      const b = writeBatch(db)
      b.set(doc(db, 'kullanici_adlari', 'can'), { uid: 'C', olusturma: serverTimestamp() })
      b.set(doc(db, 'kodlar', KOD_C), { uid: 'C', olusturma: serverTimestamp(), ad, resim: 'rabi-07' })
      b.set(doc(db, 'kullanicilar', 'C'), { kullanici_adi: 'can', kod: KOD_C, ad_degisim: serverTimestamp(), sema_surumu: 1 })
      return b.commit()
    }
    await assertFails(kur('berk'))
    await assertSucceeds(kur('can'))
  })

  it('sahibi eski kodunu tamamlar, resmini değiştirir ve kaldırır; başkası okur', async () => {
    const c = hesap('A')
    await assertSucceeds(updateDoc(kodRef(c), { ad: 'ayse', resim: 'rabi-07' }))
    await assertSucceeds(updateDoc(kodRef(c), { resim: 'rabi-03' }))
    await assertSucceeds(updateDoc(kodRef(c), { resim: deleteField() }))
    await assertSucceeds(getDoc(kodRef(hesap('B'))))
  })

  it.each([
    ['başkasının adı', { ad: 'berk' }],
    ['uydurma ad', { ad: 'rabi_destek' }],
    ['ad metin değil', { ad: 5 }],
    ['resim adresi', { ad: 'ayse', resim: 'https://x/a.png' }],
    ['fazla alan', { ad: 'ayse', not: 'x' }],
    ['başka hesaba devir', { uid: 'B' }],
    ['olusturma değişimi', { olusturma: serverTimestamp() }],
  ])('sahibi de yazamaz: %s', async (_ad, v) => {
    await assertFails(updateDoc(kodRef(hesap('A')), v as never))
  })

  it('başkasının kodu değiştirilemez, silinemez', async () => {
    await assertFails(updateDoc(kodRef(hesap('B')), { ad: 'berk' }))
    await assertFails(updateDoc(kodRef(hesap('B')), { ad: 'ayse' }))
    await assertFails(setDoc(kodRef(hesap('B')), { uid: 'B', olusturma: serverTimestamp(), ad: 'berk' }))
    await assertFails(deleteDoc(kodRef(hesap('B'))))
    await assertFails(updateDoc(kodRef(hesap('A', false)), { ad: 'ayse' }))
  })

  it('ad değişince kart aynı yazımda güncellenir; eski ad yazılamaz', async () => {
    await assertFails(adDegistir(hesap('A'), 'ayse'))
    await assertSucceeds(adDegistir(hesap('A'), 'ayse2'))
  })

  it('eski istemci kartı bilmeden ad değiştirir, sonra yeni istemci düzeltir', async () => {
    await assertSucceeds(updateDoc(kodRef(hesap('A')), { ad: 'ayse' }))
    await assertSucceeds(adDegistir(hesap('A')))
    await assertSucceeds(updateDoc(kodRef(hesap('A')), { ad: 'ayse2' }))
  })

  it('askıdaki hesabın kartını yalnız kendisi okur', async () => {
    await ortam.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), 'kullanicilar', 'A', 'moderasyon', 'durum'), { askida: true }))
    await assertFails(getDoc(kodRef(hesap('B'))))
    await assertSucceeds(getDoc(kodRef(hesap('A'))))
  })
})

describe('kullanıcı adı değiştirme', () => {
  function degistir(c: RulesTestContext, uid: string, yeni: string, eski: string | null, ek: Record<string, unknown> = {}) {
    const db = c.firestore()
    const b = writeBatch(db)
    b.set(doc(db, 'kullanici_adlari', yeni), { uid, olusturma: serverTimestamp() })
    if (eski) b.delete(doc(db, 'kullanici_adlari', eski))
    b.update(doc(db, 'kullanicilar', uid), { kullanici_adi: yeni, ad_degisim: serverTimestamp(), ...ek })
    return b.commit()
  }

  it('yedi gün dolduysa değişir; eski ad serbest kalır, kod aynı kalır', async () => {
    await tohumla('A', 'ayse', KOD_A)
    await assertSucceeds(degistir(hesap('A'), 'A', 'yeni_ad', 'ayse'))
    // Eski ad artık başkasına açık.
    await assertSucceeds(profilKur(hesap('B'), 'B', 'ayse', KOD_B))
  })

  it('yedi gün dolmadan değişmez', async () => {
    await tohumla('A', 'ayse', KOD_A, Timestamp.fromMillis(Date.now() - 2 * GUN))
    await assertFails(degistir(hesap('A'), 'A', 'yeni_ad', 'ayse'))
  })

  it('eski adı bırakmadan (iki ad tutarak) değişmez', async () => {
    await tohumla('A', 'ayse', KOD_A)
    await assertFails(degistir(hesap('A'), 'A', 'yeni_ad', null))
  })

  it('başkasının adına değişmez', async () => {
    await tohumla('A', 'ayse', KOD_A)
    await tohumla('B', 'berk', KOD_B)
    await assertFails(degistir(hesap('A'), 'A', 'berk', 'ayse'))
  })

  it('kod değiştirilemez', async () => {
    await tohumla('A', 'ayse', KOD_A)
    const db = hesap('A').firestore()
    await assertFails(setDoc(doc(db, 'kullanicilar', 'A'), { kullanici_adi: 'ayse', kod: KOD_B, ad_degisim: Timestamp.now(), sema_surumu: 1 }))
  })

  it('sahibi başkasının adını silemez; kendi adını silebilir (hesap silme)', async () => {
    await tohumla('A', 'ayse', KOD_A)
    await assertFails(deleteDoc(doc(hesap('B').firestore(), 'kullanici_adlari', 'ayse')))
    await assertSucceeds(deleteDoc(doc(hesap('A').firestore(), 'kullanici_adlari', 'ayse')))
  })
})

// --- Arkadaşlık -----------------------------------------------------------------

const istekRef = (c: RulesTestContext, hedef: string, gonderen: string) => doc(c.firestore(), 'istekler', hedef, 'gelen', gonderen)
const bagRef = (c: RulesTestContext, uid: string, diger: string) => doc(c.firestore(), 'arkadaslar', uid, 'liste', diger)
const engelRef = (c: RulesTestContext, uid: string, hedef: string) => doc(c.firestore(), 'engeller', uid, 'liste', hedef)

async function ikiProfil() {
  await tohumla('A', 'ayse', KOD_A)
  await tohumla('B', 'berk', KOD_B)
}

function istekGonder(c: RulesTestContext, hedef: string, gonderen: string, ad: string) {
  return setDoc(istekRef(c, hedef, gonderen), { gonderen_adi: ad, olusturma: serverTimestamp() })
}

/** B, A'nın isteğini kabul eder: iki yönlü bağ + istek silme, tek yazım. */
function kabulBatch(c: RulesTestContext, kabulEden: string, gonderen: string, gonderenAdi: string, kabulEdenAdi: string) {
  const b = writeBatch(c.firestore())
  b.set(bagRef(c, kabulEden, gonderen), { ad: gonderenAdi, olusturma: serverTimestamp() })
  b.set(bagRef(c, gonderen, kabulEden), { ad: kabulEdenAdi, olusturma: serverTimestamp() })
  b.delete(istekRef(c, kabulEden, gonderen))
  return b.commit()
}

async function arkadasYap() {
  await ikiProfil()
  await assertSucceeds(istekGonder(hesap('A'), 'B', 'A', 'ayse'))
  await assertSucceeds(kabulBatch(hesap('B'), 'B', 'A', 'ayse', 'berk'))
}

describe('arkadaş isteği', () => {
  it('doğrulanmış hesap, doğru adıyla istek gönderir; hedef okur', async () => {
    await ikiProfil()
    await assertSucceeds(istekGonder(hesap('A'), 'B', 'A', 'ayse'))
    await assertSucceeds(getDocs(collection(hesap('B').firestore(), 'istekler', 'B', 'gelen')))
    await assertSucceeds(getDoc(istekRef(hesap('A'), 'B', 'A'))) // gönderen kendi isteğine bakabilir
  })

  it('canlı istek dinleyicisinin sorgusu (zamana göre, sınırlı) yalnız hedefe açık', async () => {
    await ikiProfil()
    await assertSucceeds(istekGonder(hesap('A'), 'B', 'A', 'ayse'))
    const sorgu = (c: RulesTestContext) => query(collection(c.firestore(), 'istekler', 'B', 'gelen'), orderBy('olusturma', 'desc'), limit(10))
    await assertSucceeds(getDocs(sorgu(hesap('B'))))
    await assertFails(getDocs(sorgu(hesap('C'))))
  })

  it('gönderen başkası adına istek yazamaz; adı profildekiyle aynı olmalı', async () => {
    await ikiProfil()
    await assertFails(istekGonder(hesap('B'), 'B', 'A', 'ayse'))
    await assertFails(istekGonder(hesap('A'), 'B', 'A', 'baskaad'))
  })

  it('kendine, profili olmayana ve doğrulanmamış hesaptan istek gönderilemez', async () => {
    await ikiProfil()
    await assertFails(istekGonder(hesap('A'), 'A', 'A', 'ayse'))
    await assertFails(istekGonder(hesap('A'), 'YOK', 'A', 'ayse'))
    await assertFails(istekGonder(hesap('A', false), 'B', 'A', 'ayse'))
  })

  it('isteği yabancı okuyamaz ya da silemez; hedef ve gönderen siler', async () => {
    await ikiProfil()
    await assertSucceeds(istekGonder(hesap('A'), 'B', 'A', 'ayse'))
    await assertFails(getDocs(collection(hesap('C').firestore(), 'istekler', 'B', 'gelen')))
    await assertFails(deleteDoc(istekRef(hesap('C'), 'B', 'A')))
    await assertSucceeds(deleteDoc(istekRef(hesap('A'), 'B', 'A')))
    await assertSucceeds(istekGonder(hesap('A'), 'B', 'A', 'ayse'))
    await assertSucceeds(deleteDoc(istekRef(hesap('B'), 'B', 'A')))
  })

  it('istek güncellenemez (üzerine yazılamaz)', async () => {
    await ikiProfil()
    await assertSucceeds(istekGonder(hesap('A'), 'B', 'A', 'ayse'))
    await assertFails(istekGonder(hesap('A'), 'B', 'A', 'ayse'))
  })

  it('engelli hesaba istek gönderilemez (iki yönde)', async () => {
    await ikiProfil()
    await assertSucceeds(setDoc(engelRef(hesap('B'), 'B', 'A'), { ad: 'ayse', olusturma: serverTimestamp() }))
    await assertFails(istekGonder(hesap('A'), 'B', 'A', 'ayse'))
    await assertFails(istekGonder(hesap('B'), 'A', 'B', 'berk'))
  })
})

describe('arkadaşlık kabulü ve bağ', () => {
  it('hedef kabul edince iki yönlü bağ kurulur, istek silinir', async () => {
    await arkadasYap()
    await assertSucceeds(getDoc(bagRef(hesap('A'), 'A', 'B')))
    await assertSucceeds(getDoc(bagRef(hesap('B'), 'B', 'A')))
    await assertSucceeds(getDocs(collection(hesap('A').firestore(), 'arkadaslar', 'A', 'liste')))
    const s = await getDoc(istekRef(hesap('B'), 'B', 'A'))
    if (s.exists()) throw new Error('istek silinmedi')
  })

  it('istek yokken bağ kurulamaz', async () => {
    await ikiProfil()
    await assertFails(kabulBatch(hesap('B'), 'B', 'A', 'ayse', 'berk'))
  })

  it('gönderen kendi isteğini kabul edemez', async () => {
    await ikiProfil()
    await assertSucceeds(istekGonder(hesap('A'), 'B', 'A', 'ayse'))
    await assertFails(kabulBatch(hesap('A'), 'A', 'B', 'berk', 'ayse'))
  })

  it('yabancı iki hesap arasında bağ kuramaz', async () => {
    await ikiProfil()
    await tohumla('C', 'cem', KOD_C)
    await assertSucceeds(istekGonder(hesap('A'), 'B', 'A', 'ayse'))
    await assertFails(kabulBatch(hesap('C'), 'B', 'A', 'ayse', 'berk'))
  })

  it('tek taraflı bağ (karşılıksız) reddedilir', async () => {
    await ikiProfil()
    await assertSucceeds(istekGonder(hesap('A'), 'B', 'A', 'ayse'))
    await assertFails(setDoc(bagRef(hesap('B'), 'B', 'A'), { ad: 'ayse', olusturma: serverTimestamp() }))
  })

  it('bağdaki ad karşı tarafın gerçek adı olmalı', async () => {
    await ikiProfil()
    await assertSucceeds(istekGonder(hesap('A'), 'B', 'A', 'ayse'))
    await assertFails(kabulBatch(hesap('B'), 'B', 'A', 'sahteaд', 'berk'))
    await assertFails(kabulBatch(hesap('B'), 'B', 'A', 'ayse', 'sahte'))
  })

  it('engelle sonrası istek olsa bile bağ kurulamaz', async () => {
    await ikiProfil()
    await assertSucceeds(istekGonder(hesap('A'), 'B', 'A', 'ayse'))
    await assertSucceeds(setDoc(engelRef(hesap('B'), 'B', 'A'), { ad: 'ayse', olusturma: serverTimestamp() }))
    await assertFails(kabulBatch(hesap('B'), 'B', 'A', 'ayse', 'berk'))
  })

  it('doğrulanmamış hesap kabul edemez', async () => {
    await ikiProfil()
    await assertSucceeds(istekGonder(hesap('A'), 'B', 'A', 'ayse'))
    await assertFails(kabulBatch(hesap('B', false), 'B', 'A', 'ayse', 'berk'))
  })

  it('bağı yalnız iki taraf okur/siler; yabancı ve güncelleme yok', async () => {
    await arkadasYap()
    await tohumla('C', 'cem', KOD_C)
    await assertFails(getDoc(bagRef(hesap('C'), 'A', 'B')))
    await assertFails(getDocs(collection(hesap('B').firestore(), 'arkadaslar', 'A', 'liste')))
    await assertFails(deleteDoc(bagRef(hesap('C'), 'A', 'B')))
    await assertFails(setDoc(bagRef(hesap('A'), 'A', 'B'), { ad: 'berk', olusturma: serverTimestamp() }))
    // Çıkarma: A her iki belgeyi de siler.
    const a = hesap('A')
    const b = writeBatch(a.firestore())
    b.delete(bagRef(a, 'A', 'B'))
    b.delete(bagRef(a, 'B', 'A'))
    await assertSucceeds(b.commit())
  })
})

describe('engel', () => {
  it('yalnız sahibi okur/yazar/siler; hedef göremez', async () => {
    await ikiProfil()
    await assertSucceeds(setDoc(engelRef(hesap('A'), 'A', 'B'), { ad: 'berk', olusturma: serverTimestamp() }))
    await assertFails(getDoc(engelRef(hesap('B'), 'A', 'B')))
    await assertFails(setDoc(engelRef(hesap('B'), 'A', 'B'), { ad: 'berk', olusturma: serverTimestamp() }))
    await assertSucceeds(getDocs(collection(hesap('A').firestore(), 'engeller', 'A', 'liste')))
    await assertFails(deleteDoc(engelRef(hesap('B'), 'A', 'B')))
    await assertSucceeds(deleteDoc(engelRef(hesap('A'), 'A', 'B')))
  })

  it('kendini engelleyemez, doğrulanmamış engelleyemez, geçersiz ad reddedilir', async () => {
    await assertFails(setDoc(engelRef(hesap('A'), 'A', 'A'), { ad: 'ayse', olusturma: serverTimestamp() }))
    await assertFails(setDoc(engelRef(hesap('A', false), 'A', 'B'), { ad: 'berk', olusturma: serverTimestamp() }))
    await assertFails(setDoc(engelRef(hesap('A'), 'A', 'B'), { ad: 'Serbest Metin!', olusturma: serverTimestamp() }))
  })

  it('engelle akışı: bağ, iki istek ve engel tek yazımda', async () => {
    await arkadasYap()
    const a = hesap('A')
    const b = writeBatch(a.firestore())
    b.set(engelRef(a, 'A', 'B'), { ad: 'berk', olusturma: serverTimestamp() })
    b.delete(bagRef(a, 'A', 'B'))
    b.delete(bagRef(a, 'B', 'A'))
    b.delete(istekRef(a, 'A', 'B'))
    b.delete(istekRef(a, 'B', 'A'))
    await assertSucceeds(b.commit())
    // Engel sonrası B'nin özet okuması ve yeni istek kapalı.
    await assertFails(istekGonder(hesap('B'), 'A', 'B', 'berk'))
  })
})

describe('şikâyet', () => {
  const sikayet = (ek: Record<string, unknown> = {}) => ({ kimden: 'A', hedef: 'B', sebep: 'rahatsiz', zaman: serverTimestamp(), ...ek })

  it('sabit sebeple create edilir; okuma, güncelleme, silme yok', async () => {
    const c = hesap('A')
    for (const sebep of ['rahatsiz', 'sahte', 'uygunsuz_ad', 'diger']) {
      await assertSucceeds(addDoc(collection(c.firestore(), 'sikayetler'), sikayet({ sebep })))
    }
    const d = doc(c.firestore(), 'sikayetler', 'x')
    await assertSucceeds(setDoc(d, sikayet()))
    await assertFails(getDoc(d))
    await assertFails(getDocs(collection(c.firestore(), 'sikayetler')))
    await assertFails(setDoc(d, sikayet({ sebep: 'diger' })))
    await assertFails(deleteDoc(d))
  })

  it('serbest metin, geçersiz sebep, başkası adına, kendine, doğrulanmamış hesap reddedilir', async () => {
    const c = hesap('A')
    const k = collection(c.firestore(), 'sikayetler')
    await assertFails(addDoc(k, sikayet({ sebep: 'bana kötü yazdı' })))
    await assertFails(addDoc(k, sikayet({ aciklama: 'serbest metin' })))
    await assertFails(addDoc(k, sikayet({ kimden: 'Z' })))
    await assertFails(addDoc(k, sikayet({ hedef: 'A' })))
    await assertFails(addDoc(collection(hesap('A', false).firestore(), 'sikayetler'), sikayet()))
  })
})

// --- Özet -------------------------------------------------------------------------

const HAFTA = '2026-12-07'
const ozetRef = (c: RulesTestContext, uid: string, hafta = HAFTA) => doc(c.firestore(), 'ozetler', uid, 'haftalar', hafta)

const ALANLAR = ['st', 'sb', 'oy', 'pdk', 'pad', 'tur', 'osn'] as const

/** Yedi günün dizgesi; `ek`: gün indeksi → o günün alan değerleri (öbürleri 0). */
function gunler(ek: Record<number, Partial<Record<(typeof ALANLAR)[number], number | string>>> = {}): string {
  return Array.from({ length: 7 }, (_, i) => ALANLAR.map((a) => ek[i]?.[a] ?? 0).join(',')).join(';')
}

function ozet(ek: Record<string, unknown> = {}) {
  return {
    kullanici_adi: 'ayse',
    baslangic: Timestamp.fromMillis(Date.now() - 2 * GUN),
    gunler: gunler({ 0: { st: 40, sb: 20 } }),
    rozet_sayisi: 5,
    seri: 3,
    rekorlar: [{ o: 'islem', d: 20 }, { o: 'yazim', d: 12 }],
    guncelleme: serverTimestamp(),
    ...ek,
  }
}

describe('haftalık özet', () => {
  it('sahibi yazar ve okur; belge kimliği tarih biçiminde olmalı', async () => {
    await ikiProfil()
    const a = hesap('A')
    await assertSucceeds(setDoc(ozetRef(a, 'A'), ozet()))
    await assertSucceeds(getDoc(ozetRef(a, 'A')))
    await assertSucceeds(setDoc(ozetRef(a, 'A'), ozet({ seri: 4 }))) // güncelleme
    await assertFails(setDoc(ozetRef(a, 'A', 'bu-hafta'), ozet()))
  })

  it('tireli oyun kimliği (cumle-turleri, isim-soylu) kabul; büyük harf ve boşluk ret', async () => {
    await ikiProfil()
    const a = hesap('A')
    await assertSucceeds(setDoc(ozetRef(a, 'A'), ozet({ rekorlar: [{ o: 'cumle-turleri', d: 7 }, { o: 'isim-soylu', d: 3 }] })))
    await assertFails(setDoc(ozetRef(a, 'A'), ozet({ rekorlar: [{ o: 'Islem', d: 7 }] })))
    await assertFails(setDoc(ozetRef(a, 'A'), ozet({ rekorlar: [{ o: 'cumle turleri', d: 7 }] })))
  })

  it('yalnız kabul edilmiş arkadaş okur; yabancı ve engellenen okuyamaz', async () => {
    await arkadasYap()
    await tohumla('C', 'cem', KOD_C)
    await assertSucceeds(setDoc(ozetRef(hesap('A'), 'A'), ozet()))
    await assertSucceeds(getDoc(ozetRef(hesap('B'), 'A')))
    await assertFails(getDoc(ozetRef(hesap('C'), 'A')))
    await assertFails(getDoc(ozetRef(hesap('B', false), 'A')))
    // Bağ kopunca okuma anında kapanır.
    const a = hesap('A')
    const b = writeBatch(a.firestore())
    b.delete(bagRef(a, 'A', 'B'))
    b.delete(bagRef(a, 'B', 'A'))
    await assertSucceeds(b.commit())
    await assertFails(getDoc(ozetRef(hesap('B'), 'A')))
  })

  it('bekleyen istek arkadaşlık sayılmaz', async () => {
    await ikiProfil()
    await assertSucceeds(setDoc(ozetRef(hesap('A'), 'A'), ozet()))
    await assertSucceeds(istekGonder(hesap('B'), 'A', 'B', 'berk'))
    await assertFails(getDoc(ozetRef(hesap('B'), 'A')))
  })

  it('arkadaş bile yazamaz, listeleyemez; yabancı belge yazılamaz', async () => {
    await arkadasYap()
    await assertFails(setDoc(ozetRef(hesap('B'), 'A'), ozet()))
    await assertSucceeds(setDoc(ozetRef(hesap('A'), 'A'), ozet()))
    await assertFails(getDocs(collection(hesap('B').firestore(), 'ozetler', 'A', 'haftalar')))
    await assertSucceeds(getDocs(collection(hesap('A').firestore(), 'ozetler', 'A', 'haftalar')))
    await assertFails(deleteDoc(ozetRef(hesap('B'), 'A')))
    await assertSucceeds(deleteDoc(ozetRef(hesap('A'), 'A')))
  })

  it('deneme netleri isteğe bağlı: yalnız tarih ve toplam net, biçim ve uzunluk denetli', async () => {
    await arkadasYap()
    const a = hesap('A')
    await assertSucceeds(setDoc(ozetRef(a, 'A'), ozet({ denemeler: 'T,20261115:52.5,20261206:56.5;A,20261206:28.25' })))
    await assertSucceeds(getDoc(ozetRef(hesap('B'), 'A')))
    await assertSucceeds(setDoc(ozetRef(a, 'A'), ozet({ denemeler: 'A,20261206:-2.75' })))
    await assertSucceeds(setDoc(ozetRef(a, 'A'), ozet())) // anahtar kapandı: alan düşer
    // Deneme adı, ders neti, tavan üstü net, bozuk tarih, 7. nokta, dizgi olmayan değer.
    await assertFails(setDoc(ozetRef(a, 'A'), ozet({ denemeler: 'T,20261206:56.5,Limit' })))
    await assertFails(setDoc(ozetRef(a, 'A'), ozet({ denemeler: 'T,20261206:161' })))
    await assertFails(setDoc(ozetRef(a, 'A'), ozet({ denemeler: 'T,20261306:50' })))
    await assertFails(setDoc(ozetRef(a, 'A'), ozet({ denemeler: 'T' + ',20261201:50'.repeat(7) })))
    await assertFails(setDoc(ozetRef(a, 'A'), ozet({ denemeler: 'T,20261206:50;A,20261206:30;T,20261206:50' })))
    await assertFails(setDoc(ozetRef(a, 'A'), ozet({ denemeler: [{ tur: 'tyt', net: 50 }] })))
    await assertFails(setDoc(ozetRef(a, 'A'), ozet({ denemeler: 'Y,20261206:50' })))
  })

  it('profil resmi isteğe bağlı: yalnız Rabi resmi kimliği, URL ya da veri değil', async () => {
    await arkadasYap()
    const a = hesap('A')
    await assertSucceeds(setDoc(ozetRef(a, 'A'), ozet({ resim: 'rabi-07' })))
    await assertSucceeds(getDoc(ozetRef(hesap('B'), 'A')))
    // Bu sürümün bilmediği ama biçimi doğru kimlik (yeni resim kural yayını istemesin).
    await assertSucceeds(setDoc(ozetRef(a, 'A'), ozet({ resim: 'rabi-42', denemeler: 'T,20261206:56.5' })))
    await assertSucceeds(setDoc(ozetRef(a, 'A'), ozet())) // resim kaldırıldı: alan düşer
    await assertFails(setDoc(ozetRef(a, 'A'), ozet({ resim: 'https://ornek.com/a.png' })))
    await assertFails(setDoc(ozetRef(a, 'A'), ozet({ resim: 'data:image/png;base64,AAAA' })))
    await assertFails(setDoc(ozetRef(a, 'A'), ozet({ resim: 'rabi-7' })))
    await assertFails(setDoc(ozetRef(a, 'A'), ozet({ resim: 'rabi-007' })))
    await assertFails(setDoc(ozetRef(a, 'A'), ozet({ resim: 7 })))
  })

  it('doğrulanmamış hesap özet yazamaz', async () => {
    await ikiProfil()
    await assertFails(setDoc(ozetRef(hesap('A', false), 'A'), ozet()))
  })

  it('kullanıcı adı profildekiyle aynı olmalı', async () => {
    await ikiProfil()
    await assertFails(setDoc(ozetRef(hesap('A'), 'A'), ozet({ kullanici_adi: 'baskasi' })))
  })

  it('profili olmayan hesap özet yazamaz', async () => {
    await assertFails(setDoc(ozetRef(hesap('Z'), 'Z'), ozet()))
  })

  it.each([
    ['günlük soru tavanı (st 1501)', { gunler: gunler({ 0: { st: 1501 } }) }],
    ['günlük soru bankası tavanı (sb 1501)', { gunler: gunler({ 2: { sb: 1501 } }) }],
    ['oyun cevabı tavanı (oy 5001)', { gunler: gunler({ 3: { oy: 5001 } }) }],
    ['pomodoro dakikası tavanı (pdk 721)', { gunler: gunler({ 1: { pdk: 721 } }) }],
    ['pomodoro adedi tavanı (pad 49)', { gunler: gunler({ 6: { pad: 49 } }) }],
    ['oyun turu tavanı (tur 401)', { gunler: gunler({ 4: { tur: 401 } }) }],
    ['oyun saniyesi tavanı (osn 14401)', { gunler: gunler({ 5: { osn: 14401 } }) }],
    ['negatif sayı', { gunler: gunler({ 0: { st: -1 } }) }],
    ['ondalık sayı', { gunler: gunler({ 0: { st: '1.5' } }) }],
    ['baştaki sıfır', { gunler: gunler({ 0: { st: '040' } }) }],
    ['metin değer', { gunler: gunler({ 0: { st: 'abc' } }) }],
    ['altı gün', { gunler: gunler().split(';').slice(0, 6).join(';') }],
    ['sekiz gün', { gunler: gunler() + ';0,0,0,0,0,0,0' }],
    ['eksik gün alanı', { gunler: gunler().replace('0,0,0,0,0,0,0', '0,0,0,0,0,0') }],
    ['fazla gün alanı', { gunler: gunler().replace('0,0,0,0,0,0,0', '0,0,0,0,0,0,0,0') }],
    ['dizge değil (harita)', { gunler: { g0: 1 } }],
    ['eski biçim (g0 alanı)', { g0: { st: 1 } }],
    ['rozet tavanı (501)', { rozet_sayisi: 501 }],
    ['seri tavanı (3651)', { seri: 3651 }],
    ['rekor biçimsiz oyun kimliği', { rekorlar: [{ o: 'Sahte Oyun!', d: 3 }] }],
    ['rekor tavanı (1001)', { rekorlar: [{ o: 'islem', d: 1001 }] }],
    ['negatif rekor', { rekorlar: [{ o: 'islem', d: -1 }] }],
    ['dört rekor', { rekorlar: [1, 2, 3, 4].map((d) => ({ o: 'islem', d })) }],
    ['rekorda fazla alan', { rekorlar: [{ o: 'islem', d: 1, x: 1 }] }],
    ['rekorlar liste değil', { rekorlar: { islem: 3 } }],
    ['fazla üst alan', { ekstra: 'x' }],
    ['sunucu saati olmayan guncelleme', { guncelleme: Timestamp.fromMillis(1) }],
    ['sekiz günden eski hafta', { baslangic: Timestamp.fromMillis(Date.now() - 30 * GUN) }],
    ['gelecekteki hafta', { baslangic: Timestamp.fromMillis(Date.now() + 10 * GUN) }],
  ])('reddedilir: %s', async (_ad, ek) => {
    await ikiProfil()
    await assertFails(setDoc(ozetRef(hesap('A'), 'A'), ozet(ek)))
  })

  it('tavan değerleri tam sınırda kabul edilir', async () => {
    await ikiProfil()
    const dolu = { st: 1500, sb: 1500, oy: 5000, pdk: 720, pad: 48, tur: 400, osn: 14400 }
    await assertSucceeds(
      setDoc(ozetRef(hesap('A'), 'A'), ozet({ gunler: gunler({ 0: dolu, 6: dolu }), rozet_sayisi: 500, seri: 3650, rekorlar: [{ o: 'islem', d: 1000 }, { o: 'trigonometri', d: 1000 }, { o: 'yazim', d: 0 }] })),
    )
  })
})

describe('mevcut kurallar bozulmadı', () => {
  it('hatali-sorular create açık, okuma kapalı; tanımsız yol kapalı', async () => {
    const c = hesap('A')
    await assertFails(getDoc(doc(c.firestore(), 'hatali-sorular', 'x')))
    await assertFails(setDoc(doc(c.firestore(), 'baska-koleksiyon', 'x'), { a: 1 }))
    await assertFails(setDoc(doc(c.firestore(), 'arkadaslar', 'A'), { a: 1 }))
  })
})

describe('hesap silme: giden bekleyen istekler', () => {
  it('gönderen, kendi adıyla koleksiyon grubunu sorgulayıp giden isteğini siler; başkası listeleyemez', async () => {
    await ikiProfil()
    await assertSucceeds(istekGonder(hesap('A'), 'B', 'A', 'ayse'))
    const a = hesap('A').firestore()
    const s = await assertSucceeds(getDocs(query(collectionGroup(a, 'gelen'), where('gonderen_adi', '==', 'ayse'))))
    if (s.size !== 1) throw new Error(`1 istek beklenirdi, ${s.size} bulundu`)
    // Başkasının adıyla sorgu ve sorgusuz grup okuması kapalı.
    await assertFails(getDocs(query(collectionGroup(hesap('B').firestore(), 'gelen'), where('gonderen_adi', '==', 'ayse'))))
    await assertFails(getDocs(query(collectionGroup(a, 'gelen'), where('gonderen_adi', '==', 'berk'))))
    await assertFails(getDocs(collectionGroup(a, 'gelen')))
    // Silme yalnız gönderende (ve hedefte); üçüncü kişide değil.
    await assertFails(deleteDoc(istekRef(hesap('C'), 'B', 'A')))
    await assertSucceeds(deleteDoc(s.docs[0].ref))
  })
})

// --- Davet (lib/davet-odulu.ts) ---------------------------------------------------

describe('davet: davet_eden, davetli istek ve işaretli bağ', () => {
  /** Yeni hesap (N): profil `olusturma` ile, `yasGun` gün önce açılmış. */
  async function yeniHesap(uid: string, ad: string, kod: string, yasGun = 1, ek: Record<string, unknown> = {}) {
    await ortam.withSecurityRulesDisabled(async (c) => {
      const db = c.firestore()
      const t = Timestamp.fromMillis(Date.now() - yasGun * GUN)
      await setDoc(doc(db, 'kullanicilar', uid), { kullanici_adi: ad, kod, ad_degisim: t, sema_surumu: 1, olusturma: t, ...ek })
      await setDoc(doc(db, 'kullanici_adlari', ad), { uid, olusturma: Timestamp.now() })
      await setDoc(doc(db, 'kodlar', kod), { uid, olusturma: Timestamp.now() })
    })
  }

  /** N, X'e davetli istek gönderir ve profiline X'i yazar (istemcinin yaptığı tek yazım). */
  function davetliIstek(c: RulesTestContext, hedef: string, gonderen: string, ad: string, davetEden = hedef) {
    const b = writeBatch(c.firestore())
    b.set(istekRef(c, hedef, gonderen), { gonderen_adi: ad, olusturma: serverTimestamp(), davet: true })
    b.update(doc(c.firestore(), 'kullanicilar', gonderen), { davet_eden: davetEden })
    return b.commit()
  }

  function davetliKabul(c: RulesTestContext, kabulEden: string, gonderen: string, gonderenAdi: string, kabulEdenAdi: string, isaretTaraf: 'ben' | 'o' = 'ben') {
    const b = writeBatch(c.firestore())
    b.set(bagRef(c, kabulEden, gonderen), { ad: gonderenAdi, olusturma: serverTimestamp(), ...(isaretTaraf === 'ben' ? { davet: true } : {}) })
    b.set(bagRef(c, gonderen, kabulEden), { ad: kabulEdenAdi, olusturma: serverTimestamp(), ...(isaretTaraf === 'o' ? { davet: true } : {}) })
    b.delete(istekRef(c, kabulEden, gonderen))
    return b.commit()
  }

  it('yeni profil olusturma\'yı sunucu saatiyle yazar; uydurma olusturma ve davet_eden ile açılamaz', async () => {
    await assertSucceeds(profilKur(hesap('A'), 'A', 'ayse', KOD_A, { olusturma: serverTimestamp() }))
    await assertFails(profilKur(hesap('B'), 'B', 'berk', KOD_B, { olusturma: Timestamp.fromMillis(Date.now() - GUN) }))
    await assertFails(profilKur(hesap('B'), 'B', 'berk', KOD_B, { olusturma: serverTimestamp(), davet_eden: 'A' }))
  })

  it('tam akış: 7 gün içinde davetli istek, kabulde davet edenin bağı işaretli', async () => {
    await tohumla('X', 'xavi', KOD_A)
    await yeniHesap('N', 'nur', KOD_B)
    await assertSucceeds(davetliIstek(hesap('N'), 'X', 'N', 'nur'))
    await assertSucceeds(davetliKabul(hesap('X'), 'X', 'N', 'nur', 'xavi'))
    const bag = await getDoc(bagRef(hesap('X'), 'X', 'N'))
    if (bag.data()?.davet !== true) throw new Error('bağ işaretlenmedi')
  })

  it('7 gün geçmiş ya da olusturma\'sı olmayan (eski) profil davet_eden yazamaz', async () => {
    await tohumla('X', 'xavi', KOD_A)
    await yeniHesap('N', 'nur', KOD_B, 8)
    await assertFails(davetliIstek(hesap('N'), 'X', 'N', 'nur'))
    await tohumla('E', 'eski', KOD_C)
    await assertFails(davetliIstek(hesap('E'), 'X', 'E', 'eski'))
    // Davetsiz istek her zaman gider.
    await assertSucceeds(istekGonder(hesap('N'), 'X', 'N', 'nur'))
  })

  it('kendini davet edemez; istek gitmeyen birini davet eden yazamaz', async () => {
    await tohumla('X', 'xavi', KOD_A)
    await yeniHesap('N', 'nur', KOD_B)
    await assertFails(updateProfil(hesap('N'), 'N', { davet_eden: 'N' }))
    await assertFails(updateProfil(hesap('N'), 'N', { davet_eden: 'X' })) // istek yok
    await assertFails(davetliIstek(hesap('N'), 'X', 'N', 'nur', 'Z')) // istek X'e, yazılan Z
  })

  it('davet_eden bir kez yazılır, değiştirilemez ve silinemez (olusturma ile birlikte düşmedikçe)', async () => {
    await tohumla('X', 'xavi', KOD_A)
    await tohumla('Y', 'yusuf', KOD_C)
    await yeniHesap('N', 'nur', KOD_B)
    await assertSucceeds(davetliIstek(hesap('N'), 'X', 'N', 'nur'))
    await assertFails(davetliIstek(hesap('N'), 'Y', 'N', 'nur'))
    await assertFails(updateProfil(hesap('N'), 'N', { davet_eden: 'Y' }))
    await assertFails(updateProfil(hesap('N'), 'N', { olusturma: Timestamp.now() }))
  })

  it('eski istemci ad değişikliğinde olusturma ve davet_eden birlikte düşebilir (geri eklenemez)', async () => {
    await tohumla('X', 'xavi', KOD_A)
    await yeniHesap('N', 'nur', KOD_B, 10, { ad_degisim: Timestamp.fromMillis(Date.now() - 10 * GUN) })
    const db = hesap('N').firestore()
    const b = writeBatch(db)
    b.set(doc(db, 'kullanici_adlari', 'nur2'), { uid: 'N', olusturma: serverTimestamp() })
    b.delete(doc(db, 'kullanici_adlari', 'nur'))
    b.set(doc(db, 'kullanicilar', 'N'), { kullanici_adi: 'nur2', kod: KOD_B, ad_degisim: serverTimestamp(), sema_surumu: 1 })
    await assertSucceeds(b.commit())
  })

  it('davetsiz istekte (ya da başkasını davet edende) kabul eden bağı işaretleyemez', async () => {
    await tohumla('X', 'xavi', KOD_A)
    await yeniHesap('N', 'nur', KOD_B)
    await assertSucceeds(istekGonder(hesap('N'), 'X', 'N', 'nur'))
    await assertFails(davetliKabul(hesap('X'), 'X', 'N', 'nur', 'xavi'))
    await assertSucceeds(kabulBatch(hesap('X'), 'X', 'N', 'nur', 'xavi'))
  })

  it('davet edilen kendi tarafındaki bağı işaretleyemez; istekte sahte davet işareti olmaz', async () => {
    await tohumla('X', 'xavi', KOD_A)
    await yeniHesap('N', 'nur', KOD_B)
    // Profilde davet_eden yokken istek davet: true taşıyamaz.
    await assertFails(setDoc(istekRef(hesap('N'), 'X', 'N'), { gonderen_adi: 'nur', olusturma: serverTimestamp(), davet: true }))
    await assertSucceeds(davetliIstek(hesap('N'), 'X', 'N', 'nur'))
    await assertFails(davetliKabul(hesap('X'), 'X', 'N', 'nur', 'xavi', 'o'))
  })

  it('bağ sonradan işaretlenemez (güncelleme kapalı)', async () => {
    await tohumla('X', 'xavi', KOD_A)
    await yeniHesap('N', 'nur', KOD_B)
    await assertSucceeds(davetliIstek(hesap('N'), 'X', 'N', 'nur'))
    await assertSucceeds(kabulBatch(hesap('X'), 'X', 'N', 'nur', 'xavi'))
    await assertFails(setDoc(bagRef(hesap('X'), 'X', 'N'), { ad: 'nur', olusturma: serverTimestamp(), davet: true }))
  })
})

function updateProfil(c: RulesTestContext, uid: string, alanlar: Record<string, unknown>) {
  const b = writeBatch(c.firestore())
  b.update(doc(c.firestore(), 'kullanicilar', uid), alanlar as Record<string, never>)
  return b.commit()
}

// --- Profil kartı ve arkadaş bazında gizleme ---------------------------------------

const kartRef = (c: RulesTestContext, uid: string) => doc(c.firestore(), 'kartlar', uid)
const kart = { resim: 'rabi-07', rozetler: ['seri-3', 'seri-7'] }

describe('profil kartı', () => {
  it('sahibi yazar; arkadaş okur, yabancı okuyamaz, kimse listeleyemez', async () => {
    await arkadasYap()
    await tohumla('C', 'cem', KOD_C)
    await assertSucceeds(setDoc(kartRef(hesap('A'), 'A'), kart))
    await assertSucceeds(setDoc(kartRef(hesap('A'), 'A'), { rozetler: [] }))
    await assertSucceeds(getDoc(kartRef(hesap('B'), 'A')))
    await assertFails(getDoc(kartRef(hesap('C'), 'A')))
    await assertFails(getDocs(collection(hesap('B').firestore(), 'kartlar')))
    await assertFails(setDoc(kartRef(hesap('B'), 'A'), kart))
    await assertFails(deleteDoc(kartRef(hesap('B'), 'A')))
    await assertSucceeds(deleteDoc(kartRef(hesap('A'), 'A')))
  })

  it('istek alan gönderenin kartını okur; gönderen alıcınınkini okuyamaz', async () => {
    await ikiProfil()
    await assertSucceeds(istekGonder(hesap('B'), 'A', 'B', 'berk'))
    await assertSucceeds(getDoc(kartRef(hesap('A'), 'B')))
    await assertFails(getDoc(kartRef(hesap('B'), 'A')))
  })

  it.each([
    ['dört rozet', { rozetler: ['a', 'b', 'c', 'd'] }],
    ['serbest metin', { rozetler: ['Merhaba dünya'] }],
    ['üçüncüsü bozuk', { rozetler: ['a', 'b', 3] }],
    ['URL resim', { resim: 'https://x/y.png', rozetler: [] }],
    ['fazla alan', { rozetler: [], not: 'x' }],
    ['rozetsiz', { resim: 'rabi-07' }],
  ])('geçersiz kart reddedilir: %s', async (_ad, v) => {
    await ikiProfil()
    await assertFails(setDoc(kartRef(hesap('A'), 'A'), v))
  })
})

describe('çalışmayı bir arkadaştan gizleme', () => {
  it('gizlenince o arkadaş özeti okuyamaz ama kartı okur; geri açılınca okur', async () => {
    await arkadasYap()
    const a = hesap('A')
    const b = hesap('B')
    await assertSucceeds(setDoc(ozetRef(a, 'A'), ozet()))
    await assertSucceeds(setDoc(kartRef(a, 'A'), kart))
    await assertSucceeds(getDoc(ozetRef(b, 'A')))
    await assertSucceeds(updateDoc(bagRef(a, 'A', 'B'), { gizli: true }))
    await assertFails(getDoc(ozetRef(b, 'A')))
    await assertSucceeds(getDoc(kartRef(b, 'A')))
    await assertSucceeds(getDoc(ozetRef(a, 'A')))
    await assertSucceeds(updateDoc(bagRef(a, 'A', 'B'), { gizli: false }))
    await assertSucceeds(getDoc(ozetRef(b, 'A')))
  })

  it('gizlenen arkadaş bunu kendisi açamaz; bağın başka alanı değişmez', async () => {
    await arkadasYap()
    await assertSucceeds(updateDoc(bagRef(hesap('A'), 'A', 'B'), { gizli: true }))
    await assertFails(updateDoc(bagRef(hesap('B'), 'A', 'B'), { gizli: false }))
    await assertFails(updateDoc(bagRef(hesap('A'), 'A', 'B'), { ad: 'baska' }))
    await assertFails(updateDoc(bagRef(hesap('A'), 'A', 'B'), { gizli: 'evet' }))
  })
})
