'use client'

import { useRef, useState, type KeyboardEvent } from 'react'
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
import { AY_ADLARI, dakikaYaz, gunAyYaz, tamYaz } from '@/lib/ozet'
import { cn, tariheCevir } from '@/lib/utils'

const TON_SINIFI = [
  'bg-transparent text-foreground',
  'bg-(--takvim-1) text-(--takvim-yazi)',
  'bg-(--takvim-2) text-(--takvim-yazi)',
  'bg-(--takvim-3) text-(--takvim-3-yazi)',
] as const

const OKLAR: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }

const gunAdi = (iso: string) => `${gunAyYaz(iso)} ${GUN_ADLARI[gunSirasi(iso)]}`

/** İçinde bulunulan ayın yoğunluğu ve seçili günün ayrıntısı. */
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
  const [secim, setSecim] = useState(bugunIso)
  const izgara = useRef<HTMLDivElement>(null)
  const gecmis = gunler.filter((g) => !g.gelecek)
  const tonlar = gunTonlari(gecmis)
  const calisilan = gecmis.filter(calisildiMi).length
  // Gece yarısında aralık değiştiğinde seçili gün dışarı düşebilir.
  const secili = gecmis.find((g) => g.iso === secim) ?? gecmis.at(-1)
  if (!secili) return null
  const seciliIso = secili.iso
  const seciliDeneme = denemeler.get(seciliIso)
  const tarih = tariheCevir(bugunIso)
  const ay = AY_ADLARI[tarih.getMonth()]
  const yil = tarih.getFullYear()
  const denemeVar = gecmis.some((g) => denemeler.has(g.iso))

  // Takvim tek Tab durağı; günler arasında oklarla gezilir (ayın her günü ayrı durak olmaz).
  const okla = (e: KeyboardEvent) => {
    const adim = OKLAR[e.key]
    if (adim === undefined) return
    e.preventDefault()
    const hedef = gunler.findIndex((g) => g.iso === seciliIso) + adim
    const gun = gunler[hedef]
    if (!gun || gun.gelecek) return
    setSecim(gun.iso)
    izgara.current?.querySelectorAll('button')[hedef]?.focus()
  }

  return (
    <section aria-label="Çalışma Takvimi">
      <Kart
        className="rounded-[24px] p-3.5 tablet:p-4"
        // Güne basış yalnız günü seçer; kartın geri kalanı tüm zamanları açar.
        onClick={onTumZamanlar ? (e) => { if (!(e.target as Element).closest('button')) onTumZamanlar() } : undefined}
      >
        <div className="flex items-center justify-between gap-1">
          <h2 className="text-[13px] leading-tight font-extrabold text-muted-foreground">Çalışma takvimi</h2>
          {onTumZamanlar && (
            <button
              type="button"
              onClick={onTumZamanlar}
              className="-my-2 flex min-h-11 shrink-0 items-center gap-0.5 rounded-xl pl-1.5 text-xs font-extrabold text-primary outline-none active:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring"
            >
              Tüm zamanlar
              <ChevronRight size={14} strokeWidth={2.6} aria-hidden />
            </button>
          )}
        </div>

        <div className="mt-3 mb-2.5 flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
          <p className="font-display text-[24px] leading-none font-black tracking-tight">
            {ay} <span className="rakam text-[12px] font-extrabold tracking-normal text-muted-foreground">{yil}</span>
          </p>
          <p className="rakam text-[11px] font-bold text-muted-foreground">
            <span className="font-black text-primary">{calisilan}</span> gün çalıştın
          </p>
        </div>
        <div className="grid grid-cols-7 gap-1 border-b border-border pb-1 text-center text-[10.5px] leading-4 font-extrabold text-muted-foreground" aria-hidden>
          {GUN_KISA.map((g) => <span key={g}>{g}</span>)}
        </div>
        <div ref={izgara} role="group" aria-label={`${ay} ${yil} günleri`} onKeyDown={okla} className="mt-1 grid grid-cols-7 gap-1">
          {gunler.map((g, i) => {
            const deneme = !g.gelecek && denemeler.get(g.iso)
            const aktif = g.iso === seciliIso
            const bugun = g.iso === bugunIso
            return (
              <button
                key={g.iso}
                type="button"
                style={i === 0 ? { gridColumnStart: gunSirasi(g.iso) + 1 } : undefined}
                disabled={g.gelecek}
                aria-pressed={aktif}
                aria-current={bugun ? 'date' : undefined}
                aria-label={
                  g.gelecek
                    ? gunAdi(g.iso)
                    : `${gunAdi(g.iso)}, ${tamYaz(g.soru)} soru, ${dakikaYaz(g.sure)}${deneme ? `, ${deneme.tur} ${netKisa(deneme.net)} net` : ''}`
                }
                tabIndex={aktif ? 0 : -1}
                onClick={() => setSecim(g.iso)}
                className={cn(
                  'rakam relative grid h-10 min-w-0 place-items-center rounded-[9px] border border-transparent text-[13px] leading-none font-extrabold outline-none',
                  'enabled:active:scale-[.94] focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring',
                  g.gelecek
                    ? 'text-muted-foreground opacity-60'
                    : TON_SINIFI[tonlar[i] ?? 0],
                  aktif && 'border-current ring-1 ring-inset ring-current',
                )}
              >
                {bugun && <span aria-hidden className="absolute top-1 right-1.5 size-1 rounded-full bg-current" />}
                <span>{tariheCevir(g.iso).getDate()}</span>
                {deneme && <span className="absolute bottom-1 size-[4px] rotate-45 rounded-[1px] bg-current" aria-hidden />}
              </button>
            )
          })}
        </div>

        <div className="mt-2.5 flex flex-wrap items-center gap-x-1 gap-y-1 text-[10.5px] leading-4 font-bold text-muted-foreground" role="group" aria-label="Yoğunluk göstergesi">
          <span>Az soru</span>
          {TON_SINIFI.slice(1).map((ton) => <span key={ton} aria-hidden className={cn('size-2 rounded-[2px]', ton)} />)}
          <span>Çok</span>
          {denemeVar && (
            <span className="ml-auto inline-flex items-center gap-1.5">
              <span className="size-[6px] rotate-45 rounded-[1px] bg-current" aria-hidden />
              Deneme
            </span>
          )}
        </div>

        <div className="mt-2.5 border-t border-border pt-2.5" aria-live="polite">
          <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
            <p className="text-[12px] leading-4 font-extrabold text-primary">
              {seciliIso === bugunIso && 'Bugün · '}{gunAdi(seciliIso)}
            </p>
            {seciliDeneme && (
              <span className="rakam text-[11px] font-bold text-primary">
                {seciliDeneme.tur} · {netKisa(seciliDeneme.net)} net
              </span>
            )}
          </div>
          <div className="rakam mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] font-extrabold">
            <span className="flex min-w-0 items-center gap-1.5">
              <List size={15} strokeWidth={2.2} className="shrink-0 text-primary" aria-hidden />
              {tamYaz(secili.soru)} soru
            </span>
            <span className="flex min-w-0 items-center gap-1.5">
              <Timer size={15} strokeWidth={2.2} className="shrink-0 text-primary" aria-hidden />
              {dakikaYaz(secili.sure)}
            </span>
          </div>
        </div>
      </Kart>
    </section>
  )
}

/** Tür tür son net ve gidişat; takvimin ayına bağlı değil. */
export function Denemelerim({
  gidisatlar,
  bugunIso,
  onAc,
  onEkle,
}: {
  gidisatlar: readonly DenemeGidisati[]
  bugunIso: string
  onAc: () => void
  onEkle: () => void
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
            className="-my-3 -mr-1 flex items-center gap-1 px-1 py-3 text-sm font-extrabold text-primary active:opacity-70"
          >
            <Plus size={16} strokeWidth={2.6} aria-hidden />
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
        <GidisatKarti gidisatlar={gidisatlar} bugunIso={bugunIso} onAc={onAc} />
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
        <span className="block truncate text-[13.5px] leading-[18px] font-extrabold text-muted-foreground">Son {g.ad}</span>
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
