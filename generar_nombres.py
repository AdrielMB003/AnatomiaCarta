#!/usr/bin/env python3
"""Índice liviano de nombres de cartas (inglés y español) para la lectura de fotos y las sugerencias al escribir.

Sale de los dos índices que ya genera la tarea semanal, así que no descarga nada:
    python generar_nombres.py            # lee indice_disenos.js e indice_es.js, escribe indice_nombres.js
                                         # e indice_nombres_version.js
Con este archivo, el Identificador puede leer el nombre de una foto sin preguntarle a Scryfall,
aunque nunca se haya abierto «Carga tu mazo» (que es la que carga los índices grandes).

Formato: window.MTG_NOMBRES={"v":1,"fecha":…,"en":[nombre en inglés, …],"es":[[nombre impreso en español, posición en «en»], …],
          "fl":[[nombre alternativo impreso («Volcano of Roku's Island»), posición en «en»], …]};
"""
import argparse
import hashlib
import json
import os


def leer(ruta):
    with open(ruta, encoding="utf-8") as f:
        t = f.read()
    return json.loads(t[t.index("=") + 1:t.rindex(";")])


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--en", default="indice_disenos.js")
    ap.add_argument("--es", default="indice_es.js")
    ap.add_argument("--salida", default="indice_nombres.js")
    a = ap.parse_args()
    en_ix = leer(a.en)
    en = sorted({e[0] for e in en_ix["c"].values() if isinstance(e, list)}, key=str.lower)
    pos = {n: i for i, n in enumerate(en)}
    # Un nombre en español puede aparecer en impresiones de cartas distintas por errores en los datos de Scryfall
    # (hay cuatro «Swamp» con el nombre impreso «Llanura»). Gana la carta con más impresiones con ese nombre;
    # si empatan, la primera que aparece.
    es, cuenta, orden = [], {}, []
    if os.path.exists(a.es):
        for e in leer(a.es)["c"].values():
            if not isinstance(e, list) or e[0] not in pos:
                continue
            for p in e[6]:
                imp = p[12] if len(p) > 12 else ""
                imp = " // ".join(imp) if isinstance(imp, list) else imp
                if imp and imp != e[0]:
                    if imp not in cuenta:
                        cuenta[imp] = {}
                        orden.append(imp)
                    cuenta[imp][e[0]] = cuenta[imp].get(e[0], 0) + 1
        for imp in orden:
            c = cuenta[imp]
            gana = max(c, key=lambda n: c[n])   # max() devuelve el primero entre los empatados
            es.append([imp, pos[gana]])
    es.sort(key=lambda x: x[0].lower())
    # nombres alternativos impresos (Universes Beyond, Secret Lair…): los guarda generar_indice_disenos.py en «alt»
    fl = [[a, pos[n]] for a, n in en_ix.get("alt", []) if n in pos and a not in pos]
    datos = {"v": 1, "fecha": en_ix.get("fecha", ""), "en": en, "es": es, "fl": fl}
    texto = json.dumps(datos, ensure_ascii=False, separators=(",", ":"))
    with open(a.salida, "w", encoding="utf-8") as f:
        f.write("window.MTG_NOMBRES=" + texto + ";\n")
    huella = hashlib.sha1(texto.encode("utf-8")).hexdigest()[:10]
    ruta_v = os.path.join(os.path.dirname(os.path.abspath(a.salida)), "indice_nombres_version.js")
    with open(ruta_v, "w", encoding="utf-8") as f:
        f.write('window.MTG_NOMBRES_VERSION="%s-%s";\n' % (datos["fecha"], huella))
    print("Nombres: %d en inglés, %d en español, %d alternativos · %s (%.0f KB)" % (len(en), len(es), len(fl), a.salida, len(texto.encode("utf-8")) / 1024))


if __name__ == "__main__":
    main()
