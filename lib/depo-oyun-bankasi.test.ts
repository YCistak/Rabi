import { describe, expect, it } from 'vitest'
import { ANAHTARLAR, yedegiDenetimliUygula, yedegiDogrula } from './depo'
import {
  acidanBanka, anlatimdanBanka, antlasmadanBanka, bankaCevabiMetni, bankaKimligi,
  bankaSorusuMetni, bankayiGuncelle, biyolojidenBanka, bolunmedenBanka,
  dilbilgisindenBanka, edebiyattanBanka, formuldenBanka, haritadanBanka,
  hucredenBanka, iklimdenBanka, islemdenBanka, izohipstenBanka, kavramdanBanka,
  kokludenBanka, noktalamadanBanka, ogedenBanka, periyodiktenBanka,
  sestenBanka, siraladanBanka, sozdenBanka, tepkimedenBanka, trigdenBanka,
  tuzaktanBanka, ucgendenBanka, yazimdanBanka, OYUN_KIMLIKLERI, type BankaSorusu,
} from './oyunlar/banka'
import { TUM_ACI_SORULARI } from './oyunlar/aci'
import { ANLATIM_HAVUZU } from './oyunlar/anlatim-havuzu'
import { ANTLASMA_HAVUZU } from './oyunlar/antlasma-havuzu'
import { DILBILGISI_HAVUZLARI } from './oyunlar/dilbilgisi-havuzu'
import { EDEBIYAT_HAVUZU } from './oyunlar/edebiyat-havuzu'
import { FORMUL_HAVUZU } from './oyunlar/formul-havuzu'
import { HUCRE_HAVUZU } from './oyunlar/hucre-havuzu'
import { IKLIM_HAVUZU } from './oyunlar/iklim-havuzu'
import { soruUret } from './oyunlar/izohips'
import { KAVRAM_HAVUZU } from './oyunlar/kavram-havuzu'
import { NOKTALAMA_HAVUZU } from './oyunlar/noktalama-havuzu'
import { OGE_HAVUZU } from './oyunlar/oge-havuzu'
import { ORTAK_HAVUZU } from './oyunlar/ortak-havuzu'
import { ELEMENTLER, sinifSorulurMu } from './oyunlar/periyodik-havuzu'
import { SES_HAVUZU } from './oyunlar/ses-havuzu'
import { SINIFLANDIRMA_HAVUZU } from './oyunlar/siniflandirma-havuzu'
import { soruKur } from './oyunlar/sirala'
import { SOZ_HAVUZU } from './oyunlar/soz-havuzu'
import { TEPKIME_HAVUZU } from './oyunlar/tepkime-havuzu'
import { trigSorusuUret } from './oyunlar/trigonometri'
import { TUZAK_HAVUZU } from './oyunlar/tuzak-havuzu'
import { ucgenTuruHazirla } from './oyunlar/ucgen'
import { YAZIM_HAVUZU } from './oyunlar/yazim-havuzu'
import type { OyunId } from './types'

const rastgele = () => 0.42
const ornekler: Record<OyunId, BankaSorusu> = {
  yazim: yazimdanBanka(YAZIM_HAVUZU[0]),
  noktalama: noktalamadanBanka(NOKTALAMA_HAVUZU[0]),
  'cumle-turleri': dilbilgisindenBanka('cumle-turleri', DILBILGISI_HAVUZLARI['cumle-turleri'][0]),
  fiiller: dilbilgisindenBanka('fiiller', DILBILGISI_HAVUZLARI.fiiller[0]),
  'isim-soylu': dilbilgisindenBanka('isim-soylu', DILBILGISI_HAVUZLARI['isim-soylu'][0]),
  ses: sestenBanka(SES_HAVUZU[0]),
  oge: ogedenBanka(OGE_HAVUZU[0]),
  soz: sozdenBanka(SOZ_HAVUZU[0]),
  islem: islemdenBanka({ tur: 'bolme', metin: '156 ÷ 12', sonuc: 13 }),
  bolunme: bolunmedenBanka({ tip: 'kalan', sayi: 32, bolen: 3 }),
  edebiyat: edebiyattanBanka(EDEBIYAT_HAVUZU[0]),
  harita: haritadanBanka({ tip: 'bul', il: { ad: 'Ankara' } }),
  iklim: iklimdenBanka(IKLIM_HAVUZU[0]),
  izohips: izohipstenBanka(soruUret('orta', rastgele)),
  aci: acidanBanka(TUM_ACI_SORULARI[0]),
  ucgen: ucgendenBanka(ucgenTuruHazirla(1, rastgele)[0]),
  antlasma: antlasmadanBanka(ANTLASMA_HAVUZU[0]),
  kavram: kavramdanBanka(KAVRAM_HAVUZU[0]),
  anlatim: anlatimdanBanka(ANLATIM_HAVUZU[0]),
  koklu: kokludenBanka({ sayi: 10 }),
  ortak: biyolojidenBanka('ortak', ORTAK_HAVUZU[0]),
  siniflandirma: biyolojidenBanka('siniflandirma', SINIFLANDIRMA_HAVUZU[0]),
  hucre: hucredenBanka(HUCRE_HAVUZU[0]),
  sirala: siraladanBanka(soruKur('orta', undefined, undefined, undefined, rastgele)!),
  tuzak: tuzaktanBanka({ kural: TUZAK_HAVUZU[0], dogruHali: false }),
  periyodik: periyodiktenBanka({ tip: 'sinif', element: ELEMENTLER.find(sinifSorulurMu)! }),
  formul: formuldenBanka(FORMUL_HAVUZU[0]),
  tepkime: tepkimedenBanka(TEPKIME_HAVUZU[0]),
  trigonometri: trigdenBanka(trigSorusuUret('orta', rastgele)),
  kelime: { oyun: 'kelime', kelime: { kimlik: 'book', anlam: 'kitap', secenekler: ['kitap', 'masa', 'kalem', 'kapı'] } },
}

function yedektenCoz(oyunBankasi: unknown[]) {
  const sonuc = yedegiDogrula(JSON.stringify({
    uygulama: 'rabi', surum: 1, tarih: '2026-12-25T12:00:00Z',
    ayarlar: {}, hedef: null, denemeler: [], sablonlar: [],
    gunlukKayitlar: [], devamsizlik: [], rozetler: [], oyunBankasi, bankaDusen: 7,
  }))
  if ('hata' in sonuc) throw new Error(sonuc.hata)
  return sonuc.yedek
}

describe('Oyun Bankası yedek dönüşü', () => {
  it.each(OYUN_KIMLIKLERI)('%s kaydını kimliği, sayacı, tarihi ve sorusuyla geri yükler', (oyun) => {
    const soru = ornekler[oyun]
    expect(soru.oyun).toBe(oyun)
    const cevaplar = [{ soru, dogruMu: false }]
    const banka = bankayiGuncelle(bankayiGuncelle([], cevaplar, '2026-12-23'), cevaplar, '2026-12-24')
    const yedek = yedektenCoz(banka)
    const depo = new Map<string, string>()
    yedegiDenetimliUygula(yedek, {
      getItem: (anahtar) => depo.get(anahtar) ?? null,
      setItem: (anahtar, deger) => { depo.set(anahtar, deger) },
      removeItem: (anahtar) => { depo.delete(anahtar) },
    })
    expect(JSON.parse(depo.get(ANAHTARLAR.oyunBankasi)!)).toEqual(banka)
    expect(JSON.parse(depo.get(ANAHTARLAR.bankaDusen)!)).toBe(7)
    const geri = yedek.oyunBankasi![0].soru
    expect(bankaKimligi(geri)).toBe(bankaKimligi(soru))
    expect(bankaSorusuMetni(geri)).toBe(bankaSorusuMetni(soru))
    expect(bankaCevabiMetni(geri)).toBe(bankaCevabiMetni(soru))
  })

  it('eksik ve geçersiz yeni kayıtları ayıklar, sağlam olanı korur', () => {
    const gecerli = bankayiGuncelle([], [{ soru: ornekler.islem, dogruMu: false }], '2026-12-24')
    const bozukSorular = [
      { oyun: 'iklim', bolge: 12 },
      { oyun: 'iklim', bolge: ' ' },
      { oyun: 'izohips', izohips: null },
      { oyun: 'izohips', izohips: { tohum: -1, zorluk: 'orta', sekil: 'tepe' } },
      { oyun: 'izohips', izohips: { tohum: 2.5, zorluk: 'orta', sekil: 'tepe' } },
      { oyun: 'izohips', izohips: { tohum: 1, zorluk: 'gecersiz', sekil: 'tepe' } },
      { oyun: 'izohips', izohips: { tohum: 1, zorluk: 'orta', sekil: 'constructor' } },
      { oyun: 'sirala', olaylar: [] },
      { oyun: 'sirala', olaylar: [null, null, null, null, null] },
      { oyun: 'sirala', olaylar: Array(5).fill({ olay: 'aynı', yil: 1900, donem: 'cumhuriyet', zorluk: 'orta' }) },
      { oyun: 'tuzak', kural: { dogru: 'x' } },
      { oyun: 'tuzak', kural: { ...TUZAK_HAVUZU[0], konu: 'constructor' } },
      { oyun: 'periyodik', sembol: 'Na', periyodikTipi: 'gecersiz' },
      { oyun: 'formul', formul: 'H2O', ad: null },
      { oyun: 'bilinmeyen' },
    ]
    const bozuk = bozukSorular.map((soru, i) => ({
      id: 'bozuk-' + i, soru, kacKez: 1, eklenme: '2026-12-23', sonYanlis: '2026-12-24',
    }))
    expect(yedektenCoz([...bozuk, ...gecerli]).oyunBankasi).toEqual(gecerli)
  })
})
