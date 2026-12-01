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
  3. Las fotos que la persona arrastró a «Imagen en español» pasan a «imagenes», con la edición y el número
     de la línea «Edición: … · Número: …». Sin fotos, la carta queda sin «imagenes».

Escribe el archivo y deja en la carpeta de trabajo (--salida) tres archivos para el paso siguiente:
mensaje_commit.txt, comentario.md y carta.txt. Si algo no cuadra, termina con error y deja el motivo en
comentario.md, sin tocar traducciones_revisadas.json.
"""
import argparse
import json
import os
import re
import subprocess
import sys

ARCHIVO = "traducciones_revisadas.json"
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


def campos(seccion):
    """Lo que la persona escribió bajo cada renglón: {"nombre": "…", "tipo": "…", 0: "…", 1: "…"}.
    Toma todo lo que haya entre un renglón del reporte y el siguiente, sin el «> Traducción:» del principio
    (por si escribió la traducción en una línea nueva o en varias)."""
    vals, actual = {}, None
    for l in seccion.split("\n"):
        s = l.strip()
        m = re.match(r"^(\d+)\.\s", s)
        if s.startswith("**Nombre:**"):
            actual = "nombre"
        elif s.startswith("**Tipo:**"):
            actual = "tipo"
        elif m:
            actual = int(m.group(1)) - 1
        elif actual is not None and s:
            s = re.sub(r"^(>\s*)+", "", s)
            s = re.sub(r"^Traducci[oó]n:\s*", "", s, flags=re.I).strip()
            if s:
                vals[actual] = (vals.get(actual, "") + " " + s).strip()
            continue
        else:
            continue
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


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--repo", default=os.environ.get("GITHUB_REPOSITORY"))
    ap.add_argument("--reporte", type=int, default=int(os.environ.get("REPORTE") or 0))
    ap.add_argument("--archivo", default=ARCHIVO)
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

        with open(a.archivo, encoding="utf-8") as f:
            datos = json.load(f)
        cartas = datos.setdefault("cartas", {})
        habia = nombre in cartas
        if habia and not de_revisor:
            # No se pisa una carta que ya estaba (pudo haberse corregido a mano) sin un bloque JSON explícito
            raise Problema("«%s» ya está en el archivo. Para reemplazarla, deja un comentario con el bloque ```json "
                           "completo (puedes partir del que está en el archivo)." % nombre)
        if habia and "imagenes" not in carta and cartas[nombre].get("imagenes"):   # se conservan las imágenes que tenía
            carta["imagenes"] = cartas[nombre]["imagenes"]
        cartas[nombre] = carta   # si ya estaba, se reemplaza en su lugar; si no, va al final
        with open(a.archivo, "w", encoding="utf-8") as f:
            f.write(json.dumps(datos, ensure_ascii=False, indent=2) + "\n")

        with open(sal("carta.txt"), "w", encoding="utf-8") as f:
            f.write(nombre)
        with open(sal("mensaje_commit.txt"), "w", encoding="utf-8") as f:
            f.write("Traducción revisada: %s (#%d)\n\nAprobada en el reporte #%d; sale de %s.\n" % (nombre, a.reporte, a.reporte, origen))
        with open(sal("comentario.md"), "w", encoding="utf-8") as f:
            f.write("%s **%s** en `%s`, con %s:\n\n```json\n%s\n```\n\n"
                    "La página la muestra después de la próxima ejecución de «Índice semanal» (los lunes), "
                    "o antes si se lanza a mano desde la pestaña Actions."
                    % ("Reemplacé" if habia else "Agregué", nombre, a.archivo, origen,
                       json.dumps({nombre: carta}, ensure_ascii=False, indent=2)))
        print("Listo: %s (%s)" % (nombre, "reemplazada" if habia else "nueva"))
    except Problema as e:
        with open(sal("comentario.md"), "w", encoding="utf-8") as f:
            f.write("No pude pasar este reporte a `%s`: %s\n\n"
                    "Corrige el reporte, o deja un comentario con el bloque ```json ya corregido, "
                    "y vuelve a poner la etiqueta «aprobada»." % (a.archivo, e))
        print("Problema:", e, file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
