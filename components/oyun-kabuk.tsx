'use client'

import { useEffect, useRef, useState } from 'react'
import { Check, HelpCircle, SkipForward, Trophy, X } from 'lucide-react'
import { sureUyarisi } from '@/lib/oyunlar/oyun-sesi'
import { GeriSayim } from '@/components/oyun-geri-sayim'
import type { OyunId } from '@/lib/types'
import { oyunBul } from '@/lib/oyunlar/tanim'
import { sureOrani } from '@/lib/oyunlar/tur'
import { MODLAR, modKayitliMi, type OyunModu } from '@/lib/oyunlar/mod'
import { cn } from '@/lib/utils'
import { Halka, kartGirisi, Onay } from '@/components/ui'
import { Rabi, type MaskotDurumu } from '@/components/maskot/rabi'
import { BildirimDugmesi, type BildirimKolu } from '@/components/hata-bildir'
import type { BankaSorusu } from '@/lib/oyunlar/banka'
import type { KonuDersId } from '@/lib/konu/tip'
import { dersVurgusu } from '@/components/ders-renkleri'

/**
 * Bütün mini oyunların ortak çerçevesi: kapatma, başlık, süre halkası, süre
 * çubuğu, sayaç şeridi ve tur sonu iskeleti.
 *
 * Tek yerde tutulmasının sebebi tutarlılık: üç oyun da aynı süreyi, aynı cezayı
 * ve aynı puanı kullanıyor. Her oyun kendi üst bilgisini çizseydi aynı sayının
 * farklı yerlerde farklı göründüğü bir arayüz çıkardı.
 *
 * Tam ekran açılıyor (`z-50`, alt menü z-40'ta): süreli bir turda yanlışlıkla
 * sekmeye basmak turu bitirirdi.
 */

/**
 * Oyun ailesinin renkleri.
 *
 * Ekranın zemini oyunun kendi pasteli; beyaz kartlar onun üstünde yüzüyor.
 * Kullanıcı hangi oyunda olduğunu başlığı okumadan renkten biliyor — Oyunlar
 * sekmesindeki kart, tur sonu ekranı ve Oyun Bankası aynı üçlüyü kullanıyor.
 */
const DERS_AILESI: Record<
  KonuDersId,
  { zemin: string; yazi: string; dolgu: string; kenar: string; degisken: string }
> = {
  turkce: {
    zemin: 'bg-konu-turkce',
    yazi: 'text-konu-turkce-koyu',
    dolgu: 'bg-konu-turkce-dolgu',
    kenar: 'border-l-konu-turkce-koyu',
    degisken: 'var(--konu-turkce-koyu)',
  },
  matematik: {
    zemin: 'bg-konu-matematik',
    yazi: 'text-konu-matematik-koyu',
    dolgu: 'bg-konu-matematik-dolgu',
    kenar: 'border-l-konu-matematik-koyu',
    degisken: 'var(--konu-matematik-koyu)',
  },
  cografya: {
    zemin: 'bg-konu-cografya',
    yazi: 'text-konu-cografya-koyu',
    dolgu: 'bg-konu-cografya-dolgu',
    kenar: 'border-l-konu-cografya-koyu',
    degisken: 'var(--konu-cografya-koyu)',
  },
  tarih: {
    zemin: 'bg-konu-tarih',
    yazi: 'text-konu-tarih-koyu',
    dolgu: 'bg-konu-tarih-dolgu',
    kenar: 'border-l-konu-tarih-koyu',
    degisken: 'var(--konu-tarih-koyu)',
  },
  biyoloji: {
    zemin: 'bg-konu-biyoloji',
    yazi: 'text-konu-biyoloji-koyu',
    dolgu: 'bg-konu-biyoloji-dolgu',
    kenar: 'border-l-konu-biyoloji-koyu',
    degisken: 'var(--konu-biyoloji-koyu)',
  },
  fizik: {
    zemin: 'bg-konu-fizik',
    yazi: 'text-konu-fizik-koyu',
    dolgu: 'bg-konu-fizik-dolgu',
    kenar: 'border-l-konu-fizik-koyu',
    degisken: 'var(--konu-fizik-koyu)',
  },
  ingilizce: {
    zemin: 'bg-konu-ingilizce',
    yazi: 'text-konu-ingilizce-koyu',
    dolgu: 'bg-konu-ingilizce-dolgu',
    kenar: 'border-l-konu-ingilizce-koyu',
    degisken: 'var(--konu-ingilizce-koyu)',
  },
  kimya: {
    zemin: 'bg-konu-kimya',
    yazi: 'text-konu-kimya-koyu',
    dolgu: 'bg-konu-kimya-dolgu',
    kenar: 'border-l-konu-kimya-koyu',
    degisken: 'var(--konu-kimya-koyu)',
  },
}

type OyunAileSecimi = { oyunId: OyunId; ders?: never } | { ders: KonuDersId; oyunId?: never }

function oyunAilesi(oyunId: OyunId) {
  return DERS_AILESI[oyunBul(oyunId).ders]
}

/** Tur sonunda listelenen en fazla yanlış. Gerisi Oyun Bankası'nda. */
export const EN_COK_YANLIS = 5

/**
 * Turu ne bitirdi.
 *
 * `false`: eleme yok — soru sınırına gelindi, banka turu tükendi ya da Rahat
 * turda oyuncu kendisi bitirdi.
 * `'yanlis'` yanlış cevap (ya da süresi dolan soru); yalnızca Sıfır Tolerans'de
 * turu bitiriyor. Bir de `'boss'` vardı — boss soruları kaldırıldı
 * (`lib/oyunlar/ritim.ts`).
 * `'sure'` tur saatinin bitmesi (Sıradan, Turbo) — orada yanlış turu
 * bitirmiyor, süreyi bitiriyor.
 */
export type Eleme = false | 'yanlis' | 'sure'

export type SayacBilgisi = {
  /** Kalan saniye. */
  kalan: number
  /**
   * Sayacın toplamı — halkanın ve çubuğun doluluğu buna göre.
   *
   * Neyin toplamı olduğunu mod belirliyor: tur saatli modlarda turun süresi,
   * soru saatli modda o sorunun süresi. **Sıfır ise sayaç yok** — Rahat turda
   * gösterilecek bir süre olmadığı için halka hiç çizilmiyor.
   */
  toplam: number
  /** Kaçıncı soru. */
  sira: number
  /** Turun modu — şeridin ne gösterdiğini o belirliyor. */
  mod: OyunModu
  /** Şu anki ardışık doğru sayısı. */
  seri: number
  dogru: number
  yanlis: number
  enIyiSeri: number
  rekor: number
  /**
   * Turun puanı — yalnızca doğru sayısıyla ölçülemeyen oyunlarda.
   *
   * Köklü Sayı'da bonusu bilip bilmediğin doğru/yanlış ayrımına sığmıyor. Verilmezse sütun hiç
   * çıkmıyor: öteki oyunlarda gösterilecek bir puan yok, sıfır yazan bir
   * sütun ise yanlış bilgi olurdu.
   */
  puan?: number
  gorevSayisi?: number
  kesintisiz?: boolean
}

/**
 * Turun pas düğmesi. Sayımı oyun tutmuyor, cevap listesinden türüyor
 * (`kalanPas`); oyun yalnızca soruyu geçirmeyi biliyor.
 */
export type PasBilgisi = {
  /** Kalan hak; sıfırda düğme pasif. */
  kalan: number
  /** Cevap gösterilirken (ya da sorunun ortasında, eşleştirmede) basılamaz. */
  kilitli: boolean
  onPas: () => void
}

/** Süre uyarısının ve nabzın başladığı oran — halkanın kırmızıya döndüğü yer. */
const BASKI_ORANI = 0.25

/**
 * Turun olaylarını efektlere çeviren kanca.
 *
 * Olayları **sayaçtan türetiyor**, oyunlardan haber almıyor: kabuk zaten
 * `dogru`, `yanlis` ve `kalan` değerlerini alıyor ve bir sayının artması "bir
 * şey oldu" demek. 22 oyuna geri çağrı eklemek aynı şeyi 22 kez yazmak
 * olurdu; burada tek bir yerde duruyor ve yeni bir oyun hiçbir şey yapmadan
 * efektlere kavuşuyor.
 */
function useTurEfektleri(sayac: SayacBilgisi | null) {
  const [sarsiliyor, setSarsiliyor] = useState(false)
  const oncekiRef = useRef({ dogru: 0, yanlis: 0 })
  const oncekiKalanRef = useRef<number | null>(null)
  /** Süre uyarısı bu sayaç için çaldı mı — her turda/soruda bir kez. */
  const uyarildiRef = useRef(false)

  const dogru = sayac?.dogru ?? 0
  const yanlis = sayac?.yanlis ?? 0

  useEffect(() => {
    if (!sayac) {
      oncekiRef.current = { dogru: 0, yanlis: 0 }
      return
    }
    const onceki = oncekiRef.current
    oncekiRef.current = { dogru, yanlis }

    if (yanlis > onceki.yanlis) setSarsiliyor(true)
  }, [sayac, dogru, yanlis])

  // Sarsıntı kendi kendine sönüyor; süresi CSS'teki animasyonla eşleşiyor.
  useEffect(() => {
    if (!sarsiliyor) return
    const zaman = setTimeout(() => setSarsiliyor(false), 400)
    return () => clearTimeout(zaman)
  }, [sarsiliyor])

  const oran = sayac && sayac.toplam > 0 ? sayac.kalan / sayac.toplam : 1

  const baski = sayac !== null && sayac.toplam > 0 && sayac.kalan > 0 && oran <= BASKI_ORANI

  useEffect(() => {
    const oncekiKalan = oncekiKalanRef.current
    const kalan = sayac?.kalan ?? null
    oncekiKalanRef.current = kalan

    // Eşiğin üstüne çıkmak uyarıyı yeniden kuruyor: soru saatli modda her
    // sorunun kendi son saniyeleri var.
    if (!baski) {
      uyarildiRef.current = false
      return
    }
    // Uyarı yalnızca sayaç gerçekten azalırken çalar. Mod değiştiğinde yeni
    // toplam uygulanmadan önce kalan süre bir çizim boyunca eski değerde
    // kalabiliyor (Sıfır Tolerans 10/10 → Sıradan 10/60); bu bir süre olayı değil,
    // yalnızca ayar değişimi ve ses üretmemeli.
    if (oncekiKalan === null || kalan === null || kalan >= oncekiKalan) return
    if (uyarildiRef.current) return
    uyarildiRef.current = true
    sureUyarisi()
  }, [baski, sayac?.kalan])

  return { sarsiliyor, baski }
}

export function OyunKabugu({
  oyunId,
  ders,
  cikisOnayi,
  tanitimBosluk = false,
  tanitimSayacHedefi,
  baslik,
  sayac,
  pas,
  onCik,
  onYardim,
  children,
}: {
  /**
   * Pas düğmesi, sayaç şeridinde. Bütün oyunlarda aynı yerde: her oyun kendi
   * köşesine koysaydı oyuncu her oyunda düğmeyi yeniden arardı.
   */
  pas?: PasBilgisi
  tanitimBosluk?: boolean
  tanitimSayacHedefi?: string
  cikisOnayi?: { acik: boolean; ayarla: (acik: boolean) => void }
  baslik: string
  /** Sonuç ekranında `null` — orada süre ve sayaçların yeri yok. */
  sayac: SayacBilgisi | null
  onCik: () => void
  onYardim: () => void
  children: React.ReactNode
} & OyunAileSecimi) {
  const dersId = oyunId === undefined ? ders : oyunBul(oyunId).ders
  const aile = DERS_AILESI[dersId]
  const { sarsiliyor, baski } = useTurEfektleri(sayac)
  const [yerelCikis, setYerelCikis] = useState(false)
  const cikisSoruluyor = cikisOnayi?.acik ?? yerelCikis
  const setCikisSoruluyor = cikisOnayi?.ayarla ?? setYerelCikis

  return (
    <div
      className={cn(
        'fixed inset-0 z-50 flex flex-col transition-colors duration-300',
        aile.zemin,
      )}
      style={dersVurgusu(dersId)}
    >
      {/*
        Çarpı doğrudan çıkmıyor, önce soruyor: yanlışlıkla dokunulan çarpı
        turu bitiriyordu ve geri dönüşü yoktu. Sonuç ekranında sormuyor:
        kaybedilecek bir şey yok (kullanıcı: yalnız geri gelmeyen yerde sor).
        Geri tuşu ve kenardan kaydırma sormadan çıkmaya devam ediyor.
      */}
      <Onay
        acik={cikisSoruluyor}
        baslik="Turdan çıkılsın mı?"
        aciklama="Tur burada biter. Yarım tur rekora ve istatistiğe yazılmaz."
        onayMetni="Çık"
        onOnayla={onCik}
        onIptal={() => setCikisSoruluyor(false)}
      />
      {/* Sarsıntı bütün oyun alanına: soru kartını ayrıca sarmak 18 oyunun
          yerleşimine dokunmak demekti, oysa yanlış olan cevap değil o an. */}
      <div
        style={tanitimBosluk ? { paddingBottom: "calc(128px + var(--guvenli-alt))" } : undefined}
        className={cn(
          'guvenli-alt mx-auto flex w-full max-w-md flex-1 flex-col overflow-y-auto px-4 pb-3 pt-[calc(0.9rem+var(--guvenli-ust))]',
          sarsiliyor && 'oyun-sarsinti',
        )}
      >
        <div className="flex flex-none items-center gap-2">
          <YuvarlakDugme
            etiket="Oyundan çık"
            onClick={() => (sayac && !sayac.kesintisiz ? setCikisSoruluyor(true) : onCik())}
          >
            <X size={17} aria-hidden />
          </YuvarlakDugme>
          {/* Yardım yalnızca tur sürerken: sonuç ekranında kuralları açmanın
              bir karşılığı yok, tasarımda da orada tek düğme var. */}
          {sayac && (
            <YuvarlakDugme etiket="Nasıl oynanır" onClick={onYardim}>
              <HelpCircle size={17} aria-hidden />
            </YuvarlakDugme>
          )}

          <p className="min-w-0 flex-1 truncate text-center font-display text-[14.5px] font-extrabold tracking-tight">
            {baslik}
          </p>

          {/* Seri rozeti sağda: yerini hep koruyor, yoksa başlık her doğru
              cevapta yana kayardı. */}
          <SeriRozeti seri={sayac?.seri ?? 0} gorunur={sayac !== null} />
        </div>

        {sayac && sayac.toplam <= 0 && !sayac.kesintisiz && <ModSeridi mod={sayac.mod} />}

        {sayac && sayac.toplam > 0 && (
          <div data-tanitim={tanitimSayacHedefi}>
            <div className="relative mt-4 flex flex-none items-center gap-3">
              {/* Nabız halkayı saran kapta: `Halka` bir SVG çiziyor ve onu
                  döndürmek yerine kabını ölçeklemek çizimi bozmuyor. */}
              <span className={cn('flex-none', baski && 'sure-nabzi')}>
                <Halka
                  deger={sayac.kalan}
                  hedef={sayac.toplam}
                  boyut={54}
                  kalinlik={5}
                  renk={sureRengi(sayac.kalan, sayac.toplam)}
                >
                  <span
                    className="rakam font-display text-[17px] font-extrabold"
                    style={{ color: sureRengi(sayac.kalan, sayac.toplam) }}
                  >
                    {tanitimSayacHedefi ? `${Math.floor(sayac.kalan / 60)}:${String(sayac.kalan % 60).padStart(2, '0')}` : sayac.kalan}
                  </span>
                </Halka>
              </span>

              <div className="h-[9px] flex-1 overflow-hidden rounded-full bg-foreground/10">
                <div
                  className="h-full rounded-full transition-[width] duration-200"
                  style={{
                    width: `${sureOrani(sayac.kalan, sayac.toplam) * 100}%`,
                    background: sureRengi(sayac.kalan, sayac.toplam),
                  }}
                />
              </div>

              {/* Mod rozeti sayacın yanında: halkanın 30'dan mı 60'tan mı
                  saydığı ancak modu bilerek okunuyor. Sıradan turda yok —
                  varsayılanı ilan etmek gürültü. */}
              {sayac.mod !== 'siradan' && <ModRozeti mod={sayac.mod} />}
            </div>

            <SayacSeridi sayac={sayac} pas={pas} />
          </div>
        )}

        {sayac && sayac.toplam <= 0 && <SayacSeridi sayac={sayac} pas={pas} />}

        {children}
      </div>
    </div>
  )
}

/**
 * Süresiz turun sayaç yerine geçen şeridi.
 *
 * Halkanın olmadığı yerde boşluk bırakmak, ekranın bir parçasının kırıldığı
 * hissini veriyordu. Yerine turun kuralı yazıyor: süre yok, yanlış turu
 * bitirmiyor, karşılığında rekor da tutulmuyor.
 */
function ModSeridi({ mod }: { mod: OyunModu }) {
  const tanim = MODLAR[mod]
  return (
    <div className="mt-4 flex flex-none items-center gap-2 rounded-2xl bg-foreground/[0.06] px-3 py-2">
      <span aria-hidden className="emoji text-base">
        {tanim.simge}
      </span>
      <span className="min-w-0 text-[11.5px] font-bold leading-snug text-foreground/70">
        <b className="font-extrabold">{tanim.ad} tur</b> · {tanim.ozet.toLocaleLowerCase('tr')},
        yanlış turu bitirmez
        {!modKayitliMi(mod) && ', rekora sayılmaz'}
      </span>
    </div>
  )
}

/** Sayacın yanındaki mod rozeti — halkanın neyi saydığını söylüyor. */
function ModRozeti({ mod }: { mod: OyunModu }) {
  return (
    <span className="flex h-[26px] shrink-0 items-center gap-1 rounded-full bg-foreground/[0.07] px-2 text-[11px] font-extrabold text-foreground/70">
      <span aria-hidden>{MODLAR[mod].simge}</span>
      {MODLAR[mod].ad}
    </span>
  )
}

/**
 * Tur sayaçları.
 *
 * "Yanlış" ve "Seri" şeritte yok. Seri zaten başlıktaki rozette duruyor;
 * yanlış sayısı ise şeritte yer alacak kadar merak edilmiyor — süreli modda
 * yanlışın bedeli sayacın geri gitmesiyle zaten görülüyor, Sıfır Tolerans'de de tur
 * bitiyor. İkisi de tur sonu ekranında kutu kutu duruyor.
 *
 * Şeritte bir de "Boss'a kalan" sütunu vardı; boss soruları kaldırılınca o da
 * gitti (`lib/oyunlar/ritim.ts`). Yerine üçüncü bir sayı konmadı — gösterilecek
 * bir şey uydurmak, boş bir sütuna sayı koymak olurdu.
 */
function SayacSeridi({ sayac, pas }: { sayac: SayacBilgisi; pas?: PasBilgisi }) {
  // Puan yalnızca puanlı oyunlarda var (köklü sayı, organel, zaman şeridi):
  // sütun sayısı ona göre bir artıyor, boşluk bırakılmıyor.
  const puanli = sayac.puan !== undefined

  return (
    <div className="mt-3.5 flex flex-none items-center gap-1.5 border-b border-border pb-3">
      <div className={cn('grid flex-1 gap-1.5', puanli ? 'grid-cols-3' : 'grid-cols-2')}>
        <Sayac deger={sayac.dogru} etiket="Doğru" renk="text-success" />
        {sayac.puan !== undefined && (
          <Sayac deger={sayac.puan} etiket="Puan" renk="text-primary" />
        )}
        {sayac.kesintisiz ? (
          <Sayac deger={sayac.sira} etiket="Soru" />
        ) : sayac.gorevSayisi === undefined ? (
          <Sayac deger={sayac.rekor} etiket="Rekor" />
        ) : (
          <Sayac deger={`${sayac.sira}/${sayac.gorevSayisi}`} etiket="Soru" />
        )}
      </div>
      {pas && <PasDugmesi pas={pas} />}
    </div>
  )
}

/**
 * Pas düğmesi: kalan hak üstünde yazıyor, bitince soluyor.
 *
 * Şeridin sağında, sayılarla aynı satırda: soru alanına konsaydı her oyunun
 * yerleşimine ayrı ayrı girmek gerekirdi (şık ızgarası, tuş takımı, harita).
 */
function PasDugmesi({ pas }: { pas: PasBilgisi }) {
  const bitti = pas.kalan <= 0
  return (
    <button
      type="button"
      onClick={pas.onPas}
      disabled={bitti || pas.kilitli}
      aria-label={bitti ? 'Pas hakkın bitti' : `Pas geç, ${pas.kalan} hakkın kaldı`}
      className="flex h-11 shrink-0 items-center gap-1.5 rounded-xl bg-foreground/[0.07] px-3 text-[13px] font-extrabold text-foreground transition active:bg-foreground/15 disabled:opacity-40"
    >
      <SkipForward size={15} strokeWidth={2.4} aria-hidden />
      Pas
      <span className="rakam grid h-5 min-w-5 place-items-center rounded-full bg-card px-1 text-[11.5px] text-muted-foreground">
        {pas.kalan}
      </span>
    </button>
  )
}

/**
 * Süre rengi.
 *
 * Üç kademe: bol süre yeşil, azalırken mercan, son on saniyede kırmızı. Renk
 * burada durum bildiriyor — oyunun ailesi zaten ekranın zemininde duruyor,
 * halkayı da aileye boyamak "az kaldı" uyarısını yutardı.
 */
/**
 * Yeni rekorda düşen konfeti.
 *
 * Yalnızca rekorda çiziliyor: her tur sonunda patlayan bir kutlama üç turda
 * anlamını yitirir ve "iyi bir tur" ile "hayatının turu" aynı görünür.
 *
 * Parçacıkların yeri sabit bir tablodan geliyor, `Math.random` ile değil.
 * Rastgelelik çizim sırasında üretilseydi statik dışa aktarımda sunucu ve
 * istemci çıktısı ayrışır, her yeniden çizimde de parçacıklar yerinden
 * oynardı — göze rastgele görünmesi için gerçekten rastgele olması gerekmiyor.
 */
const KONFETI: readonly { sol: number; gecikme: number; renk: string }[] = [
  { sol: 6, gecikme: 0, renk: 'var(--primary)' },
  { sol: 14, gecikme: 260, renk: 'var(--warning)' },
  { sol: 23, gecikme: 90, renk: 'var(--ikincil)' },
  { sol: 31, gecikme: 420, renk: 'var(--success)' },
  { sol: 39, gecikme: 170, renk: 'var(--primary)' },
  { sol: 47, gecikme: 540, renk: 'var(--warning)' },
  { sol: 55, gecikme: 40, renk: 'var(--ikincil)' },
  { sol: 62, gecikme: 330, renk: 'var(--success)' },
  { sol: 70, gecikme: 200, renk: 'var(--primary)' },
  { sol: 78, gecikme: 610, renk: 'var(--warning)' },
  { sol: 86, gecikme: 120, renk: 'var(--ikincil)' },
  { sol: 93, gecikme: 470, renk: 'var(--success)' },
]

export function Konfeti() {
  return (
    <span
      aria-hidden
      className="pointer-events-none absolute inset-x-0 top-0 h-48 overflow-hidden"
    >
      {KONFETI.map((p) => (
        <span
          key={p.sol}
          className="konfeti"
          style={{ left: `${p.sol}%`, background: p.renk, animationDelay: `${p.gecikme}ms` }}
        />
      ))}
    </span>
  )
}

function sureRengi(kalan: number, toplam: number): string {
  // Eşikler orana bağlı, saniyeye değil: sayacın toplamı moddan moda ve
  // oyundan oyuna değişiyor (turbo turda 30, üçgen sorusunda 22) ve sabit
  // "10 saniye kaldı" eşiği birinde turun yarısı, ötekinde sonu demek olurdu.
  const oran = toplam > 0 ? kalan / toplam : 0
  if (oran <= 0.25) return 'var(--danger)'
  if (oran <= 0.5) return 'var(--ikincil)'
  return 'var(--success)'
}

function YuvarlakDugme({
  etiket,
  onClick,
  children,
}: {
  etiket: string
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={etiket}
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-foreground/[0.07] text-foreground transition active:bg-foreground/15"
    >
      {children}
    </button>
  )
}

/**
 * Ardışık doğru sayısı.
 *
 * Puan çarpanı değil — Rabi'de çarpan yok. İki ve üzerinde yanıyor; altında
 * soluk duruyor.
 */
function SeriRozeti({ seri, gorunur }: { seri: number; gorunur: boolean }) {
  const yaniyor = seri >= 2
  return (
    <span
      aria-label={gorunur ? `Ardışık doğru: ${seri}` : undefined}
      className={cn(
        'rakam flex h-[30px] shrink-0 items-center gap-1.5 rounded-full px-2.5 text-[12.5px] font-extrabold transition',
        !gorunur && 'invisible',
        yaniyor ? 'bg-ikincil-dolu text-white' : 'bg-foreground/[0.07] text-muted-foreground',
      )}
    >
      <span aria-hidden>🔥</span>
      {seri}
    </span>
  )
}

function Sayac({ deger, etiket, renk }: { deger: number | string; etiket: string; renk?: string }) {
  return (
    <div className="text-center">
      <span
        className={cn('rakam block font-display text-base font-extrabold leading-tight', renk)}
      >
        {deger}
      </span>
      <span className="mt-0.5 block text-[10.5px] font-bold leading-none text-muted-foreground/75">
        {etiket}
      </span>
    </div>
  )
}

/**
 * Cevabın hemen ardından çıkan geri bildirim şeridi.
 *
 * Yalnızca "yanlış" demek yetmiyor: doğrusu da burada yazıyor. Oyunun işi
 * öğretmek, hatayı söyleyip geçmek işe yaramıyor.
 */
export function Bildirim({
  iyi,
  pas = false,
  baslik,
  aciklama,
}: {
  iyi: boolean
  /** Pas geçildi: yanlış değil, şerit nötr renkte. Doğrusu yine yazıyor. */
  pas?: boolean
  baslik: string
  aciklama?: string
}) {
  return (
    <div
      className={cn(
        'flex flex-none items-center gap-2 rounded-2xl px-3.5 py-2.5 text-[13.5px] font-extrabold',
        pas
          ? 'bg-foreground/[0.07] text-foreground/75'
          : iyi
            ? 'bg-success-soft text-success'
            : 'bg-ikincil-soft text-ikincil',
      )}
    >
      {pas ? (
        <SkipForward size={17} className="shrink-0" aria-hidden />
      ) : iyi ? (
        <Check size={17} className="shrink-0" aria-hidden />
      ) : (
        <X size={17} className="shrink-0" aria-hidden />
      )}
      {baslik}
      {aciklama && <span className="font-semibold opacity-85">{aciklama}</span>}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Tur sonu
// ---------------------------------------------------------------------------

/**
 * Puan çubuğunun oranları.
 *
 * Rakamı tek başına göstermek "iyi mi kötü mü" sorusunu cevapsız bırakıyordu;
 * rekor çizgisi ölçüyü veriyor. Tavan, ikisinden büyüğünün biraz üstünde:
 * rekor tam sağ uçta dursaydı, rekor kırıldığında çubuk taşardı.
 */
export function olcekOranlari(dogru: number, rekor: number): { dolu: number; cizgi: number } {
  const tavan = Math.max(dogru, rekor, 1) / 0.8
  return {
    dolu: Math.min(100, (dogru / tavan) * 100),
    cizgi: Math.min(100, (rekor / tavan) * 100),
  }
}

/**
 * Turun isabet oranı — yüzde, tam sayıya yuvarlanmış.
 *
 * Doğru sayısı tek başına "iyi tur muydu" sorusunu cevaplamıyor: 12 doğru,
 * 3 yanlışın yanında başka bir tur, 12 yanlışın yanında başka. Oran ikisini
 * tek sayıda topluyor.
 *
 * Hiç cevap verilmemiş turda oran **yok** — sıfır yazmak, hiç denemeyeni
 * hepsini yanlış yapmış gibi gösterirdi.
 */
export function isabetYuzdesi(dogru: number, yanlis: number): number | null {
  const toplam = dogru + yanlis
  if (toplam === 0) return null
  return Math.round((dogru / toplam) * 100)
}

/**
 * Tur sonu başlığının altındaki cümle.
 *
 * `birim` oyuna göre değişiyor ("doğru", "eşleştirme"). Sayıya ek getirmiyoruz
 * (21'di / 18'di / 9'du) — ünlü uyumu her sayıda başka ek istiyor, cümleyi
 * ekten kaçıracak biçimde kurmak daha güvenli.
 */
export function rekorCumlesi(
  dogru: number,
  rekor: number,
  yeniRekor: boolean,
  birim: string,
): string {
  if (dogru === 0) return 'Bu turda hiç doğru yok — bir tur daha?'
  if (yeniRekor && rekor === 0) return 'İlk rekorun. Bundan sonrası bunu geçmek.'
  if (yeniRekor) return `Önceki rekorun ${rekor} ${birim} idi.`
  if (rekor > dogru) return `Rekoruna ${rekor - dogru} ${birim} kaldı.`
  return `Rekoruna eşitledin: ${rekor} ${birim}.`
}

/**
 * Üç oyunun ortak tur sonu iskeleti.
 *
 * Ekranın asıl işi yanlış listesi — puan bir turluk, yanlışlar kalıcı. O yüzden
 * liste `children` olarak dışarıdan geliyor: her oyunun yanlışı başka bir şey
 * anlatıyor (yazımda kural, işlemde tür dağılımı, edebiyatta senin cevabın).
 */
export function TurSonu({
  oyunId,
  ders,
  pratik = false,
  dogru,
  yanlis,
  enIyiSeri,
  rekor,
  yeniRekor,
  bankaTuru,
  mod,
  elendi,
  puan,
  altBaslik,
  bolumBasligi,
  bolumAltYazisi,
  onTekrar,
  onCik,
  children,
  tanitimHedefi,
}: {
  tanitimHedefi?: string
  pratik?: boolean
  dogru: number
  yanlis: number
  enIyiSeri: number
  /** Tura girerken geçerli olan rekor — çubuktaki çizgi bunu gösteriyor. */
  rekor: number
  yeniRekor: boolean
  /** Banka turunda rekor ve istatistik yazılmıyor; ekran bunu söylüyor. */
  bankaTuru: boolean
  /** Turun modu — Rahat turda da rekor yazılmıyor ve ekran bunu söylüyor. */
  mod: OyunModu
  /**
   * Turu ne bitirdi.
   *
   * Başlığı değiştiriyor: turu bitiren şeyin süre mi yanlış mı olduğu oyuncu
   * için aynı his değil ve moda göre ikisi de mümkün.
   */
  elendi?: Eleme
  /**
   * Turun puanı ve etiketi — yalnızca puanlı oyunlarda (bkz. `SayacBilgisi`).
   *
   * Verilirse alttaki kutulara dördüncü olarak ekleniyor. Büyük sayı yine
   * doğru sayısı: rekor bütün oyunlarda onunla tutuluyor ve iki farklı "asıl
   * sayı" olsaydı hangisinin rekora gittiği belirsizleşirdi.
   */
  puan?: { deger: number; etiket: string }
  altBaslik: string
  bolumBasligi: string
  bolumAltYazisi: string
  onTekrar: () => void
  onCik: () => void
  children?: React.ReactNode
} & OyunAileSecimi) {
  const aile = oyunId === undefined ? DERS_AILESI[ders] : oyunAilesi(oyunId)
  const { dolu, cizgi } = olcekOranlari(dogru, rekor)
  /*
    "Tekrar" turu hemen açmıyor: tanıtımdaki "Başla" gibi önce 3 · 2 · 1
    sayıyor. İki giriş de aynı katmanı kullanıyor (`oyun-geri-sayim.tsx`);
    ikinci turda sayımın atlanması, aynı oyunun iki farklı başlangıcı olurdu.
  */
  const [sayiliyor, setSayiliyor] = useState(false)

  const maskot: MaskotDurumu = yeniRekor
    ? 'kutlama'
    : elendi || dogru === 0
      ? 'uzgun'
      : yanlis === 0
        ? 'mutlu'
        : 'normal'

  /*
    Hatasız tur — ölçü `lib/oyunlar/tur.ts`teki `hatasiz` ile aynı: cevap
    verilmiş ve hiç yanlış yok. Eleme dışarıda kalıyor; süresi biten ya da
    yanlışta elenen turda "hatasız" demek, turu bitiren şeyi görmezden gelmek
    olurdu.

    Karşılığı konfeti **değil**: konfeti yeni rekora ait ve iki olay aynı
    kutlamayı paylaşırsa rekorun karşılığı sıradanlaşır. Hatasız turun
    karşılığı bir şerit — görülüyor ama ekranı kesmiyor.
  */
  const hatasiz = !elendi && dogru > 0 && yanlis === 0

  const isabet = isabetYuzdesi(dogru, yanlis)

  if (sayiliyor) return <GeriSayim onBitti={onTekrar} />

  return (
    <div className="relative flex flex-1 flex-col gap-3 py-3">
      {yeniRekor && <Konfeti />}

      <div className="flex flex-none items-center gap-3 px-0.5">
        <Rabi durum={maskot} boyut={52} />
        <div className="min-w-0">
          <h2 className="font-display text-xl font-extrabold tracking-tight">
            {/* Eleme rekorun önünde: oyuncunun ilk sorusu "tur neden bitti".
                Rekor zaten hemen altındaki rozette duruyor. */}
            {elendi === 'yanlis'
              ? 'Bir yanlış yetti'
              : elendi === 'sure'
                ? 'Süre bitti'
                : yeniRekor
                  ? 'Yeni rekor!'
                  : 'Tur bitti'}
          </h2>
          <p className="mt-0.5 text-[12.5px] font-semibold text-muted-foreground">{altBaslik}</p>
        </div>
      </div>

      {/* Rekorun neden kıpırdamadığı burada yazıyor. İki sebep de aynı
          sonucu veriyor ama sebebi söylemeden sonuç şaşırtıcı olurdu. */}
      {(bankaTuru || !modKayitliMi(mod) || hatasiz) && (
        <div className="flex flex-none flex-wrap items-center gap-1.5">
          {(bankaTuru || !modKayitliMi(mod)) && (
            <p className="rounded-full bg-ikincil-soft px-3 py-1 text-[11.5px] font-extrabold text-ikincil">
              {bankaTuru ? 'Banka turu' : `${MODLAR[mod].ad} tur`} — rekora sayılmaz
            </p>
          )}
          {hatasiz && (
            <p className="flex items-center gap-1.5 rounded-full bg-success-soft px-3 py-1 text-[11.5px] font-extrabold text-success">
              <Check size={13} aria-hidden />
              Hatasız tur
            </p>
          )}
        </div>
      )}

      {/* Kartlar sırayla geliyor: puan kartı, sonra kutular. Tur sonu ekranı
          turun ortasından bir karede beliriyordu ve oyuncu ekranın değiştiğini
          değil, oyunun kaybolduğunu görüyordu. */}
      <div
        data-tanitim={tanitimHedefi}
        style={kartGirisi(0).style}
        className={cn(
          'golge-kart flex-none rounded-[20px] bg-card px-4 pb-4 pt-3.5',
          kartGirisi(0).className,
        )}
      >
        <div className="flex items-baseline justify-between gap-2.5">
          <b className="rakam font-display text-[38px] font-extrabold leading-none">
            {dogru}
            <span className="ml-1.5 text-[15px] font-bold text-muted-foreground">doğru</span>
          </b>

          {!pratik && (
            <span
              className={cn(
                'flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11.5px] font-extrabold',
                yeniRekor ? 'bg-warning-dolu text-white' : 'bg-warning-soft text-warning',
              )}
            >
              <Trophy size={13} aria-hidden />
              {yeniRekor ? `+${dogru - rekor} rekor` : rekor > 0 ? `Rekor ${rekor}` : 'İlk turun'}
            </span>
          )}
        </div>

        <div className="relative mt-3 h-2.5 rounded-full bg-muted">
          <span
            className={cn('tur-cubugu block h-full rounded-full', aile.dolgu)}
            style={{ width: `${dolu}%` }}
          />
          {/* Rekor kırılınca çizgi geride kalıyor ve soluyor — artık hedef değil. */}
          {rekor > 0 && (
            <span
              className={cn(
                'absolute -bottom-1 -top-1 w-[3px] rounded-sm',
                yeniRekor ? 'bg-border' : 'bg-ters',
              )}
              style={{ left: `${cizgi}%` }}
            />
          )}
        </div>

        <div className="mt-2 flex justify-between text-[11px] font-bold text-muted-foreground">
          <span className="rakam">Bu tur {dogru}</span>
          {rekor > 0 && (
            <span className="rakam">
              {yeniRekor ? 'Eski rekorun' : 'Rekorun'} {rekor}
            </span>
          )}
        </div>
      </div>

      <div
        className={cn(
          'grid flex-none gap-2',
          puan === undefined ? 'grid-cols-3' : 'grid-cols-4',
        )}
      >
        {/* Kutunun ilki bir ara "Doğru" idi ve hemen üstündeki 38 piksellik
            sayıyı tekrar ediyordu. Yerini isabet aldı: turun tek yeni bilgisi
            o — doğru ile yanlışı tek sayıda toplayan şey. */}
        <Kutu deger={isabet === null ? '—' : `%${isabet}`} etiket="İsabet" renk="text-success" sira={1} />
        <Kutu deger={yanlis} etiket="Yanlış" renk="text-ikincil" sira={2} />
        <Kutu deger={enIyiSeri} etiket="En iyi seri" sira={3} />
        {puan !== undefined && (
          <Kutu deger={puan.deger} etiket={puan.etiket} renk="text-primary" sira={4} />
        )}
      </div>

      {children && (
        <>
          <p className="mt-1 flex-none font-display text-[13.5px] font-extrabold">
            {bolumBasligi}
            <span className="mt-0.5 block text-[11.5px] font-semibold text-muted-foreground">
              {bolumAltYazisi}
            </span>
          </p>
          {children}
        </>
      )}

      <div className="mt-auto grid flex-none grid-cols-2 gap-2.5 pt-2">
        <button
          type="button"
          onClick={onCik}
          className="golge-kart grid h-12 place-items-center rounded-[17px] bg-card font-display text-[14.5px] font-extrabold transition active:brightness-95"
        >
          Bitir
        </button>
        <button
          type="button"
          onClick={() => setSayiliyor(true)}
          className={cn(
            'grid h-12 place-items-center rounded-[17px] font-display text-[14.5px] font-extrabold text-white transition active:brightness-95',
            aile.dolgu,
          )}
        >
          Bir tur daha
        </button>
      </div>
    </div>
  )
}

function Kutu({
  deger,
  etiket,
  renk,
  sira,
}: {
  /** Sayı ya da hazır yazılmış değer ("%84", "—"): isabet oranı yüzde işareti taşıyor. */
  deger: number | string
  etiket: string
  renk?: string
  /** Puan kartından sonraki sırası — kutular arka arkaya beliriyor. */
  sira: number
}) {
  const giris = kartGirisi(sira)

  return (
    <div
      style={giris.style}
      className={cn('golge-kart rounded-2xl bg-card px-2 py-2.5 text-center', giris.className)}
    >
      <b className={cn('rakam block font-display text-lg font-extrabold leading-tight', renk)}>
        {deger}
      </b>
      <span className="mt-0.5 block text-[10.5px] font-bold text-muted-foreground/75">
        {etiket}
      </span>
    </div>
  )
}

/**
 * Tur sonundaki tek yanlış kartı; sol kenarı oyunun rengiyle çizgili.
 *
 * `soru` ve `bildir` birlikte verilirse altına "Bu soru hatalı" düğmesi
 * geliyor. Yeri burası: kullanıcı tam da az önce yanlış sayılan soruya bakıyor,
 * "ama bu doğruydu" diyeceği an bu an — ve süre işlemiyor.
 */
export function YanlisKarti({
  oyunId,
  soru,
  bildir,
  children,
}: {
  oyunId: OyunId
  soru?: BankaSorusu
  bildir?: BildirimKolu
  children: React.ReactNode
}) {
  return (
    <div
      className={cn(
        'golge-kart rounded-2xl border-l-4 bg-card px-3.5 py-3',
        oyunAilesi(oyunId).kenar,
      )}
    >
      {children}
      {soru && bildir && <BildirimDugmesi soru={soru} kol={bildir} />}
    </div>
  )
}

/**
 * Listenin kesildiği yer.
 *
 * Beşten sonrası okunmuyor; tamamı Oyun Bankası'nda duruyor. Hap tıklanabilir
 * değil — bu ekrandan bankaya geçmek turu ortada bırakırdı.
 */
export function KalanHapi({ kalan }: { kalan: number }) {
  return (
    <div className="flex-none">
      <p className="flex h-10 items-center justify-center rounded-[14px] border-[1.5px] border-dashed border-border bg-card/60 text-[12.5px] font-extrabold text-muted-foreground">
        ve {kalan} tane daha
      </p>
      <p className="mt-1.5 text-center text-[11.5px] font-semibold text-muted-foreground">
        Hepsi Oyun Bankası&apos;na eklendi.
      </p>
    </div>
  )
}

/**
 * Soru kartının köşesine oturan Rabi.
 *
 * Kartın başlık satırında eskiden 26–38 px'lik baş vardı; yapboz pozu tam boy
 * ve çok küçülünce leke oluyor. Satıra büyük tavşan koymak şekilli oyunlarda
 * (açı, üçgen) şekli küçültürdü, o yüzden 56 px ve negatif üst boşluk kartın
 * üst dolgusunu (`pt-3`/`pt-4`, en az 12 px) yiyor.
 *
 * Kulaklar kartın içinde kalmalı: önce 68 px ve `-mt-8` ile kartın üstüne
 * taşırılmıştı; kart kısa ekranda (Bölünme'de `my-auto` sıfırlanınca) sayaç
 * şeridine dayanıyor ve tavşan kutudan fırlamış gibi görünüyordu (kullanıcı
 * hata diye bildirdi). `-mt-2` (8 px) her kartın üst dolgusundan küçük.
 */
export function KoseRabisi({ durum }: { durum: MaskotDurumu }) {
  return <Rabi durum={durum} poz="yapboz" boyut={56} className="-mb-1 -ml-1 -mt-2" />
}
