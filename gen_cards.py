import json
from lp_data import CATS, CARDS
from lp_extra import NEW_CATS, EXTRA
# per kaart: minuten, plek (i=binnen o=buiten x=beide), energie 1-3, zin (r=rust a=bewegen s=mensen m=maken v=spanning), moment (''/o=ochtend/a=middag-avond)
T = """20 i 1 r|30 i 1 r|5 i 1 r a|15 o 1 r o|240 x 1 r|120 i 1 r|120 i 1 r|30 i 1 r|10 i 1 r|30 i 1 r
150 x 2 m|240 x 2 v|120 i 3 v|60 i 2 m|60 i 2 m|90 o 2 a|90 o 1 r a|30 i 1 s|60 o 2 v a|120 i 2 m
30 i 1 s|60 o 2 s|120 i 2 m|180 o 2 v|180 x 2 s a|240 i 1 r|180 x 2 s a|180 i 2 m|15 i 1 s|1440 x 2 v
20 i 1 s|120 x 1 s|20 i 1 s|30 i 1 s|120 x 2 s|30 i 1 s|60 i 1 r|180 i 2 s a|60 x 2 s|120 x 2 m
90 i 3 a|180 x 2 s|180 i 2 m|240 o 3 v|120 i 2 m a|10 x 2 s|120 i 2 m|30 o 2 s|180 i 2 s a|240 i 2 v
45 o 2 a|150 o 3 a|60 o 2 r o|1 i 2 a|60 o 1 r|90 i 3 a|60 i 3 a|60 o 2 a|120 i 3 a|240 o 3 v
480 o 3 v|120 o 3 v|240 o 2 v|120 i 3 v|120 i 3 v|240 o 3 v|120 o 3 v|60 i 2 v|240 o 3 v|90 i 1 m
240 i 2 m|240 i 2 m|15 i 1 m|120 i 2 m|10 i 1 m|180 i 2 m|120 x 2 m|15 i 1 m|60 i 1 m|240 i 2 m
90 i 1 v|60 x 2 v|180 i 3 v a|480 x 2 v|90 o 2 v|90 i 1 v|15 i 3 v|60 x 2 s|120 i 2 v|1440 x 2 v
60 i 1 r|90 o 2 r|60 i 1 r|120 x 2 m|30 i 1 s|30 i 1 r|90 i 1 r|120 i 1 r a|45 i 1 r|90 i 2 m"""
tags = [t.split() for line in T.split("\n") for t in line.split("|")]
assert len(tags) == 100
BUD = {"gratis": 0, "tot €25": 1, "tot €75": 2, "€75+": 3, "wisselt": 1}
cats = [{"id": k, "naam": n, "sub": s} for k, n, s in CATS + NEW_CATS]
cards = []
for i, (c, t) in enumerate(zip(CARDS, tags)):
    cards.append({"nr": i + 1, "cat": c[0], "titel": c[1], "opdracht": c[2], "duur": c[3], "budget": c[4], "nodig": c[5],
                  "min": int(t[0]), "plek": t[1], "energie": int(t[2]), "zin": t[3], "moment": t[4] if len(t) > 4 else "",
                  "budgetNiv": BUD[c[4]]})
for line in [l for l in EXTRA.strip().split("\n") if l.strip()]:
    cat, titel, opdracht, duur, budget, nodig, t = line.split("|")
    t = t.split()
    assert cat in {c["id"] for c in cats}, line
    cards.append({"nr": len(cards) + 1, "cat": cat, "titel": titel, "opdracht": opdracht, "duur": duur, "budget": budget, "nodig": nodig,
                  "min": int(t[0]), "plek": t[1], "energie": int(t[2]), "zin": t[3], "moment": t[4] if len(t) > 4 else "",
                  "budgetNiv": BUD[budget]})
assert len({c["titel"] for c in cards}) == len(cards), "dubbele titel"
open("cards.js", "w").write("// Gegenereerd door gen_cards.py\nexport const CATS = " + json.dumps(cats, ensure_ascii=False) +
    ";\n\nexport const CARDS = " + json.dumps(cards, ensure_ascii=False, indent=0) + ";\n")
print("ok", len(cards), "kaarten,", sum(1 for c in cards if c["plek"] == "o"), "buiten")
