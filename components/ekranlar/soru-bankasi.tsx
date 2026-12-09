'use client'

import { useCallback, useEffect, useState } from 'react'
import type { BildirimKolu } from '@/components/hata-bildir'
import { BaslatPenceresi, type BaslatVerisi } from '@/components/soru-bankasi/baslat'
import { sinifKonulari, SoruBankasiGiris, type BankaSinifNo } from '@/components/soru-bankasi/giris'
import { IncelemeEkrani } from '@/components/soru-bankasi/incele'
import { konuYeri, KonuSayfasi, testZorlugu } from '@/components/soru-bankasi/konu'
import { ListeEkrani, type ListeSatiri, type ListeTuru } from '@/components/soru-bankasi/liste'
import { TestOturumu, type TestTanimi } from '@/components/soru-bankasi/soru-sayfasi'
import { ANAHTARLAR, useYerelDepo } from '@/lib/depo'
import { useGeriKatmani } from '@/lib/geri'
import { testCizimleriniSil } from '@/lib/soru-bankasi/cizim-depo'
import { bankaDersiCoz, dersAdi, konuDersi, type BankaDersi } from '@/lib/soru-bankasi/ders'
import { bankaKonusuBul, type BankaKonusu } from '@/lib/soru-bankasi/dizin'
import { karisikSec, karistir, soruSayisiSecenekleri, testDurumu, testSayisi, testSoruSayisi, yanlisSiralari } from '@/lib/soru-bankasi/ilerleme'
import { durumAl, TEST_BOYUTU } from '@/lib/soru-bankasi/mantik'
import { yarimTestBul } from '@/lib/soru-bankasi/oturum'
import { oturumAnahtari, oturumlariCoz, oturumSil, oturumYaz, type OturumKaydi, type OturumKayitlari } from '@/lib/soru-bankasi/oturum-kaydi'
import type { BankaSorusu, SoruBankasiKaydi, SoruBankasiTestleri, TestSorusu } from '@/lib/soru-bankasi/tip'
import { yildizlariCoz, yildizliMi, yildizSiralari, type SoruBankasiYildizlari } from '@/lib/soru-bankasi/yildiz'

type KayitYaz = (guncelle: (onceki: SoruBankasiKaydi) => SoruBankasiKaydi) => void
type TestlerYaz = (guncelle: (onceki: SoruBankasiTestleri) => SoruBankasiTestleri) => void

/**
 * Bu cihazdaki tercih (yedeğe girmez): sayacın gizliliği, eleme ipucu
 * görüldü mü, girişte seçili ders ve sınıf. `mod` ve `sikDuzeni` eski
 * sürümden kalma, artık okunmuyor (kayıtlı alan silinmez). `yarimSureler`
 * eski sürümün yarım alıştırma süresi: yalnız okunur.
 */
type Tercih = {
  mod?: string
  sureGizli: boolean
  elemeOgrenildi: boolean
  sikDuzeni?: unknown
  ders?: BankaDersi
  sinif?: BankaSinifNo
  yarimSureler?: Record<string, number>
}
const VARSAYILAN_TERCIH: Tercih = { sureGizli: false, elemeOgrenildi: false }

type Ekran =
  | { tur: 'giris' }
  | { tur: 'konu'; konu: BankaKonusu }
  | { tur: 'liste'; liste: ListeTuru; kapsam: BankaKonusu[]; alt: string }

type BaslatIstegi =
  | { tur: 'konu'; konu: BankaKonusu; test: number }
  | { tur: 'karisik'; ders: BankaDersi; sinif: BankaSinifNo }
  | { tur: 'liste'; liste: ListeTuru; satirlar: ListeSatiri[]; alt: string; ders: BankaDersi }

type AcikTest = {
  tanim: TestTanimi
  ad: string
  altBaslik: string
  ders: BankaDersi
  ogeler: TestSorusu[]
  tekrar: boolean
  devam: boolean
  oncekiSure: number
  kayitliOturum: OturumKaydi | null
  /** Sonuçtaki "Sıradaki test" için: karışık test yeniden açılır. */
  karisik?: { ders: BankaDersi; sinif: BankaSinifNo }
  /** Aynı test yeniden açılınca oturum sıfırdan kurulsun. */
  kimlik: number
}

type Inceleme = { baslik: string; alt: string; ders: BankaDersi; ogeler: TestSorusu[] }

/** Yüklenen konu soruları; ekranlar arasında kalır (dinamik içe aktarma zaten önbellekte). */
const SORU_ONBELLEGI = new Map<string, BankaSorusu[]>()

function useSoruOnbellegi() {
  const [, yenile] = useState(0)
  const yukle = useCallback(async (konular: readonly BankaKonusu[]) => {
    const eksik = konular.filter((k) => k.yukle && !SORU_ONBELLEGI.has(k.id))
    if (eksik.length === 0) return
    await Promise.all(
      eksik.map(async (k) => {
        const veri = await k.yukle!()
        SORU_ONBELLEGI.set(k.id, veri.default)
      }),
    )
    yenile((n) => n + 1)
  }, [])
  return { yukle, al: (id: string) => SORU_ONBELLEGI.get(id) }
}

const sinifCoz = (ham: unknown, yedek: number): BankaSinifNo =>
  ham === 9 || ham === 10 || ham === 11 ? ham : yedek === 10 || yedek === 11 ? yedek : 9

/**
 * Soru Bankası araç ekranı: giriş, konu ve liste ekranları bir yığında
 * (geri bir öncekine döner); başlatma sayfası, açık test ve liste
 * incelemesi bunların üstünde açılır.
 */
export function SoruBankasiEkrani({
  kayit,
  setKayit,
  testler,
  setTestler,
  sinif,
  hataBildirimi,
}: {
  kayit: SoruBankasiKaydi
  setKayit: KayitYaz
  testler: SoruBankasiTestleri
  setTestler: TestlerYaz
  sinif: number
  hataBildirimi: BildirimKolu
}) {
  const [tercihHam, setTercih] = useYerelDepo<Tercih>(ANAHTARLAR.soruBankasiTercihi, VARSAYILAN_TERCIH)
  const tercih: Tercih = { ...VARSAYILAN_TERCIH, ...tercihHam }
  const tercihYaz = (degisim: Partial<Tercih>) => setTercih((eski) => ({ ...VARSAYILAN_TERCIH, ...eski, ...degisim }))
  const ders = bankaDersiCoz(tercih.ders)
  const seciliSinif = sinifCoz(tercih.sinif, sinif)

  const [oturumlarHam, setOturumlar] = useYerelDepo<OturumKayitlari>(ANAHTARLAR.soruBankasiOturumlari, {})
  const oturumlar = oturumlariCoz(oturumlarHam)
  const [yildizlarHam, setYildizlarHam] = useYerelDepo<SoruBankasiYildizlari>(ANAHTARLAR.soruBankasiYildizlari, {})
  const yildizlar = yildizlariCoz(yildizlarHam)
  const setYildizlar = useCallback(
    (guncelle: (onceki: SoruBankasiYildizlari) => SoruBankasiYildizlari) => setYildizlarHam((eski) => guncelle(yildizlariCoz(eski))),
    [setYildizlarHam],
  )

  const onbellek = useSoruOnbellegi()
  const { yukle } = onbellek
  const [yigin, setYigin] = useState<Ekran[]>([{ tur: 'giris' }])
  const ekran = yigin[yigin.length - 1]
  const [baslat, setBaslat] = useState<BaslatIstegi | null>(null)
  const [acikTest, setAcikTest] = useState<AcikTest | null>(null)
  const [inceleme, setInceleme] = useState<Inceleme | null>(null)

  const geriDon = useCallback(() => setYigin((y) => (y.length > 1 ? y.slice(0, -1) : y)), [])
  useGeriKatmani(yigin.length > 1 && !acikTest && !inceleme && !baslat, geriDon)

  // Konu ekranı sorularını (zorluk, test sayısı) yükler.
  const konuEkrani = ekran.tur === 'konu' ? ekran.konu : null
  useEffect(() => {
    if (konuEkrani) void yukle([konuEkrani])
  }, [konuEkrani, yukle])

  const yanlisSatirlari = (kapsam: readonly BankaKonusu[]): ListeSatiri[] =>
    kapsam.map((konu) => ({ konu, siralar: yanlisSiralari(kayit, konu.id, konu.sayi) })).filter((s) => s.siralar.length > 0)
  const yildizSatirlari = (kapsam: readonly BankaKonusu[]): ListeSatiri[] =>
    kapsam
      .map((konu) => ({ konu, siralar: yildizSiralari(yildizlar, konu.id).filter((s) => s < konu.sayi) }))
      .filter((s) => s.siralar.length > 0)
  const listeSatirlariAl = (tur: ListeTuru, kapsam: readonly BankaKonusu[]) =>
    tur === 'yanlis' ? yanlisSatirlari(kapsam) : yildizSatirlari(kapsam)

  const ogeleriKur = (satirlar: readonly ListeSatiri[]): TestSorusu[] =>
    satirlar.flatMap((s) => {
      const sorular = onbellek.al(s.konu.id) ?? []
      return s.siralar.flatMap((sira) => (sorular[sira] ? [{ konu: s.konu.id, sira, soru: sorular[sira] }] : []))
    })

  const konuTestOgeleri = (konu: BankaKonusu, test: number): TestSorusu[] => {
    const sorular = onbellek.al(konu.id) ?? []
    return sorular
      .slice(test * TEST_BOYUTU, (test + 1) * TEST_BOYUTU)
      .map((soru, i) => ({ konu: konu.id, sira: test * TEST_BOYUTU + i, soru }))
  }
  const konuAltBasligi = (konu: BankaKonusu) => {
    const yer = konuYeri(konu.id)
    return `${konu.ad}${yer ? ` · ${yer.sinif}. sınıf` : ''}`
  }
  const yarimSureAnahtari = (konuId: string, test: number) => `${konuId}:${test}`

  const konuTestiAc = (konu: BankaKonusu, test: number, devam?: OturumKaydi | 'eski') => {
    setAcikTest({
      tanim: { tur: 'konu', konu, test },
      ad: `Test ${test + 1}`,
      altBaslik: konuAltBasligi(konu),
      ders: konuDersi(konu.id),
      ogeler: konuTestOgeleri(konu, test),
      tekrar: false,
      devam: devam === 'eski',
      oncekiSure: devam === 'eski' ? (tercih.yarimSureler?.[yarimSureAnahtari(konu.id, test)] ?? 0) : 0,
      kayitliOturum: devam && devam !== 'eski' ? devam : null,
      kimlik: Date.now(),
    })
  }
  const konuOturumunuSil = (konu: BankaKonusu, test: number) => {
    const anahtar = oturumAnahtari(konu.id, test)
    setOturumlar((eski) => oturumSil(oturumlariCoz(eski), anahtar))
    void testCizimleriniSil(anahtar).catch(() => {})
  }

  /** Konunun ekranını yığına koyar (girişin üstüne) ve başlatma sayfasını açar. */
  const konudanBaslat = async (konu: BankaKonusu, test: number) => {
    await yukle([konu])
    setYigin([{ tur: 'giris' }, { tur: 'konu', konu }])
    setBaslat({ tur: 'konu', konu, test })
  }

  /** Sonuçtaki "Sıradaki test": konunun sonraki testi, yoksa aynı sınıfta bitmemiş testi olan sonraki konu. */
  const sonrakiKonuTesti = (konu: BankaKonusu, test: number): { konu: BankaKonusu; test: number } | null => {
    if (test + 1 < testSayisi(konu.sayi)) return { konu, test: test + 1 }
    const yer = konuYeri(konu.id)
    if (!yer) return null
    const konular = sinifKonulari(konuDersi(konu.id), yer.sinif).filter((k) => k.yukle && k.sayi > 0)
    const sira = konular.findIndex((k) => k.id === konu.id)
    for (const k of konular.slice(sira + 1)) {
      for (let t = 0; t < testSayisi(k.sayi); t++) {
        if (!testDurumu(testler, oturumlar, k.id, t, testSoruSayisi(k.sayi, t)).sonuc) return { konu: k, test: t }
      }
    }
    return null
  }

  // ── Açık test ───────────────────────────────────────────────────────────
  if (acikTest) {
    const t = acikTest
    const sonraki = t.tanim.tur === 'konu' && !t.tekrar ? sonrakiKonuTesti(t.tanim.konu, t.tanim.test) : null
    const karisik = t.karisik
    const onSonraki = sonraki
      ? () => {
          setAcikTest(null)
          void konudanBaslat(sonraki.konu, sonraki.test)
        }
      : karisik
        ? () => {
            setAcikTest(null)
            setBaslat({ tur: 'karisik', ...karisik })
          }
        : null
    const oturumAnahtar = t.tanim.tur === 'konu' ? oturumAnahtari(t.tanim.konu.id, t.tanim.test) : null
    return (
      <TestOturumu
        key={t.kimlik}
        tanim={t.tanim}
        ad={t.ad}
        altBaslik={t.altBaslik}
        ders={t.ders}
        ogeler={t.ogeler}
        tekrar={t.tekrar}
        devam={t.devam}
        oncekiSure={t.oncekiSure}
        kayitliOturum={t.kayitliOturum}
        sureGoster={!tercih.sureGizli}
        kayit={kayit}
        setKayit={setKayit}
        setTestler={setTestler}
        yildizlar={yildizlar}
        setYildizlar={setYildizlar}
        hataBildirimi={hataBildirimi}
        elemeIpucu={!tercih.elemeOgrenildi}
        onElemeOgrenildi={() => tercihYaz({ elemeOgrenildi: true })}
        onSureGoster={(goster) => tercihYaz({ sureGizli: !goster })}
        onOturumYaz={(oturum) => {
          if (oturumAnahtar) setOturumlar((eski) => oturumYaz(oturumlariCoz(eski), oturumAnahtar, oturum))
        }}
        onOturumSil={() => {
          if (oturumAnahtar) setOturumlar((eski) => oturumSil(oturumlariCoz(eski), oturumAnahtar))
        }}
        onYarimSureSil={() => {
          if (t.tanim.tur !== 'konu' || !tercih.yarimSureler) return
          const anahtar = yarimSureAnahtari(t.tanim.konu.id, t.tanim.test)
          if (!(anahtar in tercih.yarimSureler)) return
          setTercih((eski) => {
            const yarimSureler = { ...eski.yarimSureler }
            delete yarimSureler[anahtar]
            return { ...VARSAYILAN_TERCIH, ...eski, yarimSureler }
          })
        }}
        onCik={() => setAcikTest(null)}
        onAnaSayfa={() => {
          setAcikTest(null)
          setYigin([{ tur: 'giris' }])
        }}
        onSonraki={onSonraki}
        onTekrar={(ogeler) => {
          if (ogeler.length === 0) return
          setAcikTest({
            ...t,
            tanim: { tur: 'serbest' },
            ad: 'Tekrar',
            ogeler,
            tekrar: true,
            devam: false,
            oncekiSure: 0,
            kayitliOturum: null,
            karisik: undefined,
            kimlik: Date.now(),
          })
        }}
        onBastan={() => {
          if (t.tanim.tur !== 'konu') return
          konuOturumunuSil(t.tanim.konu, t.tanim.test)
          konuTestiAc(t.tanim.konu, t.tanim.test)
        }}
      />
    )
  }

  // ── Başlatma sayfası verisi ─────────────────────────────────────────────
  let baslatVerisi: BaslatVerisi | null = null
  let baslatOturumu: OturumKaydi | undefined
  let baslatEskiYarim = false
  if (baslat?.tur === 'konu') {
    const { konu, test } = baslat
    const sorular = onbellek.al(konu.id)
    if (sorular) {
      const adet = testSoruSayisi(sorular.length, test)
      const durum = testDurumu(testler, oturumlar, konu.id, test, adet)
      baslatOturumu = durum.oturum
      baslatEskiYarim = !durum.oturum && !durum.sonuc && yarimTestBul(kayit, testler, konu.id, sorular.length)?.test === test
      baslatVerisi = {
        ders: konuDersi(konu.id),
        sinif: konuYeri(konu.id)?.sinif,
        baslik: konu.ad,
        kapakAlt: `Test ${test + 1}`,
        bilgi: { adet, zorluk: testZorlugu(sorular, test) },
        bitti: !!durum.sonuc,
        yarim: !!durum.oturum || baslatEskiYarim,
      }
    }
  } else if (baslat?.tur === 'karisik') {
    const konular = sinifKonulari(baslat.ders, baslat.sinif).filter((k) => k.yukle && k.sayi > 0)
    const secenekler = soruSayisiSecenekleri(konular.reduce((a, k) => a + k.sayi, 0))
    baslatVerisi = {
      ders: baslat.ders,
      sinif: baslat.sinif,
      baslik: 'Karışık test',
      kapakAlt: 'Tüm konular',
      sayiSecenekleri: secenekler,
      varsayilanAdet: secenekler.includes(10) ? 10 : secenekler[secenekler.length - 1],
      not: 'Önce hiç çözmediğin sorular gelir.',
    }
  } else if (baslat?.tur === 'liste') {
    const toplam = baslat.satirlar.reduce((a, s) => a + s.siralar.length, 0)
    baslatVerisi = {
      ders: baslat.ders,
      baslik: baslat.liste === 'yanlis' ? 'Yanlışlarım' : 'Yıldızlılar',
      kapakAlt: baslat.alt,
      kaydiriciEnCok: toplam,
      varsayilanAdet: Math.min(10, toplam),
    }
  }

  const baslatildi = async (istek: BaslatIstegi, adet: number, sureGoster: boolean) => {
    tercihYaz({ sureGizli: !sureGoster })
    if (istek.tur === 'konu') {
      if (baslatOturumu || baslatEskiYarim) konuOturumunuSil(istek.konu, istek.test)
      konuTestiAc(istek.konu, istek.test)
    } else if (istek.tur === 'karisik') {
      const konular = sinifKonulari(istek.ders, istek.sinif).filter((k) => k.yukle && k.sayi > 0)
      await yukle(konular)
      const havuz = ogeleriKur(konular.map((konu) => ({ konu, siralar: Array.from({ length: konu.sayi }, (_, i) => i) })))
      const ogeler = karisikSec(havuz, adet, (o) => durumAl(kayit, o.konu, o.sira) === '-')
      if (ogeler.length === 0) return
      setAcikTest({
        tanim: { tur: 'serbest' },
        ad: 'Karışık test',
        altBaslik: `${dersAdi(istek.ders)} · ${istek.sinif}. sınıf`,
        ders: istek.ders,
        ogeler,
        tekrar: false,
        devam: false,
        oncekiSure: 0,
        kayitliOturum: null,
        karisik: { ders: istek.ders, sinif: istek.sinif },
        kimlik: Date.now(),
      })
    } else {
      await yukle(istek.satirlar.map((s) => s.konu))
      const ogeler = karistir(ogeleriKur(istek.satirlar)).slice(0, adet)
      if (ogeler.length === 0) return
      setAcikTest({
        tanim: { tur: 'serbest' },
        ad: istek.liste === 'yanlis' ? 'Yanlışlarım' : 'Yıldızlılar',
        altBaslik: istek.alt,
        ders: istek.ders,
        ogeler,
        // Listeden çözerken doğru cevap eski yanlışı düzeltsin (Yanlışlarım'dan çıksın).
        tekrar: true,
        devam: false,
        oncekiSure: 0,
        kayitliOturum: null,
        kimlik: Date.now(),
      })
    }
  }
  const baslatPenceresi = baslatVerisi && baslat && (
    <BaslatPenceresi
      key={baslat.tur === 'konu' ? `${baslat.konu.id}#${baslat.test}` : baslat.tur}
      veri={baslatVerisi}
      sureGoster={!tercih.sureGizli}
      onBasla={(adet, sureGoster) => void baslatildi(baslat, adet, sureGoster)}
      onDevam={
        baslat.tur === 'konu'
          ? (sureGoster) => {
              tercihYaz({ sureGizli: !sureGoster })
              konuTestiAc(baslat.konu, baslat.test, baslatOturumu ?? 'eski')
            }
          : undefined
      }
      onKapat={() => setBaslat(null)}
    />
  )

  const listeyiAc = (liste: ListeTuru, kapsam: BankaKonusu[], alt: string) =>
    setYigin((y) => [...y, { tur: 'liste', liste, kapsam, alt }])
  const girisKonulari = sinifKonulari(ders, seciliSinif)

  let govde: React.ReactNode
  if (ekran.tur === 'konu') {
    const konu = ekran.konu
    const sorular = onbellek.al(konu.id)
    govde = sorular ? (
      <KonuSayfasi
        konu={konu}
        sorular={sorular}
        kayit={kayit}
        testler={testler}
        oturumlar={oturumlar}
        yanlisVar={yanlisSatirlari([konu]).length > 0}
        yildizVar={yildizSatirlari([konu]).length > 0}
        onTest={(test) => setBaslat({ tur: 'konu', konu, test })}
        onListe={(tur) => listeyiAc(tur, [konu], konu.ad)}
      />
    ) : (
      <main className="sayfa-girisi mx-auto max-w-md px-4 py-8 text-muted-foreground">Sorular hazırlanıyor…</main>
    )
  } else if (ekran.tur === 'liste') {
    const { liste, kapsam, alt } = ekran
    const listeDersi = kapsam[0] ? konuDersi(kapsam[0].id) : ders
    const satirlar = listeSatirlariAl(liste, kapsam)
    const baslik = liste === 'yanlis' ? 'Yanlışlarım' : 'Yıldızlılar'
    govde = (
      <ListeEkrani
        tur={liste}
        ders={listeDersi}
        alt={alt}
        satirlar={satirlar}
        onSatir={async (satir) => {
          await yukle([satir.konu])
          setInceleme({ baslik, alt: satir.konu.ad, ders: listeDersi, ogeler: ogeleriKur([satir]) })
        }}
        onTest={() => setBaslat({ tur: 'liste', liste, satirlar, alt, ders: listeDersi })}
      />
    )
  } else {
    govde = (
      <SoruBankasiGiris
        ders={ders}
        sinif={seciliSinif}
        kayit={kayit}
        oturumlar={oturumlar}
        yanlisVar={yanlisSatirlari(girisKonulari).length > 0}
        yildizVar={yildizSatirlari(girisKonulari).length > 0}
        onSecim={(yeniDers, yeniSinif) => tercihYaz({ ders: yeniDers, sinif: yeniSinif })}
        onKonu={(konu) => setYigin((y) => [...y, { tur: 'konu', konu }])}
        onKaldiginYer={(konu, test) => void konudanBaslat(konu, test)}
        onKarisik={() => setBaslat({ tur: 'karisik', ders, sinif: seciliSinif })}
        onListe={(tur) => listeyiAc(tur, girisKonulari, `${dersAdi(ders)} · ${seciliSinif}. sınıf`)}
      />
    )
  }

  return (
    <>
      {govde}
      {baslatPenceresi}
      {inceleme && (
        <IncelemeEkrani
          baslik={inceleme.baslik}
          alt={inceleme.alt}
          ders={inceleme.ders}
          ogeler={inceleme.ogeler}
          yildizli={(i) => !!inceleme.ogeler[i] && yildizliMi(yildizlar, inceleme.ogeler[i].konu, inceleme.ogeler[i].sira)}
          suzgecli={false}
          altEtiketi={(i) => bankaKonusuBul(inceleme.ogeler[i]?.konu ?? '')?.ad ?? ''}
          onGeri={() => setInceleme(null)}
        />
      )}
    </>
  )
}
