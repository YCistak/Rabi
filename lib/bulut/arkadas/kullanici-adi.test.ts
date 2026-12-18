import { describe, expect, it } from 'vitest'
import { adOnerisi, adDegisimiKalanMs, adiKatla, kullaniciAdiniDogrula, yasakliMi } from './kullanici-adi'

const gecerli = (ham: string) => {
  const s = kullaniciAdiniDogrula(ham)
  return s.tamam ? s.ad : `HATA:${s.hata}`
}

describe('kullanıcı adı katlama', () => {
  it('Türkçe harfleri ASCII ve küçük harfe katlar', () => {
    expect(adiKatla('ÇAĞRI')).toBe('cagri')
    expect(adiKatla('İpek_Işık')).toBe('ipek_isik')
    expect(adiKatla('Öğüt.Şen')).toBe('ogut.sen')
    expect(adiKatla('  Ali  ')).toBe('ali')
  })

  it('geçerli adı katlanmış hâliyle döndürür', () => {
    expect(gecerli('Çağrı_42')).toBe('cagri_42')
    expect(gecerli('ayse.yilmaz')).toBe('ayse.yilmaz')
  })
})

describe('kullanıcı adı doğrulama', () => {
  it('uzunluk sınırlarını (3–20) uygular', () => {
    expect(gecerli('ab')).toBe('HATA:kisa')
    expect(gecerli('abc')).toBe('abc')
    expect(gecerli('a'.repeat(20))).toBe('a'.repeat(20))
    expect(gecerli('a'.repeat(21))).toBe('HATA:uzun')
  })

  it('boşluk ve özel işareti reddeder', () => {
    expect(gecerli('ali veli')).toBe('HATA:karakter')
    expect(gecerli('ali-veli')).toBe('HATA:karakter')
    expect(gecerli('ali!')).toBe('HATA:karakter')
  })

  it('baş/son karakter ve art arda noktayı denetler', () => {
    expect(gecerli('_ali')).toBe('HATA:bicim')
    expect(gecerli('ali.')).toBe('HATA:bicim')
    expect(gecerli('ali..veli')).toBe('HATA:bicim')
    expect(gecerli('ali_.veli')).toBe('ali_.veli')
  })

  it('e-posta, bağlantı ve sosyal medya adını reddeder', () => {
    expect(gecerli('ali@gmail')).toBe('HATA:kisisel')
    expect(gecerli('ali.com')).toBe('HATA:kisisel')
    expect(gecerli('www_ali')).toBe('HATA:kisisel')
    expect(gecerli('insta_ali')).toBe('HATA:kisisel')
    expect(gecerli('whatsapp12')).toBe('HATA:kisisel')
  })

  it('telefon numarası gibi uzun rakam dizisini reddeder', () => {
    expect(gecerli('ali5321234567')).toBe('HATA:telefon')
    expect(gecerli('ali_2007')).toBe('ali_2007')
  })

  it('küfür ve hakareti reddeder (l33t ve ayraç dahil)', () => {
    expect(gecerli('orospu')).toBe('HATA:yasakli')
    expect(gecerli('0r0spu')).toBe('HATA:yasakli')
    expect(gecerli('o.r.o.s.p.u')).toBe('HATA:yasakli')
    expect(gecerli('ali_amk')).toBe('HATA:yasakli')
    expect(gecerli('fuck_you')).toBe('HATA:yasakli')
    expect(gecerli('SALAK')).toBe('HATA:yasakli')
  })

  it('masum adları boşuna reddetmez (kısa sözler yalnız tam sözcük)', () => {
    for (const ad of ['kamal', 'tasiklon', 'sikke_sever', 'basic', 'nazim', 'seksen', 'picasso', 'sayarak', 'assist', 'ocak']) {
      expect(yasakliMi(ad), ad).toBe(false)
    }
  })
})

describe('ad değiştirme sınırı', () => {
  const GUN = 86_400_000
  it('ilk seçimde bekleme yok', () => {
    expect(adDegisimiKalanMs(null, 1000)).toBe(0)
  })
  it('yedi gün dolmadan kalan süre döner, dolunca sıfır', () => {
    const t = 10 * GUN
    expect(adDegisimiKalanMs(t, t + 2 * GUN)).toBe(5 * GUN)
    expect(adDegisimiKalanMs(t, t + 7 * GUN)).toBe(0)
    expect(adDegisimiKalanMs(t, t + 9 * GUN)).toBe(0)
  })
})

describe('kayıtlı addan kullanıcı adı önerisi', () => {
  it('Türkçe harfleri sadeleştirir, küçük harfe çevirir, boşluğu alt çizgi yapar', () => {
    expect(adOnerisi('Asaf')).toBe('asaf')
    expect(adOnerisi('Çağrı')).toBe('cagri')
    expect(adOnerisi('  İrem Şükran ')).toBe('irem_sukran')
    expect(adOnerisi("Ayşe-Nur O'Brien")).toBe('aysenur_obrien')
  })

  it('kurallara uymazsa boş bırakır', () => {
    expect(adOnerisi('')).toBe('')
    expect(adOnerisi('Al')).toBe('')
    expect(adOnerisi('😀')).toBe('')
    expect(adOnerisi('ali@x.com')).toBe('')
  })

  it('uzun adı 20 karaktere kırpar, sonda ayraç bırakmaz', () => {
    const o = adOnerisi('Muhammed Mustafa Abdullah')
    expect(o.length).toBeLessThanOrEqual(20)
    expect(o).toBe('muhammed_mustafa_abd')
    expect(adOnerisi('Abdurrahman Mehmet A')).toBe('abdurrahman_mehmet_a')
  })
})

