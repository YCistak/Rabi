import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { ANAHTARLAR } from '../../depo'
import { giderAnahtarlar, kayitDefteri } from './kayit-defteri'

const KAYIT_DEFTERI = kayitDefteri()
import { icerigiGocEt } from './goc'
import { dtodanZarfa, zarfiDtoyaCevir } from './dto'
import { BELGE_EN_COK, BELGELER_KOLEKSIYONU, KULLANICILAR_KOLEKSIYONU, ZARF_ALANLARI, baytBoyu, belgeKimligi } from './yollar'
import { RIZA_ANAHTARI } from '../yerel-riza'

describe('kayıt defteri', () => {
  it('ANAHTARLAR’daki her anahtar defterde gider ya da gitmez olarak yazılı', () => {
    expect(Object.keys(KAYIT_DEFTERI).sort()).toEqual(Object.keys(ANAHTARLAR).sort())
  })

  it('v3 envanteri + Soru Bankası + ayarlar + şablonlar + aylık özetler + Konu Anlatımı ilerlemesi gider', () => {
    const giden = new Set<string>(giderAnahtarlar().map((g) => g.anahtar))
    for (const a of [
      'rozetler', 'hedef', 'devamsizlik', 'okulYillari', 'denemeler', 'sablonlar', 'notlar', 'yanlisSorular',
      'kaynakTakibi', 'gunlukKayitlar', 'konuIlerleme', 'oyunlar', 'oyunGecmisi', 'oyunBankasi', 'bankaDusen',
      'pomodoroGecmis', 'pomodoroAyar', 'ayarlar', 'aylikOzetler', 'soruBankasi', 'soruBankasiTestleri',
    ]) expect(giden.has(a), a).toBe(true)
  })

  it('cihaza özgü anahtarlar, senkron durumu ve rıza kaydı gitmez', () => {
    const gidenYerel = new Set(giderAnahtarlar().map((g) => g.yerelAnahtar))
    for (const a of ['cihazKimligi', 'bildirimIzni', 'hataBildirimleri', 'geriBildirimler', 'kurulumTarihi', 'bulutSenkron', 'soruBankasiOturumlari'] as const) {
      expect(KAYIT_DEFTERI[a].bulutaGider, a).toBe(false)
    }
    expect(gidenYerel.has(RIZA_ANAHTARI)).toBe(false)
  })

  it('yıla bölünenler plan §3.3 ile aynı', () => {
    const bolunen = giderAnahtarlar().filter((g) => g.kayit.tarih).map((g) => g.anahtar).sort()
    expect(bolunen).toEqual(['denemeler', 'gunlukKayitlar', 'notlar', 'pomodoroGecmis', 'yanlisSorular'])
  })

  it('her yüklemede birleşenler yalnız eklenen listeler', () => {
    const birlesen = giderAnahtarlar().filter((g) => g.kayit.yuklemedeBirlestir).map((g) => g.anahtar).sort()
    expect(birlesen).toEqual(['aylikOzetler', 'oyunGecmisi', 'pomodoroGecmis', 'rozetler'])
  })
})

describe('göç zinciri', () => {
  it('güncel sürüm aynen döner', () => {
    expect(icerigiGocEt('denemeler', 1, [1])).toEqual({ tamam: true, deger: [1] })
  })
  it('eski sürüm zincirle çevrilir', () => {
    const gocler = { denemeler: { 1: (v: unknown) => ({ v1: v }), 2: (v: unknown) => ({ v2: v }) } }
    expect(icerigiGocEt('denemeler', 1, 'x', gocler, 3)).toEqual({ tamam: true, deger: { v2: { v1: 'x' } } })
  })
  it('daha yeni sürüm reddedilir (eski uygulama bozmasın)', () => {
    const s = icerigiGocEt('denemeler', 5, [], {}, 1)
    expect(s.tamam).toBe(false)
    if (!s.tamam) expect(s.hata.kod).toBe('sema')
  })
  it('eksik adım reddedilir', () => {
    const s = icerigiGocEt('denemeler', 1, [], {}, 2)
    expect(s.tamam).toBe(false)
  })
})

describe('DTO', () => {
  it('gidiş-dönüş', () => {
    const zarf = { anahtar: 'pomodoroGecmis', yil: 2026, semaSurumu: 1, surum: 3, icerik: '[]', boyut: 2 }
    const dto = zarfiDtoyaCevir(zarf, 1)
    expect(Object.keys(dto).sort()).toEqual(ZARF_ALANLARI.filter((a) => a !== 'guncelleme').sort())
    expect(dtodanZarfa(dto, 5)).toEqual({ ...zarf, guncelleme: 5 })
  })
  it('bölünmeyen anahtarda yıl null yazılır, okurken yok', () => {
    const dto = zarfiDtoyaCevir({ anahtar: 'ayarlar', semaSurumu: 1, surum: 1, icerik: '{}', boyut: 2 }, 1)
    expect(dto.yil).toBeNull()
    expect(dtodanZarfa(dto, 0)).not.toHaveProperty('yil')
  })
  it('bozuk belge atlanır', () => {
    expect(dtodanZarfa({ anahtar: '../x', sema_surumu: 1, surum: 1, icerik: '', boyut: 0 }, 0)).toBeNull()
    expect(dtodanZarfa({ anahtar: 'a', sema_surumu: 1, surum: 1, icerik: 5, boyut: 0 }, 0)).toBeNull()
    expect(dtodanZarfa(null, 0)).toBeNull()
  })
})

describe('yollar ve kurallar dosyası birebir', () => {
  const kurallar = readFileSync('firestore.rules', 'utf8')
  it('koleksiyon adları ve sınır kurallarda geçiyor', () => {
    expect(kurallar).toContain(`/${KULLANICILAR_KOLEKSIYONU}/{uid}/${BELGELER_KOLEKSIYONU}/{belge}`)
    expect(kurallar).toContain(String(BELGE_EN_COK))
  })
  it('zarf alan listesi kurallarda birebir', () => {
    const liste = ZARF_ALANLARI.map((a) => `'${a}'`).join(', ')
    expect(kurallar).toContain(`[${liste}]`)
  })
  it('belge kimliği ve bayt boyu', () => {
    expect(belgeKimligi('ayarlar')).toBe('ayarlar')
    expect(belgeKimligi('denemeler', 2026)).toBe('denemeler-2026')
    expect(baytBoyu('ğ')).toBe(2)
  })
})
