#!/usr/bin/env python3
"""Actualiza el artefacto web «Másteres para Matemáticas» (HTML de entrada = versión publicada)
al esquema v2: sustituye la instantánea CSV embebida por data/BASE_DATOS_MASTERS_EUROPA.csv,
adapta el parser (columnas numéricas de precio/salario/ECTS/coste de vida, Plazo_Cierre_ISO,
impacto IA Alto, shortlist) y mantiene el formato antiguo de 17 columnas al importar.
Uso: python3 scripts/actualizar_artefacto.py entrada.html docs/artefacto/index.html <commit>"""
import sys, os, json, csv, html
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from comun import DATA, CONSOLIDADA

src, dst, commit = sys.argv[1], sys.argv[2], sys.argv[3]
h = open(src, encoding="utf-8").read()

def rep(old, new, count=1):
    global h
    n = h.count(old)
    if n != count:
        raise SystemExit(f"Esperaba {count} apariciones y hay {n}: {old[:80]!r}")
    h = h.replace(old, new)

# 1. Instantánea
csvtxt = open(os.path.join(DATA, CONSOLIDADA), encoding="utf-8").read().replace("\r\n", "\n").strip()
assert "</script" not in csvtxt.lower()
a = h.index('<script type="text/plain" id="snap">') + len('<script type="text/plain" id="snap">')
b = h.index("</script>", a)
h = h[:a] + csvtxt + "\n" + h[b:]

# 2. Metadatos y shortlist
sl = list(csv.DictReader(open(os.path.join(DATA, "shortlist.csv"), encoding="utf-8"), delimiter=";"))
short = {(r["Universidad"] + "|" + r["Nombre_Master"]).lower(): {"pr": r["Prioridad(1-3)"], "pl": r["Plazo_Cierre_2027-28"]} for r in sl}
rep("const SNAP_META={commit:'ca3422f59efa5cad25dd8a667dba8bcf30e3fce9',date:'27/11/2026',file:'data/BASE_DATOS_MASTERS_EUROPA.csv'};",
    f"const SNAP_META={{commit:'{commit}',date:'28/11/2026',file:'data/BASE_DATOS_MASTERS_EUROPA.csv'}};\n"
    f"const SHORT={json.dumps(short, ensure_ascii=False)};")
rep("const FX={EUR:1,GBP:1.17,CHF:1.07,SEK:0.088,DKK:0.134};", "const FX={EUR:1,GBP:1.17,CHF:1.07,SEK:0.088,DKK:0.134,NOK:0.085};")

# 3. Colores de impacto IA (Alto)
rep("--ia1:light-dark(#1d2bd8,#8f9bff);--ia2:light-dark(#b4235a,#ff7fae)}",
    "--ia1:light-dark(#1d2bd8,#8f9bff);--ia2:light-dark(#b4235a,#ff7fae);--ia3:light-dark(#a56300,#f0b44c)}")
rep("${p.ia==='Bajo'?'--ia1':'--ia2'}", "${iaV(p)}", 4)
rep("const ramaDot=r=>", "const iaV=p=>p.ia==='Bajo'?'--ia1':p.ia==='Alto'?'--ia3':'--ia2';\nconst ramaDot=r=>")
rep('<label class="f">Impacto de la IA<select id="f_ia"><option value="">Todos</option><option>Bajo</option><option>Medio</option></select></label>',
    '<label class="f">Impacto de la IA<select id="f_ia"><option value="">Todos</option><option>Bajo</option><option>Medio</option><option>Alto</option></select></label>')
rep("<span>◯ con borde: favorito</span></div>",
    '<span><span class="dot" style="background:var(--ia3)"></span> Impacto IA alto: el puesto de entrada típico es muy automatizable</span><span>◯ con borde: favorito</span></div>')
rep("`<span><span class=\"dot\" style=\"background:var(--ia1)\"></span> IA baja</span><span><span class=\"dot\" style=\"background:var(--ia2)\"></span> IA media</span>`",
    "`<span><span class=\"dot\" style=\"background:var(--ia1)\"></span> IA baja</span><span><span class=\"dot\" style=\"background:var(--ia2)\"></span> IA media</span><span><span class=\"dot\" style=\"background:var(--ia3)\"></span> IA alta</span>`")

# 4. Parser v2: convierte cada fila v2 al formato antiguo y guarda los campos numéricos aparte
V2 = r"""
const RAMA_N=['','Core Cuantitativo','IA, Datos y Computación','Finanzas y Riesgos','Bio, Salud y Ciencias','Ingeniería y Sistemas','Híbridos'];
const nint=v=>{const s=String(v||'').replace(/[^\d]/g,'');return s?+s:null};
function fromV2(r){
  if(!('Precio_UE_EUR_num' in r)||!('Rama' in r))return r;
  const np=v=>v&&!/^no publicado/i.test(v)?v:'';
  const acc=[np(r.Requisitos_Acceso),np(r.Prerrequisitos_Especificos)?'Prerrequisitos: '+r.Prerrequisitos_Especificos:''].filter(Boolean).join('; ')||'No publicado';
  const o={...r,'Caracter(Publica/Privada)':r.Caracter,'Rama_Disciplina':`${r.Rama}. ${RAMA_N[+r.Rama]||''} (${r.Subrama})`,
    'Modalidad(Presencial/Online/Hibrido)':r.Modalidad,Idioma:r.Idioma+(r.Idioma_Verificado==='No'&&!/no publicado/i.test(r.Idioma)?' (verificar)':''),
    Nota_Min_Y_ECTS:`Nota: ${(r.Nota_Min||'No publicado').replace(/·/g,',')} · ECTS/acceso: ${acc.replace(/·/g,',')} · GRE/GMAT: ${(r.GRE_GMAT||'No publicado').replace(/·/g,',')}`,
    Precio_UE_EUR:r.Precio_UE_EUR_num?r.Precio_UE_EUR_num+' EUR (total programa)':'No publicado',
    Precio_NonUE_EUR:r.Precio_NonUE_EUR_num?r.Precio_NonUE_EUR_num+' EUR (total programa)':'No publicado',
    Salario_Junior_Estimado:r.Salario_Junior_Min_EUR?`Estimación orientativa (no verificada): ${r.Salario_Junior_Min_EUR}-${r.Salario_Junior_Max_EUR} EUR`:'No publicado',
    'Impacto_IA(Bajo/Medio/Alto)':r.Impacto_IA,Observaciones:(r.Observaciones||'')+(r.Justificacion_IA?' | IA: '+r.Justificacion_IA:'')};
  o.__v2=true;return o}
function applyV2(p){const r=p.raw;if(!r.__v2)return;
  const ects=nint(r.Duracion_ECTS),yrs=ects?Math.max(1,ects/60):1;
  const est=r.Fuente_Tipo!=='Oficial'||/agregador/i.test(r.Precio_Notas||'');
  const mk=v=>{const t=nint(v);if(t==null)return null;const a=t/yrs;return{lo:a,hi:a,eur:a,max:a,est,cur:'EUR',total:t}};
  p.pUE=mk(r.Precio_UE_EUR_num);p.pNO=mk(r.Precio_NonUE_EUR_num);
  p.pUEtxt=r.Precio_UE_EUR_num?`${fmtE(+r.Precio_UE_EUR_num)} en total`:'No publicado';p.pNOtxt=r.Precio_NonUE_EUR_num?`${fmtE(+r.Precio_NonUE_EUR_num)} en total`:'No publicado';
  const lo=nint(r.Salario_Junior_Min_EUR),hi=nint(r.Salario_Junior_Max_EUR);p.sal=lo!=null&&hi!=null?{lo,hi,eur:(lo+hi)/2,est:true}:null;
  p.close=r.Plazo_Admision_ISO;
  if(/^\d{4}-\d{2}-\d{2}$/.test(r.Plazo_Cierre_ISO||'')){const [y,m,d]=r.Plazo_Cierre_ISO.split('-').map(Number);const dt=new Date(y,m-1,d);
    if(dt>=today)p.dlUE=p.dlNO={kind:'date',date:dt,est:false,txt:r.Plazo_Cierre_ISO}}
  else{p.dlUE=parseDeadlineISO(r.Plazo_Admision_ISO,true);p.dlNO=parseDeadlineISO(r.Plazo_Admision_ISO,false)}
  p.ects2=ects;p.vida=nint(r.Coste_Vida_Mensual_EUR_aprox);p.v2=r;
  p.extra=[['Duración',ects?ects+' ECTS':''],['Ciudad',r.Ciudad],['Precio total UE',p.pUEtxt],['Precio total no UE',p.pNOtxt],['Notas de precio',r.Precio_Notas],
    ['Coste de vida',p.vida?'≈ '+fmtE(p.vida)+'/mes (estimación)':''],['Cierre 2027-28',r.Plazo_Cierre_ISO||'No publicado'],['Inicio',r.Fecha_Inicio],['Cartas',r.Cartas_Recomendacion],
    ['Acceso a doctorado',r.Acceso_Doctorado],['Ranking QS',r.Ranking_QS_Materia],['Fuente',r.Fuente_Tipo],['Verificado',r.Fecha_Verificacion]].filter(([a,b])=>b&&!/^no publicado$/i.test(b));
}
"""
rep("function normalize(rows){\n  const out=[],seen=new Set();\n  for(const r of rows){",
    V2 + "function normalize(rows){\n  const out=[],seen=new Set();\n  for(const r0 of rows){const r=fromV2(r0);")
rep("    if(/muy selectivo/i.test(p.notas))p.tier='elite';",
    "    applyV2(p);const sh=SHORT[key];p.short=!!sh;p.shortPr=sh?sh.pr:'';\n    if(/muy selectivo/i.test(p.notas))p.tier='elite';")
rep("Object.assign(p,cityOf(p));p.top=hit(TOP15,p);p.joya=hit(JOYA,p);",
    "Object.assign(p,cityOf(p));p.top=hit(TOP15,p);p.joya=hit(JOYA,p);if(p.short)p.top=p.top||false;")
# destacados = Top 15, joyas o shortlist
rep("if(f.top&&!(p.top||p.joya))return false;", "if(f.top&&!(p.top||p.joya||p.short))return false;")
rep("if(s==='top')return S.progs.filter(p=>p.top||p.joya);", "if(s==='top')return S.progs.filter(p=>p.top||p.joya||p.short);")
rep("{id:'top',n:'Informe del repo',kind:'sel',opts:[['top','Top 15 o joya oculta']],def:'top',test:p=>+(p.top||p.joya)},",
    "{id:'top',n:'Informe del repo',kind:'sel',opts:[['top','Top 15, joya oculta o shortlist 2027-28']],def:'top',test:p=>+(p.top||p.joya||p.short)},")
rep("(p.joya?'<span class=\"tag\">Joya oculta híbrida</span>':'')}",
    "(p.joya?'<span class=\"tag\">Joya oculta híbrida</span>':'')+(p.short?`<span class=\"tag\" style=\"border-color:var(--acc)\">Shortlist 2027-28 · prioridad ${esc(p.shortPr)}</span>`:'')}")
rep("||(b.top+b.joya)-(a.top+a.joya)||", "||(b.top+b.joya+b.short)-(a.top+a.joya+a.short)||")
# ficha: campos extra
rep("['Tipo',p.tipo],['Notas',p.notas]].filter(([a,b])=>b)",
    "['Tipo',p.tipo],...(p.extra||[]),['Notas',p.notas]].filter(([a,b])=>b)")
rep("<div><span>Matrícula/año ${x?.uk?'(Overseas)':''}</span>",
    "<div><span>Matrícula/año ${x?.uk?'(Overseas)':''}${x?.total>0&&p.ects2&&p.ects2>60?' · total '+esc(fmtE(x.total)):''}</span>")

# 5. Ciudades nuevas (antes de las existentes)
rep("const CITY=[",
    "const CITY=[[/Bonn/,'Bonn',50.7374,7.0982],[/Heidelberg/,'Heidelberg',49.3988,8.6724],[/Berlin Mathematical|TU Berlin/,'Berlín',52.52,13.405],"
    "[/Göttingen/,'Gotinga',51.5413,9.9158],[/Leiden/,'Leiden',52.1601,4.497],[/Utrecht/,'Utrecht',52.0907,5.1214],[/NTNU|Norges/,'Trondheim',63.4305,10.3951],"
    "[/Oslo/,'Oslo',59.9139,10.7522],[/Hasselt/,'Hasselt',50.9307,5.3325],[/Karolinska/,'Estocolmo',59.3293,18.0686],[/Uppsala/,'Uppsala',59.8586,17.6389],"
    "[/Sorbonne|Dauphine|Paris 1/,'París',48.8566,2.3522],[/Polytechnique de Paris/,'Palaiseau',48.7146,2.211],[/Aquila/,\"L'Aquila\",42.3498,13.3995],"
    "[/Verona/,'Verona',45.4384,10.9916],[/Libre de Bruxelles/,'Bruselas',50.8503,4.3517],")
rep("const SELECT=/München|TUM|", "const SELECT=/Bonn|Heidelberg|Berlin Mathematical|Göttingen|Leiden|Utrecht|NTNU|Norges|Oslo|Sorbonne|Dauphine|Polytechnique|Karolinska|Uppsala|Hasselt|Vrije|Consorcio|München|TUM|")

# 6. Textos
rep("y los CSV con el formato antiguo de <code>resultados/</code>.",
    "y los CSV con el esquema antiguo de 17 columnas (anterior al 28-11-2026). También puedes consultar la <a href=\"https://github.com/miguelbzs/info-master/blob/main/data/shortlist.csv\">shortlist 2027-28</a> y el <a href=\"https://github.com/miguelbzs/info-master/blob/main/docs/INFORME_ESTRATEGICO.md\">informe con el calendario de plazos</a>.")
rep('placeholder="ID;Bloque;Universidad;Pais;…"', 'placeholder="Universidad;Caracter;Pais;Ciudad;Nombre_Master;…"')
rep("['Con nivel de inglés publicado',c(p=>p.langs.some(cl=>cl.some(o=>o.l==='en'&&o.src!=='estimado')))]];",
    "['Con nivel de inglés publicado',c(p=>p.langs.some(cl=>cl.some(o=>o.l==='en'&&o.src!=='estimado')))],['Con cierre 2027-28 confirmado (esquema v2)',c(p=>p.v2&&/^\\d{4}-/.test(p.v2.Plazo_Cierre_ISO||''))],['En la shortlist 2027-28',c(p=>p.short)]];")
rep("'<p class=\"hint\">El repositorio marca como «No publicado / Verificar en web» todo lo que no pudo confirmar. Esta página respeta esa marca: lo estimado aparece con ≈.</p>'",
    "'<p class=\"hint\">El repositorio marca como «No publicado» todo lo que no pudo confirmar. Esta página respeta esa marca: lo estimado aparece con ≈. Desde el 28-11-2026 la base usa el esquema v2 (36 columnas): la matrícula anual se calcula como precio total ÷ años (ECTS/60); salario y coste de vida son estimaciones orientativas.</p>'")
open(dst, "w", encoding="utf-8").write(h)
print("OK", dst, len(h))

# 7. Favoritos en la cuenta (capabilities db + user): documento privado data/users/<id>/prefs
h = open(dst, encoding="utf-8").read()
def rep2(old, new, count=1):
    global h
    n = h.count(old)
    if n != count:
        raise SystemExit(f"[favs] Esperaba {count} y hay {n}: {old[:80]!r}")
    h = h.replace(old, new)
SYNC = r"""
/* ---------- favoritos en la cuenta ---------- */
const ACC={ref:null,state:'local',timer:null,busy:false,again:false};
function favStatus(){const t={local:'Favoritos guardados solo en este navegador',syncing:'Conectando con tu cuenta…',account:'Favoritos guardados en tu cuenta de Claude',error:'No se pudo guardar en tu cuenta; se guardan en este navegador'}[ACC.state];
  const el=document.getElementById('favAcc');if(el)el.textContent=t}
function saveFavs(){store.set('favs',[...S.favs]);if(!ACC.ref)return;clearTimeout(ACC.timer);ACC.pending=true;ACC.timer=setTimeout(pushFavs,400)}
async function pushFavs(){ACC.pending=false;if(ACC.busy){ACC.again=true;return}ACC.busy=true;
  try{await ACC.ref.set({favs:[...S.favs].sort(),updated:Date.now()});ACC.state='account'}catch(e){ACC.state='error'}
  ACC.busy=false;favStatus();if(ACC.again){ACC.again=false;pushFavs()}}
async function initAccount(){
  if(!window.claude||typeof window.claude.use!=='function'){favStatus();return}
  ACC.state='syncing';favStatus();
  try{const [db,user]=await Promise.all([window.claude.use('db'),window.claude.use('user')]);
    const uid=user?await user.id():null;if(!db||!uid){ACC.state='local';favStatus();return}
    const ref=db.doc('data/users/'+uid+'/prefs');
    const snap=await Promise.race([ref.get(),new Promise((_,rej)=>setTimeout(()=>rej(new Error('timeout')),10000))]);
    const remote=snap.exists&&Array.isArray(snap.data().favs)?snap.data().favs.filter(k=>typeof k==='string'):[];
    const merged=new Set([...remote,...S.favs]);ACC.ref=ref;S.favs=merged;store.set('favs',[...merged]);
    if(!snap.exists||merged.size!==remote.length)await pushFavs();else{ACC.state='account';favStatus()}
    render();
    ref.onSnapshot(s=>{if(!s.exists||s.metadata?.hasPendingWrites||ACC.busy||ACC.pending)return;const f=s.data().favs;if(!Array.isArray(f))return;
      const nf=new Set(f.filter(k=>typeof k==='string'));if(nf.size===S.favs.size&&[...nf].every(k=>S.favs.has(k)))return;S.favs=nf;store.set('favs',[...nf]);render()},()=>{});
  }catch(e){ACC.state='error';ACC.ref=null;favStatus()}
}
"""
rep2("function toggleFav(k){S.favs.has(k)?S.favs.delete(k):S.favs.add(k);store.set('favs',[...S.favs]);render()}",
     "function toggleFav(k){S.favs.has(k)?S.favs.delete(k):S.favs.add(k);saveFavs();render()}" + SYNC)
rep2("store.set('favs',[...S.favs]);toast(n?", "saveFavs();toast(n?")
rep2('<p class="hint">Los datos importados se guardan en este navegador. Tus favoritos se conservan porque se identifican por universidad y máster.</p>',
     '<p class="hint">Los datos importados se guardan en este navegador. Tus favoritos se identifican por universidad y máster. <b id="favAcc">Favoritos guardados solo en este navegador</b>: si abres la página con tu cuenta de Claude, se sincronizan entre dispositivos y nadie más puede verlos.</p>')
rep2("route();\n}\n</script>", "route();initAccount();\n}\n</script>")
open(dst, "w", encoding="utf-8").write(h)
print("OK favoritos en cuenta")
