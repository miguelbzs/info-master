"""Esquema v2 (2026-11-28) de la base de másteres y conversores desde el esquema
antiguo de 17 columnas y desde los JSON de verificación."""
import re
from comun import *

COLUMNAS = [
    "Universidad", "Caracter", "Pais", "Ciudad", "Nombre_Master", "Link_Oficial",
    "Rama", "Subrama", "Modalidad", "Idioma", "Idioma_Verificado", "Requisitos_Idioma",
    "Nota_Min", "Requisitos_Acceso", "Prerrequisitos_Especificos", "GRE_GMAT",
    "Cartas_Recomendacion", "Duracion_ECTS", "Plazo_Admision_ISO", "Plazo_Cierre_ISO",
    "Fecha_Inicio", "Precio_UE_EUR_num", "Precio_NonUE_EUR_num", "Precio_Notas",
    "Coste_Vida_Mensual_EUR_aprox", "Salario_Junior_Min_EUR", "Salario_Junior_Max_EUR",
    "Impacto_IA", "Justificacion_IA", "Becas_Disponibles", "Acceso_Doctorado",
    "Ranking_QS_Materia", "Fuente_Tipo", "Fecha_Verificacion", "Observaciones",
    "Notas_Migracion",
]
NP = "No publicado"
RAMAS = {"1": "Core Cuantitativo", "2": "IA, Datos y Computación", "3": "Finanzas y Riesgos",
         "4": "Bio, Salud y Ciencias", "5": "Ingeniería y Sistemas", "6": "Híbridos No Típicos"}
SUBRAMAS = {
    "1": ["Matemáticas puras", "Matemáticas aplicadas", "Estadística", "Investigación operativa"],
    "2": ["Ciencia de datos", "Machine learning/IA", "Computación científica", "Computación cuántica",
          "Criptografía/Ciberseguridad"],
    "3": ["Finanzas cuantitativas", "Actuarial", "Economía matemática"],
    "4": ["Bioestadística", "Bioinformática", "Biología computacional", "Física matemática/Clima"],
    "5": ["Robótica y control", "Sistemas complejos", "Computación científica"],
    "6": ["Ciencias sociales computacionales", "Política tecnológica", "Audio/Música computacional",
          "Datos y sociedad"],
}
DIVISA = {"EUR": 1.0, "€": 1.0, "GBP": 1.17, "£": 1.17, "CHF": 1.07, "SEK": 0.088, "DKK": 0.134, "NOK": 0.085}

# Ciudad (subcadena de Universidad -> ciudad). Orden: lo más específico primero.
CIUDADES = [
    ("Universidade da Coruña", "A Coruña"), ("Universidade de Santiago", "Santiago de Compostela"),
    ("UC3M", "Madrid (Getafe/Leganés)"), ("Carlos III", "Madrid (Getafe/Leganés)"),
    ("UCM", "Madrid"), ("UAM", "Madrid"), ("IE University", "Madrid"), ("CUNEF", "Madrid"),
    ("Comillas", "Madrid"), ("Navarra", "Pamplona"), ("BSE", "Barcelona"), ("UPF", "Barcelona"),
    ("UPC", "Barcelona"), ("(UB)", "Barcelona"), ("Universitat de València (UV) +", "Valencia"),
    ("Universitat de València", "Valencia"), ("USC", "Santiago de Compostela"), ("UDC", "A Coruña"),
    ("UPV/EHU", "Leioa (Bizkaia) / Zaragoza"), ("Sevilla", "Sevilla"), ("Granada", "Granada"),
    ("Cambridge", "Cambridge"), ("Oxford", "Oxford"), ("Imperial", "Londres"), ("UCL", "Londres"),
    ("LSE", "Londres"), ("Edinburgh", "Edimburgo"), ("TCD", "Dublín"), ("UCD", "Dublín"),
    ("UZH", "Zúrich"), ("ETH", "Zúrich"), ("EPFL", "Lausana"), ("TUM", "Múnich (Garching)"),
    ("RWTH", "Aquisgrán"), ("TU Wien", "Viena"), ("Delft", "Delft"), ("KU Leuven", "Lovaina"),
    ("UvA", "Ámsterdam"), ("DTU", "Kongens Lyngby (Copenhague)"), ("UCPH", "Copenhague"),
    ("KTH", "Estocolmo"), ("Chalmers", "Gotemburgo"), ("Tilburg", "Tilburg"), ("Aalto", "Espoo (Helsinki)"),
    ("Paris-Saclay", "París (Saclay)"), ("Grenoble", "Grenoble"), ("Toulouse", "Toulouse"),
    ("Côte d'Azur", "Niza (Sophia Antipolis)"), ("Strasbourg", "Estrasburgo"), ("Bologna", "Bolonia"),
    ("Padova", "Padua"), ("Politecnico di Milano", "Milán"), ("Bocconi", "Milán"), ("Trento", "Trento"),
    ("Torino", "Turín"), ("IST", "Lisboa"), ("Coimbra", "Coimbra"), ("NOVA IMS", "Lisboa"),
    ("ISEG", "Lisboa"), ("Porto", "Oporto"), ("Karlova", "Praga"), ("Warszawski", "Varsovia"),
    ("ELTE", "Budapest"), ("CEU", "Viena"), ("Ljubljani", "Liubliana"), ("AGH", "Cracovia"),
]
# Coste de vida mensual ESTIMADO (alojamiento compartido + manutención, EUR, orden de magnitud;
# no es un dato verificado: ver cabecera de docs/INFORME_ESTRATEGICO.md).
COSTE_VIDA = {
    "Madrid": 1100, "Barcelona": 1150, "Valencia": 900, "Santiago de Compostela": 750, "A Coruña": 750,
    "Vigo": 750, "Leioa": 950, "Zaragoza": 800, "Sevilla": 800, "Granada": 750, "Pamplona": 850,
    "Londres": 1900, "Oxford": 1700, "Cambridge": 1700, "Edimburgo": 1350, "Dublín": 1600,
    "Zúrich": 2200, "Lausana": 2000, "Múnich": 1450, "Aquisgrán": 1000, "Viena": 1200, "Bonn": 1050,
    "Heidelberg": 1050, "Göttingen": 950, "Diepenbeek": 1000, "Orsay": 1400, "Palaiseau": 1400, "Berlín": 1150, "Gotinga": 950, "Delft": 1300, "Lovaina": 1100,
    "Ámsterdam": 1500, "Tilburg": 1100, "Leiden": 1300, "Utrecht": 1350, "Hasselt": 1000,
    "Copenhague": 1450, "Estocolmo": 1250, "Gotemburgo": 1150, "Uppsala": 1100, "Espoo": 1150,
    "Trondheim": 1300, "Oslo": 1450, "París": 1400, "Grenoble": 950, "Toulouse": 900, "Niza": 1100,
    "Estrasburgo": 900, "Bolonia": 1050, "Padua": 950, "Milán": 1300, "Trento": 950, "Turín": 950,
    "Lisboa": 1100, "Coimbra": 750, "Oporto": 900, "Praga": 950, "Varsovia": 900, "Budapest": 850,
    "Liubliana": 900, "Cracovia": 800,
}
# QS World University Rankings by Subject 2026 – Mathematics. Leído de un espejo (xuanxiao.org)
# porque topuniversities.com bloquea el acceso automático => se marca "(agregador)".
QS = {"ETH": "#10", "EPFL": "#17", "TUM": "#50", "Technische Universität München": "#50",
      "Technical University of Munich": "#50", "Bonn": "#39", "Rheinische": "#39",
      "TU Berlin": "#53", "HU Berlin": "=99", "KTH": "=62", "Delft": "#73", "UvA": "#82",
      "Amsterdam (UvA)": "#82", "KU Leuven": "#76", "Sorbonne": "#11", "Paris-Saclay": "#19",
      "Dauphine": "=22", "PSL": "=22", "Polytechnique": "#24", "Politecnico di Milano": "#38",
      "UAM": "#116", "Autónoma de Madrid": "#116", "Oxford": "#2", "Cambridge": "#3",
      "Imperial": "=8", "University College London": "=42", "(UCL)": "=42", "Edinburgh": "=29"}
FUERA_TOP100 = ["UZH", "Zürich (UZH)", "RWTH", "TU Wien", "Chalmers", "DTU", "UCPH", "Københavns",
                "Aalto", "Oslo", "NTNU", "Norges", "Leiden", "Utrecht", "Tilburg", "Grenoble", "Toulouse",
                "Bologna", "Padova", "Torino", "Trento", "UPC", "Politècnica de Catalunya", "(UB)",
                "Barcelona (UB)", "UCM", "UC3M", "Carlos III", "UPF", "Pompeu", "Universitat de València",
                "Granada", "USC", "Santiago de Compostela", "UPV/EHU", "Sevilla", "LSE", "Karlova",
                "Charles", "Warszawski", "Warsaw", "IST", "ISEG", "Lisboa", "Porto", "Coimbra",
                "Heidelberg", "Göttingen", "LMU"]

def ciudad_de(uni):
    for k, c in CIUDADES:
        if k in uni:
            return c
    return ""

def coste_vida(ciudad):
    for k, v in COSTE_VIDA.items():
        if ciudad.startswith(k) or f"({k}" in ciudad:
            return str(v)
    return ""

def qs_de(uni):
    for k, v in QS.items():
        if k in uni:
            return f"QS 2026 Mathematics: {v} (agregador)"
    for k in FUERA_TOP100:
        if k in uni:
            return "QS 2026 Mathematics: fuera del top 100 (agregador)"
    return NP

def subrama_de(rama, texto):
    t = texto.lower()
    reglas = [
        ("matemáticas puras", "Matemáticas puras"), ("cuántic", "Computación cuántica"), ("quantum", "Computación cuántica"),
        ("actuari", "Actuarial"), ("económ", "Economía matemática"), ("econom", "Economía matemática"),
        ("financ", "Finanzas cuantitativas"), ("bioestad", "Bioestadística"), ("biostat", "Bioestadística"),
        ("bioinform", "Bioinformática"), ("biolog", "Biología computacional"),
        ("robót", "Robótica y control"), ("robot", "Robótica y control"), ("control", "Robótica y control"),
        ("complej", "Sistemas complejos"), ("complex", "Sistemas complejos"),
        ("simulaci", "Computación científica"), ("computación científica", "Computación científica"),
        ("scientific computing", "Computación científica"), ("música", "Audio/Música computacional"),
        ("acúst", "Audio/Música computacional"), ("audio", "Audio/Música computacional"),
        ("polític", "Política tecnológica"), ("policy", "Política tecnológica"),
        ("legaltech", "Datos y sociedad"), ("sociedad", "Datos y sociedad"), ("society", "Datos y sociedad"),
        ("social", "Ciencias sociales computacionales"), ("cripto", "Criptografía/Ciberseguridad"),
        ("ciber", "Criptografía/Ciberseguridad"), ("investigación operativa", "Investigación operativa"),
        ("operational research", "Investigación operativa"), ("machine learning", "Machine learning/IA"),
        ("inteligencia artificial", "Machine learning/IA"), ("artificial intelligence", "Machine learning/IA"),
        ("(ia)", "Machine learning/IA"), ("e ia", "Machine learning/IA"), ("estad", "Estadística"),
        ("statist", "Estadística"), ("datos", "Ciencia de datos"), ("data", "Ciencia de datos"),
    ]
    for k, s in reglas:
        if k in t and s in SUBRAMAS[rama]:
            return s
    return {"1": "Matemáticas aplicadas", "2": "Ciencia de datos", "3": "Finanzas cuantitativas",
            "4": "Física matemática/Clima", "5": "Computación científica",
            "6": "Ciencias sociales computacionales"}[rama]

def norm_modalidad(v):
    t = v.strip().lower()
    if t.startswith("presencial/online") or t.startswith("semipresencial") or t.startswith("hibrido") or t.startswith("híbrido"):
        return "Hibrido"
    if t.startswith("presencial"): return "Presencial"
    if t.startswith("online"): return "Online"
    return NP

def norm_idioma(v):
    t = v.lower()
    if t.startswith("requiere") or not t.strip(): return NP, "No"
    lang = {"inglés": "Inglés", "castellano": "Castellano", "francés": "Francés", "portugués": "Portugués",
            "alemán": "Alemán", "italiano": "Italiano", "gallego": "Gallego", "valenciano": "Valenciano",
            "catalán": "Catalán"}
    found = [n for k, n in lang.items() if k in t.split("(")[0]]
    if t.startswith("mixto") or len(found) > 1: val = "Mixto"
    elif found: val = found[0]
    else: val = NP
    ver = "No" if ("verificar" in t or "agregador" in t or val == NP) else "Sí"
    return val, ver

def _num(s):
    s = s.strip()
    if re.fullmatch(r"\d{1,3}(\.\d{3})+(,\d+)?", s): s = s.replace(".", "").replace(",", ".")
    else: s = s.replace(",", ".")
    return float(s)

NUM = r"(\d{1,3}(?:\.\d{3})+(?:,\d+)?|\d+(?:,\d+)?)"

def parse_precio(texto, ects):
    """Devuelve (entero total EUR o '', nota) a partir del texto antiguo de precio."""
    t = texto.strip()
    tl = t.lower()
    if not t or tl.startswith("requiere") or tl.startswith("según") or tl.startswith("modulada"):
        return "", ""
    if tl.startswith("exento"):
        return "0", "exento de matrícula en duración mínima"
    m = re.search(NUM + r"\s*(?:-\s*" + NUM + r")?\s*(EUR|€|GBP|£|CHF|SEK|DKK)", t)
    if not m:
        return "", ""
    a = _num(m.group(1)); b = _num(m.group(2)) if m.group(2) else None
    val = b if b is not None else a
    rate = DIVISA[m.group(3)]
    resto = t[m.end():m.end() + 25].lower()
    nota = []
    if b is not None: nota.append("máximo del rango")
    if resto.startswith("/cr") or resto.startswith(" /cr") or "/crédito" in resto[:12] or "por crédito" in resto[:14]:
        if not ects: return "", ""
        val *= int(ects); nota.append(f"€/crédito × {ects} ECTS")
    elif "/año" in resto[:8] or "al año" in resto[:10]:
        if not ects: return "", ""
        val *= int(ects) / 60; nota.append(f"anual × {int(ects)//60} años")
    elif "/semestre" in resto[:12]:
        if not ects: return "", ""
        val *= int(ects) / 30; nota.append(f"semestral × {int(ects)//30} semestres")
    if rate != 1.0: nota.append(f"convertido desde {m.group(3)}")
    return str(int(round(val * rate))), "; ".join(nota)

def parse_salario(texto):
    t = texto
    cur = 1.0
    for k, r in DIVISA.items():
        if k in t.split("(≈")[0]: cur = r; break
    m = re.search(NUM + r"\s*-\s*" + NUM, t)
    if not m: return "", ""
    r = lambda x: str(int(round(_num(x) * cur / 1000.0)) * 1000)
    return r(m.group(1)), r(m.group(2))

def ects_de(*textos):
    for t in textos:
        m = re.search(r"(?<![\d,.])(60|90|120)\s*(?:ECTS|créditos)", t) or re.search(r"×\s*(60|90|120)\b", t)
        if m: return m.group(1)
    return ""

def cierre_de(plazo):
    fechas = sorted(set(re.findall(r"20\d\d-\d\d-\d\d", plazo)))
    validas = [f for f in fechas if FECHA_VERIF <= f <= "2027-09-30"]
    return validas[-1] if validas else ""

def fuente_tipo(x):
    t = " ".join(x.values()).lower()
    if any(d in x.get("Link_Oficial", "") for d in ["study.eu", "mastersportal", "dges.gov.pt"]):
        return "Mixta" if "agregador" not in x.get("Link_Oficial", "") else "Agregador"
    return "Mixta" if ("agregador" in t or "terceros" in t) else "Oficial"

def separar_obs(obs):
    """Separa la justificación IA y la verificación del 2026-11-28 del resto de Observaciones."""
    marca = f" | Verificación {FECHA_VERIF}:"
    obs = obs.split(marca)[0]
    partes = [p.strip() for p in obs.split(" | ")]
    ia = [p[3:].strip() for p in partes if p.startswith("IA:")]
    resto = [p for p in partes if not p.startswith("IA:")]
    return " | ".join(resto), " ".join(ia)

def desde_antiguo(x):
    """Convierte un registro del esquema de 17 columnas al esquema v2 sin perder información."""
    n = {c: "" for c in COLUMNAS}
    notas = []
    n["Universidad"] = x["Universidad"]
    car = x["Caracter(Publica/Privada)"]
    n["Caracter"] = "Privada" if car.lower().startswith("priv") else "Publica"
    if car not in ("Publica", "Privada"): notas.append(f"Caracter original: {car}")
    n["Pais"] = x["Pais"]
    n["Ciudad"] = ciudad_de(x["Universidad"])
    n["Nombre_Master"] = x["Nombre_Master"]
    n["Link_Oficial"] = x["Link_Oficial"]
    rd = x["Rama_Disciplina"]
    n["Rama"] = rd.strip()[0]
    n["Subrama"] = subrama_de(n["Rama"], rd + " " + x["Nombre_Master"])
    notas.append(f"Rama_Disciplina original: {rd}")
    mod = x["Modalidad(Presencial/Online/Hibrido)"]
    n["Modalidad"] = norm_modalidad(mod)
    if mod != n["Modalidad"]: notas.append(f"Modalidad original: {mod}")
    n["Idioma"], n["Idioma_Verificado"] = norm_idioma(x["Idioma"])
    if x["Idioma"] != n["Idioma"]: notas.append(f"Idioma original: {x['Idioma']}")
    n["Requisitos_Idioma"] = x["Requisitos_Idioma"]
    nme = x["Nota_Min_Y_ECTS"]
    m = re.search(r"Nota(?: mínima)?:\s*([^·]+)", nme)
    n["Nota_Min"] = m.group(1).strip() if m else NP
    m = re.search(r"GRE/GMAT:\s*([^·]+)", nme)
    n["GRE_GMAT"] = m.group(1).strip() if m else NP
    n["Requisitos_Acceso"] = nme
    n["Prerrequisitos_Especificos"] = NP
    n["Cartas_Recomendacion"] = NP
    n["Duracion_ECTS"] = ects_de(nme, x["Observaciones"], x["Precio_UE_EUR"], x["Nombre_Master"])
    n["Plazo_Admision_ISO"] = x["Plazo_Admision_ISO"]
    n["Plazo_Cierre_ISO"] = cierre_de(x["Plazo_Admision_ISO"])
    n["Fecha_Inicio"] = NP
    pu, nu = parse_precio(x["Precio_UE_EUR"], n["Duracion_ECTS"])
    pn, nn = parse_precio(x["Precio_NonUE_EUR"], n["Duracion_ECTS"])
    if x["Pais"] == "Reino Unido" and pn and "home" in x["Precio_UE_EUR"].lower():
        pu, nu = pn, "UE sin settled status paga Overseas"
    n["Precio_UE_EUR_num"], n["Precio_NonUE_EUR_num"] = pu, pn
    n["Precio_Notas"] = (f"UE: {x['Precio_UE_EUR']}" + (f" [num: {nu}]" if nu else "") +
                         f" | No UE: {x['Precio_NonUE_EUR']}" + (f" [num: {nn}]" if nn else ""))
    n["Coste_Vida_Mensual_EUR_aprox"] = coste_vida(n["Ciudad"])
    n["Salario_Junior_Min_EUR"], n["Salario_Junior_Max_EUR"] = parse_salario(x["Salario_Junior_Estimado"])
    notas.append(f"Salario original: {x['Salario_Junior_Estimado']}")
    n["Impacto_IA"] = x["Impacto_IA(Bajo/Medio/Alto)"]
    n["Observaciones"], n["Justificacion_IA"] = separar_obs(x["Observaciones"])
    n["Becas_Disponibles"] = x["Becas_Disponibles"]
    nm = x["Nombre_Master"]
    n["Acceso_Doctorado"] = ("Sí (máster universitario oficial EEES)" if nm.startswith("Máster Universitario")
                             else NP)
    n["Ranking_QS_Materia"] = qs_de(x["Universidad"])
    n["Fuente_Tipo"] = fuente_tipo(x)
    n["Fecha_Verificacion"] = "2026-11-27"
    n["Notas_Migracion"] = " | ".join(notas)
    return n

def aplicar_json(n, v, conservar_clave=True):
    """Sobrescribe en n (esquema v2) los campos verificados del JSON v (no vacíos ni 'No publicado')."""
    campos = ["Pais", "Ciudad", "Caracter", "Link_Oficial", "Rama", "Subrama", "Modalidad", "Idioma",
              "Idioma_Verificado", "Requisitos_Idioma", "Nota_Min", "Requisitos_Acceso",
              "Prerrequisitos_Especificos", "GRE_GMAT", "Cartas_Recomendacion", "Duracion_ECTS",
              "Plazo_Admision_ISO", "Fecha_Inicio", "Precio_UE_EUR_num", "Precio_NonUE_EUR_num",
              "Becas_Disponibles", "Acceso_Doctorado", "Fuente_Tipo"]
    if not conservar_clave:
        campos = ["Universidad", "Nombre_Master"] + campos
    for c in campos:
        val = str(v.get(c, "") or "").strip()
        if c in ("Precio_UE_EUR_num", "Precio_NonUE_EUR_num", "Duracion_ECTS"):
            val = re.sub(r"[^\d]", "", val)
            if val: n[c] = val
            continue
        if val and not vacio(val):
            n[c] = val
        elif not n.get(c):
            n[c] = val or NP
    if n["Caracter"] not in ("Publica", "Privada"):
        n["Caracter"] = "Privada" if n["Caracter"].lower().startswith("priv") else "Publica"
    if n["Idioma_Verificado"] not in ("Sí", "No"):
        n["Idioma_Verificado"] = "No"
    n["Rama"] = re.sub(r"[^1-6]", "", n["Rama"])[:1] or n["Rama"]
    if n["Subrama"] not in SUBRAMAS.get(n["Rama"], []):
        n["Subrama"] = subrama_de(n["Rama"], n["Subrama"] + " " + n["Nombre_Master"])
    n["Plazo_Cierre_ISO"] = (v.get("Plazo_Cierre_ISO") or "").strip()
    if n["Modalidad"] not in ("Presencial", "Online", "Hibrido", NP):
        n["Modalidad"] = norm_modalidad(n["Modalidad"])
    nota_p = (v.get("Precio_Notas") or "").strip()
    if nota_p:
        n["Precio_Notas"] = f"Verificado {FECHA_VERIF}: {nota_p}" + (f" || Anterior: {n['Precio_Notas']}" if n.get("Precio_Notas") else "")
    obs = (v.get("Observaciones") or "").strip()
    fuentes = (v.get("Fuentes") or "").strip()
    previo = n.get("Observaciones", "")
    n["Observaciones"] = (f"{previo} | " if previo else "") + f"Verificación {FECHA_VERIF}: {obs}" + (f" Fuentes: {fuentes}" if fuentes else "")
    if v.get("Ranking_QS_Materia") and not vacio(v["Ranking_QS_Materia"]):
        n["Ranking_QS_Materia"] = v["Ranking_QS_Materia"]
    elif not n.get("Ranking_QS_Materia") or vacio(n["Ranking_QS_Materia"]):
        n["Ranking_QS_Materia"] = qs_de(n["Universidad"])
    if not n.get("Coste_Vida_Mensual_EUR_aprox"):
        n["Coste_Vida_Mensual_EUR_aprox"] = coste_vida(n["Ciudad"])
    n["Fecha_Verificacion"] = FECHA_VERIF
    return n
