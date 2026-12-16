'use client'

import { useEffect, useState } from 'react'
import { Mic } from 'lucide-react'
import { ANLAT_POZLARI, anlatSirasiniIlerlet } from '@/lib/anlat-pozu'
import { Rabi } from '@/components/maskot/rabi'

/** Çubuktaki ses dalgası; boylar piksel, süs. */
const DALGA = [7, 13, 20, 11, 24, 16, 9, 18, 12, 6]

/**
 * Ana sayfadaki "Rabi'ye anlat" kapısı. Yazı çubuğuna dokunmak sohbeti açar,
 * mikrofon doğrudan dinleyerek açar; kaydı sohbetin kendisi yapar.
 *
 * Tavşan çubuğun arkasından bakıyor: kutu yarı boyunda kesiyor, yalnız baş ve
 * omuz görünüyor (kullanıcı istedi). Ana sayfa her açıldığında ve uygulamaya geri
 * dönüldüğünde başka bir poz ve örnek cümle geliyor.
 */
export function AnlatKarti({ onYaz, onKonus }: { onYaz: () => void; onKonus: () => void }) {
  const [sira, setSira] = useState<number | null>(null)
  useEffect(() => {
    // Zamanlayıcı: geliştirme kipinde etki iki kez kuruluyor, sıra iki atlamasın.
    const ilk = window.setTimeout(() => setSira(anlatSirasiniIlerlet()), 0)
    const donus = () => {
      if (!document.hidden) setSira(anlatSirasiniIlerlet())
    }
    document.addEventListener('visibilitychange', donus)
    return () => {
      window.clearTimeout(ilk)
      document.removeEventListener('visibilitychange', donus)
    }
  }, [])
  const { poz, ornek } = ANLAT_POZLARI[sira ?? 0]

  return (
    <section className="golge-kart relative rounded-[24px] bg-card px-3 pt-3.5 pb-3 text-card-foreground tablet:col-span-full">
      <button
        type="button"
        onClick={onYaz}
        aria-label="Rabi'ye anlat: bugün ne çözdün?"
        className="block w-full text-left transition active:opacity-80"
      >
        <span className="block min-h-[51px] pr-[92px] pl-1">
          <span className="block font-display text-[18px] leading-tight font-extrabold tracking-tight">
            Bugün ne çözdün?
          </span>
          <span className="mt-0.5 block text-[12.5px] leading-snug font-semibold text-muted-foreground">
            Söyle ya da yaz, ben kaydedeyim.
          </span>
        </span>
        <span
          aria-hidden
          className="absolute top-1 right-1.5 flex h-[61px] w-[106px] justify-center overflow-hidden"
        >
          {/* Sıra okunana dek boş: yoksa her açılışta önce ilk tavşan görünüp değişiyordu. */}
          {sira !== null && (
            <Rabi key={poz} durum="mutlu" poz={poz} boyut={100} className="ana-maskot-gecis -mt-1" />
          )}
        </span>
        <span className="flex h-[46px] items-center gap-2 rounded-2xl bg-muted pr-[50px] pl-3.5">
          <span className="min-w-0 flex-1 truncate text-[13px] font-semibold text-muted-foreground">
            {sira !== null && `“${ornek}”`}
          </span>
          <span aria-hidden className="flex shrink-0 items-center gap-[2.5px]">
            {DALGA.map((boy, i) => (
              <span
                key={i}
                className="w-[3px] rounded-full bg-primary-parlak opacity-55"
                style={{ height: boy }}
              />
            ))}
          </span>
        </span>
      </button>
      {/* Yazı düğmesinin içinde değil yanında: düğme içinde düğme geçersiz. */}
      <button
        type="button"
        onClick={onKonus}
        aria-label="Rabi'ye sesle anlat"
        className="absolute right-[17px] bottom-[17px] grid size-9 place-items-center rounded-xl bg-primary-dolu text-white transition after:absolute after:-inset-1.5 active:brightness-95"
      >
        <Mic size={20} strokeWidth={2.4} aria-hidden />
      </button>
    </section>
  )
}
