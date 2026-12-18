import { soruKur, type BiyolojiSorusu } from './biyoloji'
import type { Zorluk } from './ritim'

export const DILBILGISI_OYUNLARI = ['cumle-turleri', 'fiiller', 'isim-soylu'] as const
export type DilbilgisiOyunId = (typeof DILBILGISI_OYUNLARI)[number]

export function dilbilgisiOyunuMu(id: unknown): id is DilbilgisiOyunId {
  return DILBILGISI_OYUNLARI.some((oyun) => oyun === id)
}

// İlk çeldirici Turbo’da kalır: doğru cevaba en yakın, öğretici ayrım.
type SoruSatiri = readonly [Zorluk, string, string, string, string, string, string]

const CUMLE_TURLERI = [
  ['kolay', '“Açık havada çalışmayı seviyorum.” anlamına göre nasıl bir cümledir?', 'Olumlu', 'Olumsuz', 'Soru', 'Ünlem', 'Sevme durumu olumlu biçimde bildirilir; cevap istenmez.'],
  ['kolay', '“Rafın üstünde boş kutu yok.” anlamına göre nasıl bir cümledir?', 'Olumsuz', 'Olumlu', 'Soru', 'Ünlem', '“Yok” kutunun bulunmadığını bildirir.'],
  ['kolay', '“Ölçümü yarın kim yapacak?” hangi tür cümledir?', 'Gerçek soru', 'Sözde soru', 'Ünlem', 'Olumsuz bildirme', '“Kim” ile gerçek bir bilgi istenir: ölçümü yapacak kişi.'],
  ['kolay', '“Vay, vadinin manzarasına bak!” cümlesi en belirgin olarak ne bildirir?', 'Hayranlık ve ünlem', 'Bilgi isteği', 'Gerçekleşmeyen eylem', 'Koşul', '“Vay” sözü güçlü bir hayranlık duygusu katar.'],
  ['kolay', '“Bugünkü görevim haritayı çizmektir.” yüklemin türüne göre nasıl bir cümledir?', 'İsim cümlesi', 'Fiil cümlesi', 'Devrik cümle', 'Eksiltili cümle', '“Çizmektir” isim-fiile ek fiilin gelmesiyle oluşan isim soylu yüklemdir.'],
  ['kolay', '“Atölye kapısını erkenden açtılar.” yüklemin türüne göre nasıl bir cümledir?', 'Fiil cümlesi', 'İsim cümlesi', 'Eksiltili cümle', 'Ünlem cümlesi', 'Yüklem “açtılar” kip ve kişi eki almış bir fiildir.'],
  ['kolay', '“Akşam döndü gezgin kasabaya.” yüklemin yerine göre nasıl bir cümledir?', 'Devrik', 'Kurallı', 'Eksiltili', 'Yüklemsiz', 'Yüklem “döndü” cümlenin sonunda değildir.'],
  ['kolay', '“Bir köşede eski biletler, diğer köşede kırık kartpostallar…” yükleme göre nasıl bir cümledir?', 'Eksiltili', 'Devrik', 'Kurallı', 'Birleşik', 'Yüklem söylenmemiştir; “duruyordu” benzeri bir yüklemi okur tamamlar.'],
  ['orta', '“Bu kadar güzel bir teklifi kim geri çevirir?” cümlesi cevap beklemiyorsa nasıl sınıflanır?', 'Sözde soru', 'Gerçek soru', 'Eksiltili cümle', 'Kurallı olumsuz bildirme', 'Soru biçiminde kurulsa da mesaj “kimse geri çevirmez”dir.'],
  ['orta', '“İtirazımız yok değil.” cümlesi biçim ve anlam bakımından nasıldır?', 'Biçimce olumsuz, anlamca olumlu', 'Biçimce olumlu, anlamca olumsuz', 'Biçimce ve anlamca olumsuz', 'Biçimce ve anlamca olumlu', '“Yok değil” ifadesi itirazın var olduğunu anlatır.'],
  ['orta', '“Hangi kitabı okuduğunu bilmiyorum.” için hangisi doğrudur?', 'Cümle gerçek bir soru sormaz.', '“Hangi” bütün cümleyi soru yapar.', 'Cümlenin yüklemi söylenmemiştir.', '“Okuduğunu” çekimli fiil yüklemidir.', '“Hangi” yan yapıdadır; bütün cümle “bilmiyorum” yüklemiyle bir bilgi bildirir.'],
  ['orta', '“Akşamları kütüphane sessizdi.” cümlesi hem hangi yüklem türünü hem hangi dizilişi örnekler?', 'İsim ve kurallı', 'İsim ve devrik', 'Fiil ve kurallı', 'Fiil ve devrik', '“Sessizdi” isim soyludur ve cümlenin sonundadır.'],
  ['orta', '“Sabah sis çekildi.” yapı bakımından hangi cümledir?', 'Tek yüklemli (basit)', 'Fiilimsi bulunan', 'Bağlacı olan', 'Birden çok yüklemli', '“Çekildi” tek yüklemdir; yan yargı veya ikinci yüklem bulunmaz.'],
  ['orta', '“Treni bekleyen yolcular içeri girdi.” yapı bakımından nasıl bir cümledir?', 'Fiilimsi bulunan (girişik birleşik)', 'Tek yüklemli basit', 'Bağlacı olan (bağlı)', 'Birden çok yüklemli sıralı', '“Bekleyen” sıfat-fiilinin kurduğu yan yargı “girdi” yüklemine bağlıdır.'],
  ['orta', '“Yağmur dinerse parkta buluşuruz.” yapı bakımından hangi örnektir?', 'Şartlı birleşik cümle', 'Bağlı cümle', 'Bağımsız sıralı cümle', 'Basit cümle', '“Dinerse” yan yargısı, buluşmayı yağmurun dinmesi şartına bağlar.'],
  ['orta', '“Kapılar açıldı ve konuklar salona geçti.” yapı bakımından hangi örnektir?', 'Bağlı cümle', 'Şartlı birleşik cümle', 'Girişik birleşik cümle', 'Tek yüklemli cümle', '“Açıldı” ve “geçti” iki yargıdır; “ve” bağlacı bunları bağlar.'],
  ['zor', '“Gün aydınlandı, kediler avluya çıktı.” için yapı bakımından hangi sınıflama doğrudur?', 'Bağımsız sıralı cümle', 'Bağımlı sıralı cümle', 'Bağlı cümle', 'Şartlı birleşik cümle', 'İki yüklem virgülle ayrılır ve iki yargı herhangi bir ögeyi ortak kullanmaz.'],
  ['zor', '“Derya dosyayı açtı, notları denetledi.” için yapı bakımından hangi sınıflama doğrudur?', 'Bağımlı sıralı cümle', 'Bağımsız sıralı cümle', 'İç içe birleşik cümle', 'Bağlı cümle', 'Virgülle sıralanan iki yüklemin öznesi Derya’dır; öge ortaklığı vardır.'],
  ['zor', '“Görevli, ‘Burada bekleyin.’ dedi.” yapı bakımından hangi örnektir?', 'İç içe birleşik cümle', 'Şartlı birleşik cümle', 'Girişik birleşik cümle', 'Bağımsız sıralı cümle', 'Aktarılan “Burada bekleyin.” yargısı “dedi” yüklemine bağlanan iç cümledir.'],
  ['zor', '“Biliyorum ki bu işi zamanında bitireceksin.” hangi yapı örneğidir?', 'Ki’li birleşik cümle', 'Şartlı birleşik cümle', 'Girişik birleşik cümle', 'İç içe birleşik cümle', '“Ki”, bilinen yargıyı “biliyorum” temel yüklemine bağlar.'],
  ['zor', '“Çantasını hazırlayan Ekin, servis gelirse erkenden çıkacak.” cümlesindeki temel yüklem hangisidir?', 'Çıkacak', 'Gelirse', 'Hazırlayan', 'Hazırlayan Ekin', '“Hazırlayan” fiilimsi; “gelirse” şart yan yargısıdır. Temel yargıyı “çıkacak” bildirir.'],
  ['zor', 'Hangi seçenek yalnızca kurallı bir isim cümlesidir ve yan yargı taşımaz?', 'O taşın rengi gridir.', 'Gridir o taşın rengi.', 'Taşın rengini görmek istiyorum.', 'Yağmur yağarsa taş koyulaşır.', '“Gridir” isim soylu son yüklemdir; fiilimsi veya yan yargı yoktur.'],
  ['zor', 'Hangisi biçimce olumlu olsa da “satın almaz” anlamına gelecek bir sözde sorudur?', 'Bu fiyata onu kim satın alır?', 'Bu fiyata onu kim satın almadı?', 'Bu fiyata onu Ayla mı satın aldı?', 'Bu fiyata onu üç kişi satın aldı.', 'Olumsuzluk işareti yoktur; soru, bağlama göre “kimse satın almaz” demektir.'],
  ['zor', 'Hangisi bağımsız bağlı cümledir?', 'Kış sert geçti ama bahçe erkenden yeşerdi.', 'Ece çok çalıştı ve sonunda hedefini tutturdu.', 'Yapraklar kurudu, bir kuş suya kondu.', 'Dışarı çıktığımızda hava aydınlıktı.', '“Ama” iki yargıyı birleştirir; “kış” ve “bahçe” ayrı öznelerdir, ortak öge yoktur.'],
  ['zor', '“Rüzgâr esiyordu ama göl sakindi.” cümlesindeki yüklemler tür bakımından sırasıyla nedir?', 'Fiil, isim', 'İsim, fiil', 'İsim, isim', 'Fiil, fiil', '“Esiyordu” çekimli fiildir. “Sakindi” isim soylu sözcük ve ek fiilden oluşur.'],
] as const satisfies readonly SoruSatiri[]

const FIILLER = [
  ['kolay', '“Usta pencereleri onardı.” cümlesindeki eylem, anlamına göre hangi türdendir?', 'İş (kılış)', 'Durum', 'Oluş', 'İsim-fiil', 'Onarma işi bir nesne üzerinde gerçekleşir: pencereleri onardı.'],
  ['kolay', '“Avludaki yavru kedi uyudu.” cümlesindeki eylemin anlam türü nedir?', 'Durum', 'İş (kılış)', 'Oluş', 'Birleşik fiil', '“Uyumak” öznenin durumunu bildirir ve nesne almaz.'],
  ['kolay', '“Gece boyunca çiy damlaları dondu.” yargısındaki eylemin anlam türü nedir?', 'Oluş', 'İş (kılış)', 'Durum', 'Sıfat-fiil', 'Donma, bir iş yapandan çok zaman içinde gerçekleşen bir değişmedir.'],
  ['kolay', '“Mektubu pazar günü göndereceğim.” cümlesinde hangi kip vardır?', 'Gelecek zaman', 'Geniş zaman', 'Şimdiki zaman', 'Öğrenilen geçmiş zaman', '“-ecek” eki eylemin konuşma anından sonra gerçekleşeceğini belirtir.'],
  ['kolay', '“Biraz da kıyıda yürüyelim.” cümlesindeki kip hangisidir?', 'İstek', 'Emir', 'Gereklilik', 'Geniş zaman', '“-e/-a” istek ekiyle birinci çoğul kişi, birlikte eylem yapma isteğini anlatır.'],
  ['kolay', '“Başvuru formunu yarına kadar doldurmalısın.” hangi kiple çekimlenmiştir?', 'Gereklilik', 'İstek', 'Emir', 'Dilek-şart', '“-malı/-meli” yapılması gereken eylemi bildirir.'],
  ['kolay', '“Kupayı yıkayıp dolaba yerleştirdi.” cümlesindeki “yıkayıp” hangi tür fiilimsidir?', 'Zarf-fiil', 'İsim-fiil', 'Sıfat-fiil', 'Çekimli fiil', '“-ıp” eki yıkama eylemini yerleştirmeye bağlar, ayrı bir çekimli yüklem yapmaz.'],
  ['kolay', '“Sönmüş lambaları kutuya ayırdık.” cümlesindeki “sönmüş” hangi görevde?', 'Sıfat-fiil', 'Çekimli fiil', 'Zarf-fiil', 'İsim-fiil', '“-müş”, burada adın önüne gelen bir sıfat-fiil yapar: sönmüş lambalar.'],
  ['orta', '“Yüzmeyi küçük yaşta öğrendi.” cümlesindeki “yüzmeyi” nasıl bir sözcüktür?', 'Belirtme eki almış isim-fiil', 'Olumsuz çekimli fiil', 'Sıfat-fiil', 'Zarf-fiil', '“Yüz-me-y-i”, eylemi adlandıran -me ve ardından belirtme eki taşır.'],
  ['orta', '“Müzeyi her ilkbahar gezeriz.” yükleminde kip ve kişi nedir?', 'Geniş zaman, birinci çoğul kişi', 'Şimdiki zaman, birinci çoğul kişi', 'Geniş zaman, ikinci çoğul kişi', 'Gelecek zaman, birinci çoğul kişi', '“Gez-er-iz” yapısında -er geniş zaman, -iz “biz” kişisidir.'],
  ['orta', '“Yarın sabah erkenden yola çıkıyoruz.” örneğinde kip ve zaman anlamı nasıl ayrılır?', 'Şimdiki zaman eki, gelecek zaman anlamı', 'Geniş zaman eki, geçmiş zaman anlamı', 'Gelecek zaman eki, şimdiki zaman anlamı', 'Şimdiki zaman eki, geçmiş zaman anlamı', '“-yor” şimdiki zaman ekidir; “yarın” sözü eylemi geleceğe taşır.'],
  ['orta', '“Dünkü hava açıktı.” yüklemindeki “-tı” hangi görevdedir?', 'İsim soylu sözcüğü yüklem yapan ek fiil', 'Çekimli fiilin şimdiki zaman eki', 'Bildirme ekiyle yapılan yeterlik', 'Birleşik fiil kuran yardımcı eylem', '“Açık idi” biçiminden gelen ek fiil isim soylu sözcüğü geçmiş zamanlı yüklem yapar.'],
  ['orta', '“Çocukken burada oynardık.” yüklemi hangi birleşik zamanı taşır?', 'Geniş zamanın hikâyesi', 'Geniş zamanın rivayeti', 'Şimdiki zamanın şartı', 'Öğrenilen geçmiş zamanın hikâyesi', '“Oyna-r-dı-k” biçiminde -r geniş zaman, -dı hikâye ekidir.'],
  ['orta', '“İsterse yarın listeyi tamamlar.” cümlesinde “isterse” nasıl çekimlenmiştir?', 'Geniş zamanın şartı', 'Dilek-şartın hikâyesi', 'Şimdiki zamanın şartı', 'Gelecek zamanın rivayeti', '“İste-r-se” yapısında geniş zaman ekini şart eki izler.'],
  ['orta', '“Annesi bebeği güldürdü.” fiili yapı bakımından nasıldır?', 'Türemiş fiil', 'Basit fiil', 'Kurallı birleşik fiil', 'Yardımcı fiille kurulmuş birleşik fiil', '“Gül-” fiili -dür ettirgenlik ekiyle türemiştir; ikinci bir sözcük yoktur.'],
  ['orta', '“İtirazını kurul başkanına iletebildi.” yükleminde hangi birleşik fiil türü var?', 'Yeterlik', 'Tezlik', 'Yaklaşma', 'Süreklilik', 'Fiil, “-ebil-” ile eylemi gerçekleştirebilme anlamı kazanır.'],
  ['zor', 'Hangi yüklem tezlik bildirir?', 'Tozlu rafı siliverdi.', 'Tozlu rafı silebildi.', 'Tozlu rafı süpüreyazdı.', 'Tozlu rafı sessizce sildi.', '“-iver-” eylemin çabucak ya da kolayca yapılmasını bildirir.'],
  ['zor', '“İşçiler, yarım kalan ölçümü tamamladı.” yüklemi nesnesine göre hangi çatıdadır?', 'Geçişli', 'Geçişsiz', 'Edilgen', 'Dönüşlü', '“Neyi tamamladı?” sorusunun cevabı “yarım kalan ölçümü”dür; yüklem nesne almıştır.'],
  ['zor', '“Kutular yeni depoya taşındı.” cümlesinde “taşındı” öznesine göre hangi çatıdadır?', 'Edilgen', 'Etken', 'Dönüşlü', 'İşteş', 'Taşıyan kişi belirtilmez; kutular taşıma eyleminden etkilenen sözde öznedir.'],
  ['zor', '“İki takım maç sonunda tokalaştı.” cümlesinde özneye göre çatı nedir?', 'İşteş', 'Edilgen', 'Dönüşlü', 'Ettirgen', 'Tokalaşma, tarafların karşılıklı olarak yaptığı eylemdir.'],
  ['zor', '“Kerem aynanın önünde tarandı.” cümlesi, Kerem’in işi bizzat yaptığı bağlamda hangi çatıyı örnekler?', 'Dönüşlü', 'Edilgen', 'İşteş', 'Oldurgan', 'Kerem eylemi kendi üzerinde yapar; konan bağlam edilgen okumayı dışlar.'],
  ['zor', '“Çocuğu erkenden uyuttuk.” örneğinde nesneye göre hangi değişiklik vardır?', 'Geçişsiz fiil geçişli yapılmıştır (oldurgan).', 'Geçişli fiil edilgen yapılmıştır.', 'Geçişli fiil geçişsiz yapılmıştır.', 'Karşılıklı yapılan eylem dönüşlü olmuştur.', '“Uyumak” nesne almaz; “uyutmak” sözcüğü -t ekiyle nesne alır: çocuğu uyutmak.'],
  ['zor', '“Duyduğuma göre haftaya görüşmeyecekmiş.” yükleminde birleşik kip nedir?', 'Gelecek zamanın rivayeti', 'Şimdiki zamanın hikâyesi', 'Geniş zamanın şartı', 'Dilek-şartın rivayeti', '“Görüş-me-yecek-miş”, olumsuzluk eki, gelecek zaman ve rivayet taşır.'],
  ['zor', '“Aşçı çırağa çorbayı tattırdı.” cümlesindeki çatı değişikliği nedir?', 'Ettirgen: geçişli eylem başkasına yaptırılmıştır.', 'Oldurgan: geçişsiz eylem ilk kez nesne almıştır.', 'Edilgen: işi yapan kişi belirtilmemiştir.', 'Dönüşlü: çırak eylemi kendine yapmıştır.', 'Tatmak zaten nesne alır. Aşçı tatma eylemini çırağa yaptırdığı için çatı ettirgendir.'],
  ['orta', 'Hangi yüklem, isim ile yardımcı fiilden oluşur?', 'Toplantıya davet etti.', 'Haberi duyunca donakaldı.', 'Çitleri boyadı.', 'Kapı hemen kapandı.', '“Davet” ismi “etmek” yardımcı fiiliyle birleşir; donakal- ise iki fiilden oluşur.'],
  ['zor', '“Hazırlanan çantayı değiştirmeden kullanmak istiyorum.” cümlesindeki fiilimsiler sırasıyla nedir?', 'Sıfat-fiil, zarf-fiil, isim-fiil', 'İsim-fiil, sıfat-fiil, zarf-fiil', 'Sıfat-fiil, isim-fiil, zarf-fiil', 'Zarf-fiil, sıfat-fiil, isim-fiil', '“Hazırlanan” adı niteler, “değiştirmeden” nasıl kullanacağını bildirir, “kullanmak” eylemin adıdır.'],
  ['zor', 'Hangi seçenekte “-ma” isim-fiil eki değildir?', 'Yeni bölümü burada açma!', 'Kutuyu açma sırası sende.', 'Kapıyı açmayı unutma! (“açmayı”)', 'Pencereyi açma isteği duydum.', 'Emir cümlesindeki “açma” olumsuz çekimli fiildir; diğer sözcüklerde -ma eylemi adlandırır.'],
] as const satisfies readonly SoruSatiri[]

const ISIM_SOYLU = [
  ['kolay', '“Sabrın sayesinde uzun sırayı bekledik.” cümlesindeki “sabır” nasıl bir addır?', 'Soyut ad', 'Özel ad', 'Topluluk adı', 'Somut ad', 'Sabır, beş duyu ile algılanan bir varlık değil, zihinsel bir kavramdır.'],
  ['kolay', '“Takım erkenden sahaya çıktı.” cümlesindeki “takım” sayı bakımından nasıl bir addır?', 'Topluluk adı', 'Çoğul ad', 'Özel ad', 'Soyut ad', 'Sözcük çok sayıda kişiden oluşan bir grubu -lar/-ler almadan bildirir.'],
  ['kolay', '“Duvardaki yuvarlak saati indirdik.” cümlesinde biçim bildiren niteleme sıfatı hangisidir?', 'Yuvarlak', 'Duvardaki', 'Saati', 'İndirdik', '“Nasıl saat?” sorusunu “yuvarlak” cevabı karşılar; saatin biçimini niteler.'],
  ['kolay', '“Birinci sıradaki dosyayı alın.” cümlesindeki “birinci” hangi sıfattır?', 'Sıra sayı sıfatı', 'Belgisiz sıfat', 'Asıl sayı sıfatı', 'Kesir sayı sıfatı', '“Birinci” sıralamadaki yeri bildirir; miktarı bildiren “bir”den farklıdır.'],
  ['kolay', '“Bunu masada buldum.” cümlesindeki “bunu” hangi sözcük türüdür?', 'İşaret zamiri', 'İşaret sıfatı', 'Belgisiz sıfat', 'Kişi zamiri', '“Bu” burada bir ismin önüne gelmez; onun yerine kullanılır ve belirtme eki alır.'],
  ['kolay', '“Defteri yarın getireceğim.” cümlesinde zarf hangisidir?', 'Yarın', 'Defteri', 'Getireceğim', 'Defter', '“Yarın” getirme eyleminin ne zaman yapılacağını bildirir.'],
  ['kolay', '“Neşe ile Duru toplantıya girdi.” cümlesindeki “ile” hangi görevde?', 'Bağlaç', 'Edat', 'Zarf', 'Ünlem', 'İki eş görevli kişiyi birbirine bağlar ve “ve” ile değiştirilebilir.'],
  ['kolay', '“Hey, kitabını burada unuttun!” cümlesindeki “hey” hangi türdendir?', 'Ünlem', 'Bağlaç', 'Edat', 'Zamir', '“Hey” sözü seslenmek ve dikkat çekmek için kullanılır.'],
  ['orta', '“Bazı öğrenciler prova için kaldı.” cümlesindeki “bazı” hangi türdendir?', 'Belgisiz sıfat', 'Belgisiz zamir', 'İşaret sıfatı', 'Zaman zarfı', '“Bazı”, öğrencilerin bir kısmını kesin sayı vermeden belirtir; ismin yerini tutmaz.'],
  ['orta', '“Bazıları prova için kaldı.” cümlesindeki “bazıları” hangi türdendir?', 'Belgisiz zamir', 'Belgisiz sıfat', 'Soru zamiri', 'Kişi zamiri', '“Bazıları” kişileri kim olduklarını kesinleştirmeden bildirir ve isim yerine geçer.'],
  ['orta', '“Dışarıdan gelen ses herkesi uyandırdı.” cümlesindeki “herkesi” hangi türdendir?', 'Belgisiz zamir', 'Belgisiz sıfat', 'İşaret zamiri', 'Soru zamiri', '“Herkes” tek tek adları belirtilmemiş kişilerin yerine geçer; -i belirtme ekidir.'],
  ['orta', '“Kütüphanenin çatısı onarılacak.” sözündeki isim tamlaması hangi türdendir?', 'Belirtili isim tamlaması', 'Belirtisiz isim tamlaması', 'Sıfat tamlaması', 'Zincirleme isim tamlaması', 'Tamlayan “kütüphane-nin” ilgi, tamlanan “çatı-sı” iyelik eki alır.'],
  ['orta', '“Otobüs durağı boştu.” sözündeki “otobüs durağı” hangi tamlamadır?', 'Belirtisiz isim tamlaması', 'Belirtili isim tamlaması', 'Sıfat tamlaması', 'Zincirleme isim tamlaması', 'Tamlayan “otobüs” ilgi eki almaz, tamlanan “durak” iyelik eki alır.'],
  ['orta', '“Okulun spor salonunun kapısı henüz açılmadı.” öznesi hangi yapıyı örnekler?', 'Zincirleme isim tamlaması', 'Yalnız sıfat tamlaması', 'Yalnız iki sözcüklü belirtisiz tamlama', 'Edat grubu', 'En az bir tamlama daha büyük bir isim tamlamasının içine girer: spor salonu, okulun spor salonu, kapısı.'],
  ['orta', '“Sonunda tüm soruları kolayca çözdü.” cümlesinde “kolayca” hangi zarf türüdür?', 'Durum zarfı', 'Zaman zarfı', 'Miktar zarfı', 'Yer-yön zarfı', '“Nasıl çözdü?” sorusunu “kolayca” cevaplar.'],
  ['orta', '“Kıyıya doğru yürüdük.” cümlesindeki “doğru” hangi görevde?', 'Edat', 'Sıfat', 'Zamir', 'Bağlaç', '“Kıyıya doğru” yön ilişkisi kuran bir edat grubudur.'],
  ['zor', '“Çantamı aldım, seninkini rafta bıraktım.” cümlesinde “seninki”yi kuran -ki hangi görevde?', 'İlgi zamiri', 'Bağlaç', 'Sıfat yapan ek', 'Zaman zarfı', '“Seninki”, “senin çantan” ad grubundaki tamlananın yerini tutar.'],
  ['zor', 'Hangi cümlede “yalnız” bir bağlaçtır?', 'Seni beklerim, yalnız geç kalma.', 'Durağa yalnız yürüdü.', 'Yalnız kediyi besledi.', 'Yalnız bir gezgindi.', 'İlk cümlede “yalnız”, “ama” anlamıyla iki yargıyı bağlar.'],
  ['zor', '“Camı bez ile sildim.” cümlesinde “ile” edat olarak hangi ilişkiyi kurar?', 'Araç', 'Karşılaştırma', 'Amaç', 'Sebep', 'Camı neyle sildiğimizi söyler: bezle; iki eş görevli ögeyi bağlamaz.'],
  ['zor', '“Bu oldukça dar sokaktan kamyon geçemez.” cümlesinde “oldukça” neyi derecelendirir?', 'Sıfatı', 'İsmi', 'Yüklemi', 'Zamiri', '“Oldukça”, “dar” sıfatının derecesini belirtir; kamyonun geçme eylemini nitelemez.'],
  ['zor', '“Kardeşim yukarı çıktı.” örneğinde “yukarı” hangi görevde kullanılmıştır?', 'Yer-yön zarfı', 'Yönelme eki almış ad', 'İşaret zamiri', 'Zaman zarfı', 'Yön adı yalın kullanılıp fiilin yönünü belirtir; “yukarıya” gibi hâl eki almamıştır.'],
  ['zor', '“Kaç kişi geldiğini öğrenemedik.” cümlesindeki “kaç” neden soru sıfatıdır?', '“Kişi” adını sayı bakımından sorar.', 'Kişinin yerini tek başına tutar.', '“Geldiğini” fiilini zaman bakımından belirtir.', 'Cümleye ünlem anlamı verir.', 'Bir adı niteleyen ya da belirten soru sözü sıfattır; cümlenin bütününün soru olması gerekmez.'],
  ['zor', '“Ya bahçeyi toplarız ya da pencereyi sileriz.” cümlesinde hangi işlev belirgindir?', 'Bağlaçla seçenek sunma', 'Edatla benzetme yapma', 'Zamirle kişi yerine geçme', 'Ünlemle korku bildirme', '“Ya… ya da…” iki olası eylemi bağlar ve seçenek sunar.'],
  ['orta', '“Her öğrenciye üçer kitap dağıtıldı.” cümlesindeki “üçer” hangi sıfattır?', 'Üleştirme sayı sıfatı', 'Asıl sayı sıfatı', 'Sıra sayı sıfatı', 'Kesir sayı sıfatı', '“Üçer” her kişiye eşit pay olarak üç kitap verildiğini gösterir.'],
  ['zor', '“Bu kadar yolu senin için geldim.” örneğinde “için” hangi görevde?', 'Edat', 'Bağlaç', 'Ünlem', 'Miktar zarfı', '“Senin için” eylemin kimin uğruna yapıldığını bildiren edat grubudur.'],
  ['zor', '“Kırmızıyı değil yeşili seçti.” cümlesindeki “yeşili” nasıl kullanılmıştır?', 'Adlaşmış sıfat', 'İşaret zamiri', 'Miktar zarfı', 'Bağlaç', 'Nitelenen ad söylenmez; renk sıfatı onun yerini tutup belirtme hâli eki alır.'],
] as const satisfies readonly SoruSatiri[]

const havuzKur = (satirlar: readonly SoruSatiri[]): BiyolojiSorusu[] =>
  satirlar.map(([zorluk, soru, dogru, a, b, c, aciklama]) => soruKur(zorluk, soru, dogru, [a, b, c], aciklama))

/** Kullanıcının PDF'leri kapsamı belirler; cümleler ve çeldiriciler Rabi için özgündür. */
export const DILBILGISI_HAVUZLARI: Record<DilbilgisiOyunId, readonly BiyolojiSorusu[]> = {
  'cumle-turleri': havuzKur(CUMLE_TURLERI),
  fiiller: havuzKur(FIILLER),
  'isim-soylu': havuzKur(ISIM_SOYLU),
}
