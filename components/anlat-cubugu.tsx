'use client'

import { useEffect, useState } from 'react'
import { Mic } from 'lucide-react'
import { ANLAT_POZLARI, anlatSirasiniIlerlet } from '@/lib/anlat-pozu'
import { Rabi } from '@/components/maskot/rabi'

/** Çubuktaki ses dalgası; boylar piksel, süs. */
const DALGA = [7, 13, 20, 11, 24, 16, 9, 18, 12, 6]

/**
 * "Bugünkü soru hedefin" kartının altındaki "Rabi'ye anlat" çubuğu: çözdüğünü
 * söyleyince hemen üstündeki halka doluyor, o yüzden ayrı kart değil (kullanıcı
 * istedi). Çubuğa dokunmak sohbeti açar, mikrofon doğrudan dinleyerek açar.
 *
 * Tavşan çubuğun arkasından bakıyor: kutu yarı boyunda kesiyor, yalnız baş ve
 * omuz görünüyor. Üstteki satırların sağına taşıyor, yazılar ona yer bırakıyor.
 * Ana sayfa her açıldığında ve uygulamaya geri dönüldüğünde başka bir poz ve
 * örnek cümle geliyor.
 */
export function AnlatCubugu({ onYaz, onKonus }: { onYaz: () => void; onKonus: () => void }) {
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
    <div className="relative mt-2.5 tablet:mt-4">
      <button
        type="button"
        onClick={onYaz}
        aria-label="Rabi'ye anlat: bugün çözdüğün soruları yaz"
        className="block w-full text-left transition active:opacity-80"
      >
        <span
          aria-hidden
          className="absolute right-0 bottom-full flex h-[61px] w-[92px] justify-center overflow-hidden"
        >
          {/* Sıra okunana dek boş: yoksa her açılışta önce ilk tavşan görünüp değişiyordu. */}
          {sira !== null && (
            <Rabi
              key={poz}
              durum="mutlu"
              poz={poz}
              boyut={100}
              className="ana-maskot-gecis -mx-1 -mt-1 shrink-0"
            />
          )}
        </span>
        <span className="flex h-[52px] items-center gap-2 rounded-2xl bg-muted pr-[54px] pl-3.5">
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[13.5px] leading-tight font-extrabold">
              Rabi’ye söyle ya da yaz
            </span>
            <span className="mt-0.5 block min-h-[15px] truncate text-[11.5px] leading-tight font-semibold text-muted-foreground">
              {sira !== null && `“${ornek}”`}
            </span>
          </span>
          <span aria-hidden className="flex shrink-0 items-center gap-[2.5px] max-[359px]:hidden tablet:hidden yatay:flex">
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
        className="absolute right-2 bottom-2 grid size-9 place-items-center rounded-xl bg-primary-dolu text-white transition after:absolute after:-inset-1.5 active:brightness-95"
      >
        <Mic size={20} strokeWidth={2.4} aria-hidden />
      </button>
    </div>
  )
}
