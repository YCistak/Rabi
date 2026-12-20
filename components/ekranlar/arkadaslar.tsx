'use client'

/**
 * Arkadaşlar ve Haftalık sıralama ekranları (Sayfam'dan açılır). Arkadaş ekle,
 * Engellediklerim ve arkadaş kartı bunların içinde alt görünüm; geri tuşu önce
 * alt görünümü kapatır (`useGeriKatmani`).
 *
 * Yeni mekanik yok: avatar yok (kullanıcı adının baş harfi), genel sıralama
 * yok (yalnız arkadaşlar), sohbet ve serbest metin yok (şikâyet sebebi sabit
 * seçenek). Mantık `lib/bulut/arkadas*` altında; burası çizer. İlk kullanıcı
 * adı seçimi `kullanici-adi-adimi.tsx`te; burada yalnız adı değiştirme formu.
 */

import { useEffect, useLayoutEffect, useState, type ReactNode } from 'react'
import { Award, Bell, Check, ChevronRight, Copy, Ellipsis, Flame, Plus, RefreshCw, Share2, Users } from 'lucide-react'
import { GidisatKarti } from '@/components/calisma-takvimi'
import { KarsilastirmaKarti } from '@/components/hafta-karti'
import { Rabi } from '@/components/maskot/rabi'
import { Alan, Anahtar, BaslikSatiri, Buton, Cip, Etiket, Kart, Not, Onay, Segment } from '@/components/ui'
import type { ArkadasKolu } from '@/lib/bulut/arkadas-kolu'
import { adDegisimiKalanMs, kullaniciAdiniDogrula } from '@/lib/bulut/arkadas/kullanici-adi'
import { kodGoster, kodNormallestir } from '@/lib/bulut/arkadas/kod'
import { kodYazarkenBicimle } from '@/lib/arkadas-kodu-yazim'
import { useCevrimici } from '@/lib/cevrimici'
import { arkadasLinki } from '@/lib/davet-linki'
import { linkiPaylas } from '@/lib/paylas'
import { haftalikToplamlar, type Metrik } from '@/lib/bulut/arkadas/ozet-hesap'
import { ARKADAS_EN_COK, type SikayetSebebi } from '@/lib/bulut/sozlesme/arkadas-yollar'
import { useGeriKatmani } from '@/lib/geri'
import { bildirimKartiGosterilsin, ertelemeKaydi } from '@/lib/arkadas-bildirim-karti'
import { izinDurumu, izinIste, type BildirimIzniDurumu } from '@/lib/bildirim'
import { paylasilandanGidisat } from '@/lib/calisma-takvimi'
import { ANAHTARLAR, depo } from '@/lib/depo'
import { gunSirasi, haftaGunleriniCikar } from '@/lib/hafta-karti'
import { adliRekorlar } from '@/lib/bulut/arkadas/rekor-adi'
import { dakikaYaz, tamYaz } from '@/lib/ozet'
import { bugun, cn } from '@/lib/utils'
import { BEN, useProfilResmi } from '@/lib/profil-resmi-onbellek'
import { profilResmiGecerli, profilResmiYolu } from '@/lib/profil-resmi'

const HAFTALAR = [
  { deger: 'bu', ad: 'Bu hafta' },
  { deger: 'gecen', ad: 'Geçen hafta' },
] as const

const OLCULER: readonly { deger: Metrik; ad: string }[] = [
  { deger: 'soru', ad: 'Soru' },
  { deger: 'pomodoro', ad: 'Süre' },
  { deger: 'oyun', ad: 'Oyun' },
  { deger: 'seri', ad: 'Seri' },
  { deger: 'rozet', ad: 'Rozet' },
]

const BIRIM: Record<Exclude<Metrik, 'pomodoro'>, string> = { soru: 'soru', oyun: 'cevap', seri: 'gün', rozet: 'rozet' }

const SEBEP_ADLARI: Record<SikayetSebebi, string> = {
  rahatsiz: 'Rahatsız edici',
  sahte: 'Sahte hesap',
  uygunsuz_ad: 'Uygunsuz kullanıcı adı',
  diger: 'Diğer',
}


type Kisi = { uid: string; ad: string }

/**
 * Profil resmi (Rabi pozu) ya da yoksa adın baş harfi; `ben` kendi satırını
 * ayırır ve kendi resmimi gösterir. Arkadaşın resmi `uid` ile, haftalık
 * özetinden öğrenilmiş önbellekten (`lib/profil-resmi-onbellek.ts`) gelir;
 * bilinmiyorsa harf. `resim`: henüz arkadaş olmayan birinin resmi (link kartı).
 */
export function HarfDairesi({ ad, uid, ben = false, resim: verilen, className }: { ad: string; uid?: string | null; ben?: boolean; resim?: string; className?: string }) {
  const bilinen = useProfilResmi(ben ? BEN : uid)
  const resim = profilResmiGecerli(verilen) ? verilen : bilinen
  return (
    <span
      aria-hidden
      className={cn(
        'grid size-11 shrink-0 place-items-center overflow-hidden rounded-full text-[17px] font-extrabold',
        ben || resim ? 'bg-primary-soft text-primary' : 'bg-muted',
        className,
      )}
    >
      {resim ? (
        // Statik dışa aktarım: next/image iyileştirmesi yok, düz img yeterli.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={profilResmiYolu(resim)} alt="" draggable={false} className="size-full object-cover" />
      ) : (
        // Kullanıcı adı ASCII (a-z): Türkçe büyütme "i"yi "İ" yapardı.
        ad.charAt(0).toUpperCase()
      )}
    </span>
  )
}

function YenileDugmesi({ ark }: { ark: ArkadasKolu }) {
  const cevrimici = useCevrimici()
  return (
    <button
      type="button"
      aria-label="Yenile"
      disabled={ark.yukleniyor || ark.mesgul || !cevrimici}
      onClick={() => void ark.yenile()}
      className="grid size-11 shrink-0 place-items-center rounded-full text-muted-foreground transition active:bg-muted disabled:pointer-events-none disabled:opacity-45"
    >
      <RefreshCw size={19} className={cn(ark.yukleniyor && 'motion-safe:animate-spin')} aria-hidden />
    </button>
  )
}

function Bildiri({ ark }: { ark: ArkadasKolu }) {
  return (
    <div role="status" className="empty:hidden">
      {ark.bilgi && <Not tur={ark.bilgi.tur === 'hata' ? 'tehlike' : 'bilgi'}>{ark.bilgi.metin}</Not>}
    </div>
  )
}

/**
 * Kendi arkadaşlık kodum: "Arkadaş ekle"ye basmadan görünsün (kullanıcı istedi,
 * 2026-12-16). Sayfam'ın Sosyal bölümünde ve Arkadaşlar ekranında ortak.
 * Kopyalama çevrimdışıyken de çalışır (yerel pano).
 */
export function KodKarti({ kod, className }: { kod: string | null | undefined; className?: string }) {
  const [kopyalandi, setKopyalandi] = useState(false)
  if (!kod) return null
  async function kopyala() {
    try {
      await navigator.clipboard.writeText(kodGoster(kod!))
      setKopyalandi(true)
      setTimeout(() => setKopyalandi(false), 2000)
    } catch {
      // Pano kapalıysa kod ekranda zaten görünüyor.
    }
  }
  return (
    <div className={cn('flex items-center gap-3 border-t border-border py-3 first:border-t-0', className)}>
      <span className="min-w-0 flex-1">
        <span className="block text-[13px] font-bold text-muted-foreground">Arkadaşlık kodun</span>
        <span className="rakam block text-[22px] leading-tight font-extrabold tracking-[0.08em] select-text">{kodGoster(kod)}</span>
      </span>
      <Buton bicim="ikincil" boy="kucuk" className="h-10 shrink-0 rounded-[14px]" onClick={() => void kopyala()}>
        {kopyalandi ? <Check size={16} aria-hidden /> : <Copy size={16} aria-hidden />}
        <span aria-live="polite">{kopyalandi ? 'Kopyalandı' : 'Kopyala'}</span>
      </Buton>
    </div>
  )
}

/** Alt görünüm: kendi başlığı, geri tuşu ve sayfanın tepesinden başlama. */
function AltGorunum({ baslik, sag, gizli, onKapat, children }: { baslik: string; sag?: ReactNode; gizli?: boolean; onKapat: () => void; children: ReactNode }) {
  // Tam ekran görünüm: pencere sayılmaz, istek kartı üstüne inebilir.
  useGeriKatmani(true, onKapat, true)
  useLayoutEffect(() => {
    // Gövdeli: yeni Chromium'da `scrollTo` söz (Promise) döndürüyor, React onu temizleyici sanıyordu.
    window.scrollTo(0, 0)
  }, [])
  return (
    <div className="space-y-5">
      <BaslikSatiri baslik={baslik} sag={sag} gizli={gizli} />
      {children}
    </div>
  )
}

/**
 * Arkadaşlık isteği bildirimi için izin kartı: çevrimiçiyken, izin henüz
 * sorulmamışsa sakin bir kart. "Şimdi değil" 7 gün erteler; kalıcı retde çıkmaz.
 * İzin Pomodoro'dakiyle aynı işlevle (`izinIste`) istenir.
 */
function BildirimIzniKarti({ cevrimici }: { cevrimici: boolean }) {
  const [izin, setIzin] = useState<BildirimIzniDurumu>('yok')
  const [kayit, setKayit] = useState<string | null>(null)
  const [mesgul, setMesgul] = useState(false)
  useEffect(() => {
    let iptal = false
    setKayit(localStorage.getItem(ANAHTARLAR.arkadasBildirimKarti))
    void izinDurumu().then((d) => {
      if (!iptal) setIzin(d)
    })
    return () => {
      iptal = true
    }
  }, [])
  if (!bildirimKartiGosterilsin({ cevrimici, izin, kayit, simdi: Date.now() })) return null
  return (
    <Kart className="space-y-3 rounded-[22px]">
      <div className="flex items-start gap-3">
        <Bell size={20} className="mt-0.5 shrink-0 text-primary" aria-hidden />
        <p className="text-[14.5px] leading-snug font-bold">Arkadaşlık isteklerinden haberdar olmak için bildirimlere izin ver</p>
      </div>
      <div className="flex gap-2">
        <Buton
          bicim="ikincil"
          className="flex-1"
          disabled={mesgul}
          onClick={() => {
            localStorage.setItem(ANAHTARLAR.arkadasBildirimKarti, ertelemeKaydi(Date.now()))
            setKayit(localStorage.getItem(ANAHTARLAR.arkadasBildirimKarti))
          }}
        >
          Şimdi değil
        </Buton>
        <Buton
          className="flex-1"
          disabled={mesgul}
          onClick={() => {
            setMesgul(true)
            void izinIste().then(async () => {
              setIzin(await izinDurumu())
              setMesgul(false)
            })
          }}
        >
          İzin ver
        </Buton>
      </div>
    </Kart>
  )
}

/** Arkadaşlar ekranı; giriş ve profil kapısı çağıranda (`cevrimici.tsx`). */
/** Arkadaş kartının dışarıya açılan yolları (`app-shell` verir). */
export type ArkadasEylemleri = {
  /** Kartta "Birlikte çalış": Pomodoro'da oda kurulur, bu arkadaş davet edilir. */
  onBirlikteCalis?: (uid: string) => void
  /** Ayarlar.denemePaylas ve değiştiricisi; verilmezse anahtar görünmez. */
  denemePaylas?: { acik: boolean; degistir: (acik: boolean) => void }
}

export function ArkadaslarIcerigi({ ark, onBirlikteCalis, denemePaylas }: { ark: ArkadasKolu } & ArkadasEylemleri) {
  const [alt, setAlt] = useState<'ekle' | 'engelliler' | Kisi | null>(null)
  const cevrimici = useCevrimici()
  const kapat = () => setAlt(null)

  if (alt === 'ekle') return <ArkadasEkle ark={ark} onKapat={kapat} />
  if (alt === 'engelliler') return <Engellediklerim ark={ark} onKapat={kapat} />
  if (alt) return <ArkadasKarti ark={ark} kisi={alt} onKapat={kapat} onBirlikteCalis={onBirlikteCalis} />

  return (
    <div className="space-y-5">
      <BaslikSatiri baslik="Arkadaşlar" sag={<YenileDugmesi ark={ark} />} />
      <Bildiri ark={ark} />
      <BildirimIzniKarti cevrimici={cevrimici} />
      {ark.istekler.map((i) => (
        <Istek key={i.uid} ark={ark} kisi={{ uid: i.uid, ad: i.kullaniciAdi }} />
      ))}

      {ark.arkadaslar.length > 0 ? (
        <section>
          <div className="mb-2.5 flex items-baseline justify-between px-1">
            <h2 className="rakam text-[17px] font-extrabold">{ark.arkadaslar.length} arkadaş</h2>
            <span className="text-[13px] font-bold text-muted-foreground">Bu hafta</span>
          </div>
          <Kart className="rounded-[22px] py-0">
            <ul>
              {ark.arkadaslar.map((a) => {
                const ozet = ark.ozetler.get(a.uid)
                const ad = ozet?.kullaniciAdi ?? a.kullaniciAdi
                return (
                  <li key={a.uid} className="border-t border-border first:border-t-0">
                    <button
                      type="button"
                      onClick={() => setAlt({ uid: a.uid, ad })}
                      className="flex h-[68px] w-full items-center gap-3 text-left transition active:opacity-70"
                    >
                      <HarfDairesi ad={ad} uid={a.uid} />
                      <span className="min-w-0 flex-1 truncate text-[15.5px] font-extrabold">@{ad}</span>
                      <span className="rakam text-[13.5px] font-bold text-muted-foreground">
                        {ozet ? `${tamYaz(haftalikToplamlar(ozet).soru)} soru` : ark.yukleniyor ? '' : 'Veri yok'}
                      </span>
                      <ChevronRight size={18} className="shrink-0 text-muted-foreground" aria-hidden />
                    </button>
                  </li>
                )
              })}
            </ul>
          </Kart>
        </section>
      ) : (
        <p className="py-8 text-center text-[15px] font-bold text-muted-foreground">
          {ark.yukleniyor ? 'Yükleniyor…' : 'Henüz arkadaşın yok.'}
        </p>
      )}

      {denemePaylas && (
        <Kart className="rounded-[22px] py-0">
          <button
            type="button"
            role="switch"
            aria-checked={denemePaylas.acik}
            disabled={ark.mesgul || !cevrimici}
            onClick={() => {
              denemePaylas.degistir(!denemePaylas.acik)
              // Ayar yerele yazıldıktan sonra özet zorla yeniden yayınlansın.
              setTimeout(() => void ark.yenile(), 0)
            }}
            className="flex min-h-[64px] w-full items-center gap-3 py-2.5 text-left"
          >
            <span className="min-w-0 flex-1">
              <span className="block text-[15.5px] font-extrabold">Deneme netlerim</span>
              <span className="block text-[13px] font-semibold text-muted-foreground">Arkadaşların son TYT/AYT netini ve tarihini görür</span>
            </span>
            <Anahtar acik={denemePaylas.acik} />
          </button>
        </Kart>
      )}

      {ark.profil && (
        <Kart className="rounded-[22px] py-0">
          <KodKarti kod={ark.profil.kod} />
        </Kart>
      )}

      <div className="space-y-1">
        <Buton className="h-12 w-full rounded-2xl" disabled={!cevrimici} onClick={() => setAlt('ekle')}>
          <Plus size={18} aria-hidden />
          Arkadaş ekle
        </Buton>
        <Buton bicim="hayalet" className="h-12 w-full" onClick={() => setAlt('engelliler')}>
          Engellediklerim
        </Buton>
      </div>
    </div>
  )
}

function Istek({ ark, kisi }: { ark: ArkadasKolu; kisi: Kisi }) {
  const [engelOnayi, setEngelOnayi] = useState(false)
  const cevrimici = useCevrimici()
  const pasif = ark.mesgul || !cevrimici
  return (
    <Kart className="rounded-[22px]">
      <div className="flex items-center gap-3">
        <HarfDairesi ad={kisi.ad} uid={kisi.uid} />
        <p className="min-w-0 flex-1 text-[15px] leading-snug font-semibold break-words">
          <strong className="font-extrabold">@{kisi.ad}</strong> seni eklemek istiyor
        </p>
      </div>
      <div className="mt-3.5 grid grid-cols-2 gap-2.5">
        <Buton bicim="ikincil" className="h-12 rounded-2xl" disabled={pasif} onClick={() => void ark.yanitla(kisi.uid, false)}>
          Reddet
        </Buton>
        <Buton className="h-12 rounded-2xl" disabled={pasif} onClick={() => void ark.yanitla(kisi.uid, true)}>
          Kabul et
        </Buton>
      </div>
      <Buton bicim="hayalet" className="-mb-2 h-11 w-full text-[13px] text-danger" disabled={pasif} onClick={() => setEngelOnayi(true)}>
        Engelle
      </Buton>
      <EngelOnayi acik={engelOnayi} ad={kisi.ad} onIptal={() => setEngelOnayi(false)} onOnayla={() => {
        setEngelOnayi(false)
        void ark.engelle(kisi.uid, kisi.ad)
      }} />
    </Kart>
  )
}

function ArkadasEkle({ ark, onKapat }: { ark: ArkadasKolu; onKapat: () => void }) {
  const [kod, setKod] = useState('')
  const [sonuc, setSonuc] = useState<{ tur: 'bilgi' | 'hata'; metin: string } | null>(null)
  const [kopyalandi, setKopyalandi] = useState(false)
  const [linkDurumu, setLinkDurumu] = useState<string | null>(null)
  const cevrimici = useCevrimici()
  const gecerli = kodNormallestir(kod) !== null
  const dolu = ark.arkadaslar.length >= ARKADAS_EN_COK

  async function gonder() {
    if (!gecerli || ark.mesgul || dolu || !cevrimici) return
    setSonuc(null)
    const h = await ark.kodlaEkle(kod)
    if (h) setSonuc({ tur: 'hata', metin: h })
    else {
      setKod('')
      setSonuc({ tur: 'bilgi', metin: 'İstek gönderildi.' })
    }
  }

  async function kopyala() {
    if (!ark.profil) return
    try {
      await navigator.clipboard.writeText(kodGoster(ark.profil.kod))
      setKopyalandi(true)
      setTimeout(() => setKopyalandi(false), 2000)
    } catch {
      // Pano kapalıysa kod ekranda zaten görünüyor.
    }
  }

  async function linkPaylas() {
    if (!ark.profil) return
    const r = await linkiPaylas('Rabi’de arkadaş olalım', 'Rabi’de arkadaş olalım:', arkadasLinki(ark.profil.kod))
    setLinkDurumu(r === 'kopyalandi' ? 'Link kopyalandı' : r === 'hata' ? 'Paylaşılamadı' : null)
  }

  return (
    <AltGorunum baslik="Arkadaş ekle" onKapat={onKapat}>
      <div className="flex justify-center">
        <Rabi poz="kucak-acan" boyut={140} />
      </div>
      <Kart className="rounded-[22px] text-center">
        <p className="text-sm font-bold text-muted-foreground">Senin kodun</p>
        <p className="rakam text-[32px] leading-[1.35] font-extrabold tracking-[0.08em] select-text">
          {ark.profil ? kodGoster(ark.profil.kod) : '—'}
        </p>
        <Buton bicim="ikincil" className="mt-2.5 h-12 w-full rounded-2xl" onClick={() => void kopyala()}>
          <Copy size={17} aria-hidden />
          <span aria-live="polite">{kopyalandi ? 'Kopyalandı' : 'Kopyala'}</span>
        </Buton>
        <Buton bicim="ikincil" className="mt-2 h-12 w-full rounded-2xl" disabled={!ark.profil} onClick={() => void linkPaylas()}>
          <Share2 size={17} aria-hidden />
          <span aria-live="polite">{linkDurumu ?? 'Linkimi paylaş'}</span>
        </Buton>
      </Kart>
      <form
        className="space-y-2.5"
        onSubmit={(o) => {
          o.preventDefault()
          void gonder()
        }}
      >
        <label htmlFor="arkadas-kod" className="block px-1 text-[17px] font-extrabold">
          Arkadaşının kodu
        </label>
        <Alan
          id="arkadas-kod"
          autoCapitalize="characters"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          // Yazarken ve yapıştırırken büyük harf + tire kendiliğinden (`kodYazarkenBicimle`).
          maxLength={20}
          placeholder="ABCD-2345"
          className="h-14 rounded-2xl text-center text-xl font-extrabold tracking-[0.06em]"
          value={kod}
          onChange={(o) => {
            setKod(kodYazarkenBicimle(o.target.value))
            setSonuc(null)
          }}
        />
        <Buton type="submit" className="h-12 w-full rounded-2xl" disabled={!gecerli || ark.mesgul || dolu || !cevrimici}>
          {ark.mesgul ? 'Bekle…' : 'İstek gönder'}
        </Buton>
        {dolu && <Not tur="uyari">En çok {ARKADAS_EN_COK} arkadaşın olabilir.</Not>}
        <div role="status">{sonuc && <Not tur={sonuc.tur === 'hata' ? 'tehlike' : 'bilgi'}>{sonuc.metin}</Not>}</div>
      </form>
    </AltGorunum>
  )
}

function Engellediklerim({ ark, onKapat }: { ark: ArkadasKolu; onKapat: () => void }) {
  // Liste yalnız açılınca okunur (Spark okuma bütçesi).
  const { engelleriYukle } = ark
  const [okundu, setOkundu] = useState(false)
  useEffect(() => {
    let iptal = false
    void engelleriYukle().then(() => !iptal && setOkundu(true))
    return () => {
      iptal = true
    }
  }, [engelleriYukle])

  return (
    <AltGorunum baslik="Engellediklerim" onKapat={onKapat}>
      <Bildiri ark={ark} />
      {ark.engellenenler.length === 0 ? (
        <p className="py-8 text-center text-[15px] font-bold text-muted-foreground">
          {okundu ? (ark.bilgi?.tur === 'hata' ? '' : 'Engellediğin kimse yok.') : 'Yükleniyor…'}
        </p>
      ) : (
        <Kart className="rounded-[22px] py-0">
          <ul>
            {ark.engellenenler.map((e) => (
              <li key={e.uid} className="flex h-[68px] items-center gap-3 border-t border-border first:border-t-0">
                <HarfDairesi ad={e.kullaniciAdi} uid={e.uid} />
                <span className="min-w-0 flex-1 truncate text-[15.5px] font-extrabold">@{e.kullaniciAdi}</span>
                <Buton bicim="ikincil" className="h-11 rounded-[14px] px-3.5 text-sm" disabled={ark.mesgul} onClick={() => void ark.engeliKaldir(e.uid)}>
                  Engeli kaldır
                </Buton>
              </li>
            ))}
          </ul>
        </Kart>
      )}
    </AltGorunum>
  )
}

/**
 * Arkadaş kartı (5. tur tasarımı): üstte kişi ve "Birlikte çalış", altında
 * ikinizin haftası gün gün yan yana, paylaştıysa denemeleri, oyun rekorları.
 * Çıkar / Şikâyet et / Engelle sağ üstteki "⋯" menüsünde. Hepsi zaten okunan
 * özet belgesinden: ek okuma yok.
 */
function ArkadasKarti({ ark, kisi, onKapat, onBirlikteCalis }: { ark: ArkadasKolu; kisi: Kisi; onKapat: () => void; onBirlikteCalis?: (uid: string) => void }) {
  const ozet = ark.ozetler.get(kisi.uid)
  const cevrimici = useCevrimici()
  const benim = ark.profil ? ark.ozetler.get(ark.profil.uid) : undefined
  const buHafta = ark.hafta === 'bu'
  const [menu, setMenu] = useState(false)
  const bugunIso = bugun()
  const denemeler = ozet?.denemeler ? paylasilandanGidisat(ozet.denemeler) : []
  const rekorlar = ozet ? adliRekorlar(ozet.rekorlar) : []
  return (
    <AltGorunum
      baslik={`@${kisi.ad}`}
      gizli
      sag={
        <button
          type="button"
          aria-label="Diğer işlemler"
          aria-haspopup="dialog"
          onClick={() => setMenu(true)}
          className="grid size-11 shrink-0 place-items-center rounded-[15px] bg-card text-foreground shadow-sm transition active:opacity-70"
        >
          <Ellipsis size={21} aria-hidden />
        </button>
      }
      onKapat={onKapat}
    >
      <Bildiri ark={ark} />
      <div className="-mt-2 flex flex-col items-center rounded-[26px] bg-primary-soft px-4 pt-5 pb-4 text-center">
        <HarfDairesi ad={kisi.ad} uid={kisi.uid} className="size-[72px] border-4 border-background bg-(--karsilastirma-onun) text-[30px] text-white" />
        <h2 className="mt-2.5 max-w-full truncate text-[26px] leading-tight font-extrabold tracking-tight">@{kisi.ad}</h2>
        {ozet && <SeriRozet seri={ozet.seri} rozet={ozet.rozetSayisi} className="mt-1.5 justify-center text-foreground" />}
        {onBirlikteCalis && (
          <Buton className="mt-4 h-[52px] w-full rounded-2xl text-base" disabled={!cevrimici} onClick={() => onBirlikteCalis(kisi.uid)}>
            <Users size={19} aria-hidden />
            Birlikte çalış
          </Buton>
        )}
      </div>
      {ozet ? (
        <>
          <KarsilastirmaKarti
            baslik={buHafta ? 'Bu hafta' : 'Geçen hafta'}
            ad={kisi.ad}
            onun={haftaGunleriniCikar(ozet.gunler)}
            benim={benim ? haftaGunleriniCikar(benim.gunler) : null}
            bugun={buHafta ? gunSirasi(bugunIso) : null}
          />
          {/* Deneme netleri arkadaşın özetinde zaten var (`ozet.denemeler`, ek okuma yok);
              yalnız arkadaş "Deneme netlerim"i açıksa ve deneme girdiyse dolu gelir. */}
          <section>
            <h2 className="mb-2.5 px-1 text-[17px] font-extrabold">Denemeleri</h2>
            {denemeler.length > 0 ? (
              <GidisatKarti gidisatlar={denemeler} bugunIso={bugunIso} />
            ) : (
              <Kart className="rounded-[22px]">
                <p className="text-[14.5px] font-semibold text-muted-foreground">
                  @{kisi.ad} henüz deneme netlerini paylaşmıyor ya da deneme eklememiş.
                </p>
              </Kart>
            )}
          </section>
          {rekorlar.length > 0 && <Rekorlar ad={kisi.ad} rekorlar={rekorlar} />}
        </>
      ) : (
        <div className="flex flex-col items-center py-4 text-center">
          <Rabi poz="kitapli" boyut={150} />
          <p className="mt-2 text-[15px] font-bold text-muted-foreground">
            {ark.yukleniyor ? 'Yükleniyor…' : `@${kisi.ad} ${buHafta ? 'bu' : 'geçen'} hafta veri paylaşmadı`}
          </p>
        </div>
      )}
      <ArkadasIslemleri ark={ark} kisi={kisi} acik={menu} onKapat={() => setMenu(false)} onGitti={onKapat} />
    </AltGorunum>
  )
}

/** Oyun rekorları: arkadaşınki ve seninki yan yana (seninki bu cihazdan). */
function Rekorlar({ ad, rekorlar }: { ad: string; rekorlar: readonly { oyun: string; ad: string; dogru: number }[] }) {
  const [benim] = useState(() => depo.oku<Record<string, { enIyiDogru?: number } | undefined>>(ANAHTARLAR.oyunlar, {}))
  return (
    <section>
      <h2 className="mb-2.5 px-1 text-[17px] font-extrabold">Oyun rekorları</h2>
      <Kart className="rounded-[22px] py-0">
        <table className="w-full text-[15px]">
          <caption className="sr-only">Tek turda doğru sayısı</caption>
          <thead>
            <tr className="text-[13px] font-bold text-muted-foreground">
              <th scope="col" className="h-10 text-left font-bold">Tek turda doğru</th>
              <th scope="col" className="w-[84px] max-w-[84px] truncate text-right font-bold">@{ad}</th>
              <th scope="col" className="w-12 text-right font-bold">Sen</th>
            </tr>
          </thead>
          <tbody>
            {rekorlar.map((r) => {
              const sen = benim[r.oyun]?.enIyiDogru
              return (
                <tr key={r.oyun} className="h-12 border-t border-border">
                  <th scope="row" className="truncate text-left font-bold">{r.ad}</th>
                  <td className="rakam text-right font-extrabold">{tamYaz(r.dogru)}</td>
                  <td className="rakam text-right font-extrabold text-primary">{typeof sen === 'number' && sen > 0 ? tamYaz(sen) : '–'}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </Kart>
    </section>
  )
}

/** Seri ve rozet satırı; Sayfam'daki hesap kartıyla ortak. */
export function SeriRozet({ seri, rozet, className }: { seri: number; rozet: number; className?: string }) {
  return (
    <span className={cn('rakam flex flex-wrap gap-x-3.5 gap-y-0.5 text-[13.5px] font-semibold text-muted-foreground', className)}>
      <span className="flex items-center gap-1">
        <Flame size={15} className="text-primary" aria-hidden />
        {seri} günlük seri
      </span>
      <span className="flex items-center gap-1">
        <Award size={15} className="text-primary" aria-hidden />
        {rozet} rozet
      </span>
    </span>
  )
}

/** "⋯" menüsü: çıkar / şikâyet / engelle. Şikâyet sebebi sabit seçenek, serbest metin yok. */
function ArkadasIslemleri({ ark, kisi, acik: menuAcik, onKapat, onGitti }: { ark: ArkadasKolu; kisi: Kisi; acik: boolean; onKapat: () => void; onGitti: () => void }) {
  const [acik, setAcik] = useState<'cikar' | 'engelle' | 'sikayet' | null>(null)
  const kapat = () => setAcik(null)
  const sec = (s: 'cikar' | 'engelle' | 'sikayet') => {
    if (s !== 'sikayet') onKapat()
    setAcik(acik === s ? null : s)
  }
  return (
    <>
      {menuAcik && (
        <AltPencere etiket={`@${kisi.ad} için işlemler`} onKapat={() => { kapat(); onKapat() }}>
          <Buton bicim="hayalet" className="h-12 w-full justify-start px-3 text-[15px] text-foreground" disabled={ark.mesgul} onClick={() => sec('cikar')}>
            Arkadaşlıktan çıkar
          </Buton>
          <Buton
            bicim="hayalet"
            className="h-12 w-full justify-start px-3 text-[15px] text-foreground"
            aria-expanded={acik === 'sikayet'}
            disabled={ark.mesgul}
            onClick={() => sec('sikayet')}
          >
            Şikâyet et
          </Buton>
          {acik === 'sikayet' && (
            <div className="acilir-giris flex flex-wrap gap-2 px-3 pb-2" role="group" aria-label="Şikâyet nedeni">
              {(Object.keys(SEBEP_ADLARI) as SikayetSebebi[]).map((s) => (
                <Cip
                  key={s}
                  disabled={ark.mesgul}
                  onClick={() => {
                    kapat()
                    onKapat()
                    window.scrollTo(0, 0) // sonuç bildirisi sayfanın üstünde
                    void ark.sikayetEt(kisi.uid, s)
                  }}
                >
                  {SEBEP_ADLARI[s]}
                </Cip>
              ))}
            </div>
          )}
          <Buton bicim="hayalet" className="h-12 w-full justify-start px-3 text-[15px] text-danger" disabled={ark.mesgul} onClick={() => sec('engelle')}>
            Engelle
          </Buton>
        </AltPencere>
      )}
      <Onay
        acik={acik === 'cikar'}
        baslik={`@${kisi.ad} arkadaşlıktan çıkarılsın mı?`}
        aciklama="Birbirinizin çalışmasını göremezsiniz. Sonra yeniden ekleyebilirsin."
        onayMetni="Çıkar"
        onOnayla={() => {
          kapat()
          onGitti()
          void ark.cikar(kisi.uid)
        }}
        onIptal={kapat}
      />
      <EngelOnayi
        acik={acik === 'engelle'}
        ad={kisi.ad}
        onOnayla={() => {
          kapat()
          onGitti()
          void ark.engelle(kisi.uid, kisi.ad)
        }}
        onIptal={kapat}
      />
    </>
  )
}

/** Alttan açılan pencere (devir penceresiyle aynı biçim). */
export function AltPencere({ etiket, onKapat, children }: { etiket: string; onKapat: () => void; children: ReactNode }) {
  useGeriKatmani(true, onKapat)
  return (
    <div className="katman-zemin fixed inset-0 z-50 flex items-end justify-center bg-black/40" onClick={onKapat}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={etiket}
        className="alt-pencere-girisi w-full max-w-md rounded-t-[28px] bg-card px-3 pt-4 pb-[calc(1rem+var(--guvenli-alt))]"
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>
  )
}

function EngelOnayi({ acik, ad, onOnayla, onIptal }: { acik: boolean; ad: string; onOnayla: () => void; onIptal: () => void }) {
  return (
    <Onay
      acik={acik}
      baslik={`@${ad} engellensin mi?`}
      aciklama="Sana istek gönderemez ve çalışmanı göremez. Engeli Arkadaşlar → Engellediklerim’den kaldırabilirsin."
      onayMetni="Engelle"
      onOnayla={onOnayla}
      onIptal={onIptal}
    />
  )
}

/** Haftalık sıralama ekranı (yalnız arkadaşlar arasında). */
export function HaftalikSiralamaIcerigi({ ark, onBirlikteCalis }: { ark: ArkadasKolu } & Pick<ArkadasEylemleri, 'onBirlikteCalis'>) {
  const [kisi, setKisi] = useState<Kisi | null>(null)
  if (kisi) return <ArkadasKarti ark={ark} kisi={kisi} onKapat={() => setKisi(null)} onBirlikteCalis={onBirlikteCalis} />

  const enCok = Math.max(1, ...ark.siralama.map((s) => s.deger))
  const hafta = ark.hafta === 'bu' ? 'bu' : 'geçen'
  return (
    <div className="space-y-[18px]">
      <BaslikSatiri baslik="Haftalık sıralama" sag={<YenileDugmesi ark={ark} />} />
      <div className="space-y-2.5">
        <Segment etiket="Hafta" secenekler={HAFTALAR} secili={ark.hafta} onSec={ark.haftayiSec} />
        <Segment etiket="Ölçü" secenekler={OLCULER} secili={ark.metrik} onSec={ark.metrigiSec} />
      </div>
      <Bildiri ark={ark} />
      {ark.siralama.length === 0 ? (
        <p className="py-8 text-center text-[15px] font-bold text-muted-foreground">
          {ark.yukleniyor ? 'Yükleniyor…' : `${ark.hafta === 'bu' ? 'Bu' : 'Geçen'} hafta veri yok.`}
        </p>
      ) : (
        <ol className="space-y-2">
          {ark.siralama.map((s) => {
            const ic = (
              <>
                <span className={cn('rakam w-6 shrink-0 text-center text-xl font-extrabold', s.ben ? 'text-primary' : 'text-muted-foreground')}>
                  {s.sira}
                </span>
                <HarfDairesi ad={s.ozet.kullaniciAdi} uid={s.ozet.uid} ben={s.ben} className={cn('size-9 text-[15px]', s.ben && 'bg-card')} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline justify-between gap-2">
                    <span className="truncate text-[15.5px] font-extrabold">@{s.ozet.kullaniciAdi}</span>
                    <span className="rakam shrink-0 text-[17px] font-extrabold">
                      {ark.metrik === 'pomodoro' ? (
                        dakikaYaz(s.deger)
                      ) : (
                        <>
                          {tamYaz(s.deger)} <span className="text-[13px] font-bold text-muted-foreground">{BIRIM[ark.metrik]}</span>
                        </>
                      )}
                    </span>
                  </span>
                  <span aria-hidden className={cn('mt-2 block h-1.5 overflow-hidden rounded-full', s.ben ? 'bg-card' : 'bg-muted')}>
                    <span
                      className={cn('block h-full rounded-full', s.ben ? 'bg-primary-parlak' : 'bg-muted-foreground/45')}
                      style={{ width: `${(s.deger / enCok) * 100}%` }}
                    />
                  </span>
                </span>
              </>
            )
            const sinif = 'golge-kart flex w-full items-center gap-3 rounded-[20px] px-4 py-3.5 text-left'
            return (
              <li key={s.ozet.uid}>
                {s.ben ? (
                  <div className={cn(sinif, 'bg-primary-soft')} aria-current="true">
                    {ic}
                  </div>
                ) : (
                  <button
                    type="button"
                    className={cn(sinif, 'bg-card transition active:brightness-95')}
                    onClick={() => setKisi({ uid: s.ozet.uid, ad: s.ozet.kullaniciAdi })}
                  >
                    {ic}
                  </button>
                )}
              </li>
            )
          })}
        </ol>
      )}
      {ark.ozetsiz.length > 0 && !ark.yukleniyor && (
        <p className="text-center text-[13.5px] font-semibold text-muted-foreground">
          {ark.ozetsiz.map((a) => `@${a.kullaniciAdi}`).join(', ')} {hafta} hafta veri paylaşmadı.
        </p>
      )}
      {ark.arkadaslar.length === 0 && !ark.yukleniyor && (
        <p className="text-center text-[13.5px] font-semibold text-muted-foreground">Arkadaş ekleyince burada sıralanırsınız.</p>
      )}
    </div>
  )
}

/** Kullanıcı adını değiştirme formu (hesap kartında "Değiştir"le açılır). */
export function KullaniciAdiDegistir({ ark, onKapat }: { ark: ArkadasKolu; onKapat: () => void }) {
  const [ad, setAd] = useState('')
  const [hata, setHata] = useState<string | null>(null)
  const profil = ark.profil
  const sonuc = ad.trim() === '' ? null : kullaniciAdiniDogrula(ad)
  const kalan = profil ? adDegisimiKalanMs(profil.adDegisim, Date.now()) : 0
  const kalanGun = Math.ceil(kalan / 86_400_000)
  const ayni = sonuc?.tamam && profil?.kullaniciAdi === sonuc.ad

  async function kaydet() {
    if (!sonuc?.tamam || ark.mesgul) return
    setHata(null)
    const h = await ark.adKoy(ad)
    if (h) setHata(h)
    else onKapat()
  }

  if (kalan > 0) {
    return (
      <div className="space-y-2">
        <Not>Adını {kalanGun} gün sonra değiştirebilirsin.</Not>
        <Buton bicim="hayalet" boy="kucuk" className="w-full" onClick={onKapat}>
          Tamam
        </Buton>
      </div>
    )
  }

  return (
    <div className="space-y-2">
      <Etiket htmlFor="arkadas-ad">Yeni kullanıcı adı</Etiket>
      <Alan
        id="arkadas-ad"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        maxLength={40}
        placeholder={profil?.kullaniciAdi}
        value={ad}
        onChange={(o) => {
          setAd(o.target.value)
          setHata(null)
        }}
      />
      <div className="text-[12px] font-semibold">
        {sonuc && !sonuc.tamam ? (
          <span className="text-danger">{sonuc.mesaj}</span>
        ) : sonuc?.tamam && sonuc.ad !== ad.trim() ? (
          <span className="text-muted-foreground">Şöyle kaydedilir: @{sonuc.ad}</span>
        ) : (
          <span className="text-muted-foreground">Değiştirince 7 gün yeniden değiştiremezsin.</span>
        )}
      </div>
      {hata && <Not tur="tehlike">{hata}</Not>}
      <div className="flex gap-2">
        <Buton bicim="ikincil" className="flex-1" disabled={ark.mesgul} onClick={onKapat}>
          Vazgeç
        </Buton>
        <Buton className="flex-1" disabled={!sonuc?.tamam || ayni || ark.mesgul} onClick={() => void kaydet()}>
          {ark.mesgul ? 'Bekle…' : 'Kaydet'}
        </Buton>
      </div>
    </div>
  )
}
