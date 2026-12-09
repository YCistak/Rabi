'use client'

import { ChevronRight, Play, RotateCcw, Star } from 'lucide-react'
import type { BankaDersi } from '@/lib/soru-bankasi/ders'
import type { BankaKonusu } from '@/lib/soru-bankasi/dizin'
import { cn } from '@/lib/utils'
import { dersStili, UstBaslik } from './ortak'

export type ListeTuru = 'yanlis' | 'yildiz'
export type ListeSatiri = { konu: BankaKonusu; siralar: number[] }

/**
 * Yanlışlarım / Yıldızlılar: konu konu kaç soru biriktiği. Satıra basmak o
 * konunun sorularını çözümleriyle tek tek açar (‹ ›); alttaki "Test yap"
 * hepsinden istenen sayıda soruyla test başlatır.
 */
export function ListeEkrani({
  tur,
  ders,
  alt,
  satirlar,
  onSatir,
  onTest,
}: {
  tur: ListeTuru
  ders: BankaDersi
  alt: string
  satirlar: ListeSatiri[]
  onSatir: (satir: ListeSatiri) => void
  onTest: () => void
}) {
  const toplam = satirlar.reduce((a, s) => a + s.siralar.length, 0)
  const Ikon = tur === 'yanlis' ? RotateCcw : Star
  return (
    <main className="sayfa-girisi mx-auto max-w-md px-4 pb-28 tablet:max-w-[40rem] tablet:px-0 tablet:pb-6" style={dersStili(ders)}>
      <UstBaslik baslik={tur === 'yanlis' ? 'Yanlışlarım' : 'Yıldızlılar'} alt={alt} />
      {toplam === 0 ? (
        <div className="mt-10 flex flex-col items-center gap-2 px-6 text-center">
          <span className={cn('grid size-14 place-items-center rounded-2xl', tur === 'yanlis' ? 'bg-danger-soft text-danger' : 'bg-warning-soft text-warning')}>
            <Ikon size={26} className={cn(tur === 'yildiz' && 'fill-current')} aria-hidden />
          </span>
          <b className="text-[17px] font-black">{tur === 'yanlis' ? 'Yanlışın yok' : 'Yıldızlı soru yok'}</b>
          <p className="text-[14px] font-bold text-muted-foreground">
            {tur === 'yanlis'
              ? 'Yanlış yaptığın sorular burada toplanır; doğru çözünce listeden çıkar.'
              : 'Çözerken üstteki yıldıza dokunduğun sorular burada toplanır.'}
          </p>
        </div>
      ) : (
        <ul className="golge-kart overflow-hidden rounded-[18px] border border-secili-kenar bg-card">
          {satirlar.map((s) => (
            <li key={s.konu.id} className="[&+&]:border-t [&+&]:border-border">
              <button
                type="button"
                onClick={() => onSatir(s)}
                className="flex min-h-[60px] w-full items-center gap-3 px-3.5 py-2.5 text-left active:bg-muted"
              >
                <span
                  className={cn(
                    'grid size-9 shrink-0 place-items-center rounded-xl',
                    tur === 'yanlis' ? 'bg-danger-soft text-danger' : 'bg-warning-soft text-warning',
                  )}
                >
                  <Ikon size={17} className={cn(tur === 'yildiz' && 'fill-current')} aria-hidden />
                </span>
                <b className="min-w-0 flex-1 text-[15px] leading-tight font-extrabold">{s.konu.ad}</b>
                <span className="rakam shrink-0 text-[13px] font-extrabold text-muted-foreground">{s.siralar.length} soru</span>
                <ChevronRight size={18} className="shrink-0 text-muted-foreground" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
      {toplam > 0 && (
        // Alt menünün üstünde yapışık durur (Yanlış Bankası'ndaki düğmeyle aynı yer).
        <div className="sticky bottom-[calc(5.25rem+var(--guvenli-alt))] mt-3 tablet:bottom-[calc(1rem+var(--guvenli-alt))]">
          <div className="bg-[linear-gradient(to_top,var(--background)_70%,transparent)] pt-4 pb-1">
            <button
              type="button"
              onClick={onTest}
              className="flex min-h-[54px] w-full items-center justify-center gap-2 rounded-[18px] bg-primary-parlak text-[16px] font-black text-white active:scale-[0.98]"
            >
              <Play size={18} className="fill-current" aria-hidden />
              Test yap · <span className="rakam">{toplam}</span> soru
            </button>
          </div>
        </div>
      )}
    </main>
  )
}
