#!/usr/bin/env python3
"""Une las partes de la carpeta «pagina» en index.html y la carpeta aparte/, que es lo que se publica.

    python3 unir_pagina.py                   # escribe index.html aquí (no se guarda en el repositorio)
    python3 unir_pagina.py --salida X.html   # lo escribe en otro lado
    ESBUILD=…/esbuild python3 unir_pagina.py # además lo comprime (sin comentarios ni espacios), como al publicar

Las partes:
    pagina/base.html      el esqueleto: @@estilos@@, @@secciones@@ y @@codigo@@ dicen dónde va cada cosa
    pagina/estilos/       el diseño (.css)
    pagina/secciones/     las pantallas y ventanas (.html)
    pagina/codigo/        lo que hace la página (.js); los textos en español están en 01-textos.js
    pagina/aparte/X/      código que no va en index.html: se publica como aparte/X.js y la página lo baja solo cuando lo usa
                          (el Creador, el generador de QR y los textos en inglés; ver pagina/codigo/00-aparte.js)
Se unen en el orden de su número, tal cual están. El orden importa: una regla de diseño posterior gana sobre una
anterior, y el código usa lo que ya se definió.

Antes de unir revisa errores que no se ven a simple vista porque todas las partes comparten los mismos nombres:
dos funciones o variables que se llaman igual, dos elementos con el mismo id y dos partes que guardan datos distintos
con la misma clave en el navegador. Si encuentra alguno, avisa dónde está y no arma la página.
"""
import argparse
import collections
import hashlib
import json
import os
import re
import subprocess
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


def partes(raiz, tipo, ext=None):
    """[(ruta corta, texto)] en orden. Cada parte tiene que empezar con su número y terminar con un salto de línea."""
    out, numeros = [], {}
    ext = ext or TIPOS[tipo]
    todos = sorted(os.listdir(os.path.join(raiz, tipo)))
    for n in todos:
        m = re.match(r"(\d\d)-[\w-]+\.%s$" % ext, n)
        corta = "pagina/%s/%s" % (tipo, n)
        if not m:
            raise SystemExit("%s: el nombre tiene que ser como «07-algo.%s»" % (corta, ext))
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
    P = dict(P, codigo=P["codigo"] + [x for t in P if t.startswith("aparte/") for x in P[t]])   # comparten los nombres con el resto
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


def comprimir(t, tipo):
    """Con esbuild, si está: saca comentarios y espacios y acorta los nombres de adentro de las funciones (los compartidos no cambian).
    También corta si un texto de 01-textos.js está dos veces: el segundo taparía al primero."""
    if not os.environ.get("ESBUILD") or tipo not in ("css", "js"):
        return t
    r = subprocess.run([os.environ["ESBUILD"], "--minify", "--charset=utf8", "--log-override:duplicate-object-key=error", "--loader=" + tipo], input=t, capture_output=True, text=True, encoding="utf-8")
    if r.returncode or len(r.stdout) < len(t) / 3:
        raise SystemExit("No se pudo comprimir (%s): %s" % (tipo, r.stderr.strip()[:1500]))
    return r.stdout


def unir(raiz=os.path.join(AQUI, "pagina")):
    """Devuelve (index.html, {nombre de la parte aparte: código}, partes)."""
    P = {t: partes(raiz, t) for t in TIPOS}
    sueltas = sorted(os.listdir(os.path.join(raiz, "aparte")))
    P.update({"aparte/" + n: partes(raiz, "aparte/" + n, "js") for n in sueltas})
    mal = revisar(P)
    if mal:
        raise SystemExit("No se armó la página:\n  - " + "\n  - ".join(mal))
    h = leer(os.path.join(raiz, "base.html"))
    for t in TIPOS:
        marca = "@@%s@@\n" % t
        if h.count(marca) != 1:
            raise SystemExit("pagina/base.html tiene que tener una sola línea «@@%s@@»" % t)
        a, b = h.split(marca)
        h = a + comprimir("".join(x for _, x in P[t]), TIPOS[t]) + b
    A = {n: comprimir("".join(x for _, x in P["aparte/" + n]), "js") for n in sueltas}
    # La dirección lleva una huella del contenido: si cambia la parte, el navegador baja la nueva
    marca = "@@aparte@@"
    if h.count(marca) != 1:
        raise SystemExit("pagina/base.html tiene que tener una sola vez «@@aparte@@»")
    dirs = {n: "aparte/%s.js?v=%s" % (n, hashlib.sha256(t.encode()).hexdigest()[:10]) for n, t in A.items()}
    return h.replace(marca, "var PARTES_APARTE=%s;" % json.dumps(dirs)), A, P


def escribir(salida):
    h, A, P = unir()
    for n, t in A.items():
        ruta = os.path.join(os.path.dirname(salida) or ".", "aparte", n + ".js")
        os.makedirs(os.path.dirname(ruta), exist_ok=True)
        with open(ruta, "w", encoding="utf-8", newline="") as f:
            f.write(t)
    with open(salida, "w", encoding="utf-8", newline="") as f:
        f.write(h)
    print("%s: %.0f KB (%s)" % (salida, len(h.encode()) / 1024, ", ".join(["%d de %s" % (len(P[t]), t) for t in TIPOS] + ["aparte: %s, %.0f KB" % (n, len(t.encode()) / 1024) for n, t in A.items()])))


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--salida", default=os.path.join(AQUI, "index.html"))
    sys.exit(escribir(ap.parse_args().salida))
