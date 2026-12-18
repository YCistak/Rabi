'use client'

import { useEffect, useMemo, useState } from 'react'
import { CalendarDays, MessageCircle, Plus, X } from 'lucide-react'
import type { Ayarlar, GunlukKayit, Sablon, SoruKaydi } from '@/lib/types'
import { bosSayisi, gunOzeti } from '@/lib/hesap'
import { calismaSirasi, sadelestir } from '@/lib/dersler'
import { HAZIR_SABLONLAR } from '@/lib/sablonlar'
import { useGeriKatmani } from '@/lib/geri'
import { bosSifir, herhangiDolu } from '@/lib/bos-sifir'
import { useAsagiKaydirKapat } from '@/lib/asagi-kaydir'
import { bugun, cn, gunKaydir, tariheCevir, tariheYaz, yediGunlukSerit } from '@/lib/utils'
import { Alan, BaslikSatiri, Buton, Halka, Kart, Not, useKapatmaOnayi } from '@/components/ui'
import { DersSeridi } from '@/components/ders-seridi'
import { SesliGirisSayfasi, type DenemeBaslangici } from '@/components/sesli-giris'
import { AY_ADLARI, HaftaSeridi, Takvim, type GunIsareti } from '@/components/takvim'
import { useYerlesim } from '@/lib/yerlesim'
import { useBugun } from '@/lib/gorunurluk'

const MESAJ_SURESI = 2400

/**
 * "12 Eylül" — `tarihYaziKisa` gün adını da ekliyor ve "12 Eylül Cumartesi"
 * halkanın yanındaki 21 piksellik başlığa sığmıyor; hafta şeridi günü zaten
 * gösteriyor.
 */
function gunBasligi(iso: string): string {
  const d = tariheCevir(iso)
  return `${d.getDate()} ${AY_ADLARI[d.getMonth()]}`
}

/** Yazılan metni 0–9999 arası sayıya indirger; boş kalırsa boş döner. */
export function sayiya(ham: string): string {
  const temiz = ham.replace(/[^0-9]/g, '').slice(0, 4)
  return temiz === '' ? '' : String(Number(temiz))
}

/**
 * Yeni soru girişlerini günün mevcut satırlarına ekler; aynı ders varsa
 * sayıları üstüne toplar. Hem "Soru ekle" hem "Rabi'ye anlat" kaydı aynı
 * birleştirme kuralını kullanır.
 */
export function soruGirisleriniBirlestir(
  mevcut: SoruKaydi[],
  eklenenler: readonly SoruKaydi[],
): SoruKaydi[] {
  let sonuc = mevcut
  for (const giris of eklenenler) {
    const i = sonuc.findIndex((s) => sadelestir(s.ders) === sadelestir(giris.ders))
    if (i === -1) {
      sonuc = [
        ...sonuc,
        { ders: giris.ders, toplam: giris.toplam, dogru: giris.dogru, yanlis: giris.yanlis },
      ]
    } else {
      sonuc = sonuc.map((s, j) =>
        j === i
          ? {
              ...s,
              toplam: s.toplam + giris.toplam,
              dogru: s.dogru + giris.dogru,
              yanlis: s.yanlis + giris.yanlis,
            }
          : s,
      )
    }
  }
  return sonuc
}

/**
 * Soru Takibi (`tasarim/soru-takibi.dc.html`).
 *
 * Ekranın omurgası üç kart: günün halkası ve dört sayısı, seçili günün
 * haftası (altında katlanabilir ay takvimi) ve ders satırları. Ay takvimi
 * eskiden ekranın tepesinde sürekli açıktı ve ilk ekranı tek başına
 * dolduruyordu; asıl iş — bugüne soru girmek — onun altında kalıyordu.
 * Hafta şeridi yedi güne bakmaya yetiyor, daha eskisi için takvim açılıyor.
 */
export function SoruTakibiEkrani({
  kayitlar,
  setKayitlar,
  kaydiKalicilastir,
  ayarlar,
  sablonlar = HAZIR_SABLONLAR,
  onDenemeAc,
  tanitim,
}: {
  kayitlar: GunlukKayit[]
  setKayitlar: (guncelleyici: GunlukKayit[] | ((onceki: GunlukKayit[]) => GunlukKayit[])) => void
  kaydiKalicilastir: (guncelleyici: (onceki: GunlukKayit[]) => GunlukKayit[]) => boolean
  ayarlar: Ayarlar
  sablonlar?: Sablon[]
  onDenemeAc?: (baslangic: DenemeBaslangici) => void
  /**
   * Başlangıç turunda ekleme sayfasının açık olup olmadığını tur belirliyor:
   * sayfa ancak tur o adımdayken açık. Kendi state'inde kalsaydı turda geri
   * gidilince sayfa açık kalır, aydınlatılan düğmenin üstünü örterdi.
   */
  tanitim?: { formAcik: boolean; formuAc: () => void; formuKapat: () => void }
}) {
  const bugunIso = useBugun()
  // null = bugünü izle; açıkça seçilen geçmiş gün kendi tarihinde kalır.
  const [secilenGun, setSecilenGun] = useState<string | null>(null)
  const secili = secilenGun ?? bugunIso
  const [ay, setAy] = useState(() => tariheCevir(bugunIso))
  const [takvimAcik, setTakvimAcik] = useState(false)
  /*
    Tablette ay takvimi açık başlıyor: sağ sütunun işi takvim ve geçmiş,
    kapalı takvimle o sütunda yalnız yedi günlük şerit kalıyordu. Düğme yine
    kapatıyor. Yerleşim ilk karede (statik derleme) 'telefon' geliyor, o
    yüzden etkide.
  */
  const yerlesim = useYerlesim()
  useEffect(() => {
    if (yerlesim !== 'telefon') setTakvimAcik(true)
  }, [yerlesim])
  const [sayfaAcik, setSayfaAcik] = useState(false)
  const [sesliAcik, setSesliAcik] = useState(false)
  const [mesaj, setMesaj] = useState<string | null>(null)
  const [kayitHatasi, setKayitHatasi] = useState('')

  useEffect(() => {
    if (secilenGun === null) setAy(tariheCevir(bugunIso))
  }, [bugunIso, secilenGun])

  const seciliKayit = kayitlar.find((k) => k.tarih === secili)
  const ozet = gunOzeti(seciliKayit)
  const hedef = ayarlar.gunlukHedef

  const isaretler = useMemo(() => {
    const harita = new Map<string, GunIsareti>()
    for (const kayit of kayitlar) {
      const toplam = gunOzeti(kayit).toplam
      if (toplam === 0) continue
      const doluluk = hedef > 0 ? Math.min(1, toplam / hedef) : 1
      harita.set(kayit.tarih, { doluluk })
    }
    return harita
  }, [kayitlar, hedef])

  /**
   * Soru yalnızca **bugüne ve düne** girilebilir.
   *
   * Bir günlük telafi payı var; daha eski günler açılıyor ama okunur. Gelecek
   * günler takvimde hiç seçilemiyor — orada bakılacak bir şey de yok.
   */
  const dunIso = gunKaydir(bugunIso, -1)
  const bugunMu = secili === bugunIso
  const dunMu = secili === dunIso
  const duzenlenebilir = bugunMu || dunMu

  const gunSec = (tarih: string) => {
    setSecilenGun(tarih === bugunIso ? null : tarih)
    setAy(tariheCevir(tarih))
  }

  /** Seçili günün kayıt satırlarını değiştirir; gün boşalırsa kaydı tamamen siler. */
  const gunuGuncelle = (
    degistir: (satirlar: SoruKaydi[]) => SoruKaydi[],
    yeniGiris = false,
  ) => {
    const guncelGun = bugun()
    // Yeni giriş için dakika kontrolünü bekleme; satır düzenlemesi ise
    // ekranda görülen güne bağlı kalmalı.
    const hedefGun = yeniGiris && secilenGun === null ? guncelGun : secili
    if (hedefGun !== guncelGun && hedefGun !== gunKaydir(guncelGun, -1)) return 'tarih' as const
    const guncelle = (onceki: GunlukKayit[]) => {
      const mevcut = onceki.find((k) => k.tarih === hedefGun)
      const yeniSatirlar = degistir(mevcut?.kayitlar ?? [])
      const digerleri = onceki.filter((k) => k.tarih !== hedefGun)
      if (yeniSatirlar.length === 0) return digerleri
      return [...digerleri, { tarih: hedefGun, kayitlar: yeniSatirlar }].sort((a, b) =>
        a.tarih.localeCompare(b.tarih),
      )
    }
    // Yeni girişin formunu ancak yazma başarıyla tamamlandığında kapat.
    if (yeniGiris) return kaydiKalicilastir(guncelle) ? 'tamam' as const : 'depo' as const
    setKayitlar(guncelle)
    return 'tamam' as const
  }

  const girisHatasi = (neden: 'tarih' | 'depo') => setKayitHatasi(
    neden === 'tarih'
      ? 'Bu tarih artık düzenlenemiyor. Girdiğin sayılar kaydedilmedi.'
      : 'Girdiğin sayılar bu cihaza kaydedilemedi. Tekrar dene.',
  )

  const soyle = (metin: string) => {
    setMesaj(metin)
    window.setTimeout(() => setMesaj((o) => (o === metin ? null : o)), MESAJ_SURESI)
  }

  /**
   * Alt sayfadan gelen giriş aynı derse **ekleniyor**, üstüne yazılmıyor:
   * öğle bir 20 soru, akşam bir 20 soru giren öğrenci ikinci girişte ilkini
   * kaybetmemeli. Satırdaki kutular ise doğrudan düzenliyor — orada
   * görünen sayı zaten günün toplamı.
   */
  const girisKaydet = (ders: string, toplam: number, dogru: number, yanlis: number) => {
    const kaydedildi = gunuGuncelle(
      (satirlar) => soruGirisleriniBirlestir(satirlar, [{ ders, toplam, dogru, yanlis }]),
      true,
    )
    if (kaydedildi !== 'tamam') {
      girisHatasi(kaydedildi)
      return
    }
    setSayfaAcik(false)
  }

  const sesliSorulariKaydet = (eklenenler: SoruKaydi[]) => {
    if (eklenenler.length === 0) return false
    const kaydedildi = gunuGuncelle((satirlar) => soruGirisleriniBirlestir(satirlar, eklenenler), true)
    if (kaydedildi !== 'tamam') {
      girisHatasi(kaydedildi)
      return false
    }
    soyle(`${eklenenler.length} ders eklendi`)
    return true
  }

  const satirGuncelle = (indeks: number, alan: keyof Omit<SoruKaydi, 'ders'>, ham: string) => {
    const sayi = Number(sayiya(ham)) || 0
    gunuGuncelle((satirlar) => satirlar.map((s, i) => (i === indeks ? { ...s, [alan]: sayi } : s)))
  }

  const satirlar = seciliKayit?.kayitlar ?? []
  const hedefTuttu = ozet.toplam >= hedef && hedef > 0
  const oran = hedef > 0 ? Math.min(1, ozet.toplam / hedef) : 0
  const halkaRengi = hedefTuttu ? 'var(--success)' : 'var(--primary-parlak)'

  // Şeritteki yedi günün toplamı; bugün ortada kalır, ay takvimi eskisini açar.
  const haftaToplami = useMemo(
    () =>
      yediGunlukSerit(bugunIso).reduce(
        (t, iso) => t + gunOzeti(kayitlar.find((k) => k.tarih === iso)).toplam,
        0,
      ),
    [bugunIso, kayitlar],
  )

  const bugunDon = () => {
    gunSec(bugunIso)
  }

  return (
    <div>
      <BaslikSatiri arac="soru" baslik="Soru Takibi" />
      {/*
        Tablette iki sütun (sayfa en az 42rem genişse; dar dikey Android
        tablette tek sütun kalıyor): solda günün girişi — özet, Soru ekle,
        ders kutuları; sağda takvim (hafta şeridi + ay). Kap sorgusu
        (`@container`) yalnız tablette kuruluyor, telefonda eşleşen yok.
      */}
      <div className="tablet:@container">
      <div className={cn(
        'flex flex-col gap-3.5',
        'tablet:@min-[42rem]:grid tablet:@min-[42rem]:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] tablet:@min-[42rem]:grid-rows-[auto_auto_auto_auto_1fr] tablet:@min-[42rem]:gap-x-6',
      )}>
        {/* Günün hâli: halka, mesaj, çubuk ve dört sayı. */}
        <Kart className="rounded-3xl tablet:@min-[42rem]:col-start-1 tablet:@min-[42rem]:row-start-1">
          <div className="flex items-center gap-4">
            <Halka deger={ozet.toplam} hedef={hedef} boyut={112} kalinlik={10} renk={halkaRengi}>
              <span className="rakam text-[30px] font-black leading-none text-primary">
                {ozet.toplam}
              </span>
              <span className="rakam mt-1 text-[11.5px] font-bold text-muted-foreground">
                {hedef} soru
              </span>
            </Halka>
            <div className="min-w-0 flex-1">
              <p className="font-display text-[21px] font-extrabold tracking-tight">
                {bugunMu ? 'Bugün' : dunMu ? 'Dün' : gunBasligi(secili)}
              </p>
              <p className="mt-1 text-[13.5px] leading-snug text-muted-foreground">
                {!duzenlenebilir
                  ? ozet.toplam === 0
                    ? 'O gün soru girilmemiş.'
                    : `O gün ${ozet.toplam} soru çözmüşsün.`
                  : ozet.toplam === 0
                    ? 'Henüz soru girmedin.'
                    : hedefTuttu
                      ? 'Günlük hedefi tutturdun.'
                      : `Hedefe ${hedef - ozet.toplam} soru kaldı.`}
              </p>
              <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-2 rounded-full transition-[width] duration-400"
                  style={{
                    width: `${Math.round(oran * 100)}%`,
                    background: halkaRengi,
                  }}
                />
              </div>
            </div>
          </div>

          <div className="mt-3.5 grid grid-cols-4 gap-2">
            <OzetKutusu etiket="Soru" deger={ozet.toplam} className="text-primary" />
            <OzetKutusu etiket="Doğru" deger={ozet.dogru} className="text-success" />
            <OzetKutusu etiket="Yanlış" deger={ozet.yanlis} className="text-danger" />
            <OzetKutusu etiket="Boş" deger={ozet.bos} />
          </div>
        </Kart>

        {/* Hafta şeridi (ortak takvim); ay takvimi altında katlanıyor. Dünden
            eskisi salt okunur olduğu için soluk, yarından sonrası kapalı. */}
        <HaftaSeridi
          className="tablet:@min-[42rem]:col-start-2 tablet:@min-[42rem]:row-span-5 tablet:@min-[42rem]:row-start-1 tablet:@min-[42rem]:self-start tablet:@min-[42rem]:rounded-3xl tablet:@min-[42rem]:px-3 tablet:@min-[42rem]:pb-3"
          secili={secili}
          onSec={gunSec}
          bugunIso={bugunIso}
          isaretler={isaretler}
          enGecIso={bugunIso}
          solukMu={(iso) => iso < dunIso}
          ek={
            <>
              <p className="rakam text-[12.5px] font-bold text-muted-foreground/70">
                {haftaToplami} soru
              </p>
              <button
                type="button"
                onClick={() => {
                  setTakvimAcik((o) => !o)
                  setAy(tariheCevir(secili))
                }}
                aria-expanded={takvimAcik}
                aria-label={takvimAcik ? 'Takvimi kapat' : 'Takvimi aç'}
                className={cn(
                  'ml-auto inline-flex h-8 w-8 items-center justify-center rounded-[11px] transition-colors',
                  takvimAcik
                    ? 'bg-primary-soft text-primary'
                    : 'bg-muted/60 text-muted-foreground active:bg-muted',
                )}
              >
                <CalendarDays size={17} aria-hidden />
              </button>
            </>
          }
        >
          {takvimAcik && (
            <div className="acilir-giris mt-2 border-t border-dashed border-primary/25 px-1 pt-3">
              <Takvim
                ay={ay}
                onAyDegis={setAy}
                secili={secili}
                onSec={gunSec}
                isaretler={isaretler}
                bugunIso={bugunIso}
                enGecIso={bugunIso}
                solukMu={(iso) => iso < dunIso}
              />
            </div>
          )}
        </HaftaSeridi>

        {duzenlenebilir ? (
          <div className="flex gap-2.5 tablet:@min-[42rem]:col-start-1">
            <Buton
              data-tanitim="soru-ekle"
              onClick={() => { setKayitHatasi(''); tanitim ? tanitim.formuAc() : setSayfaAcik(true) }}
              className="h-[54px] flex-1 rounded-[18px] text-base"
            >
              <Plus size={19} strokeWidth={2.8} aria-hidden />
              Soru ekle
            </Buton>
            {!tanitim && (
              <Buton
                bicim="ikincil"
                onClick={() => { setKayitHatasi(''); setSesliAcik(true) }}
                aria-label="Rabi'ye anlat"
                className="h-[54px] shrink-0 rounded-[18px] px-4 text-[15px]"
              >
                <MessageCircle size={18} strokeWidth={2.3} aria-hidden />
                Rabi&apos;ye anlat
              </Buton>
            )}
          </div>
        ) : (
          // Tek satırlık sarı şerit: eskiden gerekçeyi anlatan üç cümlelik bir
          // not ve "Bugüne dön" bağlantısı vardı; kullanıcı yalnızca kuralı
          // istedi. Bugüne dönmenin yolu takvimin kendisi.
          <Not tur="uyari" className="rounded-2xl text-center text-[13px] font-extrabold tablet:@min-[42rem]:col-start-1">
            Sadece bugüne ve düne soru girebilirsin
          </Not>
        )}

        <div className="flex items-center justify-between gap-2 px-1 pt-0.5 tablet:@min-[42rem]:col-start-1">
          <p className="text-[13px] font-extrabold uppercase tracking-wide text-muted-foreground">
            Dersler
          </p>
          {satirlar.length > 0 && (
            <p className="rakam text-[12.5px] font-bold text-muted-foreground">
              {satirlar.length} ders
            </p>
          )}
        </div>

        {satirlar.length === 0 ? (
          <div className="rounded-[20px] border border-dashed border-border px-4 py-6 text-center tablet:@min-[42rem]:col-start-1">
            <p className="text-sm font-bold">
              {bugunMu
                ? 'Bugüne henüz ders eklemedin'
                : dunMu
                  ? 'Düne henüz ders eklemedin'
                  : 'O gün hiç ders girilmemiş'}
            </p>
            <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">
              {duzenlenebilir
                ? '"Soru ekle" ile bir ders seç, sayıları gir.'
                : 'Sadece bugüne ve düne soru girebilirsin.'}
            </p>
          </div>
        ) : (
          <div data-tanitim="soru-listesi" className="flex flex-col gap-2.5 tablet:@min-[42rem]:col-start-1">
            {satirlar.map((satir, indeks) => (
              <DersSatiri
                key={satir.ders}
                satir={satir}
                okunur={!duzenlenebilir}
                onDegis={(alan, ham) => satirGuncelle(indeks, alan, ham)}
                onSil={() => gunuGuncelle((l) => l.filter((_, i) => i !== indeks))}
              />
            ))}
          </div>
        )}
      </div>
      </div>

      {mesaj !== null && (
        <div className="pointer-events-none fixed inset-x-0 bottom-[calc(5.5rem+var(--guvenli-alt))] z-40 flex justify-center px-6 tablet:right-[var(--ray)] tablet:bottom-[calc(1.5rem+var(--guvenli-alt))]">
          <p className="acilir-giris max-w-md rounded-2xl bg-ters px-4 py-3 text-center text-[13.5px] font-bold text-ters-yazi shadow-kart">
            {mesaj}
          </p>
        </div>
      )}

      {(tanitim ? tanitim.formAcik : sayfaAcik) && (
        <SoruEkleSayfasi
          gunEtiketi={bugunMu ? 'Bugün' : gunBasligi(secili)}
          kayitHatasi={kayitHatasi}
          gecmisSoru={kayitlar.flatMap((k) => k.kayitlar)}
          onKapat={() => (tanitim ? tanitim.formuKapat() : setSayfaAcik(false))}
          onKaydet={girisKaydet}
        />
      )}

      {sesliAcik && !tanitim && (
        <SesliGirisSayfasi
          kip="soru"
          sablonlar={sablonlar}
          ayarlar={ayarlar}
          gunEtiketi={bugunMu ? 'Bugün' : gunBasligi(secili)}
          kayitHatasi={kayitHatasi}
          hedefeKalan={hedef > 0 ? Math.max(0, hedef - ozet.toplam) : null}
          onKapat={() => setSesliAcik(false)}
          onSorulariKaydet={sesliSorulariKaydet}
        />
      )}
    </div>
  )
}

function OzetKutusu({
  etiket,
  deger,
  className,
}: {
  etiket: string
  deger: number
  className?: string
}) {
  return (
    <div className="rounded-[14px] bg-muted/60 px-1.5 py-2 text-center">
      <p className="text-[11px] font-bold text-muted-foreground">{etiket}</p>
      <p className={cn('rakam mt-0.5 font-display text-[19px] font-extrabold', className)}>
        {deger}
      </p>
    </div>
  )
}

/**
 * Günün bir dersi: ad, isabet, üç renkli çubuk ve dört kutu.
 *
 * Çubuk toplamı değil paydayı ölçüyor: doğru + yanlış toplamı aşmışsa payda
 * o toplam oluyor, yoksa çubuk %100'ü geçip kartın dışına taşardı.
 */
function DersSatiri({
  satir,
  okunur,
  onDegis,
  onSil,
}: {
  satir: SoruKaydi
  okunur: boolean
  onDegis: (alan: keyof Omit<SoruKaydi, 'ders'>, ham: string) => void
  onSil: () => void
}) {
  const bos = bosSayisi(satir)
  const hata = satir.dogru + satir.yanlis > satir.toplam
  const payda = Math.max(satir.toplam, satir.dogru + satir.yanlis, 1)
  const yuzde = (n: number) => `${Math.round((n / payda) * 100)}%`

  return (
    <Kart className="rounded-[20px] p-3">
      <div className="mb-2 flex items-center gap-2.5">
        <p className="min-w-0 flex-1 truncate font-display text-[15px] font-extrabold tracking-tight">
          {satir.ders}
        </p>
        <span className="rakam shrink-0 text-xs font-extrabold text-muted-foreground">
          {satir.toplam > 0 ? `%${Math.round((satir.dogru / satir.toplam) * 100)} doğru` : '—'}
        </span>
        {!okunur && (
          <button
            type="button"
            aria-label={`${satir.ders} satırını sil`}
            onClick={onSil}
            className="-mr-1 inline-flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-[10px] text-muted-foreground/70 active:bg-danger-soft active:text-danger"
          >
            <X size={16} aria-hidden />
          </button>
        )}
      </div>

      <div className="mb-3 flex h-1.5 overflow-hidden rounded-full bg-muted">
        <span
          className="h-1.5 bg-success-dolu transition-[width]"
          style={{ width: yuzde(satir.dogru) }}
        />
        <span
          className="h-1.5 bg-danger-dolu transition-[width]"
          style={{ width: yuzde(satir.yanlis) }}
        />
        <span
          className="h-1.5 bg-muted-foreground/30 transition-[width]"
          style={{ width: yuzde(bos) }}
        />
      </div>

      <div className="grid grid-cols-4 gap-2">
        <SayiKutusu
          etiket="Toplam"
          deger={satir.toplam === 0 ? '' : String(satir.toplam)}
          okunur={okunur}
          onDegis={(ham) => onDegis('toplam', ham)}
          ariaEtiket={`${satir.ders} toplam soru`}
        />
        <SayiKutusu
          etiket="Doğru"
          ton="dogru"
          deger={satir.dogru === 0 ? '' : String(satir.dogru)}
          okunur={okunur}
          onDegis={(ham) => onDegis('dogru', ham)}
          ariaEtiket={`${satir.ders} doğru`}
        />
        <SayiKutusu
          etiket="Yanlış"
          ton="yanlis"
          deger={satir.yanlis === 0 ? '' : String(satir.yanlis)}
          okunur={okunur}
          onDegis={(ham) => onDegis('yanlis', ham)}
          ariaEtiket={`${satir.ders} yanlış`}
        />
        <BosKutusu deger={bos} hata={hata} />
      </div>

      {hata && <HataNotu />}
    </Kart>
  )
}

const KUTU_TONLARI = {
  toplam: {
    etiket: 'text-muted-foreground',
    odak: 'focus-visible:border-primary-parlak focus-visible:outline-primary-parlak/40',
  },
  dogru: {
    etiket: 'text-success',
    odak: 'focus-visible:border-success focus-visible:outline-success/40',
  },
  yanlis: {
    etiket: 'text-danger',
    odak: 'focus-visible:border-danger focus-visible:outline-danger/40',
  },
} as const

export function SayiKutusu({
  etiket,
  ton = 'toplam',
  deger,
  okunur,
  onDegis,
  ariaEtiket,
  buyuk,
}: {
  etiket: string
  ton?: keyof typeof KUTU_TONLARI
  deger: string
  /** Geçmiş gün: sayı görünüyor ama değiştirilemiyor. */
  okunur?: boolean
  onDegis: (ham: string) => void
  ariaEtiket: string
  /** Alt sayfadaki kutular bir tık büyük: orada tek satır var, yer bol. */
  buyuk?: boolean
}) {
  return (
    <label className="block">
      <span
        className={cn('mb-1 block text-center text-[11px] font-bold', KUTU_TONLARI[ton].etiket)}
      >
        {etiket}
      </span>
      <Alan
        inputMode="numeric"
        placeholder="0"
        readOnly={okunur}
        aria-label={ariaEtiket}
        // 0 yerine boş gösteriliyor: kutuya dokunup yazmaya başlayınca
        // önce sıfırı silmek gerekmesin. Placeholder'daki 0 da odakta
        // kayboluyor: imlecin yanında duran sıfır, silinmesi gereken bir
        // değer gibi okunuyordu.
        value={deger}
        onChange={(e) => onDegis(e.target.value)}
        className={cn(
          'rakam rounded-[14px] bg-card px-1 text-center text-[17px] font-extrabold focus:placeholder:text-transparent',
          buyuk ? 'h-[52px] rounded-[15px] text-[19px]' : 'h-[46px]',
          KUTU_TONLARI[ton].odak,
          okunur && 'bg-muted/60 text-muted-foreground',
        )}
      />
    </label>
  )
}

/** Boş girilmez, hesaplanır — istenen davranış bu. */
export function BosKutusu({ deger, hata, buyuk }: { deger: number; hata: boolean; buyuk?: boolean }) {
  return (
    <div>
      <span className="mb-1 block text-center text-[11px] font-bold text-muted-foreground">
        Boş
      </span>
      <p
        className={cn(
          'rakam flex items-center justify-center rounded-[14px] bg-muted/70 text-[17px] font-extrabold',
          buyuk ? 'h-[52px] rounded-[15px] text-[19px]' : 'h-[46px]',
          hata && 'text-danger',
        )}
      >
        {deger}
      </p>
    </div>
  )
}

export function HataNotu() {
  return (
    <p className="mt-2 text-xs font-bold leading-snug text-danger">
      Doğru + yanlış toplamı çözdüğün soru sayısını aşıyor.
    </p>
  )
}

/**
 * "Soru ekle" alt sayfası: ders seç, üç sayıyı gir, kaydet.
 *
 * Ders listesi ekranın kendisinde çip bulutu olarak duruyordu ve sekiz çip +
 * bir yazı kutusu + Ekle düğmesi, ders satırlarını ekranın dibine itiyordu.
 * Şimdi seçim tek satırlık yatay şerit (Pomodoro ile aynı DersSeridi); günün dersleri ekranın kendisi.
 *
 * Listede yalnızca `CALISMA_DERSLERI` var, serbest metin yok: eski ekranda
 * elle yazılan ad ("matematık") istatistikte ayrı bir ders olarak dilim
 * açıyordu. Liste bugün eklenmiş dersleri de gösteriyor — aynı derse ikinci
 * giriş üstüne ekleniyor (`girisKaydet`).
 */
function SoruEkleSayfasi({
  gunEtiketi,
  kayitHatasi,
  gecmisSoru,
  onKapat,
  onKaydet,
}: {
  gunEtiketi: string
  kayitHatasi: string
  gecmisSoru: SoruKaydi[]
  onKapat: () => void
  onKaydet: (ders: string, toplam: number, dogru: number, yanlis: number) => void
}) {
  useGeriKatmani(true, onKapat)
  const kaydir = useAsagiKaydirKapat(onKapat)
  const [ders, setDers] = useState<string | null>(null)
  const [toplam, setToplam] = useState('')
  const [dogru, setDogru] = useState('')
  const [yanlis, setYanlis] = useState('')

  // Boş kutu 0 sayılır (60 soru, 60 doğru → yanlış boş kalabilir). Hiçbir sayı
  // girilmemiş form yine kaydedilmez: toplam 0 olduğu için `t > 0` eler.
  const t = bosSifir(toplam)
  const d = bosSifir(dogru)
  const y = bosSifir(yanlis)
  const hata = d + y > t
  const gecerli = ders !== null && t > 0 && !hata

  // En çok soru çözülen üç ders başta (Pomodoro'daki `calismaSirasi`); ölçü
  // geçmiş kayıtlardaki toplam soru sayısı. Sıra form açılınca bir kez kurulur.
  const [secenekler] = useState(() =>
    calismaSirasi(gecmisSoru.map((k) => ({ ders: k.ders, dakika: k.toplam }))),
  )

  // Yalnız sayı girildiyse sorar: boş formu kapatmak bir şey kaybettirmez.
  const kapatmaOnayi = useKapatmaOnayi({ aciklama: 'Girdiğin sayılar kaydedilmeden pencere kapanır.' })
  const girildi = herhangiDolu(toplam, dogru, yanlis)

  return (
    <div
      // Tablette ortada pencere (`tablet-orta-*`, globals.css); telefonda alttan çekmece.
      className="katman-zemin tablet-orta-zemin fixed inset-0 z-50 flex items-end justify-center bg-black/40"
      onClick={onKapat}
    >
      {kapatmaOnayi.pencere}
      <div
        ref={kaydir}
        data-tanitim="soru-formu"
        className="alt-pencere-girisi tablet-orta-pencere max-h-[76%] w-full max-w-md overflow-y-auto rounded-t-[26px] bg-card px-4 pt-3 pb-[calc(1.5rem+var(--guvenli-alt))] tablet:px-6 tablet:pt-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="tablet-orta-tutamac mx-auto mb-3 h-1 w-[42px] rounded-full bg-border" />
        <div className="mb-3.5 flex items-center gap-2.5">
          <p className="font-display text-lg font-extrabold tracking-tight">Soru ekle</p>
          <p className="ml-auto text-[12.5px] font-bold text-muted-foreground/70">{gunEtiketi}</p>
          <button
            type="button"
            onClick={() => (girildi ? kapatmaOnayi.sor(onKapat) : onKapat())}
            aria-label="Kapat"
            className="inline-flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-xl bg-muted/70 text-muted-foreground active:bg-muted"
          >
            <X size={16} strokeWidth={2.4} aria-hidden />
          </button>
        </div>

        <span className="mb-1.5 block text-[11.5px] font-extrabold uppercase tracking-wider text-muted-foreground">
          Ders
        </span>
        <DersSeridi dersler={secenekler} secili={ders} onSec={setDers} />

        <div className="mt-4 grid grid-cols-4 gap-2">
          <SayiKutusu
            buyuk
            etiket="Toplam"
            deger={toplam}
            onDegis={(ham) => setToplam(sayiya(ham))}
            ariaEtiket="Toplam soru"
          />
          <SayiKutusu
            buyuk
            etiket="Doğru"
            ton="dogru"
            deger={dogru}
            onDegis={(ham) => setDogru(sayiya(ham))}
            ariaEtiket="Doğru"
          />
          <SayiKutusu
            buyuk
            etiket="Yanlış"
            ton="yanlis"
            deger={yanlis}
            onDegis={(ham) => setYanlis(sayiya(ham))}
            ariaEtiket="Yanlış"
          />
          <BosKutusu buyuk deger={Math.max(0, t - d - y)} hata={hata} />
        </div>
        {hata && <HataNotu />}
        {kayitHatasi && <p role="alert" className="mt-2 text-sm text-danger">{kayitHatasi}</p>}

        <Buton
          onClick={() => {
            if (ders !== null && gecerli) onKaydet(ders, t, d, y)
          }}
          disabled={!gecerli}
          className="mt-4 h-[54px] w-full rounded-[17px] text-base"
        >
          Kaydet
        </Buton>
      </div>
    </div>
  )
}
