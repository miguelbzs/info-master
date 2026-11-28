#!/usr/bin/env python3
"""Genera data/shortlist.csv (programas recomendados para solicitar en 2027-28), ordenada por
fecha de cierre; los que aún no publican plazo 2027-28 van al final. Las claves
Universidad/Nombre_Master se toman literalmente de la base consolidada."""
import csv, os
from comun import *

DOC_BASE = "CV; expediente/certificado de notas (traducido si procede); título o certificado de estar cursando 4º"
SEL = [  # (subcadena Universidad, subcadena Nombre, prioridad, plazo si no publicado, documentos extra, notas)
    ("ETH Zürich", "MSc Mathematics /", 1, "", "certificado C1 inglés (TOEFL/IELTS/C1 Advanced) ANTES del cierre; 2 cartas; descripción de asignaturas",
     "URGENTE: cierra 2026-11-30 (11:59 CET). Tasa ~CHF 2.190/semestre para no residentes. Si no da tiempo, preparar ETH para 2028 o EPFL (15-dic)."),
    ("EPFL", "Computational Science and Engineering", 2, "", "3 referentes (mín. 2 cartas); carta de motivación",
     "1ª ronda 2026-12-15; 2ª ronda hasta 2027-03-31/04-15 (verificar). ~9.600 EUR total."),
    ("Aalto", "Computer, Communication and Information", 3, "", "certificado de inglés; 1 carta recomendada; portfolio/proyecto de audio si se tiene",
     "Joya híbrida (Acoustics and Audio Technology). Gratis UE. Plazo 2026-12-07/2027-01-05."),
    ("UZH", "Quantitative Finance", 2, "", "fase 1: formulario de preselección en la web del programa; certificado de inglés tras admisión provisional",
     "Fase 1 2026-11-15/2027-01-15; fase 2 hasta 2027-04-30 solo preseleccionados. ~2.800 EUR total."),
    ("KTH", "Applied and Computational Mathematics", 1, "", "IELTS 6.5/TOEFL (English 6); carta de motivación; documentos en universityadmissions.se antes de 2027-02-01",
     "Gratis UE. Tracks: Computational, Financial, Optimisation, Data Science. Se puede combinar con Chalmers en la misma solicitud (hasta 4 programas)."),
    ("Chalmers", "Complex Adaptive Systems", 2, "", "English 6; mismos documentos que KTH (universityadmissions.se)",
     "Gratis UE. Joya: sistemas dinámicos, redes, procesos estocásticos."),
    ("Bonn", "Mathematics", 2, "", "certificado inglés B2; 1 carta (internacionales)",
     "El calendario oficial marca 2027-01-15 'Only domestic applications': confirmar por correo si un título español entra en esa ronda o en la de 2027-05-15."),
    ("Torino", "Stochastics and Data Science", 3, "", "inglés B2; programa de asignaturas",
     "Apply@UniTo 2026-11-25/2027-01-29; habrá ventana de verano para UE. Tasa según ISEE (hasta ~2.800 EUR/año)."),
    ("Consorcio EMJM", "InterMaths", 1, "", "inglés B2; 2 cartas académicas (hasta 2027-03-03); carta de motivación",
     "Beca EMJM 1.400 EUR/mes (18 plazas aprox.). Solicitud 2026-11-06/2027-02-17 13:00 CET."),
    ("NTNU", "Mathematical Sciences", 3, "", "test de inglés (<2 años); documentos hasta 2027-03-01",
     "Gratis UE/EEE. Ventana UE 2027-02-01/2027-03-01. Noruega: coste de vida alto."),
    ("TUM", "Mathematical Finance and Actuarial Science", 1, "", "certificado de inglés reconocido por TUM; aptitude assessment (posible entrevista); ensayo",
     "WS 2027/28: 2027-02-01/2027-05-31 (fechas recurrentes). UE: solo ~97 EUR/semestre."),
    ("Grenoble", "MSIAM", 1, "", "inglés B2 (IELTS 6.0/TOEFL 78); hasta 3 cartas; enviar ≥5 días antes de un comité",
     "Comités 2027-01-14 … 2027-07-06: solicitar en enero/febrero para optar a becas IdEx. ~720 EUR los 2 años."),
    ("DTU", "Mathematical Modelling and Computation", 2, "No publicado (2026-27 cerró el 03-01 para UE)", "certificado de inglés (nivel B danés/IELTS) incluido en la solicitud",
     "Vigilar la apertura (diciembre). Gratis UE."),
    ("Universitat Politècnica de Catalunya (UPC)", "MAMME", 1, "No publicado (2026-27: periodos oct-nov y primavera)", "preinscripción UPC; CV; statement of purpose",
     "Opción española barata en inglés (~1.160 EUR). Dos entradas al año."),
    ("UPV/EHU", "Modelización e Investigación Matemática", 2, "No publicado (2026-27: 1º plazo 03-02/03-27)", "preinscripción UPV/EHU y/o Unizar",
     "Docencia en castellano; ~2.130 EUR."),
    ("USC", "Matemática Industrial", 2, "No publicado (2026-27: junio-julio; anticipado para títulos extranjeros)", "preinscripción en la universidad elegida (USC/UDC/UVigo)",
     "Joya: conexión con la industria a precio público gallego (~1.250 EUR, 90 ECTS)."),
]

def main():
    _, base = leer_csv(CONSOLIDADA)
    filas = []
    for u, m, p, plazo, docs, notas in SEL:
        x = buscar_fila(base, u, m)
        cierre = x["Plazo_Cierre_ISO"] or plazo
        filas.append({"Universidad": x["Universidad"], "Nombre_Master": x["Nombre_Master"],
                      "Prioridad(1-3)": str(p), "Plazo_Cierre_2027-28": cierre,
                      "Estado(Investigando/Documentacion/Enviada/Admitido/Rechazado)": "Investigando",
                      "Documentos_Pendientes": f"{DOC_BASE}; {docs}", "Notas": notas})
    filas.sort(key=lambda f: (not f["Plazo_Cierre_2027-28"][:4].isdigit(), f["Plazo_Cierre_2027-28"]))
    cab = ["Universidad", "Nombre_Master", "Prioridad(1-3)", "Plazo_Cierre_2027-28",
           "Estado(Investigando/Documentacion/Enviada/Admitido/Rechazado)", "Documentos_Pendientes", "Notas"]
    escribir_csv("shortlist.csv", cab, filas)
    print(f"shortlist.csv: {len(filas)} programas")

if __name__ == "__main__":
    main()
