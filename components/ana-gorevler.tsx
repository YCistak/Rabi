'use client'

import { useEffect, useRef, useState } from 'react'
import { Check, ChevronRight, Plus } from 'lucide-react'
import { Kart } from '@/components/ui'
import { Rabi } from '@/components/maskot/rabi'
import { cn } from '@/lib/utils'
import { gorevRengi, gununSiraliGorevleri, oneCikanGorevler, type Gorev } from '@/lib/yapilacaklar'

/** İşaretlenen görevin tikli hâliyle yerinde kaldığı süre, ms. */
const TIK_SURESI = 900
/** Kartta görünen görev; fazlası Yapılacaklar'da. Üçüncüsü sayfayı uzatıyordu. */
const GORUNEN = 2

/**
 * Ana sayfadaki "Bugünkü görevlerin" kartı: bir yanda hızlı ekleme, öbür yanda
 * bugünün görevleri. Üstündeki soru hedefi kartının dilinde (kullanıcı istedi):
 * orada tavşan sağda çubuğun, burada solda düğmenin arkasından bakıyor.
 */
export function AnaGorevler({
  gorevler,
  tarih,
  onIsaretle,
  onEkle,
  onTumu,
}: {
  gorevler: Gorev[]
  tarih: string
  /** Tanıtım turunda yok; daireler o zaman basılmıyor. */
  onIsaretle?: (id: string) => void
  onEkle: () => void
  /** Yapılacaklar'ı açar. */
  onTumu: () => void
}) {
  /*
    İşaretlenen görev kısa süre yerinde tikli duruyor, sonra bitenlerin arasına
    iniyor. Hemen inseydi basıldığı belli olmaz, ikinci dokunuş yerine gelen
    görevi bitirirdi. Kayıt beklemiyor: yalnız sıra bekliyor.
  */
  const [tutulan, setTutulan] = useState<string | null>(null)
  const sayac = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(sayac.current), [])

  const bugunku = gununSiraliGorevleri(gorevler, tarih)
  const biten = bugunku.filter((g) => g.bitti).length
  const gosterilen = oneCikanGorevler(bugunku, GORUNEN, tutulan)

  const isaretle = (id: string) => {
    onIsaretle?.(id)
    window.clearTimeout(sayac.current)
    setTutulan(id)
    sayac.current = window.setTimeout(() => setTutulan(null), TIK_SURESI)
  }

  return (
    <Kart className="flex items-stretch gap-3.5 p-3 tablet:col-span-full tablet:gap-5 tablet:p-4">
      <button
        type="button"
        onClick={onEkle}
        className="relative flex w-[102px] shrink-0 flex-col justify-end overflow-hidden rounded-2xl bg-primary-soft p-1.5 transition active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring max-[359px]:w-[86px] tablet:w-[150px]"
      >
        {/* Süs: tavşanın arkasındaki yumuşak daire. */}
        <span
          aria-hidden
          className="absolute top-2 left-1/2 size-[74px] -translate-x-1/2 rounded-full bg-card opacity-60"
        />
        {/* Düğmenin ortasında kesiliyor: ayaklar altından görünmesin. */}
        <span
          aria-hidden
          className="absolute inset-x-0 top-1 bottom-5 flex justify-center overflow-hidden"
        >
          <Rabi durum="mutlu" poz="defterli" boyut={96} className="shrink-0" />
        </span>
        <span className="relative flex h-8 items-center justify-center gap-0.5 rounded-xl bg-primary-dolu text-[11.5px] max-[359px]:text-[10px] tablet:gap-1 tablet:text-[13px] font-extrabold text-white">
          <Plus size={13} strokeWidth={3.2} aria-hidden />
          Görev ekle
        </span>
      </button>

      <div className="flex min-h-[104px] min-w-0 flex-1 flex-col">
        <button
          type="button"
          onClick={onTumu}
          aria-label={
            bugunku.length > 0
              ? `Bugünkü görevlerin: ${bugunku.length} görevden ${biten} tanesi bitti. Yapılacaklar'ı aç`
              : "Bugünkü görevlerin. Yapılacaklar'ı aç"
          }
          className="block w-full pt-0.5 text-left transition active:opacity-70"
        >
          <span className="flex items-center gap-1">
            <span className="min-w-0 flex-1 truncate font-display text-base leading-tight font-extrabold tracking-tight max-[359px]:text-[14px] tablet:text-[17px]">
              Bugünkü görevlerin
            </span>
            {bugunku.length > 0 && (
              <span className="rakam shrink-0 text-[13px] font-extrabold max-[359px]:hidden">
                {biten}
                <span className="text-muted-foreground">/{bugunku.length}</span>
              </span>
            )}
            <ChevronRight size={18} strokeWidth={2.8} aria-hidden className="-mr-1 shrink-0 text-primary" />
          </span>
          {bugunku.length > 0 && (
            <span aria-hidden className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-muted">
              <span
                className="block h-full rounded-full bg-success-dolu transition-[width] duration-500"
                style={{ width: `${(biten / bugunku.length) * 100}%` }}
              />
            </span>
          )}
        </button>

        {bugunku.length === 0 ? (
          <p className="flex flex-1 items-center text-[12.5px] leading-snug font-semibold text-muted-foreground text-pretty">
            Bugün ne yapacaksın? İlk görevini yaz, bitirince buradan işaretle.
          </p>
        ) : (
          <ul className="mt-1 flex flex-1 flex-col justify-center">
            {gosterilen.map((g) => (
              <li key={g.id}>
                <button
                  type="button"
                  onClick={() => isaretle(g.id)}
                  disabled={!onIsaretle}
                  aria-pressed={g.bitti}
                  aria-label={`${g.metin}: ${g.bitti ? 'bitmedi' : 'bitti'} olarak işaretle`}
                  className="flex h-9 w-full items-center gap-2 text-left transition active:opacity-70"
                >
                  {/* Boş dairenin kenarı görevin kendi rengi, Yapılacaklar'daki gibi. */}
                  <span
                    aria-hidden
                    className={cn(
                      'grid size-[22px] shrink-0 place-items-center rounded-full border-2 transition',
                      g.bitti ? 'border-success bg-success-dolu text-white' : 'text-transparent',
                    )}
                    style={g.bitti ? undefined : { borderColor: gorevRengi(g.renk) }}
                  >
                    <Check size={12} strokeWidth={3.4} />
                  </span>
                  <span
                    className={cn(
                      'min-w-0 flex-1 truncate text-[13.5px] font-bold',
                      g.bitti && 'text-muted-foreground line-through',
                    )}
                  >
                    {g.metin}
                  </span>
                  {g.saat !== null && (
                    <span className="rakam shrink-0 text-[12px] font-bold text-muted-foreground">
                      {g.saat}
                    </span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Kart>
  )
}
