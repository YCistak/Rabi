#!/usr/bin/env python3
"""FrequencyWords + Türkçe Vikisözlük (Kaikki) → çeviri testi, CC BY-SA 4.0."""
import gzip
import hashlib
import json
import random
import re
import sys
from collections import defaultdict
from itertools import chain
from pathlib import Path

FREQUENCY_SHA = "7fea67ab954e2c01df6c608c9826e594cf36f8823b3243554f88245fb75dc506"
WIKTIONARY_SHA = "97687f3971bae71404332ae40c86a3e085f8e9e03458cbdcac499f9fcc14c736"
WORD = re.compile(r"[a-z]{2,23}\Z")
TR = re.compile(r"[a-zçğıöşüâîû]+(?: [a-zçğıöşüâîû]+){0,2}\Z")
# Sınıf içi kullanım için muhafazakâr eleme; insan incelemesinin yerine geçmez.
BLOCK = re.compile(
    r"\b(?:[a-z]*fuck[a-z]*|[a-z]*shit[a-z]*|asshole[s]?|bitch(?:es)?|"
    r"bastard[s]?|[a-z]*porn[a-z]*|rape[ds]?|raping|rapist[s]?|nigg[a-z]*|"
    r"fagg?[a-z]*|cunt[s]?|whore[s]?|slut[s]?|dick[s]?|cock[s]?|piss[a-z]*|"
    r"penis|vagina|vulva|masturbat[a-z]*|orgasm[a-z]*|[a-z]*sexual[a-z]*|sex|"
    r"prostitut[a-z]*|nude[s]?|naked|genital[a-z]*|breast[s]?|testicl[a-z]*|"
    r"hentai|slur[s]?|vulgar(?:ity)?|profanity|goddamn|damn|crap|darn|douche[a-z]*|retard[a-z]*|obscene|derogatory|offensive|"
    r"pedophil[a-z]*|paedophil[a-z]*|incest[a-z]*|sodom[a-z]*|racial epithet)\b",
    re.IGNORECASE,
)
STOP = set(("you the to it and that of is in what we me this he for my on your do was not no are "
            "don an be can all as so up out am if did at its him her they with them these those "
            "were had has who which whose does why when than then been there will shall would "
            "should could must may might their our us oh ah yeah uh eh ll ve ain aa ad al").split())

TR_BLOCK = {"am", "sik", "amcık", "piç", "orospu", "fahişe", "tecavüz", "porno", "seks", "penis", "vajina", "sikiş", "pezevenk"}
STOP.update({"she", "through", "ever", "would", "may", "so", "in", "as", "at", "to", "on", "if", "or", "an", "am", "are", "be", "via", "of", "do", "it"})
# Çok görülen, çok anlamlı girişlerde oyunun öğreteceği gündelik anlamı seç.
EDIT = {
    "have": "sahip olmak", "just": "az önce", "well": "iyi bir şekilde",
    "let": "izin vermek", "okay": "tamam", "man": "erkek", "she": "o",
    "too": "ayrıca", "very": "çok", "thing": "şey", "still": "hâlâ",
    "find": "bulmak", "day": "gün", "stop": "durmak", "call": "aramak",
    "after": "sonra", "great": "harika", "last": "son", "keep": "saklamak",
    "ever": "hiç", "believe": "inanmak", "fine": "iyi", "through": "içinden",
    "dad": "baba", "same": "aynı", "else": "başka", "care": "önemsemek",
    "son": "oğul", "woman": "kadın", "dead": "ölü", "many": "birçok",
    "real": "gerçek", "baby": "bebek", "room": "oda",
    "guy": "adam", "go": "gitmek", "get": "almak", "make": "yapmak",
    "know": "bilmek", "will": "irade", "right": "sağ", "left": "sol",
    "people": "insanlar", "like": "beğenmek", "may": "mayıs", "can": "teneke kutu",
    "notebook": "not defteri", "school": "okul", "book": "kitap", "pencil": "kurşun kalem",
    "water": "su", "wood": "odun", "hello": "merhaba", "ship": "gemi",
    "food": "yiyecek", "look": "bakmak", "here": "burada", "there": "orada",
    "talk": "konuşmak", "say": "söylemek", "tell": "anlatmak", "speak": "konuşmak",
    "road": "yol", "street": "sokak", "home": "yuva", "house": "ev",
    "light": "ışık", "time": "zaman", "way": "yöntem", "take": "almak",
    "mean": "anlamına gelmek", "might": "kudret", "kind": "tür", "only": "yalnızca",
    "now": "şimdi", "want": "istemek", "think": "düşünmek", "feel": "hissetmek",
    "come": "gelmek", "do": "yapmak", "see": "görmek", "work": "çalışmak",
    "friend": "arkadaş", "really": "gerçekten", "watch": "izlemek",
    "back": "sırt", "down": "aşağı", "new": "yeni", "love": "sevmek", "even": "bile",
}
BAD_TAGS = {"obsolete", "archaic", "dated", "slang", "vulgar", "offensive", "derogatory", "euphemistic", "abbreviation"}
BAD_LABEL = re.compile(r"^(?:bir|birinin|birisinin|herhangi|ayrıca|örnek|bkz|çoğulu)\b")
POS = {"noun", "adj", "verb", "adv", "intj"}
SPLIT = re.compile(r"[,;·/]|\s+veya\s+|\s+ya da\s+")


def tr_norm(t):
    return t.translate(str.maketrans({"I": "ı", "İ": "i"})).lower()


def checked(path, digest):
    if hashlib.sha256(path.read_bytes()).hexdigest() != digest:
        raise SystemExit(f"Kaynak özeti uyuşmuyor: {path}")
    return path


def build(freq, dictionary, out):
    frequency = [line.split()[0] for line in freq.read_text(encoding="utf-8").splitlines()]
    wanted = {w for w in frequency if WORD.fullmatch(w) and w not in STOP and not BLOCK.search(w)}
    pairs = defaultdict(dict)
    seen_senses = defaultdict(set)
    with gzip.open(dictionary, "rt", encoding="utf-8") as stream:
        for line in stream:
            r = json.loads(line)
            word, pos = r.get("word"), r.get("pos")
            if r.get("lang_code") != "en" or word not in wanted or pos not in POS:
                continue
            for sense in r.get("senses", ()):
                if sense.get("form_of") or sense.get("alt_of"):
                    continue
                for gloss in sense.get("glosses", ()):
                    for item in SPLIT.split(gloss):
                        tr = tr_norm(item.strip(" .:-"))
                        if not TR.fullmatch(tr) or tr == word or len(tr) < 2 or len(tr) > 30:
                            continue
                        if any(t in TR_BLOCK for t in tr.split()):
                            continue
                        # Yanlış seçenek seçerken alternatif anlamları da dışla.
                        seen_senses[word].add(tr)
                        if BAD_LABEL.match(tr) or BAD_TAGS.intersection(sense.get("tags", ())):
                            continue
                        if pos == "verb" and not tr.endswith(("mak", "mek", "etmek")):
                            continue
                        if pos != "verb" and tr.endswith(("mak", "mek")):
                            continue
                        pairs[word].setdefault(tr, pos)
    selected, selected_words, used_tr = [], set(), set()
    for en in frequency:
        if en in selected_words or en not in wanted:
            continue
        known = pairs.get(en, {})
        if en in EDIT:
            tr = EDIT[en]
            pos = known.get(tr) or ("verb" if tr.endswith(("mak", "mek")) else next(iter(known.values()), "noun"))
            options = [(tr, pos), *known.items()]
        else:
            options = list(known.items())
        if options:
            tr, pos = options[0] if en in EDIT else next(((t, p) for t, p in options if t not in used_tr), options[0])
            if tr:
                selected.append((en, tr, pos))
                seen_senses[en].add(tr)
                selected_words.add(en)
                used_tr.add(tr)
        if len(selected) == 10_000:
            break
    if len(selected) != 10000:
        raise SystemExit(f"Filtrelenmiş Türkçe karşılığı olan İngilizce giriş sayısı: {len(selected)}")
    by_pos = defaultdict(list)
    for i, (_, _, pos) in enumerate(selected):
        by_pos[pos].append(i)
    offsets = {idx: n for vals in by_pos.values() for n, idx in enumerate(vals)}
    indeksler = {en: i for i, (en, _, _) in enumerate(selected)}
    rng = random.Random(1244)
    data = []
    for i, (en, tr, pos) in enumerate(selected):
        n = offsets[i]
        candidate = by_pos[pos][max(0, n - 90):n + 91]
        rng.shuffle(candidate)
        picks = []
        used = {tr}
        for j in chain(candidate, by_pos[pos], range(len(selected))):
            en2, tr2, _ = selected[j]
            if j != i and tr2 not in used and tr2 not in seen_senses[en] and tr not in seen_senses[en2]:
                picks.append(j)
                used.add(tr2)
                if len(picks) == 3:
                    break
        assert len(picks) == 3, en
        # Bağlam yokken just hem “az önce” hem de “yalnızca” olabilir.
        if en == "just" and "only" in indeksler and indeksler["only"] in picks:
            yedek = indeksler["maybe"]
            assert yedek not in picks and selected[yedek][1] == "belki"
            picks[picks.index(indeksler["only"])] = yedek
        data.append([en, tr, *picks])
    out.mkdir(parents=True, exist_ok=True)
    for i in range(10):
        (out / f"kelimeler-{i}.json").write_text(
            json.dumps(data[i * 1000:(i + 1) * 1000], ensure_ascii=False, separators=(",", ":")) + "\n",
            encoding="utf-8",
        )
    print(f"{len(data)} İngilizce/Türkçe giriş; 10 bölüm.")


if __name__ == "__main__":
    frekans, sozluk, hedef = map(Path, sys.argv[1:])
    build(checked(frekans, FREQUENCY_SHA), checked(sozluk, WIKTIONARY_SHA), hedef)
