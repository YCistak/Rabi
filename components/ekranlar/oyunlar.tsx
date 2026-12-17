'use client'

import { KatalogSimgesi } from '@/components/katalog-simgesi'
import { Atom, Languages } from 'lucide-react'
import { KONU_DERSLERI, type KonuDersId } from '@/lib/konu'
import { haritaDersOyunlari } from '@/lib/oyunlar/harita/index'
import type { HaritaOyunu } from '@/lib/oyunlar/harita/tip'
import { HaritaMiniOyun } from '@/components/ekranlar/harita-mini-oyun'

import { useEffect, useMemo, useState } from 'react'
import type {
  OyunId,
  OyunKayitlari,
  OyunTurKaydi,
} from '@/lib/types'
import {
  bolumBul,
  bolumsuzOyunlar,
  bolumunOyunlari,
  dersinBolumleri,
  dersinOyunlari,
  DERSLER,
  istatistikAl,
  oyunBul,
  type BolumId,
  type BolumTanimi,
  type DersId,
  type OyunTanimi,
} from '@/lib/oyunlar/tanim'
import {
  istatistigiGuncelle,
  type TurSayilari,
} from '@/lib/oyunlar/tur'
import {
  bankaKimligi,
  bankayiGuncelle,
  type BankaCevabi,
  type BankaKaydi,
  type BankaTuru,
} from '@/lib/oyunlar/banka'
import { gecmiseIsle, type SoruGecmisi } from '@/lib/oyunlar/gecmis'
import { sesleriHazirla } from '@/lib/oyunlar/oyun-sesi'
import { ANAHTARLAR, OYUN_GECMIS_SINIRI, TUR_EN_UZUN, useYerelDepo } from '@/lib/depo'
import { VARSAYILAN_MOD, etkinMod, modKayitliMi, type OyunModu } from '@/lib/oyunlar/mod'
import { dogruKimlikler } from '@/lib/oyunlar/genel-test'
import { useGeriKatmani } from '@/lib/geri'
import { bugun } from '@/lib/utils'
import { cn } from '@/lib/utils'
import { kartGirisi } from '@/components/ui'
import type { BildirimKolu } from '@/components/hata-bildir'
import { GenelTestSaglayici } from '@/components/genel-test-baglami'
import { TurAyariSaglayici } from '@/components/tur-ayari-baglami'
import { YazimOyunuEkrani } from '@/components/ekranlar/oyun-yazim'
import { SesOyunuEkrani } from '@/components/ekranlar/oyun-ses'
import { OgeOyunuEkrani } from '@/components/ekranlar/oyun-oge'
import { SozOyunuEkrani } from '@/components/ekranlar/oyun-soz'
import { IslemOyunuEkrani } from '@/components/ekranlar/oyun-islem'
import { BolunmeOyunuEkrani } from '@/components/ekranlar/oyun-bolunme'
import { EdebiyatOyunuEkrani } from '@/components/ekranlar/oyun-edebiyat'
import { PeriyodikOyunuEkrani } from '@/components/ekranlar/oyun-periyodik'
import { FormulOyunuEkrani } from '@/components/ekranlar/oyun-formul'
import { TepkimeOyunuEkrani } from '@/components/ekranlar/oyun-tepkime'
import { HaritaOyunuEkrani } from '@/components/ekranlar/oyun-harita'
import { IklimOyunuEkrani } from '@/components/ekranlar/oyun-iklim'
import { IzohipsOyunuEkrani } from '@/components/ekranlar/oyun-izohips'
import { AciOyunuEkrani } from '@/components/ekranlar/oyun-aci'
import { UcgenOyunuEkrani } from '@/components/ekranlar/oyun-ucgen'
import { TrigonometriOyunuEkrani } from '@/components/ekranlar/oyun-trigonometri'
import { AntlasmaOyunuEkrani } from '@/components/ekranlar/oyun-antlasma'
import { KavramOyunuEkrani } from '@/components/ekranlar/oyun-kavram'
import { AnlatimOyunuEkrani } from '@/components/ekranlar/oyun-anlatim'
import { KokluOyunuEkrani } from '@/components/ekranlar/oyun-koklu'
import { dilbilgisiOyunuMu } from '@/lib/oyunlar/dilbilgisi-havuzu'
import { CoktanSecmeliOyunEkrani } from '@/components/ekranlar/oyun-biyoloji'
import { HucreOyunuEkrani } from '@/components/ekranlar/oyun-hucre'
import { SiralaOyunuEkrani } from '@/components/ekranlar/oyun-sirala'
import { TuzakOyunuEkrani } from '@/components/ekranlar/oyun-tuzak'
import { izgaraSutunu, useYerlesim } from '@/lib/yerlesim'

/**
 * Oyunlar sekmesi.
 *
 * Alt menüde kendi sekmesi var (eskiden kart menüsünden açılan bir ekrandı).
 * Sebebi tasarımda: oyunlar günlük kullanımda en sık açılan yer ve iki dokunuş
 * uzaktaydı.
 *
 * Oyun seçilince tam ekran bir katman açılıyor; bu ekran arkada duruyor ve
 * çıkışta olduğu gibi geri geliyor.
 */

/**
 * Kart renkleri — oyuna değil **derse** bağlı.
 *
 * Aynı derse çalışan bütün oyunlar aynı rengi paylaşıyor ve bu renk konu
 * haritasındaki dersin rengiyle aynı (`--konu-<ders>-*`): haritada hardal
 * olan Türkçe burada da hardal. Sınıflar Tailwind'in taramasına takılsın
 * diye tam yazılı.
 */
const AILE: Record<KonuDersId, Aile> = {
  turkce: { zemin: 'bg-konu-turkce', yazi: 'text-konu-turkce-koyu', ok: 'bg-konu-turkce-ok' },
  matematik: { zemin: 'bg-konu-matematik', yazi: 'text-konu-matematik-koyu', ok: 'bg-konu-matematik-ok' },
  cografya: { zemin: 'bg-konu-cografya', yazi: 'text-konu-cografya-koyu', ok: 'bg-konu-cografya-ok' },
  tarih: { zemin: 'bg-konu-tarih', yazi: 'text-konu-tarih-koyu', ok: 'bg-konu-tarih-ok' },
  biyoloji: { zemin: 'bg-konu-biyoloji', yazi: 'text-konu-biyoloji-koyu', ok: 'bg-konu-biyoloji-ok' },
  kimya: { zemin: 'bg-konu-kimya', yazi: 'text-konu-kimya-koyu', ok: 'bg-konu-kimya-ok' },
  fizik: { zemin: 'bg-konu-fizik', yazi: 'text-konu-fizik-koyu', ok: 'bg-konu-fizik-ok' },
  ingilizce: { zemin: 'bg-konu-ingilizce', yazi: 'text-konu-ingilizce-koyu', ok: 'bg-konu-ingilizce-ok' },
}

const HARITA_OYUN_SIMGELERI: Record<KonuDersId, string> = {
  turkce: '✍️', matematik: '🧮', cografya: '🗺️', tarih: '🏛️',
  biyoloji: '🧬', kimya: '🧪', fizik: '📐', ingilizce: '💬',
}

/** Ders ızgarasındaki tek hücre: ya bir oyun ya da bir bölüm kapağı. */
type Kart = { tip: 'oyun'; oyun: OyunTanimi } | { tip: 'bolum'; bolum: BolumTanimi }

type Aile = { zemin: string; yazi: string; ok: string }

/** Kart başlığındaki satır kırma — iki kelimelik adlar iki satıra iniyor. */
const BASLIK_SATIRLARI: Record<OyunId, [string, string]> = {
  yazim: ['Yazım', 'Kuralları'],
  noktalama: ['Noktalama', 'İşaretleri'],
  'cumle-turleri': ['Cümle', 'Türleri'],
  fiiller: ['Fiiller', ''],
  'isim-soylu': ['İsim Soylu', 'Sözcükler'],
  ses: ['Ses', 'Olayları'],
  oge: ['Cümlenin', 'Ögeleri'],
  soz: ['Deyimler ve', 'Atasözleri'],
  islem: ['Hızlı', 'Hesap'],
  bolunme: ['Bölünebilme', 'Kuralları'],
  aci: ['Üçgende', 'Açılar'],
  ucgen: ['Özel', 'Üçgenler'],
  edebiyat: ['Eserler ve', 'Yazarlar'],
  harita: ["Türkiye'nin", 'İlleri'],
  iklim: ['İklim', 'Tipleri'],
  izohips: ['İzohips', 'Haritaları'],
  antlasma: ['Tarihî', 'Antlaşmalar'],
  kavram: ['Tarih', 'Kavramları'],
  anlatim: ['Anlatım', 'Bozuklukları'],
  koklu: ['Köklü', 'Sayılar'],
  ortak: ['Canlıların', 'Ortak Özellikleri'],
  siniflandirma: ['Canlıların', 'Sınıflandırılması'],
  hucre: ['Hücre ve', 'Organeller'],
  sirala: ['Tarihî', 'Kronoloji'],
  tuzak: ['Sayılar', 've Cebir'],
  periyodik: ['Periyodik', 'Tablo'],
  formul: ['Kimyasal', 'Formüller'],
  tepkime: ['Tepkime', 'Türleri'],
  trigonometri: ['Trigonometrik', 'Oranlar'],
}

export function OyunlarEkrani({
  kayitlar,
  setKayitlar,
  setGecmis,
  soruGecmisi,
  setSoruGecmisi,
  banka,
  setBanka,
  sesAcik,
  onBankayaGit,
  /** Genel testin o anki oyunu; test yoksa null. */
  bankaTuru,
  onBankaTuruBitti,
  onGenelTestTuruBitti,
  acilacakDers,
  haritadanOyun,
  onDersAcildi,
  onOyunAcildi,
  bildir,
  tanitimKarti,
}: {
  kayitlar: OyunKayitlari
  setKayitlar: (guncelleyici: OyunKayitlari | ((onceki: OyunKayitlari) => OyunKayitlari)) => void
  setGecmis: (guncelleyici: (onceki: OyunTurKaydi[]) => OyunTurKaydi[]) => void
  /** Oyun başına yakın zamanda sorulan sorular; ekranlar yenisini öne alıyor. */
  soruGecmisi: SoruGecmisi
  setSoruGecmisi: (guncelleyici: (onceki: SoruGecmisi) => SoruGecmisi) => void
  banka: BankaKaydi[]
  setBanka: (guncelleyici: (onceki: BankaKaydi[]) => BankaKaydi[]) => void
  sesAcik: boolean
  onBankayaGit: () => void
  bankaTuru: BankaTuru | null
  /** Test yarıda kapatıldı ya da hiç soru cevaplanmadan çıkıldı. */
  onBankaTuruBitti: () => void
  /**
   * Genel testin bir turu bitti: doğru bilinen kayıtların kimlikleri ve turun
   * yarıda bırakılıp bırakılmadığı. Sıradaki oyuna geçiren yer `AppShell`.
   */
  onGenelTestTuruBitti: (dogrular: string[], yarim: boolean) => void
  /** Ana sayfadaki ders kutucuğundan gelen ders; sekme onunla açılıyor. */
  acilacakDers: DersId | null
  /** Haritadaki müfredat konusundan, katalog ekranını göstermeden açılan eski oyun. */
  haritadanOyun?: { oyun: OyunId; kapat: () => void }
  /** Ders açıldı — istek tüketildi, ikinci çizimde yeniden açılmasın. */
  onDersAcildi: () => void
  /** Bir oyun açıldı — ana sayfadaki kısayol sırası bunu izliyor. */
  onOyunAcildi: (oyun: OyunId) => void
  bildir: BildirimKolu
  tanitimKarti?: React.ReactNode
}) {
  const [secilenOyun, setSecilenOyun] = useState<OyunId | null>(null)
  /** Açık kategori; null ise ders ızgarası görünüyor. */
  const [secilenDers, setSecilenDers] = useState<KonuDersId | null>(null)
  const [haritaOyunu, setHaritaOyunu] = useState<HaritaOyunu | null>(null)
  const eskiDers = DERSLER.find((d) => d.id === secilenDers)
  const haritaOyunlari = secilenDers === null ? [] : haritaDersOyunlari(secilenDers)
  const tumDersler = [...DERSLER, ...KONU_DERSLERI.filter((d) => !DERSLER.some((eski) => eski.id === d.id))]
  /** Açık bölüm; null ise dersin kendi ızgarası görünüyor. */
  const [secilenBolum, setSecilenBolum] = useState<BolumId | null>(null)
  const acikOyun = bankaTuru?.oyun ?? haritadanOyun?.oyun ?? secilenOyun

  /*
    Tur öncesi seçimler. Sahibi burası: kayda yazan ve bağlamı kuran yer tek
    olmalı, yoksa yirmi iki oyun dosyası aynı anahtarı ayrı ayrı açardı.

    Yalnız mod (bütün oyunlarda ortak); gerekçesi `lib/depo.ts` içindeki
    anahtar açıklamasında. Oyun başına başlangıç zorluğu da burada saklanıyordu;
    seçim kalkınca anahtarı `ESKI_ANAHTARLAR`a taşındı.
  */
  const [ortakMod, setOrtakMod] = useYerelDepo<OyunModu>(ANAHTARLAR.oyunModu, VARSAYILAN_MOD)
  // Türkçe oyunları her açılışta Rahat başlar; manuel seçim diğer dersleri etkilemez.
  const [turkceMod, setTurkceMod] = useState<OyunModu>('rahat')
  const turkceOyunu = acikOyun !== null && oyunBul(acikOyun).ders === 'turkce'
  const mod = turkceOyunu ? turkceMod : ortakMod
  const setMod = turkceOyunu ? setTurkceMod : setOrtakMod
  const [turboKayitlari, setTurboKayitlari] = useYerelDepo<OyunKayitlari>(ANAHTARLAR.dilbilgisiTurboKayitlari, {})

  /*
    Ana sayfadan gelen ders isteği bir kez tüketiliyor.

    Prop doğrudan okunsaydı kullanıcı dersten çıkamazdı: geri tuşu `secilenDers`i
    boşaltır, bir sonraki çizim aynı dersi yeniden açardı.
  */
  useEffect(() => {
    if (acilacakDers === null) return
    setSecilenDers(acilacakDers)
    setSecilenBolum(null)
    onDersAcildi()
  }, [acilacakDers, onDersAcildi])

  // Kısayol sırası açılışta işaretleniyor, tur bitince değil: yarıda bırakılan
  // oyun da "en son oynadığın" oluyor ve kullanıcı ona dönmek isteyecek.
  useEffect(() => {
    if (acikOyun) onOyunAcildi(acikOyun)
  }, [acikOyun, onOyunAcildi])

  // Arka plan müziği yok. Bir süre her tur modunun kendi sentezlenmiş parçası
  // çalıyordu (`mod-muzigi.ts`); kaldırıldı — soru okurken arkada müzik dikkati
  // dağıtıyordu ve kullanıcılar zaten kapatıyordu. Efektler (`oyun-sesi.ts`)
  // duruyor: doğru/yanlış geri bildirimi müzik değil.

  /**
   * Biten tur.
   *
   * Banka turları **rekora ve istatistiğe sayılmıyor**: sorular zaten bir kez
   * yanlış bilinip kenara ayrılmış, tekrar edilen sorular. Sayılsaydı bankayı
   * birkaç kez oynayan herkesin rekoru şişerdi ve rekor "ne kadar biliyorum"
   * ölçüsü olmaktan çıkardı. Bankaya işleme ise her iki turda da yapılıyor —
   * asıl istenen o: soruyu nerede bilirsen bil, öğrenmiş sayılırsın.
   */
  const turBitti = (
    id: OyunId,
    ozet: TurSayilari,
    cevaplar: BankaCevabi[],
    gecenSaniye: number,
    /** Tur bitmeden çıkıldı mı. */
    yarim: boolean,
  ) => {
    /*
      Görülen soru görülmüştür: geçmiş, tur yarım kalsa da, banka turu olsa
      da yazılıyor. Sıradaki turun aynı soruyla açılmaması için kayıtlı
      olmak yetiyor; rekor ve istatistik gibi "sayılır mı" sorusu yok.
    */
    setSoruGecmisi((onceki) =>
      gecmiseIsle(
        onceki,
        id,
        cevaplar.map((c) => bankaKimligi(c.soru)),
      ),
    )

    /*
      Genel test bankaya **yazmıyor**: doğru bilinenler testin sonunda bir
      kerede düşüyor (`AppShell`), yanlış bilinenler olduğu gibi kalıyor —
      sayacı artmıyor, ikinci kez eklenmiyor. Test yeni bir hata üretmiyor,
      hâlâ öğrenilmemiş olanı gösteriyor.
    */
    if (bankaTuru !== null) {
      onGenelTestTuruBitti(dogruKimlikler(cevaplar), yarim)
      return
    }

    /*
      Oyun turu bankaya yalnızca yanlış **ekliyor**; kayıt düşürmenin tek
      kazanılan yolu genel test. Burada bir ara "düşen" sayılıp rozet sayacına
      yazılıyordu, ama tur kayıt silmediği için listeden eksilen tek şey
      `BANKA_SINIRI` taşınca atılan en eski kayıtlardı — dolu bankada her
      yanlış, öğrenilmemiş bir soruyu "bankadan düşen" diye sayıyordu.
      Güncelleme fonksiyonel: prop'taki banka aynı karedeki başka bir
      yazmadan geride kalabilir.
    */
    setBanka((onceki) => bankayiGuncelle(onceki, cevaplar, bugun()))

    /*
      Rahat tur ile **yarıda bırakılan** tur aynı yerde eleniyor: yanlışlar
      bankaya düşüyor ama rekora, istatistiğe ve oyun geçmişine yazılmıyor.
      (Genel test yukarıda çıktı; onun turları da hiçbirine yazılmıyor.)

      Rahat turda sebep süre: süresiz bir turda "kaç doğru yaptın" sorusunun
      cevabı sabrı ölçer, bilgiyi değil (`lib/oyunlar/mod.ts`). Yarım turda
      sebep başka: tur kendi kuralıyla bitmedi, oyuncu kapattı. Yarısında
      çıkılan turları saymak "oynanan tur" sayısını da ortalama süreyi de
      bozardı.
    */
    if (!modKayitliMi(etkinMod(bankaTuru !== null, mod)) || yarim) return

    const setTurKayitlari = dilbilgisiOyunuMu(id) && mod === 'turbo' ? setTurboKayitlari : setKayitlar
    setTurKayitlari((onceki) => ({
      ...onceki,
      [id]: istatistigiGuncelle(onceki[id], ozet, bugun()),
    }))

    /*
      Turun gerçek süresi.

      Eskiden formülle türetiliyordu (sabit tur süresi eksi yanlış cezası); tur
      artık sabit uzunlukta olmadığı için o formülün karşılığı kalmadı. Süreyi
      oyun ekranı ölçüp gönderiyor. Üst sınır bozuk kayda karşı: tek bir saçma
      değer haftalık özette "oyunda 9 saat geçirdin" yazdırırdı.
      (Tur bitmeden çıkılırsa hiç kayıt düşmüyor — o süre sayılmıyor.)
    */
    const saniye = Math.min(TUR_EN_UZUN, Math.max(0, gecenSaniye))
    setGecmis((onceki) =>
      [
        ...onceki,
        // Yanlış ve hatasız da yazılıyor: haftalık özetin oyun kartı isabet
        // oranı ve hatasız tur sayısı gösteriyor, ikisi de doğru sayısından
        // türetilemiyor.
        { tarih: bugun(), oyun: id, saniye, dogru: ozet.dogru, yanlis: ozet.yanlis, hatasiz: ozet.hatasiz },
      ].slice(
        -OYUN_GECMIS_SINIRI,
      ),
    )
  }

  // Donanım geri tuşu. Oyun katmanı bunu kaydetmiyordu: oyunun içindeyken geri
  // basmak arkadaki sekmeyi değiştiriyor, oyun açık kalıyordu.
  useGeriKatmani(secilenOyun !== null && bankaTuru === null, () => setSecilenOyun(null))
  useGeriKatmani(haritadanOyun !== undefined && bankaTuru === null, () => haritadanOyun?.kapat())
  useGeriKatmani(secilenDers !== null, () => dersiKapat())
  // Bölüm katmanı sonra açıldığı için yığında üstte kalıyor: geri tuşu önce
  // bölümü kapatıp dersin ızgarasına dönüyor.
  useGeriKatmani(secilenBolum !== null, () => setSecilenBolum(null))

  const oyunuKapat = () => {
    if (bankaTuru !== null) onBankaTuruBitti()
    else if (haritadanOyun) haritadanOyun.kapat()
    else setSecilenOyun(null)
  }

  /** Banka turunda oyunun havuzu bankadaki sorularla sınırlanıyor. */
  /** Ders kapanırken bölüm de kapanmalı; yoksa ders yeniden açıldığında eski
   *  bölümün içinde açılırdı. */
  const dersiKapat = () => {
    setSecilenBolum(null)
    setSecilenDers(null)
  }

  /*
    Bağlama giden ayar paketi.

    `useMemo` şart: yeni bir nesne her çizimde bağlamı değiştirilmiş sayar ve
    tur içindeki bütün oyun ekranı boşuna yeniden çizilirdi — sayaç her saniye
    tikliyor, yani çizim de her saniye geliyor.

    `secilebilir` banka turunda kapalı: o tur modu dinlemiyor (`etkinMod`).
  */
  const turAyari = useMemo(
    () => ({
      mod,
      setMod,
      secilebilir: bankaTuru === null,
    }),
    [mod, setMod, bankaTuru],
  )

  /**
   * Açık dersin ızgarasındaki kartlar.
   *
   * Bölüm kartı oyun kartıyla aynı ızgarada duruyor: ayrı bir başlık altına
   * alınsaydı iki oyunluk bir bölüm için ekranın yarısı başlığa giderdi.
   * Bölümün içindeyken yalnızca o bölümün oyunları listeleniyor.
   */
  const kartlar: Kart[] =
    !eskiDers
      ? []
      : secilenBolum !== null
        ? bolumunOyunlari(secilenBolum).map((oyun) => ({ tip: 'oyun' as const, oyun }))
        : [
            ...bolumsuzOyunlar(eskiDers.id).map((oyun) => ({ tip: 'oyun' as const, oyun })),
            ...dersinBolumleri(eskiDers.id).map((bolum) => ({ tip: 'bolum' as const, bolum })),
          ]

  /*
    Genel testin o anki turunun havuzu: sıradaki oyunun bankadaki bütün
    soruları.

    Banka test sürerken değişmiyor — doğru bilinenler testin sonunda bir kerede
    düşüyor. Tur tur düşseydi sıradaki oyunun havuzu test sürerken küçülür,
    aynı testin ortasında bir oyun sorusuz kalabilirdi.
  */
  const bankaSorulari =
    bankaTuru === null ? [] : banka.filter((k) => k.soru.oyun === bankaTuru.oyun)

  /** Açık dersin ailesi — başlıktaki geri tuşu bu renkte duruyor. */
  const acikAile = secilenDers === null ? AILE.turkce : AILE[secilenDers]
  // Izgaranın sütun sayısı (telefonda 2, tablette 3-4). Son satırda tek
  // kalan kart geniş çiziliyor; hangi kartın tek kaldığı sütuna bağlı.
  const sutun = izgaraSutunu(useYerlesim())

  return (
    /*
      Genel testte oyunun tanıtım penceresi hiç açılmıyor, tur kendiliğinden
      başlıyor. Bilgi bağlamla iniyor: pencereyi on sekiz oyun dosyasının her
      biri kendi çiziyor ve prop olsaydı aynı satır on sekiz kez yazılacaktı.
    */
    <GenelTestSaglayici value={bankaTuru === null ? null : { ilk: bankaTuru.ilk === true }}>
    <TurAyariSaglayici value={turAyari}>
    <div>
      {haritadanOyun === undefined && <>
      <header className="flex items-start gap-3 px-0.5 pt-1">
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-black tracking-[0.2em] text-ikincil">RABİ</p>
          <h1 className="mt-1 font-display text-[27px] font-extrabold tracking-tight">Oyunlar</h1>
        </div>

        {/* Araçlar'daki 🧰 ile aynı kutu ve aynı hiza; başlığın sonuna yapışan
            emoji sekme değiştikçe kayıyordu, sağ üstteki kutu sabit duruyor. */}
        <span
          className="grid size-11 shrink-0 place-items-center rounded-[15px] bg-yzm-kart text-[21px] leading-none"
          aria-hidden
        >
          <KatalogSimgesi anahtar="🎮" />
        </span>
      </header>

      <BankaSatiri
        toplam={banka.length}
        onAc={onBankayaGit}
        className="mt-4"
      />


      {/* Oyunlar turunun ilk adımı ders ızgarasındaki tanıtım kartını
          bekliyor; ana sayfadaki ders kutucuğundan gelindiyse de ızgara o
          adım boyunca görünüyor, yoksa kart bulunamaz ve tur takılırdı. */}
      {secilenDers === null || tanitimKarti ? (
        <>
          <h2 className="mt-5 mb-3 px-0.5 font-display text-lg font-extrabold tracking-tight text-primary">
            Dersler
          </h2>

          <div className="grid grid-cols-2 gap-3 tablet:grid-cols-3 yatay:grid-cols-4">
            {tanitimKarti}
            {tumDersler.map((ders, sira, liste) => {
              const aile = AILE[ders.id]
              const klasik = DERSLER.find((d) => d.id === ders.id)
              const sayi = (klasik ? dersinOyunlari(klasik.id).length : 0) + haritaDersOyunlari(ders.id).length
              // Tek sayıda ders varsa sonuncusu iki sütunu kaplıyor; yoksa
              // ızgarada yanı boş bir kart kalıyordu.
              const genis = (liste.length + (tanitimKarti ? 1 : 0)) % sutun === 1 && sira === liste.length - 1
              const giris = kartGirisi(sira)

              return (
                <button
                  key={ders.id}
                  type="button"
                  onClick={() => setSecilenDers(ders.id)}
                  style={giris.style}
                  /*
                    Kart bilerek basık: altı ders yan yana dizildiğinde uzun
                    kartlar listeyi üç ekran boyuna çıkarıyordu. Açıklama satırı
                    ve sağ alttaki ok daire de bu yüzden yok — ders adı ile
                    oyun sayısı zaten kartın söylediği her şey. Oynanan tur
                    sayısı da bir süre yanında duruyordu; kullanıcı kaldırttı.
                  */
                  className={cn(
                    'rounded-2xl p-3.5 text-left transition active:brightness-[0.97]',
                    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
                    aile.zemin,
                    genis ? 'col-span-full flex items-center gap-3.5' : 'flex flex-col',
                    giris.className,
                  )}
                >
                  <span
                    className="grid h-[42px] w-[42px] shrink-0 place-items-center rounded-[14px] bg-yuzey-saydam text-[21px] leading-none"
                    aria-hidden
                  >
                    {ders.id === 'fizik' ? <Atom size={21} /> : ders.id === 'ingilizce' ? <Languages size={21} /> : <KatalogSimgesi anahtar={ders.ikon} />}
                  </span>

                  <span className={cn('min-w-0', genis ? 'flex-1' : 'mt-2.5')}>
                    <span className="block font-display text-[16px] font-extrabold leading-[1.15] tracking-tight text-foreground">
                      {ders.ad}
                    </span>
                    <span className={cn('mt-1.5 block text-[11.5px] font-bold', aile.yazi)}>
                      {sayi} oyun
                    </span>
                  </span>
                </button>
              )
            })}
          </div>
        </>
      ) : (
        <>
          <div className="mt-5 mb-3 flex items-center gap-2.5 px-0.5">
            {/* Geri tuşu, dersin kendi renginde dolu bir daire.
                Önce çıplak bir oktu ve fark edilmiyordu: gri, çerçevesiz ve
                başlığın yanında kaybolan bir işaretti. Dolu daire hem dokunma
                hedefini (36 px) görünür kılıyor hem de hangi dersten
                çıkılacağını renkten söylüyor. */}
            <button
              type="button"
              onClick={() => (secilenBolum === null ? dersiKapat() : setSecilenBolum(null))}
              aria-label={secilenBolum === null ? 'Derslere dön' : 'Derse dön'}
              className={cn(
                'golge-kart grid h-9 w-9 shrink-0 place-items-center rounded-full transition active:scale-95',
                acikAile.zemin,
                acikAile.yazi,
              )}
            >
              <GeriSimgesi />
            </button>
            <h2 className="font-display text-lg font-extrabold tracking-tight">
              {secilenBolum === null ? tumDersler.find((d) => d.id === secilenDers)?.ad : bolumBul(secilenBolum).ad}
            </h2>
          </div>

          <div className="grid grid-cols-2 gap-3 tablet:grid-cols-3 yatay:grid-cols-4">
            {kartlar.map((kart, sira, liste) => {
              // Tek sayıda kart varsa sonuncusu iki sütunu birden kaplıyor;
              // yoksa ızgarada boş bir hücre kalırdı. Yatay düzen aynı kartın
              // geniş hâli.
              const genis = (liste.length + (tanitimKarti ? 1 : 0)) % sutun === 1 && sira === liste.length - 1

              if (kart.tip === 'bolum') {
                const bolumOyunlari = bolumunOyunlari(kart.bolum.id)
                return (
                  <BolumKarti
                    key={kart.bolum.id}
                    bolum={kart.bolum}
                    sira={sira}
                    aile={AILE[kart.bolum.ders]}
                    oyunSayisi={bolumOyunlari.length}
                    oynananTur={bolumOyunlari.reduce(
                      (toplam, o) => toplam + istatistikAl(kayitlar, o.id).oynananTur,
                      0,
                    )}
                    genis={genis}
                    onAc={() => setSecilenBolum(kart.bolum.id)}
                  />
                )
              }

              return (
                <OyunKarti
                  key={kart.oyun.id}
                  oyun={kart.oyun}
                  sira={sira}
                  aile={AILE[kart.oyun.ders]}
                  rekor={istatistikAl(kayitlar, kart.oyun.id).enIyiDogru}
                  genis={genis}
                  onAc={() => {
                    // Ses dosyaları tanıtım açılırken çözülüyor; oyun başlayınca
                    // yüklenseydi ilk cevabın sesi geç gelirdi. Dokunma aynı
                    // zamanda AudioContext'i açan kullanıcı etkileşimi oluyor.
                    sesleriHazirla(sesAcik)
                    if (kart.oyun.ders === 'turkce') setTurkceMod('rahat')
                    setSecilenOyun(kart.oyun.id)
                  }}
                />
              )
            })}
          </div>
          {secilenBolum === null && haritaOyunlari.length > 0 && (
            <section className={kartlar.length > 0 ? 'mt-5' : undefined} aria-labelledby="harita-oyunlari-baslik">
              <h3 id="harita-oyunlari-baslik" className="mb-2 px-0.5 font-display text-base font-extrabold">Ders Haritası Oyunları</h3>
              <div className="grid grid-cols-2 gap-3 tablet:grid-cols-3 yatay:grid-cols-4">
                {haritaOyunlari.map((oyun, sira, liste) => (
                  <OyunKartiGorunumu
                    key={oyun.id}
                    ikon={<KatalogSimgesi anahtar={HARITA_OYUN_SIMGELERI[oyun.ders]} />}
                    baslik={[oyun.ad]}
                    aile={acikAile}
                    rekor={0}
                    sira={sira}
                    genis={liste.length % sutun === 1 && sira === liste.length - 1}
                    onAc={() => { sesleriHazirla(sesAcik); setHaritaOyunu(oyun) }}
                  />
                ))}
              </div>
            </section>
          )}
        </>
      )}

      </>}

      {(acikOyun === 'yazim' || acikOyun === 'noktalama') && (
        <YazimOyunuEkrani
          // İki oyun aynı ekranı paylaşıyor; `key` olmasa biri kapanıp öteki
          // açılınca React turun state'ini yeniden kullanırdı.
          key={acikOyun}
          oyunId={acikOyun}
          istatistik={istatistikAl(kayitlar, acikOyun)}
          sesAcik={sesAcik}
          bankaSorulari={bankaSorulari}
          onTurBitti={(ozet, cevaplar, saniye, yarim) => turBitti(acikOyun, ozet, cevaplar, saniye, yarim)}
          gorulenler={soruGecmisi[acikOyun] ?? []}
          bildir={bildir}
          onCik={oyunuKapat}
        />
      )}
      {acikOyun === 'ses' && (
        <SesOyunuEkrani
          istatistik={istatistikAl(kayitlar, 'ses')}
          sesAcik={sesAcik}
          bankaSorulari={bankaSorulari}
          onTurBitti={(ozet, cevaplar, saniye, yarim) => turBitti('ses', ozet, cevaplar, saniye, yarim)}
          gorulenler={soruGecmisi.ses ?? []}
          bildir={bildir}
          onCik={oyunuKapat}
        />
      )}
      {acikOyun === 'oge' && (
        <OgeOyunuEkrani
          istatistik={istatistikAl(kayitlar, 'oge')}
          sesAcik={sesAcik}
          bankaSorulari={bankaSorulari}
          onTurBitti={(ozet, cevaplar, saniye, yarim) => turBitti('oge', ozet, cevaplar, saniye, yarim)}
          gorulenler={soruGecmisi.oge ?? []}
          bildir={bildir}
          onCik={oyunuKapat}
        />
      )}
      {acikOyun === 'soz' && (
        <SozOyunuEkrani
          istatistik={istatistikAl(kayitlar, 'soz')}
          sesAcik={sesAcik}
          bankaSorulari={bankaSorulari}
          onTurBitti={(ozet, cevaplar, saniye, yarim) => turBitti('soz', ozet, cevaplar, saniye, yarim)}
          gorulenler={soruGecmisi.soz ?? []}
          bildir={bildir}
          onCik={oyunuKapat}
        />
      )}
      {acikOyun === 'islem' && (
        <IslemOyunuEkrani
          istatistik={istatistikAl(kayitlar, 'islem')}
          sesAcik={sesAcik}
          bankaSorulari={bankaSorulari}
          onTurBitti={(ozet, cevaplar, saniye, yarim) => turBitti('islem', ozet, cevaplar, saniye, yarim)}
          gorulenler={soruGecmisi.islem ?? []}
          bildir={bildir}
          onCik={oyunuKapat}
        />
      )}
      {acikOyun === 'bolunme' && (
        <BolunmeOyunuEkrani
          istatistik={istatistikAl(kayitlar, 'bolunme')}
          sesAcik={sesAcik}
          bankaSorulari={bankaSorulari}
          onTurBitti={(ozet, cevaplar, saniye, yarim) => turBitti('bolunme', ozet, cevaplar, saniye, yarim)}
          gorulenler={soruGecmisi.bolunme ?? []}
          bildir={bildir}
          onCik={oyunuKapat}
        />
      )}
      {acikOyun === 'aci' && (
        <AciOyunuEkrani
          istatistik={istatistikAl(kayitlar, 'aci')}
          sesAcik={sesAcik}
          bankaSorulari={bankaSorulari}
          onTurBitti={(ozet, cevaplar, saniye, yarim) => turBitti('aci', ozet, cevaplar, saniye, yarim)}
          gorulenler={soruGecmisi.aci ?? []}
          bildir={bildir}
          onCik={oyunuKapat}
        />
      )}
      {acikOyun === 'ucgen' && (
        <UcgenOyunuEkrani
          istatistik={istatistikAl(kayitlar, 'ucgen')}
          sesAcik={sesAcik}
          bankaSorulari={bankaSorulari}
          onTurBitti={(ozet, cevaplar, saniye, yarim) => turBitti('ucgen', ozet, cevaplar, saniye, yarim)}
          gorulenler={soruGecmisi.ucgen ?? []}
          bildir={bildir}
          onCik={oyunuKapat}
        />
      )}
      {acikOyun === 'trigonometri' && (
        <TrigonometriOyunuEkrani
          istatistik={istatistikAl(kayitlar, 'trigonometri')}
          sesAcik={sesAcik}
          bankaSorulari={bankaSorulari}
          onTurBitti={(ozet, cevaplar, saniye, yarim) => turBitti('trigonometri', ozet, cevaplar, saniye, yarim)}
          gorulenler={soruGecmisi.trigonometri ?? []}
          bildir={bildir}
          onCik={oyunuKapat}
        />
      )}
      {acikOyun === 'harita' && (
        <HaritaOyunuEkrani
          istatistik={istatistikAl(kayitlar, 'harita')}
          sesAcik={sesAcik}
          bankaSorulari={bankaSorulari}
          onTurBitti={(ozet, cevaplar, saniye, yarim) => turBitti('harita', ozet, cevaplar, saniye, yarim)}
          gorulenler={soruGecmisi.harita ?? []}
          onCik={oyunuKapat}
          bildir={bildir}
        />
      )}
      {acikOyun === 'iklim' && (
        <IklimOyunuEkrani
          istatistik={istatistikAl(kayitlar, 'iklim')}
          sesAcik={sesAcik}
          bankaSorulari={bankaSorulari}
          onTurBitti={(ozet, cevaplar, saniye, yarim) => turBitti('iklim', ozet, cevaplar, saniye, yarim)}
          gorulenler={soruGecmisi.iklim ?? []}
          onCik={oyunuKapat}
          bildir={bildir}
        />
      )}
      {acikOyun === 'izohips' && (
        <IzohipsOyunuEkrani
          istatistik={istatistikAl(kayitlar, 'izohips')}
          sesAcik={sesAcik}
          bankaSorulari={bankaSorulari}
          onTurBitti={(ozet, cevaplar, saniye, yarim) => turBitti('izohips', ozet, cevaplar, saniye, yarim)}
          gorulenler={soruGecmisi.izohips ?? []}
          onCik={oyunuKapat}
          bildir={bildir}
        />
      )}
      {acikOyun === 'antlasma' && (
        <AntlasmaOyunuEkrani
          istatistik={istatistikAl(kayitlar, 'antlasma')}
          sesAcik={sesAcik}
          bankaSorulari={bankaSorulari}
          onTurBitti={(ozet, cevaplar, saniye, yarim) => turBitti('antlasma', ozet, cevaplar, saniye, yarim)}
          gorulenler={soruGecmisi.antlasma ?? []}
          bildir={bildir}
          onCik={oyunuKapat}
        />
      )}
      {acikOyun === 'kavram' && (
        <KavramOyunuEkrani
          istatistik={istatistikAl(kayitlar, 'kavram')}
          sesAcik={sesAcik}
          bankaSorulari={bankaSorulari}
          onTurBitti={(ozet, cevaplar, saniye, yarim) => turBitti('kavram', ozet, cevaplar, saniye, yarim)}
          gorulenler={soruGecmisi.kavram ?? []}
          bildir={bildir}
          onCik={oyunuKapat}
        />
      )}
      {acikOyun === 'anlatim' && (
        <AnlatimOyunuEkrani
          istatistik={istatistikAl(kayitlar, 'anlatim')}
          sesAcik={sesAcik}
          bankaSorulari={bankaSorulari}
          onTurBitti={(ozet, cevaplar, saniye, yarim) => turBitti('anlatim', ozet, cevaplar, saniye, yarim)}
          gorulenler={soruGecmisi.anlatim ?? []}
          bildir={bildir}
          onCik={oyunuKapat}
        />
      )}
      {acikOyun === 'koklu' && (
        <KokluOyunuEkrani
          istatistik={istatistikAl(kayitlar, 'koklu')}
          sesAcik={sesAcik}
          bankaSorulari={bankaSorulari}
          onTurBitti={(ozet, cevaplar, saniye, yarim) => turBitti('koklu', ozet, cevaplar, saniye, yarim)}
          gorulenler={soruGecmisi.koklu ?? []}
          bildir={bildir}
          onCik={oyunuKapat}
        />
      )}
      {/* Biyoloji ve dil bilgisi oyunları aynı çoktan seçmeli akışı paylaşır. */}
      {(acikOyun === 'ortak' || acikOyun === 'siniflandirma' || dilbilgisiOyunuMu(acikOyun)) && (
        <CoktanSecmeliOyunEkrani
          oyunId={acikOyun}
          istatistik={istatistikAl(dilbilgisiOyunuMu(acikOyun) && mod === 'turbo' ? turboKayitlari : kayitlar, acikOyun)}
          sesAcik={sesAcik}
          bankaSorulari={bankaSorulari}
          onTurBitti={(ozet, cevaplar, saniye, yarim) => turBitti(acikOyun, ozet, cevaplar, saniye, yarim)}
          gorulenler={soruGecmisi[acikOyun] ?? []}
          bildir={bildir}
          onCik={oyunuKapat}
        />
      )}
      {acikOyun === 'hucre' && (
        <HucreOyunuEkrani
          istatistik={istatistikAl(kayitlar, 'hucre')}
          sesAcik={sesAcik}
          bankaSorulari={bankaSorulari}
          onTurBitti={(ozet, cevaplar, saniye, yarim) => turBitti('hucre', ozet, cevaplar, saniye, yarim)}
          gorulenler={soruGecmisi.hucre ?? []}
          bildir={bildir}
          onCik={oyunuKapat}
        />
      )}
      {acikOyun === 'sirala' && (
        <SiralaOyunuEkrani
          istatistik={istatistikAl(kayitlar, 'sirala')}
          sesAcik={sesAcik}
          bankaSorulari={bankaSorulari}
          onTurBitti={(ozet, cevaplar, saniye, yarim) => turBitti('sirala', ozet, cevaplar, saniye, yarim)}
          gorulenler={soruGecmisi.sirala ?? []}
          bildir={bildir}
          onCik={oyunuKapat}
        />
      )}
      {acikOyun === 'tuzak' && (
        <TuzakOyunuEkrani
          istatistik={istatistikAl(kayitlar, 'tuzak')}
          sesAcik={sesAcik}
          bankaSorulari={bankaSorulari}
          onTurBitti={(ozet, cevaplar, saniye, yarim) => turBitti('tuzak', ozet, cevaplar, saniye, yarim)}
          gorulenler={soruGecmisi.tuzak ?? []}
          bildir={bildir}
          onCik={oyunuKapat}
        />
      )}
      {acikOyun === 'edebiyat' && (
        <EdebiyatOyunuEkrani
          istatistik={istatistikAl(kayitlar, 'edebiyat')}
          sesAcik={sesAcik}
          bankaSorulari={bankaSorulari}
          onTurBitti={(ozet, cevaplar, saniye, yarim) => turBitti('edebiyat', ozet, cevaplar, saniye, yarim)}
          gorulenler={soruGecmisi.edebiyat ?? []}
          bildir={bildir}
          onCik={oyunuKapat}
        />
      )}
      {acikOyun === 'periyodik' && (
        <PeriyodikOyunuEkrani
          istatistik={istatistikAl(kayitlar, 'periyodik')}
          sesAcik={sesAcik}
          bankaSorulari={bankaSorulari}
          onTurBitti={(ozet, cevaplar, saniye, yarim) => turBitti('periyodik', ozet, cevaplar, saniye, yarim)}
          gorulenler={soruGecmisi.periyodik ?? []}
          bildir={bildir}
          onCik={oyunuKapat}
        />
      )}
      {acikOyun === 'formul' && (
        <FormulOyunuEkrani
          istatistik={istatistikAl(kayitlar, 'formul')}
          sesAcik={sesAcik}
          bankaSorulari={bankaSorulari}
          onTurBitti={(ozet, cevaplar, saniye, yarim) => turBitti('formul', ozet, cevaplar, saniye, yarim)}
          gorulenler={soruGecmisi.formul ?? []}
          bildir={bildir}
          onCik={oyunuKapat}
        />
      )}
      {acikOyun === 'tepkime' && (
        <TepkimeOyunuEkrani
          istatistik={istatistikAl(kayitlar, 'tepkime')}
          sesAcik={sesAcik}
          bankaSorulari={bankaSorulari}
          onTurBitti={(ozet, cevaplar, saniye, yarim) => turBitti('tepkime', ozet, cevaplar, saniye, yarim)}
          gorulenler={soruGecmisi.tepkime ?? []}
          bildir={bildir}
          onCik={oyunuKapat}
        />
      )}
      {haritaOyunu && <HaritaMiniOyun oyun={haritaOyunu} sesAcik={sesAcik} onKapat={() => setHaritaOyunu(null)} />}
    </div>
    </TurAyariSaglayici>
    </GenelTestSaglayici>
  )
}

/**
 * Oyun Bankası girişi — tek satır.
 *
 * Önce arkadan sırıtan iki katmanla bir kart destesiydi; tasarım düz yüzeylere
 * geçince eğik katmanlar sayfadaki tek eğri parça olarak kaldı ve süs gibi
 * durdu. Şimdi tasarımın kendi deseni: solda sayının rozeti, ortada ad, sağda
 * eylem. Sayı kırmızı bir rozet değil, kartın en büyük yazısı — rozet uyarı
 * gibi duruyordu, buradaki bilgi.
 *
 * Dokunma hedefi "Oyna" düğmesi değil kartın tamamı; düğme onun içinde bir
 * yüzey, çünkü iç içe iki düğme olmaz.
 *
 * Altında bir süre oyun başına yanlış sayısını gösteren çipler vardı
 * (yazım, işlem, edebiyat); kullanıcı kaldırttı — dağılım bankanın içinde
 * zaten görünüyor, girişte yalnızca toplam kalıyor.
 */
function BankaSatiri({
  toplam,
  onAc,
  className,
}: {
  toplam: number
  onAc: () => void
  className?: string
}) {
  return (
    <button
      type="button"
      data-tanitim="oyun-bankasi-ac"
      onClick={onAc}
      className={cn(
        'golge-kart w-full rounded-[22px] bg-card p-3.5 text-left transition',
        'active:brightness-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
        className,
      )}
    >
      <span className="flex items-center gap-3">
        <span className="min-w-[58px] shrink-0 rounded-[16px] bg-primary-soft px-2.5 py-2 text-center">
          <span className="rakam block font-display text-[22px] leading-none font-extrabold text-primary">
            {toplam}
          </span>
          <span className="mt-1 block text-[9.5px] font-extrabold uppercase tracking-[0.12em] text-primary">
            soru
          </span>
        </span>

        <span className="min-w-0 flex-1">
          <span className="block font-display text-base font-extrabold tracking-tight">
            Oyun Bankası
          </span>
          <span className="mt-0.5 block text-[12.5px] font-medium leading-snug text-muted-foreground">
            {toplam > 0 ? 'Karıştırdıklarını tekrar oyna' : 'Karıştırdığın sorular burada birikir'}
          </span>
        </span>

        {/* Ok daire yerine yazılı düğme: bankaya girmek "ileri gitmek" değil,
            biriken soruları **oynamak** — dokunulduğunda ne olacağı okunsun. */}
        <span
          className="shrink-0 rounded-full bg-ikincil-dolu px-4 py-2 text-[13px] font-extrabold text-white"
          aria-hidden
        >
          Oyna
        </span>
      </span>

    </button>
  )
}

/**
 * Oyun kartı.
 *
 * Rekor hapı yalnızca oynanmış oyunlarda çıkıyor: "Rekor 0" yazan bir hap, hiç
 * denememiş oyuncuya geride kaldığını söylerdi.
 */
/**
 * Oyunu açan kart. Tanıtım turundaki "Tanıtım oyunu" kartı da bu
 * (`DemoOyunKarti`): turda gösterilen kart gerçek oyun kartından ayrı
 * yazılınca kart yeniden tasarlandığında turda eski görünüm kalıyordu.
 */
export function OyunKarti({ oyun, baslik = BASLIK_SATIRLARI[oyun.id], aile = AILE[oyun.ders], ...props }: Omit<
  React.ComponentProps<typeof OyunKartiGorunumu>, 'ikon' | 'baslik' | 'aile'
> & { oyun: OyunTanimi; baslik?: readonly [string, string]; aile?: Aile }) {
  return <OyunKartiGorunumu {...props} ikon={<KatalogSimgesi anahtar={oyun.ikon} />} baslik={baslik} aile={aile} />
}

function OyunKartiGorunumu({
  ikon,
  aile,
  rekor,
  genis,
  sira,
  onAc,
  baslik,
  tanitimHedefi,
}: {
  ikon: React.ReactNode
  aile: Aile
  rekor: number
  /** İki sütunu birden kaplayan yatay hâl. */
  genis: boolean
  /** Izgaradaki sırası — kartlar bu sırayla beliriyor. */
  sira: number
  onAc: () => void
  /** Kartın iki satırlık başlığı; tanıtım kartı oyunun adını değil kendi adını yazıyor. */
  baslik: readonly [string, string?]
  /** Tanıtım rehberinin aydınlattığı hedef (`data-tanitim`). */
  tanitimHedefi?: string
}) {
  const [ustSatir, altSatir] = baslik
  const giris = kartGirisi(sira)

  return (
    <button
      type="button"
      data-tanitim={tanitimHedefi}
      onClick={onAc}
      style={giris.style}
      className={cn(
        'relative rounded-[22px] p-4 text-left transition active:brightness-[0.97]',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
        aile.zemin,
        genis ? 'col-span-full flex items-center gap-3.5' : 'flex min-h-[168px] flex-col',
        giris.className,
      )}
    >
      {rekor > 0 && (
        <span
          className={cn(
            // Zemin `bg-card`: koyu temada aile rengi açılıyor, beyaz hapın
            // üstünde okunmuyordu. Kart zemini iki temada da yazının karşıt
            // tarafında kalıyor.
            'rakam rounded-full bg-card/85 px-2.5 py-1 text-[10.5px] font-extrabold',
            aile.yazi,
            genis ? 'order-3 shrink-0' : 'absolute right-3.5 top-3.5',
          )}
        >
          Rekor {rekor}
        </span>
      )}

      <span
        className="grid h-[46px] w-[46px] shrink-0 place-items-center rounded-[15px] bg-yuzey-saydam text-[23px] leading-none"
        aria-hidden
      >
        {ikon}
      </span>

      <span className={cn('min-w-0', genis ? 'flex-1' : 'mt-2.5')}>
        <span className="block font-display text-[16.5px] font-extrabold leading-[1.15] tracking-tight text-foreground">
          {ustSatir}
          {altSatir && <>{genis ? ' ' : <br />}{altSatir}</>}
        </span>
      </span>

      <span
        className={cn(
          'grid h-8 w-8 shrink-0 place-items-center rounded-full text-white',
          aile.ok,
          genis ? 'order-4' : 'mt-auto self-end',
        )}
        aria-hidden
      >
        <OkSimgesi />
      </span>
    </button>
  )
}

/**
 * Bölüm kartı — açılınca içindeki oyunlar geliyor.
 *
 * Oyun kartıyla aynı ölçüde ama rekor yerine kaç oyun taşıdığını yazıyor:
 * dokunmadan önce ekranın değişeceği anlaşılmalı, yoksa tur başlıyor sanılır.
 */
function BolumKarti({
  bolum,
  aile,
  oyunSayisi,
  oynananTur,
  genis,
  sira,
  onAc,
}: {
  bolum: BolumTanimi
  aile: Aile
  oyunSayisi: number
  oynananTur: number
  genis: boolean
  /** Izgaradaki sırası — kartlar bu sırayla beliriyor. */
  sira: number
  onAc: () => void
}) {
  const giris = kartGirisi(sira)

  return (
    <button
      type="button"
      onClick={onAc}
      style={giris.style}
      className={cn(
        'relative rounded-[22px] p-4 text-left transition active:brightness-[0.97]',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
        aile.zemin,
        genis ? 'col-span-full flex items-center gap-3.5' : 'flex min-h-[168px] flex-col',
        giris.className,
      )}
    >
      <span
        className="grid h-[46px] w-[46px] shrink-0 place-items-center rounded-[15px] bg-yuzey-saydam text-[23px] leading-none"
        aria-hidden
      >
        <KatalogSimgesi anahtar={bolum.ikon} />
      </span>

      <span className={cn('min-w-0', genis ? 'flex-1' : 'mt-2.5')}>
        <span className="block font-display text-[16.5px] font-extrabold leading-[1.15] tracking-tight text-foreground">
          {bolum.ad}
        </span>
        <span className={cn('mt-1.5 block text-[11.5px] font-bold', aile.yazi)}>
          {oyunSayisi} oyun
          {oynananTur > 0 && <> · {oynananTur} tur</>}
        </span>
      </span>

      <span
        className={cn(
          'grid h-8 w-8 shrink-0 place-items-center rounded-full text-white',
          aile.ok,
          genis ? 'order-4' : 'mt-auto self-end',
        )}
        aria-hidden
      >
        <OkSimgesi />
      </span>
    </button>
  )
}

function GeriSimgesi() {
  return (
    <svg
      viewBox="0 0 24 24"
      width={20}
      height={20}
      fill="none"
      stroke="currentColor"
      strokeWidth={2.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="m15 5-7 7 7 7" />
    </svg>
  )
}

function OkSimgesi() {
  return (
    <svg
      viewBox="0 0 24 24"
      width={17}
      height={17}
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
