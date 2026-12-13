'use client'

import { ChevronLeft, ChevronRight, Lightbulb, Pencil, Star } from 'lucide-react'
import { useMemo, useState } from 'react'
import { GeriDugmesi } from '@/components/ui'
import type { SayfaCizgisi } from '@/lib/cizim'
import type { BankaDersi } from '@/lib/soru-bankasi/ders'
import { useGeriKatmani } from '@/lib/geri'
import type { TestSorusu } from '@/lib/soru-bankasi/tip'
import { cn } from '@/lib/utils'
import { KaralamaKatmani } from './karalama-katmani'
import { dersStili, TABLET_SORU_SUTUNU } from './ortak'
import { CozumKarti, SoruKagidi } from './soru-kagidi'

export type IncelemeSuzgeci = 'tumu' | 'yanlis' | 'bos' | 'yildiz'
const SUZGEC_ADI: Record<IncelemeSuzgeci, string> = { tumu: 'Tümü', yanlis: 'Yanlış', bos: 'Boş', yildiz: 'Yıldızlı' }
const LISTE_ADI: Record<IncelemeSuzgeci, string> = { tumu: 'tüm sorular', yanlis: 'yanlışlar', bos: 'boşlar', yildiz: 'yıldızlılar' }

const hic = () => {}
const elAraci = () => 'el' as const
const BOS: SayfaCizgisi[] = []

/**
 * Çözümü incele: soru çözerkenki defter sayfasının aynısı, tek sayfa — soru
 * (doğrusu işaretli), şık listesi, altında çözüm kartı ve kâğıt. "Karalaman"
 * açıkken kayıtlı çizim sayfanın üstünde, yazıldığı yerde görünür. ‹ › ya
 * da yana çekerek gezilir. Bitmiş testten (süzgeçli: Tümü,
 * Yanlış, Boş, Yıldızlı) ve Yanlışlarım / Yıldızlılar listesinden açılır;
 * listede hangi şıkkın seçildiği bilinmez (kalıcı kayıt yalnız d/y tutar).
 * Listede soru numarası şeridi yok ve çözüm (doğru şık dahil) kapalı gelir:
 * öğrenci önce kendi çözer, "Çözümü göster"le açar; soru değişince yine kapalı.
 */
export function IncelemeEkrani({
  baslik,
  alt,
  ders,
  ogeler,
  secimler,
  sureler,
  yildizli,
  cizimler,
  suzgecli,
  baslangic,
  altEtiketi,
  onGeri,
}: {
  baslik: string
  alt: string
  ders: BankaDersi
  ogeler: TestSorusu[]
  /** Yoksa seçilen şık bilinmiyor (liste). */
  secimler?: Record<number, number>
  /** Soru başına saniye. */
  sureler?: number[]
  yildizli: (sira: number) => boolean
  cizimler?: Record<number, SayfaCizgisi[]>
  suzgecli: boolean
  baslangic?: number
  /** Alt çubuktaki ikinci satır (listede konu adı). */
  altEtiketi?: (sira: number) => string
  onGeri: () => void
}) {
  useGeriKatmani(true, onGeri)
  const durum = (i: number) => {
    if (!secimler) return null
    const s = secimler[i]
    return s === undefined ? 'b' : s === ogeler[i].soru.dogru ? 'd' : 'y'
  }
  const liste = (s: IncelemeSuzgeci) =>
    ogeler
      .map((_, i) => i)
      .filter((i) => (s === 'yanlis' ? durum(i) === 'y' : s === 'bos' ? durum(i) === 'b' : s === 'yildiz' ? yildizli(i) : true))
  const [suzgec, setSuzgec] = useState<IncelemeSuzgeci>(() =>
    baslangic !== undefined || !suzgecli ? 'tumu' : liste('yanlis').length > 0 ? 'yanlis' : 'tumu',
  )
  const gorunen = liste(suzgec)
  const [sira, setSira] = useState(() => baslangic ?? gorunen[0] ?? 0)
  const konum = Math.max(0, gorunen.indexOf(sira))
  const [karalamaGoster, setKaralamaGoster] = useState(true)
  // Listede (Yanlışlarım / Yıldızlılar) çözüm soru soru açılır; hangi sorunun
  // açıldığı tutulur, soru değişince kendiliğinden kapalı başlar.
  const [cozumuAcilan, setCozumuAcilan] = useState<number | null>(null)
  const cozumGizli = !suzgecli && cozumuAcilan !== sira
  const [gecis, setGecis] = useState<'ileri' | 'geri' | null>(null)

  const oge = ogeler[sira]
  const cizgiler = useMemo(() => cizimler?.[sira] ?? BOS, [cizimler, sira])
  const karalamaVar = cizgiler.some((c) => c.arac !== 'silgi')

  const git = (yeniKonum: number) => {
    const hedef = gorunen[yeniKonum]
    if (hedef === undefined || hedef === sira) return
    setGecis(yeniKonum > konum ? 'ileri' : 'geri')
    setSira(hedef)
  }
  const sure = sureler?.[sira]

  return (
    <div className="tam-ekran-katman fixed inset-0 z-50 bg-background" style={dersStili(ders)}>
      <main className="mx-auto flex h-full max-w-md flex-col pt-[var(--guvenli-ust)] tablet:max-w-none">
        <div className="flex min-h-[54px] shrink-0 items-center gap-1 px-2">
          <GeriDugmesi onClick={onGeri} />
          <div className="min-w-0 flex-1 leading-tight">
            <b className="block truncate text-[16.5px] font-black">{baslik}</b>
            <span className="block truncate text-[12.5px] font-bold text-muted-foreground">{alt}</span>
          </div>
          {yildizli(sira) && <Star size={18} className="shrink-0 fill-current text-warning" aria-label="Yıldızlı" />}
          {karalamaVar && (
            <button
              type="button"
              onClick={() => setKaralamaGoster((g) => !g)}
              aria-pressed={karalamaGoster}
              className={cn(
                'mr-1 flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3 text-[13px] font-black whitespace-nowrap active:scale-[0.96]',
                karalamaGoster ? 'bg-primary-soft text-primary shadow-[inset_0_0_0_1.5px_var(--primary-parlak)]' : 'bg-muted text-muted-foreground',
              )}
            >
              <Pencil size={14} aria-hidden /> Karalaman
            </button>
          )}
        </div>
        {suzgecli && (
          <div className="flex shrink-0 gap-1.5 overflow-x-auto px-3.5 pt-0.5 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {(['tumu', 'yanlis', 'bos', 'yildiz'] as const).map((s) => {
              const say = liste(s).length
              return (
                <button
                  key={s}
                  type="button"
                  disabled={say === 0}
                  aria-pressed={suzgec === s}
                  onClick={() => {
                    setSuzgec(s)
                    setGecis(null)
                    setSira(liste(s)[0] ?? 0)
                  }}
                  className={cn(
                    'flex h-9 shrink-0 items-center gap-1.5 rounded-full px-[13px] text-[13.5px] font-black whitespace-nowrap disabled:opacity-40',
                    suzgec === s ? 'bg-ters text-ters-yazi' : 'bg-card shadow-[inset_0_0_0_1.5px_var(--border)]',
                  )}
                >
                  {s === 'yildiz' && <Star size={14} aria-hidden />}
                  {SUZGEC_ADI[s]} <b className="rakam opacity-70">{say}</b>
                </button>
              )
            })}
          </div>
        )}
        {suzgecli && (
        <div className="flex shrink-0 gap-1.5 overflow-x-auto px-3.5 pb-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {gorunen.map((i, k) => {
            const d = durum(i)
            return (
              <button
                key={i}
                type="button"
                onClick={() => git(k)}
                aria-label={`${i + 1}. soru`}
                aria-current={i === sira}
                className={cn(
                  'rakam size-10 shrink-0 rounded-xl text-[14px] font-black',
                  d === 'd' ? 'bg-success-soft text-success' : d === 'y' ? 'bg-danger-soft text-danger' : 'bg-muted text-muted-foreground',
                  i === sira && 'shadow-[0_0_0_2.5px_var(--foreground)]',
                )}
              >
                {i + 1}
              </button>
            )
          })}
        </div>
        )}

        {oge && (
          <div className="relative min-h-0 flex-1 shadow-[inset_0_1px_0_var(--border)]">
            <KaralamaKatmani
              sayfaAnahtari={sira}
              gecisYonu={gecis}
              cizgiler={karalamaGoster ? cizgiler : BOS}
              arac="el"
              renk="kursun"
              kalinlik={3}
              onCizgiEkle={hic}
              onGirdi={elAraci}
              gecilebilir={(yon) => gorunen[konum + yon] !== undefined}
              onYatayGecis={(yon) => git(konum + yon)}
              enAzOlcek={0.5}
              kagit="oku"
              kareli
              yakinlikGostergesi="ust"
            >
              {/* Tablette soru çözme ekranındaki sütunda, ortada (kayıtlı karalama
                  sütunun sol kenarına bağlı, yerine oturur); yatayda çözüm sağ yanda
                  (yakınlık göstergesinin altından başlar, ikisi birlikte ortalı), dikeyde altında. */}
              <div className="yatay:grid yatay:grid-cols-[40rem_minmax(0,34rem)] yatay:items-start yatay:justify-center">
                <div data-defter-sutunu className={TABLET_SORU_SUTUNU}>
                  <SoruKagidi
                    soru={oge.soru}
                    numara={sira + 1}
                    baslik={alt}
                    kip="incele"
                    secim={secimler?.[sira]}
                    cevapGizli={cozumGizli}
                  />
                </div>
                <div className={cn(TABLET_SORU_SUTUNU, 'yatay:pt-14')}>
                  {cozumGizli ? (
                    <div className="flex justify-center px-2.5 pb-3">
                      <button
                        type="button"
                        onClick={() => setCozumuAcilan(sira)}
                        className="flex h-11 items-center gap-2 rounded-full bg-card px-5 text-[14.5px] font-black text-foreground shadow-[inset_0_0_0_1.5px_var(--border)] active:scale-[0.97]"
                      >
                        <Lightbulb size={17} className="text-warning" aria-hidden /> Çözümü göster
                      </button>
                    </div>
                  ) : (
                    <CozumKarti soru={oge.soru} secim={secimler?.[sira]} sure={sure} kip="incele" secimBilinmiyor={!secimler} />
                  )}
                </div>
              </div>
            </KaralamaKatmani>
          </div>
        )}

        <div className="flex shrink-0 items-center gap-2.5 border-t border-border bg-background px-3.5 pt-2 pb-[calc(var(--guvenli-alt)+10px)] tablet:px-[max(0.875rem,calc(50%-15rem))]">
          <button
            type="button"
            onClick={() => git(konum - 1)}
            disabled={konum <= 0}
            aria-label="Önceki"
            className="grid size-[54px] shrink-0 place-items-center rounded-full bg-muted active:scale-[0.93] disabled:opacity-30"
          >
            <ChevronLeft size={24} />
          </button>
          <div className="rakam min-w-0 flex-1 text-center font-black">
            {konum + 1} / {gorunen.length}
            <small className="block truncate text-[12px] font-extrabold text-muted-foreground">
              {altEtiketi ? altEtiketi(sira) : LISTE_ADI[suzgec]}
            </small>
          </div>
          <button
            type="button"
            onClick={() => git(konum + 1)}
            disabled={konum >= gorunen.length - 1}
            aria-label="Sonraki"
            className="grid size-[54px] shrink-0 place-items-center rounded-full bg-muted active:scale-[0.93] disabled:opacity-30"
          >
            <ChevronRight size={24} />
          </button>
        </div>
      </main>
    </div>
  )
}
