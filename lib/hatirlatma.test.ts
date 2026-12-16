import { describe, expect, it, vi } from 'vitest'
import {
  HATIRLATMA_MESAJLARI,
  hatirlatmaMesaji,
  dakikayiKirp,
  hatirlatmaPlani,
  hatirlatmaPlanlari,
  PLANLANAN_GUN,
  saatDegeri,
  saatYaz,
  saatiCoz,
  saatiKirp,
  sonrakiHatirlatma,
} from './hatirlatma'
import { tariheYaz } from './utils'

/** Yerel saatle tarih kurar — bildirim saati yerel saate göre hesaplanıyor. */
function an(gun: number, saat: number, dakika = 0): Date {
  return new Date(2026, 7, gun, saat, dakika, 0, 0)
}

describe('sonrakiHatirlatma', () => {
  it('saat gelmediyse bugüne planlar', () => {
    const sonuc = sonrakiHatirlatma(an(16, 14), 20, 0, false)
    expect(sonuc.getDate()).toBe(16)
    expect(sonuc.getHours()).toBe(20)
    expect(sonuc.getMinutes()).toBe(0)
  })

  /**
   * Saat geçtiyse bildirim "hemen" gönderilmemeli: kullanıcı 21'de uygulamayı
   * açtığında 20:00 hatırlatması, üstelik uygulama elindeyken patlardı.
   */
  it('saat geçtiyse yarına atar', () => {
    const sonuc = sonrakiHatirlatma(an(16, 21), 20, 0, false)
    expect(sonuc.getDate()).toBe(17)
    expect(sonuc.getHours()).toBe(20)
  })

  /** Günde en fazla bir bildirim: bugün soru girildiyse bugünkü hak harcanmaz. */
  it('bugün soru girildiyse yarına atar', () => {
    const sonuc = sonrakiHatirlatma(an(16, 14), 20, 0, true)
    expect(sonuc.getDate()).toBe(17)
  })

  it('tam saatinde de yarına atar', () => {
    // 20:00:00'da planlanan bildirim aynı anda tetiklenirdi
    expect(sonrakiHatirlatma(an(16, 20), 20, 0, false).getDate()).toBe(17)
  })

  it('ay sonunda sonraki aya geçer', () => {
    const sonuc = sonrakiHatirlatma(new Date(2026, 7, 31, 22), 20, 0, false)
    expect(sonuc.getMonth()).toBe(8)
    expect(sonuc.getDate()).toBe(1)
  })

  it('gece yarısı saati de çalışır', () => {
    const sonuc = sonrakiHatirlatma(an(16, 23), 0, 0, false)
    expect(sonuc.getDate()).toBe(17)
    expect(sonuc.getHours()).toBe(0)
  })
})

describe('hatirlatmaMesaji', () => {
  it('aynı gün için hep aynı mesajı verir', () => {
    expect(hatirlatmaMesaji(an(16, 20))).toEqual(hatirlatmaMesaji(an(16, 20)))
  })

  it('havuzun içinden seçer', () => {
    const basliklar = HATIRLATMA_MESAJLARI.map((m) => m.baslik)
    for (const gun of [new Date(2026, 7, 16, 20), new Date(2026, 0, 1, 20), new Date(2025, 11, 31, 20)]) {
      expect(basliklar).toContain(hatirlatmaMesaji(gun).baslik)
    }
  })

  it('her saatte, art arda yedi günde aynı bildirim iki kez gelmez', () => {
    const dolu = { calisilanGunler: [], yanlisGunleri: ['2026-01-01', '2026-01-01', '2026-01-01'], denemeVar: true }
    for (const saat of [9, 17, 20, 22]) {
      for (const baglam of [undefined, dolu]) {
        const dizi = Array.from({ length: 800 }, (_, i) => hatirlatmaMesaji(new Date(2026, 0, 1 + i, saat), baglam).baslik)
        for (let i = 0; i + 7 <= dizi.length; i++) {
          expect(new Set(dizi.slice(i, i + 7)).size, `${saat}.00, ${i}. gün`).toBe(7)
        }
      }
    }
  })

  /** Bir yıl boyunca verilen koşullarda çıkan başlıklar. */
  const cikanlar = (saat: number, baglam?: Parameters<typeof hatirlatmaMesaji>[1]) =>
    Array.from({ length: 365 * 3 }, (_, i) => new Date(2026, 0, 1 + i, saat)).map((zaman) => ({
      zaman,
      baslik: hatirlatmaMesaji(zaman, baglam).baslik,
    }))

  it('kayıtla ilgili cümle, kayıt yoksa hiç gelmez', () => {
    const basliklar = cikanlar(21).map((c) => c.baslik)
    for (const baslik of ['Dün çalıştın', 'Dünkü yanlış', 'Yanlış defterin dolu', 'Netler nasıl gidiyor?']) {
      expect(basliklar).not.toContain(baslik)
    }
  })

  it('kayıt varsa o cümleler de gelir', () => {
    const gunler = Array.from({ length: 365 * 3 + 1 }, (_, i) => tariheYaz(new Date(2025, 11, 31 + i)))
    const basliklar = cikanlar(21, { calisilanGunler: gunler, yanlisGunleri: gunler, denemeVar: true }).map((c) => c.baslik)
    expect(new Set(basliklar)).toEqual(new Set(HATIRLATMA_MESAJLARI.map((m) => m.baslik)))
  })

  it('saat, gün ve ay söyleyen cümle yalnız zamanında gelir', () => {
    const sabah = cikanlar(9).map((c) => c.baslik)
    for (const baslik of ['Gün bitmeden', 'Akşam oldu', 'Yatmadan önce', 'Günün son çağrısı']) {
      expect(sabah).not.toContain(baslik)
    }
    for (const { zaman, baslik } of cikanlar(21)) {
      if (baslik === 'Haftaya güzel başla') expect(zaman.getDay()).toBe(1)
      if (baslik === 'Haziran yaklaşıyor') expect([2, 3, 4]).toContain(zaman.getMonth())
    }
  })
})

describe('hatirlatmaPlani', () => {
  it('zaman ve metni birlikte verir', () => {
    const plan = hatirlatmaPlani(an(16, 14), 20, 0, false)
    expect(plan.zaman.getDate()).toBe(16)
    expect(plan.baslik).toBeTruthy()
    expect(plan.metin).toBeTruthy()
  })

  /** Metin, bildirimin **düşeceği** güne göre seçilmeli; planlandığı güne göre değil. */
  it('metin bildirimin düştüğü güne göre seçilir', () => {
    const yarinaAtan = hatirlatmaPlani(an(16, 21), 20, 0, false)
    const ertesiGun = hatirlatmaPlani(an(17, 14), 20, 0, false)
    expect(yarinaAtan.metin).toBe(ertesiGun.metin)
  })
})

describe('özel saat', () => {
  it('dakikayı da hesaba katar', () => {
    const sonuc = sonrakiHatirlatma(an(16, 21), 21, 30, false)
    expect(sonuc.getDate()).toBe(16)
    expect(sonuc.getHours()).toBe(21)
    expect(sonuc.getMinutes()).toBe(30)
  })

  it('dakikası geçmiş saat yarına kayar', () => {
    // 21:45'te 21:30 hatırlatması geçmiş sayılır; anında patlamamalı.
    const sonuc = sonrakiHatirlatma(new Date(2026, 7, 16, 21, 45), 21, 30, false)
    expect(sonuc.getDate()).toBe(17)
    expect(sonuc.getMinutes()).toBe(30)
  })

  /**
   * Saat elle girilebiliyor. Bozuk bir değer `setHours`'a girerse tarih sessizce
   * kayar (25 → ertesi günün 01'i) ve hatırlatma yanlış güne planlanırdı.
   */
  it('aralık dışı değerleri kırpar', () => {
    expect(saatiKirp(25)).toBe(23)
    expect(saatiKirp(-3)).toBe(0)
    expect(saatiKirp(Number.NaN)).toBe(20)
    expect(dakikayiKirp(90)).toBe(59)
    expect(dakikayiKirp(-1)).toBe(0)
    expect(dakikayiKirp(Number.NaN)).toBe(0)
  })

  it('saati okunur ve girdi biçiminde yazar', () => {
    expect(saatYaz(9, 5)).toBe('09.05')
    expect(saatYaz(21, 30)).toBe('21.30')
    expect(saatDegeri(9, 5)).toBe('09:05')
  })

  it('"HH:MM" metnini çözer, bozuğu reddeder', () => {
    expect(saatiCoz('07:45')).toEqual({ saat: 7, dakika: 45 })
    expect(saatiCoz('24:00')).toBeNull()
    expect(saatiCoz('12:60')).toBeNull()
    expect(saatiCoz('')).toBeNull()
    expect(saatiCoz('12.30')).toBeNull()
  })
})

describe('hatirlatmaPlanlari', () => {
  /**
   * Gerileme testi: yalnızca bir sonraki bildirim kuruluyordu ve uygulamayı
   * açmayan kullanıcı ilk bildirimden sonra hiçbir şey almıyordu.
   */
  it('önümüzdeki her güne bir bildirim kurar', () => {
    const planlar = hatirlatmaPlanlari(an(16, 14), 20, 0, false)
    expect(planlar).toHaveLength(PLANLANAN_GUN)
    const gunler = planlar.map((p) => p.zaman.getDate())
    expect(new Set(gunler).size).toBe(PLANLANAN_GUN)
    for (const p of planlar) {
      expect(p.zaman.getHours()).toBe(20)
      expect(p.zaman.getMinutes()).toBe(0)
    }
  })

  it('ilki tek bildirimlik planla aynı', () => {
    const tek = hatirlatmaPlani(an(16, 21), 20, 0, false)
    expect(hatirlatmaPlanlari(an(16, 21), 20, 0, false)[0].zaman.getTime()).toBe(tek.zaman.getTime())
  })

  it('bugün soru girildiyse bugüne bildirim düşmez', () => {
    const planlar = hatirlatmaPlanlari(an(16, 14), 20, 0, true)
    expect(planlar.every((p) => p.zaman.getDate() !== 16)).toBe(true)
  })
})

describe('bildirim uzunluğu', () => {
  it('her başlık bir bakışta okunacak kadar kısa (en çok 24 karakter)', () => {
    for (const { baslik } of HATIRLATMA_MESAJLARI) {
      expect(baslik.length, baslik).toBeLessThanOrEqual(24)
    }
  })

  it('her metin tek satıra sığacak kadar kısa (en çok 40 karakter)', () => {
    for (const { metin } of HATIRLATMA_MESAJLARI) {
      expect(metin.length, metin).toBeLessThanOrEqual(40)
    }
  })
})

it('yaz saati boşluğuna denk gelen saat sonraki günlere kaymaz', () => {
  vi.stubEnv('TZ', 'America/New_York')
  try {
    const gece = new Date(2026, 2, 8, 0)
    expect(new Date(2026, 2, 8, 2, 30).getHours()).toBe(3)
    expect(sonrakiHatirlatma(gece, 2, 30, true)).toEqual(new Date(2026, 2, 9, 2, 30))
    expect(hatirlatmaPlanlari(gece, 2, 30, false, 3).map(({ zaman }) => zaman)).toEqual([
      new Date(2026, 2, 8, 3, 30),
      new Date(2026, 2, 9, 2, 30),
      new Date(2026, 2, 10, 2, 30),
    ])
  } finally {
    vi.unstubAllEnvs()
  }
})

it('gece yarısını aşan saat boşluğu planın ilk gününü kaydırmaz', () => {
  vi.stubEnv('TZ', 'America/Nuuk')
  try {
    const aksam = new Date(2026, 2, 28, 22)
    const bugunkuSaat = new Date(2026, 2, 29, 0, 30)
    const yarinkiSaat = new Date(2026, 2, 29, 23, 30)
    expect(new Date(2026, 2, 28, 23, 30)).toEqual(bugunkuSaat)
    expect(sonrakiHatirlatma(aksam, 23, 30, true)).toEqual(yarinkiSaat)
    expect(hatirlatmaPlanlari(aksam, 23, 30, false, 2).map(p => p.zaman))
      .toEqual([bugunkuSaat, yarinkiSaat])
  } finally {
    vi.unstubAllEnvs()
  }
})
