#!/usr/bin/env python3
"""Integra en los bloques CSV los resultados JSON de la investigación diaria por universidad.
Uso: python3 scripts/integrar_investigacion.py PAIS FECHA archivo1.json [archivo2.json ...]
Cada JSON: {"codigo","universidad","nuevos":[filas 36 col],"actualizaciones":[{Universidad,Nombre_Master,campos,fuente,reemplazos?,quitar_obs?}],
            "incluidos":[...],"descartados":[{programa,motivo}],"notas":...}
- Valida columnas y vocabularios; detecta duplicados (clave exacta y nombre normalizado en toda la base).
- Actualizaciones: solo rellena campos vacíos / 'No publicado' (nunca pisa un dato oficial).
- "reemplazos" {columna: valor}: sustituye un dato anterior por otro OFICIAL más reciente (p. ej. un plazo de 2026-27 por el de 2027-28)
  y anota el valor anterior en Observaciones. "quitar_obs" [prefijos]: elimina notas de Observaciones ya resueltas.
- "parcial": true en el JSON: aplica los cambios sin marcar la universidad como revisada.
- "forzar": true: omite el control de nombre parecido (falsos duplicados por ciudad); la clave exacta se sigue comprobando.
- "conservar_censo": true: marca la revisión sin tocar las listas de incluidos y descartados del censo.
- Marca la universidad como 'revisada' en data/progreso/universidades_<PAIS>.csv."""
import sys, os, json, re, csv, unicodedata
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from comun import DATA, leer_csv, escribir_csv, BLOQUES

BLOQUE_PAIS = {"España": "espana.csv", "Reino Unido": "uk_irlanda.csv", "Irlanda": "uk_irlanda.csv",
    "Alemania": "dach.csv", "Suiza": "dach.csv", "Austria": "dach.csv", "Liechtenstein": "dach.csv",
    **{p: "nordicos_benelux.csv" for p in ["Suecia","Dinamarca","Finlandia","Noruega","Islandia",
       "Países Bajos","Bélgica","Luxemburgo"]}}
SUB = {"1": {"Matemáticas puras","Matemáticas aplicadas","Estadística","Investigación operativa"},
 "2": {"Ciencia de datos","Machine learning/IA","Computación científica","Computación cuántica","Criptografía/Ciberseguridad"},
 "3": {"Finanzas cuantitativas","Actuarial","Economía matemática"},
 "4": {"Bioestadística","Bioinformática","Biología computacional","Física matemática/Clima"},
 "5": {"Robótica y control","Sistemas complejos","Computación científica"},
 "6": {"Ciencias sociales computacionales","Política tecnológica","Audio/Música computacional","Datos y sociedad"}}

def norm(s):
    s = unicodedata.normalize("NFKD", s.lower()); s = "".join(c for c in s if not unicodedata.combining(c))
    s = re.sub(r"\(.*?\)", " ", s)
    s = re.sub(r"\b(master|masters|máster|degree|universitario|universitari|in|en|de|del|la|el|y|and|of|the|s|erasmus|mundus|mu)\b", " ", s)
    return " ".join(re.sub(r"[^a-z0-9 ]", " ", s).split())

STOP = {"technische","friedrich","wilhelms","ludwigs","hochschule","fachhochschule","angewandte","wissenschaften","padagogische","medizinische","staatliche","paris","sciences","lettres","pantheon","sorbonne","lyon","toulouse","rennes","bretagne","normandie","bourgogne","marseille","montpellier","national","nationale","superieur","superieure","catholique","polytechnique","polytechniques","hauts","france","ecole","institut","appliquees","facultes","pierre","jean","marie","economics","economia","business","management","faculdade","faculty","ciencias","lisbon","lisboa","universidad","universitat","universidade","university","universite","universita","degli","studi","coord","coordinadora","consorcio","otras","internacional","politecnica","politecnico","universitet","universitetet","hogskolan","hogskola","tekniska","institute","technology","royal","school","college","stiftelsen"}
def toks(u):
    a = set(re.findall(r"\b[A-Z][A-Za-z0-9/]{1,9}\b", u)) - {"UE"}
    a = {x for x in a if x.isupper() or "/" in x}
    w = {t for t in norm(u).split() if len(t) >= 5 and t not in STOP}
    return a | w

def vacio(v):
    v = (v or "").strip()
    return v == "" or v.lower().startswith("no publicado") or v.lower().startswith("requiere consultar")

def es_em(f):
    return "erasmus mundus" in (f.get("Nombre_Master","") + " " + f.get("Observaciones","")[:200]).lower()

def main():
    pais, fecha, archivos = sys.argv[1], sys.argv[2], sys.argv[3:]
    bloques = {b: leer_csv(b) for b in BLOQUES}
    cab = bloques[BLOQUES[0]][0]
    todos = [(b, x) for b, (_, fs) in bloques.items() for x in fs]
    claves = {(x["Universidad"].strip(), x["Nombre_Master"].strip()): (b, x) for b, x in todos}
    nombres = {}
    for b, x in todos: nombres.setdefault(norm(x["Nombre_Master"]), []).append(x)
    rc = os.path.join(DATA, "progreso", f"universidades_{pais}.csv")
    with open(rc, encoding="utf-8", newline="") as f: cen = list(csv.reader(f, delimiter=";"))
    log = {"nuevos": [], "actualizados": [], "duplicados": [], "errores": [], "descartados": []}
    for a in archivos:
        d = json.load(open(a, encoding="utf-8"))
        for fila in d.get("nuevos", []):
            falt = [c for c in cab if c not in fila]
            extra = [c for c in fila if c not in cab]
            if falt or extra:
                log["errores"].append(f"{a}: {fila.get('Nombre_Master')}: faltan {falt} sobran {extra}"); continue
            fila = {c: ("" if fila[c] is None else str(fila[c])).strip() for c in cab}
            if fila["Rama"] not in SUB or fila["Subrama"] not in SUB[fila["Rama"]]:
                log["errores"].append(f"{fila['Nombre_Master']}: Rama/Subrama {fila['Rama']}/{fila['Subrama']}"); continue
            for c in ["Duracion_ECTS","Precio_UE_EUR_num","Precio_NonUE_EUR_num","Coste_Vida_Mensual_EUR_aprox","Salario_Junior_Min_EUR","Salario_Junior_Max_EUR"]:
                v = fila[c].replace(".0","")
                if v and not re.fullmatch(r"\d+", v):
                    fila["Observaciones"] += f" | {c} original: {fila[c]}"; v = ""
                fila[c] = v
            if fila["Plazo_Cierre_ISO"] and not re.fullmatch(r"\d{4}-\d{2}-\d{2}", fila["Plazo_Cierre_ISO"]):
                fila["Observaciones"] += f" | Plazo_Cierre original: {fila['Plazo_Cierre_ISO']}"; fila["Plazo_Cierre_ISO"] = ""
            if fila["Plazo_Cierre_ISO"] and fila["Plazo_Cierre_ISO"] < "2026-12-01":
                fila["Observaciones"] += f" | Cierre {fila['Plazo_Cierre_ISO']} anterior al ciclo 2027-28"; fila["Plazo_Cierre_ISO"] = ""
            k = (fila["Universidad"], fila["Nombre_Master"]); n = norm(fila["Nombre_Master"])
            tu = toks(fila["Universidad"])
            if k in claves or (not d.get("forzar") and n in nombres and any((es_em(fila) and es_em(x)) or (tu & toks(x["Universidad"])) for x in nombres[n])):
                log["duplicados"].append(f"{k} ≈ {[x['Universidad']+' | '+x['Nombre_Master'] for x in nombres.get(n, [])][:2]}"); continue
            b = "erasmus_mundus.csv" if es_em(fila) else BLOQUE_PAIS.get(re.sub(r"^Multipaís \((\w+).*", r"\1", fila["Pais"]), "resto_europa.csv")
            bloques[b][1].append(fila); claves[k] = (b, fila); nombres.setdefault(n, []).append(fila)
            log["nuevos"].append(f"[{b}] {fila['Universidad']} | {fila['Nombre_Master']}")
        for u in d.get("actualizaciones", []):
            k = (u["Universidad"].strip(), u["Nombre_Master"].strip())
            if k not in claves: log["errores"].append(f"actualización sin registro: {k}"); continue
            x = claves[k][1]; hechos = []
            for c, v in u.get("campos", {}).items():
                if c in cab and c not in ("Universidad","Nombre_Master") and vacio(x[c]) and not vacio(str(v)):
                    x[c] = str(v); hechos.append(c)
            for c, v in u.get("reemplazos", {}).items():
                if c in cab and c not in ("Universidad","Nombre_Master") and str(v) != x[c]:
                    if not vacio(x[c]): x["Observaciones"] += f" | {c} anterior: {x[c][:200]}"
                    x[c] = str(v); hechos.append(c)
            if u.get("quitar_obs"):
                x["Observaciones"] = " | ".join(o for o in x["Observaciones"].split(" | ") if not any(o.strip().startswith(q) for q in u["quitar_obs"]))
            if hechos:
                x["Fecha_Verificacion"] = fecha
                if u.get("fuente"): x["Observaciones"] = (x["Observaciones"] + f" | Actualización {fecha} ({', '.join(hechos)}): {u['fuente']}").strip(" |")
                log["actualizados"].append(f"{k[1]}: {', '.join(hechos)}")
        for r in ([] if d.get("parcial") else cen[1:]):
            if r[0] == d["universidad"]:
                r[5] = "revisada"; r[9] = fecha
                if d.get("conservar_censo"): break  # no toca incluidos/descartados ya censados
                r[6] = " · ".join(d.get("incluidos", [])) or "Ninguno"
                r[7] = " · ".join(x["programa"] for x in d.get("descartados", []))
                r[8] = " · ".join(f"{x['programa'][:40]}: {x['motivo']}" for x in d.get("descartados", []))
                break
        else:
            if not d.get("parcial"): log["errores"].append(f"universidad no encontrada en el censo: {d['universidad']}")
        log["descartados"] += [f"{d['universidad']}: {x['programa']} — {x['motivo']}" for x in d.get("descartados", [])]
    for b, (c, fs) in bloques.items(): escribir_csv(b, c, fs)
    with open(rc, "w", encoding="utf-8", newline="") as f: csv.writer(f, delimiter=";", lineterminator="\r\n").writerows(cen)
    for k, v in log.items():
        if k != "descartados": print(f"== {k} ({len(v)})"); [print("  ", x) for x in v]
    json.dump(log, open(os.path.join(DATA, "progreso", f"log_{pais}_{fecha}_{os.path.basename(archivos[-1])}"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)

if __name__ == "__main__": main()
