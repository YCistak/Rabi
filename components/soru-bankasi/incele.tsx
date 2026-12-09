'use client'

import { ChevronLeft, ChevronRight, Star, Timer } from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import { GeriDugmesi } from '@/components/ui'
import type { SayfaCizgisi } from '@/lib/cizim'
import { cizgiYuzeyi } from '@/lib/cizim'
import { sureMetni } from '@/lib/soru-bankasi/bicim'
import { INCELEME_SIGDIRMA_EN_AZ } from '@/lib/soru-bankasi/bolme'
import type { BankaDersi } from '@/lib/soru-bankasi/ders'
import { useGeriKatmani } from '@/lib/geri'
import type { TestSorusu } from '@/lib/soru-bankasi/tip'
import { cn } from '@/lib/utils'
import { BolunmusEkran, PanelSekmeleri } from './bolunmus'
import { KaralamaKatmani, type KaralamaKolu } from './karalama-katmani'
import { dersStili } from './ortak'
import { CozumIcerigi, SoruKagidi } from './soru-kagidi'

export type IncelemeSuzgeci = 'tumu' | 'yanlis' | 'bos' | 'yildiz'
const SUZGEC_ADI: Record<IncelemeSuzgeci, string> = { tumu: 'Tümü', yanlis: 'Yanlış', bos: 'Boş', yildiz: 'Yıldızlı' }
const LISTE_ADI: Record<IncelemeSuzgeci, string> = { tumu: 'tüm sorular', yanlis: 'yanlışlar', bos: 'boşlar', yildiz: 'yıldızlılar' }

const hic = () => {}
const elAraci = () => 'el' as const

/**
 * Çözümü incele: üstte soru (doğrusu işaretli), altta Çözüm / Karalaman
 * paneli; ‹ › ya da yana çekerek gezilir. Bitmiş testten (süzgeçli: Tümü,
 * Yanlış, Boş, Yıldızlı) ve Yanlışlarım / Yıldızlılar listesinden açılır;
 * listede hangi şıkkın seçildiği bilinmez (kalıcı kayıt yalnız d/y tutar).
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
  const [panelAcik, setPanelAcik] = useState(true)
  const [sekme, setSekme] = useState<'cozum' | 'karalama'>('cozum')
  const [gecis, setGecis] = useState<'ileri' | 'geri' | null>(null)
  const soruKolu = useRef<KaralamaKolu>(null)

  const oge = ogeler[sira]
  const cizgiler = useMemo(() => cizimler?.[sira] ?? [], [cizimler, sira])
  const soruCizgileri = useMemo(() => cizgiler.filter((c) => cizgiYuzeyi(c) === 'soru'), [cizgiler])
  const karalamaCizgileri = useMemo(() => cizgiler.filter((c) => cizgiYuzeyi(c) === 'karalama'), [cizgiler])
  const karalamaVar = karalamaCizgileri.some((c) => c.arac !== 'silgi')
  const gecerliSekme = sekme === 'karalama' && !karalamaVar ? 'cozum' : sekme

  const git = (yeniKonum: number) => {
    const hedef = gorunen[yeniKonum]
    if (hedef === undefined || hedef === sira) return
    setGecis(yeniKonum > konum ? 'ileri' : 'geri')
    setSira(hedef)
  }
  const sure = sureler?.[sira]

  return (
    <div className="fixed inset-0 z-50 bg-background" style={dersStili(ders)}>
      <main className="mx-auto flex h-full max-w-md flex-col pt-[var(--guvenli-ust)]">
        <div className="flex min-h-[54px] shrink-0 items-center gap-1 px-2">
          <GeriDugmesi onClick={onGeri} />
          <div className="min-w-0 flex-1 leading-tight">
            <b className="block truncate text-[16.5px] font-black">{baslik}</b>
            <span className="block truncate text-[12.5px] font-bold text-muted-foreground">{alt}</span>
          </div>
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

        {oge && (
          <BolunmusEkran
            tur="incele"
            acik={panelAcik}
            onAcik={setPanelAcik}
            anahtar={sira}
            soruYuksekligi={() => soruKolu.current?.icerikYuksekligi() ?? 400}
            soru={
              <KaralamaKatmani
                ref={soruKolu}
                sayfaAnahtari={sira}
                gecisYonu={gecis}
                cizgiler={soruCizgileri}
                arac="el"
                renk="kursun"
                kalinlik={3}
                onCizgiEkle={hic}
                onGirdi={elAraci}
                gecilebilir={(yon) => gorunen[konum + yon] !== undefined}
                onYatayGecis={(yon) => git(konum + yon)}
                enAzOlcek={0.5}
                sigdir={panelAcik ? INCELEME_SIGDIRMA_EN_AZ : null}
                bosluk={false}
                kareli
                yakinlikGostergesi="ust"
              >
                <SoruKagidi
                  soru={oge.soru}
                  numara={sira + 1}
                  baslik={alt}
                  kip="incele"
                  secim={secimler?.[sira]}
                  seninCevabin={!!secimler}
                />
              </KaralamaKatmani>
            }
            baslik={
              <>
                <PanelSekmeleri
                  sekmeler={[
                    { id: 'cozum', ad: 'Çözüm' },
                    { id: 'karalama', ad: 'Karalaman', kapali: !karalamaVar },
                  ]}
                  secili={panelAcik ? gecerliSekme : null}
                  onSec={(s) => {
                    setSekme(s)
                    setPanelAcik(true)
                  }}
                />
                <span className="rakam ml-auto flex items-center gap-1.5 pr-1.5 text-[13px] font-black text-muted-foreground">
                  {yildizli(sira) && <Star size={15} className="fill-current text-warning" aria-label="Yıldızlı" />}
                  {sure !== undefined && (
                    <>
                      <Timer size={15} aria-hidden /> {sureMetni(sure)}
                    </>
                  )}
                </span>
              </>
            }
            govde={
              gecerliSekme === 'cozum' ? (
                <div className="kareli-kagit absolute inset-0 overflow-y-auto overscroll-contain px-3 pt-3 pb-[26px]">
                  <CozumIcerigi soru={oge.soru} secim={secimler?.[sira]} sure={sure} kip="incele" secimBilinmiyor={!secimler} />
                </div>
              ) : (
                <KaralamaKatmani
                  sayfaAnahtari={`k${sira}`}
                  gecisYonu={null}
                  cizgiler={karalamaCizgileri}
                  arac="el"
                  renk="kursun"
                  kalinlik={3}
                  onCizgiEkle={hic}
                  onGirdi={elAraci}
                  enAzOlcek={0.5}
                  kareli
                  yakinlikGostergesi="alt"
                >
                  <div aria-hidden className="h-px" />
                </KaralamaKatmani>
              )
            }
          />
        )}

        <div className="flex shrink-0 items-center gap-2.5 border-t border-border bg-background px-3.5 pt-2 pb-[calc(var(--guvenli-alt)+10px)]">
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
