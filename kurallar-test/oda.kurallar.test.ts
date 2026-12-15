import { readFileSync } from 'node:fs'
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest'
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestContext,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing'
import { Timestamp, deleteDoc, doc, getDoc, getDocs, collection, collectionGroup, limit, orderBy, query, where, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore'

/**
 * Faz 3 (Çalışma Odası) kural testleri: `database.rules.json` (RTDB: oda,
 * üyelik/presence, ortak sayaç) ve `firestore.rules` (oda daveti + arkadaşlık
 * doğrulaması). Yalnız emülatörde koşar: `npm run test:kurallar`.
 */

let ortam: RulesTestEnvironment
const [FS_HOST, FS_PORT] = (process.env.FIRESTORE_EMULATOR_HOST ?? '127.0.0.1:8085').split(':')
const [DB_HOST, DB_PORT] = (process.env.FIREBASE_DATABASE_EMULATOR_HOST ?? '127.0.0.1:8086').split(':')

beforeAll(async () => {
  ortam = await initializeTestEnvironment({
    projectId: 'demo-rabi',
    firestore: { rules: readFileSync('firestore.rules', 'utf8'), host: FS_HOST, port: Number(FS_PORT) },
    database: { rules: readFileSync('database.rules.json', 'utf8'), host: DB_HOST, port: Number(DB_PORT) },
  })
})
afterAll(async () => {
  await ortam?.cleanup()
})
beforeEach(async () => {
  await ortam.clearFirestore()
  await ortam.clearDatabase()
})

function hesap(uid: string, dogrulandi = true, saglayici = 'password'): RulesTestContext {
  return ortam.authenticatedContext(uid, { email_verified: dogrulandi, firebase: { sign_in_provider: saglayici } } as never)
}

/** RTDB sunucu zaman damgası (compat SDK'da `ServerValue.TIMESTAMP` bu değer). */
const ZS = { '.sv': 'timestamp' }
const SAAT = 3_600_000
const KOD = 'ABCDEFGH23'

type Ham = Record<string, unknown>

/** Kural dışı tohumlama: bir oda. */
async function odaTohumla(oda: Ham, kod = KOD) {
  await ortam.withSecurityRulesDisabled(async (c) => {
    await c.database().ref(`odalar/${kod}`).set(oda)
  })
}

/** `izinli` slot biçimi: u0..u5 → uid (en çok 6, rules'ta yapısal sınır). */
const iz = (...uidler: string[]): Ham => Object.fromEntries(uidler.map((u, i) => [`u${i}`, u]))

const uye = (ad: string, durum = 'calisiyor', katilma = Date.now()) => ({ ad, durum, katilma })

/** A sahip; A, B, C izinli; A ve B bağlı. */
const temelOda = (): Ham => ({
  sahip: 'A',
  olusturma: Date.now(),
  izinli: iz('A', 'B', 'C'),
  uyeler: { A: uye('ayse', 'calisiyor', 1000), B: uye('burak', 'mola', 2000) },
})

const sayacOrnegi = (o: Ham = {}): Ham => ({
  durum: 'calisiyor',
  asama: 'calisma',
  toplam_sn: 1500,
  kalan_sn: 1500,
  baslangic: ZS,
  tur_baslangic: ZS,
  surum: 1,
  ...o,
})

describe('RTDB: oda kurma', () => {
  const yeni = (uid = 'A'): Ham => ({ sahip: uid, olusturma: ZS, izinli: iz(uid) })

  it('doğrulanmış hesap kendi odasını kurar', async () => {
    await assertSucceeds(hesap('A').database().ref(`odalar/${KOD}`).set(yeni()))
  })

  it('Google/Apple girişi e-posta doğrulaması olmadan da kurar; doğrulanmamış e-posta kuramaz', async () => {
    await assertSucceeds(hesap('A', false, 'google.com').database().ref(`odalar/${KOD}`).set(yeni()))
    await assertFails(hesap('B', false).database().ref(`odalar/ZZZZZZZZZZ`).set(yeni('B')))
  })

  it('doğrulanmamış e-posta hesabı sahipOda işareti yazamaz ama hesap silme temizliği (silme, okuma) açık', async () => {
    const d = hesap('A', false).database()
    await assertFails(d.ref('sahipOda/A').set(KOD))
    await ortam.withSecurityRulesDisabled(async (c) => {
      await c.database().ref('sahipOda/A').set(KOD)
    })
    await assertSucceeds(d.ref('sahipOda/A').get())
    await assertSucceeds(d.ref('sahipOda/A').remove())
  })

  it('doğrulanmamış e-posta hesabı kendi odasını silebilir (hesap silme), Google doğrulamasız da kurar', async () => {
    await odaTohumla({ sahip: 'A', olusturma: Date.now(), izinli: iz('A') })
    await assertSucceeds(hesap('A', false).database().ref(`odalar/${KOD}`).remove())
    await assertSucceeds(hesap('G', false, 'apple.com').database().ref(`odalar/BCDEFGH234`).set(yeni('G')))
  })

  it('başkası adına sahip, ek izinli, ek üye ya da bozuk kod reddedilir', async () => {
    const a = hesap('A').database()
    await assertFails(a.ref(`odalar/${KOD}`).set(yeni('B')))
    await assertFails(a.ref(`odalar/${KOD}`).set({ ...yeni(), izinli: iz('A', 'B') }))
    await assertFails(a.ref(`odalar/${KOD}`).set({ ...yeni(), uyeler: { A: uye('ayse') } }))
    await assertFails(a.ref(`odalar/${KOD}`).set({ ...yeni(), serbest: 'merhaba' }))
    await assertFails(a.ref('odalar/abc').set(yeni()))
    await assertFails(a.ref(`odalar/IIIIIIIIII`).set(yeni()))
  })

  it('var olan odanın üzerine yazılamaz', async () => {
    await odaTohumla(temelOda())
    await assertFails(hesap('D').database().ref(`odalar/${KOD}`).set(yeni('D')))
    await assertFails(hesap('A').database().ref(`odalar/${KOD}`).set(yeni('A')))
  })

  it('sahipOda: yalnız kendi kaydı, geçerli kodla', async () => {
    const a = hesap('A').database()
    await assertSucceeds(a.ref('sahipOda/A').set(KOD))
    await assertSucceeds(a.ref('sahipOda/A').get())
    await assertFails(a.ref('sahipOda/B').set(KOD))
    await assertFails(hesap('B').database().ref('sahipOda/A').get())
    await assertFails(a.ref('sahipOda/A').set('kisa'))
    await assertSucceeds(a.ref('sahipOda/A').remove())
  })
})

describe('RTDB: davet izni (izinli slotları) ve kapasite', () => {
  const yol = (slot: string) => `odalar/${KOD}/izinli/${slot}`
  beforeEach(async () => {
    await odaTohumla({ sahip: 'A', olusturma: Date.now(), izinli: iz('A'), uyeler: { A: uye('ayse', 'calisiyor', 1000) } })
  })

  it('yalnız sahip izin yazar', async () => {
    await assertSucceeds(hesap('A').database().ref(yol('u1')).set('B'))
    await assertFails(hesap('B').database().ref(yol('u2')).set('C'))
    await assertFails(hesap('B').database().ref(yol('u2')).set('B'))
    await assertFails(hesap('A', false).database().ref(yol('u2')).set('C'))
  })

  it('oda en çok 6 kişilik (sahip dahil): 7. slot yapısal olarak yok', async () => {
    const a = hesap('A').database()
    const uidler = ['B', 'C', 'D', 'E', 'F']
    for (const [i, u] of uidler.entries()) await assertSucceeds(a.ref(yol(`u${i + 1}`)).set(u))
    await assertFails(a.ref(yol('u6')).set('G'))
    await assertFails(a.ref(yol('u7')).set('G'))
    await assertFails(a.ref(yol('G')).set('G'))
    await assertSucceeds(a.ref(yol('u5')).remove())
    await assertSucceeds(a.ref(yol('u5')).set('G'))
  })

  it('izin değeri yalnız uid dizgesi', async () => {
    const a = hesap('A').database()
    await assertFails(a.ref(yol('u1')).set(true))
    await assertFails(a.ref(yol('u1')).set('b-c'))
    await assertFails(a.ref(yol('u1')).set('merhaba nasılsın?'))
  })

  it('izinli kendi iznini bırakabilir; başkasınınkini bırakamaz', async () => {
    await hesap('A').database().ref(yol('u1')).set('B')
    await assertFails(hesap('C').database().ref(yol('u1')).remove())
    await assertSucceeds(hesap('B').database().ref(yol('u1')).remove())
  })
})

describe('RTDB: okuma ve katılım (presence)', () => {
  beforeEach(async () => {
    await odaTohumla({ ...temelOda(), uyeler: { A: uye('ayse', 'calisiyor', 1000) } })
  })

  it('yalnız izinli okur; oda listesi kimseye açık değil', async () => {
    await assertSucceeds(hesap('B').database().ref(`odalar/${KOD}`).get())
    await assertFails(hesap('X').database().ref(`odalar/${KOD}`).get())
    await assertFails(hesap('B').database().ref('odalar').get())
  })

  it('izinli ve doğrulanmış hesap kendi adına katılır', async () => {
    await assertSucceeds(hesap('B').database().ref(`odalar/${KOD}/uyeler/B`).set(uye('burak', 'calisiyor', ZS as never)))
  })

  it('izinsiz, başkası adına ya da doğrulanmamış hesap katılamaz', async () => {
    await assertFails(hesap('X').database().ref(`odalar/${KOD}/uyeler/X`).set(uye('xavier', 'calisiyor', ZS as never)))
    await assertFails(hesap('B').database().ref(`odalar/${KOD}/uyeler/C`).set(uye('can', 'calisiyor', ZS as never)))
    await assertFails(hesap('B', false).database().ref(`odalar/${KOD}/uyeler/B`).set(uye('burak', 'calisiyor', ZS as never)))
  })

  it('alan doğrulama: serbest metin, geçersiz durum, ek alan, sahte katılma zamanı reddedilir', async () => {
    const b = hesap('B').database().ref(`odalar/${KOD}/uyeler/B`)
    await assertFails(b.set({ ad: 'Merhaba Dünya, nasılsınız?', durum: 'calisiyor', katilma: ZS }))
    await assertFails(b.set({ ad: 'BURAK', durum: 'calisiyor', katilma: ZS }))
    await assertFails(b.set({ ad: 'bu', durum: 'calisiyor', katilma: ZS }))
    await assertFails(b.set({ ad: 'burak', durum: 'sohbet', katilma: ZS }))
    await assertFails(b.set({ ad: 'burak', durum: 'calisiyor', katilma: ZS, mesaj: 'selam' }))
    await assertFails(b.set({ ad: 'burak', durum: 'calisiyor', katilma: 5 }))
    await assertFails(b.set({ ad: 'burak', durum: 'calisiyor' }))
  })

  it('üye kendi durumunu günceller, başkasınınkini değiştiremez', async () => {
    await hesap('B').database().ref(`odalar/${KOD}/uyeler/B`).set(uye('burak', 'calisiyor', ZS as never))
    await assertSucceeds(hesap('B').database().ref(`odalar/${KOD}/uyeler/B`).update({ durum: 'mola' }))
    await assertFails(hesap('B').database().ref(`odalar/${KOD}/uyeler/B`).update({ durum: 'tatil' }))
    await assertFails(hesap('A').database().ref(`odalar/${KOD}/uyeler/B`).update({ durum: 'calisiyor' }))
  })

  it('bayat odaya (12 saatten eski) katılım kapanır', async () => {
    await odaTohumla({ ...temelOda(), olusturma: Date.now() - 13 * SAAT, uyeler: { A: uye('ayse') } }, 'BAYATODA22')
    await assertFails(hesap('B').database().ref('odalar/BAYATODA22/uyeler/B').set(uye('burak', 'calisiyor', ZS as never)))
  })

  it('ayrılma: üye kendi kaydını, sahip herkesinkini siler; başkası silemez', async () => {
    await odaTohumla(temelOda())
    await assertFails(hesap('C').database().ref(`odalar/${KOD}/uyeler/B`).remove())
    await assertSucceeds(hesap('B').database().ref(`odalar/${KOD}/uyeler/B`).remove())
    await hesap('B').database().ref(`odalar/${KOD}/uyeler/B`).set(uye('burak', 'calisiyor', ZS as never))
    await assertSucceeds(hesap('A').database().ref(`odalar/${KOD}/uyeler/B`).remove())
  })
})

describe('RTDB: ortak sayaç (yalnız sahip)', () => {
  beforeEach(async () => {
    await odaTohumla(temelOda())
  })

  it('bağlı sahip yazar; diğer üye yazamaz', async () => {
    await assertSucceeds(hesap('A').database().ref(`odalar/${KOD}/sayac`).set(sayacOrnegi()))
    await assertFails(hesap('B').database().ref(`odalar/${KOD}/sayac`).set(sayacOrnegi()))
    await assertFails(hesap('X').database().ref(`odalar/${KOD}/sayac`).set(sayacOrnegi()))
  })

  it('bağlı olmayan sahip yazamaz (devir gerekir)', async () => {
    await odaTohumla({ ...temelOda(), uyeler: { B: uye('burak') } })
    await assertFails(hesap('A').database().ref(`odalar/${KOD}/sayac`).set(sayacOrnegi()))
  })

  it('alan doğrulama: süre, kalan, zaman damgaları, ek alan', async () => {
    const s = hesap('A').database().ref(`odalar/${KOD}/sayac`)
    await assertFails(s.set(sayacOrnegi({ toplam_sn: 10, kalan_sn: 10 })))
    await assertFails(s.set(sayacOrnegi({ toplam_sn: 20_000, kalan_sn: 20_000 })))
    await assertFails(s.set(sayacOrnegi({ kalan_sn: 2000 })))
    await assertFails(s.set(sayacOrnegi({ kalan_sn: -1 })))
    await assertFails(s.set(sayacOrnegi({ asama: 'uyku' })))
    await assertFails(s.set(sayacOrnegi({ durum: 'bitti' })))
    await assertFails(s.set(sayacOrnegi({ baslangic: 12345 })))
    await assertFails(s.set(sayacOrnegi({ tur_baslangic: Date.now() + 60_000 })))
    await assertFails(s.set(sayacOrnegi({ tur_baslangic: Date.now() - 2 * 86_400_000 })))
    await assertFails(s.set(sayacOrnegi({ surum: 2 })))
    await assertFails(s.set(sayacOrnegi({ mesaj: 'selam' })))
    await assertSucceeds(s.set(sayacOrnegi()))
  })

  it('sürüm yalnız +1 artar; aynı sürümde tur bilgisi değiştirilemez', async () => {
    const s = hesap('A').database().ref(`odalar/${KOD}/sayac`)
    await assertSucceeds(s.set(sayacOrnegi()))
    // duraklat: aynı sürüm, aynı tur
    const mevcut = (await s.get()).val() as Ham
    await assertSucceeds(s.set({ ...mevcut, durum: 'duraklatildi', kalan_sn: 900, baslangic: ZS }))
    await assertFails(s.set({ ...mevcut, durum: 'duraklatildi', kalan_sn: 900, baslangic: ZS, tur_baslangic: Date.now() - 1000 }))
    await assertFails(s.set({ ...mevcut, durum: 'duraklatildi', kalan_sn: 900, baslangic: ZS, toplam_sn: 3000 }))
    // yeni tur: sürüm + 1; atlama olmaz
    await assertFails(s.set(sayacOrnegi({ surum: 3 })))
    await assertSucceeds(s.set(sayacOrnegi({ surum: 2, asama: 'mola', toplam_sn: 300, kalan_sn: 300 })))
  })
})

describe('RTDB: süre önerileri', () => {
  const oda = `odalar/${KOD}`
  const liste = `odaSureOnerileri/${KOD}`
  const kabulYolu = `odaSureKabulleri/${KOD}`
  const kimlik = '93aaa9cd-dcd4-4f60-920b-01bc31a152d7'
  const yeniKimlik = '93aaa9cd-dcd4-4f60-920b-01bc31a152d8'
  const oneri = (ek: Ham = {}) => ({ toplamSn: 1800, surum: 1, zaman: ZS, kimlik, ...ek })
  const sayacYaz = async (ek: Ham = {}) => {
    const sayac = hesap('A').database().ref(`${oda}/sayac`)
    await assertSucceeds(sayac.set(sayacOrnegi(ek)))
    return (await sayac.get()).val() as Ham
  }
  const kabul = (sayac: Ham, ek: Ham = {}) => ({
    [`${oda}/sayac`]: { ...sayac, toplam_sn: 1800, kalan_sn: 1790, baslangic: ZS },
    [`${liste}/B`]: null,
    [kabulYolu]: { uid: 'B', kimlik, baslangic: sayac.baslangic },
    ...ek,
  })

  beforeEach(async () => {
    await odaTohumla(temelOda())
  })

  it('yalnız bağlı katılımcı, kendi UID altında tek hazır süre önerisi tutar', async () => {
    const b = hesap('B').database()
    await assertFails(b.ref(`${liste}/B`).set(oneri()))
    await sayacYaz()
    for (const uid of ['A', 'C', 'X']) {
      await assertFails(hesap(uid).database().ref(`${liste}/${uid}`).set(oneri()))
    }
    await assertFails(b.ref(`${liste}/A`).set(oneri()))
    await assertFails(b.ref(liste).set({ B: oneri() }))
    await assertFails(hesap('B', false).database().ref(`${liste}/B`).set(oneri()))
    await assertFails(b.ref(`${liste}/B`).set(oneri({ toplamSn: 900 })))
    await assertFails(b.ref(`${liste}/B`).set(oneri({ surum: 2 })))
    await assertFails(b.ref(`${liste}/B`).set(oneri({ zaman: 5 })))
    await assertFails(b.ref(`${liste}/B`).set(oneri({ kimlik: 'kisa' })))
    await assertFails(b.ref(`${liste}/B`).set(oneri({ mesaj: 'uzatalım' })))
    await assertSucceeds(b.ref(`${liste}/B`).set(oneri()))
    await assertFails(b.ref(`${liste}/B`).set(oneri({ toplamSn: 2700 })))
    await assertSucceeds(b.ref(`${liste}/B`).set(oneri({ toplamSn: 2700, kimlik: yeniKimlik })))
  })

  it('öneriyi yalnız bağlı sahip okur ve reddeder; bu yetki sayaçla birlikte devrolur', async () => {
    const a = hesap('A').database()
    const b = hesap('B').database()
    await sayacYaz()
    await b.ref(`${liste}/B`).set(oneri())
    await assertSucceeds(a.ref(liste).get())
    for (const uid of ['B', 'C', 'X']) {
      const db = hesap(uid).database()
      await assertFails(db.ref(liste).get())
      await assertFails(db.ref(`${liste}/B`).get())
      await assertFails(db.ref(`${liste}/B`).remove())
    }
    await assertSucceeds(b.ref(oda).get())
    await assertSucceeds(a.ref(`${oda}/sahip`).set('B'))
    await assertFails(a.ref(liste).get())
    await assertFails(a.ref(`${liste}/B`).remove())
    await assertSucceeds(b.ref(liste).get())
    await assertSucceeds(b.ref(`${liste}/B`).remove())
  })

  it('kopuk katılımcının önerisi atomik kabul edilebilir ve kabul izi istemcilere açılmaz', async () => {
    const a = hesap('A').database()
    const b = hesap('B').database()
    const sayac = await sayacYaz()
    await b.ref(`${liste}/B`).set(oneri())
    await assertFails(a.ref(kabulYolu).set({ uid: 'B', kimlik, baslangic: sayac.baslangic }))
    await assertFails(a.ref().update(kabul(sayac, { [`${liste}/B`]: oneri({ kimlik: yeniKimlik }) })))
    await assertFails(a.ref().update(kabul(sayac, { [kabulYolu]: { uid: 'B', kimlik, baslangic: 5 } })))
    await assertFails(b.ref().update(kabul(sayac)))
    await assertSucceeds(b.ref(`${oda}/uyeler/B`).remove())
    await assertSucceeds(a.ref().update(kabul(sayac)))
    await assertFails(a.ref(kabulYolu).get())
    await assertFails(b.ref(kabulYolu).get())
    const yeni = await assertSucceeds(b.ref(`${oda}/sayac`).get())
    if (yeni.val().toplam_sn !== 1800) throw new Error('Kabul edilen toplam süre sayaca yazılmadı.')
    await assertSucceeds(a.ref(`${oda}/sayac`).set({ ...yeni.val(), durum: 'duraklatildi', baslangic: ZS }))
    await assertSucceeds(a.ref().update({ [oda]: null, [liste]: null, [kabulYolu]: null }))
  })

  it('yenisiyle değiştirilen, iki dakikayı aşan veya önceki tura kalan öneri kabul edilemez', async () => {
    const a = hesap('A').database()
    const b = hesap('B').database()
    const sayac = await sayacYaz()
    await b.ref(`${liste}/B`).set(oneri())
    await b.ref(`${liste}/B`).set(oneri({ kimlik: yeniKimlik }))
    await assertFails(a.ref().update(kabul(sayac)))
    await ortam.withSecurityRulesDisabled(async (c) => {
      await c.database().ref(`${liste}/B`).set(oneri({ zaman: Date.now() - 121_000 }))
    })
    await assertFails(a.ref().update(kabul(sayac)))
    await b.ref(`${liste}/B`).set(oneri({ kimlik: yeniKimlik }))
    const sonraki = await sayacYaz({ surum: 2 })
    await assertFails(a.ref().update(kabul(sonraki, {
      [kabulYolu]: { uid: 'B', kimlik: yeniKimlik, baslangic: sonraki.baslangic },
    })))
    await assertFails(a.ref(`${oda}/sayac`).remove())
  })

  it('eski istemci odayı silebilir; kalan öneriler temizlenmeden aynı kodla oda kurulamaz', async () => {
    const a = hesap('A').database()
    await sayacYaz()
    await hesap('B').database().ref(`${liste}/B`).set(oneri())
    await assertSucceeds(a.ref(oda).remove())
    const yeniOda = { sahip: 'A', olusturma: ZS, izinli: iz('A') }
    await assertFails(a.ref(oda).set(yeniOda))
    await assertFails(a.ref(liste).get())
    await assertSucceeds(a.ref(liste).remove())
    await assertSucceeds(a.ref(oda).set(yeniOda))
  })

  it('sunucu saatine göre biten tur için öneri yazılamaz', async () => {
    await odaTohumla({
      ...temelOda(),
      sayac: sayacOrnegi({ baslangic: Date.now() - 130_000, tur_baslangic: Date.now() - 130_000, kalan_sn: 60 }),
    })
    await assertFails(hesap('B').database().ref(`${liste}/B`).set(oneri()))
  })
})

describe('RTDB: odadan çıkarma', () => {
  const oda = `odalar/${KOD}`
  const atilan = `${oda}/atilan/B`
  const oneri = `odaSureOnerileri/${KOD}/B`
  const jeton = `odaJetonlari/${KOD}/B`
  const cikarma = {
    [atilan]: ZS,
    [`${oda}/izinli/u1`]: null,
    [`${oda}/uyeler/B`]: null,
    [`${oda}/kopuk/B`]: null,
    [`${oda}/resim/B`]: null,
    [oneri]: null,
    [jeton]: null,
  }

  beforeEach(async () => {
    await odaTohumla({ ...temelOda(), resim: { B: 'rabi-07' }, kopuk: { B: 2000 } })
  })

  it('yalnız bağlı sahip, hedefin oda kayıtlarını ve engeli tek yazımda değiştirir', async () => {
    const a = hesap('A').database()
    await assertFails(hesap('B').database().ref().update(cikarma))
    await assertFails(hesap('A', false).database().ref().update(cikarma))
    await assertFails(a.ref(atilan).set(ZS))
    await assertFails(a.ref().update({ ...cikarma, [`${oda}/resim/B`]: 'rabi-07' }))
    await assertFails(a.ref(`${oda}/atilan/A`).set(ZS))
    await assertFails(a.ref(`${oda}/atilan/C`).set(ZS))
    await ortam.withSecurityRulesDisabled(async (c) => {
      await c.database().ref(jeton).set({ platform: 'android', fcm: 'f'.repeat(40), ad: 'burak', zaman: 1000 })
      await c.database().ref(oneri).set({ toplamSn: 1800, surum: 1, zaman: 1000, kimlik: '93aaa9cd-dcd4-4f60-920b-01bc31a152d7' })
    })
    const eksik: Ham = { ...cikarma }
    delete eksik[oneri]
    await assertFails(a.ref().update(eksik))
    delete eksik[jeton]
    await assertFails(a.ref().update({ ...eksik, [oneri]: null }))
    await assertSucceeds(a.ref().update(cikarma))
    await assertFails(a.ref(atilan).remove())
    await assertFails(a.ref(atilan).set(ZS))
  })

  it('atılan kişi kendi kaydını okur; davet izni, katılım ve oda yazımları oda silinene kadar kapalıdır', async () => {
    const a = hesap('A').database()
    const b = hesap('B').database()
    await assertSucceeds(a.ref().update(cikarma))
    await assertSucceeds(b.ref(atilan).get())
    await assertFails(b.ref(`${oda}/atilan`).get())
    await assertFails(b.ref(`${oda}/atilan/A`).get())
    await assertFails(b.ref(oda).get())
    await assertFails(a.ref(`${oda}/izinli/u1`).set('B'))
    await assertFails(b.ref(`${oda}/uyeler/B`).set({ ad: 'burak', durum: 'calisiyor', katilma: ZS }))
    await assertFails(b.ref(`${oda}/uyeler/B`).remove())
    await assertFails(b.ref(`${oda}/kopuk/B`).set(ZS))
    await assertFails(b.ref(`${oda}/resim/B`).remove())
    await assertFails(b.ref(jeton).remove())
    await assertFails(b.ref(oneri).remove())
    await assertSucceeds(a.ref(oda).remove())
    await assertSucceeds(a.ref(oda).set({ sahip: 'A', olusturma: ZS, izinli: iz('A') }))
    await assertSucceeds(a.ref(`${oda}/izinli/u1`).set('B'))
    await assertSucceeds(b.ref(`${oda}/uyeler/B`).set({ ad: 'burak', durum: 'calisiyor', katilma: ZS }))
  })

  it('kopuk katılımcı çıkarılabilir; mükerrer izin slotları da aynı yazımda silinir', async () => {
    const temel = temelOda()
    await odaTohumla({ ...temel, uyeler: { A: uye('ayse') }, izinli: iz('A', 'B', 'C', 'B'), kopuk: { B: 2000 } })
    const a = hesap('A').database()
    await assertFails(a.ref().update(cikarma))
    await assertSucceeds(a.ref().update({ ...cikarma, [`${oda}/izinli/u3`]: null }))
  })
})

describe('RTDB: sahip devri', () => {
  it('sahip bağlı değilken bağlı bir izinli üye devralır', async () => {
    await odaTohumla({ ...temelOda(), uyeler: { B: uye('burak', 'mola', 2000), C: uye('can', 'calisiyor', 3000) } })
    await assertSucceeds(hesap('B').database().ref(`odalar/${KOD}/sahip`).set('B'))
  })

  it('sahip bağlıyken devralınamaz', async () => {
    await odaTohumla(temelOda())
    await assertFails(hesap('B').database().ref(`odalar/${KOD}/sahip`).set('B'))
  })

  it('başkası adına devir, bağlı olmayan ya da izinsiz kişi devralamaz', async () => {
    await odaTohumla({ ...temelOda(), uyeler: { B: uye('burak') } })
    await assertFails(hesap('B').database().ref(`odalar/${KOD}/sahip`).set('C'))
    await assertFails(hesap('C').database().ref(`odalar/${KOD}/sahip`).set('C'))
    await assertFails(hesap('X').database().ref(`odalar/${KOD}/sahip`).set('X'))
  })

  it('bağlı sahip, bağlı bir üyeye elle devreder', async () => {
    await odaTohumla(temelOda())
    await assertSucceeds(hesap('A').database().ref(`odalar/${KOD}/sahip`).set('B'))
    // Artık sahip değil: geri alamaz, başkasına veremez.
    await assertFails(hesap('A').database().ref(`odalar/${KOD}/sahip`).set('A'))
    await assertFails(hesap('A').database().ref(`odalar/${KOD}/sahip`).set('C'))
  })

  it('elle devir: kopuk üyeye, odada olmayana, sahip olmayandan ya da kopuk sahipten geçmez', async () => {
    await odaTohumla(temelOda())
    await assertFails(hesap('A').database().ref(`odalar/${KOD}/sahip`).set('C'))
    await assertFails(hesap('A').database().ref(`odalar/${KOD}/sahip`).set('X'))
    await assertFails(hesap('B').database().ref(`odalar/${KOD}/sahip`).set('C'))
    await assertFails(hesap('A', false).database().ref(`odalar/${KOD}/sahip`).set('B'))
    await odaTohumla({ ...temelOda(), uyeler: { B: uye('burak') } })
    await assertFails(hesap('A').database().ref(`odalar/${KOD}/sahip`).set('B'))
  })

  it('devirden sonra yeni sahip sayacı yazar, eski sahip yazamaz', async () => {
    await odaTohumla({ ...temelOda(), uyeler: { B: uye('burak', 'mola', 2000) } })
    await hesap('B').database().ref(`odalar/${KOD}/sahip`).set('B')
    await assertSucceeds(hesap('B').database().ref(`odalar/${KOD}/sayac`).set(sayacOrnegi()))
    await ortam.withSecurityRulesDisabled(async (c) => {
      await c.database().ref(`odalar/${KOD}/uyeler/A`).set(uye('ayse'))
    })
    await assertFails(hesap('A').database().ref(`odalar/${KOD}/sayac`).set(sayacOrnegi({ surum: 1 })))
  })
})

describe('RTDB: oda temizliği (Functions yok)', () => {
  it('sahip odayı her zaman siler', async () => {
    await odaTohumla(temelOda())
    await assertSucceeds(hesap('A').database().ref(`odalar/${KOD}`).remove())
  })

  it('son çıkan: önce kendi presence\'ını siler, oda boşalınca odayı siler (iki adım)', async () => {
    await odaTohumla({ ...temelOda(), uyeler: { B: uye('burak') } })
    // Presence sürerken sahip olmayan üye odayı silemez (başkası katılmış olabilir).
    await assertFails(hesap('B').database().ref(`odalar/${KOD}`).remove())
    await assertSucceeds(hesap('B').database().ref(`odalar/${KOD}/uyeler/B`).remove())
    await assertSucceeds(hesap('B').database().ref(`odalar/${KOD}`).remove())
  })

  it('araya biri girdiyse (presence var) boş sanılan oda silinemez', async () => {
    await odaTohumla({ ...temelOda(), uyeler: { C: uye('can') } })
    await assertFails(hesap('B').database().ref(`odalar/${KOD}`).remove())
  })

  it('başkaları bağlıyken sahip olmayan izinli odayı silemez', async () => {
    await odaTohumla(temelOda())
    await assertFails(hesap('C').database().ref(`odalar/${KOD}`).remove())
    await assertFails(hesap('B').database().ref(`odalar/${KOD}`).remove())
  })

  it('kimse bağlı değilse (çöken istemciler) herhangi bir izinli siler; izinsiz silemez', async () => {
    await odaTohumla({ sahip: 'A', olusturma: Date.now(), izinli: iz('A', 'B') })
    await assertFails(hesap('X').database().ref(`odalar/${KOD}`).remove())
    await assertSucceeds(hesap('B').database().ref(`odalar/${KOD}`).remove())
  })

  it('bayat oda (12 saati geçmiş) bağlı üye olsa da izinli tarafından silinir', async () => {
    await odaTohumla({ ...temelOda(), olusturma: Date.now() - 13 * SAAT })
    await assertSucceeds(hesap('C').database().ref(`odalar/${KOD}`).remove())
  })

  it('oda kaydı yarım silinemez: kök alanlar tek tek silinmez', async () => {
    await odaTohumla(temelOda())
    await assertFails(hesap('A').database().ref(`odalar/${KOD}/sahip`).remove())
    await assertFails(hesap('A').database().ref(`odalar/${KOD}/olusturma`).set(1))
  })
})

// --- Firestore: oda daveti ----------------------------------------------------------------

async function firestoreTohumla(arkadaslar: Array<[string, string]> = [['A', 'B']]) {
  await ortam.withSecurityRulesDisabled(async (c) => {
    const db = c.firestore()
    await setDoc(doc(db, 'kullanicilar', 'A'), { kullanici_adi: 'ayse', kod: 'AAAA2222', ad_degisim: Timestamp.now(), sema_surumu: 1 })
    await setDoc(doc(db, 'kullanicilar', 'B'), { kullanici_adi: 'burak', kod: 'BBBB3333', ad_degisim: Timestamp.now(), sema_surumu: 1 })
    for (const [x, y] of arkadaslar) {
      await setDoc(doc(db, 'arkadaslar', x, 'liste', y), { kullanici_adi: y, zaman: Timestamp.now() })
      await setDoc(doc(db, 'arkadaslar', y, 'liste', x), { kullanici_adi: x, zaman: Timestamp.now() })
    }
  })
}

const davet = (ek: Ham = {}) => ({ gonderen: 'A', gonderen_ad: 'ayse', zaman: serverTimestamp(), ...ek })

describe('Firestore: oda daveti (arkadaşlık doğrulaması burada)', () => {
  beforeEach(async () => {
    await firestoreTohumla()
  })
  const yol = (alici = 'B', kod = KOD) => ['oda_davetleri', alici, 'liste', kod] as const

  it('kabul edilmiş arkadaşa davet yazılır', async () => {
    await assertSucceeds(setDoc(doc(hesap('A').firestore(), ...yol()), davet()))
  })

  it('arkadaş olmayana, kendine ya da başkası adına davet yazılamaz', async () => {
    const a = hesap('A').firestore()
    await assertFails(setDoc(doc(a, ...yol('X')), davet()))
    await assertFails(setDoc(doc(a, ...yol('A')), davet()))
    await assertFails(setDoc(doc(hesap('X').firestore(), ...yol('B')), davet({ gonderen: 'X' })))
    await assertFails(setDoc(doc(a, ...yol('B')), davet({ gonderen: 'B' })))
  })

  it('arkadaşlık bağı kopmuşsa (engel dahil) davet yazılamaz', async () => {
    await ortam.withSecurityRulesDisabled(async (c) => {
      await deleteDoc(doc(c.firestore(), 'arkadaslar', 'A', 'liste', 'B'))
    })
    await assertFails(setDoc(doc(hesap('A').firestore(), ...yol()), davet()))
  })

  it('doğrulanmamış e-posta hesabı davet yazamaz', async () => {
    await assertFails(setDoc(doc(hesap('A', false).firestore(), ...yol()), davet()))
  })

  it('alan doğrulama: ad profildeki adla aynı, serbest metin/ek alan yok, zaman sunucu saati, kod biçimi', async () => {
    const a = hesap('A').firestore()
    await assertFails(setDoc(doc(a, ...yol()), davet({ gonderen_ad: 'baskasi' })))
    await assertFails(setDoc(doc(a, ...yol()), davet({ mesaj: 'gel!' })))
    await assertFails(setDoc(doc(a, ...yol()), davet({ zaman: Timestamp.fromMillis(5) })))
    await assertFails(setDoc(doc(a, ...yol('B', 'kisa')), davet()))
    await assertFails(setDoc(doc(a, ...yol('B', 'IIIIIIIIII')), davet()))
  })

  it('yalnız alıcı okur; güncelleme yok; alıcı ya da gönderen siler, üçüncü kişi silemez', async () => {
    await setDoc(doc(hesap('A').firestore(), ...yol()), davet())
    await assertSucceeds(getDoc(doc(hesap('B').firestore(), ...yol())))
    await assertSucceeds(getDocs(collection(hesap('B').firestore(), 'oda_davetleri', 'B', 'liste')))
    // Canlı davet dinleyicisinin sorgusu (`firebase/oda-davet.ts`).
    await assertSucceeds(getDocs(query(collection(hesap('B').firestore(), 'oda_davetleri', 'B', 'liste'), orderBy('zaman', 'desc'), limit(3))))
    await assertFails(getDoc(doc(hesap('A').firestore(), ...yol())))
    await assertFails(getDoc(doc(hesap('X').firestore(), ...yol())))
    await assertFails(getDocs(collection(hesap('X').firestore(), 'oda_davetleri', 'B', 'liste')))
    await assertFails(updateDoc(doc(hesap('A').firestore(), ...yol()), { gonderen_ad: 'ayse' }))
    await assertFails(deleteDoc(doc(hesap('X').firestore(), ...yol())))
    await assertSucceeds(deleteDoc(doc(hesap('A').firestore(), ...yol())))
    await setDoc(doc(hesap('A').firestore(), ...yol()), davet())
    await assertSucceeds(deleteDoc(doc(hesap('B').firestore(), ...yol())))
  })

  it('hesap silme: gönderen kendi gönderdiği davetleri koleksiyon grubundan bulup siler; başkasınınkini bulamaz', async () => {
    await setDoc(doc(hesap('A').firestore(), ...yol()), davet())
    const a = hesap('A').firestore()
    const bulunan = await assertSucceeds(getDocs(query(collectionGroup(a, 'liste'), where('gonderen', '==', 'A'))))
    if (bulunan.size !== 1) throw new Error(`1 davet beklenirdi, ${bulunan.size} bulundu`)
    await assertSucceeds(deleteDoc(bulunan.docs[0].ref))
    // Başkasının gönderdiği davetler sorgulanamaz; sorgusuz grup okuması da kapalı.
    await setDoc(doc(hesap('A').firestore(), ...yol()), davet())
    await assertFails(getDocs(query(collectionGroup(hesap('B').firestore(), 'liste'), where('gonderen', '==', 'A'))))
    await assertFails(getDocs(collectionGroup(a, 'liste')))
  })
})

describe('RTDB: odadaki profil resmi', () => {
  const yol = (uid: string) => `odalar/${KOD}/resim/${uid}`
  beforeEach(async () => {
    await odaTohumla(temelOda())
  })

  it('izinli üye yalnız kendi resmini, yalnız biçime uyan kimlikle yazar', async () => {
    await assertSucceeds(hesap('B').database().ref(yol('B')).set('rabi-07'))
    await assertSucceeds(hesap('C').database().ref(yol('C')).set('rabi-42'))
    await assertFails(hesap('B').database().ref(yol('A')).set('rabi-07'))
    await assertFails(hesap('D').database().ref(yol('D')).set('rabi-07'))
    await assertFails(hesap('B').database().ref(yol('B')).set('https://x/a.png'))
    await assertFails(hesap('B').database().ref(yol('B')).set('rabi-7'))
    await assertFails(hesap('B', false).database().ref(yol('B')).set('rabi-07'))
  })

  it('kendisi ya da odadaki biri siler; dışarıdan biri silemez; izinliler okur', async () => {
    await assertSucceeds(hesap('B').database().ref(yol('B')).set('rabi-07'))
    await assertSucceeds(hesap('C').database().ref(`odalar/${KOD}`).get())
    await assertFails(hesap('D').database().ref(yol('B')).remove())
    await assertFails(hesap('C').database().ref(yol('B')).remove())
    await assertSucceeds(hesap('A').database().ref(yol('B')).remove())
    await assertSucceeds(hesap('B').database().ref(yol('B')).set('rabi-03'))
    await assertSucceeds(hesap('B').database().ref(yol('B')).remove())
  })
})

describe('RTDB: bağlantısı kopan üye', () => {
  const DK = 60_000
  /** A ve B bağlı, C kopuk (izni duruyor). */
  const kopukOda = (kopma: number, sayac?: Ham): Ham => ({
    ...temelOda(),
    kopuk: { C: kopma },
    ...(sayac ? { sayac } : {}),
  })
  const sayacHam = (o: Ham): Ham => ({ durum: 'calisiyor', asama: 'calisma', toplam_sn: 1500, kalan_sn: 1500, baslangic: Date.now(), tur_baslangic: Date.now(), surum: 1, ...o })
  const slotC = `odalar/${KOD}/izinli/u2`

  it('üye kendi kopma anını onDisconnect ile kurar; başkası adına ya da ileri tarihli yazamaz', async () => {
    await odaTohumla(temelOda())
    const c = hesap('C').database()
    await assertSucceeds(c.ref(`odalar/${KOD}/kopuk/C`).onDisconnect().set(ZS))
    await assertSucceeds(c.ref(`odalar/${KOD}/kopuk/C`).set(ZS))
    await assertSucceeds(c.ref(`odalar/${KOD}/kopuk/C`).remove())
    await assertFails(c.ref(`odalar/${KOD}/kopuk/A`).set(ZS))
    await assertFails(c.ref(`odalar/${KOD}/kopuk/C`).set(Date.now() + 10 * DK))
    await assertFails(hesap('D').database().ref(`odalar/${KOD}/kopuk/D`).set(ZS))
  })

  it('10 dakika dolmadan çıkarılamaz; dolunca bağlı üye izni ve kaydı siler', async () => {
    await odaTohumla(kopukOda(Date.now() - 5 * DK))
    await assertFails(hesap('B').database().ref(slotC).remove())
    await assertFails(hesap('B').database().ref(`odalar/${KOD}/kopuk/C`).remove())
    await odaTohumla(kopukOda(Date.now() - 11 * DK))
    await assertSucceeds(hesap('B').database().ref(slotC).remove())
    await assertSucceeds(hesap('B').database().ref(`odalar/${KOD}/kopuk/C`).remove())
  })

  it('bağlı olmayan ya da odada olmayan çıkaramaz; kaydı olmayan (bağlı) üye çıkarılamaz', async () => {
    await odaTohumla({ ...kopukOda(Date.now() - 11 * DK), izinli: iz('A', 'B', 'C', 'D') })
    await assertFails(hesap('D').database().ref(slotC).remove())
    await assertFails(hesap('X').database().ref(slotC).remove())
    // C bağlı: eski kopuk kaydı kalsa bile çıkarılamaz.
    const oda = temelOda()
    await odaTohumla({ ...oda, uyeler: { ...(oda.uyeler as Ham), C: uye('can') }, kopuk: { C: Date.now() - 11 * DK } })
    await assertFails(hesap('B').database().ref(slotC).remove())
  })

  it('tur işliyorsa bekleme turun bitişinden sayılır', async () => {
    // 20 dk önce koptu ama tur 5 dk sonra bitiyor.
    await odaTohumla(kopukOda(Date.now() - 20 * DK, sayacHam({ kalan_sn: 300 })))
    await assertFails(hesap('B').database().ref(slotC).remove())
    // Tur 11 dk önce bitti.
    await odaTohumla(kopukOda(Date.now() - 20 * DK, sayacHam({ kalan_sn: 60, baslangic: Date.now() - 12 * DK })))
    await assertSucceeds(hesap('B').database().ref(slotC).remove())
    // Duraklatılmış turda kopma anından sayılır.
    await odaTohumla(kopukOda(Date.now() - 11 * DK, sayacHam({ durum: 'duraklatildi', kalan_sn: 900 })))
    await assertSucceeds(hesap('B').database().ref(slotC).remove())
  })

  it('kapanış anı: izinli yazar; an geçmiş boş odayı kodu bilen siler, biri bağlıyken ya da an gelmeden silinemez', async () => {
    await odaTohumla({ sahip: 'A', olusturma: Date.now(), izinli: iz('A', 'C'), kopuk: { C: Date.now() - DK }, sayac: sayacHam({}) })
    await assertSucceeds(hesap('A').database().ref(`odalar/${KOD}/kapanis`).set(Date.now() + 9 * DK))
    await assertFails(hesap('X').database().ref(`odalar/${KOD}/kapanis`).set(Date.now() + DK))
    await assertFails(hesap('A').database().ref(`odalar/${KOD}/kapanis`).set(Date.now() + 5 * SAAT))
    await assertFails(hesap('X').database().ref(`odalar/${KOD}`).remove())
    await odaTohumla({ sahip: 'A', olusturma: Date.now(), izinli: iz('C'), kapanis: Date.now() - 1000, uyeler: { C: uye('can') } })
    await assertFails(hesap('X').database().ref(`odalar/${KOD}`).remove())
    await odaTohumla({ sahip: 'A', olusturma: Date.now(), izinli: iz('C'), kapanis: Date.now() - 1000 })
    await assertSucceeds(hesap('X').database().ref(`odalar/${KOD}`).remove())
  })
})

describe('RTDB: bildirim jetonları (yalnız Worker okur)', () => {
  const yol = (uid: string) => `odaJetonlari/${KOD}/${uid}`
  const jeton = (o: Ham = {}): Ham => ({ platform: 'ios', fcm: 'f'.repeat(40), etkinlik: 'ab'.repeat(20), ad: 'burak', zaman: ZS, ...o })
  beforeEach(async () => {
    await odaTohumla(temelOda())
  })

  it('izinli üye yalnız kendi jetonunu yazar; kimse okuyamaz', async () => {
    await assertSucceeds(hesap('B').database().ref(yol('B')).set(jeton()))
    await assertSucceeds(hesap('C').database().ref(yol('C')).set(jeton({ platform: 'android', etkinlik: null, ad: 'can' })))
    await assertFails(hesap('B').database().ref(yol('A')).set(jeton()))
    await assertFails(hesap('D').database().ref(yol('D')).set(jeton({ ad: 'deniz' })))
    await assertFails(hesap('B', false).database().ref(yol('B')).set(jeton()))
    for (const u of ['A', 'B', 'D']) {
      await assertFails(hesap(u).database().ref(yol('B')).get())
      await assertFails(hesap(u).database().ref(`odaJetonlari/${KOD}`).get())
    }
  })

  it('bozuk alanlar reddedilir', async () => {
    const b = hesap('B').database()
    await assertFails(b.ref(yol('B')).set(jeton({ platform: 'web' })))
    await assertFails(b.ref(yol('B')).set(jeton({ fcm: 'kisa' })))
    await assertFails(b.ref(yol('B')).set(jeton({ etkinlik: 'ZZZZ-not-hex-ZZZZ' })))
    await assertFails(b.ref(yol('B')).set(jeton({ ad: 'Büyük Ad' })))
    await assertFails(b.ref(yol('B')).set(jeton({ zaman: 5 })))
    await assertFails(b.ref(yol('B')).set(jeton({ serbest: 'x' })))
    await assertFails(b.ref(yol('B')).set({ platform: 'ios', fcm: 'f'.repeat(40) }))
  })

  it('kendisi ya da odadaki biri siler; oda silinirken hepsi birlikte gider; dışarıdan biri silemez', async () => {
    await assertSucceeds(hesap('B').database().ref(yol('B')).set(jeton()))
    await assertSucceeds(hesap('C').database().ref(yol('C')).set(jeton({ ad: 'can' })))
    await assertFails(hesap('X').database().ref(yol('B')).remove())
    await assertFails(hesap('X').database().ref(`odaJetonlari/${KOD}`).remove())
    await assertSucceeds(hesap('A').database().ref(yol('C')).remove())
    await assertSucceeds(hesap('B').database().ref(yol('B')).remove())
    await assertSucceeds(hesap('B').database().ref(yol('B')).set(jeton()))
    // Son çıkan odayı ve jetonları tek yazımda siler.
    await odaTohumla({ sahip: 'A', olusturma: Date.now(), izinli: iz('A', 'B') })
    await assertSucceeds(hesap('B').database().ref().update({ [`odalar/${KOD}`]: null, [`odaJetonlari/${KOD}`]: null }))
  })

  it('oda yoksa kalan jetonları kodu bilen siler (kapanış temizliği)', async () => {
    await ortam.withSecurityRulesDisabled(async (c) => {
      await c.database().ref(`odalar/${KOD}`).remove()
      await c.database().ref(yol('B')).set({ platform: 'ios', fcm: 'f'.repeat(40), ad: 'burak', zaman: 1 })
    })
    await assertSucceeds(hesap('X').database().ref(`odaJetonlari/${KOD}`).remove())
  })
})

describe('RTDB: arkadaşlık isteği bildirimi için cihaz jetonu (yalnız Worker okur)', () => {
  const yol = (uid: string) => `cihazJetonlari/${uid}`
  const jeton = (o: Ham = {}): Ham => ({ platform: 'ios', fcm: 'f'.repeat(40), zaman: ZS, ...o })

  it('doğrulanmış hesap yalnız kendi jetonunu yazar; kimse okuyamaz', async () => {
    await assertSucceeds(hesap('A').database().ref(yol('A')).set(jeton()))
    await assertSucceeds(hesap('G', false, 'google.com').database().ref(yol('G')).set(jeton({ platform: 'android' })))
    await assertFails(hesap('B').database().ref(yol('A')).set(jeton()))
    await assertFails(hesap('E', false).database().ref(yol('E')).set(jeton()))
    for (const u of ['A', 'B']) await assertFails(hesap(u).database().ref(yol('A')).get())
    await assertFails(hesap('A').database().ref('cihazJetonlari').get())
  })

  it('bozuk alanlar reddedilir', async () => {
    const a = hesap('A').database()
    await assertFails(a.ref(yol('A')).set(jeton({ platform: 'web' })))
    await assertFails(a.ref(yol('A')).set(jeton({ fcm: 'kisa' })))
    await assertFails(a.ref(yol('A')).set(jeton({ zaman: 5 })))
    await assertFails(a.ref(yol('A')).set(jeton({ ad: 'serbest' })))
    await assertFails(a.ref(yol('A')).set({ platform: 'ios', fcm: 'f'.repeat(40) }))
  })

  it('sahibi siler (doğrulanmamış da: hesap silme / çıkış temizliği)', async () => {
    await assertSucceeds(hesap('A').database().ref(yol('A')).set(jeton()))
    await assertFails(hesap('B').database().ref(yol('A')).remove())
    await assertSucceeds(hesap('A', false).database().ref(yol('A')).remove())
  })
})
