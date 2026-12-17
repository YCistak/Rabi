#!/usr/bin/env python3
"""FrequencyWords 2018 + Open English WordNet 2024 → 10.000 oyun girdisi."""
import gzip
import hashlib
import json
import random
import re
import sys
from collections import defaultdict
from pathlib import Path
from xml.etree import ElementTree

FREQUENCY_SHA = "5351ff405b1126ef555791dd4d9798a48e3e9a501a9fc481a9da957752cfb458"
WORDNET_SHA = "e1f633b0a93758cae34ea27c44c4dad310a8af2467b155f99dd6673af697e875"
WORD = re.compile(r"[a-z]{2,23}\Z")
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
LABELLED = re.compile(r"^\([^)]{1,75}\)")
TOKEN = re.compile(r"[a-z]+")
STOP = set(("you the to it and that of is in what we me this he for my on your do was not no are "
            "don an be can all as so up out am if did at its him her they with them these those "
            "were had has who which whose does why when than then been there will shall would "
            "should could must may might their our us oh ah yeah uh eh ll ve ain aa ad al").split())
# Özellikle ilk turlarda sık görülen kelimeler için elle yazılmış gündelik anlam.
GUNDELİK = {
    "have": ("own something or hold it as yours", "v"),
    "know": ("be aware of something or have learned it before", "v"),
    "just": ("a very short time before the present moment", "r"),
    "here": ("in the place where the speaker is now", "r"),
    "like": ("enjoy someone or something, or find them pleasant", "v"),
    "get": ("receive or obtain something that you did not have before", "v"),
    "go": ("move or travel from one place to another", "v"),
    "right": ("on the side opposite to the left", "a"),
    "about": ("on the subject of a particular thing", "r"),
    "now": ("at the present moment, not in the past or future", "r"),
    "think": ("use your mind to form an idea or opinion", "v"),
    "good": ("of a high quality or better than average", "a"),
    "see": ("notice something by using your eyes", "v"),
    "well": ("in a way that is successful or satisfactory", "r"),
    "want": ("feel that you would be pleased to have or do something", "v"),
    "come": ("move toward the place where another person is", "v"),
    "look": ("direct your eyes toward someone or something", "v"),
    "time": ("what seconds, minutes and hours measure", "n"),
    "make": ("create or produce something that did not exist before", "v"),
    "take": ("carry or move someone or something to another place", "v"),
    "back": ("the part of the body between the shoulders and the hips", "n"),
    "way": ("a method of doing or achieving something", "n"),
    "tell": ("give someone information by speaking to them", "v"),
    "work": ("do a job or activity that takes effort", "v"),
    "give": ("let another person have something that belongs to you", "v"),
    "day": ("a period of twenty-four hours", "n"),
    "people": ("human beings considered together as a group", "n"),
    "life": ("the period between the birth and death of a living thing", "n"),
    "home": ("the place where someone lives", "n"),
    "friend": ("a person you know well and enjoy spending time with", "n"),
    "help": ("make it easier for someone to do something", "v"),
    "feel": ("experience an emotion or a physical sensation", "v"),
    "put": ("move something to a particular position and leave it there", "v"),
    "need": ("require something because it is necessary", "v"),
    "really": ("in fact, rather than only apparently", "r"),
    "mean": ("express or stand for a particular idea", "v"),
    "believe": ("think that something is true even without proof", "v"),
    "find": ("discover something by looking or by chance", "v"),
    "thought": ("an idea or opinion formed in the mind", "n"),
    "ask": ("say a question because you want an answer", "v"),
    "let": ("allow someone to do something", "v"),
    "talk": ("exchange ideas or information by speaking", "v"),
    "love": ("feel a deep affection for someone", "v"),
    "great": ("very good or impressive in quality", "a"),
    "little": ("small in size or amount", "a"),
    "big": ("large in size or amount", "a"),
    "another": ("one more person or thing of the same kind", "a"),
}



def root(word):
    # Yanıta çok benzeyen çekimleri ve seçenekleri ele.
    return re.sub(r"(?:ingly|ing|edly|ed|ies|es|s|ly)$", "", word) if len(word) >= 5 else word


def words(text):
    return TOKEN.findall(text.lower())


def checked(path, digest):
    if hashlib.sha256(path.read_bytes()).hexdigest() != digest:
        raise SystemExit(f"Kaynak özeti beklenen sürümle uyuşmuyor: {path}")
    return path


def build(freq, wordnet, out):
    frequency = [row.split()[0] for row in freq.read_text(encoding="utf-8").splitlines()]
    wanted = {w for w in frequency if WORD.fullmatch(w) and w not in STOP and not BLOCK.search(w)}
    with gzip.open(wordnet, "rb") as stream:
        lex = ElementTree.parse(stream).find("Lexicon")
    synsets = {}
    for syn in lex.findall("Synset"):
        text = syn.findtext("Definition", "").strip()
        if (38 <= len(text) <= 135 and not BLOCK.search(text) and not LABELLED.match(text)
                and len(words(text)) >= 6):
            synsets[syn.get("id")] = text
    senses = defaultdict(list)
    for entry in lex.findall("LexicalEntry"):
        lemma = entry.find("Lemma")
        word, pos = lemma.get("writtenForm"), lemma.get("partOfSpeech")
        if word in wanted and pos in {"n", "v", "a", "r", "s"}:
            senses[word] += [(s.get("synset"), "a" if pos == "s" else pos) for s in entry.findall("Sense")]
    sense_sets = {word: {s for s, _ in entries} for word, entries in senses.items()}
    selected, seen, seen_clues = [], set(), set()
    for word in frequency:
        if word in seen or word not in wanted:
            continue
        entries = senses.get(word, ())
        if word in GUNDELİK:
            clue, pos = GUNDELİK[word]
            selected.append((word, clue, pos))
            seen.add(word)
            seen_clues.add(clue.casefold())
        else:
            for syn, pos in entries:
                clue = synsets.get(syn)
                if (clue and clue.casefold() not in seen_clues
                        and not any(root(w) == root(word) or (len(word) >= 5 and word in w) for w in words(clue))):
                    selected.append((word, clue, pos))
                    seen.add(word)
                    seen_clues.add(clue.casefold())
                    break
        if len(selected) == 10_000:
            break
    assert len(selected) == 10_000, len(selected)
    assert len({clue.casefold() for _, clue, _ in selected}) == len(selected)
    # Her ipucu için aynı türden, yakın sıklıkta ve ortak sözlük anlamı olmayan seçenekler.
    by_pos = defaultdict(list)
    for i, (_, _, pos) in enumerate(selected):
        by_pos[pos].append(i)
    offsets = {i: p for indexes in by_pos.values() for p, i in enumerate(indexes)}
    rng = random.Random(20241217)
    data = []
    for i, (word, clue, pos) in enumerate(selected):
        offset = offsets[i]
        candidates = by_pos[pos][max(0, offset - 60):offset + 61]
        rng.shuffle(candidates)
        excluded = {root(w) for w in words(clue)} | {root(word)}
        distractors = []
        for j in candidates:
            option = selected[j][0]
            stem = root(option)
            if stem not in excluded and not sense_sets.get(word, set()) & sense_sets.get(option, set()):
                distractors.append(option)
                excluded.add(stem)
                if len(distractors) == 3:
                    break
        assert len(distractors) == 3, word
        data.append([word, clue, *distractors])
    out.mkdir(parents=True, exist_ok=True)
    for i in range(10):
        (out / f"kelimeler-{i}.json").write_text(
            json.dumps(data[i * 1000:(i + 1) * 1000], ensure_ascii=False, separators=(",", ":")) + "\n",
            encoding="utf-8",
        )
    print(f"{len(data)} benzersiz kelime; 10 dosya.")


if __name__ == "__main__":
    frekans, sozluk, hedef = map(Path, sys.argv[1:])
    build(checked(frekans, FREQUENCY_SHA), checked(sozluk, WORDNET_SHA), hedef)
