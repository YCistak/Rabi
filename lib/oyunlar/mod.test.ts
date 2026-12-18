import { oyunaOzelTurSuresi } from './mod'
import { describe, expect, it } from 'vitest'
import {
  MODLAR,
  MOD_SIRASI,
  TURBO_SURESI,
  VARSAYILAN_MOD,
  etkinMod,
  modKayitliMi,
  type OyunModu,
} from './mod'
import { elerMi } from './ritim'
import { TUR_SURESI } from './tur'

describe('katalog', () => {
  it('her mod sırada bir kez geçiyor', () => {
    expect(new Set(MOD_SIRASI).size).toBe(MOD_SIRASI.length)
    expect(MOD_SIRASI.length).toBe(Object.keys(MODLAR).length)
  })

  it('her modun adı, özeti ve kuralı var', () => {
    for (const mod of MOD_SIRASI) {
      const tanim = MODLAR[mod]
      expect(tanim.id, mod).toBe(mod)
      expect(tanim.ad.length, mod).toBeGreaterThan(2)
      expect(tanim.ozet.length, mod).toBeGreaterThan(2)
      expect(tanim.kural.length, mod).toBeGreaterThan(20)
    }
  })

  it('varsayılan mod sıradan tur', () => {
    expect(VARSAYILAN_MOD).toBe('siradan')
    expect(MODLAR.siradan.turSuresi).toBe(TUR_SURESI)
  })

  it('turbo sıradanın yarısı', () => {
    expect(TURBO_SURESI).toBe(TUR_SURESI / 2)
    expect(MODLAR.turbo.turSuresi).toBe(TURBO_SURESI)
  })

  /*
    Saat ya tura ait ya soruya, ikisine birden değil: iki sayaç aynı anda
    işleseydi ekranda hangisinin gösterildiği moda göre değişirdi.
  */
  it('hiçbir modda iki sayaç birden yok', () => {
    for (const mod of MOD_SIRASI) {
      const { turSuresi, soruSayaci } = MODLAR[mod]
      expect(turSuresi !== null && soruSayaci, mod).toBe(false)
    }
  })

  /* Süresiz bir turda "kaç doğru yaptın" sabrı ölçer, bilgiyi değil. */
  it('sayacı olmayan tek mod rahat ve o da kayıtsız', () => {
    const sayacsiz = MOD_SIRASI.filter(
      (m) => MODLAR[m].turSuresi === null && !MODLAR[m].soruSayaci,
    )
    expect(sayacsiz).toEqual(['rahat'])
    expect(modKayitliMi('rahat')).toBe(false)
  })

  it('rahat dışındaki her mod rekora sayılıyor', () => {
    for (const mod of MOD_SIRASI) {
      expect(modKayitliMi(mod), mod).toBe(mod !== 'rahat')
    }
  })

  /* Ceza yalnızca süreden düşülebilir; saatsiz modda düşecek bir şey yok. */
  it('yanlış cezası yalnızca tur saatli modlarda var', () => {
    for (const mod of MOD_SIRASI) {
      const { turSuresi, yanlisCezasi } = MODLAR[mod]
      expect(yanlisCezasi > 0, mod).toBe(turSuresi !== null)
    }
  })
})

describe('etkinMod', () => {
  /* Seçim yapılmamışsa (banka turu, eski kayıt) tur sıradan işliyor. */
  it('seçim verilmeyince varsayılan mod', () => {
    expect(etkinMod(false)).toBe(VARSAYILAN_MOD)
  })

  it('normal tur seçilen modla işliyor', () => {
    for (const mod of MOD_SIRASI) {
      expect(etkinMod(false, mod), mod).toBe(mod)
    }
  })

  /*
    Banka turu (genel test) modu dinlemiyor ve hep Rahat: süre de eleme de
    yok. Kayıtta duran bir "Turbo" tercihi testi saate bağlamamalı.
  */
  it('banka turu seçimi yok sayıp Rahat işliyor', () => {
    for (const mod of MOD_SIRASI) {
      expect(etkinMod(true, mod), mod).toBe('rahat')
      expect(MODLAR[etkinMod(true, mod)].turSuresi, mod).toBeNull()
      expect(MODLAR[etkinMod(true, mod)].soruSayaci, mod).toBe(false)
    }
  })
})

describe('elerMi', () => {
  it('yalnızca ani ölümde eliyor', () => {
    const modlar: OyunModu[] = [...MOD_SIRASI]
    for (const mod of modlar) {
      expect(elerMi(false, false, mod), mod).toBe(mod === 'ani-olum')
    }
  })

  it('doğru cevap hiçbir modda elemiyor', () => {
    for (const mod of MOD_SIRASI) expect(elerMi(true, false, mod), mod).toBe(false)
  })

  it('banka turu hiçbir modda elemiyor', () => {
    for (const mod of MOD_SIRASI) expect(elerMi(false, true, mod), mod).toBe(false)
  })
})

it('Edebiyatın yalnızca süreli tur modlarına özel süre verir', () => {
  expect(oyunaOzelTurSuresi('edebiyat', 'siradan')).toBe(90)
  expect(oyunaOzelTurSuresi('edebiyat', 'turbo')).toBe(45)
  expect(oyunaOzelTurSuresi('edebiyat', 'rahat')).toBeUndefined()
  expect(oyunaOzelTurSuresi('edebiyat', 'ani-olum')).toBeUndefined()
  expect(oyunaOzelTurSuresi('yazim', 'turbo')).toBe(45)
  expect(oyunaOzelTurSuresi('cumle-turleri', 'siradan')).toBe(90)
  expect(oyunaOzelTurSuresi('islem', 'turbo')).toBeUndefined()
})
