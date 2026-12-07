import { describe, expect, it } from 'vitest'
import { denemeOkumaAktariminiHazirla } from './deneme-okuma-aktarim'
import type { SablonGrubu } from './toplu-grup'

const GRUPLAR: SablonGrubu[] = [{ grup: 'fen', dersIdleri: ['fizik', 'kimya', 'biyoloji'], soruSayisi: 20 }]
const DERSLER = ['turkce', 'fizik', 'kimya', 'biyoloji']
const FEN_TOPLAMI = { fen: { dogru: '15', yanlis: '4' } }
const fizik = { dersId: 'fizik', dogru: 5, yanlis: 2 }
const kimya = { dersId: 'kimya', dogru: 4, yanlis: 1 }
const biyoloji = { dersId: 'biyoloji', dogru: 5, yanlis: 0 }
const turkce = { dersId: 'turkce', dogru: 24, yanlis: 6 }

describe('fotoğrafta okunan deneme sonuçlarının aktarımı', () => {
  it('tek Fen dersi okunursa elle yazılmış toplamı korur, bağımsız dersi aktarabilir', () => {
    const sonuc = denemeOkumaAktariminiHazirla([fizik, turkce], DERSLER, GRUPLAR, FEN_TOPLAMI, {})
    expect(sonuc.dersler).toEqual([turkce])
    expect(sonuc.korunacakGruplar).toEqual(['fen'])
    expect(sonuc.ayrilacakGruplar).toEqual([])
    expect(sonuc.mevcutDegisecek).toBe(false)
  })

  it('tekrar okunan aynı ders eksik grubun tamamı sayılmaz', () => {
    const sonuc = denemeOkumaAktariminiHazirla([fizik, kimya, fizik], DERSLER, GRUPLAR, FEN_TOPLAMI, {})
    expect(sonuc.dersler).toEqual([])
    expect(sonuc.korunacakGruplar).toEqual(['fen'])
  })

  it('tüm dersler okunursa toplu değerin yerine yazılması için onay gerekir', () => {
    const sonuc = denemeOkumaAktariminiHazirla([fizik, kimya, biyoloji], DERSLER, GRUPLAR, FEN_TOPLAMI, {})
    expect(sonuc.dersler).toEqual([fizik, kimya, biyoloji])
    expect(sonuc.ayrilacakGruplar).toEqual(['fen'])
    expect(sonuc.mevcutDegisecek).toBe(true)
    expect(FEN_TOPLAMI.fen).toEqual({ dogru: '15', yanlis: '4' })
  })

  it('elle girilmiş ders değeri değişecekse onay gerekir, aynıysa gerekmez', () => {
    expect(denemeOkumaAktariminiHazirla([turkce], DERSLER, GRUPLAR, {}, {
      turkce: { dogru: '25', yanlis: '6' },
    }).mevcutDegisecek).toBe(true)
    expect(denemeOkumaAktariminiHazirla([turkce], DERSLER, GRUPLAR, {}, {
      turkce: { dogru: '24', yanlis: '6' },
    }).mevcutDegisecek).toBe(false)
  })

  it('başka bir şablonun dersi aktarılmaz', () => {
    const sonuc = denemeOkumaAktariminiHazirla([turkce, fizik], ['turkce'], [], {}, {})
    expect(sonuc.dersler).toEqual([turkce])
  })
})
