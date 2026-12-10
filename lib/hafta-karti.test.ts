import { describe, expect, it } from 'vitest'
import { farkMetni, gunSirasi, haftaGunleriniCikar, haftaToplami, yerelHafta } from './hafta-karti'
import { haftalikToplamlar, type YerelOzetVerisi } from './bulut/arkadas/ozet-hesap'

const bos: YerelOzetVerisi = {
  gunlukKayitlar: [],
  soruSayaci: {},
  oyunGecmisi: [],
  pomodoroGecmis: [],
  oyunlar: {},
  rozetSayisi: 0,
  gunlukHedef: 100,
}

describe('hafta kartı', () => {
  it('hafta Pazartesi başlar', () => {
    expect(gunSirasi('2026-12-07')).toBe(0)
    expect(gunSirasi('2026-12-10')).toBe(3)
    expect(gunSirasi('2026-12-13')).toBe(6)
  })

  it('bu hafta ile geçen hafta ayrılır, toplam sıralamadaki toplamla aynıdır', () => {
    const h = yerelHafta(
      {
        ...bos,
        // 6 Aralık Pazar geçen haftanın, 7 Aralık Pazartesi bu haftanın günü.
        soruSayaci: { '2026-11-29': 99, '2026-12-06': 40, '2026-12-07': 25, '2026-12-10': 8 },
        pomodoroGecmis: [
          { id: 'a', baslangic: new Date(2026, 11, 9, 23, 50).toISOString(), dakika: 50 },
          { id: 'b', baslangic: new Date(2026, 11, 2, 10, 0).toISOString(), dakika: 30 },
        ],
      },
      '2026-12-10',
    )
    const gunler = haftaGunleriniCikar(h.ozet.gunler)
    expect(gunler.map((g) => g.soru)).toEqual([25, 0, 0, 8, 0, 0, 0])
    expect(gunler[2].sure).toBe(50)
    expect(haftaToplami(h.gecen, 'soru')).toBe(40)
    expect(haftaToplami(h.gecen, 'sure')).toBe(30)
    const t = haftalikToplamlar({ ...h.ozet, kullaniciAdi: '', guncelleme: 0 })
    expect(haftaToplami(gunler, 'soru')).toBe(t.soru)
    expect(haftaToplami(gunler, 'sure')).toBe(t.pomodoroDk)
  })

  it('fark satırı: geride, önde, eşit, geçen hafta boş, hiç kayıt yok', () => {
    expect(farkMetni(214, 251, 'soru')).toBe('Geçen haftaya 37 soru kaldı')
    expect(farkMetni(0, 1200, 'soru')).toBe('Geçen haftaya 1.200 soru kaldı')
    expect(farkMetni(300, 251, 'soru')).toBe('Geçen haftadan 49 soru fazla')
    expect(farkMetni(500, 420, 'sure')).toBe('Geçen haftadan 1 sa 20 dk fazla')
    expect(farkMetni(50, 50, 'soru')).toBe('Geçen haftayla aynı')
    expect(farkMetni(50, 0, 'soru')).toBe('Geçen hafta kayıt yok')
    expect(farkMetni(0, 0, 'sure')).toBe('Bu hafta henüz kayıt yok')
  })
})
