# Informe estratégico: másteres en Europa y España para un Grado en Matemáticas

**Fecha:** 27 de noviembre de 2026
**Fuente de datos:** `data/BASE_DATOS_MASTERS_EUROPA.csv`, con 92 programas y 17 columnas, delimitada por `;` y codificada en UTF-8.

| Archivo | Programas | Cobertura |
|---|---|---|
| `data/espana.csv` | 30 | USC, UDC, UVigo, UPV/EHU, Unizar, UCM, UAM, UB, UPC, UC3M, UPF, UV, UPV, US, UGR, UMA, BSE, IE, CUNEF, Navarra, Comillas |
| `data/uk_irlanda.csv` | 14 | Oxford, Cambridge, Imperial, UCL, LSE, Edimburgo, Trinity College Dublin, UCD |
| `data/dach.csv` | 12 | ETH Zürich, UZH, EPFL, TU München, RWTH Aachen, TU Wien |
| `data/nordicos_benelux.csv` | 12 | TU Delft, KU Leuven, UvA, Tilburg, KTH, Chalmers, DTU, Copenhague (UCPH), Aalto |
| `data/resto_europa.csv` | 24 | Francia (Paris-Saclay, Grenoble, Toulouse, Côte d'Azur, Strasbourg), Italia (Bologna, Padova, PoliMi, Bocconi, Trento, Torino), Portugal (IST, Coimbra, NOVA IMS, ISEG, Porto), Europa Central y Oriental (Charles University, Varsovia, ELTE, CEU, Ljubljana, AGH) |

**Programas por rama:**

| Rama | Programas |
|---|---|
| Core Cuantitativo | 26 |
| IA, Datos y Computación | 25 |
| Finanzas y Riesgos | 15 |
| Ingeniería y Sistemas | 10 |
| Híbridos No Típicos | 9 |
| Bio, Salud y Ciencias | 7 |

---

## 0. Metodología y límites

- **Cómo se obtuvieron los datos.** Con búsquedas web en las páginas oficiales de cada universidad y, cuando no había otra fuente, en agregadores (Mastersportal, TopUniversities, yaq.es…). Lo que viene de un agregador va marcado en el CSV como *terceros* o *agregador*.
- **Datos que faltan.** Cuando no se pudo confirmar un dato, la celda dice **"No publicado"**.
- **Cuántos datos están completos.** De 92 programas, 31 tienen plazo de admisión con fecha, 12 tienen modalidad confirmada y 18 mencionan becas. El resto debe verificarse en la web de cada programa antes de solicitar.
- **Formato de `Plazo_Admision_ISO`.** Las fechas siguen la norma ISO 8601 (`AAAA-MM-DD`; un intervalo se escribe `inicio/fin`). Cuando la universidad publica solo un patrón anual sin año, se escribe `XXXX-MM-DD`. La mayoría de fechas con año son del ciclo 2026-27, **ya cerrado**. Para 2027-28 suelen repetirse con pocos días de diferencia.
- **Salarios e impacto de la IA.** El salario junior es una **estimación orientativa** (bruto anual, 0-2 años). El nivel de impacto de la IA es un **juicio analítico**. Ninguno de los dos es un dato verificado.
- **Divisas.** Las conversiones a euros son aproximadas: 1 GBP ≈ 1,17 EUR; 1 CHF ≈ 1,07 EUR; 1 SEK ≈ 0,088 EUR; 1 DKK ≈ 0,134 EUR.
- **Reglas de matrícula por país:**
  - **Reino Unido:** un ciudadano UE paga la tarifa internacional (*Overseas*), salvo que tenga *settled/pre-settled status*.
  - **Suiza:** ETH y EPFL triplican la matrícula a los extranjeros que se mudan para estudiar desde otoño de 2025.
  - **Italia:** la matrícula pública depende del ISEE, la declaración de renta familiar.
  - **Francia:** en 2026-27, un estudiante UE paga 255 EUR más 105 EUR de CVEC; uno no UE, 3.950 EUR.

---

## a) Top 15: mejor relación calidad/precio para ciudadanos de la UE

**Criterio.** Se combinan tres factores:
1. Coste de matrícula para la UE, confirmado o bien acotado. Pesa el 40 %.
2. Prestigio del centro en matemáticas aplicadas. Pesa el 40 %.
3. Empleabilidad y salario del país. Pesa el 20 %.

Hay que sumar el **coste de vida**, que es alto en Suiza, Escandinavia, París y Múnich.

| # | Máster | Universidad (país) | Matrícula UE | Por qué |
|---|---|---|---|---|
| 1 | MSc Mathematics / Applied Mathematics | ETH Zürich (CH) | CHF 730 o 2.190/semestre | Top mundial por menos de 9.000 CHF de matrícula total incluso con la tarifa triple. Salarios de CHF 85-105k |
| 2 | M.Sc. Mathematical Finance and Actuarial Science | TU München (DE) | 0 EUR + cuota semestral | Gratis para la UE. Plazos anuales claros (invierno: 01/02-31/05). Salida directa a seguros y banca |
| 3 | Applied and Computational Mathematics | KTH (SE) | 0 EUR | Gratis para la UE. Plazo oficial 2026-10-16/2027-01-15 |
| 4 | MSc Mathematical Modelling and Computation | DTU (DK) | 0 EUR | Gratis. Modelización y ML en uno de los mercados mejor pagados de Europa |
| 5 | MSIAM | Grenoble (FR) | 255 EUR/año | Matemática aplicada de alto nivel a tarifa nacional francesa |
| 6 | MAMME | UPC (ES) | ≈1.162 EUR | El máster de matemáticas aplicadas en inglés más barato de España, con dos entradas al año |
| 7 | M2 Mathématiques, Vision, Apprentissage (MVA) | Paris-Saclay / ENS (FR) | 255 EUR + CVEC | El M2 de ML más prestigioso de Francia. Es de segundo año y muy selectivo |
| 8 | MSc Actuarial Mathematics | Copenhague, UCPH (DK) | 0 EUR | Nicho actuarial gratuito con salarios de unos 58-67k EUR |
| 9 | Master in Artificial Intelligence (MAI) | UPC-UB-URV (ES) | ≈1.743 EUR | IA de nivel investigación a precio público |
| 10 | Stochastics and Data Science | Torino (IT) | 156-2.800 EUR/año según renta | Probabilidad avanzada y ciencia de datos a coste casi simbólico |
| 11 | M.Sc. Robotics, Cognition, Intelligence | TU München (DE) | 0 EUR + cuota | Robótica de referencia, gratis para la UE |
| 12 | Master in Bioinformatics for Health Sciences | UPF (ES) | 1.302 EUR por 60 ECTS | Barcelona biomédica a unos 1.300 EUR al año |
| 13 | Master's degree in Data Science | Padova (IT) | Hasta 2.739 EUR/año | Departamento de Matemáticas y 100 exenciones totales para programas en inglés |
| 14 | Master in Quantum Science and Technology | UB, interuniversitario (ES) | ≈1.660 EUR (dato 2023) | Computación cuántica, sector con escasez de talento, a precio público |
| 15 | Modelización e Investigación Matemática, Estadística y Computación | UPV/EHU + Zaragoza (ES) | ≈2.130 EUR | Red interuniversitaria con docencia en Leioa y Zaragoza |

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
| 4 | Data Science for Social Sciences (D3S) | Toulouse School of Economics | Datos sociales en una escuela de economía matemática de primer nivel mundial, a tarifa nacional francesa |
| 5 | Master in Computational Social Science | UC3M | Cohorte de ciencias sociales. La inferencia causal y las redes son terreno del matemático |
| 6 | Quantitative and Computational Biology | Trento | Un matemático entre biólogos destaca de inmediato. Matrícula según renta |
| 7 | Complex Adaptive Systems | Chalmers | Sistemas dinámicos, redes y procesos estocásticos. Gratis para la UE |
| 8 | Matemática Industrial (M2i) | USC + UDC + UVigo + UC3M + UPM | Conexión directa con la industria a precio público gallego. Poco conocido fuera de Galicia |
| 9 | MSc Data Science and Society | Tilburg | LegalTech, gobernanza y *algorithmic fairness*. Muy pocos matemáticos en la cohorte |
| 10 | MSc in Social Data Science | CEU (Viena) | Ciencia de redes con cohortes pequeñas. Es privada, unos 12.000 EUR al año según agregadores |

**Otras joyas no híbridas:**
- UV Bioestadística: la industria farmacéutica y de CRO tiene demanda crónica de bioestadísticos.
- UB Quantum: la mayoría de alumnos viene de Física.
- RWTH Simulation Sciences: sin matrícula.

---

## c) Análisis predictivo del impacto de la IA a 5-10 años por rama

Escala usada en la base de datos:
- **Bajo:** la IA aumenta la productividad y la demanda del perfil.
- **Medio:** se automatiza una parte significativa de las tareas junior y el perfil tiene que subir de nivel.
- **Alto:** una sustitución sustancial del puesto. No se ha asignado a ninguna rama, porque con un máster avanzado ninguna llega a ese punto.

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

## Recomendaciones de acción (ciclo 2027-28)

1. **Plazos inmediatos:**
   - EPFL: diciembre.
   - KTH, Chalmers y DTU (no UE): 15 de enero de 2027.
   - UZH/ETH QF: fase 1 hasta el 15 de enero.
   - Cambridge MPhil CompBio: 2 de febrero de 2027.
   - Bologna y Padova: febrero a abril.
   - España: suele abrir entre febrero y abril.
2. **Idiomas.** Conviene tener **C1 o IELTS 7.0+** antes de enero. ETH pide C1, Cambridge pide IELTS 7.5 para el MPhil y UPC MUAR, B2.2.
3. **Cartera recomendada:**
   - 2-3 opciones españolas públicas y baratas: UPC, UPF, la red gallega, UPV/EHU.
   - 2-3 ambiciosas y gratuitas o casi: ETH, KTH, DTU, TUM, Grenoble.
   - 1-2 híbridas joya: ETH STP, UPF SMC, TSE D3S.
   - Reino Unido solo si el objetivo es *quant* en Londres o hay financiación.
4. **Antes de solicitar**, verifica todas las celdas marcadas como "No publicado", sobre todo tasas no UE y fechas 2027-28.
