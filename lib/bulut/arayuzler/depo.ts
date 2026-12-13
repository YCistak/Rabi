import type { Sonuc } from '../hata'

/**
 * Bulut yedeğinin belge zarfı (plan §2, §3.2, §5.2).
 *
 * Bir yerel anahtar (ya da yıla bölünen anahtarın bir yılı) = bir belge.
 * İçerik tek bir JSON dizgisidir: Firestore haritası olarak yazılsaydı her
 * alan dizinlenir ve alan adları her kayıtta yeniden saklanırdı (40.000 dizin
 * girdisi sınırı, depolama şişmesi). Zaman epoch ms; adapter kendi zaman
 * tipini (Firestore `Timestamp`) dışarı sızdırmaz.
 */
export interface BelgeZarfi {
  /** Kayıt defterindeki anahtar adı (`ANAHTARLAR` alan adı, ör. `pomodoroGecmis`). */
  anahtar: string
  /** Yıla bölünen anahtarlarda yıl (0 = tarihi okunamayan kayıtlar); bölünmeyenlerde yok. */
  yil?: number
  /** İçeriğin şema sürümü; göç zinciri buna bakar (`sozlesme/goc.ts`). */
  semaSurumu: number
  /** İyimser kilit (CAS) sayacı: yeni belge 1, her güncelleme +1. */
  surum: number
  /** JSON dizgisi. */
  icerik: string
  /** `icerik`in UTF-8 bayt boyu. */
  boyut: number
  /** Epoch ms, sunucu saati. */
  guncelleme: number
}

export interface BelgeYazimi {
  zarf: Omit<BelgeZarfi, 'guncelleme'>
  /**
   * Yazan tarafın bildiği bulut sürümü; `null` = "belge yok sanıyorum".
   * Tutmazsa toplu yazmanın tamamı `cakisma` ile reddedilir (hiçbiri yazılmaz).
   */
  beklenenSurum: number | null
}

export type BelgeOzeti = Pick<BelgeZarfi, 'anahtar' | 'yil' | 'surum' | 'boyut' | 'guncelleme'>

/**
 * Tek kullanıcının bulut yedeği. Adapter bir uid için kurulur; başka
 * kullanıcının belgesine giden yol arayüzde yoktur (Rules ayrıca engeller).
 */
export interface BulutDepo {
  oku(anahtar: string, yil?: number): Promise<Sonuc<BelgeZarfi | null>>
  /** Bütün belgeler (geri yükleme). Okuma bedeli: belge sayısı kadar. */
  tumunuOku(): Promise<Sonuc<BelgeZarfi[]>>
  /**
   * Hepsi ya da hiçbiri (işlem/transaction). `cakisma`, `kota`, `cevrimdisi`,
   * `yetki`, `gecersiz` (belge çok büyük) dönebilir.
   */
  yazToplu(yazimlar: BelgeYazimi[]): Promise<Sonuc<void>>
  listele(): Promise<Sonuc<BelgeOzeti[]>>
  /** Hesap silmede: kullanıcının bütün yedek belgeleri. */
  tumunuSil(): Promise<Sonuc<void>>
}
