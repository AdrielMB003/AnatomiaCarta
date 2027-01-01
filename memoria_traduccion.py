#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
memoria_traduccion.py  (prueba de traducción no oficial al español)

Arma una «memoria de traducción» con los textos OFICIALES en español: en «All Cards» de Scryfall,
cada impresión en español trae el texto oficial en inglés (oracle_text) y el impreso en español
(printed_text). Alineando renglón por renglón se aprende cómo se tradujo oficialmente cada frase.

Después mide cuánto del texto de las cartas que NO tienen versión en español se podría traducir:
  1. frase idéntica ya traducida oficialmente (con el nombre de la carta como comodín);
  2. la misma frase con otros números o símbolos de maná («Draw two cards» / «Draw three cards»);
  3. renglones que son solo una lista de palabras clave («Flying, haste»), con el glosario oficial.
Lo demás quedaría en inglés. El resultado es un informe (informe_traduccion.txt) para decidir
si vale la pena mostrar la traducción en la página. También deja traduccion_es.json, el archivo que usa la página.

Uso:
    python memoria_traduccion.py --archivo all-cards.descarga     # usa All Cards ya descargado
    python memoria_traduccion.py                                   # lo descarga (unos 2 GB)
Solo usa la biblioteca estándar de Python 3.8+.
"""
import argparse
import collections
import datetime
import json
import os
import random
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))   # el generador está en la misma carpeta
from generar_indice_disenos import descargar_masivos, leer_tarjetas  # noqa: E402

NUM_EN = {"two": 2, "three": 3, "four": 4, "five": 5, "six": 6, "seven": 7, "eight": 8, "nine": 9, "ten": 10,
          "eleven": 11, "twelve": 12, "thirteen": 13, "fifteen": 15, "twenty": 20}
NUM_ES = {"dos": 2, "tres": 3, "cuatro": 4, "cinco": 5, "seis": 6, "siete": 7, "ocho": 8, "nueve": 9, "diez": 10,
          "once": 11, "doce": 12, "trece": 13, "quince": 15, "veinte": 20}
ES_DE = {v: k for k, v in NUM_ES.items()}
# Valores que pueden cambiar entre cartas con la misma frase: símbolos ({G}, {2}), números sueltos, +N/+N y números en palabras (desde dos).
VALOR = re.compile(r"\{[^}]+\}|[+\-−]?\d+/[+\-−]?\d+|(?<![\w{])\d+(?![\w}])|\b(?:%s)\b" % "|".join(list(NUM_EN) + list(NUM_ES)), re.I)
RECORD = re.compile(r"\s*\([^()]*\)")
# A · cartas de juego «normales»: impresas en papel, fuera de sets humorísticos, digitales y variantes de juego
NO_NORMAL_SET = {"funny", "memorabilia", "minigame", "alchemy", "token", "vanguard", "planechase", "archenemy", "treasure_chest"}
NO_NORMAL_LAYOUT = {"token", "double_faced_token", "emblem", "planar", "scheme", "vanguard", "art_series", "augment", "host", "reversible_card"}
# B · «this creature» y compañía: su forma moderna en español (género: f/m)
ESTE = {"creature": ("esta criatura", "f"), "artifact": ("este artefacto", "m"), "enchantment": ("este encantamiento", "m"),
        "land": ("esta tierra", "f"), "permanent": ("este permanente", "m"), "spell": ("este hechizo", "m"), "card": ("esta carta", "f"),
        "token": ("esta ficha", "f"), "aura": ("esta Aura", "f"), "equipment": ("este Equipo", "m"), "vehicle": ("este Vehículo", "m"),
        "planeswalker": ("este planeswalker", "m"), "battle": ("esta batalla", "f"), "saga": ("esta saga", "f"), "class": ("esta clase", "f"),
        "room": ("esta habitación", "f"), "case": ("este caso", "m"), "siege": ("este asedio", "m"), "mount": ("esta montura", "f"),
        "spacecraft": ("esta nave", "f"), "planet": ("este planeta", "m")}
THIS = re.compile(r"\bthis (%s)\b" % "|".join(ESTE), re.I)
ART_NOMBRE = re.compile(r"\b(?:(del|al)|([EeLl]l|[Ll]a|[Ll]os|[Ll]as)) CARDNAME\b|CARDNAME")
# Participios más comunes, para concordar el género cuando cambia el sujeto («El CARDNAME entra girado» -> «Esta tierra entra girada»)
PART = ["girad", "bloquead", "destruid", "exiliad", "enderezad", "sacrificad", "devuelt", "descartad", "revelad", "lanzad",
        "equipad", "encantad", "atacad", "elegid", "controlad", "puest", "apartad", "volteado", "transformad"]
RECIENTE = "2009-07-01"
ORACION = re.compile(r"(?<=[.!?])\s+(?=[A-ZÁÉÍÓÚÑ¿¡{])")
# Renglón que es solo una lista de palabras clave: «Flying, first strike» (en inglés sin punto) / «Vuela, dañar primero.»
# Cada palabra clave tiene a lo sumo tres palabras (cuatro en español), para no confundirla con una oración.
_K = r"[A-Za-zÁÉÍÓÚÜÑáéíóúüñ'-]+(?: [A-Za-zÁÉÍÓÚÜÑáéíóúüñ'-]+){0,%d}"
LISTA_EN = re.compile(r"^%s(?:, %s)*$" % (_K % 2, _K % 2))
LISTA_ES = re.compile(r"^%s(?:, %s)*\.?$" % (_K % 3, _K % 3))


# Mecánicas en inglés (para la página en inglés): la explicación sale del texto recordatorio del texto oficial en inglés.
# El tramo de la palabra clave va desde ella hasta el primer «(», «;», «, » o «. » («Ward {2}», «Ward—Pay 3 life», «scry 2»).
# La página (index.html, mecEn) usa las mismas reglas para encontrar el tramo en la carta que muestra.
EN_DE = {v: k for k, v in NUM_EN.items()}
EN_DE[1] = "one"
CORTE_MEC = re.compile(r"\s*(?:\(|;|, |\. |$)")


def tramo_mec(linea, i):
    t = linea[i:]
    m = CORTE_MEC.search(t)
    return t[:m.start()].rstrip(". ").strip()


def pos_clave(linea, k):
    """Posiciones de la palabra clave en el renglón (sin distinguir mayúsculas, palabra entera)."""
    return [m.start() for m in re.finditer(r"(?<![A-Za-z])%s(?![A-Za-z])" % re.escape(k), linea, re.I)]


def empieza_clave(linea, k):
    """El renglón empieza con la palabra clave entera: «equip {2}» sí, «equipped creature …» no."""
    return linea.startswith(k) and not re.match(r"[a-z]", linea[len(k):])


def con_valores_en(t, ve):
    """Como con_valores, para el recordatorio en inglés: «Fading 3 (… with three fade counters …)» -> «… with <1>ʷ fade counters …».
    Un valor que no aparece queda sin marcador: «Flashback {2}{G} (… for its flashback cost …)» no lo nombra y vale para todos.
    Entre las plantillas de una forma se prefiere la que lleva todos sus marcadores (así «Afterlife 1 … a 1/1 token» no le
    gana a «Afterlife 2 … <1>ʷ 1/1 tokens»), y el tramo que no sale bien de ella se guarda tal cual."""
    for i, (tipo, v) in enumerate(ve):
        marca = "<%d>" % (i + 1)
        num = v if tipo == "n" else (int(v) if str(v).isdigit() else None)
        if num is None:
            t = t.replace(v, marca)
            continue
        suelto = r"(?<![\w<+\-−/])%d(?![\w>/])" % num
        pt = r"([+\-−])%d/([+\-−])%d(?![\w])" % (num, num)
        hecho = False
        if re.search(pt, t):
            t, hecho = re.sub(pt, lambda m: "%s%s/%s%s" % (m.group(1), marca, m.group(2), marca), t), True
        if re.search(suelto, t):
            t, hecho = re.sub(suelto, marca, t), True
        if not hecho and EN_DE.get(num) and re.search(r"\b%s\b" % EN_DE[num], t, re.I):
            t, hecho = re.sub(r"\b%s\b" % EN_DE[num], marca + "ʷ", t, flags=re.I), True
    return t


def llenar_en(t, ve):
    """Inverso de con_valores_en (la página hace lo mismo en llenarV)."""
    def f(m):
        i = int(m.group(1)) - 1
        if i >= len(ve):
            return m.group(0)
        tipo, v = ve[i]
        num = v if tipo == "n" else (int(v) if str(v).isdigit() else None)
        if m.group(2):
            return EN_DE.get(num, str(num)) if num is not None else str(v)
        return str(num) if num is not None else str(v)
    out = re.sub(r"<(\d+)>(ʷ?)", f, t)
    return None if re.search(r"<\d+>", out) else out


def recordatorio_en(raw, kws):
    """Renglón del texto oficial con un único texto recordatorio: (palabra clave, tramo, recordatorio) o None.
    El recordatorio es de la última palabra clave de la carta antes del paréntesis, y se acepta solo si es de ella:
    o la nombra («(To venture into the dungeon, …)», «(Any creatures with banding …)»), o la palabra clave abre el
    renglón o sigue a «; »/«, », termina justo antes del paréntesis y no hay otras palabras clave antes (en
    «First strike, forestwalk, vigilance (…)» el recordatorio es de las tres; en «… with flying. (He loses …)», de otra cosa).
    La página (yaExplica) usa la misma regla."""
    recs = re.findall(r"\(([^()]*)\)", raw)
    if len(recs) != 1:
        return None
    antes = raw[:raw.index("(")]
    occ = [(p, K) for K in kws for p in pos_clave(antes, K)]
    if not occ:
        return None
    p, K = max(occ, key=lambda x: x[0])
    tramo = tramo_mec(antes, p)
    if not tramo:
        return None
    rec = recs[0].strip()
    menciona = bool(pos_clave(rec, K))
    otras = {k.lower() for _, k in occ} - {K.lower()}
    inicio = p == 0 or re.search(r"[;,] $", antes[:p]) is not None
    al_final = antes.rstrip(". ").lower().endswith(tramo.lower())
    return (K, tramo, rec) if menciona or (inicio and al_final and not otras) else None


def caras(c):
    F = c.get("card_faces")
    if F and any("oracle_text" in f for f in F):
        return F
    return [c]


def sin_recordatorio(t):
    return RECORD.sub("", t).strip()


def nombres_de(nombre):
    """El nombre y, si es legendario con coma («Aragorn, el Unificador»), también su forma corta."""
    out = [nombre] if nombre else []
    if nombre and ", " in nombre:
        out.append(nombre.split(", ")[0])
    return sorted(set(out), key=len, reverse=True)


def con_comodin(t, nombres):
    """Cambia el nombre de la carta por CARDNAME (solo palabras enteras). Sin expresiones regulares: cada carta tiene
    un nombre distinto y compilar una expresión por carta era lo que más tiempo llevaba."""
    for n in nombres:
        if len(n) < 3 or n not in t:
            continue
        out, i, L = [], 0, len(n)
        while True:
            j = t.find(n, i)
            if j < 0:
                out.append(t[i:])
                break
            antes = t[j - 1] if j else " "
            despues = t[j + L] if j + L < len(t) else " "
            if not (antes.isalnum() or antes == "_") and not (despues.isalnum() or despues == "_"):
                out.append(t[i:j] + "CARDNAME")
            else:
                out.append(t[i:j + L])
            i = j + L
        t = "".join(out)
    return t


def valor(tok):
    k = tok.lower()
    return ("n", NUM_EN.get(k, NUM_ES.get(k))) if k in NUM_EN or k in NUM_ES else ("t", tok)


def abstraer(t):
    """«Draw three cards.» -> («Draw <1> cards.», [valor de <1>]). Los valores iguales comparten marcador."""
    vals, out, pos = [], [], 0
    for m in VALOR.finditer(t):
        v = valor(m.group(0))
        if v not in vals:
            vals.append(v)
        out.append(t[pos:m.start()] + "<%d>" % (vals.index(v) + 1))
        pos = m.end()
    out.append(t[pos:])
    return "".join(out), vals


def moderna(en, es):
    """B. Si el inglés dice «this creature» y la traducción oficial usa el nombre de la carta («el CARDNAME»),
    se cambia por la forma moderna («esta criatura»), concordando los participios más comunes."""
    m = THIS.search(en)
    if not m or "CARDNAME" not in es or "CARDNAME" in en:
        return es, False
    if re.search(r"\b[Ll]os CARDNAME\b|\b[Ll]as CARDNAME\b", es):
        return None, False   # el verbo y los pronombres están en plural: no sirve para «esta criatura»
    frase, gen = ESTE[m.group(1).lower()]
    gen_viejo = [None]

    def f(x):
        contr, art = x.group(1), x.group(2)
        if art:
            gen_viejo[0] = gen_viejo[0] or ("f" if art.lower() in ("la", "las") else "m")
        inicio = x.start() == 0 or es[:x.start()].rstrip().endswith((".", ":", "—"))
        p = ("de " if contr == "del" else "a " if contr == "al" else "") + frase
        return p[:1].upper() + p[1:] if inicio and not contr else p
    out = ART_NOMBRE.sub(f, es)
    if gen_viejo[0] and gen_viejo[0] != gen:
        a, b = ("o", "a") if gen == "f" else ("a", "o")
        for raiz in PART:
            r = raiz[:-1] if raiz.endswith(("o", "a")) else raiz
            out = re.sub(r"\b%s%s(s?)\b" % (re.escape(r), a), lambda y: r + b + y.group(1), out)
    return out, True


def sin_reserva(es):
    """Desde Ixalan (2017) las reglas no nombran la reserva de maná: «Agrega {G} a tu reserva de maná.» -> «Agrega {G}.»"""
    return re.sub(r" (?:a|en) tu reserva de maná", "", es)


# Palabras muy frecuentes en cada idioma, para descubrir «traducciones» que en realidad están en inglés (errores de los datos)
EN_W = {"the", "this", "your", "you", "target", "creature", "card", "until", "turn", "draw", "each", "of", "to", "with", "on", "gets", "sacrifice", "add"}
ES_W = {"la", "el", "de", "las", "los", "una", "un", "tu", "objetivo", "criatura", "hasta", "turno", "roba", "cada", "con", "sobre", "obtiene", "que", "y", "agrega", "sacrificar"}


def parece_ingles(en, es):
    if es.strip() == en.strip():
        return True
    w = re.findall(r"[a-záéíóúüñ]+", es.lower())
    return sum(x in EN_W for x in w) >= 2 and not any(x in ES_W for x in w)


def pulir(en, es, est):
    """Pone al día la terminología de traducciones oficiales viejas, solo cuando el inglés actual lo confirma."""
    o = es
    # «enters» (2024): «Cuando esta criatura entre al campo de batalla» / «entre en juego» -> «Cuando esta criatura entre»
    if re.search(r"\benters?\b(?! the battlefield)", en):
        es = re.sub(r"\b(entre|entra|entran|entren) (?:al campo de batalla|en juego)\b", r"\1", es)
    # «en juego» (antes de 2009) -> «en el campo de batalla»
    es = re.sub(r"\ben juego\b", "en el campo de batalla", es)
    # «any target» (2018): «la criatura o jugador objetivo» -> «cualquier objetivo»
    if "any target" in en:
        es = re.sub(r"\b(?:a )?(?:la |una )?criatura o (?:al |el |un )?jugador objetivo", lambda m: ("a " if m.group(0).startswith("a ") else "") + "cualquier objetivo", es)
    # Con el nombre en inglés no va artículo: «La CARDNAME hace…» -> «CARDNAME hace…»
    if "CARDNAME" in en:
        es = re.sub(r"\bdel CARDNAME\b", "de CARDNAME", es)
        es = re.sub(r"\bal CARDNAME\b", "a CARDNAME", es)
        es = re.sub(r"\b(?:[Ee]l|[Ll]a|[Ll]os|[Ll]as) CARDNAME\b", "CARDNAME", es)
    if es != o:
        est["pulidas"] += 1
    return es


def con_valores(t, ve):
    """Pone marcadores en el texto en español para los valores del renglón inglés («Fading 3» -> «Desvanecimiento <1>.
    (… con <1>ʷ contadores …)»; ʷ = el número va en palabra). Devuelve None si algún valor no aparece."""
    for i, (tipo, v) in enumerate(ve):
        marca = "<%d>" % (i + 1)
        num = v if tipo == "n" else (int(v) if str(v).isdigit() else None)
        if tipo == "t" and v in t and not str(v).isdigit():
            t = t.replace(v, marca)
        elif num is not None and re.search(r"(?<![\w<])%d(?![\w>])" % num, t):
            t = re.sub(r"(?<![\w<])%d(?![\w>])" % num, marca, t)
        elif num is not None and ES_DE.get(num) and re.search(r"\b%s\b" % ES_DE[num], t, re.I):
            t = re.sub(r"\b%s\b" % ES_DE[num], marca + "ʷ", t, flags=re.I)
        else:
            return None
    return t


def llenar(t, ve):
    """Inverso de con_valores, con los valores de otra carta."""
    if t is None:
        return None
    def f(m):
        i = int(m.group(1)) - 1
        if i >= len(ve):
            return m.group(0)
        tipo, v = ve[i]
        num = v if tipo == "n" else (int(v) if str(v).isdigit() else None)
        if m.group(2):
            return ES_DE.get(num, str(num)) if num is not None else str(v)
        return str(num) if num is not None else str(v)
    out = re.sub(r"<(\d+)>(ʷ?)", f, t)
    return None if re.search(r"<\d+>", out) else out


def rellenar(plantilla_es, vals, palabra):
    """Pone en la plantilla en español los valores de la carta; los números en palabra salen en español."""
    def f(m):
        i = int(m.group(1)) - 1
        if i >= len(vals):
            return m.group(0)
        tipo, v = vals[i]
        if tipo == "n":
            return ES_DE.get(v, str(v)) if palabra.get(i) else str(v)
        return v
    return re.sub(r"<(\d+)>", f, plantilla_es)


class Memoria:
    def __init__(self):
        self.exacta = collections.defaultdict(collections.Counter)      # frase en inglés -> frases en español
        self.plantilla = collections.defaultdict(collections.Counter)   # plantilla en inglés -> plantilla en español
        self.palabra = {}                                               # plantilla -> qué marcadores eran números en palabra en español
        self.clave = collections.defaultdict(collections.Counter)       # palabra clave -> traducción
        self.fecha = {}                                                 # traducción -> fecha más reciente vista
        self.oracle_es = set()                                          # cartas (oracle_id) con texto impreso en español
        self.oracle_en = {}                                             # oracle_id -> (nombre, renglones en inglés)
        self.normal = set()                                             # A: oracle_id con alguna impresión de juego normal
        self.edhrec = {}                                                # oracle_id -> puesto en el ranking de EDHREC (más bajo = más jugada)
        self.oracion = collections.defaultdict(collections.Counter)     # C: oración en inglés -> oración en español
        self.tipo = collections.defaultdict(collections.Counter)        # línea de tipo en inglés -> la impresa en español
        self.mec = collections.defaultdict(collections.Counter)         # palabra clave -> (renglón inglés, nombre, recordatorio) en español
        self.mec_acc = collections.defaultdict(collections.Counter)     # acción clave dentro de una oración («Investigate») -> recordatorio
        self.est = collections.Counter()
        self.imp_en = {}                                                # «edición|número» de cada impresión en inglés -> nombre (para las imágenes)
        self.mec_en = collections.defaultdict(lambda: collections.defaultdict(collections.Counter))   # palabra clave -> forma -> recordatorio con marcadores
        self.mec_en_x = collections.defaultdict(collections.Counter)    # tramo exacto («afterlife 1») -> recordatorio (cuando no sirve como plantilla)
        self.kw_en = collections.Counter()                              # palabra clave -> cartas en inglés que la tienen
        self.tramo_en = collections.defaultdict(collections.Counter)    # tramo tal cual («Fading 1») -> recordatorio (para revisar las plantillas)

    def agregar(self, c):
        if c.get("layout") in ("art_series",):
            return
        oid = c.get("oracle_id") or (c.get("card_faces") or [{}])[0].get("oracle_id")
        lang = c.get("lang")
        F = caras(c)
        if lang == "en" and c.get("set") and c.get("collector_number"):
            self.imp_en[c["set"].lower() + "|" + str(c["collector_number"]).lower()] = c.get("name")
        if oid and isinstance(c.get("edhrec_rank"), int) and c["edhrec_rank"] < self.edhrec.get(oid, 10 ** 9):
            self.edhrec[oid] = c["edhrec_rank"]
        if lang == "en" and oid and not c.get("digital") and "paper" in (c.get("games") or ["paper"]) \
                and c.get("set_type") not in NO_NORMAL_SET and c.get("layout") not in NO_NORMAL_LAYOUT \
                and c.get("border_color") not in ("silver", "gold"):
            self.normal.add(oid)
        if lang == "en" and oid and oid not in self.oracle_en:
            porcara, tipos, nomc = [], [], []
            for f in F:
                nomc.append(f.get("name") or c.get("name"))
                tipos.append(f.get("type_line") or (c.get("type_line") if len(F) == 1 else "") or "")
                nombres = nombres_de(f.get("name")) + nombres_de(c.get("name"))
                porcara.append([con_comodin(l, nombres) for l in (sin_recordatorio(x) for x in (f.get("oracle_text") or "").split("\n")) if l])
            self.oracle_en[oid] = (c.get("name"), porcara, tipos, list(c.get("keywords") or []), nomc)
            self.aprender_en(F, list(c.get("keywords") or []))
        if lang != "es":
            return
        if not any(f.get("printed_text") for f in F):
            self.est["es_sin_texto"] += 1
            return
        self.est["es_con_texto"] += 1
        if oid:
            self.oracle_es.add(oid)
        fecha = c.get("released_at", "")
        for f in (c.get("card_faces") or [c]):
            te, ts = f.get("type_line"), f.get("printed_type_line")
            if te and ts:
                self.tipo[te][ts] += 1
                self.fecha[(te, ts)] = max(self.fecha.get((te, ts), ""), fecha)
        for f in F:
            eraw = [l for l in (f.get("oracle_text") or "").split("\n") if sin_recordatorio(l)]
            sraw = [l for l in (f.get("printed_text") or "").split("\n") if sin_recordatorio(l)]
            en, es = [sin_recordatorio(l) for l in eraw], [sin_recordatorio(l) for l in sraw]
            if not en:
                continue
            if len(en) != len(es):
                self.est["caras_desalineadas"] += 1
                continue
            self.est["caras_alineadas"] += 1
            ne = nombres_de(f.get("name")) + nombres_de(c.get("name"))
            ns = nombres_de(f.get("printed_name")) + nombres_de(c.get("printed_name"))
            for le, ls, lsr, ler in zip(en, es, sraw, eraw):
                le, ls = con_comodin(le, ne), con_comodin(ls, ns)
                self.aprender_mecanica(c.get("keywords") or [], le, con_comodin(lsr, ns), fecha, ler)
                self.est["pares"] += 1
                self.exacta[le][ls] += 1
                self.fecha[(le, ls)] = max(self.fecha.get((le, ls), ""), fecha)
                oe, os_ = ORACION.split(le), ORACION.split(ls)
                if len(oe) == len(os_):   # C: también se aprende oración por oración
                    for x, y in zip(oe, os_):
                        self.oracion[x][y] += 1
                        self.fecha[(x, y)] = max(self.fecha.get((x, y), ""), fecha)
                pe, ve = abstraer(le)
                ps, vs = abstraer(ls)
                if ve and sorted(map(str, ve)) == sorted(map(str, vs)):
                    # los marcadores del español se renumeran según el orden del inglés
                    mapa = {i + 1: ve.index(v) + 1 for i, v in enumerate(vs)}
                    ps2 = re.sub(r"<(\d+)>", lambda m: "<%d>" % mapa[int(m.group(1))], ps)
                    self.plantilla[pe][ps2] += 1
                    self.fecha[(pe, ps2)] = max(self.fecha.get((pe, ps2), ""), fecha)
                    self.palabra[(pe, ps2)] = {ve.index(v) for v in vs if v[0] == "n" and re.search(r"\b(%s)\b" % "|".join(NUM_ES), ls, re.I)}
                if LISTA_EN.match(le) and LISTA_ES.match(ls) and "CARDNAME" not in le:
                    a, b = le.rstrip(".").split(", "), ls.rstrip(".").split(", ")
                    if len(a) == len(b):
                        for x, y in zip(a, b):
                            self.clave[x.lower()][y[:1].lower() + y[1:]] += 1
                        self.est["listas_con_punto" if ls.endswith(".") else "listas_sin_punto"] += 1

    def aprender_en(self, F, kws):
        """Del texto oficial en inglés (una vez por carta), la explicación de cada palabra clave que trae su recordatorio."""
        for K in kws:
            self.kw_en[K.lower()] += 1
        if not kws:
            return
        for f in F:
            for raw in (f.get("oracle_text") or "").split("\n"):
                r = recordatorio_en(raw, kws)
                if not r:
                    continue
                K, tramo, rec = r
                pe, ve = abstraer(tramo)
                self.tramo_en[(K.lower(), tramo.lower())][(tramo, rec)] += 1
                plantilla = con_valores_en(rec, ve) if ve else rec
                if plantilla is not None and llenar_en(plantilla, ve) == rec:
                    self.mec_en[K.lower()][pe.lower()][plantilla] += 1
                else:
                    self.mec_en_x[tramo.lower()][rec] += 1

    def mecanicas_en(self):
        """Para mecanicas_en.json: por palabra clave, sus formas («ward <1>», «ward—pay <1> life») con el recordatorio
        más repetido, de la más común a la menos; y los tramos que no sirven como plantilla, tal cual."""
        K = {}
        for k, formas in self.mec_en.items():
            L = sorted(formas.items(), key=lambda kv: (-sum(kv[1].values()), kv[0]))
            def elegida(p, c):   # la que lleva todos los marcadores de la forma; después, la más repetida
                n = len(set(re.findall(r"<(\d+)>", p)))
                return max(c.items(), key=lambda kv: (all("<%d>" % i in kv[0] for i in range(1, n + 1)), kv[1]))[0]
            K[k] = [[p, elegida(p, c)] for p, c in L]
        X = {t: c.most_common(1)[0][0] for t, c in sorted(self.mec_en_x.items())}
        # Si la forma más común no da el texto de un tramo concreto («Fading 1»: «one fade counter», no «one fade counters»),
        # ese tramo se guarda tal cual.
        for (k, tl), c in self.tramo_en.items():
            (tramo, rec), _ = c.most_common(1)[0]
            pe, ve = abstraer(tramo)
            f = next((t for p, t in K.get(k, []) if p == pe.lower()), None)
            if tl not in X and (f is None or llenar_en(f, ve) != rec):
                X[tl] = rec
        X = dict(sorted(X.items()))
        return {"v": 1, "fecha": datetime.date.today().isoformat(), "k": dict(sorted(K.items())), "x": X}

    def aprender_mecanica(self, kws, le, lsr, fecha, ler):
        """Del renglón impreso en español con su texto recordatorio, aprende el nombre y la explicación oficial de la mecánica."""
        # «ler» es el renglón oficial en inglés con su recordatorio: dice de qué mecánica es la explicación. Antes se tomaba la de la
        # primera palabra clave nombrada, aunque el paréntesis fuera de otra cosa («Amenaza» con la explicación de «histórico»).
        recs = re.findall(r"\(([^()]*)\)", lsr)
        if len(recs) != 1 or not kws:
            return
        duena = None
        if "(" in ler:
            r = recordatorio_en(ler, kws)
            if not r:
                return
            duena = r[0].lower()
        rec = re.sub(r"\ben juego\b", "en el campo de batalla", sin_reserva(recs[0].strip()))
        nombre = sin_recordatorio(lsr).rstrip(".").strip()
        low = le.lower()
        for K in kws:
            k = K.lower()
            if duena and k != duena:
                continue
            # «Ascend», «Ward {2}», «Fading 3»: el renglón es solo la palabra clave (no «Equipped creature …» ni «Transform all Humans. …»)
            if empieza_clave(low, k) and tramo_mec(le, 0).lower() == low.rstrip(". ") and "," not in le and ";" not in le:
                pe, ve = abstraer(le)
                nt = con_valores(nombre, ve)
                if nt is None:
                    return
                rt = con_valores(rec, ve) if ve else rec
                clave = (pe, nt, rt)
                self.mec[k][clave] += 1
                self.fecha[("mec", k) + clave] = max(self.fecha.get(("mec", k) + clave, ""), fecha)
                return
            if duena and re.search(r"\b%s\b" % re.escape(k), low):   # acción dentro de una oración: «{4}, {T}: Investigate.»
                self.mec_acc[k][rec] += 1
                return

    def mecanicas(self, kws, renglones, revisadas=None):
        """Para una carta sin versión en español: [palabra clave en inglés, nombre en español, explicación oficial].
        Las revisadas por la comunidad tienen prioridad y llevan un 1 al final. Se puede cargar solo una de las dos partes:
        con solo «nombre» se conserva la explicación aprendida (y si el nombre aprendido ya lo incluye con su coste,
        como «Rebatir {2}», queda ese); con solo «explicacion» se conserva el nombre aprendido."""
        out = []
        for K in kws:
            k, nombre, rec = K.lower(), None, None
            r = (revisadas or {}).get(k) or {}
            rn, rx = (r.get("nombre") or "").strip(), (r.get("explicacion") or "").strip()
            if rn and rx:
                out.append([K, rn, rx, 1])
                continue
            linea = next((l for l in renglones if empieza_clave(l.lower(), k)), None)
            if k in self.mec:
                votos = collections.Counter()
                for o, n in self.mec[k].items():
                    votos[o[2]] += n
                # Una explicación que aparece una sola vez frente a otra repetida es un error de carga («Vuela» con la de Aventura)
                raras = {t for t, n in votos.items() if n == 1 and max(votos.values()) >= 20}
                ops = [o for o, _ in sorted(self.mec[k].items(), key=lambda kv: (self.fecha.get(("mec", k) + kv[0], ""), kv[1]), reverse=True) if o[2] not in raras]
                pe, ve = abstraer(linea) if linea else (None, [])
                igual = [o for o in ops if o[0] == pe]
                sola = [o for o in ops if o[0].lower().rstrip(".") == k]   # la palabra clave sola, sin números ni colores
                if igual:
                    nombre, rec = llenar(igual[0][1], ve), llenar(igual[0][2], ve)
                elif sola:   # también si el renglón sigue con otra cosa («Menace as long as …»): la mecánica es la misma
                    nombre, rec = sola[0][1], sola[0][2]
            if not nombre and k in self.clave:
                n = self.mejor(self.clave[k])
                nombre = n[:1].upper() + n[1:]
            if not nombre and k in self.mec:
                nombre = self.nombre_base(k)
            if not rec and k in self.mec_acc:
                rec = self.mec_acc[k].most_common(1)[0][0]   # la más repetida
            if rn or rx:   # revisada en parte: lo cargado a mano tiene prioridad y lo demás queda como se aprendió
                if rn and not (nombre and nombre.lower().startswith(rn.lower())):
                    nombre = rn
                out.append([K, nombre, rx or rec, 1])
            elif nombre or rec:
                out.append([K, nombre, rec])
        return out

    def nombre_base(self, k):
        """Nombre en español de la palabra clave sin su coste o variante, sacado de sus formas aprendidas:
        «Rebatir {2}», «Rebatir—Pagar 3 vidas» y «Rebatir-Descartar una carta» dan «Rebatir». Sirve cuando la carta
        la nombra dentro de una oración («… tiene rebatir {2}») y no hay una forma igual."""
        c = collections.Counter()
        for (_, nt, _), n in self.mec[k].items():
            b = re.split(r"\s*[—–]\s*|-(?=[A-ZÁÉÍÓÚ])|\s+(?=[{<\d]|X\b)", nt)[0].strip(" .")
            if b and not re.search(r"[{<\d]", b):
                c[b] += n
        return c.most_common(1)[0][0] if c else None

    def opciones(self, contador, clave=None):
        """Traducciones de una frase, de la preferida a la última.
        Con «this …»: primero la que no usa el nombre de la carta y la más reciente.
        Si no: primero las posteriores a julio de 2009 (Magic 2010 cambió la terminología: «en juego» pasó a
        «campo de batalla»), después la más repetida."""
        f = lambda kv: self.fecha.get((clave, kv[0]), "") if clave else ""
        if clave and THIS.search(clave):
            return [k for k, _ in sorted(contador.items(), key=lambda kv: ("CARDNAME" not in kv[0], f(kv), kv[1]), reverse=True)]
        return [k for k, _ in sorted(contador.items(), key=lambda kv: (f(kv) >= RECIENTE, kv[1], f(kv)), reverse=True)]

    def mejor(self, contador, clave=None):
        return self.opciones(contador, clave)[0]

    def una(self, l, tabla):
        """Frase exacta o plantilla, con la forma moderna aplicada. Devuelve (texto, nivel, si se modernizó)."""
        if l in tabla:
            for o in self.opciones(tabla[l], l):
                if parece_ingles(l, o):
                    self.est["en_ingles_descartadas"] += 1
                    continue
                t, mod = moderna(l, sin_reserva(o))
                if t:
                    t = pulir(l, t, self.est)
                    self.est["anteriores_2009"] += self.fecha.get((l, o), "") < RECIENTE
                    return t, 1, mod
                self.est["plural_descartadas"] += 1
        p, v = abstraer(l)
        if v and p in self.plantilla:
            for ps in self.opciones(self.plantilla[p], p):
                if parece_ingles(p, ps):
                    self.est["en_ingles_descartadas"] += 1
                    continue
                t, mod = moderna(l, sin_reserva(rellenar(ps, v, {i: True for i in self.palabra.get((p, ps), set())})))
                if t:
                    t = pulir(l, t, self.est)
                    return t, 2, mod
                self.est["plural_descartadas"] += 1
        return None, None, False

    def preparar_fichas(self):
        """Fichas: casi no tienen impresiones en español con sus datos, así que su tipo sale de la línea oficial de las cartas
        comunes («Creature — Spirit» -> «Criatura — Espíritu») y los subtipos sueltos, de las cartas con un solo subtipo."""
        sub, frente = collections.defaultdict(collections.Counter), collections.defaultdict(collections.Counter)
        for te, cs in self.tipo.items():
            a = te.split(" — ")
            if te.startswith("Token ") or len(a) > 2:
                continue
            for ts, n in cs.items():
                b = re.split(r"\s+[—–-]\s+", ts.strip())
                if len(b) != len(a) or ts == te:
                    continue
                frente[a[0]][b[0]] += n
                if len(a) == 2 and " " not in a[1]:
                    sub[a[1]][b[1]] += n
        self.sub = {k: c.most_common(1)[0][0] for k, c in sub.items()}
        self.frente = {k: c.most_common(1)[0][0] for k, c in frente.items()}

    def tipo_ficha(self, t):
        """«Token Creature — Spirit» -> «Criatura ficha — Espíritu» (el orden de las fichas impresas en español: «Artefacto ficha»).
        None si falta alguna parte: nunca se arma con palabras adivinadas."""
        base = t.replace("Token ", "", 1)
        a = base.split(" — ")
        f = self.frente.get(a[0])
        if not f or len(a) > 2:
            return None
        if len(a) == 1:
            return f + " ficha"
        cs = self.tipo.get(base)
        s = None
        if cs:
            # los subtipos de la línea oficial que más se repite («Human Soldier» -> «Soldado humano»)
            b = re.split(r"\s+[—–-]\s+", cs.most_common(1)[0][0].strip())
            s = b[1] if len(b) == 2 and not parece_ingles(base, cs.most_common(1)[0][0]) else None
        s = s or self.sub.get(a[1])
        return f + " ficha — " + s if s else None

    def nombre_ficha(self, nombre, t):
        """El nombre de una ficha es su tipo de criatura o de artefacto («Spirit» -> «Espíritu»). Las fichas con nombre propio quedan igual."""
        a = t.split(" — ")
        if len(a) != 2 or not nombre:
            return None
        if nombre == a[1]:
            e = self.tipo_ficha(t)
            return e.split(" — ")[1] if e else None
        return self.sub.get(nombre) if nombre in a[1].split() else None

    def traducir(self, l):
        """Devuelve (traducción, nivel) o (None, None). Niveles: 1 exacta, 2 plantilla, 3 palabras clave, 4 oración por oración."""
        t, n, mod = self.una(l, self.exacta)
        if t:
            self.est["modernizadas"] += mod
            return t, n
        if LISTA_EN.match(l) and "CARDNAME" not in l:
            a = l.rstrip(".").split(", ")
            if all(x.lower() in self.clave for x in a):
                t = ", ".join(self.mejor(self.clave[x.lower()]) for x in a)
                punto = "." if self.est["listas_con_punto"] >= self.est["listas_sin_punto"] else ""
                return t[:1].upper() + t[1:] + punto, 3
        partes = ORACION.split(l)
        if len(partes) > 1:   # C: si el renglón entero no está, cada oración por su cuenta
            out = []
            for o in partes:
                t, n, mod = self.una(o, self.oracion)
                if not t:
                    t, n, mod = self.una(o, self.exacta)
                if not t:
                    return None, None
                self.est["modernizadas"] += mod
                out.append(t)
            return " ".join(out), 4
        return None, None


def main():
    ap = argparse.ArgumentParser(description="Prueba de traducción no oficial: memoria con los textos oficiales en español e informe de cobertura.")
    ap.add_argument("--archivo", help="All Cards ya descargado (.json, .jsonl o .jsonl.gz)")
    ap.add_argument("--informe", default=os.path.join(os.path.dirname(os.path.abspath(__file__)), "informe_traduccion.txt"))
    ap.add_argument("--memoria", default=os.path.join(os.path.dirname(os.path.abspath(__file__)), "traduccion_es.json"))
    ap.add_argument("--revisadas", default=os.path.join(os.path.dirname(os.path.abspath(__file__)), "traducciones_revisadas.json"),
                    help="traducciones revisadas a mano (sugeridas por la comunidad); tienen prioridad")
    ap.add_argument("--mecanicas-en", default=os.path.join(os.path.dirname(os.path.abspath(__file__)), "mecanicas_en.json"),
                    help="explicación en inglés de las palabras clave, para la página en inglés")
    ap.add_argument("--imagenes", default=os.path.join(os.path.dirname(os.path.abspath(__file__)), "imagenes_es.json"),
                    help="imágenes de impresiones en español que Scryfall no tiene (mismo formato «cartas» → «imagenes»)")
    a = ap.parse_args()
    ruta, descargado = a.archivo, None
    if not ruta:
        descargado = ruta = os.path.join(os.path.dirname(os.path.abspath(a.informe)), "all-cards.descarga")
        descargar_masivos(ruta, "all_cards")
    M = Memoria()
    for c in leer_tarjetas(ruta):
        M.agregar(c)
    if descargado:
        os.remove(descargado)
    if not M.est["pares"]:
        sys.exit("No encontré impresiones en español con texto. ¿Es «All Cards»?")

    # Traducciones revisadas a mano, en tres secciones (las claves con «_» son notas):
    #   "frases":    {"Doctor's companion": "…"}  -> para todas las cartas que tengan ese renglón ("<1>" = un número o símbolo)
    #   "mecanicas": {"Doctor's companion": {"nombre": "…", "explicacion": "…"}}  -> explicación de esa palabra clave
    #   "cartas":    {"Nombre en inglés": {"caras": [{"tipo": "…", "reglas": ["…", …]}]}}  -> una carta entera
    REV, FR, FRP, FRC, MREV = {}, {}, {}, {}, {}
    if os.path.exists(a.revisadas):
        with open(a.revisadas, encoding="utf-8") as f:
            data = json.load(f)
        nota = lambda d: {k: v for k, v in (d or {}).items() if not k.startswith("_")}
        REV = nota(data.get("cartas")) if isinstance(data.get("cartas"), dict) else \
            {k: v for k, v in nota(data).items() if k not in ("frases", "mecanicas")}   # formato anterior: cartas sueltas
        for k, v in nota(data.get("frases")).items():
            k = sin_recordatorio(k).strip()
            if v and "<*>" in k:   # comodín: cualquier texto (p. ej. un coste de maná de largo variable)
                FRC[k] = (re.compile("^" + re.escape(k).replace(re.escape("<*>"), "(.+?)") + "$"), v)
            elif v and "<1>" in k:
                FRP[k] = v
            elif v:
                FR[k] = v
        MREV = {k.lower(): v for k, v in nota(data.get("mecanicas")).items() if isinstance(v, dict)}
    rev_ok, rev_mal = [], []
    fr_usadas, fr_renglones, mrev_usadas = collections.Counter(), 0, collections.Counter()

    def frase_revisada(l):
        if l in FR:
            return l
        p, v = abstraer(l)
        if v and p in FRP:
            return p
        for k, (rx, _) in FRC.items():
            if rx.match(l):
                return k
        return None

    def con_comodines(k, l):
        rx, es = FRC[k]
        partes = iter(rx.match(l).groups())
        return re.sub(re.escape("<*>"), lambda m: next(partes, ""), es)

    # Cartas sin ninguna impresión en español con texto: las que necesitarían traducción
    objetivo = {oid: v for oid, v in M.oracle_en.items() if oid not in M.oracle_es and (any(v[1]) or any(v[2]))}
    porcarta, R = {}, {"todas": collections.Counter(), "normales": collections.Counter(), "mec_cartas": 0}
    faltan, ejemplos, pendientes = collections.Counter(), [], []
    tipos_ok = tipos_total = 0
    M.preparar_fichas()
    # Fichas distintas con el mismo nombre («Spirit» tiene más de 20, cada una con su texto): van por su oracle_id, para no mezclarlas
    veces = collections.Counter(v[0] for v in M.oracle_en.values())
    fichas_total = fichas_nombre = 0
    fichas = {}   # nombre en español -> nombre en inglés, para buscarlas en español
    for oid, (nombre, porcara, tipos, kws, nomc) in objetivo.items():
        renglones = [l for cara in porcara for l in cara]
        tr = [M.traducir(l) for l in renglones]
        tt = [M.mejor(M.tipo[t], t) if t in M.tipo else None for t in tipos]
        for k, l in enumerate(renglones):   # frases revisadas: valen para todas las cartas que las tengan
            fk = frase_revisada(l)
            if fk:
                tr[k] = (FR[fk], 5) if fk in FR else (con_comodines(fk, l), 5) if fk in FRC else (rellenar(FRP[fk], abstraer(l)[1], {}), 5)
                fr_usadas[fk] += 1
                fr_renglones += 1
        nn = [None] * len(porcara)   # nombre en español de cada cara (de las fichas, o si la comunidad lo cargó)
        for i, t in enumerate(tipos):
            if t.startswith("Token "):
                tt[i] = M.tipo_ficha(t) or tt[i]
                nn[i] = M.nombre_ficha(nomc[i], t)
                fichas_total += 1
                fichas_nombre += bool(nn[i])
                if nn[i] and len(tipos) == 1:
                    fichas.setdefault(nn[i], nombre)
        if nombre in REV and REV[nombre].get("caras"):   # 5: revisada por la comunidad, con prioridad sobre todo lo demás
            caras_rev = [cr if isinstance(cr, dict) else {} for cr in REV[nombre]["caras"]]
            # una cara sin «reglas» deja sus renglones como estaban (sirve para cargar solo el nombre o el tipo)
            if len(caras_rev) == len(porcara) and all("reglas" not in cr or len(cr.get("reglas") or []) == len(cara) for cr, cara in zip(caras_rev, porcara)):
                k = 0
                for i, (cr, cara) in enumerate(zip(caras_rev, porcara)):
                    if cr.get("tipo"):
                        tt[i] = cr["tipo"]
                    if cr.get("nombre"):
                        nn[i] = cr["nombre"]
                    for j, t in enumerate(cr.get("reglas") or []):
                        if t:
                            tr[k + j] = (t, 5)
                    k += len(cara)
                rev_ok.append(nombre)
            else:
                rev_mal.append((nombre, "la cantidad de caras o renglones no coincide con el texto oficial actual (%s)" % " / ".join(str(len(c)) for c in porcara)))
        it = iter(tr)
        # Para la página: por cara, [línea de tipo traducida o null, [[renglón traducido o null, nivel], …]]
        tipos_total += sum(1 for t in tipos if t)
        tipos_ok += sum(1 for t in tt if t)
        caras_tr = [[tt[i] if i < len(tt) else None, [list(next(it)) for _ in cara]] + ([nn[i]] if nn[i] else []) for i, cara in enumerate(porcara)]
        mecs = M.mecanicas(kws, renglones, MREV)
        for m in mecs:
            if len(m) > 3:
                mrev_usadas[m[0].lower()] += 1
        R["mec_cartas"] += bool(mecs)
        R["mec_sin_nombre"] = R.get("mec_sin_nombre", 0) + sum(1 for m in mecs if not m[1])
        if any(t for t, _ in tr) or any(tt) or mecs:   # las cartas sin nada traducido ni explicado no se guardan
            porcarta[oid if veces[nombre] > 1 else nombre] = {"f": caras_tr, **({"m": mecs} if mecs else {})}
        grupos = ["todas"] + (["normales"] if oid in M.normal else [])
        tipo_ok = all(tt[i] for i, t in enumerate(tipos) if t)
        completa = bool(renglones) and all(n for _, n in tr) and tipo_ok
        for g in grupos:
            R[g]["cartas"] += 1
            R[g]["completas"] += completa
            R[g]["sin_reglas"] += not renglones
            R[g]["sin_reglas_tipo"] += (not renglones) and tipo_ok and any(tipos)
            for _, n in tr:
                R[g][n or 0] += 1
        if oid in M.normal:
            for l, (t, n) in zip(renglones, tr):
                if not n:
                    faltan[l] += 1
            if renglones and not completa and oid in M.edhrec:   # para priorizar lo que más se juega
                pendientes.append((M.edhrec[oid], nombre, sum(1 for _, n in tr if not n), len(renglones), tipo_ok))
            if completa:
                ejemplos.append((nombre, renglones, [t for t, _ in tr], [(t, tt[i]) for i, t in enumerate(tipos) if t]))
    pc = lambda x, t: "%.1f %%" % (100.0 * x / t) if t else "—"

    # La página no necesita la memoria entera: solo la traducción ya hecha de cada carta sin versión en español.
    for nombre in REV:
        if REV[nombre].get("caras") and nombre not in rev_ok and not any(n == nombre for n, _ in rev_mal):
            rev_mal.append((nombre, "no es una carta sin versión en español (o el nombre no coincide con el de Scryfall en inglés)"))
    # v4: los textos y las mecánicas se guardan una sola vez y cada carta los nombra por su número
    TAB, IDX, MEC, MIDX = [], {}, [], {}

    def ref(t):
        if t is None:
            return None
        if t not in IDX:
            IDX[t] = len(TAB)
            TAB.append(t)
        return IDX[t]

    def mref(m):
        k = json.dumps(m, ensure_ascii=False)
        if k not in MIDX:
            MIDX[k] = len(MEC)
            MEC.append(m)
        return MIDX[k]
    compacto = {}
    for nombre, e in porcarta.items():
        caras = [[ref(cr[0]), [None if not t else ([ref(t), 5] if n == 5 else ref(t)) for t, n in cr[1]]] + ([ref(cr[2])] if len(cr) > 2 else []) for cr in e["f"]]
        compacto[nombre] = {"f": caras, **({"m": [mref(m) for m in e["m"]]} if e.get("m") else {})}
    memoria = {"v": 4, "fecha": datetime.date.today().isoformat(), "t": TAB, "mec": MEC, "c": compacto, "fichas": fichas}
    with open(a.memoria, "w", encoding="utf-8") as f:
        json.dump(memoria, f, ensure_ascii=False, separators=(",", ":"))
    mb = os.path.getsize(a.memoria) / 1048576
    MEN = M.mecanicas_en()
    with open(a.mecanicas_en, "w", encoding="utf-8") as f:
        json.dump(MEN, f, ensure_ascii=False, separators=(",", ":"))
    kb_en = os.path.getsize(a.mecanicas_en) / 1024
    con_en = set(MEN["k"])
    for t in MEN["x"]:
        con_en.update(k for k in M.kw_en if t == k or t.startswith(k + " ") or t.startswith(k + "—"))

    random.seed(7)
    L = []
    L.append("Informe de la prueba de traducción no oficial al español — %s" % datetime.date.today().isoformat())
    L.append("")
    L.append("MEMORIA (aprendida de los textos oficiales en español)")
    L.append("  impresiones en español con texto: %d (sin texto cargado: %d)" % (M.est["es_con_texto"], M.est["es_sin_texto"]))
    L.append("  caras alineadas renglón por renglón: %d (descartadas por distinta cantidad de renglones: %d)" % (M.est["caras_alineadas"], M.est["caras_desalineadas"]))
    L.append("  frases oficiales distintas: %d · plantillas con números o símbolos: %d · palabras clave: %d" % (len(M.exacta), len(M.plantilla), len(M.clave)))
    L.append("  archivo para la página (traduccion_es.json, solo las cartas sin versión en español): %.2f MB sin comprimir" % mb)
    L.append("")
    for g, titulo in (("normales", "CARTAS DE JUEGO NORMALES (en papel; sin Un-sets, digitales, modos de juego, fichas, planos ni «schemes»)"),
                      ("todas", "TODAS LAS CARTAS SIN VERSIÓN EN ESPAÑOL")):
        X = R[g]
        total = sum(X[k] for k in (0, 1, 2, 3, 4, 5))
        L.append("COBERTURA · " + titulo)
        L.append("  cartas: %d · renglones de reglas: %d" % (X["cartas"], total))
        L.append("  1. frase idéntica oficial:          %7d  (%s)" % (X[1], pc(X[1], total)))
        L.append("  2. misma frase, otros valores:       %7d  (%s)" % (X[2], pc(X[2], total)))
        L.append("  3. lista de palabras clave:          %7d  (%s)" % (X[3], pc(X[3], total)))
        L.append("  4. oración por oración:              %7d  (%s)" % (X[4], pc(X[4], total)))
        L.append("  5. revisada por la comunidad:        %7d  (%s)" % (X[5], pc(X[5], total)))
        L.append("  quedarían en inglés:                 %7d  (%s)" % (X[0], pc(X[0], total)))
        con = X["cartas"] - X["sin_reglas"]
        L.append("  cartas con texto de reglas traducidas por completo (reglas y tipo): %d de %d (%s)" % (X["completas"], con, pc(X["completas"], con)))
        L.append("  cartas sin texto de reglas (criaturas vainilla, tierras básicas…): %d · con su tipo traducido: %d" % (X["sin_reglas"], X["sin_reglas_tipo"]))
        L.append("")
    L.append("  renglones pasados a la redacción moderna («esta criatura» en lugar del nombre): %d" % M.est["modernizadas"])
    L.append("  traducciones descartadas por venir de un nombre en plural: %d" % M.est["plural_descartadas"])
    L.append("  renglones que solo tenían traducción anterior a 2009 (terminología vieja): %d" % M.est["anteriores_2009"])
    L.append("  renglones con terminología puesta al día («entre», «campo de batalla», «cualquier objetivo», sin artículo ante el nombre): %d" % M.est["pulidas"])
    L.append("  «traducciones» descartadas por estar en inglés (errores de los datos de Scryfall): %d" % M.est["en_ingles_descartadas"])
    L.append("  líneas de tipo traducidas: %d de %d (%s)" % (tipos_ok, tipos_total, pc(tipos_ok, tipos_total)))
    L.append("  fichas: %d caras · con su nombre en español: %d" % (fichas_total, fichas_nombre))
    L.append("  cartas guardadas para la página (con algo traducido o explicado): %d" % len(porcarta))
    L.append("  cartas con mecánicas explicadas (nombre y texto recordatorio oficiales): %d · mecánicas mostradas sin nombre en español: %d" % (R["mec_cartas"], R.get("mec_sin_nombre", 0)))
    L.append("  mecánicas aprendidas: %d palabras clave con explicación · %d acciones clave" % (len(M.mec), len(M.mec_acc)))
    L.append("")
    tot_kw = sum(M.kw_en.values())
    L.append("MECÁNICAS EN INGLÉS (mecanicas_en.json, para la página en inglés; salen del texto recordatorio oficial)")
    L.append("  palabras clave en las cartas: %d · con explicación: %d (%s)" % (len(M.kw_en), len(con_en & set(M.kw_en)), pc(len(con_en & set(M.kw_en)), len(M.kw_en))))
    L.append("  usos en cartas cubiertos: %d de %d (%s) · formas: %d · tramos guardados tal cual: %d · %.0f KB" % (
        sum(M.kw_en[k] for k in con_en), tot_kw, pc(sum(M.kw_en[k] for k in con_en), tot_kw), sum(len(v) for v in MEN["k"].values()), len(MEN["x"]), kb_en))
    sin = [k for k, _ in M.kw_en.most_common() if k not in con_en][:15]
    if sin:
        L.append("  las más usadas sin explicación (palabras de habilidad como «Landfall» no tienen recordatorio): " + ", ".join(sin))
    L.append("")
    L.append("TRADUCCIONES REVISADAS POR LA COMUNIDAD (traducciones_revisadas.json)")
    L.append("  frases revisadas: %d · aplicadas en %d renglones" % (len(FR) + len(FRP) + len(FRC), fr_renglones))
    for k in list(FR) + list(FRP) + list(FRC):
        if not fr_usadas[k]:
            L.append("  frase sin usar (revisa que coincida con el texto oficial en inglés): %s" % k)
    L.append("  mecánicas revisadas: %d · usadas en %d cartas" % (len(MREV), sum(mrev_usadas.values())))
    for k in MREV:
        if not mrev_usadas[k]:
            L.append("  mecánica sin usar (revisa el nombre en inglés de la palabra clave): %s" % k)
    L.append("  cartas revisadas aplicadas: %d%s" % (len(rev_ok), (" — " + ", ".join(rev_ok[:20])) if rev_ok else ""))
    for n, por in rev_mal:
        L.append("  NO aplicada: %s — %s" % (n, por))
    # Imágenes en español: la página las lee directo de traducciones_revisadas.json e imagenes_es.json; aquí solo se revisa que estén bien escritas
    img_ok, img_mal = [], []
    IMGF = {}
    if os.path.exists(a.imagenes):
        try:
            with open(a.imagenes, encoding="utf-8") as f:
                IMGF = {k: v for k, v in (json.load(f).get("cartas") or {}).items() if not k.startswith("_") and isinstance(v, dict)}
        except Exception as e:
            img_mal.append((os.path.basename(a.imagenes), "no se pudo leer: %s" % e))
    url_ok = lambda u: isinstance(u, str) and (re.match(r"^https://[^\s\"'<>]+$", u) or (re.match(r"^[\w\-/]+\.(png|jpe?g|webp)$", u, re.I) and "./" not in u))
    for nombre, v in list(REV.items()) + list(IMGF.items()):
        for im in (v.get("imagenes") or []) if isinstance(v, dict) else []:
            if not isinstance(im, dict) or not any(u for u in (im.get("caras") or []) if u):
                continue   # sin dirección todavía (bloque del reporte sin foto): se ignora
            clave = "%s|%s" % (str(im.get("edicion", "")).lower(), str(im.get("numero", "")).lower())
            et = "%s #%s" % (str(im.get("edicion", "")).upper(), im.get("numero", ""))
            malas = [u for u in im.get("caras") or [] if u and not url_ok(u)]
            if not im.get("edicion") or im.get("numero") in (None, ""):
                img_mal.append((nombre, "falta «edicion» o «numero»"))
            elif clave not in M.imp_en:
                img_mal.append((nombre, "%s no existe en Scryfall en inglés" % et))
            elif M.imp_en[clave] != nombre:
                img_mal.append((nombre, "%s es de otra carta (%s)" % (et, M.imp_en[clave])))
            elif malas:
                img_mal.append((nombre, "dirección de imagen no válida: %s" % malas[0]))
            else:
                img_ok.append("%s (%s)" % (nombre, et))
    L.append("  imágenes en español: %d%s" % (len(img_ok), (" — " + ", ".join(img_ok[:20])) if img_ok else ""))
    for n, por in img_mal:
        L.append("  imagen NO válida: %s — %s" % (n, por))
    L.append("")
    L.append("LAS 50 CARTAS MÁS JUGADAS SIN TRADUCCIÓN COMPLETA (ranking de EDHREC: para priorizar las traducciones de la comunidad)")
    L.append("  Para traducir una: búscala en la página, pestaña «Identificador de Carta», y usa «Sugerir una traducción».")
    for rk, nombre, sin, total_r, tok in sorted(pendientes)[:50]:
        L.append("  %6s  %s — %d de %d renglones sin traducir%s" % ("#%d" % rk, nombre, sin, total_r, "" if tok else " · tipo sin traducir"))
    if not pendientes:
        L.append("  (ninguna: los datos no traen el ranking de EDHREC o ya están todas traducidas)")
    L.append("")
    L.append("LAS 40 FRASES SIN TRADUCIR MÁS FRECUENTES EN CARTAS NORMALES (cuántas cartas las tienen)")
    for l, n in faltan.most_common(40):
        L.append("  %5d  %s" % (n, l))
    L.append("")
    L.append("MUESTRA DE CARTAS NORMALES TRADUCIDAS POR COMPLETO (para revisar la calidad)")
    for nombre, en, es, tp in random.sample(ejemplos, min(20, len(ejemplos))):
        L.append("  ■ %s" % nombre)
        for x, y in tp:
            L.append("      EN  %s" % x)
            L.append("      ES  %s" % y)
        for x, y in zip(en, es):
            L.append("      EN  %s" % x)
            L.append("      ES  %s" % y)
    with open(a.informe, "w", encoding="utf-8") as f:
        f.write("\n".join(L) + "\n")
    print("\n".join(L[:32]))
    print("…\nInforme completo en %s" % a.informe)


if __name__ == "__main__":
    main()
