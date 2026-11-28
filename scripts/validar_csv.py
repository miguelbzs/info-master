#!/usr/bin/env python3
"""Valida los CSV de data/: parseo (UTF-8, ';'), nº de columnas homogéneo,
ausencia de duplicados (Universidad + Nombre_Master) y que la base consolidada
coincide exactamente con la unión de los bloques. Sale con código 1 si falla algo."""
import csv, sys, glob, os

RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
DATA = os.path.join(RAIZ, "data")
CONSOLIDADA = "BASE_DATOS_MASTERS_EUROPA.csv"
NO_BLOQUES = {CONSOLIDADA, "shortlist.csv"}

def leer(ruta):
    with open(ruta, encoding="utf-8", newline="") as f:
        filas = list(csv.reader(f, delimiter=";"))
    return filas[0], filas[1:]

def main():
    errores = []
    cabeceras = {}
    bloques = {}
    for ruta in sorted(glob.glob(os.path.join(DATA, "*.csv"))):
        nombre = os.path.basename(ruta)
        try:
            cab, filas = leer(ruta)
        except Exception as e:  # noqa
            errores.append(f"{nombre}: no parsea ({e})"); continue
        malas = [i + 2 for i, r in enumerate(filas) if len(r) != len(cab)]
        if malas:
            errores.append(f"{nombre}: filas con nº de columnas distinto de {len(cab)}: {malas[:10]}")
        print(f"OK parseo {nombre}: {len(filas)} filas x {len(cab)} columnas")
        if nombre == "shortlist.csv":
            continue
        cabeceras[nombre] = cab
        if "Universidad" in cab and "Nombre_Master" in cab:
            iu, im = cab.index("Universidad"), cab.index("Nombre_Master")
            claves = [(r[iu].strip(), r[im].strip()) for r in filas]
            dup = {c for c in claves if claves.count(c) > 1}
            if dup:
                errores.append(f"{nombre}: duplicados {sorted(dup)[:5]}")
        if nombre not in NO_BLOQUES:
            bloques[nombre] = (cab, filas)
    if len({tuple(c) for c in cabeceras.values()}) > 1:
        errores.append("Las cabeceras de los CSV de datos no son idénticas: " +
                       ", ".join(f"{n}={len(c)}" for n, c in cabeceras.items()))
    if CONSOLIDADA in cabeceras:
        cab, filas = leer(os.path.join(DATA, CONSOLIDADA))
        union = sorted(tuple(r) for _, (_, fs) in sorted(bloques.items()) for r in fs)
        if sorted(tuple(r) for r in filas) != union:
            errores.append(f"La consolidada ({len(filas)} filas) no coincide con la unión de bloques ({len(union)} filas)")
        else:
            print(f"OK consolidada = unión de {len(bloques)} bloques ({len(filas)} filas)")
    sl = os.path.join(DATA, "shortlist.csv")
    if os.path.exists(sl) and CONSOLIDADA in cabeceras:
        cab, filas = leer(sl)
        bc, bf = leer(os.path.join(DATA, CONSOLIDADA))
        claves = {(r[bc.index("Universidad")], r[bc.index("Nombre_Master")]) for r in bf}
        for r in filas:
            if (r[0], r[1]) not in claves:
                errores.append(f"shortlist: no está en la base: {r[0]} | {r[1]}")
    if errores:
        print("\nERRORES:"); [print(" -", e) for e in errores]; sys.exit(1)
    print("\nValidación correcta.")

if __name__ == "__main__":
    main()
