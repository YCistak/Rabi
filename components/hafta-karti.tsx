'use client'

import { useState } from 'react'
import { Kart, Segment } from '@/components/ui'
import { GUN_ADLARI, GUN_KISA, haftaToplami, type HaftaGunu, type HaftaOlcusu } from '@/lib/hafta-karti'
import { dakikaKisa, dakikaYaz, tamYaz } from '@/lib/ozet'
import { cn } from '@/lib/utils'

const OLCULER = [
  { deger: 'soru', ad: 'Soru' },
  { deger: 'sure', ad: 'Süre' },
] as const

/**
 * Haftanın toplamı ve yedi günün çubukları; arkadaş kartında. Sayı kutularından oluşan ızgaranın yerine geldi (kullanıcı
 * istemedi, 2026-12-10): kutular haftanın nasıl geçtiğini göstermiyordu.
 */
export function HaftaKarti({
  baslik = 'Bu hafta',
  gunler,
  bugun,
}: {
  baslik?: string
  gunler: readonly HaftaGunu[]
  /** Bugünün sırası (Pazartesi 0); geçmiş bir hafta çiziliyorsa `null`. */
  bugun: number | null
}) {
  const [olcu, setOlcu] = useState<HaftaOlcusu>('soru')
  const [secili, setSecili] = useState<number | null>(bugun)
  const toplam = haftaToplami(gunler, olcu)
  const enCok = Math.max(1, ...gunler.map((g) => g[olcu]))

  return (
    <section>
      <h2 className="mb-2.5 px-1 text-[17px] font-extrabold">{baslik}</h2>
      <Kart className="rounded-[22px]">
        <div className="flex items-start justify-between gap-2.5">
          <div className="min-w-0">
            <Toplam deger={toplam} olcu={olcu} />
          </div>
          <Segment etiket="Ölçü" secenekler={OLCULER} secili={olcu} onSec={setOlcu} className="w-[124px] shrink-0" />
        </div>

        <div className="mt-2 grid grid-cols-7">
          {gunler.map((g, i) => {
            const gelecek = bugun !== null && i > bugun
            const deger = g[olcu]
            return (
              <button
                key={GUN_KISA[i]}
                type="button"
                disabled={gelecek}
                aria-pressed={secili === i}
                aria-label={gelecek ? GUN_ADLARI[i] : `${GUN_ADLARI[i]}: ${olcu === 'soru' ? `${tamYaz(deger)} soru` : dakikaYaz(deger)}`}
                onClick={() => setSecili(i)}
                className="flex min-w-0 flex-col items-center"
              >
                <span className="rakam flex h-6 items-center text-[13px] font-extrabold whitespace-nowrap">
                  {secili === i && (olcu === 'soru' ? tamYaz(deger) : dakikaKisa(deger))}
                </span>
                <span className="flex h-[104px] w-[30px] items-end overflow-hidden rounded-[10px] bg-muted">
                  <span
                    className={cn(
                      'w-full rounded-[10px] transition-[height] duration-300 motion-reduce:transition-none',
                      secili === i ? 'bg-primary-parlak' : 'bg-primary-parlak/45',
                    )}
                    // Az da olsa çalışılan gün boş günden ayrılsın.
                    style={{ height: deger > 0 ? `${Math.max(8, (deger / enCok) * 100)}%` : 0 }}
                  />
                </span>
                <span className={cn('mt-1.5 text-xs font-extrabold', i === bugun ? 'text-primary' : 'text-muted-foreground')}>
                  {GUN_KISA[i]}
                </span>
              </button>
            )
          })}
        </div>
      </Kart>
    </section>
  )
}

/** "214 soru" ya da "6 sa 20 dk": sayı büyük, birim küçük. */
function Toplam({ deger, olcu }: { deger: number; olcu: HaftaOlcusu }) {
  const parcalar = olcu === 'soru' ? [tamYaz(deger), 'soru'] : dakikaYaz(deger).split(' ')
  return (
    <p className="rakam flex items-baseline gap-1 whitespace-nowrap">
      {parcalar.map((p, i) =>
        i % 2 === 0 ? (
          <span key={i} className="text-[34px] leading-[1.15] font-extrabold tracking-tight">
            {p}
          </span>
        ) : (
          <span key={i} className="mr-1 text-[15px] font-bold text-muted-foreground">
            {p}
          </span>
        ),
      )}
    </p>
  )
}

const olcuYaz = (deger: number, olcu: HaftaOlcusu) => (olcu === 'soru' ? `${tamYaz(deger)} soru` : dakikaYaz(deger))

/**
 * Arkadaş kartı: ikinizin haftası gün gün yan yana (5. tur tasarımı). Kendi
 * haftan yoksa (henüz yayınlanmadı) yalnız arkadaşın çubukları çizilir.
 */
export function KarsilastirmaKarti({
  baslik,
  ad,
  onun,
  benim,
  bugun,
}: {
  baslik: string
  /** Arkadaşın kullanıcı adı, `@` olmadan. */
  ad: string
  onun: readonly HaftaGunu[]
  benim: readonly HaftaGunu[] | null
  bugun: number | null
}) {
  const [olcu, setOlcu] = useState<HaftaOlcusu>('soru')
  const [secili, setSecili] = useState<number>(bugun ?? 6)
  const enCok = Math.max(1, ...onun.map((g) => g[olcu]), ...(benim ?? []).map((g) => g[olcu]))
  const yukseklik = (d: number) => (d > 0 ? `${Math.max(6, (d / enCok) * 100)}%` : 0)

  return (
    <section>
      <div className="mb-2.5 flex items-center justify-between gap-3 px-1">
        <h2 className="text-[17px] font-extrabold">{baslik}</h2>
        <Segment etiket="Ölçü" secenekler={OLCULER} secili={olcu} onSec={setOlcu} className="w-[124px] shrink-0" />
      </div>
      <Kart className="rounded-[22px]">
        <div className="grid grid-cols-2 gap-3">
          <Efsane renk="bg-(--karsilastirma-onun)" ad={`@${ad}`} deger={olcuYaz(haftaToplami(onun, olcu), olcu)} />
          {benim && <Efsane renk="bg-primary-parlak" ad="Sen" deger={olcuYaz(haftaToplami(benim, olcu), olcu)} />}
        </div>

        <div className="mt-4 grid grid-cols-7 gap-0.5">
          {onun.map((g, i) => {
            const gelecek = bugun !== null && i > bugun
            const benimki = benim?.[i]
            return (
              <button
                key={GUN_KISA[i]}
                type="button"
                disabled={gelecek}
                aria-pressed={secili === i}
                aria-label={
                  gelecek
                    ? GUN_ADLARI[i]
                    : `${GUN_ADLARI[i]}: @${ad} ${olcuYaz(g[olcu], olcu)}${benimki ? `, sen ${olcuYaz(benimki[olcu], olcu)}` : ''}`
                }
                onClick={() => setSecili(i)}
                className={cn('flex min-w-0 flex-col items-center rounded-[12px] pt-2 pb-1.5 transition', secili === i && !gelecek && 'bg-muted')}
              >
                <span className="flex h-[96px] items-end gap-[3px]">
                  <Cubuk renk="bg-(--karsilastirma-onun)" yukseklik={yukseklik(g[olcu])} bos={gelecek} />
                  {benim && <Cubuk renk="bg-primary-parlak" yukseklik={yukseklik(benimki?.[olcu] ?? 0)} bos={gelecek} />}
                </span>
                <span className={cn('mt-1.5 text-xs font-extrabold', i === bugun ? 'text-foreground' : 'text-muted-foreground')}>{GUN_KISA[i]}</span>
              </button>
            )
          })}
        </div>

        <p className="rakam mt-3 flex items-baseline justify-between gap-3 border-t border-border pt-3 text-[13.5px] font-bold" aria-live="polite">
          <span className="text-muted-foreground">{GUN_ADLARI[secili]}</span>
          <span className="font-extrabold">
            {olcuYaz(onun[secili]?.[olcu] ?? 0, olcu)}
            {benim && ` · sen ${olcuYaz(benim[secili]?.[olcu] ?? 0, olcu)}`}
          </span>
        </p>
      </Kart>
    </section>
  )
}

function Efsane({ renk, ad, deger }: { renk: string; ad: string; deger: string }) {
  return (
    <div className="min-w-0">
      <p className="flex items-center gap-1.5 text-[13px] font-bold text-muted-foreground">
        <span className={cn('size-2.5 shrink-0 rounded-[3px]', renk)} aria-hidden />
        <span className="truncate">{ad}</span>
      </p>
      <p className="rakam mt-0.5 truncate text-[24px] leading-[1.15] font-extrabold tracking-tight">{deger}</p>
    </div>
  )
}

function Cubuk({ renk, yukseklik, bos }: { renk: string; yukseklik: string | 0; bos: boolean }) {
  return (
    <span className="flex h-full w-[11px] items-end overflow-hidden rounded-[4px]">
      <span
        className={cn('w-full rounded-[4px] transition-[height] duration-300 motion-reduce:transition-none', bos ? 'h-[3px] bg-muted' : renk)}
        style={bos ? undefined : { height: yukseklik || 3, opacity: yukseklik ? 1 : 0.25 }}
      />
    </span>
  )
}
