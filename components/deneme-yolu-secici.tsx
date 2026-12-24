'use client'

/**
 * "Deneme ekle" üç yol: Rabi'ye anlat (sesli giriş), Okut (kâğıt fotoğrafı),
 * Elle gir (form). Sayfam → Denemelerim ve Araçlar → Denemeler aynı pencereyi
 * açar (kullanıcı istedi, 2026-12-18: Denemeler'deki ayrı "Rabi'ye anlat"
 * düğmesi kalktı, yerine bu seçim geldi). Sesli giriş sayfası da burada açılır;
 * çağıran yalnız formu açmayı bilir.
 */

import { useState } from 'react'
import { ChevronRight, MessageCircle, PenLine, ScanLine, type LucideIcon } from 'lucide-react'
import { AltPencere } from '@/components/ekranlar/arkadaslar'
import { SesliGirisSayfasi, type DenemeBaslangici } from '@/components/sesli-giris'
import type { Ayarlar, Sablon } from '@/lib/types'

type Yol = 'anlat' | 'okut' | 'elle'

export function DenemeYoluSecici({
  sablonlar,
  ayarlar,
  onDenemeEkle,
  onDenemeAc,
  onKapat,
}: {
  sablonlar: Sablon[]
  ayarlar: Ayarlar
  /** "Elle gir" ya da `okutAc` ile "Okut": deneme formunu açar. */
  onDenemeEkle: (okutAc?: boolean) => void
  /** "Rabi'ye anlat"tan çıkan taslakla formu açar. */
  onDenemeAc: (baslangic: DenemeBaslangici) => void
  onKapat: () => void
}) {
  const [anlat, setAnlat] = useState(false)

  if (anlat) {
    return (
      <SesliGirisSayfasi
        kip="deneme"
        sablonlar={sablonlar}
        ayarlar={ayarlar}
        onKapat={onKapat}
        onDenemeAc={(baslangic) => {
          onKapat()
          onDenemeAc(baslangic)
        }}
      />
    )
  }

  const yollar: { yol: Yol; ad: string; alt: string; Simge: LucideIcon }[] = [
    { yol: 'anlat', ad: "Rabi'ye anlat", alt: 'Netlerini konuşarak söyle', Simge: MessageCircle },
    { yol: 'okut', ad: 'Okut', alt: 'Sonuç kâğıdının fotoğrafını çek', Simge: ScanLine },
    { yol: 'elle', ad: 'Elle gir', alt: 'Doğru ve yanlışları yaz', Simge: PenLine },
  ]
  return (
    <AltPencere etiket="Deneme ekle" onKapat={onKapat}>
      <h2 className="px-2 pb-3 text-[19px] font-extrabold">Deneme ekle</h2>
      <ul className="space-y-1">
        {yollar.map(({ yol, ad, alt, Simge }) => (
          <li key={yol}>
            <button
              type="button"
              onClick={() => {
                if (yol === 'anlat') {
                  setAnlat(true)
                  return
                }
                onKapat()
                onDenemeEkle(yol === 'okut')
              }}
              className="flex min-h-[64px] w-full items-center gap-3.5 rounded-2xl px-3 text-left transition active:bg-muted"
            >
              <span className="grid size-11 shrink-0 place-items-center rounded-full bg-primary-soft text-primary">
                <Simge size={21} aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[16px] font-extrabold">{ad}</span>
                <span className="block text-[13px] font-semibold text-muted-foreground">{alt}</span>
              </span>
              <ChevronRight size={18} className="shrink-0 text-muted-foreground" aria-hidden />
            </button>
          </li>
        ))}
      </ul>
    </AltPencere>
  )
}
