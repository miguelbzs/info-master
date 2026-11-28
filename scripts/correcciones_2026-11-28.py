#!/usr/bin/env python3
"""Correcciones manuales (2026-11-28) de Plazo_Cierre_ISO en registros no reverificados,
donde la extracción automática tomó una fecha de inicio/decisión/beca en vez del cierre."""
import os
from comun import *

CIERRES = {  # (subcadena Universidad, subcadena Nombre_Master): cierre UE 2027-28
    ("Edinburgh", "Operational Research"): "2027-05-31",   # última ronda (la 07-31 es la fecha de decisión)
    ("LSE", "Financial Mathematics"): "",                  # admisión continua; 04-22 es un plazo de becas
    ("LSE", "Applied Social Data Science"): "",
    ("TU Wien", "Data Science"): "2027-10-31",             # ventana general 2027-07-12/2027-10-31
    ("UvA", "Stochastics and Financial Mathematics"): "2027-07-01",  # 09-01 es el inicio
}

def main():
    for b in BLOQUES:
        if not os.path.exists(os.path.join(DATA, b)): continue
        cab, fs = leer_csv(b)
        for x in fs:
            for (u, m), c in CIERRES.items():
                if u in x["Universidad"] and m in x["Nombre_Master"]:
                    x["Plazo_Cierre_ISO"] = c
        escribir_csv(b, cab, fs)

if __name__ == "__main__":
    main()
