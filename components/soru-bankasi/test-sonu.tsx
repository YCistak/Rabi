'use client'

import { ArrowRight, RotateCcw, X } from 'lucide-react'
import { Rabi } from '@/components/maskot/rabi'
import { sureMetni, sureSayiBirim } from '@/lib/soru-bankasi/bicim'
import type { BankaDersi } from '@/lib/soru-bankasi/ders'
import { hedefSure, sureGrafigi } from '@/lib/soru-bankasi/hedef-sure'
import type { TestDegerlendirmesi } from '@/lib/soru-bankasi/oturum'
import { cn } from '@/lib/utils'
import { BilgiKutusu, dersStili, SureDegeri } from './ortak'

const DURUM_ADI = { d: 'doğru', y: 'yanlış', '-': 'boş' } as const

/**
 * Test sonucu: Rabi ve tek cümle, başlıklı kutular (Doğru, Yanlış, Boş, Net,
 * Toplam süre, Soru başı), soru soru süre grafiği (derse göre sabit hedef
 * çizgisi; aşan sütun uyarı renginde) ve hemen altında "Yanlışlarını tekrar
 * çöz". Sütuna basmak o sorunun çözümünü açar. Izgara, açıklama satırları ve
 * "Gözden geçir" yok (kullanıcı onayladı, taslak 2026-12).
 */
export function TestSonu({
  baslik,
  alt,
  ders,
  degerlendirme,
  sureler,
  sonrakiVar,
  onKapat,
  onIncele,
  onYanlislariTekrar,
  onAnaSayfa,
  onSonraki,
}: {
  baslik: string
  alt: string
  ders: BankaDersi
  degerlendirme: TestDegerlendirmesi
  /** Soru başına saniye. */
  sureler: number[]
  sonrakiVar: boolean
  onKapat: () => void
  onIncele: (sira: number) => void
  onYanlislariTekrar: () => void
  onAnaSayfa: () => void
  onSonraki: () => void
}) {
  const { dogru, yanlis, bos, net, sonuclar } = degerlendirme
  const n = sonuclar.length
  const toplam = sureler.reduce((a, b) => a + b, 0)
  const hedef = hedefSure(ders)
  const grafik = sureGrafigi(sureler, hedef)
  const iyi = n > 0 && dogru / n >= 0.75
  const cumle = iyi ? 'Çok iyi gidiyorsun!' : dogru >= n / 2 ? 'Güzel iş!' : 'Her yanlış bir ders'
  const tekrarSayisi = yanlis + bos
  const toplamParca = sureSayiBirim(toplam)
  const ortalamaParca = sureSayiBirim(n > 0 ? toplam / n : 0)

  return (
    <div className="tam-ekran-katman fixed inset-0 z-50 bg-background" style={dersStili(ders)}>
      <main className="mx-auto flex h-full max-w-md flex-col pt-[var(--guvenli-ust)] tablet:max-w-none">
        <div className="flex min-h-[54px] shrink-0 items-center gap-1 px-2">
          <button
            type="button"
            onClick={onKapat}
            aria-label="Kapat"
            className="grid size-11 shrink-0 place-items-center rounded-[14px] active:scale-[0.94] active:bg-muted"
          >
            <X size={22} />
          </button>
          <div className="min-w-0 flex-1 leading-tight">
            <b className="block truncate text-[16.5px] font-black">{baslik} · sonuç</b>
            <span className="block truncate text-[12.5px] font-bold text-muted-foreground">{alt}</span>
          </div>
        </div>

        {/* Tablette içerik 52rem'de ortalı; dolgu kaydırma alanında ki çubuk kenarda kalsın. */}
        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4 tablet:px-[max(1rem,calc(50%-26rem))]">
          <section className="flex flex-col items-center px-5 pt-0.5 text-center">
            <Rabi poz={iyi ? 'sevinen' : dogru >= n / 2 ? 'basparmak' : 'dusunen'} boyut={112} etiket={iyi ? 'seviniyor' : 'düşünüyor'} />
            <h1 className="mt-0.5 font-display text-[24px] font-black">{cumle}</h1>
          </section>

          {/* Tablette altı kutu tek satır. */}
          <div className="tablet:mt-3.5 tablet:grid tablet:grid-cols-2 tablet:gap-2">
          <div className="rakam mt-3.5 grid grid-cols-3 gap-2 tablet:mt-0">
            <BilgiKutusu baslik="Doğru" className="bg-success-soft text-success">{dogru}</BilgiKutusu>
            <BilgiKutusu baslik="Yanlış" className="bg-danger-soft text-danger">{yanlis}</BilgiKutusu>
            <BilgiKutusu baslik="Boş" className="bg-muted text-muted-foreground">{bos}</BilgiKutusu>
          </div>
          <div className="rakam mt-2 grid grid-cols-3 gap-2 tablet:mt-0">
            <BilgiKutusu baslik="Net" className="golge-kart border border-secili-kenar bg-card">
              {net.toLocaleString('tr-TR', { maximumFractionDigits: 2 })}
            </BilgiKutusu>
            <BilgiKutusu baslik="Toplam süre" className="golge-kart border border-secili-kenar bg-card">
              <SureDegeri {...toplamParca} />
            </BilgiKutusu>
            <BilgiKutusu baslik="Soru başı" className="golge-kart border border-secili-kenar bg-card">
              <SureDegeri {...ortalamaParca} />
            </BilgiKutusu>
          </div>
          </div>

          <section className="golge-kart mt-2.5 rounded-[18px] border border-secili-kenar bg-card px-3.5 pt-3.5 pb-3">
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <h3 className="text-[15.5px] font-black">Soru soru süre</h3>
              <span className="rakam flex items-center gap-1.5 text-[12px] font-extrabold text-muted-foreground">
                <i aria-hidden className="inline-block w-4 border-t-2 border-dashed border-warning" />
                hedef {sureMetni(hedef)}
              </span>
            </div>
            <div className="relative flex h-[164px] items-end gap-[5px] tablet:h-[220px] tablet:gap-2">
              <div
                aria-hidden
                className="pointer-events-none absolute -inset-x-1 z-[2] border-t-2 border-dashed border-warning opacity-85"
                style={{ bottom: `calc(${grafik.hedefOrani.toFixed(4)} * (100% - 30px))` }}
              />
              {grafik.sutunlar.map((s) => {
                const parca = sureSayiBirim(s.sure)
                return (
                  <button
                    key={s.sira}
                    type="button"
                    onClick={() => onIncele(s.sira)}
                    aria-label={`${s.sira + 1}. soru, ${DURUM_ADI[sonuclar[s.sira]]}, ${sureMetni(s.sure)}`}
                    className="relative z-[1] flex h-full min-w-0 flex-1 flex-col items-center justify-end pt-[30px] active:brightness-95"
                  >
                    <em
                      className={cn(
                        'rakam relative z-[3] mb-[3px] flex flex-col items-center rounded bg-card px-0.5 py-px text-[10.5px] leading-none font-black not-italic',
                        s.asti ? 'text-warning' : 'text-foreground',
                      )}
                    >
                      <span className="leading-[1.1] tracking-tight whitespace-nowrap">{parca.sayi}</span>
                      <small className="text-[8.5px] font-extrabold text-muted-foreground">{parca.birim}</small>
                    </em>
                    <i
                      className={cn('block min-h-[5px] w-full rounded-t-md rounded-b-[3px]', s.asti ? 'bg-warning-dolu' : 'bg-[color-mix(in_srgb,var(--d-ok)_78%,transparent)]')}
                      style={{ height: `calc(${s.oran.toFixed(4)} * (100% - 30px))` }}
                    />
                  </button>
                )
              })}
            </div>
            <div className="rakam mt-1.5 flex gap-[5px] tablet:gap-2">
              {sonuclar.map((d, i) => (
                <span
                  key={i}
                  className={cn(
                    'h-5 flex-1 rounded-md text-center text-[11.5px] leading-5 font-black',
                    d === 'd' ? 'bg-success-soft text-success' : d === 'y' ? 'bg-danger-soft text-danger' : 'bg-muted text-muted-foreground',
                  )}
                >
                  {i + 1}
                </span>
              ))}
            </div>
          </section>

          {tekrarSayisi > 0 && (
            <button
              type="button"
              onClick={onYanlislariTekrar}
              className="mt-2.5 flex min-h-[52px] w-full items-center justify-center gap-2 rounded-[18px] bg-danger-soft text-[15.5px] font-black text-danger active:scale-[0.98]"
            >
              <RotateCcw size={19} aria-hidden /> Yanlışlarını tekrar çöz
              <span className="rakam grid h-6 min-w-6 place-items-center rounded-full bg-danger-dolu px-1.5 text-[12.5px] text-white">
                {tekrarSayisi}
              </span>
            </button>
          )}
        </div>

        <div className="flex shrink-0 gap-2 border-t border-border bg-background px-4 pt-2.5 pb-[calc(var(--guvenli-alt)+12px)] tablet:px-[max(1rem,calc(50%-17rem))]">
          <button
            type="button"
            onClick={onAnaSayfa}
            className="min-h-[52px] flex-1 rounded-[18px] bg-muted px-2 text-[15px] font-black whitespace-nowrap active:scale-[0.98]"
          >
            Ana sayfaya dön
          </button>
          {sonrakiVar && (
            <button
              type="button"
              onClick={onSonraki}
              className="flex min-h-[52px] flex-1 items-center justify-center gap-1.5 rounded-[18px] bg-primary-parlak px-2 text-[15px] font-black whitespace-nowrap text-white active:scale-[0.98]"
            >
              Sıradaki test <ArrowRight size={18} aria-hidden />
            </button>
          )}
        </div>
      </main>
    </div>
  )
}
