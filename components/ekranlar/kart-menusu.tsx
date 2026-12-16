'use client'

import { useEffect, useState } from 'react'
import { KatalogSimgesi } from '@/components/katalog-simgesi'
import { KARTLAR, type Ekran, type KartRengi, type KartTanimi } from '@/lib/gezinme'
import { cn } from '@/lib/utils'

/**
 * Simge yüzleri — her aile bir pastel zemin.
 *
 * Kart artık pastel değil beyaz; renk yalnızca simgenin arkasında duruyor.
 * Satırın tamamı renkliyken bir düzine giriş alt alta bir boya kutusu gibi
 * okunuyordu ve renk "hangi araç" bilgisini taşımayı bırakmıştı.
 */
const RENK_SINIFI: Record<KartRengi, string> = {
  mavi: 'bg-primary-soft',
  pembe: 'bg-yzm-kart',
  krem: 'bg-isl-kart',
  nane: 'bg-success-soft',
  lavanta: 'bg-edb-kart',
  deniz: 'bg-trh-kart',
}

/**
 * "Araçlar" sekmesinin bölümleri.
 *
 * Gruplama `lib/gezinme.ts` yerine burada, çünkü yalnızca bu ekrana ait: aynı
 * kart listesi ana sayfada başlıksız bir ızgara olarak çiziliyor. Bir düzine
 * giriş düz bir liste hâlinde kaybolduğu için dört başlığa bölündü.
 *
 * `ipucu` başlığın sağında duran soluk yazı: başlık ne olduğunu, ipucu ne işe
 * yaradığını söylüyor. "Okul" tek başına takvim mi not mu belli etmiyordu.
 *
 * `renk` bölümün bütün simge dairelerinin rengi: aynı bölümdeki araçlar aynı
 * renkte duruyor (Okul Notları ile Devamsızlık ikisi de sarı). Kartın kendi
 * `renk`i ana sayfadaki kutucuklarda kullanılmaya devam ediyor.
 */
const BOLUMLER: { baslik: string; ipucu: string; renk: KartRengi; kartlar: Ekran[] }[] = [
  {
    baslik: 'Çalışma',
    ipucu: 'Günlük rutin',
    renk: 'pembe',
    kartlar: ['pomodoro', 'soru', 'soru-bankasi', 'kaynak-takibi', 'yanlis-banka', 'notlar'],
  },
  {
    baslik: 'Denemeler',
    ipucu: 'Sınav performansın',
    renk: 'lavanta',
    kartlar: ['deneme', 'siralama', 'istatistik'],
  },
  { baslik: 'Okul', ipucu: 'Dönem takibi', renk: 'krem', kartlar: ['okul', 'devamsizlik'] },
  {
    baslik: 'Motivasyon',
    ipucu: 'Devam etme sebebin',
    renk: 'nane',
    kartlar: ['hedef', 'rozetler'],
  },
]

/**
 * "Araçlar" sekmesi — bölüm bölüm satır listesi.
 *
 * Renkli kart ızgarası da denendi; iki sütunda on iki kart ekranı üç ekran
 * boyuna çıkarıyor ve hepsi aynı ağırlıkta durduğu için aranan araç ancak
 * kaydırarak bulunuyordu. Satır dar: bir bakışta bütün bir bölüm görünüyor.
 */
export function KartMenusu({
  onKartAc,
  className,
}: {
  onKartAc: (ekran: Ekran) => void
  className?: string
}) {
  const [duzen, setDuzen] = useState<Duzen | null>(null)

  useEffect(() => {
    // Karşılaştırma yalnızca geliştirme sunucusunda; normal Araçlar sekmesi aynı kalır.
    if (process.env.NODE_ENV !== 'development') return
    const aday = new URLSearchParams(window.location.search).get('arac-duzeni')
    if (aday === '1' || aday === '2' || aday === '3' || aday === '4' || aday === '5' || aday === '6' || aday === '7' || aday === '8') setDuzen(aday)
  }, [])

  // Bir bölüme yazılmamış kart sessizce kaybolmasın diye: `gezinme.ts`'e yeni
  // kart eklenip `BOLUMLER`'e işlenmezse hiç çizilmezdi.
  const yerlesenler = new Set(BOLUMLER.flatMap((b) => b.kartlar))
  const yersizler = KARTLAR.filter((k) => !yerlesenler.has(k.id))

  const bolumler = [
    ...BOLUMLER.map(({ baslik, ipucu, renk, kartlar }) => ({
      baslik,
      ipucu,
      renk,
      // İstatistik her zaman listede. Bir süre karşılaştırılabilir iki
      // deneme olmadan gizleniyordu; denemesi olmayan kullanıcı (yeni
      // kurulan iOS sürümünde herkes) aracın var olduğunu hiç bilmiyordu.
      // Veri yokken ekran kendi boş durumunu söylüyor.
      kartlar: kartlariBul(kartlar),
    })),
    ...(yersizler.length > 0 ? [{ baslik: 'Diğer', ipucu: '', renk: undefined, kartlar: yersizler }] : []),
  ]

  return (
    <div className={className}>
      <header className="flex items-start gap-3 px-0.5 pt-1">
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-black tracking-[0.2em] text-ikincil">RABİ</p>
          <h1 className="mt-1 font-display text-[27px] font-extrabold tracking-tight">Araçlar</h1>
        </div>

        {/* Başlığın simgesi sağ üstte, ana sayfada maskotun durduğu hizada:
            iki sekme aynı yerden başlasın diye. */}
        <span
          className="grid size-11 shrink-0 place-items-center rounded-[15px] bg-yzm-kart"
          aria-hidden
        >
          <KatalogSimgesi anahtar="🧰" />
        </span>
      </header>

      {/* Süzgeç çipleri kaldırıldı: dört başlık zaten ekranda görünüyor ve
          süzmek listeyi kısaltmaktan çok kaydırmayı yerinden ediyordu. */}
      {/* Yatay tablette dört bölüm iki sütuna akıyor (`tablet-sutunlar`). */}
      {duzen ? (
        <AracOnizleme duzen={duzen} onKartAc={onKartAc} bolumler={bolumler} />
      ) : (
      <div className="tablet-sutunlar mt-5 space-y-5">
        {bolumler.map(({ baslik, ipucu, renk, kartlar }) => (
          <section key={baslik}>
            <div className="mb-2 flex items-baseline justify-between gap-3 px-1.5">
              <h2 className="text-[11.5px] font-extrabold tracking-[0.09em] text-muted-foreground uppercase">
                {baslik}
              </h2>
              {ipucu && (
                <span className="shrink-0 text-[12px] font-medium text-muted-foreground/70">
                  {ipucu}
                </span>
              )}
            </div>

            {/* Bölümün satırları tek kartın içinde: her satır ayrı kart olsaydı
                bir düzine gölge alt alta dizilir, ekran huzursuz olurdu. */}
            <ul className="golge-kart overflow-hidden rounded-[22px] bg-card">
              {kartlar.map((kart) => (
                <li key={kart.id} className="border-t border-border first:border-t-0">
                  <AracSatiri
                    kart={kart}
                    renk={renk ?? kart.renk}
                    onAc={() => onKartAc(kart.id)}
                  />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      )}
    </div>
  )
}

/**
 * Tek satır: pastel simge kutusu, ad ve sağda ok.
 *
 * Adın altında bir açıklama satırı vardı ("Sayaçlı çalışma seansı");
 * kullanıcı kaldırdı — araçların adı zaten ne olduklarını söylüyor ve bölüm
 * başlığının yanındaki ipucu kalan boşluğu dolduruyor.
 */
function AracSatiri({
  kart,
  renk,
  onAc,
}: {
  kart: KartTanimi
  renk: KartRengi
  onAc: () => void
}) {
  const { ad, ikon } = kart

  return (
    <button
      type="button"
      data-tanitim={`arac-${kart.id}`}
      onClick={onAc}
      className="flex w-full items-center gap-3 px-3.5 py-3 text-left transition active:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
    >
      <span
        className={cn(
          'grid size-[42px] shrink-0 place-items-center rounded-full',
          RENK_SINIFI[renk],
        )}
        aria-hidden
      >
        <KatalogSimgesi anahtar={ikon} />
      </span>

      <span className="min-w-0 flex-1">
        <span className="block font-display text-[16px] leading-tight font-extrabold tracking-tight">
          {ad}
        </span>
      </span>

      <span className="shrink-0 text-muted-foreground/50" aria-hidden>
        <OkSimgesi boyut={18} />
      </span>
    </button>
  )
}

function OkSimgesi({ boyut }: { boyut: number }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={boyut}
      height={boyut}
      fill="none"
      stroke="currentColor"
      strokeWidth={2.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="m9 5 7 7-7 7" />
    </svg>
  )
}

/** Bölümde yazan kimlikleri kart tanımlarına çevirir; tanımı olmayanı atlar. */
function kartlariBul(idler: Ekran[]): KartTanimi[] {
  return idler
    .map((id) => KARTLAR.find((k) => k.id === id))
    .filter((k): k is KartTanimi => k !== undefined)
}

type Duzen = '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8'
type OnizlemeBolumu = { baslik: string; renk?: KartRengi; kartlar: KartTanimi[] }

function AracOnizleme({ duzen, onKartAc, bolumler }: {
  duzen: Duzen
  onKartAc: (ekran: Ekran) => void
  bolumler: OnizlemeBolumu[]
}) {
  if (duzen === '6' || duzen === '7' || duzen === '8') {
    return <AracAkislari duzen={duzen} bolumler={bolumler} onKartAc={onKartAc} />
  }
  const kartlar = bolumler.flatMap(({ kartlar, renk }) => kartlar.map((kart) => ({ kart, renk: renk ?? kart.renk })))
  const ondekiKimlikler: Ekran[] = ['pomodoro', 'deneme', 'yanlis-banka']
  const eylemler = ['Çalışmaya başla', 'Sınav sonucuna bak', 'Okulu takip et', 'İlerlemeni gör']
  const kart = ({ kart, renk }: (typeof kartlar)[number], bicim: 'dikey' | 'yatay' | 'buyuk' | 'serit' = 'dikey', vurgu = false) => (
    <button
      key={kart.id}
      type="button"
      data-tanitim={`arac-${kart.id}`}
      onClick={() => onKartAc(kart.id)}
      className={cn(
        'flex min-w-0 items-center justify-center gap-1.5 px-1.5 py-2 font-display font-extrabold leading-tight transition active:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring',
        bicim !== 'serit' && 'golge-kart rounded-[18px] border border-border bg-card',
        bicim === 'dikey' && 'min-h-[84px] flex-col text-center text-sm',
        bicim === 'yatay' && 'min-h-[58px] justify-start gap-2 px-2 text-left text-sm',
        bicim === 'buyuk' && 'row-span-2 min-h-[124px] flex-col items-start justify-between p-3 text-left text-base',
        bicim === 'serit' && 'min-h-[69px] flex-col text-center text-[13px]',
        vurgu && 'bg-primary-soft',
      )}
    >
      <span aria-hidden className={cn('grid size-8 shrink-0 place-items-center rounded-full', RENK_SINIFI[renk])}>
        <KatalogSimgesi anahtar={kart.ikon} />
      </span>
      <span className="min-w-0 break-words">{kart.ad}</span>
    </button>
  )
  const ondekiler = ondekiKimlikler.flatMap((id) => kartlar.filter(({ kart }) => kart.id === id))
  const seritler = bolumler.flatMap((bolum) =>
    Array.from({ length: Math.ceil(bolum.kartlar.length / 3) }, (_, sira) => ({
      ...bolum,
      kartlar: bolum.kartlar.slice(sira * 3, sira * 3 + 3),
    })),
  )

  return (
    <div className="mt-5" data-arac-duzeni={duzen}>
      {duzen === '1' && <div className="grid grid-cols-3 gap-2">{kartlar.map((og) => kart(og))}</div>}
      {duzen === '2' && <div className="grid grid-cols-2 gap-2">{kartlar.map((og) => kart(og, 'yatay'))}</div>}
      {duzen === '3' && (
        <>
          <div className="mb-3 grid grid-cols-2 gap-2">
            {ondekiler.map((og, sira) => kart(og, sira === 0 ? 'buyuk' : 'yatay', sira === 0))}
          </div>
          <div className="grid grid-cols-3 gap-2">
            {kartlar.filter(({ kart }) => !ondekiKimlikler.includes(kart.id)).map((og) => kart(og))}
          </div>
        </>
      )}
      {duzen === '4' && (
        <div className="space-y-2.5">
          {bolumler.filter((bolum) => bolum.kartlar.length > 0).map((bolum) => (
            <section key={bolum.baslik} className="golge-kart rounded-[22px] border border-border bg-card px-2.5 pt-2 pb-1">
              <h2 className="px-1 text-sm font-extrabold">{eylemler[bolumler.indexOf(bolum)] ?? bolum.baslik}</h2>
              <div className={cn('grid', bolum.kartlar.length === 2 ? 'grid-cols-2' : 'grid-cols-3')}>
                {bolum.kartlar.map((oge) => kart({ kart: oge, renk: bolum.renk ?? oge.renk }, 'serit'))}
              </div>
            </section>
          ))}
        </div>
      )}
      {duzen === '5' && (
        <div className="grid grid-cols-2 gap-2.5">
          {seritler.map((bolum, sira) => (
            <section
              key={`${bolum.baslik}-${sira}`}
              aria-label={bolum.baslik}
              className={cn('golge-kart flex rounded-[22px] border border-border py-1', RENK_SINIFI[bolum.renk ?? 'mavi'], bolum.kartlar.length !== 2 && 'col-span-2')}
            >
              {bolum.kartlar.map((oge) => (
                <div key={oge.id} className="min-w-0 flex-1 border-border not-first:border-s [&>button]:w-full">
                  {kart({ kart: oge, renk: bolum.renk ?? oge.renk }, 'serit')}
                </div>
              ))}
            </section>
          ))}
        </div>
      )}
    </div>
  )
}

const ARAC_ACIKLAMALARI: Partial<Record<Ekran, string>> = {
  pomodoro: 'Odaklanmak için süre tut',
  soru: 'Bugün çözdüğün soruları kaydet',
  'soru-bankasi': 'Dersine göre soru çöz',
  'kaynak-takibi': 'Kitap ve kaynak ilerlemeni izle',
  'yanlis-banka': 'Yanlışlarını biriktir ve tekrar et',
  notlar: 'Yapacaklarını bir yere yaz',
  deneme: 'Netlerini kaydet ve karşılaştır',
  siralama: 'Sınav sıralamana bak',
  istatistik: 'Performansının değişimini gör',
  okul: 'Ders notlarını kaydet',
  devamsizlik: 'Okula gitmediğin günleri takip et',
  hedef: 'Üniversite ve bölüm hedefini belirle',
  rozetler: 'Kazandığın rozetlere bak',
}
const BOLUM_ISLEMLERI = [
  ['Çalışmaya başlamak', 'pomodoro', 'Sayaç, soru takibi ve tekrar'],
  ['Denememe bakmak', 'deneme', 'Net, sıralama ve değişim'],
  ['Okulu takip etmek', 'okul', 'Ders notu ve devamsızlık'],
  ['Hedefimi görmek', 'hedef', 'Hedef ve başarımlar'],
] as const

function AracAkislari({ duzen, bolumler, onKartAc }: {
  duzen: '6' | '7' | '8'
  bolumler: OnizlemeBolumu[]
  onKartAc: (id: Ekran) => void
}) {
  const [secim, sec] = useState<number | null>(duzen === '6' ? 0 : null)
  const sirali = bolumler.flatMap(({ kartlar }) => kartlar).sort((a, b) => a.ad.localeCompare(b.ad, 'tr'))
  const aktif = secim === null ? undefined : bolumler[secim]
  const satir = (kart: KartTanimi, aciklama = false) => (
    <button key={kart.id} type="button" data-tanitim={`arac-${kart.id}`}
      onClick={() => onKartAc(kart.id)}
      className="flex min-h-11 w-full items-center gap-2.5 border-b border-border px-1 py-2.5 text-left last:border-0 focus-visible:outline-2 focus-visible:outline-ring active:bg-muted">
      <span aria-hidden className={cn('grid size-8 shrink-0 place-items-center rounded-[11px]', RENK_SINIFI[kart.renk])}>
        <KatalogSimgesi anahtar={kart.ikon} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-display text-sm font-extrabold leading-tight">{kart.ad}</span>
        {aciklama && <span className="mt-0.5 block text-xs leading-snug text-muted-foreground">{ARAC_ACIKLAMALARI[kart.id]}</span>}
      </span>
      <span aria-hidden className="text-muted-foreground/60"><OkSimgesi boyut={14} /></span>
    </button>
  )

  if (duzen === '6') return (
    <div className="mt-6" data-arac-duzeni={duzen}>
      <div className="flex items-center justify-between border-b border-border pb-2">
        <h2 className="text-xs font-extrabold tracking-wider text-muted-foreground uppercase">Araç defteri</h2>
        <span className="text-xs font-bold text-muted-foreground">{sirali.length} araç</span>
      </div>
      <div className="mt-4 grid grid-cols-[92px_minmax(0,1fr)] gap-2.5">
        <div role="group" aria-label="Araç bölümleri" className="flex flex-col gap-2">
          {bolumler.map(({ baslik }, i) => (
            <button key={baslik} type="button" aria-pressed={secim === i} onClick={() => sec(i)}
              className={cn('min-h-12 break-words rounded-[12px] border px-1.5 text-center text-xs font-extrabold focus-visible:outline-2 focus-visible:outline-ring', secim === i ? 'border-primary/30 bg-primary-soft text-primary' : 'border-border bg-card text-muted-foreground')}>
              {baslik}
            </button>
          ))}
        </div>
        <section aria-label={aktif?.baslik} className="golge-kart min-w-0 rounded-[19px] border border-border bg-card px-2.5 py-1">
          {aktif?.kartlar.map((kart) => satir(kart, true))}
        </section>
      </div>
    </div>
  )

  if (duzen === '7') return (
    <div className="mt-7" data-arac-duzeni={duzen}>
      <section className="golge-kart rounded-[24px] border border-border bg-card px-4 pb-2 pt-4">
        {aktif ? (
          <>
            <button type="button" onClick={() => sec(null)} className="mb-2 min-h-11 text-sm font-extrabold text-primary focus-visible:outline-2 focus-visible:outline-ring">‹ Tüm işlemler</button>
            <h2 className="mb-2 font-display text-xl font-extrabold">{aktif.baslik}</h2>
            {aktif.kartlar.map((kart) => satir(kart, true))}
          </>
        ) : (
          <>
            <h2 className="font-display text-xl font-extrabold tracking-tight">Ne yapmak istiyorsun?</h2>
            <p className="mb-3 mt-1 text-sm text-muted-foreground">Yapacağın işi seç, ilgili araçlar açılsın.</p>
            {bolumler.map((bolum, i) => {
              const islem = BOLUM_ISLEMLERI[i]
              const temsilci = bolum.kartlar.find((kart) => kart.id === islem?.[1]) ?? bolum.kartlar[0]
              return <button key={bolum.baslik} type="button" onClick={() => sec(i)}
                className="flex min-h-16 w-full items-center gap-3 border-t border-border py-2 text-left focus-visible:outline-2 focus-visible:outline-ring active:bg-muted">
                {temsilci && <span aria-hidden className={cn('grid size-10 shrink-0 place-items-center rounded-[13px]', RENK_SINIFI[temsilci.renk])}><KatalogSimgesi anahtar={temsilci.ikon} /></span>}
                <span className="min-w-0 flex-1"><span className="block font-display text-sm font-extrabold">{islem?.[0] ?? bolum.baslik}</span><span className="block text-xs text-muted-foreground">{islem?.[2]}</span></span>
                <span aria-hidden className="text-muted-foreground/60"><OkSimgesi boyut={16} /></span>
              </button>
            })}
          </>
        )}
      </section>
    </div>
  )

  return (
    <div data-arac-duzeni={duzen} className="fixed inset-x-0 bottom-[calc(var(--guvenli-alt,0px)+68px)] z-10 mx-auto flex max-h-[min(72dvh,640px)] w-full max-w-lg flex-col overflow-hidden rounded-t-[30px] border border-border bg-card shadow-[0_-10px_36px_rgba(0,0,0,0.08)]">
      <header className="shrink-0 border-b border-border px-5 pb-3 pt-4">
        <p className="text-[11px] font-extrabold tracking-widest text-primary uppercase">Alfabetik dizin</p>
        <div className="mt-1 flex items-baseline justify-between gap-3">
          <h2 className="font-display text-xl font-extrabold">Bir araç aç</h2>
          <span className="text-xs font-bold text-muted-foreground">{sirali.length} araç</span>
        </div>
      </header>
      <div className="min-h-0 overflow-y-auto overscroll-contain px-5 pb-2">
        {sirali.map((kart) => satir(kart))}
      </div>
    </div>
  )
}
