import { ArrowDown, Check, EyeOff, Eye, Lightbulb, Lock, Minus, X } from 'lucide-react'
import { sureMetni } from '@/lib/soru-bankasi/bicim'
import { konuDersi } from '@/lib/soru-bankasi/ders'
import { sikDuzeni } from '@/lib/soru-bankasi/duzen'
import type { BankaSorusu } from '@/lib/soru-bankasi/tip'
import { cn } from '@/lib/utils'
import { ZorlukCipi } from './ortak'
import { SoruMetni } from './soru-metni'
import { SoruSekli } from './soru-sekli'

export const HARFLER = 'ABCDE'
const ROMEN = ['I', 'II', 'III', 'IV', 'V']
const ZORLUK = ['Kolay', 'Orta', 'Zor'] as const

export type CevapBandi = { dogru: boolean; sure: number; seri: number }

/**
 * Kareli kâğıdın üstündeki soru: numara, başlık, kök, şekil, öncüller,
 * şıklar ve (cevaplanınca) sonuç bandı.
 *
 * Şık eleme üç yoldan: şıktaki göz, şıkkı sola kaydırmak (`data-sik-kaydir`,
 * yüzey yakalar) ya da uzun basış / sağ tık (`data-uzun-bas`). Elenmiş şıkka
 * dokunmak onu geri getirir, seçmez. Panel kapalıyken de çalışır.
 *
 * Başlık satırı sağda yakınlık göstergesine yer bırakır; soru küçülünce
 * (`--olcek`) bu boşluk büyür, gösterge ekranda aynı boyda kaldığı için.
 * Çok küçülünce (`data-kucuk`) başlık yazısı gizlenir.
 */
export function SoruKagidi({
  soru,
  numara,
  baslik,
  kip,
  secim,
  elenenler = [],
  bant,
  animasyon,
  elemeIpucu,
  seninCevabin,
  onSec,
  onEle,
  onIpucuKapat,
  onCozum,
}: {
  soru: BankaSorusu
  numara: number
  baslik: string
  kip: 'coz' | 'incele'
  secim: number | undefined
  elenenler?: readonly number[]
  /** Cevaplanınca şıkların altındaki bant. */
  bant?: CevapBandi
  /** Yeni seçilen şıkkın kısa tepkisi. */
  animasyon?: { sik: number; tur: 'pop' | 'salla' } | null
  elemeIpucu?: boolean
  /** İncelemede seçilen şık biliniyorsa "Senin cevabın" etiketi. */
  seninCevabin?: boolean
  onSec?: (sik: number) => void
  onEle?: (sik: number) => void
  onIpucuKapat?: () => void
  onCozum?: () => void
}) {
  const goster = kip === 'incele' || secim !== undefined
  const duzen = sikDuzeni(soru.siklar)
  const serit = duzen === 'bes'
  const onceSekil = /yukarıdaki/i.test(soru.soru)
  const sekil = soru.gorsel && (
    // Hazır SVG 600 birim genişlikte çizilmiş; dar ekranda yazısı okunsun diye kenar boşluğuna taşar.
    <div className={soru.gorsel.tur === 'svg' ? '-mx-2 my-3' : 'my-3'}>
      <SoruSekli gorsel={soru.gorsel} ders={konuDersi(soru.konu)} />
    </div>
  )

  const durum = (sik: number) => {
    if (goster) return sik === soru.dogru ? 'dogru' : sik === secim ? 'yanlis' : 'soluk'
    return elenenler.includes(sik) ? 'elenmis' : 'bos'
  }

  return (
    <article className="px-2.5 pt-2.5 pb-6">
      <div className="relative rounded-[20px] bg-[color-mix(in_srgb,var(--kagit-zemin)_74%,transparent)] px-3.5 pt-3.5 pb-1.5">
        <div
          className="mb-2.5 flex items-center gap-2.5"
          style={{ paddingRight: 'calc(138px / var(--olcek, 1))', minHeight: 'max(40px, calc(56px / var(--olcek, 1) - 20px))' }}
        >
          <span className="rakam grid h-[34px] min-w-[34px] place-items-center rounded-[11px] bg-[color:var(--d-dolgu)] px-2 text-[17px] font-black text-white">
            {numara}
          </span>
          <span className="min-w-0 flex-1 truncate text-[11px] font-black tracking-[0.09em] text-muted-foreground uppercase [[data-kucuk]_&]:hidden">
            {baslik}
          </span>
          <ZorlukCipi zorluk={ZORLUK[soru.zorluk - 1] ?? 'Orta'} />
        </div>
        {onceSekil && sekil}
        <div data-soru-koku className="text-[17px] leading-[1.66] font-semibold text-foreground">
          <SoruMetni metin={soru.soru} />
        </div>
        {!onceSekil && sekil}
        {soru.onculler && (
          <ol className="mt-3 mb-1 flex flex-col gap-1.5">
            {soru.onculler.map((oncul, sira) => (
              <li key={sira} className="grid grid-cols-[34px_1fr] text-[16.5px] leading-[1.55] font-semibold">
                <b className="font-black text-[color:var(--d-koyu)]">{ROMEN[sira]}.</b>
                <span>
                  <SoruMetni metin={oncul} />
                </span>
              </li>
            ))}
          </ol>
        )}

        <div
          role="group"
          aria-label="Şıklar"
          className={cn('mt-3.5 mb-2', serit ? 'grid grid-cols-5 gap-[7px]' : duzen === 'iki' ? 'grid grid-cols-2 gap-[7px]' : 'flex flex-col gap-[7px]')}
        >
          {soru.siklar.map((metin, sik) => {
            const d = durum(sik)
            const elenmis = elenenler.includes(sik) && !goster
            const anim = animasyon?.sik === sik ? (animasyon.tur === 'pop' ? 'sik-pop' : 'sik-salla') : ''
            return (
              <div
                key={sik}
                data-sik-sira={sik}
                data-uzun-bas={goster || kip !== 'coz' ? undefined : ''}
                data-sik-kaydir={goster || kip !== 'coz' ? undefined : ''}
                className={cn(
                  'sik-kutusu relative flex rounded-2xl bg-[color-mix(in_srgb,var(--card)_90%,transparent)] shadow-[inset_0_0_0_1.5px_var(--border)] transition-[background,box-shadow,opacity]',
                  serit ? 'flex-col items-stretch' : 'items-center',
                  d === 'dogru' && 'bg-success-soft shadow-[inset_0_0_0_2px_var(--success)]',
                  d === 'yanlis' && 'bg-danger-soft shadow-[inset_0_0_0_2px_var(--danger)]',
                  d === 'soluk' && 'opacity-50',
                  anim,
                )}
              >
                <button
                  type="button"
                  disabled={goster}
                  tabIndex={kip === 'incele' ? -1 : undefined}
                  onClick={() => (elenmis ? onEle?.(sik) : onSec?.(sik))}
                  aria-pressed={sik === secim}
                  aria-label={`${HARFLER[sik]} şıkkı: ${metin}${elenmis ? ', elendi' : ''}${goster && sik === soru.dogru ? ', doğru cevap' : ''}${goster && sik === secim && sik !== soru.dogru ? ', senin cevabın, yanlış' : ''}`}
                  className={cn(
                    'relative flex min-w-0 flex-1 cursor-pointer text-[16.5px] font-bold text-foreground active:scale-[0.98] disabled:cursor-default disabled:active:scale-100',
                    serit
                      ? 'flex-col items-center justify-center gap-1.5 px-0.5 pt-2.5 pb-1 text-center'
                      : 'min-h-[54px] items-center gap-3 py-2 pl-2 text-left',
                    elenmis && 'opacity-40',
                  )}
                >
                  <span
                    className={cn(
                      'grid shrink-0 place-items-center rounded-full font-black',
                      serit ? 'size-[30px] text-[13.5px]' : 'size-[34px] text-[15px]',
                      d === 'dogru'
                        ? 'bg-success-dolu text-white'
                        : d === 'yanlis'
                          ? 'bg-danger-dolu text-white'
                          : 'text-muted-foreground shadow-[inset_0_0_0_1.8px_var(--muted-foreground)]',
                    )}
                    aria-hidden
                  >
                    {HARFLER[sik]}
                  </span>
                  <span className={cn('min-w-0 leading-[1.4]', serit ? 'text-[17px]' : 'flex-1')}>
                    <SoruMetni metin={metin} />
                  </span>
                  {goster && (sik === soru.dogru || sik === secim) && (
                    <span
                      className={cn('grid shrink-0 place-items-center', serit && 'absolute top-1 right-1', sik === soru.dogru ? 'text-success' : 'text-danger')}
                      aria-hidden
                    >
                      {sik === soru.dogru ? <Check size={serit ? 15 : 19} strokeWidth={3} /> : <X size={serit ? 15 : 19} strokeWidth={3} />}
                    </span>
                  )}
                  {/* Beşli şeritte iki etiket yan yana sığmıyor; orada renk ve ✓/✗ yeter. */}
                  {kip === 'incele' && seninCevabin && !serit && (sik === secim || sik === soru.dogru) && (
                    <span
                      className={cn(
                        'absolute right-3 -top-2.5 rounded-full px-2 py-px text-[10.5px] font-black whitespace-nowrap',
                        sik === soru.dogru ? 'bg-success-dolu text-white' : 'bg-danger-dolu text-white',
                      )}
                    >
                      {sik === soru.dogru ? (sik === secim ? 'Doğru · senin' : 'Doğru cevap') : 'Senin cevabın'}
                    </span>
                  )}
                </button>
                {elenmis && (
                  <span
                    aria-hidden
                    className={cn(
                      'pointer-events-none absolute top-1/2 h-0.5 rounded-sm bg-muted-foreground opacity-70',
                      serit ? 'inset-x-2 -rotate-[24deg]' : 'right-12 left-2.5 -rotate-[1.2deg]',
                    )}
                  />
                )}
                {kip === 'coz' && !goster && (
                  <button
                    type="button"
                    onClick={() => onEle?.(sik)}
                    aria-pressed={elenmis}
                    aria-label={`${HARFLER[sik]} şıkkını ${elenmis ? 'geri getir' : 'ele'}`}
                    className={cn(
                      'grid shrink-0 place-items-center text-muted-foreground active:bg-muted',
                      serit ? 'h-7 w-full rounded-b-2xl' : 'h-[54px] w-11 rounded-r-2xl',
                      elenmis ? 'text-primary opacity-90' : 'opacity-50',
                    )}
                  >
                    {elenmis ? <Eye size={serit ? 15 : 17} /> : <EyeOff size={serit ? 15 : 17} />}
                  </button>
                )}
              </div>
            )
          })}
        </div>

        {elemeIpucu && kip === 'coz' && !goster && (
          <div className="mx-0.5 mt-0.5 mb-1.5 flex items-center gap-[7px] rounded-xl bg-muted py-1 pr-1 pl-2.5 text-[12.5px] leading-tight font-extrabold text-muted-foreground">
            <EyeOff size={15} aria-hidden />
            <span className="flex-1">Şıktaki göze dokun, şık elensin.</span>
            <button type="button" onClick={onIpucuKapat} aria-label="İpucunu kapat" className="grid size-8 place-items-center rounded-[10px]">
              <X size={15} />
            </button>
          </div>
        )}

        {kip === 'coz' && bant && (
          <div
            data-sonuc
            aria-live="polite"
            className={cn(
              'my-1.5 flex min-h-[46px] items-center gap-2 rounded-[14px] py-[5px] pr-[5px] pl-3',
              bant.dogru ? 'bg-success-soft text-success' : 'bg-danger-soft text-danger',
            )}
          >
            {bant.dogru ? <Check size={19} strokeWidth={3} aria-hidden /> : <X size={19} strokeWidth={3} aria-hidden />}
            <b className="text-[15.5px] font-black">{bant.dogru ? 'Doğru' : 'Yanlış'}</b>
            <span className="rakam flex-1 text-[13px] font-extrabold opacity-85">
              {bant.dogru ? `${sureMetni(bant.sure)}${bant.seri >= 3 ? ` · ${bant.seri} üst üste` : ''}` : `Doğrusu ${HARFLER[soru.dogru]}`}
            </span>
            <button
              type="button"
              onClick={onCozum}
              className="flex h-9 items-center gap-1 rounded-[11px] bg-card/80 px-2.5 text-[13px] font-black text-foreground"
            >
              Çözüm <ArrowDown size={14} aria-hidden />
            </button>
          </div>
        )}
      </div>
    </article>
  )
}

/** Alt paneldeki çözüm: durum satırı, "Çözüm" başlığı ve metin. Cevapsız soruda kilitli. */
export function CozumIcerigi({
  soru,
  secim,
  sure,
  kip,
  secimBilinmiyor = false,
}: {
  soru: BankaSorusu
  secim: number | undefined
  sure?: number
  kip: 'coz' | 'incele'
  /** Yanlışlarım listesinden: kayıt hangi şıkkın seçildiğini tutmaz. */
  secimBilinmiyor?: boolean
}) {
  if (secim === undefined && kip === 'coz') {
    return (
      <div className="flex flex-col items-center gap-1.5 px-5 py-6 text-center text-[14px] leading-snug font-bold text-muted-foreground">
        <Lock size={24} className="text-warning" aria-hidden />
        <b className="text-[16px] font-black text-foreground">Önce cevabını işaretle</b>
        <span>Şıkkı seçince doğrusu ve çözümü burada açılır; soru üstte kalır.</span>
      </div>
    )
  }
  const bos = secim === undefined
  const dogru = secim === soru.dogru
  return (
    <div className="rounded-[18px] bg-[color-mix(in_srgb,var(--card)_92%,transparent)] px-3.5 pt-3 pb-3.5 shadow-[0_0_0_1px_var(--border)]">
      {!secimBilinmiyor && (
        <div
          className={cn(
            'mb-2.5 flex min-h-10 items-center gap-2 rounded-xl px-2.5 py-1 text-[13.5px] font-extrabold',
            bos ? 'bg-muted text-muted-foreground' : dogru ? 'bg-success-soft text-success' : 'bg-danger-soft text-danger',
          )}
        >
          {bos ? <Minus size={18} aria-hidden /> : dogru ? <Check size={18} strokeWidth={3} aria-hidden /> : <X size={18} strokeWidth={3} aria-hidden />}
          <b className="text-[15px] font-black">{bos ? 'Boş' : dogru ? 'Doğru' : 'Yanlış'}</b>
          <span className="rakam flex-1">
            {dogru ? `${HARFLER[soru.dogru]} şıkkı` : (
              <>
                {bos ? '' : `Senin: ${HARFLER[secim]} · `}Doğrusu: <b>{HARFLER[soru.dogru]}</b>
              </>
            )}
          </span>
          {sure !== undefined && <em className="rakam not-italic opacity-80">{sureMetni(sure)}</em>}
        </div>
      )}
      {secimBilinmiyor && (
        <div className="mb-2.5 flex min-h-10 items-center gap-2 rounded-xl bg-success-soft px-2.5 py-1 text-[13.5px] font-extrabold text-success">
          <Check size={18} strokeWidth={3} aria-hidden />
          <span className="flex-1">
            Doğrusu: <b>{HARFLER[soru.dogru]}</b>
          </span>
        </div>
      )}
      <div className="mb-1.5 flex items-center gap-1.5 text-[12px] font-black tracking-[0.08em] text-warning uppercase">
        <Lightbulb size={15} aria-hidden /> Çözüm
      </div>
      <div className="text-[15.5px] leading-[1.62] font-semibold">
        <SoruMetni metin={soru.cozum} />
      </div>
    </div>
  )
}
