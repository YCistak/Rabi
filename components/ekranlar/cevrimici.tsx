'use client'

/**
 * Hesap ekranı ve çevrimiçi sayfalar (Arkadaşlar, Haftalık sıralama, Çalışma
 * Odası): hepsi Sayfam'dan açılır, yalnız derleme bayrağı açıkken.
 *
 * Hesap: Google, Apple (yalnız iOS), e-posta/şifre (Giriş yap / Hesap aç), şifremi unuttum, e-posta doğrulama, çıkış, hesabı sil. Giriş
 * tek başına veri göndermez. Yasal kabul ayrı ekran değil: giriş seçeneklerinin
 * altındaki tek satır (`YasalKabulSatiri`). Sıra: doğrulama (yalnız e-posta
 * hesabı) → kullanıcı adı (yoksa ilk sorulan) → içerik. Hesap ekranında içerik
 * hesap kartı (ad, otomatik yedek durumu) ve en altta sakin çıkış / hesabı sil.
 * Öteki sayfalar aynı kapıdan (`GirisKapisi`) geçer: girişsiz açan girişi orada
 * yapar ve istediği sayfada kalır.
 * Görsel dil (kullanıcı istedi, 2026-12-09): uzun açıklama yok, bilgi bir kez,
 * tek birincil eylem; tehlikeli eylem geri planda.
 */

import { useState, type ReactNode } from 'react'
import { Rabi } from '@/components/maskot/rabi'
import { Cloud, LogOut, Pencil, Trash2 } from 'lucide-react'
import { AppleDugmesi, GoogleDugmesi } from '@/components/giris-dugmeleri'
import { ArkadaslarIcerigi, HaftalikSiralamaIcerigi, KullaniciAdiDegistir, type ArkadasEylemleri } from '@/components/ekranlar/arkadaslar'
import { KullaniciAdiAdimi, RabiBalonu } from '@/components/ekranlar/kullanici-adi-adimi'
import { Alan, BaslikSatiri, Buton, Cip, Etiket, Kart, Not, Onay } from '@/components/ui'
import { useArkadas, useKullaniciAdi, type ArkadasKolu } from '@/lib/bulut/arkadas-kolu'
import { useModerasyon } from '@/lib/bulut/moderasyon'
import { useKimlik, type KimlikKolu } from '@/lib/bulut/kimlik-kolu'
import { yenidenGirisAciklamasi } from '@/lib/bulut/hesap-silme'
import { useYedekleme } from '@/lib/bulut/yedek-kolu'
import { adDegisimiKalanMs } from '@/lib/bulut/arkadas/kullanici-adi'
import { useCevrimici } from '@/lib/cevrimici'
import { yasalBelgeBul } from '@/lib/veri/yasal'

/** Kayıtta kısa parola yazılmasın diye istemci kontrolü (Firebase ilkesi ayrıca konsolda). */
const PAROLA_EN_AZ = 8

const SAGLAYICI_ADI = { google: 'Google', apple: 'Apple', eposta: 'E-posta' } as const

function Kapi({ baslik, children }: { baslik: string; children: ReactNode }) {
  return (
    <div>
      <BaslikSatiri baslik={baslik} />
      {children}
    </div>
  )
}

/**
 * Yükleniyor / kapalı / giriş / e-posta doğrulama; hepsi geçilince `children`.
 * Kapı başlığını kendi çizer, içerik de kendininkini: alt görünümler (arkadaş
 * kartı gibi) başlığı değiştiriyor.
 */
export function GirisKapisi({ baslik, children, moderasyonlu = true }: {
  baslik: string
  children: (kimlik: KimlikKolu) => ReactNode
  /**
   * Askı ve zorunlu ad değişimi çevrimiçi özellikleri kapatır. Hesap ekranı
   * `false` verir: askıdaki kullanıcı çıkış yapabilmeli, hesabını silebilmeli.
   */
  moderasyonlu?: boolean
}) {
  const kimlik = useKimlik()
  const moderasyon = useModerasyon()
  if (!kimlik.hazir) return <Kapi baslik={baslik}><Not>Yükleniyor…</Not></Kapi>
  if (kimlik.kullanilamiyor) return <Kapi baslik={baslik}><Not tur="uyari">Çevrimiçi özellikler şu an açılamıyor.</Not></Kapi>
  if (!kimlik.kullanici) return <Kapi baslik={baslik}><GirisKarti kimlik={kimlik} /></Kapi>
  if (!kimlik.cevrimiciKullanilabilir) return <Kapi baslik={baslik}><DogrulamaKarti kimlik={kimlik} /></Kapi>
  if (moderasyonlu && moderasyon.askida) return <Kapi baslik={baslik}><AskidaKarti neden={moderasyon.durum.askidaNedeni} /></Kapi>
  if (moderasyonlu && moderasyon.adDegistirmeZorunlu) return <Kapi baslik={baslik}><ZorunluAdDegistir kimlik={kimlik} /></Kapi>
  return children(kimlik)
}

/** Hesap askıdayken arkadaşlar, oda, sıralama ve haftalık özet yerine görünür. */
export function AskidaKarti({ neden }: { neden: string | null }) {
  return (
    <div className="space-y-3" role="status">
      <RabiBalonu poz="megafonlu">
        <p className="text-[15px] leading-snug font-extrabold text-foreground">Hesabın askıda.</p>
        <p className="mt-1 text-[13px] leading-snug font-semibold text-muted-foreground">
          Arkadaşlar, Birlikte çalış, sıralama ve haftalık özet kapalı. Çevrimdışı özelliklerin ve bulut yedeğin çalışmaya devam ediyor.
        </p>
      </RabiBalonu>
      {neden && (
        <Kart className="space-y-1">
          <div className="text-[12px] font-bold text-muted-foreground">Neden</div>
          <p className="text-[14px] leading-snug font-semibold whitespace-pre-line text-foreground">{neden}</p>
        </Kart>
      )}
    </div>
  )
}

/** Yönetici yeni kullanıcı adı seçtiriyor: ad seçilene kadar çevrimiçi özellikler kapalı. */
export function ZorunluAdDegistir({ kimlik, ad = '', onTamam }: { kimlik: KimlikKolu; ad?: string; onTamam?: () => void }) {
  const kol = useKullaniciAdi(kimlik)
  if (kol.profil === undefined) return <Not>Yükleniyor…</Not>
  return <KullaniciAdiAdimi zorunlu kayitliAd={ad} mesgul={kol.mesgul} adKoy={kol.adKoy} onTamam={onTamam} />
}

/** Sayfam → hesap kartı. */
export function HesapEkrani({ ad }: {
  /** Ayarlar'daki ad: kullanıcı adı adımında "Ben sana … diyorum" ve öneri için. */
  ad: string
}) {
  return (
    <GirisKapisi baslik="Hesap" moderasyonlu={false}>
      {(kimlik) => (
        <Kapi baslik="Hesap">
          <GirisliGorunum kimlik={kimlik} ad={ad} />
        </Kapi>
      )}
    </GirisKapisi>
  )
}

/** Sayfam'daki iki arkadaş satırının açtığı ekran: kapılar + içerik. */
export function CevrimiciSayfasi({ sayfa, ad, ...eylem }: { sayfa: 'arkadaslar' | 'haftalik-siralama'; ad: string } & ArkadasEylemleri) {
  return (
    <ProfilliSayfa baslik={sayfa === 'arkadaslar' ? 'Arkadaşlar' : 'Haftalık sıralama'} ad={ad}>
      {(ark) =>
        sayfa === 'arkadaslar' ? (
          <ArkadaslarIcerigi ark={ark} {...eylem} />
        ) : (
          <HaftalikSiralamaIcerigi ark={ark} onBirlikteCalis={eylem.onBirlikteCalis} />
        )
      }
    </ProfilliSayfa>
  )
}

/** Giriş, doğrulama ve kullanıcı adı tamamsa `children`; değilse eksik adım. */
export function ProfilliSayfa({ baslik, ad, children }: {
  baslik: string
  ad: string
  children: (ark: ArkadasKolu, kimlik: KimlikKolu) => ReactNode
}) {
  // Profil okunamayınca "Tekrar dene" içeriği baştan kurar (kanca profili kurulurken okuyor).
  const [deneme, setDeneme] = useState(0)
  return (
    <GirisKapisi baslik={baslik}>
      {(kimlik) => (
        <ProfilKapisi key={deneme} baslik={baslik} kimlik={kimlik} ad={ad} onTekrarDene={() => setDeneme((n) => n + 1)}>
          {(ark) => children(ark, kimlik)}
        </ProfilKapisi>
      )}
    </GirisKapisi>
  )
}

/**
 * Profil okunamadı mı (ağ yok). Kanca bunu da `null` bırakıyor; ayrılmazsa adı
 * olan öğrenciye çevrimdışıyken yeniden kullanıcı adı sorulurdu. `adKoy`
 * hatasını `bilgi`ye yazmadığı için ikisi karışmaz.
 */
const profilOkunamadi = (ark: ArkadasKolu) => ark.profil === null && ark.bilgi?.tur === 'hata'

function ProfilKapisi({ baslik, kimlik, ad, onTekrarDene, children }: {
  baslik: string
  kimlik: KimlikKolu
  ad: string
  onTekrarDene: () => void
  children: (ark: ArkadasKolu) => ReactNode
}) {
  const ark = useArkadas(kimlik)
  if (profilOkunamadi(ark)) {
    return (
      <Kapi baslik={baslik}>
        <div className="space-y-3">
          <div role="status">
            <Not tur="tehlike">{ark.bilgi?.metin}</Not>
          </div>
          <Buton className="w-full" onClick={onTekrarDene}>
            Tekrar dene
          </Buton>
        </div>
      </Kapi>
    )
  }
  if (!ark.kullanilabilir || ark.profil === undefined) return <Kapi baslik={baslik}><Not>Yükleniyor…</Not></Kapi>
  if (ark.profil === null) {
    return <Kapi baslik={baslik}><KullaniciAdiAdimi kayitliAd={ad} mesgul={ark.mesgul} adKoy={ark.adKoy} /></Kapi>
  }
  return children(ark)
}

function Bilgi({ kimlik }: { kimlik: KimlikKolu }) {
  if (!kimlik.bilgi) return null
  return <Not tur={kimlik.bilgi.tur === 'hata' ? 'tehlike' : 'bilgi'}>{kimlik.bilgi.metin}</Not>
}

export function GirisKarti({ kimlik, yalnizEposta = false, ust }: { kimlik: KimlikKolu; yalnizEposta?: boolean; ust?: (kayit: boolean) => ReactNode }) {
  const [kayit, setKayit] = useState(false)
  const cevrimici = useCevrimici()
  const [eposta, setEposta] = useState('')
  const [parola, setParola] = useState('')

  const epostaGecerli = eposta.trim().includes('@')
  const parolaGecerli = parola.length >= PAROLA_EN_AZ
  // Kısa parola uyarısı yalnız yazmaya başlandıktan sonra (boş kutuya azar yok).
  const parolaUyarisi = kayit && parola.length > 0 && !parolaGecerli ? `Parola en az ${PAROLA_EN_AZ} karakter olmalı.` : null

  function gonder() {
    if (!epostaGecerli || !parolaGecerli || kimlik.mesgul || !cevrimici) return
    void (kayit ? kimlik.epostaIleKayitOl(eposta, parola) : kimlik.epostaIleGir(eposta, parola))
  }

  return (
    <>
      {ust?.(kayit)}
    <Kart className={yalnizEposta ? 'space-y-4 rounded-[22px]' : 'space-y-3'}>
      {!yalnizEposta && <div className="space-y-2">
        <GoogleDugmesi disabled={kimlik.mesgul || !cevrimici} onClick={() => void kimlik.googleIleGir()} />
        {kimlik.appleVar && <AppleDugmesi disabled={kimlik.mesgul || !cevrimici} onClick={() => void kimlik.appleIleGir()} />}
      </div>}

      {!yalnizEposta && <div className="flex flex-wrap gap-2" role="group" aria-label="E-posta ile">
        <Cip secili={!kayit} onClick={() => setKayit(false)}>
          Giriş yap
        </Cip>
        <Cip secili={kayit} onClick={() => setKayit(true)}>
          Hesap aç
        </Cip>
      </div>}

      <div className="space-y-2">
        <div>
          <Etiket htmlFor="cevrimici-eposta">E-posta</Etiket>
          <Alan
            id="cevrimici-eposta"
            type="email"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
            placeholder={yalnizEposta ? 'ornek@eposta.com' : undefined}
            value={eposta}
            onChange={(o) => setEposta(o.target.value)}
          />
        </div>
        <div>
          <Etiket htmlFor="cevrimici-parola">Parola</Etiket>
          <Alan
            id="cevrimici-parola"
            type="password"
            autoComplete={kayit ? 'new-password' : 'current-password'}
            placeholder={yalnizEposta ? 'Şifreni yaz' : undefined}
            value={parola}
            onChange={(o) => setParola(o.target.value)}
          />
          {parolaUyarisi && <div className="mt-1 text-[11.5px] font-medium text-muted-foreground">{parolaUyarisi}</div>}
        </div>
      </div>

      <Buton className="w-full" disabled={!epostaGecerli || !parolaGecerli || kimlik.mesgul || !cevrimici} onClick={gonder}>
        {kimlik.mesgul ? 'Bekle…' : kayit ? 'Hesap aç' : 'Giriş yap'}
      </Buton>
      <YasalKabulSatiri />

      {!kayit && (
        <Buton
          bicim="hayalet"
          className="w-full"
          disabled={!epostaGecerli || kimlik.mesgul || !cevrimici}
          onClick={() => void kimlik.sifreSifirla(eposta)}
        >
          Şifremi unuttum
        </Buton>
      )}

      {yalnizEposta && (
        <p className="flex flex-wrap items-center justify-center text-center text-[13px] font-medium text-muted-foreground">
          {kayit ? 'Zaten hesabın var mı?' : 'Hesabın yok mu?'}
          <Buton type="button" bicim="hayalet" className="h-11 px-2 text-[13px] text-primary underline underline-offset-4"
            disabled={kimlik.mesgul} onClick={() => { setKayit((deger) => !deger); setParola('') }}>
            {kayit ? 'Giriş yap' : 'Hesap oluştur'}
          </Buton>
        </p>
      )}

      <Bilgi kimlik={kimlik} />
    </Kart>
    </>
  )
}

/**
 * Yasal kabul satırı: ayrı ekran ya da onay kutusu yok; giriş seçeneklerinin
 * hemen altında küçük, soluk tek satır. Girişle birlikte kabul sayılır ve
 * kayıt `useKimlik` içinde yazılır. Kurulumda ve Ayarlar'da aynı bileşen.
 */
export function YasalKabulSatiri({ className = '' }: { className?: string }) {
  const baglanti = 'font-semibold underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'
  const sozlesme = yasalBelgeBul('sozlesme')
  const gizlilik = yasalBelgeBul('gizlilik')
  if (!sozlesme || !gizlilik) return null
  return (
    <p className={`text-center text-[11.5px] leading-snug font-medium text-balance text-muted-foreground/80 ${className}`}>
      Devam ederek{' '}
      <a href={sozlesme.url} target="_blank" rel="noopener noreferrer" className={baglanti}>{sozlesme.ad}</a>
      ’ni ve{' '}
      <a href={gizlilik.url} target="_blank" rel="noopener noreferrer" className={baglanti}>{gizlilik.ad}</a>
      ’nı kabul etmiş olursun.
    </p>
  )
}

/**
 * E-postası doğrulanmamış e-posta/şifre hesabı: hiçbir çevrimiçi özellik açılmaz.
 * Rabi balonunda tek cümle + adres; birincil eylem "Doğruladım". Çıkış ve
 * hesabı silme yolları altta sakin (yanlış e-postayla açılan hesap sıkışmasın).
 */
export function DogrulamaKarti({ kimlik, misafirDevam }: {
  kimlik: KimlikKolu
  /** Verilirse "Üye olmadan devam et" yolu eklenir (kurulum akışı). */
  misafirDevam?: () => void
}) {
  const k = kimlik.kullanici
  if (!k) return null
  const bekle = kimlik.tekrarGonderBekleme

  return (
    <div className="space-y-4">
      <RabiBalonu poz="megafonlu">
        <p className="text-[15px] leading-snug font-extrabold text-foreground">
          Sana bir doğrulama bağlantısı gönderdim. Ona dokun, sonra buraya dön.
        </p>
        {k.eposta && <p className="mt-1 truncate text-[13px] font-bold text-primary">{k.eposta}</p>}
      </RabiBalonu>

      <div className="space-y-2">
        <Buton className="w-full" disabled={kimlik.mesgul} onClick={() => void kimlik.dogrulamayiYenile()}>
          {kimlik.mesgul ? 'Bekle…' : 'Doğruladım'}
        </Buton>
        <Buton bicim="hayalet" className="w-full" disabled={kimlik.mesgul || bekle > 0} onClick={() => void kimlik.dogrulamaGonder()}>
          {bekle > 0 ? <span className="rakam">Tekrar gönder ({bekle})</span> : 'Tekrar gönder'}
        </Buton>
        <p className="text-center text-[12.5px] font-semibold text-muted-foreground">E-posta gelmediyse spam/gereksiz klasörüne bak.</p>
      </div>

      <div role="status">
        <Bilgi kimlik={kimlik} />
      </div>

      <div className="space-y-1 border-t border-border pt-3">
        {misafirDevam && (
          <Buton bicim="hayalet" className="w-full" disabled={kimlik.mesgul} onClick={misafirDevam}>
            Üye olmadan devam et
          </Buton>
        )}
        <HesapDugmeleri kimlik={kimlik} saglayici={k.saglayici} />
      </div>
    </div>
  )
}

/** Çıkış yap: önce "Çıkış yapmak istediğine emin misin?" onayı (kullanıcı istedi, 2026-12-16). */
function CikisDugmesi({ kimlik }: { kimlik: KimlikKolu }) {
  const [onay, setOnay] = useState(false)
  return (
    <>
      <Buton bicim="ikincil" className="h-12 w-full rounded-lg" disabled={kimlik.mesgul} onClick={() => setOnay(true)}>
        <LogOut size={16} aria-hidden />
        Çıkış yap
      </Buton>
      <Onay
        acik={onay}
        baslik="Çıkış yapmak istediğine emin misin?"
        aciklama="Bu telefondaki verilerin silinmez. İstediğin zaman yeniden giriş yapabilirsin."
        onayMetni="Çıkış yap"
        tehlikeli={false}
        onOnayla={() => void kimlik.cikisYap()}
        onIptal={() => setOnay(false)}
      />
    </>
  )
}

/**
 * Giriş tamam. Kullanıcı adı yoksa ilk ve tek gösterilen şey ad adımı;
 * varsa hesap kartı, en altta hesap işlemleri.
 */
function GirisliGorunum({ kimlik, ad }: { kimlik: KimlikKolu; ad: string }) {
  const ark = useArkadas(kimlik)
  const moderasyon = useModerasyon()
  const [adDegisiyor, setAdDegisiyor] = useState(false)
  // 7 gün dolmadıysa düzenleme açılmaz; uyarı hemen, kalan gün sayısıyla gösterilir.
  const [adBeklemeUyarisi, setAdBeklemeUyarisi] = useState(false)
  const k = kimlik.kullanici
  if (!k) return null

  // Zorunlu ad değişimi: arkadaş katmanı kapalı olduğundan adım kendi servisiyle çalışır.
  // Çıkış ve hesap silme burada da açık: ad seçmek istemeyen hesabını silebilmeli.
  if (moderasyon.adDegistirmeZorunlu && !moderasyon.askida) {
    return (
      <div className="space-y-3">
        <ZorunluAdDegistir kimlik={kimlik} ad={ad} />
        <HesapIslemleri kimlik={kimlik} saglayici={k.saglayici} />
      </div>
    )
  }

  if (ark.kullanilabilir && ark.profil === null && !profilOkunamadi(ark)) {
    return <KullaniciAdiAdimi kayitliAd={ad} mesgul={ark.mesgul} adKoy={ark.adKoy} />
  }

  return (
    <div className="space-y-3">
      {moderasyon.askida && <AskidaKarti neden={moderasyon.durum.askidaNedeni} />}
      <Kart className="space-y-3">
        <div className="flex items-center gap-3">
          <Rabi poz="el-sallayan" boyut={52} className="shrink-0" />
          <div className="min-w-0 flex-1">
            <div className="truncate text-[18px] font-extrabold">
              {ark.profil ? `@${ark.profil.kullaniciAdi}` : 'Hesabın'}
            </div>
            <div className="truncate text-[13px] font-semibold text-muted-foreground">{k.eposta ?? `${SAGLAYICI_ADI[k.saglayici]} hesabı`}</div>
          </div>
          {ark.profil && !adDegisiyor && (
            // "Değiştir" tek başına neyin değiştiğini söylemiyordu; kutulu "Adını değiştir" (kullanıcı, 2026-12-18).
            <Buton
              bicim="ikincil"
              boy="kucuk"
              className="h-9 shrink-0 rounded-lg px-3 text-primary"
              onClick={() => {
                const kalan = adDegisimiKalanMs(ark.profil?.adDegisim ?? null, Date.now())
                if (kalan > 0) setAdBeklemeUyarisi(true)
                else setAdDegisiyor(true)
              }}
            >
              <Pencil size={14} aria-hidden />
              Adını değiştir
            </Buton>
          )}
        </div>
        {adBeklemeUyarisi && !adDegisiyor && ark.profil && (
          <div role="status">
            <Not tur="uyari">
              Adını {Math.ceil(adDegisimiKalanMs(ark.profil.adDegisim, Date.now()) / 86_400_000)} gün sonra değiştirebilirsin.
            </Not>
          </div>
        )}
        {adDegisiyor && <KullaniciAdiDegistir ark={ark} onKapat={() => setAdDegisiyor(false)} />}
        <div className="border-t border-border pt-3">
          <YedekDurumu kimlik={kimlik} />
        </div>
        {ark.bilgi && !ark.profil && <Not tur="tehlike">{ark.bilgi.metin}</Not>}
      </Kart>

      <HesapIslemleri kimlik={kimlik} saglayici={k.saglayici} />
    </div>
  )
}

/** Hesap ekranının en altı: işlem iletisi, çıkış ve hesabı sil. */
function HesapIslemleri({ kimlik, saglayici }: { kimlik: KimlikKolu; saglayici: 'google' | 'apple' | 'eposta' }) {
  return (
    <div className="space-y-1 pt-2">
      <div role="status">
        <Bilgi kimlik={kimlik} />
      </div>
      <HesapDugmeleri kimlik={kimlik} saglayici={saglayici} />
    </div>
  )
}

/**
 * Çıkış yap ve Hesabı sil yan yana iki dikdörtgen kutu (kullanıcı istedi,
 * 2026-12-18): alt alta zeminsiz yazı olarak havada duruyorlardı. Hesabı sil
 * açılınca uyarı ve onay düğmeleri kutuların altına iner.
 */
function HesapDugmeleri({ kimlik, saglayici }: { kimlik: KimlikKolu; saglayici: 'google' | 'apple' | 'eposta' }) {
  const [silAcik, setSilAcik] = useState(false)
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-2.5">
        <CikisDugmesi kimlik={kimlik} />
        <Buton
          bicim="ikincil"
          className="h-12 w-full rounded-lg bg-danger-soft text-danger"
          disabled={kimlik.mesgul}
          aria-expanded={silAcik}
          onClick={() => setSilAcik((o) => !o)}
        >
          <Trash2 size={16} aria-hidden />
          Hesabı sil
        </Buton>
      </div>
      {silAcik && <HesapSilme kimlik={kimlik} saglayici={saglayici} onVazgec={() => setSilAcik(false)} />}
    </div>
  )
}

function zamanMetni(ms: number): string {
  return new Date(ms).toLocaleString('tr-TR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })
}

/**
 * Yedek durumu: tek satır. Yedekleme ve buluttakiyle birleştirme tamamen
 * otomatik (elle düğme yok); yalnız sorun varsa kısa bir not çıkar.
 */
function YedekDurumu({ kimlik }: { kimlik: KimlikKolu }) {
  const d = useYedekleme(kimlik)
  const satir =
    d.tur === 'gonderiliyor'
      ? 'Yedekleniyor…'
      : d.tur === 'geriYuklemeBekliyor'
        ? 'Buluttaki yedek birleştiriliyor…'
        : d.sonSenkron
          ? `Son yedek: ${zamanMetni(d.sonSenkron)}`
          : 'Yedek kendiliğinden alınır'
  const sorun =
    d.tur === 'hata' || d.tur === 'kota' || d.tur === 'duraklatildi' || d.tur === 'cevrimdisi'
      ? d.mesaj
      : d.buyukBelgeSayisi > 0
        ? 'Bazı kayıtlar bulut sınırını aştı; telefonunda güvende duruyorlar.'
        : undefined

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 text-[13px] font-semibold text-muted-foreground">
        <Cloud size={16} aria-hidden className="shrink-0" />
        <span className="rakam">{satir}</span>
      </div>
      {sorun && <Not tur={d.tur === 'hata' ? 'tehlike' : 'uyari'}>{sorun}</Not>}
    </div>
  )
}

/** Hesabı sil: önce uyarı kartı, sonra tek bir onay penceresi (Apple/Google'da yeniden girişi de anlatır). */
function HesapSilme({ kimlik, saglayici, onVazgec }: { kimlik: KimlikKolu; saglayici: 'google' | 'apple' | 'eposta'; onVazgec: () => void }) {
  const [onay, setOnay] = useState(false)
  const girisAciklamasi = yenidenGirisAciklamasi(saglayici)

  return (
    <div className="space-y-2">
      <Not tur="tehlike">
        Çevrimiçi hesabın ve bulut yedeğin kalıcı olarak silinir, geri alınamaz. Bu telefondaki Rabi
        verilerin (denemeler, görevler, notlar…) silinmez; onlar yerinde kalır.
      </Not>
      {kimlik.yenidenGirisGerek && saglayici === 'google' && (
        <Buton bicim="ikincil" className="w-full" disabled={kimlik.mesgul} onClick={() => void kimlik.hesabiSil(true)}>
          Yeniden giriş yap ve sil
        </Buton>
      )}
      {kimlik.yenidenGirisGerek && saglayici === 'eposta' && (
        <Not tur="uyari">Çıkış yap, e-posta ve parolanla tekrar gir, sonra hesabı silmeyi dene.</Not>
      )}
      <div className="flex gap-2">
        <Buton bicim="ikincil" className="flex-1" disabled={kimlik.mesgul} onClick={onVazgec}>
          Vazgeç
        </Buton>
        <Buton
          className="flex-1 bg-danger-dolu text-white"
          disabled={kimlik.mesgul}
          onClick={() => setOnay(true)}
        >
          {kimlik.mesgul ? 'Siliniyor…' : 'Hesabı sil'}
        </Buton>
      </div>
      <Onay
        acik={onay}
        baslik={girisAciklamasi?.baslik ?? 'Hesap kalıcı olarak silinsin mi?'}
        aciklama={girisAciklamasi?.aciklama ?? 'Telefondaki Rabi verilerin silinmez, yalnızca çevrimiçi hesabın silinir.'}
        onayMetni={girisAciklamasi?.onayMetni ?? 'Evet, sil'}
        onOnayla={() => void kimlik.hesabiSil()}
        onIptal={() => setOnay(false)}
      />
    </div>
  )
}
