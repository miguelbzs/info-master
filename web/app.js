/* Másteres para Matemáticas — web en vivo.
   Lee los datos del repositorio público miguelbzs/info-master (sin token ni credenciales).
   solo lectura guardado en este navegador. Comprueba cada minuto si hay commits nuevos en main
   (petición condicional con ETag, no gasta cuota si no hay cambios) y, si los hay, recarga los datos. */
(() => {
'use strict';
const OWNER = 'miguelbzs', REPO = 'info-master', BRANCH = 'main';
const FILES = { base: 'data/BASE_DATOS_MASTERS_EUROPA.csv', short: 'data/shortlist.csv', estado: 'data/progreso/estado.json' };
const POLL_MS = 120_000; // 30 consultas/h a la API, dentro del límite de 60/h sin autenticar
const PAGE = 60;

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const safeUrl = u => /^https?:\/\/[^\s"'<>]+$/.test(u || '') ? u : '';
const store = {
  get(k, d) { try { const v = localStorage.getItem('mm_' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('mm_' + k, JSON.stringify(v)); } catch { } },
  del(k) { try { localStorage.removeItem('mm_' + k); } catch { } }
};
store.del('token'); // limpia tokens guardados por versiones anteriores de la web

const RAMAS = { 1: 'Core cuantitativo', 2: 'IA, datos y computación', 3: 'Finanzas y riesgos', 4: 'Bio, salud y ciencias', 5: 'Ingeniería y sistemas', 6: 'Híbridos' };
const nf = new Intl.NumberFormat('es-ES');
const eur = n => n === '' || n == null || isNaN(n) ? '—' : (+n === 0 ? 'Gratis' : nf.format(+n) + ' €');
const today = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
const daysTo = iso => { if (!iso) return null; const d = new Date(iso + 'T00:00:00'); return isNaN(d) ? null : Math.round((d - today()) / 864e5); };
const fmtDate = iso => { const d = new Date(iso + 'T00:00:00'); return isNaN(d) ? iso : d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' }); };
const ago = t => { const s = (Date.now() - t) / 1000; if (s < 60) return 'hace un momento'; if (s < 3600) return `hace ${Math.round(s / 60)} min`; if (s < 86400) return `hace ${Math.round(s / 3600)} h`; return `hace ${Math.round(s / 86400)} d`; };
const keyOf = r => (r.Universidad + '|' + r.Nombre_Master).toLowerCase();
const isNP = v => !v || /^(no publicado|requiere consultar|no especificado|verificar)/i.test(String(v).trim());
const dudoso = r => /^\s*dudoso/i.test(r.Observaciones || '') || /\bdudoso\b/i.test((r.Observaciones || '').slice(0, 120));
/* Insignia «Verificado»: TODOS los datos comprobables confirmados en la web oficial. Se calcula en
   vivo: fuente oficial, idioma verificado, ningún dato de agregador, ningún campo comprobable
   vacío o «No publicado», precio/fechas/duración sin marcas de provisional, plazo 2027-28 publicado
   y comprobación de menos de 120 días.
   Quedan fuera las estimaciones (salario, coste de vida, impacto IA), la nota mínima (la mayoría
   de programas no la fija) y el ranking QS (no existe para la mayoría). */
const VERIF_CAMPOS = { Link_Oficial: 'Enlace oficial', Idioma: 'Idioma', Requisitos_Idioma: 'Requisito de idioma', Requisitos_Acceso: 'Requisitos de acceso', Prerrequisitos_Especificos: 'Prerrequisitos', GRE_GMAT: 'GRE/GMAT', Cartas_Recomendacion: 'Cartas', Duracion_ECTS: 'Duración (ECTS)', Plazo_Admision_ISO: 'Plazos de admisión', Plazo_Cierre_ISO: 'Cierre 2027-28', Fecha_Inicio: 'Fecha de inicio', Precio_UE_EUR_num: 'Precio UE', Precio_NonUE_EUR_num: 'Precio no UE', Modalidad: 'Modalidad', Becas_Disponibles: 'Becas', Acceso_Doctorado: 'Acceso a doctorado' };
const NPV = v => !String(v ?? '').trim() || /^(no publicado|requiere consultar|no especificado|verificar|no indicado)/i.test(String(v).trim());
const VCACHE = new WeakMap();
function verificacion(r) {
  if (VCACHE.has(r)) return VCACHE.get(r);
  const f = [];
  if (r.Fuente_Tipo !== 'Oficial') f.push('Fuente no exclusivamente oficial (' + (r.Fuente_Tipo || '—') + ')');
  if (r.Idioma_Verificado !== 'Sí') f.push('Idioma de docencia sin verificar');
  if (Object.entries(r).some(([c, v]) => c !== 'Notas_Migracion' && /agregador|terceros/i.test(v))) f.push('Algún dato procede de un agregador');
  for (const [c, l] of Object.entries(VERIF_CAMPOS)) if (NPV(r[c])) f.push(l + ': no publicado o sin comprobar');
  const PROV = /no publicad|sin publicar|por confirmar|pendiente de|estimad|aproximad|no confirmad|verificar/i;
  for (const c of ['Idioma', 'Modalidad', 'Duracion_ECTS', 'Fecha_Inicio', 'Plazo_Cierre_ISO', 'Precio_UE_EUR_num', 'Precio_NonUE_EUR_num', 'Precio_Notas'])
    if (!NPV(r[c]) && PROV.test(r[c])) f.push((VERIF_CAMPOS[c] || 'Detalle del precio') + ': dato provisional o no confirmado');
  const d = r.Fecha_Verificacion ? (today() - new Date(r.Fecha_Verificacion + 'T00:00:00')) / 864e5 : 1e9;
  if (!(d <= 120)) f.push('Última comprobación hace más de 120 días');
  const out = { ok: !f.length, faltan: f }; VCACHE.set(r, out); return out;
}
const isVerif = r => verificacion(r).ok;


/* ---------- CSV ---------- */
function parseCSV(txt, sep = ';') {
  const rows = []; let row = [], f = '', q = false;
  txt = txt.replace(/^\uFEFF/, '');
  for (let i = 0; i < txt.length; i++) {
    const c = txt[i];
    if (q) { if (c === '"') { if (txt[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true;
    else if (c === sep) { row.push(f); f = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && txt[i + 1] === '\n') i++; row.push(f); rows.push(row); row = []; f = ''; }
    else f += c;
  }
  if (f !== '' || row.length) { row.push(f); rows.push(row); }
  const head = rows.shift() || [];
  return rows.filter(r => r.length > 1).map(r => Object.fromEntries(head.map((h, i) => [h, (r[i] ?? '').trim()])));
}

/* ---------- estado ---------- */
const S = {
  rows: [], estado: null, short: new Map(), commit: null, commitDate: null, loadedAt: 0, source: '',
  favs: new Set(store.get('favs', [])), cmp: store.get('cmp', []), seen: new Set(store.get('seen', [])), firstVisit: !store.get('seen', null),
  lay: store.get('lay', 'cards'), sort: store.get('sort', 'plazo'), shown: PAGE, view: 'explorar', etag: null, newKeys: new Set()
};
const F0 = { q: '', rama: [], pais: [], idioma: [], precio: 50000, sinprecio: true, plazo: '', car: [], ia: [], mod: [], gratis: false, nodud: false, verif: false, fav: false, short: false, nuevo: false };
let F = Object.assign({}, F0, store.get('filters', {}));

/* ---------- GitHub ---------- */
async function gh(path, { raw = false, etag = null } = {}) {
  const h = { 'X-GitHub-Api-Version': '2022-11-28', 'Accept': raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json' };
  if (etag) h['If-None-Match'] = etag;
  const r = await fetch(`https://api.github.com/repos/${OWNER}/${REPO}/${path}`, { headers: h, cache: 'no-store' });
  if (r.status === 304) return { notModified: true };
  if (r.status === 403 && r.headers.get('x-ratelimit-remaining') === '0') throw new Error('GitHub ha limitado las consultas desde tu conexión; se reintentará en unos minutos.');
  if (r.status === 404) throw new Error('No se encuentra el repositorio miguelbzs/info-master: ¿ha vuelto a ser privado?');
  if (!r.ok) throw new Error('GitHub respondió ' + r.status);
  return { etag: r.headers.get('ETag'), body: raw ? await r.text() : await r.json() };
}
// Los archivos se leen de raw.githubusercontent.com fijando el commit (sin caché ni límite de la API).
const content = (p, sha) => fetch(`https://raw.githubusercontent.com/${OWNER}/${REPO}/${sha || BRANCH}/${p}`, { cache: 'no-store' }).then(r => { if (!r.ok) throw new Error('No se pudo leer ' + p + ' (' + r.status + ')'); return r.text(); });

let pollTimer = null;
async function checkRemote(force = false) {
  setLive('busy', 'Comprobando…');
  try {
    const r = await gh(`commits?sha=${BRANCH}&per_page=12`, { etag: force ? null : S.etag });
    if (r.notModified) { setLive('on'); return; }
    S.etag = r.etag;
    const head = r.body[0];
    renderCommits(r.body);
    if (force || head.sha !== S.commit) await loadAll(head);
    else setLive('on');
  } catch (e) { const m = e instanceof TypeError ? 'No hay conexión con GitHub (sin internet o bloqueado por la red). Se reintentará solo.' : e.message; setLive('err', 'Sin conexión'); toast(m); if (!S.rows.length) showConnect(m); }
}
async function loadAll(head) {
  const [base, short, estado] = await Promise.all([content(FILES.base, head.sha), content(FILES.short, head.sha).catch(() => ''), content(FILES.estado, head.sha).catch(() => 'null')]);
  const prevKeys = new Set(S.rows.map(keyOf)), had = S.rows.length > 0;
  ingest(base, short, JSON.parse(estado));
  S.commit = head.sha; S.commitDate = new Date(head.commit.committer.date).getTime(); S.loadedAt = Date.now(); S.source = 'github';
  if (had) {
    const added = S.rows.filter(r => !prevKeys.has(keyOf(r))).length;
    toast(added ? `Datos actualizados: ${added} programa${added > 1 ? 's' : ''} nuevo${added > 1 ? 's' : ''}` : 'Datos actualizados con el último commit');
  }
  setLive('on'); renderAll();
}
function ingest(base, short, estado) {
  S.rows = parseCSV(base).filter(r => r.Universidad && r.Nombre_Master);
  S.short = new Map(parseCSV(short || '').map(r => [keyOf(r), r]));
  S.estado = estado;
  if (S.firstVisit) { S.seen = new Set(S.rows.map(keyOf)); store.set('seen', [...S.seen]); S.firstVisit = false; }
  S.newKeys = new Set(S.rows.map(keyOf).filter(k => !S.seen.has(k)));
}
function startPolling() { clearInterval(pollTimer); pollTimer = setInterval(() => { if (!document.hidden) checkRemote(); }, POLL_MS); }
let lastVis = 0;
document.addEventListener('visibilitychange', () => { if (!document.hidden && S.source === 'github' && Date.now() - lastVis > 30_000) { lastVis = Date.now(); checkRemote(); } });

function setLive(st, txt) {
  const b = $('#live'); b.className = 'live ' + (st || '');
  if (txt) { $('#liveTxt').textContent = txt; return; }
  if (S.source === 'github') { $('#liveTxt').textContent = `En vivo · ${S.commit.slice(0, 7)} · ${ago(S.commitDate)}`; b.title = `Último commit ${new Date(S.commitDate).toLocaleString('es-ES')}. Se comprueba cada 2 minutos; pulsa para comprobar ahora.`; }
  else if (S.source === 'file') $('#liveTxt').textContent = 'CSV local (sin conexión)';
}
setInterval(() => { if (S.source === 'github' && $('#live').classList.contains('on')) setLive('on'); }, 30_000);

/* ---------- filtrado ---------- */
function pass(r, skip) {
  if (F.q) { const hay = (r.Universidad + ' ' + r.Nombre_Master + ' ' + r.Ciudad + ' ' + r.Pais + ' ' + r.Subrama + ' ' + r.Observaciones).toLowerCase(); if (!F.q.toLowerCase().split(/\s+/).every(w => hay.includes(w))) return false; }
  if (skip !== 'rama' && F.rama.length && !F.rama.includes(r.Rama)) return false;
  if (skip !== 'pais' && F.pais.length && !F.pais.includes(r.Pais)) return false;
  if (skip !== 'idioma' && F.idioma.length && !F.idioma.includes(langGroup(r.Idioma))) return false;
  const p = r.Precio_UE_EUR_num === '' ? null : +r.Precio_UE_EUR_num;
  if (p == null ? !F.sinprecio : p > F.precio && F.precio < 50000) return false;
  if (F.gratis && p !== 0) return false;
  const d = daysTo(r.Plazo_Cierre_ISO);
  if (F.plazo === 'abierto' && !(d != null && d >= 0)) return false;
  if (F.plazo === '30' && !(d != null && d >= 0 && d <= 30)) return false;
  if (F.plazo === '90' && !(d != null && d >= 0 && d <= 90)) return false;
  if (F.plazo === 'sin' && r.Plazo_Cierre_ISO) return false;
  if (skip !== 'car' && F.car.length && !F.car.includes(r.Caracter)) return false;
  if (skip !== 'ia' && F.ia.length && !F.ia.includes(r.Impacto_IA)) return false;
  if (skip !== 'mod' && F.mod.length && !F.mod.includes(r.Modalidad)) return false;
  if (F.nodud && dudoso(r)) return false;
  if (F.verif && !isVerif(r)) return false;
  if (F.fav && !S.favs.has(keyOf(r))) return false;
  if (F.short && !S.short.has(keyOf(r))) return false;
  if (F.nuevo && !S.newKeys.has(keyOf(r))) return false;
  return true;
}
const LANGS = ['Inglés', 'Castellano', 'Francés', 'Italiano', 'Mixto', 'Otros'];
const langGroup = l => LANGS.includes(l) ? l : 'Otros';
function sorted(list) {
  const by = {
    plazo: (a, b) => { const da = daysTo(a.Plazo_Cierre_ISO), db = daysTo(b.Plazo_Cierre_ISO); const ka = da == null || da < 0 ? 1e6 + (da ?? 0) : da, kb = db == null || db < 0 ? 1e6 + (db ?? 0) : db; return ka - kb; },
    precio: (a, b) => (a.Precio_UE_EUR_num === '' ? 1e9 : +a.Precio_UE_EUR_num) - (b.Precio_UE_EUR_num === '' ? 1e9 : +b.Precio_UE_EUR_num),
    nombre: (a, b) => a.Nombre_Master.localeCompare(b.Nombre_Master, 'es'),
    uni: (a, b) => a.Universidad.localeCompare(b.Universidad, 'es'),
    pais: (a, b) => a.Pais.localeCompare(b.Pais, 'es') || a.Universidad.localeCompare(b.Universidad, 'es'),
    reciente: (a, b) => (b.Fecha_Verificacion || '').localeCompare(a.Fecha_Verificacion || ''),
    viab: (a, b) => viab(b).v - viab(a).v
  }[S.sort];
  return [...list].sort((a, b) => by(a, b) || a.Nombre_Master.localeCompare(b.Nombre_Master, 'es'));
}
const filtered = () => S.rows.filter(r => pass(r));

/* ---------- filtros: UI ---------- */
function chipGroup(el, key, values, label = v => v, extra = () => '') {
  const counts = {};
  S.rows.filter(r => pass(r, key)).forEach(r => { const v = key === 'idioma' ? langGroup(r.Idioma) : r[{ rama: 'Rama', pais: 'Pais', car: 'Caracter', ia: 'Impacto_IA', mod: 'Modalidad' }[key]]; counts[v] = (counts[v] || 0) + 1; });
  el.innerHTML = values.map(v => `<button class="chip" data-k="${key}" data-v="${esc(v)}" aria-pressed="${F[key].includes(v)}">${extra(v)}${esc(label(v))}<small>${counts[v] || 0}</small></button>`).join('');
}
function renderFilters() {
  chipGroup($('#f_rama'), 'rama', ['1', '2', '3', '4', '5', '6'], v => RAMAS[v], v => `<i class="sw8" style="background:var(--r${v})"></i>`);
  const paises = [...new Set(S.rows.map(r => r.Pais))].sort((a, b) => S.rows.filter(r => r.Pais === b).length - S.rows.filter(r => r.Pais === a).length);
  chipGroup($('#f_pais'), 'pais', paises);
  chipGroup($('#f_idioma'), 'idioma', LANGS);
  chipGroup($('#f_car'), 'car', ['Publica', 'Privada'], v => v === 'Publica' ? 'Pública' : v);
  chipGroup($('#f_ia'), 'ia', ['Bajo', 'Medio', 'Alto']);
  chipGroup($('#f_mod'), 'mod', ['Presencial', 'Online', 'Hibrido'], v => v === 'Hibrido' ? 'Híbrido' : v);
  $('#f_q').value = F.q; $('#f_precio').value = F.precio; $('#f_sinprecio').checked = F.sinprecio; $('#f_plazo').value = F.plazo;
  ['gratis', 'nodud', 'verif', 'fav', 'short', 'nuevo'].forEach(k => $('#f_' + k).checked = F[k]);
  $('#o_precio').textContent = F.precio >= 50000 ? 'sin límite' : nf.format(F.precio) + ' €';
  const n = Object.keys(F0).filter(k => JSON.stringify(F[k]) !== JSON.stringify(F0[k])).length;
  $('#fCount').hidden = !n; $('#fCount').textContent = n;
  // filtros activos
  const act = [];
  if (F.q) act.push(['q', null, `«${F.q}»`]);
  ['rama', 'pais', 'idioma', 'car', 'ia', 'mod'].forEach(k => F[k].forEach(v => act.push([k, v, k === 'rama' ? RAMAS[v] : v])));
  if (F.precio < 50000) act.push(['precio', null, '≤ ' + nf.format(F.precio) + ' €']);
  if (F.plazo) act.push(['plazo', null, $('#f_plazo').selectedOptions[0].text]);
  ['gratis', 'nodud', 'verif', 'fav', 'short', 'nuevo'].forEach(k => F[k] && act.push([k, null, { gratis: 'Gratis UE', nodud: 'Sin dudosos', verif: 'Verificados', fav: 'Favoritos', short: 'Shortlist', nuevo: 'Nuevos' }[k]]));
  $('#activeF').innerHTML = act.map(([k, v, t]) => `<button class="chip" data-rm="${k}" data-v="${esc(v ?? '')}">${esc(t)} ✕</button>`).join('');
}
function setF(patch) { Object.assign(F, patch); store.set('filters', F); S.shown = PAGE; renderExplore(); if (S.view === 'plazos') renderPlazos(); if (S.view === 'grafico') renderChart(); }
document.addEventListener('click', e => {
  const c = e.target.closest('.chip[data-k]');
  if (c) { const k = c.dataset.k, v = c.dataset.v; setF({ [k]: F[k].includes(v) ? F[k].filter(x => x !== v) : [...F[k], v] }); return; }
  const rm = e.target.closest('.chip[data-rm]');
  if (rm) { const k = rm.dataset.rm, v = rm.dataset.v; setF({ [k]: Array.isArray(F[k]) ? F[k].filter(x => x !== v) : F0[k] }); }
});
let qT; $('#f_q').addEventListener('input', e => { clearTimeout(qT); qT = setTimeout(() => setF({ q: e.target.value.trim() }), 160); });
$('#f_precio').addEventListener('input', e => { $('#o_precio').textContent = +e.target.value >= 50000 ? 'sin límite' : nf.format(+e.target.value) + ' €'; });
$('#f_precio').addEventListener('change', e => setF({ precio: +e.target.value }));
$('#f_sinprecio').addEventListener('change', e => setF({ sinprecio: e.target.checked }));
$('#f_plazo').addEventListener('change', e => setF({ plazo: e.target.value }));
['gratis', 'nodud', 'verif', 'fav', 'short', 'nuevo'].forEach(k => $('#f_' + k).addEventListener('change', e => setF({ [k]: e.target.checked })));
$('#clearF').addEventListener('click', () => setF(JSON.parse(JSON.stringify(F0))));
$('#f_sort').addEventListener('change', e => { S.sort = e.target.value; store.set('sort', S.sort); S.shown = PAGE; renderList(); });
$$('.seg button').forEach(b => b.addEventListener('click', () => { S.lay = b.dataset.lay; store.set('lay', S.lay); renderList(); }));
$('#moreBtn').addEventListener('click', () => { S.shown += PAGE; renderList(); });
document.addEventListener('click', e => { if (e.target.closest('.openRail')) { $('#rail').classList.add('open'); $('#scrim').hidden = false; } });
$('#closeRail').addEventListener('click', closeRail);
function closeRail() { $('#rail').classList.remove('open'); if (!$('#drawer').classList.contains('open')) $('#scrim').hidden = true; }

/* ---------- explorar ---------- */
function renderKPIs(list) {
  const open = S.rows.filter(r => { const d = daysTo(r.Plazo_Cierre_ISO); return d != null && d >= 0 && d <= 30; }).length;
  const paises = new Set(S.rows.map(r => r.Pais)).size;
  const done = S.estado ? S.estado.paises.filter(p => p.estado === 'completado').length : 0;
  $('#kpis').innerHTML = [
    [nf.format(S.rows.length), 'programas en la base'],
    [nf.format(list.length), `con tus filtros · ${nf.format(list.filter(isVerif).length)} verificados`],
    [open, 'cierran en 30 días', open ? 'hot' : ''],
    [`${done}<small style="font-size:15px;color:var(--faint)">/${S.estado ? S.estado.paises.length : 32}</small>`, `países completados · ${paises} con datos`],
    [S.favs.size, 'favoritos']
  ].map(([b, s, c]) => `<div class="kpi ${c || ''}"><b>${b}</b><span>${s}</span></div>`).join('');
}
function cardHTML(r) {
  const k = keyOf(r), d = daysTo(r.Plazo_Cierre_ISO), p = r.Precio_UE_EUR_num;
  const dcls = d == null ? '' : d < 0 ? '' : d <= 21 ? 'soon' : d <= 60 ? 'mid' : '';
  const dtxt = !r.Plazo_Cierre_ISO ? '—' : d < 0 ? 'cerrado' : fmtDate(r.Plazo_Cierre_ISO);
  return `<article class="card" data-key="${esc(k)}" style="--rc:var(--r${esc(r.Rama)})" tabindex="0">
    <div class="cardact"><button class="fav" data-fav="${esc(k)}" aria-pressed="${S.favs.has(k)}" title="Favorito">${S.favs.has(k) ? '★' : '☆'}</button><button data-cmp="${esc(k)}" aria-pressed="${S.cmp.includes(k)}" title="Comparar">⇄</button></div>
    <div class="uni"><span>${esc(r.Universidad)}</span></div>
    <h3>${esc(r.Nombre_Master)}${isVerif(r) ? ' <span class="vbadge" title="Todos los datos comprobables confirmados en la web oficial">✓ Verificado</span>' : ''}</h3>
    <div class="tags">
      ${S.newKeys.has(k) ? '<span class="tag new">Nuevo</span>' : ''}
      ${S.short.has(k) ? `<span class="tag sl">Shortlist P${esc(S.short.get(k)['Prioridad(1-3)'])}</span>` : ''}
      <span class="tag r">${esc(r.Subrama || RAMAS[r.Rama] || '')}</span>
      <span class="tag">${esc(r.Ciudad ? r.Ciudad.split(/[,/]/)[0] : '')}${r.Ciudad ? ', ' : ''}${esc(r.Pais)}</span>
      <span class="tag">${esc(r.Idioma)}</span>
      ${r.Duracion_ECTS ? `<span class="tag">${esc(r.Duracion_ECTS)} ECTS</span>` : ''}
      ${dudoso(r) ? '<span class="tag dud" title="Ver motivo en el detalle">Dudoso</span>' : ''}
    </div>
    <div class="vrow">${viabTag(r)}</div>
    <div class="nums">
      <div class="num"><small>Precio UE</small><b class="${p === '0' ? 'free' : ''}">${eur(p)}</b></div>
      <div class="num"><small>Cierre 27-28</small><b class="${dcls}" title="${d != null && d >= 0 ? `quedan ${d} días` : ''}">${esc(dtxt)}</b></div>
      <div class="num"><small>Impacto IA</small><b>${esc(r.Impacto_IA || '—')}</b></div>
    </div></article>`;
}
function renderList() {
  const list = sorted(filtered());
  $('#f_sort').value = S.sort;
  $$('.seg button').forEach(b => b.setAttribute('aria-pressed', b.dataset.lay === S.lay));
  $('#resCount').innerHTML = `<b>${nf.format(list.length)}</b> de ${nf.format(S.rows.length)} programas`;
  const show = list.slice(0, S.shown), el = $('#list');
  if (!list.length) { el.className = 'cards'; el.innerHTML = '<div class="empty">Ningún programa cumple todos los filtros. Prueba a quitar alguno.</div>'; $('#moreBtn').hidden = true; return; }
  if (S.lay === 'cards') { el.className = 'cards'; el.innerHTML = show.map(cardHTML).join(''); }
  else {
    el.className = 'tablewrap';
    el.innerHTML = `<table><thead><tr><th data-s="uni">Universidad</th><th data-s="nombre">Máster</th><th data-s="pais">País</th><th>Idioma</th><th>ECTS</th><th data-s="precio">Precio UE</th><th data-s="plazo">Cierre</th><th>IA</th><th></th></tr></thead><tbody>${show.map(r => { const k = keyOf(r), d = daysTo(r.Plazo_Cierre_ISO); return `<tr data-key="${esc(k)}" style="--rc:var(--r${esc(r.Rama)})"><td>${esc(r.Universidad)}</td><td><span class="rdot"></span>${esc(r.Nombre_Master)}${isVerif(r) ? ' <span class="vbadge sm" title="Todos los datos verificados">✓</span>' : ''}${dudoso(r) ? ' <span class="tag dud">dudoso</span>' : ''}${S.newKeys.has(k) ? ' <span class="tag new">nuevo</span>' : ''}</td><td>${esc(r.Pais)}</td><td>${esc(r.Idioma)}</td><td class="n">${esc(r.Duracion_ECTS)}</td><td class="n">${eur(r.Precio_UE_EUR_num)}</td><td class="n">${r.Plazo_Cierre_ISO ? esc(r.Plazo_Cierre_ISO) + (d != null && d >= 0 ? ` <small>(${d} d)</small>` : '') : '—'}</td><td>${esc(r.Impacto_IA)}</td><td><button class="icon" data-fav="${esc(k)}" aria-pressed="${S.favs.has(k)}" title="Favorito">${S.favs.has(k) ? '★' : '☆'}</button></td></tr>`; }).join('')}</tbody></table>`;
  }
  $('#moreBtn').hidden = list.length <= S.shown;
  $('#moreBtn').textContent = `Mostrar más (${nf.format(list.length - S.shown)} restantes)`;
}
function renderExplore() { renderFilters(); renderList(); renderKPIs(filtered()); }
$('#list').addEventListener('click', e => {
  const th = e.target.closest('th[data-s]'); if (th) { S.sort = th.dataset.s; store.set('sort', S.sort); renderList(); return; }
  if (e.target.closest('[data-fav],[data-cmp]')) return;
  const it = e.target.closest('[data-key]'); if (it) openDetail(it.dataset.key);
});
$('#list').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('.card')) openDetail(e.target.dataset.key); });
document.addEventListener('click', e => {
  const f = e.target.closest('[data-fav]'); if (f) { toggleFav(f.dataset.fav); e.stopPropagation(); return; }
  const c = e.target.closest('[data-cmp]'); if (c) { toggleCmp(c.dataset.cmp); e.stopPropagation(); }
});
function toggleFav(k) { S.favs.has(k) ? S.favs.delete(k) : S.favs.add(k); store.set('favs', [...S.favs]); refreshMarks(k); }
function toggleCmp(k) {
  if (S.cmp.includes(k)) S.cmp = S.cmp.filter(x => x !== k);
  else { if (S.cmp.length >= 4) { toast('Ya hay 4 programas en Comparar: quita uno primero.'); return; } S.cmp.push(k); toast('Añadido a Comparar'); }
  store.set('cmp', S.cmp); refreshMarks(k);
}
function refreshMarks(k) {
  $$(`[data-fav="${CSS.escape(k)}"]`).forEach(b => { b.setAttribute('aria-pressed', S.favs.has(k)); b.textContent = S.favs.has(k) ? '★' : '☆'; });
  $$(`[data-cmp="${CSS.escape(k)}"]`).forEach(b => b.setAttribute('aria-pressed', S.cmp.includes(k)));
  $('#cmpCount').hidden = !S.cmp.length; $('#cmpCount').textContent = S.cmp.length;
  if ($('#drawer').classList.contains('open') && $('#drawer').dataset.key === k) setDrawerBtns(k);
  renderKPIs(filtered());
  if (S.view === 'comparar') renderCmp();
  if (S.view === 'grafico' && k) renderChart();
}

/* ---------- detalle ---------- */
const linkify = t => esc(t).replace(/https?:\/\/[^\s;|,)<]+/g, u => { const s = safeUrl(u.replace(/&amp;/g, '&')); return s ? `<a href="${esc(s)}" target="_blank" rel="noopener">${u.length > 70 ? u.slice(0, 67) + '…' : u}</a>` : u; });
const val = v => isNP(v) ? `<span class="np">${esc(v || 'No publicado')}</span>` : linkify(v);
function kv(r, pairs) { return `<dl class="kv">${pairs.map(([l, c, fn]) => `<dt>${l}</dt><dd>${fn ? fn(r[c], r) : val(r[c])}</dd>`).join('')}</dl>`; }
function openDetail(k) {
  const r = S.rows.find(x => keyOf(x) === k); if (!r) return;
  const d = daysTo(r.Plazo_Cierre_ISO), link = safeUrl(r.Link_Oficial);
  $('#dBody').innerHTML = `
    <div class="uni">${esc(r.Universidad)} · ${esc(r.Caracter === 'Publica' ? 'Pública' : r.Caracter)} · ${esc(r.Ciudad)}, ${esc(r.Pais)}</div>
    <h2 id="dTitle">${esc(r.Nombre_Master)}</h2>
    ${(() => { const v = verificacion(r); return v.ok
      ? `<div class="vbox ok"><span class="vbadge">✓ Verificado</span> Todos los datos comprobables están confirmados en la web oficial (comprobación del ${esc(r.Fecha_Verificacion)}). Salario, coste de vida e impacto de la IA siguen siendo estimaciones.</div>`
      : `<details class="vbox"><summary>Sin insignia de verificado · ${v.faltan.length} punto${v.faltan.length > 1 ? 's' : ''} pendiente${v.faltan.length > 1 ? 's' : ''}</summary><ul>${v.faltan.map(x => `<li>${esc(x)}</li>`).join('')}</ul></details>`; })()}
    <div class="tags" style="display:flex;flex-wrap:wrap;gap:5px;--rc:var(--r${esc(r.Rama)})">
      <span class="tag r">${esc(RAMAS[r.Rama] || '')} · ${esc(r.Subrama)}</span>
      ${dudoso(r) ? '<span class="tag dud">Dudoso: motivo en Observaciones</span>' : ''}
      ${S.short.has(k) ? `<span class="tag sl">Shortlist · prioridad ${esc(S.short.get(k)['Prioridad(1-3)'])}</span>` : ''}
      <span class="tag">Fuente: ${esc(r.Fuente_Tipo)}</span><span class="tag">Comprobado ${esc(r.Fecha_Verificacion)}</span>
    </div>
    ${link ? `<p style="margin:14px 0 0"><a class="btn pri" href="${esc(link)}" target="_blank" rel="noopener">Web oficial del máster ↗</a></p>` : ''}
    <div class="facts">
      <div class="fact"><small>Precio total UE</small><b>${eur(r.Precio_UE_EUR_num)}</b></div>
      <div class="fact"><small>Precio no UE</small><b>${eur(r.Precio_NonUE_EUR_num)}</b></div>
      <div class="fact"><small>Cierre 2027-28</small><b>${r.Plazo_Cierre_ISO ? esc(fmtDate(r.Plazo_Cierre_ISO)) : '—'}</b>${d != null && d >= 0 ? `<small>quedan ${d} días</small>` : ''}</div>
      <div class="fact"><small>Duración</small><b>${r.Duracion_ECTS ? esc(r.Duracion_ECTS) + ' ECTS' : '—'}</b></div>
      <div class="fact"><small>Inicio</small><b>${esc(r.Fecha_Inicio && !isNP(r.Fecha_Inicio) ? r.Fecha_Inicio : '—')}</b></div>
      <div class="fact"><small>Modalidad</small><b style="font-family:var(--sans)">${esc(r.Modalidad || '—')}</b></div>
    </div>
    <section class="dsec"><h3>Viabilidad según tu perfil <button class="txtbtn" data-perfil>editar perfil</button></h3>${(() => { const x = viab(r); return `<div class="vbox viab"><span class="vtag ${x.cls}">${x.v}/100 · ${x.cat}</span> <span class="muted">Estimación orientativa${P.set ? '' : ' con valores de ejemplo: rellena tu perfil'}</span><ul>${x.out.map(([sg, t]) => `<li class="${sg > 0 ? 'pos' : sg < 0 ? 'neg' : ''}">${esc(t)}</li>`).join('')}</ul></div>`; })()}</section>
    <section class="dsec"><h3>Admisión</h3>${kv(r, [['Plazos', 'Plazo_Admision_ISO'], ['Requisitos de acceso', 'Requisitos_Acceso'], ['Prerrequisitos', 'Prerrequisitos_Especificos'], ['Nota mínima', 'Nota_Min'], ['GRE / GMAT', 'GRE_GMAT'], ['Cartas', 'Cartas_Recomendacion']])}</section>
    <section class="dsec"><h3>Idioma</h3>${kv(r, [['Docencia', 'Idioma', (v, x) => esc(v) + (x.Idioma_Verificado === 'Sí' ? ' · verificado' : ' · <span class="np">sin verificar</span>')], ['Requisito', 'Requisitos_Idioma']])}</section>
    <section class="dsec"><h3>Coste</h3>${kv(r, [['Detalle del precio', 'Precio_Notas'], ['Becas', 'Becas_Disponibles'], ['Coste de vida', 'Coste_Vida_Mensual_EUR_aprox', v => v ? `${nf.format(+v)} €/mes <span class="est">(estimación orientativa)</span>` : val(v)]])}</section>
    <section class="dsec"><h3>Salida profesional</h3>${kv(r, [['Salario junior', 'Salario_Junior_Min_EUR', (v, x) => v ? `${nf.format(+v)}–${nf.format(+x.Salario_Junior_Max_EUR)} € brutos/año <span class="est">(estimación orientativa)</span>` : val(v)], ['Impacto de la IA', 'Impacto_IA', (v, x) => `<b>${esc(v)}</b> · ${esc(x.Justificacion_IA)}`], ['Doctorado', 'Acceso_Doctorado'], ['Ranking QS', 'Ranking_QS_Materia']])}</section>
    <section class="dsec"><h3>Observaciones y fuentes</h3><div class="obs">${linkify(r.Observaciones || '—')}</div></section>
    ${r.Notas_Migracion ? `<section class="dsec"><h3>Notas de migración</h3><div class="obs" style="font-size:13px;color:var(--mute)">${linkify(r.Notas_Migracion)}</div></section>` : ''}`;
  const dr = $('#drawer'); dr.dataset.key = k; dr.classList.add('open'); dr.setAttribute('aria-hidden', 'false'); $('#scrim').hidden = false; $('.dbody').scrollTop = 0;
  setDrawerBtns(k); $('#dClose').focus();
  if (S.newKeys.has(k)) { S.newKeys.delete(k); S.seen.add(k); store.set('seen', [...S.seen]); updateNewBadge(); }
}
function setDrawerBtns(k) { $('#dFav').textContent = S.favs.has(k) ? '★ En favoritos' : '☆ Favorito'; $('#dFav').classList.toggle('on', S.favs.has(k)); $('#dCmp').classList.toggle('on', S.cmp.includes(k)); $('#dCmp').textContent = S.cmp.includes(k) ? '⇄ En comparar' : '⇄ Comparar'; }
function closeDetail() { const dr = $('#drawer'); dr.classList.remove('open'); dr.setAttribute('aria-hidden', 'true'); $('#scrim').hidden = true; closeRail(); }
$('#dClose').addEventListener('click', closeDetail); $('#scrim').addEventListener('click', closeDetail);
$('#dFav').addEventListener('click', () => toggleFav($('#drawer').dataset.key));
$('#dCmp').addEventListener('click', () => toggleCmp($('#drawer').dataset.key));
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeDetail(); });
document.addEventListener('click', e => { if (e.target.closest('[data-perfil]')) openPerfil(); });

/* ---------- plazos ---------- */
function renderPlazos() {
  const list = filtered().filter(r => r.Plazo_Cierre_ISO && daysTo(r.Plazo_Cierre_ISO) >= -30).sort((a, b) => a.Plazo_Cierre_ISO.localeCompare(b.Plazo_Cierre_ISO));
  const sin = filtered().filter(r => !r.Plazo_Cierre_ISO).length;
  $('#plazoNote').textContent = `${list.length} con cierre publicado; ${sin} aún sin cierre 2027-28.`;
  const by = {};
  list.forEach(r => (by[r.Plazo_Cierre_ISO.slice(0, 7)] ||= []).push(r));
  $('#timeline').innerHTML = Object.entries(by).map(([m, rs]) => `<div class="month"><h2>${new Date(m + '-01T00:00:00').toLocaleDateString('es-ES', { month: 'long', year: 'numeric' })} <small>${rs.length}</small></h2>${rs.map(r => {
    const d = daysTo(r.Plazo_Cierre_ISO), cls = d < 0 ? '' : d <= 21 ? 'soon' : d <= 60 ? 'mid' : '';
    return `<div class="dl ${d < 0 ? 'past' : ''}" data-key="${esc(keyOf(r))}" style="--rc:var(--r${esc(r.Rama)})"><div class="d">${esc(r.Plazo_Cierre_ISO.slice(8))} ${esc(new Date(r.Plazo_Cierre_ISO + 'T00:00:00').toLocaleDateString('es-ES', { month: 'short' }))}<small>${esc(r.Plazo_Cierre_ISO)}</small></div><div class="t"><b>${esc(r.Nombre_Master)}</b><span>${esc(r.Universidad)} · ${esc(r.Pais)} · ${eur(r.Precio_UE_EUR_num)}</span></div><span class="left ${cls}">${d < 0 ? 'cerrado' : d === 0 ? 'hoy' : `${d} días`}</span></div>`;
  }).join('')}</div>`).join('') || '<div class="empty">No hay cierres publicados con estos filtros.</div>';
}
$('#timeline').addEventListener('click', e => { const it = e.target.closest('[data-key]'); if (it) openDetail(it.dataset.key); });

/* ---------- comparar ---------- */
function renderCmp() {
  const rs = S.cmp.map(k => S.rows.find(r => keyOf(r) === k)).filter(Boolean);
  if (!rs.length) { $('#cmp').innerHTML = '<div class="empty">Todavía no has marcado programas para comparar.</div>'; return; }
  const num = c => rs.map(r => r[c] === '' ? null : +r[c]);
  const best = (c, f) => { const v = num(c).filter(x => x != null); return v.length > 1 ? f(...v) : null; };
  const rows = [
    ['Universidad', r => `${esc(r.Universidad)}<br><span class="muted">${esc(r.Ciudad)}, ${esc(r.Pais)}</span>`],
    ['Rama', r => `${esc(RAMAS[r.Rama])} · ${esc(r.Subrama)}`],
    ['Precio total UE', r => eur(r.Precio_UE_EUR_num), 'Precio_UE_EUR_num', Math.min],
    ['Precio no UE', r => eur(r.Precio_NonUE_EUR_num), 'Precio_NonUE_EUR_num', Math.min],
    ['Cierre 2027-28', r => r.Plazo_Cierre_ISO ? `${esc(fmtDate(r.Plazo_Cierre_ISO))} (${daysTo(r.Plazo_Cierre_ISO)} d)` : '—'],
    ['Duración', r => r.Duracion_ECTS ? esc(r.Duracion_ECTS) + ' ECTS' : '—'],
    ['Idioma', r => `${esc(r.Idioma)}<br><span class="muted">${esc(r.Requisitos_Idioma)}</span>`],
    ['Modalidad', r => esc(r.Modalidad)],
    ['Requisitos', r => val(r.Requisitos_Acceso)],
    ['Prerrequisitos', r => val(r.Prerrequisitos_Especificos)],
    ['GRE / GMAT', r => val(r.GRE_GMAT)],
    ['Coste de vida', r => r.Coste_Vida_Mensual_EUR_aprox ? nf.format(+r.Coste_Vida_Mensual_EUR_aprox) + ' €/mes <span class="est">(est.)</span>' : '—', 'Coste_Vida_Mensual_EUR_aprox', Math.min],
    ['Salario junior', r => r.Salario_Junior_Min_EUR ? `${nf.format(+r.Salario_Junior_Min_EUR)}–${nf.format(+r.Salario_Junior_Max_EUR)} € <span class="est">(est.)</span>` : '—', 'Salario_Junior_Max_EUR', Math.max],
    ['Impacto IA', r => `<b>${esc(r.Impacto_IA)}</b>`],
    ['Becas', r => val(r.Becas_Disponibles)],
    ['Ranking QS', r => val(r.Ranking_QS_Materia)],
    ['Doctorado', r => val(r.Acceso_Doctorado)],
    ['Viabilidad (estimada)', r => viabTag(r)],
    ['Verificado', r => isVerif(r) ? '<span class="vbadge">✓ Verificado</span>' : `No (${verificacion(r).faltan.length} pendientes)`],
    ['Dudoso', r => dudoso(r) ? 'Sí (ver detalle)' : 'No']
  ];
  $('#cmp').innerHTML = `<table class="cmptab"><thead><tr><th></th>${rs.map(r => `<td>${esc(r.Nombre_Master)}<div style="margin-top:6px;display:flex;gap:6px"><button class="btn" data-open="${esc(keyOf(r))}">Detalle</button><button class="btn" data-cmp="${esc(keyOf(r))}">Quitar</button></div></td>`).join('')}</tr></thead><tbody>${rows.map(([l, f, c, op]) => { const b = c ? best(c, op) : null; return `<tr><th>${l}</th>${rs.map(r => `<td class="${b != null && r[c] !== '' && +r[c] === b ? 'b' : ''}" ${b != null && r[c] !== '' && +r[c] === b ? 'style="background:var(--ok-sub)"' : ''}>${f(r)}</td>`).join('')}</tr>`; }).join('')}</tbody></table>`;
}
$('#cmp').addEventListener('click', e => { const o = e.target.closest('[data-open]'); if (o) openDetail(o.dataset.open); });

/* ---------- cobertura ---------- */
let GEO = null;
async function renderCob() {
  if (!S.estado) { $('#cobLead').textContent = 'No se ha podido leer data/progreso/estado.json.'; return; }
  const P = S.estado.paises, cnt = {};
  S.rows.forEach(r => { cnt[r.Pais] = (cnt[r.Pais] || 0) + 1; });
  const done = P.filter(p => p.estado === 'completado').length, cur = P.filter(p => p.estado === 'en_curso');
  $('#cobLead').innerHTML = `${done} de ${P.length} países completados${cur.length ? ` · en curso: <b>${cur.map(p => esc(p.pais)).join(', ')}</b>` : ''} · estado actualizado el ${esc(S.estado.actualizado)}. Los países se investigan en este orden.`;
  $('#cobList').innerHTML = P.map((p, i) => {
    const pc = p.universidades_censadas ? Math.round(100 * p.universidades_revisadas / p.universidades_censadas) : (p.estado === 'completado' ? 100 : 0);
    return `<div class="crow ${p.estado === 'completado' ? 'done' : ''}" data-pais="${esc(p.pais)}" title="${p.universidades_censadas ? `${p.universidades_revisadas}/${p.universidades_censadas} instituciones revisadas` : 'Censo pendiente'}"><span class="ord">${i + 1}</span><span>${esc(p.pais)} <span class="muted">${p.estado === 'completado' ? '· completado' : p.estado === 'en_curso' ? `· ${p.universidades_revisadas}/${p.universidades_censadas ?? '?'}` : ''}</span></span><div class="bar"><i style="width:${pc}%"></i></div><span class="cnt">${cnt[p.pais] || 0} prog.</span></div>`;
  }).join('');
  if (!GEO) GEO = window.EUROPA || null;
  if (!GEO) { $('#map').innerHTML = '<p class="hint" style="padding:20px">No se pudo cargar el mapa.</p>'; return; }
  const st = Object.fromEntries(P.map(p => [p.pais, p.estado]));
  const byId = Object.fromEntries(GEO.c.map(c => [c.id, c.n]));
  $('#map').innerHTML = `<svg viewBox="0 0 ${GEO.w} ${GEO.h}" role="img" aria-label="Mapa de cobertura por país"><path class="bgc" d="${GEO.bg}"/>${GEO.c.map(c => `<path class="c st-${st[c.n] || 'pendiente'}" d="${c.d}" data-pais="${esc(c.n)}"><title>${esc(c.n)}</title></path>`).join('')}${(GEO.dots || []).map(d => `<circle class="c st-${st[byId[d.id]] || 'pendiente'}" cx="${d.x}" cy="${d.y}" r="6" data-pais="${esc(byId[d.id] || '')}" stroke="var(--bg)" stroke-width="1.5"><title>${esc(byId[d.id] || d.id)}</title></circle>`).join('')}</svg><div class="legend"><span><i style="background:var(--ok)"></i>Completado</span><span><i style="background:var(--acc)"></i>En curso</span><span><i style="background:var(--line2)"></i>Pendiente</span><span>Clic en un país para ver sus programas</span></div>`;
}
$('#v_cobertura').addEventListener('click', e => { const p = e.target.closest('[data-pais]'); if (p && p.dataset.pais) { setF({ pais: [p.dataset.pais] }); go('explorar'); } });

/* ---------- novedades ---------- */
function renderCommits(cs) {
  $('#commits').innerHTML = cs.map(c => `<li><a href="https://github.com/${OWNER}/${REPO}/commit/${esc(c.sha)}" target="_blank" rel="noopener">${esc(c.commit.message.split('\n')[0])}</a><small>${esc(c.sha.slice(0, 7))} · ${esc(new Date(c.commit.committer.date).toLocaleString('es-ES', { dateStyle: 'medium', timeStyle: 'short' }))}</small></li>`).join('');
}
function renderNews() {
  const rs = sorted(S.rows.filter(r => S.newKeys.has(keyOf(r))));
  $('#newLbl').textContent = rs.length ? `(${rs.length})` : '';
  $('#newList').innerHTML = rs.length ? rs.slice(0, 120).map(cardHTML).join('') : '<div class="empty">No hay programas nuevos desde tu última visita. Cuando la investigación suba datos, aparecerán aquí.</div>';
}
function updateNewBadge() { const n = S.newKeys.size; $('#newCount').hidden = !n; $('#newCount').textContent = n > 99 ? '99+' : n; }
$('#newList').addEventListener('click', e => { if (e.target.closest('[data-fav],[data-cmp]')) return; const it = e.target.closest('[data-key]'); if (it) openDetail(it.dataset.key); });
$('#markSeen').addEventListener('click', () => { S.rows.forEach(r => S.seen.add(keyOf(r))); store.set('seen', [...S.seen]); S.newKeys.clear(); updateNewBadge(); renderNews(); renderList(); });

/* ---------- perfil y viabilidad de admisión ----------
   Estimación orientativa 0-100 de las opciones de admisión según el perfil (guardado solo en este
   navegador). No hay datos públicos de tasas de admisión: la competitividad se aproxima por el
   tipo de centro (muy selectivo / selectivo / estándar). Los requisitos publicados (nota mínima,
   idioma, GRE, cartas) se aplican como mínimos. */
const LVN = ['Ninguno', 'A2', 'B1', 'B2', 'C1', 'C2'];
const PDEF = { nota: 7.5, est: 7.5, prog: 12, en: 3, es: 5, fr: 0, it: 0, de: 0, pt: 0, gre: false, inv: false, pub: false, prac: false, prem: false, erasmus: false, cartas: 2, set: false };
let P = Object.assign({}, PDEF, store.get('perfil', {}));
const ELITE = /ETH Z|EPFL|Cambridge|Oxford|Imperial|University College London|London School|Bocconi|Polytechnique|ENS |École normale|Paris-Saclay|Sorbonne|PSL/;
const SELECT = /Bonn|Heidelberg|Göttingen|Leiden|Utrecht|NTNU|Oslo|Dauphine|Karolinska|Uppsala|Vrije|München|TUM|LMU|RWTH|TU Wien|KU Leuven|TU Delft|KTH|Chalmers|DTU|Københavns|Copenhagen|Amsterdam|Aalto|Edinburgh|Trinity|University College Dublin|Politecnico|Toulouse|Central European|IE Universi|Barcelona School|Zürich|Pompeu Fabra|Carlos III|Lund|Stockholms|Esade|CEMFI|Tilburg|Erasmus Mundus/;
function tierOf(r) {
  const q = /#\s*(\d+)/.exec(r.Ranking_QS_Materia || ''), n = q ? +q[1] : null;
  if (ELITE.test(r.Universidad) || (n && n <= 25)) return { t: 'elite', exp: 8.5, l: 'muy selectivo' };
  if (SELECT.test(r.Universidad + ' ' + r.Nombre_Master) || (n && n <= 100)) return { t: 'select', exp: 7.5, l: 'selectivo' };
  return { t: 'std', exp: 6.5, l: 'estándar' };
}
function notaMin(r) { // a escala española 0-10, solo si se publica
  const s = r.Nota_Min || ''; if (NPV(s)) return null;
  let m;
  if (/first/i.test(s)) return 8.5;
  if (/2[.:]1|upper second/i.test(s)) return 7.0;
  if ((m = /(\d+(?:[.,]\d+)?)\s*\/\s*10\b/.exec(s))) return +m[1].replace(',', '.');
  if ((m = /(\d[.,]\d)\s*\(escala alemana\)/i.exec(s))) { const g = +m[1].replace(',', '.'); return +(5 + 5 * (4 - g) / 3).toFixed(2); }
  if ((m = />=?\s*(\d{2,3})\s*\/\s*110/.exec(s))) return +(5 + 5 * (+m[1] - 66) / 44).toFixed(2);
  if ((m = /(\d{2})\s*%\s*del máximo/.exec(s))) return +m[1] / 10;
  return null;
}
function nivelExigido(s) {
  let m;
  if (/C2/.test(s)) return 5; if (/C1|English 7|C1 Advanced/.test(s)) return 4;
  if ((m = /IELTS[^0-9]{0,20}(\d(?:[.,]\d)?)/i.exec(s))) { const v = +m[1].replace(',', '.'); return v >= 7 ? 4 : v >= 5.5 ? 3 : 2; }
  if ((m = /TOEFL[^0-9]{0,20}(\d{2,3})/i.exec(s))) { const v = +m[1]; return v >= 100 ? 4 : v >= 72 ? 3 : 2; }
  if (/B2|English 6|English level 2/i.test(s)) return 3; if (/B1/.test(s)) return 2;
  return null;
}
function viabilidad(r) {
  const tier = tierOf(r), out = [];
  let s = 55 + 14 * Math.max(-3, Math.min(3, P.nota - tier.exp)), cap = 100;
  out.push([null, `Tu media ${P.nota.toLocaleString('es-ES')} frente a la habitual en un centro ${tier.l} (≈${tier.exp.toLocaleString('es-ES')}, estimada)`]);
  const nm = notaMin(r);
  if (nm != null) { if (P.nota < nm) { cap = 10; out.push([-1, `No llegas a la nota mínima publicada (${nm.toLocaleString('es-ES')} en escala española aprox.)`]); } else out.push([1, `Cumples la nota mínima publicada (${nm.toLocaleString('es-ES')})`]); }
  // idioma de docencia y certificado
  const id = (r.Idioma || '').toLowerCase(), ri = r.Requisitos_Idioma || '';
  const checks = [];
  if (/ingl/.test(id) || (/mixto/.test(id) && /ingl|english|ielts|toefl/i.test(ri))) checks.push(['en', 'inglés', nivelExigido(ri) ?? (tier.t === 'elite' ? 4 : 3), nivelExigido(ri) == null]);
  if (/franc/.test(id)) checks.push(['fr', 'francés', 3, true]);
  if (/italian/.test(id)) checks.push(['it', 'italiano', /B1/.test(ri) ? 2 : 3, !/B1|B2|C1/.test(ri)]);
  if (/castellano/.test(id)) checks.push(['es', 'castellano', 3, true]);
  for (const [k, n, lv, est] of checks) {
    const g = lv - (P[k] || 0);
    if (g <= 0) out.push([1, `Idioma: ${n} ${LVN[lv]}${est ? ' (nivel estimado)' : ''}, lo tienes`]);
    else if (g === 1) { s -= 20; out.push([-1, `Idioma: piden ${n} ${LVN[lv]}${est ? ' (estimado)' : ''} y tienes ${LVN[P[k] || 0]}: certifícalo antes del cierre`]); }
    else { cap = Math.min(cap, 10); out.push([-1, `Idioma: piden ${n} ${LVN[lv]}${est ? ' (estimado)' : ''} y tienes ${LVN[P[k] || 0]}`]); }
  }
  if (/^exigido/i.test(r.GRE_GMAT || '') && !P.gre) { s -= 15; out.push([-1, 'Exige GRE/GMAT y no lo tienes']); }
  else if (/^recomendado/i.test(r.GRE_GMAT || '') && !P.gre) { s -= 4; out.push([-1, 'Recomiendan GRE/GMAT']); }
  const nc = (/(\d)\s*(cartas|letters|referen)/i.exec(r.Cartas_Recomendacion || '') || /^(\d)\b/.exec(r.Cartas_Recomendacion || '') || [])[1];
  if (nc && +nc > P.cartas) { s -= 10; out.push([-1, `Piden ${nc} cartas y tienes ${P.cartas}`]); }
  if (dudoso(r)) { s -= 15; out.push([-1, 'Acceso desde Matemáticas dudoso (ver Observaciones)']); }
  const quant = r.Rama === '3' || r.Rama === '4' || /estad|datos|data|machine|actuar|probab|stoch|econometr/i.test(r.Subrama + ' ' + r.Nombre_Master);
  if (quant && P.est >= 8.5) { s += 5; out.push([1, 'Buena media en Estadística y Probabilidad']); }
  else if (quant && P.est < 6.5) { s -= 6; out.push([-1, 'Media baja en Estadística y Probabilidad para este perfil']); }
  if (['2', '5'].includes(r.Rama) || /programm|programaci/i.test(r.Prerrequisitos_Especificos || '')) {
    if (P.prog >= 18) { s += 3; out.push([1, 'Base sólida de programación']); }
    else if (P.prog < 6) { s -= 8; out.push([-1, 'Poca programación acreditada para este máster']); }
  }
  const w = tier.t === 'elite' ? 1.4 : tier.t === 'select' ? 1.15 : 0.8;
  const mer = [['inv', 7, 'Experiencia investigadora'], ['pub', 5, 'Publicaciones o pósters'], ['prac', r.Rama === '3' || r.Rama === '2' ? 5 : 3, 'Prácticas relevantes'], ['prem', 4, 'Premios, olimpiadas o matrículas de honor'], ['erasmus', 2, 'Estancia internacional']];
  for (const [k, v, l] of mer) if (P[k]) { const add = Math.round(v * w); s += add; out.push([1, `${l} (+${add})`]); }
  s = Math.round(Math.max(3, Math.min(95, Math.min(s, cap))));
  const cat = s >= 70 ? ['Alta', 'ok'] : s >= 45 ? ['Media', 'mid'] : s >= 20 ? ['Baja', 'low'] : ['Muy baja', 'bad'];
  return { v: s, cat: cat[0], cls: cat[1], tier, out };
}
const VIAB = new WeakMap();
const viab = r => { let x = VIAB.get(r); if (!x || x.gen !== P._gen) { x = viabilidad(r); x.gen = P._gen; VIAB.set(r, x); } return x; };
P._gen = 1;
function renderPerfil() {
  const lv = id => `<select id="pf_${id}">${LVN.map((l, i) => `<option value="${i}">${l}${i === 5 && id === 'es' ? ' / nativo' : ''}</option>`).join('')}</select>`;
  $('#pBody').innerHTML = `
    <p class="hint">Se guarda solo en este navegador: no se sube al repositorio. La viabilidad es una <b>estimación orientativa</b>: no hay datos públicos de tasas de admisión, así que la competitividad se aproxima por el tipo de centro.</p>
    <div class="pgrid">
      <label>Nota media del grado (0-10)<input type="number" id="pf_nota" min="5" max="10" step="0.05"></label>
      <label>Media en Estadística y Probabilidad<input type="number" id="pf_est" min="0" max="10" step="0.05"></label>
      <label>ECTS de programación<input type="number" id="pf_prog" min="0" max="120" step="1"></label>
      <label>Cartas de recomendación que puedes conseguir<input type="number" id="pf_cartas" min="0" max="5" step="1"></label>
      <label>Inglés (certificado)${lv('en')}</label><label>Castellano${lv('es')}</label>
      <label>Francés${lv('fr')}</label><label>Italiano${lv('it')}</label>
      <label>Alemán${lv('de')}</label><label>Portugués${lv('pt')}</label>
    </div>
    <h3 style="margin:18px 0 8px">Méritos</h3>
    <div class="toggles">
      <label class="sw"><input type="checkbox" id="pf_gre"><span></span>Tengo GRE o GMAT</label>
      <label class="sw"><input type="checkbox" id="pf_inv"><span></span>Experiencia investigadora (beca de colaboración, TFG de investigación, JAE Intro…)</label>
      <label class="sw"><input type="checkbox" id="pf_pub"><span></span>Publicaciones o pósters</label>
      <label class="sw"><input type="checkbox" id="pf_prac"><span></span>Prácticas o experiencia relevante</label>
      <label class="sw"><input type="checkbox" id="pf_prem"><span></span>Premios, olimpiadas o matrículas de honor</label>
      <label class="sw"><input type="checkbox" id="pf_erasmus"><span></span>Erasmus o estancia internacional</label>
    </div>
    <p class="hint" style="margin-top:16px">Cómo se calcula: parte de 55 y suma o resta según la distancia entre tu media y la habitual del centro (≈8,5 muy selectivo, ≈7,5 selectivo, ≈6,5 estándar). Si no llegas a una nota mínima publicada o te faltan dos niveles de idioma, queda por debajo de 10. Resta por GRE exigido, cartas que faltan, acceso dudoso o poca base de estadística o programación; los méritos suman más en centros selectivos. Alta ≥ 70 · Media 45-69 · Baja 20-44 · Muy baja &lt; 20.</p>
    <p><button class="btn" id="pfReset">Restablecer valores de ejemplo</button></p>`;
  for (const k of Object.keys(PDEF)) { const el = $('#pf_' + k); if (!el) continue; if (el.type === 'checkbox') el.checked = !!P[k]; else el.value = P[k]; }
}
function savePerfil() {
  for (const k of Object.keys(PDEF)) { const el = $('#pf_' + k); if (!el) continue; P[k] = el.type === 'checkbox' ? el.checked : +el.value; }
  P.set = true; P._gen++; store.set('perfil', P);
  if (S.view === 'grafico') renderChart(); else if (S.view === 'explorar') renderList(); else if (S.view === 'comparar') renderCmp();
  if ($('#drawer').classList.contains('open')) openDetail($('#drawer').dataset.key);
  $('#pfBtn').classList.add('on');
}
function openPerfil() { renderPerfil(); $('#perfil').classList.add('open'); $('#perfil').setAttribute('aria-hidden', 'false'); $('#scrim').hidden = false; }
function closePerfil() { $('#perfil').classList.remove('open'); $('#perfil').setAttribute('aria-hidden', 'true'); if (!$('#drawer').classList.contains('open')) $('#scrim').hidden = true; }
$('#pfBtn').addEventListener('click', openPerfil);
if (P.set) $('#pfBtn').classList.add('on');
$('#pClose').addEventListener('click', closePerfil);
$('#pBody').addEventListener('change', savePerfil);
$('#pBody').addEventListener('click', e => { if (e.target.id === 'pfReset') { P = Object.assign({}, PDEF, { _gen: P._gen + 1 }); store.set('perfil', P); renderPerfil(); savePerfil(); } });
$('#scrim').addEventListener('click', closePerfil);
document.addEventListener('keydown', e => { if (e.key === 'Escape') closePerfil(); });
const viabTag = r => { const x = viab(r); return `<span class="vtag ${x.cls}" title="Viabilidad estimada según tu perfil">Viabilidad ${x.v} · ${x.cat}</span>`; };

/* ---------- gráfico de dispersión ---------- */
const nu = v => v === '' || v == null || isNaN(+v) ? null : +v;
const GEOC = window.GEO_CIUDADES || {}, GEOCAP = window.GEO_CAPITALES || {}, ORIG = window.GEO_ORIGENES || [];
let origen = store.get('origen', null) || (() => { const m = ORIG.find(o => o[0] === 'Madrid'); return m ? { n: 'Madrid', lat: m[1], lon: m[2] } : { n: 'Madrid', lat: 40.4165, lon: -3.7026 }; })();
function lugar(r) {
  const g = GEOC[r.Ciudad + '|' + r.Pais];
  if (g && g.online) return { online: true };
  if (g) return { ...g, aprox: false };
  const p = (r.Pais.match(/^Multipaís \(([^,)]+)/) || [])[1] || r.Pais, c = GEOCAP[p.trim()];
  return c ? { ...c, aprox: true } : null;
}
function km(a, b) { const R = 6371, rad = x => x * Math.PI / 180, dLa = rad(b.lat - a.lat), dLo = rad(b.lon - a.lon); const h = Math.sin(dLa / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLo / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); }
const costeTotal = r => { const p = nu(r.Precio_UE_EUR_num), v = nu(r.Coste_Vida_Mensual_EUR_aprox), e = nu(r.Duracion_ECTS); return p == null || v == null || !e ? null : p + v * 12 * e / 60; };
const salMed = r => { const a = nu(r.Salario_Junior_Min_EUR), b = nu(r.Salario_Junior_Max_EUR); return a == null || b == null ? null : (a + b) / 2; };
const METRICS = {
  viab: { s: 'Viabilidad', l: 'Viabilidad de admisión según tu perfil', u: '/100', f: r => viab(r).v, b: 1, est: 1 },
  coste: { s: 'Coste total (est.)', l: 'Coste total estimado (matrícula UE + vida)', u: '€', f: costeTotal, b: -1, est: 1, log: 1 },
  precio: { s: 'Precio UE', l: 'Precio total UE', u: '€', f: r => nu(r.Precio_UE_EUR_num), b: -1, log: 1 },
  precio_nue: { s: 'Precio no UE', l: 'Precio total no UE', u: '€', f: r => nu(r.Precio_NonUE_EUR_num), b: -1, log: 1 },
  salario: { s: 'Salario junior (est.)', l: 'Salario junior estimado (medio)', u: '€/año', f: salMed, b: 1, est: 1 },
  vida: { s: 'Vida/mes (est.)', l: 'Coste de vida mensual estimado', u: '€/mes', f: r => nu(r.Coste_Vida_Mensual_EUR_aprox), b: -1, est: 1 },
  recup: { s: 'Años de salario (est.)', l: 'Años de salario para pagar el coste total', u: 'años', f: r => { const c = costeTotal(r), s = salMed(r); return c == null || !s ? null : c / s; }, b: -1, est: 1, log: 1 },
  dist: { s: 'Distancia', l: 'Distancia en línea recta', u: 'km', f: r => { const g = lugar(r); return !g || g.online ? null : km(origen, g); }, b: -1, log: 1 },
  ects: { s: 'ECTS', l: 'Duración', u: 'ECTS', f: r => nu(r.Duracion_ECTS), b: 0 },
  dias: { s: 'Días al cierre', l: 'Días hasta el cierre 2027-28', u: 'días', f: r => { const d = daysTo(r.Plazo_Cierre_ISO); return d == null || d < 0 ? null : d; }, b: 0, log: 1 },
  ia: { s: 'Impacto IA', l: 'Impacto de la IA (1 bajo · 3 alto)', u: '', f: r => ({ Bajo: 1, Medio: 2, Alto: 3 }[r.Impacto_IA] ?? null), b: -1, cat: ['', 'Bajo', 'Medio', 'Alto'] }
};
const G = Object.assign({ x: 'coste', y: 'salario', c: 'rama', log: false, fav: true }, store.get('graf', {}));
const hidden = new Set();
const PAL = ['var(--r1)', 'var(--r2)', 'var(--r3)', 'var(--r4)', 'var(--r5)', 'var(--r6)', 'oklch(60% .02 260)'];
function colorer(list) {
  if (G.c === 'rama') return { key: r => r.Rama, groups: ['1', '2', '3', '4', '5', '6'].map(k => [k, RAMAS[k], `var(--r${k})`]) };
  if (G.c === 'ia') return { key: r => r.Impacto_IA, groups: [['Bajo', 'IA: bajo', 'var(--ok)'], ['Medio', 'IA: medio', 'var(--warn)'], ['Alto', 'IA: alto', 'var(--bad)']] };
  if (G.c === 'car') return { key: r => r.Caracter, groups: [['Publica', 'Pública', 'var(--r1)'], ['Privada', 'Privada', 'var(--r5)']] };
  if (G.c === 'idioma') return { key: r => langGroup(r.Idioma), groups: LANGS.map((l, i) => [l, l, PAL[i]]) };
  const cnt = {}; list.forEach(r => cnt[r.Pais] = (cnt[r.Pais] || 0) + 1);
  const top = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a]).slice(0, 6);
  return { key: r => top.includes(r.Pais) ? r.Pais : 'Otros', groups: [...top.map((p, i) => [p, p, PAL[i]]), ['Otros', 'Otros países', PAL[6]]] };
}
function fmtV(m, v) {
  if (v == null) return '—';
  if (m.cat) return m.cat[Math.round(v)] || v;
  if (m.u === '€' || m.u === '€/año' || m.u === '€/mes') return (v === 0 && m.u === '€' ? 'Gratis' : nf.format(Math.round(v)) + ' ' + m.u);
  if (m.u === 'años') return v.toLocaleString('es-ES', { maximumFractionDigits: 1 }) + ' años';
  return nf.format(Math.round(v)) + (m.u ? ' ' + m.u : '');
}
const tickFmt = v => v >= 1e6 ? (v / 1e6).toLocaleString('es-ES', { maximumFractionDigits: 1 }) + ' M' : v >= 1e3 ? (v / 1e3).toLocaleString('es-ES', { maximumFractionDigits: 1 }) + ' k' : v.toLocaleString('es-ES', { maximumFractionDigits: 1 });
function scale(vals, m, a, b) {
  const lg = G.log && m.log, tf = v => lg ? Math.log10(v + 1) : v;
  let lo = Math.min(...vals), hi = Math.max(...vals);
  if (m.cat) { lo = 0.5; hi = 3.5; }
  if (lo === hi) { lo -= 1; hi += 1; }
  let tl = tf(lo), th = tf(hi); const pad = (th - tl) * 0.04; if (!m.cat) { tl -= pad; th += pad; if (!lg && lo >= 0 && tl < 0) tl = Math.min(0, tl); }
  const s = v => a + (tf(v) - tl) / (th - tl) * (b - a);
  let ticks;
  if (m.cat) ticks = [1, 2, 3];
  else if (lg) { ticks = [0]; for (let p = 1; p <= 1e7; p *= 10) for (const k of [1, 2, 5]) { const t = p * k; if (t >= lo && t <= hi * 1.05) ticks.push(t); } if (ticks.length > 8) ticks = ticks.filter(t => t === 0 || /^1/.test(String(t))); }
  else { const span = hi - lo, st = Math.pow(10, Math.floor(Math.log10(span / 5))), step = [1, 2, 2.5, 5, 10].map(k => k * st).find(x => span / x <= 6); ticks = []; for (let t = Math.ceil(lo / step) * step; t <= hi; t += step) ticks.push(+t.toFixed(6)); }
  return { s, ticks, tf, lg };
}
function hash(k) { let h = 0; for (let i = 0; i < k.length; i++) h = (h * 31 + k.charCodeAt(i)) | 0; return h; }
function renderChart() {
  if (!$('#g_x').options.length) {
    const opts = Object.entries(METRICS).map(([k, m]) => `<option value="${k}">${esc(m.l)}${m.est ? ' (est.)' : ''}</option>`).join('');
    $('#g_x').innerHTML = opts; $('#g_y').innerHTML = opts;
    $('#g_o').innerHTML = (origen.custom ? `<option value="__mi">Mi ubicación</option>` : '') + ORIG.map(o => `<option>${esc(o[0])}</option>`).join('');
  }
  $('#g_x').value = G.x; $('#g_y').value = G.y; $('#g_c').value = G.c; $('#g_log').checked = G.log; $('#g_fav').checked = G.fav;
  $('#g_o').value = origen.custom ? '__mi' : origen.n;
  const mx = METRICS[G.x], my = METRICS[G.y], list = filtered(), col = colorer(list);
  const pts = [], miss = { n: 0 };
  for (const r of list) { const x = mx.f(r), y = my.f(r); if (x == null || y == null) { miss.n++; continue; } pts.push({ r, x, y, g: col.key(r), k: keyOf(r) }); }
  const vis = pts.filter(p => !hidden.has(p.g));
  const fig = $('#chart'), W = Math.max(320, fig.clientWidth - 12), H = Math.round(Math.min(600, Math.max(320, W * 0.6)));
  const narrow = W < 560, M = { l: narrow ? 62 : 70, r: 12, t: 14, b: 46 };
    const lab = (m, axis) => esc(narrow ? m.s : m.l) + (m.u && !narrow ? ' (' + esc(m.u) + ')' : '') + (m.b ? (axis === 'x' ? (m.b < 0 ? '  ← mejor' : '  mejor →') : (m.b > 0 ? '  mejor →' : '  ← mejor')) : '');
  const tip = $('#ctip');
  if (!vis.length) { fig.innerHTML = '<div class="empty" style="margin:6px">No hay programas con datos en los dos ejes elegidos. Cambia los ejes o los filtros.</div>'; fig.appendChild(tip); }
  else {
    const SX = scale(vis.map(p => p.x), mx, M.l, W - M.r), SY = scale(vis.map(p => p.y), my, H - M.b, M.t);
    const med = a => { const s = [...a].sort((x, y) => x - y), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };
    const mxv = med(vis.map(p => p.x)), myv = med(vis.map(p => p.y)), cx = SX.s(mxv), cy = SY.s(myv);
    let zone = '';
    if (mx.b && my.b) {
      const x0 = mx.b < 0 ? M.l : cx, x1 = mx.b < 0 ? cx : W - M.r, y0 = my.b > 0 ? M.t : cy, y1 = my.b > 0 ? cy : H - M.b;
      zone = `<rect class="zone" x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}"/><text class="zlabel" x="${mx.b < 0 ? M.l + 8 : W - M.r - 8}" y="${my.b > 0 ? M.t + 16 : H - M.b - 8}" text-anchor="${mx.b < 0 ? 'start' : 'end'}">Zona más favorable</text>`;
    }
    const gmap = Object.fromEntries(col.groups.map(g => [g[0], g[2]]));
    const order = [...vis].sort((a, b) => (S.favs.has(a.k) ? 1 : 0) - (S.favs.has(b.k) ? 1 : 0));
    const circles = order.map((p, i) => { const h = hash(p.k), jx = ((h & 255) / 255 - .5) * 5, jy = (((h >> 8) & 255) / 255 - .5) * 5, fv = G.fav && S.favs.has(p.k);
      return `<circle class="pt${fv ? ' fav' : ''}" data-i="${vis.indexOf(p)}" cx="${(SX.s(p.x) + jx).toFixed(1)}" cy="${(SY.s(p.y) + jy).toFixed(1)}" r="${fv ? 7 : W < 500 ? 4.5 : 5.5}" fill="${gmap[p.g] || PAL[6]}"/>`; }).join('');
    fig.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Gráfico de dispersión: ${esc(mx.l)} frente a ${esc(my.l)}">
      <g class="grid">${SX.ticks.map(t => `<line x1="${SX.s(t)}" x2="${SX.s(t)}" y1="${M.t}" y2="${H - M.b}"/>`).join('')}${SY.ticks.map(t => `<line y1="${SY.s(t)}" y2="${SY.s(t)}" x1="${M.l}" x2="${W - M.r}"/>`).join('')}</g>
      ${zone}<line class="med" x1="${cx}" x2="${cx}" y1="${M.t}" y2="${H - M.b}"/><line class="med" y1="${cy}" y2="${cy}" x1="${M.l}" x2="${W - M.r}"/>
      <g class="axis">${SX.ticks.map(t => `<text x="${SX.s(t)}" y="${H - M.b + 16}" text-anchor="middle">${esc(mx.cat ? mx.cat[t] : tickFmt(t))}</text>`).join('')}${SY.ticks.map(t => `<text x="${M.l - 6}" y="${SY.s(t) + 4}" text-anchor="end">${esc(my.cat ? my.cat[t] : tickFmt(t))}</text>`).join('')}</g>
      <text class="alabel" x="${(M.l + W - M.r) / 2}" y="${H - 8}" text-anchor="middle">${lab(mx, 'x')}</text>
      <text class="alabel" transform="translate(14 ${(M.t + H - M.b) / 2}) rotate(-90)" text-anchor="middle">${lab(my, 'y')}</text>
      ${circles}</svg>`;
    fig.appendChild(tip);
    fig.onmousemove = e => { const c = e.target.closest('circle.pt'); if (!c) { tip.hidden = true; return; } const p = vis[+c.dataset.i], r = p.r, g = G.x === 'dist' || G.y === 'dist' ? lugar(r) : null;
      tip.innerHTML = `<b>${esc(r.Nombre_Master)}</b>${esc(r.Universidad)} · ${esc(r.Pais)}<br>${esc(mx.l)}: <b style="display:inline">${esc(fmtV(mx, p.x))}</b><br>${esc(my.l)}: <b style="display:inline">${esc(fmtV(my, p.y))}</b>${g && g.aprox ? '<br><i>Distancia aproximada (capital del país)</i>' : g ? `<br>Sede tomada: ${esc(g.n)}` : ''}`;
      tip.hidden = false; const fr = fig.getBoundingClientRect(); let x = e.clientX - fr.left + 14, y = e.clientY - fr.top + 14; if (x + 300 > fr.width) x = e.clientX - fr.left - 300; tip.style.left = Math.max(4, x) + 'px'; tip.style.top = y + 'px'; };
    fig.onmouseleave = () => tip.hidden = true;
    fig.onclick = e => { const c = e.target.closest('circle.pt'); if (c) openDetail(vis[+c.dataset.i].k); };
    // mejores: percentil en dirección favorable, distancia a la esquina ideal
    if (mx.b && my.b) {
      const rank = (arr, v, dir) => { const below = arr.filter(a => dir > 0 ? a < v : a > v).length; return below / Math.max(1, arr.length - 1); };
      const xs = vis.map(p => p.x), ys = vis.map(p => p.y);
      const sc = vis.map(p => ({ p, d: Math.hypot(1 - rank(xs, p.x, mx.b), 1 - rank(ys, p.y, my.b)) })).sort((a, b) => a.d - b.d).slice(0, 10);
      $('#bestWrap').hidden = false;
      $('#bestTitle').textContent = 'Los 10 más cerca de la zona favorable';
      $('#bestList').innerHTML = sc.map(({ p }) => `<li data-key="${esc(p.k)}"><div><b>${esc(p.r.Nombre_Master)}</b><br><span>${esc(p.r.Universidad)} · ${esc(p.r.Pais)}${dudoso(p.r) ? ' · dudoso' : ''}</span></div><div class="v">${esc(fmtV(mx, p.x))}<br>${esc(fmtV(my, p.y))}</div></li>`).join('');
    } else $('#bestWrap').hidden = true;
  }
  $('#cLegend').innerHTML = col.groups.map(([k, l, c]) => `<button data-g="${esc(k)}" aria-pressed="${!hidden.has(k)}"><i style="background:${c}"></i>${esc(l)} <small class="muted">${pts.filter(p => p.g === k).length}</small></button>`).join('');
  const est = [mx, my].some(m => m.est), aprox = (G.x === 'dist' || G.y === 'dist') ? vis.filter(p => { const g = lugar(p.r); return g && g.aprox; }).length : 0;
  $('#chartNote').innerHTML = `${nf.format(vis.length)} programas en el gráfico${miss.n ? ` · ${nf.format(miss.n)} no aparecen porque les falta el dato de algún eje` : ''}${G.x === 'dist' || G.y === 'dist' ? ` · distancia desde ${esc(origen.n)} hasta la primera sede citada; los online no aparecen${aprox ? ` y ${aprox} usan la capital del país (sede no reconocida)` : ''}` : ''}. ${est ? 'Salarios y coste de vida son <b>estimaciones orientativas</b>, no datos verificados; el coste total suma la matrícula UE y 12 meses de vida por cada 60 ECTS. ' : ''}${G.x === 'viab' || G.y === 'viab' ? `La viabilidad es una estimación a partir de tu perfil${P.set ? '' : ' (ahora con <b>valores de ejemplo</b>: rellénalo en «Mi perfil»)'}. ` : ''}Las líneas discontinuas marcan la mediana. Pasa el ratón por un punto para ver el programa y pulsa para abrir su ficha.`;
}
['g_x', 'g_y', 'g_c'].forEach(id => $('#' + id).addEventListener('change', e => { G[id.slice(2)] = e.target.value; if (id === 'g_c') hidden.clear(); store.set('graf', G); renderChart(); }));
$('#g_log').addEventListener('change', e => { G.log = e.target.checked; store.set('graf', G); renderChart(); });
$('#g_fav').addEventListener('change', e => { G.fav = e.target.checked; store.set('graf', G); renderChart(); });
$('#g_o').addEventListener('change', e => { if (e.target.value === '__mi') return; const o = ORIG.find(x => x[0] === e.target.value); if (o) { origen = { n: o[0], lat: o[1], lon: o[2] }; store.set('origen', origen); $('#g_x').innerHTML = ''; renderChart(); } });
$('#g_geo').addEventListener('click', () => {
  if (!navigator.geolocation) { toast('Tu navegador no permite obtener la ubicación.'); return; }
  navigator.geolocation.getCurrentPosition(p => { origen = { n: 'tu ubicación', lat: p.coords.latitude, lon: p.coords.longitude, custom: true }; store.set('origen', origen); $('#g_x').innerHTML = ''; renderChart(); toast('Distancias calculadas desde tu ubicación'); }, () => toast('No se pudo obtener tu ubicación.'));
});
$('#cLegend').addEventListener('click', e => { const b = e.target.closest('[data-g]'); if (!b) return; const g = b.dataset.g; hidden.has(g) ? hidden.delete(g) : hidden.add(g); renderChart(); });
$('#bestList').addEventListener('click', e => { const li = e.target.closest('[data-key]'); if (li) openDetail(li.dataset.key); });
let rzT; window.addEventListener('resize', () => { clearTimeout(rzT); rzT = setTimeout(() => { if (S.view === 'grafico') renderChart(); }, 150); });

/* ---------- navegación ---------- */
function go(v) {
  S.view = v;
  $$('.tabs [role=tab]').forEach(b => b.setAttribute('aria-selected', b.dataset.view === v));
  $$('.view').forEach(s => s.hidden = s.id !== 'v_' + v);
  const ex = document.querySelector('#v_' + v + ' .explore'); if (ex && $('#rail').parentNode !== ex) ex.prepend($('#rail'));
  if (v === 'explorar') renderExplore(); if (v === 'plazos') renderPlazos(); if (v === 'grafico') { renderFilters(); renderChart(); } if (v === 'comparar') renderCmp(); if (v === 'cobertura') renderCob(); if (v === 'novedades') renderNews();
  history.replaceState(null, '', '#' + v); window.scrollTo(0, 0);
}
$$('.tabs [role=tab]').forEach(b => b.addEventListener('click', () => { if (!S.rows.length) return; go(b.dataset.view); }));
function renderAll() { updateNewBadge(); refreshMarks(''); go(S.view === 'conectar' ? 'explorar' : S.view); }

/* ---------- error de carga ---------- */
function showConnect(msg) {
  $$('.view').forEach(s => s.hidden = s.id !== 'v_conectar'); S.view = 'conectar';
  $('#errMsg').textContent = msg || '';
}
$('#live').addEventListener('click', () => { if (S.source !== 'file') checkRemote(true); });
$('#retryBtn').addEventListener('click', () => { $('#errMsg').textContent = 'Reintentando…'; checkRemote(true).then(() => { if (S.rows.length) startPolling(); }); });
$('#csvFile').addEventListener('change', async e => {
  const f = e.target.files[0]; if (!f) return;
  clearInterval(pollTimer); ingest(await f.text(), '', null); S.source = 'file'; setLive(''); $('#liveTxt').textContent = 'CSV local · ' + f.name; renderAll();
});

/* ---------- tema y toast ---------- */
const applyTheme = t => { if (t) document.documentElement.dataset.theme = t; else delete document.documentElement.dataset.theme; };
applyTheme(store.get('theme', ''));
$('#themeBtn').addEventListener('click', () => {
  const dark = matchMedia('(prefers-color-scheme: dark)').matches, cur = document.documentElement.dataset.theme || (dark ? 'dark' : 'light');
  const nx = cur === 'dark' ? 'light' : 'dark'; applyTheme(nx); store.set('theme', nx);
});
let tT; function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('show'); clearTimeout(tT); tT = setTimeout(() => t.classList.remove('show'), 3200); }

/* ---------- arranque ---------- */
const hv = location.hash.slice(1); if (['explorar', 'grafico', 'plazos', 'comparar', 'cobertura', 'novedades'].includes(hv)) S.view = hv;
$$('.view').forEach(s => s.hidden = true); setLive('busy', 'Cargando…');
checkRemote(true).then(() => { if (S.rows.length) startPolling(); });
})();
