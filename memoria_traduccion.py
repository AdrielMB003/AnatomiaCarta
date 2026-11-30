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
si vale la pena mostrar la traducción en la página. También deja traduccion_es.js para medir su peso.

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
# Renglón que es solo una lista de palabras clave: «Flying, first strike» (en inglés sin punto) / «Vuela, dañar primero.»
# Cada palabra clave tiene a lo sumo tres palabras (cuatro en español), para no confundirla con una oración.
_K = r"[A-Za-zÁÉÍÓÚÜÑáéíóúüñ'-]+(?: [A-Za-zÁÉÍÓÚÜÑáéíóúüñ'-]+){0,%d}"
LISTA_EN = re.compile(r"^%s(?:, %s)*$" % (_K % 2, _K % 2))
LISTA_ES = re.compile(r"^%s(?:, %s)*\.?$" % (_K % 3, _K % 3))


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
    for n in nombres:
        if len(n) >= 3:
            t = re.sub(r"(?<!\w)%s(?!\w)" % re.escape(n), "CARDNAME", t)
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
        self.est = collections.Counter()

    def agregar(self, c):
        if c.get("layout") in ("art_series",):
            return
        oid = c.get("oracle_id") or (c.get("card_faces") or [{}])[0].get("oracle_id")
        lang = c.get("lang")
        F = caras(c)
        if lang == "en" and oid and oid not in self.oracle_en:
            porcara = []
            for f in F:
                nombres = nombres_de(f.get("name")) + nombres_de(c.get("name"))
                porcara.append([con_comodin(l, nombres) for l in (sin_recordatorio(x) for x in (f.get("oracle_text") or "").split("\n")) if l])
            self.oracle_en[oid] = (c.get("name"), porcara)
        if lang != "es":
            return
        if not any(f.get("printed_text") for f in F):
            self.est["es_sin_texto"] += 1
            return
        self.est["es_con_texto"] += 1
        if oid:
            self.oracle_es.add(oid)
        fecha = c.get("released_at", "")
        for f in F:
            en = [sin_recordatorio(l) for l in (f.get("oracle_text") or "").split("\n")]
            es = [sin_recordatorio(l) for l in (f.get("printed_text") or "").split("\n")]
            en, es = [l for l in en if l], [l for l in es if l]
            if not en:
                continue
            if len(en) != len(es):
                self.est["caras_desalineadas"] += 1
                continue
            self.est["caras_alineadas"] += 1
            ne = nombres_de(f.get("name")) + nombres_de(c.get("name"))
            ns = nombres_de(f.get("printed_name")) + nombres_de(c.get("printed_name"))
            for le, ls in zip(en, es):
                le, ls = con_comodin(le, ne), con_comodin(ls, ns)
                self.est["pares"] += 1
                self.exacta[le][ls] += 1
                self.fecha[(le, ls)] = max(self.fecha.get((le, ls), ""), fecha)
                pe, ve = abstraer(le)
                ps, vs = abstraer(ls)
                if ve and sorted(map(str, ve)) == sorted(map(str, vs)):
                    # los marcadores del español se renumeran según el orden del inglés
                    mapa = {i + 1: ve.index(v) + 1 for i, v in enumerate(vs)}
                    ps2 = re.sub(r"<(\d+)>", lambda m: "<%d>" % mapa[int(m.group(1))], ps)
                    self.plantilla[pe][ps2] += 1
                    self.palabra[(pe, ps2)] = {ve.index(v) for v in vs if v[0] == "n" and re.search(r"\b(%s)\b" % "|".join(NUM_ES), ls, re.I)}
                if LISTA_EN.match(le) and LISTA_ES.match(ls) and "CARDNAME" not in le:
                    a, b = le.rstrip(".").split(", "), ls.rstrip(".").split(", ")
                    if len(a) == len(b):
                        for x, y in zip(a, b):
                            self.clave[x.lower()][y[:1].lower() + y[1:]] += 1
                        self.est["listas_con_punto" if ls.endswith(".") else "listas_sin_punto"] += 1

    def mejor(self, contador, clave_fecha=None):
        return max(contador.items(), key=lambda kv: (kv[1], self.fecha.get((clave_fecha, kv[0]), "") if clave_fecha else ""))[0]

    def traducir(self, l):
        """Devuelve (traducción, nivel) o (None, None). Niveles: 1 exacta, 2 plantilla, 3 palabras clave."""
        if l in self.exacta:
            return self.mejor(self.exacta[l], l), 1
        p, v = abstraer(l)
        if v and p in self.plantilla:
            ps = self.mejor(self.plantilla[p])
            return rellenar(ps, v, {i: True for i in self.palabra.get((p, ps), set())}), 2
        if LISTA_EN.match(l) and "CARDNAME" not in l:
            a = l.rstrip(".").split(", ")
            if all(x.lower() in self.clave for x in a):
                t = ", ".join(self.mejor(self.clave[x.lower()]) for x in a)
                punto = "." if self.est["listas_con_punto"] >= self.est["listas_sin_punto"] else ""
                return t[:1].upper() + t[1:] + punto, 3
        return None, None


def main():
    ap = argparse.ArgumentParser(description="Prueba de traducción no oficial: memoria con los textos oficiales en español e informe de cobertura.")
    ap.add_argument("--archivo", help="All Cards ya descargado (.json, .jsonl o .jsonl.gz)")
    ap.add_argument("--informe", default=os.path.join(os.path.dirname(os.path.abspath(__file__)), "informe_traduccion.txt"))
    ap.add_argument("--memoria", default=os.path.join(os.path.dirname(os.path.abspath(__file__)), "traduccion_es.js"))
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

    # Cartas sin ninguna impresión en español con texto: las que necesitarían traducción
    objetivo = {oid: v for oid, v in M.oracle_en.items() if oid not in M.oracle_es and any(v[1])}
    niveles, faltan, completas, ejemplos, porcarta = collections.Counter(), collections.Counter(), 0, [], {}
    for oid, (nombre, porcara) in objetivo.items():
        renglones = [l for cara in porcara for l in cara]
        tr = [M.traducir(l) for l in renglones]
        # para la página: por carta y por cara, cada renglón traducido (o null si queda en inglés) y su nivel
        it = iter(tr)
        porcarta[nombre] = [[list(next(it)) for _ in cara] for cara in porcara]
        for l, (t, n) in zip(renglones, tr):
            niveles[n or 0] += 1
            if not n:
                faltan[l] += 1
        if all(n for _, n in tr):
            completas += 1
            ejemplos.append((nombre, renglones, [t for t, _ in tr]))
    total = sum(niveles.values())
    pc = lambda x, t: "%.1f %%" % (100.0 * x / t) if t else "—"

    # La página no necesita la memoria entera: solo la traducción ya hecha de cada carta sin versión en español.
    memoria = {"v": 1, "fecha": datetime.date.today().isoformat(), "c": porcarta}
    with open(a.memoria, "w", encoding="utf-8") as f:
        f.write("window.MTG_TRAD_ES=")
        json.dump(memoria, f, ensure_ascii=False, separators=(",", ":"))
        f.write(";\n")
    mb = os.path.getsize(a.memoria) / 1048576

    random.seed(7)
    L = []
    L.append("Informe de la prueba de traducción no oficial al español — %s" % datetime.date.today().isoformat())
    L.append("")
    L.append("MEMORIA (aprendida de los textos oficiales en español)")
    L.append("  impresiones en español con texto: %d (sin texto cargado: %d)" % (M.est["es_con_texto"], M.est["es_sin_texto"]))
    L.append("  caras alineadas renglón por renglón: %d (descartadas por distinta cantidad de renglones: %d)" % (M.est["caras_alineadas"], M.est["caras_desalineadas"]))
    L.append("  frases oficiales distintas: %d · plantillas con números o símbolos: %d · palabras clave: %d" % (len(M.exacta), len(M.plantilla), len(M.clave)))
    L.append("  archivo para la página (traduccion_es.js, solo las cartas sin versión en español): %.2f MB sin comprimir" % mb)
    L.append("")
    L.append("COBERTURA EN CARTAS SIN VERSIÓN EN ESPAÑOL")
    L.append("  cartas: %d · renglones de reglas: %d" % (len(objetivo), total))
    L.append("  1. frase idéntica oficial:        %7d  (%s)" % (niveles[1], pc(niveles[1], total)))
    L.append("  2. misma frase, otros valores:     %7d  (%s)" % (niveles[2], pc(niveles[2], total)))
    L.append("  3. lista de palabras clave:        %7d  (%s)" % (niveles[3], pc(niveles[3], total)))
    L.append("  quedarían en inglés:               %7d  (%s)" % (niveles[0], pc(niveles[0], total)))
    L.append("  cartas traducidas por completo: %d de %d (%s)" % (completas, len(objetivo), pc(completas, len(objetivo))))
    L.append("")
    L.append("LAS 40 FRASES SIN TRADUCIR MÁS FRECUENTES (cuántas cartas las tienen)")
    for l, n in faltan.most_common(40):
        L.append("  %5d  %s" % (n, l))
    L.append("")
    L.append("MUESTRA DE CARTAS TRADUCIDAS POR COMPLETO (para revisar la calidad)")
    for nombre, en, es in random.sample(ejemplos, min(15, len(ejemplos))):
        L.append("  ■ %s" % nombre)
        for x, y in zip(en, es):
            L.append("      EN  %s" % x)
            L.append("      ES  %s" % y)
    with open(a.informe, "w", encoding="utf-8") as f:
        f.write("\n".join(L) + "\n")
    print("\n".join(L[:20]))
    print("…\nInforme completo en %s" % a.informe)


if __name__ == "__main__":
    main()
