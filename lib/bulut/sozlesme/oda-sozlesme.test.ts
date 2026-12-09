import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { AD_DESENI } from '../arkadas/kullanici-adi'
import { KOD_ALFABESI } from './arkadas-yollar'
import {
  ODALAR_YOLU,
  ODA_DAVETLERI_KOLEKSIYONU,
  ODA_DAVET_LISTE,
  ODA_KAPASITESI,
  ODA_KODU_UZUNLUGU,
  ODA_OMRU_MS,
  SAHIP_ODA_YOLU,
  SAYAC_ASAMALARI,
  SAYAC_DURUMLARI,
  SAYAC_SURE_EN_AZ,
  SAYAC_SURE_EN_COK,
  SAYAC_TUR_PENCERESI_MS,
  UYE_DURUMLARI,
} from './oda-yollar'

/**
 * `database.rules.json` ve `firestore.rules` Faz 3 bölümünün sabitlerle uyumu
 * (arkadas-sozlesme.test.ts geleneği): kural dosyaları metin olarak okunur.
 * Davranış emülatörde sınanır (`npm run test:kurallar`).
 */

const rtdbMetni = readFileSync('database.rules.json', 'utf8')
const rtdb = JSON.parse(rtdbMetni) as { rules: Record<string, any> }
const firestore = readFileSync('firestore.rules', 'utf8')

describe('RTDB kuralları sabitlerle uyumlu', () => {
  it('JSON geçerli; kök kapalı; yollar var', () => {
    expect(rtdb.rules['.read']).toBe(false)
    expect(rtdb.rules['.write']).toBe(false)
    expect(rtdb.rules[ODALAR_YOLU]).toBeDefined()
    expect(rtdb.rules[SAHIP_ODA_YOLU]).toBeDefined()
  })

  it('kod deseni alfabe ve uzunlukla aynı', () => {
    const desen = `[A-HJ-NP-Z2-9]{${ODA_KODU_UZUNLUGU}}`
    expect(rtdbMetni).toContain(`/^${desen}$/`)
    expect(firestore).toContain(`'^${desen}$'`)
    // Desen alfabeyle aynı kümeyi kapsıyor.
    const kume = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ23456789'].filter((c) => new RegExp(`^[A-HJ-NP-Z2-9]$`).test(c))
    expect(kume.join('')).toBe(KOD_ALFABESI)
  })

  it(`kapasite ${ODA_KAPASITESI}: izinli slotları u0..u${ODA_KAPASITESI - 1}`, () => {
    expect(rtdb.rules[ODALAR_YOLU].$kod.izinli.$slot['.validate']).toContain(`/^u[0-${ODA_KAPASITESI - 1}]$/`)
    for (let i = 0; i < ODA_KAPASITESI; i++) expect(rtdb.rules[ODALAR_YOLU].$kod['.read']).toContain(`child('u${i}')`)
    expect(rtdb.rules[ODALAR_YOLU].$kod['.read']).not.toContain(`child('u${ODA_KAPASITESI}')`)
  })

  it('oda ömrü (ms) katılım ve silme kurallarında', () => {
    const kod = rtdb.rules[ODALAR_YOLU].$kod
    expect(kod['.write']).toContain(`+ ${ODA_OMRU_MS} < now`)
    expect(kod.uyeler.$uid['.write']).toContain(`+ ${ODA_OMRU_MS} > now`)
  })

  it('üye alanı: kullanıcı adı deseni ve durumlar', () => {
    const uye = rtdb.rules[ODALAR_YOLU].$kod.uyeler.$uid
    expect(uye.ad['.validate']).toContain('/^[a-z0-9_.]{3,20}$/')
    // Firestore kullanıcı adı deseni daha dardır; RTDB'ninki onu kapsar.
    expect(new RegExp(AD_DESENI).test('matematik_kurdu')).toBe(true)
    expect(new RegExp('^[a-z0-9_.]{3,20}$').test('matematik_kurdu')).toBe(true)
    for (const d of UYE_DURUMLARI) expect(uye.durum['.validate']).toContain(`'${d}'`)
  })

  it('sayaç: durumlar, aşamalar, süre ve tur penceresi', () => {
    const s = rtdb.rules[ODALAR_YOLU].$kod.sayac
    for (const d of SAYAC_DURUMLARI) expect(s.durum['.validate']).toContain(`'${d}'`)
    for (const a of SAYAC_ASAMALARI) expect(s.asama['.validate']).toContain(`'${a}'`)
    expect(s.toplam_sn['.validate']).toContain(`>= ${SAYAC_SURE_EN_AZ}`)
    expect(s.toplam_sn['.validate']).toContain(`<= ${SAYAC_SURE_EN_COK}`)
    expect(s.tur_baslangic['.validate']).toContain(`now - ${SAYAC_TUR_PENCERESI_MS}`)
  })

  it('serbest metin alanı yok: her düğümde bilinmeyen çocuk reddedilir', () => {
    const kod = rtdb.rules[ODALAR_YOLU].$kod
    expect(kod.$diger['.validate']).toBe(false)
    expect(kod.uyeler.$uid.$diger['.validate']).toBe(false)
    expect(kod.sayac.$diger['.validate']).toBe(false)
  })
})

describe('Firestore oda daveti kuralı sabitlerle uyumlu', () => {
  it('yol adı', () => {
    expect(firestore).toContain(`match /${ODA_DAVETLERI_KOLEKSIYONU}/{alici}/${ODA_DAVET_LISTE}/{kod}`)
  })

  it('arkadaşlık doğrulaması ve ad denetimi kuralda', () => {
    const blok = firestore.slice(firestore.indexOf(`match /${ODA_DAVETLERI_KOLEKSIYONU}`))
    expect(blok).toContain('arkadaslar/$(request.auth.uid)/liste/$(alici)')
    expect(blok).toContain('gonderen_ad == get(profilYolu(request.auth.uid)).data.kullanici_adi')
  })
})
