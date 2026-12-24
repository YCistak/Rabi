'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Capacitor } from '@capacitor/core'
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics'
import { ANAHTARLAR, usePaylasilanYerelDepo } from '@/lib/depo'
import { TYT_YAZIM_VERI } from '@/lib/oyunlar/tyt-yazim-veri'
import { TYT_NOKTALAMA_VERI } from '@/lib/oyunlar/tyt-noktalama-veri'
import {
  satirdanTyt, tytIlerle, tytSirasi, tytSorusuMu, tytUstalik, type TytIlerleme,
} from '@/lib/oyunlar/tyt-soru'
import type { OyunIstatistigi } from '@/lib/types'
import type { YazimKurali, YazimSorusu } from '@/lib/oyunlar/yazim-havuzu'
import { KURAL_ACIKLAMASI, KURAL_ADI } from '@/lib/oyunlar/yazim-havuzu'
import type { NoktalamaSorusu } from '@/lib/oyunlar/noktalama-havuzu'
import {
  ISARET_ADI,
  NOKTALAMA_ACIKLAMASI,
  type NoktalamaKurali,
} from '@/lib/oyunlar/noktalama-havuzu'
import {
  tytdenSoru,
  turHazirla,
  type OyunSorusu,
  type Sik,
  type SoruIcerigi,
} from '@/lib/oyunlar/yazim-oyunu'
import {
  guncelSeri,
  kalanPas,
  rekorKirildiMi,
  turOzeti,
  yanlisSayisi,
  type Cevap,
  type TurOzeti,
} from '@/lib/oyunlar/tur'
import {
  bankaKimligi,
  noktalamadanBanka,
  yazimdanBanka,
  tytdenBanka,
  type BankaCevabi,
  type BankaKaydi,
} from '@/lib/oyunlar/banka'
import {
  elerMi,
  soruSuresi,
} from '@/lib/oyunlar/ritim'
import { modKayitliMi, oyunaOzelTurSuresi, type OyunModu } from '@/lib/oyunlar/mod'
import { useTurSayaci } from '@/lib/oyunlar/tur-sayaci'
import { useEtkinMod } from '@/components/tur-ayari-baglami'
import type { BildirimKolu } from '@/components/hata-bildir'
import { oyunBul } from '@/lib/oyunlar/tanim'
import { oyunSesiCal } from '@/lib/oyunlar/oyun-sesi'
import { useGeriKatmani } from '@/lib/geri'
import { bugun, cn } from '@/lib/utils'
import { Rabi, type MaskotDurumu } from '@/components/maskot/rabi'
import { OyunSikki, sikHali } from '@/components/oyun-sikki'
import {
  Bildirim,
  EN_COK_YANLIS,
  KalanHapi,
  OyunKabugu,
  TurSonu,
  YanlisKarti,
  rekorCumlesi,
  type Eleme,
} from '@/components/oyun-kabuk'
import { OyunTanitim } from '@/components/oyun-tanitim'

/**
 * Cevaptan sonra bir sonraki soruya geçiş gecikmesi (ms).
 *
 * Doğru ve yanlış için **aynı**. Önce doğruda çok daha kısaydı (320 ms) ama
 * soru bir anda değişiyordu: oyuncu doğru bildiğini göremeden ekran kayıyor,
 * hızlı gidince de yanlışa basma ihtimali artıyordu. Tek süre, cevabın
 * doğruluğundan bağımsız olarak aynı ritmi kuruyor.
 */
const CEVAP_BEKLEMESI = 900

type Asama = 'tanitim' | 'oynaniyor' | 'bitti'

/** `secilenMetin` süre dolduğunda ya da pas geçilince `null`: oyuncu bir şık işaretlemedi. */
type GeriBildirim = {
  secilenMetin: string | null
  dogruMu: boolean
  pas: boolean
  icerik: SoruIcerigi
}

/**
 * Tur sonucu. `paslar` yanlışlarla aynı sırada: özet yalnızca soruları
 * taşıyor, "sen şunu dedin" mi "pas geçtin" mi yazılacağını bu söylüyor.
 */
type Sonuc = { ozet: TurOzeti<SoruIcerigi>; paslar: boolean[]; yeniRekor: boolean }

/** Bu ekranı paylaşan iki oyun; kimlik aynı zamanda sorulan soru türü. */
type YaziOyunu = 'yazim' | 'noktalama'

const TYT = {
  yazim: TYT_YAZIM_VERI.map(satirdanTyt),
  noktalama: TYT_NOKTALAMA_VERI.map(satirdanTyt),
}
const BOS_ILERLEME: TytIlerleme = {}

/**
 * Banka kayıtlarından tur havuzları.
 *
 * Kayıt ekranda göstermek için gereken her şeyi taşıyor, tek eksik oyunun
 * beklediği biçim. Açık oyunun dışındaki kayıtlar eleniyor.
 */
function bankadanTur(kayitlar: readonly BankaKaydi[], oyunId: YaziOyunu): OyunSorusu[] {
  const tyt: OyunSorusu[] = []
  const yazim: YazimSorusu[] = []
  const noktalama: NoktalamaSorusu[] = []

  for (const kayit of kayitlar) {
    if (kayit.soru.oyun !== oyunId) continue
    if (kayit.soru.tyt !== undefined) {
      if (tytSorusuMu(kayit.soru.tyt)) tyt.push(tytdenSoru(oyunId, kayit.soru.tyt))
      continue
    }
    if (kayit.soru.oyun === 'noktalama') {
      noktalama.push({
        cumle: kayit.soru.yanlis,
        duzeltme: kayit.soru.dogru,
        yanlisIsaret: kayit.soru.isaretler.yanlis,
        dogruIsaret: kayit.soru.isaretler.dogru,
        kural: kayit.soru.kural as NoktalamaKurali,
        // Banka turunda zorluk yok.
        zorluk: 'orta',
      })
    } else if (kayit.soru.oyun === 'yazim') {
      yazim.push({
        dogru: kayit.soru.dogru,
        yanlis: kayit.soru.yanlis,
        kural: kayit.soru.kural as YazimKurali,
        // Banka turunda zorluk yok.
        zorluk: 'orta',
      })
    }
  }

  return [...tyt, ...turHazirla({ yazim, noktalama })]
}

/** Cevabı bankanın anladığı biçime çevirir. */
function bankayaCevir(icerik: SoruIcerigi) {
  if (icerik.tur === 'tyt') return tytdenBanka(icerik.oyun, icerik.soru)
  return icerik.tur === 'yazim' ? yazimdanBanka(icerik.soru) : noktalamadanBanka(icerik.soru)
}

// İki oyunda da yeni TYT havuzu kullanılır; eski banka kayıtları çözülebilir.
export function YazimOyunuEkrani({
  oyunId,
  istatistik,
  sesAcik,
  bankaSorulari,
  onTurBitti,
  onCik,
  bildir,
  gorulenler,
}: {
  oyunId: YaziOyunu
  istatistik: OyunIstatistigi
  /** Ses efektleri açık mı (Ayarlar → Mini oyun sesleri). */
  sesAcik: boolean
  /** Boş değilse tur yalnızca bu sorularla kurulur (Oyun Bankası turu). */
  bankaSorulari: BankaKaydi[]
  onTurBitti: (
    ozet: TurOzeti<SoruIcerigi>,
    bankaCevaplari: BankaCevabi[],
    /** Turun gerçek uzunluğu — modlar arasında değişiyor. */
    gecenSaniye: number,
    /** Tur bitmeden çıkıldı mı — yarım tur rekora ve istatistiğe yazılmıyor. */
    yarim: boolean,
  ) => void
  onCik: () => void
  bildir: BildirimKolu
  /** Yakın turlarda sorulan soru kimlikleri — yenisi öne alınıyor (`lib/oyunlar/gecmis.ts`). */
  gorulenler: readonly string[]
}) {
  const oyun = oyunBul(oyunId)

  const [asama, setAsama] = useState<Asama>('tanitim')
  const [yardimAcik, setYardimAcik] = useState(false)

  const [sorular, setSorular] = useState<OyunSorusu[]>([])
  const [sira, setSira] = useState(0)
  const [cevaplar, setCevaplar] = useState<Cevap<SoruIcerigi>[]>([])
  const [geriBildirim, setGeriBildirim] = useState<GeriBildirim | null>(null)
  /** Turu ne bitirdi — tur sonu ekranı süreyi ve yanlışı ayrı söylüyor. */
  const [elendi, setElendi] = useState<Eleme>(false)

  const [ilerleme, ilerlemeyiGuncelle] =
    usePaylasilanYerelDepo<TytIlerleme>(ANAHTARLAR.tytIlerleme, BOS_ILERLEME)
  const gecerliIlerleme = ilerleme && typeof ilerleme === 'object' ? ilerleme : BOS_ILERLEME
  const ustalik = useMemo(() => tytUstalik(TYT[oyunId], gecerliIlerleme), [oyunId, gecerliIlerleme])
  const soruBasligi = useRef<HTMLParagraphElement>(null)
  const tytGeriBildirim = useRef<HTMLDivElement>(null)
  const secimKilidi = useRef(false)
  /** Yardım açıkken sayaç duruyor. */
  const [duraklatilan, setDuraklatilan] = useState(false)
  /**
   * Kaçıncı tur.
   *
   * Tur saatli modlarda sayacı sıfırlayan tek şey bu: soru sırası bir turun
   * ortasında da sıfır olabiliyor (`tur-sayaci.ts`).
   */
  const [turNo, setTurNo] = useState(0)

  const [sonuc, setSonuc] = useState<Sonuc | null>(null)

  /** Banka turunda havuz bankadaki kayıtlar; normal turda oyunun kendi havuzu. */
  const bankaTuru = bankaSorulari.length > 0
  // Seçilen mod (tanıtımın ayar adımı); banka turu seçimi dinlemiyor.
  const gecerliMod = useEtkinMod(bankaTuru)

  // Tur başındaki rekor: sonuç ekranı "yeni rekor" derken güncellenmiş değerle
  // değil, tura girerken geçerli olan değerle karşılaştırmalı.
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
  /** Sayaç bittiğinde o ana kadarki cevaplar lazım; efekt `cevaplar`a bağlanırsa
   *  her cevapta yeniden kurulur ve sayaç zıplar. */
  const cevaplarRef = useRef<Cevap<SoruIcerigi>[]>([])
  cevaplarRef.current = cevaplar
  /** Tur bir kez bitirilir: 250 ms'lik sayaç, `asama` değişmeden önce ikinci kez
   *  tetiklenirse istatistik iki kat sayılırdı. */
  const bittiRef = useRef(false)

  const turBaslat = useCallback(() => {
    turBasiRekor.current = istatistik.enIyiDogru
    setTurNo((n) => n + 1)
    turBasladiRef.current = Date.now()
    bittiRef.current = false
    if (zamanlayiciRef.current) clearTimeout(zamanlayiciRef.current)
    secimKilidi.current = false
    setSorular(bankaTuru
      ? bankadanTur(bankaSorulari, oyunId)
      : tytSirasi(oyunId, TYT[oyunId], gorulenler, gecerliIlerleme, Math.random, bugun())
          .map((soru) => tytdenSoru(oyunId, soru)))
    setSira(0)
    setCevaplar([])
    setGeriBildirim(null)
    setSonuc(null)
    setElendi(false)
    setDuraklatilan(false)
    setAsama('oynaniyor')
  }, [bankaSorulari, bankaTuru, gecerliIlerleme, gorulenler, istatistik.enIyiDogru, oyunId])

  const turBitir = useCallback(
    (verilenler: Cevap<SoruIcerigi>[], yarim = false) => {
      if (bittiRef.current) return
      bittiRef.current = true
      const ozet = turOzeti(verilenler)
      setSonuc({
        ozet,
        paslar: verilenler.filter((c) => !c.dogruMu).map((c) => c.pas === true),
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
          soru: bankayaCevir(cevap.soru),
          dogruMu: cevap.dogruMu,
        })),
        Math.round((Date.now() - turBasladiRef.current) / 1000),
        yarim,
      )
    },
    [bankaTuru, gecerliMod, istatistik, onTurBitti, sesAcik],
  )

  // Havuz tükenirse tur süre dolmadan biter; yoksa ekranda soru kalmaz ve sayaç
  // boşa işlerdi. Banka turunda bu sık oluyor: banka birkaç soruluk olabilir.
  useEffect(() => {
    if (asama !== 'oynaniyor') return
    if (sira >= sorular.length) turBitir(cevaplarRef.current)
  }, [asama, sira, sorular, turBitir])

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

  const soru = sorular[sira]

  useEffect(() => {
    soruBasligi.current?.scrollIntoView({ block: 'nearest' })
  }, [soru])
  useEffect(() => {
    if (geriBildirim?.icerik.tur === 'tyt') tytGeriBildirim.current?.scrollIntoView({ block: 'nearest' })
  }, [geriBildirim])

  const ilkCevabiKaydet = (icerik: SoruIcerigi, dogruMu: boolean) => {
    if (icerik.tur === 'tyt' && !bankaTuru) {
      const tarih = bugun()
      ilerlemeyiGuncelle((onceki) => tytIlerle(onceki && typeof onceki === 'object' ? onceki : BOS_ILERLEME, icerik.soru, tarih, dogruMu, TYT[oyunId]))
    }
  }

  /** Ekrandaki soruyu bankanın ve tur özetinin anladığı biçime çevirir. */
  const icerikAl = (s: OyunSorusu): SoruIcerigi =>
    s.tur === 'tyt' ? { tur: 'tyt', oyun: s.oyun, soru: s.soru }
      : s.tur === 'yazim' ? { tur: 'yazim', soru: s.soru }
      : { tur: 'noktalama', soru: s.soru }

  const ilerle = (dogruMu: boolean, pas = false) => {
    if (bittiRef.current || !secimKilidi.current) return
    secimKilidi.current = false
    setGeriBildirim(null)
    if (!pas && elerMi(dogruMu, bankaTuru, gecerliMod)) {
      setElendi('yanlis')
      turBitir(cevaplarRef.current)
    } else {
      setSira((s) => s + 1)
    }
  }

  const eskiSoruysaIlerle = (icerik: SoruIcerigi, dogruMu: boolean, pas = false) => {
    if (icerik.tur !== 'tyt') zamanlayiciRef.current = setTimeout(() => ilerle(dogruMu, pas), CEVAP_BEKLEMESI)
  }

  const cevapla = (sik: Sik) => {
    // Geri bildirim gösterilirken ikinci dokunuş yok sayılıyor.
    if (asama !== 'oynaniyor' || secimKilidi.current || geriBildirim !== null || !soru) return

    const dogruMu = sik.dogruMu
    secimKilidi.current = true
    const icerik = icerikAl(soru)
    setCevaplar((onceki) => [...onceki, { soru: icerik, dogruMu }])
    setGeriBildirim({ secilenMetin: sik.metin, dogruMu, pas: false, icerik })
    ilkCevabiKaydet(icerik, dogruMu)
    geriBildir(dogruMu)
    eskiSoruysaIlerle(icerik, dogruMu)
  }

  /** Süre dolması cevap vermemekle aynı: yanlış sayılıyor ve turu bitiriyor. */
  const sureDoldu = useCallback(() => {
    if (asama !== 'oynaniyor' || secimKilidi.current || geriBildirim !== null || !soru) return
    secimKilidi.current = true
    const icerik = icerikAl(soru)
    setCevaplar((onceki) => [...onceki, { soru: icerik, dogruMu: false }])
    setGeriBildirim({ secilenMetin: null, dogruMu: false, pas: false, icerik })
    ilkCevabiKaydet(icerik, false)
    geriBildir(false)
    eskiSoruysaIlerle(icerik, false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [asama, geriBildirim, soru])

  /** Pas hakkı: doğrusu gösterilip geçiliyor; yanlış sesi ve titreşimi yok. */
  const pasGec = () => {
    if (asama !== 'oynaniyor' || secimKilidi.current || geriBildirim !== null || !soru) return
    if (kalanPas(cevaplarRef.current) <= 0) return
    secimKilidi.current = true
    const icerik = icerikAl(soru)
    setCevaplar((onceki) => [...onceki, { soru: icerik, dogruMu: false, pas: true }])
    setGeriBildirim({ secilenMetin: null, dogruMu: false, pas: true, icerik })
    ilkCevabiKaydet(icerik, false)
    eskiSoruysaIlerle(icerik, false, true)
  }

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
    turSuresi: oyunaOzelTurSuresi(oyunId, gecerliMod),
    turNo,
    yanlisSayisi: yanlisSayisi(cevaplar),
    onTurBitti: turSuresiDoldu,
    aktif: asama === 'oynaniyor' && geriBildirim === null && !duraklatilan && soru !== undefined,
    sure: soru?.tur === 'tyt' ? 50 : soruSuresi(oyunId),
    anahtar: sira,
    onBitti: sureDoldu,
  })

  const yardimAc = () => {
    setDuraklatilan(true)
    setYardimAcik(true)
  }

  const yardimKapat = () => {
    setDuraklatilan(false)
    setYardimAcik(false)
  }

  const dogruSayisi = cevaplar.filter((c) => c.dogruMu).length

  const maskotDurumu: MaskotDurumu = geriBildirim && !geriBildirim.pas
    ? geriBildirim.dogruMu
      ? 'kutlama'
      : 'uzgun'
    : 'calisiyor'

  return (
    <>
      <OyunKabugu
        oyunId={oyunId}
        baslik={oyun.ad}
        sayac={
          asama === 'bitti'
            ? null
            : {
                kalan,
                toplam,
                sira: sira + 1,
                mod: gecerliMod,
                seri: guncelSeri(cevaplar),
                dogru: dogruSayisi,
                yanlis: yanlisSayisi(cevaplar),
                enIyiSeri: turOzeti(cevaplar).enIyiSeri,
                rekor: Math.max(istatistik.enIyiDogru, dogruSayisi),
              }
        }
        pas={{ kalan: kalanPas(cevaplar), kilitli: geriBildirim !== null, onPas: pasGec }}
        onCik={turdanCik}
        onYardim={yardimAc}
      >
        {asama === 'bitti' && sonuc ? (
          <SonucGorunumu
            oyunId={oyunId}
            sonuc={sonuc}
            rekor={turBasiRekor.current}
            bankaTuru={bankaTuru}
            mod={gecerliMod}
            elendi={elendi}
            onTekrar={turBaslat}
            onCik={onCik}
            bildir={bildir}
            ustalik={bankaTuru ? undefined : ustalik}
          />
        ) : (
          asama === 'oynaniyor' &&
          soru && (
            <>
              <div className="flex flex-1 flex-col justify-center gap-3.5 py-3">
                {soru.tur === 'tyt' ? (
                  <p ref={soruBasligi} className="golge-kart whitespace-pre-line rounded-2xl bg-card px-4 py-3 font-display text-[15px] font-bold leading-snug">
                    {soru.soru.metin}
                  </p>
                ) : (
                  <div className="grid place-items-center">
                    <Rabi durum={maskotDurumu} poz="yapboz" boyut={96} />
                  </div>
                )}

                {/* Noktalamada cümlenin kendisi sorunun bir parçası; şıklar
                    yalnızca işaret gösterdiği için cümle okunmadan cevaplanamaz. */}
                {soru.tur === 'noktalama' && (
                  <p className="golge-kart rounded-2xl bg-card px-4 py-3 text-center font-display text-[17px] font-extrabold leading-snug">
                    {soru.soru.cumle}
                  </p>
                )}

                {soru.tur !== 'tyt' && (
                  <p className="text-center font-display text-[15px] font-extrabold">
                    {soru.tur === 'yazim' ? 'Doğru yazılışı seç' : 'Yanlış kullanılan işareti seç'}
                  </p>
                )}

                <div
                  className={cn(
                    'gap-2.5',
                    soru.tur === 'noktalama' ? 'grid grid-cols-2' : 'flex flex-col',
                  )}
                >
                  {soru.siklar.map((sik, i) => (
                    <SikDugmesi
                      key={sik.metin}
                      sik={sik}
                      sira={i}
                      uzun={soru.tur === 'tyt'}
                      geriBildirim={geriBildirim}
                      onSec={() => cevapla(sik)}
                    />
                  ))}
                </div>
              </div>

              {geriBildirim && (
                <div ref={tytGeriBildirim} className="shrink-0">
                  <CevapBildirimi geriBildirim={geriBildirim} />
                  {geriBildirim.icerik.tur === 'tyt' && (
                    <button type="button"
                      className="mt-2 min-h-11 w-full rounded-2xl bg-primary-derin px-4 py-2.5 font-display text-sm font-extrabold text-primary-foreground"
                      onClick={() => ilerle(geriBildirim.dogruMu, geriBildirim.pas)}>
                      {!geriBildirim.pas && elerMi(geriBildirim.dogruMu, bankaTuru, gecerliMod)
                        ? 'Sonucu gör'
                        : sira + 1 >= sorular.length ? 'Turu bitir' : 'Sonraki soru'}
                    </button>
                  )}
                </div>
              )}
            </>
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


/** Cevaptan sonra çıkan şerit; iki soru türü farklı şey söylüyor. */
function CevapBildirimi({ geriBildirim }: { geriBildirim: GeriBildirim }) {
  const { dogruMu, pas, icerik } = geriBildirim
  const baslik = pas ? 'Pas geçtin' : dogruMu ? 'Aynen böyle!' : 'Olmadı'

  if (icerik.tur === 'tyt') {
    return (
      <div className="golge-kart shrink-0 rounded-2xl bg-card px-4 py-3" role="status">
        <b className={cn('block text-sm', dogruMu ? 'text-success' : 'text-foreground')}>{baslik}</b>
        <p className="mt-1 text-sm font-semibold leading-relaxed">
          {!dogruMu && <><strong>Aranan seçenek:</strong> {icerik.soru.dogru}<br /></>}
          {icerik.soru.aciklama}
        </p>
      </div>
    )
  }

  if (icerik.tur === 'yazim') {
    return (
      <Bildirim
        iyi={dogruMu}
        pas={pas}
        baslik={baslik}
        aciklama={dogruMu ? `“${icerik.soru.yanlis}” değil` : `— doğrusu “${icerik.soru.dogru}”`}
      />
    )
  }

  return (
    <Bildirim
      iyi={dogruMu}
      pas={pas}
      baslik={baslik}
      aciklama={dogruMu ? undefined : `— yanlış olan ${ISARET_ADI[icerik.soru.yanlisIsaret]}`}
    />
  )
}

/**
 * Tek şık.
 *
 * Cevaptan sonra **iki** şık da renklenir: seçilen kırmızıysa doğrusunun
 * hangisi olduğu aynı anda yeşille gösterilir. Yalnızca seçilen renklenseydi
 * oyuncu yanlış yaptığını görür ama doğrusunu öğrenemezdi.
 */
function SikDugmesi({
  sik,
  sira,
  uzun,
  geriBildirim,
  onSec,
}: {
  sik: Sik
  sira: number
  uzun: boolean
  geriBildirim: GeriBildirim | null
  onSec: () => void
}) {
  const acikta = geriBildirim !== null
  const hal = sikHali(acikta, acikta && geriBildirim.secilenMetin === sik.metin, sik.dogruMu)

  return (
    <OyunSikki sira={sira} hal={hal} onSec={onSec} className={uzun ? 'min-h-12 py-2 text-sm' : 'min-h-[62px] py-3 text-lg'}
      icerikClassName={uzun ? 'text-left' : undefined}>
      <span className={cn('flex flex-col', uzun ? 'items-start' : 'items-center')}>
        {/* İşaret büyük, adı altında: tek başına bir “;” küçük ekranda “,” ile
            karışıyor, ad da işareti okumadan seçmeyi engellemiyor. */}
        <span className={cn('break-words', sik.altYazi && 'text-[28px] leading-[1.1]')}>
          {sik.metin}
        </span>
        {sik.altYazi && <span className="text-[11.5px] font-semibold">{sik.altYazi}</span>}
      </span>
    </OyunSikki>
  )
}

function SonucGorunumu({
  oyunId,
  sonuc,
  rekor,
  bankaTuru,
  mod,
  elendi,
  onTekrar,
  onCik,
  bildir,
  ustalik,
}: {
  oyunId: YaziOyunu
  sonuc: Sonuc
  rekor: number
  bankaTuru: boolean
  mod: OyunModu
  elendi: Eleme
  onTekrar: () => void
  onCik: () => void
  bildir: BildirimKolu
  ustalik?: ReturnType<typeof tytUstalik>
}) {
  const { ozet, paslar, yeniRekor } = sonuc
  const gorunen = ozet.yanlislar.slice(0, EN_COK_YANLIS)
  const kalan = ozet.yanlislar.length - gorunen.length

  return (
    <TurSonu
      oyunId={oyunId}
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
          : rekorCumlesi(ozet.dogru, rekor, yeniRekor, 'doğru')
      }
      bolumBasligi="Karıştırdıkların"
      bolumAltYazisi="Kuralıyla birlikte — asıl öğrenme burada."
      onTekrar={onTekrar}
      onCik={onCik}
    >
      {ustalik && (
        <details className="golge-kart shrink-0 rounded-2xl bg-card px-4 py-3 text-sm">
          <summary className="cursor-pointer font-extrabold">Konu ustalığı · {ustalik.filter((u) => u.tamam).length}/{ustalik.length}</summary>
          <p className="mt-2 text-xs text-muted-foreground">
            Her konuda 2 farklı gün, günde 4 soru ve en az %75 doğruluk. Yeni sorular biterse, bir hafta önce çözdüklerin yeniden sayılabilir.
          </p>
          <ul className="mt-2 space-y-1">
            {ustalik.map((u) => <li key={u.kural}>{u.kural}: {u.tamam ? 'Tamamlandı' : `${u.basariliGun}/2 gün`}</li>)}
          </ul>
        </details>
      )}
      {ozet.yanlislar.length > 0 && (
        <div className="flex flex-none flex-col gap-2">
          {gorunen.map((yanlis, sira) => (
            <YanlisKarti
              key={`${bankaKimligi(bankayaCevir(yanlis))}-${sira}`}
              oyunId={oyunId}
              soru={bankayaCevir(yanlis)}
              bildir={bildir}
            >
              {yanlis.tur === 'tyt' ? (
                <div className="text-xs leading-relaxed">
                  <p className="whitespace-pre-line font-bold">{yanlis.soru.metin}</p>
                  <p className="mt-1"><strong>Aranan seçenek:</strong> {yanlis.soru.dogru}</p>
                  <p className="mt-1 text-muted-foreground">{yanlis.soru.aciklama}</p>
                </div>
              ) : yanlis.tur === 'yazim' ? (
                <YazimYanlisi soru={yanlis.soru} pas={paslar[sira]} />
              ) : (
                <NoktalamaYanlisi soru={yanlis.soru} pas={paslar[sira]} />
              )}
            </YanlisKarti>
          ))}

          {kalan > 0 && <KalanHapi kalan={kalan} />}
        </div>
      )}
    </TurSonu>
  )
}

function YazimYanlisi({ soru, pas }: { soru: YazimSorusu; pas: boolean }) {
  return (
    <>
      <b className="block font-display text-[13.5px] font-extrabold leading-tight">{soru.dogru}</b>
      <span className="mt-0.5 block text-[11.5px] font-semibold text-muted-foreground">
        {pas ? (
          <>
            Pas geçtin · <s>{soru.yanlis}</s> değil
          </>
        ) : (
          <>
            Sen <s className="text-ikincil">{soru.yanlis}</s> dedin
          </>
        )}
      </span>
      {/* Kuralın kendisi: doğrusunu ezberlemek yerine neden öyle yazıldığını
          bilmek, havuzdaki benzer kelimelerin hepsini birden çözüyor. */}
      <span className="mt-1.5 block border-t border-border pt-1.5 text-[11px] font-semibold leading-snug text-muted-foreground">
        {KURAL_ADI[soru.kural]} · {KURAL_ACIKLAMASI[soru.kural]}
      </span>
    </>
  )
}

/**
 * Noktalama yanlışı.
 *
 * Önce hatalı cümle, sonra doğrusu: iki cümleyi yan yana görmek, "hangi işaret
 * yanlıştı" cevabından daha çok şey öğretiyor — fark gözle bulunuyor.
 */
function NoktalamaYanlisi({ soru, pas }: { soru: NoktalamaSorusu; pas: boolean }) {
  return (
    <>
      <b className="block font-display text-[13.5px] font-extrabold leading-tight">{soru.cumle}</b>
      <span className="mt-0.5 block text-[11.5px] font-semibold text-muted-foreground">
        {pas && 'Pas geçtin · '}Yanlış olan <b className="text-ikincil">{ISARET_ADI[soru.yanlisIsaret]}</b> — doğrusu:{' '}
        {soru.duzeltme}
      </span>
      <span className="mt-1.5 block border-t border-border pt-1.5 text-[11px] font-semibold leading-snug text-muted-foreground">
        {NOKTALAMA_ACIKLAMASI[soru.kural]}
      </span>
    </>
  )
}
