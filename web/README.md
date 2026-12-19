# Web de exploración de másteres

Página estática (`index.html`, `styles.css`, `app.js`, `europa.js`) para explorar la base de másteres con más comodidad que el artefacto: filtros con recuentos, tarjetas o tabla, ficha de detalle, calendario de plazos, comparador de hasta 4 programas, mapa de cobertura y novedades.

Dirección: **https://miguelbzs.github.io/info-master/** (GitHub Pages; se republica sola con cada cambio en `web/`).

## Cómo obtiene los datos
- **No lleva datos dentro:** los lee en el navegador desde `main` (el repositorio es público): `data/BASE_DATOS_MASTERS_EUROPA.csv`, `data/shortlist.csv` y `data/progreso/estado.json`, fijando el commit exacto para no ver copias en caché.
- **En tiempo real:** comprueba cada 2 minutos (y al volver a la pestaña) si hay un commit nuevo. Cuando la investigación semanal sube un lote, recarga los datos, avisa de cuántos programas nuevos hay y los marca como «Nuevo».
- **Sin token ni credenciales:** la web no pide ni guarda ningún token (borra los que guardaron versiones anteriores).
- Favoritos, programas vistos, filtros y tema se guardan en el navegador (localStorage).

## Otras formas de abrirla
- **En local:** descarga la carpeta `web/` y abre `index.html`.
- **Sin conexión:** si GitHub no responde, la página permite abrir un CSV descargado (sin actualización automática).
