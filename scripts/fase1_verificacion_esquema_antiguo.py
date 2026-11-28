#!/usr/bin/env python3
"""Fase 1 (2026-11-28): vuelca la reverificación del ciclo 2027-28 (JSON en
data/verificacion_2026-11-28/p1_*.json, solo fuentes oficiales salvo marca
'(agregador)') sobre los CSV de bloque en el esquema antiguo de 17 columnas.
Solo se sobrescribe un campo cuando el dato verificado no es 'No publicado'."""
import glob, os
from comun import *

def fmt_eur(n):
    return f"{int(n):,} EUR".replace(",", ".")

def main():
    bloques = {b: leer_csv(b) for b in BLOQUES if os.path.exists(os.path.join(DATA, b))}
    todas = [x for _, (c, fs) in bloques.items() for x in fs]
    n = 0
    for (fj, i), (uni, nom) in MAPA_FASE1.items():
        v = cargar_json(fj)[i]
        x = buscar_fila(todas, uni, nom)
        x["Link_Oficial"] = v["Link_Oficial"] or x["Link_Oficial"]
        if not vacio(v["Modalidad"]): x["Modalidad(Presencial/Online/Hibrido)"] = v["Modalidad"]
        if not vacio(v["Idioma"]):
            x["Idioma"] = v["Idioma"] + ("" if v["Idioma_Verificado"] == "Sí" else " (verificar)")
        if not vacio(v["Requisitos_Idioma"]): x["Requisitos_Idioma"] = v["Requisitos_Idioma"]
        x["Nota_Min_Y_ECTS"] = (f"Nota: {v['Nota_Min']} · Acceso: {v['Requisitos_Acceso']} · "
                                f"Prerrequisitos: {v['Prerrequisitos_Especificos']} · GRE/GMAT: {v['GRE_GMAT']} · "
                                f"Duración: {v['Duracion_ECTS'] or 'No publicado'} ECTS · Cartas: {v['Cartas_Recomendacion']}")
        if not vacio(v["Plazo_Admision_ISO"]): x["Plazo_Admision_ISO"] = v["Plazo_Admision_ISO"]
        if v["Precio_UE_EUR_num"].strip():
            x["Precio_UE_EUR"] = f"≈{fmt_eur(v['Precio_UE_EUR_num'])} (total programa)"
        if v["Precio_NonUE_EUR_num"].strip():
            x["Precio_NonUE_EUR"] = f"≈{fmt_eur(v['Precio_NonUE_EUR_num'])} (total programa)"
        if not vacio(v["Becas_Disponibles"]): x["Becas_Disponibles"] = v["Becas_Disponibles"]
        marca = f" | Verificación {FECHA_VERIF}:"
        obs = x["Observaciones"].split(marca)[0]
        x["Observaciones"] = (f"{obs}{marca} {v['Observaciones']} Precio: {v['Precio_Notas']} "
                              f"Fuentes: {v['Fuentes']}")
        n += 1
    for b, (cab, fs) in bloques.items():
        escribir_csv(b, cab, fs)
    cab, _ = leer_csv(CONSOLIDADA)
    escribir_csv(CONSOLIDADA, cab, [x for b in BLOQUES if b in bloques for x in bloques[b][1]])
    print(f"Actualizados {n} registros")

if __name__ == "__main__":
    main()
