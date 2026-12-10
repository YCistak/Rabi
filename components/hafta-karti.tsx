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
 * Haftanın toplamı ve yedi günün çubukları; Sayfam'da ve arkadaş kartında aynı
 * bileşen. Sayı kutularından oluşan ızgaranın yerine geldi (kullanıcı
 * istemedi, 2026-12-10): kutular haftanın nasıl geçtiğini göstermiyordu.
 */
export function HaftaKarti({
  baslik = 'Bu hafta',
  gunler,
  bugun,
  fark,
}: {
  baslik?: string
  gunler: readonly HaftaGunu[]
  /** Bugünün sırası (Pazartesi 0); geçmiş bir hafta çiziliyorsa `null`. */
  bugun: number | null
  /** Toplamın altındaki karşılaştırma; arkadaş kartında yok (fazladan okuma isterdi). */
  fark?: (olcu: HaftaOlcusu) => string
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
            {fark && <p className="mt-0.5 text-[13.5px] font-bold text-muted-foreground">{fark(olcu)}</p>}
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
