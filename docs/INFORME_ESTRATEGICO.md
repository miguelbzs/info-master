# Informe estratégico: másteres en Europa y España para un Grado en Matemáticas

**Fecha:** 28 de noviembre de 2026 (revisión del ciclo **2027-28**; versión anterior: 27-11-2026)
**Fuente de datos:** `data/BASE_DATOS_MASTERS_EUROPA.csv`, con **121 programas** y **36 columnas** (esquema v2, ver `.claude/skills/investigador-masters/SKILL.md`), delimitada por `;` y codificada en UTF-8. Shortlist de solicitud: `data/shortlist.csv` (16 programas). Registro de cambios: `docs/CAMBIOS_2026-11-28.md`.

> **Aviso sobre estimaciones.** Las columnas `Salario_Junior_Min_EUR` / `Salario_Junior_Max_EUR` (bruto anual, 0-2 años) y `Coste_Vida_Mensual_EUR_aprox` son **estimaciones orientativas, no datos verificados**. El ranking `Ranking_QS_Materia` (QS by Subject 2026, Mathematics) se leyó en un espejo de los datos de QS porque topuniversities.com bloquea el acceso automático: va marcado "(agregador)". El impacto de la IA es un **juicio analítico**.

| Archivo | Programas | Cobertura |
|---|---|---|
| `data/espana.csv` | 30 | USC, UDC, UVigo, UPV/EHU, Unizar, UCM, UAM, UB, UPC, UC3M, UPF, UV, UPV, US, UGR, UMA, BSE, IE, CUNEF, Navarra, Comillas |
| `data/uk_irlanda.csv` | 14 | Oxford, Cambridge, Imperial, UCL, LSE, Edimburgo, Trinity College Dublin, UCD |
| `data/dach.csv` | 19 | ETH Zürich, UZH, EPFL, TU München, RWTH Aachen, TU Wien, **Bonn, Heidelberg, Berlin Mathematical School, Göttingen** |
| `data/nordicos_benelux.csv` | 22 | TU Delft, KU Leuven, UvA, Tilburg, KTH, Chalmers, DTU, UCPH, Aalto, **Leiden, Utrecht, NTNU, Oslo, Hasselt, Karolinska, Uppsala, VU Amsterdam** |
| `data/resto_europa.csv` | 30 | Francia (Paris-Saclay, Grenoble, Toulouse, Côte d'Azur, Strasbourg, **Sorbonne, Paris-Dauphine, IP Paris**), Italia, Portugal, Europa Central y Oriental |
| `data/erasmus_mundus.csv` | 6 | **InterMaths, MATHS-DISC, GrEnFIn, DEAI, MathMods, QEM** |

**Programas por rama:**

| Rama | Programas | Antes (27-11) |
|---|---|---|
| 1. Core Cuantitativo | 44 | 26 |
| 2. IA, Datos y Computación | 30 | 25 |
| 3. Finanzas y Riesgos | 20 | 15 |
| 4. Bio, Salud y Ciencias | 14 | 7 |
| 5. Ingeniería y Sistemas | 7 | 10 |
| 6. Híbridos No Típicos | 6 | 9 |

La rama 5 y la 6 bajan porque la reclasificación con el vocabulario cerrado de `Subrama` movió algunos programas (p. ej. M2i, EPFL CSE o Simulation Sciences a "Computación científica" de su rama dominante; ETH STP y TSE D3S se mantienen en la 6).

---

## 0. Metodología y límites

- **Cómo se obtuvieron los datos.** Con búsquedas web en las páginas oficiales de cada universidad y, cuando no había otra fuente, en agregadores (Mastersportal, TopUniversities, yaq.es…). Lo que viene de un agregador va marcado en el CSV como *terceros* o *agregador*.
- **Datos que faltan.** Cuando no se pudo confirmar un dato, la celda dice **"No publicado"**.
- **Cuántos datos están completos (28-11-2026).** De 121 programas: **51 tienen fecha de cierre 2027-28** en `Plazo_Cierre_ISO` (antes, casi todos los plazos con fecha eran del ciclo 2026-27), 87 tienen modalidad, 80 requisitos de idioma, 68 becas, 85 precio UE numérico y 68 precio no UE numérico; 96 programas se apoyan solo en fuentes oficiales (`Fuente_Tipo` = Oficial) y 25 combinan oficial + agregador. Detalle por campo en `docs/CAMBIOS_2026-11-28.md` (`python3 scripts/completitud.py`).
- **Reverificación 2027-28.** 34 programas prioritarios (Top 15, joyas ocultas y plazos cercanos) y los 29 nuevos se comprobaron el 28-11-2026 en webs oficiales (`Fecha_Verificacion` = 2026-11-28; datos brutos con URLs en `data/verificacion_2026-11-28/`).
- **Formato de `Plazo_Admision_ISO`.** Las fechas siguen la norma ISO 8601 (`AAAA-MM-DD`; un intervalo se escribe `inicio/fin`). Cuando la universidad publica solo un patrón anual sin año, se escribe `XXXX-MM-DD`. La mayoría de fechas con año son del ciclo 2026-27, **ya cerrado**. Para 2027-28 suelen repetirse con pocos días de diferencia.
- **Salarios e impacto de la IA.** El salario junior es una **estimación orientativa** (bruto anual, 0-2 años). El nivel de impacto de la IA es un **juicio analítico**. Ninguno de los dos es un dato verificado.
- **Divisas.** Las conversiones a euros son aproximadas: 1 GBP ≈ 1,17 EUR; 1 CHF ≈ 1,07 EUR; 1 SEK ≈ 0,088 EUR; 1 DKK ≈ 0,134 EUR; 1 NOK ≈ 0,085 EUR.
- **Precios numéricos.** `Precio_UE_EUR_num` es el total del programa completo; cuando la fuente da precio por crédito, año o semestre, se multiplicó por la duración (`Duracion_ECTS`) y se explica en `Precio_Notas`.
- **Reglas de matrícula por país:**
  - **Reino Unido:** un ciudadano UE paga la tarifa internacional (*Overseas*), salvo que tenga *settled/pre-settled status*.
  - **Suiza:** ETH y EPFL triplican la matrícula a los extranjeros que se mudan para estudiar desde otoño de 2025.
  - **Italia:** la matrícula pública depende del ISEE, la declaración de renta familiar.
  - **Francia:** en 2026-27, un estudiante UE paga 255 EUR más 105 EUR de CVEC; uno no UE, 3.950 EUR. Excepción: los programas *international track* (TSE D3S, IP Paris) cobran matrícula propia también a la UE.
  - **Noruega:** gratis para UE/EEE; desde 2023 cobra a no UE (UiO: 218.000 NOK/año en 2027-28).
  - **Suecia y Dinamarca:** gratis para UE; los no UE pagan unos 32.000-34.000 EUR por programa.
  - **Alemania:** sin matrícula para UE (solo cuota semestral de 97-485 EUR); TUM y Baden-Württemberg (Heidelberg) cobran a no UE.

---

## a) Top 15: mejor relación calidad/precio para ciudadanos de la UE

**Criterio.** Se combinan tres factores:
1. Coste de matrícula para la UE, confirmado o bien acotado. Pesa el 40 %.
2. Prestigio del centro en matemáticas aplicadas. Pesa el 40 %.
3. Empleabilidad y salario del país. Pesa el 20 %.

Hay que sumar el **coste de vida**, que es alto en Suiza, Escandinavia, París y Múnich.

| # | Máster | Universidad (país) | Coste total UE (verificado 28-11) | Cierre 2027-28 | Por qué |
|---|---|---|---|---|---|
| 1 | MSc Mathematics / Applied Mathematics | ETH Zürich (CH) | ≈7.030 EUR (CHF 2.190/semestre, 90 ECTS) | **2026-11-30** | Top mundial (QS 2026 Mathematics #10). Salarios de CHF 85-105k (estimación). Cierra en 2 días |
| 2 | M.Sc. Mathematical Finance and Actuarial Science | TU München (DE) | ≈388 EUR (97 EUR/semestre) | 2027-05-31 | Gratis para la UE. Salida directa a seguros y banca |
| 3 | Applied and Computational Mathematics | KTH (SE) | 0 EUR | 2027-01-15 | Gratis para la UE. Cuatro tracks (incl. finanzas y data science) |
| 4 | MSc Mathematical Modelling and Computation | DTU (DK) | 0 EUR | No publicado (2026-27: 03-01) | Gratis. Modelización y ML en un mercado muy bien pagado |
| 5 | MSIAM | Grenoble (FR) | ≈720 EUR (2 años, con CVEC) | 2027-07-06 (último comité) | Matemática aplicada de alto nivel a tarifa nacional francesa |
| 6 | MAMME | UPC (ES) | ≈1.162 EUR | No publicado | El máster de matemáticas aplicadas en inglés más barato de España |
| 7 | M2 MVA | Paris-Saclay / ENS (FR) | ≈360 EUR (1 año) | No publicado (2026-27: 05-01/06-30) | El M2 de ML más prestigioso de Francia; exige M1 o equivalente |
| 8 | MSc Actuarial Mathematics | Copenhague, UCPH (DK) | 0 EUR | No publicado (patrón 03-01) | Nicho actuarial gratuito; **ojo:** exige créditos de seguros/contabilidad/derecho poco habituales en un grado español |
| 9 | Master in Artificial Intelligence (MAI) | UPC-UB-URV (ES) | ≈1.743 EUR | No publicado | IA de nivel investigación a precio público |
| 10 | Stochastics and Data Science | Torino (IT) | hasta ≈5.600 EUR según ISEE | 2027-01-29 | Probabilidad avanzada y datos a coste bajo |
| 11 | M.Sc. Robotics, Cognition, Intelligence | TU München (DE) | ≈388 EUR | 2027-05-31 | Robótica de referencia; exige también alemán |
| 12 | Master in Bioinformatics for Health Sciences | UPF (ES) | ≈2.604 EUR (120 ECTS) | No publicado | Barcelona biomédica a precio público |
| 13 | Master's degree in Data Science | Padova (IT) | hasta ≈5.900 EUR | 2027-06-01 (3 convocatorias) | Departamento de Matemáticas; exenciones para programas en inglés |
| 14 | Master in Quantum Science and Technology | UB, interuniversitario (ES) | ≈1.162 EUR | No publicado | Computación cuántica a precio público |
| 15 | Modelización e Investigación Matemática, Estadística y Computación | UPV/EHU + Zaragoza (ES) | ≈2.130 EUR | No publicado (2026-27: 03-02/03-27) | Red interuniversitaria en castellano |

**Cambios respecto al 27-11:** el ranking se mantiene, con dos matices: UCPH baja en atractivo real por sus prerrequisitos y **dos programas nuevos merecerían entrar** si se valora la beca o el prestigio: **InterMaths** (Erasmus Mundus, beca de 1.400 EUR/mes; cierre 2027-02-17) y **Bonn M.Sc. Mathematics** (QS 2026 Mathematics #39, solo cuota semestral ≈363 EUR). Leiden/Utrecht (≈5.500 EUR, cierres 15-05 y 01-06) y NTNU/UiO (0 EUR, cierre 2027-03-01) son alternativas sólidas de coste bajo.

**Menciones especiales:**
- **Red gallega (USC, UDC, UVigo).** Técnicas Estadísticas, Matemática Industrial (M2i) e Inteligencia Artificial. Si se confirma el precio de unos **836 EUR** que dan los agregadores, serían las opciones públicas más baratas de España.
- **Otras:** KTH Systems, Control and Robotics; Chalmers Complex Adaptive Systems; UPF Sound and Music Computing; UV Bioestadística (≈3.181 EUR); Charles University (4.000 EUR, con becas de matrícula generosas).

**Peor relación calidad/precio** para la UE:
- Imperial Mathematics and Finance: 45.600 GBP.
- LSE Applied Social Data Science: 39.900 GBP.
- Imperial Statistics: 39.900 GBP Overseas.
- Bocconi AI: 18.550 EUR al año.
- Comillas Big Data: unos 15.302 EUR.

Solo compensan con un objetivo concreto (*quant* en Londres, red empresarial) o con beca.

---

## b) Top 10 másteres híbridos "joya oculta" para matemáticos

**Criterio.** Programas donde un graduado en Matemáticas tiene **ventaja comparativa clara**, porque la cohorte viene mayoritariamente de otras disciplinas, y donde la demanda de plazas es razonable.

**Aviso:** la "poca competencia" es una valoración cualitativa. Las fuentes no publican tasas de admisión.

| # | Máster | Universidad | Por qué destaca un matemático |
|---|---|---|---|
| 1 | MSc Science, Technology and Policy | ETH Zürich | Exige base STEM, Matemáticas incluida. Combina modelización con regulación de IA, energía y clima, una mezcla muy escasa |
| 2 | Master in Sound and Music Computing | UPF | Fourier, procesado de señal y ML de audio, junto al grupo MTG, referencia mundial. Unos 1.302 EUR al año |
| 3 | Acoustics and Audio Technology | Aalto | El mismo nicho en el laboratorio de acústica nórdico de referencia. Gratis para la UE |
| 4 | Data Science for Social Sciences (D3S) | Toulouse School of Economics | Datos sociales en una escuela de economía matemática de primer nivel mundial. **Corrección 28-11:** es *international track*: ≈11.718 EUR los dos años (5.500 EUR/año de matrícula, con posible exención) |
| 5 | Master in Computational Social Science | UC3M | Cohorte de ciencias sociales. La inferencia causal y las redes son terreno del matemático |
| 6 | Quantitative and Computational Biology | Trento | Un matemático entre biólogos destaca de inmediato. Matrícula según renta |
| 7 | Complex Adaptive Systems | Chalmers | Sistemas dinámicos, redes y procesos estocásticos. Gratis para la UE |
| 8 | Matemática Industrial (M2i) | USC + UDC + UVigo + UC3M + UPM | Conexión directa con la industria a precio público gallego. Poco conocido fuera de Galicia |
| 9 | MSc Data Science and Society | Tilburg | LegalTech, gobernanza y *algorithmic fairness*. Muy pocos matemáticos en la cohorte |
| 10 | MSc in Social Data Science | CEU (Viena) | Ciencia de redes con cohortes pequeñas. Es privada, unos 12.000 EUR al año según agregadores (ceu.edu bloquea la verificación automática) |

**Otras joyas no híbridas:**
- UV Bioestadística: la industria farmacéutica y de CRO tiene demanda crónica de bioestadísticos.
- UB Quantum: la mayoría de alumnos viene de Física.
- RWTH Simulation Sciences: sin matrícula.

---

## c) Análisis predictivo del impacto de la IA a 5-10 años por rama

Escala usada en la base de datos:
- **Bajo:** la IA aumenta la productividad y la demanda del perfil.
- **Medio:** se automatiza una parte significativa de las tareas junior y el perfil tiene que subir de nivel.
- **Alto:** una sustitución sustancial del puesto de entrada. No se asigna a ninguna rama completa, pero desde el 28-11 sí a **3 programas** de analítica de negocio generalista cuya salida típica es el *data analyst*/BI junior: IE Master in Business Analytics and Data Science, Comillas Big Data: Tecnología y Analítica Avanzada y Navarra Big Data Science (justificación en `Justificacion_IA`).

### C.1 Core Cuantitativo (Matemáticas, Estadística, IO) — **Bajo**

- **Se automatiza:**
  - Cálculo simbólico y numérico rutinario.
  - Código estadístico estándar: regresiones, tests, dashboards.
  - Informes descriptivos.
  - Parte de la búsqueda bibliográfica y de la verificación formal de lemas sencillos con asistentes de demostración.
- **Se vuelve crítico y mejor pagado:**
  - Quien **formula** el modelo correcto: optimización, diseño de experimentos, inferencia causal.
  - Quien valida modelos de IA: incertidumbre, robustez, sesgos.
  - Investigadores en teoría del aprendizaje.
  - Investigación operativa en logística y energía.
  - La estadística regulada (farma, banca), que necesita una persona responsable que firme.
- **Predicción.** La demanda crecerá de forma moderada. La prima salarial se concentra en quien combina teoría con programación seria (Python o Julia, solvers) y conocimiento de ML.
- **Programas ideales:** ETH Applied Mathematics, MAMME, KTH, Grenoble MSIAM, Imperial Statistics, Técnicas Estadísticas (USC).

### C.2 IA, Datos y Computación — **Medio** (Bajo en computación cuántica)

- **Se automatiza.** Es la rama donde **más cambia el puesto de entrada**:
  - El *data analyst* junior clásico: SQL, limpieza, visualización.
  - El desarrollo de modelos estándar con AutoML.
  - El código repetitivo.
  - El *prompting* básico.
- **Se vuelve crítico y mejor pagado:**
  - Investigación en ML: optimización, teoría y modelos generativos.
  - Evaluación y alineamiento de modelos.
  - ML aplicado a dominios regulados.
  - Ingeniería de sistemas de IA a escala.
  - Seguridad y criptografía post-cuántica.
  - Computación cuántica, con escasez estructural de talento.
- **Predicción.** Habrá **polarización**: menos puestos junior genéricos y mucha más demanda y salario para perfiles con fundamento matemático.
- **Estrategia.** Elegir programas teóricos (UCL ML, UvA AI, UPC MAI, MVA, Padova, Varsovia) antes que *business analytics* genéricos.

### C.3 Finanzas y Riesgos (Quant, Actuarial) — **Medio**

- **Se automatiza:**
  - Reporting regulatorio, conciliaciones y backoffice.
  - Pricing de productos vanilla.
  - Análisis fundamental básico.
  - Tarificación y reservas actuariales con métodos clásicos.
- **Se vuelve crítico y mejor pagado:**
  - Quants de *trading* sistemático y *market making*.
  - Validación de modelos (*model risk*), que ahora incluye validar modelos de IA bajo el AI Act y las guías del BCE y la EBA.
  - Riesgo climático.
  - Actuarios con Solvencia II e IFRS 17 que integren ML.
- **Predicción.** Seguirán siendo los salarios de salida más altos, sobre todo en Londres y Zúrich. La regulación protege el rol actuarial.
- **Estrategia:**
  - Con objetivo *front office*: Imperial, Oxford MCF, LSE o UZH/ETH QF.
  - Con mejor coste: TUM MFAS, UCPH, UvA, Charles University o QFB (UCM y otras).

### C.4 Bio, Salud y Ciencias — **Bajo**

- **Se automatiza:**
  - *Pipelines* bioinformáticos estándar (alineamiento, anotación).
  - Análisis estadístico rutinario de ensayos pequeños.
  - Redacción de informes.
- **Se vuelve crítico y mejor pagado:**
  - Bioestadísticos de ensayos clínicos (diseño adaptativo, bayesiano).
  - Biología computacional con modelos fundacionales: proteínas, genómica unicelular.
  - Epidemiología matemática.
  - Modelización climática.
- **Predicción.** Es la rama con **mejor equilibrio entre estabilidad y crecimiento**. La regulación sanitaria (EMA, FDA) garantiza la necesidad de profesionales cualificados.
- **Cubren todo el rango de precios:** UV Bioestadística, UPF, UDC Bioinformática, ETH CBB, Cambridge MPhil CompBio, KU Leuven y Trento QCB.

### C.5 Ingeniería y Sistemas — **Bajo**

- **Se automatiza:**
  - Diseño CAD rutinario.
  - Parte de la programación de PLC y del ajuste de controladores sencillos.
  - Simulaciones parametrizadas repetitivas, mediante modelos sustitutos (*surrogate models*).
- **Se vuelve crítico y mejor pagado:**
  - Control y robótica para la "IA física": humanoides, vehículos autónomos, drones.
  - Optimización logística.
  - *Physics-informed ML* y CFD.
  - Sistemas complejos y redes energéticas.
- **Predicción.** Una de las áreas de **mayor crecimiento de demanda** en Europa hasta 2035, impulsada por la reindustrialización y la transición energética.
- **Estrategia.** La vía **control, optimización y simulación** es la natural para un matemático: TUM RCI, KTH SCR, Imperial Control, EPFL CSE, RWTH SiSc, UPC MUAR, M2i, Strasbourg CSMI y Chalmers CAS.

### C.6 Híbridos No Típicos — **Medio**

- **Se automatiza:**
  - Análisis descriptivo de encuestas.
  - Codificación cualitativa de textos.
  - Producción de audio estándar.
  - Consultoría de datos básica.
- **Se vuelve crítico y mejor pagado:**
  - Auditoría algorítmica y *fairness*, obligatoria con el AI Act.
  - Evaluación causal de políticas públicas.
  - Asesoría técnica a reguladores.
  - Audio y música generativa.
  - *Sports analytics* de élite.
- **Predicción.** El mercado es más estrecho pero tiene muy poca oferta de perfiles matemáticos. La **ventaja competitiva individual es máxima**.
- **Estrategia.** Complementar con un portfolio técnico (GitHub, publicaciones, competiciones) para compensar la menor visibilidad de estos títulos.

---

## d) Programas nuevos (28-11-2026)

| Bloque | Programa | Coste total UE | Cierre 2027-28 | Comentario |
|---|---|---|---|---|
| Erasmus Mundus | InterMaths (L'Aquila + socios, incl. UAB) | 0 con beca; 18.000 EUR sin beca | 2027-02-17 | 18 becas EMJM de 1.400 EUR/mes. El más afín a un matemático |
| Erasmus Mundus | MATHS-DISC (Verona, Wuppertal, IST, Grenoble) | No publicado | No publicado (agregador: 2027-03-02) | ~15 becas EMJM; modelización y optimización con datos |
| Erasmus Mundus | GrEnFIn (Bolonia, LMU, Dauphine) | No publicado | 2027-01-07 | Finanzas y mercados de energía; hasta 18 becas |
| Erasmus Mundus | DEAI (ULB, UPC…) | 9.000 EUR sin beca | 2027-01-11 (becas) | Orientado a informáticos; solo con base fuerte en programación |
| Conjunto | MathMods (L'Aquila, Hamburgo, Granada, Niza…) | ≈3.000 EUR | 2027-02-17 | Ya no tiene becas EMJM |
| Conjunto | QEM (Paris 1, Venecia, UAB…) | ≈12.000 EUR | No publicado | Sin becas EMJM en la última cohorte |
| Alemania | Bonn M.Sc. Mathematics | ≈1.452 EUR (cuotas) | 2027-01-15 (confirmar si admite títulos extranjeros) / patrón 05-15 | Hausdorff Center, QS #39 |
| Alemania | Heidelberg M.Sc. Mathematics / Scientific Computing | ≈680 EUR | No publicado (patrón 06-15 / 09-15) | Mathematics pide test de alemán a internacionales |
| Alemania | BMS Phase I (TU/FU/HU Berlín) | No publicado | **Probable 2026-12-01 (ronda con beca; no confirmado)** | Vía rápida máster + doctorado |
| Alemania | Göttingen M.Sc. Mathematics; TUM Mathematics in Science and Engineering | ≈1.937 / ≈388 EUR | Patrón 07-01 / 05-31 | |
| Países Bajos | Leiden Mathematics y Statistics and Data Science; Utrecht Mathematical Sciences | ≈5.542 EUR | 2027-05-15 / 2027-06-01 (patrón anual) | Tasas 2027-28 oficiales (2.771 EUR/año) |
| Noruega | NTNU Mathematical Sciences; UiO Mathematics y Stochastic Modelling, Statistics and Risk Analysis | 0 EUR | 2027-03-01 | NTNU solo admite UE/EEE |
| Francia | M2 Probabilités et Finance "El Karoui" (Sorbonne/X); M2 Statistique (Sorbonne) | ≈360 EUR | No publicado (2026-27: 03-26/06-11) | Exigen M1: el grado español de 4 años no equivale automáticamente |
| Francia | Dauphine M2 MASEF; M2 203 Marchés financiers | ≈360 EUR | 2027-06-21 / 2027-02-23 | MASEF acepta 240 ECTS; 203 pide prácticas y TOEFL |
| Francia | IP Paris M2 Data Science | ≈4.975 EUR | 2027-03-31 | *International track* |
| Bio/Salud | UZH MSc Biostatistics | ≈2.822 EUR | No publicado (patrón 02-15) | |
| Bio/Salud | Hasselt Statistics and Data Science (Biostatistics) | ≈5.399 EUR | 2027-07-01 | Referencia europea en bioestadística |
| Bio/Salud | Karolinska Biostatistics and Data Science; Uppsala Bioinformatics | 0 EUR | 2027-01-15 | Uppsala pide 30 créditos de informática |
| Bio/Salud | VU/UvA Bioinformatics and Systems Biology | ≈5.542 EUR | 2027-05-31 (agregador) | |
| Bio/Salud | Paris-Saclay M2 Mathématiques pour les sciences du vivant | ≈254 EUR | No publicado | En francés |

Descartados: CoDaS (Erasmus Mundus; el Grado en Matemáticas no es titulación elegible) y Copenhague MSc Bioinformatics (exige créditos previos de biología y ML).

---

## e) Calendario de plazos 2027-28 (orden cronológico)

Cierre aplicable a un solicitante UE (`Plazo_Cierre_ISO`). ★ = está en `data/shortlist.csv`. "Auditoría 2026-11-27" = fecha 2027 tomada de la auditoría anterior, no reverificada hoy. Las fechas que la universidad publica como patrón anual sin año se han proyectado a 2027 y se indican así en `Plazo_Admision_ISO`.

| Cierre | Máster | Universidad | Coste total UE | Verificación | |
|---|---|---|---|---|---|
| 2026-11-30 | MSc Mathematics / MSc Applied Mathematics | ETH Zürich | 7.030 € | Oficial (2026-11-28) | ★ |
| 2026-11-30 | MSc Statistics | ETH Zürich | 7.030 € | Oficial (2026-11-28) |  |
| 2026-11-30 | MSc Computational Biology and Bioinformatics | ETH Zürich | 9.373 € | Oficial (2026-11-28) |  |
| 2026-11-30 | MSc Science, Technology and Policy | ETH Zürich | 9.373 € | Oficial (2026-11-28) |  |
| 2026-12-15 | Master in Computational Science and Engineering | EPFL (Lausana) | 9.587 € | Oficial (2026-11-28) | ★ |
| 2026-12-15 | Master in Financial Engineering | EPFL (Lausana) | 9.587 € | Oficial (2026-11-28) |  |
| 2027-01-05 | Master's Programme in Computer, Communication and Information Sciences | Aalto University | 0 € | Oficial (2026-11-28) | ★ |
| 2027-01-06 | MSc Statistics | Imperial College London | 52.416 € | Auditoría 2026-11-27 |  |
| 2027-01-06 | MSc Mathematics and Finance | Imperial College London | 58.383 € | Auditoría 2026-11-27 |  |
| 2027-01-06 | MSc Control and Optimisation (Control, Robotics and Optimisation desde | Imperial College London | 55.282 € | Auditoría 2026-11-27 |  |
| 2027-01-07 | MSc in Social Data Science | University of Oxford (Oxford Internet Institute) | No publicado | Auditoría 2026-11-27 |  |
| 2027-01-07 | GrEnFIn - Greening Energy Market and Finance (Erasmus Mundus Joint Mas | Consorcio EMJM (coordinadora: Alma Mater Studiorum | No publicado | Oficial (2026-11-28) |  |
| 2027-01-11 | DEAI - Erasmus Mundus Joint Master in Data Engineering and Artificial  | Consorcio EMJM (coordinadora: Université Libre de  | 9.000 € | Oficial (2026-11-28) |  |
| 2027-01-15 | Master of Science UZH ETH in Quantitative Finance | Universität Zürich (UZH) + ETH Zürich | 2.822 € | Oficial (2026-11-28) | ★ |
| 2027-01-15 | Master of Science Mathematics | Rheinische Friedrich-Wilhelms-Universität Bonn | 1.452 € | Oficial (2026-11-28) | ★ |
| 2027-01-15 | Master's Programme in Applied and Computational Mathematics | KTH Royal Institute of Technology | 0 € | Oficial (2026-11-28) | ★ |
| 2027-01-15 | Master's Programme in Systems, Control and Robotics | KTH Royal Institute of Technology | 0 € | Oficial (2026-11-28) |  |
| 2027-01-15 | Complex Adaptive Systems, MSc | Chalmers University of Technology | 0 € | Oficial (2026-11-28) | ★ |
| 2027-01-15 | Master's Programme in Biostatistics and Data Science | Karolinska Institutet (conjunto con KTH y Stockhol | 0 € | Oficial (2026-11-28) |  |
| 2027-01-15 | Master's Programme in Bioinformatics – Computer Science Background | Uppsala universitet | 0 € | Oficial (2026-11-28) |  |
| 2027-01-27 | MSc in Mathematical Modelling and Scientific Computing (MMSC) | University of Oxford | No publicado | Auditoría 2026-11-27 |  |
| 2027-01-29 | Laurea Magistrale in Stochastics and Data Science | Università degli Studi di Torino | 5.600 € | Oficial (2026-11-28) | ★ |
| 2027-02-01 | Master in Econometrics and Empirical Economics (EEE) | Toulouse School of Economics (TSE) | No confirmado | Oficial (2026-12-21) | ★ |
| 2027-02-01 | Statistique et Économétrie (exige francés C1) | Toulouse School of Economics (TSE) | No confirmado | Oficial (2026-12-21) |  |
| 2027-02-02 | Master of Advanced Study (MASt) in Mathematics – Part III | University of Cambridge | No publicado | Auditoría 2026-11-27 |  |
| 2027-02-02 | MPhil in Computational Biology | University of Cambridge | No publicado | Auditoría 2026-11-27 |  |
| 2027-02-17 | InterMaths - Erasmus Mundus Joint Master in Interdisciplinary Mathemat | Consorcio EMJM (coordinadora: Università degli Stu | 18.000 € | Oficial (2026-11-28) | ★ |
| 2027-02-17 | MathMods - European Joint MSc in Mathematical Modelling in Engineering | Consorcio (coordinadora: Università degli Studi de | 3.000 € | Oficial (2026-11-28) |  |
| 2027-02-23 | Master Finance – M2 Financial Markets (203 Marchés financiers) | Université Paris Dauphine-PSL | 360 € | Oficial (2026-11-28) |  |
| 2027-03-01 | Master in Mathematical Sciences (MSMNFMA) | Norges teknisk-naturvitenskapelige universitet (NT | 0 € | Oficial (2026-11-28) | ★ |
| 2027-03-01 | Stochastic Modelling, Statistics and Risk Analysis (master) – opciones | Universitetet i Oslo (UiO) | 0 € | Oficial (2026-11-28) |  |
| 2027-03-01 | Mathematics (master) – opciones Mathematics / Mathematics for applicat | Universitetet i Oslo (UiO) | 0 € | Oficial (2026-11-28) |  |
| 2027-03-31 | Master Mathématiques appliquées et statistiques – M2 Data Science | Institut Polytechnique de Paris (École Polytechniq | 4.975 € | Oficial (2026-11-28) |  |
| 2027-04-30 | Master in Financial and Insurance Mathematics (English) | Univerzita Karlova (Charles University) – Faculty  | No publicado | Auditoría 2026-11-27 |  |
| 2027-05-15 | Mathematics (MSc) | Universiteit Leiden (Leiden University) | 5.542 € | Oficial (2026-11-28) |  |
| 2027-05-15 | Statistics and Data Science (MSc) | Universiteit Leiden (Leiden University) | 5.542 € | Oficial (2026-11-28) |  |
| 2027-05-31 | Master in Computational Social Science | Universidad Carlos III de Madrid (UC3M) | 6.600 € | Oficial (2026-11-28) |  |
| 2027-05-31 | MSc Operational Research | University of Edinburgh | No publicado | Auditoría 2026-11-27 |  |
| 2027-05-31 | M.Sc. Mathematics in Data Science | Technische Universität München (TUM) | 388 € | Oficial (2026-11-28) |  |
| 2027-05-31 | M.Sc. Mathematical Finance and Actuarial Science | Technische Universität München (TUM) | 388 € | Oficial (2026-11-28) | ★ |
| 2027-05-31 | M.Sc. Robotics, Cognition, Intelligence | Technische Universität München (TUM) | 388 € | Oficial (2026-11-28) |  |
| 2027-05-31 | MSc Bioinformatics and Systems Biology (joint degree) | Vrije Universiteit Amsterdam / Universiteit van Am | 5.542 € | Oficial (2026-11-28) |  |
| 2027-05-31 | Applied Mathematics MSc | Eötvös Loránd University (ELTE, Budapest) | No publicado | Auditoría 2026-11-27 |  |
| 2027-06-01 | MSc Data Science and Society | Tilburg University | 2.694 € | Oficial (2026-11-28) |  |
| 2027-06-01 | Mathematical Sciences (MSc) | Universiteit Utrecht (Utrecht University) | 5.542 € | Oficial (2026-11-28) |  |
| 2027-06-01 | Master's degree in Data Science | Università degli Studi di Padova | 5.900 € | Oficial (2026-11-28) |  |
| 2027-06-07 | M2 Intelligence Artificielle, Systèmes, Données (IASD) – parcours Mathématiques | Université Paris Dauphine-PSL | 360 € (deducido) | Oficial (2026-12-21) | ★ |
| 2027-06-21 | Master Mathématiques et applications – M2 Mathématiques de l'Assurance | Université Paris Dauphine-PSL | 360 € | Oficial (2026-11-28) |  |
| 2027-06-30 | MSc in Quantum Science and Technology | Trinity College Dublin (TCD) | 11.110 € | Auditoría 2026-11-27 |  |
| 2027-07-01 | MSc Stochastics and Financial Mathematics | Universiteit van Amsterdam (UvA) | 2.694 € | Auditoría 2026-11-27 |  |
| 2027-07-01 | Master of Statistics and Data Science (especialización Biostatistics) | Universiteit Hasselt (UHasselt) – transnationale U | 5.399 € | Oficial (2026-11-28) |  |
| 2027-07-06 | Master of Science in Industrial and Applied Mathematics (MSIAM) | Université Grenoble Alpes (UGA) / Grenoble INP-Ens | 720 € | Oficial (2026-11-28) | ★ |
| 2027-07-15 | M.Sc. Simulation Sciences | RWTH Aachen | 0 € | Oficial (2026-11-28) |  |
| 2027-10-31 | Master programme Data Science | Technische Universität Wien (TU Wien) | 0 € | Auditoría 2026-11-27 |  |

**Sin plazo 2027-28 publicado todavía (70 programas)**, entre ellos casi todos los españoles (suelen abrir entre febrero y abril), DTU, UCPH, MVA, TSE D3S, Trento y los M2 de Sorbonne. Revisar a partir de enero de 2027.

---

## Recomendaciones de acción (ciclo 2027-28)

1. **Esta semana:**
   - **ETH Zürich cierra el 2026-11-30 (lunes, 11:59 CET)** y exige el certificado de inglés C1 subido antes del cierre. Si no se tiene, no da tiempo: queda para 2028.
   - **BMS Phase I:** la ronda con beca cerraba el 1 de diciembre en 2025; confirmar hoy si en 2026 se repite.
2. **Diciembre-enero:** EPFL (2026-12-15), Aalto (2027-01-05), Imperial ronda 2 (2027-01-06), GrEnFIn (2027-01-07), DEAI becas (2027-01-11), KTH, Chalmers, Karolinska y Uppsala por universityadmissions.se (2027-01-15, una sola solicitud con hasta 4 programas), UZH-ETH QF fase 1 (2027-01-15), Bonn (2027-01-15), Torino (2027-01-29).
3. **Febrero-marzo:** Cambridge (2027-02-02), InterMaths y MathMods (2027-02-17), Dauphine 203 (2027-02-23), NTNU y Oslo (2027-03-01), DTU (si repite el 03-01), IP Paris (2027-03-31) y primeros plazos españoles (UPV/EHU, UCM, UAM).
4. **Mayo-julio:** Leiden (05-15), TUM (05-31), UC3M CSS (05-31), Utrecht, Tilburg y Padova (06-01), Hasselt (07-01), MSIAM (comités hasta 07-06; mejor enero-febrero).
5. **Idiomas.** Conviene tener **C1 o IELTS 7.0+** cuanto antes: ETH pide C1; TU Delft IELTS 7.0; KTH/Chalmers English 6 (IELTS 6.5); MSIAM B2.
6. **Cartera recomendada** (ver `data/shortlist.csv`):
   - 2-3 españolas públicas y baratas: UPC MAMME, UPV/EHU, M2i.
   - 3-4 ambiciosas gratuitas o casi: KTH, TUM MFAS, MSIAM, DTU, Bonn.
   - 1-2 con beca: InterMaths.
   - 1-2 híbridas joya: Aalto Acoustics, Chalmers CAS.
   - Reino Unido solo si el objetivo es *quant* en Londres o hay financiación.
7. **Antes de solicitar**, verifica las celdas "No publicado", sobre todo los plazos sin año y los precios no UE.

## f) Países completados

### España (completado 2026-12-19 · 99/99 universidades · 325 programas)
- **Mejor calidad/precio (públicas, precios oficiales de máster ~0,8-2,7 k€ el programa):** Matemáticas (US, UGR, 821 €), Estadística Aplicada (UGR, 821 €), Advanced Mathematics and Mathematical Engineering (UPC, 1.162 €), Matemática Avanzada (UB+UAB, 1.162 €), Modelización Matemática y Análisis Avanzado de Datos Multivariantes (USAL, 1.572 €), Ciencias Actuariales y Financieras (UMA, 1.642 €), Matemática Aplicada y Computacional (UC3M, 2.701 €). Las tasas son las del curso 2026-27 salvo que se diga otra cosa en la fila.
- **Privadas de interés añadidas esta semana:** Comillas (IA Aplicada, 15.914 €, cierre 2027-07-12), Esade-URL (Business Analytics, 39.000 €, admisión continua), La Salle-URL (MSc in AI, en inglés), Mondragon (Finanzas Cuantitativas). Varias privadas online (UNIR, VIU, UEV) no publican precio ni cierre.
- **Plazos 2027-28 más próximos:** Erasmus Mundus Tecnología Geoespacial (UJI, 2027-01-07), BSE (Economics and Finance, Data Science, Specialized Economic Analysis, 2027-01-15), UPF (Investigación en Economía, Finanzas y Gestión, 2027-01-15), UC3M Matemática Aplicada y Computacional (2027-01-31). La mayoría de públicas no ha publicado aún su calendario 2027-28.

### Suecia (completado 2026-12-19 · 50/50 instituciones · 72 programas)
- **Gratis para ciudadanos UE** (sin matrícula ni tasa de solicitud); todos los programas de la ronda nacional de otoño 2027 en universityadmissions.se **cierran el 2027-01-15** (ronda abierta desde 2026-10-16) e inician el 2027-08-30.
- **Mejores opciones:** Mathematics / Mathematical Statistics (Lund, Uppsala, Estocolmo, Chalmers, KTH), Statistics and Machine Learning (Linköping) y, entre las nuevas de esta semana, **Engineering Mathematics** y **Financial Engineering** de Mälardalen (Västerås; plaza garantizada si se cumplen requisitos) y **Statistics – Statistical Modelling and Data Science** de Örebro (vía de acceso explícita con 60 créditos de matemáticas + 30 de estadística; solo 5 plazas internacionales).
- **Aviso:** al ser una única ronda nacional con cierre el 15 de enero, la solicitud sueca debe prepararse ya (expediente, título o certificado de estudios en curso, certificado de inglés English 6).

### Portugal (completado 2026-12-21 · 89/89 instituciones · 55 programas en el bloque)
- **Mejor calidad/precio en inglés:** Mathematics (FCUL, 1.960 €), Biostatistics (FCUL, 2.120 €), Data Science (FCUL, 3.000 €), Computational Biology and Bioinformatics (NOVA FCT, 3.000 €), Actuarial Mathematics (NOVA FCT, 4.000 €) y Actuarial Science (ISEG, 5.500 €). Son totales del programa para la tarifa nacional/UE del curso indicado en cada fila.
- **Más caras, con marca de escuela de negocios:** Nova SBE (11.900-13.250 €) y NOVA IMS (6.000-6.200 €).
- **Plazos 2027-28 más próximos:** Católica-Lisbon (2027-01-04), Nova SBE (2027-01-06), Financial Mathematics Iscte/FCUL (2027-01-13), ISEG (2027-01-27, 1.ª fase), NOVA IMS (2027-02-02). FCUL aún no ha publicado su calendario.
- **Aviso de idioma:** muchos másteres públicos se imparten en portugués o pasan al inglés solo si hay extranjeros. Están marcados como «dudoso»: conviene pedir confirmación por escrito a la coordinación antes de pagar la solicitud. Aveiro, Minho (salvo Engenharia e Ciência de Dados, que es en portugués) y UBI no publican el idioma.

### Italia (completado 2026-12-28 · 102/102 universidades · 131 programas)
- **Precio:** en las públicas la matrícula depende de la renta (ISEE). Totales de 2 años publicados: Bolzano (unos 2.400 €) y, como máximo sin declarar renta, Turín (5.600 €), Pisa (5.800 €, más tasas regionales), Padua (5.900 €) y Génova (6.000 €). En 217 programas de toda la base, también en muchos italianos, falta el precio.
- **Mejores opciones en inglés que admiten expresamente Matemáticas:** Mathematical Engineering y Data Science and Engineering (Politecnico di Torino), Mathematical Engineering (Politecnico di Milano), Stochastics and Data Science (Turín), Artificial Intelligence (Bolonia), Mathematics, Mathematical Engineering y Mathematical Modelling (L'Aquila), Applied Mathematics (Siena), Mathematical Engineering (Nápoles Federico II) y Data Science (Milano-Bicocca).
- **Plazos 2027-28 más próximos para un título español:** Politecnico di Torino, 1.ª convocatoria (2027-01-28 a las 14:00; la 2.ª cierra el 2027-03-31 y solo se puede participar en una), Turín (2027-01-29, todos sus másteres), Pisa, Artificial Intelligence and Data Engineering (2027-02-01), Trento, Data Science, 1.ª convocatoria (2027-03-04) y Politecnico di Milano (2027-03-18).
- **Aviso:** muchos másteres de IA, ciberseguridad y robótica piden entre 22 y 48 ECTS de informática, o créditos de ingeniería que un Grado en Matemáticas no suele tener. Están marcados como «dudoso», con el motivo en Observaciones.

### Países Bajos (completado 2026-12-29 · 88/88 centros · 57 programas, 22 de ellos «dudosos»)
- **Precio:** casi todos cuestan la tasa legal, 2.771 EUR al año en 2027-28 para un ciudadano UE en su primer máster: 5.542 EUR los de dos años y 2.771 EUR los de uno.
- **Mejores opciones para un Grado en Matemáticas:** Mathematical Sciences (Utrecht), Mathematics (Leiden, UvA, VU, Groningen, Radboud), Applied Mathematics (Delft, Twente, Groningen), Industrial and Applied Mathematics (Eindhoven), Stochastics and Financial Mathematics (UvA) y Statistics and Data Science (Leiden). Con doctorado en mente: Research Master in Economics y Business Data Science (Tinbergen, con becas propias y GRE obligatorio) y Cognitive Neuroscience (Radboud, que admite expresamente Matemáticas).
- **De un año (2.771 EUR):** Actuarial Science and Risk Analytics (UvA) y Econometrics and Operations Research (Maastricht).
- **Plazos 2027-28 más próximos para un ciudadano UE:** Tinbergen, 2.ª ronda (2027-02-01; la última cierra el 2027-05-01), Logic (UvA, 2027-03-15), Quantum Information Science & Technology (Delft y Leiden, 2027-04-01) y Methodology, Statistics and Data Science (Utrecht, 2027-04-01). La mayoría cierra entre el 1 de mayo y el 1 de junio.
- **Aviso:** Eindhoven pide a los títulos españoles 240 ECTS y una media mínima de 7,0/10 ya alcanzada al solicitar. Los másteres de econometría de Tilburg, Groningen, UvA y Erasmus piden un grado en econometría o equivalente.
- **Límite de la revisión:** los másteres de otras disciplinas y casi todas las politécnicas se cerraron con el registro oficial, sin leer sus fichas.

### Luxemburgo (completado 2027-01-01 · 3/3 centros · 8 programas, 2 de ellos «dudosos»)
- **Precio:** todos cuestan 400 EUR por semestre, sin diferencia entre UE y no UE en las fichas: 1.600 EUR los de dos años y 800 EUR el de uno.
- **Mejores opciones para un Grado en Matemáticas:** Mathematics (matemáticas generales, financieras, o modelización y ciencias computacionales), Data Science, Actuarial Sciences (15 plazas) y High Performance Computing. Sus fichas citan Matemáticas como titulación de acceso; los cuatro son en inglés, con nivel B2.
- **De un año (800 EUR):** Quantitative Economics and Finance. Pide 240 ECTS, que un grado español cumple, además de GRE e inglés C1.
- **Plazos 2027-28 para un ciudadano UE:** la solicitud abre el 2027-02-01. Cierres: Finance and Economics (2027-05-24), Quantitative Economics and Finance (2027-07-15) y el resto (2027-07-26).
- **Límite de la revisión:** los másteres de ciberseguridad no se han leído.

### Liechtenstein (completado 2027-01-01 · 2/2 centros · 1 programa «dudoso»)
- **MSc in Innovative Finance (Universität Liechtenstein):** unos 4.066 EUR en total (CHF 950 por semestre) y cierre el 30 de junio, según el patrón anual. La web pide un grado «pertinente» sin aclarar si vale Matemáticas.
