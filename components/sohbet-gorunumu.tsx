'use client'

import type { ReactNode } from 'react'
import { Check } from 'lucide-react'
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

function Secenek({
  secili,
  ad,
  onClick,
  children,
}: {
  secili: boolean
  ad: string
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={secili}
      className="flex w-[84px] shrink-0 flex-col items-center gap-1.5 transition active:scale-95"
    >
      <span
        className={cn(
          'relative flex h-[96px] w-full items-center justify-center overflow-hidden rounded-[14px] border',
          secili ? 'border-2 border-primary-parlak' : 'border-border',
        )}
      >
        {children}
        {secili && (
          <span className="absolute top-1.5 right-1.5 inline-flex size-[18px] items-center justify-center rounded-full bg-primary-parlak text-white">
            <Check size={12} strokeWidth={3} aria-hidden />
          </span>
        )}
      </span>
      <span
        className={cn(
          'text-center text-[11.5px] leading-tight',
          secili ? 'font-extrabold text-primary' : 'font-bold text-muted-foreground',
        )}
      >
        {ad}
      </span>
    </button>
  )
}

function Bolum({ baslik, children }: { baslik: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h3 className="px-1 text-[11.5px] font-extrabold uppercase tracking-wider text-muted-foreground">
        {baslik}
      </h3>
      <div className="-mx-4 flex gap-2.5 overflow-x-auto px-4 pt-2 pb-1">{children}</div>
    </section>
  )
}

/**
 * Sohbetin görünüm seçicisi: pencerenin içinde alttan açılan küçük sayfa.
 * Seçim anında uygulanır (arkadaki sohbet önizleme olur); "Tamam" yalnız kapatır.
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
  return (
    <div
      data-surukleme-yok
      className="katman-zemin absolute inset-0 z-30 flex items-end bg-black/35"
      onClick={kapat}
    >
      <div
        role="dialog"
        aria-label="Sohbet görünümü"
        className="alt-pencere-girisi flex max-h-[85%] w-full flex-col gap-4 overflow-y-auto rounded-t-[24px] bg-card px-4 pt-3 pb-[calc(1rem+var(--guvenli-alt))]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto h-1 w-[42px] shrink-0 rounded-full bg-border" />
        <p className="font-display text-lg font-extrabold tracking-tight">Sohbet görünümü</p>

        <Bolum baslik="Arka plan">
          {SOHBET_ZEMINLERI.map((z) => (
            <Secenek
              key={z.id}
              ad={z.ad}
              secili={gorunum.zemin === z.id}
              onClick={() => degistir({ zemin: z.id })}
            >
              <span className={cn('absolute inset-0', `sohbet-zemin-${z.id}`)}>
                <SohbetZeminKatmani zemin={z.id} />
                <span className="absolute top-4 left-2 h-3.5 w-10 rounded-[7px] rounded-bl-[2px] bg-muted" />
                <span
                  className={cn(
                    'absolute right-2 bottom-3 h-3.5 w-9 rounded-[7px] rounded-br-[2px]',
                    KULLANICI_BALON_SINIFI[gorunum.kullaniciBalonu],
                  )}
                />
              </span>
            </Secenek>
          ))}
        </Bolum>

        <Bolum baslik="Rabi'nin balonu">
          {RABI_BALONLARI.map((b) => (
            <Secenek
              key={b.id}
              ad={b.ad}
              secili={gorunum.rabiBalonu === b.id}
              onClick={() => degistir({ rabiBalonu: b.id })}
            >
              <span className={cn('absolute inset-0', `sohbet-zemin-${gorunum.zemin}`)}>
                <SohbetZeminKatmani zemin={gorunum.zemin} />
              </span>
              <RabiBalonu bicim={b.id} className="relative !px-2.5 !py-1.5">
                <span className="text-[12px] font-extrabold text-foreground">Selam!</span>
              </RabiBalonu>
            </Secenek>
          ))}
        </Bolum>

        <Bolum baslik="Senin balonun">
          {KULLANICI_BALONLARI.map((k) => (
            <Secenek
              key={k.id}
              ad={k.ad}
              secili={gorunum.kullaniciBalonu === k.id}
              onClick={() => degistir({ kullaniciBalonu: k.id })}
            >
              <span className={cn('absolute inset-0', `sohbet-zemin-${gorunum.zemin}`)}>
                <SohbetZeminKatmani zemin={gorunum.zemin} />
              </span>
              <span
                className={cn(
                  'relative rounded-[14px] rounded-br-[4px] px-2.5 py-1.5 text-[12px] font-bold text-white',
                  KULLANICI_BALON_SINIFI[k.id],
                )}
              >
                40 soru
              </span>
            </Secenek>
          ))}
        </Bolum>

        <Buton onClick={kapat} className="h-[48px] w-full shrink-0 rounded-[16px]">
          Tamam
        </Buton>
      </div>
    </div>
  )
}
