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

**Formato de todos los CSV:** UTF-8, delimitador `;`, con estas 17 columnas exactas y en este orden:

`Universidad;Caracter(Publica/Privada);Pais;Nombre_Master;Link_Oficial;Rama_Disciplina;Modalidad(Presencial/Online/Hibrido);Idioma;Requisitos_Idioma;Nota_Min_Y_ECTS;Plazo_Admision_ISO;Precio_UE_EUR;Precio_NonUE_EUR;Salario_Junior_Estimado;Impacto_IA(Bajo/Medio/Alto);Becas_Disponibles;Observaciones`

- `Plazo_Admision_ISO`: fechas ISO 8601 (`AAAA-MM-DD`, intervalos `inicio/fin`). Si solo hay un patrón anual sin año, usa `XXXX-MM-DD`.
- `Impacto_IA(Bajo/Medio/Alto)`: solo el nivel; la justificación va en `Observaciones`.
- `Salario_Junior_Estimado`: marcar siempre como estimación orientativa.

**Archivos por bloque geográfico:**
- `data/espana.csv`
- `data/uk_irlanda.csv`
- `data/dach.csv` (Alemania, Suiza, Austria)
- `data/nordicos_benelux.csv`
- `data/resto_europa.csv` (Francia, Italia, Portugal, Europa Central y Oriental, etc.)

**Consolidación:** tras actualizar cualquier bloque, regenera `data/BASE_DATOS_MASTERS_EUROPA.csv` uniendo todos los bloques y eliminando duplicados (clave: `Universidad` + `Nombre_Master`).

**Informe:** el análisis estratégico (rankings calidad/precio, joyas ocultas, impacto de la IA por rama) va en `docs/INFORME_ESTRATEGICO.md`. Actualízalo si los cambios en los datos alteran sus conclusiones.
