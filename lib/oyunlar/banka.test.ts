import { describe, expect, it } from 'vitest'
import {
  BANKA_SINIRI,
  bankaDagilimi,
  etkinBankaSuzgeci,
  testiIsle,
  OYUN_KIMLIKLERI,
  bankaKimligi,
  bankaSuz,
  bankayiGuncelle,
  bankaCevabiMetni,
  bankaSorusuMetni,
  sestenBanka,
  bolunmedenBanka,
  eskiNoktalamayiTasi,
  bankadakiSorulariGuncelle,
  biyolojidenBanka,
  type BankaKaydi,
  type BankaSorusu,
} from './banka'
import { BITKI_BESLENME_SORUSU, ESKI_BITKI_BESLENME_METNI } from './siniflandirma-havuzu'

const yazim = (dogru: string): BankaSorusu => ({
  oyun: 'yazim',
  dogru,
  yanlis: `${dogru}!`,
  kural: 'kural',
})

const islem: BankaSorusu = { oyun: 'islem', islemTuru: 'bolme', metin: '156 ÷ 12', sonuc: 13 }
const edebiyat: BankaSorusu = { oyun: 'edebiyat', eser: 'Çalıkuşu', yazar: 'Reşat Nuri Güntekin' }

describe('bankaKimligi', () => {
  it('aynı soru için aynı kimliği üretir', () => {
    expect(bankaKimligi(yazim('yanlış'))).toBe(bankaKimligi(yazim('yanlış')))
  })

  it('farklı oyunların kimlikleri çakışmaz', () => {
    expect(bankaKimligi(islem)).not.toBe(bankaKimligi(edebiyat))
  })
})

describe('bankayiGuncelle', () => {
  it('yanlış bilinen soruyu bankaya ekler', () => {
    const banka = bankayiGuncelle([], [{ soru: yazim('yanlış'), dogruMu: false }], '2026-08-18')
    expect(banka).toHaveLength(1)
    expect(banka[0].kacKez).toBe(1)
  })

  it('doğru bilinen soru bankaya girmez', () => {
    expect(bankayiGuncelle([], [{ soru: islem, dogruMu: true }], '2026-08-18')).toHaveLength(0)
  })

  it('aynı soru ikinci kez yanlışsa yeni kayıt açmaz, sayacı artırır', () => {
    let banka = bankayiGuncelle([], [{ soru: islem, dogruMu: false }], '2026-08-18')
    banka = bankayiGuncelle(banka, [{ soru: islem, dogruMu: false }], '2026-08-19')
    expect(banka).toHaveLength(1)
    expect(banka[0].kacKez).toBe(2)
  })

  /*
    Turdaki doğru cevap bankaya dokunmuyor: kayıt düşmüyor, sayacı da
    değişmiyor. Bankadan çıkışın kazanılan tek yolu genel test.
  */
  it('turda doğru bilinen kayıt düşmez', () => {
    let banka = bankayiGuncelle([], [{ soru: edebiyat, dogruMu: false }], '2026-08-18')
    for (let i = 0; i < 5; i++) {
      banka = bankayiGuncelle(banka, [{ soru: edebiyat, dogruMu: true }], '2026-08-19')
    }
    expect(banka).toHaveLength(1)
    expect(banka[0].kacKez).toBe(1)
    expect(banka[0].sonYanlis).toBe('2026-08-18')
  })

  it('girdiyi değiştirmez', () => {
    const banka = bankayiGuncelle([], [{ soru: islem, dogruMu: false }], '2026-08-18')
    const kopya = structuredClone(banka)
    bankayiGuncelle(banka, [{ soru: islem, dogruMu: false }], '2026-08-19')
    expect(banka).toEqual(kopya)
  })

  it(`sınır aşılınca en eski kayıt düşer, boyut ${BANKA_SINIRI}'de kalır`, () => {
    let banka: BankaKaydi[] = []
    for (let i = 0; i < BANKA_SINIRI; i++) {
      const gun = String(i + 1).padStart(2, '0')
      banka = bankayiGuncelle(banka, [{ soru: yazim(`k${i}`), dogruMu: false }], `2026-01-${gun}`)
    }
    expect(banka).toHaveLength(BANKA_SINIRI)

    banka = bankayiGuncelle(banka, [{ soru: yazim('yeni'), dogruMu: false }], '2026-12-31')
    expect(banka).toHaveLength(BANKA_SINIRI)
    expect(banka.some((k) => k.id === bankaKimligi(yazim('yeni')))).toBe(true)
    expect(banka.some((k) => k.id === bankaKimligi(yazim('k0')))).toBe(false)
  })
})

describe('dağılım ve süzme', () => {
  const banka = bankayiGuncelle(
    [],
    [
      { soru: yazim('a'), dogruMu: false },
      { soru: yazim('b'), dogruMu: false },
      { soru: islem, dogruMu: false },
    ],
    '2026-08-18',
  )

  /**
   * Dağılımın **tamamı** karşılaştırılmıyor: her yeni oyun eklendiğinde bu test
   * kırılıyordu ve kırılması bir şey öğretmiyordu. İlgilendiği sayılar tek tek,
   * gerisi toplamla doğrulanıyor.
   */
  it('oyun başına sayar', () => {
    const dagilim = bankaDagilimi(banka)
    expect(dagilim.yazim).toBe(2)
    expect(dagilim.islem).toBe(1)
    expect(dagilim.edebiyat).toBe(0)
    // Kaydı olmayan bütün oyunlar sıfır kalmalı.
    expect(Object.values(dagilim).reduce((t, n) => t + n, 0)).toBe(3)
  })

  it('dağılım bütün oyunları kapsıyor', () => {
    expect(Object.keys(bankaDagilimi([])).sort()).toEqual([...OYUN_KIMLIKLERI].sort())
  })

  it('tek oyuna süzer', () => {
    expect(bankaSuz(banka, 'islem')).toHaveLength(1)
    expect(bankaSuz(banka, 'tumu')).toHaveLength(3)
  })
})

describe('testiIsle', () => {
  const banka = bankayiGuncelle(
    [],
    [
      { soru: yazim('a'), dogruMu: false },
      { soru: islem, dogruMu: false },
      { soru: edebiyat, dogruMu: false },
    ],
    '2026-08-18',
  )

  it('doğru bilinenleri düşürür', () => {
    const sonra = testiIsle(banka, [bankaKimligi(islem), bankaKimligi(edebiyat)])
    expect(sonra).toHaveLength(1)
    expect(sonra[0].id).toBe(bankaKimligi(yazim('a')))
  })

  /** Testte yanlış bilmek yeni bir hata değil: kayıt olduğu gibi kalıyor. */
  it('yanlış bilinen kaydı değiştirmez', () => {
    const sonra = testiIsle(banka, [])
    expect(sonra).toEqual(banka)
  })
})

describe('ses kolu', () => {
  const soru = sestenBanka({ kelime: 'burnu', olusum: 'burun + u', olay: 'unluDusmesi' })

  it('bankaya çevirir', () => {
    expect(soru).toEqual({
      oyun: 'ses',
      kelime: 'burnu',
      olusum: 'burun + u',
      olay: 'unluDusmesi',
    })
  })

  /** Kimlik sözcükten üretiliyor: aynı sözcük ikinci kez karıştırılınca yeni
   *  kayıt açılmamalı, mevcut kaydın sayacı artmalı. */
  it('kimliği sözcükten üretir', () => {
    expect(bankaKimligi(soru)).toBe('ses:burnu')
  })

  it('listede sözcük ve olay adı görünür', () => {
    expect(bankaSorusuMetni(soru)).toBe('burnu')
    expect(bankaCevabiMetni(soru)).toBe('Ünlü düşmesi')
  })

  it('aynı sözcük iki kayıt açmaz', () => {
    const banka = bankayiGuncelle(
      [],
      [
        { soru, dogruMu: false },
        { soru, dogruMu: false },
      ],
      '2026-08-18',
    )
    expect(banka).toHaveLength(1)
    expect(banka[0].kacKez).toBe(2)
  })
})

describe('bölünebilme kolu', () => {
  const kalanSorusu = bolunmedenBanka({ tip: 'kalan', sayi: 4537, bolen: 8 })
  const bolunurSorusu = bolunmedenBanka({ tip: 'bolunur', sayi: 4536, bolen: 8 })

  it('bankaya çevirir', () => {
    expect(kalanSorusu).toEqual({ oyun: 'bolunme', sayi: 4537, bolen: 8, bolunmeTipi: 'kalan' })
  })

  /** Cevap kayıtta durmuyor, sayıdan hesaplanıyor: 4537 = 8·567 + 1. */
  it('cevabı sayıdan hesaplar', () => {
    expect(bankaCevabiMetni(kalanSorusu)).toBe('1')
    expect(bankaCevabiMetni(bolunurSorusu)).toBe('Evet')
    expect(bankaCevabiMetni(bolunmedenBanka({ tip: 'bolunur', sayi: 4537, bolen: 8 }))).toBe(
      'Hayır',
    )
  })

  it('listede soru okunur görünür', () => {
    expect(bankaSorusuMetni(kalanSorusu)).toBe('4537 ÷ 8 · kalan?')
    expect(bankaSorusuMetni(bolunurSorusu)).toBe('4536 · 8’e bölünür mü?')
  })

  /**
   * Aynı sayı hem "bölünür mü" hem "kalan kaç" olarak sorulabiliyor. Kimlik
   * yalnız sayıdan üretilseydi ikisi tek kayda düşer, birini bilmek diğerini de
   * bankadan düşürürdü.
   */
  it('aynı sayının iki soru tipi ayrı kayıt açar', () => {
    const ayni = bolunmedenBanka({ tip: 'kalan', sayi: 4536, bolen: 8 })
    expect(bankaKimligi(ayni)).not.toBe(bankaKimligi(bolunurSorusu))

    const banka = bankayiGuncelle(
      [],
      [
        { soru: ayni, dogruMu: false },
        { soru: bolunurSorusu, dogruMu: false },
      ],
      '2026-08-19',
    )
    expect(banka).toHaveLength(2)
  })

  it('aynı bölen farklı sayıda ayrı kayıt açar', () => {
    const banka = bankayiGuncelle(
      [],
      [
        { soru: kalanSorusu, dogruMu: false },
        { soru: bolunmedenBanka({ tip: 'kalan', sayi: 1234, bolen: 8 }), dogruMu: false },
      ],
      '2026-08-19',
    )
    expect(banka).toHaveLength(2)
  })
})

describe('eskiNoktalamayiTasi', () => {
  // Ayrılmadan önceki biçim: noktalama kaydı `yazim` kimliğinde, `isaretler` ile.
  const eski = {
    id: 'yazim:Ali ve Ayşe geldi.',
    soru: {
      oyun: 'yazim',
      dogru: 'Ali ve Ayşe geldi.',
      yanlis: 'Ali, ve Ayşe geldi.',
      kural: 'virgul',
      isaretler: { yanlis: 'virgul', dogru: 'nokta' },
    },
    kacKez: 2,
    eklenme: '2026-08-01',
    sonYanlis: '2026-08-10',
  } as unknown as BankaKaydi

  it('eski noktalama kaydını noktalama oyununa taşıyor, kimliği yeniliyor', () => {
    const [tasinan] = eskiNoktalamayiTasi([eski])
    expect(tasinan.soru.oyun).toBe('noktalama')
    expect(tasinan.id).toBe(bankaKimligi(tasinan.soru))
    expect(tasinan.kacKez).toBe(2)
  })

  it('taşınacak kayıt yoksa aynı diziyi döndürüyor, yazım kayıtlarına dokunmuyor', () => {
    const banka = bankayiGuncelle([], [{ soru: yazim('herkes'), dogruMu: false }], '2026-08-18')
    expect(eskiNoktalamayiTasi(banka)).toBe(banka)
  })

  it('aynı cümlenin yeni kaydıyla birleşiyor', () => {
    const [yeni] = eskiNoktalamayiTasi([eski])
    const sonuc = eskiNoktalamayiTasi([{ ...yeni, kacKez: 1, sonYanlis: '2026-09-01' }, eski])
    expect(sonuc).toHaveLength(1)
    expect(sonuc[0].kacKez).toBe(3)
    expect(sonuc[0].sonYanlis).toBe('2026-09-01')
  })
})


it('son sorusu silinen oyun filtresini tümüne döndürür', () => {
  expect(etkinBankaSuzgeci('islem', { islem: 1, yazim: 1 })).toBe('islem')
  expect(etkinBankaSuzgeci('islem', { islem: 0, yazim: 1 })).toBe('tumu')
  expect(etkinBankaSuzgeci('tumu', {})).toBe('tumu')
})


describe('bankadakiSorulariGuncelle', () => {
  const eskiSoru = biyolojidenBanka('siniflandirma', {
    ...BITKI_BESLENME_SORUSU,
    soru: ESKI_BITKI_BESLENME_METNI,
    aciklama: 'Bitkilerin hepsi klorofil taşır ve fotosentez yapar.',
  })
  const yeniSoru = biyolojidenBanka('siniflandirma', BITKI_BESLENME_SORUSU)
  const eski: BankaKaydi = {
    id: `siniflandirma:${ESKI_BITKI_BESLENME_METNI}`,
    soru: eskiSoru, kacKez: 3, eklenme: '2026-09-01', sonYanlis: '2026-09-10',
  }

  it('eski kayıt düzeltilirken kimlik, sayaç ve tarihler korunur', () => {
    const [yeni] = bankadakiSorulariGuncelle([eski])
    expect(yeni).toEqual({ ...eski, soru: yeniSoru })
    expect(eski.soru).toBe(eskiSoru)
    expect(bankaKimligi(yeni.soru)).toBe(eski.id)
    expect(bankaSorusuMetni(yeni.soru)).toBe(BITKI_BESLENME_SORUSU.soru)
    expect(bankaCevabiMetni(yeni.soru)).toBe('Bitkiler')
  })

  it('yeni yanlış aynı eski kimliğe eklenir, ikinci kayıt açılmaz', () => {
    const banka = bankadakiSorulariGuncelle([eski])
    const sonuc = bankayiGuncelle(banka, [{ soru: yeniSoru, dogruMu: false }], '2026-09-11')
    expect(sonuc).toEqual([{ ...eski, soru: yeniSoru, kacKez: 4, sonYanlis: '2026-09-11' }])
    expect(testiIsle(sonuc, [eski.id])).toEqual([])
  })

  it('güncel kayıtlar tekrar yazılmaz', () => {
    const banka = bankadakiSorulariGuncelle([eski])
    expect(bankadakiSorulariGuncelle(banka)).toBe(banka)
  })
})

describe('geçersiz anlatım sorularının temizlenmesi', () => {
  it('yalnız iki iptal edilen soruyu çıkarır, diğer kayıtları değiştirmez', () => {
    const eski: BankaSorusu[] = [
      { oyun: 'anlatim', cumle: 'Bu davranışı hepimizi çok üzdü.', duzeltme: 'Bu davranış hepimizi çok üzdü.', bozuklukTuru: 'ek' },
      { oyun: 'anlatim', cumle: 'Yaralılar, ilk tedavileri yapıldıktan sonra hastaneye kaldırıldı.', duzeltme: 'Yaralılar hastaneye kaldırıldı, ilk tedavileri orada yapıldı.', bozuklukTuru: 'mantik' },
    ]
    const gecerli: BankaSorusu = { oyun: 'anlatim', cumle: 'Ben ve kardeşim sinemaya gittiler.', duzeltme: 'Ben ve kardeşim sinemaya gittik.', bozuklukTuru: 'uyum' }
    const banka = bankayiGuncelle([], [...eski, gecerli, islem].map((soru) => ({ soru, dogruMu: false })), '2026-12-01')
    const kalan = banka.filter((k) => k.soru === gecerli || k.soru === islem)
    expect(kalan).toHaveLength(2)
    const sonuc = bankadakiSorulariGuncelle(banka)
    expect(sonuc).toEqual(kalan)
    expect(bankadakiSorulariGuncelle(sonuc)).toBe(sonuc)
    expect(banka).toHaveLength(4)
  })
})
