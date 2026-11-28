#!/usr/bin/env python3
"""Fase 2 (2026-11-28): migra los CSV de bloque del esquema antiguo (17 columnas) al
esquema v2 (ver esquema_v2.COLUMNAS y la sección 4 del SKILL.md) sin perder información:
lo que no encaja en las columnas normalizadas se guarda en Notas_Migracion / Precio_Notas.
Después vuelca los datos verificados de la Fase 1 (data/verificacion_2026-11-28/p1_*.json)
en las columnas granulares y aplica la revisión de impacto IA. Regenera la consolidada.
Uso: python3 scripts/migrar_esquema_v2.py  (requiere los CSV en esquema antiguo, p. ej. el
commit 0503f38)."""
import os
from esquema_v2 import *

# Revisión de impacto IA (2026-11-28): programas cuyo empleo de salida típico (analista de
# datos/BI junior genérico) es el más automatizable => Alto.
ALTO = {
    ("IE University", "Business Analytics and Data Science"):
        "Salida típica: analista de negocio/BI y data analyst junior generalista, el perfil más expuesto a la automatización (SQL, dashboards, AutoML, copilotos). Poca carga matemática diferencial.",
    ("Comillas", "Big Data: Tecnología y Analítica"):
        "Orientación a analítica de negocio e ingeniería de datos estándar; las tareas junior de preparación de datos, reporting y modelos de catálogo son las primeras en automatizarse.",
    ("Navarra", "Big Data Science"):
        "Programa generalista de big data/analítica aplicada a empresa; el puesto de entrada (data analyst/data scientist junior genérico) se reduce con la IA generativa y AutoML.",
}

def main():
    jsons = {}
    total = 0
    for b in BLOQUES:
        if not os.path.exists(os.path.join(DATA, b)):
            continue
        cab, filas = leer_csv(b)
        if cab == COLUMNAS:
            raise SystemExit(f"{b} ya está en esquema v2")
        nuevas = []
        for x in filas:
            n = desde_antiguo(x)
            for (fj, i), (uni, nom) in MAPA_FASE1.items():
                if uni in x["Universidad"] and nom in x["Nombre_Master"]:
                    v = jsons.setdefault(fj, cargar_json(fj))[i]
                    ects_antes = n["Duracion_ECTS"]
                    aplicar_json(n, v)
                    # Si la verificación no da precio pero sí duración, recalcula desde el texto antiguo
                    if n["Duracion_ECTS"] != ects_antes:
                        if not str(v.get("Precio_UE_EUR_num", "")).strip():
                            n["Precio_UE_EUR_num"] = parse_precio(x["Precio_UE_EUR"], n["Duracion_ECTS"])[0]
                        if not str(v.get("Precio_NonUE_EUR_num", "")).strip():
                            n["Precio_NonUE_EUR_num"] = parse_precio(x["Precio_NonUE_EUR"], n["Duracion_ECTS"])[0]
            for (uni, nom), just in ALTO.items():
                if uni in x["Universidad"] and nom in x["Nombre_Master"]:
                    n["Notas_Migracion"] += f" | Impacto_IA anterior: {n['Impacto_IA']} (revisado a Alto el {FECHA_VERIF})"
                    n["Impacto_IA"] = "Alto"
                    n["Justificacion_IA"] = just + (" " + n["Justificacion_IA"] if n["Justificacion_IA"] else "")
            nuevas.append(n)
        escribir_csv(b, COLUMNAS, nuevas)
        total += len(nuevas)
        print(f"{b}: {len(nuevas)} registros migrados")
    print(f"Total: {total}")

if __name__ == "__main__":
    main()
