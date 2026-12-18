'use client'

import { useEffect, useId, useRef, type ReactNode } from 'react'
import { Info } from 'lucide-react'
import { Buton } from '@/components/ui'
import { useGeriKatmani } from '@/lib/geri'
import { useAsagiKaydirKapat } from '@/lib/asagi-kaydir'
import { cn } from '@/lib/utils'

/**
 * Ekranın uyarı ve kaynak notunu açan küçük (i). Altta sürekli duran not
 * kutularının yerine (kullanıcı istedi, 2026-12-16): ekranı karıştırıyorlardı.
 */
export function BilgiDugmesi({
  etiket,
  onClick,
  className,
}: {
  etiket: string
  onClick: () => void
  className?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={etiket}
      className={cn(
        'grid size-11 shrink-0 place-items-center rounded-full text-muted-foreground transition active:opacity-70',
        className,
      )}
    >
      <Info size={19} aria-hidden />
    </button>
  )
}

export function BilgiPenceresi({
  acik,
  baslik,
  onKapat,
  children,
}: {
  acik: boolean
  baslik: string
  onKapat: () => void
  children: ReactNode
}) {
  // Geri tuşu pencereyi kapatsın; yoksa ekrandan tamamen çıkardı.
  useGeriKatmani(acik, onKapat)
  if (!acik) return null
  return (
    <Pencere baslik={baslik} onKapat={onKapat}>
      {children}
    </Pencere>
  )
}

function Pencere({ baslik, onKapat, children }: { baslik: string; onKapat: () => void; children: ReactNode }) {
  const baslikId = useId()
  const tamamRef = useRef<HTMLButtonElement>(null)
  const kutuRef = useAsagiKaydirKapat(onKapat)
  useEffect(() => {
    tamamRef.current?.focus({ preventScroll: true })
  }, [])

  return (
    <div
      className="katman-zemin fixed inset-0 z-50 flex items-end justify-center bg-black/40 px-4 pt-[calc(1rem+var(--guvenli-ust))] pb-[calc(1rem+var(--guvenli-alt))]"
      onClick={(olay) => {
        if (olay.target === olay.currentTarget) onKapat()
      }}
    >
      <div
        ref={kutuRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={baslikId}
        onKeyDown={(olay) => {
          if (olay.key === 'Escape') onKapat()
        }}
        className="alt-pencere-girisi w-full max-w-md rounded-2xl border border-border bg-card p-5"
      >
        <p id={baslikId} className="font-display text-lg font-extrabold">
          {baslik}
        </p>
        <div className="mt-2 space-y-2 text-sm text-muted-foreground">{children}</div>
        <Buton ref={tamamRef} type="button" className="mt-5 w-full" onClick={onKapat}>
          Tamam
        </Buton>
      </div>
    </div>
  )
}
