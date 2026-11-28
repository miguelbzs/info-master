#!/usr/bin/env python3
"""Fase 3 (2026-11-28): añade a los bloques los programas nuevos investigados en
data/verificacion_2026-11-28/p3_*.json (Erasmus Mundus, Alemania, Países Bajos y
Noruega, M2 cuantitativos de París, Bio/Salud). Impacto IA y salario se asignan por
analogía con la rama/país (estimación orientativa, se indica en Notas_Migracion).
Idempotente: no duplica registros ya presentes (clave Universidad + Nombre_Master)."""
import os, statistics
from esquema_v2 import *

ARCHIVOS = ["p3_EM.json", "p3_DE.json", "p3_NLNO.json", "p3_FR.json", "p3_BIO.json"]
BLOQUE_PAIS = {"Alemania": "dach.csv", "Suiza": "dach.csv", "Austria": "dach.csv",
               "Países Bajos": "nordicos_benelux.csv", "Bélgica": "nordicos_benelux.csv",
               "Suecia": "nordicos_benelux.csv", "Noruega": "nordicos_benelux.csv",
               "Dinamarca": "nordicos_benelux.csv", "Finlandia": "nordicos_benelux.csv",
               "Francia": "resto_europa.csv", "Italia": "resto_europa.csv"}
# Correcciones de clasificación sobre lo devuelto por la investigación
FIX = {("p3_EM.json", 6): {"Rama": "3", "Subrama": "Economía matemática"},
       ("p3_NLNO.json", 1): {"Rama": "1", "Subrama": "Estadística"}}
IMPACTO = {"1": "Bajo", "2": "Medio", "3": "Medio", "4": "Bajo", "5": "Bajo", "6": "Medio"}
NOTA_LEIDEN = (" Incluye la línea de especialización Biostatistics (ver p3_BIO.json: "
               "https://www.universiteitleiden.nl/en/education/study-programmes/master/statistics-and-data-science).")

def main():
    base = {b: leer_csv(b)[1] if os.path.exists(os.path.join(DATA, b)) else [] for b in BLOQUES}
    todas = [x for fs in base.values() for x in fs]
    claves = {(x["Universidad"], x["Nombre_Master"]) for x in todas}
    just = {}
    for x in todas:
        if x["Justificacion_IA"]:
            just.setdefault((x["Rama"], x["Impacto_IA"]), x["Justificacion_IA"])
    def salario(pais, rama):
        for filtro in (lambda x: x["Pais"] == pais and x["Rama"] == rama, lambda x: x["Pais"] == pais,
                       lambda x: x["Rama"] == rama):
            c = [x for x in todas if filtro(x) and x["Salario_Junior_Min_EUR"]]
            if c:
                return (str(int(statistics.median(int(x["Salario_Junior_Min_EUR"]) for x in c) // 1000 * 1000)),
                        str(int(statistics.median(int(x["Salario_Junior_Max_EUR"]) for x in c) // 1000 * 1000)))
        return "", ""
    añadidos = []
    for fj in ARCHIVOS:
        for i, v in enumerate(cargar_json(fj)):
            if (fj, i) in DESCARTES:
                continue
            v = dict(v); v.update(FIX.get((fj, i), {}))
            if fj == "p3_NLNO.json" and i == 1:
                v["Observaciones"] = v.get("Observaciones", "") + NOTA_LEIDEN
            n = {c: "" for c in COLUMNAS}
            aplicar_json(n, v, conservar_clave=False)
            if (n["Universidad"], n["Nombre_Master"]) in claves:
                continue
            if fj == "p3_EM.json":
                n["Ranking_QS_Materia"] = "No aplica (consorcio multipaís)"
                n["Coste_Vida_Mensual_EUR_aprox"] = ""
            n["Impacto_IA"] = IMPACTO[n["Rama"]]
            n["Justificacion_IA"] = just.get((n["Rama"], n["Impacto_IA"]), "")
            pais = n["Pais"] if fj != "p3_EM.json" else ""
            n["Salario_Junior_Min_EUR"], n["Salario_Junior_Max_EUR"] = salario(pais, n["Rama"])
            n["Notas_Migracion"] = (f"Alta {FECHA_VERIF} desde {fj}[{i}]. Impacto_IA, Justificacion_IA y salario "
                                    "asignados por analogía con programas de la misma rama/país (estimación orientativa).")
            bloque = "erasmus_mundus.csv" if fj == "p3_EM.json" else BLOQUE_PAIS[n["Pais"]]
            base[bloque].append(n); claves.add((n["Universidad"], n["Nombre_Master"]))
            añadidos.append((bloque, n["Universidad"], n["Nombre_Master"]))
    for b, fs in base.items():
        if fs or b == "erasmus_mundus.csv":
            escribir_csv(b, COLUMNAS, fs)
    for a in añadidos: print("Añadido:", " | ".join(a))
    print(f"Total añadidos: {len(añadidos)}")

if __name__ == "__main__":
    main()
