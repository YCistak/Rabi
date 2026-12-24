'use client'

import { KatalogSimgesi } from '@/components/katalog-simgesi'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { OyunId } from '@/lib/types'
import { oyunBul, type DersId } from '@/lib/oyunlar/tanim'
import {
  bankaCevabiMetni,
  bankaDagilimi,
  etkinBankaSuzgeci,
  bankaSorusuMetni,
  bankaSuz,
  OYUN_KIMLIKLERI,
  type BankaKaydi,
} from '@/lib/oyunlar/banka'
import { KURAL_ACIKLAMASI, type YazimKurali } from '@/lib/oyunlar/yazim-havuzu'
import { NOKTALAMA_ACIKLAMASI, type NoktalamaKurali } from '@/lib/oyunlar/noktalama-havuzu'
import { BildirimDugmesi, type BildirimKolu } from '@/components/hata-bildir'
import { Check, ListChecks } from 'lucide-react'
import { cn } from '@/lib/utils'
import { BosDurum, Buton, GeriDugmesi, useGeriEylemi } from '@/components/ui'
import { Rabi } from '@/components/maskot/rabi'

/**
 * Oyun Bankası.
 *
 * Mini oyunlarda karıştırılan sorular burada birikiyor ve **yeniden
 * oynanıyor** — fotoğraflı Yanlış Soru Bankası'ndan farkı bu: oradaki kayıt
 * bakılacak bir görüntü, buradaki çözülecek bir soru.
 *
 * Bir kaydın çıkmasının iki yolu var ve ikisi aynı şey değil:
 *
 * - **Kazanılan çıkış** — genel testte doğru bilinmek
 *   (`lib/oyunlar/genel-test.ts`). Test, bankada kaydı olan oyunları karışık
 *   sırayla arka arkaya oynatıyor; doğru bilinen kayıt düşüyor, yanlış bilinen
 *   olduğu gibi kalıyor. "Bankadan düşen" sayacı — ve ona bakan rozet —
 *   yalnızca bunun karşılığı.
 * - **Elle kaldırma** — karttaki tik. Banka bir borç listesi; öğrendiğine
 *   kullanıcının kendisi karar veremiyorsa liste büyümekten başka bir şey
 *   yapmıyor ve bir yerden sonra hiç açılmıyor. Tik sayacı ilerletmiyor, çünkü
 *   ölçtüğü tek şey kullanıcının tuşa basması.
 *
 * Kartın kendisi **tıklanabilir değil**. Bir süre dokunuş o soruyla tek
 * soruluk bir tur açıyordu; kaldırıldı, çünkü sorunun cevabı kartın üstünde
 * yazıyor ve hemen altında aynı soruyu çözmek bilmeyi değil okumayı ölçüyordu.
 * Aynı soru genel testte, cevabı görünmeden soruluyor.
 *
 * Ekranda tek bir eylem düğmesi var. Yanında bir de "sadece bunlardan bir tur"
 * duruyordu; genel test soruları zaten kendi oyunlarının ekranında sorduğu
 * için ikisi aynı işi yapar oldu ve hangisinin kaydı düşürdüğü belirsizleşti.
 */

/** Ders renkleri — konu haritası ve oyun ekranlarıyla aynı palet. */
const DERS_AILESI: Record<DersId, { zemin: string; yazi: string }> = {
  turkce: { zemin: 'bg-konu-turkce', yazi: 'text-konu-turkce-koyu' },
  matematik: { zemin: 'bg-konu-matematik', yazi: 'text-konu-matematik-koyu' },
  cografya: { zemin: 'bg-konu-cografya', yazi: 'text-konu-cografya-koyu' },
  tarih: { zemin: 'bg-konu-tarih', yazi: 'text-konu-tarih-koyu' },
  biyoloji: { zemin: 'bg-konu-biyoloji', yazi: 'text-konu-biyoloji-koyu' },
  kimya: { zemin: 'bg-konu-kimya', yazi: 'text-konu-kimya-koyu' },
  ingilizce: { zemin: 'bg-konu-ingilizce', yazi: 'text-konu-ingilizce-koyu' },
}

const KISA_AD: Record<OyunId, string> = {
  kelime: 'İngilizce',
  yazim: 'Yazım',
  noktalama: 'Noktalama',
  'cumle-turleri': 'Cümle Türleri',
  fiiller: 'Fiiller',
  'isim-soylu': 'İsim Soylu Sözcükler',
  ses: 'Ses Olayı',
  oge: 'Cümle Ögesi',
  soz: 'Deyim',
  islem: 'İşlem',
  bolunme: 'Bölünebilme',
  aci: 'Açı',
  ucgen: 'Üçgen',
  edebiyat: 'Edebiyat',
  harita: 'Harita',
  iklim: 'İklim',
  izohips: 'İzohips',
  antlasma: 'Antlaşma',
  kavram: 'Kavram',
  anlatim: 'Anlatım',
  koklu: 'Köklü Sayı',
  ortak: 'Ortak Özellik',
  siniflandirma: 'Sınıflandırma',
  hucre: 'Organel',
  sirala: 'Olayları Sırala',
  tuzak: 'Eşitlik',
  periyodik: 'Element',
  formul: 'Formül',
  tepkime: 'Tepkime',
  trigonometri: 'Trigonometri',
}

type Suzgec = OyunId | 'tumu'

export function OyunBankasiEkrani({
  banka,
  onTestBaslat,
  onKaldir,
  bildir,
  demoVeri = false,
}: {
  banka: BankaKaydi[]
  /** Genel testi açar: bankadaki oyunlar karışık sırayla oynatılıyor. */
  onTestBaslat: () => void
  /** Kaydı elle bankadan çıkarır — "bunu öğrendim". */
  onKaldir: (id: string) => void
  bildir: BildirimKolu
  demoVeri?: boolean
}) {
  const [secilenSuzgec, setSuzgec] = useState<Suzgec>('tumu')
  const dagilim = useMemo(() => bankaDagilimi(banka), [banka])
  const suzgec = etkinBankaSuzgeci(secilenSuzgec, dagilim)
  useEffect(() => {
    if (secilenSuzgec !== suzgec) setSuzgec(suzgec)
  }, [secilenSuzgec, suzgec])
  const gorunen = useMemo(() => bankaSuz(banka, suzgec), [banka, suzgec])

  if (banka.length === 0) {
    return (
      <div>
        <Baslik />
        <BosDurum
          simge={<Rabi durum="mutlu" poz="supuren" boyut={72} />}
          baslik="Banka boş — iyi haber"
          aciklama={'Mini oyunlarda yanlış yaptığın sorular burada toplanır. Genel testte doğru cevaplanan sorular buradan kalkar. Öğrendiğinden emin olduğun soruları "Öğrendim" butonuna basarak buradan kaldırabilirsin.'}
        />
      </div>
    )
  }

  return (
    <div>
      <div data-tanitim={demoVeri ? 'demo-banka' : undefined}>
        {demoVeri && <p className="mb-2 text-xs font-bold text-primary">TANITIM · 3 ÖRNEK SORU · GEÇİCİ</p>}
        <Baslik />
      </div>

      {/*
        Düğme kartsız duruyor: bir zamanlar özet cümlesi, oyun turu düğmesi ve
        bir açıklama paragrafıyla birlikte bir kutunun içindeydi. Kutunun
        anlattığı her şey ekranın başka bir yerinde zaten yazıyor — sayı
        başlıkta, dağılım süzgeç çiplerinde, "doğru bilince düşer" başlığın alt
        satırında. Geriye kutunun asıl işi kaldı: bankadan çıkışın kazanılan
        tek yolunu açmak.
      */}
      <Buton
        data-tanitim={demoVeri ? 'banka-genel-test' : undefined}
        className="mb-4 w-full bg-ikincil-dolu text-white"
        disabled={banka.length < 2}
        onClick={onTestBaslat}
      >
        <ListChecks size={17} strokeWidth={2.8} aria-hidden />
        {banka.length < 2 ? 'Genel test için en az iki soru gerekiyor' : 'Genel test'}
      </Buton>

      {/* Tur listeyi süzgeç çipleriyle birlikte tek adımda aydınlatıyor. */}
      <div data-tanitim={demoVeri ? 'banka-liste' : undefined}>
      <div className="mb-3 flex gap-2 overflow-x-auto pb-1">
        <SuzgecCipi
          etkin={suzgec === 'tumu'}
          sayi={banka.length}
          onClick={() => setSuzgec('tumu')}
        >
          Tümü
        </SuzgecCipi>
        {OYUN_KIMLIKLERI
          .filter((o) => dagilim[o] > 0)
          .map((o) => (
            <SuzgecCipi
              key={o}
              etkin={suzgec === o}
              sayi={dagilim[o]}
              onClick={() => setSuzgec(o)}
            >
              {KISA_AD[o]}
            </SuzgecCipi>
          ))}
      </div>

      <ul className="space-y-2.5">
        {gorunen.map((kayit, sira) => (
          <li key={kayit.id}>
            <KayitKarti kayit={kayit} onKaldir={() => onKaldir(kayit.id)} bildir={bildir} tanitimHedefi={demoVeri && sira === 0} />
          </li>
        ))}
      </ul>
      </div>
    </div>
  )
}

function Baslik() {
  const geri = useGeriEylemi()
  return (
    // Geri düğmesi başlığın solunda; alta hizalı, böylece üstteki "RABİ"
    // satırının değil başlık satırının karşısında duruyor.
    <header className="mb-4 flex items-end gap-2.5 px-0.5">
      {geri && <GeriDugmesi onClick={geri} />}
      <div className="min-w-0">
        <p className="text-[11px] font-black tracking-[0.2em] text-ikincil">RABİ</p>
        <h1 className="mt-1 flex items-center gap-2 font-display text-[27px] font-extrabold tracking-tight">
          Oyun Bankası
          <KatalogSimgesi anahtar="🗂️" boyut={24} />
        </h1>
      </div>
    </header>
  )
}

function SuzgecCipi({
  etkin,
  sayi,
  onClick,
  children,
}: {
  etkin: boolean
  sayi: number
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      aria-pressed={etkin}
      onClick={onClick}
      className={cn(
        'flex h-9 shrink-0 items-center gap-1.5 rounded-lg border px-3 text-[12.5px] font-extrabold transition',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
        etkin
          ? 'border-ters bg-ters text-ters-yazi'
          : 'border-border bg-card text-muted-foreground',
      )}
    >
      {children}
      <span className={cn('rakam font-bold', etkin ? 'opacity-70' : 'opacity-60')}>{sayi}</span>
    </button>
  )
}

/** Kartın çıkış animasyonunun süresi (ms) — CSS'teki `bankaKalk` ile eşleşiyor. */
const KALKMA_SURESI = 420

function KayitKarti({
  kayit,
  onKaldir,
  bildir,
  tanitimHedefi = false,
}: {
  kayit: BankaKaydi
  onKaldir: () => void
  bildir: BildirimKolu
  /** Turun "Öğrendim" adımı ilk kartın düğmesini aydınlatıyor. */
  tanitimHedefi?: boolean
}) {
  const aile = DERS_AILESI[oyunBul(kayit.soru.oyun).ders]
  /**
   * Kaldırma iki adımda.
   *
   * Kayıt anında yok olunca dokunuşun karşılığı görünmüyordu: liste kısalıyor
   * ama hangi kartın gittiği anlaşılmıyor, yanlış karta bastığını fark eden
   * kullanıcı da neyi kaybettiğini göremiyordu. Kart önce onaylanıp süzülüyor,
   * silme ondan sonra.
   */
  const [kalkiyor, setKalkiyor] = useState(false)
  const kaldirRef = useRef(onKaldir)
  kaldirRef.current = onKaldir

  useEffect(() => {
    if (!kalkiyor) return
    const zaman = setTimeout(() => kaldirRef.current(), KALKMA_SURESI)
    return () => clearTimeout(zaman)
  }, [kalkiyor])

  return (
    <div
      className={cn(
        'golge-kart relative rounded-2xl bg-card p-3.5',
        kalkiyor && 'banka-kalkiyor',
      )}
      // Animasyon sürerken karta ikinci kez basılabilseydi `onKaldir` iki kez
      // çağrılırdı; kimliğe göre süzüldüğü için zararsız ama tuş da yanıt
      // vermiş gibi görünürdü.
      aria-hidden={kalkiyor || undefined}
    >
      {/*
        Kartın gövdesi okunacak bir şey, dokunulacak bir şey değil.

        Bir süre tıklanabilirdi ve dokunuş o soruyla tek soruluk bir tur
        açıyordu; kaldırıldı, çünkü doğru cevap kartın üstünde yazıyor ve
        cevabı okuduktan hemen sonra çözülen soru bilmeyi ölçmüyor. Aynı soru
        genel testte cevabı görünmeden soruluyor.
      */}
      <div className="flex w-full items-start gap-2.5 text-left">
        <span
          className={cn(
            'shrink-0 rounded-lg px-2 py-1 text-[10.5px] font-extrabold',
            aile.zemin,
            aile.yazi,
          )}
        >
          {KISA_AD[kayit.soru.oyun]}
        </span>

        <span className="min-w-0 flex-1">
          <span className="block font-display text-[15px] font-extrabold leading-tight">
            {bankaSorusuMetni(kayit.soru)}
          </span>
          <span className="mt-1 block text-[13px] font-semibold text-success">
            {bankaCevabiMetni(kayit.soru)}
          </span>
          {kayit.soru.oyun === 'yazim' && (
            <span className="mt-1.5 block text-xs leading-relaxed text-muted-foreground">
              {kayit.soru.tyt?.aciklama ?? KURAL_ACIKLAMASI[kayit.soru.kural as YazimKurali] ?? ''}
            </span>
          )}
          {kayit.soru.oyun === 'noktalama' && (
            <span className="mt-1.5 block text-xs leading-relaxed text-muted-foreground">
              {kayit.soru.tyt?.aciklama ?? NOKTALAMA_ACIKLAMASI[kayit.soru.kural as NoktalamaKurali] ?? ''}
            </span>
          )}
        </span>

        <span className="rakam shrink-0 rounded-full bg-muted px-2 py-1 text-[10.5px] font-extrabold text-muted-foreground">
          {kayit.kacKez} kez
        </span>
      </div>

      {/* Sağ pay "Öğrendim" tuşunun yeri: bildirim satırının yazısı tuşun altına girmesin. */}
      <div className="pr-28">
        <BildirimDugmesi soru={kayit.soru} kol={bildir} />
      </div>

      {/*
        Kaldırma tuşu kartın sağ alt köşesinde, akışın içinde değil.

        Yeri kasıtlı olarak sıradan: kartın asıl işi soruyu göstermek, bu tuş
        "bununla işim bitti" demenin yolu. Akışa konsaydı bildirim satırıyla
        aynı ağırlıkta görünür, kart da iki eylemli bir forma dönerdi.
      */}
      <button
        data-tanitim={tanitimHedefi ? 'banka-ogrendim' : undefined}
        type="button"
        onClick={() => setKalkiyor(true)}
        disabled={kalkiyor}
        aria-label="Öğrendim, bu soruyu bankadan kaldır"
        title="Öğrendim, bankadan kaldır"
        /*
          Bir süre yazısız, yuvarlak bir tikti; ne yaptığı basmadan
          anlaşılmıyordu. Yazı "Öğrendim": tik bir onay işareti ama kullanıcının
          verdiği karar soruyu öğrenmiş olmak.
        */
        className={cn(
          'absolute bottom-2.5 right-2.5 flex h-9 items-center gap-1.5 rounded-lg px-3 text-[13px] font-extrabold transition active:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
          // Basılınca dolu yeşile dönüyor: kart gitmeden önce kararın alındığı
          // görünüyor ve gidişin sebebi tikte kalıyor.
          kalkiyor ? 'tik-dolu bg-success-dolu text-white' : 'bg-success-soft text-success',
        )}
      >
        <Check size={16} strokeWidth={3} aria-hidden />
        Öğrendim
      </button>
    </div>
  )
}
