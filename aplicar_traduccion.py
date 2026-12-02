"""Pasa un reporte «Traducción: …» aprobado a traducciones_revisadas.json.

Lo usa la tarea «Traducción aprobada» (.github/workflows/traduccion-aprobada.yml) cuando alguien con
permiso le pone la etiqueta «aprobada» a un reporte. También se puede probar a mano:
    GH_TOKEN=… python .github/scripts/aplicar_traduccion.py --repo AdrielMB003/AnatomiaCarta --reporte 4

De dónde sale la traducción, en este orden:
  1. Si quien revisa (dueño o colaborador del repositorio) dejó un comentario con un bloque ```json, se usa el
     último de esos bloques tal cual: sirve para corregir el reporte sin tocar lo que escribió la otra persona.
     Es la única forma de reemplazar una carta que ya está en el archivo (si el bloque no trae «imagenes», se
     conservan las que tenía).
  2. Si no, se arma con lo que la persona escribió en cada «> Traducción: …» del reporte; un renglón vacío
     queda como venía en el bloque «Para quien revisa» del final.
  3. Las fotos que la persona arrastró a «Imagen en español» van a imagenes_es.json, con la edición y el número
     de la línea «Edición: … · Número: …»; tiene que haber una por cara (primero el frente).

El texto va a traducciones_revisadas.json y las fotos a imagenes_es.json (una carta por renglón). Nada pisa lo
que ya estaba (una carta traducida, o la imagen de la misma impresión) salvo el bloque JSON de quien revisa;
si el reporte trae el mismo texto que el archivo, solo se agregan las fotos.
Un texto suelto fuera de las citas «> Traducción:» (un saludo, una nota) no se pega a ninguna traducción: se avisa.

Escribe los archivos y deja en la carpeta de trabajo (--salida) tres archivos para el paso siguiente:
mensaje_commit.txt, comentario.md y carta.txt. Si algo no cuadra, termina con error y deja el motivo en
comentario.md, sin tocar ningún archivo.
"""
import argparse
import json
import os
import re
import subprocess
import sys

ARCHIVO = "traducciones_revisadas.json"
IMAGENES = "imagenes_es.json"
REVISORES = ("OWNER", "MEMBER", "COLLABORATOR")
RX_BLOQUE = re.compile(r"```json[^\n]*\n(.*?)\n\s*```", re.S)
RX_IMG = re.compile(r"!\[[^\]]*\]\((https://[^\s)\"'<>]+)\)|<img[^>]*\bsrc=\"(https://[^\s\"'<>]+)\"|"
                    r"^\s*(https://github\.com/user-attachments/assets/[\w\-]+)\s*$", re.M | re.I)
RX_EDICION = re.compile(r"Edici[oó]n:\s*([^\s·]+)\s*·\s*N[uú]mero:\s*([^\s(]+)", re.I)
URL_OK = re.compile(r"^https://[^\s\"'<>]+$")   # lo mismo que acepta la página (urlImgOk)


class Problema(Exception):
    pass


def api(repo, ruta):
    r = subprocess.run(["gh", "api", "repos/%s/%s" % (repo, ruta)], capture_output=True, text=True)
    if r.returncode:
        raise Problema("No pude leer %s de GitHub: %s" % (ruta, r.stderr.strip()))
    return json.loads(r.stdout)


def leer_bloque(texto):
    """El último bloque ```json del texto, como {nombre: {…}}. Acepta el bloque con o sin las llaves de afuera."""
    bloques = RX_BLOQUE.findall(texto or "")
    if not bloques:
        return None
    b = bloques[-1].strip()
    if not b.startswith("{"):
        b = "{" + b + "}"
    try:
        d = json.loads(b)
    except ValueError as e:
        raise Problema("El bloque JSON no se puede leer (%s)." % e)
    d = d.get("cartas", d)   # por si pegaron el archivo entero o la sección
    d = {k: v for k, v in d.items() if not k.startswith("_")}
    if len(d) != 1:
        raise Problema("El bloque JSON tiene que traer una sola carta (trae %d)." % len(d))
    return d


def que_renglon(actual):
    return "del nombre" if actual == "nombre" else "del tipo" if actual == "tipo" else "del renglón %d" % (actual + 1)


def campos(seccion):
    """Lo que la persona escribió bajo cada renglón: {"nombre": "…", "tipo": "…", 0: "…", 1: "…"}.
    Vale lo que está en la cita «> …» debajo de cada renglón, sin el «Traducción:» del principio. Como en GitHub,
    un renglón sin «>» pegado a la cita (sin renglón vacío en medio) sigue siendo parte de ella: así se ve en el
    reporte. Un texto suelto, separado de la cita por un renglón vacío (por ejemplo un saludo al final), no se
    pega a ninguna traducción: se avisa para que quien revisa lo corrija."""
    vals, actual, en_cita = {}, None, False
    for l in seccion.split("\n"):
        s = l.strip()
        m = re.match(r"^(\d+)\.\s", s)
        if not s:
            en_cita = False
            continue
        if s.startswith("**Nombre:**"):
            actual = "nombre"
        elif s.startswith("**Tipo:**"):
            actual = "tipo"
        elif m:
            actual = int(m.group(1)) - 1
        elif actual is None:
            continue   # lo que va antes del primer renglón: la carta, el enlace a Scryfall y las instrucciones
        elif s.startswith(">") or en_cita:
            en_cita = True
            s = re.sub(r"^(>\s*)+", "", s)
            s = re.sub(r"^Traducci[oó]n:\s*", "", s, flags=re.I).strip()
            if s:
                vals[actual] = (vals.get(actual, "") + " " + s).strip()
            continue
        else:
            raise Problema("Hay un texto suelto después %s, fuera de la cita «> Traducción:»: «%s». "
                           "Si es parte de la traducción, ponle «> » adelante; si no, bórralo."
                           % (que_renglon(actual), s[:80] + ("…" if len(s) > 80 else "")))
        en_cita = False
        vals.setdefault(actual, "")
    return vals


def desde_reporte(cuerpo, nombre, carta):
    """Completa la carta del bloque con lo que la persona escribió en el reporte."""
    cuerpo = cuerpo.replace("\r\n", "\n")
    principal, _, resto = cuerpo.partition("### Imagen en español")
    principal = principal.split("<details>")[0]
    caras_txt = re.split(r"^### Cara \d+:.*$", principal, flags=re.M)
    caras_txt = caras_txt[1:] if len(caras_txt) > 1 else caras_txt
    caras = carta.get("caras") or []
    if len(caras_txt) != len(caras):
        raise Problema("El reporte tiene %d caras y el bloque JSON %d." % (len(caras_txt), len(caras)))
    nuevas = []
    for txt, cara in zip(caras_txt, caras):
        v, cara = campos(txt), dict(cara)
        for k in ("nombre", "tipo"):
            if v.get(k):
                cara[k] = v[k]
        if "reglas" in cara:
            reglas = list(cara["reglas"])
            renglones = sorted(k for k in v if isinstance(k, int))
            if renglones and renglones[-1] >= len(reglas):
                raise Problema("El reporte tiene %d renglones de reglas y el bloque JSON %d." % (renglones[-1] + 1, len(reglas)))
            for k in renglones:
                if v[k]:
                    reglas[k] = v[k]
            cara["reglas"] = reglas
        nuevas.append(cara)
    carta = dict(carta, caras=nuevas)
    # Fotos: las direcciones que dejó GitHub al arrastrar las imágenes, en orden (primero el frente)
    urls = [next(g for g in m if g) for m in RX_IMG.findall(resto)]
    urls = [u for u in urls if URL_OK.match(u)]
    im = (carta.get("imagenes") or [{}])[0]
    m = RX_EDICION.search(resto)
    if urls:
        # La página deja en el bloque un lugar por cada imagen de la carta (dos en las de dos caras, una en las partidas)
        lugares = len(im.get("caras") or [])
        if lugares and len(urls) != lugares:
            raise Problema("Hay %d foto%s y esta carta lleva %d (una por cara, primero el frente)."
                           % (len(urls), "" if len(urls) == 1 else "s", lugares))
        im = dict(im, caras=urls, fuente=im.get("fuente") or "Comunidad")
        if m:
            im["edicion"], im["numero"] = m.group(1).lower(), m.group(2)
        if not im.get("edicion") or im.get("numero") in (None, ""):
            raise Problema("Hay fotos pero falta la edición o el número de la impresión.")
        carta["imagenes"] = [im]
    else:
        carta.pop("imagenes", None)
    return carta


def revisar(nombre, carta):
    """Que la página y memoria_traduccion.py lo puedan leer."""
    if not isinstance(carta, dict):
        raise Problema("«%s» tiene que ser un objeto { … }." % nombre)
    for i, c in enumerate(carta.get("caras") or []):
        if not isinstance(c, dict):
            raise Problema("La cara %d no es un objeto { … }." % (i + 1))
        for k in ("nombre", "tipo"):
            if k in c and not isinstance(c[k], str):
                raise Problema("«%s» de la cara %d tiene que ser texto." % (k, i + 1))
        if "reglas" in c and not (isinstance(c["reglas"], list) and all(isinstance(r, str) for r in c["reglas"])):
            raise Problema("«reglas» de la cara %d tiene que ser una lista de textos." % (i + 1))
    for im in carta.get("imagenes") or []:
        if not all(URL_OK.match(u) or re.match(r"^[\w\-/]+\.(png|jpe?g|webp)$", u, re.I) for u in im.get("caras") or [] if u):
            raise Problema("Una dirección de imagen no es válida.")
    hay_texto = any(c.get("nombre") or c.get("tipo") or any(c.get("reglas") or []) for c in carta.get("caras") or [])
    if not hay_texto and not carta.get("imagenes"):
        raise Problema("El reporte no trae ninguna traducción ni imagen: no hay nada que agregar.")


def igual_al_archivo(carta, guardada):
    """El reporte no cambia nada de lo que ya está: cada campo que trae es igual al del archivo (o vino vacío)."""
    a, b = carta.get("caras") or [], guardada.get("caras") or []
    if len(a) != len(b):
        return False
    for x, y in zip(a, b):
        for k in ("nombre", "tipo"):
            if x.get(k) and x.get(k) != y.get(k):
                return False
        rx, ry = x.get("reglas") or [], y.get("reglas") or []
        for i, t in enumerate(rx):
            if t and (i >= len(ry) or t != ry[i]):
                return False
    return True


def json_imagenes(d):
    """imagenes_es.json con su forma de siempre: una carta por renglón."""
    filas = ["{"]
    for k in d:
        if k != "cartas":
            filas.append("  %s: %s," % (json.dumps(k, ensure_ascii=False), json.dumps(d[k], ensure_ascii=False)))
    filas.append('  "cartas": {')
    items = list(d.get("cartas", {}).items())
    for n, (k, v) in enumerate(items):
        filas.append("    %s: %s%s" % (json.dumps(k, ensure_ascii=False), json.dumps(v, ensure_ascii=False), "," if n < len(items) - 1 else ""))
    filas += ["  }", "}", ""]
    return "\n".join(filas)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--repo", default=os.environ.get("GITHUB_REPOSITORY"))
    ap.add_argument("--reporte", type=int, default=int(os.environ.get("REPORTE") or 0))
    ap.add_argument("--archivo", default=ARCHIVO)
    ap.add_argument("--imagenes", default=IMAGENES)
    ap.add_argument("--salida", default=".")
    a = ap.parse_args()
    sal = lambda n: os.path.join(a.salida, n)
    try:
        issue = api(a.repo, "issues/%d" % a.reporte)
        comentarios = api(a.repo, "issues/%d/comments?per_page=100" % a.reporte)
        de_revisor = [c for c in comentarios if c.get("author_association") in REVISORES and RX_BLOQUE.search(c.get("body") or "")]
        if de_revisor:
            origen = "el bloque JSON del comentario de @%s" % de_revisor[-1]["user"]["login"]
            ((nombre, carta),) = leer_bloque(de_revisor[-1]["body"]).items()
        else:
            bloque = leer_bloque(issue.get("body"))
            if not bloque:
                raise Problema("El reporte no tiene el bloque «Para quien revisa» y nadie dejó un bloque JSON en los comentarios.")
            ((nombre, carta),) = bloque.items()
            carta = desde_reporte(issue["body"], nombre, carta)
            origen = "las traducciones escritas en el reporte"
        titulo = re.sub(r"^Traducci[oó]n:\s*", "", issue["title"]).strip()
        if titulo and titulo != nombre:
            raise Problema("El título dice «%s» pero el bloque JSON es de «%s»." % (titulo, nombre))
        revisar(nombre, carta)

        imgs = carta.pop("imagenes", None) or []
        # Un bloque copiado del reporte trae los lugares de las fotos vacíos: sin ninguna dirección, no hay imagen
        imgs = [im for im in imgs if isinstance(im, dict) and any(im.get("caras") or [])]
        for im in imgs:
            if not all(im.get("caras")):
                raise Problema("A una imagen le falta la dirección de alguna cara.")
            if not im.get("edicion") or im.get("numero") in (None, ""):
                raise Problema("A una imagen le falta «edicion» o «numero».")
        hay_texto = any(c.get("nombre") or c.get("tipo") or any(c.get("reglas") or []) for c in carta.get("caras") or [])

        # El texto va a traducciones_revisadas.json
        with open(a.archivo, encoding="utf-8") as f:
            datos = json.load(f)
        cartas = datos.setdefault("cartas", {})
        habia = nombre in cartas
        texto = None   # "nueva", "reemplazada" o None (sin cambios en el texto)
        if hay_texto:
            if habia and not de_revisor:
                # No se pisa una carta que ya estaba (pudo haberse corregido a mano) sin un bloque JSON explícito.
                # Si el reporte trae lo mismo que el archivo (por ejemplo, solo agrega una foto), el texto queda como está.
                if not igual_al_archivo(carta, cartas[nombre]):
                    raise Problema("«%s» ya está en el archivo con otra traducción. Para reemplazarla, deja un comentario "
                                   "con el bloque ```json completo (puedes partir del que está en el archivo)." % nombre)
            else:
                if habia and cartas[nombre].get("imagenes"):   # imágenes viejas guardadas aquí: se conservan
                    carta["imagenes"] = cartas[nombre]["imagenes"]
                cartas[nombre] = carta   # si ya estaba, se reemplaza en su lugar; si no, va al final
                texto = "reemplazada" if habia else "nueva"

        # Las fotos van a imagenes_es.json (una carta por renglón)
        fotos = []   # [(impresión, "nueva" o "reemplazada")]
        if imgs:
            with open(a.imagenes, encoding="utf-8") as f:
                dimg = json.load(f)
            lista = dimg.setdefault("cartas", {}).setdefault(nombre, {}).setdefault("imagenes", [])
            for im in imgs:
                clave = (str(im.get("edicion", "")).lower(), str(im.get("numero", "")))
                et = "%s #%s" % (clave[0].upper(), clave[1])
                im = dict(im, edicion=clave[0], numero=clave[1])
                pos = next((i for i, x in enumerate(lista) if (str(x.get("edicion", "")).lower(), str(x.get("numero", ""))) == clave), None)
                if pos is None:
                    lista.append(im)
                    fotos.append((et, "nueva"))
                elif not de_revisor:
                    raise Problema("Ya hay una imagen en español de %s. Para reemplazarla, deja un comentario con el "
                                   "bloque ```json (con «imagenes»)." % et)
                else:
                    lista[pos] = im
                    fotos.append((et, "reemplazada"))

        if not texto and not fotos:
            raise Problema("«%s» ya está en el archivo con esta misma traducción y el reporte no trae fotos: no hay nada que agregar." % nombre)

        # Se escribe recién cuando todo está bien: si algo falla, ningún archivo queda a medias
        if texto:
            with open(a.archivo, "w", encoding="utf-8") as f:
                f.write(json.dumps(datos, ensure_ascii=False, indent=2) + "\n")
        if fotos:
            with open(a.imagenes, "w", encoding="utf-8") as f:
                f.write(json_imagenes(dimg))

        hecho = []
        if texto:
            hecho.append("%s la traducción de **%s** en `%s`" % ("Reemplacé" if texto == "reemplazada" else "Agregué", nombre, a.archivo))
        for et, como in fotos:
            hecho.append("%s la imagen en español de %s en `%s`" % ("Reemplacé" if como == "reemplazada" else "Agregué", et, a.imagenes))
        mostrar = {nombre: dict(carta)} if texto else {}
        if mostrar:
            mostrar[nombre].pop("imagenes", None)
        if imgs:
            mostrar.setdefault(nombre, {})["imagenes"] = imgs
        with open(sal("carta.txt"), "w", encoding="utf-8") as f:
            f.write(nombre)
        with open(sal("mensaje_commit.txt"), "w", encoding="utf-8") as f:
            f.write("Traducción revisada: %s (#%d)\n\nAprobada en el reporte #%d; sale de %s.\n" % (nombre, a.reporte, a.reporte, origen))
        with open(sal("comentario.md"), "w", encoding="utf-8") as f:
            f.write("%s\n\nSale de %s:\n\n```json\n%s\n```\n\n%s"
                    % ("\n".join("- " + h for h in hecho), origen, json.dumps(mostrar, ensure_ascii=False, indent=2),
                       ("La página muestra la traducción después de la próxima ejecución de «Índice semanal» (los lunes), "
                        "o antes si se lanza a mano desde la pestaña Actions. " if texto else "") +
                       ("Las imágenes se ven en la página en un par de minutos, cuando GitHub la vuelve a publicar." if fotos else "")))
        print("Listo: %s (texto: %s; fotos: %s)" % (nombre, texto or "sin cambios", ", ".join("%s %s" % f for f in fotos) or "ninguna"))
    except Problema as e:
        with open(sal("comentario.md"), "w", encoding="utf-8") as f:
            f.write("No pude aplicar este reporte (no cambié ningún archivo): %s\n\n"
                    "Corrige el reporte, o deja un comentario con el bloque ```json ya corregido, "
                    "y vuelve a ponerle la etiqueta «aprobada» (quítala y ponla de nuevo)." % e)
        print("Problema:", e, file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
