import { describe, expect, it } from 'vitest'
import { SON_VERI_YILI } from './puan'
import { siralamadanPuan, yilSiralamasi } from './siralama'
import {
  EN_COK_SONUC,
  basariSirasiGecerli,
  hedefSayilariGecerli,
  puanMetni,
  sayiOku,
  tabanPuanGecerli,
  bolumAra,
  bolumEki,
  bolumKoku,
  bolumKokuAra,
  bolumuAcanlar,
  programAra,
  programlariTopla,
  universiteProgramlari,
  bolumBul,
  bolumleriGetir,
  tahminEt,
  universiteAra,
  universiteBul,
  universiteKisaAdi,
} from './hedef-katalog'
import { UNIVERSITELER, sadelestir } from './veri/katalog'

function uni(ad: string) {
  const bulunan = universiteBul(ad)
  if (!bulunan) throw new Error(`${ad} katalogda yok`)
  return bulunan
}

function bolum(universiteAdi: string, bolumAdi: string) {
  const bulunan = bolumBul(uni(universiteAdi), bolumAdi)
  if (!bulunan) throw new Error(`${universiteAdi} / ${bolumAdi} katalogda yok`)
  return bulunan
}

describe('katalog bütünlüğü', () => {
  it('üniversite kimlikleri tekil', () => {
    const kimlikler = new Set(UNIVERSITELER.map((u) => u.id))
    expect(kimlikler.size).toBe(UNIVERSITELER.length)
  })

  it('üniversite adları tekil — ada göre arama tek kayıt bulmalı', () => {
    const adlar = new Set(UNIVERSITELER.map((u) => sadelestir(u.ad)))
    expect(adlar.size).toBe(UNIVERSITELER.length)
  })

  it('her üniversite en az bir bölüm açıyor', () => {
    // Boş liste, kullanıcıyı seçtiği üniversitede çıkmaz sokağa sokar.
    const bossuz = UNIVERSITELER.filter((u) => bolumleriGetir(u).length === 0)
    expect(bossuz.map((u) => u.ad)).toEqual([])
  })

  it('bölüm kimlikleri kendi üniversitesi içinde tekil', () => {
    // `bolumBul` ada bakıyor; aynı üniversitede aynı ad iki kez geçerse
    // kullanıcının seçtiğinden başka bir programın sırası kaydedilirdi.
    for (const u of UNIVERSITELER) {
      const bolumler = bolumleriGetir(u)
      const kimlikler = new Set(bolumler.map((b) => b.id))
      expect({ ad: u.ad, adet: kimlikler.size }).toEqual({
        ad: u.ad,
        adet: bolumler.length,
      })
    }
  })

  it('her programın sırası ve süresi makul aralıkta', () => {
    for (const u of UNIVERSITELER) {
      for (const b of bolumleriGetir(u)) {
        expect(b.basariSirasi).toBeGreaterThan(0)
        expect(b.basariSirasi).toBeLessThan(3_000_000)
        expect(b.sure).toBeGreaterThanOrEqual(4)
        expect(b.sure).toBeLessThanOrEqual(6)
        expect(['say', 'ea', 'soz', 'dil']).toContain(b.puanTuru)
      }
    }
  })

  it('programlar başarı sırasına göre sıralı — en iyi önde', () => {
    for (const u of UNIVERSITELER) {
      const siralar = bolumleriGetir(u).map((b) => b.basariSirasi)
      expect(siralar).toEqual([...siralar].sort((a, b) => a - b))
    }
  })
})

describe('tahminEt', () => {
  it('sırayı katalogdan olduğu gibi veriyor', () => {
    const tip = bolum('Hacettepe Üniversitesi', 'Tıp')
    expect(tahminEt(uni('Hacettepe Üniversitesi'), tip).siralama).toBe(tip.basariSirasi)
  })

  it('aynı bölümde sıra kötüleştikçe taban puan düşüyor', () => {
    const ust = tahminEt(
      uni('Hacettepe Üniversitesi'),
      bolum('Hacettepe Üniversitesi', 'Tıp'),
    )
    const alt = tahminEt(
      uni('Van Yüzüncü Yıl Üniversitesi'),
      bolum('Van Yüzüncü Yıl Üniversitesi', 'Tıp'),
    )
    expect(ust.siralama).toBeLessThan(alt.siralama)
    expect(ust.tabanPuan).toBeGreaterThan(alt.tabanPuan)
  })

  it('taban puan ÖSYM ölçeğinin içinde kalıyor', () => {
    for (const u of UNIVERSITELER) {
      for (const b of bolumleriGetir(u)) {
        const { tabanPuan } = tahminEt(u, b)
        expect(tabanPuan).toBeGreaterThan(100)
        expect(tabanPuan).toBeLessThanOrEqual(560)
      }
    }
  })
})

describe('siralamadanPuan', () => {
  it('yilSiralamasi ile birbirinin tersi', () => {
    // Gidip gelen çevrim başladığı puana dönmeli; iki yönde farklı iç değer
    // kullanılsaydı katalogun taban puanı sıralamayla tutmazdı.
    for (const puan of [320, 400, 460, 500]) {
      const sira = yilSiralamasi(puan, 'say', SON_VERI_YILI).siralama
      const geri = siralamadanPuan(sira, 'say', SON_VERI_YILI)
      expect(geri.puan).toBeCloseTo(puan, 0)
      expect(geri.tabloDisi).toBe(false)
    }
  })

  it('tablonun dışındaki sıra işaretleniyor', () => {
    expect(siralamadanPuan(9_000_000, 'say', SON_VERI_YILI).tabloDisi).toBe(true)
    expect(siralamadanPuan(1, 'soz', SON_VERI_YILI).tabloDisi).toBe(true)
  })
})

describe('bolumleriGetir', () => {
  it('üniversitede gerçekten açık olmayan bölümü listelemiyor', () => {
    // Kademe modeli döneminde bu süzgeç elle yazılmış fakülte gruplarına
    // bakıyordu; artık listenin kendisi gerçek programlardan geliyor.
    const itu = uni('İstanbul Teknik Üniversitesi')
    expect(bolumleriGetir(itu).some((b) => b.ad.startsWith('Tıp'))).toBe(false)
    expect(bolumleriGetir(itu).some((b) => b.ad.startsWith('Bilgisayar Mühendisliği'))).toBe(
      true,
    )
  })

  it('alan verilince öğrencinin giremeyeceği bölüm listeye girmiyor', () => {
    const itu = uni('İstanbul Teknik Üniversitesi')
    const sozel = bolumleriGetir(itu, 'soz')
    expect(sozel.some((b) => b.ad.startsWith('Bilgisayar Mühendisliği'))).toBe(false)
    expect(sozel.every((b) => b.puanTuru === 'soz')).toBe(true)
    // Süzgeçsiz çağrı eskisi gibi: alanını seçmemiş kullanıcıya bütün liste açık.
    expect(bolumleriGetir(itu).length).toBeGreaterThan(sozel.length)
  })

  it('bolumBul süzgece takılmıyor — alan dışı kayıtlı hedef bulunmaya devam ediyor', () => {
    // Alanını sözel işaretleyen ama hedefi sayısal kalmış kullanıcının kaydı
    // ekranda silinmiş gibi görünmemeli.
    const itu = uni('İstanbul Teknik Üniversitesi')
    const sayisal = bolumleriGetir(itu, 'say')[0]
    expect(bolumBul(itu, sayisal.ad)?.id).toBe(sayisal.id)
  })
})

describe('arama', () => {
  it('Türkçe harf yazmadan bulunuyor', () => {
    expect(universiteAra('bogazici')[0].ad).toBe('Boğaziçi Üniversitesi')
    expect(universiteAra('YILDIZ')[0].ad).toBe('Yıldız Teknik Üniversitesi')
  })

  /**
   * Gerileme testi: üniversite listesi alana göre süzülmüyordu ve Dil
   * öğrencisi dil programı olmayan üniversiteyi seçip boş bölüm listesine
   * düşüyordu.
   */
  it('alan verilince yalnızca o alanda programı olan üniversiteler geliyor', () => {
    const dil = universiteAra('abdullah gul', 'dil')
    const hepsi = universiteAra('abdullah gul')
    expect(hepsi.length).toBeGreaterThan(0)
    for (const u of dil) expect(bolumleriGetir(u, 'dil').length).toBeGreaterThan(0)
    expect(dil.length).toBeLessThan(hepsi.length)
  })

  it('şehirle de bulunuyor', () => {
    expect(universiteAra('Diyarbakır').map((u) => u.ad)).toContain('Dicle Üniversitesi')
  })

  it('baştan eşleşen önce geliyor', () => {
    const sonuc = universiteAra('ankara')
    expect(sonuc[0].ad.startsWith('Ankara')).toBe(true)
  })

  it('boş sorguda üniversite listesi yok — liste harf yazıldıkça çıkıyor', () => {
    expect(universiteAra('')).toEqual([])
    expect(universiteAra('   ')).toEqual([])
    expect(universiteAra('a').length).toBeLessThanOrEqual(EN_COK_SONUC)
  })

  it('boş sorguda bölüm listesi tam — bölüm araması değişmedi', () => {
    const itu = uni('İstanbul Teknik Üniversitesi')
    expect(bolumAra(itu, '')).toEqual(bolumleriGetir(itu))
  })

  it('bölüm araması üniversitenin dışına çıkmıyor', () => {
    const itu = uni('İstanbul Teknik Üniversitesi')
    expect(bolumAra(itu, 'tıp')).toEqual([])
    expect(bolumAra(itu, 'bilgisayar')[0].ad).toContain('Bilgisayar Mühendisliği')
  })

  it('arama da alana göre süzülüyor', () => {
    const itu = uni('İstanbul Teknik Üniversitesi')
    expect(bolumAra(itu, 'bilgisayar', 'soz')).toEqual([])
    expect(bolumAra(itu, 'bilgisayar', 'say')[0].ad).toContain('Bilgisayar Mühendisliği')
  })
})

describe('katalogda bulma', () => {
  it('ada göre üniversite buluyor', () => {
    expect(universiteBul('boğaziçi üniversitesi')?.id).toBe('bogazici-universitesi')
  })

  it('katalog dışı ad null dönüyor — elle yazılmış eski hedefler bozulmasın', () => {
    expect(universiteBul('Rabi Üniversitesi')).toBeNull()
    expect(bolumBul(uni('Boğaziçi Üniversitesi'), '')).toBeNull()
    expect(bolumBul(null, 'Tıp')).toBeNull()
  })
})

describe('universiteKisaAdi', () => {
  it('çok kelimeli adı baş harflere indiriyor', () => {
    expect(universiteKisaAdi('Orta Doğu Teknik Üniversitesi')).toBe('ODTÜ')
    expect(universiteKisaAdi('İstanbul Teknik Üniversitesi')).toBe('İTÜ')
    expect(universiteKisaAdi('Yıldız Teknik Üniversitesi')).toBe('YTÜ')
    expect(universiteKisaAdi('Doğu Akdeniz Üniversitesi')).toBe('DAÜ')
  })

  it('tek kelimeli adı olduğu gibi bırakıyor', () => {
    // "Boğaziçi Üniversitesi" → "BÜ" adı tanınmaz hâle getirirdi.
    expect(universiteKisaAdi('Boğaziçi Üniversitesi')).toBe('Boğaziçi')
    expect(universiteKisaAdi('Hacettepe Üniversitesi')).toBe('Hacettepe')
  })

  it('katalogdaki her ad boş olmayan bir kısaltma veriyor', () => {
    for (const u of UNIVERSITELER) {
      expect(universiteKisaAdi(u.ad).length).toBeGreaterThan(0)
      expect(universiteKisaAdi(u.ad).length).toBeLessThanOrEqual(u.ad.length)
    }
  })
})

describe('elle kontrol', () => {
  it('virgüllü ve noktalı metni okur, boş metin null', () => {
    expect(sayiOku('452,3')).toBe(452.3)
    expect(sayiOku('452.3')).toBe(452.3)
    expect(sayiOku(' 12000 ')).toBe(12000)
    expect(sayiOku('')).toBeNull()
    expect(sayiOku('abc')).toBeNull()
    expect(sayiOku(puanMetni(452.3))).toBe(452.3)
  })

  it('taban puanı ölçek dışında geçersiz', () => {
    expect(tabanPuanGecerli(null)).toBe(false)
    expect(tabanPuanGecerli(0)).toBe(false)
    expect(tabanPuanGecerli(99.9)).toBe(false)
    expect(tabanPuanGecerli(4523)).toBe(false)
    expect(tabanPuanGecerli(100)).toBe(true)
    expect(tabanPuanGecerli(452.3)).toBe(true)
    expect(tabanPuanGecerli(560)).toBe(true)
  })

  it('başarı sırası pozitif tam sayı ve aday sayısını aşmıyor', () => {
    expect(basariSirasiGecerli(null)).toBe(false)
    expect(basariSirasiGecerli(0)).toBe(false)
    expect(basariSirasiGecerli(12.5)).toBe(false)
    expect(basariSirasiGecerli(30_000_000)).toBe(false)
    expect(basariSirasiGecerli(1)).toBe(true)
    expect(basariSirasiGecerli(25_000)).toBe(true)
  })

  it('iki kutu birlikte geçerli olmadan kayıt yok', () => {
    expect(hedefSayilariGecerli('452,3', '25000')).toBe(true)
    expect(hedefSayilariGecerli('', '25000')).toBe(false)
    expect(hedefSayilariGecerli('452,3', '0')).toBe(false)
  })

  it('katalogun ürettiği sayılar kontrolden geçiyor', () => {
    // Kontrol adımı katalog değeriyle dolu açılıyor; o değer kendi
    // denetiminden geçmezse kullanıcı hiçbir şeye dokunmadan kaydedemezdi.
    for (const u of UNIVERSITELER) {
      for (const b of bolumleriGetir(u)) {
        const t = tahminEt(u, b)
        expect(basariSirasiGecerli(t.siralama)).toBe(true)
        expect(tabanPuanGecerli(t.tabanPuan)).toBe(true)
      }
    }
  })
})

describe('bölümden üniversiteye seçim (Hedefim)', () => {
  it('kök ad ile ek ayrılır', () => {
    expect(bolumKoku('Bilgisayar Mühendisliği (İngilizce) (Burslu)')).toBe('Bilgisayar Mühendisliği')
    expect(bolumEki('Bilgisayar Mühendisliği (İngilizce) (Burslu)')).toBe('İngilizce, Burslu')
    expect(bolumEki('Hukuk')).toBe('')
  })

  it('bölüm araması her kök adı bir kez verir, boş sorguda boş', () => {
    expect(bolumKokuAra('')).toEqual([])
    const sonuc = bolumKokuAra('bilgisayar', 'say')
    expect(sonuc[0]).toBe('Bilgisayar Mühendisliği')
    expect(new Set(sonuc).size).toBe(sonuc.length)
    expect(bolumKokuAra('hukuk', 'say')).toEqual([])
  })

  it('bölümü açanlar sıraya dizili ve yalnız İngilizce açanları da içerir', () => {
    const liste = bolumuAcanlar('Bilgisayar Mühendisliği', 'say')
    const siralar = liste.map((p) => p.bolum.basariSirasi)
    expect(siralar).toEqual([...siralar].sort((a, b) => a - b))
    expect(liste.some((p) => p.universite.ad === 'Orta Doğu Teknik Üniversitesi')).toBe(true)
    // Satırdan kayda, kayıttan satıra aynı programa dönülmeli.
    for (const p of liste) {
      expect(bolumBul(p.universite, p.bolum.ad)?.basariSirasi).toBe(p.bolum.basariSirasi)
    }
  })

  it('program araması şehri ve bölüm ekini de bulur', () => {
    const liste = bolumuAcanlar('Bilgisayar Mühendisliği', 'say')
    const ankara = programAra(liste, 'ankara')
    expect(ankara.length).toBeGreaterThan(0)
    expect(ankara.length).toBeLessThan(liste.length)
    expect(programAra(liste, 'ingilizce').every((p) => p.bolum.ad.includes('İngilizce'))).toBe(true)
    expect(programAra(liste, '')).toHaveLength(liste.length)
  })

  it('listede her üniversite bir satır, hiçbir program kaybolmaz', () => {
    const liste = bolumuAcanlar('Bilgisayar Mühendisliği', 'say')
    const kumeler = programlariTopla(liste, 'bolum')
    expect(kumeler).toHaveLength(new Set(liste.map((p) => p.universite.id)).size)
    expect(kumeler.flatMap((k) => k.programlar)).toHaveLength(liste.length)
    expect(kumeler.some((k) => k.programlar.length > 1)).toBe(true)
    expect(kumeler[0].programlar[0]).toBe(liste[0])
  })

  it('üniversitenin programları alana göre süzülür', () => {
    const uni = universiteBul('Ankara Üniversitesi')!
    const say = universiteProgramlari(uni, 'say')
    expect(say.length).toBeGreaterThan(0)
    expect(say.every((p) => p.bolum.puanTuru === 'say')).toBe(true)
    expect(universiteProgramlari(uni).length).toBeGreaterThan(say.length)
  })
})
