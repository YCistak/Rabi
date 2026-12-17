'use client'

import { useEffect, useRef, useState } from 'react'
import { Check, ChevronRight, Plus } from 'lucide-react'
import { Kart } from '@/components/ui'
import { cn } from '@/lib/utils'
import {
  gorevRengi,
  gununSiraliGorevleri,
  kategoriAdiGoster,
  oneCikanGorevler,
  type Gorev,
  type GorevKategorisi,
} from '@/lib/yapilacaklar'

/** İşaretlenen görevin tikli hâliyle yerinde kaldığı süre, ms. */
const TIK_SURESI = 900
/** Kartta görünen görev; fazlası Yapılacaklar'da. */
const GORUNEN = 4

const KATEGORI_SIMGESI: Record<GorevKategorisi, string> = {
  deneme: '📝',
  soru: '✏️',
  tekrar: '🔁',
  odev: '📚',
  diger: '⭐',
}

type Ozellikler = {
  gorevler: Gorev[]
  tarih: string
  /** Tanıtım turunda yok; görevler o zaman basılmıyor. */
  onIsaretle?: (id: string) => void
  onEkle: () => void
  /** Yapılacaklar'ı açar. */
  onTumu: () => void
}

/*
  İşaretlenen görev kısa süre yerinde tikli duruyor, sonra bitenlerin arasına
  iniyor. Hemen inseydi basıldığı belli olmaz, ikinci dokunuş yerine gelen
  görevi bitirirdi. Kayıt beklemiyor: yalnız sıra bekliyor.
*/
function useBugunkuGorevler({ gorevler, tarih, onIsaretle }: Ozellikler) {
  const [tutulan, setTutulan] = useState<string | null>(null)
  const sayac = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(sayac.current), [])

  const bugunku = gununSiraliGorevleri(gorevler, tarih)
  return {
    bugunku,
    kalan: bugunku.filter((g) => !g.bitti),
    gosterilen: oneCikanGorevler(bugunku, GORUNEN, tutulan),
    isaretle: (id: string) => {
      onIsaretle?.(id)
      window.clearTimeout(sayac.current)
      setTutulan(id)
      sayac.current = window.setTimeout(() => setTutulan(null), TIK_SURESI)
    },
  }
}

function EkleDugmesi({ onEkle }: { onEkle: () => void }) {
  return (
    <button
      type="button"
      onClick={onEkle}
      aria-label="Görev ekle"
      // Görsel 26 piksel; `::after` dokunma alanını büyütüyor.
      className="relative grid size-[26px] shrink-0 place-items-center rounded-[9px] bg-primary-soft text-primary transition after:absolute after:-inset-2.5 active:scale-95"
    >
      <Plus size={16} strokeWidth={3} aria-hidden />
    </button>
  )
}

/**
 * Ana sayfadaki "Bugünkü görevlerin" kartı: her görev kendi renginde dolu bir
 * kutucuk, basınca bitiyor. Kullanıcı, yanına tarih koyan liste tasarımına
 * karşı bunu seçti.
 */
export function AnaGorevler(ozellikler: Ozellikler) {
  const { onIsaretle, onEkle, onTumu } = ozellikler
  const { bugunku, kalan, gosterilen, isaretle } = useBugunkuGorevler(ozellikler)

  return (
    <Kart className="p-3 tablet:col-span-full tablet:p-4">
      <div className="mb-2 flex items-center gap-2 pl-1">
        <button type="button" onClick={onTumu} className="flex min-w-0 flex-1 items-center gap-1 text-left transition active:opacity-70">
          <span className="truncate font-display text-base leading-tight font-extrabold tracking-tight tablet:text-[17px]">
            Bugünkü görevlerin
          </span>
          <ChevronRight size={17} strokeWidth={2.8} aria-hidden className="shrink-0 text-primary" />
        </button>
        {bugunku.length > 0 && (
          <span className="rakam shrink-0 text-[13px] font-extrabold">
            {bugunku.length - kalan.length}
            <span className="text-muted-foreground">/{bugunku.length}</span>
          </span>
        )}
        <EkleDugmesi onEkle={onEkle} />
      </div>
      <div className="grid grid-cols-2 gap-2 tablet:gap-3 yatay:grid-cols-4">
        {gosterilen.map((g) => (
          <button
            key={g.id}
            type="button"
            onClick={() => isaretle(g.id)}
            disabled={!onIsaretle}
            aria-pressed={g.bitti}
            className="flex h-[50px] min-w-0 items-center gap-2 rounded-[14px] pr-2.5 pl-2 text-left transition active:scale-[0.97]"
            style={{
              color: gorevRengi(g.renk),
              background: `color-mix(in srgb, ${gorevRengi(g.renk)} 20%, var(--card))`,
            }}
          >
            {/* Bitince simgenin yerine tik: ayrı bir kutu görev adına yer bırakmıyordu. */}
            <span aria-hidden className="grid w-6 shrink-0 place-items-center">
              {g.bitti ? (
                <span className="grid size-[22px] place-items-center rounded-full" style={{ background: 'currentColor' }}>
                  <Check size={13} strokeWidth={4} className="text-card" />
                </span>
              ) : (
                <span className="emoji text-[20px] leading-none">{KATEGORI_SIMGESI[g.kategori]}</span>
              )}
            </span>
            <span className="min-w-0 flex-1 text-foreground">
              <span className={cn('block truncate text-[12.5px] leading-tight font-extrabold', g.bitti && 'line-through opacity-60')}>
                {g.metin}
              </span>
              <span className="rakam mt-0.5 block truncate text-[11px] leading-tight font-bold opacity-75">
                {g.bitti ? 'Bitti' : (g.saat ?? kategoriAdiGoster(g))}
              </span>
            </span>
          </button>
        ))}
        {/* Tek sayıda kalan satırı tamamlıyor; hiç görev yokken satırın tamamı. */}
        {gosterilen.length % 2 === 1 || gosterilen.length === 0 ? (
          <button
            type="button"
            onClick={onEkle}
            className={cn(
              'flex h-[50px] items-center justify-center gap-1 rounded-[14px] border-2 border-dashed border-border text-[12.5px] font-extrabold text-muted-foreground transition active:scale-[0.97]',
              gosterilen.length === 0 && 'col-span-full',
            )}
          >
            <Plus size={15} strokeWidth={3} aria-hidden />
            {gosterilen.length === 0 ? 'Bugünün ilk görevini ekle' : 'Görev ekle'}
          </button>
        ) : null}
      </div>
    </Kart>
  )
}
