import { describe, expect, it } from 'vitest'
import {
  KULLANICI_BALONLARI,
  RABI_BALONLARI,
  SOHBET_ZEMINLERI,
  VARSAYILAN_SOHBET_GORUNUMU,
  sohbetGorunumunuCoz,
} from './sohbet-gorunumu'

describe('sohbetGorunumunuCoz', () => {
  it('boş ya da bozuk kayıt varsayılana düşer', () => {
    expect(sohbetGorunumunuCoz(null)).toEqual(VARSAYILAN_SOHBET_GORUNUMU)
    expect(sohbetGorunumunuCoz('bahce')).toEqual(VARSAYILAN_SOHBET_GORUNUMU)
    expect(sohbetGorunumunuCoz({ zemin: 'yok', rabiBalonu: 3 })).toEqual(VARSAYILAN_SOHBET_GORUNUMU)
  })

  it('geçerli alanları korur, yalnız bozuk alanı düzeltir', () => {
    expect(sohbetGorunumunuCoz({ zemin: 'defter', rabiBalonu: 'not', kullaniciBalonu: 'mor' })).toEqual({
      zemin: 'defter',
      rabiBalonu: 'not',
      kullaniciBalonu: VARSAYILAN_SOHBET_GORUNUMU.kullaniciBalonu,
    })
  })

  it('kaldırılan zeminler varsayılana düşer', () => {
    expect(sohbetGorunumunuCoz({ zemin: 'gece' }).zemin).toBe(VARSAYILAN_SOHBET_GORUNUMU.zemin)
    expect(sohbetGorunumunuCoz({ zemin: 'gun-batimi' }).zemin).toBe(VARSAYILAN_SOHBET_GORUNUMU.zemin)
  })

  it('her seçenek kendini korur', () => {
    for (const z of SOHBET_ZEMINLERI) expect(sohbetGorunumunuCoz({ zemin: z.id }).zemin).toBe(z.id)
    for (const r of RABI_BALONLARI) expect(sohbetGorunumunuCoz({ rabiBalonu: r.id }).rabiBalonu).toBe(r.id)
    for (const k of KULLANICI_BALONLARI)
      expect(sohbetGorunumunuCoz({ kullaniciBalonu: k.id }).kullaniciBalonu).toBe(k.id)
  })
})
