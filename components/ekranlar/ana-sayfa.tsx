'use client'

import { useMemo } from 'react'
import { AlertTriangle, ChevronRight, Target } from 'lucide-react'
import type { Ayarlar, Deneme, Devamsizlik, GunlukKayit, Hedef, Sablon } from '@/lib/types'
import { dersYilininKayitlari, devamsizlikOzeti, gunOzeti, kayitHaritasi } from '@/lib/hesap'
import { bugun, cn, tariheCevir, yediGunlukSerit } from '@/lib/utils'
import { gunlukHedefMesaji } from '@/lib/gunluk-hedef-mesaji'
import { siraYaz } from '@/lib/siralama'
import { AYLIK_OZET_ACIK, AYLIK_OZET_EN_AZ_ETKIN_GUN, gunDe } from '@/lib/ozet'
import type { Ekran } from '@/lib/gezinme'
import type { Gorev } from '@/lib/yapilacaklar'
import type { Kaynak } from '@/lib/kaynak-takibi/kaynak'
import { Halka, Kart, Not } from '@/components/ui'
import { CalismaPanosu } from '@/components/ekranlar/calisma-panosu'
import { GeriSayim } from '@/components/geri-sayim'
import { Rabi } from '@/components/maskot/rabi'
import { type PomodoroHali } from '@/lib/ana-maskot'
import { anaBaslik } from '@/lib/ana-baslik'
import { geriSayim } from '@/lib/sinav-tarihi'

/**
 * `getDay()` sırasına göre kısa gün adları. `toLocaleDateString` yerine sabit
 * liste kullanılıyor: statik dışa aktarımda cihazın yereli farklıysa
 * kısaltmalar değişir ve yedi kutucuğun genişliği bozulurdu.
 */
const GUN_ADLARI = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt']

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
  gorevler,
  denemeler,
  sablonlar,
  kaynaklar,
  onGorevIsaretle,
  onKartAc,
  onAnalizAc,
  onDenemeEkle,
  tanitimdaMi,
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
  gorevler: Gorev[]
  denemeler: Deneme[]
  sablonlar: Sablon[]
  kaynaklar: Kaynak[]
  onGorevIsaretle: (id: string, tarih: string) => boolean
  onKartAc: (ekran: Ekran) => void
  onAnalizAc: (sablonId: string) => void
  onDenemeEkle: () => void
  tanitimdaMi: boolean
}) {
  const tarih = bugun()

  const bugunku = useMemo(
    () => gunOzeti(gunlukKayitlar.find((k) => k.tarih === tarih)),
    [gunlukKayitlar, tarih],
  )

  // Yedi günlük şerit diğer takvimlerle aynı şekilde bugünü ortalar.
  const gunler = useMemo(() => {
    const harita = kayitHaritasi(gunlukKayitlar)
    return yediGunlukSerit(tarih).map((iso) => {
      const gun = tariheCevir(iso)
      return {
        iso,
        ad: GUN_ADLARI[gun.getDay()],
        // Hedef sıfırsa "tutturdu" demek anlamsız; kutucuklar boş kalır.
        tuttu: ayarlar.gunlukHedef > 0 && gunOzeti(harita.get(iso)).toplam >= ayarlar.gunlukHedef,
        bugunMu: iso === tarih,
        // Gelecek günler boş kalıyor ama "tutturamadın" gibi durmamalı.
        gelecekMi: iso > tarih,
      }
    })
  }, [gunlukKayitlar, ayarlar.gunlukHedef, tarih])

  const tamamlanan = gunler.filter((g) => g.tuttu).length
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
    /*
      Tablet düzeni (`tablet:`, telefonda hiçbiri eşleşmiyor): iki sütunlu
      ızgara. Üstte enine "Bugün" kahraman kartı (selam; altında yan yana
      geri sayım + hedef ve günlük hedef halkası + hafta), altında Araçlar
      ve Oyunlar, her biri dört kutucuk tek satır: yatayda yan yana,
      dikeyde alt alta (yan yana 310 piksele sıkışıp adlar kırılıyordu). Boylar
      telefondakine yakın; geniş ekran büyük yazıyla değil sütunla doluyor.
      Bir süre ızgara ekran boyunu dolduruyor, kartlar `flex-1` ile
      uzuyordu ve yazılar büyütülmüştü: kutucuklar ve halka devasa duruyordu
      (kullanıcı: "her şey kafam kadar").

      Telefonda iki sarmalayıcı `space-y-3.5` taşıyor: dıştaki aralığı
      ikisinin arasına, içteki kendi kartlarının arasına koyuyor; dizilim ve
      aralıklar eski tek yığınla piksel piksel aynı.
    */
    <div
      className={cn(
        'space-y-3.5 tablet:grid tablet:gap-x-5 tablet:gap-y-6 tablet:space-y-0 yatay:grid-cols-2',
      )}
    >
      {ozetHazir && <OzetDaveti onAc={onOzetAc} />}

      {/* Kahraman: tablette enine tek kart, içindeki kartlar düzleşiyor;
          geri sayım ile günlük hedef yan yana. */}
      <div className="ana-kahraman space-y-3.5 tablet:col-span-full tablet:grid tablet:grid-cols-2 tablet:gap-x-5 tablet:gap-y-4 tablet:space-y-0 tablet:rounded-[28px] tablet:bg-card tablet:p-5 tablet:shadow-[var(--shadow-kart)]">
      {/* Selamlama — tasarımda ad sorulmuyor, kurulumda ad adımı yok. */}
      <header className="flex items-center gap-2.5 pt-2 pr-0.5 pb-1 pl-2 tablet:col-span-2 tablet:p-0 tablet:pl-1">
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
        <span key={maskot.poz} className="ana-maskot-gecis -mx-2.5 shrink-0">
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

      {/* Günlük hedef. Yedi günlük seri buranın altında, ayrı kart değil: seri
          "bugünkü hedefi tutturdun mu"nun yedi günlük hâli, ayrı kartta
          dururken iki ayrı ölçü gibi okunuyordu. */}
      <Kart data-tanitim="gunluk-hedef" className="px-4 py-4 tablet:flex tablet:flex-col tablet:justify-center tablet:rounded-[22px] tablet:bg-background/70 tablet:p-4">
        {/* Halka ve yanındaki satır tıklanabilir: karttaki sayı "bugün kaç soru
            çözdün" ve o sayıyı büyütmenin tek yolu soru takibi ekranı. Kartın
            tamamı değil yalnızca bu satır — altındaki hafta şeridi yedi günü
            anlatıyor, ona basan kullanıcı bugünkü ekrana gitmeyi beklemiyor. */}
        <button
          type="button"
          onClick={() => onKartAc('soru')}
          className="flex w-full items-center gap-4 text-left tablet:gap-5 tablet:px-1"
        >
          {/* Halkanın içinde hedef ("/300") yazmıyor: hedef zaten yanda,
              "300 hedefin var" cümlesinde geçiyordu ve iki kez yazılınca göz
              hangisinin bugünkü sayı olduğunu ayırt edemiyordu. */}
          {/* Tablette halka `zoom` ile biraz büyüyor (78 → ~94 px): boyutu
              piksel olarak `Halka`ya gidiyor, telefondaki 78 değişmesin. Bir
              süre 1,9 kattı, kartın yarısını kaplıyordu. */}
          <span className="tablet:[zoom:1.2]">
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
            <span className="block text-[11.5px] leading-snug font-semibold text-muted-foreground tablet:mt-0.5 tablet:text-[12.5px]">
              {gunlukHedefMesaji(bugunku.toplam, ayarlar.gunlukHedef, tarih)}
            </span>
          </span>
        </button>

        {/* Haftanın günleri. Kutucuk değil hap: gün adı okunabilsin diye —
            daire içinde "Cmt" sığmıyordu, adı altına yazınca da satır iki kat
            yer kaplıyordu. */}
        <ul
          aria-label={`Bu hafta ${tamamlanan} günde hedef tuttu`}
          className="mt-3 flex gap-1.5 tablet:mt-4 tablet:gap-2"
        >
          {gunler.map((gun) => (
            <li key={gun.iso} className="flex-1">
              <span
                aria-label={`${gun.ad}: ${
                  gun.gelecekMi ? 'henüz gelmedi' : gun.tuttu ? 'hedef tuttu' : 'hedef tutmadı'
                }`}
                className={cn(
                  'grid h-7 place-items-center rounded-full text-[11.5px] font-extrabold tablet:h-8 tablet:text-[12px]',
                  gun.bugunMu
                    ? 'bg-primary-derin text-primary-foreground'
                    : gun.tuttu
                      ? 'bg-primary-soft text-primary'
                      : gun.gelecekMi
                        ? 'bg-muted/60 text-muted-foreground/60'
                        : 'bg-muted text-muted-foreground',
                )}
              >
                {gun.ad}
              </span>
            </li>
          ))}
        </ul>
      </Kart>
      </div>

      {/* Kahramanın altı: tablette sarmalayıcı ızgaraya karışıyor
          (`contents`), plan ve deneme yatayda yan yana (aynı boyda),
          dikeyde alt alta; uyarı ve özet iki sütunu birden kaplıyor. */}
      <div className="space-y-3.5 tablet:contents tablet:space-y-0">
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

      <CalismaPanosu
        tarih={tarih}
        gorevler={gorevler}
        denemeler={denemeler}
        sablonlar={sablonlar}
        kaynaklar={kaynaklar}
        bekleyenYanlis={tanitimdaMi ? 0 : bekleyenYanlis}
        onGorevIsaretle={onGorevIsaretle}
        onKartAc={onKartAc}
        onAnalizAc={onAnalizAc}
        onDenemeEkle={onDenemeEkle}
        etkilesimKapali={tanitimdaMi}
      />

      {/* Özet beklemiyorken kart en altta ve pasif: ne zaman geleceğini söylüyor. */}
      {AYLIK_OZET_ACIK && !ozetHazir && <OzetBekliyor tarih={sonrakiOzet} yetersiz={ozetYetersiz} />}
      </div>
    </div>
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
