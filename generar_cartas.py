#!/usr/bin/env python3
"""Páginas propias de las cartas, para que se encuentren en Google y para que los enlaces compartidos muestren la carta.

Son dos pasos:
  1. «Índice semanal», con All Cards ya descargado:
       python generar_cartas.py --archivo all-cards.descarga      # escribe cartas_datos.json y cartas_enlaces.json
  2. «Publicar la página», después de armar_pagina.py:
       python generar_cartas.py --sitio _site                     # escribe las páginas, sin consultar a Scryfall

carta/<nombre>/   la página completa: texto en español, precios, ediciones y formatos. Son las más jugadas en Commander con versión
                  en español, más las que Scryfall no tiene con texto en español y la traducción no oficial cubre enteras (se avisa en la página).
c/<name>/         una por cada carta en papel: no tiene contenido, solo el nombre y la imagen para WhatsApp y las redes, y abre la carta
                  en la página. No van a Google (noindex).
También escribe carta/index.html (la lista), carta/estilo.css, carta/datos.json, sitemap.xml y robots.txt.

Ninguna página ya publicada se borra ni cambia de dirección, aunque la carta deje de ser de las más jugadas: por eso el paso 1
lee antes carta/datos.json de la página en línea. Si no hay datos nuevos, el paso 2 usa los últimos publicados.
Solo usa la biblioteca estándar de Python.
"""
import argparse, collections, datetime, html, json, os, re, sys, time, unicodedata, urllib.error, urllib.parse, urllib.request

AQUI = os.path.dirname(os.path.abspath(__file__))
DATOS, ENLACES = "cartas_datos.json", "cartas_enlaces.json"
SITIO = "https://anatomiadeunacarta.com"
CAB = {"User-Agent": "AnatomiaDeUnaCarta/1.0 (+https://anatomiadeunacarta.com)", "Accept": "application/json"}
VERSION = 3
MESES = "enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre".split()
FORMATOS = [("commander", "Commander"), ("standard", "Estándar"), ("pioneer", "Pioneer"), ("modern", "Modern"), ("legacy", "Legacy"), ("pauper", "Pauper")]
LEGAL = {"legal": "Legal", "not_legal": "No legal", "banned": "Prohibida", "restricted": "Restringida"}
INGLES = re.compile(r"\b(the|this|target|when|whenever|you|your|enters|with|creature|land|artifact|instant|sorcery|enchantment)\b", re.I)
e = lambda x: html.escape(str(x), quote=True)


# ---------- Datos ----------
def caras(c):
    return c["card_faces"] if c.get("card_faces") else [c]


def imagen(c):
    return (c.get("image_uris") or caras(c)[0].get("image_uris") or {}).get("normal")


def en_espanol(txt):
    return bool(txt) and not INGLES.search(re.sub(r"\([^)]*\)", "", txt))


def puntaje(c):
    """Qué impresión en español mostrar: texto traducido, buena imagen y marco normal; a igualdad, la más nueva."""
    f = caras(c)
    texto = all(en_espanol(x.get("printed_text")) for x in f if x.get("oracle_text"))
    tipo = all(en_espanol(x.get("printed_type_line")) for x in f)
    normal = not c.get("full_art") and c.get("border_color") == "black" and not (set(c.get("frame_effects") or []) & {"showcase", "extendedart", "inverted", "etched"})
    return (texto, bool(imagen(c)) and c.get("image_status") == "highres_scan", tipo, normal, c.get("frame") == "2015", c["released_at"])


def resumir(oid, L):
    """De todas las impresiones de una carta, solo lo que muestra la página."""
    es = [c for c in L if c["lang"] == "es" and imagen(c)]
    en = [c for c in L if c["lang"] == "en" and not c.get("oversized") and c.get("set_type") != "memorabilia" and c.get("border_color") != "gold"]
    if not es or not en:
        return None
    m = max(es, key=puntaje)
    if not puntaje(m)[0] or not all(x.get("printed_name") for x in caras(m)):
        return None
    tipos = [c for c in es if all(en_espanol(x.get("printed_type_line")) for x in caras(c))]
    t = max(tipos, key=lambda c: c["released_at"]) if tipos else None
    F = []
    for i, x in enumerate(caras(m)):
        tl = caras(t)[i].get("printed_type_line") if t and len(caras(t)) > i else None
        F.append({"es": x["printed_name"], "en": x["name"], "mana": x.get("mana_cost") or "", "tipo": tl or x.get("type_line") or m.get("type_line") or "",
                  "texto": x.get("printed_text") or "", "oracle": x.get("oracle_text") or "",
                  "fr": fuerza(x)})
    return armar(oid, F, m, en, len(es))


def fuerza(x):
    return (x["power"] + "/" + x["toughness"]) if x.get("power") is not None else (x.get("loyalty") or "")


def armar(oid, F, m, en, nes=0):
    P = []
    for c in en:
        p = c["prices"]
        n = lambda k: float(p[k]) if p.get(k) else None
        P.append([c["set_name"], c["set"].upper(), c["collector_number"], c["released_at"], n("usd"), n("usd_foil") or n("usd_etched"), n("eur")])
    P.sort(key=lambda x: x[3], reverse=True)
    r = en[0]
    return {"id": oid, "rango": r.get("edhrec_rank") or 999999, "en": r["name"], "caras": F, "img": imagen(m), "set": m["set_name"],
            "colores": "".join(r.get("color_identity") or []), "grupo": (r.get("type_line") or "").split(" — ")[0].split(" // ")[0].split()[-1],
            "legal": {k: r["legalities"].get(k) for k, _ in FORMATOS}, "nes": nes, "imp": P}


def resumir_sin_es(oid, L, T):
    """Una carta sin texto en español en Scryfall (no se imprimió en español, o se imprimió y nadie cargó su texto): lleva la traducción no oficial, y solo si cubre el tipo y todos sus renglones."""
    en = [c for c in L if c["lang"] == "en" and not c.get("oversized") and c.get("set_type") != "memorabilia" and c.get("border_color") != "gold" and imagen(c)]
    x = T["c"].get(oid) or T["c"].get(en[0]["name"]) if en else None
    if not x or not x.get("f") or not any(f[1] for f in x["f"]):
        return None
    t = T["t"]
    m = max(en, key=lambda c: (c.get("image_status") == "highres_scan", not c.get("full_art") and c.get("border_color") != "borderless" and not c.get("frame_effects"), c["released_at"]))
    es = [c for c in L if c["lang"] == "es" and len(caras(c)) == len(caras(m))]
    con = [c for c in es if all(f.get("printed_name") and f["printed_name"] != f.get("name") for f in caras(c))]
    nom = [f["printed_name"] for f in caras(max(con, key=lambda c: c["released_at"]))] if con else None   # el nombre impreso sí está
    foto = [c for c in es if imagen(c) and c.get("image_status") == "highres_scan"]
    if len(caras(m)) != len(x["f"]):
        return None
    F = []
    for i, (a, f) in enumerate(zip(caras(m), x["f"])):
        es_ = nom[i] if nom else a["name"]
        oracle = a.get("oracle_text") or ""
        L1 = [l for l in oracle.split("\n") if re.sub(r"\s*\([^()]*\)", "", l).strip()]
        if f[0] is None or any(r is None for r in f[1]) or len(L1) != len(f[1]):
            return None
        texto = "\n".join(t[r[0] if isinstance(r, list) else r].replace("CARDNAME", es_) for r in f[1]).replace(" ó ", " o ")
        F.append({"es": es_, "en": a["name"], "mana": a.get("mana_cost") or "", "tipo": t[f[0]], "texto": texto, "oracle": oracle, "fr": fuerza(a)})
    r = armar(oid, F, max(foto, key=lambda c: c["released_at"]) if foto else m, en, len(es))
    r["tr"] = 2 if es else 1   # 2: existe impresa en español, pero sin su texto
    if foto:
        r["foto"] = 1
    mec = [[a[1], a[2]] for a in (T["mec"][k] for k in x.get("m", [])) if a[1] and a[2]]
    if mec:
        r["mec"] = mec
    return r


# De cada impresión se guarda solo esto: All Cards entero no entra en la memoria
CAMPOS = ("lang", "name", "set", "set_name", "set_type", "collector_number", "released_at", "prices", "edhrec_rank", "color_identity", "type_line", "legalities",
          "border_color", "full_art", "frame", "frame_effects", "image_status", "oversized", "printed_name", "printed_text", "printed_type_line", "oracle_text", "mana_cost",
          "power", "toughness", "loyalty", "layout")
CAMPOS_CARA = ("name", "printed_name", "printed_text", "printed_type_line", "type_line", "oracle_text", "mana_cost", "power", "toughness", "loyalty")


def recortar(c):
    d = {k: c[k] for k in CAMPOS if c.get(k) is not None}
    d["prices"] = {k: c["prices"].get(k) for k in ("usd", "usd_foil", "usd_etched", "eur")}
    if c.get("image_uris"):
        d["image_uris"] = {"normal": c["image_uris"].get("normal")}
    if c.get("card_faces"):
        d["card_faces"] = [dict({k: f[k] for k in CAMPOS_CARA if f.get(k) is not None}, **({"image_uris": {"normal": f["image_uris"].get("normal")}} if f.get("image_uris") else {})) for f in c["card_faces"]]
    return d


def desde_archivo(ruta, n_es, n_tr, previas):
    """Recorre All Cards una vez. Devuelve las cartas con página propia y la lista para los enlaces de todas."""
    from generar_indice_disenos import leer_tarjetas
    por = collections.defaultdict(list)
    for c in leer_tarjetas(ruta):
        oid = c.get("oracle_id") or (c.get("card_faces") or [{}])[0].get("oracle_id")
        if oid and c.get("lang") in ("es", "en") and "paper" in (c.get("games") or []) and c.get("layout") not in ("art_series", "reversible_card"):
            por[oid].append(recortar(c))
    with open(os.path.join(AQUI, "traduccion_es.json"), encoding="utf-8") as f:
        T = json.load(f)
    viejas = {p["id"]: p for p in previas}
    rango = lambda o: min((c["edhrec_rank"] for c in por[o] if c.get("edhrec_rank")), default=10 ** 6)
    R, hay, ne, nt = [], set(), 0, 0
    for o in sorted(por, key=lambda o: (rango(o), o)):
        L = por[o]
        tipo = L[0].get("type_line") or ""
        if o not in viejas and (rango(o) == 10 ** 6 or "Basic" in tipo.split(" — ")[0].split() or L[0].get("layout") in ("token", "double_faced_token", "emblem")):
            continue
        r = None
        if o in viejas or ne < n_es:
            r = resumir(o, L)
        if r:
            ne += 1
        elif (o in viejas or nt < n_tr) and not any(c["lang"] == "es" and any(f.get("printed_text") for f in caras(c)) for c in L):
            r = resumir_sin_es(o, L, T)
            nt += bool(r)
        r = r or viejas.get(o)
        if r:
            R.append(r)
            hay.add(o)
    R += [p for k, p in viejas.items() if k not in hay]
    # Enlaces para compartir: [nombre en inglés, nombre en español o 0, imagen]
    fichas = {v: k for k, v in (T.get("fichas") or {}).items()}
    E, usados = [], set()
    for o in sorted(por, key=lambda o: (rango(o), o)):
        L = [c for c in por[o] if imagen(c)]
        if not L:
            continue
        en = [c for c in L if c["lang"] == "en" and not c.get("oversized")] or L
        es = [c for c in L if c["lang"] == "es" and all(f.get("printed_name") for f in caras(c)) and any(f["printed_name"] != f.get("name") for f in caras(c))]
        buenas = [c for c in es if c.get("image_status") == "highres_scan"]
        m = max(buenas, key=puntaje) if buenas else max(en, key=lambda c: (c.get("image_status") == "highres_scan", c.get("border_color") == "black" and not c.get("full_art"), c["released_at"]))
        k = slug(m["name"])
        if not k or k in usados:
            continue
        usados.add(k)
        ne_ = " // ".join(f["printed_name"] for f in caras(max(es, key=puntaje))) if es else fichas.get(m["name"])
        E.append([m["name"], ne_ if ne_ and ne_ != m["name"] else 0, imagen(m)])
    print("Con página propia: %d en español y %d con traducción no oficial · enlaces para compartir: %d" % (len(R) - sum(bool(c.get("tr")) for c in R), sum(bool(c.get("tr")) for c in R), len(E)))
    return sorted(R, key=lambda c: c["rango"]), E


def slug(t):
    t = unicodedata.normalize("NFD", t.lower())
    return re.sub(r"[^a-z0-9]+", "-", "".join(c for c in t if not unicodedata.combining(c)).replace("'", "")).strip("-")


def direcciones(C, previas):
    """Cada carta conserva la dirección con la que se publicó por primera vez."""
    viejo = {p["id"]: p["slug"] for p in previas}
    usados = set(viejo.values())
    for c in C:
        if c["id"] in viejo:
            c["slug"] = viejo[c["id"]]
            continue
        s = slug(c["caras"][0]["es"])
        if not s or s in usados or s == "index":
            s = (s + "-" + slug(c["en"])).strip("-")
        usados.add(s)
        c["slug"] = s


# ---------- Páginas ----------
TIPOS = {"Creature": "Criatura", "Artifact": "Artefacto", "Enchantment": "Encantamiento", "Instant": "Instantáneo", "Sorcery": "Conjuro", "Land": "Tierra", "Planeswalker": "Planeswalker", "Battle": "Batalla"}


def tipo_es(t):
    """Si ninguna impresión en español trae el tipo traducido, se muestra solo el tipo principal en español."""
    if en_espanol(t):
        return t
    p = t.split(" — ")[0].split()
    return " ".join(TIPOS[x] for x in p if x in TIPOS) + (" legendaria" if "Creature" in p else " legendario") * ("Legendary" in p) or t


def texto_es(c, f):
    """En las cartas dobles el texto impreso termina con el recordatorio de la otra cara: se corta donde termina el texto de esta."""
    L = [x for x in f["texto"].split("\n") if x.strip()]
    n = len([x for x in f["oracle"].split("\n") if x.strip()])
    return "\n".join(L[:n] if len(c["caras"]) > 1 and len(L) > n else L)


def num(x):
    return "{:,.2f}".format(x).replace(",", " ").replace(".", ",").replace(" ", ".")


def simbolos(t):
    t = e(t)
    t = re.sub(r"\{([^}]+)\}", lambda m: '<img class="s" src="https://svgs.scryfall.io/card-symbols/%s.svg" alt="{%s}" width="16" height="16">' % (urllib.parse.quote(m.group(1).replace("/", "")), m.group(1)), t)
    return t


def parrafos(t):
    return "".join("<p>%s</p>" % simbolos(x) for x in t.split("\n") if x.strip())


def fecha(f):
    return "%d de %s de %s" % (int(f[8:10]), MESES[int(f[5:7]) - 1], f[:4])


MEDIDAS = '<meta property="og:image:width" content="488"><meta property="og:image:height" content="680">'


def enlace(en, es, img):
    """La página de un enlace compartido: WhatsApp y las redes leen el nombre y la imagen; quien la abre pasa enseguida a la carta."""
    app, nom = "/?carta=" + urllib.parse.quote(en), "%s (%s)" % (es, en) if es else en
    d = "Diseño, texto en español, impresiones y precios de esta carta de Magic."
    return """<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>%s</title><meta name="robots" content="noindex"><meta name="description" content="%s">
<meta property="og:type" content="website"><meta property="og:site_name" content="Anatomía de una Carta"><meta property="og:title" content="%s"><meta property="og:description" content="%s"><meta property="og:image" content="%s">%s<meta name="twitter:card" content="summary">
<script>location.replace(%s)</script><meta http-equiv="refresh" content="0;url=%s"></head><body style="font:18px sans-serif;padding:24px"><a href="%s">Ver %s</a></body></html>
""" % (e(nom), d, e(nom), d, e(img), MEDIDAS, json.dumps(app), e(app), e(app), e(nom))


def marco(titulo, desc, url, cuerpo, img=None, datos=None):
    return """<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>%s</title><meta name="description" content="%s"><link rel="canonical" href="%s">
<meta property="og:type" content="website"><meta property="og:locale" content="es_AR"><meta property="og:site_name" content="Anatomía de una Carta"><meta property="og:title" content="%s"><meta property="og:description" content="%s"><meta property="og:url" content="%s"><meta property="og:image" content="%s">%s
<link rel="icon" href="/favicon.ico" sizes="any"><link rel="icon" href="/icono.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/icono-apple-180.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@110,900&family=Barlow:wght@400;500;600;700&family=Barlow+Condensed:wght@700&display=swap">
<link rel="stylesheet" href="/carta/estilo.css?v=%d">
<script src="/medir.js" defer></script>
<script>try{var t=localStorage.getItem('mtg-tema');if(t==='dark'||t==='light')document.documentElement.setAttribute('data-theme',t)}catch(e){}</script>
%s</head><body>
<header class="cab"><a class="marca" href="/"><img src="/icono.svg" alt="" width="34" height="34">Anatomía de una Carta</a><nav aria-label="Principal"><a href="/">Buscador</a><a href="/carta/">Cartas</a></nav></header>
<main>%s</main>
<footer class="pie">Imágenes, precios y datos de las cartas: <a href="https://scryfall.com" rel="noopener">Scryfall</a>. Contenido de fans no oficial, permitido por la Política de contenido de fans de Wizards of the Coast; no está aprobado ni respaldado por Wizards. Algunos materiales usados son propiedad de Wizards of the Coast. ©Wizards of the Coast LLC.<br><a class="opina" data-opinion hidden>Danos tu opinión</a></footer>
</body></html>
""" % (e(titulo), e(desc), e(url), e(titulo), e(desc), e(url), e(img or SITIO + "/compartir.png"), MEDIDAS if img else "", VERSION,
       '<script type="application/ld+json">%s</script>\n' % json.dumps(datos, ensure_ascii=False).replace("<", "\\u003c") if datos else "", cuerpo)


def nombres(c):
    return " // ".join(f["es"] for f in c["caras"]), c["en"]


PARECIDAS = {}


def parecidas(c, todas):
    """Ocho cartas del mismo tipo y los mismos colores, con una popularidad similar (si no alcanzan, del mismo tipo)."""
    if not PARECIDAS:
        for x in todas:
            PARECIDAS.setdefault((x["grupo"], x["colores"]), []).append(x)
            PARECIDAS.setdefault((x["grupo"], None), []).append(x)
    L = []
    for k in ((c["grupo"], c["colores"]), (c["grupo"], None)):
        L += sorted((x for x in PARECIDAS[k] if x is not c and x not in L), key=lambda x: abs(x["rango"] - c["rango"]))[:8 - len(L)]
    return L


def pagina(c, todas, dia):
    es, en = nombres(c)
    url = "%s/carta/%s/" % (SITIO, c["slug"])
    conp = sorted((p for p in c["imp"] if p[4]), key=lambda p: p[4])
    igual = es == en
    par = es if igual else "%s (%s)" % (es, en)
    tr = bool(c.get("tr"))
    cosa = "traducción no oficial" if tr else "texto completo"
    n = len(c["imp"])
    imps = "1 impresión" if n == 1 else "%d impresiones" % n
    if conp:
        a, b = conp[0], conp[-1]
        precio = "La versión más barata de %s cuesta <b>USD %s</b> (%s)" % (e(es), num(a[4]), e(a[0]))
        precio += " y la más cara, <b>USD %s</b> (%s)." % (num(b[4]), e(b[0])) if b[4] > a[4] else "."
        desc = "%s en español: %s, legalidad y precio desde USD %s. Compara %s." % (par, cosa, num(a[4]), "su impresión" if n == 1 else "sus %d impresiones" % n)
    else:
        precio = "Scryfall no tiene ahora un precio de referencia sin foil para %s." % e(es)
        desc = "%s en español: %s, legalidad e impresiones." % (par, cosa)
    caras_h = ""
    for i, f in enumerate(c["caras"]):
        caras_h += '<section class="cara">%s<p class="tipo">%s%s%s</p><div class="texto">%s</div>%s</section>' % (
            "<h2>%s</h2>" % e(f["es"]) if len(c["caras"]) > 1 else "<h2>Traducción al español</h2>" if tr else "<h2>Texto en español</h2>",
            e(tipo_es(f["tipo"])), ' <span class="mana">%s</span>' % simbolos(f["mana"]) if f["mana"] else "", ' <span class="fr">%s</span>' % e(f["fr"]) if f["fr"] else "",
            parrafos(texto_es(c, f)) or "<p>Esta carta no tiene texto de reglas.</p>",
            "<details><summary>Ver el texto en inglés</summary><div lang=\"en\">%s</div></details>" % parrafos(f["oracle"]) if f["oracle"] else "")
    if tr:
        caras_h += '<p class="aviso">%s La traducción no es oficial: está armada con los textos oficiales en español de otras cartas. Ante una duda de reglas, vale el texto en inglés.</p>' % (
            "Esta carta existe en español, pero no tenemos su texto impreso." if c["tr"] == 2 else "No encontramos una versión de esta carta impresa en español.")
    mec = "<section><h2>Mecánicas de esta carta</h2><dl class=\"mec\">%s</dl></section>" % "".join("<dt>%s</dt><dd>%s</dd>" % (simbolos(k), simbolos(v)) for k, v in c["mec"]) if c.get("mec") else ""
    leg = "".join('<li class="f-%s"><span>%s</span><b>%s</b></li>' % (e(c["legal"].get(k) or ""), nom, LEGAL.get(c["legal"].get(k), "Sin datos")) for k, nom in FORMATOS)
    celda = lambda x: num(x) if x else "—"
    filas = "".join("<tr><th scope=\"row\">%s <small>%s #%s</small></th><td>%s</td><td>%s</td><td>%s</td></tr>" % (e(p[0]), e(p[1]), e(p[2]), p[3][:4], celda(p[4]), celda(p[5])) for p in (conp + [p for p in c["imp"] if not p[4]])[:12])
    app = "/?carta=" + urllib.parse.quote(c["en"])
    otras = parecidas(c, todas)
    rel = "".join('<li><a href="/carta/%s/">%s</a></li>' % (x["slug"], e(nombres(x)[0])) for x in otras)
    cuerpo = """
<nav class="miga" aria-label="Ruta"><a href="/">Inicio</a> › <a href="/carta/">Cartas</a> › <span>%s</span></nav>
<article class="ficha"><div class="foto"><img src="%s" alt="Carta %s%s, edición %s" width="488" height="680"></div>
<div class="datos"><h1>%s</h1>%s<p class="precio">%s</p>
<p class="acc"><a class="b1" href="%s">Ver diseño e impresiones</a></p>%s</div></article>
<section><h2>Precio de %s por edición</h2><p class="nota">Precios de referencia de Scryfall al %s, en dólares. %s</p>
<div class="tabla"><table><thead><tr><th scope="col">Edición</th><th scope="col">Año</th><th scope="col">Normal</th><th scope="col">Foil</th></tr></thead><tbody>%s</tbody></table></div>
%s</section>%s
<section><h2>¿Dónde se puede jugar?</h2><ul class="legal">%s</ul></section>
<section><h2>Otras cartas</h2><ul class="otras">%s</ul></section>
""" % (e(es), e(c["img"]), e(es), "" if tr and not c.get("foto") else " en español", e(c["set"]), e(es), '<p class="ingles">Sin versión en español conocida</p>' if tr and igual and c["tr"] == 1 else "" if igual else '<p class="ingles"><span lang="en">%s</span> en inglés</p>' % e(en), precio, e(app), caras_h,
       e(es), fecha(dia), "Se muestran las 12 más baratas de %d." % n if n > 12 else "La carta tiene %s." % imps, filas,
       '<p><a href="%s">Comparar las %d impresiones con imagen</a></p>' % (e(app), n) if n > 12 else "", mec, leg, rel)
    datos = {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": 1, "name": "Inicio", "item": SITIO + "/"},
        {"@type": "ListItem", "position": 2, "name": "Cartas", "item": SITIO + "/carta/"},
        {"@type": "ListItem", "position": 3, "name": es, "item": url}]}
    titulo = "%s en español: %s y precio" % (par, "traducción" if tr else "texto")
    return marco(titulo, desc, url, cuerpo, c["img"], datos)


def lista(C, dia):
    G = {}
    for c in sorted(C, key=lambda c: slug(nombres(c)[0])):
        k = slug(nombres(c)[0])[:1].upper()
        G.setdefault(k if k.isalpha() else "0-9", []).append(c)
    h = "".join('<section><h2 id="%s">%s</h2><ul class="az">%s</ul></section>' % (k, k, "".join('<li><a href="/carta/%s/">%s</a>%s</li>' % (c["slug"], e(nombres(c)[0]), "" if nombres(c)[0] == c["en"] else ' <small lang="en">%s</small>' % e(c["en"])) for c in L)) for k, L in G.items())
    cuerpo = '<nav class="miga" aria-label="Ruta"><a href="/">Inicio</a> › <span>Cartas</span></nav><h1>Cartas de Magic en español</h1><p class="intro">Texto en español, precio y ediciones de %s cartas: las más jugadas en Commander. Para cualquier otra, usa el <a href="/">buscador</a>.</p><p class="letras">%s</p>%s' % (num(len(C))[:-3], " ".join('<a href="#%s">%s</a>' % (k, k) for k in G), h)
    return marco("Cartas de Magic en español: texto y precios | Anatomía de una Carta", "%s cartas de Magic con su texto en español, su nombre en inglés, sus ediciones y su precio." % num(len(C))[:-3], SITIO + "/carta/", cuerpo)


CSS = """:root{--fondo:#e2eae5;--card:#fff;--ink:#12302a;--mut:#4c645c;--line:#c3d1ca;--gold:#7a5710;--link:#22558c;--ok:#22633a;--bad:#a5301d}
@media (prefers-color-scheme:dark){:root:not([data-theme=light]){--fondo:#0b1f1b;--card:#173a33;--ink:#efe9da;--mut:#a9bdb2;--line:#2c5249;--gold:#d4a64a;--link:#8db8ec;--ok:#7cc495;--bad:#f0a092;color-scheme:dark}}
:root[data-theme=dark]{--fondo:#0b1f1b;--card:#173a33;--ink:#efe9da;--mut:#a9bdb2;--line:#2c5249;--gold:#d4a64a;--link:#8db8ec;--ok:#7cc495;--bad:#f0a092;color-scheme:dark}
*{box-sizing:border-box}body{margin:0;background:var(--fondo);color:var(--ink);font:17px/1.5 Barlow,system-ui,sans-serif}
a{color:var(--link)}a:focus-visible,summary:focus-visible{outline:3px solid #2f6fb2;outline-offset:2px}
.cab,main,.pie{max-width:1080px;margin:0 auto;padding:16px 20px}
.cab{display:flex;align-items:center;justify-content:space-between;gap:8px 16px;flex-wrap:wrap}.cab nav{display:flex;gap:4px}.cab nav a{display:inline-flex;align-items:center;min-height:44px;padding:0 12px;color:var(--ink);font-weight:600}
.marca{display:flex;align-items:center;gap:10px;min-height:44px;color:var(--ink);text-decoration:none;font:700 22px/1 'Barlow Condensed',sans-serif}
.miga{color:var(--mut);font-size:14.5px;margin-bottom:18px}.miga a{display:inline-block;padding:4px 0}
h1{font:900 clamp(32px,5.5vw,50px)/1.04 Archivo,sans-serif;font-stretch:110%;margin:0 0 6px;text-wrap:balance;overflow-wrap:break-word}h2{font:700 26px/1.15 'Barlow Condensed',sans-serif;margin:34px 0 10px}
.ficha{display:grid;grid-template-columns:minmax(0,340px) minmax(0,1fr);gap:36px;align-items:start}.foto img{display:block;width:100%;height:auto;border-radius:4.75%/3.4%}
.ingles{margin:0;color:var(--mut);font-size:19px}.precio{font-size:19px;margin:16px 0}.precio b{color:var(--gold);white-space:nowrap}
.b1{display:inline-flex;align-items:center;min-height:48px;padding:0 20px;border-radius:12px;background:#d4a64a;color:#1c1408;font-weight:700;text-decoration:none}
.cara h2{margin-top:26px}.tipo{font-weight:600;margin:0 0 8px}.mana{margin-left:8px;white-space:nowrap}.fr{margin-left:8px;font-weight:700}.texto p{margin:0 0 8px}.s{width:1em;height:1em;vertical-align:-.12em;margin:0 1px}
summary{cursor:pointer;color:var(--link);min-height:36px;padding:6px 0}details p{margin:0 0 8px;color:var(--mut)}
.nota,.intro{color:var(--mut);margin:0 0 12px}.tabla{overflow-x:auto;background:var(--card);border:1px solid var(--line);border-radius:14px}table{width:100%;border-collapse:collapse}th,td{padding:10px 14px;text-align:right;border-top:1px solid var(--line);font-variant-numeric:tabular-nums}thead th{border:0;color:var(--mut);font-size:14.5px}th:first-child{text-align:left}tbody th{font-weight:600}th small{color:var(--mut);font-weight:400;white-space:nowrap}
ul{list-style:none;margin:0;padding:0}.legal{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:10px}.legal li{display:flex;flex-direction:column;padding:10px 14px;background:var(--card);border:1px solid var(--line);border-radius:12px}.legal span{color:var(--mut);font-size:14.5px}.f-legal b{color:var(--ok)}.f-banned b{color:var(--bad)}
.aviso{margin:14px 0 0;padding:12px 14px;border-radius:12px;background:var(--card);border:1px solid var(--line);color:var(--mut);font-size:15.5px}.mec dt{font-weight:700;margin-top:10px}.mec dd{margin:2px 0 0;color:var(--mut)}
.otras{display:flex;flex-wrap:wrap;gap:8px}.otras a{display:inline-flex;align-items:center;min-height:44px;padding:0 14px;background:var(--card);border:1px solid var(--line);border-radius:22px;color:var(--ink);text-decoration:none;font-weight:600}
.az{columns:3 260px;column-gap:28px}.az li{break-inside:avoid;padding:5px 0}.az small{color:var(--mut)}.letras a{display:inline-flex;align-items:center;justify-content:center;min-width:40px;min-height:40px;font-weight:700}
.pie{margin-top:40px;border-top:1px solid var(--line);color:var(--mut);font-size:14px}
.opina:not([hidden]){display:inline-flex;align-items:center;min-height:44px;margin-top:12px;padding:0 16px;border:1px solid var(--line);border-radius:12px;background:var(--card);color:var(--ink);font-size:15px;font-weight:700;text-decoration:none}
@media (max-width:720px){.ficha{grid-template-columns:minmax(0,1fr);gap:20px}.foto{max-width:280px;margin:0 auto}th,td{padding:10px 9px}tbody th small{display:block}.cab nav a:first-child{padding-left:0}}
"""


def escribir(ruta, txt):
    os.makedirs(os.path.dirname(ruta), exist_ok=True)
    with open(ruta, "w", encoding="utf-8") as f:
        f.write(txt)


def publicados():
    """carta/datos.json de la página en línea (None si todavía no existe)."""
    try:
        with urllib.request.urlopen(urllib.request.Request(SITIO + "/carta/datos.json?t=%d" % time.time(), headers=CAB), timeout=120) as r:
            return json.load(r)
    except urllib.error.HTTPError as x:
        # Solo un 404 significa «primera vez». Con otro error no se sabe qué direcciones ya existen: mejor no inventarlas.
        if x.code != 404:
            raise
    return None


def leer(ruta):
    with open(ruta, encoding="utf-8") as f:
        return json.load(f)


def generar(a):
    J = leer(a.previos) if a.previos else publicados()
    previas = J["cartas"] if J else []
    C, E = desde_archivo(a.archivo, a.cartas, a.traducidas, previas)
    if len(C) < max(a.cartas * 0.8, len(previas)) or len(E) < 30000:
        raise SystemExit("Salieron %d cartas y %d enlaces: son menos de lo esperado. Quedan los datos anteriores." % (len(C), len(E)))
    direcciones(C, previas)
    for ruta, x in ((DATOS, {"v": VERSION, "fecha": datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds"), "cartas": C}), (ENLACES, E)):
        escribir(os.path.join(a.salida, ruta), json.dumps(x, ensure_ascii=False, separators=(",", ":")))


def publicar(a):
    pon = lambda x: os.path.join(a.sitio, x)
    J = leer(pon(DATOS)) if os.path.exists(pon(DATOS)) else publicados()
    if not J:
        raise SystemExit("No hay datos de las cartas: corre «Índice semanal».")
    C, dia = J["cartas"], J["fecha"][:10]
    for c in C:
        escribir(pon("carta/%s/index.html" % c["slug"]), pagina(c, C, dia))
    escribir(pon("carta/index.html"), lista(C, dia))
    escribir(pon("carta/estilo.css"), CSS)
    escribir(pon("carta/datos.json"), json.dumps(J, ensure_ascii=False, separators=(",", ":")))
    E = leer(pon(ENLACES)) if os.path.exists(pon(ENLACES)) else []
    for en, es, img in E:
        escribir(pon("c/%s/index.html" % slug(en)), enlace(en, es, img))
    for x in (DATOS, ENLACES):   # ya están en las páginas: no hace falta publicarlos sueltos
        if os.path.exists(pon(x)):
            os.remove(pon(x))
    U = [SITIO + "/", SITIO + "/carta/"] + ["%s/carta/%s/" % (SITIO, c["slug"]) for c in C]
    escribir(pon("sitemap.xml"), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + "".join("<url><loc>%s</loc><lastmod>%s</lastmod></url>\n" % (u, dia) for u in U) + "</urlset>\n")
    escribir(pon("robots.txt"), "User-agent: *\nAllow: /\n\nSitemap: %s/sitemap.xml\n" % SITIO)
    print("Páginas de cartas: %d · enlaces para compartir: %d (datos del %s)" % (len(C), len(E), dia))


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--sitio", default="_site")
    ap.add_argument("--archivo", help="All Cards ya descargado: en vez de publicar, prepara los datos")
    ap.add_argument("--cartas", type=int, default=3000, help="cuántas con versión en español")
    ap.add_argument("--traducidas", type=int, default=200, help="cuántas sin texto en español, con traducción no oficial completa")
    ap.add_argument("--previos", help="datos.json anterior (por defecto, el publicado en la página)")
    ap.add_argument("--salida", default=AQUI, help="dónde dejar los datos")
    a = ap.parse_args()
    generar(a) if a.archivo else publicar(a)


if __name__ == "__main__":
    sys.exit(main())
