# Web de exploración de másteres

Página estática (`index.html`, `styles.css`, `app.js`, `europa.js`) para explorar la base de másteres con más comodidad que el artefacto: filtros con recuentos, tarjetas o tabla, ficha de detalle, calendario de plazos, comparador de hasta 4 programas, mapa de cobertura y novedades.

## Cómo obtiene los datos
- **No lleva datos dentro.** Al abrirla pide un *fine-grained token* de GitHub con acceso **solo de lectura** (`Contents: Read-only`) únicamente al repositorio `info-master`. El token se guarda solo en ese navegador.
- Con él lee directamente de `main`: `data/BASE_DATOS_MASTERS_EUROPA.csv`, `data/shortlist.csv` y `data/progreso/estado.json`.
- **En tiempo real:** cada minuto (y al volver a la pestaña) consulta si hay un commit nuevo en `main`, con una petición condicional que no gasta cuota si no hay cambios. Cuando la investigación semanal sube un lote, la página recarga los datos, avisa de cuántos programas nuevos hay y los marca como «Nuevo».
- Favoritos, programas vistos, filtros y tema se guardan en el navegador (localStorage).

## Dónde abrirla
1. **GitHub Pages** (workflow `.github/workflows/web.yml`): en *Settings → Pages → Build and deployment → Source* elige **GitHub Actions**. Cada cambio en `web/` se publica solo. En un repositorio privado, Pages exige un plan de pago (Pro, Team o Enterprise), y la página publicada es pública salvo en Enterprise Cloud; aun así no expone nada, porque sin token no muestra ningún dato.
2. **En local:** descarga la carpeta `web/` y abre `index.html` en el navegador. Funciona igual (lee la API de GitHub).
3. **Sin token:** en la pantalla de conexión se puede abrir un CSV descargado del repositorio (sin actualización automática).
