#!/usr/bin/env python3
"""Revisa los archivos que genera la tarea semanal antes de publicarlos.

Uso (en la tarea «Índice semanal», desde la carpeta del repositorio):
    python validar_publicacion.py indices      # indice_disenos.js, indice_es.js, indice_nombres.js y sus archivos de versión
    python validar_publicacion.py traduccion   # traduccion_es.json, mecanicas_en.json, traducciones_revisadas.json, imagenes_es.json

Si algo está mal, escribe qué y termina con error: la tarea no publica y GitHub avisa por correo
que la ejecución falló. Compara cada archivo con la versión ya publicada: los índices (indice_*) con la rama
o commit de la variable INDICES_PUBLICADOS (la tarea pone ahí origin/indices) y lo demás con el último commit.
Si la cantidad de cartas cae de golpe, lo toma como una descarga incompleta o un cambio de formato.
"""
import json
import os
import subprocess
import sys

CAIDA_INDICE = 0.05       # más de un 5 % menos de impresiones que la semana anterior: algo salió mal
CAIDA_TRADUCCION = 0.10   # las cartas sin versión en español bajan solas cuando sale su impresión en español

errores, avisos = [], []


def publicado(ruta):
    """Contenido del archivo publicado (None si todavía no existía). Los índices ya no están en main, sino en la rama
    «indices»: para ellos se lee la rama o commit de INDICES_PUBLICADOS (si no está, el último commit)."""
    ref = (os.environ.get("INDICES_PUBLICADOS") or "HEAD") if ruta.startswith("indice") else "HEAD"
    try:
        return subprocess.run(["git", "show", ref + ":" + ruta], capture_output=True, check=True).stdout.decode("utf-8")
    except (subprocess.CalledProcessError, FileNotFoundError):
        return None


def leer_js(texto, variable):
    """window.VARIABLE = {...}; -> dict"""
    t = texto.strip()
    i = t.find("=")
    if i < 0 or not t[:i].strip().endswith(variable) or not t.endswith(";"):
        raise ValueError("no tiene la forma window.%s=…;" % variable)
    return json.loads(t[i + 1:-1])


def impresiones(ix):
    return sum(len(e[6]) for e in ix["c"].values() if isinstance(e, list))


def comparar(nombre, nuevo, viejo, tope):
    if viejo and nuevo < viejo * (1 - tope):
        errores.append("%s: %d (antes %d, cae %.1f %%; el límite es %d %%)" % (nombre, nuevo, viejo, 100 * (1 - nuevo / viejo), round(tope * 100)))
    else:
        print("  %s: %d%s" % (nombre, nuevo, " (antes %d)" % viejo if viejo else ""))


def revisar_indice(archivo, variable, archivo_version, variable_version):
    if not os.path.exists(archivo):
        errores.append(archivo + ": no se generó")
        return
    try:
        with open(archivo, encoding="utf-8") as f:
            ix = leer_js(f.read(), variable)
    except Exception as e:
        errores.append("%s: no se puede leer (%s)" % (archivo, e))
        return
    if ix.get("v") not in (1, 2) or not isinstance(ix.get("c"), dict) or not isinstance(ix.get("T"), dict):
        errores.append("%s: formato desconocido (v=%r)" % (archivo, ix.get("v")))
        return
    n = impresiones(ix)
    if ix.get("n") not in (None, n):
        avisos.append("%s: dice tener %s impresiones pero tiene %d" % (archivo, ix.get("n"), n))
    viejo = None
    texto_viejo = publicado(archivo)
    if texto_viejo:
        try:
            viejo = impresiones(leer_js(texto_viejo, variable))
        except Exception:
            avisos.append(archivo + ": la versión publicada no se pudo leer para comparar")
    comparar(archivo + " (impresiones)", n, viejo, CAIDA_INDICE)
    try:
        with open(archivo_version, encoding="utf-8") as f:
            v = f.read()
        if variable_version not in v or len(v.strip()) < 20:
            errores.append(archivo_version + ": no tiene la versión del índice")
    except OSError:
        errores.append(archivo_version + ": no se generó")


def revisar_nombres(archivo="indice_nombres.js"):
    """Índice liviano de nombres (generar_nombres.py): se lee, y no pierde nombres de golpe."""
    if not os.path.exists(archivo):
        errores.append(archivo + ": no se generó")
        return
    try:
        with open(archivo, encoding="utf-8") as f:
            d = leer_js(f.read(), "MTG_NOMBRES")
        assert d.get("v") == 1 and isinstance(d.get("en"), list) and isinstance(d.get("es"), list)
    except Exception as e:
        errores.append("%s: no se puede leer (%s)" % (archivo, e))
        return
    viejo = None
    tv = publicado(archivo)
    if tv:
        try:
            viejo = len(leer_js(tv, "MTG_NOMBRES")["en"])
        except Exception:
            pass
    comparar(archivo + " (nombres en inglés)", len(d["en"]), viejo, CAIDA_INDICE)
    print("  %s: %d nombres en español, %d nombres alternativos (Universes Beyond, Secret Lair…)" % (archivo, len(d["es"]), len(d.get("fl") or [])))
    try:
        with open("indice_nombres_version.js", encoding="utf-8") as f:
            if "MTG_NOMBRES_VERSION" not in f.read():
                errores.append("indice_nombres_version.js: no tiene la versión")
    except OSError:
        errores.append("indice_nombres_version.js: no se generó")


def revisar_partes(carpeta="indice_partes"):
    """Índices partidos (partir_indices.py): cada pedazo se lee y entre todos suman las impresiones del índice entero."""
    if not os.path.isdir(carpeta):
        avisos.append(carpeta + ": no hay índice partido (la página usa el entero)")
        return
    try:
        with open("indice_partes_version.js", encoding="utf-8") as f:
            if "MTG_PARTES_VERSION" not in f.read():
                errores.append("indice_partes_version.js: no tiene la versión")
    except OSError:
        errores.append("indice_partes_version.js: no se generó")
    for lg, entero in (("en", "indice_disenos.js"), ("es", "indice_es.js")):
        def parte(n):
            with open(os.path.join(carpeta, "%s_%s.js" % (lg, n)), encoding="utf-8") as f:
                t = f.read().strip()
            i = t.index(",", t.index(",") + 1)
            return json.loads(t[i + 1:-2])   # MTG_PARTE("en",17,{…});
        try:
            cab = parte("cab")
            total = 0
            for n in range(cab["partes"]):
                total += sum(len(e[6]) for e in parte(n)["c"].values() if isinstance(e, list))
        except Exception as e:
            errores.append("%s/%s_*: un pedazo no se puede leer (%s)" % (carpeta, lg, e))
            continue
        if total != cab.get("n"):
            errores.append("%s/%s_*: los pedazos suman %d impresiones y la cabecera dice %s" % (carpeta, lg, total, cab.get("n")))
        else:
            print("  %s/%s_*: %d pedazos, %d impresiones" % (carpeta, lg, cab["partes"], total))


def revisar_json(archivo, obligatorio=True):
    if not os.path.exists(archivo):
        (errores if obligatorio else avisos).append(archivo + ": no existe")
        return None
    try:
        with open(archivo, encoding="utf-8") as f:
            return json.load(f)
    except Exception as e:
        errores.append("%s: el JSON está mal escrito (%s)" % (archivo, e))
        return None


def main():
    que = sys.argv[1] if len(sys.argv) > 1 else ""
    if que == "indices":
        print("Revisando los índices…")
        revisar_indice("indice_disenos.js", "MTG_INDEX", "indice_version.js", "MTG_INDEX_VERSION")
        revisar_indice("indice_es.js", "MTG_INDEX_ES", "indice_es_version.js", "MTG_INDEX_ES_VERSION")
        revisar_nombres()
        revisar_partes()
    elif que == "traduccion":
        print("Revisando la traducción y las imágenes…")
        t = revisar_json("traduccion_es.json")
        if t is not None:
            if not isinstance(t.get("c"), dict) or t.get("v") not in (3, 4):
                errores.append("traduccion_es.json: formato desconocido (v=%r)" % t.get("v"))
            else:
                viejo = None
                tv = publicado("traduccion_es.json")
                if tv:
                    try:
                        viejo = len(json.loads(tv).get("c") or {})
                    except Exception:
                        pass
                comparar("traduccion_es.json (cartas)", len(t["c"]), viejo, CAIDA_TRADUCCION)
        # explicaciones en inglés de las palabras clave (página en inglés); la primera vez todavía no hay versión publicada
        m = revisar_json("mecanicas_en.json")
        if m is not None:
            if m.get("v") != 1 or not isinstance(m.get("k"), dict) or not isinstance(m.get("x", {}), dict) or not m["k"]:
                errores.append("mecanicas_en.json: formato desconocido o vacío (v=%r)" % m.get("v"))
            else:
                viejo = None
                mv = publicado("mecanicas_en.json")
                if mv:
                    try:
                        viejo = len(json.loads(mv).get("k") or {})
                    except Exception:
                        pass
                comparar("mecanicas_en.json (palabras clave)", len(m["k"]), viejo, CAIDA_TRADUCCION)
        # los dos archivos que se editan a mano: si uno quedó mal escrito, la página no lo puede leer
        for a in ("traducciones_revisadas.json", "imagenes_es.json"):
            d = revisar_json(a, obligatorio=False)
            if d is not None:
                if not isinstance(d.get("cartas", {}), dict):
                    errores.append(a + ": «cartas» tiene que ser un objeto { … }")
                else:
                    print("  %s: bien escrito (%d cartas)" % (a, len([k for k in d.get("cartas", {}) if not k.startswith("_")])))
    else:
        print(__doc__)
        sys.exit(2)
    for a in avisos:
        print("  Aviso:", a)
    if errores:
        print("\nNO SE PUBLICA. Problemas encontrados:")
        for e in errores:
            print("  -", e)
        sys.exit(1)
    print("Todo en orden.")


if __name__ == "__main__":
    main()
