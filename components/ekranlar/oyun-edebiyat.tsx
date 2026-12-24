'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Capacitor } from '@capacitor/core'
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics'
import { BookOpen, Check } from 'lucide-react'
import type { OyunIstatistigi } from '@/lib/types'
import type { EdebiyatEsi } from '@/lib/oyunlar/edebiyat-havuzu'
import { DONEM_ADI, EDEBIYAT_HAVUZU } from '@/lib/oyunlar/edebiyat-havuzu'
import { EL_BOYUTU, elHazirla, eslesiyorMu, type EdebiyatEli } from '@/lib/oyunlar/edebiyat'
import {
  guncelSeri,
  karistir,
  rekorKirildiMi,
  turOzeti,
  type Cevap,
  type TurOzeti,
} from '@/lib/oyunlar/tur'
import {
  edebiyattanBanka,
  type BankaCevabi,
  type BankaKaydi,
} from '@/lib/oyunlar/banka'
import {
  elerMi,
  soruSuresi,
  zorluktaSuz,
} from '@/lib/oyunlar/ritim'
import { modKayitliMi, oyunaOzelTurSuresi, type OyunModu } from '@/lib/oyunlar/mod'
import { useTurSayaci } from '@/lib/oyunlar/tur-sayaci'
import { useEtkinMod, useUyarlananZorluk } from '@/components/tur-ayari-baglami'
import type { BildirimKolu } from '@/components/hata-bildir'
import { oyunBul } from '@/lib/oyunlar/tanim'
import { oyunSesiCal } from '@/lib/oyunlar/oyun-sesi'
import { useGeriKatmani } from '@/lib/geri'
import {
  EN_COK_YANLIS,
  KalanHapi,
  OyunKabugu,
  TurSonu,
  YanlisKarti,
  rekorCumlesi,
  type Eleme,
} from '@/components/oyun-kabuk'
import {
  EslestirmeDugmesi,
  eslestirmeDurumu,
  type EslestirmeRengi,
} from '@/components/oyun-eslestirme'
import { OyunTanitim } from '@/components/oyun-tanitim'

/**
 * Bir cevaptan sonra ekranın beklediği süre (ms).
 *
 * Yanlışta kırmızı çift bu kadar duruyor. Altıncı doğru eşleşmede de aynı süre
 * bekleniyor: el bitince yenisi **anında** dağıtılıyordu ve oyuncu son
 * eşleştirdiği çiftin yeşile döndüğünü göremeden ekran tamamen değişiyordu.
 * Doğru ile yanlış arasında ritim farkı kalmasın diye tek sabit.
 */
const CEVAP_BEKLEMESI = 800

/** Seçili kutunun rengi — Türkçe'nin (konu haritasındaki) rengi. */
const RENK: EslestirmeRengi = {
  kenar: 'border-konu-turkce-koyu',
  zemin: 'bg-konu-turkce',
  yazi: 'text-konu-turkce-koyu',
}

type Asama = 'tanitim' | 'oynaniyor' | 'bitti'

type Secim = { eser: string | null; yazar: string | null }

const BOS_SECIM: Secim = { eser: null, yazar: null }

/**
 * Banka kayıtlarını havuzdaki eşlere bağlar.
 *
 * Kayıt yalnızca eser ve yazar tutuyor; ele dönem de gerekiyor (ekranın
 * başlığında yazıyor, tek dönemli el kuralını da o belirliyor). Havuzdan
 * kalkmış bir eser sessizce eleniyor — sorusu olmayan bir kaydı ele koymak
 * cevabı olmayan bir soru demek.
 */
function bankaEsleri(
  kayitlar: readonly BankaKaydi[],
  havuz: readonly EdebiyatEsi[] = EDEBIYAT_HAVUZU,
): EdebiyatEsi[] {
  const esler: EdebiyatEsi[] = []
  for (const kayit of kayitlar) {
    if (kayit.soru.oyun !== 'edebiyat') continue
    const aranan = kayit.soru.eser
    const es = havuz.find((h) => h.eser === aranan)
    if (es) esler.push(es)
  }
  return esler
}

/**
 * Banka turunun eli.
 *
 * `elHazirla` kullanılamıyor: o, havuzdan rastgele bir el kuruyor: banka
 * sorularını **öne alması** gerekiyor. Kuralları aynen taşınıyor — bir elde
 * aynı yazardan iki eser olamaz (yazarın tuşu iki esere birden uyar ve doğru
 * cevap yanlış sayılırdı), aynı eser tur içinde iki kez sorulmaz.
 *
 * El altı eser istiyor; banka altıyı doldurmuyorsa geri kalanı havuz
 * tamamlıyor. Banka tarafından tek eser bile kalmadıysa `null` dönüyor ve tur
 * erken bitiyor: banka turu bankadaki soruları bitirince amacına ulaşmış olur.
 */
function bankaEliHazirla(
  esler: readonly EdebiyatEsi[],
  kullanilan: ReadonlySet<string>,
  havuz: readonly EdebiyatEsi[] = EDEBIYAT_HAVUZU,
  rastgele: () => number = Math.random,
): EdebiyatEli | null {
  const secilen: EdebiyatEsi[] = []
  const yazarlar = new Set<string>()
  const eserler = new Set<string>()

  const topla = (kaynak: readonly EdebiyatEsi[]) => {
    for (const es of karistir(kaynak, rastgele)) {
      if (secilen.length >= EL_BOYUTU) return
      if (kullanilan.has(es.eser) || eserler.has(es.eser) || yazarlar.has(es.yazar)) continue
      secilen.push(es)
      eserler.add(es.eser)
      yazarlar.add(es.yazar)
    }
  }

  topla(esler)
  if (secilen.length === 0) return null

  topla(havuz)
  if (secilen.length < EL_BOYUTU) return null

  // El tek dönemden çıktıysa dönem yazılıyor; banka karışık olduğu için bu
  // çoğunlukla olmuyor ve ekran "Karışık dönem" diyor.
  const ilk = secilen[0].donem
  const donem = secilen.every((es) => es.donem === ilk) ? ilk : null

  return {
    donem,
    esler: secilen,
    // İki sütun ayrı karıştırılıyor: aynı sırada dursalardı eşleştirme
    // okumadan, konuma bakarak yapılırdı.
    eserler: karistir(secilen.map((e) => e.eser), rastgele),
    yazarlar: karistir(secilen.map((e) => e.yazar), rastgele),
  }
}

/**
 * Edebiyat Eşleştirme — mini oyun.
 *
 * Altı eser ve altı yazar; birine sonra ötekine dokunarak eşleştiriliyor.
 * Eşleşen kutular ekrandan **kaldırılmıyor**, yeşile dönüp yerinde kalıyor:
 * silinselerdi ızgara her eşleşmede yeniden dizilir, oyuncunun parmağı
 * gitmek istediği kutuyu kaybederdi.
 */
export function EdebiyatOyunuEkrani({
  istatistik,
  sesAcik,
  bankaSorulari,
  onTurBitti,
  onCik,
  bildir,
  gorulenler = [],
}: {
  istatistik: OyunIstatistigi
  /** Ses efektleri açık mı (Ayarlar → Mini oyun sesleri). */
  sesAcik: boolean
  /** Boş değilse eller önce bu sorulardan kurulur (Oyun Bankası turu). */
  bankaSorulari: BankaKaydi[]
  onTurBitti: (
    ozet: TurOzeti<EdebiyatEsi>,
    bankaCevaplari: BankaCevabi[],
    /** Turun gerçek uzunluğu — modlar arasında değişiyor. */
    gecenSaniye: number,
    /** Tur bitmeden çıkıldı mı — yarım tur rekora ve istatistiğe yazılmıyor. */
    yarim: boolean,
  ) => void
  onCik: () => void
  bildir: BildirimKolu
  gorulenler?: readonly string[]
}) {
  const oyun = oyunBul('edebiyat')

  const [asama, setAsama] = useState<Asama>('tanitim')
  const [yardimAcik, setYardimAcik] = useState(false)

  const [el, setEl] = useState<EdebiyatEli | null>(null)
  const [secim, setSecim] = useState<Secim>(BOS_SECIM)
  const [eslesenler, setEslesenler] = useState<EdebiyatEsi[]>([])
  const [yanlisCift, setYanlisCift] = useState<Secim | null>(null)
  /** El tamamlandı, yenisi dağıtılmayı bekliyor — bu sırada dokunuşlar yok sayılır. */
  const [elBekliyor, setElBekliyor] = useState(false)
  const [cevaplar, setCevaplar] = useState<Cevap<EdebiyatEsi>[]>([])
  /** Yanlışlarla aynı sıradaki seçimler — tur sonunda "sen X dedin" için. */
  const [yanlisGirdileri, setYanlisGirdileri] = useState<string[]>([])

  /** Yanlış eşleştirmeyle elendi mi. */
  const [elendi, setElendi] = useState<Eleme>(false)
  /** Kaçıncı el — sayaç her elde sıfırlansın diye. */
  const [elSayisi, setElSayisi] = useState(0)

  /*
    Zorluk seçilmiyor, turun içinde kayıyor (`lib/oyunlar/uyum.ts`).

    Tur ortadan başlıyor; ardışık doğrular seviyeyi yükseltiyor, ardışık
    yanlışlar düşürüyor ve bunun hiçbiri ekranda yazmıyor.
  */
  const { zorlukRef, kaydet: zorlukKaydet, sifirla: zorluguSifirla } = useUyarlananZorluk()
  /** Yardım açıkken sayaç duruyor. */
  const [duraklatilan, setDuraklatilan] = useState(false)
  /**
   * Kaçıncı tur.
   *
   * Tur saatli modlarda sayacı sıfırlayan tek şey bu: soru sırası bir turun
   * ortasında da sıfır olabiliyor (`tur-sayaci.ts`).
   */
  const [turNo, setTurNo] = useState(0)

  const [sonuc, setSonuc] = useState<{ ozet: TurOzeti<EdebiyatEsi>; yeniRekor: boolean } | null>(
    null,
  )

  const bankaHavuzu = useMemo(() => bankaEsleri(bankaSorulari), [bankaSorulari])
  const bankaTuru = bankaHavuzu.length > 0
  // Seçilen mod (tanıtımın ayar adımı); banka turu seçimi dinlemiyor.
  const gecerliMod = useEtkinMod(bankaTuru)

  const turBasiRekor = useRef(istatistik.enIyiDogru)
  /**
   * Turun başladığı an.
   *
   * Tur sabit uzunlukta değil — modun kuralına göre bitiyor. Eski hesap "tur
   * süresi eksi yanlış cezası" formülüyle türetiliyordu, o formülün karşılığı
   * kalmadı; süre gerçekten ölçülüyor.
   */
  const turBasladiRef = useRef(0)
  const zamanlayiciRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const cevaplarRef = useRef<Cevap<EdebiyatEsi>[]>([])
  cevaplarRef.current = cevaplar
  /** Tur boyunca sorulmuş eserler — aynı eser iki kez gelmesin. */
  const kullanilanRef = useRef<Set<string>>(new Set())
  const bittiRef = useRef(false)
  // Sayaç ve dokunuş aynı render aralığına düşerse state henüz güncellenmemiş olabilir.
  const cevapKilitliRef = useRef(false)

  /** Sıradaki el: banka turunda banka öncelikli, normal turda havuzdan. */
  const sonrakiEl = useCallback(
    () => {
      if (bankaTuru) return bankaEliHazirla(bankaHavuzu, kullanilanRef.current)
      const seviye = zorlukRef.current
      const suzulmus = zorluktaSuz(EDEBIYAT_HAVUZU, seviye)
      // Seçilen seviyede el kuracak kadar eser kalmadıysa tüm havuza düşülüyor:
      // turun ortasında durmak, bir soru fazla kolay gelmesinden kötü.
      return (
        elHazirla(kullanilanRef.current, suzulmus, Math.random, gorulenler) ?? elHazirla(kullanilanRef.current, EDEBIYAT_HAVUZU, Math.random, gorulenler)
      )
    },
    [bankaHavuzu, bankaTuru, gorulenler, zorlukRef],
  )

  const turBaslat = useCallback(() => {
    turBasiRekor.current = istatistik.enIyiDogru
    setTurNo((n) => n + 1)
    turBasladiRef.current = Date.now()
    bittiRef.current = false
    cevapKilitliRef.current = false
    if (zamanlayiciRef.current) clearTimeout(zamanlayiciRef.current)
    kullanilanRef.current = new Set()
    setEl(sonrakiEl())
    zorluguSifirla()
    setElendi(false)
    setElSayisi(0)
    setSecim(BOS_SECIM)
    setEslesenler([])
    setYanlisCift(null)
    // Tur, el dağıtımı beklenirken bittiyse bayrak açık kalırdı ve yeni tur
    // dokunuşları yok sayardı.
    setElBekliyor(false)
    setCevaplar([])
    setYanlisGirdileri([])
    setSonuc(null)
    setDuraklatilan(false)
    setAsama('oynaniyor')
  }, [istatistik.enIyiDogru, sonrakiEl, zorluguSifirla])

  const turBitir = useCallback(
    (verilenler: Cevap<EdebiyatEsi>[], yarim = false) => {
      if (bittiRef.current) return
      bittiRef.current = true
      cevapKilitliRef.current = true
      if (zamanlayiciRef.current) clearTimeout(zamanlayiciRef.current)
      const ozet = turOzeti(verilenler)
      setSonuc({
        ozet,
        yeniRekor:
          !yarim &&
          !bankaTuru &&
          modKayitliMi(gecerliMod) &&
          rekorKirildiMi({ ...istatistik, enIyiDogru: turBasiRekor.current }, ozet),
      })
      oyunSesiCal('bitis', sesAcik)
      setAsama('bitti')
      // Doğrular da bildiriliyor ama bankayı ilerletmiyor: kayıt yalnızca
      // Oyun Bankası’ndaki genel testte doğru bilinince düşüyor (`banka.ts`).
      onTurBitti(
        ozet,
        verilenler.map((cevap) => ({
          soru: edebiyattanBanka(cevap.soru),
          dogruMu: cevap.dogruMu,
        })),
        Math.round((Date.now() - turBasladiRef.current) / 1000),
        yarim,
      )
    },
    [bankaTuru, gecerliMod, istatistik, onTurBitti, sesAcik],
  )

  // Havuz (banka turunda banka) tükenip yeni el kurulamazsa tur süre dolmadan
  // biter.
  useEffect(() => {
    if (asama === 'oynaniyor' && el === null) turBitir(cevaplarRef.current)
  }, [asama, el, turBitir])

  useEffect(() => () => {
    if (zamanlayiciRef.current) clearTimeout(zamanlayiciRef.current)
  }, [])

  /** Cevabın geri bildirimi: titreşim (yalnızca cihazda) + ses efekti. */
  const geriBildir = (dogruMu: boolean) => {
    oyunSesiCal(dogruMu ? 'dogru' : 'yanlis', sesAcik)
    if (!Capacitor.isNativePlatform()) return
    void (dogruMu
      ? Haptics.impact({ style: ImpactStyle.Light })
      : Haptics.notification({ type: NotificationType.Error })
    ).catch(() => {})
  }

  /**
   * Sıradaki eli dağıtır.
   *
   * Elin seviyesi burada belli oluyor: `sonrakiEl` uyumun o anki seviyesini
   * ref'ten okuyor (`lib/oyunlar/uyum.ts`), çünkü bu çağrı bir zamanlayıcının
   * içinden geliyor ve zamanlayıcı kurulurken yakalanan seviye eskimiş olur.
   */
  const elDagit = () => {
    for (const e of el?.esler ?? []) kullanilanRef.current.add(e.eser)
    setEl(sonrakiEl())
    cevapKilitliRef.current = false
    setSecim(BOS_SECIM)
    setYanlisCift(null)
    setEslesenler([])
    setElBekliyor(false)
    setElSayisi((n) => n + 1)
  }

  /**
   * El süresi dolunca.
   *
   * Kalan eşleşmeler cevaplanmamış sayılıyor — süre dolması bilememekle aynı,
   * dolayısıyla tur da orada bitiyor. Banka turunda eleme yok: yeni el dağıtılıyor.
   */
  const sureDoldu = useCallback(() => {
    if (asama !== 'oynaniyor' || !el || cevapKilitliRef.current || bittiRef.current) return
    cevapKilitliRef.current = true
    setElBekliyor(true)
    setSecim(BOS_SECIM)
    const kalanEsler = el.esler.filter((e) => !eslesenler.some((s) => s.eser === e.eser))
    setCevaplar((onceki) => [...onceki, ...kalanEsler.map((soru) => ({ soru, dogruMu: false }))])
    setYanlisGirdileri((onceki) => [...onceki, ...kalanEsler.map(() => 'süre doldu')])
    geriBildir(false)
    zorlukKaydet(false)
    if (elerMi(false, bankaTuru, gecerliMod)) {
      setElendi('yanlis')
      zamanlayiciRef.current = setTimeout(() => turBitir(cevaplarRef.current), CEVAP_BEKLEMESI)
      return
    }
    zamanlayiciRef.current = setTimeout(elDagit, CEVAP_BEKLEMESI)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [asama, bankaTuru, el, eslesenler])

  /** Tur saati bitti: yanlış değil, tur biter. */
  const turSuresiDoldu = () => {
    setElendi('sure')
    turBitir(cevaplarRef.current)
  }

  /*
    Çıkış turu bitiriyor — her modda.

    Doğrudan çıkılsaydı o turda yanlış bilinen sorular Oyun Bankası'na hiç
    düşmezdi: yarıda bırakılan tur da öğrenilen bir turdur. Tur sonu ekranı da
    çıkışta görünüyor, oyuncu ne yaptığını görmeden ekrandan atılmıyor.

    Yarım tur `yarim` bayrağıyla bildiriliyor ve rekora, istatistiğe, oyun
    geçmişine **yazılmıyor** (`oyunlar.tsx`). Bankaya yazılıyor: soruyu nerede
    yanlış bilirsen bil, öğrenmen gereken soru odur.
  */
  const turdanCik = () => {
    if (asama === 'oynaniyor' && cevaplarRef.current.length > 0) {
      turBitir(cevaplarRef.current, true)
      return
    }
    onCik()
  }

  useGeriKatmani(asama === 'oynaniyor' && !yardimAcik, turdanCik)
  useGeriKatmani(asama === 'bitti' && !yardimAcik, onCik)

  const { kalan, toplam } = useTurSayaci({
    mod: gecerliMod,
    turSuresi: oyunaOzelTurSuresi('edebiyat', gecerliMod),
    turNo,
    yanlisSayisi: cevaplar.filter((c) => !c.dogruMu).length,
    onTurBitti: turSuresiDoldu,
    aktif: asama === 'oynaniyor' && !duraklatilan && yanlisCift === null && !elBekliyor && el !== null,
    sure: soruSuresi('edebiyat'),
    anahtar: elSayisi,
    onBitti: sureDoldu,
  })

  /** Eşleşmişleri hızlı sorgulamak için ad kümeleri. */
  const eslesenEserler = new Set(eslesenler.map((e) => e.eser))
  const eslesenYazarlar = new Set(eslesenler.map((e) => e.yazar))

  const denetle = (eser: string, yazar: string) => {
    if (!el || cevapKilitliRef.current || bittiRef.current) return

    const dogruMu = eslesiyorMu(el, eser, yazar)
    const es = el.esler.find((e) => e.eser === eser)
    if (!es) return

    setCevaplar((onceki) => [...onceki, { soru: es, dogruMu }])
    geriBildir(dogruMu)
    zorlukKaydet(dogruMu)

    if (!dogruMu) {
      cevapKilitliRef.current = true
      setYanlisGirdileri((onceki) => [...onceki, yazar])
      setYanlisCift({ eser, yazar })
      zamanlayiciRef.current = setTimeout(() => {
        setYanlisCift(null)
        setSecim(BOS_SECIM)
        // Tek yanlış eşleştirme turu bitiriyor; banka turu bunun dışında.
        if (elerMi(false, bankaTuru, gecerliMod)) {
          setElendi('yanlis')
          turBitir(cevaplarRef.current)
        } else {
          cevapKilitliRef.current = false
        }
      }, CEVAP_BEKLEMESI)
      return
    }

    setSecim(BOS_SECIM)

    // Yeni el kurmak bir yan etki; `setEslesenler`in güncelleyicisi içinde
    // yapılamaz. React güncelleyicileri geliştirmede iki kez çağırıyor, el iki
    // kez dağıtılırdı.
    const yeniEslesenler = [...eslesenler, es]
    if (yeniEslesenler.length < EL_BOYUTU) {
      setEslesenler(yeniEslesenler)
      return
    }

    // El bitti. Altıncı çift önce yeşile dönsün, sonra yenisi dağıtılsın —
    // arada bir "devam" ekranı yok, yalnızca okunacak kadar bir duraklama.
    setEslesenler(yeniEslesenler)
    cevapKilitliRef.current = true
    setElBekliyor(true)
    zamanlayiciRef.current = setTimeout(elDagit, CEVAP_BEKLEMESI)
  }

  const eserSec = (eser: string) => {
    if (asama !== 'oynaniyor' || cevapKilitliRef.current || yanlisCift !== null || elBekliyor || eslesenEserler.has(eser)) return
    // Aynı kutuya ikinci dokunuş seçimi geri alır; yanlış dokunan kilitlenmesin.
    if (secim.eser === eser) return setSecim({ ...secim, eser: null })
    if (secim.yazar) return denetle(eser, secim.yazar)
    setSecim({ ...secim, eser })
  }

  const yazarSec = (yazar: string) => {
    if (asama !== 'oynaniyor' || cevapKilitliRef.current || yanlisCift !== null || elBekliyor || eslesenYazarlar.has(yazar)) return
    if (secim.yazar === yazar) return setSecim({ ...secim, yazar: null })
    if (secim.eser) return denetle(secim.eser, yazar)
    setSecim({ ...secim, yazar })
  }

  const yardimAc = () => {
    setDuraklatilan(true)
    setYardimAcik(true)
  }

  const yardimKapat = () => {
    setDuraklatilan(false)
    setYardimAcik(false)
  }

  const dogruSayisi = cevaplar.filter((c) => c.dogruMu).length

  return (
    <>
      <OyunKabugu
        oyunId="edebiyat"
        baslik={oyun.ad}
        sayac={
          asama === 'bitti'
            ? null
            : {
                kalan,
                toplam,
                sira: elSayisi + 1,
                mod: gecerliMod,
                seri: guncelSeri(cevaplar),
                dogru: dogruSayisi,
                yanlis: cevaplar.length - dogruSayisi,
                enIyiSeri: turOzeti(cevaplar).enIyiSeri,
                rekor: Math.max(istatistik.enIyiDogru, dogruSayisi),
              }
        }
        onCik={turdanCik}
        onYardim={yardimAc}
      >
        {asama === 'bitti' && sonuc ? (
          <SonucGorunumu
            sonuc={sonuc}
            girdiler={yanlisGirdileri}
            rekor={turBasiRekor.current}
            bankaTuru={bankaTuru}
            mod={gecerliMod}
            elendi={elendi}
            onTekrar={turBaslat}
            onCik={onCik}
            bildir={bildir}
          />
        ) : (
          asama === 'oynaniyor' &&
          el && (
            <div className="flex flex-1 flex-col gap-2.5 pb-1">
              {/* Elin dönemi. El mümkün olduğunca tek dönemden kuruluyor;
                  bunu söylemek öğrenciye bağlam veriyor ve oyunun neden zor
                  olduğunu açıklıyor: aynı dönemden altı isim. */}
              <p className="mt-3 flex flex-none items-center justify-center gap-1.5 text-[11.5px] font-extrabold uppercase tracking-wide text-konu-turkce-koyu">
                <BookOpen size={13} aria-hidden />
                {el.donem ? DONEM_ADI[el.donem] : 'Karışık dönem'}
              </p>

              <Bolum
                baslik="Eserler"
                secenekler={el.eserler}
                secili={secim.eser}
                eslesenler={eslesenEserler}
                yanlis={yanlisCift?.eser ?? null}
                onSec={eserSec}
              />
              <Bolum
                baslik="Yazarlar"
                secenekler={el.yazarlar}
                secili={secim.yazar}
                eslesenler={eslesenYazarlar}
                yanlis={yanlisCift?.yazar ?? null}
                onSec={yazarSec}
              />

              {/* İki adımlı bir işlemde ilk adımdan sonra ne olacağını söylemek
                  gerekiyor. */}
              <p className="mt-auto flex-none pt-1 text-center text-[11.5px] font-bold text-muted-foreground">
                {secim.eser
                  ? 'Şimdi yazarına dokun'
                  : secim.yazar
                    ? 'Şimdi eserine dokun'
                    : 'Bir esere dokun'}
              </p>
            </div>
          )
        )}
      </OyunKabugu>

      <OyunTanitim
        oyun={oyun}
        acik={asama === 'tanitim' || yardimAcik}
        rekor={istatistik.enIyiDogru}
        baslatir={asama === 'tanitim'}
        onBasla={turBaslat}
        onKapat={asama === 'tanitim' ? onCik : yardimKapat}
      />
    </>
  )
}

function Bolum({
  baslik,
  secenekler,
  secili,
  eslesenler,
  yanlis,
  onSec,
}: {
  baslik: string
  secenekler: string[]
  secili: string | null
  eslesenler: ReadonlySet<string>
  yanlis: string | null
  onSec: (deger: string) => void
}) {
  return (
    <section className="flex-none">
      <h2 className="mb-1.5 pl-0.5 text-[11px] font-extrabold uppercase tracking-wide text-muted-foreground/75">
        {baslik}
      </h2>
      <ul className="grid grid-cols-2 gap-[7px]">
        {secenekler.map((deger) => (
          <li key={deger}>
            <EslestirmeDugmesi
              durum={eslestirmeDurumu({
                eslesti: eslesenler.has(deger),
                hatali: yanlis === deger,
                secili: secili === deger,
              })}
              renk={RENK}
              onSec={() => onSec(deger)}
              className="min-h-[54px] justify-center px-2 text-center"
            >
              {deger}
            </EslestirmeDugmesi>
          </li>
        ))}
      </ul>
    </section>
  )
}

function SonucGorunumu({
  sonuc,
  girdiler,
  rekor,
  bankaTuru,
  mod,
  elendi,
  onTekrar,
  onCik,
  bildir,
}: {
  sonuc: { ozet: TurOzeti<EdebiyatEsi>; yeniRekor: boolean }
  /** Yanlışlarla aynı sıradaki yazar seçimleri. */
  girdiler: string[]
  rekor: number
  bankaTuru: boolean
  mod: OyunModu
  elendi: Eleme
  onTekrar: () => void
  onCik: () => void
  bildir: BildirimKolu
}) {
  const { ozet, yeniRekor } = sonuc
  const gorunen = ozet.yanlislar.slice(0, EN_COK_YANLIS)
  const kalan = ozet.yanlislar.length - gorunen.length

  return (
    <TurSonu
      oyunId="edebiyat"
      dogru={ozet.dogru}
      yanlis={ozet.yanlis}
      enIyiSeri={ozet.enIyiSeri}
      rekor={rekor}
      yeniRekor={yeniRekor}
      bankaTuru={bankaTuru}
      mod={mod}
      elendi={elendi}
      altBaslik={
        bankaTuru
          ? 'Banka soruları — genel testte doğru bilince düşerler.'
          : rekorCumlesi(ozet.dogru, rekor, yeniRekor, 'eşleştirme')
      }
      bolumBasligi="Karıştırdıkların"
      bolumAltYazisi="Eser, doğru yazarı ve senin dediğin."
      onTekrar={onTekrar}
      onCik={onCik}
    >
      {ozet.yanlislar.length > 0 && (
        <div className="flex flex-none flex-col gap-2">
          {gorunen.map((es, sira) => (
            <YanlisKarti
              key={`${es.eser}-${sira}`}
              oyunId="edebiyat"
              soru={edebiyattanBanka(es)}
              bildir={bildir}
            >
              <b className="block font-display text-[13.5px] font-extrabold leading-tight">
                {es.eser}
              </b>
              <span className="mt-1 flex items-center gap-1.5 text-xs font-bold text-success">
                <Check size={13} className="shrink-0" aria-hidden />
                {es.yazar}
              </span>
              {girdiler[sira] && (
                <span className="mt-0.5 block text-[11.5px] font-semibold text-muted-foreground">
                  Sen <s className="text-ikincil">{girdiler[sira]}</s> dedin
                </span>
              )}
            </YanlisKarti>
          ))}

          {kalan > 0 && <KalanHapi kalan={kalan} />}
        </div>
      )}
    </TurSonu>
  )
}
