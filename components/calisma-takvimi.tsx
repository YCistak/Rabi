'use client'

import { useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { ArrowDown, ArrowUp, ChevronRight, List, Plus, Timer } from 'lucide-react'
import { Rabi } from '@/components/maskot/rabi'
import { Buton, Kart } from '@/components/ui'
import {
  calisildiMi,
  cizgiNoktalari,
  gunTonlari,
  kisaTarih,
  netKisa,
  type DenemeGidisati,
  type TakvimGunu,
} from '@/lib/calisma-takvimi'
import { GUN_ADLARI, GUN_KISA, gunSirasi } from '@/lib/hafta-karti'
import { dakikaYaz, gunAyYaz, tamYaz } from '@/lib/ozet'
import { cn, tariheCevir } from '@/lib/utils'

const TON_SINIFI = [
  'bg-muted text-muted-foreground',
  'bg-(--takvim-1) text-(--takvim-yazi)',
  'bg-(--takvim-2) text-(--takvim-yazi)',
  'bg-(--takvim-3) text-(--takvim-3-yazi)',
] as const

const OKLAR: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }

const gunAdi = (iso: string) => `${gunAyYaz(iso)} ${GUN_ADLARI[gunSirasi(iso)]}`

/** Son beş haftanın günleri; güne dokununca o günün sorusu ve süresi altta. */
export function CalismaTakvimi({
  gunler,
  bugunIso,
  denemeler,
  onTumZamanlar,
}: {
  gunler: readonly TakvimGunu[]
  bugunIso: string
  denemeler: ReadonlyMap<string, { tur: string; net: number }>
  /** Verilirse karta (güne basmayan her yere) dokununca tüm zamanlar açılır. */
  onTumZamanlar?: () => void
}) {
  const [seciliIso, setSeciliIso] = useState(bugunIso)
  const izgara = useRef<HTMLDivElement>(null)
  const tonlar = gunTonlari(gunler)
  const calisilan = gunler.filter(calisildiMi).length
  const secili = gunler.find((g) => g.iso === seciliIso)!
  const seciliDeneme = denemeler.get(seciliIso)

  // Takvim tek Tab durağı; günler arasında oklarla gezilir (35 durak olurdu).
  const okla = (e: KeyboardEvent) => {
    const adim = OKLAR[e.key]
    if (adim === undefined) return
    e.preventDefault()
    const hedef = gunler.findIndex((g) => g.iso === seciliIso) + adim
    const gun = gunler[hedef]
    if (!gun || gun.gelecek) return
    setSeciliIso(gun.iso)
    izgara.current?.querySelectorAll('button')[hedef]?.focus()
  }

  return (
    <section>
      <div className="mb-2.5 flex items-baseline justify-between px-1">
        <div className="flex min-w-0 items-baseline gap-2">
          <h2 className="text-[17px] font-extrabold whitespace-nowrap">Son 5 hafta</h2>
          {calisilan > 0 && <span className="rakam truncate text-[13px] font-bold text-muted-foreground">{calisilan} gün çalıştın</span>}
        </div>
        {onTumZamanlar && (
          <button
            type="button"
            onClick={onTumZamanlar}
            className="-my-3 -mr-1 ml-auto flex shrink-0 items-center gap-0.5 px-1 py-3 text-sm font-extrabold text-primary active:opacity-70"
          >
            Tüm zamanlar
            <ChevronRight size={16} strokeWidth={2.6} aria-hidden />
          </button>
        )}
      </div>
      <Kart
        className="rounded-[22px] px-3.5 pt-3.5 pb-0"
        // Güne (düğmeye) basış yalnız günü seçer; kartın geri kalanı tüm zamanları açar.
        // Klavye ve ekran okuyucu için ayrıca yukarıdaki "Tüm zamanlar" düğmesi var.
        onClick={onTumZamanlar ? (e) => { if (!(e.target as HTMLElement).closest('button')) onTumZamanlar() } : undefined}
      >
        <div className="grid grid-cols-7 gap-1 text-center text-[12.5px] leading-4 font-extrabold text-muted-foreground" aria-hidden>
          {GUN_KISA.map((g) => (
            <span key={g}>{g}</span>
          ))}
        </div>
        <div ref={izgara} role="group" aria-label="Son 5 haftanın günleri" onKeyDown={okla} className="mt-1.5 grid grid-cols-7 gap-1">
          {gunler.map((g, i) => {
            const deneme = denemeler.get(g.iso)
            const aktif = g.iso === seciliIso
            return (
              <button
                key={g.iso}
                type="button"
                disabled={g.gelecek}
                aria-pressed={aktif}
                aria-current={g.iso === bugunIso ? 'date' : undefined}
                aria-label={
                  g.gelecek
                    ? gunAdi(g.iso)
                    : `${gunAdi(g.iso)}, ${tamYaz(g.soru)} soru, ${dakikaYaz(g.sure)}${deneme ? `, ${deneme.tur} ${netKisa(deneme.net)} net` : ''}`
                }
                tabIndex={aktif ? 0 : -1}
                onClick={() => setSeciliIso(g.iso)}
                className={cn(
                  'rakam flex h-[46px] min-w-0 flex-col items-center justify-center rounded-[12px] text-[13.5px] leading-[15px] font-bold outline-none',
                  'focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring',
                  g.gelecek ? 'text-muted-foreground' : deneme ? 'bg-ters text-ters-yazi' : TON_SINIFI[tonlar[i]!],
                  aktif && 'ring-2 ring-foreground ring-offset-2 ring-offset-card',
                )}
              >
                <span className={cn(deneme && !g.gelecek && 'text-[11.5px]')}>{tariheCevir(g.iso).getDate()}</span>
                {deneme && !g.gelecek && (
                  <span className={cn('leading-[17px] font-black tracking-tight', netKisa(deneme.net).length > 5 && 'text-[11.5px]')}>
                    {netKisa(deneme.net)}
                  </span>
                )}
              </button>
            )
          })}
        </div>
        <div className="mt-3 flex items-center gap-1 text-[13.5px] leading-[18px] font-bold text-muted-foreground" aria-hidden>
          <span className="mr-[3px]">Az soru</span>
          <span className="size-3.5 rounded bg-(--takvim-1)" />
          <span className="size-3.5 rounded bg-(--takvim-2)" />
          <span className="size-3.5 rounded bg-(--takvim-3)" />
          <span className="ml-[3px]">Çok</span>
          {gunler.some((g) => !g.gelecek && denemeler.has(g.iso)) && (
            <>
              <span className="ml-auto size-3.5 rounded bg-ters" />
              <span className="ml-[3px]">Deneme neti</span>
            </>
          )}
        </div>
        <div className="mt-3.5 flex min-h-[52px] flex-wrap items-center justify-between gap-x-3 border-t border-border py-2">
          <span className="text-[13.5px] leading-[18px] font-bold text-muted-foreground">
            {gunAdi(seciliIso)}
            {seciliDeneme && ` · ${seciliDeneme.tur}`}
          </span>
          <span className="rakam ml-auto flex gap-3.5 text-[15px] font-extrabold whitespace-nowrap">
            <span className="flex items-center gap-[7px]">
              <List size={18} strokeWidth={2.2} className="text-primary" aria-hidden />
              {tamYaz(secili.soru)} soru
            </span>
            <span className="flex items-center gap-[7px]">
              <Timer size={18} strokeWidth={2.2} className="text-primary" aria-hidden />
              {dakikaYaz(secili.sure)}
            </span>
          </span>
        </div>
      </Kart>
    </section>
  )
}

/** Tür tür son net ve gidişat; takvimin beş haftasına bağlı değil. */
export function Denemelerim({
  gidisatlar,
  bugunIso,
  onAc,
  onEkle,
  alt,
}: {
  gidisatlar: readonly DenemeGidisati[]
  bugunIso: string
  onAc: () => void
  onEkle: () => void
  /** Kartın altına giren ek (Sayfam'da paylaşım anahtarı); boşken gösterilmez. */
  alt?: ReactNode
}) {
  const bos = gidisatlar.length === 0
  return (
    <section>
      <div className="mb-2.5 flex items-baseline justify-between px-1">
        <h2 className="text-[17px] font-extrabold">Denemelerim</h2>
        {!bos && (
          <button
            type="button"
            onClick={onEkle}
            aria-label="Deneme ekle"
            // Zeminli küçük kutu: zeminsiz "+ Ekle" başlığın yanında havada kalıyordu (kullanıcı, 2026-12-18).
            className="-my-1 flex h-8 items-center gap-1 rounded-lg bg-primary-soft px-3 text-sm font-extrabold text-primary transition active:scale-95"
          >
            <Plus size={15} strokeWidth={2.8} aria-hidden />
            Ekle
          </button>
        )}
      </div>
      {bos ? (
        <Kart className="flex items-center gap-4 rounded-[22px] py-3.5">
          <span className="shrink-0" aria-hidden>
            <Rabi poz="el-sallayan" boyut={80} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="mb-3 text-[17px] leading-tight font-extrabold">İlk denemeni ekle</p>
            <Buton onClick={onEkle} className="h-12 w-full rounded-[16px] font-extrabold">
              <Plus size={19} strokeWidth={2.3} aria-hidden />
              Deneme ekle
            </Buton>
          </div>
        </Kart>
      ) : (
        <>
          <GidisatKarti gidisatlar={gidisatlar} bugunIso={bugunIso} onAc={onAc} />
          {alt}
        </>
      )}
    </section>
  )
}

/** Satırların kartı; `onAc` yoksa salt okunur (arkadaş kartı). */
export function GidisatKarti({ gidisatlar, bugunIso, onAc }: { gidisatlar: readonly DenemeGidisati[]; bugunIso: string; onAc?: () => void }) {
  return (
    <Kart className="rounded-[22px] py-0">
      {gidisatlar.map((g) => (
        <GidisatSatiri key={g.sablonId} g={g} bugunIso={bugunIso} onAc={onAc} />
      ))}
    </Kart>
  )
}

function GidisatSatiri({ g, bugunIso, onAc }: { g: DenemeGidisati; bugunIso: string; onAc?: () => void }) {
  const ilk = g.noktalar[0]!
  const son = g.noktalar[g.noktalar.length - 1]!
  const artti = (g.fark ?? 0) > 0
  const Ok = artti ? ArrowUp : ArrowDown
  const farkSozu = g.fark ? `, öncekinden ${netKisa(Math.abs(g.fark))} ${artti ? 'fazla' : 'az'}` : ''
  const etiket = `${g.ad} denemeleri, son net ${netKisa(g.sonNet)}${farkSozu}, ${kisaTarih(son.iso, bugunIso)}`
  const sinif = 'flex h-[98px] w-full items-center justify-between gap-3 border-t border-border text-left first:border-t-0'
  const ic = (
    <>
      <span className="min-w-0">
        <span className="block truncate text-[13.5px] leading-[18px] font-extrabold text-muted-foreground">{g.ad} ilerleyişi</span>
        <span className="rakam mt-0.5 flex items-baseline gap-[5px] whitespace-nowrap">
          <span className="text-[30px] leading-[34px] font-extrabold tracking-tight">{netKisa(g.sonNet)}</span>
          <span className="text-[15px] font-extrabold text-muted-foreground">net</span>
          {!!g.fark && (
            <span className="inline-flex items-center gap-0.5 text-sm font-extrabold">
              <Ok size={14} strokeWidth={3} className={artti ? 'text-success' : 'text-danger'} aria-hidden />
              {netKisa(Math.abs(g.fark))}
            </span>
          )}
        </span>
      </span>
      <span className="w-[148px] shrink-0">
        <Cizgi netler={g.noktalar.map((n) => n.net)} />
        <span className="rakam mt-0.5 flex justify-between text-[12.5px] leading-4 font-bold text-muted-foreground">
          <span>{g.noktalar.length > 1 && kisaTarih(ilk.iso, bugunIso)}</span>
          <span>{kisaTarih(son.iso, bugunIso)}</span>
        </span>
      </span>
    </>
  )
  return onAc ? (
    <button type="button" onClick={onAc} aria-label={etiket} className={cn(sinif, 'transition active:opacity-70')}>
      {ic}
    </button>
  ) : (
    <div role="group" aria-label={etiket} className={sinif}>
      {ic}
    </div>
  )
}

function Cizgi({ netler }: { netler: number[] }) {
  const noktalar = cizgiNoktalari(netler, 148, 52, 9)
  return (
    <svg width={148} height={52} viewBox="0 0 148 52" className="block" aria-hidden>
      <polyline
        points={noktalar.map((n) => `${n.x},${n.y}`).join(' ')}
        fill="none"
        stroke="var(--deneme-cizgi)"
        strokeWidth={2.5}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      {noktalar.map((n, i) => {
        const son = i === noktalar.length - 1
        return (
          <circle
            key={i}
            cx={n.x}
            cy={n.y}
            r={son ? 5.5 : 3}
            fill={son ? 'var(--primary-parlak)' : 'var(--deneme-cizgi)'}
            stroke="var(--card)"
            strokeWidth={son ? 2 : 1.5}
          />
        )
      })}
    </svg>
  )
}
