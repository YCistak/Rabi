'use client'

import { useMemo, useState } from 'react'
import { AlertTriangle, ChevronRight, Target } from 'lucide-react'
import type { Ayarlar, Devamsizlik, GunlukKayit, Hedef, Sablon, SoruKaydi } from '@/lib/types'
import { dersYilininKayitlari, dersToplamlari, devamsizlikOzeti, gunOzeti } from '@/lib/hesap'
import { dersRengi } from '@/lib/banka'
import { bugun, cn } from '@/lib/utils'
import { gunuYerVarMi, type Gorev, type GorevDuzeni } from '@/lib/yapilacaklar'
import { siraYaz } from '@/lib/siralama'
import { AYLIK_OZET_ACIK, AYLIK_OZET_EN_AZ_ETKIN_GUN, gunDe } from '@/lib/ozet'
import { KARTLAR, type Ekran, type KartRengi } from '@/lib/gezinme'
import { kisayollar } from '@/lib/son-kullanilan'
import { doluDersler, oyunlarinDersleri, type DersId } from '@/lib/oyunlar/tanim'
import { Halka, Kart, kartGirisi, Not, Onay } from '@/components/ui'
import { AnaGorevler } from '@/components/ana-gorevler'
import { EklemeSayfasi } from '@/components/ekranlar/yapilacaklar'
import { AnlatCubugu } from '@/components/anlat-cubugu'
import { GeriSayim } from '@/components/geri-sayim'
import { SesliGirisSayfasi } from '@/components/sesli-giris'
import { Rabi } from '@/components/maskot/rabi'
import { type PomodoroHali } from '@/lib/ana-maskot'
import { anaBaslik } from '@/lib/ana-baslik'
import { geriSayim } from '@/lib/sinav-tarihi'

/** Kutucuk yüzleri — `KARTLAR`'daki aile adları tema değişkenlerine bağlanıyor. */
const KUTUCUK_RENGI: Record<KartRengi, string> = {
  mavi: 'bg-primary-soft text-primary',
  pembe: 'bg-yzm-kart text-yzm-koyu',
  krem: 'bg-isl-kart text-isl-koyu',
  nane: 'bg-success-soft text-success',
  lavanta: 'bg-edb-kart text-edb-koyu',
  deniz: 'bg-trh-kart text-trh-koyu',
}

/**
 * Ders kutucuklarının zemini.
 *
 * Kutucuklar bir süre **oyunları** gösteriyordu ve adları ekranın en dar
 * yerinde okunmuyordu: "Anlatım Bozukluğu" ile "Canlıları Sınıflandır" 64
 * piksellik bir kutunun altında üç satıra iniyordu. Dahası dokunuş zaten
 * oyunu açmıyor, Oyunlar sekmesini açıyordu — yani kutucuk gidilecek yerin
 * adını değil, orada bulunabilecek bir şeyin adını yazıyordu. Artık kutucuk
 * dersin kendisi: adı kısa, dokunuşun karşılığı da tam olarak o dersin
 * ızgarası.
 *
 * Renk konu haritasındaki dersin rengi (`--konu-<ders>`) — "renk derse
 * aittir" kuralının doğrudan karşılığı. Sınıflar Tailwind'in taramasına takılsın diye tam yazılı.
 */
const DERS_RENGI: Record<DersId, string> = {
  turkce: 'bg-konu-turkce',
  matematik: 'bg-konu-matematik',
  cografya: 'bg-konu-cografya',
  tarih: 'bg-konu-tarih',
  biyoloji: 'bg-konu-biyoloji',
  kimya: 'bg-konu-kimya',
}

/** Ana sayfada zaten kartı olan araçlar; telefondaki kısayol satırında tekrar etmesin. */
const SAYFADA_OLANLAR = new Set<Ekran>(['soru', 'notlar', 'hedef'])

export function AnaSayfa({
  ayarlar,
  gunlukKayitlar,
  devamsizlik,
  hedef,
  guncelSiralama,
  bekleyenYanlis,
  sonDenemeTarihi,
  ozetHazir,
  ozetYetersiz,
  sonrakiOzet,
  onOzetAc,
  sonAraclar,
  sonOyunlar,
  onKartAc,
  onDahaGit,
  onOyunlaraGit,
  sablonlar,
  onSoruEkle,
  gorevler,
  onGorevIsaretle,
  onGorevEkle,
  gorevIzniIste,
  pomodoro,
  konuBitti,
  gorevlerBitti,
}: {
  ayarlar: Ayarlar
  gunlukKayitlar: GunlukKayit[]
  devamsizlik: Devamsizlik[]
  hedef: Hedef | null
  /** Son denemelerden çıkan tahmini sıralama; deneme yoksa null. */
  guncelSiralama: number | null
  /** Yanlış soru bankasında henüz çözülmemiş soru sayısı — günün hâli kartı için. */
  bekleyenYanlis: number
  /** En yeni denemenin tarihi; yoksa null. Günün hâli kartı için. */
  sonDenemeTarihi: string | null
  /** Konu Anlatımı'nda "bilmiyorum" denen kart sayısı — bölümün alt satırı. */
  /**
   * Biten ayın özeti izlenmeyi bekliyor mu.
   *
   * Bekliyorsa davet kartı sayfanın **en üstünde** ve renkli. Yeri tesadüf
   * değil: özet ayda bir gün doğuyor ve o gün açılmazsa bir daha çıkmıyor —
   * selamlamanın altına, Araçlar şeridinin arasına konsaydı görülmeden
   * kaydırılıp geçilirdi. Beklemiyorsa kart sayfanın **en altında** ve
   * pasif: kullanıcı özetin var olduğunu ve ne zaman geleceğini görsün.
   */
  ozetHazir: boolean
  /**
   * İşleyen Pomodoro aşaması; duraklatılmışsa ya da tur yoksa null. Başlıktaki
   * tavşan tur sürerken laptopta çalışıyor (`lib/ana-maskot.ts`).
   */
  pomodoro: PomodoroHali
  /** Bugün bir konu anlatımı bitirildi mi — başlıktaki tavşan için. */
  konuBitti: boolean
  /** Bugünün görevleri var ve hepsi işaretli mi — başlıktaki tavşan için. */
  gorevlerBitti: boolean
  /** Bugün ayın 1'i ama kapanan ay yedi etkin gün eşiğine ulaşmadı mı. */
  ozetYetersiz: boolean
  /** Bir sonraki özetin açılacağı gün, 'YYYY-AA-GG' — pasif kartın satırı. */
  sonrakiOzet: string
  onOzetAc: () => void
  /** En son açılan araçlar ve oynanan oyunlar — kısayol kutucuklarının sırası. */
  sonAraclar: string[]
  sonOyunlar: string[]
  onKartAc: (ekran: Ekran) => void
  /** "Araçlar" kutusunun sağındaki ok — kart menüsü sekmesini açar. */
  onDahaGit: () => void
  /**
   * Oyunlar sekmesini açar; ders verilirse doğrudan o dersin ızgarasıyla.
   *
   * Kutucuk dersin adını yazıyor ve dokunuşun karşılığı da o ders olmalı —
   * sekmenin başına düşen kullanıcı aynı seçimi bir kez daha yapıyordu.
   */
  onOyunlaraGit: (ders?: DersId) => void
  /** Sohbetin çözücüsü deneme adlarını tanısın diye. */
  sablonlar: Sablon[]
  /** Sohbette onaylanan soruları bugüne ekler; tanıtım turunda yok, kart açılmaz. */
  onSoruEkle?: (sorular: SoruKaydi[]) => void
  gorevler: Gorev[]
  /** Tanıtım turunda yok. */
  onGorevIsaretle?: (id: string) => void
  /** Formdaki görevi bugüne yazar; yazılamadıysa `false`. Tanıtım turunda yok. */
  onGorevEkle?: (duzen: GorevDuzeni) => boolean
  /** Saat girilince bildirim izni; ayar kapalıysa yok. */
  gorevIzniIste?: () => Promise<boolean | null>
}) {
  const tarih = bugun()

  const [sohbet, setSohbet] = useState<'yaz' | 'konus' | null>(null)
  const sohbetAc = (kip: 'yaz' | 'konus') => {
    if (onSoruEkle) setSohbet(kip)
  }

  const [gorevFormu, setGorevFormu] = useState(false)
  const [gorevHatasi, setGorevHatasi] = useState(false)

  const gosterilenAraclar = useMemo(
    () => kisayollar(KARTLAR, sonAraclar),
    [sonAraclar],
  )

  const telefonKisayollari = useMemo(
    () => kisayollar(KARTLAR.filter((k) => !SAYFADA_OLANLAR.has(k.id)), sonAraclar),
    [sonAraclar],
  )

  const dersler = useMemo(() => doluDersler(), [])
  /*
    Ders kutucuklarının geçmişi ayrı tutulmuyor, oynanan oyunlardan türetiliyor:
    ikinci bir "son açılan ders" listesi aynı bilgiyi ikinci kez saklamak olurdu
    ve oyunu açmakla dersi açmak aynı hareket.
  */
  const gosterilenDersler = useMemo(
    () => kisayollar(dersler, oyunlarinDersleri(sonOyunlar)),
    [dersler, sonOyunlar],
  )

  const bugunku = useMemo(
    () => gunOzeti(gunlukKayitlar.find((k) => k.tarih === tarih)),
    [gunlukKayitlar, tarih],
  )

  const bugunkuDersler = useMemo(
    () => dersToplamlari(gunlukKayitlar.find((k) => k.tarih === tarih)),
    [gunlukKayitlar, tarih],
  )

  // Yalnızca bu ders yılı: hak her eylülde sıfırlanıyor (devamsızlık ekranıyla aynı süzgeç).
  const devamsizlikDurumu = useMemo(
    () => devamsizlikOzeti(dersYilininKayitlari(devamsizlik)),
    [devamsizlik],
  )

  const kalanGun = geriSayim(tarih, ayarlar.buYilSinif).kalanGun
  /*
    Başlıktaki tavşan günü gösteriyor: kayıt yoksa geriniyor, çalışılıyorsa
    yazıyor, hedef tuttuysa kutluyor. Altındaki cümle aynı karardan
    çıkıyor, ikisi çelişemiyor (`lib/ana-baslik.ts`). Saat burada okunuyor
    çünkü karar fonksiyonu saf.
  */
  const { maskot, cumle: gununCumlesi } = anaBaslik({
    bugun: tarih,
    saat: new Date().getHours(),
    hedef: ayarlar.gunlukHedef,
    gunlukKayitlar,
    kalanGun,
    pomodoro,
    devamsizlikAsildi: devamsizlikDurumu.asildi,
    ozetHazir,
    sonDenemeTarihi,
    konuBitti,
    gorevlerBitti,
    bekleyenYanlis,
  })

  return (
    <>
    {/*
      Tablet düzeni (`tablet:`, telefonda hiçbiri eşleşmiyor): iki sütunlu
      ızgara. Üstte enine "Bugün" kahraman kartı (selam; altında yan yana
      geri sayım + hedef ve günlük hedef halkası + soru girme çubuğu), altında Araçlar
      ve Oyunlar, her biri dört kutucuk tek satır: yatayda yan yana,
      dikeyde alt alta (yan yana 310 piksele sıkışıp adlar kırılıyordu). Boylar
      telefondakine yakın; geniş ekran büyük yazıyla değil sütunla doluyor.
      Bir süre ızgara ekran boyunu dolduruyor, kartlar `flex-1` ile
      uzuyordu ve yazılar büyütülmüştü: kutucuklar ve halka devasa duruyordu
      (kullanıcı: "her şey kafam kadar").

      Telefonda sayfa kaydırmadan sığıyor (kullanıcı istedi): aralıklar
      telefonun boyuna göre (`kisa:` / `uzun:`). İçteki sarmalayıcı `gap`
      kullanıyor; `space-y` gizli bölüm için de boşluk bırakıyordu.
    */}
    <div
      className={cn(
        'space-y-2 uzun:flex uzun:min-h-[calc(100dvh-6.25rem-var(--guvenli-ust)-var(--guvenli-alt))] uzun:flex-col uzun:gap-2 uzun:space-y-0 kisa:space-y-1.5 tablet:grid tablet:gap-x-5 tablet:gap-y-4 tablet:space-y-0 yatay:grid-cols-2',
      )}
    >
      {ozetHazir && <OzetDaveti onAc={onOzetAc} />}

      {/* Kahraman: tablette enine tek kart, içindeki kartlar düzleşiyor;
          geri sayım ile günlük hedef yan yana. */}
      <div className="ana-kahraman space-y-2 kisa:space-y-1.5 tablet:col-span-full tablet:grid tablet:grid-cols-2 tablet:gap-x-5 tablet:gap-y-4 tablet:space-y-0 tablet:rounded-[28px] tablet:bg-card tablet:p-5 tablet:shadow-[var(--shadow-kart)]">
      {/* Selamlama — tasarımda ad sorulmuyor, kurulumda ad adımı yok. */}
      <header className="-mt-1.5 flex items-center gap-2.5 pr-0.5 pb-1 pl-2 tablet:mt-0 tablet:col-span-2 tablet:p-0 tablet:pl-1">
        {/* `key`: poz değişince öğe yeniden kuruluyor ve kısa bir solmayla
            geliyor (`ana-maskot-gecis`). Yerinde src değiştirmek bir kare
            boş görsel bırakıyordu. Poz tam boy ve kesilmiyor: bir süre 58
            piksellik baş kırpımlarıydı, kesik kenarlar pozdan poza bozuk
            duruyordu, kullanıcı kaldırttı. Tam boy 70 pikselin altında
            lekeye döndüğü için tavşan 84'e büyüdü; yazı sütunu ona göre
            dikeyde ortalanıyor (`items-center`).

            Tavşan sabit, 64 piksellik bir yuvanın ortasında: `-mx-2.5` 84'lük
            görselin iki yanından 10 piksel düşüyor (görseller ortalı, kenarları
            saydam). Yuva sabit olduğu için poz değişince yazı yerinden
            oynamıyor; 84'lük kutuya göre dizilince dar pozlarda (kitap okuyan)
            yazıyla arasında geniş boşluk kalıyordu. Bir süre yuva her pozun
            kendi genişliğindeydi; boşluk eşitlendi ama poz değişince yazı
            kayıyordu, kullanıcı sabit yuvayı seçti. Megafonlu gibi geniş pozlar
            yuvadan birkaç piksel taşıyor, `pl-2` onu karşılıyor. */}
        <span key={maskot.poz} className="ana-maskot-gecis -mx-2.5 flex shrink-0 kisa:-my-1.5 kisa:[zoom:.9]">
          <Rabi durum={maskot.durum} poz={maskot.poz} etiket={maskot.etiket} boyut={84} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-extrabold tracking-wide text-ikincil">Rabi</p>
          <h1 className="mt-px font-display text-[22px] leading-[1.15] font-extrabold tracking-tight text-balance tablet:text-[25px]">
            {/* Ad kurulumda boş bırakılmış olabilir; o zaman selamlama adsız
                kalıyor, "Merhaba  👋" gibi çift boşluk oluşmuyor. */}
            {ayarlar.ad ? `Merhaba ${ayarlar.ad} 👋` : 'Merhaba 👋'}
          </h1>
          {/* Günün hâli tek cümle; tavşanla aynı karardan (`lib/ana-baslik.ts`). Bir süre hedef
              kartının altında kendi kartıydı — maskot, "BUGÜN" etiketi,
              başlık, ikinci bir cümle ve ok; kullanıcı kartı kökten kaldırttı
              ve buraya tek bir cümle istedi. Hedef sıfırken cümle yok. */}
          {gununCumlesi && (
            <p className="mt-0.5 text-[13.5px] leading-snug font-semibold text-muted-foreground text-pretty tablet:mt-1 tablet:text-[14.5px]">
              {gununCumlesi}
            </p>
          )}
        </div>
      </header>

      {/* YKS geri sayımı — haftalık özet davetinin hemen altında, sayfanın en
          görünür yerinde. Kalan gün, sayfadaki her sayının bağlamı. Hedef
          özeti kartın içine, geri sayımın altına giriyor: ikisi de aynı soruya
          bakıyor, ayrı kartlarda dururken aralarındaki bağ kayboluyordu. */}
      <GeriSayim tarih={tarih} sinif={ayarlar.buYilSinif} kahraman>
        <HedefOzeti hedef={hedef} guncelSiralama={guncelSiralama} onAc={() => onKartAc('hedef')} />
      </GeriSayim>

      {/* Günlük hedef ve altında soru girme çubuğu, tek kartta: çözdüğünü
          yazdığın yer ile dolan halka aynı iş. Haftanın günleri burada
          yok (kullanıcı kaldırttı, 2026-12-17). */}
      <Kart data-tanitim="gunluk-hedef" className="px-4 py-3 uzun:py-2.5 tablet:flex tablet:flex-col tablet:justify-center tablet:rounded-[22px] tablet:bg-background/70 tablet:p-4">
        {/* Halka ve yanındaki satır tıklanabilir: karttaki sayı "bugün kaç soru
            çözdün" ve o sayıyı büyütmenin tek yolu soru takibi ekranı. Kartın
            tamamı değil yalnızca bu satır: altındaki çubuk sohbeti açıyor. */}
        <button
          type="button"
          onClick={() => onKartAc('soru')}
          className="flex w-full items-center gap-4 text-left yatay:gap-5 yatay:px-1"
        >
          {/* Halkanın içinde hedef ("/300") yazmıyor: hedef zaten yanda,
              "300 hedefin var" cümlesinde geçiyordu ve iki kez yazılınca göz
              hangisinin bugünkü sayı olduğunu ayırt edemiyordu. */}
          {/* Yatay tablette halka `zoom` ile biraz büyüyor (78 → ~94 px): boyutu
              piksel olarak `Halka`ya gidiyor, telefondaki 78 değişmesin. Bir
              süre 1,9 kattı, kartın yarısını kaplıyordu. */}
          <span className="yatay:[zoom:1.2]">
          <Halka deger={bugunku.toplam} hedef={ayarlar.gunlukHedef} boyut={78} kalinlik={8}>
            <span className="rakam font-display text-[23px] leading-none font-extrabold">
              {bugunku.toplam}
            </span>
            <span className="mt-1 text-[9.5px] font-extrabold uppercase tracking-[0.12em] text-muted-foreground">
              soru
            </span>
          </Halka>
          </span>

          {/* Başlık ve satırlar `span`: düğmenin içi yalnızca metin öğesi
              alıyor, `h2`/`p` orada geçersiz iç içe geçme oluyor. Görünüş
              `block` ile aynı kalıyor. */}
          <span className="min-w-0 flex-1 space-y-0.5">
            <span className="block font-display text-base leading-tight font-extrabold tracking-tight tablet:text-[17px]">
              Bugünkü soru hedefin
            </span>
            {/*
              Başlığın altındaki tek satır: ilerlemenin kendisi, "190/200".

              Yerinde iki cümle vardı ("200 hedefin var, 200 soru kaldı." ve bir
              teşvik satırı) ve ikisi de aynı sayıyı çevresinde dolaşarak
              anlatıyordu; halkanın içinde zaten duran sayıyı üçüncü kez yazan
              bir kart, okunmadan geçiliyordu. Kesirin okunacak yarısı payda
              değil pay: hedef bağlam, çözülen sayı haber.

              Hedef sıfırsa payda yazılmıyor — "12/0" bölme değil bozukluk gibi
              duruyor.

              Altında günden güne değişen bir teşvik cümlesi de vardı; kullanıcı
              kaldırttı (2026-12-17).

              Sayının ardındaki "soru" da kalktı: hemen üstünde "Bugünkü soru
              hedefin" yazıyor ve birimi ikinci kez söylemek kesiri okumayı
              yavaşlatıyordu.
            */}
            <span className="rakam block text-[19px] leading-tight font-extrabold tablet:mt-0.5 tablet:text-[22px]">
              {bugunku.toplam}
              {ayarlar.gunlukHedef > 0 && (
                <span className="text-[15px] font-bold text-muted-foreground tablet:text-[16px]">
                  /{ayarlar.gunlukHedef}
                </span>
              )}
            </span>
            {/* Sağ yanı boş kalıyordu: sayının hangi derslerden geldiği. En çok
                iki ders, gerisi tek satırda sayıyla; satır Soru Takibi'ni açıyor,
                hepsi orada. Tavşan sağ altta durduğu için genişlik sınırlı. */}
            {bugunkuDersler.slice(0, 2).map(({ ders, toplam }, sira) => {
              const aile = dersRengi(ders)
              return (
                <span key={ders} className="flex max-w-[165px] items-center gap-1.5 text-[12px] leading-[16px] font-bold text-muted-foreground max-[359px]:max-w-[92px]">
                  <span
                    aria-hidden
                    className="size-2 shrink-0 rounded-full bg-muted-foreground"
                    style={aile ? { background: `var(--konu-${aile}-dolgu)` } : undefined}
                  />
                  <span className="rakam text-foreground">{toplam}</span>
                  <span className="truncate">{ders}</span>
                  {sira === 1 && bugunkuDersler.length > 2 && (
                    <span className="shrink-0 font-extrabold text-primary">
                      +{bugunkuDersler.length - 2}<span className="max-[359px]:hidden"> ders</span>
                      <span className="max-[389px]:hidden"> daha</span>
                    </span>
                  )}
                </span>
              )
            })}
          </span>
        </button>

        <AnlatCubugu onYaz={() => sohbetAc('yaz')} onKonus={() => sohbetAc('konus')} />
      </Kart>
      </div>

      {/* Kahramanın altı: tablette sarmalayıcı ızgaraya karışıyor
          (`contents`), Araçlar ile Oyunlar yatayda yan yana (aynı boyda),
          dikeyde alt alta; uyarı ve özet iki sütunu birden kaplıyor. */}
      <div className="flex flex-col gap-2 uzun:-mb-1 uzun:flex-1 kisa:gap-1.5 tablet:contents">
      {/* Devamsızlık uyarısı — yalnızca gerektiğinde görünür */}
      {(devamsizlikDurumu.asildi || devamsizlikDurumu.uyari) && (
        <Not tur={devamsizlikDurumu.asildi ? 'tehlike' : 'uyari'} className="tablet:col-span-full">
          <span className="flex items-start gap-2">
            <AlertTriangle size={16} className="mt-0.5 shrink-0" aria-hidden />
            <span>
              {devamsizlikDurumu.asildi
                ? 'Devamsızlık hakkını aştın. Okul rehberliğiyle görüşmen gerekebilir.'
                : `Devamsızlık sınırına yaklaştın: özürlü ${devamsizlikDurumu.ozurluKalan}, özürsüz ${devamsizlikDurumu.ozursuzKalan} gün hakkın kaldı.`}
            </span>
          </span>
        </Not>
      )}

      {/* Ders haritasının ana sayfada girişi yok: alt menüde kendi sekmesi
          (Harita) var. Bir süre burada "Bilgi Kartları" başlıklı bir kart
          duruyordu; iki kapı aynı yere açılıyordu. */}
      {/* Soru hedefinin hemen altında: ikisi birlikte "bugün" (kullanıcı istedi). */}
      <AnaGorevler
        gorevler={gorevler}
        tarih={tarih}
        onIsaretle={onGorevIsaretle}
        onEkle={() => {
          // Gün doluysa form kaydedemezdi; listeyi gösteren ekran açılıyor.
          if (onGorevEkle && gunuYerVarMi(gorevler, tarih)) setGorevFormu(true)
          else onKartAc('notlar')
        }}
        onTumu={() => onKartAc('notlar')}
      />

      {/* Telefonda görevlerin altında kalan yer: satır boş yere göre uzuyor
          (`kisayol-satiri`), kısa telefonda hiç yok; sayfa kaymasın. */}
      <nav aria-label="Kısayollar" className="kisayol-satiri hidden uzun:flex">
        {telefonKisayollari.map(({ id, ad, ikon, renk }) => (
          <button
            key={id}
            type="button"
            onClick={() => onKartAc(id)}
            className={cn('kisayol transition active:scale-[0.97]', KUTUCUK_RENGI[renk], 'text-foreground')}
          >
            <span className="emoji leading-none" aria-hidden>{ikon}</span>
            <span className="line-clamp-2 min-w-0">{ad}</span>
          </button>
        ))}
      </nav>

      {/* Yalnız tablette: telefonda sayfa kaydırmadan sığmıyordu ve ikisi de alt
          menüde zaten var (kullanıcı kaldırttı). Kutucuklar oyunları değil dersleri
          gösteriyor: adları kısa, dokunuşun karşılığı da tam olarak o dersin
          ızgarası (bkz. `DERS_RENGI`). */}
      <div className="hidden tablet:contents">
        <Bolum baslik="Araçlar 🧰" tumuEtiketi="Bütün araçlar" onTumu={onDahaGit}>
          {gosterilenAraclar.map(({ id, ad, ikon, renk }, sira) => (
            <Kutucuk
              key={id}
              ad={ad}
              ikon={ikon}
              renk={KUTUCUK_RENGI[renk]}
              sira={sira}
              onSec={() => onKartAc(id)}
            />
          ))}
        </Bolum>

        <Bolum baslik="Oyunlar 🎮" tumuEtiketi="Bütün oyunlar" onTumu={() => onOyunlaraGit()}>
          {gosterilenDersler.map((ders, sira) => (
            <Kutucuk
              key={ders.id}
              ad={ders.ad}
              ikon={ders.ikon}
              renk={DERS_RENGI[ders.id]}
              sira={sira}
              onSec={() => onOyunlaraGit(ders.id)}
            />
          ))}
        </Bolum>
      </div>

      {/* Özet beklemiyorken kart en altta ve pasif: ne zaman geleceğini söylüyor. */}
      {AYLIK_OZET_ACIK && !ozetHazir && <OzetBekliyor tarih={sonrakiOzet} yetersiz={ozetYetersiz} />}
      </div>
    </div>

      {gorevFormu && onGorevEkle && (
        <EklemeSayfasi
          gunEtiketi="Bugün"
          gorevIzniIste={gorevIzniIste}
          onKapat={() => setGorevFormu(false)}
          onKaydet={(duzen) => {
            setGorevFormu(false)
            setGorevHatasi(!onGorevEkle(duzen))
          }}
        />
      )}
      <Onay
        acik={gorevHatasi}
        baslik="Görev eklenemedi"
        aciklama="Kayıt yapılamadı. Yapılacaklar ekranından tekrar deneyebilirsin."
        onayMetni="Yapılacaklar'ı aç"
        tehlikeli={false}
        onOnayla={() => onKartAc('notlar')}
        onIptal={() => setGorevHatasi(false)}
      />

      {/* Izgaranın dışında: `space-y` sabit katmana da üst boşluk veriyordu. */}
      {sohbet && onSoruEkle && (
        <SesliGirisSayfasi
          kip="soru"
          hemenDinle={sohbet === 'konus'}
          sablonlar={sablonlar}
          ayarlar={ayarlar}
          gunEtiketi="Bugün"
          hedefeKalan={
            ayarlar.gunlukHedef > 0 ? Math.max(0, ayarlar.gunlukHedef - bugunku.toplam) : null
          }
          onKapat={() => setSohbet(null)}
          onSorulariKaydet={(sorular) => {
            if (sorular.length === 0) return false
            onSoruEkle(sorular)
            return true
          }}
        />
      )}
    </>
  )
}

/**
 * Kısayol bölümü: üstte başlık, altında kutucukları tutan tek kutu. Kutunun
 * sağ kenarındaki ok devamı olduğunu söylüyor ve bütün listeyi açıyor. Başlığın
 * yanında "Tümü →" yazıyordu; bölümler yan yana gelince iki kez okunuyordu,
 * kullanıcı kaldırttı.
 */
function Bolum({
  baslik,
  tumuEtiketi,
  onTumu,
  children,
}: {
  baslik: string
  /** Okun ekran okuyucudaki adı. */
  tumuEtiketi: string
  onTumu: () => void
  children: React.ReactNode
}) {
  return (
    <section className="flex min-w-0 flex-col">
      {/* Başlığın altında bir ara açıklama satırı vardı ("Çalışmanı takip
          et"); kaldırıldı. Ana sayfada üst üste üç bölüm var ve her birinin
          altındaki ikinci satır, kutucukların kendisini aşağı itiyordu —
          asıl okunacak şey kutucuklar. */}
      <h2 className="mb-1.5 px-1 font-display text-base font-extrabold tracking-tight whitespace-nowrap tablet:mb-2">
        {baslik}
      </h2>
      {/* Kutucukları kullanıcının seçtiği bir "Düzenle" penceresi vardı; kalıcı
          olarak kaldırıldı (`kisayol-duzenle.tsx` silindi). Kutucuklar yalnızca
          son kullanılanlardan geliyor: sıralamayı kullanan belirliyor, ayrıca
          kurulacak bir tercih yok. */}
      {/* Tablette de dört kutucuk tek satır, telefondaki gibi. Bir süre 2×2
          ve kartın boyunu dolduruyordu; kutucuklar telefonun üç katı
          büyüyordu. */}
      <Kart className="flex flex-1 items-stretch py-2 pr-0.5 pl-1.5 tablet:py-4 tablet:pr-1 tablet:pl-3">
        <div className="grid min-w-0 flex-1 grid-cols-2 gap-0.5 tablet:grid-cols-4 tablet:gap-3">{children}</div>
        {/* Dokunma alanı kutunun boyu ve kenarı kadar: ince ok tek başına zor tutulur. */}
        <button
          type="button"
          onClick={onTumu}
          aria-label={tumuEtiketi}
          className="relative -my-2 ml-1 grid w-6 shrink-0 place-items-center rounded-r-[inherit] text-primary transition active:opacity-60 focus-visible:outline-2 focus-visible:outline-ring tablet:-my-4 tablet:w-11"
        >
          {/* Kutucuklarla oku ayıran çizgi; üstte ve altta kutunun kenarına
              değmiyor (kullanıcı istedi). */}
          <span aria-hidden className="absolute inset-y-4 left-0 border-l-[1.5px] border-foreground" />
          <ChevronRight size={20} strokeWidth={2.8} aria-hidden />
        </button>
      </Kart>
    </section>
  )
}

/**
 * Pastel yuvarlak kare içinde emoji, altında ad. Araçlar ve Oyunlar aynı
 * kutucuğu kullanır.
 *
 * Daireydi ve dört daire yan yana dizildiğinde satır bir simge şeridi gibi
 * duruyordu; köşeleri yumuşatılmış kare, kartın ve seçim kartlarının diliyle
 * aynı ve aynı yerde daha çok renk taşıyor — dokunulacak bir yüzey olduğu
 * daha çabuk okunuyor.
 */
function Kutucuk({
  ad,
  ikon,
  renk,
  sira,
  onSec,
}: {
  ad: string
  ikon: string
  /** Dairenin pastel zemin sınıfı. */
  renk: string
  /** Izgaradaki sırası — kutucuklar bu sırayla beliriyor. */
  sira: number
  onSec: () => void
}) {
  const giris = kartGirisi(sira)

  return (
    <button
      type="button"
      onClick={onSec}
      style={giris.style}
      className={cn(
        'flex flex-col items-center gap-1.5 rounded-2xl px-0.5 py-1 transition active:brightness-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
        'tablet:gap-2',
        // Telefonda iki kutucuk; öteki ikisi yalnız tabletin geniş satırında.
        sira >= 2 && 'hidden tablet:flex',
        giris.className,
      )}
    >
      {/* `aspect-square` + `w-full`: kutu sütunun genişliğini alıyor, dar
          telefonda küçülüyor. Üst sınır olmasaydı geniş ekranda dört kocaman
          kare olurdu. */}
      <span
        className={cn('grid aspect-square w-full max-w-[54px] place-items-center rounded-[17px] tablet:max-w-[64px] tablet:rounded-[18px]', renk)}
      >
        <span className="emoji text-[26px] leading-none" aria-hidden>
          {ikon}
        </span>
      </span>
      <span className="text-[11px] leading-tight font-bold text-balance text-muted-foreground max-[359px]:text-[9.5px] tablet:text-[12.5px]">
        {ad}
      </span>
    </button>
  )
}

/**
 * Haftalık özet daveti — sayfanın en üstündeki tek kart.
 *
 * Uygulamanın kırık beyaz zemininden **ayrı** duruyor: koyu amber ve altında
 * beliren bir parıltı. Öteki kartların diliyle çizilseydi araç kutucuklarının
 * arasında sıradan bir satır olurdu; buradaki şey haftada bir kez gelen ve
 * kaçırılmaması gereken bir davet. Aynı zemin, açtığı hikâyenin de zemini —
 * dokunulan kart ile açılan ekran tek bir hareket gibi okunuyor.
 *
 * Kapatma düğmesi **yok**: kart zaten kendiliğinden kalkıyor, çünkü özet
 * açıldığı anda "izlendi" işaretleniyor. İkinci bir kapatma yolu, hikâyeyi hiç
 * görmeden özeti tüketmenin yolu olurdu.
 */
function OzetDaveti({ onAc }: { onAc: () => void }) {
  return (
    <button
      type="button"
      onClick={onAc}
      className="relative mt-2 flex w-full items-center gap-3.5 overflow-hidden rounded-2xl tablet:col-span-full tablet:mt-0 px-4 py-4 text-left text-white transition active:brightness-95"
      style={{ background: 'linear-gradient(150deg,#E07A34 0%,#B3491F 56%,#83300F 100%)' }}
    >
      {/* Işıma maskotun arkasında: kartın soluna bakması için bir sebep. */}
      <span
        aria-hidden
        className="pointer-events-none absolute -top-10 -left-8 h-36 w-36 rounded-full"
        style={{ background: 'radial-gradient(circle,rgba(255,244,225,.35),transparent 68%)' }}
      />
      <Rabi durum="kutlama" poz="el-sallayan" boyut={46} className="relative shrink-0" />
      <span className="relative min-w-0 flex-1">
        <span className="block text-[10px] font-extrabold tracking-[0.18em] text-white/70">
          AY KAPANDI · BUGÜNE ÖZEL
        </span>
        <span className="mt-1 block font-display text-[17px] leading-tight font-extrabold">
          Aylık özetin hazır
        </span>
        <span className="mt-0.5 block text-[12.5px] font-semibold text-white/80">
          Yalnızca bugün açılıyor — Rabi’yle sayfaları çevir
        </span>
      </span>
      <ChevronRight size={20} className="relative shrink-0 text-white/75" aria-hidden />
    </button>
  )
}

/**
 * Özetin pasif hâli — sayfanın en altında, dokunulamıyor.
 *
 * Kartın var olması bilerek: özet ayda bir gün ve yalnızca o gün geliyor;
 * ortada hiç görünmeyen bir özet, ilk kez çıktığında nereden geldiği
 * anlaşılmayan bir kart olurdu. Pasif kart tarihi söylüyor, gün gelince
 * aynı kart sayfanın tepesine çıkıp renkleniyor.
 */
function OzetBekliyor({ tarih, yetersiz }: { tarih: string; yetersiz: boolean }) {
  return (
    <div
      aria-disabled
      className="flex w-full items-center gap-3.5 rounded-2xl border border-dashed border-muted-foreground/30 tablet:col-span-full bg-card/60 px-4 py-3.5 text-left opacity-70"
    >
      <Rabi durum="uykulu" poz="kahveli" boyut={40} className="shrink-0 grayscale" />
      <span className="min-w-0 flex-1">
        <span className="block text-[10px] font-extrabold tracking-[0.18em] text-muted-foreground">
          AYLIK ÖZET
        </span>
        <span className="mt-0.5 block font-display text-[15px] leading-tight font-extrabold text-muted-foreground">
          {yetersiz ? 'Geçen ay yeterli etkin gün oluşmadı' : `${gunDe(tarih)} açılır`}
        </span>
        <span className="mt-0.5 block text-[12px] font-semibold text-muted-foreground/80">
          {yetersiz
            ? `En az ${AYLIK_OZET_EN_AZ_ETKIN_GUN} gün gerekiyor · Sonraki özet ${gunDe(tarih)} açılır`
            : 'Ayın hikâyesi yalnızca o gün görülür'}
        </span>
      </span>
    </div>
  )
}

/**
 * Geri sayım kartının içindeki hedef özeti.
 *
 * Hedef yazılmamışsa da görünüyor: boşluğu doldurmak için değil, hedefin
 * girilebilir bir şey olduğunu söylemek için — kart menüsünde kaybolduğunda
 * kullanıcı hiç girmiyordu.
 */
function HedefOzeti({
  hedef,
  guncelSiralama,
  onAc,
}: {
  hedef: Hedef | null
  guncelSiralama: number | null
  onAc: () => void
}) {
  const uzaklik =
    hedef?.basariSirasi != null && guncelSiralama !== null
      ? guncelSiralama - hedef.basariSirasi
      : null

  return (
    <button type="button" onClick={onAc} className="flex w-full items-center gap-3 text-left">
      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary-soft text-primary">
        <Target size={18} strokeWidth={2.4} aria-hidden />
      </span>

      <span className="min-w-0 flex-1">
        <span className="block text-[10.5px] font-extrabold uppercase tracking-[0.09em] text-muted-foreground">
          Hedefim
        </span>
        {hedef ? (
          <>
            <span className="mt-0.5 block truncate text-[13.5px] leading-tight font-extrabold">
              {hedef.bolum}
            </span>
            <span className="block truncate text-xs font-semibold text-muted-foreground">
              {hedef.universite}
            </span>
          </>
        ) : (
          <span className="mt-0.5 block text-[13px] leading-snug font-semibold text-muted-foreground">
            Hedef bölümünü yaz, sıralamana ne kadar kaldığını takip edeyim.
          </span>
        )}
      </span>

      {/* Sağdaki sayı "hedefe ne kadar kaldı"nın tek satırlık hâli. Deneme
          girilmemişse gereken sıralama yazılıyor: karşılaştıracak bir şey yok. */}
      {hedef?.basariSirasi != null && (
        <span className="shrink-0 text-right">
          {uzaklik === null ? (
            <>
              <span className="rakam block text-[15px] font-extrabold text-primary">
                {siraYaz(hedef.basariSirasi)}
              </span>
              <span className="block text-[10.5px] font-semibold text-muted-foreground">
                gereken sıra
              </span>
            </>
          ) : uzaklik <= 0 ? (
            <>
              <span className="block text-[13px] font-extrabold text-success">Hedefindesin</span>
              <span className="block text-[10.5px] font-semibold text-muted-foreground">
                tahmini sıralamana göre
              </span>
            </>
          ) : (
            <>
              <span className="rakam block text-[15px] font-extrabold text-primary">
                {siraYaz(uzaklik)}
              </span>
              <span className="block text-[10.5px] font-semibold text-muted-foreground">
                sıra uzakta
              </span>
            </>
          )}
        </span>
      )}
    </button>
  )
}
