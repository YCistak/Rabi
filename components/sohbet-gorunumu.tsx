'use client'

import { useEffect, useId, useRef, type KeyboardEvent, type ReactNode } from 'react'
import { Check, X } from 'lucide-react'
import { useAsagiKaydirKapat } from '@/lib/asagi-kaydir'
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

/**
 * Öğrenci balonunun dolgusu; yazı hepsinde beyaz, iki temada da beyazla ≥ 4,5
 * (`lib/tema-kontrast.test.ts`). Turuncu kendi değişkeninden: `--primary-parlak`
 * gövde yazısında 3,7'de kalıyordu, `--primary-derin` Tuğla ile karışıyordu.
 */
export const KULLANICI_BALON_SINIFI: Record<KullaniciBalonu, string> = {
  turuncu: 'bg-[var(--sohbet-turuncu-balon)]',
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
        // `currentColor` koyu temada açık yazı rengine dönüp havucu beyaz çizgiliyordu.
        stroke="var(--primary-derin)"
        strokeOpacity={0.75}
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
        // `min-w-0`: boşluksuz uzun sözcük flex içinde balonu genişletip taşırmasın.
        'relative min-w-0 px-3.5 py-2.5',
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
  yukseklik,
}: {
  secili: boolean
  ad: string
  onClick: () => void
  children: ReactNode
  /** Kutu boyu; üç bölüm önizlemeyle birlikte tek ekrana sığsın diye bölüm bölüm ayrı. */
  yukseklik: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      role="radio"
      aria-checked={secili}
      className="flex min-w-0 flex-col items-center gap-1.5 transition active:scale-95"
    >
      {/* Önizleme yazıları ("Selam!", "40 soru") düğmenin adına karışmasın. */}
      <span
        aria-hidden
        className={cn(
          'relative flex w-full items-center justify-center overflow-hidden rounded-[14px] border',
          yukseklik,
          secili ? 'border-2 border-primary-parlak' : 'border-border',
        )}
      >
        {children}
        {secili && (
          <span className="absolute top-1.5 right-1.5 z-10 inline-flex size-[18px] items-center justify-center rounded-full bg-primary-parlak text-white">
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

/** Başlık + seçenek ızgarası; satır ekrana sığar, yana kaydırma yok (kutular kesiliyordu). */
function Bolum({ baslik, sutun, children }: { baslik: string; sutun: 3 | 4; children: ReactNode }) {
  const baslikId = useId()
  return (
    <section className="flex flex-col gap-2">
      <h3
        id={baslikId}
        className="px-1 text-[11.5px] font-extrabold uppercase tracking-wider text-muted-foreground"
      >
        {baslik}
      </h3>
      {/* Tek seçimli grup: iki bölümdeki "Sade" ekran okuyucuda bölüm adıyla ayrılır. */}
      <div
        role="radiogroup"
        aria-labelledby={baslikId}
        className={cn('grid gap-2', sutun === 3 ? 'grid-cols-3' : 'grid-cols-4')}
      >
        {children}
      </div>
    </section>
  )
}

/** Üstteki canlı önizleme: seçimler burada küçük bir sohbet olarak görünür. */
function Onizleme({ gorunum }: { gorunum: SohbetGorunumu }) {
  return (
    <div
      aria-hidden
      className={cn(
        'relative overflow-hidden rounded-[20px] border border-border',
        `sohbet-zemin-${gorunum.zemin}`,
      )}
    >
      <SohbetZeminKatmani zemin={gorunum.zemin} />
      <div className="relative flex flex-col gap-2 px-3.5 py-3">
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
 * önizleme, altında üç bölüm alt alta (Arka plan, Rabi'nin balonu, Senin
 * balonun). Sekmeli sürüm denendi, kullanıcı alt alta olanı istedi (2026-12-11).
 * Seçim anında uygulanır; "Tamam" yalnız kapatır.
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
  const baslikId = useId()
  const pencereRef = useRef<HTMLDivElement | null>(null)
  const kapatDugmesiRef = useRef<HTMLButtonElement | null>(null)
  // Tutamaç "aşağı çek" diyor; zemindeki `data-surukleme-yok` yalnız arkadaki sohbeti durdurur.
  const kaydir = useAsagiKaydirKapat(kapat)

  // Açılınca odak içeri, kapanınca açan düğmeye (görünüm düğmesi) döner.
  useEffect(() => {
    const onceki = document.activeElement
    kapatDugmesiRef.current?.focus({ preventScroll: true })
    return () => {
      if (onceki instanceof HTMLElement && onceki.isConnected) onceki.focus({ preventScroll: true })
    }
  }, [])

  // Escape kapatır, Tab pencerenin içinde döner (arkadaki sohbete çıkmasın).
  const tusaBasildi = (olay: KeyboardEvent<HTMLDivElement>) => {
    olay.stopPropagation()
    if (olay.key === 'Escape') {
      olay.preventDefault()
      kapat()
      return
    }
    if (olay.key !== 'Tab' || !pencereRef.current) return
    const dugmeler = pencereRef.current.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')
    const ilk = dugmeler[0]
    const son = dugmeler[dugmeler.length - 1]
    const odak = document.activeElement
    if (ilk && son && (olay.shiftKey ? odak === ilk : odak === son)) {
      olay.preventDefault()
      ;(olay.shiftKey ? son : ilk).focus()
    }
  }

  return (
    <div
      data-surukleme-yok
      className="katman-zemin absolute inset-0 z-30 flex items-end bg-black/35"
      onClick={kapat}
    >
      <div
        ref={(dugum) => {
          pencereRef.current = dugum
          kaydir(dugum)
        }}
        role="dialog"
        aria-modal="true"
        aria-labelledby={baslikId}
        onKeyDown={tusaBasildi}
        className="alt-pencere-girisi flex max-h-[92%] w-full flex-col rounded-t-[26px] bg-card pb-[calc(0.75rem+var(--guvenli-alt))]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="shrink-0 px-4 pt-2.5">
          <div className="mx-auto mb-2.5 h-1 w-[42px] rounded-full bg-border" />
          <div className="flex items-center gap-2 pb-3">
            <h2 id={baslikId} className="font-display flex-1 text-lg font-extrabold tracking-tight">
              Sohbet görünümü
            </h2>
            <button
              ref={kapatDugmesiRef}
              type="button"
              onClick={kapat}
              aria-label="Kapat"
              // Görünen daire 34 px; görünmez `after` dokunma alanını 44 px'e çıkarır.
              className="relative inline-flex size-[34px] shrink-0 items-center justify-center rounded-full bg-muted/80 text-muted-foreground transition after:absolute after:-inset-[5px] active:scale-95"
            >
              <X size={16} strokeWidth={2.4} aria-hidden />
            </button>
          </div>
          <Onizleme gorunum={gorunum} />
        </div>

        <div className="flex min-h-0 flex-col gap-3.5 overflow-y-auto px-4 pt-3.5 pb-1">
          <Bolum baslik="Arka plan" sutun={3}>
            {SOHBET_ZEMINLERI.map((z) => (
              <Secenek
                key={z.id}
                ad={z.ad}
                secili={gorunum.zemin === z.id}
                onClick={() => degistir({ zemin: z.id })}
                yukseklik="h-[78px]"
              >
                <span className={cn('absolute inset-0', `sohbet-zemin-${z.id}`)}>
                  <SohbetZeminKatmani zemin={z.id} />
                  <span className="absolute top-4 left-2.5 h-3.5 w-11 rounded-[7px] rounded-bl-[2px] border border-border bg-muted" />
                  <span
                    className={cn(
                      'absolute right-2.5 bottom-3.5 h-3.5 w-9 rounded-[7px] rounded-br-[2px]',
                      KULLANICI_BALON_SINIFI[gorunum.kullaniciBalonu],
                    )}
                  />
                </span>
              </Secenek>
            ))}
          </Bolum>

          <Bolum baslik="Rabi'nin balonu" sutun={4}>
            {RABI_BALONLARI.map((b) => (
              <Secenek
                key={b.id}
                ad={b.ad}
                secili={gorunum.rabiBalonu === b.id}
                onClick={() => degistir({ rabiBalonu: b.id })}
                yukseklik="h-[70px]"
              >
                <span className={cn('absolute inset-0', `sohbet-zemin-${gorunum.zemin}`)}>
                  <SohbetZeminKatmani zemin={gorunum.zemin} />
                </span>
                {/* Sağ dolgu ezilmez: havuç balonunun `pr-5`i süsü yazıdan uzak tutar. */}
                <RabiBalonu
                  bicim={b.id}
                  className={cn('relative !py-1.5 pl-2.5', b.id !== 'havuc' && 'pr-2.5')}
                >
                  <span className="text-[12px] font-extrabold text-foreground">Selam!</span>
                </RabiBalonu>
              </Secenek>
            ))}
          </Bolum>

          <Bolum baslik="Senin balonun" sutun={4}>
            {KULLANICI_BALONLARI.map((k) => (
              <Secenek
                key={k.id}
                ad={k.ad}
                secili={gorunum.kullaniciBalonu === k.id}
                onClick={() => degistir({ kullaniciBalonu: k.id })}
                yukseklik="h-[56px]"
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
