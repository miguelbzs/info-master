#!/usr/bin/env node
/* Genera web/ciudades.js con las coordenadas de las ciudades de impartición de la base, para
   calcular distancias en la web. Fuente: GeoNames (paquete npm all-the-cities@3.1.0, ciudades
   con más de 1.000 habitantes). La columna Ciudad es texto libre: se toma la PRIMERA ciudad
   reconocible del texto (en multisede, la primera sede citada). Los programas online quedan
   marcados como tales y los no reconocidos caen en la capital del país en la web.
   Uso: npm i all-the-cities@3.1.0 && node scripts/geocodificar_ciudades.js */
const fs = require('fs'), path = require('path');
const cities = require('all-the-cities');
const RAIZ = path.join(__dirname, '..');

const PAIS = { 'España': 'ES', 'Portugal': 'PT', 'Francia': 'FR', 'Italia': 'IT', 'Alemania': 'DE', 'Países Bajos': 'NL', 'Bélgica': 'BE', 'Luxemburgo': 'LU', 'Suiza': 'CH', 'Austria': 'AT', 'Liechtenstein': 'LI', 'Irlanda': 'IE', 'Reino Unido': 'GB', 'Dinamarca': 'DK', 'Suecia': 'SE', 'Noruega': 'NO', 'Finlandia': 'FI', 'Islandia': 'IS', 'Polonia': 'PL', 'Chequia': 'CZ', 'Eslovaquia': 'SK', 'Hungría': 'HU', 'Eslovenia': 'SI', 'Croacia': 'HR', 'Rumanía': 'RO', 'Bulgaria': 'BG', 'Grecia': 'GR', 'Chipre': 'CY', 'Malta': 'MT', 'Estonia': 'EE', 'Letonia': 'LV', 'Lituania': 'LT', 'Ucrania': 'UA', 'EE. UU.': 'US' };
// Exónimos en castellano → nombre en GeoNames
const ALIAS = { londres: 'london', edimburgo: 'edinburgh', dublin: 'dublin', zurich: 'zurich', lausana: 'lausanne', ginebra: 'geneva', basilea: 'basel', munich: 'munich', aquisgran: 'aachen', viena: 'vienna', berlin: 'berlin', colonia: 'cologne', francfort: 'frankfurt am main', hamburgo: 'hamburg', hannover: 'hannover', lovaina: 'leuven', 'lovaina la nueva': 'louvain-la-neuve', bruselas: 'brussels', amberes: 'antwerpen', gante: 'gent', amsterdam: 'amsterdam', 'la haya': 'the hague', copenhague: 'copenhagen', estocolmo: 'stockholm', gotemburgo: 'goteborg', niza: 'nice', estrasburgo: 'strasbourg', burdeos: 'bordeaux', lyon: 'lyon', marsella: 'marseille', tolosa: 'toulouse', bolonia: 'bologna', padua: 'padova', milan: 'milan', turin: 'turin', venecia: 'venice', roma: 'rome', florencia: 'florence', napoles: 'naples', genova: 'genoa', lisboa: 'lisbon', oporto: 'porto', praga: 'prague', varsovia: 'warsaw', cracovia: 'krakow', liubliana: 'ljubljana', paris: 'paris', atenas: 'athens', kiev: 'kyiv', helsinki: 'helsinki', oslo: 'oslo', breslavia: 'wroclaw', bucarest: 'bucharest', sofia: 'sofia', tesalonica: 'thessaloniki', 'la valeta': 'valletta', nicosia: 'nicosia', riga: 'riga', vilna: 'vilnius', tallin: 'tallinn', reikiavik: 'reykjavik', palma: 'palma', 'donostia-san sebastian': 'donostia san sebastian', donostia: 'donostia san sebastian', 'vitoria-gasteiz': 'gasteiz vitoria', vitoria: 'gasteiz vitoria', 'castellon de la plana': 'castello de la plana', castellon: 'castello de la plana', 'a coruna': 'a coruna', bellaterra: 'cerdanyola del valles' };
const STOP = new Set(['online', 'campus', 'sede', 'escuela', 'facultad', 'universidad', 'docencia', 'virtual', 'centro', 'centros', 'asociados', 'año', 'ano', 'curso', 'socio', 'socios', 'tecnica', 'superior', 'red', 'madrid quintana']);
const norm = s => s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9' -]/g, ' ').replace(/\s+/g, ' ').trim();

const EUROPA = Object.values(PAIS).filter(c => c !== 'US' && c !== 'UA');
const idx = new Map(), capital = {};
for (const c of cities) {
  const k = norm(c.name);
  const arr = idx.get(k) || []; arr.push(c); idx.set(k, arr);
  if (c.featureCode === 'PPLC' && (!capital[c.country] || c.population > capital[c.country].population)) capital[c.country] = c;
}
const pick = (k, ccs) => {
  const arr = (idx.get(k) || []).filter(c => !ccs.length || ccs.includes(c.country));
  return arr.sort((a, b) => b.population - a.population)[0];
};

function geocode(ciudad, pais) {
  if (!ciudad || /^no publicado/i.test(ciudad)) return null;
  if (/^online\b/i.test(ciudad.trim()) && !/presencial/i.test(ciudad)) return { online: 1 };
  const ccs = [...new Set([...pais.matchAll(/[A-ZÁÉÍÓÚ][\wáéíóúñ. ]+/g)].map(m => PAIS[m[0].trim()]).filter(Boolean))];
  const words = norm(ciudad).split(' ');
  for (let i = 0; i < words.length; i++) {
    for (let n = Math.min(5, words.length - i); n >= 1; n--) {
      const ph = words.slice(i, i + n).join(' ');
      if (STOP.has(ph) || ph.length < 3) continue;
      const key = ALIAS[ph] || ph;
      let c = pick(key, ccs);
      if (!(c && (c.population >= 15000 || n > 1 || norm(ciudad) === ph))) { c = pick(key, EUROPA); if (c && c.population < 100000) c = null; }
      if (c) return { lat: +c.loc.coordinates[1].toFixed(4), lon: +c.loc.coordinates[0].toFixed(4), n: c.name };
    }
  }
  return null;
}

// CSV mínimo (; y comillas)
function parseCSV(t) {
  const rows = []; let row = [], f = '', q = false;
  for (let i = 0; i < t.length; i++) { const c = t[i];
    if (q) { if (c === '"') { if (t[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true; else if (c === ';') { row.push(f); f = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && t[i + 1] === '\n') i++; row.push(f); rows.push(row); row = []; f = ''; } else f += c; }
  if (f || row.length) { row.push(f); rows.push(row); }
  const h = rows.shift(); return rows.filter(r => r.length > 1).map(r => Object.fromEntries(h.map((k, i) => [k, r[i] || ''])));
}
const rows = parseCSV(fs.readFileSync(path.join(RAIZ, 'data', 'BASE_DATOS_MASTERS_EUROPA.csv'), 'utf8').replace(/^\uFEFF/, ''));
const out = {}; let ok = 0, onl = 0, miss = [];
for (const r of rows) {
  const k = r.Ciudad + '|' + r.Pais; if (k in out) continue;
  const g = geocode(r.Ciudad, r.Pais); out[k] = g;
  if (!g) miss.push(k); else if (g.online) onl++; else ok++;
}
const caps = {};
for (const [p, cc] of Object.entries(PAIS)) if (capital[cc]) caps[p] = { lat: +capital[cc].loc.coordinates[1].toFixed(4), lon: +capital[cc].loc.coordinates[0].toFixed(4), n: capital[cc].name };
const origenes = cities.filter(c => c.country === 'ES' && c.population >= 60000).sort((a, b) => a.name.localeCompare(b.name, 'es'))
  .map(c => [c.name, +c.loc.coordinates[1].toFixed(4), +c.loc.coordinates[0].toFixed(4)]);
const js = `/* Generado por scripts/geocodificar_ciudades.js a partir de GeoNames (all-the-cities). No editar a mano. */\nwindow.GEO_CIUDADES=${JSON.stringify(out)};\nwindow.GEO_CAPITALES=${JSON.stringify(caps)};\nwindow.GEO_ORIGENES=${JSON.stringify(origenes)};\n`;
fs.writeFileSync(path.join(RAIZ, 'web', 'ciudades.js'), js);
console.log(`ciudades: ${ok} geocodificadas, ${onl} online, ${miss.length} sin reconocer (usarán la capital)`);
if (miss.length) console.log('  ' + miss.join('\n  '));
