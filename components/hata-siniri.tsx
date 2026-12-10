'use client'

import { Component, useEffect, useState, type ErrorInfo, type ReactNode } from 'react'
import { geriYuklemeKopyasi, geriYuklemeyiGeriAl } from '@/lib/geri-yukleme-kopyasi'
import { cihazVerisiniSifirla } from '@/lib/sifirlama'

/**
 * Uygulamanın en dış hata sınırı.
 *
 * Yoktu: çizim sırasında atılan tek bir hata bütün React ağacını söküyor,
 * ekran boş kalıyordu. Hata bozuk bir kayıttan geliyorsa kayıt localStorage'da
 * durduğu için her açılışta aynı şey oluyor ve sıfırlama düğmesinin olduğu
 * Ayarlar'a bile ulaşılamıyordu; tek çare işletim sisteminden uygulama
 * verisini silmekti. Bu ekran kullanıcıya üç yol bırakıyor: yeniden denemek,
 * son yedek yüklemesini geri almak (`lib/geri-yukleme-kopyasi.ts`) ve
 * onayla bütün veriyi silmek.
 */
export class HataSiniri extends Component<{ children: ReactNode }, { hata: boolean }> {
  state = { hata: false }

  static getDerivedStateFromError() {
    return { hata: true }
  }

  componentDidCatch(hata: Error, bilgi: ErrorInfo) {
    // Hata metni yalnız konsola; dışarı gönderilmiyor.
    console.error('Rabi hata sınırı', hata, bilgi.componentStack)
  }

  render() {
    return this.state.hata ? <HataEkrani /> : this.props.children
  }
}

function HataEkrani() {
  const [kopyaTarihi, setKopyaTarihi] = useState<string | null>(null)
  const [silmeOnayi, setSilmeOnayi] = useState(false)
  const [durum, setDurum] = useState<string | null>(null)
  const [mesgul, setMesgul] = useState(false)

  useEffect(() => {
    void geriYuklemeKopyasi().then((kopya) => setKopyaTarihi(kopya?.tarih ?? null))
  }, [])

  const geriAl = async () => {
    setMesgul(true)
    try {
      if (await geriYuklemeyiGeriAl()) {
        window.location.reload()
        return
      }
      setDurum('Geri alınacak bir yedek yüklemesi bulunamadı.')
    } catch {
      setDurum('Geri alma başarısız oldu. Cihazda yer açıp tekrar dene.')
    }
    setMesgul(false)
  }

  const sil = async () => {
    setMesgul(true)
    if (await cihazVerisiniSifirla()) {
      window.location.reload()
      return
    }
    setDurum('Veriler silinemedi. Bazıları silinmiş olabilir; tekrar dene.')
    setMesgul(false)
  }

  const dugme = 'w-full rounded-[16px] px-4 py-3 text-[15px] font-bold disabled:opacity-50'

  return (
    <main role="alert" className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-4 px-6 text-center">
      <h1 className="font-display text-[24px] font-extrabold">Bir şeyler ters gitti</h1>
      <p className="text-[15px] text-ikincil">
        Uygulama bu ekranı açamadı. Verilerin cihazında duruyor; önce yeniden dene.
      </p>

      <button type="button" className={`${dugme} bg-primary-dolu text-white`} disabled={mesgul} onClick={() => window.location.reload()}>
        Yeniden dene
      </button>

      {kopyaTarihi && (
        <button type="button" className={`${dugme} bg-muted`} disabled={mesgul} onClick={() => void geriAl()}>
          Son yedek yüklemesini geri al
          <span className="mt-0.5 block text-[12px] font-medium text-ikincil">
            {new Date(kopyaTarihi).toLocaleString('tr-TR')} öncesine döner; sonradan girilenler silinir.
          </span>
        </button>
      )}

      {silmeOnayi ? (
        <div className="flex flex-col gap-2 rounded-[16px] bg-muted p-4">
          <p className="text-[14px] font-semibold">Bütün veriler kalıcı olarak silinsin mi? Geri dönüşü yok.</p>
          <div className="flex gap-2">
            <button type="button" className={`${dugme} bg-card`} disabled={mesgul} onClick={() => setSilmeOnayi(false)}>
              Vazgeç
            </button>
            <button type="button" className={`${dugme} bg-danger-dolu text-white`} disabled={mesgul} onClick={() => void sil()}>
              Hepsini sil
            </button>
          </div>
        </div>
      ) : (
        <button type="button" className={`${dugme} text-ikincil`} disabled={mesgul} onClick={() => setSilmeOnayi(true)}>
          Bütün verileri sil
        </button>
      )}

      {durum && <p className="text-[14px] text-ikincil">{durum}</p>}
    </main>
  )
}
