'use client'

import { Eraser, Hand, Highlighter, Pencil, Redo2, Trash2 } from 'lucide-react'
import type { Murekkep } from '@/lib/cizim'
import { cn } from '@/lib/utils'
import type { KaralamaAraci } from './karalama-katmani'

export type Renk = Murekkep | 'vurgu'
export type Kademe = 0 | 1 | 2
export const RENKLER: { ad: Renk; etiket: string }[] = [
  { ad: 'kursun', etiket: 'Kurşun' },
  { ad: 'kirmizi', etiket: 'Kırmızı' },
  { ad: 'mavi', etiket: 'Mavi' },
  { ad: 'yesil', etiket: 'Yeşil' },
  { ad: 'vurgu', etiket: 'Sarı' },
]
/** Ekran pikseli. Silgide çap: sürüklerken geçtiği yer kadar siler. */
export const KALINLIKLAR = {
  kalem: [1.8, 3, 5],
  vurgu: [12, 18, 26],
  silgi: [14, 26, 44],
} as const

export type CizimAyari = {
  arac: KaralamaAraci
  renk: { kalem: Renk; vurgu: Renk }
  kademe: { kalem: Kademe; vurgu: Kademe; silgi: Kademe }
}

const ARAC_BILGISI = {
  kalem: { ikon: Pencil, ad: 'Kalem', tam: 'Kalem' },
  vurgu: { ikon: Highlighter, ad: 'Vurgu', tam: 'Vurgulayıcı' },
  silgi: { ikon: Eraser, ad: 'Silgi', tam: 'Silgi' },
  el: { ikon: Hand, ad: 'El', tam: 'El: kaydır, çizme' },
} as const

function RenkNoktasi({ renk, buyuk }: { renk: Renk; buyuk?: boolean }) {
  return (
    <i
      aria-hidden
      className={cn('absolute rounded-full shadow-[0_0_0_2px_var(--background)]', buyuk ? 'right-[7px] bottom-[7px] size-2.5' : 'right-2 bottom-2 size-2')}
      style={{ background: `var(--murekkep-${renk})` }}
    />
  )
}

/** Panel başlığındaki 44 px kare araç düğmesi. */
export function AracDugmesi({
  arac,
  ayar,
  onSec,
  className,
}: {
  arac: 'kalem' | 'vurgu'
  ayar: CizimAyari
  onSec: (arac: KaralamaAraci) => void
  className?: string
}) {
  const bilgi = ARAC_BILGISI[arac]
  const secili = ayar.arac === arac
  return (
    <button
      type="button"
      onClick={() => onSec(arac)}
      aria-pressed={secili}
      aria-label={bilgi.tam}
      title={bilgi.tam}
      className={cn(
        'relative grid size-11 shrink-0 place-items-center rounded-[14px] text-foreground transition active:scale-[0.92]',
        secili && 'bg-primary-soft text-primary shadow-[inset_0_0_0_1.5px_var(--primary-parlak)]',
        className,
      )}
    >
      <bilgi.ikon size={21} aria-hidden />
      <RenkNoktasi renk={ayar.renk[arac]} buyuk />
    </button>
  )
}

/** Karalama sekmesinin araç şeridi: Kalem · Vurgu · Silgi · El. */
export function AracSeridi({ ayar, onSec }: { ayar: CizimAyari; onSec: (arac: KaralamaAraci) => void }) {
  return (
    <div role="toolbar" aria-label="Karalama araçları" className="flex h-[54px] gap-1 bg-background px-2.5 py-[5px]">
      {(['kalem', 'vurgu', 'silgi', 'el'] as const).map((arac) => {
        const bilgi = ARAC_BILGISI[arac]
        const secili = ayar.arac === arac
        return (
          <button
            key={arac}
            type="button"
            onClick={() => onSec(arac)}
            aria-pressed={secili}
            aria-label={bilgi.tam}
            className={cn(
              'relative flex h-11 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-[13px] text-[14px] font-black transition active:scale-[0.96]',
              secili ? 'bg-primary-soft text-primary shadow-[inset_0_0_0_1.5px_var(--primary-parlak)]' : 'bg-muted text-muted-foreground',
            )}
          >
            <bilgi.ikon size={18} aria-hidden />
            <span className="truncate">{bilgi.ad}</span>
            {(arac === 'kalem' || arac === 'vurgu') && <RenkNoktasi renk={ayar.renk[arac]} />}
          </button>
        )
      })}
    </div>
  )
}

/**
 * Renk, kalınlık (silgide boy), İleri al ve Temizle. Panelin üstünde açılan
 * küçük kart; Geri al başlıkta durduğu için burada yok.
 */
export function AracAyarPaneli({
  ayar,
  ileriAlinabilir,
  cizgiVar,
  alt,
  onRenk,
  onKademe,
  onIleriAl,
  onTemizle,
}: {
  ayar: CizimAyari
  ileriAlinabilir: boolean
  cizgiVar: boolean
  /** Panelin alt kenarı ekranın altından ne kadar yukarıda (px). */
  alt: number
  onRenk: (renk: Renk) => void
  onKademe: (kademe: Kademe) => void
  onIleriAl: () => void
  onTemizle: () => void
}) {
  const silgi = ayar.arac === 'silgi'
  const renkAraci = ayar.arac === 'vurgu' ? 'vurgu' : 'kalem'
  const kademeAraci = silgi ? 'silgi' : renkAraci
  return (
    <div
      role="dialog"
      aria-label="Kalem ayarları"
      data-arac-paneli
      className="menu-girisi absolute right-2 z-20 w-[min(318px,calc(100%-16px))] rounded-[22px] bg-card p-3 shadow-[0_18px_40px_-10px_rgba(40,25,15,0.35),0_0_0_1px_var(--border)]"
      style={{ bottom: alt + 8 }}
    >
      {!silgi && (
        <div className="flex items-center justify-between gap-1.5">
          {RENKLER.map((r) => (
            <button
              key={r.ad}
              type="button"
              onClick={() => onRenk(r.ad)}
              aria-pressed={ayar.renk[renkAraci] === r.ad}
              aria-label={r.etiket}
              className="grid size-11 place-items-center rounded-full"
            >
              <i
                className={cn('block size-[26px] rounded-full transition-transform', ayar.renk[renkAraci] === r.ad && 'scale-[0.92] shadow-[0_0_0_3px_var(--card),0_0_0_5px_var(--foreground)]')}
                style={{ background: `var(--murekkep-${r.ad})` }}
              />
            </button>
          ))}
        </div>
      )}
      <div className={cn('flex items-center gap-1.5', !silgi && 'mt-2.5 border-t border-border pt-2.5')}>
        <span className="w-16 shrink-0 text-[12px] font-black text-muted-foreground">{silgi ? 'Silgi boyu' : 'Kalınlık'}</span>
        {([0, 1, 2] as const).map((k) => {
          const boy = silgi ? [12, 20, 30][k] : [5, 9, 14][k]
          return (
            <button
              key={k}
              type="button"
              onClick={() => onKademe(k)}
              aria-pressed={ayar.kademe[kademeAraci] === k}
              aria-label={`${silgi ? 'Silgi' : 'Kalınlık'} ${k + 1}`}
              className={cn('grid size-11 place-items-center rounded-xl', ayar.kademe[kademeAraci] === k && 'bg-muted')}
            >
              <i
                className={cn('block rounded-full', silgi ? 'shadow-[inset_0_0_0_1.8px_var(--foreground)]' : 'bg-ters')}
                style={{ width: boy, height: boy }}
              />
            </button>
          )
        })}
      </div>
      <div className="mt-2.5 flex items-center gap-1.5 border-t border-border pt-2.5">
        <button
          type="button"
          disabled={!ileriAlinabilir}
          onClick={onIleriAl}
          className="flex h-11 flex-1 items-center justify-center gap-[7px] rounded-xl bg-background text-[14px] font-black disabled:opacity-30"
        >
          <Redo2 size={18} aria-hidden /> İleri al
        </button>
        <button
          type="button"
          disabled={!cizgiVar}
          onClick={onTemizle}
          className="flex h-11 flex-1 items-center justify-center gap-[7px] rounded-xl bg-background text-[14px] font-black text-danger disabled:opacity-30"
        >
          <Trash2 size={18} aria-hidden /> Temizle
        </button>
      </div>
    </div>
  )
}
