'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Images,
  ImagePlus,
  Pencil,
  RotateCcw,
  Shuffle,
  SkipForward,
  Trash2,
  X,
} from 'lucide-react'
import type { YanlisSoru } from '@/lib/types'
import {
  bankaOzeti,
  bankaSuz,
  bekledigiGun,
  derslereGore,
  dersRengi,
  ESKI_SORU_GUNU,
  gecerliDers,
  tarihGruplari,
  yasEtiketi,
  type BankaSekmesi,
  type DersSayisi,
} from '@/lib/banka'
import { oksuzResimleriSil, resimSil, useResimUrl } from '@/lib/resim-depo'
import { cizimAnahtari } from '@/lib/cizim'
import {
  CizimAraclari,
  CizimliFotograf,
  useSoruCizimi,
} from '@/components/soru-cizimi'
import { YanlisSoruEklemeKatmani } from '@/components/yanlis-soru-ekle'
import { kaynaklaSuz, kayitliSoruDenemesi, soruDenemesi, soruResimAnahtarlari, soruSilmeSonrasiResimler, type SoruDenemesi, type SoruKaynagi } from '@/lib/yanlis-soru-kaynak'
import { useGeriKatmani } from '@/lib/geri'
import { tarihYaz } from '@/lib/hesap'
import { bugun, cn } from '@/lib/utils'
import { BaslikSatiri, BosDurum, Buton, Not, Onay } from '@/components/ui'
import { Rabi } from '@/components/maskot/rabi'

export function YanlisBankaEkrani({
  sorular,
  setSorular,
  sorulariKaydet,
  denemeler,
}: {
  sorular: YanlisSoru[]
  denemeler: SoruDenemesi[]
  setSorular: (guncelleyici: (onceki: YanlisSoru[]) => YanlisSoru[]) => void
  sorulariKaydet: (guncelleyici: (onceki: YanlisSoru[]) => YanlisSoru[]) => boolean
}) {
  const [sekme, setSekme] = useState<BankaSekmesi>('bekleyen')
  const [dersSuzgec, setDersSuzgec] = useState('')
  const [acikId, setAcikId] = useState<string | null>(null)
  // Karışık tekrarın sırası: karıştırılmış kimlikler ve kaçıncısında olunduğu.
  // Kimlik tutuluyor, soru değil — tekrar sürerken "Çözdüm" kaydı değiştiriyor.
  const [tekrar, setTekrar] = useState<{ sira: string[]; konum: number } | null>(null)
  // Çizim kaydedilince küçük karelerin çizimi yeniden okuması için sayaç:
  // anahtar değişmediği için `useResimUrl` kendiliğinden haberdar olmuyor.
  const [cizimSurumu, setCizimSurumu] = useState(0)
  const [eklemeAcik, setEklemeAcik] = useState(false)
  const [kaynak, setKaynak] = useState<SoruKaynagi>('hepsi')
  const [denemeSuzgec, setDenemeSuzgec] = useState('')
  const kaynaktakiler = useMemo(() => kaynaklaSuz(sorular, kaynak), [sorular, kaynak])
  const denemeSecenekleri = useMemo(() => {
    const adlar = new Map(denemeler.map((d) => [d.id, d]))
    const secenekler = new Map<string, SoruDenemesi>()
    for (const soru of kaynaktakiler) {
      const kayit = kayitliSoruDenemesi(soru)
      if (kayit) secenekler.set(kayit.id, adlar.get(kayit.id) ?? kayit)
    }
    return [...secenekler.values()].sort((a, b) => b.tarih.localeCompare(a.tarih))
  }, [kaynaktakiler, denemeler])
  const seciliDeneme = denemeSecenekleri.some((d) => d.id === denemeSuzgec) ? denemeSuzgec : ''
  const suzulmus = useMemo(() => kaynak === 'deneme' && seciliDeneme
    ? kaynaktakiler.filter((s) => s.deneme?.id === seciliDeneme)
    : kaynaktakiler, [kaynak, kaynaktakiler, seciliDeneme])
  const ozet = useMemo(() => bankaOzeti(suzulmus), [suzulmus])
  const sekmedekiler = useMemo(
    () => suzulmus.filter((s) => (sekme === 'cozulen' ? s.cozuldu : !s.cozuldu)),
    [suzulmus, sekme],
  )
  const dersler = useMemo(() => derslereGore(sekmedekiler), [sekmedekiler])
  const seciliDers = gecerliDers(dersSuzgec, dersler)
  const liste = useMemo(
    () => bankaSuz(suzulmus, { sekme, ders: seciliDers }),
    [suzulmus, sekme, seciliDers],
  )
  const bugunIso = bugun()
  const gruplar = useMemo(() => {
    if (kaynak !== 'deneme') return tarihGruplari(liste, bugunIso).map((g) => ({ ...g, id: g.baslik }))
    const sorularaGore = new Map<string, YanlisSoru[]>()
    for (const soru of liste) {
      if (!soru.deneme) continue
      const grup = sorularaGore.get(soru.deneme.id)
      if (grup) grup.push(soru)
      else sorularaGore.set(soru.deneme.id, [soru])
    }
    return denemeSecenekleri.flatMap((d) => {
      const eslesen = sorularaGore.get(d.id)
      return eslesen ? [{ id: d.id, baslik: `${d.ad} · ${tarihYaz(d.tarih)}`, sorular: eslesen }] : []
    })
  }, [liste, bugunIso, kaynak, denemeSecenekleri])
  const tekrardaki = tekrar ? sorular.find((s) => s.id === tekrar.sira[tekrar.konum]) : undefined
  const acik = tekrardaki ?? sorular.find((s) => s.id === acikId) ?? null

  const tekrarBaslat = () => {
    // Fisher–Yates: sıra her oturumda baştan karışıyor; ders ya da tarih
    // sırasıyla gelen tekrar, sıradaki soruyu tahmin ettirirdi.
    const sira = liste.map((s) => s.id)
    for (let i = sira.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[sira[i], sira[j]] = [sira[j], sira[i]]
    }
    setTekrar({ sira, konum: 0 })
  }
  const tekrarIlerle = () =>
    setTekrar((t) => (t && t.konum + 1 < t.sira.length ? { ...t, konum: t.konum + 1 } : null))
  const kapat = () => {
    setAcikId(null)
    setTekrar(null)
  }

  useGeriKatmani(acik !== null, kapat)

  // Kayıt silinip blob'u kalmış fotoğrafları bir kez temizle. Silme işleminin
  // ortasında uygulama kapanırsa öksüz blob kalabiliyor.
  useEffect(() => {
    // Çizimler de aynı depoda; listede olmasalardı öksüz sayılıp silinirlerdi.
    void oksuzResimleriSil(sorular.flatMap(soruResimAnahtarlari))
    // Yalnızca ekran ilk açıldığında: her değişimde çalışsa, kaydedilmeyi
    // bekleyen fotoğrafı da öksüz sayıp silerdi.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const sil = (soru: YanlisSoru) => {
    const anahtarlar = soruSilmeSonrasiResimler(soru.id, sorulariKaydet)
    if (anahtarlar === null) return false
    for (const id of anahtarlar) void resimSil(id)
    if (tekrar) tekrarIlerle()
    else setAcikId(null)
    return true
  }

  const cozulduDegistir = (soru: YanlisSoru) => {
    setSorular((onceki) =>
      onceki.map((s) => {
        if (s.id !== soru.id) return s
        const cozuldu = !s.cozuldu
        // İşareti kaldırınca tarih de siliniyor: kalsaydı soru "çözülmemiş"
        // görünürken haftalık özetin çözülenler sayısına girmeye devam ederdi.
        return { ...s, cozuldu, cozulmeTarihi: cozuldu ? bugun() : undefined }
      }),
    )
  }

  return (
    <div>
      <BaslikSatiri arac="yanlis-banka" baslik="Yanlış Soru Bankası" />

      <Buton className="mb-4 w-full" onClick={() => setEklemeAcik(true)}>
        <ImagePlus size={18} aria-hidden /> Yanlış soru ekle
      </Buton>
      {eklemeAcik && (
        <YanlisSoruEklemeKatmani
          denemeler={denemeler}
          sorulariKaydet={sorulariKaydet}
          onKapat={() => setEklemeAcik(false)}
          onEklendi={() => {
            setSekme('bekleyen')
            setKaynak('hepsi')
            setDersSuzgec('')
            setDenemeSuzgec('')
            setEklemeAcik(false)
          }}
        />
      )}

      {sorular.length === 0 ? (
        <BosDurum
          simge={<Rabi durum="normal" poz="buyutecli" boyut={96} />}
          baslik="Banka boş"
          aciklama="Çözemediğin bir soruyla karşılaşınca fotoğrafını çek. Rabi ders ders ayırıp saklar, sonra hepsine tek tek dönersin."
        />
      ) : (
        <>
          <div role="group" aria-label="Soru kaynağı" className="mb-3 flex gap-1 rounded-[14px] bg-muted p-1">
            {([['hepsi', 'Tümü'], ['ders', 'Dersler'], ['deneme', 'Denemeler']] as const).map(([k, ad]) => (
              <button key={k} type="button" aria-pressed={kaynak === k}
                className={cn('min-h-10 flex-1 rounded-[11px] px-2 text-sm font-extrabold',
                  kaynak === k ? 'bg-secili text-primary ring-1 ring-secili-kenar' : 'text-muted-foreground')}
                onClick={() => { setKaynak(k); setDenemeSuzgec(''); setDersSuzgec('') }}>
                {ad}
              </button>
            ))}
          </div>
          {kaynak === 'deneme' && denemeSecenekleri.length > 1 && (
            <select aria-label="Denemeye göre süz" value={seciliDeneme}
              onChange={(e) => { setDenemeSuzgec(e.target.value); setDersSuzgec('') }}
              className="mb-3 min-h-11 w-full rounded-xl border border-border bg-background px-3 text-sm">
              <option value="">Tüm denemeler</option>
              {denemeSecenekleri.map((d) => <option key={d.id} value={d.id}>{d.ad} · {tarihYaz(d.tarih)}</option>)}
            </select>
          )}
          <div className="mb-3 flex gap-1 rounded-[14px] bg-muted p-1" role="group" aria-label="Soru durumu">
            <SegmentDugmesi
              secili={sekme === 'bekleyen'}
              sayi={ozet.bekleyen}
              onClick={() => setSekme('bekleyen')}
            >
              Bekleyen
            </SegmentDugmesi>
            <SegmentDugmesi
              secili={sekme === 'cozulen'}
              sayi={ozet.cozulen}
              onClick={() => setSekme('cozulen')}
            >
              Çözdüklerim
            </SegmentDugmesi>
          </div>

          {dersler.length > 1 && (
            <DersCipleri
              dersler={dersler}
              secili={seciliDers}
              tumuSayi={sekmedekiler.length}
              onSec={setDersSuzgec}
            />
          )}

          {liste.length === 0 ? (
            <Not>
              {suzulmus.length === 0 ? 'Bu kaynaktan henüz soru eklenmedi.' : sekme === 'cozulen'
                ? 'Henüz çözdüğün soru yok. Bir soruyu açıp “Çözdüm” dersen buraya taşınır.'
                : 'Bu sekmede soru kalmadı — hepsini çözmüşsün.'}
            </Not>
          ) : (
            gruplar.map((grup) => (
              <section key={grup.id} className="mb-4">
                <div className="mx-0.5 mb-2 flex items-baseline justify-between">
                  <h2 className="text-[13px] font-extrabold">{grup.baslik}</h2>
                  <p className="rakam text-xs font-bold text-muted-foreground">
                    {grup.sorular.length} soru
                  </p>
                </div>
                <ul className="grid grid-cols-3 gap-2">
                  {grup.sorular.map((soru) => (
                    <li key={soru.id}>
                      <Kucuk
                        soru={soru}
                        cizimSurumu={cizimSurumu}
                        gun={bekledigiGun(soru.tarih, bugunIso)}
                        onAc={() => setAcikId(soru.id)}
                      />
                    </li>
                  ))}
                </ul>
              </section>
            ))
          )}

          {/* Karışık tekrar yalnızca bekleyenlerde: çözülenleri yeniden karıştırmak
              bankanın işi değil. Düğme alt menünün hemen üstüne yapışık, liste
              uzadıkça kaydırmanın sonuna gitmesin. */}
          {sekme === 'bekleyen' && liste.length > 0 && (
            <div className="sticky bottom-[calc(5.25rem+var(--guvenli-alt))] pt-2 tablet:bottom-[calc(1rem+var(--guvenli-alt))]">
              <button
                type="button"
                onClick={tekrarBaslat}
                className="flex h-[50px] w-full items-center justify-center gap-2.5 rounded-2xl bg-ters text-[15px] font-extrabold text-ters-yazi shadow-[0_10px_24px_rgba(27,26,25,0.25)] active:scale-[0.98]"
              >
                <Shuffle size={18} aria-hidden />
                Karışık tekrar
                <span className="rakam font-bold opacity-70">· {liste.length} soru</span>
              </button>
            </div>
          )}
        </>
      )}

      {acik && (
        <Goruntuleyici
          key={acik.id}
          soru={acik}
          deneme={soruDenemesi(acik, denemeler)}
          tekrar={tekrar ? { konum: tekrar.konum, toplam: tekrar.sira.length } : undefined}
          onKapat={kapat}
          onGec={tekrarIlerle}
          onCozuldu={() => cozulduDegistir(acik)}
          onSil={() => sil(acik)}
          onCizimKaydedildi={() => setCizimSurumu((s) => s + 1)}
        />
      )}
    </div>
  )
}

function SegmentDugmesi({
  secili,
  sayi,
  onClick,
  children,
}: {
  secili: boolean
  sayi: number
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      aria-pressed={secili}
      onClick={onClick}
      className={cn(
        'flex h-10 min-w-0 flex-1 items-center justify-center gap-2 rounded-[11px] text-sm font-extrabold transition-[background-color,box-shadow] duration-200',
        secili
          ? 'bg-secili text-primary shadow-[0_1px_3px_rgba(27,26,25,0.12),0_1px_1px_rgba(27,26,25,0.04)] ring-1 ring-secili-kenar'
          : 'text-muted-foreground',
      )}
    >
      {children}
      <span
        className={cn(
          'rakam inline-flex h-[22px] min-w-[22px] items-center justify-center rounded-full px-1.5 text-xs',
          secili ? 'bg-primary-soft text-primary' : 'bg-foreground/[0.07] text-muted-foreground',
        )}
      >
        {sayi}
      </span>
    </button>
  )
}

/** Ders renginin üç tonu; ailesi olmayan ders nötr çiziliyor. */
function renkler(ders: string) {
  const aile = dersRengi(ders)
  if (!aile) {
    return { zemin: 'var(--muted)', kenar: 'var(--border)', koyu: 'var(--muted-foreground)', dolgu: 'var(--ters)' }
  }
  return {
    zemin: `var(--konu-${aile})`,
    kenar: `var(--konu-${aile}-kenar)`,
    koyu: `var(--konu-${aile}-koyu)`,
    // Seçili çipin zemini: koyu temada `-koyu` yazı için açılıyor.
    dolgu: `var(--konu-${aile}-dolgu)`,
  }
}

/**
 * Tek satır, yatay kayan ders çipleri. Sarmalansaydı sekiz derste üç satır
 * olup kareleri aşağı itiyordu. Kenardaki oklar kaydırmanın varlığını
 * söylüyor — dokunmatikte kaydırma çubuğu görünmüyor ve sağda kesilen çip
 * listenin bittiği yer gibi okunuyordu.
 */
function DersCipleri({
  dersler,
  secili,
  tumuSayi,
  onSec,
}: {
  dersler: DersSayisi[]
  secili: string
  tumuSayi: number
  onSec: (ders: string) => void
}) {
  const kutu = useRef<HTMLDivElement>(null)
  const [sol, setSol] = useState(false)
  const [sag, setSag] = useState(false)

  const olc = () => {
    const el = kutu.current
    if (!el) return
    setSol(el.scrollLeft > 4)
    setSag(el.scrollLeft < el.scrollWidth - el.clientWidth - 4)
  }
  // Ders sayısı değişince taşma da değişiyor; ilk ölçüm de burada.
  useEffect(olc, [dersler])

  const kaydir = (fark: number) => kutu.current?.scrollBy({ left: fark, behavior: 'smooth' })

  const cip = (ad: string, sayi: number | null, deger: string) => {
    const acik = secili === deger
    const r = deger === '' ? null : renkler(deger)
    const stil: React.CSSProperties = r
      ? acik
        ? { borderColor: r.dolgu, background: r.dolgu, color: 'white' }
        : { borderColor: r.kenar, background: r.zemin, color: r.koyu }
      : acik
        ? { borderColor: 'var(--ters)', background: 'var(--ters)', color: 'var(--ters-yazi)' }
        : { borderColor: 'var(--border)', background: 'var(--card)', color: 'var(--muted-foreground)' }
    const nokta = acik ? 'white' : r ? r.koyu : 'var(--nokta-pasif)'
    return (
      <button
        key={deger || 'tumu'}
        type="button"
        aria-pressed={acik}
        onClick={() => onSec(deger)}
        style={stil}
        className="flex h-[34px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[11px] border-[1.5px] px-3 text-[13px] font-bold"
      >
        <span className="size-2 rounded-full" style={{ background: nokta }} aria-hidden />
        {ad}
        {sayi !== null && <span className="rakam">{sayi}</span>}
      </button>
    )
  }

  const ok = (yon: 'sol' | 'sag') => (
    <div
      className={cn(
        'pointer-events-none absolute inset-y-0 flex w-16 items-center',
        yon === 'sol'
          ? 'left-0 justify-start bg-gradient-to-l from-background/0 to-background to-55% pl-3'
          : 'right-0 justify-end bg-gradient-to-r from-background/0 to-background to-55% pr-3',
      )}
    >
      <button
        type="button"
        onClick={() => kaydir(yon === 'sol' ? -140 : 140)}
        aria-label={yon === 'sol' ? 'Önceki dersleri göster' : 'Diğer dersleri göster'}
        className="pointer-events-auto flex size-[30px] items-center justify-center rounded-[9px] border border-border bg-card text-muted-foreground shadow-[0_2px_6px_rgba(27,26,25,0.08)] active:scale-95"
      >
        {yon === 'sol' ? (
          <ChevronLeft size={16} strokeWidth={2.4} aria-hidden />
        ) : (
          <ChevronRight size={16} strokeWidth={2.4} aria-hidden />
        )}
      </button>
    </div>
  )

  return (
    <div className="relative -mx-4 mb-3.5">
      <div
        ref={kutu}
        onScroll={olc}
        className="flex gap-1.5 overflow-x-auto pl-4 pr-[52px] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {cip('Tümü', secili === '' ? tumuSayi : null, '')}
        {dersler.map((d) => cip(d.ders, d.sayi, d.ders))}
      </div>
      {sol && ok('sol')}
      {sag && ok('sag')}
    </div>
  )
}

/**
 * Galeri karesi. Görüntü IndexedDB'den geldiği için bir an boş kalabilir;
 * o arada dersin renginde çizgili bir zemin duruyor.
 */
function Kucuk({
  soru,
  gun,
  cizimSurumu,
  onAc,
}: {
  soru: YanlisSoru
  gun: number
  cizimSurumu: number
  onAc: () => void
}) {
  const url = useResimUrl(soru.resimId)
  const cizim = useResimUrl(cizimAnahtari(soru.resimId), cizimSurumu)
  const r = renkler(soru.ders)
  const eski = gun >= ESKI_SORU_GUNU

  return (
    <button
      type="button"
      onClick={onAc}
      className="relative block aspect-square w-full overflow-hidden rounded-[14px] border text-left"
      style={{
        borderColor: r.kenar,
        background: `repeating-linear-gradient(135deg, ${r.zemin} 0 7px, ${r.kenar} 7px 8px)`,
      }}
    >
      {url ? (
        // Fotoğraf IndexedDB'den geliyor; next/image statik dışa aktarımda
        // blob adreslerini işleyemez.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt={soru.ders} className="h-full w-full object-cover" />
      ) : (
        <span className="flex h-full items-center justify-center opacity-70" style={{ color: r.koyu }}>
          <Images size={20} aria-hidden />
        </span>
      )}
      {url && cizim && (
        // Çizim fotoğrafla aynı en-boy oranında; `object-cover` ikisini aynı yerden kırpıyor.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={cizim} alt="" className="absolute inset-0 h-full w-full object-cover" />
      )}
      <span className="absolute inset-x-0 bottom-0 flex flex-col bg-gradient-to-t from-black/70 to-transparent px-[7px] pb-1.5 pt-[18px] text-white">
        <span className="truncate text-[11px] font-extrabold leading-tight">{soru.ders}</span>
        {soru.konu && (
          <span className="truncate text-[10px] font-medium leading-tight opacity-85">
            {soru.konu}
          </span>
        )}
      </span>
      <span className="absolute inset-y-0 left-0 w-1" style={{ background: r.koyu }} aria-hidden />
      {soru.cozuldu ? (
        <span className="absolute right-[5px] top-[5px] rounded-full bg-success-dolu p-1 text-white">
          <Check size={11} strokeWidth={2.4} aria-hidden />
        </span>
      ) : (
        // Kaç gündür beklediği: bir haftayı geçen soru kırmızıya dönüyor,
        // bankanın en çok unutulan köşesi o.
        <span
          className={cn(
            'rakam absolute right-[5px] top-[5px] rounded-full px-1.5 py-0.5 text-[10px] font-extrabold',
            eski ? 'bg-danger-dolu text-white' : 'bg-white/90 text-karartma',
          )}
        >
          {yasEtiketi(gun)}
        </span>
      )}
    </button>
  )
}

/** Tam ekran görüntüleyici. */
function Goruntuleyici({
  soru,
  deneme,
  tekrar,
  onKapat,
  onGec,
  onCozuldu,
  onSil,
  onCizimKaydedildi,
}: {
  soru: YanlisSoru
  deneme?: SoruDenemesi
  onCizimKaydedildi: () => void
  /** Karışık tekrar sürüyorsa kaçıncı soruda olunduğu. */
  tekrar?: { konum: number; toplam: number }
  onKapat: () => void
  onGec: () => void
  onCozuldu: () => void
  onSil: () => boolean
}) {
  const [cozumAcik, setCozumAcik] = useState(false)
  const resimId = cozumAcik && soru.cozumResimId ? soru.cozumResimId : soru.resimId
  const url = useResimUrl(resimId)
  const [silmeAcik, setSilmeAcik] = useState(false)
  const [silmeHatasi, setSilmeHatasi] = useState(false)
  const cizim = useSoruCizimi(resimId, onCizimKaydedildi)
  // Geri tuşu çizimi kaydedip çizimden çıkıyor, atmıyor: yanlışlıkla
  // basılan geri, çizilen her şeyi sessizce silerdi. Atmak için "Vazgeç" var.
  useGeriKatmani(cizim.ciziyor, () => void cizim.kaydet())

  return (
    // Tam ekran katman: uygulamanın geri kalanı `max-w-md` olduğu için iç sütun
    // da öyle tutuluyor, yoksa geniş ekranda düğmeler kenarlara savruluyor.
    <div className="tam-katman-girisi guvenli-ust guvenli-alt fixed inset-0 z-50 flex flex-col items-center bg-black">
      <div className="flex w-full max-w-md items-center justify-between px-4 py-3 text-white">
        <div className="min-w-0">
          {tekrar && (
            <p className="rakam text-xs font-bold text-white/60">
              Karışık tekrar · {tekrar.konum + 1}/{tekrar.toplam}
            </p>
          )}
          <p className="truncate font-medium">{soru.ders}</p>
          <p className="truncate text-xs text-white/60">
            {tarihYaz(soru.tarih)}
            {soru.konu ? ` · ${soru.konu}` : ''}
          </p>
          {deneme && <p className="truncate text-xs text-white/80">Deneme: {deneme.ad}</p>}
        </div>
        {/* Çizerken kapatma yok: çıkışın iki yolu Vazgeç ve Kaydet, araç
            çubuğunun hemen üstünde. */}
        {!cizim.ciziyor && (
          <button
            type="button"
            onClick={onKapat}
            aria-label="Kapat"
            className="-mr-2 rounded-full p-2 text-white/80 active:bg-white/10"
          >
            <X size={22} aria-hidden />
          </button>
        )}
      </div>

      {!cizim.ciziyor && soru.cozumResimId && (
        <div role="group" aria-label="Fotoğraf türü" className="flex w-full max-w-md gap-2 px-4 pb-2">
          <Buton className="flex-1" bicim={cozumAcik ? 'ikincil' : 'birincil'} aria-pressed={!cozumAcik}
            onClick={() => setCozumAcik(false)}>Soru</Buton>
          <Buton className="flex-1" bicim={cozumAcik ? 'birincil' : 'ikincil'} aria-pressed={cozumAcik}
            onClick={() => setCozumAcik(true)}>Çözüm</Buton>
        </div>
      )}
      {soru.yalnizCozum && <p className="w-full max-w-md px-4 pb-2 text-sm text-white/80">Çözümlü fotoğraf</p>}

      <div className={cn(
        'relative flex min-h-0 w-full max-w-md flex-1 items-center justify-center px-3',
        cizim.kaydediliyor && 'pointer-events-none',
      )}>
        {url ? (
          <CizimliFotograf key={resimId} url={url} alt={cozumAcik || soru.yalnizCozum ? `${soru.ders} çözümü` : soru.konu ?? soru.ders} cizim={cizim.yuzey} />
        ) : (
          <p className="text-sm text-white/60">Fotoğraf yüklenemedi.</p>
        )}
      </div>

      {soru.not && !cizim.ciziyor && (
        <p className="w-full max-w-md px-4 pt-3 text-sm leading-relaxed text-white/80">
          {soru.not}
        </p>
      )}

      {cizim.ciziyor ? (
        <div className="flex w-full max-w-md flex-col gap-2 px-4 pb-6 pt-3">
          {/* Vazgeç/Kaydet araç çubuğunun hemen üstünde, tam genişlikte: üst
              köşedeki küçük düğmeler başparmaktan uzaktı ve çizim bitince göz
              zaten alttaki araçlarda. */}
          {cizim.kayitHatasi && <p role="alert" className="text-sm text-white">{cizim.kayitHatasi}</p>}
          <div className="flex gap-2" aria-busy={cizim.kaydediliyor}>
            <Buton bicim="ikincil" className="flex-1" disabled={cizim.kaydediliyor} onClick={cizim.vazgec}>
              Vazgeç
            </Buton>
            <Buton className="flex-1" disabled={cizim.kaydediliyor} onClick={() => void cizim.kaydet()}>
              <Check size={18} aria-hidden />
              {cizim.kaydediliyor ? 'Kaydediliyor…' : 'Kaydet'}
            </Buton>
          </div>
          <fieldset disabled={cizim.kaydediliyor} className="min-w-0">
            <CizimAraclari cizim={cizim} />
          </fieldset>
        </div>
      ) : (
        <>
          {cizim.okumaHatasi && (
            <div className="flex w-full max-w-md items-center gap-2 px-4 text-sm text-white">
              <p role="status" className="flex-1">Önceki çizim yüklenemedi. Düzenleme kapalı.</p>
              <Buton bicim="ikincil" onClick={cizim.yenidenOku}>Tekrar yükle</Buton>
            </div>
          )}
          <div className="flex w-full max-w-md gap-2 px-4 pb-6 pt-3">
            <Buton
              bicim="tehlike"
              boy="simge"
              onClick={() => setSilmeAcik(true)}
              aria-label="Soruyu sil"
            >
              <Trash2 size={18} aria-hidden />
            </Buton>
            <Buton
              className="flex-1"
              bicim={soru.cozuldu ? 'ikincil' : 'birincil'}
              onClick={() => {
                onCozuldu()
                // Tekrarda "Çözdüm" sıradakine geçiyor; her soruda pencereyi
                // kapatıp yeniden açtırmak tekrarı bölerdi.
                if (tekrar) onGec()
                else onKapat()
              }}
            >
              {soru.cozuldu ? (
                <>
                  <RotateCcw size={18} aria-hidden />
                  Hâlâ takıldım
                </>
              ) : (
                <>
                  <Check size={18} aria-hidden />
                  Çözdüm
                </>
              )}
            </Buton>
            {/* Kalem Çözdüm ile Geç'in arasında, aynı satırda. Bir süre
                fotoğrafın altında kendi satırında duruyordu; o satır düğmeleri
                aşağı itiyor ve başparmaktan uzak, sağ köşede kalıyordu.
                Çözdüm esnek genişlikte, yer açmak için kendiliğinden kısalıyor. */}
            {url && (
              <Buton bicim="ikincil" boy="simge" disabled={!cizim.tabanHazir} onClick={cizim.basla} aria-label="Fotoğrafın üstüne çiz">
                <Pencil size={18} aria-hidden />
              </Buton>
            )}
            {tekrar && (
              <Buton bicim="ikincil" boy="simge" onClick={onGec} aria-label="Sıradaki soru">
                <SkipForward size={18} aria-hidden />
              </Buton>
            )}
          </div>
        </>
      )}

      <Onay
        acik={silmeAcik}
        baslik="Soru silinsin mi?"
        onaydanSonraKapat={false}
        aciklama={silmeHatasi ? "Soru silinemedi. Lütfen yeniden dene." : "Fotoğraflar ve not kalıcı olarak silinir."}
        onOnayla={() => {
          if (!onSil()) setSilmeHatasi(true)
          else setSilmeAcik(false)
        }}
        onIptal={() => {
          setSilmeHatasi(false)
          setSilmeAcik(false)
        }}
      />
    </div>
  )
}
