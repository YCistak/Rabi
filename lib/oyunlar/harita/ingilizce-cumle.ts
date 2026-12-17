import type { HaritaOyunu, HaritaTur } from './tip'

type Cumle = readonly [kimlik: string, turkce: string, ingilizce: string, aciklama: string]
type Zorluk = 1 | 2 | 3

// Özgün örnekler; her İngilizce parça bir kelimedir. Noktalama ilgili
// kelimeyle kalır. Aynı görünümlü iki kelime isteyen örneklerden kaçınıldı.
const temel: readonly Cumle[] = [
  ['kutuphane', 'Kütüphanemiz pazartesi günleri erken kapanır.', 'Our library closes early on Mondays.', 'Geniş zamanda tekil “our library” öznesinden sonra fiil -s alır. “On Mondays” haftalık tekrarı gösterir.'],
  ['siir', 'Melis kısa şiirler yazar.', 'Melis writes short poems.', 'İngilizce temel sıra özne → fiil → nesnedir. “Short” nitelediği “poems” isminden önce gelir.'],
  ['zil', 'Zili duydun mu?', 'Did you hear the bell?', 'Geçmiş sorusunda sıra “did + özne + yalın fiil”dir. “Did” geçmişi zaten gösterir.'],
  ['duvar', 'Duvarda iki poster var.', 'There are two posters on the wall.', 'Çoğul “two posters” için “there are” kullanılır. Yer öbeği en sonda “on the wall”.'],
  ['yagmur', 'Şu anda yağmur yağıyor.', 'It is raining now.', 'Hava olaylarında özne “it” kullanılır. Sürmekte olan eylem “is raining” olur.'],
  ['harita', 'Bizim bir haritaya ihtiyacımız var.', 'We need a map.', '“Need” fiilinin nesnesi “a map”tir. İlk kez söz edilen tekil sayılabilir bir isimden önce “a” gelir.'],
  ['otobus', 'Otobüs her sabah burada durur.', 'The bus stops here every morning.', '“Here” durduğu yeri, “every morning” alışkanlığın sıklığını söyler. Tekil “bus” ile “stops”.'],
  ['baba', 'Babam bu akşam yemek pişiriyor.', 'My father is cooking tonight.', 'Süren veya yakın zamanda planlanmış eylem için “is + cooking”.'],
  ['teslim', 'Ödevimi dün teslim ettim.', 'I submitted my homework yesterday.', '“Yesterday” bitmiş bir zamanı gösterir. “Submit” düzenli geçmişte “submitted” olur.'],
  ['sandalye', 'Bu sandalye seninki mi?', 'Is this chair yours?', '“Be” ile evet/hayır sorusunda “is” öne gelir. “Yours”, “your chair” yerine geçer.'],
  ['gitar', 'Gitar çalabilir misin?', 'Can you play guitar?', 'Yetenek sorusunda can + özne + yalın fiil kullanılır.'],
  ['notlar', 'Notlarımızı karşılaştıralım.', 'Let’s compare our notes.', 'Birlikte yapılacak iş için “Let’s”ten sonra “compare” yalın biçimde gelir.'],
  ['tanitim', 'Rehber bu sergiyi anlatıyor.', 'The guide is describing this exhibition.', '“Is describing” konuşma anında sürüyor. “This exhibition” anlatılan nesne.'],
  ['genc', 'Ben ablamdan daha gencim.', 'I am younger than my sister.', '“Younger than” karşılaştırma biçimidir. “My sister” burada karşılaştırılan diğer kişi.'],
  ['anahtar', 'Anahtarlarımı bulamıyorum.', 'I cannot find my keys.', '“Cannot” olumsuz yetenek/olasılık verir; ardından “find” yalın kalır.'],
  ['pencere', 'Lütfen şu pencereyi aç.', 'Please open that window.', 'Nazik emir cümlesinde öne gelen “please” ardından yalın fiil “open” kullanılır.'],
  ['takim', 'Bizim takım dünkü maçı kazandı.', 'Our team won yesterday’s match.', '“Won”, “win” fiilinin geçmiş biçimi. “Yesterday’s” maçın hangi güne ait olduğunu belirtir.'],
  ['sut', 'Sütün var mı?', 'Do you have any milk?', 'Geniş zaman sorusu “do + özne + have”; sayılamayan “milk” ile “any”.'],
  ['kitap', 'O kitabı nereden aldın?', 'Where did you buy that book?', 'Soru kelimesi “where” başta, ardından “did you buy” gelir.'],
  ['bos-kutu', 'Bu kutunun içinde hiçbir şey yok.', 'There is nothing inside this box.', '“There is” varlığı bildirir; “nothing” zaten olumsuz anlam taşır.'],
  ['kosu', 'Annem işe bisikletle gider.', 'My mother cycles to work.', '“Cycle to work” işe bisikletle gitmektir. Tekil “mother” nedeniyle “cycles”.'],
  ['cay', 'Çay ister misin?', 'Would you like some tea?', '“Would you like” nazik teklif sorusudur. Teklifte “some tea” doğal kullanımdır.'],
]

const orta: readonly Cumle[] = [
  ['okuma', 'Bu kitabı daha önce okudum.', 'I have read this book before.', 'Deneyimi belirli bir geçmiş tarih vermeden anlatmak için “have + read” kullanılır.'],
  ['forma', 'Bu formu bugün göndermek zorunda değiliz.', 'We do not have to send this form today.', '“Do not have to” zorunluluk olmadığını söyler; bir yasağı anlatmaz.'],
  ['boyama', 'Deniz şu posteri tek başına boyadı.', 'Deniz painted that poster by herself.', '“By herself” işi başka biri yardım etmeden yaptığını vurgular.'],
  ['izin', 'Burada beklememin sakıncası var mı?', 'Do you mind if I wait here?', 'Kendi yapacağın iş için “Do you mind if I …?” kullanılır.'],
  ['dinleti', 'Yüksek sesle okumaktan hoşlanırım.', 'I enjoy reading aloud.', '“Enjoy”dan sonra fiilin -ing biçimi gerekir: “enjoy reading”.'],
  ['yeni-tarih', 'Toplantı cumaya ertelendi.', 'The meeting was postponed until Friday.', 'Geçmiş edilgende sıra “was + postponed”. “Until Friday” yeni sınırı gösterir.'],
  ['kahve', 'Çayı kahveye tercih ederim.', 'I prefer tea to coffee.', 'İki şeyi kıyaslayan tercih kalıbı “prefer A to B”.'],
  ['gorus', 'Bu kayıt hakkında ne düşünüyorsun?', 'What do you think about this recording?', 'Açık uçlu soruda “what + do + özne + think”; konusu “about this recording”.'],
  ['acilis', 'Atölye yarın saat dokuzda başlıyor.', 'The workshop starts at nine tomorrow.', 'Sabit çizelge için gelecek anlamına rağmen geniş zaman kullanılabilir. Saatten önce “at” gelir.'],
  ['bildirim', 'Arkadaşımın mesajını henüz okumadım.', 'I have not read my friend’s message yet.', '“Henüz” anlamındaki “yet” bu olumsuz present perfect cümlesinin sonunda durur.'],
  ['fener', 'Elektrik kesildiğinde yemek pişiriyorduk.', 'We were cooking when the power failed.', '“Were cooking” arka planda sürüyor; “failed” araya giren geçmiş olay.'],
  ['hikaye', 'Bu, Ece’nin geçen hafta anlattığı hikâye.', 'This is the story Ece told last week.', '“Ece told last week” hangi hikâyeden söz edildiğini açıklar. Nesne görevindeki “that” burada atlanabilir.'],
  ['artik', 'Eskiden bu dersi çok severdim.', 'I used to love this class.', '“Used to + love” geçmişteki, şimdi sürmeyen alışkanlık veya durumu verir.'],
  ['sular', 'Son iki yıldır bu köyde yaşıyorlar.', 'They have lived in this village for two years.', 'Geçmişte başlayıp süren durum “have lived”. Belirli süre “for two years”.'],
  ['perde', 'Şu perdeyi kapatabilir misin?', 'Could you close that curtain?', 'Nazik rica için “Could you” ardından yalın “close”.'],
  ['kapali-yer', 'Yağmur yağarsa içeride çalışacağız.', 'We will work indoors if it rains.', 'Gerçekçi gelecek koşulunda sonuç “will work”, koşul yan cümlesi ise geniş zaman “it rains”.'],
  ['oda', 'Bu oda toplantı için yeterince geniş.', 'This room is large enough for our meeting.', '“Enough” nitelediği sıfattan sonra gelir: “large enough”.'],
  ['mesaj', 'Yeni dosyayı gönderebilir misin?', 'Would you send that new file?', 'Rica kalıbı “Would you”; nesnede işaret sözcüğü “that”, sıfat “new” ve isim “file” sırayla gelir.'],
  ['defter', 'Bu defteri en çok kim kullanıyor?', 'Who uses this notebook most?', '“Who” eylemi yapanı sorduğunda ayrı “do/does” gelmez: “Who uses …?”'],
  ['yatirim', 'İki yeni ekran gelecek ay takılacak.', 'Two new screens will be installed next month.', 'Gelecek edilgende “will be + installed”; eylemin etkilediği “two new screens” özne.'],
  ['maske', 'İçeri girmeden önce maskeni takmayı unutma.', 'Remember to put on your mask before entering.', 'Henüz yapılmamış iş için “remember to”; “put on” bir şeyi giyip takmaktır.'],
  ['laf', 'Sana teşekkür etmek için buraya geldim.', 'I came here to thank you.', '“To thank you” gelme amacını bildirir. “Here” konumu fiilden sonra belirtir.'],
]

const ileri: readonly Cumle[] = [
  ['ses-duzeni', 'Mikrofonu geçen hafta tamir ettirdik.', 'We had our microphone repaired last week.', 'İşi kendimiz yapmadık: “have + nesne + fiilin üçüncü hâli” yaptırma kalıbıdır.'],
  ['duyuru', 'Görevli şu kapının ne zaman açılacağını bize söyledi.', 'The attendant told us when that door would open.', 'Dolaylı soruda “when + özne + fiil”, yani “when that door would open”. “Would” geçmişten sonraki zamanı gösterir.'],
  ['gec-kalma', 'Seni daha önce aramalıydım.', 'I should have called you earlier.', 'Geçmişte yapılmamış eylem için “should have + called”.'],
  ['yarisa-katilmamak', 'Keşke yarışa başvursaydım.', 'I wish I’d entered that race.', '“I’d entered” = “I had entered”. “Wish + past perfect” geçmişteki pişmanlığı verir.'],
  ['yasak', 'Öğretmen onları dışarıda alıştırma yapmaya zorladı.', 'The teacher made them practise outside.', 'Etken “make + kişi + fiil” kalıbında “practise” yalındır.'],
  ['bitmis', 'Biz vardığımızda film çoktan başlamıştı.', 'The film had already started when we arrived.', 'İki geçmiş olaydan önceki “had started”; “arrived” daha sonra. “Already” yardımcı fiille ana fiil arasında durur.'],
  ['kapi-kilit', 'Sergi bitene kadar kapı kilitli kalmalı.', 'The door must stay locked until closing time.', '“Must”tan sonra “stay” yalın olur. “Until” durumun süreceği zaman sınırını verir.'],
  ['canta', 'Çantamın nerede olduğunu hatırlamıyorum.', 'I cannot remember where my bag is.', 'Dolaylı soruda “where my bag is”, doğrudan sorudaki “Where is my bag?” sırasını almaz.'],
  ['sebep', 'Şu yol buzlu olduğu için şoför yavaşladı.', 'The driver slowed down because that road was icy.', '“Because” tam bir neden cümlesi alır. “Slow down” yavaşlamak demektir.'],
  ['neyse-ki', 'O zor soruyu açıklamana çok sevindim.', 'I’m glad you explained that difficult question.', '“I’m glad” ardından özne + fiil içeren “you explained …” cümlesi gelebilir.'],
  ['anons', 'Anonsu duymuş olamazlar.', 'They cannot have heard that announcement.', 'Geçmişe yönelik olumsuz çıkarım “can’t/cannot have + heard”.'],
  ['rapor', 'Yarın akşama kadar raporu bitirmiş olacağız.', 'We will have finished our report by tomorrow evening.', '“By + gelecek sınır” öncesinde tamamlanmışlığı “will have finished” gösterir.'],
  ['is-bolumu', 'Ekibi taslağı gözden geçirmeye ikna ettim.', 'I got our team to review that draft.', '“Get + kişi/grup + to + fiil” bir işi yapmalarını sağlama veya ikna etme kalıbıdır.'],
  ['yeni-fikir', 'Buna senin yerinde olsam hemen karar vermezdim.', 'I wouldn’t decide immediately in your position.', 'Varsayımsal tavsiyenin sonucu “wouldn’t + decide”. “In your position” senin yerinde olma varsayımıdır.'],
  ['eser', 'Bu, yazarı ödül kazanan roman.', 'This is the novel whose author won an award.', '“Whose + author” romanın yazarını belirtir; “who” tek başına iyelik kurmaz.'],
  ['basarili', 'Daha çok alıştırma yaparsan konuşman daha akıcı olur.', 'Your speech will become smoother if you practise more.', 'Gerçekçi gelecek koşulunda sonuç “will become”, if’li bölüm ise geniş zaman “you practise”.'],
  ['kopya', 'Bu belgenin yazdırılması gerekiyor.', 'This document needs to be printed.', '“Needs to be + printed” edilgen gerekliliktir; belge işi yapan değil, etkilenen.'],
  ['ozur', 'Onu beklettiğim için özür diledim.', 'I apologised for keeping her waiting.', '“Apologise for” ardından -ing gelir. “Keep someone waiting” birini bekletmektir.'],
  ['ilk-adim', 'Nereden başlayacağımı bilmiyordum.', 'I did not know where to start.', '“Did not”tan sonra “know” yalın; “where to start” nereden başlanacağını verir.'],
  ['bilgi', 'Bana bu serginin ücretsiz olup olmadığını söyleyebilir misiniz?', 'Could you tell me whether this exhibition is free?', 'Evet/hayır sorusunu dolaylı sorarken “whether + özne + fiil” kullanılır.'],
  ['fotograf', 'Fotoğraflar gelmeden afişi yayımlamayacağız.', 'We won’t publish our poster until those photos arrive.', '“Until” geleceğe bakan zaman yan cümlesi başlatır; “photos arrive” geniş zamanda kalır.'],
  ['tren', 'Daha hızlı koşsaydık o trene yetişirdim.', 'If we had run faster, I would have caught that train.', 'Geçmiş koşulu “had run”, artık değiştirilemeyen sonucu “would have caught” ile kurulur.'],
]

function gorev([kimlik, baglam, ingilizce, aciklama]: Cumle, zorluk: Zorluk): HaritaTur {
  const kelimeler = ingilizce.split(' ')
  const parcalar = kelimeler.map((ad, i) => ({ id: `k${i + 1}`, ad }))
  return {
    kimlik: `ing-cumle-${kimlik}`, tur: 'sirala', soru: 'İngilizce cümleyi kur.',
    baglam, zorluk, parcalar, dogru: parcalar.map((k) => k.id), aciklama,
  }
}

export const ingilizceCumleOyunu: HaritaOyunu = {
  id: 'harita-ingilizce-cumle-kurma', ad: 'Cümle Kurma', ders: 'ingilizce', sunum: 'cumle',
  aciklama: 'Türkçe ipucunu oku. İngilizce kelimelere doğru sırayla dokunarak cümleyi kur.',
  konular: [
    'ing11-ogrenme-bicimleri', 'ing11-geleneksel-dijital', 'ing11-gelecek-yasam',
    'ing12-muzik-fikir', 'ing12-muzik-tercih', 'ing12-rica', 'ing12-haber-anlatim',
    'ing12-teknoloji-yaptirma', 'ing12-pismanlik-dilek',
  ],
  turlar: [
    ...temel.map((cumle) => gorev(cumle, 1)),
    ...orta.map((cumle) => gorev(cumle, 2)),
    ...ileri.map((cumle) => gorev(cumle, 3)),
  ],
}
