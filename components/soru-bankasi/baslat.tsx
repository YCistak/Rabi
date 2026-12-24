'use client'

import { Check, Play, RotateCcw, Timer } from 'lucide-react'
import { useState } from 'react'
import { KatalogSimgesi } from '@/components/katalog-simgesi'
import { Anahtar } from '@/components/ui'
import { dersBul } from '@/lib/konu'
import { dersAdi, programDersi, type BankaDersi } from '@/lib/soru-bankasi/ders'
import { cn } from '@/lib/utils'
import { AltSayfa } from './alt-sayfa'
import { Kaydirici } from './kaydirici'
import { BilgiKutusu, dersStili, type Zorluk } from './ortak'

export type BaslatVerisi = {
  ders: BankaDersi
  sinif?: number
  baslik: string
  /** Kapaktaki ikinci satır ("Test 4", "Tüm konular"). */
  kapakAlt: string
  /** Konu testi: soru sayısı ve zorluk kutuları. */
  bilgi?: { adet: number; zorluk: Zorluk }
  /** Karışık test: kaç soru çipleri. */
  sayiSecenekleri?: number[]
  /** Liste testi: 1..enCok kaydırıcı. */
  kaydiriciEnCok?: number
  varsayilanAdet?: number
  /** Bu test daha önce bitirildi. */
  bitti?: boolean
  /** Yarım: yalnız "Kaldığın yerden devam et" ve "Baştan başla". */
  yarim?: boolean
  not?: string
}

const ZORLUK_YAZI: Record<Zorluk, string> = { Kolay: 'text-success', Orta: 'text-warning', Zor: 'text-danger' }

/**
 * Test başlatma sayfası: kapak, Soru/Zorluk kutuları (ya da kaç soru),
 * "Süreyi göster" ve Başla. Mod seçimi yok: her test anında doğru/yanlış ve
 * çözüm gösterir (Alıştırma/Deneme kaldırıldı, kullanıcı kararı 2026-12).
 * Hedef süre burada seçilmez; sonuçta derse göre sabit bir çizgi olur.
 */
export function BaslatPenceresi({
  veri,
  sureGoster: ilkSureGoster,
  onBasla,
  onDevam,
  onKapat,
}: {
  veri: BaslatVerisi
  sureGoster: boolean
  onBasla: (adet: number, sureGoster: boolean) => void
  onDevam?: (sureGoster: boolean) => void
  onKapat: () => void
}) {
  const [sureGoster, setSureGoster] = useState(ilkSureGoster)
  const [adet, setAdet] = useState(veri.varsayilanAdet ?? veri.bilgi?.adet ?? 10)
  const program = programDersi(veri.ders)

  return (
    <AltSayfa etiket={`${veri.baslik}, ${veri.kapakAlt}`} onKapat={onKapat}>
      {(kapat) => (
        <div style={dersStili(veri.ders)}>
          <div className="mt-1 rounded-[22px] border-[1.5px] border-[color:var(--d-kenar)] bg-[color:var(--d)] px-4 pt-4 pb-[18px]">
            <span className="inline-flex items-center gap-[7px] text-[12.5px] font-black text-[color:var(--d-koyu)]">
              <i className="grid size-[26px] place-items-center rounded-[9px] bg-card/70 not-italic">
                <KatalogSimgesi anahtar={dersBul(program).ikon} boyut={15} />
              </i>
              {dersAdi(veri.ders)}
              {veri.sinif ? ` · ${veri.sinif}. sınıf` : ''}
            </span>
            <h2 className="mt-3 font-display text-[23px] leading-[1.18] font-black tracking-tight">{veri.baslik}</h2>
            <p className="mt-1 text-[16px] font-black text-[color:var(--d-koyu)]">{veri.kapakAlt}</p>
          </div>

          {veri.kaydiriciEnCok !== undefined ? (
            veri.kaydiriciEnCok > 1 ? (
              <Kaydirici deger={adet} enCok={veri.kaydiriciEnCok} onDeger={setAdet} />
            ) : null
          ) : veri.sayiSecenekleri ? (
            <>
              <p className="mx-1 mt-3.5 mb-2 text-[10.5px] font-black tracking-[0.14em] text-muted-foreground">KAÇ SORU?</p>
              <div role="group" aria-label="Soru sayısı" className="grid auto-cols-fr grid-flow-col gap-1 rounded-[18px] bg-muted p-1">
                {veri.sayiSecenekleri.map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setAdet(n)}
                    aria-pressed={adet === n}
                    className={cn(
                      'flex min-h-[58px] flex-col items-center justify-center rounded-[14px] transition',
                      adet === n ? 'bg-primary-parlak text-white' : 'active:bg-card/60',
                    )}
                  >
                    <b className="rakam text-[20px] leading-tight font-black">{n}</b>
                    <small className={cn('text-[11px] font-extrabold', adet === n ? 'text-white/90' : 'text-muted-foreground')}>soru</small>
                  </button>
                ))}
              </div>
            </>
          ) : veri.bilgi ? (
            <div className="mt-2.5 grid grid-cols-2 gap-2">
              <BilgiKutusu baslik="Soru" className="bg-background">
                {veri.bilgi.adet}
              </BilgiKutusu>
              <BilgiKutusu baslik="Zorluk" className={cn('bg-background', ZORLUK_YAZI[veri.bilgi.zorluk])}>
                {veri.bilgi.zorluk}
              </BilgiKutusu>
            </div>
          ) : null}

          {veri.bitti && (
            <div className="mt-2.5 flex items-center gap-2.5 rounded-2xl bg-success-soft px-3 py-2.5 text-[13.5px] font-extrabold text-success">
              <span className="grid size-6 shrink-0 place-items-center rounded-lg bg-success-dolu text-white">
                <Check size={16} strokeWidth={3} aria-hidden />
              </span>
              Bu testi daha önce çözdün
            </div>
          )}

          <button
            type="button"
            role="switch"
            aria-checked={sureGoster}
            onClick={() => setSureGoster((s) => !s)}
            className="mt-3 mb-3.5 flex min-h-[58px] w-full items-center justify-between gap-2.5 rounded-[18px] px-3.5 text-[15px] font-extrabold shadow-[inset_0_0_0_1.5px_var(--border)]"
          >
            <span className="flex items-center gap-2.5">
              <Timer size={20} aria-hidden /> Süreyi göster
            </span>
            <Anahtar acik={sureGoster} />
          </button>

          {veri.yarim && onDevam ? (
            <>
              <button
                type="button"
                onClick={() => kapat(() => onDevam(sureGoster))}
                className="flex min-h-14 w-full items-center justify-center gap-2 rounded-[18px] bg-primary-parlak text-[16.5px] font-black text-white active:scale-[0.98]"
              >
                <Play size={19} className="fill-current" aria-hidden /> Kaldığın yerden devam et
              </button>
              <button
                type="button"
                onClick={() => kapat(() => onBasla(adet, sureGoster))}
                className="mt-2 flex min-h-[52px] w-full items-center justify-center gap-2 rounded-[18px] bg-muted text-[15.5px] font-black active:scale-[0.98]"
              >
                <RotateCcw size={18} aria-hidden /> Baştan başla
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => kapat(() => onBasla(adet, sureGoster))}
              className="flex min-h-14 w-full items-center justify-center gap-2 rounded-[18px] bg-primary-parlak text-[16.5px] font-black text-white active:scale-[0.98]"
            >
              <Play size={19} className="fill-current" aria-hidden /> Başla
            </button>
          )}
          {veri.not && <p className="mt-2.5 text-center text-[12.5px] font-bold text-muted-foreground">{veri.not}</p>}
        </div>
      )}
    </AltSayfa>
  )
}
