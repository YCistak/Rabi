import { kelimeAkisCevapla, kelimeOturumu, kelimeSiradaki, kelimeTekrariOku, kelimeTekrariYaz } from './kelime-tekrari'
import { describe, expect, it } from 'vitest'
import { HARITA_SINIFLARI, KONU_DERSLERI, programBul, tumKonular } from '@/lib/konu'
import { gorevKimligi, OTURUM_UZUNLUGU, oturumHazirla } from './oturum'
import { HARITA_OYUNLARI, haritaDersOyunlari, haritaKonuOyunlari } from '.'
import { baslangicSirasi, sayiyiOku, secimiDegistir, siradaTasi, turCevabiMetni, turCozulduMu, type HaritaCevabi } from './tur'

const BOS: HaritaCevabi = { secilen: [], eslesmeler: {}, sayilar: [] }
const benzersizMi = <T>(liste: readonly T[]) => new Set(liste).size === liste.length

describe('Harita mini oyunları', () => {
  it('sadece seçilen yeni oyunları ders haritası kataloğunda açar', () => {
    expect(KONU_DERSLERI).toHaveLength(8)
    expect(benzersizMi(HARITA_OYUNLARI.map((o) => o.id))).toBe(true)
    expect(haritaDersOyunlari('turkce')).toHaveLength(2)
    expect(haritaDersOyunlari('matematik').map((o) => o.id)).toEqual(['koordinat-avi', 'bolen-elegi'])
    for (const ders of ['cografya', 'tarih', 'biyoloji'] as const) expect(haritaDersOyunlari(ders)).toEqual([])
    for (const ders of ['fizik', 'kimya'] as const) expect(haritaDersOyunlari(ders)).toHaveLength(5)
    expect(haritaDersOyunlari('ingilizce').map((o) => o.ad)).toEqual(['İngilizce Kelime Testi', 'Cümle Kurma', 'Gramer'])
  })

  it('koordinat değiştirilince eski seçimi bırakmaz ve çoklu görevleri etkilemez', () => {
    const oyun = haritaDersOyunlari('matematik').find((o) => o.id === 'koordinat-avi')
    expect(oyun?.turlar.every((tur) => tur.tur === 'harita' && tur.tekSecim && tur.dogru.length === 1)).toBe(true)
    expect(secimiDegistir(['a'], 'b', true)).toEqual(['b'])
    expect(secimiDegistir(['a'], 'b')).toEqual(['a', 'b'])
  })

  it('kartı sürüklenen konuma ekler ve aradaki kartların sırasını bozmadan kaydırır', () => {
    expect(siradaTasi(['a', 'b', 'c', 'd'], 'a', 'd')).toEqual(['b', 'c', 'd', 'a'])
    expect(siradaTasi(['a', 'b', 'c', 'd'], 'd', 'b')).toEqual(['a', 'd', 'b', 'c'])
    expect(siradaTasi(['a', 'b'], 'a', 'x')).toEqual(['a', 'b'])
  })

  it.each(HARITA_OYUNLARI.map((oyun) => [oyun.ad, oyun] as const))('%s: konu bağları ve her turun cevabı geçerli', async (_, oyun) => {
    const turlar = oyun.havuzYukle ? await oyun.havuzYukle() : oyun.turlar
    const konular = new Set(HARITA_SINIFLARI.flatMap((sinif) => {
      const program = programBul(oyun.ders, sinif)
      return program ? tumKonular(program).map((k) => k.id) : []
    }))
    expect(oyun.konular.length).toBeGreaterThan(0)
    expect(benzersizMi(oyun.konular)).toBe(true)
    for (const id of oyun.konular) {
      expect(konular.has(id), id).toBe(true)
      expect(haritaKonuOyunlari(oyun.ders, id)).toContain(oyun)
    }
    expect(turlar.length).toBeGreaterThanOrEqual(2 * OTURUM_UZUNLUGU)
    expect(benzersizMi(turlar.map(gorevKimligi))).toBe(true)
    // Aynı genel yönergeyi veren iki farklı masal veya diyalog aynı soru değildir.
    // Cevap metnini değiştirmek ya da kartların yerlerini değiştirmek de yeni soru sayılmaz.
    const icerikler = turlar.map((t) => JSON.stringify([
      t.soru, t.baglam,
      'parcalar' in t ? t.parcalar.map(({ ad }) => ad).sort() : undefined,
      'hedefler' in t ? t.hedefler.map(({ ad }) => ad).sort() : undefined,
    ]))
    expect(new Set(icerikler).size).toBeGreaterThanOrEqual(2 * OTURUM_UZUNLUGU)
    const ilk = oturumHazirla(turlar, [], () => 0.5).map(gorevKimligi)
    expect(oturumHazirla(turlar, ilk, () => 0.5).every((gorev) => !ilk.includes(gorevKimligi(gorev)))).toBe(true)
    for (const t of turlar) {
      expect(t.soru.trim()).not.toBe('')
      expect(t.aciklama.trim()).not.toBe('')
      expect(turCozulduMu(t, BOS)).toBe(false)
      expect(turCevabiMetni(t).trim()).not.toBe('')
      if (t.tur === 'sayi') {
        expect(t.alanlar.length).toBeGreaterThan(0)
        for (const a of t.alanlar) {
          expect(a.dogru >= a.min && a.dogru <= a.max).toBe(true)
          expect(a.adim ?? 1).toBeGreaterThan(0)
        }
        expect(turCozulduMu(t, { ...BOS, sayilar: t.alanlar.map((a) => a.dogru) })).toBe(true)
        continue
      }
      const parcalar = t.tur === 'harita' ? t.noktalar : t.parcalar
      const ids = parcalar.map((p) => p.id)
      expect(benzersizMi(ids)).toBe(true)
      if (t.tur === 'esle') {
        expect(benzersizMi(t.hedefler.map((p) => p.id))).toBe(true)
        expect(Object.keys(t.dogru).sort()).toEqual([...ids].sort())
        expect(Object.values(t.dogru).every((id) => t.hedefler.some((h) => h.id === id))).toBe(true)
        expect(turCozulduMu(t, { ...BOS, eslesmeler: t.dogru })).toBe(true)
      } else {
        expect(benzersizMi(t.dogru)).toBe(true)
        expect(t.dogru.length).toBeGreaterThan(0)
        if (t.tur !== 'sirala' && t.tekSecim) expect(t.dogru).toHaveLength(1)
        expect(t.dogru.every((id) => ids.includes(id))).toBe(true)
        expect(turCozulduMu(t, { ...BOS, secilen: t.dogru })).toBe(true)
        if (t.tur === 'sirala') {
          expect([...t.dogru].sort()).toEqual([...ids].sort())
          expect(turCozulduMu(t, { ...BOS, secilen: baslangicSirasi(t, 3) })).toBe(false)
        } else {
          expect(turCozulduMu(t, { ...BOS, secilen: [...t.dogru].reverse() })).toBe(true)
          expect(turCozulduMu(t, { ...BOS, secilen: [...t.dogru, t.dogru[0]] })).toBe(false)
        }
      }
      if (t.tur === 'harita') {
        for (const n of t.noktalar) expect(n.x >= 0 && n.x <= 100 && n.y >= 0 && n.y <= 60, n.id).toBe(true)
      }
      if (t.tur === 'sec' && t.satirlar) expect(t.satirlar.flat().sort()).toEqual([...ids].sort())
    }
  })

  it('kelime havuzu tam 10.000 farklı kelime içerir ve sık kelimelerden başlar', async () => {
    const oyun = haritaDersOyunlari('ingilizce')[0]
    const havuz = await oyun.havuzYukle!()
    expect(oyun.turlar).toEqual([])
    expect(havuz).toHaveLength(10_000)
    for (const tur of havuz) {
      if (tur.tur !== 'sec' || !tur.tersCeviri) throw new Error('İki yönlü çeviri eksik.')
      expect(tur.baglam).toBe(tur.tersCeviri.dogru[0])
      expect(tur.tersCeviri.baglam).toBe(tur.dogru[0])
      expect(benzersizMi(tur.parcalar.map((p) => p.ad))).toBe(true)
      expect(benzersizMi(tur.tersCeviri.parcalar.map((p) => p.ad))).toBe(true)
      expect(tur.tersCeviri.parcalar).toHaveLength(4)
      for (const secenek of tur.parcalar) {
        expect(tur.tersCeviri.parcalar).toContainEqual({ id: secenek.karsilik, ad: secenek.karsilik, karsilik: secenek.ad })
      }
      expect(turCozulduMu({ ...tur, ...tur.tersCeviri }, { ...BOS, secilen: tur.tersCeviri.dogru })).toBe(true)
      expect(tur.tersCeviri.parcalar.some((p) => p.id === tur.tersCeviri?.dogru[0])).toBe(true)
    }
    const just = havuz.find((tur) => tur.tur === 'sec' && tur.baglam === 'just')
    if (just?.tur !== 'sec') throw new Error('just sorusu bulunamadı.')
    expect(just.dogru).toEqual(['az önce'])
    expect(just.parcalar.map((parca) => parca.ad)).toContain('belki')
    expect(just.parcalar.map((parca) => parca.ad)).not.toContain('yalnızca')
    expect(new Set(havuz.map((t) => t.kimlik)).size).toBe(10_000)
    expect(havuz.every((t) => t.tur === 'sec' && t.parcalar.length === 4)).toBe(true)
    const ilkYuz = new Set(havuz.slice(0, 100))
    expect(kelimeOturumu(havuz, kelimeTekrariOku(null), () => 0.5).every((t) => ilkYuz.has(t))).toBe(true)
  })

  it.each(haritaDersOyunlari('ingilizce').filter((o) => !o.kelimeTekrari))(
    '$ad: 10. soruda ve tüm havuz bitince de sürer; kayıt aralıklı tekrarı korur',
    ({ turlar }) => {
      const rastgele = () => 0.5
      const veri = kelimeTekrariOku(null)
      const ilk = kelimeSiradaki(turlar, veri, rastgele)!
      kelimeAkisCevapla(veri, ilk.kimlik!, false)
      const gorulen = new Set([ilk.kimlik])
      let onceki = ilk.kimlik
      for (let i = 2; i <= turlar.length * 4; i++) {
        const sonraki = kelimeSiradaki(turlar, veri, rastgele)!
        expect(sonraki.kimlik).not.toBe(onceki)
        if (i <= 4) expect(sonraki.kimlik).not.toBe(ilk.kimlik)
        if (i === 5) expect(sonraki.kimlik).toBe(ilk.kimlik)
        gorulen.add(sonraki.kimlik)
        onceki = sonraki.kimlik
        kelimeAkisCevapla(veri, sonraki.kimlik!, true)
      }
      const geri = kelimeTekrariOku(kelimeTekrariYaz(veri))
      expect(gorulen.size).toBe(turlar.length)
      expect(geri).toEqual(veri)
      expect(kelimeSiradaki(turlar, geri, rastgele)).toBe(kelimeSiradaki(turlar, veri, rastgele))
    },
  )

  it('Türkçe ondalığı ve eksi işaretini anlar; boş veya geçersiz girişi sıfır saymaz', () => {
    expect(sayiyiOku('−1,25')).toBe(-1.25)
    expect(sayiyiOku(' 0 ')).toBe(0)
    for (const metin of ['', ' ', '-', '12abc', '1,2,3', 'Infinity', '0x14']) expect(sayiyiOku(metin)).toBeNull()
  })
})
