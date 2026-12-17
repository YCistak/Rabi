# Ders Haritası Oyunları

**Oyunlar → Ders** ekranında mevcut oyunlar üstte, **Ders Haritası Oyunları**
varsa alttadır. **Harita → konu kartı** açıldığında yalnızca konuyla ilişkili
oyunlar listelenir. Köklü sayılar için Harita, yeni bir kopya yerine mevcut
**Köklü Sayılar** oyununu açar. Coğrafya, Biyoloji ve Tarih'in mevcut oyunları
korunur; bu derslere yeni harita oyunu eklenmez.

| Ders | Oyun örneği | Etkileşim |
|---|---|---|
| Türk Dili ve Edebiyatı | Masalı Onar | Olay kartlarını tutup sürükleyerek sırala |
| Matematik | Koordinat Avı | Koordinat düzleminde bir nokta seç |
| Fizik | Devreyi Tamamla | Şemadaki bağlantı noktalarını seç, devre değerlerini ayarla |
| Kimya | Atom Terazisi | Denklemin katsayılarını ayarla |
| İngilizce | Diyaloğu Tamamla | Replikleri doğal konuşma sırasına taşı |

Harita oyunları mevcut oyunların kart, tur, geri bildirim ve sonuç
bileşenlerini kullanır. Her sıralama oyununda sürüklemeye alternatif olarak
kart ve ardından hedef konum dokunarak ya da klavyeyle seçilebilir. Her tur geniş soru havuzundan en fazla 10 görev seçer. Yeniden oynayınca önce
henüz görülmemiş sorular; havuz tamamlanınca en eski sorular gelir. Görülen
soruların kısa kimlikleri cihazda tutulur. Güçlük bilgisi olan görevlerde tur
basitten zora ilerler. Bu etkileşimli oyunlarda süre sınırı yoktur; rekor,
Oyun Bankası ve ders ilerlemesi değişmez. Uygulama içi görevler çevrimdışı çalışır.

`lib/oyunlar/harita/harita.test.ts` kataloğu, gerçek konu bağlantılarını,
tek nokta seçimini, kart taşıma işlemini ve tüm görevlerin cevaplarını denetler.
