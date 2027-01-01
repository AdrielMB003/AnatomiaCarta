#!/usr/bin/env python3
"""Arma la carpeta que se publica en GitHub Pages: la página (unir_pagina.py), los demás archivos de main y los índices.

Los índices (unos 50 MB) ya no se guardan en main: la tarea «Índice semanal» los deja, sin historia,
en la rama «indices» (cada semana la reemplaza por un solo commit nuevo). Este script junta las dos cosas:

    python armar_pagina.py               # escribe _site/ (main + índices) para subir a GitHub Pages
    python armar_pagina.py --ref         # solo escribe de dónde saldrían los índices (rama o commit)

Los índices se toman, en este orden, de:
  1. la rama «indices» (origin/indices), que es lo normal;
  2. si la rama todavía no existe, del último commit de main que los tenía (la primera vez, al pasar a este sistema).
Si no hay índices en ningún lado, termina con error y no se publica nada (así la página no se queda sin ellos).
"""
import argparse
import os
import shutil
import subprocess
import sys

import unir_pagina

# Archivos que genera la tarea semanal (deben coincidir con .gitignore y con el paso «Guardar los índices»).
INDICES = ["indice_disenos.js", "indice_version.js", "indice_es.js", "indice_es_version.js",
           "indice_nombres.js", "indice_nombres_version.js", "indice_partes_version.js", "indice_partes",
           "cartas_datos.json", "cartas_enlaces.json"]
RAMA = "origin/indices"
PARTES = "pagina"               # las partes de la página: se publican unidas en index.html, no sueltas
TESTIGO = "indice_version.js"   # si este archivo está, el resto de los índices también


def git(*args, ok=False):
    r = subprocess.run(["git", *args], capture_output=True, text=True)
    if r.returncode and not ok:
        raise SystemExit("git %s: %s" % (" ".join(args), r.stderr.strip()))
    return r.stdout.strip() if r.returncode == 0 else None


def tiene(ref, ruta):
    return git("cat-file", "-e", "%s:%s" % (ref, ruta), ok=True) is not None


def ref_indices():
    """Commit o rama de donde sacar los índices publicados (None si no hay)."""
    if tiene(RAMA, TESTIGO):
        return RAMA
    # Se recorre main hacia atrás (solo el primer padre: la historia de main, no la de la rama que borró los índices)
    # hasta el último commit que todavía los tenía.
    for c in (git("rev-list", "--first-parent", "-n", "500", "HEAD", ok=True) or "").split():
        if tiene(c, TESTIGO):
            return git("rev-parse", "--short", c)
    return None


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--salida", default="_site")
    ap.add_argument("--ref", action="store_true", help="solo escribe de dónde salen los índices")
    a = ap.parse_args()
    ref = ref_indices()
    if a.ref:
        print(ref or "")
        return
    if not ref:
        raise SystemExit("No hay índices: ni la rama «indices» ni la historia de main los tienen. "
                         "Corre a mano «Índice semanal» (pestaña Actions) para generarlos.")
    if git("ls-files", "--", "index.html"):
        raise SystemExit("En main hay un index.html suelto. La página ahora se arma con la carpeta «pagina»: haz el cambio ahí y borra "
                         "ese index.html (si no, no se sabe cuál de los dos vale).")
    shutil.rmtree(a.salida, ignore_errors=True)
    os.makedirs(a.salida)
    # 1. Lo que está en main (sin los archivos ocultos como .github, igual que publicaba Pages hasta ahora)
    for ruta in git("ls-files", "-z").split("\0"):
        if not ruta or any(p.startswith(".") for p in ruta.split("/")) or ruta.split("/")[0] in INDICES + [PARTES]:
            continue
        destino = os.path.join(a.salida, ruta)
        os.makedirs(os.path.dirname(destino) or a.salida, exist_ok=True)
        shutil.copy2(ruta, destino)
    unir_pagina.escribir(os.path.join(a.salida, "index.html"))
    # 2. Los índices, tal cual estaban publicados
    presentes = [x for x in INDICES if tiene(ref, x)]
    archivo = subprocess.run(["git", "archive", "--format=tar", ref, "--", *presentes], capture_output=True, check=True).stdout
    subprocess.run(["tar", "-x", "-C", a.salida], input=archivo, check=True)
    if not os.path.exists(os.path.join(a.salida, TESTIGO)):
        raise SystemExit("Los índices de %s no se pudieron copiar: no se publica." % ref)
    n = sum(len(fs) for _, _, fs in os.walk(a.salida))
    tam = sum(os.path.getsize(os.path.join(d, f)) for d, _, fs in os.walk(a.salida) for f in fs)
    print("Página armada en %s/: %d archivos, %.1f MB (índices de %s)" % (a.salida, n, tam / 1048576, ref))


if __name__ == "__main__":
    sys.exit(main())
