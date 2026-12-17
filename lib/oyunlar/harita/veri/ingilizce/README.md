# İngilizce kelime havuzu

10.000 girdilik, **CC BY-SA 4.0** lisanslı oyun verisi. Rabi kodunun ve diğer
oyunların lisansı bundan etkilenmez. Kaynaklar:

- [Hermit Dave, FrequencyWords (English 2018; OpenSubtitles)](https://github.com/hermitdave/FrequencyWords/tree/525f9b560de45753a5ea01069454e72e9aa541c6), veri [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
- [Open English WordNet 2024](https://en-word.net/), tanımlar
  [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
  [WordNet ve Princeton bildirimi](../../../../../public/lisanslar/ingilizce-kelimeler/wordnet-bildirimi.txt).
- Rabi seçim, filtreleme, özgün başlangıç ipuçları ve yanlış seçenekler ekledi.
  Oxford verisi kullanılmadı. Sıra, seçilen sözcüklerin kaynak derlemdeki
  sıklığıdır. Otomatik filtre ve örnek kontrolü, bütün girdilerin editoryal
  incelemesi değildir.

Yeniden üretmek için:

    curl -fL https://raw.githubusercontent.com/hermitdave/FrequencyWords/525f9b560de45753a5ea01069454e72e9aa541c6/content/2018/en/en_50k.txt -o /tmp/en_50k.txt
    curl -fL https://en-word.net/static/english-wordnet-2024.xml.gz -o /tmp/english-wordnet-2024.xml.gz
    python3 scripts/ingilizce-kelime-havuzu.py /tmp/en_50k.txt /tmp/english-wordnet-2024.xml.gz lib/oyunlar/harita/veri/ingilizce
