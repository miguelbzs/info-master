#!/usr/bin/env python3
"""Francia: construye el censo de instituciones y un JSON por universidad (formato de integrar_investigacion.py)
a partir de los datos abiertos del ministerio francés.
Uso: python3 scripts/monmaster_francia.py mon_master.csv etablissements.csv DIR_SALIDA AAAA-MM-DD
Fuentes (licencia abierta, data.enseignementsup-recherche.gouv.fr/api/explore/v2.1/catalog/datasets/<id>/exports/csv?delimiter=%3B):
  - fr-esr-mon_master (sesión más reciente): oferta de M1 con parcours, sedes, capacidad y candidaturas
  - fr-esr-principaux-etablissements-enseignement-superieur: registro de instituciones"""
import sys, csv, json, re, os, collections
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from comun import leer_csv, DATA
MM, ET, OUT, H = sys.argv[1:5]
def lee(p): return list(csv.DictReader(open(p, encoding="utf-8-sig"), delimiter=";"))
R = lee(MM); SES = max(r["session"] for r in R); R = [r for r in R if r["session"] == SES]; E = lee(ET)
URL_MM = "https://data.enseignementsup-recherche.gouv.fr/explore/dataset/fr-esr-mon_master/"
CAL = "https://www.etudiant.gouv.fr/fr/comment-candidater-en-master-pour-l-annee-universitaire-2027-2028-3192 ; https://www.service-public.gouv.fr/particuliers/actualites/A17987"
TASA = "https://www.service-public.gouv.fr/particuliers/vosdroits/F36520/2?idFicheParent=F2865"
CATALOGO = "https://monmaster.gouv.fr/formation"

# mención -> (nombre legible, rama, subrama)
MA, MAS = "MATHEMATIQUES ET APPLICATIONS", "MATHEMATIQUES APPLIQUEES, STATISTIQUE"
MIASHS = "MATHEMATIQUES ET INFORMATIQUE APPLIQUEES AUX SCIENCES HUMAINES ET SOCIALES -MIASHS"
COMPLETAS = {
 MA: ("Mathématiques et applications", "1", "Matemáticas aplicadas"), "MATHEMATIQUES": ("Mathématiques", "1", "Matemáticas puras"),
 MAS: ("Mathématiques appliquées, statistique", "1", "Estadística"), MIASHS: ("MIASHS (Mathématiques et informatique appliquées aux sciences humaines et sociales)", "2", "Ciencia de datos"),
 "BIO-INFORMATIQUE": ("Bio-informatique", "4", "Bioinformática"), "ACTUARIAT": ("Actuariat", "3", "Actuarial"),
 "ECONOMETRIE, STATISTIQUES": ("Économétrie, statistiques", "3", "Economía matemática"), "STATISTIQUE ET ECONOMIE DU RISQUE": ("Statistique et économie du risque", "3", "Actuarial"),
 "INTELLIGENCE ARTIFICIELLE": ("Intelligence artificielle", "2", "Machine learning/IA"), "CALCUL HAUTE PERFORMANCE, SIMULATION": ("Calcul haute performance, simulation", "2", "Computación científica")}
# otras menciones: solo los parcours con base matemática (mención, institución, regex de parcours, rama, subrama)
ML, CD, CR, EM = ("2","Machine learning/IA"), ("2","Ciencia de datos"), ("2","Criptografía/Ciberseguridad"), ("3","Economía matemática")
I = "INFORMATIQUE"
PARC = [(I,"Aix-Marseille Université","IMD|IAAA|SID",*ML),(I,"Avignon Université",r"\(IA\)",*ML),(I,"Conservatoire national des arts et métiers","exploitation des donn",*CD),
 (I,"Institut catholique de Lille","Data & IA",*ML),(I,"Institut national des sciences appliquées Hauts-de-France","IA et Data",*ML),(I,"Institut polytechnique de Paris","DataAI",*ML),
 (I,"La Rochelle Université","donn[ée]es",*CD),(I,"Le Mans Université","Intelligence art",*ML),(I,"Nantes Université",r"ATAL|\(DS\)|ORO",*CD),
 (I,"Sorbonne Université","AI2D|BIM|CCA|MIND",*ML),(I,"Université Bourgogne Europe","Health-AI",*ML),(I,"Université Côte d'Azur",r"\(IA\)",*ML),
 (I,"Université Paris 8","CSSD|IID|IIA",*ML),(I,"Université Paris Cité","Données, |Double Master|Distribuée|Machine",*ML),(I,"Université Paris sciences et lettres","Décision",*CD),
 (I,"Université Paris-Saclay","PR1064|DKAI|DataScale|ISD",*CD),(I,"Université d'Orléans","ARIAS",*ML),(I,"Université de Bordeaux","Crypto",*CR),
 (I,"Université de Caen Normandie","MINMACS|Intelligence",*ML),(I,"Université de Corse Pasquale Paoli","Data",*CD),(I,"Université de Guyane","Intelligence",*ML),(I,"Université de La Réunion","Intelligence",*ML),
 (I,"Université de Lille","^Intelligence",*ML),(I,"Université de Limoges","CRYPTIS",*CR),(I,"Université de Montpellier","Intelligence",*ML),(I,"Université de Picardie Jules Verne","OPTIMISATION",*ML),
 (I,"Université de Poitiers","Big Data",*CD),(I,"Université de Reims Champagne-Ardenne","Intelligence",*ML),(I,"Université de Rouen Normandie","Math",*CD),(I,"Université de Strasbourg","donn",*ML),
 (I,"Université de Toulouse","Intelligence|Donn",*ML),(I,"Université de Tours","Data",*CD),(I,"Université du Littoral Côte d'Opale","Donn",*CD),(I,"Université Jean Monnet - Saint-Etienne","Donn",*CD),
 ("ANALYSE ET POLITIQUE ECONOMIQUE","Université Jean Monnet - Saint-Etienne","Data|data",*EM),("ANALYSE ET POLITIQUE ECONOMIQUE","Université de Reims Champagne-Ardenne","Statistique",*EM),
 ("ANALYSE ET POLITIQUE ECONOMIQUE","Université de Strasbourg","Data|Statistique",*EM),("ECONOMIE","CY Cergy Paris Université","data",*EM),("ECONOMIE","Université Côte d'Azur","données",*EM),
 ("ECONOMIE APPLIQUEE","Université Paris-Est Créteil","statistique",*EM),("ECONOMIE APPLIQUEE","Université d'Angers","économétriques",*EM),("ECONOMIE APPLIQUEE","Université de Lille","données",*EM),
 ("ECONOMIE DE L'ENTREPRISE ET DES MARCHES","Université Gustave Eiffel","Data",*EM),("ECONOMIE DE L'ENTREPRISE ET DES MARCHES","Université Marie et Louis Pasteur","Quantification",*EM),
 ("FINANCE","Université Paris 1 - Panthéon Sorbonne","Finance de march","3","Finanzas cuantitativas"),
 ("MONNAIE, BANQUE, FINANCE, ASSURANCE","Université Paris Nanterre","modélisation des risques","3","Finanzas cuantitativas"),("MONNAIE, BANQUE, FINANCE, ASSURANCE","Université Sorbonne Paris Nord","Mod[ée]lisation","3","Finanzas cuantitativas"),
 ("MONNAIE, BANQUE, FINANCE, ASSURANCE","Université de Montpellier","Actuariat|ARM","3","Actuarial"),
 ("MECANIQUE","Sorbonne Université","Computational|Math","5","Computación científica"),("MECANIQUE","Université Paris-Saclay","PR687","5","Computación científica"),
 ("PHYSIQUE FONDAMENTALE ET APPLICATIONS","Université de Montpellier","PhysNum","4","Física matemática/Clima"),
 ("SANTE PUBLIQUE","Université de Lille","Data science|biostat","4","Bioestadística"),("SANTE PUBLIQUE","Aix-Marseille Université","MQERS","4","Bioestadística"),
 ("INGENIERIE DES SYSTEMES COMPLEXES","Université de technologie de Compiègne","AOS","5","Sistemas complejos"),("INGENIERIE DES SYSTEMES COMPLEXES","Université de technologie de Belfort-Montbéliard","Optimisation","5","Sistemas complejos"),
 ("HUMANITES NUMERIQUES","Conservatoire national des arts et métiers","MEDAS","6","Datos y sociedad"),("HUMANITES NUMERIQUES","Université Paris 1 - Panthéon Sorbonne","Sciences des donn","6","Datos y sociedad")]
NOMBRE_M = {I:"Informatique","ANALYSE ET POLITIQUE ECONOMIQUE":"Analyse et politique économique","ECONOMIE":"Économie","ECONOMIE APPLIQUEE":"Économie appliquée",
 "ECONOMIE DE L'ENTREPRISE ET DES MARCHES":"Économie de l'entreprise et des marchés","FINANCE":"Finance","MONNAIE, BANQUE, FINANCE, ASSURANCE":"Monnaie, banque, finance, assurance",
 "MECANIQUE":"Mécanique","PHYSIQUE FONDAMENTALE ET APPLICATIONS":"Physique fondamentale et applications","SANTE PUBLIQUE":"Santé publique","INGENIERIE DES SYSTEMES COMPLEXES":"Ingénierie des systèmes complexes","HUMANITES NUMERIQUES":"Humanités numériques"}
SALTAR = {(MA,"Institut polytechnique de Grenoble"):"ya en la base como MSIAM (UGA / Grenoble INP-Ensimag)",
          ("ECONOMETRIE, STATISTIQUES","Toulouse School of Economics"):"ya en la base (TSE Econometrics & Statistics)",
          (MIASHS,"Université Paris 8"):"parcours Technologie et handicap: sin perfil matemático",
          (MA,"Institut polytechnique de Paris"):"el M1 Mathématiques Appliquées ya no admite candidaturas (web oficial); la mención se añade con los datos de ip-paris.fr"}
AGREG = re.compile(r"agr[ée]gation|enseignement secondaire|Perfectionnement|INFORMATION SECURITY", re.I)
FUERA = re.compile(r"art et de design|arts d[ée]coratifs|Beaux-Arts|architecture|v[ée]t[ée]rinaire|VetAgro|théâtre|musique|cirque|Louvre|patrimoine|paysage|histoire de l'art|mode$|Louis Lumi|image et du son|théologie|parfum|École française|Casa de Vel|archéologie|arts du Rhin|arts et médias|arts de Paris|arts et du design|artistique|création industrielle|sport|travail social|Philosophie|agricole|agriculture|Agro|agro|maritime|Saint-Cyr|École navale|BioTech|biologie industrielle|spéciale d'architecture|bois$|fonderie|service public|bibliothèques|éducation inclusive|art et design", re.I)
# fichas oficiales localizadas: (institución, mención) -> (url, leída?)
L = json.load(open(os.path.join(DATA, "progreso", "enlaces_Francia.json"), encoding="utf-8"))
VIDA = {"PARIS":1400,"GUYANCOURT":1200,"VERSAILLES":1300,"MALAKOFF":1400,"ORSAY":1200,"GIF-SUR-YVETTE":1200,"PALAISEAU":1200,"NANTERRE":1300,"CRETEIL":1200,"CHAMPS-SUR-MARNE":1200,"CERGY":1100,"VILLETANEUSE":1200,"EVRY-COURCOURONNES":1100,"SAINT-DENIS":1200,"LYON":1000,"VILLEURBANNE":1000,"NICE":1050,"BORDEAUX":950,"TALENCE":950,"TOULOUSE":900,"MONTPELLIER":900,"STRASBOURG":900,"MARSEILLE":950,"LILLE":900,"VILLENEUVE-D'ASCQ":900,"NANTES":900,"RENNES":850,"GRENOBLE":900,"SAINT-MARTIN-D'HERES":900}
SAL = {"1":(34000,43000),"2":(38000,48000),"3":(37000,48000),"4":(32000,40000),"5":(36000,45000),"6":(32000,40000)}
IA = {"1":("Bajo","El trabajo de modelización, demostración y diseño de métodos exige razonamiento formal; la IA acelera cálculo y código pero aumenta la demanda de quien valida modelos."),
 "2":("Medio","La IA generativa automatiza código y análisis estándar; se valora más la base matemática para diseñar, evaluar y validar modelos."),
 "3":("Medio","La IA automatiza informes y parte del análisis; la modelización del riesgo, la validación y la regulación siguen exigiendo criterio cuantitativo."),
 "4":("Medio","La IA acelera el análisis de datos biológicos; el diseño de estudios, los métodos y la validación siguen siendo humanos."),
 "5":("Bajo","La simulación y la optimización de sistemas reales exigen modelos matemáticos y validación física que la IA complementa pero no sustituye."),
 "6":("Medio","La IA automatiza parte del tratamiento de datos; la interpretación social y metodológica sigue siendo humana.")}
ingles = lambda p: bool(re.search(r"\b(and|for|of|Computational|Scientific|APPLIED|Tracks?)\b", p))
ACENTO = {"Besancon":"Besançon","Nimes":"Nîmes","Creteil":"Créteil","Orleans":"Orléans","Saint-Etienne":"Saint-Étienne","Saint-Etienne-Du-Rouvray":"Saint-Étienne-du-Rouvray","Mont St Aignan":"Mont-Saint-Aignan",
 "Saint Martin D'Heres":"Saint-Martin-d'Hères","Villeneuve D'Ascq":"Villeneuve-d'Ascq","Aubiere":"Aubière","Aix-En-Provence":"Aix-en-Provence","Marne-La-Vallée":"Marne-la-Vallée","Marseille":"Marsella","Paris":"París","Strasbourg":"Estrasburgo","Bordeaux":"Burdeos","Nice":"Niza",
 "Le Bourget Du Lac":"Le Bourget-du-Lac","Vandoeuvre-Les-Nancy":"Vandœuvre-lès-Nancy","Aulnoy Lez Valenciennes":"Aulnoy-lez-Valenciennes","Gif Sur Yvette":"Gif-sur-Yvette","Pointe-A-Pitre":"Pointe-à-Pitre","Pontoise":"Cergy-Pontoise","Futuroscope Chasseneuil":"Chasseneuil-du-Poitou","Futuroscope":"Chasseneuil-du-Poitou","Montbeliard":"Montbéliard","La Plaine Saint Denis":"Saint-Denis"}
def ciudad(x):
    x = re.sub(r"\s+C[EÉeé][DdÉé]*[EÉeé]?X.*$", "", x.split(" - ")[-1].strip(), flags=re.I)
    x = re.sub(r"\s+\d+$", "", x).title()
    return "Chasseneuil-du-Poitou" if "Futuroscope" in x else ACENTO.get(x, x)
def ent(x):
    try: return int(float(x))
    except ValueError: return 0
cab, _ = leer_csv("resto_europa.csv")
grupos = collections.OrderedDict()
for r in R:
    k = (r["mention"], r["eta_nom"])
    if r["mention"] in COMPLETAS:
        if k in SALTAR: continue
        n, ra, su = COMPLETAS[r["mention"]]; clave = (*k, ra, su, n, True)
    else:
        c = next((c for c in PARC if c[0] == k[0] and c[1] == k[1] and re.search(c[2], r["parcours"] or "")), None)
        if not c: continue
        clave = (*k, c[3], c[4], NOMBRE_M[k[0]], False)
    grupos.setdefault(clave, []).append(r)
usados = {(c[0], c[1]) for c in grupos}
for c in PARC:
    if (c[0], c[1]) not in usados: print("AVISO sin coincidencias:", c[:3])
filas = collections.defaultdict(list)
for (men, et, ra, su, nom, comp), rs in grupos.items():
    buenos = [r for r in rs if not AGREG.search(r["parcours"] or "")] or rs
    # parcours distintos, sin repetir los de alternancia
    ps = list(collections.OrderedDict.fromkeys((r["parcours"] or "").strip() for r in buenos if (r["parcours"] or "").strip()))
    corto = lambda p: re.sub(r"\s*\((PR\d+)\)|^M1\s+", "", p).strip()
    nombre = f"Master {nom}" if comp else f"Master {nom} – parcours " + " / ".join(corto(p) for p in ps[:4]) + (" y otros" if len(ps) > 4 else "")
    ciud = collections.Counter(x.strip() for r in buenos for x in {ciudad(y) for y in re.findall(r"- ([^,()]+?) \(\d", r["lieux"] or "")})
    cs = [c for c, _ in ciud.most_common(3)]
    if et == "Université de La Réunion": cs = ["Saint-Denis (La Reunión)"]
    alt = sum(r["alternance"] == "1" for r in buenos); priv = et in ("Facultés libres de l'Ouest", "Institut catholique de Lille")
    url, leida, idi, verif, rid, racc = L.get(f"{et}|{men}", [CATALOGO, False, "", "No", "", ""])
    ing = [p for p in ps if ingles(p)]
    if not idi:
        idi = "No publicado" if ing and len(ing) == len(ps) else "Francés"
        req = ("Nombre de los parcours en inglés; idioma de docencia sin confirmar en la ficha oficial." if idi == "No publicado" else
               "Idioma no indicado o no comprobado en la ficha oficial: se asume francés, lengua de docencia por defecto en los títulos nacionales franceses. Nivel de francés exigido: no publicado (confirmar; suele pedirse certificado).")
    else: req = rid
    m = lambda c: sum(ent(r[c]) for r in buenos)
    det = "; ".join(f"{corto(r['parcours'] or nom)}{' [alternancia]' if r['alternance']=='1' else ''}: {ent(r['col'])} plazas, {ent(r['n_can_pp'])} candidaturas (ifc {r['ifc']})" for r in buenos)
    omit = [r["parcours"] for r in rs if r not in buenos]
    q = {c: "No publicado" for c in cab}
    q.update(Universidad={"Lyon-I université":"Université Claude Bernard Lyon 1 (Lyon-I université)","Université Grenoble Alpes":"Université Grenoble Alpes (UGA)"}.get(et, et),
      Caracter="Privada" if priv else "Publica", Pais="Francia", Ciudad=" / ".join(cs) or "No publicado", Nombre_Master=nombre, Link_Oficial=url, Rama=ra, Subrama=su,
      Idioma=idi, Idioma_Verificado=verif, Requisitos_Idioma=req,
      Requisitos_Acceso="Acceso a M1 con un título de grado (licence, 180 ECTS) o equivalente; admisión selectiva por expediente." + (" " + racc if racc else ""),
      Duracion_ECTS="120", Plazo_Admision_ISO=f"Ciclo 2027-28 (M1, plataforma nacional Mon Master): 2027-02-08/2027-03-23; oferta publicada el 2027-02-01; respuestas 2027-06-03/2027-06-14; fase complementaria desde 2027-06-17. Acceso directo a M2: en la plataforma de cada universidad, con otras fechas.",
      Plazo_Cierre_ISO="2027-03-23", Fecha_Inicio="2027-09",
      Precio_UE_EUR_num="" if priv or et == "Institut polytechnique de Paris" else "720", Precio_NonUE_EUR_num="" if priv or et == "Institut polytechnique de Paris" else "7900",
      Precio_Notas=("Institución privada: tasa propia no localizada." if priv else "IP Paris aplica tasas propias; importe no leído." if et == "Institut polytechnique de Paris" else f"Tarifa nacional de máster 2026-27: 255 EUR/año + CVEC 105 EUR/año = 720 EUR los 2 años ({TASA}). No UE: 3.950 EUR/año de derechos diferenciados (sin CVEC), salvo exención de la universidad. Tarifa 2027-28 no publicada."),
      Coste_Vida_Mensual_EUR_aprox=str(VIDA.get({"PARÍS":"PARIS","MARSELLA":"MARSEILLE","ESTRASBURGO":"STRASBOURG","BURDEOS":"BORDEAUX","NIZA":"NICE","CRÉTEIL":"CRETEIL","MARNE-LA-VALLÉE":"CHAMPS-SUR-MARNE","CERGY-PONTOISE":"CERGY","SAINT-MARTIN-D'HÈRES":"SAINT-MARTIN-D'HERES"}.get(cs[0].upper(), cs[0].upper()) if cs else "", 800)), Salario_Junior_Min_EUR=str(SAL[ra][0]), Salario_Junior_Max_EUR=str(SAL[ra][1]),
      Impacto_IA=IA[ra][0], Justificacion_IA=IA[ra][1], Fuente_Tipo="Oficial", Fecha_Verificacion=H, Notas_Migracion="",
      Observaciones=("" if leida else ("Ficha oficial localizada pero no leída. " if url != CATALOGO else "Falta localizar la ficha de la universidad: el enlace es el catálogo oficial Mon Master (buscar por el código ifc). "))
        + ("dudoso: idioma sin confirmar. " if idi == "No publicado" else "") + ("dudoso: informática o economía aplicada; confirmar que admite un grado en Matemáticas. " if not comp and ra in "236" else "")
        + ("Solo en alternancia (contrato con empresa). " if alt == len(buenos) else "") + f"Parcours y selectividad de la sesión {SES} de Mon Master: {det}. Total: {m('col')} plazas, {m('n_can_pp')} candidaturas en fase principal."
        + (f" Otros parcours fuera de ámbito (preparación docente o seguridad general): {'; '.join(omit)}." if omit else "")
        + f" Que se ofrezca en 2027 se confirmará el 2027-02-01. Fuentes: {URL_MM} ; {CAL} | Coste de vida y salario: estimación orientativa, no verificada.")
    filas[et].append((q, leida, men))
# mención de IP Paris: su M1 propio ya no admite candidaturas; datos de la web oficial, no de Mon Master
IP = "Institut polytechnique de Paris"; WIP = "https://www.ip-paris.fr/education/niveau-master-et-ingenieur/masters/mention-mathematiques-et-applications"
q = {c: "No publicado" for c in cab}
q.update(Universidad=IP, Caracter="Publica", Pais="Francia", Ciudad="Palaiseau / Orsay", Nombre_Master="Master Mathématiques et applications (M1 Jacques Hadamard + M2)", Link_Oficial=WIP, Rama="1", Subrama="Matemáticas puras",
  Idioma="Mixto", Idioma_Verificado="Sí", Requisitos_Idioma="Inglés B2 y francés (nivel de francés no publicado). Lenguas de la mención: inglés / francés.",
  Requisitos_Acceso="M1: licence/bachelor en matemáticas o equivalente. M2: haber validado un M1 de matemáticas en IP Paris o equivalente.", Cartas_Recomendacion="2 (referencias académicas, las sube el referente)",
  Duracion_ECTS="120", Plazo_Admision_ISO="Ciclo 2027-28: No publicado en la ficha de la mención (solicitud en línea propia de IP Paris)", Plazo_Cierre_ISO="", Precio_UE_EUR_num="", Precio_NonUE_EUR_num="", Precio_Notas="No publicado en la ficha leída (remite a la página de tasas de IP Paris).",
  Coste_Vida_Mensual_EUR_aprox="1200", Salario_Junior_Min_EUR=str(SAL["2"][0]), Salario_Junior_Max_EUR=str(SAL["2"][1]), Impacto_IA=IA["1"][0], Justificacion_IA=IA["1"][1], Acceso_Doctorado="Sí (dos PhD Tracks asociados: Matemáticas y Datos e IA)",
  Becas_Disponibles="Becas de excelencia y exención de tasas en los PhD Tracks (web oficial)", Fuente_Tipo="Oficial", Fecha_Verificacion=H, Notas_Migracion="",
  Observaciones=f"M2: Analyse, Arithmétique, Géométrie; Analyse, Modélisation, Simulation; Mathématiques pour les Sciences du Vivant; Mathematics, Vision, Learning (MVA); Optimization; Mathematics of Randomness. El M1 Mathématiques Appliquées ya no admite candidaturas. La MVA y el M2 Data Science tienen fila propia. Fuente: {WIP} | Coste de vida y salario: estimación orientativa, no verificada.")
filas[IP].append((q, False, MA))
# censo
mm = {r["eta_nom"]: r for r in R}; cen = [["Universidad","Ciudad","Caracter","Web","Fuente_Censo","Estado(pendiente/revisada)","Programas_Incluidos","Programas_Descartados","Motivo_Descarte","Fecha_Revision"]]
nm = collections.Counter(r["eta_nom"] for r in R); vistos = set(); por_id = {e["etablissement_id_paysage"]: e for e in E}
def linea(n, e, est, inc, mot, f):
    return [n, (e or {}).get("com_nom", ""), {"public":"Publica","privé":"Privada"}.get((e or {}).get("secteur_d_etablissement",""), "No publicado"), (e or {}).get("url", ""),
      "Registro del ministerio (principaux établissements)" + (f" + Mon Master sesión {SES}: {nm[n]} formaciones de M1" if nm[n] else "") if e else f"Mon Master sesión {SES}: {nm[n]} formaciones de M1", est, inc, "", mot, f]
for n in sorted(mm):
    e = por_id.get(mm[n]["id_paysage_actuel"]) or por_id.get(mm[n]["id_paysage"]) or next((x for x in E if x["uo_lib"] == n), None)
    if e and e["uo_lib"] in mm and e["uo_lib"] != n: e = None
    if e: vistos.add(e["uo_lib"])
    if n in filas or n == "Toulouse School of Economics": cen.append(linea(n, e, "pendiente", "", "", ""))
    else:
        salt = [f"{k[0].title()}: {v}" for k, v in SALTAR.items() if k[1] == n]
        cen.append(linea(n, e, "revisada", "Ninguno nuevo", (" · ".join(salt) + " · " if salt else "") + f"Revisada con la oferta oficial de Mon Master {SES}: ninguna mención ni parcours nuevo de matemáticas, estadística, datos/IA, actuarial, econometría o bioinformática con base matemática.", H))
for e in E:
    if e["uo_lib"] in vistos: continue
    f = FUERA.search(e["uo_lib"])
    cen.append(linea(e["uo_lib"], e, "revisada" if f else "pendiente", "Ninguno" if f else "", "Institución de otra especialidad (arte, arquitectura, veterinaria, agronomía, militar, deporte...) y sin másteres en Mon Master: fuera de ámbito según el registro oficial." if f else "", H if f else ""))
json.dump([[c for c in cen]], open(os.path.join(OUT, "censo.json"), "w"), ensure_ascii=False)
rc = os.path.join(DATA, "progreso", "universidades_Francia.csv")
if os.path.exists(rc): print("El censo ya existe; no se sobrescribe")
else: csv.writer(open(rc, "w", encoding="utf-8", newline=""), delimiter=";", lineterminator="\r\n").writerows(cen)
resumen = {}
for i, (et, xs) in enumerate(sorted(filas.items())):
    json.dump(dict(codigo=f"FR{i:03}", universidad=et, nuevos=[x[0] for x in xs], actualizaciones=[], incluidos=[x[0]["Nombre_Master"] for x in xs],
      descartados=[dict(programa=k[0].title(), motivo=v) for k, v in SALTAR.items() if k[1] == et]),
              open(os.path.join(OUT, f"fr_{i:03}.json"), "w"), ensure_ascii=False)
    resumen[et] = all(x[1] for x in xs)
json.dump(resumen, open(os.path.join(OUT, "leidas.json"), "w"), ensure_ascii=False)
print("instituciones", len(cen) - 1, "| con filas", len(filas), "| filas", sum(map(len, filas.values())))
