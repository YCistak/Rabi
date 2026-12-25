'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Capacitor } from '@capacitor/core'
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics'
import type { OyunIstatistigi } from '@/lib/types'
import { SIRA_DONEM_ADI, type SiraliOlay } from '@/lib/oyunlar/sirala-havuzu'
import {
  TAM_BONUS,
  bankadanSorular,
  dogruKomsuSayisi,
  dogruSira,
  siraDogruMu,
  siralaTuruHazirla,
  soruPuani,
  yilMetni,
  type SiralamaSorusu,
} from '@/lib/oyunlar/sirala'
import {
  guncelSeri,
  kalanPas,
  rekorKirildiMi,
  turOzeti,
  yanlisSayisi,
  type Cevap,
  type TurOzeti,
} from '@/lib/oyunlar/tur'
import { bankaKimligi, siraladanBanka, type BankaCevabi, type BankaKaydi } from '@/lib/oyunlar/banka'
import { yakinlariSonaAt } from '@/lib/oyunlar/gecmis'
import {
  TUR_SORU_SINIRI,
  akisUret,
  akisUzunlugu,
  elerMi,
  soruSuresi,
  tekAkis,
  type SoruAkisi,
} from '@/lib/oyunlar/ritim'
import { modKayitliMi, type OyunModu } from '@/lib/oyunlar/mod'
import { useTurSayaci } from '@/lib/oyunlar/tur-sayaci'
import { useEtkinMod, useUyarlananZorluk } from '@/components/tur-ayari-baglami'
import type { BildirimKolu } from '@/components/hata-bildir'
import { oyunBul } from '@/lib/oyunlar/tanim'
import { oyunSesiCal } from '@/lib/oyunlar/oyun-sesi'
import { useGeriKatmani } from '@/lib/geri'
import { cn } from '@/lib/utils'
import { Rabi, type MaskotDurumu } from '@/components/maskot/rabi'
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
import { SurukleSirala } from '@/components/oyun-surukle-sirala'
import { OyunTanitim } from '@/components/oyun-tanitim'

/**
 * Zaman Şeridi — mini oyun.
 *
 * Cevap tek bir dokunuş değil bir düzen: oyuncu kartları dizip **onaylıyor**.
 * Onay düğmesi şart, çünkü sürüklemenin ne zaman bittiğini oyundan başkası
 * bilemez — Köklü Sayı'daki çubukla aynı durum.
 *
 * Puan doğru/yanlıştan ayrı işliyor: sayaç yalnızca tam sıraya bakıyor (rekor
 * öteki oyunlarla karşılaştırılabilir kalsın), puan ise doğru sıralanan komşu
 * çiftlerini topluyor. "Beşin dördü yerinde" bir cevabın sıfır sayılması,
 * oyunun öğrettiği şeyi görmezden gelmek olurdu.
 */

/** Cevaptan sonra bir sonraki soruya geçiş gecikmesi (ms). */
const CEVAP_BEKLEMESI = 2200

type Asama = 'tanitim' | 'oynaniyor' | 'bitti'

type GeriBildirim = {
  dogruMu: boolean
  /** Pas geçildi: kartlar doğru sırayla gösteriliyor, puan yok. */
  pas: boolean
  soru: SiralamaSorusu
  /** Oyuncunun bıraktığı düzen — kartlar bu sırayla işaretleniyor. */
  dizilim: SiraliOlay[]
  puan: number
}

/**
 * Tur sonunda ve bankada saklanan yanlış: soru ile verilen cevap birlikte.
 * `pas`: soru pas geçildi, `dizilim` bir cevap değil.
 */
type Yanlis = { soru: SiralamaSorusu; dizilim: SiraliOlay[]; pas?: boolean }
type DizilimKaydi = { soru: SiralamaSorusu; dizilim: SiraliOlay[] }

/** Banka kayıtlarından tur soruları; kayıt olayların tamamını taşıyor. */
function bankaHavuzu(kayitlar: readonly BankaKaydi[]): SiraliOlay[][] {
  const havuz: SiraliOlay[][] = []
  for (const kayit of kayitlar) {
    if (kayit.soru.oyun !== 'sirala') continue
    havuz.push(kayit.soru.olaylar)
  }
  return havuz
}

export function SiralaOyunuEkrani({
  istatistik,
  sesAcik,
  bankaSorulari,
  onTurBitti,
  onCik,
  bildir,
  gorulenler = [],
}: {
  istatistik: OyunIstatistigi
  sesAcik: boolean
  /** Boş değilse tur yalnızca bu sorularla kurulur (Oyun Bankası turu). */
  bankaSorulari: BankaKaydi[]
  onTurBitti: (
    ozet: TurOzeti<Yanlis>,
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
  const oyun = oyunBul('sirala')

  const [asama, setAsama] = useState<Asama>('tanitim')
  const [yardimAcik, setYardimAcik] = useState(false)

  const [sorular, setSorular] = useState<SoruAkisi<SiralamaSorusu>>(tekAkis([]))
  const [sira, setSira] = useState(0)
  const [cevaplar, setCevaplar] = useState<Cevap<Yanlis>[]>([])
  const [geriBildirim, setGeriBildirim] = useState<GeriBildirim | null>(null)
  const [elendi, setElendi] = useState<Eleme>(false)
  const [puan, setPuan] = useState(0)

  /**
   * Kartların o anki düzeni.
   *
   * Soru nesnesinden ayrı tutuluyor: soru sabit kalmalı (bankaya o giriyor),
   * düzen ise her sürüklemede değişiyor. İkisi tek yerde olsaydı bankaya
   * oyuncunun karıştırdığı hâli yazılırdı.
   */
  const [dizilimKaydi, setDizilimKaydi] = useState<DizilimKaydi | null>(null)
  const dizilimKaydiRef = useRef<DizilimKaydi | null>(null)

  /** Yardım açıkken sayaç duruyor. */
  const [duraklatilan, setDuraklatilan] = useState(false)
  /**
   * Kaçıncı tur.
   *
   * Tur saatli modlarda sayacı sıfırlayan tek şey bu: soru sırası bir turun
   * ortasında da sıfır olabiliyor (`tur-sayaci.ts`).
   */
  const [turNo, setTurNo] = useState(0)
  /*
    Zorluk seçilmiyor, turun içinde kayıyor (`lib/oyunlar/uyum.ts`).

    Tur ortadan başlıyor; ardışık doğrular seviyeyi yükseltiyor, ardışık
    yanlışlar düşürüyor ve bunun hiçbiri ekranda yazmıyor.
  */
  const { zorluk, kaydet: zorlukKaydet, sifirla: zorluguSifirla } = useUyarlananZorluk()

  const [sonuc, setSonuc] = useState<{
    ozet: TurOzeti<Yanlis>
    yeniRekor: boolean
    puan: number
  } | null>(null)

  const havuz = useMemo(() => bankaHavuzu(bankaSorulari), [bankaSorulari])
  const bankaTuru = havuz.length > 0
  // Seçilen mod (tanıtımın ayar adımı); banka turu seçimi dinlemiyor.
  const gecerliMod = useEtkinMod(bankaTuru)

  const turBasiRekor = useRef(istatistik.enIyiDogru)
  const turBasladiRef = useRef(0)
  const zamanlayiciRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const cevaplarRef = useRef<Cevap<Yanlis>[]>([])
  const puanRef = useRef(0)
  const bittiRef = useRef(false)
  // Onay, pas ve süre aynı render içinde gelirse state kilidi henüz görünmez.
  const cevaplananRef = useRef<SiralamaSorusu | null>(null)

  const turBaslat = useCallback(() => {
    turBasiRekor.current = istatistik.enIyiDogru
    setTurNo((n) => n + 1)
    turBasladiRef.current = Date.now()
    bittiRef.current = false
    cevaplananRef.current = null
    dizilimKaydiRef.current = null
    setDizilimKaydi(null)
    cevaplarRef.current = []
    puanRef.current = 0
    if (zamanlayiciRef.current) clearTimeout(zamanlayiciRef.current)

    setSorular(
      bankaTuru
        ? tekAkis(bankadanSorular(havuz))
        : akisUret((seviye) => yakinlariSonaAt(siralaTuruHazirla(seviye, TUR_SORU_SINIRI), gorulenler, (s) => bankaKimligi(siraladanBanka(s)))),
    )
    zorluguSifirla()
    setSira(0)
    setCevaplar([])
    setPuan(0)
    setGeriBildirim(null)
    setSonuc(null)
    setElendi(false)
    setDuraklatilan(false)
    setAsama('oynaniyor')
  }, [bankaTuru, gorulenler, havuz, istatistik.enIyiDogru, zorluguSifirla])

  const turBitir = useCallback(
    (verilenler: Cevap<Yanlis>[], yarim = false) => {
      if (bittiRef.current) return
      bittiRef.current = true
      if (zamanlayiciRef.current) clearTimeout(zamanlayiciRef.current)
      zamanlayiciRef.current = null
      const ozet = turOzeti(verilenler)
      setSonuc({
        ozet,
        puan: puanRef.current,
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
          soru: siraladanBanka(cevap.soru.soru),
          dogruMu: cevap.dogruMu,
        })),
        Math.round((Date.now() - turBasladiRef.current) / 1000),
        yarim,
      )
    },
    [bankaTuru, gecerliMod, istatistik, onTurBitti, sesAcik],
  )

  // Banka turunda liste bankadaki kayıt kadar; tükenirse tur erken biter.
  useEffect(() => {
    const uzunluk = akisUzunlugu(sorular)
    if (asama !== 'oynaniyor' || uzunluk === 0) return
    if (sira >= uzunluk) turBitir(cevaplarRef.current)
  }, [asama, sira, sorular, turBitir])

  useEffect(
    () => () => {
      if (zamanlayiciRef.current) clearTimeout(zamanlayiciRef.current)
    },
    [],
  )

  const geriBildir = (dogruMu: boolean) => {
    oyunSesiCal(dogruMu ? 'dogru' : 'yanlis', sesAcik)
    if (!Capacitor.isNativePlatform()) return
    void (dogruMu
      ? Haptics.impact({ style: ImpactStyle.Light })
      : Haptics.notification({ type: NotificationType.Error })
    ).catch(() => {})
  }

  const soru = sorular[zorluk][sira]

  // Yeni soruda ilk çizimden itibaren o sorunun kartlarını kullan. Bir efektle
  // sonradan kopyalamak eski kartların (ilk soruda boş listenin) onaylanmasına
  // yol açıyordu. Ref ise son taşıma ile onay aynı render'da gelirse güncel kalır.
  const dizilim = dizilimKaydi && dizilimKaydi.soru === soru
    ? dizilimKaydi.dizilim : soru?.olaylar ?? []
  const guncelDizilim = () => {
    const kayit = dizilimKaydiRef.current
    return kayit && kayit.soru === soru ? kayit.dizilim : soru?.olaylar ?? []
  }
  const dizilimiDegistir = (yeni: SiraliOlay[]) => {
    if (!soru || bittiRef.current || cevaplananRef.current === soru) return
    const kayit = { soru, dizilim: yeni }
    dizilimKaydiRef.current = kayit
    setDizilimKaydi(kayit)
  }

  /**
   * Cevabı işler.
   *
   * Süre dolduğunda da buraya geliniyor: kartların o anki hâli cevap sayılıyor.
   * "Cevap vermedin" diye ayrı bir durum yok, çünkü oyuncu her an bir düzen
   * bırakmış oluyor — boş bırakılabilecek bir alan yok.
   */
  const onayla = () => {
    if (asama !== 'oynaniyor' || geriBildirim !== null || !soru ||
        bittiRef.current || cevaplananRef.current === soru) return

    const verilen = guncelDizilim()
    if (verilen.length !== soru.olaylar.length) return
    cevaplananRef.current = soru
    const dogruMu = siraDogruMu(verilen)
    const kazanilan = soruPuani(verilen)
    // Tur bitişi veya geri tuşu bir sonraki render'ı beklemeyebilir.
    cevaplarRef.current = [...cevaplarRef.current, { soru: { soru, dizilim: verilen }, dogruMu }]
    puanRef.current += kazanilan
    setCevaplar(cevaplarRef.current)
    setPuan(puanRef.current)
    setGeriBildirim({ dogruMu, pas: false, soru, dizilim: verilen, puan: kazanilan })
    geriBildir(dogruMu)

    zamanlayiciRef.current = setTimeout(() => {
      setGeriBildirim(null)
      /* Zorluk ilerlerken kayıyor — bkz. öteki oyunlardaki aynı yorum. */
      zorlukKaydet(dogruMu)
      if (elerMi(dogruMu, bankaTuru, gecerliMod)) {
        setElendi('yanlis')
        turBitir(cevaplarRef.current)
      } else {
        setSira((s) => s + 1)
      }
    }, CEVAP_BEKLEMESI)
  }

  /**
   * Pas hakkı: soru bilinmeyen olarak kaydediliyor (bankaya düşsün) ama
   * bedelsiz — puan yok, yanlış sayılmıyor, uyuma girmiyor, Sıfır Tolerans'ta
   * turu bitirmiyor. Kartlar doğru sırayla açılıyor.
   */
  const pasGec = () => {
    if (asama !== 'oynaniyor' || geriBildirim !== null || !soru ||
        bittiRef.current || cevaplananRef.current === soru) return
    if (kalanPas(cevaplarRef.current) <= 0) return
    cevaplananRef.current = soru
    cevaplarRef.current = [
      ...cevaplarRef.current,
      { soru: { soru, dizilim: guncelDizilim(), pas: true }, dogruMu: false, pas: true },
    ]
    setCevaplar(cevaplarRef.current)
    setGeriBildirim({ dogruMu: false, pas: true, soru, dizilim: dogruSira(soru), puan: 0 })
    zamanlayiciRef.current = setTimeout(() => {
      setGeriBildirim(null)
      setSira((s) => s + 1)
    }, CEVAP_BEKLEMESI)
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
    turNo,
    yanlisSayisi: yanlisSayisi(cevaplar),
    onTurBitti: turSuresiDoldu,
    aktif: asama === 'oynaniyor' && geriBildirim === null && !duraklatilan && soru !== undefined,
    sure: soruSuresi('sirala'),
    anahtar: sira,
    onBitti: onayla,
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
  const kilitli = geriBildirim !== null

  const maskotDurumu: MaskotDurumu = geriBildirim && !geriBildirim.pas
    ? geriBildirim.dogruMu
      ? 'kutlama'
      : 'uzgun'
    : 'calisiyor'

  return (
    <>
      <OyunKabugu
        oyunId="sirala"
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
                puan,
                rekor: Math.max(istatistik.enIyiDogru, dogruSayisi),
              }
        }
        pas={{
          kalan: kalanPas(cevaplar),
          kilitli: asama !== 'oynaniyor' || kilitli,
          onPas: pasGec,
        }}
        onCik={turdanCik}
        onYardim={yardimAc}
      >
        {asama === 'bitti' && sonuc ? (
          <SonucGorunumu
            sonuc={sonuc}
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
          soru && (
            <>
              <div className="flex flex-1 flex-col justify-center gap-2.5 py-2">
                <div className="flex items-center gap-2.5 px-0.5">
                  <Rabi durum={maskotDurumu} poz="yapboz" boyut={72} />
                  <div className="min-w-0">
                    <p className="font-display text-[14px] font-extrabold leading-tight">
                      Eskiden yeniye diz
                    </p>
                    {/* Dönem adı bir ipucu değil, bir çerçeve: hangi konuda
                        düşünmesi gerektiğini söylüyor, cevabı vermiyor.

                        Banka turunda dönem yazılmıyor: kayıt dönemi taşımıyor
                        ve soru aslında tek dönemden kurulmuştu — "karışık
                        dönem" demek yanlış bilgi olurdu. */}
                    <p className="text-[11.5px] font-semibold text-muted-foreground">
                      {bankaTuru
                        ? 'Banka sorusu'
                        : soru.donem === null
                          ? 'Karışık dönem'
                          : SIRA_DONEM_ADI[soru.donem]}
                    </p>
                  </div>
                </div>

                <SurukleSirala
                  dizilim={kilitli ? geriBildirim.dizilim : dizilim}
                  kilitli={kilitli}
                  dogrusu={kilitli ? dogruSira(geriBildirim.soru) : undefined}
                  onDegis={dizilimiDegistir}
                />

                <button
                  type="button"
                  onClick={onayla}
                  disabled={kilitli}
                  className={cn(
                    'grid h-12 flex-none place-items-center rounded-[17px] font-display text-[15px] font-extrabold text-white transition',
                    kilitli ? 'bg-muted text-muted-foreground' : 'bg-konu-tarih-dolgu active:brightness-95',
                  )}
                >
                  Onayla
                </button>
              </div>

              {geriBildirim && (
                <Bildirim
                  iyi={geriBildirim.dogruMu}
                  pas={geriBildirim.pas}
                  baslik={
                    geriBildirim.pas
                      ? 'Pas geçtin'
                      : geriBildirim.dogruMu
                        ? `Tam sıra! +${geriBildirim.puan} puan`
                        : geriBildirim.puan > 0
                          ? `Olmadı — yine de +${geriBildirim.puan} puan`
                          : 'Olmadı'
                  }
                  aciklama={
                    geriBildirim.pas ? '— doğrusu bu sıra' : komsulukMetni(geriBildirim)
                  }
                />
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

/**
 * Geri bildirimin alt satırı: kaçının doğru sırada olduğu.
 *
 * Tam doğru cevapta bonusu, yanlışta kaç komşuluğun tuttuğunu söylüyor —
 * "hepsi yanlış" ile "biri kaymış" arasındaki farkı oyuncunun görmesi gereken
 * yer burası.
 */
function komsulukMetni(geri: GeriBildirim): string {
  const enCok = geri.dizilim.length - 1
  if (geri.dogruMu) return `${enCok} komşuluk + ${TAM_BONUS} tam sıra bonusu`
  return `${dogruKomsuSayisi(geri.dizilim)}/${enCok} komşuluk doğru sırada`
}

function SonucGorunumu({
  sonuc,
  rekor,
  bankaTuru,
  mod,
  elendi,
  onTekrar,
  onCik,
  bildir,
}: {
  sonuc: { ozet: TurOzeti<Yanlis>; yeniRekor: boolean; puan: number }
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
      oyunId="sirala"
      dogru={ozet.dogru}
      yanlis={ozet.yanlis}
      enIyiSeri={ozet.enIyiSeri}
      rekor={rekor}
      yeniRekor={yeniRekor}
      bankaTuru={bankaTuru}
      mod={mod}
      elendi={elendi}
      puan={{ deger: sonuc.puan, etiket: 'Puan' }}
      altBaslik={
        bankaTuru
          ? 'Banka soruları — genel testte doğru bilince düşerler.'
          : rekorCumlesi(ozet.dogru, rekor, yeniRekor, 'doğru')
      }
      bolumBasligi="Karıştırdığın sıralar"
      bolumAltYazisi="Doğrusu yıllarıyla birlikte — asıl öğrenme burada."
      onTekrar={onTekrar}
      onCik={onCik}
    >
      {ozet.yanlislar.length > 0 && (
        <div className="flex flex-none flex-col gap-2">
          {gorunen.map((yanlis, sira) => (
            <YanlisKarti
              key={`${yanlis.soru.olaylar[0]?.olay}-${sira}`}
              oyunId="sirala"
              soru={siraladanBanka(yanlis.soru)}
              bildir={bildir}
            >
              <b className="block font-display text-[12.5px] font-extrabold leading-tight">
                Doğru sıra
                {yanlis.pas && (
                  <span className="ml-1.5 text-[11px] font-semibold text-muted-foreground">
                    · Pas geçtin
                  </span>
                )}
              </b>
              <ol className="mt-1 space-y-0.5">
                {dogruSira(yanlis.soru).map((olay, yer) => {
                  // Oyuncunun o konuma koyduğu kart tutmuş mu — yanlışın nerede
                  // olduğu, doğru listeyi okumaktan daha çok şey anlatıyor.
                  // Pas geçilen soruda kartlar oyuncunun cevabı değil, yeşil yok.
                  const yerinde = !yanlis.pas && yanlis.dizilim[yer]?.olay === olay.olay
                  return (
                    <li
                      key={olay.olay}
                      className={cn(
                        'flex items-baseline gap-1.5 text-[11.5px] font-semibold leading-snug',
                        yerinde ? 'text-success' : 'text-muted-foreground',
                      )}
                    >
                      <span className="rakam shrink-0 font-extrabold">
                        {yilMetni(olay.yil)}
                      </span>
                      <span className="min-w-0">{olay.olay}</span>
                    </li>
                  )
                })}
              </ol>
            </YanlisKarti>
          ))}

          {kalan > 0 && <KalanHapi kalan={kalan} />}
        </div>
      )}
    </TurSonu>
  )
}
