'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Minus, Plus } from 'lucide-react'
import { Capacitor } from '@capacitor/core'
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics'
import type { OyunIstatistigi } from '@/lib/types'
import {
  HARITA_GENISLIK,
  HARITA_YUKSEKLIK,
  ILLER,
  type Il,
} from '@/lib/oyunlar/harita-havuzu'
import { ilBul, soruKur, type HaritaSorusu, type HaritaTipi } from '@/lib/oyunlar/harita'
import {
  EN_COK_OLCEK,
  gorunumBoyu,
  useHaritaYakinlastirma,
  type Yakinlastirma,
} from '@/lib/oyunlar/harita-yakinlastirma'
import {
  guncelSeri,
  kalanPas,
  rekorKirildiMi,
  turOzeti,
  yanlisSayisi,
  type Cevap,
  type TurOzeti,
} from '@/lib/oyunlar/tur'
import { haritadanBanka, bankaKimligi, type BankaCevabi, type BankaKaydi } from '@/lib/oyunlar/banka'
import {
  elerMi,
  soruSuresi,
  turSirasi,
  TUR_SORU_SINIRI,
  akisUzunlugu,
  akisiEsle,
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

/** Aynı il iki tiple kaydediliyor; geçmişte ikisinden biri görüldüyse il görülmüş sayılıyor. */
const HARITA_TIPLERI: readonly HaritaTipi[] = ['bul', 'sec']

/** Cevaptan sonra doğrusunun haritada görünmesi için beklenen süre. */
const CEVAP_BEKLEMESI = 1400

type Asama = 'tanitim' | 'oynaniyor' | 'bitti'

/** `secilen` süre dolduğunda ve pasta `null`: oyuncu hiçbir ile dokunmadı. */
type GeriBildirim = {
  secilen: string | null
  dogruMu: boolean
  pas: boolean
  soru: HaritaSorusu
}

/**
 * Banka kayıtlarından il havuzu.
 *
 * Kayıt yalnızca ilin adını saklıyor; sınırı ve zorluğu havuzdan okunuyor.
 * Havuz değişip bir il adı kaybolursa kayıt sessizce eleniyor.
 */
function bankaSorulariniCoz(kayitlar: readonly BankaKaydi[]): HaritaSorusu[] {
  const sorular: HaritaSorusu[] = []
  for (const kayit of kayitlar) {
    if (kayit.soru.oyun !== 'harita') continue
    const il = ilBul(kayit.soru.il)
    if (!il) continue
    sorular.push({
      tip: kayit.soru.haritaTipi,
      il,
      siklar: kayit.soru.haritaTipi === 'sec' ? soruKur(il).siklar : [],
    })
  }
  return sorular
}

export function HaritaOyunuEkrani({
  istatistik,
  sesAcik,
  bankaSorulari,
  onTurBitti,
  onCik,
  bildir,
  gorulenler,
}: {
  istatistik: OyunIstatistigi
  sesAcik: boolean
  bankaSorulari: BankaKaydi[]
  onTurBitti: (
    ozet: TurOzeti<HaritaSorusu>,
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
  const oyun = oyunBul('harita')

  const [asama, setAsama] = useState<Asama>('tanitim')
  const [yardimAcik, setYardimAcik] = useState(false)

  const [sorular, setSorular] = useState<SoruAkisi<HaritaSorusu>>(tekAkis([]))
  const [sira, setSira] = useState(0)
  const [cevaplar, setCevaplar] = useState<Cevap<HaritaSorusu>[]>([])
  const [geriBildirim, setGeriBildirim] = useState<GeriBildirim | null>(null)
  /** Turu ne bitirdi — tur sonu ekranı süreyi ve yanlışı ayrı söylüyor. */
  const [elendi, setElendi] = useState<Eleme>(false)

  /*
    Zorluk seçilmiyor, turun içinde kayıyor (`lib/oyunlar/uyum.ts`).

    Tur ortadan başlıyor; ardışık doğrular seviyeyi yükseltiyor, ardışık
    yanlışlar düşürüyor ve bunun hiçbiri ekranda yazmıyor.
  */
  const { zorluk, kaydet: zorlukKaydet, sifirla: zorluguSifirla } = useUyarlananZorluk()
  /** Yardım açıkken sayaç duruyor. */
  const [duraklatilan, setDuraklatilan] = useState(false)
  /**
   * Kaçıncı tur.
   *
   * Tur saatli modlarda sayacı sıfırlayan tek şey bu: soru sırası bir turun
   * ortasında da sıfır olabiliyor (`tur-sayaci.ts`).
   */
  const [turNo, setTurNo] = useState(0)

  const [sonuc, setSonuc] = useState<SonucBilgisi | null>(null)

  const havuz = useMemo(() => bankaSorulariniCoz(bankaSorulari), [bankaSorulari])
  const bankaTuru = havuz.length > 0
  // Seçilen mod (tanıtımın ayar adımı); banka turu seçimi dinlemiyor.
  const gecerliMod = useEtkinMod(bankaTuru)

  const turBasiRekor = useRef(istatistik.enIyiDogru)
  const turBasladiRef = useRef(0)
  const zamanlayiciRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const cevaplarRef = useRef<Cevap<HaritaSorusu>[]>([])
  cevaplarRef.current = cevaplar
  const bittiRef = useRef(false)

  const turBaslat = useCallback(() => {
    turBasiRekor.current = istatistik.enIyiDogru
    setTurNo((n) => n + 1)
    turBasladiRef.current = Date.now()
    bittiRef.current = false
    if (zamanlayiciRef.current) clearTimeout(zamanlayiciRef.current)
    setSorular(
      bankaTuru
        ? tekAkis(havuz)
        : akisiEsle(turSirasi(ILLER, Math.random, TUR_SORU_SINIRI, {
              gorulenler,
              anahtar: (s) => HARITA_TIPLERI.map((tip) => bankaKimligi(haritadanBanka({ tip, il: s }))),
            }), (sorular) => sorular.map((soru) => soruKur(soru))),
    )
    zorluguSifirla()
    setSira(0)
    setCevaplar([])
    setGeriBildirim(null)
    setSonuc(null)
    setElendi(false)
    setDuraklatilan(false)
    setAsama('oynaniyor')
  }, [bankaTuru, gorulenler, havuz, istatistik.enIyiDogru, zorluguSifirla])

  const turBitir = useCallback(
    (verilenler: Cevap<HaritaSorusu>[], yarim = false) => {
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
      onTurBitti(
        ozet,
        verilenler.map((cevap) => ({
          soru: haritadanBanka(cevap.soru),
          dogruMu: cevap.dogruMu,
        })),
        Math.round((Date.now() - turBasladiRef.current) / 1000),
        yarim,
      )
    },
    [bankaTuru, gecerliMod, istatistik, onTurBitti, sesAcik],
  )

  // Havuz tükenirse tur biter — banka turunda sık oluyor.
  useEffect(() => {
    const uzunluk = akisUzunlugu(sorular)
    if (asama !== 'oynaniyor' || uzunluk === 0) return
    if (sira >= uzunluk) turBitir(cevaplarRef.current)
  }, [asama, sira, sorular, turBitir])

  useEffect(() => () => {
    if (zamanlayiciRef.current) clearTimeout(zamanlayiciRef.current)
  }, [])

  const geriBildir = (dogruMu: boolean) => {
    oyunSesiCal(dogruMu ? 'dogru' : 'yanlis', sesAcik)
    if (!Capacitor.isNativePlatform()) return
    void (dogruMu
      ? Haptics.impact({ style: ImpactStyle.Light })
      : Haptics.notification({ type: NotificationType.Error })
    ).catch(() => {})
  }

  const soru = sorular[zorluk][sira]

  const ilerle = (dogruMu: boolean, pas = false) => {
    zamanlayiciRef.current = setTimeout(() => {
      setGeriBildirim(null)
      // Pas bedelsiz: zorluğu kaydırmıyor, Sıfır Tolerans'ta turu bitirmiyor.
      if (pas) {
        setSira((s) => s + 1)
        return
      }
      /*
        Zorluk **ilerlerken** güncelleniyor, cevap verilirken değil.

        Sıradaki soru `sorular[zorluk][sira]` ile okunuyor; seviye cevap
        anında kaysaydı ekrandaki soru, oyuncu geri bildirimi okurken
        değişirdi. İkisi aynı karede güncellenince değişen tek şey bir
        sonraki soru oluyor.
      */
      zorlukKaydet(dogruMu)
      if (elerMi(dogruMu, bankaTuru, gecerliMod)) {
        setElendi('yanlis')
        turBitir(cevaplarRef.current)
      } else {
        setSira((s) => s + 1)
      }
    }, CEVAP_BEKLEMESI)
  }

  const cevapla = (secilenAd: string) => {
    if (asama !== 'oynaniyor' || geriBildirim !== null || !soru) return
    const dogruMu = secilenAd === soru.il.ad
    setCevaplar((onceki) => [...onceki, { soru, dogruMu }])
    setGeriBildirim({ secilen: secilenAd, dogruMu, pas: false, soru })
    geriBildir(dogruMu)
    ilerle(dogruMu)
  }

  /** Süre dolması cevap vermemekle aynı: yanlış sayılıyor ve turu bitiriyor. */
  const sureDoldu = useCallback(() => {
    if (asama !== 'oynaniyor' || geriBildirim !== null || !soru) return
    setCevaplar((onceki) => [...onceki, { soru, dogruMu: false }])
    setGeriBildirim({ secilen: null, dogruMu: false, pas: false, soru })
    geriBildir(false)
    ilerle(false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [asama, geriBildirim, soru])

  /** Pas: doğrusu haritada gösterilip geçiliyor; ses ve titreşim yok, hata değil. */
  const pasGec = () => {
    if (asama !== 'oynaniyor' || geriBildirim !== null || !soru) return
    if (kalanPas(cevaplarRef.current) <= 0) return
    setCevaplar((onceki) => [...onceki, { soru, dogruMu: false, pas: true }])
    setGeriBildirim({ secilen: null, dogruMu: false, pas: true, soru })
    ilerle(false, true)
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
    sure: soruSuresi('harita'),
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

  return (
    <>
      <OyunKabugu
        oyunId="harita"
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
        pas={{
          kalan: kalanPas(cevaplar),
          kilitli: geriBildirim !== null,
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
            <div className="flex flex-1 flex-col gap-3 py-2">
              {/* Soru ve harita boş alanı paylaşıp ortalanıyor; cevap alanı
                  altta sabit duruyor. Haritanın en-boy oranı sabit olduğu için
                  genişlikle sınırlı — kalan dikey boşluk buraya dağıtılıyor. */}
              <div className="my-auto flex flex-col gap-3">
                <SoruMetni soru={soru} />

                  <Harita
                  soru={soru}
                  geriBildirim={geriBildirim}
                  onSec={cevapla}
                  secilebilir={geriBildirim === null}
                />
              </div>

              <CevapAlani soru={soru} geriBildirim={geriBildirim} onSec={cevapla} />

              {geriBildirim && (
                <Bildirim
                  iyi={geriBildirim.dogruMu}
                  pas={geriBildirim.pas}
                  baslik={geriBildirim.pas ? 'Pas geçtin' : geriBildirim.dogruMu ? 'Doğru!' : 'Olmadı'}
                  aciklama={
                    geriBildirim.dogruMu
                      ? `${soru.il.ad} · ${soru.il.plaka}`
                      : geriBildirim.secilen === null
                        ? `doğrusu ${soru.il.ad}`
                        : `${geriBildirim.secilen} değil — doğrusu ${soru.il.ad}`
                  }
                />
              )}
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

/** Soru satırı — iki tipte de aynı yükseklikte, ekran zıplamasın. */
function SoruMetni({ soru }: { soru: HaritaSorusu }) {
  return (
    <div className="flex-none text-center">
      <p className="text-[11.5px] font-bold uppercase tracking-wide text-muted-foreground">
        {soru.tip === 'bul' ? 'Haritada bul' : 'İşaretli il hangisi?'}
      </p>
      <p className="mt-0.5 font-display text-[22px] font-extrabold leading-tight">
        {soru.tip === 'bul' ? soru.il.ad : 'Yanıp sönen il'}
      </p>
    </div>
  )
}

/**
 * Türkiye haritası.
 *
 * Dokunma denetimini tarayıcı yapıyor: her il kendi `<path>`'i, tıklama
 * doğrudan o ile gidiyor. Elle nokta-poligon hesabı yazmaya gerek yok ve
 * sınırlar piksel piksel doğru.
 *
 * Yakınlaştırma iki parmakla, fare tekerleğiyle ya da köşedeki düğmelerle;
 * yakınken tek parmak haritayı kaydırıyor. Sürükleme il seçmiyor —
 * `secimSayilirMi()` ayrımı orada.
 */
function Harita({
  soru,
  geriBildirim,
  onSec,
  secilebilir,
}: {
  soru: HaritaSorusu
  geriBildirim: GeriBildirim | null
  onSec: (ad: string) => void
  secilebilir: boolean
}) {
  const acikta = geriBildirim !== null
  const yakinlastirma = useHaritaYakinlastirma()
  const { gorunum, olcek, svgRef, isleyiciler, secimSayilirMi, sifirla } = yakinlastirma

  /**
   * Yeni soruda ve cevap açıldığında görünüm tamamına dönüyor.
   *
   * Cevabın doğrusu haritanın öbür ucunda olabilir; yakınlaşmış bir görünümde
   * yeşil il ekran dışında kalır ve tur sonunda öğrenilecek şey kaçardı.
   */
  useEffect(() => {
    sifirla()
  }, [soru, acikta, sifirla])

  const boya = (il: Il): string => {
    // Cevaptan sonra: doğrusu yeşil, yanlış seçim kırmızı.
    if (acikta) {
      if (il.ad === soru.il.ad) return 'fill-success/70'
      if (il.ad === geriBildirim.secilen) return 'fill-ikincil/70'
      return 'fill-cog-ok/15'
    }
    // "Adını seç" sorusunda hedef il işaretli duruyor.
    if (soru.tip === 'sec' && il.ad === soru.il.ad) return 'fill-cog-koyu isaretli-il'
    return 'fill-cog-ok/15'
  }

  const secilir = secilebilir && soru.tip === 'bul'

  return (
    <div className="golge-kart relative flex-none overflow-hidden rounded-[20px] bg-card p-1.5">
      <svg
        ref={svgRef}
        viewBox={`${gorunum.x} ${gorunum.y} ${gorunum.en} ${gorunumBoyu(gorunum)}`}
        // `touch-none`: tarayıcı sayfayı kaydırmaya kalkarsa jest yarıda kalıyor.
        className="w-full touch-none select-none"
        role="img"
        aria-label="Türkiye haritası"
        {...isleyiciler}
      >
        {ILLER.map((il) => (
          <path
            key={il.ad}
            d={il.yol}
            className={cn(
              'stroke-cog-koyu/50 transition-[fill] duration-200',
              boya(il),
              secilir && 'cursor-pointer',
            )}
            // Çizgi kalınlığı ölçeğe bölünüyor: yakınlaşınca sınırlar
            // kalınlaşıp küçük illeri yutmasın.
            strokeWidth={1 / olcek}
            onClick={secilir ? () => secimSayilirMi() && onSec(il.ad) : undefined}
          >
            <title>{il.ad}</title>
          </path>
        ))}
      </svg>

      <YakinlastirmaDugmeleri yakinlastirma={yakinlastirma} />
    </div>
  )
}

/**
 * Yakınlaştırma düğmeleri.
 *
 * Parmakla sıkıştırmak asıl yol ama tek yol olmamalı: küçük ekranda iki parmak
 * haritanın yarısını kapatıyor, bazı kullanıcılar da jesti hiç denemiyor.
 * Düğmeler görünümün ortasına yakınlaştırıyor.
 */
function YakinlastirmaDugmeleri({ yakinlastirma }: { yakinlastirma: Yakinlastirma }) {
  const { olcek, yakinlas, uzaklas, sifirla } = yakinlastirma
  const uzak = olcek <= 1.001
  const yakin = olcek >= EN_COK_OLCEK - 0.001

  return (
    <div className="absolute bottom-2 right-2 flex items-center gap-1.5">
      {!uzak && (
        <button
          type="button"
          onClick={sifirla}
          className="golge-kart rakam rounded-full bg-card/90 px-2.5 py-1 text-[11.5px] font-extrabold text-muted-foreground backdrop-blur-sm transition active:scale-95"
        >
          ×{olcek.toFixed(1)} · sıfırla
        </button>
      )}
      <DugmeKutusu etiket="Uzaklaştır" edilgin={uzak} onBas={uzaklas}>
        <Minus className="h-4 w-4" strokeWidth={3} />
      </DugmeKutusu>
      <DugmeKutusu etiket="Yakınlaştır" edilgin={yakin} onBas={yakinlas}>
        <Plus className="h-4 w-4" strokeWidth={3} />
      </DugmeKutusu>
    </div>
  )
}

function DugmeKutusu({
  etiket,
  edilgin,
  onBas,
  children,
}: {
  etiket: string
  /** Sınıra gelindi: düğme duruyor ama iş yapmıyor. */
  edilgin: boolean
  onBas: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      aria-label={etiket}
      disabled={edilgin}
      onClick={onBas}
      className={cn(
        'golge-kart flex h-9 w-9 items-center justify-center rounded-full bg-card/90 text-foreground backdrop-blur-sm transition active:scale-95',
        edilgin && 'opacity-40',
      )}
    >
      {children}
    </button>
  )
}

/**
 * Cevap alanı.
 *
 * İki soru tipinde de aynı yükseklikte: tip her soruda değişiyor ve ekranın
 * altı zıplasaydı dokunma hedefi kayardı. "Bul" sorusunda burada şık yok,
 * yerinde ne yapılacağını söyleyen bir satır duruyor.
 */
function CevapAlani({
  soru,
  geriBildirim,
  onSec,
}: {
  soru: HaritaSorusu
  geriBildirim: GeriBildirim | null
  onSec: (ad: string) => void
}) {
  if (soru.tip === 'bul') {
    return (
      <div className="flex h-[108px] flex-none flex-col items-center justify-center gap-2.5 rounded-[18px] border-[1.5px] border-dashed border-border px-4">
        {/* Burada ayrı bir pas düğmesi yok; pas sayaç şeridinde, turda 5
            hakla. Sınırsız pas vardı ve kaldırılmıştı: "bilmiyorum" deyip
            geçmek tahmin etmekten kolay olunca tur haritaya hiç dokunmadan
            bitiyordu. Hak sınırı bunu karşılıyor. */}
        <p className="text-center text-[12.5px] font-semibold text-muted-foreground">
          Haritada dokun — yanlış il de bir cevaptır.
          <br />
          <span className="text-[11.5px]">Küçük iller için yakınlaştır.</span>
        </p>
      </div>
    )
  }

  return (
    <div className="grid h-[108px] flex-none grid-cols-2 gap-2">
      {soru.siklar.map((ad) => {
        const secilen = geriBildirim?.secilen === ad
        const dogru = geriBildirim !== null && ad === soru.il.ad
        return (
          <button
            key={ad}
            type="button"
            disabled={geriBildirim !== null}
            onClick={() => onSec(ad)}
            className={cn(
              'golge-kart rounded-[18px] px-2 text-[14.5px] font-extrabold transition active:scale-[0.98]',
              dogru
                ? 'bg-success-dolu text-white'
                : secilen
                  ? 'bg-ikincil-dolu text-white'
                  : 'bg-card text-foreground',
            )}
          >
            {ad}
          </button>
        )
      })}
    </div>
  )
}

type SonucBilgisi = {
  ozet: TurOzeti<HaritaSorusu>
  /** `ozet.yanlislar` ile aynı sırada: o soru pas mı geçildi. */
  paslar: boolean[]
  yeniRekor: boolean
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
  sonuc: SonucBilgisi
  rekor: number
  bankaTuru: boolean
  mod: OyunModu
  elendi: Eleme
  onTekrar: () => void
  onCik: () => void
  bildir: BildirimKolu
}) {
  const { ozet, paslar, yeniRekor } = sonuc
  const gorunen = ozet.yanlislar.slice(0, EN_COK_YANLIS)
  const kalan = ozet.yanlislar.length - gorunen.length

  return (
    <TurSonu
      oyunId="harita"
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
      bolumBasligi="Bulamadıkların"
      bolumAltYazisi="Haritadaki yerleriyle — asıl öğrenme burada."
      onTekrar={onTekrar}
      onCik={onCik}
    >
      {ozet.yanlislar.length > 0 && (
        <div className="flex flex-none flex-col gap-2">
          {gorunen.map((yanlis, sira) => (
            <YanlisKarti
              key={`${yanlis.il.ad}-${sira}`}
              oyunId="harita"
              soru={haritadanBanka(yanlis)}
              bildir={bildir}
            >
              <div className="flex items-center gap-3">
                <KucukHarita il={yanlis.il} />
                <div className="min-w-0">
                  <b className="block font-display text-[14px] font-extrabold leading-tight">
                    {yanlis.il.ad}{' '}
                    <span className="rakam text-muted-foreground">· {yanlis.il.plaka}</span>
                  </b>
                  <span className="mt-0.5 block text-[11.5px] font-semibold text-muted-foreground">
                    {paslar[sira]
                      ? 'Pas geçtin'
                      : yanlis.tip === 'bul'
                        ? 'Haritada bulamadın'
                        : 'Adını bilemedin'}
                  </span>
                </div>
              </div>
            </YanlisKarti>
          ))}

          {kalan > 0 && <KalanHapi kalan={kalan} />}
        </div>
      )}
    </TurSonu>
  )
}

/**
 * Yanlış kartındaki küçük harita.
 *
 * Adı yazmak yetmiyor — bilemediğin il, yerini gördüğünde akılda kalıyor.
 * Ülkenin tamamı soluk, o il koyu.
 */
function KucukHarita({ il }: { il: Il }) {
  return (
    <svg
      viewBox={`0 0 ${HARITA_GENISLIK} ${HARITA_YUKSEKLIK}`}
      className="h-[38px] w-[90px] flex-none"
      aria-hidden
    >
      {ILLER.map((a) => (
        <path
          key={a.ad}
          d={a.yol}
          className={a.ad === il.ad ? 'fill-cog-koyu' : 'fill-cog-ok/25'}
        />
      ))}
    </svg>
  )
}
