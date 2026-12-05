#!/usr/bin/env python3
"""Parte los índices (indice_disenos.js e indice_es.js, formato v2) en pedazos chicos, para que la página
baje solo los de las cartas que usa en vez del índice entero.

    python partir_indices.py          # escribe la carpeta indice_partes/ e indice_partes_version.js

Cada carta va al pedazo número  fnv1a(clave) % PARTES , donde la clave es la misma con la que figura en el
índice (el nombre en minúsculas). La página calcula lo mismo para saber qué pedazo pedir.
  indice_partes/en_cab.js        tablas comunes (bordes, rarezas, artistas, ediciones, fechas…) del índice en inglés
  indice_partes/en_<n>.js        las cartas de ese pedazo, con su propia tabla de ilustraciones
  indice_partes/es_cab.js, es_<n>.js   lo mismo para el índice en español
Los índices enteros se siguen publicando: la página los usa si los pedazos no están.
"""
import argparse
import hashlib
import json
import os
import shutil

# 1024 pedazos de unos 12 KB: un mazo de 100 cartas baja ~1,2 MB comprimidos en vez de ~3,4 MB con 256 (casi
# siempre se usa una sola carta de cada pedazo). La página lee la cantidad de la cabecera: no hay que tocarla.
PARTES = 1024


def fnv1a(texto):
    h = 0x811C9DC5
    for b in texto.encode("utf-8"):
        h ^= b
        h = (h * 0x01000193) & 0xFFFFFFFF
    return h


def leer(ruta):
    with open(ruta, encoding="utf-8") as f:
        t = f.read()
    return json.loads(t[t.index("=") + 1:t.rindex(";")])


def escribir(ruta, lg, n, datos):
    with open(ruta, "w", encoding="utf-8") as f:
        f.write("MTG_PARTE(%s,%s,%s);\n" % (json.dumps(lg), json.dumps(n), json.dumps(datos, ensure_ascii=False, separators=(",", ":"))))


def partir(ix, lg, carpeta, huella):
    if ix.get("v") != 2:
        raise SystemExit("El índice %s no es v2: córrelo primero con el generador nuevo." % lg)
    T = dict(ix["T"])
    ill = T.pop("ill")
    cab = {k: ix[k] for k in ("v", "idioma", "fecha", "origen", "n", "nombres") if k in ix}
    cab.update({"partes": PARTES, "T": T})
    escribir(os.path.join(carpeta, lg + "_cab.js"), lg, "cab", cab)
    huella.update(json.dumps(cab, sort_keys=True).encode("utf-8"))
    pedazos = [dict() for _ in range(PARTES)]
    for k, e in ix["c"].items():
        pedazos[fnv1a(k) % PARTES][k] = e
    total = 0
    for n, c in enumerate(pedazos):
        propias, pos = [], {}
        for e in c.values():
            if not isinstance(e, list):
                continue
            for p in e[6]:
                total += 1
                v = ill[p[10]] if isinstance(p[10], int) and 0 <= p[10] < len(ill) else ""
                if v not in pos:
                    pos[v] = len(propias)
                    propias.append(v)
                p[10] = pos[v]
        datos = {"c": c, "ill": propias}
        escribir(os.path.join(carpeta, "%s_%d.js" % (lg, n)), lg, n, datos)
        huella.update(json.dumps(datos, sort_keys=True, ensure_ascii=False).encode("utf-8"))
    if total != ix.get("n", total):
        raise SystemExit("%s: se partieron %d impresiones y el índice dice %s" % (lg, total, ix.get("n")))
    return total


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--en", default="indice_disenos.js")
    ap.add_argument("--es", default="indice_es.js")
    ap.add_argument("--carpeta", default="indice_partes")
    a = ap.parse_args()
    nueva = a.carpeta + ".nueva"
    shutil.rmtree(nueva, ignore_errors=True)
    os.makedirs(nueva)
    huella = hashlib.sha1()
    en = leer(a.en)
    n_en = partir(en, "en", nueva, huella)
    n_es = partir(leer(a.es), "es", nueva, huella) if os.path.exists(a.es) else 0
    shutil.rmtree(a.carpeta, ignore_errors=True)   # los pedazos viejos se reemplazan todos juntos
    os.rename(nueva, a.carpeta)
    base = os.path.dirname(os.path.abspath(a.carpeta))
    with open(os.path.join(base, "indice_partes_version.js"), "w", encoding="utf-8") as f:
        f.write('window.MTG_PARTES_VERSION="%s-%s";\n' % (en.get("fecha", ""), huella.hexdigest()[:10]))
    tam = sum(os.path.getsize(os.path.join(a.carpeta, x)) for x in os.listdir(a.carpeta))
    print("Pedazos: %d por índice · inglés %d impresiones · español %d · %.1f MB en total" % (PARTES, n_en, n_es, tam / 1048576))


if __name__ == "__main__":
    main()
