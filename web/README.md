# Web de exploración de másteres

Página estática (`index.html`, `styles.css`, `app.js`, `europa.js`, `ciudades.js`) para explorar la base de másteres con más comodidad que el artefacto: filtros con recuentos, tarjetas o tabla, ficha de detalle, **gráfico de dispersión** (ejes a elegir: coste total, precio, salario estimado, coste de vida, años de salario para pagarlo, distancia desde tu ciudad, ECTS, días al cierre, impacto de la IA; zona favorable y top 10), calendario de plazos, comparador de hasta 4 programas, mapa de cobertura y novedades.

`ciudades.js` (coordenadas de las sedes, de GeoNames) lo regenera `scripts/geocodificar_ciudades.js` en cada publicación, que se lanza también cuando cambia la base consolidada.

Dirección: **https://miguelbzs.github.io/info-master/** (GitHub Pages; se republica sola con cada cambio en `web/`).

## Cómo obtiene los datos
- **No lleva datos dentro:** los lee en el navegador desde `main` (el repositorio es público): `data/BASE_DATOS_MASTERS_EUROPA.csv`, `data/shortlist.csv` y `data/progreso/estado.json`, fijando el commit exacto para no ver copias en caché.
- **En tiempo real:** comprueba cada 2 minutos (y al volver a la pestaña) si hay un commit nuevo. Cuando la investigación semanal sube un lote, recarga los datos, avisa de cuántos programas nuevos hay y los marca como «Nuevo».
- **Sin token ni credenciales:** la web no pide ni guarda ningún token (borra los que guardaron versiones anteriores).
- Favoritos, programas vistos, filtros y tema se guardan en el navegador (localStorage).

## Otras formas de abrirla
- **En local:** descarga la carpeta `web/` y abre `index.html`.
- **Sin conexión:** si GitHub no responde, la página permite abrir un CSV descargado (sin actualización automática).

## Insignia «✓ Verificado»
Se calcula en vivo en la web (no es una columna de la base). Un máster la recibe solo si **todos** sus datos comprobables están confirmados en la web oficial:
- `Fuente_Tipo` = Oficial, `Idioma_Verificado` = Sí y ningún campo menciona agregadores o terceros.
- Ninguno de estos campos está vacío o en «No publicado»: enlace, idioma, requisito de idioma, requisitos de acceso, prerrequisitos, GRE/GMAT, cartas, ECTS, plazos, cierre 2027-28, fecha de inicio, precio UE y no UE, modalidad, becas y acceso a doctorado.
- Idioma, modalidad, duración, inicio, cierre y precios no llevan marcas de provisional («no publicado», «pendiente de», «aproximado», «estimado»…).
- La última comprobación tiene menos de 120 días (si caduca, pierde la insignia hasta que se vuelva a verificar).

No cuentan las estimaciones (salario, coste de vida, impacto de la IA), la nota mínima (casi ningún programa la fija) ni el ranking QS. En la ficha de cada máster sin insignia se listan los puntos que faltan.

## Viabilidad de admisión (según «Mi perfil»)
El botón «Mi perfil» guarda en el navegador (nunca en el repositorio) tu nota media, tu media en Estadística y Probabilidad, ECTS de programación, cartas disponibles, niveles de idioma y méritos (GRE/GMAT, investigación, publicaciones, prácticas, premios, Erasmus). Con ellos la web calcula una **viabilidad 0-100** por máster, que sirve como eje del gráfico, como orden en Explorar y aparece desglosada en cada ficha.

Es una estimación orientativa: no hay datos públicos de tasas de admisión, así que la competitividad se aproxima por el tipo de centro (≈8,5 muy selectivo, ≈7,5 selectivo, ≈6,5 estándar, en escala española). Parte de 55 y suma o resta 14 puntos por punto de diferencia entre tu media y la habitual del centro; los requisitos publicados son mínimos (no llegar a la nota mínima o a dos niveles de idioma la deja por debajo de 10); restan el GRE exigido, cartas que faltan, el acceso dudoso desde Matemáticas y poca base de estadística o programación; los méritos suman más cuanto más selectivo es el centro.
