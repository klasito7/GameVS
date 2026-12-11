#!/usr/bin/env python3
"""Robot de Gamevs: junta las noticias de los portales gamer (RSS/Atom).

Lee fuentes.json y data/eventos.json, baja cada feed, completa imágenes,
marca qué notas hablan de cada evento y guarda data/noticias.json.
Si un portal falla, conserva lo que ya había de ese portal.
"""
import hashlib
import html
import json
import os
import re
import sys
import time
import unicodedata
import urllib.request
from datetime import datetime, timedelta, timezone
from urllib.parse import urljoin

import feedparser

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ARCH_FUENTES = os.path.join(RAIZ, "fuentes.json")
ARCH_EVENTOS = os.path.join(RAIZ, "data", "eventos.json")
ARCH_SALIDA = os.path.join(RAIZ, "data", "noticias.json")

DIAS_GUARDADOS = 45
MAX_NOTAS = 700
MAX_IMAGENES_POR_CORRIDA = 40
UA = ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/131.0 Safari/537.36 Gamevs/1.0")


def bajar(url, timeout=25):
    req = urllib.request.Request(url, headers={
        "User-Agent": UA,
        "Accept": "application/rss+xml, application/atom+xml, application/xml, text/xml, text/html;q=0.9, */*;q=0.5",
        "Accept-Language": "es-AR,es;q=0.9",
    })
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read()


def leer_json(ruta, defecto):
    try:
        with open(ruta, encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return defecto


def normal(txt):
    txt = unicodedata.normalize("NFD", (txt or "").lower())
    txt = "".join(c for c in txt if unicodedata.category(c) != "Mn")
    return re.sub(r"\s+", " ", txt)


def limpiar(htm, largo=280):
    txt = re.sub(r"<(script|style)[^>]*>.*?</\1>", " ", htm or "", flags=re.S | re.I)
    txt = re.sub(r"<[^>]+>", " ", txt)
    txt = html.unescape(txt)
    txt = re.sub(r"\s+", " ", txt).strip()
    # Blogger y WordPress suelen cerrar con "La entrada X apareció primero en Y"
    txt = re.sub(r"(La entrada|The post) .{0,200}(apareció primero en|appeared first on).*$", "", txt).strip()
    if len(txt) > largo:
        txt = txt[:largo].rsplit(" ", 1)[0] + "…"
    return txt


def imagen_de(e):
    for clave in ("media_content", "media_thumbnail"):
        for m in e.get(clave) or []:
            u = m.get("url")
            if u:
                return u
    for enc in e.get("enclosures") or []:
        if (enc.get("type") or "").startswith("image") and enc.get("href"):
            return enc["href"]
    bloques = [c.get("value", "") for c in (e.get("content") or [])]
    bloques.append(e.get("summary", ""))
    for b in bloques:
        m = re.search(r"<img[^>]+src=[\"']([^\"']+)[\"']", b or "", re.I)
        if m and not m.group(1).startswith("data:"):
            u = html.unescape(m.group(1))
            # Blogger: pedir una versión más grande de la miniatura
            u = re.sub(r"/s\d{2,4}(-c)?/", "/s800/", u)
            u = re.sub(r"=s\d{2,4}(-c)?$", "=s800", u)
            return u
    return ""


def fecha_de(e):
    for clave in ("published_parsed", "updated_parsed", "created_parsed"):
        t = e.get(clave)
        if t:
            return datetime(*t[:6], tzinfo=timezone.utc).isoformat()
    return datetime.now(timezone.utc).isoformat()


def buscar_feed(web):
    """Si el feed cargado no anda, busca el anunciado en la portada o prueba rutas comunes."""
    candidatos = []
    try:
        portada = bajar(web).decode("utf-8", "ignore")
        for m in re.finditer(r"<link[^>]+>", portada, re.I):
            tag = m.group(0)
            if re.search(r"rel=[\"']alternate", tag, re.I) and re.search(r"(rss|atom)\+xml", tag, re.I):
                h = re.search(r"href=[\"']([^\"']+)", tag, re.I)
                if h and "comments" not in h.group(1):
                    candidatos.append(urljoin(web, html.unescape(h.group(1))))
    except Exception:
        pass
    for ruta in ("feed/", "rss", "feeds/posts/default?alt=rss", "rss.xml", "index.xml"):
        candidatos.append(urljoin(web, ruta))
    vistos = set()
    for c in candidatos:
        if c in vistos:
            continue
        vistos.add(c)
        try:
            f = feedparser.parse(bajar(c))
            if f.entries:
                return c, f
        except Exception:
            continue
    return None, None


def og_image(url):
    try:
        pag = bajar(url, timeout=15)[:400000].decode("utf-8", "ignore")
    except Exception:
        return ""
    for patron in (r"<meta[^>]+property=[\"']og:image[\"'][^>]+content=[\"']([^\"']+)",
                   r"<meta[^>]+content=[\"']([^\"']+)[\"'][^>]+property=[\"']og:image",
                   r"<meta[^>]+name=[\"']twitter:image[\"'][^>]+content=[\"']([^\"']+)"):
        m = re.search(patron, pag, re.I)
        if m:
            return urljoin(url, html.unescape(m.group(1)))
    return ""


def etiquetar(nota, eventos):
    texto = normal(" ".join([nota.get("titulo", ""), nota.get("resumen", ""), " ".join(nota.get("cats", []))]))
    ids = []
    for ev in eventos:
        for p in ev.get("palabras") or []:
            p = normal(p).strip()
            if not p:
                continue
            if re.search(r"(?<![a-z0-9])" + re.escape(p) + r"(?![a-z0-9])", texto):
                ids.append(ev["id"])
                break
    return ids


def main():
    fuentes = leer_json(ARCH_FUENTES, {}).get("portales", [])
    eventos = leer_json(ARCH_EVENTOS, {}).get("eventos", [])
    previo = leer_json(ARCH_SALIDA, {"items": [], "fuentes": {}})
    por_id = {n["id"]: n for n in previo.get("items", [])}
    estado = {}
    nuevas = 0

    for fu in fuentes:
        if not fu.get("activo", True):
            continue
        fid = fu["id"]
        feed_url = fu.get("feed") or ""
        f, error = None, ""
        if feed_url:
            try:
                f = feedparser.parse(bajar(feed_url))
                if not f.entries:
                    error = "el feed vino vacío"
                    f = None
            except Exception as ex:
                error = f"{type(ex).__name__}: {ex}"[:160]
        if f is None and fu.get("web"):
            alt, f2 = buscar_feed(fu["web"])
            if f2:
                feed_url, f, error = alt, f2, ""
        if f is None:
            viejas = sum(1 for n in por_id.values() if n["fuente"] == fid)
            estado[fid] = {"ok": False, "error": error or "no se encontró feed", "feed": feed_url,
                           "notas": viejas, "revisado": datetime.now(timezone.utc).isoformat()}
            print(f"✗ {fu['nombre']}: {estado[fid]['error']}", file=sys.stderr)
            continue
        n_fuente = 0
        for e in f.entries:
            link = e.get("link") or ""
            if not link:
                continue
            nid = hashlib.sha1(link.encode()).hexdigest()[:12]
            cuerpo = ""
            if e.get("content"):
                cuerpo = e["content"][0].get("value", "")
            nota = {
                "id": nid,
                "fuente": fid,
                "titulo": limpiar(e.get("title", ""), 220),
                "link": link,
                "fecha": fecha_de(e),
                "resumen": limpiar(e.get("summary") or cuerpo),
                "imagen": imagen_de(e),
                "autor": limpiar(e.get("author", ""), 60),
                "cats": [limpiar(t.get("term", ""), 40) for t in (e.get("tags") or []) if t.get("term")][:6],
            }
            ant = por_id.get(nid)
            if ant:
                # conservar imagen encontrada antes y la fecha original
                nota["imagen"] = nota["imagen"] or ant.get("imagen", "")
                nota["fecha"] = ant.get("fecha", nota["fecha"])
            else:
                nuevas += 1
            por_id[nid] = nota
            n_fuente += 1
        fechas = sorted((fecha_de(e) for e in f.entries), reverse=True)
        estado[fid] = {"ok": True, "feed": feed_url, "notas": n_fuente,
                       "mas_nueva": fechas[0] if fechas else "", "mas_vieja": fechas[-1] if fechas else "",
                       "revisado": datetime.now(timezone.utc).isoformat()}
        print(f"✓ {fu['nombre']}: {n_fuente} notas en el feed")

    # recortar por antigüedad y cantidad
    limite = (datetime.now(timezone.utc) - timedelta(days=DIAS_GUARDADOS)).isoformat()
    # siempre se guardan las 15 más nuevas de cada portal, aunque sean viejas
    # (portales que publican poco por feed, como los de reviews y podcasts)
    por_fuente = {}
    for n in sorted(por_id.values(), key=lambda n: n.get("fecha", ""), reverse=True):
        por_fuente.setdefault(n["fuente"], []).append(n)
    items = [n for n in por_id.values() if n.get("fecha", "") >= limite]
    ids = {n["id"] for n in items}
    for lista in por_fuente.values():
        for n in lista[:15]:
            if n["id"] not in ids:
                items.append(n)
                ids.add(n["id"])
    items.sort(key=lambda n: n.get("fecha", ""), reverse=True)
    items = items[:MAX_NOTAS]

    # imágenes que faltan: probar og:image de la nota
    buscadas = 0
    for n in items:
        if n.get("imagen") or n.get("sin_imagen"):
            continue
        if buscadas >= MAX_IMAGENES_POR_CORRIDA:
            break
        buscadas += 1
        img = og_image(n["link"])
        if img:
            n["imagen"] = img
        else:
            n["sin_imagen"] = True
        time.sleep(0.3)

    for n in items:
        n["eventos"] = etiquetar(n, eventos)

    salida = {
        "actualizado": datetime.now(timezone.utc).isoformat(),
        "fuentes": estado,
        "items": items,
    }
    os.makedirs(os.path.dirname(ARCH_SALIDA), exist_ok=True)
    with open(ARCH_SALIDA, "w", encoding="utf-8") as f:
        json.dump(salida, f, ensure_ascii=False, indent=0)
    print(f"Listo: {len(items)} notas ({nuevas} nuevas, {buscadas} imágenes buscadas)")


# ---------- PS Plus del mes y ofertas (Blog de PlayStation LATAM) ----------
BLOG_LATAM = "https://blog.latam.playstation.com/feed/"
ARCH_PSPLUS = os.path.join(RAIZ, "data", "psplus.json")
ARCH_DOLAR = os.path.join(RAIZ, "data", "dolar.json")
PLAT = r"(PS4(?:,\s*PS5)?(?:,\s*PS VR2)?|PS5(?:,\s*PS4)?(?:,\s*PS VR2)?|PS VR2)"


def juegos_del_post(htm):
    txt = html.unescape(re.sub(r"<[^>]+>", "\n", htm or ""))
    txt = txt.replace("\xa0", " ")
    vistos, juegos = set(), []
    for linea in txt.split("\n"):
        m = re.match(r"^\s*(.{2,90}?)\s*\|\s*" + PLAT + r"\s*$", linea.strip())
        if m:
            nombre = m.group(1).strip(" *")
            if nombre.lower() not in vistos and not nombre.lower().startswith(("playstation plus", "view and")):
                vistos.add(nombre.lower())
                juegos.append({"nombre": nombre, "plataformas": re.sub(r"\s+", " ", m.group(2))})
    return juegos


def psplus_y_ofertas():
    previo = leer_json(ARCH_PSPLUS, {"posts": []})
    por_link = {p["link"]: p for p in previo.get("posts", [])}
    try:
        f = feedparser.parse(bajar(BLOG_LATAM))
    except Exception as ex:
        print(f"✗ Blog LATAM: {ex}", file=sys.stderr)
        return
    for e in f.entries:
        titulo = limpiar(e.get("title", ""), 220)
        cats = " ".join(t.get("term", "") for t in (e.get("tags") or [])).lower()
        t = titulo.lower()
        tipo = None
        if "playstation plus" in t or "ps plus" in t or "juegos mensuales" in cats or "monthly games" in cats:
            if "catálogo" in t or "catalogo" in t or "extra" in t or "deluxe" in t or "premium" in t:
                tipo = "catalogo"
            elif "mensual" in t or "juegos mensuales" in cats or "monthly games" in cats or "essential" in t:
                tipo = "mensual"
            else:
                tipo = "psplus"
        elif re.search(r"\b(ofertas?|descuentos?|rebajas?|promoci[oó]n|days of play)\b", t):
            tipo = "ofertas"
        if not tipo:
            continue
        cuerpo = e["content"][0].get("value", "") if e.get("content") else e.get("summary", "")
        por_link[e.get("link")] = {
            "tipo": tipo,
            "titulo": titulo,
            "link": e.get("link"),
            "fecha": fecha_de(e),
            "resumen": limpiar(cuerpo, 400),
            "imagen": imagen_de(e),
            "juegos": juegos_del_post(cuerpo),
        }
    posts = sorted(por_link.values(), key=lambda p: p["fecha"], reverse=True)[:40]
    with open(ARCH_PSPLUS, "w", encoding="utf-8") as fh:
        json.dump({"actualizado": datetime.now(timezone.utc).isoformat(), "posts": posts}, fh, ensure_ascii=False, indent=1)
    print(f"✓ PS Plus/ofertas: {len(posts)} posts guardados")


def dolar():
    salida = leer_json(ARCH_DOLAR, {})
    for casa in ("oficial", "tarjeta"):
        try:
            d = json.loads(bajar(f"https://dolarapi.com/v1/dolares/{casa}"))
            salida[casa] = {"compra": d.get("compra"), "venta": d.get("venta"), "fecha": d.get("fechaActualizacion")}
        except Exception as ex:
            print(f"✗ dólar {casa}: {ex}", file=sys.stderr)
    salida["actualizado"] = datetime.now(timezone.utc).isoformat()
    with open(ARCH_DOLAR, "w", encoding="utf-8") as fh:
        json.dump(salida, fh, ensure_ascii=False, indent=1)
    print("✓ dólar", salida.get("oficial"), salida.get("tarjeta"))


if __name__ == "__main__":
    main()
    for paso in (psplus_y_ofertas, dolar):
        try:
            paso()
        except Exception as ex:
            print(f"✗ {paso.__name__}: {ex}", file=sys.stderr)
