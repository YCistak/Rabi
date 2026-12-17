'use client'

import { useEffect, useRef, useState } from 'react'
import { Check, ChevronRight, Plus } from 'lucide-react'
import { Kart } from '@/components/ui'
import { dersBul } from '@/lib/konu'
import type { KaldiginKonu } from '@/lib/konu/kaldigin-konu'
import { cn } from '@/lib/utils'
import { gununSiraliGorevleri, type Gorev } from '@/lib/yapilacaklar'

/** İşaretlenen görevin tikli hâliyle satırda kaldığı süre, ms. */
const TIK_SURESI = 900

/**
 * Ana sayfanın en altındaki iki satır: bugünün sıradaki görevi ve haritada
 * kalınan konu. Tek kartta, ikisi de tek satır boyunda: küçük telefonda sayfa
 * zaten kayıyor, iki ayrı kart kaydırmayı büyütürdü.
 */
export function AnaDevam({
  gorevler,
  tarih,
  onIsaretle,
  onGorevler,
  konu,
  onKonu,
}: {
  gorevler: Gorev[]
  tarih: string
  /** Tanıtım turunda yok; daire o zaman basılmıyor. */
  onIsaretle?: (id: string) => void
  onGorevler: () => void
  konu: KaldiginKonu | null
  onKonu: (konu: KaldiginKonu) => void
}) {
  /*
    İşaretlenen görev kısa süre tikli duruyor, sonra sıradaki geliyor. Hemen
    değişseydi basıldığı belli olmaz, ikinci dokunuş sonraki görevi bitirirdi.
    Kayıt beklemiyor: yalnız görüntü bekliyor.
  */
  const [biten, setBiten] = useState<Gorev | null>(null)
  const sayac = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(sayac.current), [])

  const bugunku = gununSiraliGorevleri(gorevler, tarih)
  const gorev = biten ?? bugunku.find((g) => !g.bitti) ?? null

  const isaretle = (g: Gorev) => {
    onIsaretle?.(g.id)
    setBiten(g)
    sayac.current = window.setTimeout(() => setBiten(null), TIK_SURESI)
  }

  return (
    <Kart className="px-3 py-1 tablet:col-span-full tablet:grid tablet:grid-cols-2 tablet:gap-x-6 tablet:px-4 tablet:py-2">
      <div className="flex items-center gap-2.5">
        {gorev ? (
          <button
            type="button"
            onClick={() => isaretle(gorev)}
            disabled={biten !== null || !onIsaretle}
            aria-label={`${gorev.metin}: bitti olarak işaretle`}
            className="relative grid size-8 shrink-0 place-items-center after:absolute after:-inset-1.5"
          >
            <span
              className={cn(
                'grid size-[26px] place-items-center rounded-full border-2 transition',
                biten ? 'border-success bg-success-dolu text-white' : 'border-border text-transparent',
              )}
            >
              <Check size={13} strokeWidth={3.2} aria-hidden />
            </span>
          </button>
        ) : (
          <span
            aria-hidden
            className="grid size-8 shrink-0 place-items-center rounded-[10px] bg-primary-soft text-primary"
          >
            {bugunku.length > 0 ? <Check size={17} strokeWidth={3} /> : <Plus size={17} strokeWidth={3} />}
          </span>
        )}
        <Satir
          etiket="Sıradaki görevin"
          metin={gorev?.metin ?? (bugunku.length > 0 ? 'Bugünkü görevlerin bitti' : 'Bugüne görev ekle')}
          ustuCizili={biten !== null}
          sag={gorev?.saat ?? null}
          onSec={onGorevler}
        />
      </div>

      {konu && (
        <div className="flex items-center gap-2.5 border-t border-border tablet:border-t-0">
          <span
            aria-hidden
            className="emoji grid size-8 shrink-0 place-items-center rounded-[10px] bg-muted text-[16px] leading-none"
          >
            {dersBul(konu.ders).ikon}
          </span>
          <Satir
            etiket={konu.okunan > 0 || konu.tur === 'soru' ? 'Kaldığın konu' : 'Sıradaki konun'}
            metin={konu.konu.ad}
            sag={konu.tur === 'soru' ? 'Soruları çöz' : konu.okunan > 0 ? 'Devam et' : 'Başla'}
            onSec={() => onKonu(konu)}
          />
        </div>
      )}
    </Kart>
  )
}

function Satir({
  etiket,
  metin,
  sag,
  ustuCizili,
  onSec,
}: {
  etiket: string
  metin: string
  sag: string | null
  ustuCizili?: boolean
  onSec: () => void
}) {
  return (
    <button
      type="button"
      onClick={onSec}
      className="flex min-w-0 flex-1 items-center gap-2 py-1 text-left transition active:opacity-70"
    >
      <span className="min-w-0 flex-1">
        <span className="block text-[10.5px] leading-tight font-extrabold text-muted-foreground">
          {etiket}
        </span>
        <span
          className={cn(
            'block truncate text-[13.5px] leading-snug font-extrabold',
            ustuCizili && 'text-muted-foreground line-through',
          )}
        >
          {metin}
        </span>
      </span>
      {sag && <span className="rakam shrink-0 text-[12.5px] font-extrabold text-primary">{sag}</span>}
      <ChevronRight size={18} strokeWidth={2.6} aria-hidden className="shrink-0 text-primary" />
    </button>
  )
}
