'use client'

import { BookOpen, Pencil, Square, Star } from 'lucide-react'
import { useLayoutEffect, useRef } from 'react'
import { konuDersi } from '@/lib/soru-bankasi/ders'
import type { TestSorusu } from '@/lib/soru-bankasi/tip'
import { cn } from '@/lib/utils'
import { AltSayfa } from './alt-sayfa'
import { HARFLER } from './soru-kagidi'
import { SoruMetni } from './soru-metni'
import { SoruSekli } from './soru-sekli'

const ROMEN = ['I', 'II', 'III', 'IV', 'V']

/**
 * Cevap kâğıdı (optik form): her soru bir satır, beş kabarcık. Satırın
 * numarasına basmak o soruya gider; boş sorunun kabarcığına basmak cevaplar.
 */
export function OptikKagit({
  ad,
  ogeler,
  secimler,
  elenenler,
  yildizli,
  paslar,
  sira,
  sayfaGorunumu,
  onGit,
  onSec,
  onGorunum,
  onBitir,
  onKapat,
}: {
  ad: string
  ogeler: TestSorusu[]
  secimler: Record<number, number>
  elenenler: Record<number, number[]>
  yildizli: (sira: number) => boolean
  paslar: ReadonlySet<number>
  sira: number
  sayfaGorunumu: boolean
  onGit: (sira: number) => void
  onSec: (sira: number, sik: number) => void
  onGorunum: () => void
  onBitir: () => void
  onKapat: () => void
}) {
  const cevapli = Object.keys(secimler).length
  const yildizSayisi = ogeler.filter((_, i) => yildizli(i)).length
  return (
    <AltSayfa etiket="Cevap kâğıdı" onKapat={onKapat}>
      {(kapat) => (
        <>
          <div className="mt-1 mb-2 flex items-center justify-between gap-2">
            <h2 className="font-display text-[20px] font-black">Cevap kâğıdı</h2>
            <span className="rounded-full bg-muted px-2.5 py-1 text-[12px] font-black text-muted-foreground">{ad}</span>
          </div>
          <div className="rakam mb-2 flex flex-wrap gap-3.5 text-[13px] font-extrabold text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <i className="size-2.5 rounded-full bg-primary-parlak" />
              {cevapli} cevaplı
            </span>
            <span className="flex items-center gap-1.5">
              <i className="size-2.5 rounded-full shadow-[inset_0_0_0_1.5px_var(--muted-foreground)]" />
              {ogeler.length - cevapli} boş
            </span>
            {yildizSayisi > 0 && (
              <span className="flex items-center gap-1 text-warning">
                <Star size={13} className="fill-current" aria-hidden /> {yildizSayisi} yıldızlı
              </span>
            )}
          </div>
          <div className="mb-3.5 rounded-2xl px-1.5 py-1 shadow-[inset_0_0_0_1.5px_var(--border)]">
            {ogeler.map((oge, i) => {
              const secim = secimler[i]
              const kilit = secim !== undefined
              return (
                <div
                  key={i}
                  className={cn(
                    'flex h-[46px] items-center gap-1 rounded-xl px-1 [&+&]:border-t [&+&]:border-dashed [&+&]:border-border',
                    i === sira && 'bg-primary-soft',
                  )}
                >
                  <button
                    type="button"
                    onClick={() => kapat(() => onGit(i))}
                    aria-label={`${i + 1}. soruya git`}
                    className="rakam size-10 shrink-0 rounded-[10px] text-[15px] font-black active:bg-muted"
                  >
                    {i + 1}
                  </button>
                  <div className="flex flex-1 gap-1.5">
                    {[0, 1, 2, 3, 4].map((j) => {
                      const dogru = kilit && j === oge.soru.dogru
                      const yanlis = kilit && j === secim && secim !== oge.soru.dogru
                      const elenmis = (elenenler[i] ?? []).includes(j) && j !== secim
                      return (
                        <button
                          key={j}
                          type="button"
                          disabled={kilit}
                          onClick={() => onSec(i, j)}
                          aria-label={`${i + 1}. soru ${HARFLER[j]} şıkkı`}
                          className={cn(
                            'grid size-9 shrink-0 place-items-center rounded-full text-[13px] font-black transition active:scale-90',
                            dogru && j === secim
                              ? 'bg-success-dolu text-white'
                              : yanlis
                                ? 'bg-danger-dolu text-white'
                                : dogru
                                  ? 'text-success shadow-[inset_0_0_0_2.5px_var(--success)]'
                                  : 'text-muted-foreground shadow-[inset_0_0_0_1.6px_var(--muted-foreground)]',
                            kilit && !dogru && !yanlis && 'opacity-35',
                            elenmis && 'line-through opacity-35',
                          )}
                        >
                          {HARFLER[j]}
                        </button>
                      )
                    })}
                  </div>
                  <span className="flex w-[52px] items-center justify-end gap-1 text-[11.5px] font-black text-warning">
                    {yildizli(i) && <Star size={15} className="fill-current" aria-label="Yıldızlı" />}
                    {paslar.has(i) && !kilit && <em className="rounded-md bg-muted px-1.5 py-px text-muted-foreground not-italic">pas</em>}
                  </span>
                </div>
              )
            })}
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => kapat(onGorunum)}
              className="flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-2xl bg-muted font-black whitespace-nowrap active:scale-[0.98]"
            >
              {sayfaGorunumu ? <Square size={18} aria-hidden /> : <BookOpen size={18} aria-hidden />}
              {sayfaGorunumu ? 'Tek soru' : 'Tüm sayfa'}
            </button>
            <button
              type="button"
              onClick={() => kapat(onBitir)}
              className="min-h-[52px] flex-1 rounded-2xl bg-primary-parlak font-black whitespace-nowrap text-white active:scale-[0.98]"
            >
              Testi bitir
            </button>
          </div>
        </>
      )}
    </AltSayfa>
  )
}

/**
 * Sayfa görünümü: bütün test kitaptaki gibi alt alta. Şıkka basmak cevaplar;
 * "Çöz" o soruyu tek soru görünümünde (karalamayla) açar.
 */
export function SayfaGorunumu({
  baslik,
  ustYazi,
  ogeler,
  secimler,
  elenenler,
  sira,
  onSec,
  onCoz,
}: {
  baslik: string
  ustYazi: string
  ogeler: TestSorusu[]
  secimler: Record<number, number>
  elenenler: Record<number, number[]>
  sira: number
  onSec: (sira: number, sik: number) => void
  onCoz: (sira: number) => void
}) {
  const kutuRef = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const oge = kutuRef.current?.querySelector<HTMLElement>(`[data-sayfa-sira="${sira}"]`)
    if (oge && kutuRef.current) kutuRef.current.scrollTop = Math.max(0, oge.offsetTop - 12)
    // Yalnız açılışta: sonra öğrenci kendi kaydırır.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return (
    <div ref={kutuRef} className="kareli-kagit absolute inset-0 z-[9] overflow-y-auto px-3 pt-3 pb-10">
      <div className="relative rounded-[20px] border border-secili-kenar bg-card px-4 pt-4 pb-2.5 shadow-[0_10px_28px_-14px_rgba(90,60,35,0.22)] tablet:mx-auto tablet:max-w-[44rem] tablet:px-6">
        <div className="flex items-center justify-between gap-2.5 border-b-2 border-foreground pb-3">
          <span className="min-w-0 truncate text-[11px] font-black tracking-[0.09em] text-muted-foreground uppercase">{ustYazi}</span>
          <span className="shrink-0 rounded-[7px] border-2 border-primary-parlak px-2 py-0.5 text-[13px] font-black tracking-[0.05em] text-primary">
            {baslik.toLocaleUpperCase('tr-TR')}
          </span>
        </div>
        {ogeler.map((oge, i) => {
          const secim = secimler[i]
          const goster = secim !== undefined
          const onceSekil = /yukarıdaki/i.test(oge.soru.soru)
          const sekil = oge.soru.gorsel && (
            <div className="my-2.5">
              <SoruSekli gorsel={oge.soru.gorsel} ders={konuDersi(oge.soru.konu)} soru={oge.soru} />
            </div>
          )
          return (
            <div
              key={i}
              data-sayfa-sira={i}
              className={cn('relative rounded border-b border-border pt-4 pb-3 last:border-b-0', i === sira && 'bg-[linear-gradient(90deg,var(--primary-soft),transparent_70%)]')}
            >
              <button
                type="button"
                onClick={() => onCoz(i)}
                className="float-right -mt-0.5 -mr-1 mb-1 ml-2.5 flex h-9 items-center gap-1.5 rounded-[11px] bg-card px-2.5 text-[12.5px] font-black text-primary active:bg-muted"
              >
                <Pencil size={14} aria-hidden /> Çöz
              </button>
              {onceSekil && sekil}
              <div className="text-[15.5px] leading-[1.6] font-semibold">
                <span className="rakam mr-1 font-black text-[color:var(--d-koyu)]">{i + 1}.</span>
                <SoruMetni metin={oge.soru.soru} />
              </div>
              {!onceSekil && sekil}
              {oge.soru.onculler && (
                <ol className="mt-2 flex flex-col gap-1">
                  {oge.soru.onculler.map((oncul, k) => (
                    <li key={k} className="grid grid-cols-[30px_1fr] text-[15px] leading-normal font-semibold">
                      <b className="font-black text-[color:var(--d-koyu)]">{ROMEN[k]}.</b>
                      <span>
                        <SoruMetni metin={oncul} />
                      </span>
                    </li>
                  ))}
                </ol>
              )}
              <div className="mt-2.5 flex flex-wrap gap-x-1.5 gap-y-1">
                {oge.soru.siklar.map((metin, j) => {
                  const dogru = goster && j === oge.soru.dogru
                  const yanlis = goster && j === secim && secim !== oge.soru.dogru
                  const elenmis = (elenenler[i] ?? []).includes(j)
                  return (
                    <button
                      key={j}
                      type="button"
                      disabled={goster}
                      onClick={() => onSec(i, j)}
                      className={cn(
                        'inline-flex min-h-[42px] items-center gap-1.5 rounded-xl py-[3px] pr-2.5 pl-[3px] text-[15px] font-bold active:bg-muted disabled:active:bg-transparent',
                        elenmis && !goster && 'line-through opacity-40',
                      )}
                    >
                      <span
                        className={cn(
                          'grid size-[30px] shrink-0 place-items-center rounded-full text-[12.5px] font-black',
                          dogru ? 'bg-success-dolu text-white' : yanlis ? 'bg-danger-dolu text-white' : 'text-muted-foreground shadow-[inset_0_0_0_1.6px_var(--muted-foreground)]',
                        )}
                      >
                        {HARFLER[j]}
                      </span>
                      <SoruMetni metin={metin} />
                    </button>
                  )
                })}
              </div>
            </div>
          )
        })}
        <div className="pt-3 pb-1 text-center text-[13px] font-black tracking-[0.1em] text-muted-foreground">— TESTİN SONU —</div>
      </div>
    </div>
  )
}
