'use client'

import { Fragment, useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { Capacitor } from '@capacitor/core'
import { ArrowLeft, Mail } from 'lucide-react'
import { Buton, Not } from '@/components/ui'
import { DogrulamaKarti, GirisKarti, RizaKarti } from '@/components/ekranlar/cevrimici'
import { KullaniciAdiAdimi, RabiBalonu } from '@/components/ekranlar/kullanici-adi-adimi'
import { useKullaniciAdi } from '@/lib/bulut/arkadas-kolu'
import { useKimlik, type KimlikKolu } from '@/lib/bulut/kimlik-kolu'
import { senkronuIsaretle } from '@/lib/bulut/senkron/baslatici'
import { yasalBelgeBul } from '@/lib/veri/yasal'
import { KurulumMisafirOnayi } from '@/components/kurulum-misafir-onayi'

function AppleSimgesi() {
  return <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
    <path d="M17.1 12.4c0-2 1.6-3 1.7-3.1-1-1.5-2.7-1.7-3.2-1.7-1.3-.1-2.7.8-3.4.8-.8 0-2-.8-3.2-.8-1.7 0-3.1.9-4 2.3-1.7 2.9-.4 7.2 1.2 9.5.8 1.1 1.7 2.3 2.9 2.3 1.2-.1 1.6-.8 3-.8 1.5 0 1.9.8 3.1.7 1.3 0 2.1-1.1 2.9-2.2.9-1.3 1.3-2.6 1.4-2.7-.1 0-2.4-.9-2.4-4.3zM14.8 6.2c.7-.9 1.2-2 1.1-3.2-1 .1-2.2.7-2.9 1.5-.7.7-1.3 1.9-1.2 3 1.1.1 2.3-.5 3-1.3z"/>
  </svg>
}

const YASAL_BAGLANTILAR = ['sozlesme', 'gizlilik'].map(yasalBelgeBul).filter(belge => belge !== null)

const KENARLI_BUTON = 'w-full bg-card px-2 ring-1 ring-inset ring-hesap-kenar'

/** Hesap seçenekleri yalnız çevrimiçi derlemede, ad alındıktan sonra görünür. */
export function KurulumHesabi({ ad, onDevam, children }: {
  ad: string
  onDevam: () => void
  children: ReactNode
}) {
  const kimlik = useKimlik()
  const [epostaAcik, setEpostaAcik] = useState(false)
  const [misafirAcik, setMisafirAcik] = useState(false)
  const misafirTetikleyici = useRef<HTMLButtonElement>(null)
  const epostaDugmesi = useRef<HTMLButtonElement>(null)
  const donusOdak = useRef<'misafir' | 'hesap' | null>(null)
  const baslik = useRef<HTMLHeadingElement>(null)
  // Doğrulanmamış e-posta hesabı rıza/tamam sayfasına geçmeden önce doğrulama kartını görür.
  const sayfa = kimlik.kullanici
    ? !kimlik.cevrimiciKullanilabilir ? 'dogrula' : kimlik.rizaVar ? 'tamam' : 'riza'
    : epostaAcik ? 'eposta' : 'secim'

  useLayoutEffect(() => {
    baslik.current?.focus({ preventScroll: true })
  }, [sayfa])

  // Yedek kurulum bitince arka planda kendiliğinden başlasın (burada başlamaz:
  // buluttakiyle birleştirme sayfayı yenileyip kurulumu keserdi).
  const isaretlenecek = kimlik.kullanici && kimlik.cevrimiciKullanilabilir && kimlik.rizaVar ? kimlik.kullanici.uid : null
  useEffect(() => {
    if (isaretlenecek) senkronuIsaretle(isaretlenecek)
  }, [isaretlenecek])

  // JS adapter web'de yalnız e-postayı, Android'de Google'ı, iOS'ta her ikisini destekler.
  const yerli = Capacitor.isNativePlatform()
  const hazirDegil = !kimlik.hazir || kimlik.kullanilamiyor || kimlik.mesgul

  useLayoutEffect(() => {
    if (misafirAcik || donusOdak.current === null) return
    if (donusOdak.current === 'hesap' && !epostaDugmesi.current?.disabled) epostaDugmesi.current?.focus()
    else misafirTetikleyici.current?.focus()
    donusOdak.current = null
  }, [misafirAcik])

  useLayoutEffect(() => {
    if (sayfa !== 'secim' && sayfa !== 'dogrula' && misafirAcik) setMisafirAcik(false)
  }, [sayfa, misafirAcik])

  const misafirPenceresiAcik = (sayfa === 'secim' || sayfa === 'dogrula') && misafirAcik

  return (
    <div inert={misafirPenceresiAcik} aria-hidden={misafirPenceresiAcik ? true : undefined} className="mx-auto flex en-az-ekran max-w-md flex-col px-4 pt-[calc(1.5rem+var(--guvenli-ust))] pb-[calc(1.5rem+var(--guvenli-alt))]">
      {sayfa === 'secim' ? (
        <>
          <div className="flex-[3]" aria-hidden />
          <header className="mb-6 mt-5 flex flex-col items-center text-center">
            {children}
            <h1 ref={baslik} tabIndex={-1} className="mt-4 font-display text-[29px] leading-[1.2] font-extrabold tracking-tight text-balance focus:outline-none">
              {ad ? <>Merhaba, <span className="text-primary">{ad}</span>!</> : 'Merhaba!'}
            </h1>
            <p className="mt-2 max-w-[19rem] text-[14.5px] leading-snug font-medium text-balance text-muted-foreground">
              Yeni hesap oluşturabilir, hesabın varsa giriş yapabilirsin.
            </p>
          </header>
          <div className="grid gap-2">
            {yerli && (
              <Buton type="button" bicim="ikincil" className={KENARLI_BUTON} disabled={hazirDegil} onClick={() => void kimlik.googleIleGir()}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/giris/google.svg" width={18} height={18} alt="" /> Google ile devam et
              </Buton>
            )}
            {kimlik.appleVar && (
              <Buton type="button" bicim="ikincil" className={KENARLI_BUTON} disabled={hazirDegil} onClick={() => void kimlik.appleIleGir()}>
                <AppleSimgesi /> Apple ile devam et
              </Buton>
            )}
            <Buton type="button" bicim="ikincil" ref={epostaDugmesi} className={KENARLI_BUTON} disabled={hazirDegil} onClick={() => setEpostaAcik(true)}>
              <Mail size={18} aria-hidden /> E-posta ve şifreyle devam et
            </Buton>
            <Buton type="button" bicim="hayalet" ref={misafirTetikleyici} onClick={() => setMisafirAcik(true)} disabled={kimlik.mesgul}
              className="h-11 justify-self-center px-3 text-[13px] font-semibold underline decoration-muted-foreground/50 underline-offset-4">
              Üye olmadan devam et
            </Buton>
            {!kimlik.hazir && <div role="status"><Not>Hesap seçenekleri hazırlanıyor…</Not></div>}
            {kimlik.kullanilamiyor && <div role="status"><Not tur="uyari">Hesap seçenekleri şu anda kullanılamıyor. Üye olmadan devam edebilirsin.</Not></div>}
            {kimlik.bilgi && <div role="status"><Not tur={kimlik.bilgi.tur === 'hata' ? 'tehlike' : 'bilgi'}>{kimlik.bilgi.metin}</Not></div>}
            {kimlik.yasReddi && <div role="status"><Not tur="uyari">Yaş koşulu nedeniyle hesabınla devam edemezsin. Kurulumu üye olmadan sürdürebilirsin.</Not></div>}
          </div>
          <div className="flex min-h-11 flex-[5] flex-col justify-end">
            <nav aria-label="Yasal belgeler" className="-mb-2 grid grid-cols-[auto_0.25rem_auto] items-center justify-center gap-x-2.5">
              {YASAL_BAGLANTILAR.map((belge, sira) => (
                <Fragment key={belge.id}>
                  {sira > 0 && <span aria-hidden className="size-1 rounded-full bg-muted-foreground/60" />}
                  <a href={belge.url} target="_blank" rel="noopener noreferrer"
                    className="inline-flex min-h-11 items-center justify-center rounded-lg px-1 text-center text-[12px] font-semibold text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
                    {belge.ad}
                  </a>
                </Fragment>
              ))}
            </nav>
          </div>
        </>
      ) : sayfa === 'eposta' ? (
        // Otomatik dış boşluk yalnız sığan ekranda ortalar; klavye/ufak
        // ekranda alan yetmezse sıfıra iner ve form normal kaydırılabilir.
        <div className="my-auto">
          <Buton type="button" bicim="hayalet" className="mb-5 px-2" disabled={kimlik.mesgul} onClick={() => setEpostaAcik(false)}>
            <ArrowLeft size={16} aria-hidden /> Hesap seçenekleri
          </Buton>
          <GirisKarti kimlik={kimlik} yalnizEposta ust={(kayit) => (
            <h1 ref={baslik} tabIndex={-1} className="mb-4 font-display text-2xl font-extrabold focus:outline-none">
              {kayit ? 'Hesap Oluştur' : 'Giriş Yap'}
            </h1>
          )} />
        </div>
      ) : sayfa === 'dogrula' ? (
        <div className="my-auto">
          <h1 ref={baslik} tabIndex={-1} className="mb-5 font-display text-2xl font-extrabold focus:outline-none">
            E-postanı doğrula
          </h1>
          {/* Öğrenci takılmasın: doğrulamadan da üyeliksiz kuruluma devam edilebilir. */}
          <DogrulamaKarti kimlik={kimlik} misafirDevam={() => setMisafirAcik(true)} />
        </div>
      ) : sayfa === 'riza' ? (
        <div className="my-auto">
          <h1 ref={baslik} tabIndex={-1} className="mb-4 font-display text-2xl font-extrabold focus:outline-none">
            Yaş ve gizlilik
          </h1>
          <RizaKarti kimlik={kimlik} baslikGoster={false} />
        </div>
      ) : (
        <div className="my-auto">
          <HesapTamam kimlik={kimlik} ad={ad} baslik={baslik} onDevam={onDevam} />
        </div>
      )}
      {misafirPenceresiAcik && (
        <KurulumMisafirOnayi
          onKapat={() => { donusOdak.current = 'misafir'; setMisafirAcik(false) }}
          onHesap={() => { donusOdak.current = 'hesap'; setMisafirAcik(false) }}
          onMisafir={() => {
            setMisafirAcik(false)
            // Doğrulanmamış hesap girişli kalmasın: önce çıkış, hata olsa da kuruluma devam.
            if (sayfa === 'dogrula') void Promise.resolve(kimlik.cikisYap()).catch(() => undefined).then(onDevam)
            else onDevam()
          }}
        />
      )}
    </div>
  )
}

/**
 * Giriş + rıza tamam: kullanıcı adı yoksa ilk sorulan şey o (kaydedince
 * kurulum sürer); varsa kısa bir "tekrar hoş geldin" ve Devam.
 */
function HesapTamam({ kimlik, ad, baslik, onDevam }: {
  kimlik: KimlikKolu
  ad: string
  baslik: RefObject<HTMLHeadingElement | null>
  onDevam: () => void
}) {
  const kol = useKullaniciAdi(kimlik)

  useLayoutEffect(() => {
    baslik.current?.focus({ preventScroll: true })
  }, [kol.profil, baslik])

  if (kol.profil === undefined) {
    return (
      <div className="space-y-2">
        <div role="status"><Not>Hesabın hazırlanıyor…</Not></div>
        <Buton type="button" bicim="hayalet" className="w-full" onClick={onDevam}>Şimdilik geç</Buton>
      </div>
    )
  }
  if (kol.profil === null) {
    return <KullaniciAdiAdimi kayitliAd={ad} mesgul={kol.mesgul} adKoy={kol.adKoy} onTamam={onDevam} onAtla={onDevam} baslikRef={baslik} />
  }
  return (
    <div className="space-y-4">
      <RabiBalonu poz="sevinen">
        <h1 ref={baslik} tabIndex={-1} className="text-[15px] leading-snug font-extrabold text-foreground focus:outline-none">
          Tekrar hoş geldin, <span className="text-primary">@{kol.profil.kullaniciAdi}</span>!
        </h1>
      </RabiBalonu>
      <Buton className="w-full" type="button" onClick={onDevam}>Devam</Buton>
    </div>
  )
}
