'use client'

import { KatalogSimgesi } from '@/components/katalog-simgesi'
import { useEffect, useRef, useState } from 'react'
import { Check, ChevronRight, Plus } from 'lucide-react'
import { Kart } from '@/components/ui'
import { cn } from '@/lib/utils'
import {
  gorevDolgusu,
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
/** Görev sayısına göre ekleme kutusunun boyu. Kısa telefonda son satır çizilmiyor. */
const BOSLUK_BOYU: Record<number, string> = {
  1: 'row-span-3 kisa:row-span-2',
  2: 'row-span-2 kisa:row-span-1',
  3: 'kisa:hidden',
}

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
 * kutucuk, basınca bitiyor. Sıradaki görev solda büyük, ötekiler sağında;
 * beş taslak arasından kullanıcı seçti.
 */
export function AnaGorevler(ozellikler: Ozellikler) {
  const { onIsaretle, onEkle, onTumu } = ozellikler
  const { bugunku, kalan, gosterilen, isaretle } = useBugunkuGorevler(ozellikler)

  return (
    <Kart className="ana-kart p-2.5 tablet:col-span-full tablet:p-4">
      <div className="mb-1.5 flex items-center gap-2 pl-1">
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
      {gosterilen.length === 0 ? (
        // Görevli hâlin boyunda (üç satır, kısa telefonda iki): kart küçülmesin (kullanıcı istedi).
        <EkleKutusu onEkle={onEkle} className="h-[136px] w-full rounded-[18px] kisa:h-[88px]">
          Bugünün ilk görevini ekle
        </EkleKutusu>
      ) : (
        <div className="grid auto-rows-[40px] grid-cols-2 gap-2 tablet:gap-3">
          {gosterilen.map((g, sira) => (
            <GorevKutucugu
              key={g.id}
              gorev={g}
              onde={sira === 0}
              className={sira === 3 ? 'kisa:hidden' : undefined}
              onSec={onIsaretle && (() => isaretle(g.id))}
            />
          ))}
          {/* Sağ sütunun boş kalan yeri; büyük kutucuk üç satır boyunda. */}
          {gosterilen.length < GORUNEN && (
            <EkleKutusu onEkle={onEkle} className={BOSLUK_BOYU[gosterilen.length]}>
              Görev ekle
            </EkleKutusu>
          )}
        </div>
      )}
    </Kart>
  )
}

/** Tek görev: bitmemişse dolu renkte, bitince aynı rengin solgunu. */
function GorevKutucugu({ gorev, onde, onSec, className }: {
  gorev: Gorev
  onde: boolean
  onSec?: () => void
  className?: string
}) {
  const { bitti } = gorev
  const dolgu = gorevDolgusu(gorev.renk)
  const altYazi = gorev.saat ?? kategoriAdiGoster(gorev)

  return (
    <button
      type="button"
      onClick={onSec}
      disabled={!onSec}
      aria-pressed={bitti}
      className={cn(
        'flex min-w-0 text-left transition active:scale-[0.97]',
        bitti ? 'text-foreground' : 'text-white',
        onde
          ? 'row-span-3 flex-col items-start rounded-[18px] p-2.5 kisa:row-span-2'
          : 'items-center gap-2 rounded-[14px] pr-2 pl-2',
        className,
      )}
      style={{ background: bitti ? `color-mix(in srgb, ${dolgu} 24%, var(--card))` : dolgu }}
    >
      {/* Bitince simgenin yerine tik: ayrı bir kutu görev adına yer bırakmıyordu. */}
      <span
        aria-hidden
        className={cn(
          'grid shrink-0 place-items-center',
          onde ? 'size-10 rounded-[13px] kisa:hidden' : 'size-7 rounded-[9px]',
          bitti ? 'text-white' : 'bg-white/20',
        )}
      >
        {bitti ? (
          <span
            className={cn('grid place-items-center rounded-full', onde ? 'size-8' : 'size-[22px]')}
            style={{ background: dolgu }}
          >
            <Check size={onde ? 18 : 13} strokeWidth={4} />
          </span>
        ) : (
          <KatalogSimgesi anahtar={KATEGORI_SIMGESI[gorev.kategori]} boyut={onde ? 22 : 16} />
        )}
      </span>
      {onde ? (
        <span className="mt-auto w-full min-w-0">
          <span className="block text-[10.5px] font-extrabold tracking-[0.09em]">
            {bitti ? 'BİTTİ' : 'SIRADAKİ'}
          </span>
          <span className={cn('line-clamp-2 font-display text-base leading-[1.15] font-extrabold break-words max-[359px]:text-[14px]', bitti && 'line-through opacity-60')}>
            {gorev.metin}
          </span>
          {!bitti && <span className="rakam mt-0.5 block truncate text-[12.5px] leading-tight font-bold">{altYazi}</span>}
        </span>
      ) : (
        <span className="min-w-0 flex-1">
          <span className={cn('block truncate text-[12.5px] leading-tight font-extrabold', bitti && 'line-through opacity-60')}>
            {gorev.metin}
          </span>
          <span className="rakam mt-0.5 block truncate text-[11px] leading-tight font-bold">
            {bitti ? 'Bitti' : altYazi}
          </span>
        </span>
      )}
    </button>
  )
}

function EkleKutusu({ onEkle, className, children }: {
  onEkle: () => void
  className?: string
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onEkle}
      className={cn(
        'flex items-center justify-center gap-1 rounded-[14px] border-2 border-dashed border-border text-[12.5px] font-extrabold text-muted-foreground transition active:scale-[0.97]',
        className,
      )}
    >
      <Plus size={15} strokeWidth={3} aria-hidden />
      {children}
    </button>
  )
}
