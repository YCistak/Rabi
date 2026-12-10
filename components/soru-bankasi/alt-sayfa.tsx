'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useAsagiKaydirKapat } from '@/lib/asagi-kaydir'
import { useGeriKatmani } from '@/lib/geri'
import { cn } from '@/lib/utils'

/** Kapanış animasyonunun süresi (ms); `.alt-pencere-cikisi` ile aynı olmalı. */
export const KAPANIS_SURESI = 200

/**
 * Soru Bankası'nın alttan açılan sayfası (seçim, başlat, cevap kâğıdı,
 * onaylar). Harita'daki seçim penceresiyle aynı dil: tutamak, aşağı çekerek
 * ya da zemine dokunarak kapanır, Geri tuşu kapatır.
 *
 * Kapanış önce animasyonu oynatır, sonra `onKapat`; bir düğme kapandıktan
 * sonra iş yapacaksa (testi açmak) `kapat(sonra)` ile verir — pencere
 * kalkmadan arkadaki ekran değişmesin.
 */
export function AltSayfa({
  etiket,
  onKapat,
  children,
  className,
}: {
  etiket: string
  onKapat: () => void
  children: (kapat: (sonra?: () => void) => void) => React.ReactNode
  className?: string
}) {
  const [kapaniyor, setKapaniyor] = useState(false)
  const onKapatRef = useRef(onKapat)
  onKapatRef.current = onKapat
  const zamanlayici = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(zamanlayici.current), [])

  const kapaniyorRef = useRef(false)
  const kapat = useCallback((sonra?: () => void) => {
    if (kapaniyorRef.current) return
    kapaniyorRef.current = true
    setKapaniyor(true)
    zamanlayici.current = window.setTimeout(() => {
      onKapatRef.current()
      sonra?.()
    }, KAPANIS_SURESI)
  }, [])
  const bosKapat = useCallback(() => kapat(), [kapat])
  useGeriKatmani(true, bosKapat)
  const kaydir = useAsagiKaydirKapat(onKapat)

  // Pencere açıkken arkadaki sayfa kaymasın (Harita seçim penceresindeki sebep).
  useEffect(() => {
    const onceki = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = onceki
    }
  }, [])

  return (
    <div
      className={cn(
        // Tablette ortada pencere (`tablet-orta-*`, hareket-ve-gecisler.md).
        'tablet-orta-zemin fixed inset-0 z-[60] flex items-end justify-center bg-perde',
        kapaniyor ? 'katman-zemin-cikisi' : 'katman-zemin',
      )}
      onClick={() => kapat()}
    >
      <div
        ref={kaydir}
        role="dialog"
        aria-modal="true"
        aria-label={etiket}
        className={cn(
          'tablet-orta-pencere flex max-h-[88dvh] w-full max-w-md flex-col overflow-y-auto overscroll-contain rounded-t-[26px] bg-card px-4 pt-2.5 tablet:px-5 tablet:pt-5 pb-[calc(var(--guvenli-alt)+18px)] shadow-[0_-12px_34px_rgba(90,60,35,0.18)]',
          kapaniyor ? 'alt-pencere-cikisi pointer-events-none' : 'alt-pencere-girisi',
          className,
        )}
        onClick={(olay) => olay.stopPropagation()}
      >
        <button
          type="button"
          onClick={() => kapat()}
          aria-label="Kapat"
          className="tablet-orta-tutamac mx-auto flex h-6 w-16 shrink-0 items-center justify-center"
        >
          <span className="h-1 w-10 rounded-sm bg-grid" />
        </button>
        {children(kapat)}
      </div>
    </div>
  )
}

/** Alt sayfadaki iki düğmeli onay ("Boşlara dön" / "Yine de bitir"). */
export function AltOnay({
  baslik,
  aciklama,
  iptalMetni = 'Vazgeç',
  onayMetni,
  tehlikeli = false,
  ek,
  onOnayla,
  onKapat,
}: {
  baslik: string
  aciklama: React.ReactNode
  iptalMetni?: string
  onayMetni: React.ReactNode
  tehlikeli?: boolean
  /** Açıklamanın altında (boş soru çipleri). */
  ek?: (kapat: (sonra?: () => void) => void) => React.ReactNode
  onOnayla: () => void
  onKapat: () => void
}) {
  return (
    <AltSayfa etiket={baslik} onKapat={onKapat}>
      {(kapat) => (
        <div className="pt-1">
          <h2 className="font-display text-[19px] font-extrabold tracking-tight">{baslik}</h2>
          <p className="mt-1.5 mb-3 text-[15px] leading-snug font-bold text-muted-foreground">{aciklama}</p>
          {ek?.(kapat)}
          <div className="mt-2 flex gap-2">
            <button
              type="button"
              onClick={() => kapat()}
              className="min-h-[52px] flex-1 rounded-2xl bg-muted px-3 font-extrabold whitespace-nowrap active:scale-[0.98]"
            >
              {iptalMetni}
            </button>
            <button
              type="button"
              onClick={() => kapat(onOnayla)}
              className={cn(
                'flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-2xl px-3 font-extrabold whitespace-nowrap text-white active:scale-[0.98]',
                tehlikeli ? 'bg-danger-dolu' : 'bg-primary-parlak',
              )}
            >
              {onayMetni}
            </button>
          </div>
        </div>
      )}
    </AltSayfa>
  )
}
