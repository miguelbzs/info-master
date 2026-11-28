---
name: investigador-masters
description: Metodología rigurosa para investigar programas de máster en Europa y España accesibles desde un Grado en Matemáticas, verificando requisitos, precios, plazos y proyección laboral frente a la IA.
---

# Protocolo de Investigación de Másteres (Perfil: Grado en Matemáticas)

Cuando se te pida investigar programas de máster, sigue estrictamente estas reglas:

## 1. Taxonomía de Ramas (Obligatorio cubrir todas)
No te limites a másteres puros. Busca en 6 categorías:
1. **Core Cuantitativo:** Matemáticas Puras/Aplicadas, Estadística Avanzada, Investigación Operativa, Optimización.
2. **IA, Datos y Computación:** Machine Learning, Deep Learning, Computer Vision, NLP, Ciencia de Datos, Computación Cuántica, Ciberseguridad / Criptografía.
3. **Finanzas y Riesgos:** Finanzas Cuantitativas (Quant), Ciencias Actuariales, Economía Matemática, Gestión de Riesgos.
4. **Bio, Salud y Ciencias:** Bioestadística, Bioinformática, Biología Computacional, Neurociencia Computacional, Epidemiología Matemática, Modelización Climática / Física Matemática.
5. **Ingeniería y Sistemas:** Robótica y Control, Sistemas Complejos, Ingeniería Industrial / Logística Avanzada, Aeronáutica / Dinámica de Fluidos Computacional.
6. **Híbridos No Típicos:** Computational Social Science, Digital Humanities, Política Pública Cuantitativa, Sports Analytics, LegalTech / Algorithmic Fairness, Música/Acústica Computacional.

## 2. Campos Obligatorios por Programa
Para cada máster encontrado, extrae y verifica mediante búsqueda web oficial:
- Universidad y País (indicando si es Pública o Privada).
- Nombre oficial del Máster y enlace directo a la web oficial.
- Categoría / Disciplina híbrida.
- Idioma de impartición y requisito de certificado (ej. IELTS 6.5, TOEFL 90, C1, o exención).
- Requisitos académicos: Nota media mínima recomendada/exigida, créditos ECTS previos requeridos y si exige GRE/GMAT.
- Ventana de admisión: Fechas de apertura y cierre de plazos.
- Precio total del programa (distinguiendo UE vs extracomunitarios en EUR).
- Salario estimado de salida (rango bruto anual junior 0-2 años).
- Impacto de la IA a 5-10 años (Nivel: Bajo / Medio / Alto + Justificación).

## 3. Reglas Anti-Alucinación
- NUNCA inventes tasas, fechas ni notas. Si no aparece, escribe "No publicado / Verificar en web".
- Prioriza dominios universitarios oficiales.
- Si un dato no aparece en ninguna fuente, escribe "No publicado". Si procede de un agregador (no oficial), indícalo como "(agregador)" o "(terceros)".

## 4. Guardado de Resultados
Guarda los datos en la carpeta `data/` y los informes en `docs/`. No uses ninguna otra carpeta de resultados.

**Formato de todos los CSV (esquema v2, oficial desde 2026-11-28):** UTF-8, delimitador `;`, con estas 36 columnas exactas y en este orden (definidas también en `scripts/esquema_v2.py`):

`Universidad;Caracter;Pais;Ciudad;Nombre_Master;Link_Oficial;Rama;Subrama;Modalidad;Idioma;Idioma_Verificado;Requisitos_Idioma;Nota_Min;Requisitos_Acceso;Prerrequisitos_Especificos;GRE_GMAT;Cartas_Recomendacion;Duracion_ECTS;Plazo_Admision_ISO;Plazo_Cierre_ISO;Fecha_Inicio;Precio_UE_EUR_num;Precio_NonUE_EUR_num;Precio_Notas;Coste_Vida_Mensual_EUR_aprox;Salario_Junior_Min_EUR;Salario_Junior_Max_EUR;Impacto_IA;Justificacion_IA;Becas_Disponibles;Acceso_Doctorado;Ranking_QS_Materia;Fuente_Tipo;Fecha_Verificacion;Observaciones;Notas_Migracion`

Reglas por columna:
- `Caracter`: solo `Publica` o `Privada` (fundación, consorcio, etc. va a `Observaciones`).
- `Ciudad`: ciudad de impartición (para Erasmus Mundus, las sedes de movilidad).
- `Rama`: un dígito 1-6 de la taxonomía de la sección 1. `Subrama` (vocabulario cerrado):
  - 1: Matemáticas puras · Matemáticas aplicadas · Estadística · Investigación operativa
  - 2: Ciencia de datos · Machine learning/IA · Computación científica · Computación cuántica · Criptografía/Ciberseguridad
  - 3: Finanzas cuantitativas · Actuarial · Economía matemática
  - 4: Bioestadística · Bioinformática · Biología computacional · Física matemática/Clima
  - 5: Robótica y control · Sistemas complejos · Computación científica
  - 6: Ciencias sociales computacionales · Política tecnológica · Audio/Música computacional · Datos y sociedad
- `Modalidad`: `Presencial` / `Online` / `Hibrido` / `No publicado`.
- `Idioma`: valor normalizado (`Inglés`, `Castellano`, `Francés`, `Portugués`, `Alemán`, `Italiano`, `Mixto`…; varios idiomas = `Mixto`, detalle en `Requisitos_Idioma`). `Idioma_Verificado`: `Sí`/`No` (No si viene de agregador o no está explícito en la web oficial).
- `Nota_Min`: nota mínima o recomendada publicada (o `No publicado`). `Requisitos_Acceso`: titulación y ECTS previos. `Prerrequisitos_Especificos`: créditos o asignaturas concretas. `GRE_GMAT`: `No exigido` / `Recomendado` / `Exigido` / `No publicado`. `Cartas_Recomendacion`: número o `No exigidas`.
- `Duracion_ECTS`: entero (60, 90, 120…).
- `Plazo_Admision_ISO`: texto con fechas ISO 8601 (`AAAA-MM-DD`, intervalos `inicio/fin`), indicando el ciclo (2027-28, 2026-27…) y si aplica a UE o no UE. `XXXX-MM-DD` si solo hay patrón anual. `Plazo_Cierre_ISO`: UNA fecha `AAAA-MM-DD` con el cierre aplicable a un solicitante UE del ciclo vigente (2027-28); vacío si no está publicado.
- `Fecha_Inicio`: `AAAA-MM` o `AAAA-MM-DD` del inicio de curso.
- `Precio_UE_EUR_num` / `Precio_NonUE_EUR_num`: número entero en EUR del **programa completo** (sin puntos ni símbolos) o vacío si no está publicado. Todo el detalle (tarifa por crédito/año, curso de la tarifa, cuotas, conversión de divisa, cifras de agregador) va en `Precio_Notas`.
- `Coste_Vida_Mensual_EUR_aprox`: estimación orientativa de coste de vida mensual de la ciudad (no verificada).
- `Salario_Junior_Min_EUR` / `Salario_Junior_Max_EUR`: rango bruto anual junior (0-2 años) en EUR. **Estimación orientativa**, no dato verificado.
- `Impacto_IA`: solo `Bajo` / `Medio` / `Alto`. La justificación va en `Justificacion_IA`.
- `Acceso_Doctorado`: `Sí (...)` / `No` / `No publicado`.
- `Ranking_QS_Materia`: indicar edición y materia, p. ej. `QS 2026 Mathematics: #10`; añadir `(agregador)` si no se leyó en topuniversities.com.
- `Fuente_Tipo`: `Oficial` / `Agregador` / `Mixta`. `Fecha_Verificacion`: `AAAA-MM-DD` de la última comprobación.
- `Observaciones`: notas libres y fuentes (URLs). `Notas_Migracion`: valores originales del esquema antiguo que no encajaban en las columnas normalizadas (no borrar).

**Archivos por bloque:**
- `data/espana.csv`
- `data/uk_irlanda.csv`
- `data/dach.csv` (Alemania, Suiza, Austria)
- `data/nordicos_benelux.csv` (Suecia, Dinamarca, Finlandia, Noruega, Países Bajos, Bélgica)
- `data/resto_europa.csv` (Francia, Italia, Portugal, Europa Central y Oriental, etc.)
- `data/erasmus_mundus.csv` (Erasmus Mundus Joint Masters y másteres conjuntos multipaís)
- `data/shortlist.csv` (programas recomendados para solicitar y seguimiento de la solicitud; columnas `Universidad;Nombre_Master;Prioridad(1-3);Plazo_Cierre_2027-28;Estado(Investigando/Documentacion/Enviada/Admitido/Rechazado);Documentos_Pendientes;Notas`)
- `data/verificacion_AAAA-MM-DD/*.json`: datos brutos de cada ronda de verificación con sus fuentes.

**Scripts (`scripts/`):** `consolidar.py` (regenera la consolidada), `validar_csv.py` (parseo, nº de columnas, duplicados, consolidada = unión de bloques; ejecútalo tras cualquier cambio), `esquema_v2.py` / `comun.py` (esquema y utilidades), `migrar_esquema_v2.py` (migración histórica desde 17 columnas), `completitud.py` (cifras de completitud por campo).

**Consolidación:** tras actualizar cualquier bloque, ejecuta `python3 scripts/consolidar.py` para regenerar `data/BASE_DATOS_MASTERS_EUROPA.csv` uniendo todos los bloques y eliminando duplicados (clave: `Universidad` + `Nombre_Master`), y después `python3 scripts/validar_csv.py`. No cambies `Universidad` ni `Nombre_Master` de un registro existente salvo error grave: son la clave de los favoritos del artefacto web.

**Informe:** el análisis estratégico (rankings calidad/precio, joyas ocultas, impacto de la IA por rama, calendario de plazos) va en `docs/INFORME_ESTRATEGICO.md`. Actualízalo si los cambios en los datos alteran sus conclusiones. Cada ronda de cambios se documenta en `docs/CAMBIOS_AAAA-MM-DD.md`.
