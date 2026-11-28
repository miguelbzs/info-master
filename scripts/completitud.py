#!/usr/bin/env python3
"""Cifras de completitud por campo. Un valor cuenta como 'falta' si está vacío o
contiene 'No publicado', 'Requiere consultar' o 'No especificado'.
Uso: python3 scripts/completitud.py [ruta_csv]  (por defecto la consolidada)."""
import csv, sys, os, io

def falta(v):
    t = (v or "").strip().lower()
    return t == "" or "no publicado" in t or "requiere consultar" in t or "no especificado" in t

def tabla(filas, campos):
    n = len(filas)
    return {c: sum(falta(x.get(c, "")) for x in filas) for c in campos}, n

def leer(ruta_o_texto, es_texto=False):
    f = io.StringIO(ruta_o_texto) if es_texto else open(ruta_o_texto, encoding="utf-8", newline="")
    return list(csv.DictReader(f, delimiter=";"))

ANTIGUOS = ["Nota_Min_Y_ECTS", "Modalidad(Presencial/Online/Hibrido)", "Requisitos_Idioma",
            "Becas_Disponibles", "Plazo_Admision_ISO", "Precio_NonUE_EUR", "Precio_UE_EUR"]
NUEVOS = ["Nota_Min", "Requisitos_Acceso", "Duracion_ECTS", "Modalidad", "Requisitos_Idioma",
          "Becas_Disponibles", "Plazo_Admision_ISO", "Plazo_Cierre_ISO", "Precio_UE_EUR_num",
          "Precio_NonUE_EUR_num", "Idioma", "Ciudad", "Salario_Junior_Min_EUR",
          "Coste_Vida_Mensual_EUR_aprox", "Ranking_QS_Materia", "Cartas_Recomendacion",
          "Prerrequisitos_Especificos", "Acceso_Doctorado", "Fecha_Inicio", "GRE_GMAT"]

def main():
    ruta = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), "..", "data", "BASE_DATOS_MASTERS_EUROPA.csv")
    filas = leer(ruta)
    campos = NUEVOS if "Nota_Min" in filas[0] else ANTIGUOS
    t, n = tabla(filas, campos)
    print(f"Registros: {n}")
    for c in campos:
        print(f"{c}: faltan {t[c]} de {n}")
    if "Fuente_Tipo" in filas[0]:
        print("Con agregador (Fuente_Tipo Mixta/Agregador):", sum(x["Fuente_Tipo"] != "Oficial" for x in filas))
        print("Con plazo de cierre 2027-28 confirmado:", sum(x["Plazo_Cierre_ISO"].startswith(("2026", "2027")) for x in filas))
    else:
        print("Con agregador:", sum(("agregador" in ";".join(x.values()).lower() or "terceros" in ";".join(x.values()).lower()) for x in filas))

if __name__ == "__main__":
    main()
