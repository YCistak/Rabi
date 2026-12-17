import type { HaritaOyunu, HaritaParca, HaritaTur } from './tip'

const parca = (ad: string, i: number): HaritaParca => ({ id: `p${i + 1}`, ad })

function sirala(soru: string, baglam: string, metinler: readonly string[], sira: readonly number[], aciklama: string): HaritaTur {
  return { tur: 'sirala', soru, baglam, parcalar: metinler.map(parca), dogru: sira.map((i) => `p${i}`), aciklama }
}

const muzikDiyaloglari: readonly HaritaTur[] = [
  sirala('Canlı müzik sohbetini sıraya koy.', 'Karşılıklı konuşma, bir görüş sorusuyla başlıyor.',
    ['Ece: I prefer live music. The audience makes each performance feel different.',
      'Can: That makes sense. For me, though, it’s easier to hear the lyrics on a recording.',
      'Ece: So the lyrics matter more to you than the atmosphere.',
      'Can: What do you think about live music?'], [4, 1, 2, 3],
    'Önce görüş sorulur. Ece tercihini söyler; Can “though” ile farklı düşüncesini ekler. Son replik bu farkı özetler.'),
  sirala('Okul konseriyle ilgili sohbeti sıraya koy.', 'Program açılışında hangi müzik türü çalmalı?',
    ['Mert: Then let’s open with jazz and save the folk song for the final.',
      'Mert: Which kind of music should we play first at the concert?',
      'Duru: I’d rather start with jazz than play folk music first.',
      'Mert: Why start with jazz?',
      'Duru: Because the jazz group only has time for one song at the start.'], [2, 3, 4, 5, 1],
    '“Which” türü sordurur, “I’d rather … than …” tercihi bildirir, “Why” gerekçeyi ister. “Then let’s …” bu gerekçeye dayanan karardır.'),
  sirala('Anket sonucuyla ilgili sohbeti sıraya koy.', 'Konuşanlardan biri veriyi açıklıyor; diğeri kendi fikrini ayırıyor.',
    ['Eylül: According to the survey, sixteen out of twenty students chose pop.',
      'Okan: What did the class survey show about music preferences?',
      'Eylül: So you’d vote for rock even though pop was the most popular.',
      'Okan: That’s a clear majority. In my opinion, though, rock would work better for our show.'], [2, 1, 4, 3],
    '“According to the survey” kaynağı, “in my opinion” kişisel görüşü belirtir. Son replik görüşün anket sonucundan farklı olduğunu söyler.'),
  sirala('Şarkı incelemesindeki replikleri yerleştir.', 'Bir kişi melodiyi beğeniyor ama sözleri eleştiriyor.',
    ['Bora: You have a point, but I found the chorus too repetitive.',
      'Ada: What did you think of the new song we heard?',
      'Ada: Fair enough. I agree that the same line comes up too often.',
      'Bora: I thought the melody was catchy. Did you feel the same?',
      'Ada: Yes, the melody stayed in my head all day.'], [2, 4, 5, 1, 3],
    'İlk soru şarkıyla ilgili; ikinci soru özellikle melodiyle ilgili. Melodiye katıldıktan sonra Bora “but” ile çekincesini ekler, Ada da buna yanıt verir.'),
  sirala('Prova sohbetini sıraya koy.', 'Salondaki ses, iki farklı tercihe yol açıyor.',
    ['Leyla: In that case, we can put the acoustic set first, while the room is quiet.',
      'Leyla: Would you rather hear the band with amplifiers or without them?',
      'Emre: The bass was so loud yesterday that I couldn’t hear the singer.',
      'Emre: I’d rather hear them without amplifiers.',
      'Leyla: What made you choose the acoustic version?'], [2, 4, 5, 3, 1],
    '“Would you rather” iki seçenek arasında tercih sorar. Emre tercihi verdikten sonra nedenini açıklar; “In that case” son öneriyi o nedene bağlar.'),
  sirala('Çalışma listesi sohbetini sıraya koy.', 'İki kişi aynı hedef için farklı gerekçeler sunuyor.',
    ['Deniz: I’m not sure I agree. Lyrics distract me when I’m reading.',
      'Aslı: Then shall we use songs without lyrics for the reading session?',
      'Aslı: What sort of music helps you study?',
      'Deniz: Yes, that would solve the problem.',
      'Aslı: I think quiet songs with lyrics work well for me. Do you agree?',
      'Deniz: I usually choose something slow and quiet.'], [3, 6, 5, 1, 2, 4],
    'Açık soru genel tercihi ortaya çıkarır; “Do you agree?” belirli bir görüşe yanıt ister. İtirazdan sonra öneri gelir; son “Yes” onu kabul eder.'),
]

function esle(soru: string, baglam: string, satirlar: readonly (readonly [string, string])[], aciklama: string): HaritaTur {
  const adlar = Array.from(new Set(satirlar.map(([, hedef]) => hedef))).sort((a, b) => a.localeCompare(b, 'tr'))
  return {
    tur: 'esle', soru, baglam, parcalar: satirlar.map(([ad], i) => parca(ad, i)),
    hedefler: adlar.map((ad, i) => ({ id: `h${i + 1}`, ad })),
    dogru: Object.fromEntries(satirlar.map(([, hedef], i) => [`p${i + 1}`, `h${adlar.indexOf(hedef) + 1}`])),
    aciklama,
  }
}

const ricaTurlari: readonly HaritaTur[] = [
  esle('Her repliği konuşmadaki görevine yerleştir.', 'Favors · Sınıf arkadaşları sınıfta kalmış bir çantayı konuşuyor.', [
    ['Could you bring my bag to the library?', 'Rica'],
    ['Sure. I’m heading there now.', 'Kabul'],
    ['Thank you. That saves me a trip!', 'Teşekkür'],
    ['You’re welcome. See you there.', 'Teşekküre karşılık'],
  ], '“Could you …?” rica, “Sure” kabul, “Thank you” teşekkür, “You’re welcome” teşekküre yanıttır.'),
  esle('“Do you mind …?” ve “Would you mind …?” yanıtlarını ayır.', 'Hedefler cümlenin işlevini gösteriyor; yalnız yes/no sözcüğüne bakma.', [
    ['Not at all. Go ahead.', 'Sakınca yok'],
    ['I’m afraid I do. It’s quite cold in here.', 'Sakınca var'],
    ['No, I don’t mind at all.', 'Sakınca yok'],
    ['Yes, I do mind. I need to concentrate.', 'Sakınca var'],
  ], 'Mind “sakıncası olmak” demektir. “I do mind” ret, “I don’t mind” ve “Not at all” ise izin anlamına gelir.'),
  esle('Her ricayı uygun konuşma ortamına koy.', 'İki arkadaş hızlıca konuşuyor; öğrenci ise diğer ortamda kütüphane görevlisine resmî bir e-posta yazıyor.', [
    ['Hey, can I grab your extra pen for a second?', 'Arkadaşa kısa mesaj'],
    ['I would be grateful if you could confirm my reservation.', 'Görevliye resmî e-posta'],
    ['Can you send me your notes? Thanks!', 'Arkadaşa kısa mesaj'],
    ['Would it be possible to extend the loan by one day?', 'Görevliye resmî e-posta'],
  ], '“Hey”, “grab” ve kısa “Can you …?” arkadaşça; “I would be grateful …” ile “Would it be possible …?” resmî e-postaya daha uygundur.'),
  esle('Her repliği yaptığın işe göre yerleştir.', 'Sinema kulübü salonu hazırlıyor. Rica eden ve yardım öneren kişileri ayır.', [
    ['Shall I move these chairs for you?', 'Yardım teklifi'],
    ['Could you hold the door for me, please?', 'Rica'],
    ['Would you like me to check the projector?', 'Yardım teklifi'],
    ['Did you mean the red cable or the blue one?', 'Ricayı netleştirme'],
    ['Would you mind writing the title on the board?', 'Rica'],
  ], '“Shall I …?” ve “Would you like me to …?” işi kendisinin yapmasını önerir. “Could you …?” ile karşıdakinden yapması istenir.'),
  esle('Yanıtları kabul, ret ve netleştirme olarak ayır.', 'Arkadaşın “Could I borrow your camera on Saturday?” diye sordu.', [
    ['Of course. I’ll leave it at the front desk for you.', 'Kabul'],
    ['I’m sorry, but I need it for my own project that day.', 'Ret'],
    ['Do you need it in the morning or in the afternoon?', 'Netleştirme'],
    ['I’m afraid I can’t. Someone else already has it.', 'Ret'],
  ], '“Of course” kabul bildirir. “I’m sorry, but …” ve “I’m afraid I can’t” reddi yumuşatır; saat sorusu henüz kabul ya da ret değildir.'),
  esle('Ödünç alışverişini, cümleyi söyleyen kişiye göre ayır.', 'Mina fotoğraf çekmek için tripod istiyor. Emir tripodun sahibi.', [
    ['Could I borrow your tripod until Friday?', 'Mina · Ödünç alan'],
    ['I can lend it to you until noon.', 'Emir · Ödünç veren'],
    ['Thanks! I’ll return it before lunch.', 'Mina · Ödünç alan'],
    ['I’d rather not lend it out over the weekend.', 'Emir · Ödünç veren'],
  ], '“Borrow” ödünç almak, “lend” ödünç vermek, “return” ise alınan şeyi geri vermektir.'),
]

function ayikla(baglam: string, parcalar: readonly string[], hatali: number, aciklama: string): HaritaTur {
  const secenekler = parcalar.map(parca)
  return {
    tur: 'sec', dizilim: 'satir', soru: 'Hatalı İngilizce parçaya dokun.', baglam,
    parcalar: secenekler, dogru: [secenekler[hatali].id], aciklama,
  }
}

const servisTurlari: readonly HaritaTur[] = [
  ayikla('Bir teknisyen dün okulun projektörünü tamir etti. İşi tarif eden notta tek bir hata var.',
    ['We had', 'the school projector', 'repair', 'yesterday.'], 2,
    'Doğrusu “We had the school projector repaired yesterday.” Have + nesne + V3, işi başkasına yaptırmayı anlatır.'),
  ayikla('Rehber öğretmen robotik kulübüne, kiti dersten sonra kullanma izni verdi.',
    ['After class,', 'the teacher', 'let', 'the robotics club', 'to use', 'the kit.'], 4,
    '“Let the robotics club use …” olmalı. Let + kişi/grup + yalın fiil; “to” eklenmez.'),
  ayikla('Eda kardeşini uygulamayı yüklemeye ikna etti.',
    ['Eda got her brother', 'install', 'the app', 'for her.'], 1,
    'Doğrusu “Eda got her brother to install the app for her.” Get + kişi + to + fiil.'),
  ayikla('Kütüphaneci gönüllülere robotun pillerini test ettirdi. Yapan kişiler cümlede belirtiliyor.',
    ['The librarian had', 'the volunteers', 'tested', 'the robot’s batteries.'], 2,
    '“Had the volunteers test …” olmalı. “The volunteers” işi yapan kişiler olduğundan buraya yalın fiil gelir.'),
  ayikla('Laboratuvar görevlisi ekibin koruyucu gözlüğünü takmasını zorunlu tuttu. Cümle etken.',
    ['The lab supervisor made the team', 'to wear', 'safety goggles.'], 1,
    'Etken “made the team wear …” şeklindedir. “To” ancak “The team was made to wear …” gibi edilgen kullanımda gelir.'),
  ayikla('Bir uzman hoparlörümüzü yarın değiştiriyor. İşi yapan kişiyi söylemeden not yazılmış.',
    ['Tomorrow,', 'we’ll', 'get', 'our speaker', 'replace.'], 4,
    '“We’ll get our speaker replaced tomorrow.” Get + nesne + V3; “speaker” değiştirme işini yapmaz, ondan etkilenir.'),
  ayikla('Okul her ay tabletlerini bir servis görevlisine kontrol ettiriyor.',
    ['The school have', 'its tablets', 'checked', 'every month.'], 0,
    'Doğrusu “The school has its tablets checked every month.” Burada tekil “the school” öznesi “has” alır. Başkasının nesneye yaptığı iş zaten doğru biçimde “checked” olarak yazılmış.'),
]

// Buradaki çizim gerçek bir bina kat planı değil, İngilizce koşulları çözmek
// için dört etkinlik istasyonunu temsil eden şematik pano.
const panoYerleri = [
  { id: 'a', x: 23, y: 15, seciliYol: 'M6 3H40V27H6Z' },
  { id: 'b', x: 77, y: 15, seciliYol: 'M60 3H94V27H60Z' },
  { id: 'c', x: 23, y: 45, seciliYol: 'M6 33H40V57H6Z' },
  { id: 'd', x: 77, y: 45, seciliYol: 'M60 33H94V57H60Z' },
] as const
const panoYollari = [
  ...panoYerleri.map(({ seciliYol: d }) => ({ d, dolgu: '#dbeafe', cizgi: '#6588ab', genislik: 0.8 })),
  { d: 'M50 3V57M6 30H94', cizgi: '#7891ab', genislik: 0.9 },
]

function pano(soru: string, kartlar: readonly [string, string, string, string], dogru: readonly ('a' | 'b' | 'c' | 'd')[], aciklama: string): HaritaTur {
  return {
    tur: 'harita', soru, aciklama, dogru,
    altyazi: 'İngilizce yönergeye uyan istasyonların tamamına dokun.',
    yollar: panoYollari,
    noktalar: panoYerleri.map((yer, i) => ({ ...yer, ad: kartlar[i] })),
  }
}

const panoTurlari: readonly HaritaTur[] = [
  pano('I want to build a model with others. I am free before lunch. Tap every station that fits.',
    ['09:30 · Team workshop: build a model', '10:30 · Individual reading: find new words', '13:30 · Team workshop: build a model', '14:30 · Group discussion: compare ideas'], ['a'],
    'A hem ekipçe model kuruyor (“team workshop”) hem öğleden önce başlıyor (“before lunch”). C aynı işi yapar ama öğleden sonra.'),
  pano('Find all activities that work offline without any device.',
    ['Paper flashcards: practise verbs', 'Live online video: ask questions', 'Printed handout: draw a mind map', 'Tablet game: use a downloaded file'], ['a', 'c'],
    'A ve C kâğıtla yapılır. D çevrim dışı olsa bile tablet ister. B hem cihaz hem bağlantı ister.'),
  pano('Tap the first session that starts after 11:00 and includes feedback from a teacher.',
    ['10:00 · Teacher feedback on pronunciation', '11:00 · Teacher feedback on writing', '11:30 · Classmates exchange comments', '12:10 · Teacher feedback on posters'], ['d'],
    '“After 11:00” saat 11.00’i kapsamaz. C daha erken ama öğretmen geri bildirimi değil, arkadaş yorumu var; doğru istasyon D.'),
  pano('Tap the activities that you can replay later. Do not include the live-only session.',
    ['Recorded grammar lesson', 'Printed grammar notes', 'Live lesson only: no recording', 'Saved pronunciation audio'], ['a', 'd'],
    'A ve D kayıtlı, dolayısıyla yeniden oynatılabilir. B yeniden *okunabilir* ama “replay” edilmez. C kayıt tutmuyor.'),
  pano('Find the activity that begins at nine and lets you practise the same forms repeatedly.',
    ['09:00 · Debate: defend an idea', '09:15 · Verb drill: repeat the forms', '09:00 · Grammar drill: repeat the forms', '10:00 · Workshop: build a model'], ['c'],
    '“Begins at nine” 09.00 anlamına gelir; “forms repeatedly” tekrar alıştırmasını (drill) anlatır. İkisini karşılayan yalnızca C.'),
  pano('Find all stations where students produce something together, rather than working alone.',
    ['Comprehension: answer on your own', 'Collaborative writing: draft one group story', 'Individual drill: practise verb forms', 'Group workshop: design a shared poster'], ['b', 'd'],
    '“Together” ve “produce something” birlikte ürün çıkarmayı ister. B’de ortak öykü, D’de ortak poster hazırlanıyor.'),
]

const haberTurlari: readonly HaritaTur[] = [
  sirala('Haber olaylarını en eskiden en yeniye diz.', 'A school garden · Kartlar haberdeki yayın sırasına göre değil, olayların başlama anına göre yerleşecek.',
    ['Staff painted the new signs after the students had planted the first seedlings.',
      'Before the volunteers cleared the yard, the school council had approved the garden plan.',
      'Students planted the first seedlings after the volunteers had cleared the yard.',
      'Volunteers cleared the yard once the council had approved the plan.'], [2, 4, 3, 1],
    'Olayların sırası: plan onaylandı → alan temizlendi → fideler dikildi → tabelalar boyandı. “Had approved” kendisinden sonra anlatılan geçmiş olaydan da önceyi gösterir.'),
  sirala('Haber zaman çizelgesini kur.', 'A missing notebook · Her kartın ilk cümleciğindeki ana olayı sıralıyoruz.',
    ['Arda collected the notebook after the library assistant had called him.',
      'The librarian found the notebook before the library assistant called Arda.',
      'The assistant called Arda after the librarian had found the notebook.',
      'Arda left the notebook on the reading table before anyone noticed it.'], [4, 2, 3, 1],
    'Önce defter orada bırakıldı; sonra bulundu, sahibi arandı ve defteri aldı. “Before” ve “after” metindeki yazım sırasına değil, olayların zamanına yön verir.'),
  sirala('Provanın haber sırasını bul.', 'The spring concert · Her kartta öne çıkan olay hangisiyse onu zaman çizelgesine yerleştir.',
    ['The choir began its rehearsal as soon as the caretaker unlocked the hall.',
      'A teacher printed the song sheets before the caretaker unlocked the hall.',
      'The audience entered after the choir had finished its rehearsal.',
      'The caretaker unlocked the hall before the choir started rehearsing.'], [2, 4, 1, 3],
    'Notalar basıldı → salon açıldı → prova başladı → seyirciler girdi. “As soon as” ikinci eylemin hemen ardından gerçekleşmeyi belirtir.'),
  sirala('Haberdeki dört gelişmeyi gerçekleşme sırasına koy.', 'A power cut at the exhibition · Ana olay kısa cümlede, bağlam ise ikinci cümlede.',
    ['The caretaker switched on the emergency lights. The main lights had already gone out.',
      'The exhibition reopened. The electricians had just restored power.',
      'The main lights went out. Visitors were still looking at the displays.',
      'Electricians restored power after the caretaker had turned on the emergency lights.'], [3, 1, 4, 2],
    'Önce ışıklar söndü, sonra acil ışıklar açıldı. Elektrik geri geldikten sonra sergi yeniden açıldı. “Had already” ve “had just” daha önce olmuş eylemleri gösterir.'),
  sirala('Tarihler yazılmamış olsa da haberin zaman çizelgesini kur.', 'A class newsletter · Kartın başında anlatılan gelişmeyi yerleştir.',
    ['The team added photos after the editor had checked the stories.',
      'Students wrote the stories before the editor reviewed them.',
      'The printed newsletter was delivered once the printing was complete.',
      'The editor reviewed the stories after the students had written them.',
      'The printer produced the newsletter after the team had added the photos.'], [2, 4, 1, 5, 3],
    'Yazı → editör incelemesi → fotoğraflar → baskı → teslim. “Once” burada “tamamlanınca” anlamındadır; “once” her zaman “bir zamanlar” demek değildir.'),
  sirala('Yarış haberindeki dört dönüm noktasını sırala.', 'A charity run · Eylemleri yalnızca metindeki sıra bağlaçlarına dayanarak sırala.',
    ['The runners crossed the starting line after the announcer had explained the route.',
      'Volunteers counted the donations after the last runner had finished.',
      'The announcer explained the route before the runners started.',
      'The last runner finished while volunteers were setting up the donation desk.'], [3, 1, 4, 2],
    'Rota açıklandı → koşu başladı → son koşucu bitirdi → bağışlar sayıldı. “While” aynı anda sürmekte olan başka bir eylemi tanıtır.'),
]

export const ingilizceOyunlari: readonly HaritaOyunu[] = [
  {
    id: 'harita-ingilizce-diyalogu-tamamla', ad: 'Diyaloğu Tamamla', ders: 'ingilizce',
    aciklama: 'Replikleri sıraya koy; müzik hakkındaki fikir, tercih ve gerekçeleri bir sohbete dönüştür.',
    konular: ['ing12-muzik-fikir', 'ing12-muzik-tercih'], turlar: muzikDiyaloglari,
  },
  {
    id: 'harita-ingilizce-rica-atolyesi', ad: 'Rica Atölyesi', ders: 'ingilizce',
    aciklama: 'Rica, yanıt ve teklifleri hangi ortamda ve ne amaçla söylendiğine göre yerleştir.',
    konular: ['ing12-rica', 'ing12-iyilik-yanit'], turlar: ricaTurlari,
  },
  {
    id: 'harita-ingilizce-teknik-servis', ad: 'Teknik Servis', ders: 'ingilizce',
    aciklama: 'Teknik servis notlarındaki bozuk ifadeyi bul. Kimin yaptığını, kimin yaptırdığını ayır.',
    konular: ['ing12-teknoloji-yaptirma'], turlar: servisTurlari,
  },
  {
    id: 'harita-ingilizce-etkinlik-panosu', ad: 'Etkinlik Panosu', ders: 'ingilizce',
    aciklama: 'İngilizce yönergeleri oku; sınıf panosunda zaman, araç ve çalışma biçimi birbiriyle uyan istasyonları bul.',
    konular: ['ing11-ogrenme-bicimleri', 'ing11-geleneksel-dijital'], turlar: panoTurlari,
  },
  {
    id: 'harita-ingilizce-haber-masasi', ad: 'Haber Masası', ders: 'ingilizce',
    aciklama: 'Olayları haber metninde göründüğü sırayla değil, gerçekleştiği sırayla yerleştir.',
    konular: ['ing12-haber-anlatim', 'ing12-haber-uretim'], turlar: haberTurlari,
  },
]
