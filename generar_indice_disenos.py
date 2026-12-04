#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
generar_indice_disenos.py  (recomendación 7)

Genera `indice_disenos.js`: un índice local con TODAS las impresiones de cada
carta (set, número, fecha, marco, borde, efectos, rareza, artista, imagen).
La página `mtg_diseno_con_recomendaciones_1-7.html` lo carga una sola vez y
los menús de diseños salen sin hacer ninguna petición a Scryfall (sin límites
ni errores 429). Las imágenes se siguen pidiendo a cards.scryfall.io.

Índice en español (opcional): con --idioma es se descarga «All Cards» (unos 2 GB,
todas las cartas en todos los idiomas) y se guardan solo las impresiones en español
en `indice_es.js` e `indice_es_version.js`. La página lo usa para mostrar las cartas
del mazo en español sin consultar a Scryfall; si no existe, las consulta por lotes.

Uso:
    python generar_indice_disenos.py                 # descarga los datos masivos y genera el índice
    python generar_indice_disenos.py --idioma es     # índice de impresiones en español
    python generar_indice_disenos.py --archivo default-cards.json   # usa un archivo ya descargado
    python generar_indice_disenos.py --salida otra/ruta/indice_disenos.js

Coloca `indice_disenos.js` e `indice_version.js` en la MISMA carpeta que la
página HTML. `indice_version.js` le dice a la página qué versión del índice
pedir; así el índice puede quedar en la caché del navegador hasta que lo regeneres.
Solo usa la biblioteca estándar de Python 3.8+. Necesita internet únicamente
para la descarga; el procesamiento es local y lee el archivo línea por línea,
así que no necesita mucha memoria.

Repite el proceso de vez en cuando: las impresiones nuevas no aparecen hasta
que regeneres el índice (la página lo avisa si el índice es antiguo).
"""
import argparse
import base64
import collections
import datetime
import gzip
import hashlib
import json
import os
import sys
import unicodedata
import urllib.request

CABECERAS = {
    "User-Agent": "MTGDisenoIndex/1.0",
    "Accept": "application/json;q=0.9,*/*;q=0.8",
}
VERSION = 2
# v2 (más liviano, ~20 % menos): el identificador de cada impresión va en base64 (22 caracteres en vez de 36),
# la ilustración se guarda abreviada a 10 caracteres (solo sirve para comparar si dos impresiones comparten arte)
# y la fecha se guarda una vez por edición ("T.fecha"); en la impresión va 0 si es la de su edición.
# En el índice de otro idioma, la línea de tipo y el ID Oracle de cada carta quedan vacíos: la página los toma
# del índice en inglés, que siempre se carga junto con él (ahorra ~0,8 MB).
ILU = 10
IDIOMAS = {
    "en": {"masivo": "default_cards", "salida": "indice_disenos.js", "version": "indice_version.js", "var": "MTG_INDEX", "var_version": "MTG_INDEX_VERSION"},
    "es": {"masivo": "all_cards", "salida": "indice_es.js", "version": "indice_es_version.js", "var": "MTG_INDEX_ES", "var_version": "MTG_INDEX_ES_VERSION"},
}


class Tabla:
    """Asigna un número a cada valor distinto, para no repetir textos largos."""

    def __init__(self):
        self.lista = []
        self.idx = {}

    def id(self, valor):
        i = self.idx.get(valor)
        if i is None:
            i = self.idx[valor] = len(self.lista)
            self.lista.append(valor)
        return i


def norm(nombre):
    return unicodedata.normalize("NFC", nombre).lower()


def abrir(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers=CABECERAS), timeout=60)


def descargar_masivos(destino, tipo="default_cards"):
    with abrir("https://api.scryfall.com/bulk-data") as r:
        info = json.load(r)
    d = next(x for x in info["data"] if x["type"] == tipo)
    # Desde noviembre de 2026 Scryfall publica JSON Lines comprimido (jsonl_download_uri, .jsonl.gz);
    # antes era un arreglo JSON (download_uri). Se acepta cualquiera de los dos.
    url = d.get("jsonl_download_uri") or d.get("download_uri")
    if not url:
        raise RuntimeError("la respuesta de Scryfall no trae enlace de descarga (campos: %s)" % ", ".join(sorted(d)))
    print("Descargando «%s» (actualizado %s)…" % (d.get("name", tipo), d.get("updated_at", "?")))
    with abrir(url) as r, open(destino, "wb") as f:
        total = int(r.headers.get("Content-Length") or 0)
        hecho = 0
        while True:
            trozo = r.read(1 << 20)
            if not trozo:
                break
            f.write(trozo)
            hecho += len(trozo)
            if total:
                print("\r  %d de %d MB (%d %%)" % (hecho >> 20, total >> 20, hecho * 100 // total), end="", flush=True)
    print()
    return d.get("updated_at", "")


def abrir_texto(ruta):
    """Abre el archivo masivo como texto, esté comprimido con gzip (.jsonl.gz) o no."""
    with open(ruta, "rb") as f:
        comprimido = f.read(2) == b"\x1f\x8b"
    return gzip.open(ruta, "rt", encoding="utf-8") if comprimido else open(ruta, encoding="utf-8")


def leer_tarjetas(ruta):
    """Acepta los formatos de Scryfall: JSON Lines (una carta por línea, el actual), un arreglo JSON
    con una carta por línea (el anterior) o un arreglo JSON cualquiera (se carga entero)."""
    with abrir_texto(ruta) as f:
        l1, l2 = f.readline().strip(), f.readline().strip()
    jsonl = l1.startswith("{")
    por_linea = jsonl or (l1 == "[" and l2.startswith("{") and (l2.endswith("}") or l2.endswith("},")))
    with abrir_texto(ruta) as f:
        if not por_linea:
            for c in json.load(f):
                yield c
            return
        for linea in f:
            l = linea.strip()
            if not l or l in ("[", "]"):
                continue
            yield json.loads(l[:-1] if l.endswith(",") else l)


def imagenes(c):
    """Devuelve (lista de imágenes 'normal', ¿las caras tienen imagen propia?)."""
    uris = c.get("image_uris") or {}
    if uris.get("normal"):
        return [uris["normal"]], False
    caras = c.get("card_faces") or []
    if len(caras) >= 2 and all((f.get("image_uris") or {}).get("normal") for f in caras):
        return [f["image_uris"]["normal"] for f in caras], True
    return [], False


def id_corto(id_):
    """UUID de Scryfall -> 22 caracteres en base64 (la página lo vuelve a escribir como UUID)."""
    try:
        return base64.urlsafe_b64encode(bytes.fromhex(id_.replace("-", ""))).decode("ascii").rstrip("=")
    except ValueError:
        return id_


def url_derivada(id_, i):
    return "https://cards.scryfall.io/normal/%s/%s/%s/%s.jpg" % ("back" if i else "front", id_[0], id_[1], id_)


def construir(tarjetas, idioma=None):
    """idioma: si se indica (p. ej. «es»), solo se guardan las impresiones en ese idioma, con su nombre y tipo impresos."""
    T = {k: Tabla() for k in ("border", "rarity", "fx", "art", "ill")}
    sets, nombres = {}, {}
    est = {"leidas": 0, "otro_idioma": 0, "impresiones": 0, "art_series": 0, "sin_imagen": 0, "url_distinta": 0, "conflictos": 0, "alias": 0, "alias_omitidos": 0}
    ejemplos = []
    alt = {}   # nombre alternativo impreso (flavor_name: «Volcano of Roku's Island») -> nombre de la carta en Scryfall
    for c in tarjetas:
        est["leidas"] += 1
        if idioma and c.get("lang") != idioma:
            est["otro_idioma"] += 1
            continue
        if c.get("layout") == "art_series":
            est["art_series"] += 1
            continue
        imgs, sep = imagenes(c)
        if not imgs:
            est["sin_imagen"] += 1
            continue
        caras = c.get("card_faces") or []
        if not idioma:
            for fl in [c.get("flavor_name")] + [f.get("flavor_name") for f in caras]:
                if fl and fl != c["name"]:
                    alt.setdefault(fl, c["name"])
        k = norm(c["name"])
        e = nombres.get(k)
        if e is None:
            oid = c.get("oracle_id") or (caras[0].get("oracle_id") if caras else "") or ""
            tl = c.get("type_line") or " // ".join(f.get("type_line", "") for f in caras)
            nombres_cara = [f.get("name", "") for f in caras] if len(caras) >= 2 else 0
            # [nombre, oracle_id, disposición, tipo, nombres de caras o 0, imágenes por cara (1/0), impresiones, coste de maná, identidad de color]
            cmc = c.get("cmc")
            cmc = int(cmc) if isinstance(cmc, (int, float)) and float(cmc).is_integer() else (cmc if cmc is not None else 0)
            if idioma:
                oid, tl = "", ""   # están en el índice en inglés
            e = nombres[k] = [c["name"], oid, c.get("layout", "normal"), tl, nombres_cara, 1 if sep else 0, [], cmc, "".join(c.get("color_identity") or [])]
        elif e[5] != (1 if sep else 0):
            est["conflictos"] += 1
        sets.setdefault(c["set"], c.get("set_name", c["set"].upper()))
        actuales = [u.split("?")[0] for u in imgs]
        derivadas = [url_derivada(c["id"], i) for i in range(len(imgs))]
        u = 0
        if actuales != derivadas:
            est["url_distinta"] += 1
            if len(ejemplos) < 3:
                ejemplos.append((c["id"], actuales))
            u = actuales[0] if len(actuales) == 1 else actuales
        art = c.get("artist") or (caras[0].get("artist") if caras else "") or ""
        ill = c.get("illustration_id") or (caras[0].get("illustration_id") if caras else "") or ""
        flags = (1 if c.get("full_art") else 0) | (2 if c.get("textless") else 0)
        rec = [
            id_corto(c["id"]), c["set"], c["collector_number"], c["released_at"], c.get("frame", "2015"),
            T["border"].id(c.get("border_color", "black")), T["rarity"].id(c.get("rarity", "common")),
            flags, [T["fx"].id(x) for x in c.get("frame_effects", [])], T["art"].id(art), T["ill"].id(ill[:ILU]),
        ]
        if idioma:
            # [..., url exacta o 0, nombre impreso (o lista por cara), tipo impreso]
            impreso = c.get("printed_name") or ([f.get("printed_name") or f.get("name", "") for f in caras] if len(caras) >= 2 else c["name"])
            tipo_imp = c.get("printed_type_line") or " // ".join(f.get("printed_type_line") or f.get("type_line", "") for f in caras) or c.get("type_line", "")
            rec += [u, impreso, tipo_imp]
        elif u:
            rec.append(u)
        e[6].append(rec)
        est["impresiones"] += 1
    for e in nombres.values():
        e[6].sort(key=lambda p: (p[3], p[1], p[2]), reverse=True)  # de la más nueva a la más antigua
    # Fecha de cada edición (la más común entre sus impresiones); en la impresión queda 0 si coincide
    cuenta = collections.defaultdict(collections.Counter)
    for e in nombres.values():
        for p in e[6]:
            cuenta[p[1]][p[3]] += 1
    fechas = {s: c.most_common(1)[0][0] for s, c in cuenta.items()}
    for e in nombres.values():
        for p in e[6]:
            if p[3] == fechas.get(p[1]):
                p[3] = 0
    # Las cartas de varias caras se buscan por la cara frontal (así las pide la página).
    for k, e in list(nombres.items()):
        if " // " in e[0]:
            frente = norm(e[0].split(" // ")[0])
            if frente in nombres:
                est["alias_omitidos"] += 1
            else:
                nombres[frente] = k
                est["alias"] += 1
    est["nombres"] = sum(1 for v in nombres.values() if not isinstance(v, str))
    est["alt"] = alt
    return T, sets, nombres, est, ejemplos, fechas


def main():
    ap = argparse.ArgumentParser(description="Genera indice_disenos.js desde los datos masivos de Scryfall.")
    ap.add_argument("--idioma", choices=sorted(IDIOMAS), default="en", help="en: índice de diseños (Default Cards). es: impresiones en español (All Cards, unos 2 GB)")
    ap.add_argument("--archivo", help="archivo masivo ya descargado (omite la descarga): Default Cards, o All Cards con --idioma es (.json, .jsonl o .jsonl.gz)")
    ap.add_argument("--salida", help="ruta del índice (por defecto, junto a este script)")
    ap.add_argument("--conservar", action="store_true", help="no borrar el archivo descargado")
    a = ap.parse_args()
    cfg = IDIOMAS[a.idioma]
    a.salida = a.salida or os.path.join(os.path.dirname(os.path.abspath(__file__)), cfg["salida"])

    origen, descargado = "", None
    ruta = a.archivo
    if not ruta:
        descargado = ruta = os.path.join(os.path.dirname(os.path.abspath(a.salida)), cfg["masivo"].replace("_", "-") + ".descarga")
        try:
            origen = descargar_masivos(ruta, cfg["masivo"])
        except Exception as e:  # noqa: BLE001
            sys.exit("No pude descargar los datos masivos: %s\nDescarga «%s» desde https://scryfall.com/docs/api/bulk-data y usa --archivo." % (e, "All Cards" if a.idioma == "es" else "Default Cards"))
    print("Procesando %s…" % ruta)
    T, sets, nombres, est, ejemplos, fechas = construir(leer_tarjetas(ruta), a.idioma if a.idioma != "en" else None)
    if not est["impresiones"]:
        sys.exit("El archivo no contiene cartas con imagen%s. ¿Es «%s»?" % (" en ese idioma" if a.idioma != "en" else "", "All Cards" if a.idioma == "es" else "Default Cards"))
    indice = {
        "v": VERSION,
        "idioma": a.idioma,
        "fecha": datetime.date.today().isoformat(),
        "origen": origen,
        "n": est["impresiones"],
        "nombres": est["nombres"],
        "T": {"border": T["border"].lista, "rarity": T["rarity"].lista, "fx": T["fx"].lista,
              "art": T["art"].lista, "ill": T["ill"].lista, "set": sets, "fecha": fechas},
        "c": nombres,
    }
    alt = est.pop("alt", {})
    if alt:   # para el índice de nombres (generar_nombres.py): la lectura de fotos reconoce también el nombre alternativo
        indice["alt"] = sorted(([k, v] for k, v in alt.items()), key=lambda x: x[0].lower())
    with open(a.salida, "w", encoding="utf-8") as f:
        f.write("window.%s=" % cfg["var"])
        json.dump(indice, f, ensure_ascii=False, separators=(",", ":"))
        f.write(";\n")
    with open(a.salida, "rb") as f:
        huella = hashlib.sha1(f.read()).hexdigest()[:10]
    version = "%s-%s" % (indice["fecha"], huella)
    ruta_version = os.path.join(os.path.dirname(os.path.abspath(a.salida)), cfg["version"])
    with open(ruta_version, "w", encoding="utf-8") as f:
        f.write('window.%s="%s";\n' % (cfg["var_version"], version))
    if descargado and not a.conservar:
        os.remove(descargado)
    mb = os.path.getsize(a.salida) / 1048576
    print("\nListo: %s (%.1f MB), versión %s" % (a.salida, mb, version))
    print("  y %s" % ruta_version)
    print("  impresiones: %d | cartas distintas: %d | alias de cara frontal: %d | nombres alternativos: %d" % (est["impresiones"], est["nombres"], est["alias"], len(indice.get("alt", []))))
    print("  omitidas: %d de arte (art_series), %d sin imagen%s" % (est["art_series"], est["sin_imagen"], ", %d en otros idiomas" % est["otro_idioma"] if a.idioma != "en" else ""))
    if est["url_distinta"]:
        print("  %d impresiones tienen una imagen distinta a la ruta habitual (se guardó su URL exacta), p. ej.: %s" % (est["url_distinta"], ejemplos))
    if est["conflictos"] or est["alias_omitidos"]:
        print("  avisos: %d impresiones con distinta estructura de caras que su carta, %d alias omitidos por coincidir con otra carta" % (est["conflictos"], est["alias_omitidos"]))
    print("Sube %s y %s juntos, en la carpeta de la página HTML." % (os.path.basename(a.salida), os.path.basename(ruta_version)))


if __name__ == "__main__":
    main()
