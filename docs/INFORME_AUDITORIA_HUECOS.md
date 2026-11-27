# Informe de auditoría: huecos de datos en `data/`

**Fecha:** 27 de noviembre de 2026
**Alcance:** los 92 programas de `data/*.csv` (España 30 · Reino Unido e Irlanda 14 · DACH 12 · Nórdicos y Benelux 12 · Resto de Europa 24).
**Campos auditados:** modalidad, requisito de idioma, nota mínima / ECTS / criterios de acceso, plazo de admisión, precio UE y precio no UE (y, de paso, becas e idioma de docencia).

---

## 1. Cómo se hizo

1. **Detección de huecos.** Se leyeron todos los CSV y se marcaron las celdas vacías o con "No publicado". Antes de la auditoría había, por ejemplo, 29 de 30 filas españolas sin nota ni ECTS y 26 sin plazo.
2. **Primera pasada: España.** La lectura directa de las webs estaba bloqueada por la red de la sesión. Se hicieron unas 40 búsquedas web dirigidas a las subpáginas oficiales: Acceso y admisión, Requisitos, Plazos, Precios, Normativa y PDFs de convocatoria o de precios públicos. Cada dato lleva su URL de origen en `Observaciones`.
3. **Segunda pasada: Europa, con rastreo profundo.** Al abrirse la red, un script leyó la página oficial de cada máster. Siguió hasta 8 enlaces internos de admisión, requisitos, fechas, tasas, idioma y becas, y extrajo los fragmentos de texto relevantes. Las webs que cargan el contenido con JavaScript o bloquean peticiones simples se repitieron con un navegador Chromium real.
4. **Regla anti-alucinación.** Solo se escribió un dato si aparecía de forma explícita en la página leída. Si tras el rastreo seguía sin estar, la celda dice exactamente `Requiere consultar secretaría / No especificado`. Cuando una fuente es un agregador (Mastersportal, yaq.es, Emagister…), se indica.
5. **Contradicciones.** Prevalece el documento oficial más específico: el PDF de normativa o convocatoria y la ficha oficial del programa, por encima de agregadores o páginas genéricas. Se anotan ambos valores.

**Limitación importante:** el bloque de **España** no se pudo rastrear directamente. Se completó con búsquedas web que leen las páginas oficiales en el servidor del buscador. Con la red ya abierta, conviene repetir el rastreo profundo sobre las webs españolas.

---

## 2. Resultado global

| Indicador | Valor |
|---|---|
| Programas revisados | 92 |
| Programas con al menos un dato nuevo verificado | 76 |
| Programas sin ningún campo clave pendiente | 6 |

**Datos nuevos verificados por campo:** Plazo: 45, Idioma: 43, Acceso/Nota: 39, Precio UE: 35, Precio no UE: 28, Modalidad: 18, Becas: 15, URL: 4, Idioma de docencia: 3.

**Celdas que quedan como `Requiere consultar secretaría / No especificado`** (total o parcialmente): Modalidad: 63, Acceso/Nota: 59, Idioma: 47, Precio no UE: 36, Plazo: 32, Precio UE: 22.


---

## 3. Hallazgos que cambian decisiones

- **ETH Zürich: el plazo cierra el 30 de noviembre de 2026 a las 11:59 CET**, es decir, en 3 días. Aplica a quien tenga un bachelor no suizo (entrada en otoño de 2027; ETH solo admite en otoño).
  - **Matrícula:** la tarifa simple de CHF 730 por semestre **solo** se aplica a ciudadanos UE/EFTA con permiso B, L o G con derecho a trabajar. Un estudiante español que se traslada para estudiar paga **CHF 2.190 por semestre**.
  - **GRE:** solo es obligatorio para bachelors de fuera de la UE/EFTA.
- **Reino Unido, tasas oficiales de 2027:**
  - Imperial Statistics: 23.500 £ (Home) / 44.800 £ (Overseas).
  - Imperial Mathematics and Finance: 49.900 £.
  - Imperial Control: 20.350 £ / 47.250 £.
  - LSE Financial Mathematics y LSE Applied Social Data Science: 41.900 £, igual para todos los estudiantes.
- **Trinity College Dublin (Quantum Science and Technology), 2027/28:** 11.110 € para estudiantes UE y 27.820 € para no UE. Cierra el 30 de junio de 2027.
- **Charles University (Praga), desde 2027/28:** 4.200 € al año (UE) y 7.500 € (no UE). Cierra el 30 de abril de 2027.
- **Bocconi:** 19.300 € al año en 2027-28 (eran 18.550 € en 2026-27).
- **Chalmers:** sube de SEK 80.000 a SEK 95.000 por semestre para estudiantes no UE a partir de 2027/28.
- **TUM:** la matrícula para no UE pasa de 6.000 € a 4.600 o 6.800 € por semestre desde el semestre de invierno 2027/28.
- **Galicia (USC, UDC, UVigo):** el crédito de primera matrícula cuesta 13,93 €, según el Decreto 72/2026. Coincide con el tope de ayuda de la Xunta de 835,8 € por 60 créditos. Queda pendiente verificarlo en el DOG.
  - Un máster de 60 ECTS sale por unos 836 €; uno de 90 ECTS, por unos 1.254 €.
  - La UDC abre una convocatoria anticipada del 5 de febrero al 30 de abril. Es la única vía para títulos de fuera de Europa.
- **Andalucía:** 13,68 € por crédito, con bonificación del 99 % de los créditos aprobados en primera matrícula. La solicitud es única a través del Distrito Único Andaluz.

## 4. Contradicciones detectadas y cómo se resolvieron

| Programa | Conflicto | Decisión |
|---|---|---|
| Cambridge MPhil Computational Biology | IELTS 7.5 (búsqueda) frente a 7.0 global con 6.5 en Reading (página oficial de requisitos) | Se usa la página oficial y se anota la discrepancia |
| TU Delft Applied Mathematics | Cierre no UE: 15 de enero (búsqueda) frente a 1 de abril (página oficial de fechas) | Se usa la página oficial de fechas: 1 de abril (no UE) y 1 de junio (UE) |
| UPC Master in Artificial Intelligence | Dos baremos publicados por la FIB (60/20/5/15 y 50/40/10) | Se registran ambos; hay que confirmarlo con la FIB |
| UPV/EHU Modelización | Tercer plazo de preinscripción: 1-3 de julio o 4-8 de julio, según la página | Se marca como "fechas contradictorias" |
| KTH (inglés) | TOEFL iBT 90 (folleto) frente a "TOEFL 4.5" (nueva escala, web actual) | Se dan ambos |
| UCM (precios) | La página etiquetada como 2026-27 muestra cifras de 2025-26 | Se usan 45,02 €/crédito y 84,07 €/crédito como "tarifa 2025-26" |

## 5. Webs que no se pudieron rastrear

- **Oxford** (MCF, MMSC) y **UCL**: devuelven 403 a cualquier acceso automatizado, incluido el navegador.
- **KU Leuven**: 502.
- **Coimbra, Porto (FCUP) y Ljubljana**: 404 o 403.
- **RWTH Simulation Sciences, UCD Data & Computational Science y CEU**: no se encontró la ficha concreta del programa.
- **Grenoble, Paris-Saclay y Strasbourg**: las páginas cargan, pero no publican los datos de admisión en el texto accesible.

Sus campos conservan los datos de búsquedas anteriores (marcados como agregador cuando corresponde) o `Requiere consultar secretaría / No especificado`.

---

## 6. Detalle por máster

### España (30 programas; 29 con datos nuevos)

| Máster | Universidad | Completado tras la auditoría | Sigue pendiente de confirmación oficial | Vía de verificación |
|---|---|---|---|---|
| Máster Universitario en Matemáticas Avanzadas | Universidad Complutense de Madrid (UCM) | Acceso/Nota, Plazo, Precio UE, Precio no UE | Modalidad, Idioma, Acceso/Nota | búsqueda web (lectura directa bloqueada) |
| Master's degree in Advanced Mathematics and Mathematical Engineering (MAMME | Universitat Politècnica de Catalunya (UPC) | — | Idioma, Plazo | búsqueda web (lectura directa bloqueada) |
| Master's degree in Statistics and Operations Research (MESIO UPC-UB) | UPC + Universitat de Barcelona (UB) | URL | Modalidad, Idioma, Acceso/Nota, Plazo | búsqueda web (lectura directa bloqueada) |
| Master's degree in Artificial Intelligence (MAI) | UPC (con UB y URV) | Acceso/Nota, Idioma, Plazo | — | búsqueda web (lectura directa bloqueada) |
| Máster Universitario en Ciencia de Datos | Universidad Autónoma de Madrid (UAM) | Becas, Idioma, Precio UE | Modalidad, Acceso/Nota, Precio no UE | búsqueda web (lectura directa bloqueada) |
| Màster en Ciència i Tecnologia Quàntiques / Master in Quantum Science and T | Universitat de Barcelona (UB) – interuniversitario | Acceso/Nota, Idioma | Modalidad, Acceso/Nota, Plazo | búsqueda web (lectura directa bloqueada) |
| Máster Universitario en Ciencias Actuariales y Financieras | Universidad Complutense de Madrid (UCM) | Acceso/Nota, Plazo, Precio UE, Precio no UE | Modalidad, Idioma, Acceso/Nota | búsqueda web (lectura directa bloqueada) |
| Master's Degree in Economics and Finance / Finance Program | Barcelona School of Economics (BSE) | Plazo | Modalidad, Idioma, Acceso/Nota, Precio UE, Precio no UE | búsqueda web (lectura directa bloqueada) |
| Master in Bioinformatics for Health Sciences | Universitat Pompeu Fabra (UPF) | Acceso/Nota | Modalidad, Acceso/Nota | búsqueda web (lectura directa bloqueada) |
| Máster Universitario en Bioestadística | Universitat de València (UV) | Acceso/Nota, Plazo | Modalidad, Idioma, Acceso/Nota | búsqueda web (lectura directa bloqueada) |
| Master's degree in Automatic Control and Robotics (MUAR) | Universitat Politècnica de Catalunya (UPC) | Acceso/Nota | Modalidad, Plazo | búsqueda web (lectura directa bloqueada) |
| Máster Universitario en Robótica y Automatización | Universidad Carlos III de Madrid (UC3M) | Acceso/Nota, Becas, Modalidad | Idioma, Plazo, Precio UE, Precio no UE | búsqueda web (lectura directa bloqueada) |
| Master in Computational Social Science | Universidad Carlos III de Madrid (UC3M) | Idioma | Modalidad, Idioma, Acceso/Nota, Plazo | búsqueda web (lectura directa bloqueada) |
| Master in Sound and Music Computing | Universitat Pompeu Fabra (UPF) | Acceso/Nota | Modalidad, Acceso/Nota | búsqueda web (lectura directa bloqueada) |
| Master in Business Analytics and Data Science | IE University (Madrid) | Idioma, Modalidad | Acceso/Nota, Plazo, Precio UE, Precio no UE | búsqueda web (lectura directa bloqueada) |
| Máster Universitario en Técnicas Estadísticas | Universidade de Santiago de Compostela (USC) + UDC + UVigo | Modalidad, Precio UE | Idioma, Acceso/Nota, Plazo, Precio no UE | búsqueda web (lectura directa bloqueada) |
| Máster Universitario en Matemática Industrial (M2i) | Universidade de Santiago de Compostela (USC) – coordinadora, | Idioma, Idioma de docencia, Modalidad, Precio UE | Idioma, Acceso/Nota, Plazo, Precio no UE | búsqueda web (lectura directa bloqueada) |
| Máster Universitario en Matemáticas | Universidade de Santiago de Compostela (USC) | Precio UE | Idioma, Acceso/Nota, Plazo, Precio no UE | búsqueda web (lectura directa bloqueada) |
| Máster Universitario en Inteligencia Artificial (Intelixencia Artificial) | Universidade da Coruña (UDC) – coordinadora, con USC y UVigo | Acceso/Nota, Modalidad, Plazo, Precio UE | Acceso/Nota, Precio no UE | búsqueda web (lectura directa bloqueada) |
| Máster Universitario en Big Data: Tecnologías de Análisis de Datos Masivos | Universidade de Santiago de Compostela (USC) + Universidad d | Precio UE | Idioma, Acceso/Nota, Plazo, Precio no UE | búsqueda web (lectura directa bloqueada) |
| Máster Universitario en Bioinformática para Ciencias de la Salud | Universidade da Coruña (UDC) | Acceso/Nota, Plazo, Precio UE | Idioma, Acceso/Nota, Precio no UE | búsqueda web (lectura directa bloqueada) |
| Máster Universitario en Modelización e Investigación Matemática, Estadístic | UPV/EHU (coordinadora) + Universidad de Zaragoza + Universid | Acceso/Nota, Idioma, Plazo | Acceso/Nota, Precio no UE | búsqueda web (lectura directa bloqueada) |
| Máster Universitario en Estadística Avanzada y Ciencia de Datos | Universidad de Sevilla (US) | Becas, Idioma, Plazo, Precio UE | Idioma, Acceso/Nota, Precio no UE | búsqueda web (lectura directa bloqueada) |
| Máster Universitario en Estadística Aplicada | Universidad de Granada (UGR) | Acceso/Nota, Becas, Plazo, Precio UE | Idioma, Precio no UE | búsqueda web (lectura directa bloqueada) |
| Máster Universitario en Matemáticas (interuniversitario andaluz) | Universidad de Granada (coordinadora) + Málaga + Almería + C | Acceso/Nota, Becas, Plazo | Modalidad, Idioma, Precio no UE | búsqueda web (lectura directa bloqueada) |
| Máster Universitario en Investigación Matemática | Universitat de València (UV) + Universitat Politècnica de Va | Acceso/Nota, Plazo | Idioma | búsqueda web (lectura directa bloqueada) |
| Máster Universitario en Banca y Finanzas Cuantitativas (QFB) | UCM + Universitat de València + UPV/EHU + UCLM | Plazo | Modalidad, Idioma, Acceso/Nota, Precio no UE | búsqueda web (lectura directa bloqueada) |
| Máster Universitario en Ciencia de Datos e Inteligencia Artificial | CUNEF Universidad (Madrid) | Becas, Idioma, Idioma de docencia, URL | Idioma, Acceso/Nota, Plazo, Precio UE, Precio no UE | búsqueda web (lectura directa bloqueada) |
| Máster Universitario en Big Data Science | Universidad de Navarra (Tecnun / DATAI) | Acceso/Nota | Modalidad, Idioma, Plazo, Precio UE, Precio no UE | búsqueda web (lectura directa bloqueada) |
| Máster Universitario en Big Data: Tecnología y Analítica Avanzada (MBD) | Universidad Pontificia Comillas (ICAI) | Idioma, Idioma de docencia | Idioma, Acceso/Nota, Plazo, Precio UE, Precio no UE | búsqueda web (lectura directa bloqueada) |

### Reino Unido e Irlanda (14 programas; 12 con datos nuevos)

| Máster | Universidad | Completado tras la auditoría | Sigue pendiente de confirmación oficial | Vía de verificación |
|---|---|---|---|---|
| Master of Advanced Study (MASt) in Mathematics – Part III | University of Cambridge | Acceso/Nota, Becas, Idioma, Modalidad, Plazo | Precio UE, Precio no UE | rastreo OK |
| MSc in Mathematical and Computational Finance | University of Oxford | Idioma, Precio UE, Precio no UE | Modalidad, Acceso/Nota | 403 |
| MSc in Mathematical Modelling and Scientific Computing (MMSC) | University of Oxford | Plazo | Modalidad, Idioma, Acceso/Nota, Precio UE, Precio no UE | 403 |
| MSc Statistics | Imperial College London | Acceso/Nota, Becas, Idioma, Modalidad, Plazo, Precio UE, Precio no UE | — | rastreo OK |
| MSc Mathematics and Finance | Imperial College London | Acceso/Nota, Becas, Idioma, Modalidad, Plazo, Precio UE, Precio no UE | — | rastreo OK |
| Machine Learning MSc | University College London (UCL) | — | Modalidad, Precio UE, Precio no UE | 403 |
| MSc Financial Mathematics | London School of Economics (LSE) | Acceso/Nota, Becas, Idioma, Modalidad, Plazo, Precio UE, Precio no UE | — | rastreo OK |
| MSc Applied Social Data Science | London School of Economics (LSE) | Acceso/Nota, Becas, Idioma, Modalidad, Plazo, Precio UE, Precio no UE | — | rastreo OK |
| MSc Operational Research | University of Edinburgh | Becas, Idioma, Modalidad, Plazo | Acceso/Nota, Precio UE, Precio no UE | rastreo OK |
| MPhil in Computational Biology | University of Cambridge | Idioma, Modalidad, Plazo | Precio UE, Precio no UE | rastreo OK |
| MSc Control and Optimisation (Control, Robotics and Optimisation desde 2027 | Imperial College London | Acceso/Nota, Becas, Modalidad, Plazo, Precio UE, Precio no UE | Idioma | rastreo OK |
| MSc in Quantum Science and Technology | Trinity College Dublin (TCD) | Acceso/Nota, Idioma, Modalidad, Plazo, Precio UE, Precio no UE | — | rastreo OK |
| MSc Data & Computational Science | University College Dublin (UCD) | — | Modalidad, Idioma, Acceso/Nota, Plazo | ficha no localizada |
| MSc in Social Data Science | University of Oxford (Oxford Internet Institute) | Becas, Modalidad, Plazo | Idioma, Acceso/Nota, Precio UE, Precio no UE | rastreo OK |

### DACH (12 programas; 11 con datos nuevos)

| Máster | Universidad | Completado tras la auditoría | Sigue pendiente de confirmación oficial | Vía de verificación |
|---|---|---|---|---|
| MSc Mathematics / MSc Applied Mathematics | ETH Zürich | Acceso/Nota, Idioma, Plazo, Precio UE, Precio no UE | Modalidad | rastreo OK |
| MSc Statistics | ETH Zürich | Acceso/Nota, Idioma, Plazo, Precio UE, Precio no UE | Modalidad | rastreo OK |
| Master of Science UZH ETH in Quantitative Finance | Universität Zürich (UZH) + ETH Zürich | Plazo, Precio UE, Precio no UE | Modalidad, Acceso/Nota | rastreo OK |
| MSc Computational Biology and Bioinformatics | ETH Zürich | Acceso/Nota, Idioma, Plazo, Precio UE, Precio no UE | Modalidad | rastreo OK |
| MSc Science, Technology and Policy | ETH Zürich | Acceso/Nota, Idioma, Plazo, Precio UE, Precio no UE | Modalidad | rastreo OK |
| Master in Computational Science and Engineering | EPFL (Lausana) | Idioma, Plazo, Precio UE, Precio no UE | Modalidad, Acceso/Nota | rastreo OK |
| Master in Financial Engineering | EPFL (Lausana) | Idioma, Plazo, Precio UE, Precio no UE, URL | Modalidad, Acceso/Nota | rastreo OK |
| M.Sc. Mathematics in Data Science | Technische Universität München (TUM) | Acceso/Nota, Idioma, Plazo, Precio UE, Precio no UE, URL | Modalidad | rastreo OK |
| M.Sc. Mathematical Finance and Actuarial Science | Technische Universität München (TUM) | Idioma, Precio UE, Precio no UE | Modalidad, Idioma, Acceso/Nota | rastreo OK |
| M.Sc. Robotics, Cognition, Intelligence | Technische Universität München (TUM) | Acceso/Nota, Idioma, Plazo, Precio UE, Precio no UE | Modalidad | rastreo OK |
| M.Sc. Simulation Sciences | RWTH Aachen | — | Modalidad, Idioma, Acceso/Nota, Plazo | ficha no localizada |
| Master programme Data Science | Technische Universität Wien (TU Wien) | Acceso/Nota, Idioma, Plazo | Modalidad | rastreo OK |

### Nórdicos y Benelux (12 programas; 10 con datos nuevos)

| Máster | Universidad | Completado tras la auditoría | Sigue pendiente de confirmación oficial | Vía de verificación |
|---|---|---|---|---|
| MSc Applied Mathematics | TU Delft | Becas, Idioma, Plazo, Precio UE, Precio no UE | Modalidad, Acceso/Nota | rastreo OK |
| Master's Programme in Applied and Computational Mathematics | KTH Royal Institute of Technology | Idioma, Precio no UE | Modalidad, Acceso/Nota | rastreo OK |
| Master of Statistics and Data Science | KU Leuven | — | Modalidad, Idioma, Acceso/Nota, Plazo | 502 |
| MSc Artificial Intelligence | Universiteit van Amsterdam (UvA) | Modalidad | Idioma, Acceso/Nota | rastreo OK |
| MSc Mathematical Modelling and Computation | DTU – Technical University of Denmark | Plazo | Modalidad, Idioma, Acceso/Nota | rastreo OK |
| MSc in Actuarial Mathematics | Københavns Universitet (UCPH) | Plazo | Modalidad, Idioma, Acceso/Nota | rastreo OK |
| MSc Stochastics and Financial Mathematics | Universiteit van Amsterdam (UvA) | Modalidad | Idioma, Acceso/Nota, Precio no UE | rastreo OK |
| Master of Bioinformatics | KU Leuven | — | Modalidad, Idioma, Acceso/Nota, Plazo, Precio UE | 502 |
| Master's Programme in Systems, Control and Robotics | KTH Royal Institute of Technology | Idioma, Precio no UE | Modalidad, Acceso/Nota | rastreo OK |
| Complex Adaptive Systems, MSc | Chalmers University of Technology | Precio no UE | Modalidad, Idioma, Acceso/Nota | rastreo OK |
| MSc Data Science and Society | Tilburg University | Idioma | Modalidad, Acceso/Nota, Plazo | rastreo OK |
| Master's Programme in Computer, Communication and Information Sciences – Ac | Aalto University | Acceso/Nota, Modalidad, Plazo, Precio no UE | Idioma | rastreo OK |

### Resto de Europa (24 programas; 14 con datos nuevos)

| Máster | Universidad | Completado tras la auditoría | Sigue pendiente de confirmación oficial | Vía de verificación |
|---|---|---|---|---|
| M2 Mathématiques, Vision, Apprentissage (MVA) | Université Paris-Saclay + ENS Paris-Saclay (con Université P | — | Modalidad, Acceso/Nota, Plazo | sin datos específicos |
| Master of Science in Industrial and Applied Mathematics (MSIAM) | Université Grenoble Alpes (UGA) / Grenoble INP-Ensimag | — | Modalidad, Idioma, Acceso/Nota | sin datos de admisión |
| Master Applied Mathematics & Statistics / Econometrics & Statistics (TSE Ma | Toulouse School of Economics (TSE) / Université Toulouse Cap | Acceso/Nota, Idioma, Precio UE, Precio no UE | Modalidad, Plazo | rastreo OK |
| Master Data Science for Social Sciences (D3S) | Toulouse School of Economics (TSE) / Université Toulouse Cap | — | Modalidad, Idioma, Acceso/Nota, Plazo, Precio UE, Precio no UE | rastreo OK |
| MSc Data Science and Artificial Intelligence | Université Côte d'Azur (Niza / Sophia Antipolis) | Acceso/Nota, Idioma, Precio UE, Precio no UE | Modalidad, Plazo | rastreo OK |
| Master Mathématiques et applications – parcours CSMI (Calcul Scientifique e | Université de Strasbourg | — | Modalidad, Idioma, Acceso/Nota, Plazo | sin datos de admisión |
| Laurea Magistrale in Mathematics (2nd cycle, English track) | Alma Mater Studiorum – Università di Bologna | Acceso/Nota, Idioma, Plazo | Modalidad, Precio no UE | rastreo OK |
| Laurea Magistrale in Quantitative Finance | Alma Mater Studiorum – Università di Bologna | Acceso/Nota, Idioma | Modalidad, Plazo, Precio no UE | rastreo OK |
| Master's degree in Data Science | Università degli Studi di Padova | Acceso/Nota, Idioma | Modalidad | rastreo OK |
| Laurea Magistrale / MSc in Mathematical Engineering | Politecnico di Milano | — | Modalidad, Acceso/Nota, Plazo | rastreo OK |
| MSc in Artificial Intelligence | Università Commerciale Luigi Bocconi (Milán) | Acceso/Nota, Precio UE, Precio no UE | Modalidad, Idioma, Plazo | rastreo OK |
| MSc in Quantitative and Computational Biology (QCB) | Università di Trento | Plazo | Modalidad, Idioma, Acceso/Nota | rastreo OK |
| Laurea Magistrale in Stochastics and Data Science | Università degli Studi di Torino | Idioma, Precio UE | Modalidad, Acceso/Nota, Plazo | rastreo OK |
| Mestrado em Matemática Aplicada e Computação (MMAC) | Instituto Superior Técnico (IST) – Universidade de Lisboa | Idioma, Precio UE | Modalidad, Acceso/Nota, Plazo, Precio no UE | rastreo OK |
| Mestrado em Inteligência Artificial e Ciência de Dados | Universidade de Coimbra | — | Modalidad, Idioma, Acceso/Nota, Precio UE, Precio no UE | 404 |
| Master Degree Program in Data Science and Advanced Analytics | NOVA Information Management School (NOVA IMS) – Universidade | Plazo | Modalidad, Idioma, Acceso/Nota, Precio UE, Precio no UE | rastreo OK |
| Master in Mathematical Finance | ISEG – Lisbon School of Economics & Management (ULisboa) | Idioma, Plazo | Modalidad, Acceso/Nota, Precio UE, Precio no UE | rastreo OK |
| Mestrado em Engenharia Matemática | Universidade do Porto – Faculdade de Ciências (FCUP) | — | Modalidad, Idioma, Acceso/Nota, Plazo, Precio UE, Precio no UE | 403 |
| Master in Financial and Insurance Mathematics (English) | Univerzita Karlova (Charles University) – Faculty of Mathema | Plazo, Precio UE, Precio no UE | Modalidad, Idioma, Acceso/Nota | rastreo OK |
| Machine Learning, second cycle (MSc) | Uniwersytet Warszawski (MIMUW) | Acceso/Nota, Idioma, Plazo | Modalidad, Precio UE, Precio no UE | rastreo OK |
| Applied Mathematics MSc | Eötvös Loránd University (ELTE, Budapest) | Acceso/Nota, Idioma, Plazo | Modalidad | rastreo OK |
| MSc in Social Data Science (1 o 2 años) | Central European University (CEU, Viena) | — | Modalidad, Idioma, Acceso/Nota, Plazo, Precio UE, Precio no UE | sin ficha del programa |
| Applied Statistics (interdisciplinary master) | Univerza v Ljubljani (University of Ljubljana) | — | Modalidad, Idioma, Acceso/Nota, Precio UE, Precio no UE | 404 |
| Computer Science – Data Science (Master, English) | AGH University of Krakow | — | Modalidad, Idioma, Acceso/Nota, Plazo, Precio UE | sin datos del programa |
