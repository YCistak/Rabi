/**
 * Kullanıcı adında yasak sözler (küfür/hakaret). Normalleştirilmiş (küçük harf,
 * ASCII, "l33t" rakamları harfe çevrilmiş, ayraçsız) ad üzerinde aranır.
 *
 * - `KOK`: en az 4 harfli kökler, adın herhangi bir yerinde geçerse yasak.
 * - `TAM`: kısa sözler (≤ 3 harf) yalnız ayrı bir sözcük olarak yasak; yoksa
 *   "kamal", "tasiklon" gibi masum adlar boşuna reddedilirdi.
 *
 * Liste ASCII'ye katlanmış yazılır (ç→c, ğ→g, ı→i, ö→o, ş→s, ü→u). Bu bir
 * istemci denetimidir: Rules küfür bilemez; değiştirilmiş istemciyi şikâyet
 * ("uygunsuz_ad") ve geliştirici temizliği yakalar.
 */
export const YASAKLI_KOK: readonly string[] = [
  // Türkçe küfür ve cinsel hakaret
  'orospu', 'orosbu', 'pezevenk', 'yarrak', 'amcik', 'siktir', 'sikik', 'sikim', 'sikerim',
  'sikeyim', 'sikis', 'gotveren', 'gotunu', 'kahpe', 'kaltak', 'ibne', 'gavat', 'puşt', 'pust',
  'dalyarak', 'amina', 'aminakoy', 'anani', 'ananin', 'bacini', 'taşak', 'tasak',
  // Hakaret
  'aptal', 'salak', 'gerizekali', 'serefsiz', 'haysiyetsiz', 'andaval', 'embesil', 'dangalak',
  'mankafa', 'hergele', 'alcak',
  // Nefret ve şiddet
  'hitler', 'terorist',
  // İngilizce
  'fuck', 'shit', 'bitch', 'asshole', 'bastard', 'pussy', 'cunt', 'whore', 'slut', 'nigger', 'nigga',
  'faggot', 'porn', 'rapist',
  // Cinsel içerik
  'erotik', 'cinsel',
].map((s) => s.normalize('NFD').replace(/[̀-ͯ]/g, ''))

export const YASAKLI_TAM: readonly string[] = [
  'amk', 'aq', 'oc', 'sik', 'got', 'mal', 'dick', 'ass', 'anan', 'yarak', 'pic', 'nazi', 'sex', 'seks', 'sexy', 'seksi',
]
