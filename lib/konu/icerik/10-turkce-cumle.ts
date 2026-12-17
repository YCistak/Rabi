import { kart, konu, sikli, soru } from '../tip'

const kontrol = (kart: number, soru: string, a: string, b: string, dogru: 0 | 1, gerekce: string) =>
  ({ kart, soru, siklar: [a, b] as [string, string], dogru, aciklama: { dogru: gerekce, yanlis: gerekce } })

/** Kullanıcının konu PDF'lerindeki sıralamaya göre, özgün örneklerle. */
export const turkce10CumleKonulari = [
  konu('trk10-cumle-ogeleri', 'Cümlenin Ögeleri', [
    kart('Yüklem bir bütündür', 'Yüklem cümlenin yargısını bildirir.\n“Efe öneriyi **gözden geçirdi**.” Yüklem deyimin tamamıdır.'),
    kart('Gerçek, gizli ve sözde özne', '“Ece notları ayırdı.” → Ece.\n“Notlarımı ayırdım.” → Gizli özne ben.\n“Notlar ayrıldı.” → Notlar sözde öznedir.'),
    kart('İki tür nesne', '“Ece **defteri** açtı.” → Belirtili nesne.\n“Ece **defter** açtı.” → Belirtisiz nesne.'),
    kart('Yer tamlayıcısı', '“Defteri **masaya** bıraktı.” → Nereye?\n“Defter **rafta** duruyor.” → Nerede?\nKime ve nereden soruları da yardımcı olabilir.'),
    kart('Zarf tümleci', 'Yüklemi zaman, durum, miktar ya da neden yönünden tamamlar.\n“Deniz **sabah** çıktı.” → Ne zaman?'),
    kart('Araç bildiren edat grubu', '“Elif yolu **fenerle** aydınlattı.” → Araç bildirir.\nBazı kaynaklar edat tümleci, bazıları zarf tümleci der.'),
    kart('Cümle dışı unsur', '“**Arkadaşlar**, perde kapanıyor.” → Hitap.\nAra söz bir ögeyi açıklayabilir veya bağımsız bir yorum ekleyebilir.'),
    kart('Ögelerin sırası ve vurgu', '“Selin sunumu **bugün** yapacak.” → Zaman ögesi yüklemin hemen önünde.\nSoru eki hangi ögeye gelirse o ögeyi vurgular.'),
  ], [
    soru('“Yolcular bekledi.” cümlesinde “yolcular” öznedir.', true, 'Bekleyenleri bildirir.'),
    soru('“Duvar boyandı.” cümlesinde “duvar” işi yapan gerçek öznedir.', false, 'Duvar işi yapmaz; sözde öznedir.'),
    soru('“Küçük bir sepet aldı.” cümlesinin nesnesi bir söz grubudur.', true, 'Nesne “küçük bir sepet”tir.'),
    soru('“Arkadaşlar, başlayalım.” cümlesinde “arkadaşlar” nesnedir.', false, 'Seslenme cümle dışı unsurdur.'),
    sikli('“Paketi komşuya bırak.” cümlesinde “komşuya” hangi ögedir?', ['Yer tamlayıcısı', 'Belirtili nesne'], 0, 'Paketin kime bırakılacağını gösterir.'),
    sikli('“Akşam teyzemi aradım.” cümlesinde “akşam” hangi ögedir?', ['Özne', 'Zarf tümleci'], 1, 'Aramanın zamanını bildirir.'),
    sikli('“Gelen habere kulak verdi.” cümlesinde yüklem hangisidir?', ['Kulak verdi', 'Verdi'], 0, 'Deyim bölünmez.'),
    sikli('“Sınıfa resim astık.” cümlesinde “resim” nedir?', ['Belirtili nesne', 'Belirtisiz nesne'], 1, 'Yalın hâldedir; “Ne astık?” sorusunu karşılar.'),
    sikli('“Bahçede uzun süre bekledik.” cümlesinde gizli özne nedir?', ['Siz', 'Biz'], 1, 'Bekledik sözcüğünün kişi eki bize işaret eder.'),
  ], [kontrol(4, '“Notları dosyaya yerleştirdi.” Yer tamlayıcısı hangisi?', 'Notları', 'Dosyaya', 1, 'Dosyaya, yerleştirmenin yönünü gösterir.')]),
  konu('trk10-cumle-turleri', 'Cümle Türleri', [
    kart('Dört ayrı ölçüt', 'Cümleyi anlam, yüklemin türü, yüklemin yeri ve yapı bakımından ayrı ayrı sınıflandır.\nBirinin cevabı diğerini belirlemez.'),
    kart('Olumlu ve olumsuz', '“Kapı açık.” → Olumlu.\n“Kapı açık değil.” → Olumsuz.\nCümlenin anlamını yalnız eke bakarak belirleme.'),
    kart('Biçim ve anlam ayrılabilir', '“Bu teklifi geri çevirir miyim hiç?” biçimce sorudur.\nBu bağlamda geri çevirmeyeceğini anlatır; cevap aranmaz.'),
    kart('Gerçek soru ve ünlem', '“Saat kaçta döneceksin?” bilgi bekler.\n“Ne güzel bir tesadüf!” şaşkınlık veya sevinç bildirir.'),
    kart('Yüklemin türü', '“Mert bugün geldi.” → Çekimli fiil.\n“Mert bugün yorgundu.” → İsim soylu yüklem.'),
    kart('Kurallı, devrik, eksiltili', '“Kitabı aldım.” → Kurallı.\n“Aldım kitabı.” → Devrik.\n“Bir bardak su, bir de…” → Eksiltili.'),
    kart('Tek yüklem ve yan yargı', '“Defteri açtı.” → Tek yüklemli.\n“Hazırladığı defteri açtı.” → Fiilimsi var; geleneksel adı girişik birleşik.'),
    kart('Sıralı, bağlı, şartlı', '“Çan çaldı, kapılar açıldı.” → Sıralı.\n“Çan çaldı ve kapılar açıldı.” → Bağlı.\n“Vaktin varsa uğra.” → Şartlı birleşik.'),
    kart('Ki’li ve iç içe birleşik', '“Biliyorum ki erken döneceksin.” → Ki’li birleşik.\n“Ece, ‘Birazdan dönerim,’ dedi.” → İç içe birleşik.'),
  ], [
    soru('“Kapının ardında kimse yoktu.” olumsuz anlamlıdır.', true, 'Yoktu, varlığın olmadığını söyler.'),
    soru('“Sınıfın ışıkları sönüktü.” cümlesinin yüklemi çekimli fiildir.', false, 'Sönük, isim soyludur.'),
    soru('“Sakinleşti biraz deniz.” devrik bir cümledir.', true, 'Yüklem baştadır.'),
    soru('Yüklemi sonda olan her cümle fiil cümlesidir.', false, '“Hava serin.” kurallı bir isim cümlesidir.'),
    sikli('“Nereye koydun anahtarı?” yüklemin yerine göre nedir?', ['Devrik', 'Kurallı'], 0, 'Koydun, sonda değildir.'),
    sikli('“Deniz çekildi, kıyı genişledi.” yapısı bakımından nedir?', ['Bağlı', 'Sıralı'], 1, 'İki yargı bağlaçla değil virgülle yan yana gelir.'),
    sikli('“Yanımda olursan başarırım.” hangi yapıdadır?', ['Şartlı birleşik', 'Tek yüklemli'], 0, 'Olursan, başarı için koşul bildirir.'),
    sikli('“Ayşe, ‘Burada kalın,’ dedi.” hangi birleşik cümle türüdür?', ['İç içe', 'Ki’li'], 0, 'Ayşe’nin sözü başka bir yargının içinde aktarılır.'),
    sikli('“Ne güzel bir manzara!” cümlesinin temel işlevi nedir?', ['Soru sormak', 'Ünlem ve beğeni bildirmek'], 1, 'Bir yanıt beklenmez.'),
    sikli('“Toplantı erken bitti ama kimse ayrılmadı.” hangi yapıdadır?', ['Sıralı', 'Bağlı'], 1, 'Yargılar ama bağlacıyla bağlanmıştır.'),
  ], [kontrol(5, '“Masadaki bardak boştu.” yüklemin türüne göre nedir?', 'İsim cümlesi', 'Fiil cümlesi', 0, 'Boş, ek fiille yüklem olan isim soylu bir sözcüktür.')]),
  konu('trk10-anlatim-bozukluklari', 'Anlatım Bozuklukları', [
    kart('Önce anlam, sonra yapı', 'Önce cümlenin açık ve tutarlı olup olmadığına bak.\nSonra ekleri, tamlamaları ve ortak ögeleri denetle.'),
    kart('Gereksiz veya yanlış sözcük', '“Toplantıyı yeniden tekrar açtı.” → İki sözden biri fazladır.\nYakın anlamlı sözcüklerin her bağlamda yer değiştirmeyeceğini unutma.'),
    kart('Mantık ve çelişki', '“Kesinlikle belki döner.” → Kesinlik ile olasılık çelişir.\nSıralama yaparken dereceleri aynı yönde ilerlet.'),
    kart('Sözcüğün yeri ve belirsizlik', '“Yeni durağa varmıştık.” → Yeni olan duraktır.\nVarışın yakın zamanını anlatmak için “Durağa yeni varmıştık.” de.'),
    kart('Deyimin anlamı', 'Deyim, anlatılan durumla örtüşmelidir.\n“İşe çomak sokmak”, işi kolaylaştırmak değil, zorlaştırmak demektir.'),
    kart('Sözcüğün yapısı, ek ve tamlama', 'Ortak öge iki yapıya da uymalıdır.\n“Ekonomik ve toplum sorunları” yerine “ekonomik sorunlar ve toplum sorunları” denir.'),
    kart('Fiilimsi, çatı ve ek fiil', '“Kurul raporu inceleyip karar verdi.” → Ortak özneye uygun etken fiilimsi.\n“Biri yorgundu, öteki değildi.” → Olumsuz ek fiil.'),
    kart('Ortak ögeleri ayrı ayrı dene', '“Deniz’e güveniyorum, Deniz’i seviyorum.”\nİlk yargı yönelme ekli öge, ikincisi belirtme ekli nesne ister.'),
  ], [
    soru('“Ayrıca bir de haritayı ekledi.” cümlesinde iki ifade aynı işlevi görür.', true, 'Ayrıca ya da bir de tek başına yeter.'),
    soru('Aynı yargıyı hem kesin hem olası sunmak her zaman anlatımı açık kılar.', false, 'İki kesinlik derecesi arasında çelişki doğabilir.'),
    soru('Ortak kullanılan bir öge, bağlandığı iki yükleme de uymalıdır.', true, 'İki farklı hâl eki gerekiyorsa öge uygun ekle ayrı yazılır.'),
    soru('Deyimin anlamı cümlenin bağlamından bağımsız seçilebilir.', false, 'Kalıplaşmış anlam anlatılan duruma uymalıdır.'),
    sikli('“Saat tam yaklaşık üçte başlayacak.” cümlesinde temel sorun nedir?', ['Çelişen ifadeler', 'Özne eksikliği'], 0, 'Tam kesinlik, yaklaşık belirsizlik bildirir.'),
    sikli('Yardım istenen kişiyi açıkça belirt: “Mira’yı aradı ve … yardım istedi.”', ['Mira’yı', 'Mira’dan'], 1, 'Yardım istemek bu bağlamda ayrılma hâli gerektirir.'),
    sikli('Sınıftan dönen tek kişiyi hangi cümle açıkça vurgular?', ['Sınıftan yalnız o döndü.', 'O yalnız sınıftan döndü.'], 0, 'Yalnız sözü özneden önce geldiğinde kişiyi sınırlar.'),
    sikli('“Sessiz ve gürültüsüz bir oda” ifadesi nasıl kısalır?', ['Oda sözcüğünü kaldırarak', 'İki eş görevli nitelemeden birini silerek'], 1, 'Bu bağlamda iki niteleme aynı bilgiyi yineler.'),
    sikli('“Dosyaları düzenlenip gönderdi.” nasıl düzeltilir?', ['Dosyaları düzenlenip göndermiş.', 'Dosyaları düzenleyip gönderdi.'], 1, 'Aynı öznenin iki eylemi etken biçimde bağlanır.'),
  ], [kontrol(3, '“Kesinlikle belki döner.” cümlesinin sorunu ne?', 'Çelişen ifadeler', 'Yer tamlayıcısı eksikliği', 0, 'Kesinlikle ve belki aynı yargıda çatışıyor.')]),
]
