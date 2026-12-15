import { Check, ChevronDown, ChevronUp, Eye, EyeOff, Lightbulb, Minus, X } from 'lucide-react'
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
 * Defter sayfasının başındaki soru: numara, başlık, kök, şekil, öncüller,
 * sıkışık şık listesi ve (cevaplanınca) sonuç bandı.
 *
 * Şıklar sıkışık durur (kısa şıklar 2 sütun — incelemede 3 —, uzunlar
 * satır satır küçük yazı): yazma alanını kaplamasınlar. Cevap buradan
 * verilir: şıkka kısa dokunuş her araçta işaretler (üstünde sürükleyince
 * çizgi çizilir, bkz. `KaralamaKatmani`). Her şıkkın sağındaki göz düğmesi
 * şıkkı eler / geri getirir; elenmiş şıkka dokunmak da geri getirir, seçmez.
 *
 * Başlık satırı sağda yakınlık göstergesine yer bırakır. Cevaptan önce ve
 * sonra şıkların boyu değişmez: sorunun üstüne yazılmış çizgi kaymasın.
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
  cozumAcik = false,
  cevapGizli = false,
  onSec,
  onEle,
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
  cozumAcik?: boolean
  /** İncelemede çözüm kapalıyken doğru şık da işaretlenmez (önce kendin çöz). */
  cevapGizli?: boolean
  onSec?: (sik: number) => void
  onEle?: (sik: number) => void
  onCozum?: () => void
}) {
  const goster = (kip === 'incele' && !cevapGizli) || secim !== undefined
  // Çözerken her şıkkın yanında eleme düğmesi var: üç sütunda yazıya yer
  // kalmıyor, kısa şıklar da iki sütuna dizilir. Cevaptan sonra düğmenin yeri
  // boş durur (şıkların boyu değişmesin).
  const elemeli = kip === 'coz'
  const kitapDuzeni = sikDuzeni(soru.siklar)
  const duzen = elemeli && kitapDuzeni === 'bes' ? 'iki' : kitapDuzeni
  const etkin = kip === 'coz' && !goster
  const onceSekil = /yukarıdaki/i.test(soru.soru)
  const sekil = soru.gorsel && (
    // Hazır SVG 600 birim genişlikte çizilmiş; dar ekranda yazısı okunsun diye kenar boşluğuna taşar.
    // Tablette ortalı (yatayda 26rem): sütun eninde şekil yatay ekranın boyunu dolduruyor, şıklar aşağıda kalıyordu.
    <div className={cn(soru.gorsel.tur === 'svg' ? '-mx-2 my-3' : 'my-3', 'tablet:mx-auto tablet:max-w-[30rem] yatay:max-w-[26rem]')}>
      <SoruSekli gorsel={soru.gorsel} ders={konuDersi(soru.konu)} soru={soru} />
    </div>
  )

  const durum = (sik: number) => {
    if (goster) return sik === soru.dogru ? 'dogru' : sik === secim ? 'yanlis' : 'soluk'
    return elenenler.includes(sik) ? 'elenmis' : 'bos'
  }

  return (
    <article className="px-2.5 pt-2.5 pb-3">
      <div className="relative rounded-[20px] bg-[color-mix(in_srgb,var(--kagit-zemin)_74%,transparent)] px-3.5 pt-3.5 pb-1.5">
        {/* Sağda yakınlık göstergesine yer: telefonda hep, tablette (sütun
            ortada) yalnız sütunun yanındaki kâğıt göstergeye yetmiyorsa. */}
        <div className="mb-2.5 flex min-h-10 items-center gap-2.5 pr-[138px] tablet:pr-[max(0px,calc(138px-(100cqw-min(100cqw,36rem))/2))] yatay:pr-[max(0px,calc(138px-(100cqw-min(100cqw,40rem))/2))]">
          <span className="rakam grid h-[34px] min-w-[34px] place-items-center rounded-[11px] bg-[color:var(--d-dolgu)] px-2 text-[17px] font-black text-white">
            {numara}
          </span>
          <span className="min-w-0 flex-1 truncate text-[11px] font-black tracking-[0.09em] text-muted-foreground uppercase">{baslik}</span>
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
          className={cn('mt-3 mb-2 grid gap-1', duzen === 'bes' ? 'grid-cols-3' : duzen === 'iki' ? 'grid-cols-2' : 'grid-cols-1')}
        >
          {soru.siklar.map((metin, sik) => {
            const d = durum(sik)
            const elenmis = d === 'elenmis'
            const anim = animasyon?.sik === sik ? (animasyon.tur === 'pop' ? 'sik-pop' : 'sik-salla') : ''
            const etiket = `${HARFLER[sik]} şıkkı: ${metin}${elenmis ? ', elendi' : ''}${d === 'dogru' ? ', doğru cevap' : ''}${d === 'yanlis' ? ', senin cevabın, yanlış' : ''}`
            const ic = (
              <>
                <span
                  aria-hidden
                  className={cn(
                    'grid size-[22px] shrink-0 place-items-center rounded-full text-[12px] font-black',
                    d === 'dogru'
                      ? 'bg-success-dolu text-white'
                      : d === 'yanlis'
                        ? 'bg-danger-dolu text-white'
                        : 'text-muted-foreground shadow-[inset_0_0_0_1.5px_var(--muted-foreground)]',
                    elenmis && 'opacity-45',
                  )}
                >
                  {HARFLER[sik]}
                </span>
                <span
                  className={cn(
                    'min-w-0 flex-1 pt-px text-foreground',
                    duzen === 'liste' ? 'text-[14.5px] leading-[1.42] font-semibold' : 'text-[15.5px] leading-[1.36] font-bold',
                    elenmis && 'opacity-40',
                  )}
                >
                  <SoruMetni metin={metin} />
                </span>
              </>
            )
            const kutuSinifi = 'flex min-w-0 flex-1 items-start gap-2 py-[7px] pr-2 pl-1.5 text-left'
            return (
              <div
                key={sik}
                data-sik-sira={sik}
                className={cn(
                  'relative flex rounded-xl bg-[color-mix(in_srgb,var(--card)_86%,transparent)] shadow-[inset_0_0_0_1px_var(--border)] transition-[background,box-shadow,opacity]',
                  d === 'dogru' && 'bg-success-soft shadow-[inset_0_0_0_1.5px_var(--success)]',
                  d === 'yanlis' && 'bg-danger-soft shadow-[inset_0_0_0_1.5px_var(--danger)]',
                  d === 'soluk' && 'opacity-55',
                  anim,
                )}
              >
                {etkin ? (
                  <button
                    type="button"
                    onClick={() => (elenmis ? onEle?.(sik) : onSec?.(sik))}
                    aria-label={elenmis ? `${etiket}. Dokununca geri gelir` : etiket}
                    className={cn(kutuSinifi, 'cursor-pointer rounded-xl active:scale-[0.98]')}
                  >
                    {ic}
                  </button>
                ) : (
                  <div aria-label={etiket} role="note" className={kutuSinifi}>
                    {ic}
                  </div>
                )}
                {elemeli && (
                  <button
                    type="button"
                    disabled={!etkin}
                    onClick={() => onEle?.(sik)}
                    aria-pressed={elenmis}
                    aria-label={elenmis ? `${HARFLER[sik]} şıkkını geri getir` : `${HARFLER[sik]} şıkkını ele`}
                    title={elenmis ? 'Geri getir' : 'Ele'}
                    className={cn(
                      'grid min-h-9 w-9 shrink-0 place-items-center rounded-r-xl shadow-[inset_1px_0_0_var(--border)] active:bg-muted',
                      elenmis ? 'bg-muted text-foreground' : 'text-muted-foreground',
                      !etkin && 'invisible',
                    )}
                  >
                    {elenmis ? <Eye size={17} aria-hidden /> : <EyeOff size={17} aria-hidden />}
                  </button>
                )}
                {elenmis && (
                  <span
                    aria-hidden
                    className={cn(
                      'pointer-events-none absolute top-1/2 left-8 h-0.5 rounded-sm bg-muted-foreground opacity-70',
                      elemeli ? 'right-11' : 'right-2',
                      duzen === 'liste' ? '-rotate-[0.8deg]' : '-rotate-[6deg]',
                    )}
                  />
                )}
              </div>
            )
          })}
        </div>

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
            <span className="rakam min-w-0 flex-1 truncate text-[13px] font-extrabold opacity-85">
              {bant.dogru ? `${sureMetni(bant.sure)}${bant.seri >= 3 ? ` · ${bant.seri} üst üste` : ''}` : `Doğrusu ${HARFLER[soru.dogru]}`}
            </span>
            <button
              type="button"
              onClick={onCozum}
              aria-expanded={cozumAcik}
              className="flex h-9 shrink-0 items-center gap-1 rounded-[11px] bg-card/80 px-2.5 text-[13px] font-black text-foreground"
            >
              Çözüm {cozumAcik ? <ChevronUp size={15} aria-hidden /> : <ChevronDown size={15} aria-hidden />}
            </button>
          </div>
        )}
      </div>
    </article>
  )
}

/**
 * Sayfanın içinde, şıkların altında açılan çözüm kartı. Soru çözerken durum
 * bandı üstte olduğu için yalnız çözüm yazar ve kapatılabilir; incelemede
 * durum satırı da taşır.
 */
export function CozumKarti({
  soru,
  secim,
  sure,
  kip,
  secimBilinmiyor = false,
  onKapat,
}: {
  soru: BankaSorusu
  secim: number | undefined
  sure?: number
  kip: 'coz' | 'incele'
  /** Yanlışlarım listesinden: kayıt hangi şıkkın seçildiğini tutmaz. */
  secimBilinmiyor?: boolean
  onKapat?: () => void
}) {
  const bos = secim === undefined
  const dogru = secim === soru.dogru
  return (
    <section
      data-cozum-karti
      aria-label="Çözüm"
      className="cozum-karti mx-2.5 mb-3 rounded-[20px] bg-card px-3.5 pt-1.5 pb-3.5 shadow-[0_0_0_1px_var(--border),0_10px_24px_-18px_rgba(60,35,20,0.5)]"
    >
      <div className="flex min-h-10 items-center gap-1.5 text-[12px] font-black tracking-[0.08em] text-warning uppercase">
        <Lightbulb size={15} aria-hidden /> Çözüm
        <span className="flex-1" />
        {onKapat && (
          <button
            type="button"
            onClick={onKapat}
            aria-label="Çözümü kapat"
            className="-mr-1.5 grid size-10 place-items-center rounded-xl text-muted-foreground active:bg-muted"
          >
            <X size={18} />
          </button>
        )}
      </div>
      {kip === 'incele' && !secimBilinmiyor && (
        <div
          className={cn(
            'mb-2.5 flex min-h-10 items-center gap-2 rounded-xl px-2.5 py-1 text-[13.5px] font-extrabold',
            bos ? 'bg-muted text-muted-foreground' : dogru ? 'bg-success-soft text-success' : 'bg-danger-soft text-danger',
          )}
        >
          {bos ? <Minus size={18} aria-hidden /> : dogru ? <Check size={18} strokeWidth={3} aria-hidden /> : <X size={18} strokeWidth={3} aria-hidden />}
          <b className="text-[15px] font-black">{bos ? 'Boş' : dogru ? 'Doğru' : 'Yanlış'}</b>
          <span className="rakam flex-1">
            {dogru ? (
              `${HARFLER[soru.dogru]} şıkkı`
            ) : (
              <>
                {bos ? '' : `Senin: ${HARFLER[secim]} · `}Doğrusu: <b>{HARFLER[soru.dogru]}</b>
              </>
            )}
          </span>
          {sure !== undefined && <em className="rakam not-italic opacity-80">{sureMetni(sure)}</em>}
        </div>
      )}
      {kip === 'incele' && secimBilinmiyor && (
        <div className="mb-2.5 flex min-h-10 items-center gap-2 rounded-xl bg-success-soft px-2.5 py-1 text-[13.5px] font-extrabold text-success">
          <Check size={18} strokeWidth={3} aria-hidden />
          <span className="flex-1">
            Doğrusu: <b>{HARFLER[soru.dogru]}</b>
          </span>
        </div>
      )}
      <div className="text-[15.5px] leading-[1.62] font-semibold">
        <SoruMetni metin={soru.cozum} />
      </div>
    </section>
  )
}
