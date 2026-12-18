'use client'

import { useEffect, useId, useRef } from 'react'
import { Info } from 'lucide-react'
import { Buton } from '@/components/ui'
import { useGeriKatmani } from '@/lib/geri'
import { useAsagiKaydirKapat } from '@/lib/asagi-kaydir'
import { KATALOG_VERI_YILI } from '@/lib/hedef-katalog'
import { cn } from '@/lib/utils'

/** Sayıların nereden geldiğini anlatan pencereyi açan küçük (i). */
export function BilgiDugmesi({ onClick, className }: { onClick: () => void; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Bu sayılar nereden geliyor?"
      className={cn(
        // Daire 32 px ama dokunma alanı parmağa göre (44 px); satırı şişirmesin.
        'relative grid size-8 shrink-0 place-items-center rounded-full text-muted-foreground transition after:absolute after:-inset-1.5 active:opacity-70',
        className,
      )}
    >
      <Info size={17} aria-hidden />
    </button>
  )
}

/**
 * Tahmin ve ÖSYM notu. Sayfanın altında sürekli duran iki kutuydu; kullanıcı
 * kaldırttı. Not kaybolmuyor: (i) her iki görünümde de var, sayıların yanında
 * da "~" ve "tahminî" yazıyor.
 */
export function BilgiPenceresi({ acik, onKapat }: { acik: boolean; onKapat: () => void }) {
  // Geri tuşu pencereyi kapatsın; yoksa ekrandan tamamen çıkardı.
  useGeriKatmani(acik, onKapat)
  if (!acik) return null
  return <Pencere onKapat={onKapat} />
}

function Pencere({ onKapat }: { onKapat: () => void }) {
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
          Bu sayılar nereden geliyor?
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          Senin sıran, kalan net ve taban puan <strong className="text-foreground">tahmindir</strong>.
          Sıranı son TYT ve AYT denemenden (Dil'de YDT) hesaplıyorum; eksik neti derslerine, her
          derste ne kadar yolun kaldığına göre paylaştırıyorum.
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          Yalnız birini girdiysen ötekinde de aynı seviyede olduğunu varsayıyorum. Seviye tespit
          sınavı sıralamaya katılmaz.
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          Üniversitelerin yanındaki sıra, {KATALOG_VERI_YILI} yılında yerleşenlerin başarı sırası.
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          Rabi ÖSYM ile bağlantılı değildir; sayılar ÖSYM'nin herkese açık yayınlarından
          derlenmiştir.
        </p>
        <Buton ref={tamamRef} type="button" className="mt-5 w-full" onClick={onKapat}>
          Tamam
        </Buton>
      </div>
    </div>
  )
}
