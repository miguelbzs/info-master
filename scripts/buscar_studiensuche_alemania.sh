#!/usr/bin/env bash
# Consulta la base nacional de titulaciones de Alemania (Studiensuche, Bundesagentur für Arbeit;
# API documentada en https://studiensuche.api.bund.dev). 20 resultados por página; no indica el idioma
# y no es exhaustiva (falta, p. ej., el máster de matemáticas de Mittweida). Cada página cuenta como una consulta web.
# Uso: buscar_studiensuche_alemania.sh "Data Science" 1 "108" > salida.json
#   3.er argumento, tipo de centro: 108 universidades; "101;106;107;111;113;114" el resto.
curl -sfG -m 60 -H 'X-API-Key: infosysbub-studisu' https://rest.arbeitsagentur.de/infosysbub/studisu/pc/v1/studienangebote \
  --data-urlencode "sw=$1" -d st=1 -d abg=10 -d "pg=${2:-1}" --data-urlencode "hsa=${3:-108}"
