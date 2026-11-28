"""Utilidades compartidas por los scripts de mantenimiento de la base de másteres."""
import csv, json, os

RAIZ = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
DATA = os.path.join(RAIZ, "data")
VERIF = os.path.join(DATA, "verificacion_2026-11-28")
FECHA_VERIF = "2026-11-28"
BLOQUES = ["espana.csv", "uk_irlanda.csv", "dach.csv", "nordicos_benelux.csv",
           "resto_europa.csv", "erasmus_mundus.csv"]
CONSOLIDADA = "BASE_DATOS_MASTERS_EUROPA.csv"

def leer_csv(nombre):
    ruta = os.path.join(DATA, nombre)
    with open(ruta, encoding="utf-8", newline="") as f:
        r = list(csv.DictReader(f, delimiter=";"))
    with open(ruta, encoding="utf-8", newline="") as f:
        cab = next(csv.reader(f, delimiter=";"))
    return cab, r

def escribir_csv(nombre, cab, filas):
    with open(os.path.join(DATA, nombre), "w", encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, fieldnames=cab, delimiter=";", quoting=csv.QUOTE_MINIMAL,
                           lineterminator="\r\n", extrasaction="raise")
        w.writeheader()
        for x in filas:
            w.writerow({k: x.get(k, "") for k in cab})

def cargar_json(nombre):
    with open(os.path.join(VERIF, nombre), encoding="utf-8") as f:
        return json.load(f)

# Fase 1: (archivo JSON, índice) -> (subcadena Universidad, subcadena Nombre_Master) del registro
# existente. Se conserva la clave Universidad+Nombre_Master original (favoritos del artefacto).
MAPA_FASE1 = {
    ("p1_A.json", 0): ("ETH Zürich", "MSc Mathematics / MSc Applied Mathematics"),
    ("p1_A.json", 2): ("ETH Zürich", "MSc Statistics"),
    ("p1_A.json", 3): ("ETH Zürich", "Science, Technology and Policy"),
    ("p1_A.json", 4): ("ETH Zürich", "Computational Biology and Bioinformatics"),
    ("p1_A.json", 5): ("UZH", "Quantitative Finance"),
    ("p1_A.json", 6): ("EPFL", "Computational Science and Engineering"),
    ("p1_A.json", 7): ("EPFL", "Financial Engineering"),
    ("p1_B.json", 0): ("TUM", "Mathematical Finance and Actuarial Science"),
    ("p1_B.json", 1): ("TUM", "Robotics, Cognition, Intelligence"),
    ("p1_B.json", 2): ("TUM", "Mathematics in Data Science"),
    ("p1_B.json", 3): ("RWTH", "Simulation Sciences"),
    ("p1_B.json", 4): ("KTH", "Applied and Computational Mathematics"),
    ("p1_B.json", 5): ("KTH", "Systems, Control and Robotics"),
    ("p1_B.json", 6): ("Chalmers", "Complex Adaptive Systems"),
    ("p1_C.json", 0): ("DTU", "Mathematical Modelling and Computation"),
    ("p1_C.json", 1): ("UCPH", "Actuarial Mathematics"),
    ("p1_C.json", 2): ("Aalto", "Computer, Communication and Information"),
    ("p1_C.json", 3): ("Tilburg", "Data Science and Society"),
    ("p1_C.json", 4): ("TU Delft", "Applied Mathematics"),
    ("p1_C.json", 5): ("CEU", "Social Data Science"),
    ("p1_D.json", 0): ("Grenoble", "MSIAM"),
    ("p1_D.json", 1): ("Paris-Saclay", "Vision, Apprentissage"),
    ("p1_D.json", 2): ("Toulouse", "D3S"),
    ("p1_D.json", 3): ("Torino", "Stochastics and Data Science"),
    ("p1_D.json", 4): ("Padova", "Data Science"),
    ("p1_D.json", 5): ("Trento", "Quantitative and Computational Biology"),
    ("p1_E.json", 0): ("UPC", "MAMME"),
    ("p1_E.json", 1): ("UPC", "Artificial Intelligence (MAI)"),
    ("p1_E.json", 2): ("UPF", "Bioinformatics for Health Sciences"),
    ("p1_E.json", 3): ("UB", "Quantum"),
    ("p1_E.json", 4): ("UPV/EHU", "Modelización e Investigación Matemática"),
    ("p1_E.json", 5): ("UPF", "Sound and Music Computing"),
    ("p1_E.json", 6): ("UC3M", "Computational Social Science"),
    ("p1_E.json", 7): ("USC", "Matemática Industrial"),
}
# Entradas de investigación que no se usan (con motivo) — documentado en docs/CAMBIOS_2026-11-28.md
DESCARTES = {
    ("p1_A.json", 1): "ETH MSc Applied Mathematics: el registro existente ya cubre 'MSc Mathematics / MSc Applied Mathematics' (mismos plazos y tasas)",
    ("p3_EM.json", 4): "CoDaS: el Grado en Matemáticas no figura entre las titulaciones elegibles",
    ("p3_BIO.json", 5): "Leiden MSc Statistics and Data Science ya entra por p3_NLNO.json (la línea Biostatistics se anota en Observaciones)",
}

def buscar_fila(filas, uni, nom):
    c = [x for x in filas if uni in x["Universidad"] and nom in x["Nombre_Master"]]
    if len(c) != 1:
        raise SystemExit(f"Mapeo ambiguo o inexistente: {uni} | {nom} -> {len(c)}")
    return c[0]

def vacio(v):
    v = (v or "").strip()
    return v == "" or v.lower().startswith("no publicado")
