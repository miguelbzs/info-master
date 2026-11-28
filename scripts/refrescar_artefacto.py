#!/usr/bin/env python3
"""Refresco DIARIO e idempotente del artefacto «Másteres para Matemáticas».
Sustituye en docs/artefacto/index.html:
  - la instantánea CSV (<script id="snap">) por data/BASE_DATOS_MASTERS_EUROPA.csv
  - SNAP_META (commit y fecha) y SHORT (data/shortlist.csv)
  - el progreso por país (<script id="progreso">) por data/progreso/estado.json
No toca el diseño ni el código. Se puede ejecutar todas las veces que haga falta.
Uso: python3 scripts/refrescar_artefacto.py [commit]   (por defecto, el HEAD actual)"""
import sys, os, re, csv, json, subprocess, datetime
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from comun import RAIZ, DATA, CONSOLIDADA

HTML = os.path.join(RAIZ, "docs", "artefacto", "index.html")
ESTADO = os.path.join(DATA, "progreso", "estado.json")
commit = sys.argv[1] if len(sys.argv) > 1 else subprocess.run(
    ["git", "-C", RAIZ, "rev-parse", "--short", "HEAD"], capture_output=True, text=True).stdout.strip()
hoy = datetime.date.today().strftime("%d/%m/%Y")
h = open(HTML, encoding="utf-8").read()

def bloque(h, abre, contenido):
    a = h.index(abre) + len(abre)
    b = h.index("</script>", a)
    if "</script" in contenido.lower():
        raise SystemExit("El contenido no puede incluir </script>")
    return h[:a] + contenido + h[b:]

csvtxt = open(os.path.join(DATA, CONSOLIDADA), encoding="utf-8").read().replace("\r\n", "\n").strip()
h = bloque(h, '<script type="text/plain" id="snap">', csvtxt + "\n")

if os.path.exists(ESTADO):
    est = json.load(open(ESTADO, encoding="utf-8"))
    h = bloque(h, '<script type="application/json" id="progreso">', json.dumps(est, ensure_ascii=False))
else:
    print("Aviso: no existe data/progreso/estado.json; el mapa de cobertura queda como estaba")

h, n = re.subn(r"const SNAP_META=\{commit:'[^']*',date:'[^']*',",
               f"const SNAP_META={{commit:'{commit}',date:'{hoy}',", h)
if n != 1:
    raise SystemExit("No encuentro SNAP_META")

sl_path = os.path.join(DATA, "shortlist.csv")
if os.path.exists(sl_path):
    sl = list(csv.DictReader(open(sl_path, encoding="utf-8"), delimiter=";"))
    short = {(r["Universidad"] + "|" + r["Nombre_Master"]).lower(): {"pr": r["Prioridad(1-3)"], "pl": r["Plazo_Cierre_2027-28"]} for r in sl}
    h, n = re.subn(r"const SHORT=\{.*?\};\n", lambda m: "const SHORT=" + json.dumps(short, ensure_ascii=False) + ";\n", h, count=1, flags=re.S)
    if n != 1:
        raise SystemExit("No encuentro SHORT")

open(HTML, "w", encoding="utf-8").write(h)
print("OK", HTML, len(h), "bytes · commit", commit)
