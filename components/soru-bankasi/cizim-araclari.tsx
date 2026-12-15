'use client'

import { ChevronDown, Eraser, Hand, Highlighter, Pencil, Redo2, SlidersHorizontal, Trash2, Undo2 } from 'lucide-react'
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

function RenkNoktasi({ renk }: { renk: Renk }) {
  return (
    <i
      aria-hidden
      className="absolute right-[5px] bottom-[5px] size-2 rounded-full shadow-[0_0_0_2px_var(--muted)]"
      style={{ background: `var(--murekkep-${renk})` }}
    />
  )
}

/**
 * Sayfanın tek araç çubuğu (ekranın altında, gezinmenin üstünde): Kalem ·
 * Vurgu · Silgi · El, Geri al ve ayarlar. Seçili araç adıyla yazılır,
 * ötekiler yalnız ikon (360 px'e sığsın diye).
 */
export function AracCubugu({
  ayar,
  geriAlinabilir,
  ayarAcik,
  kilitli,
  onSec,
  onGeriAl,
  onAyar,
}: {
  ayar: CizimAyari
  geriAlinabilir: boolean
  ayarAcik: boolean
  /** Çizimler okunmadan araç seçilemez (eksik kayıtla üzerine yazılmasın). */
  kilitli: boolean
  onSec: (arac: KaralamaAraci) => void
  onGeriAl: () => void
  onAyar: () => void
}) {
  return (
    <div role="toolbar" aria-label="Çizim araçları" className="flex h-12 items-center gap-1 px-2">
      <div className="flex items-center gap-0.5 rounded-[14px] bg-muted p-[3px]">
        {(['kalem', 'vurgu', 'silgi', 'el'] as const).map((arac) => {
          const bilgi = ARAC_BILGISI[arac]
          const secili = ayar.arac === arac
          return (
            <button
              key={arac}
              type="button"
              onClick={() => onSec(arac)}
              disabled={kilitli && arac !== 'el'}
              aria-pressed={secili}
              aria-label={bilgi.tam}
              title={bilgi.tam}
              className={cn(
                'relative flex h-[38px] min-w-10 items-center justify-center gap-1.5 rounded-[11px] text-[14px] font-black transition active:scale-[0.94] disabled:opacity-35',
                secili
                  ? 'bg-secili pr-3 pl-2.5 text-primary shadow-[0_1px_3px_rgba(0,0,0,0.08),0_0_0_1px_var(--secili-kenar)]'
                  : 'text-muted-foreground',
              )}
            >
              <bilgi.ikon size={19} aria-hidden />
              {secili && <span>{bilgi.ad}</span>}
              {!secili && (arac === 'kalem' || arac === 'vurgu') && <RenkNoktasi renk={ayar.renk[arac]} />}
            </button>
          )
        })}
      </div>
      <span className="flex-1" />
      <button
        type="button"
        onClick={onGeriAl}
        disabled={!geriAlinabilir}
        aria-label="Geri al"
        title="Geri al"
        className="grid size-11 shrink-0 place-items-center rounded-[14px] active:scale-[0.92] active:bg-muted disabled:opacity-30"
      >
        <Undo2 size={20} />
      </button>
      <button
        type="button"
        onClick={onAyar}
        disabled={ayar.arac === 'el'}
        aria-disabled={ayar.arac === 'el'}
        aria-expanded={ayarAcik}
        aria-label="Renk, kalınlık, temizle"
        title="Renk, kalınlık, temizle"
        className={cn(
          'grid size-11 shrink-0 place-items-center rounded-[14px] active:scale-[0.92] disabled:opacity-30 disabled:active:scale-100',
          ayarAcik && 'bg-primary-soft text-primary shadow-[inset_0_0_0_1.5px_var(--primary-parlak)]',
        )}
      >
        {ayarAcik ? <ChevronDown size={20} /> : <SlidersHorizontal size={20} />}
      </button>
    </div>
  )
}

/**
 * Renk, kalınlık (silgide boy), İleri al ve Temizle. Alttaki araç çubuğunun
 * üstünde, yukarı doğru açılan küçük kart; Geri al çubukta durduğu için
 * burada yok.
 */
export function AracAyarPaneli({
  ayar,
  ileriAlinabilir,
  cizgiVar,
  onRenk,
  onKademe,
  onIleriAl,
  onTemizle,
}: {
  ayar: CizimAyari
  ileriAlinabilir: boolean
  cizgiVar: boolean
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
      className="menu-girisi absolute right-2 bottom-full z-20 mb-1.5 w-[min(318px,calc(100%-16px))] rounded-[22px] bg-card p-3 shadow-[0_18px_40px_-10px_rgba(40,25,15,0.35),0_0_0_1px_var(--border)]"
      // `.menu-girisi` yukarıdan büyür; bu kart alttan açılıyor.
      style={{ transformOrigin: 'bottom right' }}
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
