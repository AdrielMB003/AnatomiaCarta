#!/usr/bin/env python3
"""Une las partes de la carpeta «pagina» en un solo index.html, que es lo que se publica.

    python3 unir_pagina.py                   # escribe index.html aquí (no se guarda en el repositorio)
    python3 unir_pagina.py --salida X.html   # lo escribe en otro lado

Las partes:
    pagina/base.html      el esqueleto: @@estilos@@, @@secciones@@ y @@codigo@@ dicen dónde va cada cosa
    pagina/estilos/       el diseño (.css)
    pagina/secciones/     las pantallas y ventanas (.html)
    pagina/codigo/        lo que hace la página (.js); los textos en español e inglés están en 01-textos.js
Se unen en el orden de su número, tal cual están. El orden importa: una regla de diseño posterior gana sobre una
anterior, y el código usa lo que ya se definió.

Antes de unir revisa errores que no se ven a simple vista porque todas las partes comparten los mismos nombres:
dos funciones o variables que se llaman igual, dos elementos con el mismo id y dos partes que guardan datos distintos
con la misma clave en el navegador. Si encuentra alguno, avisa dónde está y no arma la página.
"""
import argparse
import collections
import os
import re
import sys

AQUI = os.path.dirname(os.path.abspath(__file__))
TIPOS = {"estilos": "css", "secciones": "html", "codigo": "js"}
# Claves del navegador que más de una parte escribe a propósito (guardan lo mismo, con el mismo formato).
CLAVES_COMPARTIDAS = {
    "mtg-copia",         # fecha de la última copia de Mis mazos: también cuenta «Pasar a otro dispositivo»
    "mtg-intercambio",   # «Pasar a otro dispositivo» lo trae
    "mtg-recientes",     # Inicio lo borra
}
NOMBRE = re.compile(r"^(?:async )?(?:function\*?|const|let|var|class) ([\w$]+)", re.M)
CLAVE = re.compile(r"(?:LS\.set|(?:local|session)Storage\.setItem)\('([\w-]+)'")
ID = re.compile(r'<[a-zA-Z][^<>]*?\sid="([^"]+)"')


def leer(ruta):
    with open(ruta, encoding="utf-8", newline="") as f:
        return f.read()


def partes(raiz, tipo):
    """[(ruta corta, texto)] en orden. Cada parte tiene que empezar con su número y terminar con un salto de línea."""
    out, numeros = [], {}
    todos = sorted(os.listdir(os.path.join(raiz, tipo)))
    for n in todos:
        m = re.match(r"(\d\d)-[\w-]+\.%s$" % TIPOS[tipo], n)
        corta = "pagina/%s/%s" % (tipo, n)
        if not m:
            raise SystemExit("%s: el nombre tiene que ser como «07-algo.%s»" % (corta, TIPOS[tipo]))
        if m.group(1) in numeros:
            raise SystemExit("%s y %s tienen el mismo número: no se sabe cuál va primero" % (numeros[m.group(1)], corta))
        numeros[m.group(1)] = corta
        t = leer(os.path.join(raiz, tipo, n))
        if not t.endswith("\n"):
            t += "\n"
        out.append((corta, t))
    if not out:
        raise SystemExit("pagina/%s está vacía" % tipo)
    return out


def repetidos(P, patron):
    donde = collections.defaultdict(list)
    for ruta, t in P:
        for m in patron.finditer(t):
            donde[m.group(1)].append("%s:%d" % (ruta, t.count("\n", 0, m.start(1)) + 1))
    return donde


def revisar(P):
    mal = []
    for k, d in repetidos(P["codigo"], NOMBRE).items():
        if len(d) > 1:
            mal.append("El nombre «%s» está definido dos veces: %s" % (k, ", ".join(d)))
    for k, d in repetidos(P["secciones"], ID).items():
        if len(d) > 1:
            mal.append("Hay más de un elemento con id «%s»: %s" % (k, ", ".join(d)))
    for k, d in repetidos(P["codigo"], CLAVE).items():
        if len({x.rsplit(":", 1)[0] for x in d}) > 1 and k not in CLAVES_COMPARTIDAS:
            mal.append("Dos partes guardan algo con la clave «%s»: %s. Si es a propósito, súmala a CLAVES_COMPARTIDAS." % (k, ", ".join(d)))
    return mal


def unir(raiz=os.path.join(AQUI, "pagina")):
    P = {t: partes(raiz, t) for t in TIPOS}
    mal = revisar(P)
    if mal:
        raise SystemExit("No se armó la página:\n  - " + "\n  - ".join(mal))
    h = leer(os.path.join(raiz, "base.html"))
    for t in TIPOS:
        marca = "@@%s@@\n" % t
        if h.count(marca) != 1:
            raise SystemExit("pagina/base.html tiene que tener una sola línea «@@%s@@»" % t)
        a, b = h.split(marca)
        h = a + "".join(x for _, x in P[t]) + b
    return h, P


def escribir(salida):
    h, P = unir()
    with open(salida, "w", encoding="utf-8", newline="") as f:
        f.write(h)
    print("%s: %.0f KB (%s)" % (salida, len(h.encode()) / 1024, ", ".join("%d de %s" % (len(P[t]), t) for t in TIPOS)))


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--salida", default=os.path.join(AQUI, "index.html"))
    sys.exit(escribir(ap.parse_args().salida))
