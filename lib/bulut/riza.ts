import type { RizaDeposu, RizaKaydi, YasGrubu } from './arayuzler/riza'

/**
 * Yaş ve rıza akışının saf mantığı (plan §6). Ekran yalnız bunu çağırır.
 *
 * Kurallar (kullanıcı kararı): 13 yaş altı çevrimiçi bölümü kullanamaz; 13–17
 * için veli bilgilendirme onayı da gerekir; herkes için açık rıza şart. Rıza
 * olmadan Faz 1 ve sonrası hiçbir veriyi buluta göndermez.
 */

/** Metinler değişince artırılır; eski sürümle verilmiş rıza geçersiz sayılır. */
export const RIZA_SURUMU = 1

export type YasSecimi = '13-alti' | YasGrubu

export const YAS_SECENEKLERI: ReadonlyArray<{ deger: YasSecimi; ad: string }> = [
  { deger: '13-alti', ad: '13 yaşından küçüğüm' },
  { deger: '13-17', ad: '13–17 yaşındayım' },
  { deger: '18+', ad: '18 yaşında ya da büyüğüm' },
]

// Aşağıdaki metinler TASLAKTIR — hukuki gözden geçirme gerekli (KVKK aydınlatma
// ve açık rıza metinleri avukat onayı olmadan yayına çıkmamalı).
export const RIZA_METINLERI = {
  yasRet:
    'Çevrimiçi bölüm 13 yaşından küçükler için değil. Rabi’nin diğer tüm özellikleri, internetsiz ve hesapsız, eskisi gibi çalışmaya devam eder. Çevrimiçi hesabından çıkış yapıldı.',
  yasRetSilindi:
    'Çevrimiçi bölüm 13 yaşından küçükler için değil. Az önce açılan çevrimiçi hesap silindi. Rabi’nin diğer tüm özellikleri, internetsiz ve hesapsız, eskisi gibi çalışmaya devam eder.',
  yasRetSilinemedi:
    'Çevrimiçi bölüm 13 yaşından küçükler için değil. Hesap şu an silinemedi (bağlantı olmayabilir); çıkış yapıldı ve hesaba hiçbir veri gönderilmedi. Rabi’nin diğer tüm özellikleri eskisi gibi çalışır.',
  veliBilgi:
    '13–17 yaş arasındaysan çevrimiçi bölümü kullanmadan önce velinin bilgilendirilmesi ve onay vermesi gerekir. Bu bölümde hesap açılır, ileride yedekleme ve arkadaşlık gibi özellikler eklenir. Velin istediği zaman hesabın silinmesini isteyebilir.',
  veliKutu: 'Velim bilgilendirildi ve onay verdi.',
  kvkkOzet:
    'Çevrimiçi bölümü kullanırsan e-posta adresin ve hesap kimliğin işlenir. Sonraki sürümlerde seçtiğin verilerin (ör. yedek, kullanıcı adın) bulutta saklanması söz konusu olacak. Rıza vermeden hiçbir veri buluta gönderilmez; uygulamanın kendi verileri telefonunda kalır. Rızanı Çevrimiçi ekranından hesabını silerek geri alabilirsin.',
  kvkkKutu: 'Aydınlatma metnini okudum, verilerimin yukarıdaki amaçla işlenmesine açık rıza veriyorum.',
} as const

export type RizaDurumu = 'eksik' | 'tamam'

/** Kayıt bu sürüm için geçerli mi (eski sürüm ya da bozuk kayıt "eksik"). */
export function rizaGecerliMi(kayit: RizaKaydi | null): boolean {
  if (!kayit || kayit.surum !== RIZA_SURUMU) return false
  if (kayit.yasGrubu !== '13-17' && kayit.yasGrubu !== '18+') return false
  return kayit.yasGrubu === '18+' || kayit.veliOnayi
}

export type RizaGirdisi = {
  yas: YasSecimi | null
  veliOnayi: boolean
  kvkkOnayi: boolean
}

export type RizaKarari =
  | { sonuc: 'eksik' }
  | { sonuc: 'ret' }
  | { sonuc: 'tamam'; kayit: RizaKaydi }

/** Formu değerlendirir: 13 altı ret, eksik kutu "eksik", tamamsa kaydedilecek kayıt. */
export function rizaKarari(g: RizaGirdisi, simdi: Date = new Date()): RizaKarari {
  if (g.yas === null) return { sonuc: 'eksik' }
  if (g.yas === '13-alti') return { sonuc: 'ret' }
  if (!g.kvkkOnayi) return { sonuc: 'eksik' }
  if (g.yas === '13-17' && !g.veliOnayi) return { sonuc: 'eksik' }
  return {
    sonuc: 'tamam',
    kayit: { surum: RIZA_SURUMU, tarih: simdi.toISOString(), yasGrubu: g.yas, veliOnayi: g.yas === '13-17' },
  }
}

/**
 * Kararı uygular: yalnız "tamam" ise depoya yazar. 13 altı için hiçbir kayıt
 * tutulmaz (veri azaltma); çıkış yapmak çağıranın işi.
 */
export function rizaVer(depo: RizaDeposu, uid: string, g: RizaGirdisi, simdi?: Date): RizaKarari {
  const karar = rizaKarari(g, simdi)
  if (karar.sonuc === 'tamam') depo.yaz(uid, karar.kayit)
  return karar
}
