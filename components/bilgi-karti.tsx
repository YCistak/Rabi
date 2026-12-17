'use client'

import { useLayoutEffect, useRef, useState } from 'react'
import { BILGILER, type BilgiDersi } from '@/lib/bilgi-kartlari'
import { gununPozu } from '@/lib/maskot'
import { cn } from '@/lib/utils'

/** Sınıflar Tailwind'in taramasına takılsın diye tam yazılı. */
const RENK: Record<BilgiDersi, string> = {
  turkce: 'bg-konu-turkce-dolgu',
  tarih: 'bg-konu-tarih-dolgu',
  cografya: 'bg-konu-cografya-dolgu',
  biyoloji: 'bg-konu-biyoloji-dolgu',
  kimya: 'bg-konu-kimya-dolgu',
}

const SIRALAR = BILGILER.map((_, i) => i)

/**
 * Ana sayfanın altındaki bilgi kartı: basınca cevap dönüyor, bir daha basınca
 * sıradaki bilgi geliyor. Boyu alt menüye kalan yer (`bilgi-karti-yeri`,
 * globals.css): darken tek satır, genişken iki üç satır.
 */
export function BilgiKarti({ tarih }: { tarih: string }) {
  // Her gün başka kartla açılıyor; gün içinde sırayla dönüyor.
  const [sira, setSira] = useState(() => gununPozu(tarih, SIRALAR))
  const [acik, setAcik] = useState(false)
  const bilgi = BILGILER[sira]!
  const yuz = useRef<HTMLSpanElement>(null)
  const basildi = useRef(false)

  const bas = () => {
    if (acik) setSira((s) => (s + 1) % BILGILER.length)
    setAcik(!acik)
    basildi.current = true
  }

  /*
    Dönüş CSS animasyonu değil: boyu kapsayıcıdan (`cqh`) gelen öğede tarayıcı
    onu kendiliğinden baştan başlatıyor, kart yamuk kalıyordu.
  */
  useLayoutEffect(() => {
    if (!basildi.current) return
    basildi.current = false
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    yuz.current?.animate(
      [{ transform: 'rotateX(-80deg)', opacity: 0.4 }, { transform: 'none', opacity: 1 }],
      { duration: 260, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
    )
  }, [sira, acik])

  return (
    <div className="bilgi-karti-yeri tablet:hidden">
      <button type="button" onClick={bas} className="bilgi-karti-dugme transition active:scale-[0.98]">
        <span ref={yuz} className={cn('bilgi-karti text-left text-white', RENK[bilgi.ders])}>
          <span className="emoji bilgi-karti-ikon shrink-0 leading-none" aria-hidden>{bilgi.ikon}</span>
          <span className="min-w-0 flex-1" aria-live="polite">
            <span className="bilgi-karti-ders text-[12px] leading-tight font-bold max-[389px]:text-[11px]">
              {acik ? bilgi.soru : bilgi.dersAdi}
            </span>
            <span className="bilgi-karti-yazi block font-display leading-[1.15] font-extrabold">
              {acik ? bilgi.cevap : bilgi.soru}
            </span>
            {acik && <span className="bilgi-karti-ek text-[12.5px] leading-tight font-bold">{bilgi.ek}</span>}
          </span>
          <span className="bilgi-karti-eylem shrink-0 bg-white/20 font-extrabold">{acik ? 'Sıradaki' : 'Çevir'}</span>
        </span>
      </button>
    </div>
  )
}
