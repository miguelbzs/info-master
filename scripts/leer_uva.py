#!/usr/bin/env python3
"""Lee fichas de uva.nl con el contenido de los desplegables (viene en los datos __NUXT_DATA__ de la propia página).
Uso: python3 scripts/leer_uva.py CARPETA nombre=url [...]   Guarda CARPETA/nombre.txt y suma cada consulta en CARPETA/n."""
import json, os, re, subprocess, sys

TEXTO = {"refSlug", "href", "text", "title", "heading", "subtitle", "label", "value", "description", "intro", "introduction"}

def recorrer(d, i, salida, prof=0):
    if not isinstance(i, int) or i < 0 or prof > 60: return
    v = d[i]
    if isinstance(v, list):
        if v and isinstance(v[0], str) and v[0] in ("Reactive", "ShallowReactive", "Ref", "ShallowRef"): return recorrer(d, v[1], salida, prof + 1)
        for x in v: recorrer(d, x, salida, prof + 1)
    elif isinstance(v, dict):
        for k, x in v.items():
            if k.startswith("_"): continue
            if k in TEXTO and isinstance(x, int) and x >= 0 and isinstance(d[x], (str, int, float)) and not isinstance(d[x], bool):
                s = str(d[x]).strip()
                if s: salida.append(s)
            else: recorrer(d, x, salida, prof + 1)
        if v.get("_type") is not None and d[v["_type"]] in ("block", "row"): salida.append("\n")

def main():
    dest, cont = sys.argv[1], os.path.join(sys.argv[1], "n")
    for par in sys.argv[2:]:
        k, url = par.split("=", 1)
        n = (int(open(cont).read()) if os.path.exists(cont) else 0) + 1
        if n > 98: print("Límite de consultas alcanzado"); break
        open(cont, "w").write(str(n))
        r = subprocess.run(["curl", "-sSL", "-m", "60", "-A", "Mozilla/5.0", "-w", "\n%{url_effective} %{http_code}", url], capture_output=True, text=True)
        m = re.search(r'id="__NUXT_DATA__"[^>]*>(.*?)</script>', r.stdout, re.S)
        if not m: print(n, k, r.stdout[-3:], "sin datos", r.stderr[:100]); continue
        d = json.loads(m.group(1)); salida = []
        for v in d:
            if isinstance(v, dict):
                for c, i in v.items():
                    if c.startswith("page:"): recorrer(d, i, salida)
        t = re.sub(r"\n\s*\n+", "\n", "\n".join(salida)); open(os.path.join(dest, k + ".txt"), "w", encoding="utf-8").write(t)
        print(n, k, r.stdout.rsplit("\n", 1)[-1], len(t))

if __name__ == "__main__": main()
