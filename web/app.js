/* Másteres para Matemáticas — web en vivo.
   Lee los datos del repositorio privado miguelbzs/info-master con la API de GitHub y un token de
   solo lectura guardado en este navegador. Comprueba cada minuto si hay commits nuevos en main
   (petición condicional con ETag, no gasta cuota si no hay cambios) y, si los hay, recarga los datos. */
(() => {
'use strict';
const OWNER = 'miguelbzs', REPO = 'info-master', BRANCH = 'main';
const FILES = { base: 'data/BASE_DATOS_MASTERS_EUROPA.csv', short: 'data/shortlist.csv', estado: 'data/progreso/estado.json' };
const POLL_MS = 60_000, POLL_PUBLIC_MS = 120_000; // sin token: 30 consultas/h, dentro del límite de 60/h de la API
const PAGE = 60;

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const safeUrl = u => /^https?:\/\/[^\s"'<>]+$/.test(u || '') ? u : '';
const store = {
  get(k, d) { try { const v = localStorage.getItem('mm_' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('mm_' + k, JSON.stringify(v)); } catch { } },
  del(k) { try { localStorage.removeItem('mm_' + k); } catch { } }
};
let sessionToken = '';
const getToken = () => sessionToken || store.get('token', '');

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
const F0 = { q: '', rama: [], pais: [], idioma: [], precio: 50000, sinprecio: true, plazo: '', car: [], ia: [], mod: [], gratis: false, nodud: false, fav: false, short: false, nuevo: false };
let F = Object.assign({}, F0, store.get('filters', {}));

/* ---------- GitHub ---------- */
async function gh(path, { raw = false, etag = null } = {}) {
  const h = { 'X-GitHub-Api-Version': '2022-11-28', 'Accept': raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json' };
  if (getToken()) h['Authorization'] = 'Bearer ' + getToken();
  if (etag) h['If-None-Match'] = etag;
  const r = await fetch(`https://api.github.com/repos/${OWNER}/${REPO}/${path}`, { headers: h, cache: 'no-store' });
  if (r.status === 304) return { notModified: true };
  if (r.status === 401) { if (!sessionToken) store.del('token'); throw new Error('El token no es válido o ha caducado. Se ha borrado: la web seguirá en modo público.'); }
  if (r.status === 403 && r.headers.get('x-ratelimit-remaining') === '0') throw new Error('Límite de consultas de GitHub alcanzado; se reintentará más tarde. Un token opcional lo evita.');
  if (r.status === 403 || r.status === 404) throw new Error('El token no tiene acceso de lectura a miguelbzs/info-master (revisa «Contents: Read-only» y el repositorio elegido).');
  if (!r.ok) throw new Error('GitHub respondió ' + r.status);
  return { etag: r.headers.get('ETag'), body: raw ? await r.text() : await r.json() };
}
// Sin token, los archivos se leen de raw.githubusercontent.com fijando el commit (sin caché ni límite de la API).
const content = (p, sha) => getToken() ? gh(`contents/${p}?ref=${sha || BRANCH}`, { raw: true }).then(x => x.body)
  : fetch(`https://raw.githubusercontent.com/${OWNER}/${REPO}/${sha || BRANCH}/${p}`, { cache: 'no-store' }).then(r => { if (!r.ok) throw new Error('No se pudo leer ' + p + ' (' + r.status + ')'); return r.text(); });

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
  } catch (e) { setLive('err', 'Error'); toast(e.message); if (!S.rows.length) showConnect(e.message); }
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
function startPolling() { clearInterval(pollTimer); pollTimer = setInterval(() => { if (!document.hidden) checkRemote(); }, getToken() ? POLL_MS : POLL_PUBLIC_MS); }
let lastVis = 0;
document.addEventListener('visibilitychange', () => { if (!document.hidden && S.source === 'github' && Date.now() - lastVis > 30_000) { lastVis = Date.now(); checkRemote(); } });

function setLive(st, txt) {
  const b = $('#live'); b.className = 'live ' + (st || '');
  if (txt) { $('#liveTxt').textContent = txt; return; }
  if (S.source === 'github') { $('#liveTxt').textContent = `En vivo · ${S.commit.slice(0, 7)} · ${ago(S.commitDate)}`; b.title = `Último commit ${new Date(S.commitDate).toLocaleString('es-ES')}. Se comprueba cada ${getToken() ? 'minuto' : '2 minutos'}; pulsa para comprobar ahora.`; }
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
    reciente: (a, b) => (b.Fecha_Verificacion || '').localeCompare(a.Fecha_Verificacion || '')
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
  ['gratis', 'nodud', 'fav', 'short', 'nuevo'].forEach(k => $('#f_' + k).checked = F[k]);
  $('#o_precio').textContent = F.precio >= 50000 ? 'sin límite' : nf.format(F.precio) + ' €';
  const n = Object.keys(F0).filter(k => JSON.stringify(F[k]) !== JSON.stringify(F0[k])).length;
  $('#fCount').hidden = !n; $('#fCount').textContent = n;
  // filtros activos
  const act = [];
  if (F.q) act.push(['q', null, `«${F.q}»`]);
  ['rama', 'pais', 'idioma', 'car', 'ia', 'mod'].forEach(k => F[k].forEach(v => act.push([k, v, k === 'rama' ? RAMAS[v] : v])));
  if (F.precio < 50000) act.push(['precio', null, '≤ ' + nf.format(F.precio) + ' €']);
  if (F.plazo) act.push(['plazo', null, $('#f_plazo').selectedOptions[0].text]);
  ({ gratis: 'Gratis UE', nodud: 'Sin dudosos', fav: 'Favoritos', short: 'Shortlist', nuevo: 'Nuevos' }); ['gratis', 'nodud', 'fav', 'short', 'nuevo'].forEach(k => F[k] && act.push([k, null, { gratis: 'Gratis UE', nodud: 'Sin dudosos', fav: 'Favoritos', short: 'Shortlist', nuevo: 'Nuevos' }[k]]));
  $('#activeF').innerHTML = act.map(([k, v, t]) => `<button class="chip" data-rm="${k}" data-v="${esc(v ?? '')}">${esc(t)} ✕</button>`).join('');
}
function setF(patch) { Object.assign(F, patch); store.set('filters', F); S.shown = PAGE; renderExplore(); if (S.view === 'plazos') renderPlazos(); }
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
['gratis', 'nodud', 'fav', 'short', 'nuevo'].forEach(k => $('#f_' + k).addEventListener('change', e => setF({ [k]: e.target.checked })));
$('#clearF').addEventListener('click', () => setF(JSON.parse(JSON.stringify(F0))));
$('#f_sort').addEventListener('change', e => { S.sort = e.target.value; store.set('sort', S.sort); S.shown = PAGE; renderList(); });
$$('.seg button').forEach(b => b.addEventListener('click', () => { S.lay = b.dataset.lay; store.set('lay', S.lay); renderList(); }));
$('#moreBtn').addEventListener('click', () => { S.shown += PAGE; renderList(); });
$('#openRail').addEventListener('click', () => { $('#rail').classList.add('open'); $('#scrim').hidden = false; });
$('#closeRail').addEventListener('click', closeRail);
function closeRail() { $('#rail').classList.remove('open'); if (!$('#drawer').classList.contains('open')) $('#scrim').hidden = true; }

/* ---------- explorar ---------- */
function renderKPIs(list) {
  const open = S.rows.filter(r => { const d = daysTo(r.Plazo_Cierre_ISO); return d != null && d >= 0 && d <= 30; }).length;
  const paises = new Set(S.rows.map(r => r.Pais)).size;
  const done = S.estado ? S.estado.paises.filter(p => p.estado === 'completado').length : 0;
  $('#kpis').innerHTML = [
    [nf.format(S.rows.length), 'programas en la base'],
    [nf.format(list.length), 'con tus filtros'],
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
    <h3>${esc(r.Nombre_Master)}</h3>
    <div class="tags">
      ${S.newKeys.has(k) ? '<span class="tag new">Nuevo</span>' : ''}
      ${S.short.has(k) ? `<span class="tag sl">Shortlist P${esc(S.short.get(k)['Prioridad(1-3)'])}</span>` : ''}
      <span class="tag r">${esc(r.Subrama || RAMAS[r.Rama] || '')}</span>
      <span class="tag">${esc(r.Ciudad ? r.Ciudad.split(/[,/]/)[0] : '')}${r.Ciudad ? ', ' : ''}${esc(r.Pais)}</span>
      <span class="tag">${esc(r.Idioma)}</span>
      ${r.Duracion_ECTS ? `<span class="tag">${esc(r.Duracion_ECTS)} ECTS</span>` : ''}
      ${dudoso(r) ? '<span class="tag dud" title="Ver motivo en el detalle">Dudoso</span>' : ''}
    </div>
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
    el.innerHTML = `<table><thead><tr><th data-s="uni">Universidad</th><th data-s="nombre">Máster</th><th data-s="pais">País</th><th>Idioma</th><th>ECTS</th><th data-s="precio">Precio UE</th><th data-s="plazo">Cierre</th><th>IA</th><th></th></tr></thead><tbody>${show.map(r => { const k = keyOf(r), d = daysTo(r.Plazo_Cierre_ISO); return `<tr data-key="${esc(k)}" style="--rc:var(--r${esc(r.Rama)})"><td>${esc(r.Universidad)}</td><td><span class="rdot"></span>${esc(r.Nombre_Master)}${dudoso(r) ? ' <span class="tag dud">dudoso</span>' : ''}${S.newKeys.has(k) ? ' <span class="tag new">nuevo</span>' : ''}</td><td>${esc(r.Pais)}</td><td>${esc(r.Idioma)}</td><td class="n">${esc(r.Duracion_ECTS)}</td><td class="n">${eur(r.Precio_UE_EUR_num)}</td><td class="n">${r.Plazo_Cierre_ISO ? esc(r.Plazo_Cierre_ISO) + (d != null && d >= 0 ? ` <small>(${d} d)</small>` : '') : '—'}</td><td>${esc(r.Impacto_IA)}</td><td><button class="icon" data-fav="${esc(k)}" aria-pressed="${S.favs.has(k)}" title="Favorito">${S.favs.has(k) ? '★' : '☆'}</button></td></tr>`; }).join('')}</tbody></table>`;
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
    <div class="tags" style="display:flex;flex-wrap:wrap;gap:5px;--rc:var(--r${esc(r.Rama)})">
      <span class="tag r">${esc(RAMAS[r.Rama] || '')} · ${esc(r.Subrama)}</span>
      ${dudoso(r) ? '<span class="tag dud">Dudoso: motivo en Observaciones</span>' : ''}
      ${S.short.has(k) ? `<span class="tag sl">Shortlist · prioridad ${esc(S.short.get(k)['Prioridad(1-3)'])}</span>` : ''}
      <span class="tag">Fuente: ${esc(r.Fuente_Tipo)}</span><span class="tag">Verificado ${esc(r.Fecha_Verificacion)}</span>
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

/* ---------- navegación ---------- */
function go(v) {
  S.view = v;
  $$('.tabs [role=tab]').forEach(b => b.setAttribute('aria-selected', b.dataset.view === v));
  $$('.view').forEach(s => s.hidden = s.id !== 'v_' + v);
  if (v === 'explorar') renderExplore(); if (v === 'plazos') renderPlazos(); if (v === 'comparar') renderCmp(); if (v === 'cobertura') renderCob(); if (v === 'novedades') renderNews();
  history.replaceState(null, '', '#' + v); window.scrollTo(0, 0);
}
$$('.tabs [role=tab]').forEach(b => b.addEventListener('click', () => { if (!S.rows.length) return; go(b.dataset.view); }));
function renderAll() { updateNewBadge(); refreshMarks(''); go(S.view === 'conectar' ? 'explorar' : S.view); }

/* ---------- conexión ---------- */
function showConnect(msg) {
  $$('.view').forEach(s => s.hidden = s.id !== 'v_conectar'); S.view = 'conectar';
  $('#tokMsg').textContent = msg || ''; $('#tokMsg').className = 'msg' + (msg ? ' err' : '');
}
$('#setBtn').addEventListener('click', () => {
  if (S.view === 'conectar' && S.rows.length) { go('explorar'); return; }
  showConnect(getToken() ? 'Usando tu token: se comprueba cada minuto. Pega otro para cambiarlo.' : 'Modo público: no hace falta token. Si quieres, añade uno para comprobar cada minuto en vez de cada 2.');
  $('#tokMsg').className = 'msg ok';
});
$('#live').addEventListener('click', () => { if (S.source !== 'file') checkRemote(true); });
$('#backBtn').addEventListener('click', () => { if (S.rows.length) go('explorar'); else checkRemote(true); });
$('#tokForm').addEventListener('submit', async e => {
  e.preventDefault();
  const t = $('#tok').value.trim();
  sessionToken = t; if (t && $('#tokRemember').checked) store.set('token', t); else store.del('token');
  $('#tokMsg').className = 'msg'; $('#tokMsg').textContent = 'Conectando…';
  try { S.etag = null; await checkRemote(true); if (S.rows.length) { $('#tok').value = ''; startPolling(); go('explorar'); } }
  catch (err) { $('#tokMsg').className = 'msg err'; $('#tokMsg').textContent = err.message; }
});
$('#csvFile').addEventListener('change', async e => {
  const f = e.target.files[0]; if (!f) return;
  ingest(await f.text(), '', null); S.source = 'file'; setLive('', null); setLive(''); $('#liveTxt').textContent = 'CSV local · ' + f.name; renderAll();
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
const hv = location.hash.slice(1); if (['explorar', 'plazos', 'comparar', 'cobertura', 'novedades'].includes(hv)) S.view = hv;
$$('.view').forEach(s => s.hidden = true); setLive('busy', 'Cargando…');
checkRemote(true).then(() => { if (S.rows.length) startPolling(); });
})();
