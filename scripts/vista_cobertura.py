#!/usr/bin/env python3
"""Añade al artefacto la pestaña «Cobertura» (mapa de Europa con los países investigados).
Se ejecuta UNA sola vez sobre docs/artefacto/index.html. Después, el refresco diario lo hace
scripts/refrescar_artefacto.py (instantánea CSV, shortlist y progreso).
Uso: python3 scripts/vista_cobertura.py docs/artefacto/index.html scripts/europa.json"""
import sys

dst, geo = sys.argv[1], sys.argv[2]
h = open(dst, encoding="utf-8").read()
if 'id="v_cobertura"' in h:
    raise SystemExit("La vista de cobertura ya está en la página")

def rep(old, new):
    global h
    n = h.count(old)
    if n != 1:
        raise SystemExit(f"Esperaba 1 aparición y hay {n}: {old[:80]!r}")
    h = h.replace(old, new)

CSS = """
.eumap{position:relative;border:1px solid var(--line);border-radius:12px;background:var(--bg);aspect-ratio:800/720;max-width:760px}
.eumap svg{display:block;width:100%;height:100%}
.eumap path.c{stroke:var(--bg);stroke-width:.7;cursor:pointer;transition:opacity .15s}
.eumap path.c:hover,.eumap path.c.sel{stroke:var(--ink);stroke-width:1.4}
.eumap path.bg{fill:light-dark(#eef0f4,#151726);stroke:var(--bg);stroke-width:.5}
.eumap circle{stroke:var(--bg);stroke-width:1.2;cursor:pointer}
.st-completado{--f:var(--acc)}.st-en_curso{--f:var(--mid)}.st-pendiente{--f:light-dark(#bcc1d0,#4b5280)}
.cobstats{display:flex;flex-wrap:wrap;gap:10px 28px;margin:6px 0 14px}
.cobstats div{font-size:13px;color:var(--mute)}.cobstats b{display:block;font-family:Spectral,serif;font-size:28px;color:var(--ink);font-weight:600;line-height:1.1}
.coblist{list-style:none;margin:0;padding:0;font-size:14px;max-height:640px;overflow:auto}
.coblist li{display:grid;grid-template-columns:12px 1fr auto;gap:10px;align-items:center;padding:7px 4px;border-bottom:1px solid var(--line);cursor:pointer}
.coblist li.sel{background:var(--bg2)}
.coblist .sw{width:12px;height:12px;border-radius:3px;background:var(--f)}
.coblist small{white-space:nowrap}
.coblist .pm{grid-column:2/-1;height:4px;border-radius:2px;background:var(--bg2);overflow:hidden}.coblist .pm i{display:block;height:100%;background:var(--mid)}
"""
rep(".empty{padding:28px;", CSS.strip() + "\n.empty{padding:28px;")

rep('  <a href="#datos" data-t="datos">Datos y sincronización</a>',
    '  <a href="#cobertura" data-t="cobertura">Cobertura<b id="c_cob"></b></a>\n  <a href="#datos" data-t="datos">Datos y sincronización</a>')

SECTION = """<section class="view" id="v_cobertura">
  <h2>Países investigados a fondo</h2>
  <p class="lede">Cada noche se revisan, una a una, todas las universidades de un país, siguiendo el censo oficial. Un país aparece como <b>completado</b> cuando se han revisado todas sus universidades, incluidas las que no tienen ningún máster de interés. Pulsa un país para ver su detalle.</p>
  <div class="cobstats" id="cobStats"></div>
  <div class="two">
    <div>
      <div class="legend"><span><span class="dot st-completado" style="background:var(--f)"></span> Completado</span><span><span class="dot st-en_curso" style="background:var(--f)"></span> En curso</span><span><span class="dot st-pendiente" style="background:var(--f)"></span> Pendiente</span><span><span class="dot" style="background:light-dark(#eef0f4,#151726);border:1px solid var(--line)"></span> Fuera del alcance</span></div>
      <div class="eumap" id="eumap"><svg id="euSvg" role="img" aria-label="Mapa de Europa con el estado de la investigación por país"></svg><div class="tip" id="euTip"></div></div>
      <p class="hint" id="cobNote"></p>
    </div>
    <div class="panel">
      <div id="cobSel" style="margin-bottom:14px"><p class="mute" style="margin:0">Pulsa un país en el mapa o en la lista.</p></div>
      <h3 style="margin-bottom:8px">Orden de la investigación</h3>
      <ul class="coblist" id="cobList"></ul>
    </div>
  </div>
</section>

<section class="view" id="v_datos">"""
rep('<section class="view" id="v_datos">', SECTION)

geojson = open(geo, encoding="utf-8").read().strip()
assert "</script" not in geojson.lower()
PROG = """<script type="application/json" id="progreso">{}</script>
<script type="application/json" id="europa">""" + geojson + """</script>
<script type="text/plain" id="snap">"""
rep('<script type="text/plain" id="snap">', PROG)

JS = r"""
/* ---------- cobertura por país ---------- */
const COB={sel:null,geo:null,prog:null};
const COB_LBL={completado:'Completado',en_curso:'En curso',pendiente:'Pendiente'};
function cobData(){
  if(!COB.geo){try{COB.geo=JSON.parse(document.getElementById('europa').textContent)}catch(e){COB.geo={w:800,h:720,c:[],bg:'',dots:[]}}}
  if(!COB.prog){try{COB.prog=JSON.parse(document.getElementById('progreso').textContent||'{}')}catch(e){COB.prog={}}}
  const P=COB.prog.paises||[],byN={};
  P.forEach((x,i)=>{byN[x.pais]={...x,orden:i+1}});
  for(const c of COB.geo.c)if(!byN[c.n])byN[c.n]={pais:c.n,estado:'pendiente',orden:99};
  const n=nm=>S.progs.filter(p=>p.pais===nm).length,m=nm=>S.progs.filter(p=>/^Multip/i.test(p.pais)&&p.pais.includes(nm)).length;
  for(const k in byN){byN[k].prog=n(k);byN[k].multi=m(k);if(!COB_LBL[byN[k].estado])byN[k].estado='pendiente'}
  return byN}
function cobPct(x){const c=+x.universidades_censadas,r=+x.universidades_revisadas;return c>0?Math.min(100,Math.round(100*r/c)):null}
function cobLine(x){const pc=cobPct(x);
  return x.estado==='completado'?`${x.universidades_censadas??'?'} universidades revisadas`+(x.fin?` · terminado el ${esc(x.fin)}`:'')
   :x.estado==='en_curso'?`${x.universidades_revisadas??0} de ${x.universidades_censadas??'?'} universidades`+(pc!=null?` (${pc} %)`:'')
   :'Aún sin investigar a fondo'}
function cobDetail(x){
  return `<h3>${esc(x.pais)}</h3><p style="margin:6px 0 4px"><span class="badge" style="color:var(--f)">${COB_LBL[x.estado]}</span></p>
  <p class="hint" style="margin:4px 0">${cobLine(x)}${x.inicio?` · empezado el ${esc(x.inicio)}`:''}</p>
  <p style="margin:6px 0 0;font-size:14px"><b>${x.prog}</b> másteres de este país en la base${x.multi?` y <b>${x.multi}</b> conjuntos con sede aquí`:''}.</p>
  ${x.prog?`<button class="btn sm" style="margin-top:10px" data-cobgo="${esc(x.pais)}">Ver sus másteres en Explorar</button>`:''}`}
function renderCobertura(){
  const by=cobData(),G=COB.geo,svg=$('#euSvg'),L=Object.values(by).sort((a,b)=>a.orden-b.orden||a.pais.localeCompare(b.pais));
  const done=L.filter(x=>x.estado==='completado').length,cur=L.filter(x=>x.estado==='en_curso');
  $('#cobStats').innerHTML=`<div><b>${done} de ${L.length}</b>países completados</div>`+
    (cur.length?`<div><b>${esc(cur[0].pais)}</b>en curso${cobPct(cur[0])!=null?' · '+cobPct(cur[0])+' %':''}</div>`:'')+
    `<div><b>${S.progs.length}</b>másteres en la base</div>`;
  svg.setAttribute('viewBox',`0 0 ${G.w} ${G.h}`);
  svg.innerHTML=`<path class="bg" d="${G.bg}"/>`+G.c.map(c=>{const x=by[c.n];return `<path class="c st-${x.estado}${COB.sel===c.n?' sel':''}" style="fill:var(--f)" d="${c.d}" data-cob="${esc(c.n)}"><title>${esc(c.n)}</title></path>`}).join('')+
    G.dots.map(d=>{const c=G.c.find(c=>c.id===d.id);const x=by[c.n];return `<circle class="st-${x.estado}" style="fill:var(--f)" cx="${d.x}" cy="${d.y}" r="5" data-cob="${esc(c.n)}"/>`}).join('');
  $('#cobList').innerHTML=L.map(x=>`<li class="st-${x.estado}${COB.sel===x.pais?' sel':''}" data-cob="${esc(x.pais)}"><span class="sw"></span><span>${x.orden<99?x.orden+'. ':''}${esc(x.pais)}</span><small class="mute">${x.estado==='en_curso'&&cobPct(x)!=null?cobPct(x)+' %':COB_LBL[x.estado]}</small>${x.estado==='en_curso'&&cobPct(x)!=null?`<span class="pm"><i style="width:${cobPct(x)}%"></i></span>`:''}</li>`).join('');
  $('#cobSel').innerHTML=COB.sel&&by[COB.sel]?`<div class="st-${by[COB.sel].estado}">${cobDetail(by[COB.sel])}</div>`:'<p class="mute" style="margin:0">Pulsa un país en el mapa o en la lista.</p>';
  const a=COB.prog.actualizado;$('#cobNote').textContent=(a?`Progreso actualizado el ${a}. `:'Todavía no hay datos de progreso. ')+(COB.prog.alcance?`Alcance: ${COB.prog.alcance}.`:'');
}
function initCobertura(){
  const box=$('#eumap'),tip=$('#euTip');
  box.addEventListener('mousemove',e=>{const t=e.target.closest('[data-cob]');if(!t){tip.style.display='none';return}
    const x=cobData()[t.dataset.cob];const r=box.getBoundingClientRect();
    tip.innerHTML=`<b>${esc(x.pais)}</b><br>${COB_LBL[x.estado]} · ${cobLine(x)}<br>${x.prog} másteres en la base`;
    tip.style.display='block';tip.style.left=Math.min(e.clientX-r.left+12,r.width-200)+'px';tip.style.top=(e.clientY-r.top+12)+'px'});
  box.addEventListener('mouseleave',()=>{tip.style.display='none'});
  document.addEventListener('click',e=>{const g=e.target.closest('[data-cobgo]');if(g){S.f.pais=g.dataset.cobgo;const s=$('#f_pais');if(s)s.value=g.dataset.cobgo;location.hash='explorar';return}
    const t=e.target.closest('#v_cobertura [data-cob]');if(t){COB.sel=COB.sel===t.dataset.cob?null:t.dataset.cob;renderCobertura()}});
}
"""
rep("const TABS=['explorar','mapa','entrar','falta','comparar','datos'];",
    JS + "const TABS=['explorar','mapa','entrar','falta','comparar','cobertura','datos'];")
rep("({explorar:renderExplorar,mapa:renderMapa,entrar:renderEntrar,falta:renderFalta,comparar:renderComparar,datos:renderDatos})[S.tab]();",
    "({explorar:renderExplorar,mapa:renderMapa,entrar:renderEntrar,falta:renderFalta,comparar:renderComparar,cobertura:renderCobertura,datos:renderDatos})[S.tab]();\n"
    "  try{const pr=JSON.parse(document.getElementById('progreso').textContent||'{}').paises||[];$('#c_cob').textContent=pr.length?pr.filter(x=>x.estado==='completado').length+'/'+pr.length:''}catch(e){}")
rep("route();initAccount();", "initCobertura();route();initAccount();")
open(dst, "w", encoding="utf-8").write(h)
print("OK vista de cobertura", len(h))
