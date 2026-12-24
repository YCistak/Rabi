'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Capacitor } from '@capacitor/core'
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics'
import type { OyunIstatistigi } from '@/lib/types'
import {
  ACI_ACIKLAMASI,
  ACI_KURALI_ADI,
  aciSekli,
  aciTuruHazirla,
  type AciSorusu,
} from '@/lib/oyunlar/aci'
import {
  guncelSeri,
  kalanPas,
  karistir,
  rekorKirildiMi,
  turOzeti,
  yanlisSayisi,
  type Cevap,
  type TurOzeti,
} from '@/lib/oyunlar/tur'
import { acidanBanka, type BankaCevabi, type BankaKaydi } from '@/lib/oyunlar/banka'
import { TUR_SORU_SINIRI, elerMi, soruSuresi } from '@/lib/oyunlar/ritim'
import { modKayitliMi, type OyunModu } from '@/lib/oyunlar/mod'
import { useEtkinMod } from '@/components/tur-ayari-baglami'
import { useTurSayaci } from '@/lib/oyunlar/tur-sayaci'
import type { BildirimKolu } from '@/components/hata-bildir'
import { oyunBul } from '@/lib/oyunlar/tanim'
import { oyunSesiCal } from '@/lib/oyunlar/oyun-sesi'
import { useGeriKatmani } from '@/lib/geri'
import {
  Bildirim,
  EN_COK_YANLIS,
  KalanHapi,
  KoseRabisi,
  OyunKabugu,
  TurSonu,
  YanlisKarti,
  rekorCumlesi,
  type Eleme,
} from '@/components/oyun-kabuk'
import { CevapAlani, TusTakimi, rakamEkle } from '@/components/oyun-tus-takimi'
import { OyunSekli } from '@/components/oyun-sekil'
import { OyunTanitim } from '@/components/oyun-tanitim'

/**
 * Açı Tamamlama — Geometri Ustası'nın açı oyunu.
 *
 * Cevap şıklardan seçilmiyor, **yazılıyor**: açı sorularında iki şıktan biri
 * çoğu zaman şeklin kabaca ölçülmesiyle elenebilirdi. Sayıyı yazmak kuralı
 * uygulamayı zorunlu kılıyor. Tuş takımı Zihinden İşlem'le ortak.
 */

/** Cevaptan sonra bir sonraki soruya geçiş gecikmesi (ms) — Zihinden İşlem'le aynı. */
const CEVAP_BEKLEMESI = 1100
/**
 * Turda hazırlanan en fazla soru.
 *
 * Turu bitiren şey moda göre süre ya da ilk yanlış (`mod.ts`); soru sayısı
 * hedefi yok. Bu sabit yalnızca sonsuz bir dizi üretilemediği için var.
 */
const TUR_SORUSU = TUR_SORU_SINIRI
/** Açı üç basamağı geçmiyor; dördüncü rakam yazdırmak yanlış cevabı uzatırdı. */
const EN_COK_RAKAM = 3

type Asama = 'tanitim' | 'oynaniyor' | 'bitti'

type GeriBildirim = { dogruMu: boolean; pas: boolean; girilen: string; soru: AciSorusu }

/** Banka kayıtlarından tur soruları; şekil sorudan yeniden kuruluyor. */
function bankaSorulariniCoz(kayitlar: readonly BankaKaydi[]): AciSorusu[] {
  const sorular: AciSorusu[] = []
  for (const kayit of kayitlar) {
    if (kayit.soru.oyun !== 'aci') continue
    sorular.push(kayit.soru.aci)
  }
  return sorular
}

export function AciOyunuEkrani({
  istatistik,
  sesAcik,
  bankaSorulari,
  onTurBitti,
  onCik,
  bildir,
  gorulenler,
}: {
  istatistik: OyunIstatistigi
  /** Önceki turlarda sorulanlar; deste onları sona atıyor. */
  gorulenler: readonly string[]
  /** Ses efektleri açık mı (Ayarlar → Mini oyun sesleri). */
  sesAcik: boolean
  /** Boş değilse tur yalnızca bu sorularla kurulur (Oyun Bankası turu). */
  bankaSorulari: BankaKaydi[]
  onTurBitti: (
    ozet: TurOzeti<AciSorusu>,
    bankaCevaplari: BankaCevabi[],
    /** Turun gerçek uzunluğu — modlar arasında değişiyor. */
    gecenSaniye: number,
    /** Tur bitmeden çıkıldı mı — yarım tur rekora ve istatistiğe yazılmıyor. */
    yarim: boolean,
  ) => void
  onCik: () => void
  bildir: BildirimKolu
}) {
  const oyun = oyunBul('aci')

  const [asama, setAsama] = useState<Asama>('tanitim')
  const [yardimAcik, setYardimAcik] = useState(false)

  const [sorular, setSorular] = useState<AciSorusu[]>([])
  const [sira, setSira] = useState(0)
  const [girilen, setGirilen] = useState('')
  const [cevaplar, setCevaplar] = useState<Cevap<AciSorusu>[]>([])
  /** Yanlışlarla aynı sıradaki girdiler; pas ve süre dolduğunda boş. */
  const [yanlisGirdileri, setYanlisGirdileri] = useState<string[]>([])
  const [geriBildirim, setGeriBildirim] = useState<GeriBildirim | null>(null)

  /** Tur nasıl bitti — tur sonu ekranı bunu ayrıca söylüyor. */
  const [elendi, setElendi] = useState<Eleme>(false)
  /** Yardım açıkken sayaç duruyor. */
  const [duraklatilan, setDuraklatilan] = useState(false)
  /**
   * Kaçıncı tur.
   *
   * Tur saatli modlarda sayacı sıfırlayan tek şey bu: soru sırası bir turun
   * ortasında da sıfır olabiliyor (`tur-sayaci.ts`).
   */
  const [turNo, setTurNo] = useState(0)

  const [sonuc, setSonuc] = useState<{ ozet: TurOzeti<AciSorusu>; paslar: boolean[]; yeniRekor: boolean } | null>(
    null,
  )

  const bankaHavuzu = useMemo(() => bankaSorulariniCoz(bankaSorulari), [bankaSorulari])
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
  const cevaplarRef = useRef<Cevap<AciSorusu>[]>([])
  cevaplarRef.current = cevaplar
  const bittiRef = useRef(false)

  const turBaslat = useCallback(() => {
    turBasiRekor.current = istatistik.enIyiDogru
    setTurNo((n) => n + 1)
    turBasladiRef.current = Date.now()
    bittiRef.current = false
    if (zamanlayiciRef.current) clearTimeout(zamanlayiciRef.current)
    setSorular(bankaTuru ? karistir(bankaHavuzu) : aciTuruHazirla(TUR_SORUSU, Math.random, gorulenler))
    setSira(0)
    setGirilen('')
    setCevaplar([])
    setYanlisGirdileri([])
    setGeriBildirim(null)
    setSonuc(null)
    setElendi(false)
    setDuraklatilan(false)
    setAsama('oynaniyor')
  }, [bankaHavuzu, bankaTuru, gorulenler, istatistik.enIyiDogru])

  const turBitir = useCallback(
    (verilenler: Cevap<AciSorusu>[], yarim = false) => {
      if (bittiRef.current) return
      bittiRef.current = true
      const ozet = turOzeti(verilenler)
      setSonuc({
        ozet,
        // Pas ile süre dolması boş girdi üretir; gerçek cevap kaydı ayrımı korur.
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
          soru: acidanBanka(cevap.soru),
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
    if (asama !== 'oynaniyor' || sorular.length === 0) return
    if (sira >= sorular.length) turBitir(cevaplarRef.current)
  }, [asama, sira, sorular.length, turBitir])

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
   * `cevap`: yazılan sayı onaylandı. `sure`: soru saati doldu, cevapsız soru
   * yanlış sayılır. `pas`: pas hakkı kullanıldı — bedelsiz (`Cevap.pas`),
   * yalnızca doğrusu gösterilip geçiliyor.
   */
  const cevapla = useCallback(
    (nasil: 'cevap' | 'sure' | 'pas') => {
      if (asama !== 'oynaniyor' || geriBildirim !== null) return
      const soru = sorular[sira]
      if (!soru) return
      if (nasil === 'cevap' && girilen === '') return
      if (nasil === 'pas' && kalanPas(cevaplarRef.current) <= 0) return

      const pas = nasil === 'pas'
      const yazilan = nasil === 'cevap' ? girilen : ''
      const dogruMu = nasil === 'cevap' && Number(girilen) === soru.cevap
      setCevaplar((onceki) => [...onceki, pas ? { soru, dogruMu, pas } : { soru, dogruMu }])
      if (!dogruMu) setYanlisGirdileri((onceki) => [...onceki, yazilan])
      setGeriBildirim({ dogruMu, pas, girilen: yazilan, soru })
      // Pas bir hata değil: yanlış titreşimi ve sesi yok.
      if (!pas) geriBildir(dogruMu)


      zamanlayiciRef.current = setTimeout(() => {
        setGeriBildirim(null)
        setGirilen('')
        if (!pas && elerMi(dogruMu, bankaTuru, gecerliMod)) {
          setElendi('yanlis')
          turBitir(cevaplarRef.current)
        } else {
          setSira((s) => s + 1)
        }
      }, CEVAP_BEKLEMESI)
    },
    [asama, bankaTuru, geriBildirim, girilen, sira, sorular, turBitir],
  )


  /**
   * Süre dolması cevap vermemekle aynı: soru yanlış sayılıyor (pas hakkı
   * harcanmıyor, pas bedelsiz olduğu için ikisi ayrı).
   *
   * Matematik oyunlarında eleme yok — süre dolunca
   * tur bitmiyor, sıradaki soruya geçiliyor.
   */
  const sureDoldu = useCallback(() => {
    cevapla('sure')
  }, [cevapla])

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
    aktif: asama === 'oynaniyor' && geriBildirim === null && !duraklatilan,
    sure: soruSuresi('aci'),
    anahtar: sira,
    onBitti: sureDoldu,
  })

  const rakamYaz = useCallback((rakam: string) => {
    setGirilen((onceki) => rakamEkle(onceki, rakam, EN_COK_RAKAM))
  }, [])

  const sil = useCallback(() => setGirilen((o) => o.slice(0, -1)), [])

  // Fiziksel klavye: telefonda kullanılmıyor ama tarayıcıda denemeyi mümkün kılıyor.
  useEffect(() => {
    if (asama !== 'oynaniyor' || yardimAcik) return
    const dinleyici = (olay: KeyboardEvent) => {
      if (olay.key >= '0' && olay.key <= '9') rakamYaz(olay.key)
      else if (olay.key === 'Backspace') sil()
      else if (olay.key === 'Enter') cevapla('cevap')
      else return
      olay.preventDefault()
    }
    window.addEventListener('keydown', dinleyici)
    return () => window.removeEventListener('keydown', dinleyici)
  }, [asama, yardimAcik, rakamYaz, sil, cevapla])

  const yardimAc = () => {
    setDuraklatilan(true)
    setYardimAcik(true)
  }

  const yardimKapat = () => {
    setDuraklatilan(false)
    setYardimAcik(false)
  }

  const dogruSayisi = cevaplar.filter((c) => c.dogruMu).length
  const soru = sorular[sira]

  return (
    <>
      <OyunKabugu
        oyunId="aci"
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
          onPas: () => cevapla('pas'),
        }}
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
          soru && (
            <>
              <div className="flex min-h-0 flex-1 flex-col gap-2.5 pt-3">
                {/* Kuralın adı yazmıyor: "Z kuralı" denseydi soru şekli okumadan
                    çözülürdü. Kural tur sonunda, yanlışların yanında çıkıyor. */}
                <div className="golge-kart flex min-h-0 flex-1 flex-col rounded-3xl bg-card px-3 pb-2.5 pt-3">
                  <div className="flex flex-none items-center gap-2 text-[12.5px] font-bold text-muted-foreground">
                    <KoseRabisi durum="calisiyor" />
                    x kaç derece?
                  </div>

                  {/* Şekil boyu sabit değil: tuş takımı ile sayaç ekrandan
                      taşmasın diye kalan yere göre büyüyüp küçülüyor. Alt sınır
                      var, çünkü küçülen bir şekilde açılar okunmuyor. */}
                  <div className="grid min-h-[96px] flex-1 place-items-center">
                    <OyunSekli
                      sekil={aciSekli(soru)}
                      className="mx-auto h-full max-h-[190px] w-auto"
                    />
                  </div>
                </div>

                <CevapAlani
                  girilen={geriBildirim ? geriBildirim.girilen : girilen}
                  durum={
                    geriBildirim
                      ? geriBildirim.pas ? 'pas' : geriBildirim.dogruMu ? 'dogru' : 'yanlis'
                      : 'yaziliyor'
                  }
                  bosYazi={
                    geriBildirim?.pas ? 'pas' : geriBildirim && !geriBildirim.dogruMu ? 'süre doldu' : 'dereceyi yaz'
                  }
                />

                <TusTakimi
                  kilitli={geriBildirim !== null}
                  bosMu={girilen === ''}
                  onRakam={rakamYaz}
                  onSil={sil}
                  onOnayla={() => cevapla('cevap')}
                />
              </div>

              {geriBildirim && (
                <Bildirim
                  iyi={geriBildirim.dogruMu}
                  pas={geriBildirim.pas}
                  baslik={geriBildirim.pas ? 'Pas geçtin' : geriBildirim.dogruMu ? 'Aynen böyle!' : 'Olmadı'}
                  aciklama={
                    geriBildirim.dogruMu
                      ? ACI_KURALI_ADI[geriBildirim.soru.kural]
                      : `— doğrusu ${geriBildirim.soru.cevap}°`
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

export function SonucGorunumu({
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
  sonuc: { ozet: TurOzeti<AciSorusu>; paslar: boolean[]; yeniRekor: boolean }
  /** Yanlışlarla aynı sıradaki girdiler; pas ve süre dolduğunda boş. */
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
      oyunId="aci"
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
      bolumBasligi="Hangi kuralda takıldın"
      bolumAltYazisi="Kuralıyla birlikte — asıl öğrenme burada."
      onTekrar={onTekrar}
      onCik={onCik}
    >
      {ozet.yanlislar.length > 0 && (
        <div className="flex flex-none flex-col gap-2">
          {gorunen.map((yanlis, sira) => (
            <YanlisKarti
              key={`${yanlis.kural}-${yanlis.a}-${sira}`}
              oyunId="aci"
              soru={acidanBanka(yanlis)}
              bildir={bildir}
            >
              <b className="rakam block font-display text-[14px] font-extrabold leading-tight">
                {ACI_KURALI_ADI[yanlis.kural]} · x ={' '}
                <em className="not-italic text-success">{yanlis.cevap}°</em>
              </b>
              <span className="mt-0.5 block text-[11.5px] font-semibold text-muted-foreground">
                {girdiler[sira] ? (
                  <>
                    Sen <s className="rakam text-ikincil">{girdiler[sira]}°</s> yazdın
                  </>
                ) : (
                  sonuc.paslar[sira] ? 'Pas geçtin' : 'Süre doldu'
                )}
              </span>
              <span className="mt-1.5 block border-t border-border pt-1.5 text-[11px] font-semibold leading-snug text-muted-foreground">
                {ACI_ACIKLAMASI[yanlis.kural]}
              </span>
            </YanlisKarti>
          ))}

          {kalan > 0 && <KalanHapi kalan={kalan} />}
        </div>
      )}
    </TurSonu>
  )
}
