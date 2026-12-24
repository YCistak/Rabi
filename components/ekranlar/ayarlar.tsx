'use client'

import { KatalogSimgesi } from '@/components/katalog-simgesi'
import { createContext, useContext, useEffect, useRef, useState } from 'react'
import type { LucideIcon } from 'lucide-react'
import {
  Bell,
  BellRing,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  Download,
  GraduationCap,
  Images,
  Palette,
  MessageSquare,
  Newspaper,
  RotateCcw,
  Shield,
  Target,
  Trash2,
  Upload,
  UserRound,
  Volume2,
  X,
} from 'lucide-react'
import { Alan, Anahtar, Buton, Cip, Etiket, GeriDugmesi, Not, Onay, useGeriEylemi } from '@/components/ui'
import { SaatSecici, SayiTekerlegi } from '@/components/secici'
import { TaniPaneli, useTaniKapisi } from '@/components/tanitim/tani-paneli'
import { SINIF_SECENEKLERI, egitimYili, mezunMu, sinifAdi } from '@/lib/hesap'
import type { EskiNot, Gorev } from '@/lib/yapilacaklar'
import type { TemaTercihi } from '@/lib/tema'
import type { AylikOzetArsivi } from '@/lib/ozet'
import type { OkumaSeansi } from '@/lib/konu/okuma-suresi'
import {
  HEDEF_ADIMI,
  HEDEF_EN_AZ,
  HEDEF_EN_COK,
  elenenSoruSayisi,
  yedegiDogrula,
  yedegiDenetimliUygula,
  yedekOlustur,
} from '@/lib/depo'
import {
  resimBoyutu,
  resimleriDisaAktar,
  resimleriIceAktar,
} from '@/lib/resim-depo'
import { yedekResimleriniAyir } from '@/lib/yedek-icerigi'
import { soruResimAnahtarlari } from '@/lib/yanlis-soru-kaynak'
import { cihazVerisiniSifirla } from '@/lib/sifirlama'
import type { BankaKaydi } from '@/lib/oyunlar/banka'
import type { BilinmeyenKart, KonuIlerlemeleri } from '@/lib/konu/ilerleme'
import type { Kaynak } from '@/lib/kaynak-takibi/kaynak'
import { gorevIzniIste, izinIste } from '@/lib/bildirim'
import { saatYaz } from '@/lib/hatirlatma'
import { AD_EN_AZ, adBiciminde, adGecerliMi } from '@/lib/ad'
import { bugun, cn, yeniId } from '@/lib/utils'
import { dosyayiPaylas } from '@/lib/paylas'
import { useGeriKatmani } from '@/lib/geri'
import type { SoruBankasiKaydi, SoruBankasiTestleri } from '@/lib/soru-bankasi/tip'
import type {
  Ayarlar,
  Deneme,
  Devamsizlik,
  GunlukKayit,
  Hedef,
  KazanilanRozet,
  OkulYili,
  OyunKayitlari,
  OyunTurKaydi,
  PomodoroAyar,
  PomodoroSeans,
  PuanTuru,
  Sablon,
  YanlisSoru,
  Yedek,
} from '@/lib/types'
import { geriYuklemeOncesiKopyala } from '@/lib/geri-yukleme-kopyasi'
import { YEDEK_DOSYA_EN_BUYUK } from '@/lib/yedek-sema'

/** Alan seçilmemişken satırda ve çipte görünen ad. */
const ALANSIZ_ADI = 'Karar vermedim'

const PUAN_TURU_ADI: Record<PuanTuru, string> = {
  say: 'Sayısal',
  ea: 'Eşit Ağırlık',
  soz: 'Sözel',
  dil: 'Dil',
}

/**
 * Çip olarak sunulan alanlar — dördü de.
 *
 * Dil bir süre listede yoktu ("azınlıkta, listeyi uzatıyor" diye) ve yalnızca
 * ayarı zaten 'dil' olan eski kullanıcıya gösteriliyordu; kurulumla birlikte
 * geri geldi. Dil öğrencisi alanını seçemeyince hedef listesi süzülmüyor ve
 * YDT şablonu önerilmiyordu.
 */
const SECILEBILIR_TURLER: PuanTuru[] = ['say', 'ea', 'soz', 'dil']

/**
 * Seçenekleri açılıp kapanan ayarların kimlikleri. Serbest metin yerine birlik
 * hâlinde: yeni bir açılır ayar eklerken burada da tanımlanması gerekiyor,
 * yazım hatası sessizce hiç açılmayan bir satıra dönüşmesin.
 */
type AyarId =
  | 'ad'
  | 'hedef'
  | 'alan'
  | 'sinif'
  | 'hatirlatma-saati'
  | 'tema'

/** Görünüm satırında yazan ad; sıra çiplerdeki sırayla aynı. */
const TEMA_ADI: Record<TemaTercihi, string> = { sistem: 'Telefona uy', acik: 'Açık', koyu: 'Koyu' }

/** Bayt sayısını okunur hâle getirir: 5242880 → "5,0 MB". */
function boyutYaz(bayt: number): string {
  if (bayt < 1024 * 1024) return `${Math.max(1, Math.round(bayt / 1024))} KB`
  return `${(bayt / (1024 * 1024)).toFixed(1).replace('.', ',')} MB`
}

export function AyarlarEkrani({
  kayitliSablonlar,
  ayarlar,
  setAyarlar,
  bekleyenBildirim,
  onYasalAc,
  onGeriBildirimAc,
  onYeniliklerAc,
  onTanitimiBaslat,
  bekleyenGeriBildirim,
  yedeklenecek,
}: {
  /** Yedeğe giren kullanıcı şablonları — ekranda düzenlenmiyor. */
  kayitliSablonlar: Sablon[]
  ayarlar: Ayarlar
  /** Gönderilmeyi bekleyen hatalı soru bildirimi sayısı. */
  bekleyenBildirim: number
  /** Gizlilik ve Koşullar ekranını açar. */
  onYasalAc: () => void
  onGeriBildirimAc: () => void
  onYeniliklerAc: () => void
  /** Tanıtım kayıtlarını sıfırlar ve ana turu başlatır. */
  onTanitimiBaslat: () => void
  bekleyenGeriBildirim: number
  setAyarlar: (guncelleyici: Ayarlar | ((onceki: Ayarlar) => Ayarlar)) => void
  /** Yedeğe girecek bütün veri — fotoğraflar hariç. */
  yedeklenecek: {
    denemeler: Deneme[]
    okulYillari: OkulYili[]
    gunlukKayitlar: GunlukKayit[]
    devamsizlik: Devamsizlik[]
    yanlisSorular: YanlisSoru[]
    rozetler: KazanilanRozet[]
    oyunlar: OyunKayitlari
    oyunGecmisi: OyunTurKaydi[]
    /** Eski yedeklerde yok; `Yedek` tipinde de isteğe bağlı. */
    oyunBankasi?: BankaKaydi[]
    bankaDusen?: number
    /** Konu Anlatımı kayıtları — okunan konular ve bilinmeyen kartlar. */
    konuIlerleme?: KonuIlerlemeleri
    bilinmeyenKartlar?: BilinmeyenKart[]
    /** Kaldırılan Konu Takibi'nin eski yedek verisi; uyumluluk için korunur. */
    yksKonuTakibi?: unknown
    /** Kaynak Takibi — test kitapları ve bitirilen konular. */
    kaynakTakibi?: Kaynak[]
    soruBankasi?: SoruBankasiKaydi
    /** Soru Bankası — bitirilen testlerin süresi ve sonucu. */
    soruBankasiTestleri?: SoruBankasiTestleri
    /** Aylık özet arşivi — yıllık özetin dayanağı. */
    aylikOzetler?: AylikOzetArsivi
    okumaGecmisi?: OkumaSeansi[]
    /** Yapılacaklar — günün görevleri. */
    notlar?: Gorev[]
    eskiNotlar?: EskiNot[]
    pomodoroGecmis: PomodoroSeans[]
    /** Kilitli uygulama listesi burada; yedekten dönen kullanıcı yeniden seçmesin. */
    pomodoroAyar: PomodoroAyar
    hedef: Hedef | null
  }
}) {
  /**
   * Seçenekleri açık duran ayar; aynı anda yalnız biri açılabiliyor.
   *
   * Önce bütün çipler hep görünüyordu ve Ayarlar altı ekran boyu bir çip
   * duvarıydı: kullanıcı aradığı ayarı bulmak için onlarca seçeneğin arasından
   * kaydırıyordu. Artık satır ne seçili olduğunu sağında yazıyor, çipler ancak
   * satıra dokununca açılıyor.
   */
  const tani = useTaniKapisi()
  const geri = useGeriEylemi()
  const [acikAyar, setAcikAyar] = useState<AyarId | null>(null)
  /**
   * Ad alanının taslağı: kayda geçmemiş yazım.
   *
   * `null` "taslak yok, kayıtlı ad görünüyor" demek. Geçersiz bir ad (üç
   * harften kısa) doğrudan ayarlara yazılsaydı kullanıcı adını silerken
   * uygulama bir anlığına adsız kalır, satır kapanınca da o hâlde kaydolurdu.
   */
  const [adTaslagi, setAdTaslagi] = useState<string | null>(null)
  const adMetni = adTaslagi ?? ayarlar.ad
  const adUyarisi = adTaslagi !== null && !adGecerliMi(adTaslagi)
  const [sifirlamaAcik, setSifirlamaAcik] = useState(false)
  const [tanitimOnayi, setTanitimOnayi] = useState(false)
  const [yedekSecimiAcik, setYedekSecimiAcik] = useState(false)
  const [bekleyenYedek, setBekleyenYedek] = useState<Yedek | null>(null)
  const yedekIslemde = useRef(false)
  const [durum, setDurum] = useState<string | null>(null)
  const [izinReddedildi, setIzinReddedildi] = useState(false)
  const [fotoBoyut, setFotoBoyut] = useState(0)
  const dosyaRef = useRef<HTMLInputElement>(null)

  /** Seçenekli bir satırı açıp kapatan ortak prop'lar. */
  const acilir = (id: AyarId) => ({
    onClick: () => {
      // Ad satırı kapanırken kaydedilmemiş taslak da düşüyor: geri açıldığında
      // kayıtlı olmayan bir adı görmek, kaydedilmiş sanmaya yol açardı.
      setAdTaslagi(null)
      setAcikAyar((a) => (a === id ? null : id))
    },
    acikMi: acikAyar === id,
    sag: <AcilirOk acik={acikAyar === id} />,
  })

  /**
   * Hatırlatmayı açarken izin de istenir. Android'de izin bir kez kalıcı olarak
   * reddedildiyse `izinIste` sistem penceresini bile açmadan false döner —
   * bu yüzden anahtar sessizce kapalı kalmak yerine ne yapması gerektiğini yazıyor.
   */
  const hatirlatmaDegistir = async () => {
    if (ayarlar.bildirimAcik) {
      setAyarlar((o) => ({ ...o, bildirimAcik: false }))
      setIzinReddedildi(false)
      return
    }
    const izinli = await izinIste()
    setIzinReddedildi(!izinli)
    if (izinli) setAyarlar((o) => ({ ...o, bildirimAcik: true }))
  }

  /**
   * Görev hatırlatmalarını açarken izin de soruluyor; reddedilse de anahtar
   * açık kalıyor (tercih), bildirim ise izin verilene kadar kurulmuyor ve
   * aynı uyarı notu çıkıyor. Web'de (`null`) sorulmuyor.
   */
  const gorevHatirlatmaDegistir = async () => {
    if (ayarlar.gorevHatirlatma) {
      setAyarlar((o) => ({ ...o, gorevHatirlatma: false }))
      return
    }
    setAyarlar((o) => ({ ...o, gorevHatirlatma: true }))
    const izinli = await gorevIzniIste()
    if (izinli === false) setIzinReddedildi(true)
  }

  // Soru çizimleri de fotoğraf deposunda; çizimi olmayan anahtar dışa
  // aktarırken ve boyut ölçülürken sessizce atlanıyor.
  const resimIdleri = yedeklenecek.yanlisSorular.flatMap(soruResimAnahtarlari)

  // Fotoğrafların toplam boyutu, kullanıcı "fotoğrafları da ekle" derken ne
  // kadar büyük bir dosya çıkacağını bilsin diye önceden ölçülüyor.
  useEffect(() => {
    if (resimIdleri.length === 0) {
      setFotoBoyut(0)
      return
    }
    let iptal = false
    void resimBoyutu(resimIdleri).then((b) => {
      if (!iptal) setFotoBoyut(b)
    })
    return () => {
      iptal = true
    }
    // Kimlik listesi her çizimde yeniden oluşuyor; uzunluğu yeterli bir ölçü.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resimIdleri.length])

  const yedekJson = async (fotograflarla: boolean) => {
    const resimler = fotograflarla ? await resimleriDisaAktar(resimIdleri) : undefined
    return JSON.stringify(
      yedekOlustur({ ...yedeklenecek, sablonlar: kayitliSablonlar, ayarlar, resimler }),
      null,
      2,
    )
  }

  const dosyayaIndir = async (fotograflarla: boolean) => {
    if (yedekIslemde.current || bekleyenYedek || sifirlamaAcik) return
    yedekIslemde.current = true
    setDurum('Yedek hazırlanıyor…')
    try {
      const json = await yedekJson(fotograflarla)
      // Dosya adındaki gün yerel: UTC günü gece yarısından sonra dünü yazıyordu.
      const ad = `rabi-yedek-${bugun()}${
        fotograflarla ? '-fotografli' : ''
      }.json`
      // Cihazda paylaş penceresi açılıyor (WebView blob indiremiyor, bkz.
      // `lib/paylas.ts`); tarayıcıda doğrudan iniyor.
      const sonuc = await dosyayiPaylas(
        new Blob([json], { type: 'application/json' }),
        ad,
        'Rabi yedeği',
        `Rabi yedeği · ${ad}`,
      )
      setDurum(
        sonuc === 'indirildi'
          ? 'Yedek dosyası indirildi (İndirilenler klasörüne bak).'
          : sonuc === 'paylasildi'
            ? 'Yedek gönderildi.'
            : sonuc === 'iptal'
              ? ''
              : 'Yedek kaydedilemedi, tekrar dene.',
      )
    } catch {
      setDurum('Yedek kaydedilemedi, tekrar dene.')
    } finally {
      yedekIslemde.current = false
    }
  }

  const geriYukle = async (yedek: Yedek) => {
    if (yedekIslemde.current) return
    yedekIslemde.current = true
    setDurum('Yedek yükleniyor…')

    // Yükleme geri alınabilsin: hata ekranı bu kopyayı geri yazabiliyor
    // (`lib/geri-yukleme-kopyasi.ts`). Kopya alınamazsa yükleme yapılmıyor.
    try {
      await geriYuklemeOncesiKopyala()
    } catch {
      yedekIslemde.current = false
      setDurum('Mevcut verilerinin kopyası alınamadı, yedek yüklenmedi. Cihazda yer açıp tekrar dene.')
      return
    }

    let elenen: number
    let hazir: Yedek
    try {
      elenen = elenenSoruSayisi(yedek)
      hazir = yedekResimleriniAyir(yedek)
      const resimler = hazir.resimler ?? {}
      if (Object.keys(resimler).length) await resimleriIceAktar(resimler)
    } catch {
      yedekIslemde.current = false
      setDurum('Yedek yüklenemedi. Mevcut fotoğraflar değiştirilmedi.')
      return
    }
    try {
      yedegiDenetimliUygula(hazir)
    } catch {
      yedekIslemde.current = false
      setDurum('Yedek kaydedilemedi. Önceki fotoğrafların silinmedi; cihazda yer açıp tekrar dene.')
      return
    }

    setDurum(
      elenen > 0
        ? `Yedek yüklendi. ${elenen} yanlış soru kaydı atlandı — bu yedek fotoğrafsız alınmış.`
        : 'Yedek yüklendi, uygulama yenileniyor…',
    )
    setTimeout(() => window.location.reload(), elenen > 0 ? 2500 : 600)
  }

  return (
    <div>
      {/* Sayfam'ın altından açılıyor: geri düğmeli alt ekran başlığı (`BaslikSatiri` ile aynı ölçü). */}
      <header className="flex items-start gap-3">
        {geri && <GeriDugmesi onClick={geri} />}
        <div className="min-w-0 flex-1">
          {/* Başlığa beş dokunuş tanıtım rehberinin gizli tanı kaydını açar (geliştirici aracı). */}
          <h1 className="font-display text-[26px] leading-11 font-extrabold tracking-tight" onClick={tani.dokun}>Ayarlar</h1>
          {tani.acik && <TaniPaneli onKapat={tani.kapat} />}
        </div>

        {/* Simge başlığın içinden çıkıp sağ üste taşındı (Araçlar'daki 🧰 ile
            aynı kutu, aynı hiza): başlığın sonuna yapışan emoji sekmeden
            sekmeye başlığın bittiği yeri kaydırıyor, sağ üstteki kutu ise üç
            sekmede de aynı noktada duruyor. */}
        <span
          className="grid size-11 shrink-0 place-items-center rounded-[15px] bg-yzm-kart text-yzm-koyu"
          aria-hidden
        >
          <KatalogSimgesi anahtar="⚙️" boyut={24} />
        </span>
      </header>

      {/* Yatay tablette bölümler iki sütuna akıyor (`tablet-sutunlar`). */}
      <div className="tablet-sutunlar mt-4 space-y-4">
        {/* Görünüm bölümü yok: tek tema var, seçilecek bir şey kalmadı. */}

        {/* ------------------------------ Çalışma ------------------------- */}
        <Bolum baslik="Çalışma" ton="calisma">
          <Satir
            Simge={UserRound}
            baslik="Adım"
            deger={ayarlar.ad || 'Belirtilmedi'}
            {...acilir('ad')}
          />
          {acikAyar === 'ad' && (
            <GenisAlan tam>
              <div className="mb-1.5 flex items-baseline justify-between gap-3">
                <Etiket className="mb-0">Adın</Etiket>
                {/* Uzunluk kuralı kurulumdakiyle aynı: orada iki harf isteyip
                    burada tek harfe izin vermek, aynı alanın iki ekranda iki
                    ayrı kural tanıması olurdu. */}
                {adUyarisi && (
                  <span role="alert" className="text-xs font-medium text-danger">
                    En az {AD_EN_AZ} harf yaz
                  </span>
                )}
              </div>
              <Alan
                value={adMetni}
                // İlk harf büyütülüyor: `autoCapitalize` yalnızca klavyeye
                // verilen bir ipucu ve her klavye onu dinlemiyor.
                onChange={(e) => setAdTaslagi(adBiciminde(e.target.value))}
                // Kayda giren değer kırpılıyor ama yazarken kırpılmıyor:
                // aradaki boşluğu silmek kullanıcının elinden alınmamalı.
                // Geçersiz ad kaydedilmiyor; taslak alanda kalıyor ki kullanıcı
                // yazdığını kaybetmesin ve uyarıyı görsün.
                onBlur={(e) => {
                  if (!adGecerliMi(e.target.value)) return
                  setAyarlar((o) => ({ ...o, ad: e.target.value.trim() }))
                  setAdTaslagi(null)
                }}
                aria-invalid={adUyarisi}
                placeholder="Adını yaz"
                autoCapitalize="words"
                autoCorrect="off"
                spellCheck={false}
                maxLength={24}
                className={adUyarisi ? 'border-danger focus-visible:border-danger' : undefined}
              />
            </GenisAlan>
          )}

          <Satir
            Simge={Target}
            baslik="Günlük soru hedefim"
            deger={ayarlar.gunlukHedef}
            {...acilir('hedef')}
          />
          {acikAyar === 'hedef' && (
            <GenisAlan tam>
              {/* Kurulumdaki tekerleğin aynısı: iki yerde iki farklı seçim
                  biçimi olsaydı kullanıcı hedefi değiştirmeye geldiğinde
                  tanımadığı bir arayüzle karşılaşırdı. */}
              <SayiTekerlegi
                deger={ayarlar.gunlukHedef}
                onDegis={(yeni) => setAyarlar((o) => ({ ...o, gunlukHedef: yeni }))}
                enAz={HEDEF_EN_AZ}
                enCok={HEDEF_EN_COK}
                adim={HEDEF_ADIMI}
                etiket="Günlük soru hedefi"
              />
              {/* Tekerlek onar artıyor; eski bir kurulumdan 315 gibi
                  bir sayı kalmışsa kullanıcı onu görebilmeli. */}
              {ayarlar.gunlukHedef % HEDEF_ADIMI !== 0 && (
                <AlanNotu>
                  Şu an <strong className="rakam text-foreground">{ayarlar.gunlukHedef}</strong>{' '}
                  seçili. Tekerleğe dokunursan en yakın basamağa oturur.
                </AlanNotu>
              )}
            </GenisAlan>
          )}

          <Satir
            Simge={GraduationCap}
            baslik="Alanım"
            deger={ayarlar.puanTuru ? PUAN_TURU_ADI[ayarlar.puanTuru] : ALANSIZ_ADI}
            {...acilir('alan')}
          />
          {acikAyar === 'alan' && (
          <GenisAlan>
            <Cipler>
              {SECILEBILIR_TURLER.map((tur) => (
                <Cip
                  key={tur}
                  secili={ayarlar.puanTuru === tur}
                  onClick={() => setAyarlar((o) => ({ ...o, puanTuru: tur }))}
                >
                  {PUAN_TURU_ADI[tur]}
                </Cip>
              ))}
              {/* Kararsızlık da bir cevap ve geri dönülebilir olmalı: kurulumda
                  "Karar vermedim" diyen öğrenci burada alanını seçiyor, alanını
                  değiştiren de buraya dönebiliyor. Çip olmasaydı bir kez alan
                  seçen bir daha kararsıza dönemezdi. */}
              <Cip
                secili={ayarlar.puanTuru === null}
                onClick={() => setAyarlar((o) => ({ ...o, puanTuru: null }))}
              >
                {ALANSIZ_ADI}
              </Cip>
            </Cipler>
          </GenisAlan>
          )}

          <Satir
            Simge={ClipboardList}
            baslik="Sınıfım"
            deger={sinifAdi(ayarlar.buYilSinif)}
            {...acilir('sinif')}
          />
          {acikAyar === 'sinif' && (
          <GenisAlan>
            <Cipler>
              {SINIF_SECENEKLERI.map((sinif) => (
                <Cip
                  key={sinif}
                  secili={sinif === ayarlar.buYilSinif}
                  onClick={() =>
                    setAyarlar((onceki) => ({
                      ...onceki,
                      buYilSinif: sinif,
                      // Elle seçim, bulunduğumuz ders yılına sabitlenir; otomatik
                      // ilerleme bundan sonraki eylülde devreye girer
                      sinifYili: egitimYili(),
                      // Mezunluktan çıkılıyorsa elle girilen OBP de kalkıyor:
                      // okuyan öğrencinin OBP'si henüz kesin değil, orada elle
                      // girilmiş bir sayıyı taşımak yanlış kesinlik olurdu.
                      elleObp: mezunMu(sinif) ? onceki.elleObp : null,
                    }))
                  }
                >
                  {sinifAdi(sinif)}
                </Cip>
              ))}
            </Cipler>
            {/* "Her eylülde bir üst sınıfa geçer" notu kaldırıldı: satırın
                kendi açıklaması zaten bunu söylüyordu. */}
          </GenisAlan>
          )}

          {/*
            Odak kilidi ve Rahatsız Etme burada **yok**.

            İkisi bir süre hem burada hem Pomodoro'nun tepesinde duruyordu ve
            iki kopya zamanla birbirinden ayrıldı. İkisi de yalnızca çalışma
            turu boyunca yaşıyor; turdan bağımsız bir anlamları yok ve buradan
            açılan bir koruma, turu başlatan ekranda görünmüyordu. Tek yerleri
            artık Pomodoro sekmesindeki "Odak koruması" satırı
            (`components/odak/odak-ayarlari.tsx`).
          */}
        </Bolum>

        {/* ------------------------------ Hatırlatma ---------------------- */}
        <Bolum baslik="Hatırlatma" ton="hatirlatma">
          <Satir
            Simge={Bell}
            baslik="Günlük hatırlatma"
            onClick={() => void hatirlatmaDegistir()}
            basiliMi={ayarlar.bildirimAcik}
            sag={<Anahtar acik={ayarlar.bildirimAcik} />}
          />

          {/* Saat seçimi kendi satırında: bildirim anahtarının altına doğrudan
              dokuz çip serilince "Günlük hatırlatma" ile saat aynı ayar gibi
              okunuyordu. Ayrı satır hem seçili saati sağında yazıyor hem de
              çipler ancak dokununca açılıyor. */}
          {ayarlar.bildirimAcik && (
            <Satir
              Simge={Bell}
              baslik="Hatırlatma saati"
              deger={saatYaz(ayarlar.hatirlatmaSaati, ayarlar.hatirlatmaDakikasi)}
              {...acilir('hatirlatma-saati')}
            />
          )}

          {ayarlar.bildirimAcik && acikAyar === 'hatirlatma-saati' && (
            <GenisAlan tam>
              {/* Sistemin `<input type="time">` seçicisi kaldırıldı: telefon
                  İngilizceyse AM/PM düzeninde açılıyor ve uygulamanın her
                  yerindeki 24 saatlik "20.00" biçimiyle çelişiyordu. */}
              <SaatSecici
                saat={ayarlar.hatirlatmaSaati}
                dakika={ayarlar.hatirlatmaDakikasi}
                onDegis={({ saat, dakika }) =>
                  setAyarlar((o) => ({ ...o, hatirlatmaSaati: saat, hatirlatmaDakikasi: dakika }))
                }
              />

              {/* Seçili saat satırın sağında zaten yazıyor; burada tekrar
                  etmiyor. Kalan tek cümle bildirimin ne sıklıkta geleceği. */}
              <AlanNotu>
                Günde en fazla bir bildirim gelir; o gün soru girdiysen hiç gelmez.
              </AlanNotu>
            </GenisAlan>
          )}

          {/* Günlük hatırlatmadan bağımsız: saat yazılan görevden beş dakika
              önce gelir (`lib/gorev-bildirimi.ts`). Varsayılan açık. */}
          <Satir
            Simge={BellRing}
            baslik="Görev hatırlatmaları (5 dk önce)"
            onClick={() => void gorevHatirlatmaDegistir()}
            basiliMi={ayarlar.gorevHatirlatma}
            sag={<Anahtar acik={ayarlar.gorevHatirlatma} />}
          />

          {izinReddedildi && (
            <GenisAlan tam>
              <Not tur="uyari">
                Bildirim izni verilmedi. Telefonun Ayarlar → Uygulamalar → Rabi → Bildirimler
                bölümünden açman gerekiyor; sonra buraya dönüp tekrar dene.
              </Not>
            </GenisAlan>
          )}
        </Bolum>

        {/* ---------------------------- Görünüm --------------------------- */}
        {/* Tema kurulumda sorulmuyor, yalnız burada (kullanıcı kararı, 2026-10-28). */}
        <Bolum baslik="Görünüm" ton="gorunum">
          <Satir Simge={Palette} baslik="Tema" deger={TEMA_ADI[ayarlar.tema]} {...acilir('tema')} />
          {acikAyar === 'tema' && (
          <GenisAlan>
            <Cipler>
              {(Object.keys(TEMA_ADI) as TemaTercihi[]).map((tema) => (
                <Cip key={tema} secili={ayarlar.tema === tema} onClick={() => setAyarlar((o) => ({ ...o, tema }))}>
                  {TEMA_ADI[tema]}
                </Cip>
              ))}
            </Cipler>
          </GenisAlan>
          )}
        </Bolum>

        {/* ------------------------------ Ses ----------------------------- */}
        <Bolum baslik="Ses" ton="ses">
          <Satir
            Simge={Volume2}
            baslik="Mini oyun sesleri"
            onClick={() => setAyarlar((o) => ({ ...o, oyunSesi: !o.oyunSesi }))}
            basiliMi={ayarlar.oyunSesi}
            sag={<Anahtar acik={ayarlar.oyunSesi} />}
          />

          {/* "Mini oyun müziği" anahtarı ve "Müzik parçası" satırı kaldırıldı:
              oyunlarda artık arka plan müziği yok, yalnızca efektler var.
              `ayarlar.oyunMuzigi` ve `ayarlar.oyunMuzikTuru` kayıtta duruyor
              ama okunmuyor; alanları silmek eski yedekleri bozardı. */}
        </Bolum>

        {/* -------------------- Gizlilik ve koşullar ---------------------- */}
        {/* Burada "Hatalı soru bildirimi" ve "Çökme raporları" diye iki bölüm
            vardı; ikisi de anahtarları kalkınca ayar listesinin ortasında duran
            birer paragrafa dönüşmüştü. Metinler kendi ekranına taşındı
            (`components/ekranlar/yasal.tsx`), geriye onu açan tek satır kaldı.
            O ekran da metni kendisi göstermiyor, GitHub Pages'teki sayfaları
            tarayıcıda açıyor — tek kopya. */}
        <Bolum baslik="Yasal" ton="yasal">
          <Satir
            Simge={Shield}
            baslik="Gizlilik ve Koşullar"
            onClick={onYasalAc}
            sag={<ChevronRight size={18} className="shrink-0 text-muted-foreground/50" aria-hidden />}
          />
          {bekleyenBildirim > 0 && (
            <GenisAlan tam>
              <AlanNotu>
                {bekleyenBildirim} hatalı soru bildirimi gönderilmeyi bekliyor.
              </AlanNotu>
            </GenisAlan>
          )}
        </Bolum>

        {/* ----------------------------- Destek --------------------------- */}
        {/* Play yorumları buranın yerini tutmuyor: yorumda sürüm ve telefon
            yazmıyor, cevap da verilemiyor. Ekranın kendisi
            `components/ekranlar/geri-bildirim.tsx`. */}
        <Bolum baslik="Destek" ton="destek">
          <Satir
            Simge={Newspaper}
            baslik="Yenilikler"
            onClick={onYeniliklerAc}
            sag={<ChevronRight size={18} className="shrink-0 text-muted-foreground/50" aria-hidden />}
          />
          <Satir
            Simge={MessageSquare}
            baslik="Öneri ve hata bildir"
            onClick={onGeriBildirimAc}
            sag={<ChevronRight size={18} className="shrink-0 text-muted-foreground/50" aria-hidden />}
          />
          <Satir
            Simge={RotateCcw}
            baslik="Tanıtımı yeniden başlat"
            onClick={() => {
              if (!yedekIslemde.current && !bekleyenYedek && !sifirlamaAcik) setTanitimOnayi(true)
            }}
            sag={<ChevronRight size={18} className="shrink-0 text-muted-foreground/50" aria-hidden />}
          />
          {bekleyenGeriBildirim > 0 && (
            <GenisAlan tam>
              <AlanNotu>
                {bekleyenGeriBildirim} bildirim gönderilmeyi bekliyor.
              </AlanNotu>
            </GenisAlan>
          )}
        </Bolum>

        {/* ------------------------------ Veri ---------------------------- */}
        {/* Yedekleme işlemleri önce tek satırın altında çerçeveli düğmelerden
            oluşan ayrı bir blok hâlindeydi; ekranın geri kalanı satır diliyle
            konuşurken orası gri bir levha gibi duruyordu. Her işlem kendi satırı
            oldu. Fotoğraf seçimi ayrı bir işlem değil, indirmenin içindeki karar. */}
        <Bolum baslik="Veri" ton="veri">
          <Satir
            Simge={Download}
            baslik="Yedeği indir"
            onClick={() => {
              if (yedekIslemde.current || bekleyenYedek || sifirlamaAcik) return
              if (resimIdleri.length > 0) setYedekSecimiAcik(true)
              else void dosyayaIndir(false)
            }}
          />

          <Satir
            Simge={Upload}
            baslik="Yedeği yükle"
            onClick={() => {
              if (!yedekIslemde.current && !bekleyenYedek && !sifirlamaAcik) dosyaRef.current?.click()
            }}
            sag={
              <ChevronRight
                size={18}
                strokeWidth={2.6}
                className="shrink-0 text-muted-foreground/50"
                aria-hidden
              />
            }
          />

          {/* Yedeğin ne taşıdığını anlatan paragraf şimdilik kaldırıldı.
              İşlem sonucu (`durum`) duruyor: yedek alındı mı, yüklendi mi —
              onu söylemeyen bir düğme çalışmamış gibi görünür. */}
          {durum && (
            <GenisAlan tam>
              <Not>{durum}</Not>
            </GenisAlan>
          )}

          {/* Sıfırla düğmesi satırın kendi içinde: altında ayrı bir alan
              olduğunda araya ayırıcı çizgi giriyor ve düğme başka bir ayara
              aitmiş gibi duruyordu. */}
          <Satir
            Simge={Trash2}
            baslik="Tüm veriyi sil"
            sag={
              <button
                type="button"
                onClick={() => { if (!yedekIslemde.current && !bekleyenYedek) setSifirlamaAcik(true) }}
                className="flex h-[34px] shrink-0 items-center gap-1.5 rounded-full bg-ikincil-dolu px-3.5 text-[12.5px] font-extrabold text-white transition active:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ikincil"
              >
                <Trash2 size={14} aria-hidden />
                Sıfırla
              </button>
            }
          />
        </Bolum>
      </div>

      <input
        ref={dosyaRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={async (e) => {
          const dosya = e.currentTarget.files?.[0]
          e.currentTarget.value = ''
          if (!dosya || yedekIslemde.current || bekleyenYedek || sifirlamaAcik) return
          // Çok büyük dosya belleğe okunurken WebView'ı düşürebiliyor.
          if (dosya.size > YEDEK_DOSYA_EN_BUYUK) {
            setDurum(`Yedek dosyası çok büyük (en çok ${Math.round(YEDEK_DOSYA_EN_BUYUK / 1024 / 1024)} MB). Verilerin değiştirilmedi.`)
            return
          }
          yedekIslemde.current = true
          try {
            const sonuc = yedegiDogrula(await dosya.text())
            if ('hata' in sonuc) setDurum(sonuc.hata)
            else {
              setDurum(null)
              setBekleyenYedek(sonuc.yedek)
            }
          } catch {
            setDurum('Yedek dosyası okunamadı. Verilerin değiştirilmedi.')
          } finally {
            yedekIslemde.current = false
          }
        }}
      />

      <Onay
        acik={bekleyenYedek !== null}
        baslik="Mevcut veriler değiştirilsin mi?"
        aciklama="Yedekteki kayıtlar bu cihazdaki kayıtların yerini alabilir. Fotoğrafı bulunmayan yanlış soru kayıtları yüklenmez. İstersen önce mevcut verilerinin yedeğini indir."
        onayMetni="Yedeği yükle"
        onOnayla={() => {
          if (bekleyenYedek) void geriYukle(bekleyenYedek)
        }}
        onIptal={() => setBekleyenYedek(null)}
      />

      <Onay
        acik={sifirlamaAcik}
        baslik="Her şey silinsin mi?"
        aciklama="Bütün denemeler, okul notların, soru kayıtların, yanlış soru fotoğrafların, soru çizimlerin ve şablonların kalıcı olarak silinecek. Önce yedek almadıysan geri dönüşü yok."
        onayMetni="Hepsini sil"
        onOnayla={async () => {
          if (yedekIslemde.current || bekleyenYedek) return
          yedekIslemde.current = true
          setDurum('Veriler siliniyor…')
          if (!(await cihazVerisiniSifirla())) {
            yedekIslemde.current = false
            setDurum('Tüm veriler silinemedi. Bazı veriler silinmiş olabilir. Sıfırlamayı tekrar deneyebilirsin.')
            return
          }
          window.location.reload()
        }}
        onIptal={() => setSifirlamaAcik(false)}
      />

      <Onay
        acik={tanitimOnayi}
        baslik="Tanıtım baştan başlasın mı?"
        aciklama="Ana tur hemen başlar, ekran turları da ilk girişte yeniden çıkar. Verilerine dokunulmaz."
        onayMetni="Başlat"
        tehlikeli={false}
        onOnayla={() => {
          setTanitimOnayi(false)
          onTanitimiBaslat()
        }}
        onIptal={() => setTanitimOnayi(false)}
      />

      <YedekSecimi
        acik={yedekSecimiAcik}
        fotografBoyutu={fotoBoyut}
        onSec={(fotograflarla) => {
          setYedekSecimiAcik(false)
          void dosyayaIndir(fotograflarla)
        }}
        onKapat={() => setYedekSecimiAcik(false)}
      />

    </div>
  )
}

/** Yedek dosyasına Yanlış Soru Bankası fotoğraflarının eklenip eklenmeyeceğini sorar. */
function YedekSecimi({
  acik,
  fotografBoyutu,
  onSec,
  onKapat,
}: {
  acik: boolean
  fotografBoyutu: number
  onSec: (fotograflarla: boolean) => void
  onKapat: () => void
}) {
  useGeriKatmani(acik, onKapat)

  if (!acik) return null

  return (
    <div
      className="katman-zemin fixed inset-0 z-50 flex items-end justify-center bg-black/40 px-4 pt-[calc(1rem+var(--guvenli-ust))] pb-[calc(1rem+var(--guvenli-alt))]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="yedek-secimi-baslik"
    >
      <div className="alt-pencere-girisi w-full max-w-md rounded-2xl border border-border bg-card p-5">
        <div className="flex items-start gap-3">
          <div className="grid size-10 shrink-0 place-items-center rounded-[14px] bg-yzm-kart text-yzm-koyu">
            <Images size={19} aria-hidden />
          </div>
          <div className="min-w-0 flex-1">
            <p id="yedek-secimi-baslik" className="font-display text-lg font-extrabold">
              Fotoğraflar da indirilsin mi?
            </p>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
              Yanlış Soru Bankası’ndaki fotoğrafları da yedek dosyasına ekleyebilirsin.
              {fotografBoyutu > 0 && (
                <>
                  {' '}Fotoğraflı dosya yaklaşık{' '}
                  {/* Base64'e çevrilince veri yaklaşık 4/3 büyüyor. */}
                  <span className="font-extrabold text-foreground">
                    {boyutYaz((fotografBoyutu * 4) / 3)}
                  </span>{' '}
                  daha büyük olur.
                </>
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={onKapat}
            aria-label="Kapat"
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-muted/70 text-muted-foreground active:bg-muted"
          >
            <X size={16} strokeWidth={2.4} aria-hidden />
          </button>
        </div>

        <div className="mt-5 flex flex-col gap-2 sm:flex-row">
          <Buton bicim="ikincil" className="flex-1" onClick={() => onSec(false)}>
            Fotoğrafsız indir
          </Buton>
          <Buton className="flex-1" onClick={() => onSec(true)}>
            Fotoğraflarla indir
          </Buton>
        </div>
      </div>
    </div>
  )
}

/**
 * Satır ikonunun zemini bölümün rengini taşır: Çalışma kırmızı, Hatırlatma sarı,
 * Görünüm turuncu, Ses mor, Yasal mavi, Destek yeşil, Veri turkuaz. Satır ayrı renk almaz; ton
 * `Bolum`dan bağlamla gelir ki bir kategorideki kutucuklar hep aynı renkte kalsın.
 */
type SatirRengi = 'calisma' | 'hatirlatma' | 'gorunum' | 'ses' | 'yasal' | 'destek' | 'veri'

const IKON_RENGI: Record<SatirRengi, string> = {
  calisma: 'bg-ayar-calisma text-ayar-calisma-koyu',
  hatirlatma: 'bg-ayar-hatirlatma text-ayar-hatirlatma-koyu',
  gorunum: 'bg-ayar-gorunum text-ayar-gorunum-koyu',
  ses: 'bg-ayar-ses text-ayar-ses-koyu',
  yasal: 'bg-ayar-yasal text-ayar-yasal-koyu',
  destek: 'bg-ayar-destek text-ayar-destek-koyu',
  veri: 'bg-ayar-veri text-ayar-veri-koyu',
}

const BolumTonu = createContext<SatirRengi>('calisma')

/**
 * Ayar bölümü: üstte küçük başlık, altında satırların toplandığı tek kart.
 * Dokuz ayrı kart alt alta dizildiğinde hangi ayarın nerede olduğu ancak
 * kaydırarak bulunuyordu.
 */
function Bolum({
  baslik,
  ton,
  children,
}: {
  baslik: string
  ton: SatirRengi
  children: React.ReactNode
}) {
  return (
    <BolumTonu.Provider value={ton}>
    <section>
      <h2 className="mb-2 ml-1 text-[11.5px] font-extrabold uppercase tracking-[0.09em] text-muted-foreground">
        {baslik}
      </h2>
      {/* Ayracı `Satir` kendi çiziyor (bkz. `AYRAC`). Burada bir zamanlar
          "ilk çocuk dışında her çocuğa çizgi" kuralı vardı; `GenisAlan` da bir
          çocuk olduğu için çizgi ayarı bir sonrakinden değil **kendi
          seçeneklerinden** ayırıyordu ve "Mini oyun müziği" anahtarı ile onun
          Arcade/Lo-fi seçimi iki ayrı ayar gibi duruyordu. */}
      <div className="golge-kart overflow-hidden rounded-[22px] bg-card">{children}</div>
    </section>
    </BolumTonu.Provider>
  )
}

/** Seçenekli satırların sağındaki, açıkken dönen ok. */
function AcilirOk({ acik }: { acik: boolean }) {
  return (
    <ChevronDown
      size={18}
      strokeWidth={2.6}
      aria-hidden
      className={cn('shrink-0 text-muted-foreground/50 transition-transform', acik && 'rotate-180')}
    />
  )
}

/** Satırın üstündeki ayraç; bölümün ilk satırında çizilmiyor. */
const AYRAC = 'border-t border-border first:border-t-0'

/**
 * Bir ayar satırı: ikon · başlık · sağda değer ya da denetim.
 *
 * Ayraç çizgisi burada: her satır **kendi üstüne** çiziyor, bölümün ilki
 * hariç. Böylece çizgi hep iki ayarın arasına düşüyor; bir ayarın kendi
 * seçenekleri (`GenisAlan`) çizgisiz kalıp satıra bağlı görünüyor. Koşullu
 * satırlarda da doğru: baştaki satır çizilmezse `:first-child` sonrakine geçer.
 */
function Satir({
  Simge,
  baslik,
  deger,
  sag,
  onClick,
  basiliMi,
  acikMi,
}: {
  Simge: LucideIcon
  baslik: string
  deger?: React.ReactNode
  sag?: React.ReactNode
  onClick?: () => void
  /** Aç/kapa satırlarında anahtarın durumu. */
  basiliMi?: boolean
  /** Altındaki alanı açıp kapatan satırlarda. */
  acikMi?: boolean
}) {
  const renk = useContext(BolumTonu)
  const icerik = (
    <>
      <span
        className={cn(
          'grid size-[42px] shrink-0 place-items-center rounded-[14px]',
          IKON_RENGI[renk],
        )}
      >
        <Simge size={22} aria-hidden />
      </span>

      {/* Satırın altındaki açıklama yazıları kaldırıldı: ayarın adı zaten ne
          olduğunu söylüyordu ve her satırın ikinci bir cümlesi listeyi iki
          katına çıkarıyordu. */}
      <span className="min-w-0 flex-1">
        <span className="block text-[14.5px] font-extrabold leading-tight">{baslik}</span>
      </span>

      {/* Sağdaki değer seçili olanı söylüyor: çiplere bakmadan okunuyor. */}
      {deger !== undefined && (
        <span className="rakam shrink-0 text-[13px] font-extrabold text-primary">
          {deger}
        </span>
      )}
      {sag}
    </>
  )

  if (!onClick) {
    return <div className={cn(AYRAC, 'flex items-center gap-3 px-3.5 py-2.5')}>{icerik}</div>
  }

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={basiliMi}
      aria-expanded={acikMi}
      className={cn(
        AYRAC,
        'flex w-full items-center gap-3 px-3.5 py-2.5 text-left transition active:bg-muted',
        'focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring',
      )}
    >
      {icerik}
    </button>
  )
}

/**
 * Açılır satırların sağındaki ok. Tasarımda çizilmemiş ama bir yeri olmalı:
 * dokununca açılan bir satırın dokunulabildiği başka türlü anlaşılmıyor.
 */
function AcOk({ acik }: { acik: boolean }) {
  return (
    <ChevronDown
      size={18}
      strokeWidth={2.6}
      aria-hidden
      className={cn(
        'shrink-0 text-muted-foreground/50 transition-transform',
        acik && 'rotate-180',
      )}
    />
  )
}

/**
 * Bir satıra ait seçeneklerin durduğu alan. Ayrı kart açmıyor; seçim hangi
 * ayara aitse onun altında, ikon genişliği kadar girintili duruyor.
 * `tam` girintiyi kaldırır (uzun metinler ve iç içe listeler için).
 */
function GenisAlan({ tam, children }: { tam?: boolean; children: React.ReactNode }) {
  return (
    // Ayraç yok: bu alan üstündeki satırın parçası, ondan ayrılmamalı.
    // `acilir-giris` satırın altında doğmasını sağlıyor: yerinde beliren bir
    // liste, dokunulan satırla ilgisiz bir şey açılmış gibi duruyordu.
    <div className={cn('acilir-giris pb-3.5 pr-3.5 pt-0.5', tam ? 'pl-3.5' : 'pl-[68px]')}>
      {children}
    </div>
  )
}

function Cipler({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-wrap gap-1.5">{children}</div>
}

/** Seçeneklerin altındaki küçük açıklama. `ust` false ise üst boşluğu almaz. */
function AlanNotu({ ust = true, children }: { ust?: boolean; children: React.ReactNode }) {
  return (
    <p
      className={cn(
        'text-[11.5px] font-medium leading-snug text-muted-foreground',
        ust && 'mt-2.5',
      )}
    >
      {children}
    </p>
  )
}

/** Aç/kapa anahtarının görüntüsü; tıklama satırın kendisinde. */
