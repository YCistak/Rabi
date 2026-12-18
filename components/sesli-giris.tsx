'use client'

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { ArrowUp, ChevronDown, FileSpreadsheet, Mic, Palette, Pause, Trash2, X } from 'lucide-react'
import type { Ayarlar, PuanTuru, Sablon, SoruKaydi, TopluGrup } from '@/lib/types'
import { ALAN_KISA_ADI, secilebilirSablonlar } from '@/lib/sablonlar'
import {
  alanGerekir,
  SEVIYE_SINIFLARI,
  seviyeSablonu,
  varsayilanSeviyeSinifi,
  type SeviyeSinifi,
} from '@/lib/seviye-tespit'
import { dinle, sesIzniIste, sesTanimaDurumu } from '@/lib/ses-tanima'
import { sesliMetniCoz, type SesliDeneme, type SesliKip } from '@/lib/sesli-giris'
import { OTURUM_HAFIZASI } from '@/lib/sesli-cevap-havuzu'
import { TOPLU_GRUP_ADI } from '@/lib/toplu-grup'
import {
  CANLI_COZUM_ARALIGI_MS,
  canliAnlamaCikar,
  canliCozumSec,
  canliSirayiKoru,
  eksikIpucu,
  siraAyniMi,
  taslakBirlestir,
  yanlisYerIpucu,
} from '@/lib/canli-anlama'
import { titret } from '@/lib/titresim'
import { soyleyisSec, yeniTohum } from '@/lib/sesli-acilis-havuzu'
import {
  BOS_BIRIKIM,
  DENEME_ACILIS_SORUSU,
  SEVIYE_ALAN_SORUSU,
  SEVIYE_SINIF_SORUSU,
  denemeTuruDegisti,
  denemeTuruSecildi,
  sohbetAdimi,
  type SohbetBaglami,
  type SohbetBirikimi,
} from '@/lib/sesli-sohbet'
import { useGeriKatmani } from '@/lib/geri'
import { ANAHTARLAR, useYerelDepo } from '@/lib/depo'
import { useGorunurAlan } from '@/lib/gorunur-alan'
import {
  VARSAYILAN_SOHBET_GORUNUMU,
  sohbetGorunumunuCoz,
  type SohbetGorunumu,
} from '@/lib/sohbet-gorunumu'
import { useAsagiKaydirKapat } from '@/lib/asagi-kaydir'
import { cn } from '@/lib/utils'
import { Buton, useKapatmaOnayi } from '@/components/ui'
import { BosKutusu, HataNotu, SayiKutusu, sayiya } from '@/components/ekranlar/soru-takibi'
import { CanliAnlamaKarti, canliPozlariYukle, dersTonlari } from '@/components/canli-anlama-karti'
import {
  KULLANICI_BALON_SINIFI,
  RabiBalonu,
  SohbetGorunumSecici,
  SohbetZeminKatmani,
} from '@/components/sohbet-gorunumu'

export type DenemeBaslangici = {
  sablonId: string
  girisler: Record<string, { dogru: string; yanlis: string }>
  toplu?: Partial<Record<TopluGrup, { dogru: string; yanlis: string }>>
}

/**
 * `sesSuresi` dolu mesaj sesle anlatıldı: balon dikte metnini değil ses mesajı
 * görünümünü çizer (kullanıcı istedi, 2026-12-12: dikte yazısı hiçbir zaman görünmez).
 */
type Mesaj = { id: number; kim: 'rabi' | 'kullanici'; metin: string; sesSuresi?: number }

type DinlemeDurumu = 'bos' | 'hazirlaniyor' | 'dinliyor' | 'bitiriliyor'

type Durum = {
  mesajlar: Mesaj[]
  /** Sohbet boyunca anlatılanların toplamı; özet kartı bunu çizer, "Kaydet" bunu yazar. */
  birikim: SohbetBirikimi
  dinleme: DinlemeDurumu
  /**
   * Bu dinlemede şimdiye kadar söylenen (ara metin). Ekranda gösterilmez: yazı
   * kutusundaki taslakla birlikte çözülüp canlı anlama kartını besler, dinleme
   * durunca taslağa eklenir (kullanıcı kararı, 2026-12-11).
   */
  araMetin: string
  /** Henüz düşmemiş Rabi cevabı sayısı; sıfırdan büyükken "yazıyor" noktaları görünür. */
  bekleyenCevap: number
}

/** Mikrofon düğmesi yalnız `var` iken görünür; ses yoksa ya da izin reddedildiyse sohbet yazıyla sürer. */
type SesDurumu = 'bilinmiyor' | 'var' | 'yok'

/** Rabi'nin cevabından önceki kısa "yazıyor" beklemesi: cevap anında düşünce mesaj gözden kaçıyordu. */
const YAZIYOR_SURESI_MS = 450

/** Listenin sonuna bu kadar yakınsa yeni mesajda aşağı kaydırılır; daha yukarıdaysa kullanıcı okuyordur. */
const SONA_YAKIN_PX = 96

/**
 * Yazı kutusu 1–4 satır büyür: 4 × 22px satır + 22px iç boşluk (tek satırda 44px düğmelerle hizalı).
 * Kutunun `max-h-[110px]` sınıfıyla birlikte değişir.
 */
const YAZI_KUTUSU_EN_YUKSEK_PX = 110

const DALGA_BOYLARI = [8, 16, 24, 14, 28, 19, 26, 12, 22, 17, 25, 15, 20, 11, 18, 9]

/**
 * Dinlerken anlaşılamayan parça ipucu, konuşma bu kadar durulunca görünür:
 * cümle yarımken ("Türkçe 20…") ipucu her ara metinde yanıp sönüyordu.
 */
const IPUCU_BEKLEMESI_MS = 1200

/** İzin reddinde: Android iki retten sonra istemi bir daha göstermiyor, yolu söylenir. */
const IZIN_YOK_MESAJI = "Mikrofon izni yok. Telefonun ayarlarından açabilirsin; şimdilik yazarak anlat."

const SEVIYE_ALAN_SECENEKLERI: readonly { id: PuanTuru; ad: string }[] = [
  { id: 'say', ad: 'Sayısal' },
  { id: 'ea', ad: 'Eşit Ağırlık' },
  { id: 'soz', ad: 'Sözel' },
  { id: 'dil', ad: 'Dil' },
]

function netMetniYaz(deger: number): string {
  return String(deger).replace('.', ',')
}

/** Sesle gönderilen mesajın balonu: dikte metni yerine dalga ve süre. */
function SesMesajiGorunumu({ saniye }: { saniye: number }) {
  return (
    <div className="flex items-center gap-2 py-0.5">
      <span className="sr-only">Sen: sesli mesaj, {sureMetni(saniye)}</span>
      <Mic size={16} strokeWidth={2.4} aria-hidden className="shrink-0" />
      <span aria-hidden className="flex h-5 items-center gap-[2.5px]">
        {DALGA_BOYLARI.slice(0, 14).map((boy, n) => (
          <span
            key={n}
            className="w-[3px] shrink-0 rounded-full bg-current opacity-80"
            style={{ height: Math.max(4, Math.round(boy * 0.65)) }}
          />
        ))}
      </span>
      <span aria-hidden className="rakam shrink-0 text-[12.5px] font-extrabold">
        {sureMetni(saniye)}
      </span>
    </div>
  )
}

function sureMetni(saniye: number): string {
  const dk = Math.floor(saniye / 60)
  const sn = saniye % 60
  return `${dk}:${String(sn).padStart(2, '0')}`
}

function denemedenBaslangic(deneme: SesliDeneme): DenemeBaslangici {
  const girisler: Record<string, { dogru: string; yanlis: string }> = {}
  for (const d of deneme.dersler) {
    girisler[d.dersId] = { dogru: String(d.dogru), yanlis: String(d.yanlis) }
  }
  const toplu: Partial<Record<TopluGrup, { dogru: string; yanlis: string }>> = {}
  for (const sonuc of deneme.toplu ?? []) {
    toplu[sonuc.grup] = { dogru: String(sonuc.dogru), yanlis: String(sonuc.yanlis) }
  }
  return {
    sablonId: deneme.sablonId,
    girisler,
    ...(Object.keys(toplu).length > 0 ? { toplu } : {}),
  }
}

/** Tarayıcı yazı kutusunu içeriğe göre kendisi büyütebiliyor mu (`field-sizing: content`). */
function alanBoyuDesteklenirMi(): boolean {
  return typeof CSS !== 'undefined' && typeof CSS.supports === 'function' && CSS.supports('field-sizing', 'content')
}

function hareketAzaltilmisMi(): boolean {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true
  )
}

function RabiAvatari({ gizli = false, buyuk = false }: { gizli?: boolean; buyuk?: boolean }) {
  return (
    <span
      aria-hidden
      className={cn(
        'inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-primary/20 bg-primary-soft',
        buyuk ? 'size-[46px]' : 'size-[32px]',
        gizli && 'invisible',
      )}
    >
      {/* Kulak ucundan omza kırpım (`tavsan-tam.png`'den): yalnız yüz dar ve sıkışık duruyordu. */}
      <img
        src="/tavsan-avatar.png"
        alt=""
        width={176}
        height={176}
        draggable={false}
        className="size-full translate-y-[3%] object-contain"
      />
    </span>
  )
}

function CevrimiciYazisi() {
  return (
    <p className="inline-flex items-center gap-1.5 text-[12.5px] font-bold text-success">
      <span aria-hidden className="size-2 rounded-full bg-success-dolu" />
      Çevrimiçi
    </p>
  )
}

/**
 * Soru Takibi'nin "Rabi'ye anlat" alt sayfası: Rabi ile kısa bir sohbet.
 *
 * Kullanıcı yazarak ya da dikte ederek anlatır; her mesaj `sohbetAdimi` (`sesliMetniCoz`) ile
 * çözülüp birikime eklenir, Rabi kurallı kısa cevaplar verir (`lib/sesli-sohbet.ts`,
 * yapay zekâ ve ağ yok). Kullanıcı özet kartından "Kaydet" demeden yerel depoya
 * hiçbir şey yazılmaz (`docs/kurallar/sesli-giris.md`).
 */
type TemelProps = {
  sablonlar: Sablon[]
  ayarlar: Ayarlar
  gunEtiketi?: string
  kayitHatasi?: string
  hedefeKalan?: number | null
  /** Pencere mikrofon düğmesinden açıldı: ikinci dokunuş beklemeden dinlemeye başlar. */
  hemenDinle?: boolean
  onKapat: () => void
}

type SoruKipiProps = TemelProps & {
  kip: 'soru'
  onSorulariKaydet: (sorular: SoruKaydi[]) => boolean | void
  onDenemeAc?: (baslangic: DenemeBaslangici) => void
}

type DenemeKipiProps = TemelProps & {
  kip: 'deneme'
  onDenemeAc: (baslangic: DenemeBaslangici) => void
  onSorulariKaydet?: (sorular: SoruKaydi[]) => boolean | void
}

export type SesliGirisSayfasiProps = SoruKipiProps | DenemeKipiProps

export function SesliGirisSayfasi(props: SesliGirisSayfasiProps) {
  const {
    kip,
    sablonlar,
    ayarlar,
    gunEtiketi,
    kayitHatasi,
    hedefeKalan = null,
    hemenDinle = false,
    onKapat,
    onSorulariKaydet,
    onDenemeAc,
  } = props

  /*
    Açılış/davet söyleyişleri için tohum: pencere açılırken bir kez seçilir,
    sohbet boyunca sabit kalır (Rabi her sohbette başka söylesin ama render'da
    metin titremesin). Seçim `lib/sesli-acilis-havuzu.ts`te saf ve testli.
  */
  const [tohum] = useState(yeniTohum)

  const [durum, setDurum] = useState<Durum>(() => ({
    mesajlar: [
      {
        id: 0,
        kim: 'rabi',
        metin: soyleyisSec(kip === 'deneme' ? 'denemeAcilis' : 'soruAcilis', tohum),
      },
    ],
    birikim: BOS_BIRIKIM,
    dinleme: 'bos',
    araMetin: '',
    bekleyenCevap: 0,
  }))
  const [seciliSablonId, setSeciliSablonId] = useState<string | null>(null)
  type SeviyeSecimAsamasi =
    | null
    | { adim: 'sinif' }
    | { adim: 'alan'; sinif: SeviyeSinifi }

  const [seviyeSecimAsamasi, setSeviyeSecimAsamasi] = useState<SeviyeSecimAsamasi>(null)
  const [seciliSeviye, setSeciliSeviye] = useState<{ sinif: SeviyeSinifi; alan?: PuanTuru } | null>(null)
  const [ciplerAcik, setCiplerAcik] = useState(kip === 'deneme')
  const [sesDurumu, setSesDurumu] = useState<SesDurumu>('bilinmiyor')
  const [yazi, setYazi] = useState('')
  /*
    Dikte edilen ama gönderilmemiş söz. Yazı kutusuna düşmez, hiçbir yerde
    görünmez (kullanıcı istedi, 2026-12-12): kullanıcı yalnız Rabi'nin anladığı
    kartı ve ses taslağı çubuğunu görür; düzeltme sesle ya da kartta yapılır.
  */
  const [sesTaslagi, setSesTaslagi] = useState('')
  /** Ses taslağındaki toplam konuşma süresi (sn); duraklatıp devam edince birikir. */
  const [sesTaslagiSuresi, setSesTaslagiSuresi] = useState(0)
  const saniyeRef = useRef(0)
  const [saniye, setSaniye] = useState(0)
  /** Özet kartında sayılarını düzeltmek için açılmış ders satırı. */
  const [acikDers, setAcikDers] = useState<string | null>(null)

  const etkinRef = useRef(true)
  const oturumSurumuRef = useRef(0)
  const oturumRef = useRef<{ durdur: () => void } | null>(null)
  const sonAraMetinRef = useRef('')
  /** Dinleme "Duraklat"la mı bitti (yazı kutusuna odaklanılır) yoksa sessizlikte kendiliğinden mi. */
  const kullaniciDuraklattiRef = useRef(false)
  /** Uygulama arka plana geçince dinleme sessizce kapatıldı: titreşim ve odak yok. */
  const arkaPlandaDurduRef = useRef(false)
  const mesajKimligiRef = useRef(1)
  /** Kullanıcının kaçıncı mesajı (0'dan); `sohbetAdimi` cevabı buna göre çeşitlendirir. */
  const kullaniciSirasiRef = useRef(0)
  /** Birikimin anlık kopyası: cevap hesabı aynı tıklamada güncel birikimi okumalı. */
  const birikimRef = useRef<SohbetBirikimi>(BOS_BIRIKIM)
  /** Önceki mesajdan kalan bağlam: "matematik" → "40" gibi kısa takip mesajı buna bağlanır. */
  const baglamRef = useRef<SohbetBaglami>(null)
  /** Rabi'nin son cevabı: bir sonraki cevap aynı açılışla ya da aynı cümleyle başlamaz. */
  const sonRabiCevabiRef = useRef<readonly string[]>([])
  /** Rabi'nin bu oturumdaki son cevapları (oturum hafızası): uzun sohbette de aynı cümle yeniden gelmez. */
  const rabiGecmisiRef = useRef<readonly (readonly string[])[]>([])
  const zamanlayicilarRef = useRef<number[]>([])
  const listeRef = useRef<HTMLDivElement | null>(null)
  const sonaYakinRef = useRef(true)
  /** Liste son sona dönüşten beri kullanıcı eliyle kaydırıldı mı (`listeKaydirildi`). */
  const kullaniciKaydirdiRef = useRef(false)
  const yaziKutusuRef = useRef<HTMLTextAreaElement | null>(null)
  /** Balonun altındaki saat: mesaj ilk çizildiğinde yazılır, sonra sabit kalır. */
  const saatlerRef = useRef(new Map<number, string>())

  const [gorunumHam, setGorunumHam] = useYerelDepo<SohbetGorunumu>(
    ANAHTARLAR.sohbetGorunumu,
    VARSAYILAN_SOHBET_GORUNUMU,
  )
  const gorunum = sohbetGorunumunuCoz(gorunumHam)
  const [seciciAcik, setSeciciAcik] = useState(false)
  /** Katmanın kendisi: görünür alan değişince yeri aynı karede yazılır (`useGorunurAlan`). */
  const katmanRef = useRef<HTMLDivElement | null>(null)
  const gorunurAlan = useGorunurAlan(katmanRef)

  const seciliSablonIdRef = useRef<string | null>(seciliSablonId)
  seciliSablonIdRef.current = seciliSablonId
  const oncekiTurKimligiRef = useRef<string | null>(null)

  /*
    Seviye tespit tür satırında tek kimlik (`okul`) taşıyor ama Yeni Deneme
    ekranında öğrencinin sınıfına/alanına ait ders listesini açıyor. Burada da
    kullanıcının seçtiği sınıf ve alana ait seviye şablonunu çözücüye veriyoruz.
  */
  const cozucuSablonlari = useMemo(() => {
    const temel = secilebilirSablonlar(sablonlar, ayarlar.buYilSinif, ayarlar.puanTuru)
    const sinif = seciliSeviye?.sinif ?? varsayilanSeviyeSinifi(ayarlar.buYilSinif)
    const alan = seciliSeviye?.alan ?? ayarlar.puanTuru ?? 'say'
    const aktifSeviye = seviyeSablonu(sablonlar, sinif, alan)
    const idler = new Set(temel.map((s) => s.id))
    return idler.has(aktifSeviye.id) ? temel : [...temel, aktifSeviye]
  }, [sablonlar, ayarlar.buYilSinif, ayarlar.puanTuru, seciliSeviye])

  const secenekler = useMemo(
    () => secilebilirSablonlar(sablonlar, ayarlar.buYilSinif, ayarlar.puanTuru),
    [sablonlar, ayarlar.buYilSinif, ayarlar.puanTuru],
  )

  const seciliSablonAd = useMemo(() => {
    if (!seciliSablonId) return null
    if (seciliSeviye) {
      const { sinif, alan } = seciliSeviye
      return alanGerekir(sinif) && alan
        ? `Seviye Tespit · ${sinif} · ${ALAN_KISA_ADI[alan]}`
        : `Seviye Tespit · ${sinif}`
    }
    const bulunan =
      cozucuSablonlari.find((s) => s.id === seciliSablonId) ??
      sablonlar.find((s) => s.id === seciliSablonId)
    return bulunan?.ad ?? seciliSablonId
  }, [seciliSablonId, seciliSeviye, cozucuSablonlari, sablonlar])

  /** Deneme kipinde tür seçilmeden yazı kutusu ve mikrofon pasif kalır. */
  const turSecilmedi = kip === 'deneme' && seciliSablonId === null

  const cozucuRef = useRef({
    sablonlar: cozucuSablonlari,
    varsayilanSablonId: ayarlar.varsayilanSablonId,
  })
  cozucuRef.current = {
    sablonlar: cozucuSablonlari,
    varsayilanSablonId: ayarlar.varsayilanSablonId,
  }
  const hedefeKalanRef = useRef(hedefeKalan)
  hedefeKalanRef.current = hedefeKalan

  const oturumuTemizle = useCallback(() => {
    oturumSurumuRef.current += 1
    oturumRef.current?.durdur()
    oturumRef.current = null
  }, [])

  const kapat = useCallback(() => {
    oturumuTemizle()
    onKapat()
  }, [oturumuTemizle, onKapat])

  useGeriKatmani(true, kapat)
  const kaydir = useAsagiKaydirKapat(kapat)

  const birikimiYaz = useCallback((yeni: SohbetBirikimi) => {
    birikimRef.current = yeni
    setDurum((onceki) => ({ ...onceki, birikim: yeni }))
  }, [])

  const rabiSoylesin = useCallback((metinler: string[]) => {
    setDurum((onceki) => {
      // Rabi'nin sohbetteki son mesajını bul
      let sonRabiMetni: string | null = null
      for (let i = onceki.mesajlar.length - 1; i >= 0; i--) {
        if (onceki.mesajlar[i].kim === 'rabi') {
          sonRabiMetni = onceki.mesajlar[i].metin.trim()
          break
        }
      }

      const eklenecekler: Mesaj[] = []
      let sonEklenen = sonRabiMetni

      for (const ham of metinler) {
        const metin = ham.trim()
        // Rabi'nin son balonu aynı metinse mükerrer hata/bilgi balonunu tekrar ekleme
        if (!metin || metin === sonEklenen) continue
        eklenecekler.push({
          id: mesajKimligiRef.current++,
          kim: 'rabi' as const,
          metin,
        })
        sonEklenen = metin
      }

      if (eklenecekler.length === 0) return onceki

      return {
        ...onceki,
        mesajlar: [...onceki.mesajlar, ...eklenecekler],
      }
    })
  }, [])

  /** Bileşende üretilen Rabi cevabı (tür çipi) da oturum hafızasına girer. */
  const rabiCevabiniHatirla = (cevap: readonly string[]) => {
    sonRabiCevabiRef.current = cevap
    rabiGecmisiRef.current = [...rabiGecmisiRef.current, cevap].slice(-OTURUM_HAFIZASI)
  }

  const turSec = (yeniId: string, yeniAd: string) => {
    const oncekiId = oncekiTurKimligiRef.current ?? seciliSablonIdRef.current
    oncekiTurKimligiRef.current = yeniId
    seciliSablonIdRef.current = yeniId
    setSeciliSablonId(yeniId)
    setSeciliSeviye(null)
    setSeviyeSecimAsamasi(null)
    setCiplerAcik(false)

    // Kullanıcı balonu ekle
    const kullaniciMesajId = mesajKimligiRef.current++
    setDurum((onceki) => ({
      ...onceki,
      mesajlar: [...onceki.mesajlar, { id: kullaniciMesajId, kim: 'kullanici', metin: yeniAd }],
      bekleyenCevap: onceki.bekleyenCevap + 1,
    }))
    sonaYakinRef.current = true

    let rabiMetni: string
    const oncekiSonucVar =
      birikimRef.current.deneme !== null &&
      (birikimRef.current.deneme.dersler.length > 0 ||
        (birikimRef.current.deneme.toplu !== undefined && birikimRef.current.deneme.toplu.length > 0) ||
        birikimRef.current.deneme.toplamNet !== null)

    if (oncekiId !== null && oncekiId !== yeniId) {
      // Tür değişti: birikmiş deneme sonuçları sıfırlanır
      birikimiYaz({ ...birikimRef.current, deneme: null })
      baglamRef.current = null
      rabiMetni = denemeTuruDegisti(yeniAd, oncekiSonucVar, kullaniciSirasiRef.current, rabiGecmisiRef.current)
    } else {
      // Sıra günden gelir: her oturumda aynı tür için hep aynı cümle çıkmasın.
      rabiMetni = denemeTuruSecildi(yeniAd, new Date().getDate(), rabiGecmisiRef.current)
    }
    rabiCevabiniHatirla([rabiMetni])

    const zamanlayici = window.setTimeout(() => {
      zamanlayicilarRef.current = zamanlayicilarRef.current.filter((z) => z !== zamanlayici)
      if (!etkinRef.current) return
      setDurum((onceki) => ({
        ...onceki,
        mesajlar: [
          ...onceki.mesajlar,
          { id: mesajKimligiRef.current++, kim: 'rabi', metin: rabiMetni },
        ],
        bekleyenCevap: Math.max(0, onceki.bekleyenCevap - 1),
      }))
    }, YAZIYOR_SURESI_MS)
    zamanlayicilarRef.current.push(zamanlayici)
  }

  const seviyeTamamla = (sinif: SeviyeSinifi, alan: PuanTuru) => {
    const oncekiId = oncekiTurKimligiRef.current
    const hedefSablon = seviyeSablonu(sablonlar, sinif, alan)
    const yeniId = hedefSablon.id

    oncekiTurKimligiRef.current = yeniId
    seciliSablonIdRef.current = yeniId
    setSeciliSablonId(yeniId)
    setSeciliSeviye({ sinif, ...(alanGerekir(sinif) ? { alan } : {}) })
    setSeviyeSecimAsamasi(null)
    setCiplerAcik(false)

    setDurum((onceki) => ({
      ...onceki,
      bekleyenCevap: onceki.bekleyenCevap + 1,
    }))
    sonaYakinRef.current = true

    const alanMetni = alanGerekir(sinif) ? ` ${alan === 'ea' ? 'Eşit Ağırlık' : ALAN_KISA_ADI[alan]}` : ''
    const turAdi = `${sinif}. sınıf${alanMetni} seviye tespit`

    let rabiMetni: string
    const oncekiSonucVar =
      birikimRef.current.deneme !== null &&
      (birikimRef.current.deneme.dersler.length > 0 ||
        (birikimRef.current.deneme.toplu !== undefined && birikimRef.current.deneme.toplu.length > 0) ||
        birikimRef.current.deneme.toplamNet !== null)

    if (oncekiId !== null && oncekiId !== yeniId) {
      birikimiYaz({ ...birikimRef.current, deneme: null })
      baglamRef.current = null
      rabiMetni = denemeTuruDegisti(turAdi, oncekiSonucVar, kullaniciSirasiRef.current, rabiGecmisiRef.current)
    } else {
      rabiMetni = denemeTuruSecildi(turAdi, new Date().getDate(), rabiGecmisiRef.current)
    }
    rabiCevabiniHatirla([rabiMetni])

    const zamanlayici = window.setTimeout(() => {
      zamanlayicilarRef.current = zamanlayicilarRef.current.filter((z) => z !== zamanlayici)
      if (!etkinRef.current) return
      setDurum((onceki) => ({
        ...onceki,
        mesajlar: [
          ...onceki.mesajlar,
          { id: mesajKimligiRef.current++, kim: 'rabi', metin: rabiMetni },
        ],
        bekleyenCevap: Math.max(0, onceki.bekleyenCevap - 1),
      }))
    }, YAZIYOR_SURESI_MS)
    zamanlayicilarRef.current.push(zamanlayici)
  }

  const seviyeSeciminiBaslat = () => {
    // Tür boşalıyor: mikrofon türsüz açık kalmasın. Dinleniyorsa Duraklat gibi
    // biter (söylenen kutuya düşer); hazırlanıyorsa `dinlemeyiBaslat` türü yeniden denetler.
    if (durum.dinleme === 'dinliyor') dinlemeyiDuraklat()
    oncekiTurKimligiRef.current = seciliSablonIdRef.current
    seciliSablonIdRef.current = null
    setSeciliSablonId(null)
    setSeciliSeviye(null)
    setSeviyeSecimAsamasi({ adim: 'sinif' })

    const kullaniciMesajId = mesajKimligiRef.current++
    setDurum((onceki) => ({
      ...onceki,
      mesajlar: [
        ...onceki.mesajlar,
        { id: kullaniciMesajId, kim: 'kullanici', metin: 'Seviye Tespit' },
      ],
      bekleyenCevap: onceki.bekleyenCevap + 1,
    }))
    sonaYakinRef.current = true

    const zamanlayici = window.setTimeout(() => {
      zamanlayicilarRef.current = zamanlayicilarRef.current.filter((z) => z !== zamanlayici)
      if (!etkinRef.current) return
      setDurum((onceki) => ({
        ...onceki,
        mesajlar: [
          ...onceki.mesajlar,
          { id: mesajKimligiRef.current++, kim: 'rabi', metin: soyleyisSec('seviyeSinif', tohum) },
        ],
        bekleyenCevap: Math.max(0, onceki.bekleyenCevap - 1),
      }))
    }, YAZIYOR_SURESI_MS)
    zamanlayicilarRef.current.push(zamanlayici)
  }

  const seviyeSinifSec = (secilenSinif: SeviyeSinifi) => {
    const kullaniciMesajId = mesajKimligiRef.current++
    const sinifEtiketi = `${secilenSinif}. sınıf`

    const alanSorulmali = alanGerekir(secilenSinif) && ayarlar.puanTuru === null

    if (alanSorulmali) {
      setSeviyeSecimAsamasi({ adim: 'alan', sinif: secilenSinif })
      setDurum((onceki) => ({
        ...onceki,
        mesajlar: [
          ...onceki.mesajlar,
          { id: kullaniciMesajId, kim: 'kullanici', metin: sinifEtiketi },
        ],
        bekleyenCevap: onceki.bekleyenCevap + 1,
      }))
      sonaYakinRef.current = true

      const zamanlayici = window.setTimeout(() => {
        zamanlayicilarRef.current = zamanlayicilarRef.current.filter((z) => z !== zamanlayici)
        if (!etkinRef.current) return
        setDurum((onceki) => ({
          ...onceki,
          mesajlar: [
            ...onceki.mesajlar,
            { id: mesajKimligiRef.current++, kim: 'rabi', metin: soyleyisSec('seviyeAlan', tohum) },
          ],
          bekleyenCevap: Math.max(0, onceki.bekleyenCevap - 1),
        }))
      }, YAZIYOR_SURESI_MS)
      zamanlayicilarRef.current.push(zamanlayici)
    } else {
      const alan = alanGerekir(secilenSinif) ? ayarlar.puanTuru! : (ayarlar.puanTuru ?? 'say')
      setDurum((onceki) => ({
        ...onceki,
        mesajlar: [
          ...onceki.mesajlar,
          { id: kullaniciMesajId, kim: 'kullanici', metin: sinifEtiketi },
        ],
      }))
      sonaYakinRef.current = true
      seviyeTamamla(secilenSinif, alan)
    }
  }

  const seviyeAlanSec = (sinif: SeviyeSinifi, alan: PuanTuru, alanAdi: string) => {
    const kullaniciMesajId = mesajKimligiRef.current++
    setDurum((onceki) => ({
      ...onceki,
      mesajlar: [
        ...onceki.mesajlar,
        { id: kullaniciMesajId, kim: 'kullanici', metin: alanAdi },
      ],
    }))
    sonaYakinRef.current = true
    seviyeTamamla(sinif, alan)
  }

  /** Kullanıcı mesajını sohbete ekler, birikime işler ve kısa bir beklemeyle Rabi'yi cevaplatır. */
  const mesajGonder = useCallback(
    (ham: string, sesSuresi?: number) => {
      const metin = ham.trim()
      if (!metin) return
      if (kip === 'deneme' && seciliSablonIdRef.current === null) return
      const sira = kullaniciSirasiRef.current++
      // Akışın tamamı saf `sohbetAdimi`nda (lib/sesli-sohbet.ts); burada yalnız durum taşınır.
      const adim = sohbetAdimi(
        { birikim: birikimRef.current, baglam: baglamRef.current, oncekiCevap: sonRabiCevabiRef.current, gecmis: rabiGecmisiRef.current },
        metin,
        {
          sablonlar: cozucuRef.current.sablonlar,
          varsayilanSablonId: seciliSablonIdRef.current ?? cozucuRef.current.varsayilanSablonId,
          kip,
          mesajSirasi: sira,
          gunlukHedefeKalan: hedefeKalanRef.current,
        },
      )
      const cevap = adim.cevap
      baglamRef.current = adim.durum.baglam
      sonRabiCevabiRef.current = cevap
      rabiGecmisiRef.current = adim.durum.gecmis ?? []

      const yeniBirikim = adim.durum.birikim
      birikimRef.current = yeniBirikim
      sonaYakinRef.current = true
      setDurum((onceki) => ({
        ...onceki,
        mesajlar: [
          ...onceki.mesajlar,
          { id: mesajKimligiRef.current++, kim: 'kullanici', metin, sesSuresi },
        ],
        birikim: yeniBirikim,
        bekleyenCevap: onceki.bekleyenCevap + 1,
      }))

      const zamanlayici = window.setTimeout(() => {
        zamanlayicilarRef.current = zamanlayicilarRef.current.filter((z) => z !== zamanlayici)
        if (!etkinRef.current) return
        setDurum((onceki) => ({
          ...onceki,
          mesajlar: [
            ...onceki.mesajlar,
            ...cevap.map((m) => ({ id: mesajKimligiRef.current++, kim: 'rabi' as const, metin: m })),
          ],
          bekleyenCevap: Math.max(0, onceki.bekleyenCevap - 1),
        }))
      }, YAZIYOR_SURESI_MS)
      zamanlayicilarRef.current.push(zamanlayici)
    },
    [kip],
  )

  /** Dinlemede söyleneni gizli ses taslağının sonuna ekler; gönderilmez, gösterilmez. */
  const taslagaEkle = useCallback((soylenen: string) => {
    // Bu oturumun süresi, söz boş olsa da taslağa eklenmez: boş kayıt ses mesajı olmaz.
    const sure = saniyeRef.current
    saniyeRef.current = 0
    if (!soylenen.trim()) return
    setSesTaslagi((o) => taslakBirlestir(o, soylenen))
    setSesTaslagiSuresi((o) => o + Math.max(1, sure))
  }, [])

  const dinlemeyiBaslat = useCallback(async () => {
    if (kip === 'deneme' && seciliSablonIdRef.current === null) return
    // Önceki oturum hâlâ açıksa söyledikleri kaybolmasın: sürüm artınca onun sonucu yok sayılır.
    if (oturumRef.current) taslagaEkle(sonAraMetinRef.current)
    oturumuTemizle()
    // Kutu çubuktan sökülmeden klavye kapansın (açık klavyeyle sökülünce bazı Android klavyeleri asılı kalıyor).
    yaziKutusuRef.current?.blur()
    kullaniciDuraklattiRef.current = false
    arkaPlandaDurduRef.current = false
    const buSurum = oturumSurumuRef.current
    const gecerli = () => etkinRef.current && oturumSurumuRef.current === buSurum
    const bosaDon = () => setDurum((o) => ({ ...o, dinleme: 'bos', araMetin: '' }))
    sonAraMetinRef.current = ''
    setDurum((o) => ({ ...o, dinleme: 'hazirlaniyor', araMetin: '' }))

    const uygunluk = await sesTanimaDurumu()
    if (!gecerli()) return

    if (uygunluk === 'yok') {
      // Ses tanıma yoksa sohbet yalnız yazıyla sürer; klavye açılsın.
      setSesDurumu('yok')
      bosaDon()
      yaziKutusuRef.current?.focus()
      return
    }

    if (uygunluk === 'izin-yok') {
      const verildi = await sesIzniIste()
      if (!gecerli()) return
      if (!verildi) {
        setSesDurumu('yok')
        bosaDon()
        rabiSoylesin([IZIN_YOK_MESAJI])
        window.requestAnimationFrame(() => yaziKutusuRef.current?.focus())
        return
      }
    }

    // İzin/durum beklenirken başlıktan Seviye Tespit'e geçilmiş olabilir: türsüz dinleme açılmaz.
    if (kip === 'deneme' && seciliSablonIdRef.current === null) {
      bosaDon()
      return
    }

    setSesDurumu('var')
    // İzin/durum beklenirken uygulama arka plana geçtiyse mikrofon orada açılmaz.
    if (typeof document !== 'undefined' && document.hidden) {
      bosaDon()
      return
    }
    setDurum((o) => ({ ...o, dinleme: 'dinliyor', araMetin: '' }))
    titret()

    const oturum = dinle({
      onKismi: (metin) => {
        if (!gecerli()) return
        sonAraMetinRef.current = metin
        setDurum((o) => (o.dinleme === 'bos' ? o : { ...o, araMetin: metin }))
      },
    })
    oturumRef.current = oturum

    try {
      const bitenMetin = await oturum.bitti
      if (!gecerli()) return
      oturumRef.current = null
      // Durdurunca ya da sessizlikte kapanınca söylenen kutuya düşer, gitmez:
      // kullanıcı düzeltir, mikrofonla devam eder ya da gönderir.
      const soylenen = bitenMetin.trim() || sonAraMetinRef.current.trim()
      sonAraMetinRef.current = ''
      // Duraklat'ta titreşim dokunuşta verildi; sessizlikte kendiliğinden kapanınca burada.
      if (!kullaniciDuraklattiRef.current && !arkaPlandaDurduRef.current) titret()
      taslagaEkle(soylenen)
      bosaDon()
    } catch (yakalanan) {
      if (!gecerli()) return
      oturumRef.current = null
      taslagaEkle(sonAraMetinRef.current)
      sonAraMetinRef.current = ''
      bosaDon()
      const mesaj = yakalanan instanceof Error ? yakalanan.message : ''
      const kucuk = mesaj.toLocaleLowerCase('tr-TR')
      // Yalnız gerçek ret ("Mikrofon izni verilmedi."): geçici başlatma hatası mikrofonu gizlemesin.
      if (kucuk.includes('izni')) {
        setSesDurumu('yok')
        rabiSoylesin([IZIN_YOK_MESAJI])
        window.requestAnimationFrame(() => yaziKutusuRef.current?.focus())
        return
      }
      if (
        kucuk.includes('internet') ||
        kucuk.includes('çalışmıyor') ||
        kucuk.includes('calismiyor')
      ) {
        setSesDurumu('yok')
        rabiSoylesin([mesaj])
        window.requestAnimationFrame(() => yaziKutusuRef.current?.focus())
        return
      }
      if (mesaj === '' || kucuk.includes('anlaşılamadı')) {
        rabiSoylesin(['Duyamadım. Tekrar söyle ya da yaz.'])
        return
      }
      rabiSoylesin([mesaj])
    }
  }, [kip, oturumuTemizle, taslagaEkle, rabiSoylesin])

  // Açılışta dinleme kendiliğinden başlamaz; ses tanıma desteği sessizce sorgulanır.
  useEffect(() => {
    etkinRef.current = true
    let iptal = false
    sesTanimaDurumu().then((sonuc) => {
      if (!iptal) {
        setSesDurumu(sonuc === 'yok' ? 'yok' : 'var')
      }
    })
    return () => {
      iptal = true
      etkinRef.current = false
      oturumuTemizle()
      for (const z of zamanlayicilarRef.current) window.clearTimeout(z)
      zamanlayicilarRef.current = []
    }
  }, [oturumuTemizle])

  // Dinleme süresi sayacı.
  useEffect(() => {
    if (durum.dinleme !== 'dinliyor') {
      if (durum.dinleme === 'hazirlaniyor') setSaniye(0)
      return
    }
    const baslangic = Date.now()
    setSaniye(0)
    saniyeRef.current = 0
    const aralik = window.setInterval(() => {
      const gecen = Math.floor((Date.now() - baslangic) / 1000)
      saniyeRef.current = gecen
      setSaniye(gecen)
    }, 500)
    return () => window.clearInterval(aralik)
  }, [durum.dinleme])

  // Yeni mesajda listenin sonuna kay; kullanıcı yukarıda okuyorsa zorla çekme.
  useEffect(() => {
    const liste = listeRef.current
    if (!liste || !sonaYakinRef.current) return
    // Yumuşak kayma ara karelerde sondan uzak görünür; bayrağı düşürmesin (`listeKaydirildi`).
    kullaniciKaydirdiRef.current = false
    liste.scrollTo({ top: liste.scrollHeight, behavior: hareketAzaltilmisMi() ? 'auto' : 'smooth' })
  }, [durum.mesajlar.length, durum.bekleyenCevap, durum.birikim, ciplerAcik])

  // Özet kartında açılan ders satırı (sayı kutuları) görünür alana gelsin.
  useEffect(() => {
    if (acikDers === null) return
    const kare = window.requestAnimationFrame(() => {
      listeRef.current
        ?.querySelector('[data-acik-ders]')
        ?.scrollIntoView({ block: 'nearest', behavior: hareketAzaltilmisMi() ? 'auto' : 'smooth' })
    })
    return () => window.cancelAnimationFrame(kare)
  }, [acikDers])

  /*
    Liste kısalınca (klavye açıldı, yazı kutusu büyüdü) son mesajlar yerinde
    kalsın: kullanıcı sondaysa yeniden sona yaslanır. Mesajlar alttan dizildiği
    için klavye üstten keser, alttaki son konuşma görünür kalır.
  */
  useEffect(() => {
    const liste = listeRef.current
    if (!liste || typeof ResizeObserver === 'undefined') return
    const gozlemci = new ResizeObserver(() => {
      if (sonaYakinRef.current) liste.scrollTop = liste.scrollHeight
    })
    gozlemci.observe(liste)
    return () => gozlemci.disconnect()
  }, [])

  /*
    "Sondayım" bayrağını yalnız kullanıcının kaydırması düşürür. Kodun başlattığı
    yumuşak kayma ve klavyeyle kısalan liste ara karelerde sondan uzak görünüp
    bayrağı düşürüyordu; sonraki cevapta liste aşağı inmiyor, son mesaj klavyenin
    altında kalıyordu. Kullanıcı listeye dokununca / tekerleği çevirince sayılır,
    sona dönünce sıfırlanır.
  */
  const listeKaydirildi = () => {
    const liste = listeRef.current
    if (!liste) return
    const uzaklik = liste.scrollHeight - liste.scrollTop - liste.clientHeight
    if (uzaklik < SONA_YAKIN_PX) {
      sonaYakinRef.current = true
      if (uzaklik < 2) kullaniciKaydirdiRef.current = false
    } else if (kullaniciKaydirdiRef.current) {
      sonaYakinRef.current = false
    }
  }
  const kullaniciKaydiriyor = () => {
    kullaniciKaydirdiRef.current = true
  }

  /*
    Yazı kutusu içeriğe göre 1–4 satır büyür, sonra kendi içinde kayar. Büyümeyi
    tarayıcı kendisi yapar (`field-sizing: content`): yazılan harf ve yeni satır
    aynı düzende yerleşir. Eskiden her tuşta yükseklik `auto`ya çökertilip
    yeniden ölçülüyordu; satır atlarken kutu önce eski boyda kendi içinde
    kayıp sonra büyüyordu, imleç yazarken bir an geri sıçrıyordu.
    `field-sizing` olmayan eski motorda (eski WebView/iOS) aynı ölçüm çizimden
    önce yapılır ve kutunun kaydırması korunur.
  */
  useLayoutEffect(() => {
    const kutu = yaziKutusuRef.current
    if (!kutu || alanBoyuDesteklenirMi()) return
    const kaydirma = kutu.scrollTop
    kutu.style.height = 'auto'
    kutu.style.height = `${Math.min(kutu.scrollHeight, YAZI_KUTUSU_EN_YUKSEK_PX)}px`
    kutu.scrollTop = kaydirma
  }, [yazi, durum.dinleme])

  /*
    Canlı anlama: yazı kutusundaki taslak + o anki ara metin, gönderimdeki aynı
    seçeneklerle çözülür. Ara metin saniyede birkaç kez aktığı için çözüm en çok
    `CANLI_COZUM_ARALIGI_MS`'de bir yapılır (seyreltme: konuşma sürse de kart
    güncellenir, bekletme gibi sonsuza ertelenmez). Yalnız önizleme; birikime
    gönderilmeden hiçbir şey yazılmaz.
  */
  const dinlemedeMi = durum.dinleme !== 'bos'
  // Ses taslağı önce gelir: yazı kutusu ses taslağı varken gizli, ancak boşken yazılır.
  const gonderilecekMetin = taslakBirlestir(sesTaslagi, yazi)
  const canliKaynak = dinlemedeMi
    ? taslakBirlestir(gonderilecekMetin, durum.araMetin)
    : gonderilecekMetin.trim()
  const canliKaynakRef = useRef(canliKaynak)
  canliKaynakRef.current = canliKaynak
  const [cozulenMetin, setCozulenMetin] = useState('')
  const canliZamanlayiciRef = useRef<number | null>(null)

  useEffect(() => {
    if (!canliKaynak) {
      // Gönderildi ya da silindi: kart hemen boşalır, bir sonraki açılışta eski çözüm görünmez.
      if (canliZamanlayiciRef.current !== null) window.clearTimeout(canliZamanlayiciRef.current)
      canliZamanlayiciRef.current = null
      setCozulenMetin('')
      return
    }
    if (canliZamanlayiciRef.current !== null) return
    canliZamanlayiciRef.current = window.setTimeout(() => {
      canliZamanlayiciRef.current = null
      setCozulenMetin(canliKaynakRef.current)
    }, CANLI_COZUM_ARALIGI_MS)
  }, [canliKaynak])

  useEffect(
    () => () => {
      if (canliZamanlayiciRef.current !== null) window.clearTimeout(canliZamanlayiciRef.current)
    },
    [],
  )

  /*
    Kartta çiplerin ilk görülme sırası; kart boşalınca (gönderildi, silindi)
    sıfırlanır. State, ref değil: render sırasında ref değiştirmek React'in
    kuralına aykırı (eşzamanlı render'da sıra kayabiliyordu). Yeni sıra
    çizimden sonra yazılır; bir sonraki çözüm onu kullanır.
  */
  const [canliSira, setCanliSira] = useState<string[]>([])
  const { anlama: canliAnlama, sira: yeniCanliSira } = useMemo(() => {
    const coz = (metin: string) =>
      canliAnlamaCikar(
        sesliMetniCoz(metin, {
          sablonlar: cozucuSablonlari,
          varsayilanSablonId: seciliSablonId ?? ayarlar.varsayilanSablonId,
          kip,
        }),
        { kip, sablonlar: cozucuSablonlari },
      )
    // Dinlerken cümle yarım: etiketi gelmemiş son sayı çipi bir an düşürmesin.
    const gosterilecek = dinlemedeMi ? canliCozumSec(cozulenMetin, coz) : coz(cozulenMetin)
    // Dinlemiyorken silinen ders sıradan düşer: yeniden yazılınca öne zıplamasın.
    return canliSirayiKoru(cozulenMetin ? canliSira : [], gosterilecek, !dinlemedeMi)
  }, [
    cozulenMetin,
    cozucuSablonlari,
    seciliSablonId,
    ayarlar.varsayilanSablonId,
    kip,
    dinlemedeMi,
    canliSira,
  ])
  useEffect(() => {
    setCanliSira((onceki) => (siraAyniMi(onceki, yeniCanliSira) ? onceki : yeniCanliSira))
  }, [yeniCanliSira])

  /*
    İpucu (anlaşılmayan parça ya da yanlış ekran) dinlerken ancak konuşma
    `IPUCU_BEKLEMESI_MS` durulunca görünür; yazarken ve duraklatınca hemen.
  */
  const ipucuAdayi =
    yanlisYerIpucu(canliAnlama.yanlisYer, tohum) ?? (canliAnlama.eksikVar ? eksikIpucu(tohum) : null)
  const [gosterilenIpucu, setGosterilenIpucu] = useState<string | null>(null)
  useEffect(() => {
    if (ipucuAdayi === null || durum.dinleme !== 'dinliyor') {
      setGosterilenIpucu(ipucuAdayi)
      return
    }
    const zamanlayici = window.setTimeout(() => setGosterilenIpucu(ipucuAdayi), IPUCU_BEKLEMESI_MS)
    return () => window.clearTimeout(zamanlayici)
  }, [ipucuAdayi, durum.dinleme, cozulenMetin])

  // Dinlerken dönen pozlar ilk geçişte boş kalmasın: ses tanıma varsa önden yüklenir.
  useEffect(() => {
    if (sesDurumu === 'var') canliPozlariYukle()
  }, [sesDurumu])

  const yaziyiGonder = () => {
    if (kip === 'deneme' && seciliSablonIdRef.current === null) return
    if (!gonderilecekMetin.trim()) return
    titret('orta')
    mesajGonder(gonderilecekMetin, sesTaslagi.trim() ? sesTaslagiSuresi : undefined)
    setYazi('')
    sesTaslaginiSil()
  }

  function sesTaslaginiSil() {
    setSesTaslagi('')
    setSesTaslagiSuresi(0)
  }

  const dinlemeyiDuraklat = () => {
    if (durum.dinleme !== 'dinliyor') return
    kullaniciDuraklattiRef.current = true
    titret()
    setDurum((o) => ({ ...o, dinleme: 'bitiriliyor' }))
    oturumRef.current?.durdur()
  }

  /*
    Onay penceresi açılırken mikrofon kapanır: pencere dururken telefon arkada
    dinlemeyi sürdürüyordu, Vazgeç'te de hâlâ açıktı. Söylenen kutuya düşer
    (onaydaki "kutudaki yazı" metni böylece doğru olur); klavye açılmasın diye
    odaklanılmaz, titreşim de olmaz (dokunuşun kendisi Kaydet/✕).
  */
  const dinlemeyiOnayIcinBitir = () => {
    if (durum.dinleme === 'hazirlaniyor') {
      oturumuTemizle()
      setDurum((o) => ({ ...o, dinleme: 'bos', araMetin: '' }))
      return
    }
    if (durum.dinleme !== 'dinliyor') return
    arkaPlandaDurduRef.current = true
    setDurum((o) => ({ ...o, dinleme: 'bitiriliyor' }))
    oturumRef.current?.durdur()
  }

  // Zamanlayıcı şart: geliştirme kipinde React etkiyi söküp yeniden kuruyor, ilk
  // kurulumda açılan mikrofon o sökmede kapanırdı. Yalnız açılışta çalışır.
  const acilistaDinleRef = useRef(hemenDinle ? dinlemeyiBaslat : null)
  useEffect(() => {
    const zamanlayici = window.setTimeout(() => {
      const baslat = acilistaDinleRef.current
      acilistaDinleRef.current = null
      void baslat?.()
    }, 0)
    return () => window.clearTimeout(zamanlayici)
  }, [])

  /*
    Uygulama arka plana geçince (ana ekran, bildirim, gelen arama) dinleme
    Duraklat gibi biter, söylenen kutuya düşer. Yoksa arayüz dönüşte hâlâ
    "dinliyor" görünüyor, sayaç sıçrıyor; Android arka planda mikrofonu
    yeniden açamayınca oturum sessizce düşüyordu. Dönüşte klavye kendiliğinden
    açılmasın diye odaklanılmaz.
  */
  const dinlemeRef = useRef(durum.dinleme)
  dinlemeRef.current = durum.dinleme
  const sesDurumuRef = useRef(sesDurumu)
  sesDurumuRef.current = sesDurumu
  useEffect(() => {
    const gorunurluk = () => {
      if (!document.hidden) {
        /*
          Öne dönüş: izin reddedildikten sonra telefonun Ayarlar'ından verildiyse
          mikrofon düğmesi geri gelsin. Yalnız izin gerçekten verildiyse ('hazir'):
          'izin-yok' dönerse düğme yine sorup hemen reddedilirdi.
        */
        if (sesDurumuRef.current === 'yok') {
          void sesTanimaDurumu().then((sonuc) => {
            if (etkinRef.current && sonuc === 'hazir') setSesDurumu('var')
          })
        }
        return
      }
      /*
        'hazirlaniyor' burada kesilmez: Android izin penceresi de bu sırada
        açılıyor. Başlatma, mikrofonu açmadan hemen önce `document.hidden`a
        kendisi bakar (`dinlemeyiBaslat`).
      */
      if (dinlemeRef.current !== 'dinliyor') return
      arkaPlandaDurduRef.current = true
      setDurum((o) => ({ ...o, dinleme: 'bitiriliyor' }))
      oturumRef.current?.durdur()
    }
    document.addEventListener('visibilitychange', gorunurluk)
    return () => document.removeEventListener('visibilitychange', gorunurluk)
  }, [])

  /*
    Duraklatınca söylenen kutuya düşer ve kutuya odaklanılır, imleç sona gider:
    kullanıcı hemen düzeltebilsin. Sessizlikte kendiliğinden kapanınca klavye
    kendi kendine açılmasın diye odaklanılmaz.
  */
  // Duraklatınca söylenen gizli taslakta kalır; klavye açılmaz (yazı gösterilmez).
  useEffect(() => {
    if (durum.dinleme !== 'bos' || !kullaniciDuraklattiRef.current) return
    kullaniciDuraklattiRef.current = false
  }, [durum.dinleme])

  const soruKaldir = (ders: string) => {
    const b = birikimRef.current
    birikimiYaz({ ...b, sorular: b.sorular.filter((s) => s.ders !== ders) })
    if (baglamRef.current && ('ders' in baglamRef.current) && baglamRef.current.ders === ders) {
      baglamRef.current = null
    }
    if (acikDers === ders) setAcikDers(null)
  }

  const soruSayisiGuncelle = (
    ders: string,
    alan: 'toplam' | 'dogru' | 'yanlis',
    ham: string,
  ) => {
    const deger = Number(sayiya(ham)) || 0
    const b = birikimRef.current
    birikimiYaz({
      ...b,
      sorular: b.sorular.map((s) => (s.ders === ders ? { ...s, [alan]: deger } : s)),
    })
  }

  const denemeKaldir = () => {
    birikimiYaz({ ...birikimRef.current, deneme: null })
    baglamRef.current = null
  }

  const { sorular, deneme } = durum.birikim

  const denemeDolu =
    deneme !== null &&
    (deneme.dersler.length > 0 ||
      (deneme.toplu !== undefined && deneme.toplu.length > 0) ||
      deneme.toplamNet !== null)

  const kaydedilecekVar = kip === 'deneme' ? denemeDolu : sorular.length > 0
  const soruHatasiVar =
    kip === 'soru' && sorular.some((s) => s.toplam <= 0 || s.dogru + s.yanlis > s.toplam)

  /*
    Birikimde okunan satır varken ✕ ile çıkmak emeği sileceği için sorar. Dikte
    artık kutuya düştüğü için gönderilmemiş uzun bir anlatım da kaybolacak emek
    sayılır; dinlerken söylenmiş bir şey varsa da sorar.
  */
  const taslakVar = gonderilecekMetin.trim() !== '' || durum.araMetin.trim() !== ''
  const kapatmaOnayi = useKapatmaOnayi({
    aciklama: kaydedilecekVar
      ? kip === 'deneme'
        ? 'Anlatılan deneme bilgileri kaydedilmeden pencere kapanır.'
        : 'Anlatılan sorular kaydedilmeden pencere kapanır.'
      : 'Yazdıkların gönderilmeden pencere kapanır.',
  })

  /*
    Kutuda gönderilmemiş yazı ya da dinlenen söz varken Kaydet yalnız birikimi
    yazar; kutudaki (canlı kartta görünen) kısım sessizce kayboluyordu. Önce sorar.
  */
  const taslakOnayi = useKapatmaOnayi({
    baslik: 'Anlattıkların gönderilmedi',
    aciklama:
      kip === 'deneme'
        ? 'Gönderilmemiş kısım denemeye eklenmez. Önce ok ile gönderebilirsin.'
        : 'Gönderilmemiş kısım kayda eklenmez. Önce ok ile gönderebilirsin.',
    onayMetni: kip === 'deneme' ? 'Yine de geç' : 'Yine de kaydet',
  })

  const onaylaVeIlerle = () => {
    if (!kaydedilecekVar || soruHatasiVar) return
    // Dinlerken hiçbir şey söylenmediyse sorulacak bir şey yok: mikrofon kapanır, kaydedilir.
    dinlemeyiOnayIcinBitir()
    if (taslakVar) {
      taslakOnayi.sor(kaydetVeIlerle)
      return
    }
    kaydetVeIlerle()
  }

  const kaydetVeIlerle = () => {
    if (kip === 'soru') {
      if (sorular.length > 0 && onSorulariKaydet) {
        if (onSorulariKaydet(sorular) === false) return
      }
      kapat()
      return
    }
    if (kip === 'deneme' && deneme !== null && onDenemeAc) {
      kapat()
      onDenemeAc(denemedenBaslangic(deneme))
    }
  }

  const denemeSablonu = deneme
    ? (cozucuSablonlari.find((s) => s.id === deneme.sablonId) ??
      sablonlar.find((s) => s.id === deneme.sablonId) ??
      null)
    : null

  const anaButonMetni = kip === 'deneme' ? 'Denemeye geç' : 'Kaydet'

  const dinleniyor = dinlemedeMi
  // Kart dinlerken hep, yazarken kutu doluyken görünür; gönderilince kapanır.
  const canliKartGorunur = dinleniyor || gonderilecekMetin.trim() !== ''
  const yaziyor = durum.bekleyenCevap > 0
  const yaziVar = yazi.trim() !== ''
  const sesTaslagiVar = sesTaslagi.trim() !== ''
  const klavyeAcik = gorunurAlan.klavyeAcik
  const kullaniciBalonSinifi = KULLANICI_BALON_SINIFI[gorunum.kullaniciBalonu]

  const saatAl = (id: number) => {
    let saat = saatlerRef.current.get(id)
    if (!saat) {
      saat = new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })
      saatlerRef.current.set(id, saat)
    }
    return saat
  }

  return (
    <div
      ref={katmanRef}
      className="katman-zemin tablet-orta-zemin fixed inset-x-0 z-50 flex items-end justify-center bg-black/40"
      // Katman görünür alana oturur: klavye açıkken pencere klavyenin üstünde biter (`useGorunurAlan`).
      style={
        gorunurAlan.yukseklik === null
          ? { top: 0, bottom: 0 }
          : { top: gorunurAlan.ust, height: gorunurAlan.yukseklik }
      }
      onClick={kapat}
    >
      {kapatmaOnayi.pencere}
      {taslakOnayi.pencere}
      <div
        ref={kaydir}
        role="dialog"
        aria-modal="true"
        aria-label="Rabi'ye anlat"
        className={cn(
          'alt-pencere-girisi tablet-orta-pencere sohbet-pencere relative flex w-full max-w-md flex-col overflow-hidden rounded-t-[26px]',
          `sohbet-zemin-${gorunum.zemin}`,
          klavyeAcik ? 'h-[calc(100%-0.5rem)]' : 'h-[88%]',
        )}
        onClick={(e) => e.stopPropagation()}
      >
        <SohbetZeminKatmani zemin={gorunum.zemin} />

        {/* Başlık: aşağı çekerek kapatma yalnız buradan (liste ve alt çubuk `data-surukleme-yok`). */}
        <div className="sohbet-yuzey relative z-10 shrink-0 border-b border-border/70 px-4 pt-2.5 tablet:px-6 tablet:pt-5">
          <div className="tablet-orta-tutamac mx-auto mb-2.5 h-1 w-[42px] rounded-full bg-border" />
          <div className="flex items-center gap-3 pb-3">
            <span className="relative shrink-0">
              <RabiAvatari buyuk />
              {/* Sohbet havası için "çevrimiçi" noktası; Rabi cihazda çalışır, ağ durumunu göstermez. */}
              <span
                aria-hidden
                className="absolute right-0 bottom-0 size-3 rounded-full border-2 border-card bg-success-dolu"
              />
            </span>
            <div className="flex min-w-0 flex-1 flex-col items-start">
              <p className="font-display text-[17px] font-extrabold leading-tight tracking-tight">
                Rabi
              </p>
              {kip === 'deneme' ? (
                seciliSablonAd ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSeviyeSecimAsamasi(null)
                      setCiplerAcik((o) => !o)
                    }}
                    className="relative mt-0.5 inline-flex max-w-full items-center gap-1 rounded-lg border border-primary/30 bg-primary-soft px-2 py-0.5 text-xs font-extrabold text-primary transition before:absolute before:inset-x-0 before:-inset-y-3 before:content-[''] active:scale-95"
                    aria-label={`Deneme türü: ${seciliSablonAd}. Değiştirmek için dokun.`}
                  >
                    <span className="truncate">{seciliSablonAd}</span>
                    <ChevronDown
                      size={13}
                      strokeWidth={2.5}
                      aria-hidden
                      className={cn('shrink-0 transition-transform duration-200', ciplerAcik && 'rotate-180')}
                    />
                  </button>
                ) : (
                  <CevrimiciYazisi />
                )
              ) : (
                <CevrimiciYazisi />
              )}
            </div>
            <button
              type="button"
              onClick={() => {
                // Klavye açıksa önce kapansın: seçici klavyeyle kısalmış pencereye sıkışıyordu.
                yaziKutusuRef.current?.blur()
                setSeciciAcik(true)
              }}
              aria-label="Sohbet görünümü"
              className="relative inline-flex size-[38px] shrink-0 items-center justify-center rounded-full bg-muted/80 text-muted-foreground transition before:absolute before:-inset-[3px] before:content-[''] active:scale-95 active:bg-muted"
            >
              <Palette size={17} strokeWidth={2.3} aria-hidden />
            </button>
            <button
              type="button"
              onClick={() => {
                if (!kaydedilecekVar && !taslakVar) {
                  kapat()
                  return
                }
                dinlemeyiOnayIcinBitir()
                kapatmaOnayi.sor(kapat)
              }}
              aria-label="Kapat"
              className="relative inline-flex size-[38px] shrink-0 items-center justify-center rounded-full bg-muted/80 text-muted-foreground transition before:absolute before:-inset-[3px] before:content-[''] active:scale-95 active:bg-muted"
            >
              <X size={17} strokeWidth={2.4} aria-hidden />
            </button>
          </div>
        </div>

        <div
          ref={listeRef}
          data-surukleme-yok
          onScroll={listeKaydirildi}
          onTouchStart={kullaniciKaydiriyor}
          onWheel={kullaniciKaydiriyor}
          onPointerDown={kullaniciKaydiriyor}
          onKeyDown={kullaniciKaydiriyor}
          aria-live="polite"
          className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pt-3 pb-3 tablet:px-6"
        >
          {/*
            Mesajlar alttan dizilir: Rabi sol altta, öğrenci sağ altta başlar, eskiler
            yukarı itilir. Klavye açılınca üstten kesilir, son konuşma görünür kalır.
          */}
          <div className="flex min-h-full flex-col justify-end gap-2">
            <div className="flex justify-center pb-1">
              <span className="sohbet-yuzey rounded-full border border-border/60 px-3 py-1 text-[11.5px] font-extrabold text-muted-foreground">
                {gunEtiketi ?? 'Bugün'}
              </span>
            </div>

            {durum.mesajlar.map((mesaj, i) => {
              const saat = saatAl(mesaj.id)
              if (mesaj.kim === 'kullanici') {
                return (
                  <div key={mesaj.id} className="flex justify-end pt-1">
                    <div
                      className={cn(
                        'min-w-0 max-w-[80%] rounded-[18px] rounded-br-[4px] px-3.5 pt-2 pb-1.5 text-white',
                        kullaniciBalonSinifi,
                      )}
                    >
                      {mesaj.sesSuresi !== undefined ? (
                        <SesMesajiGorunumu saniye={mesaj.sesSuresi} />
                      ) : (
                        <p className="whitespace-pre-wrap text-[14.5px] font-semibold leading-snug [overflow-wrap:anywhere]">
                          <span className="sr-only">Sen: </span>
                          {mesaj.metin}
                        </p>
                      )}
                      <span className="rakam mt-0.5 block text-right text-[10.5px] font-bold text-white">
                        {saat}
                      </span>
                    </div>
                  </div>
                )
              }
              const sonraki = durum.mesajlar[i + 1]
              // Avatar ardışık Rabi balonlarının yalnız sonuncusunun yanında.
              const avatarGizli = sonraki?.kim === 'rabi' || (sonraki === undefined && yaziyor)
              // Üstten taşan süs (yaprak, bant) bir önceki Rabi balonuna binmesin.
              const ustSusPayi =
                !avatarGizli && gorunum.rabiBalonu !== 'sade' && durum.mesajlar[i - 1]?.kim === 'rabi'
              return (
                <div key={mesaj.id} className={cn('flex items-end gap-2', ustSusPayi && 'pt-1')}>
                  <RabiAvatari gizli={avatarGizli} />
                  <RabiBalonu
                    bicim={gorunum.rabiBalonu}
                    susle={!avatarGizli}
                    className="max-w-[78%]"
                  >
                    <p className="whitespace-pre-wrap text-[15px] font-extrabold leading-snug text-foreground [overflow-wrap:anywhere]">
                      <span className="sr-only">Rabi: </span>
                      {mesaj.metin}
                    </p>
                    <span className="rakam mt-0.5 block text-[10.5px] font-bold text-muted-foreground">
                      {saat}
                    </span>
                  </RabiBalonu>
                </div>
              )
            })}

            {yaziyor && (
              <div
                className={cn(
                  'flex items-end gap-2',
                  // Ardışık Rabi balonlarında yaprak/bant süsü bir öncekine binmesin.
                  gorunum.rabiBalonu !== 'sade' && durum.mesajlar.at(-1)?.kim === 'rabi' && 'pt-1',
                )}
              >
                <span className="sr-only">Rabi yazıyor</span>
                <RabiAvatari />
                <RabiBalonu bicim={gorunum.rabiBalonu} className="inline-flex items-center gap-1 !py-3.5">
                  {[0, 1, 2].map((n) => (
                    <span
                      key={n}
                      aria-hidden
                      className="sohbet-nokta size-1.5 rounded-full bg-muted-foreground"
                      style={{ animationDelay: `${n * 0.15}s` }}
                    />
                  ))}
                </RabiBalonu>
              </div>
            )}

            {kip === 'deneme' && ciplerAcik && (
              <div className="flex flex-wrap gap-2 pl-[40px] pt-1 pb-1">
                {seviyeSecimAsamasi === null &&
                  secenekler.map((s) => {
                    const ad = s.id === 'okul' ? 'Seviye Tespit' : s.ad
                    const secili = s.id === 'okul' ? seciliSeviye !== null : s.id === seciliSablonId
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => {
                          if (s.id === 'okul') {
                            seviyeSeciminiBaslat()
                          } else {
                            turSec(s.id, ad)
                          }
                        }}
                        className={cn(
                          'flex h-11 items-center rounded-xl border px-3.5 text-[13px] font-bold transition active:scale-95',
                          secili
                            ? 'border-[1.5px] border-primary-parlak bg-primary-soft font-extrabold text-primary'
                            : 'border-border bg-card text-foreground active:bg-muted',
                        )}
                      >
                        {ad}
                      </button>
                    )
                  })}

                {seviyeSecimAsamasi?.adim === 'sinif' &&
                  SEVIYE_SINIFLARI.map((s) => {
                    const oneri = s === varsayilanSeviyeSinifi(ayarlar.buYilSinif)
                    return (
                      <button
                        key={s}
                        type="button"
                        onClick={() => seviyeSinifSec(s)}
                        className={cn(
                          'flex h-11 items-center rounded-xl border px-3.5 text-[13px] font-bold transition active:scale-95',
                          oneri
                            ? 'border-primary/40 bg-primary-soft/35 font-extrabold text-foreground'
                            : 'border-border bg-card text-foreground active:bg-muted',
                        )}
                      >
                        {s}. sınıf
                      </button>
                    )
                  })}

                {seviyeSecimAsamasi?.adim === 'alan' &&
                  SEVIYE_ALAN_SECENEKLERI.map((alan) => (
                    <button
                      key={alan.id}
                      type="button"
                      onClick={() => seviyeAlanSec(seviyeSecimAsamasi.sinif, alan.id, alan.ad)}
                      className="flex h-11 items-center rounded-xl border border-border bg-card px-3.5 text-[13px] font-bold text-foreground transition active:scale-95 active:bg-muted"
                    >
                      {alan.ad}
                    </button>
                  ))}
              </div>
            )}

            {kaydedilecekVar && (
              <div aria-live="off" className="mt-2 rounded-[22px] border border-border bg-card p-3">
                {kip === 'soru' && sorular.length > 0 && (
                  <div className="flex flex-col gap-2">
                    <span className="px-0.5 text-[11.5px] font-extrabold uppercase tracking-wider text-muted-foreground">
                      Sorular
                    </span>

                    {sorular.map((satir) => {
                      const ton = dersTonlari(satir.ders)
                      const acik = acikDers === satir.ders
                      const asim = satir.dogru + satir.yanlis > satir.toplam
                      const sifir = satir.toplam <= 0
                      const bos = Math.max(0, satir.toplam - satir.dogru - satir.yanlis)

                      return (
                        <div
                          key={satir.ders}
                          data-acik-ders={acik || undefined}
                          className={cn(
                            'rounded-[18px] border border-border bg-muted/35 p-2.5 transition-colors',
                            (asim || sifir) && 'border-danger/50',
                          )}
                        >
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              aria-expanded={acik}
                              onClick={() => setAcikDers(acik ? null : satir.ders)}
                              className="-my-2 flex min-w-0 flex-1 items-center gap-2 py-2 text-left"
                            >
                              <span
                                className="truncate rounded-[10px] border px-2.5 py-1 font-display text-[13px] font-extrabold tracking-tight"
                                style={{
                                  backgroundColor: ton.zemin,
                                  borderColor: ton.kenar,
                                  color: ton.koyu,
                                }}
                              >
                                {satir.ders}
                              </span>
                              <span className="rakam ml-auto flex shrink-0 items-baseline gap-2 pr-1">
                                <span className="font-display text-[14.5px] font-extrabold text-foreground">
                                  {satir.toplam} soru
                                </span>
                                <span
                                  className={cn(
                                    'text-xs font-extrabold',
                                    satir.dogru > 0 ? 'text-success' : 'text-muted-foreground',
                                  )}
                                >
                                  {satir.dogru}D
                                </span>
                                <span
                                  className={cn(
                                    'text-xs font-extrabold',
                                    satir.yanlis > 0 ? 'text-danger' : 'text-muted-foreground',
                                  )}
                                >
                                  {satir.yanlis}Y
                                </span>
                              </span>
                            </button>

                            <button
                              type="button"
                              aria-label={`${satir.ders} satırını kaldır`}
                              onClick={() => soruKaldir(satir.ders)}
                              className="-my-[7px] -mr-1.5 inline-flex size-11 shrink-0 items-center justify-center rounded-[12px] text-muted-foreground/70 active:bg-danger-soft active:text-danger"
                            >
                              <X size={15} aria-hidden />
                            </button>
                          </div>

                          {acik && (
                            <div className="acilir-giris mt-2.5 border-t border-border pt-2.5">
                              <div className="grid grid-cols-4 gap-2">
                                <SayiKutusu
                                  etiket="Toplam"
                                  deger={satir.toplam === 0 ? '' : String(satir.toplam)}
                                  onDegis={(ham) => soruSayisiGuncelle(satir.ders, 'toplam', ham)}
                                  ariaEtiket={`${satir.ders} toplam soru`}
                                />
                                <SayiKutusu
                                  etiket="Doğru"
                                  ton="dogru"
                                  deger={satir.dogru === 0 ? '' : String(satir.dogru)}
                                  onDegis={(ham) => soruSayisiGuncelle(satir.ders, 'dogru', ham)}
                                  ariaEtiket={`${satir.ders} doğru`}
                                />
                                <SayiKutusu
                                  etiket="Yanlış"
                                  ton="yanlis"
                                  deger={satir.yanlis === 0 ? '' : String(satir.yanlis)}
                                  onDegis={(ham) => soruSayisiGuncelle(satir.ders, 'yanlis', ham)}
                                  ariaEtiket={`${satir.ders} yanlış`}
                                />
                                <BosKutusu deger={bos} hata={asim} />
                              </div>
                            </div>
                          )}

                          {asim && <HataNotu />}
                          {!asim && sifir && (
                            <p className="mt-2 text-xs font-bold leading-snug text-danger">
                              Toplam soru sayısını gir ya da satırı kaldır.
                            </p>
                          )}
                        </div>
                      )
                    })}
                  </div>
                )}

                {kip === 'deneme' && denemeDolu && (
                  <div>
                    <span className="mb-1.5 block px-0.5 text-[11.5px] font-extrabold uppercase tracking-wider text-muted-foreground">
                      Deneme
                    </span>
                    <div className="rounded-[18px] border border-primary/25 bg-primary-soft/45 p-3">
                      <div className="flex items-center gap-2">
                        <FileSpreadsheet size={17} className="shrink-0 text-primary" aria-hidden />
                        <p className="min-w-0 flex-1 truncate font-display text-[15px] font-extrabold tracking-tight text-foreground">
                          {seciliSablonAd ?? denemeSablonu?.ad ?? 'Deneme'}
                        </p>
                        <button
                          type="button"
                          aria-label="Denemeyi kaldır"
                          onClick={denemeKaldir}
                          className="-my-[7px] -mr-2.5 inline-flex size-11 shrink-0 items-center justify-center rounded-[12px] text-muted-foreground/70 active:bg-danger-soft active:text-danger"
                        >
                          <X size={15} aria-hidden />
                        </button>
                      </div>

                      {deneme.dersler.length > 0 || (deneme.toplu && deneme.toplu.length > 0) ? (
                        <>
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {deneme.dersler.map((okunan) => {
                              const dersAdi =
                                denemeSablonu?.dersler.find((d) => d.id === okunan.dersId)?.ad ??
                                okunan.dersId
                              return (
                                <span
                                  key={okunan.dersId}
                                  className="rakam inline-flex min-w-0 max-w-full items-center gap-1 rounded-[10px] border border-border bg-card px-2.5 py-1 text-xs font-bold text-foreground"
                                >
                                  <span className="min-w-0 truncate">{dersAdi}</span>
                                  <span className="text-success">{okunan.dogru}D</span>
                                  <span className="text-danger">{okunan.yanlis}Y</span>
                                </span>
                              )
                            })}
                            {deneme.toplu?.map((topluSonuc) => {
                              const grupAdi =
                                TOPLU_GRUP_ADI[topluSonuc.grup] ??
                                (topluSonuc.grup === 'sosyal' ? 'Sosyal' : 'Fen')
                              return (
                                <span
                                  key={`toplu-${topluSonuc.grup}`}
                                  className="rakam inline-flex items-center gap-1 rounded-[10px] border border-border bg-card px-2.5 py-1 text-xs font-bold text-foreground"
                                >
                                  <span>{grupAdi} (Toplu)</span>
                                  <span className="text-success">{topluSonuc.dogru}D</span>
                                  <span className="text-danger">{topluSonuc.yanlis}Y</span>
                                </span>
                              )
                            })}
                          </div>
                          {deneme.toplamNet !== null && (
                            <p className="rakam mt-2 text-xs font-bold text-muted-foreground">
                              Toplam {netMetniYaz(deneme.toplamNet)} net
                            </p>
                          )}
                        </>
                      ) : deneme.toplamNet !== null ? (
                        <p className="rakam mt-1.5 text-[13px] font-semibold text-muted-foreground">
                          {netMetniYaz(deneme.toplamNet)} net — ders ders girmen gerek
                        </p>
                      ) : (
                        <p className="mt-1.5 text-[13px] font-semibold text-muted-foreground">
                          Ders ders girmen gerek
                        </p>
                      )}
                    </div>
                  </div>
                )}

                <Buton
                  onClick={onaylaVeIlerle}
                  disabled={soruHatasiVar}
                  className="mt-3.5 h-[50px] w-full rounded-[16px] px-3 text-[14.5px] leading-tight"
                >
                  {anaButonMetni}
                </Buton>
                {kayitHatasi && <p role="alert" className="mt-2 text-sm text-danger">{kayitHatasi}</p>}
              </div>
            )}
          </div>
        </div>

        {/*
          Alt çubuk: üstte canlı anlama kartı (dinlerken ya da kutu doluyken);
          dinlerken ses dalgası + süre + Duraklat, değilken yazı kutusu + mikrofon + gönder.
        */}
        <div
          data-surukleme-yok
          className={cn(
            'sohbet-yuzey relative z-10 shrink-0 border-t border-border/70 px-3 pt-2 tablet:px-5',
            klavyeAcik ? 'pb-2' : 'pb-[calc(0.75rem+var(--guvenli-alt))] tablet:pb-4',
          )}
        >
          {canliKartGorunur && (
            <CanliAnlamaKarti
              anlama={canliAnlama}
              kip={kip}
              dinliyor={dinleniyor}
              pozDonsun={durum.dinleme === 'dinliyor'}
              ipucu={gosterilenIpucu}
              tohum={tohum}
            />
          )}
          {dinleniyor ? (
            <div className="flex items-center gap-2.5 rounded-3xl border border-border bg-background py-1.5 pr-1.5 pl-2.5">
              <span
                aria-hidden
                className={cn(
                  'relative inline-flex size-8 shrink-0 items-center justify-center rounded-full border',
                  durum.dinleme === 'dinliyor'
                    ? 'border-primary/30 bg-primary-soft text-primary'
                    : 'border-border bg-card text-muted-foreground',
                )}
              >
                {durum.dinleme === 'dinliyor' && (
                  <span className="ses-nabiz pointer-events-none absolute inset-0 rounded-full bg-primary-parlak" />
                )}
                <Mic size={16} strokeWidth={2.3} className="relative" />
              </span>
              <div aria-hidden className="flex h-[30px] min-w-0 flex-1 items-center gap-[2.5px] overflow-hidden">
                {DALGA_BOYLARI.map((boy, n) => (
                  <span
                    key={n}
                    className={cn(
                      'w-[3px] shrink-0 rounded-full',
                      durum.dinleme === 'dinliyor'
                        ? 'ses-dalga bg-primary-parlak'
                        : 'bg-muted-foreground/30',
                    )}
                    style={{
                      height: durum.dinleme === 'dinliyor' ? boy : 6 + (n % 3) * 3,
                      animationDelay: `${(n % 5) * 0.08}s`,
                    }}
                  />
                ))}
              </div>
              <span
                className={cn(
                  'rakam shrink-0 text-xs font-extrabold',
                  durum.dinleme === 'dinliyor' ? 'text-primary' : 'text-muted-foreground',
                )}
              >
                {sureMetni(sesTaslagiSuresi + saniye)}
              </span>
              {/* Duraklat göndermez: söylenen kutuya düşer, düzeltilip devam edilir. */}
              <button
                type="button"
                onClick={dinlemeyiDuraklat}
                disabled={durum.dinleme !== 'dinliyor'}
                className={cn(
                  'inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full px-4 text-sm font-extrabold transition-colors disabled:opacity-60',
                  durum.araMetin.trim() !== ''
                    ? 'bg-primary-parlak text-white'
                    : 'bg-primary-soft text-primary',
                )}
              >
                <Pause size={15} strokeWidth={2.6} fill="currentColor" aria-hidden />
                Duraklat
              </button>
            </div>
          ) : sesTaslagiVar ? (
            /*
              Ses taslağı: söylenen yazı olarak gösterilmez. Sil, mikrofonla devam
              et ya da gönder; ne anlaşıldığını yukarıdaki kart gösterir.
            */
            <div className="flex items-center gap-2 rounded-3xl border border-border bg-background py-1.5 pr-1.5 pl-1.5">
              <button
                type="button"
                onClick={() => {
                  titret()
                  sesTaslaginiSil()
                }}
                aria-label="Ses kaydını sil"
                className="inline-flex size-11 shrink-0 items-center justify-center rounded-full text-muted-foreground transition active:scale-95 active:bg-muted"
              >
                <Trash2 size={18} strokeWidth={2.3} aria-hidden />
              </button>
              <div aria-hidden className="flex h-[30px] min-w-0 flex-1 items-center gap-[2.5px] overflow-hidden">
                {DALGA_BOYLARI.map((boy, n) => (
                  <span
                    key={n}
                    className="w-[3px] shrink-0 rounded-full bg-primary-parlak/70"
                    style={{ height: Math.max(6, boy * 0.8) }}
                  />
                ))}
              </div>
              <span className="rakam shrink-0 text-xs font-extrabold text-primary">
                {sureMetni(sesTaslagiSuresi)}
              </span>
              {sesDurumu === 'var' && (
                <button
                  type="button"
                  disabled={turSecilmedi}
                  onClick={() => {
                    if (!turSecilmedi) void dinlemeyiBaslat()
                  }}
                  aria-label="Konuşarak devam et"
                  className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary transition active:scale-95"
                >
                  <Mic size={18} strokeWidth={2.3} aria-hidden />
                </button>
              )}
              <button
                type="button"
                onClick={yaziyiGonder}
                disabled={turSecilmedi}
                aria-label="Gönder"
                className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-primary-parlak text-white transition active:scale-95 disabled:opacity-40"
              >
                <ArrowUp size={19} strokeWidth={2.6} aria-hidden />
              </button>
            </div>
          ) : (
            <div className="flex items-end gap-2 rounded-3xl border border-border bg-background py-1.5 pr-1.5 pl-4">
              <textarea
                ref={yaziKutusuRef}
                value={yazi}
                disabled={turSecilmedi}
                onChange={(e) => setYazi(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault()
                    yaziyiGonder()
                  }
                }}
                rows={1}
                enterKeyHint="send"
                placeholder={turSecilmedi ? 'Önce deneme türünü seç' : 'Yaz ya da konuş'}
                aria-label="Mesaj"
                className={cn(
                  'field-sizing-content max-h-[110px] min-h-[44px] min-w-0 flex-1 resize-none bg-transparent py-[11px] text-[15px] leading-[22px] text-foreground outline-none placeholder:text-muted-foreground',
                  turSecilmedi && 'cursor-not-allowed opacity-50',
                )}
              />
              {/* Kutu doluyken de mikrofon durur: yeni söylenen taslağın sonuna eklenir. */}
              {sesDurumu === 'var' && (
                <button
                  type="button"
                  disabled={turSecilmedi}
                  onClick={() => {
                    if (!turSecilmedi) void dinlemeyiBaslat()
                  }}
                  aria-label={yaziVar ? 'Konuşarak devam et' : 'Konuşarak anlat'}
                  className={cn(
                    'inline-flex size-11 shrink-0 items-center justify-center rounded-full transition active:scale-95',
                    yaziVar ? 'bg-primary-soft text-primary' : 'bg-primary-parlak text-white',
                    turSecilmedi && 'cursor-not-allowed opacity-40',
                  )}
                >
                  <Mic size={18} strokeWidth={2.3} aria-hidden />
                </button>
              )}
              {(yaziVar || sesDurumu !== 'var') && (
                <button
                  type="button"
                  onClick={yaziyiGonder}
                  disabled={!yaziVar || turSecilmedi}
                  aria-label="Gönder"
                  className={cn(
                    'inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-primary-parlak text-white transition active:scale-95 disabled:opacity-40',
                    turSecilmedi && 'cursor-not-allowed opacity-40',
                  )}
                >
                  <ArrowUp size={19} strokeWidth={2.6} aria-hidden />
                </button>
              )}
            </div>
          )}
        </div>

        {seciciAcik && (
          <SohbetGorunumSecici
            gorunum={gorunum}
            degistir={(yeni) => setGorunumHam((o) => ({ ...sohbetGorunumunuCoz(o), ...yeni }))}
            kapat={() => setSeciciAcik(false)}
          />
        )}
      </div>
    </div>
  )
}
