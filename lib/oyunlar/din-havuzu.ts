/**
 * 9. ve 10. sınıf Din Kültürü ve Ahlak Bilgisi için özgün kısa tanımlar.
 * Ünite kapsamı:
 * https://tymm.meb.gov.tr/ogretim-programlari/din-kulturu-ve-ahlak-bilgisi-dersi-ortaogretim/11
 * https://tymm.meb.gov.tr/ogretim-programlari/din-kulturu-ve-ahlak-bilgisi-dersi-ortaogretim/12
 * Tanımlar ders çalışmak için yeniden yazılmıştır; ders kitabı alıntısı değildir.
 */
import type { KavramEsi, KavramKonusu } from './kavram-havuzu'
import type { Zorluk } from './ritim'

function unite(konu: KavramKonusu, esler: [string, string, Zorluk][]): KavramEsi[] {
  return esler.map(([kavram, tanim, zorluk]) => ({ kavram, tanim, konu, zorluk }))
}

export const DIN9_HAVUZU: KavramEsi[] = [
  ...unite('din9-1', [
    ['Dua', 'İnsanın isteklerini ve duygularını Allah’a yönelerek dile getirmesi.', 'kolay'],
    ['Fıtrat', 'İnsanın doğuştan sahip olduğu yaratılış özellikleri.', 'kolay'],
    ['Hamt', 'Allah’ı övgüyle anma ve yüceltme.', 'orta'],
    ['Marifet', 'Tanıyıp bilme; bir şeyi bilinçli olarak kavrama.', 'zor'],
    ['Mükellef', 'Dinî yükümlülükleri yerine getirmekle sorumlu kişi.', 'orta'],
    ['Tövbe', 'Günahtan pişman olup onu terk ederek Allah’tan bağışlanma dilemek.', 'kolay'],
    ['Şükür', 'Sahip olunan nimetlere karşı minnettarlık göstermek.', 'kolay'],
    ['İstiğfar', 'Allah’tan günahların bağışlanmasını istemek.', 'orta'],
    ['Tefekkür', 'Yaratılış ve varlıklar üzerinde derinlemesine düşünmek.', 'orta'],
    ['İrade', 'Seçenekler arasında bilinçli biçimde tercih yapabilme gücü.', 'orta'],
  ]),
  ...unite('din9-2', [
    ['İman', 'İslam’da inanılması gereken esasları gönülden doğrulama.', 'kolay'],
    ['Tevhit', 'Allah’ın bir ve eşsiz olduğu inancı.', 'kolay'],
    ['Melek', 'İslam inancında Allah’ın emirlerini yerine getiren nurani varlık.', 'kolay'],
    ['Ahiret', 'Ölümden sonra başlayan sonsuz hayat.', 'kolay'],
    ['Kader', 'İslam inancında Allah’ın her şeyi bir ölçüyle bilip takdir etmesi.', 'orta'],
    ['Kaza', 'Allah’ın takdir ettiği olayın zamanı geldiğinde gerçekleşmesi.', 'orta'],
    ['Tevrat', 'İslam inancında Hz. Musa’ya verilen ilahi kitap.', 'orta'],
    ['Zebur', 'İslam inancında Hz. Davud’a verilen ilahi kitap.', 'orta'],
    ['İncil', 'İslam inancında Hz. İsa’ya verilen ilahi kitap.', 'orta'],
    ['Ba’s', 'Ölümden sonra yeniden diriltilme.', 'zor'],
  ]),
  ...unite('din9-3', [
    ['İbadet', 'Allah’a kulluk amacıyla yapılan söz, tutum ve davranışlar.', 'kolay'],
    ['İhlas', 'Bir davranışı yalnız Allah’ın rızasını gözeterek yapmak.', 'orta'],
    ['İhsan', 'Hz. Peygamber’in tarifinde Allah’ı görüyormuşçasına kulluk etmek.', 'zor'],
    ['Farz', 'İslam hukukunda yapılması kesin biçimde emredilen davranış.', 'kolay'],
    ['Nafile', 'Zorunlu olmadığı hâlde ibadet amacıyla yapılan davranış.', 'orta'],
    ['Namaz', 'Belirli vakit, hareket ve dualarla yerine getirilen ibadet.', 'kolay'],
    ['Oruç', 'İmsaktan iftara niyet ederek yeme ve içmeden uzak durulan ibadet.', 'kolay'],
    ['Zekât', 'Belirli şartları taşıyan maldan hak sahiplerine verilmesi gereken pay.', 'orta'],
    ['Hac', 'Belirli zamanda Kâbe ve ilgili kutsal yerlerde yapılan ibadet.', 'orta'],
    ['İtidal', 'Aşırılığa ve ihmale düşmeden ölçülü davranmak.', 'zor'],
  ]),
  ...unite('din9-4', [
    ['Adalet', 'Hakkı gözetmek ve herkesin hakkını teslim etmek.', 'kolay'],
    ['Ahlak', 'İnsanın davranışlarına yön veren değer ve ilkeler bütünü.', 'kolay'],
    ['Ahilik', 'Anadolu’da esnaf dayanışmasını ve meslek ahlakını geliştiren gelenek.', 'orta'],
    ['Şecaat', 'Tehlike karşısında ölçülü bir şekilde cesaret göstermek.', 'zor'],
    ['Hikmet', 'Bilgiyi yerinde kullanma, isabetli yargıya varma erdemi.', 'zor'],
    ['İffet', 'İstek ve arzuları ahlaki sınırlar içinde tutma erdemi.', 'orta'],
    ['Vicdan', 'Davranışlarını iyi veya kötü diye değerlendiren içsel duyarlılık.', 'orta'],
    ['Terbiye', 'İnsanın davranışlarını eğitim yoluyla geliştirme süreci.', 'orta'],
    ['Tevazu', 'Kendini başkalarından üstün görmeme, alçak gönüllülük.', 'kolay'],
    ['Sabır', 'Güçlük karşısında yılmadan dayanma ve doğru davranışı sürdürme.', 'kolay'],
  ]),
  ...unite('din9-5', [
    ['Peygamber', 'İslam inancında Allah’ın vahyini insanlara iletmek üzere seçtiği elçi.', 'kolay'],
    ['Hadis', 'Hz. Muhammed’in söz, davranış veya onayını aktaran rivayet.', 'kolay'],
    ['Sünnet', 'Hz. Muhammed’in dinî örneklik oluşturan yolu ve uygulamaları.', 'orta'],
    ['Tebliğ', 'Peygamberin ilahi mesajı insanlara eksiksiz ulaştırma görevi.', 'orta'],
    ['Tebyin', 'Peygamberin ilahi mesajın anlamını açıklama görevi.', 'orta'],
    ['Temsil', 'Peygamberin öğrettiklerini yaşayışıyla örnek gösterme görevi.', 'orta'],
    ['Teşri', 'Peygamberin Allah’ın verdiği yetkiyle dinî hüküm ortaya koyması.', 'zor'],
    ['Ehlibeyt', 'Hz. Muhammed’in ailesi ve yakın hane halkı.', 'orta'],
    ['Hatemülenbiya', 'Hz. Muhammed’in peygamberlerin sonuncusu olduğunu ifade eden unvan.', 'zor'],
    ['Üsve-i hasene', 'Kur’an’da Hz. Muhammed için kullanılan güzel örnek ifadesi.', 'zor'],
  ]),
]

export const DIN10_HAVUZU: KavramEsi[] = [
  ...unite('din10-1', [
    ['Akıl', 'İnsanın düşünme, anlama ve çıkarım yapma yeteneği.', 'kolay'],
    ['Varlık', 'Mevcut olan her şey için kullanılan genel kavram.', 'kolay'],
    ['Bilgi', 'Öğrenme ve araştırma yoluyla edinilen kavrayış.', 'kolay'],
    ['Gayb', 'Duyularla doğrudan gözlemlenemeyen varlık ve olaylar alanı.', 'orta'],
    ['Şehadet âlemi', 'Duyularla gözlemlenebilen varlık alanı.', 'orta'],
    ['Sadık haber', 'Doğruluğu güvenilir bir kaynağa dayanan bilgi aktarımı.', 'orta'],
    ['Mütevatir haber', 'Yalan üzerinde birleşmeleri düşünülemeyen çok sayıda kişinin aktardığı haber.', 'zor'],
    ['Selim akıl', 'Sağlıklı işleyip doğru değerlendirme yapabilen akıl.', 'zor'],
    ['Salim duyular', 'Bilgiyi algılarken sağlıklı çalışan duyu organları.', 'orta'],
    ['Vahiy', 'İslam inancında Allah’ın peygamberlerine bildirdiği ilahi mesaj.', 'orta'],
  ]),
  ...unite('din10-2', [
    ['Marifetullah', 'İslam düşüncesinde Allah’ı tanıma ve bilme.', 'zor'],
    ['Esmaülhüsna', 'Allah’ın güzel isimleri için kullanılan ifade.', 'orta'],
    ['Gaye', 'Bir işin ulaşmayı hedeflediği amaç.', 'kolay'],
    ['Nizam', 'Varlıklar arasındaki uyumlu düzen.', 'kolay'],
    ['Delil', 'Bir görüşü desteklemek için ortaya konan gerekçe veya kanıt.', 'kolay'],
    ['Teleolojik delil', 'Evrendeki düzen ve amaçtan hareketle Allah’ın varlığını temellendiren yaklaşım.', 'zor'],
    ['Kıdem', 'Allah’ın varlığının başlangıcı olmadığına ilişkin sıfat.', 'zor'],
    ['Beka', 'Allah’ın varlığının sonu olmadığına ilişkin sıfat.', 'orta'],
    ['İlim', 'Allah’ın her şeyi bildiğini ifade eden sıfat.', 'orta'],
    ['Kudret', 'Allah’ın her şeye gücünün yettiğini ifade eden sıfat.', 'orta'],
  ]),
  ...unite('din10-3', [
    ['Emanet', 'Korunması veya yerine getirilmesi için birine bırakılan şey ya da sorumluluk.', 'orta'],
    ['Emniyet', 'Tehlikelerden uzak olma, güvenlik içinde bulunma durumu.', 'kolay'],
    ['Hak', 'Kişinin sahip olduğu veya kendisine tanınmış olan yetki ve pay.', 'kolay'],
    ['Hukuk', 'Toplum ilişkilerini düzenleyen ve hakları koruyan kurallar bütünü.', 'orta'],
    ['Liyakat', 'Bir görevi yapabilmek için gereken bilgi, beceri ve yeterlilik.', 'orta'],
    ['Barış', 'Çatışma yerine uzlaşma ve huzur içinde yaşama durumu.', 'kolay'],
    ['Kul hakkı', 'Bir insanın diğer insanlar üzerinde bulunan, gözetilmesi gereken hakkı.', 'orta'],
    ['Eşitlik', 'Kişilere haksız ayrım yapmadan aynı ölçütleri uygulama ilkesi.', 'orta'],
    ['İstişare', 'Karar vermeden önce ilgili kişilerin görüşlerine başvurmak.', 'zor'],
    ['Dayanışma', 'Ortak ihtiyaç veya güçlükler karşısında birbirine destek olma.', 'kolay'],
  ]),
  ...unite('din10-4', [
    ['Çevre', 'Canlıların yaşamını sürdürdüğü doğal ve toplumsal ortam.', 'kolay'],
    ['Teknoloji', 'Bilgi ve becerinin sorunları çözmek üzere araç ve yöntemlere dönüştürülmesi.', 'kolay'],
    ['İsraf', 'Kaynakların ihtiyaçtan fazla veya gereksiz biçimde tüketilmesi.', 'kolay'],
    ['Mahremiyet', 'Kişinin özel hayatını ve kendisine ait bilgileri koruma hakkı.', 'orta'],
    ['Telif hakkı', 'Bir eseri meydana getiren kişinin eser üzerindeki hukuki hakkı.', 'orta'],
    ['Dijital ahlak', 'Dijital ortamlardaki davranışlarda etik ilkelere uyma anlayışı.', 'orta'],
    ['Sürdürülebilirlik', 'Bugünkü ihtiyaçları gelecek kuşakların imkânlarını tüketmeden karşılama.', 'zor'],
    ['Geri dönüşüm', 'Atık malzemenin yeniden üretimde kullanılabilir duruma getirilmesi.', 'kolay'],
    ['Doğal denge', 'Ekosistemde canlılar ve çevresel unsurlar arasındaki uyum.', 'orta'],
    ['Bilinçli tüketim', 'Bir ürünü alırken ihtiyaç, kaynak ve çevre etkisini gözetme.', 'orta'],
  ]),
  ...unite('din10-5', [
    ['İtikat', 'Dinin inançla ilgili esaslarını benimseme.', 'orta'],
    ['Fıkıh', 'İslam’ın ibadet ve günlük yaşama ilişkin hükümlerini inceleyen ilim.', 'orta'],
    ['Mezhep', 'Dinî metinleri yorumlamada gelişen ilmi düşünce ve yöntem ekolü.', 'kolay'],
    ['Tevil', 'Bir dinî ifadeyi bağlamını gözeterek muhtemel anlamlarından biriyle açıklama.', 'zor'],
    ['Ehl-i sünnet', 'İslam düşüncesinde sünnet ve cemaat geleneğine dayanan ana yorum çizgisi.', 'zor'],
    ['İçtihat', 'Yetkin bir âlimin kaynakları değerlendirerek dinî hüküm çıkarma çabası.', 'zor'],
    ['Hanefilik', 'Ebû Hanîfe’nin adıyla anılan fıkhi mezhep.', 'orta'],
    ['Şafiilik', 'İmam Şafiî’nin adıyla anılan fıkhi mezhep.', 'orta'],
    ['Maturidilik', 'Ebû Mansûr el-Mâtürîdî’nin adıyla anılan itikadi yorum ekolü.', 'zor'],
    ['Eşarilik', 'Ebü’l-Hasan el-Eş‘arî’nin adıyla anılan itikadi yorum ekolü.', 'zor'],
  ]),
]
