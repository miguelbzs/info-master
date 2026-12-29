#!/usr/bin/env python3
"""Lee páginas oficiales con el navegador del entorno (Playwright), incluidas las que se cargan con JavaScript.
Uso: python3 scripts/leer_web.py CARPETA nombre=url [nombre2=url2 ...]
Guarda en CARPETA: nombre.txt (texto visible), nombre.tc (todo el texto, también el de los desplegables) y nombre.lnk (enlaces).
Lleva en CARPETA/n el recuento de consultas y se detiene al llegar a 98 (el límite por sesión es 100, buscador incluido).
Variable CL: expresión regular de un botón que se pulsa varias veces, p. ej. CL='show more results'.
Variable AC=1: abre los desplegables del contenido principal antes de leer.
En uva.nl, añade a la URL «#students-with-international-prior-education» para que se carguen los requisitos.
Usa una carpeta temporal, fuera del repositorio."""
import os, re, sys
from playwright.sync_api import sync_playwright

JS_TEXTO = r"""(()=>{const c=document.body.cloneNode(true);
c.querySelectorAll('script,style,svg').forEach(e=>e.remove());
c.querySelectorAll('p,li,h1,h2,h3,h4,tr,div,dt,dd,td').forEach(e=>e.append('\n'));
return c.textContent.replace(/[ \t]+/g,' ').replace(/\n\s*\n+/g,'\n')})()"""
JS_ENLACES = r"[...document.links].map(a=>a.textContent.trim().replace(/\s+/g,' ')+' | '+a.href)"

def main():
    dest, pares, boton = sys.argv[1], sys.argv[2:], os.environ.get("CL")
    os.makedirs(dest, exist_ok=True)
    cont = os.path.join(dest, "n")
    n = int(open(cont).read()) if os.path.exists(cont) else 0
    def guardar(k, ext, s):
        with open(os.path.join(dest, f"{k}.{ext}"), "w", encoding="utf-8") as f: f.write(s)
    with sync_playwright() as pw:
        nav = pw.chromium.launch(); ctx = nav.new_context(locale="en-GB")
        ctx.route("**/*", lambda x: x.abort() if x.request.resource_type in ("image", "media", "font") else x.continue_())
        for par in pares:
            if n >= 98: print("Límite de consultas alcanzado"); break
            k, url = par.split("=", 1); n += 1
            with open(cont, "w") as f: f.write(str(n))
            p = ctx.new_page()
            try:
                r = p.goto(url, timeout=30000, wait_until="commit")
                try: p.wait_for_load_state("domcontentloaded", timeout=20000)
                except Exception: pass  # página lenta: se lee lo que haya cargado
                p.wait_for_timeout(3500)
                previo = ""
                for _ in range(20 if boton else 0):
                    e = p.get_by_text(re.compile(boton, re.I)).last
                    if not e.count() or not e.is_visible(): break
                    previo += p.evaluate("document.body.innerText") + "\n"
                    e.dispatch_event("click"); p.wait_for_timeout(1500)
                if os.environ.get("AC"):  # abre los desplegables que cargan su contenido al pulsarlos
                    for _ in range(2):  # dos vueltas: hay desplegables dentro de otros
                        p.evaluate("""document.querySelectorAll('[aria-expanded=false], summary, .accordion-toggle').forEach(e=>{
                            if(!e.closest('header, nav, footer')) e.click()})""")
                        p.wait_for_timeout(1500)
                    p.wait_for_timeout(1000)
                texto = p.evaluate("document.body.innerText")
                guardar(k, "txt", previo + texto); guardar(k, "tc", p.evaluate(JS_TEXTO))
                guardar(k, "lnk", "\n".join(dict.fromkeys(p.evaluate(JS_ENLACES))))
                print(n, k, r.status if r else "", p.url, len(texto))
            except Exception as ex: print(n, k, "ERROR", str(ex)[:150])
            p.close()
        nav.close()

if __name__ == "__main__": main()
