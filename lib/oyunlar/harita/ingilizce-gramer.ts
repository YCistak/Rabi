import { gorevKimligi } from './oturum'
import type { HaritaOyunu, HaritaTur } from './tip'

type Zorluk = 1 | 2 | 3
/** İlk öge doğru cevaptır; ekrana kaynak sırasıyla verilmez. */
type Madde = readonly [cumle: string, secenekler: readonly [string, string, string, string], aciklama: string, zorluk: Zorluk]

const gruplar: readonly { ad: string; maddeler: readonly Madde[] }[] = [
  {
    ad: 'Geniş zaman ve şimdiki zaman',
    maddeler: [
      ['The school library ___ at nine every weekday.', ['opens', 'open', 'is opening it', 'has open'], '“Every weekday” düzenli programı anlatır. Üçüncü tekil öznede open → opens.', 1],
      ['Look at the stage! The drama club ___ a scene right now.', ['is rehearsing', 'rehearse', 'has rehearsed', 'did rehearse'], '“Right now” ve “Look” şu anda süren işi vurgular: is + rehearsing.', 1],
      ['My neighbours usually ___ to the station, but this week they are cycling.', ['walk', 'walking', 'walks', 'have walk'], '“Usually” alışkanlık bildirir. Çoğul they için geniş zamanda yalın walk kullanılır.', 1],
      ['The instructions are clear, but I still ___ why we need two copies.', ['do not understand', 'am not understand', 'not understanding', 'does not understand'], 'Understand burada bir zihinsel durumu ifade eder. I ile geniş zamanın olumsuzu do not + yalın fiildir.', 2],
      ['Where ___ your sister usually study after school?', ['does', 'do', 'is', 'has'], 'Üçüncü tekil öznede soru does ile başlar. Study zaten yalın kaldığı için ayrıca -s almaz.', 1],
      ['Listen! Someone ___ at the classroom door.', ['is knocking', 'knock', 'are knocking', 'does knocking'], 'Someone tekil kabul edilir. Şu anda süren eylem için is knocking gerekir.', 1],
      ['This soup ___ too salty. Can we add a little water?', ['tastes', 'taste', 'is tasting it', 'has taste'], 'Taste burada kişinin yaptığı işi değil, çorbanın özelliğini bildirir; tekil soup için tastes.', 2],
      ['This month, our usual teacher is away, so another teacher ___ our class temporarily.', ['is teaching', 'teach', 'is teach', 'are teaching'], 'Sınırlı bir süre için devam eden geçici durum is teaching ile verilir.', 2],
      ['Mina ___ a calculator, so I will lend her mine.', ['does not have', 'does not has', 'is not have', 'do not have'], 'Does, kişi ekini taşır. Sonraki fiil has değil have olur.', 1],
    ],
  },
  {
    ad: 'Geçmiş zamanlar',
    maddeler: [
      ['The projector ___ while we were watching the documentary.', ['stopped', 'was stop', 'stop', 'has stop'], 'Belgesel sürerken araya giren ve biten olay stopped ile, devam eden arka plan were watching ile anlatılır.', 1],
      ['At eight yesterday evening, I ___ for the exam when my cousin called.', ['was studying', 'am studying', 'have studied', 'was study'], 'Telefon geldiğinde ders çalışma sürüyordu. Was + studying bu arka planı kurar.', 2],
      ['By the time the cinema doors opened, we ___ our tickets online and printed them.', ['had already bought', 'have already bought', 'had already buy', 'were already buy'], 'Bilet satın alma, kapının açılmasından da önce tamamlandı. Had + bought, daha önce biten geçmiş eylemi gösterir.', 3],
      ['Did they ___ their model at the science fair yesterday?', ['show', 'showed', 'shown', 'showing'], 'Did geçmişi zaten taşır. Soru cümlesinde ana fiil show olarak kalır.', 1],
      ['The guide ___ the rooms last Saturday, so another staff member did it instead.', ['did not open', 'does not opened', 'did not opened', 'was not open them'], 'Geçmiş olumsuzda did not + open gerekir; açma işi yerine başka biri yapmış.', 1],
      ['While the teacher was drawing the diagram, the students ___ it in their notebooks.', ['were copying', 'was copying', 'are copying', 'have copy'], '“While” iki sürmekte olan eylemi bağlar. Çoğul students için were copying kullanılır.', 2],
      ['The floor was wet because someone ___ a jug of water there before we entered.', ['had dropped', 'has dropped', 'had drop', 'was drop'], 'Suyu dökme önce, odaya giriş daha sonra oldu. Had dropped daha önceki olaydır.', 3],
      ['I ___ to play on the school team, but now I only watch the matches.', ['used', 'use', 'was use', 'am using'], '“Used to + fiil” artık sürmeyen eski alışkanlığı anlatır.', 2],
      ['Two minutes after the bell rang, everybody ___ the room.', ['left', 'leave', 'has left', 'had leave'], 'Bu geçmiş zaman çizgisindeki sonraki, tek ve bitmiş olay left ile verilir.', 1],
    ],
  },
  {
    ad: 'Present perfect ve zaman ifadeleri',
    maddeler: [
      ['I ___ this sketch since Monday, and it is still unfinished.', ['have been working on', 'worked on', 'have working on', 'work on currently'], '“Since Monday” başlangıç noktasıdır; bitmemiş süreci have been working on anlatır.', 3],
      ['We have lived in this street ___ three years.', ['for', 'since', 'during of', 'from of'], 'Üç yıl bir süre olduğu için for kullanılır. Since belirli bir başlangıç anıyla gelir.', 1],
      ['Do not print another copy. I have ___ printed one.', ['already', 'yet', 'ever since', 'no longer'], 'Olumlu cümlede already işin beklenenden önce yapıldığını bildirir. Yet genellikle soru ve olumsuz cümlenin sonundadır.', 2],
      ['We have not received the parcel ___.', ['yet', 'already', 'since', 'still now'], '“Henüz gelmedi” anlamında olumsuz cümlenin sonunda yet kullanılır.', 1],
      ['How long ___ your best friend? You two still see each other every week.', ['have you known', 'did you knew', 'are you knowing', 'have you know'], 'Arkadaşlık geçmişte başlayıp hâlâ sürdüğü için have + known gerekir.', 2],
      ['My cousin ___ the club in 2022.', ['joined', 'has joined', 'has been joining', 'had join'], '“In 2022” geçmişte bitmiş, belirli bir zamanı gösterir; joined kullanılır.', 2],
      ['Have you ever ___ a speech in English in front of a group?', ['given', 'gave', 'give', 'giving'], 'Present perfect sorusunda have + üçüncü hâl gerekir. Give → gave → given.', 1],
      ['The teacher is not here. She has ___ to the office and will be back soon.', ['gone', 'been', 'went', 'go'], 'Has gone to: oraya gitti ve henüz dönmedi. Has been to: gidip dönmüş olma deneyimidir.', 2],
      ['He ___ three pages so far, and he plans to write two more today.', ['has written', 'wrote in 2020', 'has wrote', 'is written'], '“So far” şu ana kadarki sonucu gösterir; doğru üçüncü hâl written’dır.', 2],
    ],
  },
  {
    ad: 'Gelecek ve koşul cümleleri',
    maddeler: [
      ['I had already made the plan before you called: I am going ___ the science club.', ['to join', 'join', 'joining', 'to joining'], 'Önceden düşünülmüş niyet be going to + yalın fiille verilir.', 1],
      ['“The box looks heavy.” “I ___ you carry it,” said Ada, deciding to help on the spot.', ['will help', 'helping', 'will to help', 'will helped'], 'Konuşma anında verilen yardım kararını will + help anlatır.', 1],
      ['If the weather improves tomorrow, we ___ outdoors as planned.', ['will practise', 'would have practised', 'will practising', 'would practised'], 'Gerçekçi gelecek koşulu if + geniş zaman, sonuç will + yalın fiildir.', 2],
      ['When the teacher ___, we will start the presentation.', ['arrives', 'will arrives', 'arrive', 'will arriving'], 'Gelecek anlamı olsa da when yan cümlesinde geniş zaman kullanılır. Tekil teacher → arrives.', 2],
      ['If I ___ in your position, I would ask for more time.', ['were', 'am', 'will be', 'would be'], 'Gerçek dışı şimdiki durum ve tavsiye için “If I were …, I would …” standart kalıptır.', 3],
      ['We missed the bus. If we had left five minutes earlier, we ___ it.', ['would have caught', 'will catch', 'would catch before we left', 'would had caught'], 'Artık değiştirilemeyen geçmiş için if + had left, sonuç would have + caught kullanır.', 3],
      ['You won’t see the confirmation screen unless you ___ the form.', ['submit', 'will submit it', 'would submit', 'submitting'], 'Unless “-medikçe” demektir ve gelecek koşulunda ardından geniş zaman gelir.', 3],
      ['By next Friday, we ___ all the interviews and will be ready to write the article.', ['will have finished', 'will finishing', 'will have finish', 'finished next Friday'], '“By next Friday” gelecekteki bir son tarihe kadar tamamlanmış işi bildirir: will have finished.', 3],
      ['According to the fixed timetable, the evening train ___ at 18:42 tomorrow.', ['leaves', 'leave', 'leaving', 'has left'], 'Değişmez çizelgeler, gelecekte olsa bile geniş zamanla anlatılabilir.', 2],
    ],
  },
  {
    ad: 'Kipler: gereklilik, izin, çıkarım',
    maddeler: [
      ['This notice says “No entry”. You ___ go through this door.', ['must not', 'don’t have to', 'ought not to have', 'could not have'], 'Must not yasaktır. Don’t have to zorunluluk olmadığını söyler; bu, yasakla aynı şey değildir.', 1],
      ['The worksheets are optional. You ___ print them; viewing them on screen is fine.', ['do not have to', 'must not', 'had better not have', 'could not have'], 'Optional zorunlu değil demektir. Do not have to izinli ama isteğe bağlı işi verir.', 1],
      ['“___ you pass me that ruler, please?”', ['Could', 'Do you could', 'Could to', 'Did you could'], 'Could you + yalın fiil, burada geçmiş yetenek değil nazik rica bildirir.', 1],
      ['The lights are off and the door is locked. No one ___ be inside now; I have just watched everyone leave.', ['can', 'will', 'should have', 'might have'], '“No one can be inside” içeride birinin bulunamayacağı sonucudur. Kişilerin çıktığını gördüğümüz için güçlü şimdiki çıkarım gerekir.', 2],
      ['The class starts in two minutes, and we have a long walk. We ___ leave now.', ['had better', 'had better to', 'would better', 'had better leaving'], 'Uyarı ve güçlü tavsiyede had better’dan sonra to’suz yalın leave kullanılır.', 2],
      ['I am sorry I didn’t send the link. I should ___ it before the meeting.', ['have sent', 'sent', 'have send', 'sending'], 'Geçmişte yapmadığımız bir iş için should have + üçüncü hâl kullanılır: sent.', 3],
      ['It was not necessary to bring a pen yesterday; the organisers provided one. We ___ bring one.', ['did not have to', 'must not', 'must to', 'should have'], 'Geçmişte zorunluluk yoktu: did not have to + yalın fiil.', 2],
      ['Mira succeeded in finding the exit after several attempts. She ___ find it in the end.', ['was able to', 'can to', 'were able to', 'might have'], 'Geçmişte belirli bir durumda elde edilen başarı “was able to find” ile açıkça verilir.', 3],
      ['They ___ have heard the announcement. They were across town and the announcement was only made inside this room.', ['can’t', 'must', 'should to', 'had to'], 'Geçmişe yönelik güçlü olumsuz çıkarım: can’t have + heard. Bağlam işitmelerinin mümkün olmadığını anlatıyor.', 3],
    ],
  },
  {
    ad: 'A, an, the ve miktar ifadeleri',
    maddeler: [
      ['We waited for ___ hour before the doors opened.', ['an', 'a', 'many', 'some of'], 'Hour kelimesinin başındaki h okunmaz. Belirsiz tanımlık harfe değil sese bakılarak an seçilir.', 1],
      ['The club needs ___ uniform for the new member.', ['a', 'an', 'many', 'a few'], 'Uniform başta “y” sesiyle okunur. Bu ünsüz ses nedeniyle a kullanılır.', 2],
      ['We saw a small cat and two birds by the gate. ___ cat followed us home.', ['The', 'A few', 'An', 'Many'], 'Sonraki cümlede daha önce tanıtılan belirli kediye söz dönüyor. Bu yüzden the gerekir.', 1],
      ['How ___ time do we have before the second round?', ['much', 'many', 'a few', 'several'], 'Time burada ölçülüp sayılmayan miktardır; how much time denir.', 1],
      ['There are ___ chairs than students, so some students will have to stand.', ['fewer', 'less of', 'much', 'little of'], 'Chairs sayılabilir çoğuldur. Bu karşılaştırmada fewer chairs kullanılır.', 2],
      ['We have very ___ information about the change, so we cannot give a reliable answer.', ['little', 'few', 'many', 'a few'], 'Information sayılamaz. Very little yeterli bilgi olmadığını belirtir.', 2],
      ['Could you give me ___ on how to organise the talk?', ['some advice', 'an advice', 'a few advices', 'many advice'], 'Advice sayılamaz. Some advice veya a piece of advice denir.', 2],
      ['I looked in the cupboard, but there were not ___ spare batteries.', ['any', 'a', 'much', 'some of a'], 'Bu olumsuz cümlede sayılabilir çoğul için any kullanılır.', 1],
      ['We still have ___ minutes before the workshop starts, enough to check one setting.', ['a few', 'little', 'a little', 'much'], 'Minutes sayılabilir. A few “birkaç, bir miktar var” der; enough bunu destekler.', 2],
    ],
  },
  {
    ad: 'Karşılaştırma ve derece',
    maddeler: [
      ['Our new classroom is ___ than the old one.', ['larger', 'largest', 'more larger', 'as large'], 'Than iki şeyi karşılaştırır. Large tek heceli olduğu için larger kullanılır.', 1],
      ['This is the ___ of all the routes on the map.', ['most direct', 'more direct', 'as direct', 'most directly than'], '“Of all” tüm grup içinde en üst dereceyi ister: the most direct.', 1],
      ['The printed handout is just ___ the digital one; both have exactly the same value for this task.', ['as useful as', 'more useful than', 'usefullest', 'as useful than'], 'Eşitlik “as + sıfat + as” ile kurulur. İki kaynak eşit yararlı.', 1],
      ['The music was too loud ___ the instructions clearly.', ['to hear', 'hearing', 'hear', 'to hearing'], '“Too + sıfat + to + fiil” bir işi yapmayı engelleyen aşırı dereceyi anlatır.', 2],
      ['The text is clear ___ for the whole class to read without help.', ['enough', 'too of', 'much than', 'enough of'], 'Enough nitelediği sıfattan sonra gelir: clear enough.', 2],
      ['The second explanation is ___ than the first, so I can follow it more easily.', ['better', 'more good', 'best', 'wellest'], '“Good” sıfatının karşılaştırma biçimi düzensizdir: good → better → best.', 1],
      ['The more often I practise a speech, ___ nervous I become.', ['the less', 'less than', 'the least than', 'as little as the'], 'Bir değişken arttıkça diğerinin azalması “the more …, the less …” ile gösterilir.', 3],
      ['The room is ___ colder than it was this morning.', ['much', 'many', 'most', 'more'], 'Much, colder gibi bir karşılaştırmayı güçlendirir: “çok daha soğuk”.', 2],
      ['There were ___ students in Group B as in Group A; both had exactly twelve.', ['as many', 'as much', 'more many', 'as few than'], 'Students sayılabilir çoğuldur. Sayı eşitliği “as many … as” ile verilir.', 2],
    ],
  },
  {
    ad: 'Zamirler, ilgi cümleleri ve edatlar',
    maddeler: [
      ['This notebook is not yours; it is ___. I wrote my name inside.', ['mine', 'my', 'me', 'myself'], 'İsim tekrar edilmediği için iyelik zamiri mine kullanılır. My tek başına değil isimden önce gelir.', 1],
      ['The twins helped ___ with the same project, each checking the other’s section.', ['each other', 'itself', 'himself', 'one self'], 'İki kişi karşılıklı yardım ediyor. Each other bu karşılıklılığı anlatır.', 1],
      ['My maths teacher, ___ helped me plan the poster, will check the final version.', ['who', 'which', 'where', 'that'], 'İnsan hakkında virgüller arasına ek açıklama için who kullanılır; bu tip ilgi cümlesinde that kullanılmaz.', 2],
      ['The village ___ my grandparents grew up has a small harbour.', ['where', 'who', 'which', 'whose'], '“Grew up” bir yerde gerçekleşti. Where “in which” anlamında yer bildirir.', 2],
      ['The student ___ bicycle was blocking the gate moved it immediately.', ['whose', 'who', 'whom', 'where'], 'Bisikletin kime ait olduğunu whose belirtir.', 2],
      ['We will meet ___ the entrance at half past three.', ['at', 'on to', 'into to', 'since'], 'Buluşma noktası “at the entrance”, saat “at half past three” ile verilir.', 1],
      ['Nehir is responsible ___ collecting the permission slips.', ['for', 'of', 'on', 'to of'], 'Standart kalıp responsible for + isim veya -ing biçimidir.', 2],
      ['Divide the handouts ___ the three groups, giving each group the same number.', ['among', 'with under', 'under', 'at'], 'Among burada dağıtımın üç grup arasında olduğunu ifade eder.', 2],
      ['Everyone in the class brought ___ own lunch. Not one student used the canteen.', ['their', 'them', 'theirs', 'themselves'], 'Kişilerin cinsiyetini belirtmeden “their own lunch” denebilir. Burada isimden önce iyelik belirleyicisi their gerekir.', 2],
    ],
  },
  {
    ad: 'Gerund, infinitive ve kalıplar',
    maddeler: [
      ['He enjoys ___ short poems, especially when he has time to read them aloud.', ['writing', 'to writing', 'write', 'wrote'], 'Enjoy ardından -ing biçimi alır: enjoys writing.', 1],
      ['We decided ___ a study group for the new term.', ['to start', 'starting', 'start', 'to starting'], 'Decide + to + fiil kalıbı bir kararın içeriğini verir.', 1],
      ['Would you mind ___ the window? The traffic noise makes it hard to hear.', ['closing', 'to close', 'close', 'closed'], 'Would you mind + -ing, nazik rica kurar. “Could you close …?” farklı ve yine geçerli bir kalıptır.', 2],
      ['I left the room, then stopped in the corridor ___ a message to my partner.', ['to send', 'sending', 'to sending', 'sent'], 'Stop to do, bir başka işi yapmak için durmaktır. Stop doing, o işi bırakmaktır.', 3],
      ['We look forward to ___ your presentation next week.', ['seeing', 'see', 'saw', 'have saw'], 'Look forward to içindeki to bir edattır. Ardından seeing gibi -ing biçimi gelir.', 3],
      ['Please remember ___ the lights before you leave. They are still on.', ['to switch off', 'switching off', 'switched off', 'to switching off'], 'Remember to do henüz yapılmamış işi unutmamak; remember doing yapılmış işi hatırlamaktır.', 2],
      ['I would rather ___ the notes at home than carry the laptop all day.', ['print', 'to print', 'printing', 'printed'], 'Would rather + yalın fiil + than + yalın fiil tercih bildirir.', 2],
      ['We expect the workshops ___ at nine, but the official timetable is not ready.', ['to begin', 'begins', 'beginning', 'to beginning'], 'Expect + nesne + to + fiil: expect the workshops to begin.', 2],
      ['She avoids ___ her phone on the table while she is studying.', ['leaving', 'leave', 'left', 'to leave'], 'Avoid ardından -ing kullanır: avoids leaving.', 1],
    ],
  },
  {
    ad: 'Edilgen yapı, yaptırma ve dolaylı anlatım',
    maddeler: [
      ['The posters were ___ by first-year students last week.', ['designed', 'design', 'designing', 'to designing'], 'Edilgen geçmiş was/were + V3 kalıbıdır. “By” ile kimin yaptığı da eklenebilir.', 1],
      ['The technician is updating the tablets now. The tablets ___ right now.', ['are being updated', 'are updating by them', 'are being update', 'were update'], 'Şu anda sürmekte olan edilgen iş “are being + V3” biçimindedir.', 3],
      ['They will publish the list on Monday. The list ___ on Monday.', ['will be published', 'will publish them', 'will be publish', 'is will publish'], 'Gelecekte edilgen yapı will be + published biçimindedir.', 2],
      ['We did not fix the microphone ourselves. We had it ___ by a technician.', ['fixed', 'fix', 'fixing', 'to fix'], 'Have + nesne + V3, işi başkasına yaptırmak demektir. Mikrofon onarımı alan nesnedir.', 2],
      ['The organiser made us ___ at the side entrance until the room was ready.', ['wait', 'to wait', 'waiting', 'waited'], 'Etken make + kişi + yalın fiil. Edilgende to geri gelir: We were made to wait.', 2],
      ['Yesterday Mira said, “I am tired.” This morning, I reported that Mira had said she ___ tired the previous day.', ['was', 'am', 'has been', 'were'], 'Konuşma geçmişte ve durum önceki güne ait. I am tired → she was tired.', 3],
      ['“Where is the meeting room?” → He asked where the meeting room ___.', ['was', 'did was', 'is it', 'was it'], 'Dolaylı soruda özne-fiil düz sırası kullanılır: “… where the meeting room was”.', 3],
      ['“Please close the door.” → She asked me ___ the door.', ['to close', 'closed', 'closing', 'close to'], 'Bir ricayı dolaylı aktarırken ask + kişi + to + fiil kullanılır.', 2],
      ['You can borrow this book, but it must ___ by Thursday.', ['be returned', 'returned', 'be return', 'be returning by you to'], 'Modal + be + V3 edilgeni kurar. Kitap geri verme işini yapmaz, o işin nesnesidir.', 2],
    ],
  },
]

const turlar: readonly HaritaTur[] = gruplar.flatMap(({ ad, maddeler }, grup) =>
  maddeler.map(([baglam, secenekler, aciklama, zorluk], sira) => {
    const kayma = (grup + 3 * sira) % secenekler.length
    const parcalar = secenekler.map((_, i) => {
      const ozgun = (i + kayma) % secenekler.length
      return { id: `s${ozgun + 1}`, ad: secenekler[ozgun] }
    })
    const tur: HaritaTur = {
      tur: 'sec', tekSecim: true, soru: `${ad}: Boşluğu tamamla.`, baglam, aciklama, zorluk,
      parcalar, dogru: ['s1'],
    }
    // Şık diziliminin değişmesi tekrar kaydını sıfırlamasın.
    const kimlik = gorevKimligi({ ...tur, parcalar: [...parcalar].sort((a, b) => a.id.localeCompare(b.id)) })
    return { ...tur, kimlik: `ing-gramer-${kimlik}` }
  }))

export const ingilizceGramerOyunu: HaritaOyunu = {
  id: 'harita-ingilizce-gramer',
  ad: 'Gramer',
  ders: 'ingilizce',
  aciklama: 'Zamanlar, kipler ve cümle yapılarından karışık sorular çöz; her cevabın nedenini öğren.',
  konular: [
    'ing11-okul-turleri', 'ing11-egitim-sistemleri', 'ing11-ogrenme-bicimleri', 'ing11-geleneksel-dijital',
    'ing11-cevre-sorunlari', 'ing11-gelecek-yasam', 'ing11-gelecek-teknolojileri',
    'ing12-muzik-tercih', 'ing12-gelecek-tahmin', 'ing12-rica', 'ing12-haber-anlatim',
    'ing12-teknoloji-yaptirma', 'ing12-pismanlik-dilek',
  ],
  turlar,
}
