'use client'

import { useMemo, useState, type ReactNode } from 'react'
import { Check, ChevronRight } from 'lucide-react'
import { Kart, Buton } from '@/components/ui'
import { panoDenemeSerileri, panoKaynagi } from '@/lib/calisma-panosu'
import type { Ekran } from '@/lib/gezinme'
import { netYaz, tarihYaz } from '@/lib/hesap'
import type { Kaynak } from '@/lib/kaynak-takibi/kaynak'
import type { Deneme, Sablon } from '@/lib/types'
import { cn } from '@/lib/utils'
import { gununSiraliGorevleri, type Gorev } from '@/lib/yapilacaklar'

const ODAK = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'

export function CalismaPanosu({
  tarih, gorevler, denemeler, sablonlar, kaynaklar, bekleyenYanlis,
  onGorevIsaretle, onKartAc, onAnalizAc, onDenemeEkle, etkilesimKapali,
}: {
  tarih: string
  gorevler: Gorev[]
  denemeler: Deneme[]
  sablonlar: Sablon[]
  kaynaklar: Kaynak[]
  bekleyenYanlis: number
  onGorevIsaretle: (id: string, tarih: string) => boolean
  onKartAc: (ekran: Ekran) => void
  onAnalizAc: (sablonId: string) => void
  onDenemeEkle: () => void
  etkilesimKapali: boolean
}) {
  const bugununGorevleri = gununSiraliGorevleri(gorevler, tarih)
  const biten = bugununGorevleri.filter((gorev) => gorev.bitti).length
  const [gorevHatasi, setGorevHatasi] = useState(false)
  const seri = useMemo(() => panoDenemeSerileri(denemeler, sablonlar), [denemeler, sablonlar])
  const kaynak = useMemo(() => panoKaynagi(kaynaklar, tarih), [kaynaklar, tarih])
  const [sablonId, setSablonId] = useState<string | null>(null)
  const [noktaId, setNoktaId] = useState<string | null>(null)
  const gosterilen = seri.find((s) => s.sablon.id === sablonId) ?? seri[0]
  const kayitlar = gosterilen?.kayitlar ?? []
  const son = kayitlar[kayitlar.length - 1]
  const secilen = kayitlar.find((kayit) => kayit.id === noktaId) ?? son
  // Sütunların net ölçeği İstatistik ekranıyla aynı; negatif netin boyu sıfır.
  const tavan = Math.max(0.01, ...kayitlar.map((kayit) => kayit.net))
  const planYanlisOneriyor = biten === bugununGorevleri.length && bekleyenYanlis > 0
  const yanlisMetni = `${bekleyenYanlis} soru tekrar bekliyor`

  return (
    <>
      <PanoBolumu baslik="Bugünün Planı" eylem="Yapılacaklar" onAc={() => onKartAc('notlar')} kapali={etkilesimKapali}>
        {bugununGorevleri.length ? (
          <>
            <p aria-live="polite" className="text-xs font-bold text-muted-foreground">
              {biten}/{bugununGorevleri.length} görev tamamlandı
            </p>
            <ul className="mt-1 divide-y divide-border">
              {bugununGorevleri.slice(0, 3).map((gorev) => (
                <li key={gorev.id}>
                  <button
                    type="button"
                    aria-pressed={gorev.bitti}
                    disabled={etkilesimKapali}
                    onClick={() => setGorevHatasi(!onGorevIsaretle(gorev.id, tarih))}
                    className={cn('flex min-h-11 w-full items-center gap-2.5 rounded-lg text-left transition active:bg-muted', ODAK)}
                  >
                    <span aria-hidden className={cn('grid size-5 shrink-0 place-items-center rounded-md border', gorev.bitti ? 'border-success bg-success-soft text-success' : 'border-input')}>
                      {gorev.bitti && <Check size={14} />}
                    </span>
                    <span className={cn('min-w-0 flex-1 break-words text-sm font-bold', gorev.bitti && 'text-muted-foreground line-through')}>{gorev.metin}</span>
                    {gorev.saat && <span className="rakam shrink-0 text-xs font-bold text-muted-foreground">{gorev.saat}</span>}
                  </button>
                </li>
              ))}
            </ul>
          </>
        ) : <p className="text-sm font-semibold text-muted-foreground">Bugün için görev yok.</p>}
        {gorevHatasi && <p role="alert" className="mt-2 text-xs font-bold text-danger">Görev değiştirilemedi.</p>}
        {biten === bugununGorevleri.length && (
          <button
            type="button"
            disabled={etkilesimKapali}
            onClick={() => onKartAc(planYanlisOneriyor ? 'yanlis-banka' : 'pomodoro')}
            className={cn('mt-2 flex min-h-11 w-full items-center justify-between gap-2 rounded-xl bg-primary-soft px-3 py-1.5 text-left text-primary transition active:brightness-95', ODAK)}
          >
            <span className="min-w-0">
              <span className="block text-xs font-bold">Rabi öneriyor</span>
              <span className="block text-sm font-extrabold">{planYanlisOneriyor ? yanlisMetni : 'Bir odak oturumu başlat'}</span>
            </span>
            <ChevronRight aria-hidden size={16} className="shrink-0" />
          </button>
        )}
      </PanoBolumu>

      <PanoBolumu baslik="Son Deneme" eylem={gosterilen ? 'Analizi aç' : undefined} onAc={gosterilen ? () => onAnalizAc(gosterilen.sablon.id) : undefined} kapali={etkilesimKapali}>
        {!gosterilen || !secilen || !son ? (
          <>
            <p className="text-sm font-semibold text-muted-foreground">Henüz deneme kaydın yok.</p>
            <Buton type="button" bicim="ikincil" className="mt-2" disabled={etkilesimKapali} onClick={onDenemeEkle}>Deneme ekle</Buton>
          </>
        ) : (
          <>
            {seri.length > 1 && <div role="group" aria-label="Deneme şablonu" className="mb-2 flex flex-wrap gap-1.5">
              {seri.map(({ sablon }) => (
                <button
                  key={sablon.id}
                  type="button"
                  disabled={etkilesimKapali}
                  aria-pressed={sablon.id === gosterilen.sablon.id}
                  onClick={() => { setSablonId(sablon.id); setNoktaId(null) }}
                  className={cn('min-h-11 rounded-xl px-2.5 text-xs font-extrabold transition active:brightness-95', ODAK,
                    sablon.id === gosterilen.sablon.id ? 'bg-primary-derin text-primary-foreground' : 'bg-muted text-muted-foreground')}
                >{sablon.ad}</button>
              ))}
            </div>}
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1" aria-live="polite">
              <span className="min-w-0 break-words text-xs font-bold text-muted-foreground basis-full">
                {secilen.ad || gosterilen.sablon.ad} · {tarihYaz(secilen.tarih)}
              </span>
              <span className="rakam text-[23px] leading-none font-extrabold">{netYaz(secilen.net)}</span>
              <span className="text-xs font-bold text-muted-foreground">net</span>
              {secilen.fark !== null && (
                <span title="Önceki aynı şablonlu denemeye göre" className={cn('rakam rounded-full px-2 py-1 text-xs font-extrabold', secilen.fark > 0 ? 'bg-success-soft text-success' : secilen.fark < 0 ? 'bg-danger-soft text-danger' : 'bg-muted text-muted-foreground')}>
                  {secilen.fark > 0 ? '+' : secilen.fark < 0 ? '−' : ''}{netYaz(Math.abs(secilen.fark))}
                  <span className="sr-only"> önceki denemeye göre net farkı</span>
                </span>
              )}
            </div>
            {kayitlar.length > 1 && <div role="group" aria-label="Son denemelerin netleri" className="mt-2 flex h-14 items-end gap-1.5">
              {kayitlar.map((kayit) => (
                <button
                  key={kayit.id}
                  type="button"
                  disabled={etkilesimKapali}
                  aria-label={`${kayit.ad || gosterilen.sablon.ad}, ${tarihYaz(kayit.tarih)}, ${netYaz(kayit.net)} net`}
                  aria-pressed={secilen.id === kayit.id}
                  onClick={() => setNoktaId(kayit.id)}
                  className={cn('flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-0.5 rounded-lg px-1 pb-0.5 active:bg-muted', ODAK)}
                >
                  <span aria-hidden className="rakam text-xs font-bold text-muted-foreground">{netYaz(kayit.net, 1)}</span>
                  <span aria-hidden className={cn('block w-full max-w-12 rounded-t-md rounded-b-sm', secilen.id === kayit.id ? 'bg-primary-parlak' : 'bg-primary-parlak/25')} style={{ height: Math.max(2, Math.round(Math.max(0, kayit.net) / tavan * 34)) }} />
                </button>
              ))}
            </div>}
          </>
        )}
      </PanoBolumu>

      {(kaynak || (bekleyenYanlis > 0 && !planYanlisOneriyor)) && (
        <section className="min-w-0 tablet:col-span-full">
          <h2 className="mb-2 px-1 font-display text-base font-extrabold tracking-tight">Öne Çıkanlar</h2>
          <Kart className="divide-y divide-border px-3.5 py-1">
            {bekleyenYanlis > 0 && !planYanlisOneriyor && (
              <PanoSatiri baslik="Yanlış Soru" aciklama={yanlisMetni} kapali={etkilesimKapali} onAc={() => onKartAc('yanlis-banka')} />
            )}
            {kaynak && (
              <PanoSatiri baslik={kaynak.kaynak.ad} aciklama={`Kaynak Takibi · ${kaynak.biten}/${kaynak.toplam} konu tamamlandı`} kapali={etkilesimKapali} onAc={() => onKartAc('kaynak-takibi')} />
            )}
          </Kart>
        </section>
      )}
    </>
  )
}

function PanoBolumu({ baslik, eylem, onAc, kapali, children }: { baslik: string; eylem?: string; onAc?: () => void; kapali: boolean; children: ReactNode }) {
  return (
    <section className="min-w-0 tablet:flex tablet:flex-col">
      <div className="mb-2 flex min-h-7 items-center justify-between gap-2 px-1">
        <h2 className="font-display text-base font-extrabold tracking-tight">{baslik}</h2>
        {eylem && <button type="button" disabled={kapali} onClick={onAc} className={cn('min-h-9 shrink-0 rounded-lg px-1.5 text-[13px] font-extrabold text-primary active:opacity-70', ODAK)}>{eylem}</button>}
      </div>
      <Kart className="px-3.5 py-3.5 tablet:flex-1 tablet:py-4">{children}</Kart>
    </section>
  )
}

function PanoSatiri({ baslik, aciklama, kapali, onAc }: { baslik: string; aciklama: string; kapali: boolean; onAc: () => void }) {
  return (
    <button type="button" disabled={kapali} onClick={onAc} className={cn('flex min-h-11 w-full items-center justify-between gap-2 rounded-lg py-2 text-left active:bg-muted', ODAK)}>
      <span className="min-w-0">
        <span className="block break-words text-sm font-extrabold">{baslik}</span>
        <span className="block text-xs font-semibold text-muted-foreground">{aciklama}</span>
      </span>
      <ChevronRight aria-hidden size={16} className="shrink-0 text-muted-foreground" />
    </button>
  )
}
