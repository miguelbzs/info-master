#!/usr/bin/env python3
"""Regenera data/BASE_DATOS_MASTERS_EUROPA.csv uniendo los bloques (orden de comun.BLOQUES)
y eliminando duplicados por Universidad + Nombre_Master (se conserva la primera aparición)."""
import os
from comun import *

def main():
    cab0, vistas, salida = None, set(), []
    for b in BLOQUES:
        if not os.path.exists(os.path.join(DATA, b)):
            continue
        cab, filas = leer_csv(b)
        if cab0 is None: cab0 = cab
        if cab != cab0: raise SystemExit(f"Cabecera distinta en {b}")
        for x in filas:
            k = (x["Universidad"].strip(), x["Nombre_Master"].strip())
            if k in vistas:
                print(f"Duplicado omitido: {k}"); continue
            vistas.add(k); salida.append(x)
    escribir_csv(CONSOLIDADA, cab0, salida)
    print(f"{CONSOLIDADA}: {len(salida)} registros")

if __name__ == "__main__":
    main()
