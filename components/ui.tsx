'use client'

import { KatalogSimgesi } from '@/components/katalog-simgesi'
import { createContext, useContext, useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ChevronDown, ChevronLeft } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useGeriKatmani } from '@/lib/geri'
import { KARTLAR, type Ekran } from '@/lib/gezinme'
import { TanitimBaglami } from '@/components/tanitim/tanitim-baglami'

/**
 * Izgaradaki bir kartın giriş animasyonu: sınıf + sıraya göre gecikme.
 *
 * Kartlar aynı anda değil arka arkaya geliyor; sıra ızgaradaki dizinden
 * geliyor (`kartGirisi`, `globals.css`).
 *
 * Gecikmenin tavanı var ve tavan burada, CSS'te değil: sekizinci karttan
 * sonra bekleme hareketin kendisinden uzun sürüyor ve ekran açılmıyormuş gibi
 * duruyor. Aynı sınırı CSS'te yazmanın yolu `min()`; eski WebView
 * sürümlerinde o bildirim sessizce düşüyor ve gecikmeyle birlikte animasyonun
 * tamamı gidiyordu.
 */
export function kartGirisi(sira: number): {
  className: string
  style: React.CSSProperties
} {
  return {
    className: 'kart-girisi',
    style: { animationDelay: `${Math.min(sira, 7) * 32}ms` },
  }
}

export function Kart({
  className,
  ...props
}: React.ComponentProps<'div'>) {
  return (
    <div
      className={cn('golge-kart rounded-2xl bg-card p-4 text-card-foreground', className)}
      {...props}
    />
  )
}

const butonBicimleri = {
  birincil: 'bg-primary-dolu text-white active:brightness-95',
  ikincil: 'bg-muted text-foreground active:brightness-95',
  hayalet: 'bg-transparent text-muted-foreground active:bg-muted',
  tehlike: 'bg-transparent text-danger active:bg-danger/10',
} as const

const butonBoylari = {
  normal: 'h-11 px-4 text-[15px]',
  kucuk: 'h-9 px-3 text-sm',
  simge: 'h-10 w-10',
} as const

export function Buton({
  bicim = 'birincil',
  boy = 'normal',
  className,
  ...props
}: React.ComponentProps<'button'> & {
  bicim?: keyof typeof butonBicimleri
  boy?: keyof typeof butonBoylari
}) {
  return (
    <button
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-xl font-bold transition',
        'disabled:pointer-events-none disabled:opacity-45',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
        butonBicimleri[bicim],
        butonBoylari[boy],
        className,
      )}
      {...props}
    />
  )
}

export function Alan({ className, ...props }: React.ComponentProps<'input'>) {
  return (
    <input
      className={cn(
        'h-11 w-full rounded-xl border border-input bg-background px-3 text-[15px]',
        'placeholder:text-muted-foreground/70',
        'focus-visible:border-ring focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring/40',
        className,
      )}
      {...props}
    />
  )
}

/**
 * Yazılabilir seçim kutusu: kullanıcı listeden seçebilir ya da kendi metnini
 * yazabilir (alışveriş sitelerindeki şehir kutusu gibi). Öneriler `onPointerDown`
 * ile seçilir; `onClick` kullanılsaydı input'un blur'ü listeyi önce kapatırdı.
 */
export function SecmeliAlan({
  deger,
  onDegis,
  oneriler,
  className,
  ...props
}: Omit<React.ComponentProps<'input'>, 'value' | 'onChange'> & {
  deger: string
  onDegis: (deger: string) => void
  oneriler: string[]
}) {
  const [acik, setAcik] = useState(false)
  const gorunen = acik ? oneriler.slice(0, 8) : []

  return (
    <div className="relative">
      <Alan
        value={deger}
        onChange={(e) => {
          onDegis(e.target.value)
          setAcik(true)
        }}
        onFocus={() => setAcik(true)}
        onBlur={() => setAcik(false)}
        autoComplete="off"
        role="combobox"
        aria-expanded={acik}
        className={cn('pr-9', className)}
        {...props}
      />

      <ChevronDown
        size={18}
        aria-hidden
        className={cn(
          'pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground transition-transform',
          acik && 'rotate-180',
        )}
      />

      {gorunen.length > 0 && (
        <ul className="absolute inset-x-0 top-[calc(100%+4px)] z-30 max-h-56 overflow-y-auto rounded-xl border border-border bg-card py-1 shadow-lg">
          {gorunen.map((oneri) => (
            <li key={oneri}>
              <button
                type="button"
                // Seçim blur'den önce yakalanmalı, yoksa liste kapanıp tıklama kaybolur
                onPointerDown={(e) => {
                  e.preventDefault()
                  onDegis(oneri)
                  setAcik(false)
                }}
                className="w-full px-3 py-2 text-left text-sm active:bg-muted"
              >
                {oneri}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export function Etiket({ className, ...props }: React.ComponentProps<'label'>) {
  return (
    <label
      className={cn('mb-1.5 block text-sm font-medium text-muted-foreground', className)}
      {...props}
    />
  )
}

/**
 * Araç ekranının sağ üstündeki simge kutusu.
 *
 * İlk kez İstatistik'in yeni tasarımında geldi; bütün araçlara yayıldı ki
 * ekran, açıldığı kutucukla aynı yüzü taşısın. Simge `KARTLAR`dan okunuyor —
 * elle yazılsaydı kutucuk değişince başlık eski simgede kalırdı.
 */
export function AracSimgesi({ arac }: { arac: Ekran }) {
  const ikon = KARTLAR.find((k) => k.id === arac)?.ikon
  if (!ikon) return null
  return (
    <span
      aria-hidden
      className="grid size-11 shrink-0 place-items-center rounded-[15px] bg-primary-soft text-primary"
    >
      <KatalogSimgesi anahtar={ikon} />
    </span>
  )
}

/**
 * Alt ekranın geri eylemi. `AppShell` açık ekranın çevresine koyuyor; başlık
 * (`BaslikSatiri` ya da kendi başlığını çizen ekran) `useGeriEylemi` ile
 * alıyor ve düğmeyi kendi satırına, başlığın soluna yerleştiriyor.
 *
 * Neden prop değil: geri düğmesi olan on beşten fazla ekran var ve hepsi
 * aynı tek eylemi elden ele taşıyacaktı. `sahiplen`: düğmeyi kendi
 * başlığında çizen biri var mı, kabuk bunu sayıyor; yoksa (başlığı kendine
 * özgü bir alt görünüm) düğmeyi kendisi tek başına çiziyor — hiçbir ekran
 * geri düğmesiz kalmıyor.
 */
export const GeriBaglami = createContext<{
  geri: () => void
  sahiplen: () => () => void
} | null>(null)

/**
 * Açık ekranın geri eylemi; ekran dışında (sekmeler, deneme formu) `null`.
 * Çağıran düğmeyi çizmeyi üstlenir — kabuk o zaman kendi yedeğini çizmez.
 */
export function useGeriEylemi(): (() => void) | null {
  const baglam = useContext(GeriBaglami)
  // Boyamadan önce: kabuğun yedek düğmesi bir kare bile görünmesin.
  useLayoutEffect(() => baglam?.sahiplen(), [baglam])
  return baglam?.geri ?? null
}

/**
 * Alt ekranların geri düğmesi: başlığın solunda, başlıkla aynı satırda
 * yuvarlak cam düğme (`.geri-dugmesi`, `globals.css`). Başlığın üstünde ayrı
 * satırdaki yazılı "← Geri" düğmesinin yerine geldi (kullanıcı istedi,
 * 2026-11-26): kötü görünüyordu ve başlığı aşağı itiyordu.
 *
 * Görünen daire 40 px, düğmenin kendisi 44 px: dokunma hedefi parmağa göre,
 * daire başlığa göre. Eksi kenar boşluğu dairenin solunu içeriğin hizasına
 * çekiyor.
 */
export function GeriDugmesi({
  onClick,
  etiket = 'Geri',
  className,
}: {
  onClick: () => void
  /** Ekran okuyucu adı; Pomodoro'nun odak sahnesi "Ekrandan çık" diyor. */
  etiket?: string
  className?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={etiket}
      className={cn('group -m-0.5 grid size-11 shrink-0 place-items-center', className)}
    >
      <span className="geri-dugmesi grid size-10 place-items-center rounded-full text-foreground">
        <ChevronLeft size={19} strokeWidth={2.4} aria-hidden />
      </span>
    </button>
  )
}

export function BaslikSatiri({
  baslik,
  sag,
  ortala,
  arac,
  gizli,
}: {
  baslik: string
  /** Başlık yalnız ekran okuyucuya: sayfanın kendi büyük başlığı var (arkadaş kartı). */
  gizli?: boolean
  /**
   * Araç ekranıysa sağa o aracın simgesi konur (`sag` verilmemişse). Araç
   * başlığında `ortala` yok sayılıyor — bkz. aşağıdaki not.
   */
  arac?: Ekran
  sag?: React.ReactNode
  /**
   * Başlığı sayfanın ortasına alır; `sag` sağ üst köşeye konumlanır.
   * Sağdaki düğme akışta kalsaydı metni ortalamaz, yana iterdi.
   */
  ortala?: boolean
}) {
  /*
    Araç ekranlarının başlığı tek düzende: solda başlık, sağda simge kutusu,
    ikisi dikeyde aynı eksende. Başlığın altında açıklama satırı yok — bir
    süre her araç kendi alt yazısını taşıyordu ("2026-2027 ders yılı",
    "3 görev bekliyor"…) ve kullanıcı kaldırılmasını istedi: yazının boyu
    ekrandan ekrana değiştiği için başlıklar simgenin karşısında her araçta
    başka yükseklikte duruyordu. Denemeler bir süre ortalıydı; o da sola
    geçti, sekmeler arasında gidip gelirken başlık yerinden oynamasın.

    Bu kural sonra bütün başlıklara yayıldı: hiçbir ekranın başlığının
    altında açıklama yok (Gizlilik ve Koşullar, Öneri ve hata bildir da bir
    süre taşıyordu). Kullanıcı istedi — başlık zaten ekranın ne olduğunu
    söylüyor, alt yazı yalnızca içeriği aşağı itiyordu.

    Başlığın boyu simge kutusuna göre (44 piksel kutu, 26 piksel yazı): satır
    yüksekliği kutunun kendisi, yani başlık kutunun tam karşısında duruyor.
  */
  /*
    Alt ekranda geri düğmesi başlığın solunda, aynı satırda (`GeriDugmesi`);
    44 piksellik düğme başlık satırının yüksekliğiyle aynı, ortaları hizalı.
  */
  const geri = useGeriEylemi()
  const geriDugmesi = geri && <GeriDugmesi onClick={geri} />

  if (arac) {
    return (
      // `sutun-boyu`: iki sütunlu tablet ekranında başlık iki sütunu kaplıyor.
      <div className="sutun-boyu mb-4 flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          {geriDugmesi}
          <h1 className="flex min-h-11 items-center font-display text-[26px] font-extrabold leading-tight tracking-tight">
            {baslik}
          </h1>
        </div>
        {sag ?? <AracSimgesi arac={arac} />}
      </div>
    )
  }

  if (ortala) {
    // Geri düğmesi de mutlak konumda: akışta kalsaydı başlığı ortadan iterdi.
    return (
      <div className={cn('relative mb-4 px-12 text-center', geri && 'flex min-h-11 items-center justify-center')}>
        {geri && <div className="absolute inset-y-0 left-0 flex items-center">{geriDugmesi}</div>}
        <h1 className="font-display text-2xl font-extrabold tracking-tight">{baslik}</h1>
        {sag && <div className="absolute right-0 top-0">{sag}</div>}
      </div>
    )
  }

  return (
    <div className={cn('mb-4 flex justify-between gap-3', geri ? 'items-center' : 'items-end')}>
      <div className="flex min-w-0 items-center gap-2.5">
        {geriDugmesi}
        <h1 className={cn('font-display text-2xl font-extrabold tracking-tight', gizli && 'sr-only')}>{baslik}</h1>
      </div>
      {sag}
    </div>
  )
}

/**
 * Yan yana seçenekler, biri seçili (Sayfam, sıralama, oda süresi). Seçili
 * parça `bg-secili`: koyu temada kart rengi izden ayrılmıyor.
 */
export function Segment<T extends string | number>({
  etiket,
  secenekler,
  secili,
  onSec,
  className,
}: {
  /** Ekran okuyucu için grubun adı. */
  etiket: string
  secenekler: readonly { deger: T; ad: string }[]
  secili: T
  onSec: (deger: T) => void
  className?: string
}) {
  return (
    <div role="group" aria-label={etiket} className={cn('flex gap-1 rounded-2xl bg-muted p-1', className)}>
      {secenekler.map((s) => (
        <button
          key={s.deger}
          type="button"
          aria-pressed={s.deger === secili}
          onClick={() => onSec(s.deger)}
          className={cn(
            'h-11 min-w-0 flex-1 rounded-[13px] px-1 text-sm font-extrabold whitespace-nowrap transition',
            s.deger === secili ? 'bg-secili text-foreground shadow-sm ring-1 ring-secili-kenar' : 'text-muted-foreground',
          )}
        >
          {s.ad}
        </button>
      ))}
    </div>
  )
}

export function BosDurum({
  simge,
  baslik,
  aciklama,
  eylem,
}: {
  simge: React.ReactNode
  baslik: string
  aciklama: string
  eylem?: React.ReactNode
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border px-6 py-12 text-center">
      <div className="mb-3 text-muted-foreground/60">{simge}</div>
      <p className="font-medium">{baslik}</p>
      <p className="mt-1 max-w-xs text-sm text-muted-foreground">{aciklama}</p>
      {eylem && <div className="mt-4">{eylem}</div>}
    </div>
  )
}

/** Sayı istatistiği kutusu: etiket + değer (+ isteğe bağlı alt not). */
export function Deger({
  etiket,
  deger,
  altNot,
  vurgu,
  className,
}: {
  etiket: string
  deger: React.ReactNode
  altNot?: React.ReactNode
  vurgu?: boolean
  className?: string
}) {
  return (
    <div className={cn('rounded-xl bg-muted/60 px-3 py-2.5', className)}>
      <p className="text-xs text-muted-foreground">{etiket}</p>
      <p
        className={cn(
          'font-display text-xl font-extrabold',
          vurgu ? 'text-primary' : 'text-foreground',
        )}
      >
        {deger}
      </p>
      {altNot && <p className="mt-0.5 text-xs text-muted-foreground">{altNot}</p>}
    </div>
  )
}

/** Onay isteyen yıkıcı işlemler için basit alt sayfa. */
/**
 * Aç/kapa anahtarı — yalnızca çizim, durumu çağıran tutuyor.
 *
 * `button` değil `span`: her kullanıldığı yerde satırın tamamı zaten
 * tıklanabilir ve anahtarı ayrıca düğme yapmak, düğme içinde düğme demekti.
 */
export function Anahtar({ acik }: { acik: boolean }) {
  return (
    <span
      className={cn(
        'relative h-[27px] w-[46px] shrink-0 rounded-full transition',
        acik ? 'bg-primary-dolu' : 'bg-muted',
      )}
    >
      <span
        className={cn(
          'absolute top-[3px] size-[21px] rounded-full bg-white shadow transition-all',
          acik ? 'left-[22px]' : 'left-[3px]',
        )}
      />
    </span>
  )
}

// Açılma sırası, iç içe onaylarda yalnız son pencerenin tuş ve odağı
// almasını sağlar. Mobil Geri için mevcut geri katmanı ayrıca korunur.
const onayOdakYigini: HTMLDivElement[] = []
// Array.at iOS 15.0–15.3 WebView'da yok; onay kurulumunda hata vermesin.
const enUstOnay = () => onayOdakYigini[onayOdakYigini.length - 1]

export function Onay({
  acik,
  baslik,
  aciklama,
  onayMetni = 'Sil',
  tehlikeli = true,
  yalnizOnay = false,
  onaydanSonraKapat = true,
  onOnayla,
  onIptal,
}: {
  acik: boolean
  baslik: string
  aciklama: string
  onayMetni?: string
  /**
   * Onay düğmesi kırmızı mı. Varsayılan evet: pencerenin çoğu silme ve
   * çıkış onayı. Geri alınabilen bir işte (görevi ertelemek) kırmızı düğme
   * yapılan şeyi olduğundan tehlikeli gösterirdi; orada markanın dolgusu.
   */
  tehlikeli?: boolean
  /** Yalnız bilgi penceresi: "Vazgeç" yok, tek "Tamam" benzeri düğme. */
  yalnizOnay?: boolean
  /** Kalıcı yazımın sonucuna göre kapanan pencerede kapatmayı çağıran yönetir. */
  onaydanSonraKapat?: boolean
  onOnayla: () => void
  onIptal: () => void
}) {
  // Geri tuşu onayı iptal etsin; yoksa ekrandan tamamen çıkardı.
  useGeriKatmani(acik, onIptal)
  const baslikId = useId()
  const aciklamaId = useId()
  const iptalRef = useRef<HTMLButtonElement>(null)
  const pencereRef = useRef<HTMLDivElement>(null)
  const iptalIslemi = useRef(onIptal)

  useLayoutEffect(() => {
    iptalIslemi.current = onIptal
  }, [onIptal])

  useLayoutEffect(() => {
    const pencere = pencereRef.current
    if (!acik || !pencere) return
    const onceki = document.activeElement
    const ustte = () => enUstOnay() === pencere
    const iptaleOdaklan = () => iptalRef.current?.focus({ preventScroll: true })

    const odagiKoru = (olay: FocusEvent) => {
      if (ustte() && olay.target instanceof Node && !pencere.contains(olay.target)) {
        iptaleOdaklan()
      }
    }

    // Örneğin zemine fare ile basıldığında odak body'ye düşebilir. O
    // durumda React'in pencere içindeki tuş işleyicisi çağrılmaz.
    const disaridaTusaBas = (olay: KeyboardEvent) => {
      if (!ustte() || pencere.contains(document.activeElement)) return
      olay.stopPropagation()
      if (olay.key === 'Escape') {
        olay.preventDefault()
        iptalIslemi.current()
      } else if (olay.key === 'Tab') {
        olay.preventDefault()
        iptaleOdaklan()
      }
    }

    onayOdakYigini.push(pencere)
    document.addEventListener('focusin', odagiKoru)
    document.addEventListener('keydown', disaridaTusaBas, true)
    iptaleOdaklan()
    return () => {
      const enUstteydi = ustte()
      document.removeEventListener('focusin', odagiKoru)
      document.removeEventListener('keydown', disaridaTusaBas, true)
      const sira = onayOdakYigini.lastIndexOf(pencere)
      if (sira >= 0) onayOdakYigini.splice(sira, 1)
      if (!enUstteydi) return

      const ustOnay = enUstOnay()
      if (
        onceki instanceof HTMLElement &&
        onceki.isConnected &&
        (!ustOnay || ustOnay.contains(onceki))
      ) {
        onceki.focus({ preventScroll: true })
        if (document.activeElement === onceki) return
      }
      if (ustOnay) {
        ustOnay.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus({ preventScroll: true })
        return
      }
      // Silinen satırın açıcı düğmesi artık yoksa gezinmeye içerikten dön.
      const anaIcerik = document.querySelector('main')
      if (anaIcerik) {
        const oncekiTab = anaIcerik.getAttribute('tabindex')
        if (oncekiTab === null) anaIcerik.setAttribute('tabindex', '-1')
        anaIcerik.focus({ preventScroll: true })
        if (oncekiTab === null) anaIcerik.removeAttribute('tabindex')
      }
    }
  }, [acik])

  const klavye = (olay: React.KeyboardEvent<HTMLDivElement>) => {
    // Enter/Space düğmeyi doğal olarak etkinleştirir. Tuşu önleme;
    // yalnızca arkadaki oyunun global kısayoluna gitmesini engelle.
    olay.stopPropagation()
    if (enUstOnay() !== olay.currentTarget) return
    if (olay.key === 'Escape') {
      olay.preventDefault()
      onIptal()
      return
    }
    if (olay.key !== 'Tab') return
    const dugmeler = olay.currentTarget.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')
    const ilk = dugmeler[0]
    const son = dugmeler[dugmeler.length - 1]
    const odak = document.activeElement
    if (ilk && son && (!olay.currentTarget.contains(odak) || (olay.shiftKey ? odak === ilk : odak === son))) {
      olay.preventDefault()
      const sonraki = olay.shiftKey ? son : ilk
      sonraki.focus()
    }
  }

  if (!acik) return null
  return (
    <div
      className="katman-zemin fixed inset-0 z-50 flex items-end justify-center bg-black/40 px-4 pt-[calc(1rem+var(--guvenli-ust))] pb-[calc(1rem+var(--guvenli-alt))]"
      onMouseDown={(olay) => {
        if (olay.target === olay.currentTarget) olay.preventDefault()
      }}
    >
      <div
        ref={pencereRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={baslikId}
        aria-describedby={aciklama ? aciklamaId : undefined}
        onKeyDown={klavye}
        className="alt-pencere-girisi w-full max-w-md rounded-2xl border border-border bg-card p-5"
      >
        <p id={baslikId} className="font-display text-lg font-extrabold">{baslik}</p>
        <p id={aciklamaId} className="mt-1 text-sm text-muted-foreground">{aciklama}</p>
        <div className="mt-5 flex gap-2">
          {!yalnizOnay && (
            <Buton ref={iptalRef} type="button" bicim="ikincil" className="flex-1" onClick={onIptal}>
              Vazgeç
            </Buton>
          )}
          <Buton
            type="button"
            className={cn('flex-1', tehlikeli && 'bg-danger-dolu text-white')}
            onClick={() => {
              onOnayla()
              if (onaydanSonraKapat) onIptal()
            }}
          >
            {onayMetni}
          </Buton>
        </div>
      </div>
    </div>
  )
}

/**
 * Tanıtım turu sürüyor mu. Sürerken ✕ onayları sorulmuyor: spot ışığı
 * vurgulanan hedefin dışındaki her dokunuşu yutuyor, onay penceresi de hedefin
 * dışında — tur kilitlenirdi (tur ✕'e bastırıyor: deneme formu, demo oyun).
 */
export function useTanitimSuruyor() {
  return useContext(TanitimBaglami)?.tanitimdaMi === true
}

/**
 * Kapatma (✕) düğmelerinin onayı. Kullanıcı istedi: ✕ yalnızca hemen geri
 * gelmeyecek bir şey kaybolacaksa sorar (yazılmış metin, girilmiş sayılar,
 * okunmuş sonuç); öbür ✕'ler sormadan kapanır. Koşulu çağıran yer kurar:
 * `girildi ? sor(kapat) : kapat()`.
 *
 * `sor(kapat)` pencereyi açar; "Çık" denince `kapat` hiç değiştirilmeden
 * çağrılır, böylece katmanın kendi kapanış yolu (perde, `cikiyor` bayrağı,
 * geri yığını) aynen çalışır. Pencere `body`ye taşınıyor: ✕'lerin bir kısmı
 * z-[70]'lik katmanların ya da transform'lu kapların içinde; orada çizilse
 * altta kalabilir ya da kabın içine hapsolurdu.
 *
 * Geri tuşu, kenardan kaydırma ve aşağı çekerek kapatma sormaz: istek
 * "kapatma tuşları" içindi.
 */
export function useKapatmaOnayi({
  baslik = 'Çıkmak istediğine emin misin?',
  aciklama,
  onayMetni = 'Çık',
}: {
  baslik?: string
  aciklama: string
  onayMetni?: string
}) {
  const [bekleyen, setBekleyen] = useState<{ kapat: () => void } | null>(null)
  const tanitimda = useTanitimSuruyor()

  function sor(kapat: () => void) {
    if (tanitimda) kapat()
    else setBekleyen({ kapat })
  }

  // React olayları portaldan da ata kabarır: pencerede bir dokunuş, onu çizen
  // katmanın "zemine basınca kapan" ya da "dokununca ilerle" işleyicisine
  // ulaşıp Vazgeç'i kapatmaya çevirirdi.
  const durdur = (e: React.SyntheticEvent) => e.stopPropagation()

  const pencere = bekleyen
    ? createPortal(
        <div
          className="relative z-[100]"
          onClick={durdur}
          onPointerDown={durdur}
          onPointerUp={durdur}
          onTouchStart={durdur}
          onTouchEnd={durdur}
        >
          <Onay
            acik
            baslik={baslik}
            aciklama={aciklama}
            onayMetni={onayMetni}
            onOnayla={bekleyen.kapat}
            onIptal={() => setBekleyen(null)}
          />
        </div>,
        document.body,
      )
    : null

  return { sor, pencere }
}

/** Günlük hedef ilerlemesini gösteren halka. Yüzde 100'ü aşarsa halka doldu kalır. */
export function Halka({
  deger,
  hedef,
  boyut = 132,
  kalinlik = 10,
  renk,
  children,
}: {
  deger: number
  hedef: number
  boyut?: number
  kalinlik?: number
  /** Rengi sabitler. Verilmezse dolunca yeşile döner (günlük hedef davranışı). */
  renk?: string
  children?: React.ReactNode
}) {
  const yaricap = (boyut - kalinlik) / 2
  const cevre = 2 * Math.PI * yaricap
  const oran = hedef > 0 ? Math.min(1, deger / hedef) : 0

  return (
    <div className="relative" style={{ width: boyut, height: boyut }}>
      <svg width={boyut} height={boyut} className="-rotate-90">
        <circle
          cx={boyut / 2}
          cy={boyut / 2}
          r={yaricap}
          fill="none"
          stroke="var(--muted)"
          strokeWidth={kalinlik}
        />
        <circle
          cx={boyut / 2}
          cy={boyut / 2}
          r={yaricap}
          fill="none"
          stroke={renk ?? (oran >= 1 ? 'var(--ikincil)' : 'var(--primary)')}
          strokeWidth={kalinlik}
          strokeLinecap="round"
          strokeDasharray={cevre}
          strokeDashoffset={cevre * (1 - oran)}
          className="transition-[stroke-dashoffset] duration-500"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        {children}
      </div>
    </div>
  )
}

/** Uyarı / bilgi şeridi. Sıralama ekranındaki "tahmindir" notu bunu kullanır. */
export function Not({
  tur = 'bilgi',
  className,
  children,
}: {
  tur?: 'bilgi' | 'uyari' | 'tehlike'
  className?: string
  children: React.ReactNode
}) {
  const bicimler = {
    bilgi: 'bg-muted/70 text-muted-foreground',
    uyari: 'bg-warning/12 text-warning',
    tehlike: 'bg-danger/12 text-danger',
  } as const

  return (
    <div className={cn('rounded-xl px-3 py-2.5 text-sm leading-relaxed', bicimler[tur], className)}>
      {children}
    </div>
  )
}

/** Seçilebilir çip — ders seçimi ve şablon seçimi bunu kullanır. */
/**
 * Tam genişlikte açık/kapalı seçim satırı.
 *
 * Çipten farkı: adın altında bir örnek satırı taşıyabiliyor ve sağdaki halka
 * seçili olup olmadığını yazıdan bağımsız söylüyor. Tanıtım ekranındaki
 * "hangi sorular gelsin" seçimleri bunu kullanıyor — iki satırlık çipler
 * yan yana dizildiğinde farklı yükseklikte kalıyor ve örnek metni sıkışıyordu.
 */
export function SecimSatiri({
  ad,
  ornek,
  secili,
  ornekRakam,
  className,
  ...props
}: React.ComponentProps<'button'> & {
  ad: string
  /** Adın altındaki tek satırlık örnek. */
  ornek?: string
  secili: boolean
  /** Örnek sayı içeriyorsa rakam biçimiyle çizilsin. */
  ornekRakam?: boolean
}) {
  return (
    <button
      type="button"
      aria-pressed={secili}
      className={cn(
        'flex w-full items-center justify-between gap-3 rounded-2xl border-2 px-4 py-3.5 text-left transition',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
        secili
          ? 'border-primary-dolu bg-primary-dolu text-white'
          : 'border-border bg-muted/50 text-foreground active:brightness-95',
        className,
      )}
      {...props}
    >
      <span className="min-w-0">
        <span className="block text-sm font-extrabold leading-tight">{ad}</span>
        {ornek && (
          <span
            className={cn(
              'mt-0.5 block text-xs leading-tight',
              ornekRakam && 'rakam',
              secili ? 'text-white/80' : 'text-muted-foreground',
            )}
          >
            {ornek}
          </span>
        )}
      </span>
      <span
        aria-hidden
        className={cn(
          'flex size-[26px] flex-none items-center justify-center rounded-full text-sm font-extrabold',
          secili ? 'bg-white/25 text-white' : 'bg-muted text-muted-foreground',
        )}
      >
        {secili ? '✓' : '+'}
      </span>
    </button>
  )
}

/**
 * Süzgeç kutusu — `Cip`in köşeli, açık zeminli hâli. Pomodoro'daki ders
 * kutularından (`DersKutusu`) türedi: seçiliyken dolu turuncu değil, açık
 * zemin + turuncu çerçeve. Dolu turuncu yuvarlak çip, ekranın asıl eylem
 * düğmesiyle ("Deneme ekle", "Soru ekle") aynı ağırlıkta görünüyordu; süzgeç
 * bir eylem değil. Denemeler'in tür süzgeci ve Yanlış Soru Bankası'nın
 * sekme/ders süzgeçleri bunu kullanıyor.
 */
export function SuzgecKutusu({
  secili,
  className,
  ...props
}: React.ComponentProps<'button'> & { secili: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={secili}
      className={cn(
        'flex h-9 shrink-0 items-center justify-center rounded-[11px] border px-3 text-[13px] transition',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
        secili
          ? 'border-[1.5px] border-primary-parlak bg-primary-soft font-extrabold text-primary'
          : 'border-border bg-card font-bold text-muted-foreground active:bg-muted',
        className,
      )}
      {...props}
    />
  )
}

export function Cip({
  secili,
  className,
  ...props
}: React.ComponentProps<'button'> & { secili?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={secili}
      className={cn(
        'rounded-full border px-3 py-1.5 text-sm font-bold transition',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
        secili
          ? 'border-primary-dolu bg-primary-dolu text-white'
          : 'border-border bg-card text-muted-foreground active:bg-muted',
        className,
      )}
      {...props}
    />
  )
}
