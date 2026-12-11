'use client'

import { useState, type ReactNode } from 'react'
import { Check, X } from 'lucide-react'
import { useGeriKatmani } from '@/lib/geri'
import { cn } from '@/lib/utils'
import {
  KULLANICI_BALONLARI,
  RABI_BALONLARI,
  SOHBET_ZEMINLERI,
  type KullaniciBalonu,
  type RabiBalonu,
  type SohbetGorunumu,
  type SohbetZemini,
} from '@/lib/sohbet-gorunumu'
import { Buton } from '@/components/ui'

/** Öğrenci balonunun dolgusu; yazı hepsinde beyaz (dolgu tonları iki temada da koyu). */
export const KULLANICI_BALON_SINIFI: Record<KullaniciBalonu, string> = {
  turuncu: 'bg-primary-parlak',
  tugla: 'bg-ikincil-dolu',
  mavi: 'bg-konu-matematik-dolgu',
  yesil: 'bg-success-dolu',
}

/** Zemin sınıfı ve (bahçede) desen katmanı: pencerenin ve önizlemelerin ortak çizimi. */
export function SohbetZeminKatmani({ zemin }: { zemin: SohbetZemini }) {
  if (zemin !== 'bahce') return null
  return <span aria-hidden className="sohbet-desen pointer-events-none absolute inset-0" />
}

function Havuc({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={className}>
      <path
        d="M6.5 27.5 21 12.2a4.2 4.2 0 0 1 6 5.9L11.3 30a3.2 3.2 0 0 1-4.8-2.5z"
        fill="var(--primary-parlak)"
      />
      <path
        d="M14 22.5l2.6 2.4M17.8 18.4l2.4 2.3M21.6 14.4l1.8 1.8"
        stroke="currentColor"
        strokeOpacity={0.22}
        strokeWidth={1.4}
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M25.2 11.6c.4-4 3-6.6 6-7-.5 3.3-2.4 6-6 7zM24 11c-2.4-2.8-2.7-6.2-1.4-9 2.2 2 3.4 5.3 1.4 9z"
        fill="var(--sohbet-yaprak)"
      />
    </svg>
  )
}

function Yaprak({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className}>
      <path d="M3 20C3 10 9 4 21 3c0 11-6 17-18 17z" fill="var(--sohbet-yaprak)" />
      <path
        d="M4.5 18.5 15 8"
        stroke="var(--sohbet-yaprak-balon)"
        strokeWidth={1.6}
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  )
}

/** Rabi'nin balonu: biçimin sınıfı + köşelerdeki süs. Süs yazıya değmez, köşeden taşar. */
export function RabiBalonu({
  bicim,
  children,
  className,
  susle = true,
}: {
  bicim: RabiBalonu
  children: ReactNode
  className?: string
  /** Ardışık balonlarda süs yalnız sonuncuda: her balonda tekrar edince kalabalık duruyordu. */
  susle?: boolean
}) {
  return (
    <div
      className={cn(
        'relative px-3.5 py-2.5',
        `rabi-balon-${bicim}`,
        bicim === 'not' ? 'rounded-[8px] rounded-bl-[3px]' : 'rounded-[18px] rounded-bl-[4px]',
        bicim === 'havuc' && susle && 'pr-5',
        className,
      )}
    >
      {susle && bicim === 'havuc' && (
        <>
          <Yaprak className="absolute -top-2 -left-1.5 size-4 -rotate-12" />
          <Havuc className="absolute -right-2.5 -bottom-2.5 size-[26px] rotate-[8deg]" />
        </>
      )}
      {susle && bicim === 'yaprak' && (
        <>
          <Yaprak className="absolute -top-2.5 -right-1 size-[18px] rotate-[70deg]" />
          <Yaprak className="absolute -top-1.5 right-3 size-3 rotate-12" />
        </>
      )}
      {susle && bicim === 'not' && (
        <span
          aria-hidden
          className="absolute -top-2 left-1/2 h-3.5 w-11 -translate-x-1/2 -rotate-3 rounded-[2px] bg-[var(--sohbet-bant)]"
        />
      )}
      {children}
    </div>
  )
}

type Sekme = 'zemin' | 'rabi' | 'sen'

const SEKMELER: readonly { id: Sekme; ad: string }[] = [
  { id: 'zemin', ad: 'Arka plan' },
  { id: 'rabi', ad: "Rabi'nin balonu" },
  { id: 'sen', ad: 'Senin balonun' },
]

/** Seçili kutunun işareti: köşede küçük turuncu tik. */
function SeciliIsareti() {
  return (
    <span className="absolute top-2 right-2 z-10 inline-flex size-5 items-center justify-center rounded-full bg-primary-parlak text-white">
      <Check size={12} strokeWidth={3} aria-hidden />
    </span>
  )
}

/** Üstteki canlı önizleme: seçimler burada küçük bir sohbet olarak görünür. */
function Onizleme({ gorunum }: { gorunum: SohbetGorunumu }) {
  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-[20px] border border-border',
        `sohbet-zemin-${gorunum.zemin}`,
      )}
    >
      <SohbetZeminKatmani zemin={gorunum.zemin} />
      <div className="relative flex flex-col gap-2.5 px-3.5 pt-4 pb-4">
        <div className="flex items-end gap-2">
          <span
            aria-hidden
            className="inline-flex size-7 shrink-0 overflow-hidden rounded-full border border-primary/20 bg-primary-soft"
          >
            <img
              src="/tavsan-avatar.png"
              alt=""
              width={176}
              height={176}
              draggable={false}
              className="size-full translate-y-[3%] object-contain"
            />
          </span>
          <RabiBalonu bicim={gorunum.rabiBalonu} className="max-w-[75%]">
            <p className="text-[13.5px] font-extrabold leading-snug text-foreground">
              Bugün ne çözdün?
            </p>
          </RabiBalonu>
        </div>
        <div className="flex justify-end">
          <p
            className={cn(
              'max-w-[75%] rounded-[16px] rounded-br-[4px] px-3 py-2 text-[13px] font-semibold leading-snug text-white',
              KULLANICI_BALON_SINIFI[gorunum.kullaniciBalonu],
            )}
          >
            40 matematik çözdüm
          </p>
        </div>
      </div>
    </div>
  )
}

/**
 * Sohbetin görünüm seçicisi: pencerenin içinde alttan açılan sayfa. Üstte canlı
 * önizleme, altında üç sekme; seçenekler ızgarada (yatay kaydırma yok, ilk
 * tasarımda kutular kesiliyordu). Seçim anında uygulanır; "Tamam" yalnız kapatır.
 */
export function SohbetGorunumSecici({
  gorunum,
  degistir,
  kapat,
}: {
  gorunum: SohbetGorunumu
  degistir: (yeni: Partial<SohbetGorunumu>) => void
  kapat: () => void
}) {
  useGeriKatmani(true, kapat)
  const [sekme, setSekme] = useState<Sekme>('zemin')

  return (
    <div
      data-surukleme-yok
      className="katman-zemin absolute inset-0 z-30 flex items-end bg-black/35"
      onClick={kapat}
    >
      <div
        role="dialog"
        aria-label="Sohbet görünümü"
        className="alt-pencere-girisi flex max-h-[92%] w-full flex-col rounded-t-[26px] bg-card pb-[calc(0.75rem+var(--guvenli-alt))]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="shrink-0 px-4 pt-2.5">
          <div className="mx-auto mb-2.5 h-1 w-[42px] rounded-full bg-border" />
          <div className="flex items-center gap-2 pb-3">
            <p className="font-display flex-1 text-lg font-extrabold tracking-tight">
              Sohbet görünümü
            </p>
            <button
              type="button"
              onClick={kapat}
              aria-label="Kapat"
              className="inline-flex size-[34px] shrink-0 items-center justify-center rounded-full bg-muted/80 text-muted-foreground transition active:scale-95"
            >
              <X size={16} strokeWidth={2.4} aria-hidden />
            </button>
          </div>
          <Onizleme gorunum={gorunum} />

          <div role="tablist" className="mt-3.5 flex gap-1 rounded-[14px] bg-muted p-1">
            {SEKMELER.map((s) => {
              const secili = sekme === s.id
              return (
                <button
                  key={s.id}
                  type="button"
                  role="tab"
                  aria-selected={secili}
                  onClick={() => setSekme(s.id)}
                  className={cn(
                    'h-9 flex-1 rounded-[10px] px-1 text-[12.5px] transition',
                    secili
                      ? 'golge-kart bg-card font-extrabold text-foreground'
                      : 'font-bold text-muted-foreground',
                  )}
                >
                  {s.ad}
                </button>
              )
            })}
          </div>
        </div>

        {/* Sabit yükseklik: sekme değişince sayfanın boyu zıplamasın (en uzunu Rabi balonları). */}
        <div className="min-h-[244px] shrink overflow-y-auto px-4 pt-3 pb-1">
          {sekme === 'zemin' && (
            <div className="grid grid-cols-3 gap-2.5">
              {SOHBET_ZEMINLERI.map((z) => {
                const secili = gorunum.zemin === z.id
                return (
                  <button
                    key={z.id}
                    type="button"
                    aria-pressed={secili}
                    onClick={() => degistir({ zemin: z.id })}
                    className="flex flex-col gap-1.5 text-left transition active:scale-[0.97]"
                  >
                    <span
                      className={cn(
                        'relative block h-[104px] overflow-hidden rounded-[14px] border',
                        `sohbet-zemin-${z.id}`,
                        secili ? 'border-2 border-primary-parlak' : 'border-border',
                      )}
                    >
                      <SohbetZeminKatmani zemin={z.id} />
                      {secili && <SeciliIsareti />}
                      <span className="absolute top-5 left-2.5 h-4 w-12 rounded-[8px] rounded-bl-[2px] border border-border bg-muted" />
                      <span
                        className={cn(
                          'absolute right-2.5 bottom-4 h-4 w-10 rounded-[8px] rounded-br-[2px]',
                          KULLANICI_BALON_SINIFI[gorunum.kullaniciBalonu],
                        )}
                      />
                    </span>
                    <span
                      className={cn(
                        'px-0.5 text-[12.5px]',
                        secili ? 'font-extrabold text-primary' : 'font-bold text-foreground',
                      )}
                    >
                      {z.ad}
                    </span>
                  </button>
                )
              })}
            </div>
          )}

          {sekme === 'rabi' && (
            <div className="grid grid-cols-2 gap-2.5">
              {RABI_BALONLARI.map((b) => {
                const secili = gorunum.rabiBalonu === b.id
                return (
                  <button
                    key={b.id}
                    type="button"
                    aria-pressed={secili}
                    onClick={() => degistir({ rabiBalonu: b.id })}
                    className={cn(
                      'relative flex flex-col items-start gap-3 rounded-[16px] border bg-background px-3.5 pt-5 pb-3 text-left transition active:scale-[0.97]',
                      secili ? 'border-2 border-primary-parlak' : 'border-border',
                    )}
                  >
                    {secili && <SeciliIsareti />}
                    <RabiBalonu bicim={b.id} className="!px-3 !py-2">
                      <span className="text-[13px] font-extrabold text-foreground">Selam!</span>
                    </RabiBalonu>
                    <span
                      className={cn(
                        'text-[12.5px]',
                        secili ? 'font-extrabold text-primary' : 'font-bold text-foreground',
                      )}
                    >
                      {b.ad}
                    </span>
                  </button>
                )
              })}
            </div>
          )}

          {sekme === 'sen' && (
            <div className="grid grid-cols-4 gap-2">
              {KULLANICI_BALONLARI.map((k) => {
                const secili = gorunum.kullaniciBalonu === k.id
                return (
                  <button
                    key={k.id}
                    type="button"
                    aria-pressed={secili}
                    onClick={() => degistir({ kullaniciBalonu: k.id })}
                    className="flex flex-col items-center gap-1.5 py-1 transition active:scale-95"
                  >
                    <span
                      className={cn(
                        'flex size-[54px] items-center justify-center rounded-full border-[3px]',
                        secili ? 'border-primary-parlak' : 'border-transparent',
                      )}
                    >
                      <span
                        className={cn(
                          'flex size-[42px] items-center justify-center rounded-full text-white',
                          KULLANICI_BALON_SINIFI[k.id],
                        )}
                      >
                        {secili && <Check size={18} strokeWidth={3} aria-hidden />}
                      </span>
                    </span>
                    <span
                      className={cn(
                        'text-[12.5px]',
                        secili ? 'font-extrabold text-primary' : 'font-bold text-foreground',
                      )}
                    >
                      {k.ad}
                    </span>
                  </button>
                )
              })}
            </div>
          )}
        </div>

        <div className="shrink-0 px-4 pt-3">
          <Buton onClick={kapat} className="h-[48px] w-full rounded-[16px]">
            Tamam
          </Buton>
        </div>
      </div>
    </div>
  )
}
