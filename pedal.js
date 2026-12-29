// Ciclismo: os pedais vêm do relógio (Zepp) pelo intervals.icu e ficam guardados só neste celular
const Pedal=(()=>{
const KEY='meutreino.pedais',API='https://intervals.icu/api/v1',DIA=864e5;
const TIPOS=/^(Ride|VirtualRide|EBikeRide|MountainBikeRide|EMountainBikeRide|GravelRide|TrackRide|Velomobile)$/;
const previa=self!==top;let data,I;
let P={chave:'',ult:0,l:[]},estado='',erro='',aberto=6;
try{const t=localStorage.getItem(KEY);if(t)P=JSON.parse(t)}catch(e){}
const guarda=()=>{try{localStorage.setItem(KEY,JSON.stringify(P))}catch(e){}};

// exemplo mostrado só na prévia, nunca no app instalado
function exemplo(){const h=new Date();h.setHours(7,10,0,0);
 const volta=(rx,ry,k)=>Array.from({length:90},(_,i)=>{const a=i/89*2*Math.PI,q=1+.16*Math.sin(3*a+k)+.09*Math.sin(5*a+2*k);return[-23.5874+ry*q*Math.sin(a),-46.6576+rx*q*Math.cos(a)]});
 const mais=Array.from({length:52},(_,i)=>{const d=17+i*5+i%3,m=Math.round(9500+(52-i)*110+3200*Math.sin(i*1.7));return[d,m,Math.round(m/4.8),60,.012+i%4*.002,.01+i%3*.002,i*.9]});
 return[[1,14200,2890,95,.016,.011,1],[3,18650,3720,140,.021,.013,2.4],[8,22300,4480,165,.024,.017,4],[12,11800,2560,70,.013,.01,5.2],...mais].map(([d,m,s,sub,rx,ry,k],i)=>({id:'ex'+i,t:+h-d*DIA,d:m,s,e:s+300,sub,p:volta(rx,ry,k)}))}
const usaExemplo=()=>previa&&!P.chave;
const pedais=()=>(usaExemplo()?exemplo():P.l).slice().sort((a,b)=>b.t-a.t);

const km=m=>(m/1e3).toLocaleString('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:1});
const tempo=s=>{const m=Math.round(s/60);return m<60?m+' min':`${Math.floor(m/60)} h ${String(m%60).padStart(2,'0')}`};
const vel=r=>r.s?(r.d/r.s*3.6).toLocaleString('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:1}):'–';
const segunda=()=>{const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()-(d.getDay()+6)%7);return+d};

// mapa: ruas do OpenStreetMap com o trajeto por cima; sem internet fica só o trajeto
function mapa(r,W=640,H=400){
 if(!r.p?.length)return r.p===undefined?'<p class="semmapa">O mapa deste pedal ainda não chegou.</p>':'<p class="semmapa">Este pedal não tem GPS, por isso não há mapa.</p>';
 const X=(lo,z)=>(lo+180)/360*256*2**z,Y=(la,z)=>{const s=Math.sin(la*Math.PI/180);return(.5-Math.log((1+s)/(1-s))/(4*Math.PI))*256*2**z};
 const la=r.p.map(p=>p[0]),lo=r.p.map(p=>p[1]),a=[Math.max(...la),Math.min(...lo)],b=[Math.min(...la),Math.max(...lo)];
 let z=16;while(z>2&&(X(b[1],z)-X(a[1],z)>W-90||Y(b[0],z)-Y(a[0],z)>H-90))z--;
 const ox=(X(a[1],z)+X(b[1],z)-W)/2,oy=(Y(a[0],z)+Y(b[0],z)-H)/2,n=2**z;let t='';
 if(!usaExemplo())for(let x=Math.floor(ox/256);x*256<ox+W;x++)for(let y=Math.floor(oy/256);y*256<oy+H;y++)if(y>=0&&y<n)
  t+=`<img src="https://tile.openstreetmap.org/${z}/${(x%n+n)%n}/${y}.png" alt="" loading="lazy" style="left:${(x*256-ox)/W*100}%;top:${(y*256-oy)/H*100}%;width:${256/W*100}%" onerror="this.remove()">`;
 const q=r.p.map(p=>[X(p[1],z)-ox,Y(p[0],z)-oy].map(v=>v.toFixed(1))),pt=q.join(' '),f=q.at(-1),i=q[0];
 return `<div class="mapa" style="aspect-ratio:${W}/${H}">${t}<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Mapa do pedal de ${km(r.d)} km"><polyline points="${pt}" class="b"/><polyline points="${pt}" class="r"/><circle cx="${i[0]}" cy="${i[1]}" r="9" fill="#178a4c"/><circle cx="${f[0]}" cy="${f[1]}" r="9" fill="#12161d"/></svg>${t?'<a class="osm" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a>':''}</div>`}

// menos pontos, mesmo desenho (Douglas-Peucker, cerca de 6 m)
function enxuga(p){const k=Math.cos(p[0][0]*Math.PI/180),fica=new Uint8Array(p.length);fica[0]=fica[p.length-1]=1;const pilha=[[0,p.length-1]];
 while(pilha.length){const[a,b]=pilha.pop(),A=p[a],B=p[b],dx=(B[1]-A[1])*k,dy=B[0]-A[0],L=dx*dx+dy*dy;let m=0,im=0;
  for(let i=a+1;i<b;i++){const px=(p[i][1]-A[1])*k,py=p[i][0]-A[0],u=L?Math.max(0,Math.min(1,(px*dx+py*dy)/L)):0,d=(px-u*dx)**2+(py-u*dy)**2;if(d>m){m=d;im=i}}
  if(m>55e-6**2){fica[im]=1;pilha.push([a,im],[im,b])}}
 return p.filter((_,i)=>fica[i]).map(q=>q.map(v=>+v.toFixed(5)))}

async function pede(c){const r=await fetch(API+c,{headers:{Authorization:'Basic '+btoa('API_KEY:'+P.chave)}});
 if(r.status==401||r.status==403)throw Object.assign(Error(),{chave:1});if(!r.ok)throw Error(r.status);return r.json()}
const iso=t=>{const d=new Date(t);return`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
async function mapaDe(r){const m=await pede(`/activity/${encodeURIComponent(r.id)}/map`),p=(m.latlngs||[]).filter(q=>q&&q[0]!=null&&q[1]!=null);r.p=p.length>1?enxuga(p):[]}
async function atualiza(){
 if(!P.chave||estado=='busca')return;estado='busca';erro='';redesenha();
 try{const de=P.ult?Date.now()-45*DIA:+new Date(2015,0,1);
  const L=await pede(`/athlete/0/activities?oldest=${iso(de)}&newest=${iso(Date.now()+DIA)}`),velho=new Map(P.l.map(r=>[r.id,r]));
  const novos=L.filter(a=>TIPOS.test(a.type)).map(a=>({id:String(a.id),t:+new Date(a.start_date_local),d:a.distance||a.icu_distance||0,s:a.moving_time||a.elapsed_time||0,e:a.elapsed_time||0,sub:a.total_elevation_gain??null,p:velho.get(String(a.id))?.p}));
  const corte=+new Date(iso(de)+'T00:00');P.l=[...P.l.filter(r=>r.t<corte),...novos].sort((a,b)=>b.t-a.t);P.ult=Date.now();guarda();redesenha();
  for(const r of P.l.filter(r=>r.p===undefined).slice(0,12))try{await mapaDe(r);guarda()}catch(e){if(e.chave)throw e;break}
 }catch(e){erro=e.chave?'O intervals.icu não aceitou a chave. Copie de novo e cole abaixo.':'Não consegui buscar os pedais agora. Veja a internet e toque em Atualizar.';if(e.chave)P.recusada=1}
 if(!erro)delete P.recusada;estado='';guarda();redesenha()}
let redesenha=()=>{};

const conectar=()=>`<section class="inst"><h2>Ligar ao relógio</h2><p>Só precisa fazer uma vez. Cole a chave do intervals.icu, que recebe os pedais do Zepp.</p><input id="chave" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Chave do intervals.icu" placeholder="Chave"><button class="grande" data-a="ligar">Ligar</button></section>`;
function cartao(r,maior){return `<article class="dia pedal"><div class="dt"><h2>${data(r.t,{weekday:'long',day:'numeric',month:'long'})}</h2>${r==maior?'<i class="pr">Maior</i>':''}</div>${mapa(r)}
 <div class="pn"><div><b>${km(r.d)}</b>km</div><div><b>${tempo(r.s)}</b>pedalando</div><div><b>${vel(r)}</b>km/h em média</div></div></article>`}
// gráfico dos meses: uma coluna por mês; tocar numa coluna mostra os números dela
let anoG=0,mesG=-1;
const soma=l=>({k:l.reduce((n,r)=>n+r.d,0),s:l.reduce((n,r)=>n+r.s,0),n:l.length});
const quantos=n=>`${n} ${n==1?'pedal':'pedais'}`;
const nomeMes=(m,o='long')=>new Date(2026,m,1).toLocaleDateString('pt-BR',{month:o}).replace('.','');
function grafico(L){const h=new Date(),hoje=h.getFullYear(),pri=new Date(L.at(-1).t).getFullYear();
 const a=anoG||hoje,A=L.filter(r=>new Date(r.t).getFullYear()==a),M=Array.from({length:12},(_,m)=>soma(A.filter(r=>new Date(r.t).getMonth()==m)));
 const ult=a==hoje?h.getMonth():11,sel=mesG>=0&&mesG<=ult?mesG:ult,max=Math.max(...M.map(x=>x.k))/1e3;
 const bruto=Math.max(max,1)/3,e=10**Math.floor(Math.log10(bruto)),passo=[1,2,5,10].map(x=>x*e).find(x=>x>=bruto),topo=Math.max(1,Math.ceil(max/passo-1e-9))*passo,q=M[sel];
 const eixo=[];for(let v=0;v<=topo+1e-9;v+=passo)eixo.push(v);
 return `<section class="gm"><div class="dt"><h2 id="gt">Km por mês</h2><div class="anos">${pri<a?`<button data-a="ano" data-v="${a-1}" aria-label="Ver ${a-1}">${I.volta}</button>`:''}<b>${a}</b>${a<hoje?`<button class="fr" data-a="ano" data-v="${a+1}" aria-label="Ver ${a+1}">${I.volta}</button>`:''}</div></div>
 <p class="gs" aria-live="polite"><span>${nomeMes(sel)}</span><b>${km(q.k)} km</b><small>${q.n?`${quantos(q.n)}, ${tempo(q.s)}`:'Nenhum pedal'}</small></p>
 <div class="gr" role="group" aria-labelledby="gt"><div class="ge" aria-hidden="true">${eixo.map(v=>`<i style="bottom:${v/topo*100}%"><span>${v.toLocaleString('pt-BR')}</span></i>`).join('')}</div>
 <div class="gb">${M.map((x,m)=>`<button data-a="mes" data-v="${m}" ${m>ult?'disabled':''} aria-pressed="${m==sel}" title="${nomeMes(m)}: ${km(x.k)} km" aria-label="${nomeMes(m)}: ${km(x.k)} km"><i style="height:${x.k/1e3/topo*100}%"></i><span>${nomeMes(m,'short').slice(0,3)}</span></button>`).join('')}</div></div>
 <details><summary>Ver os números de cada mês</summary><table><tbody>${M.slice(0,ult+1).map((x,m)=>`<tr><th scope="row">${nomeMes(m)}</th><td>${km(x.k)} km</td><td>${quantos(x.n)}</td></tr>`).join('')}</tbody><tfoot><tr><th scope="row">Total</th><td>${km(soma(A).k)} km</td><td>${quantos(A.length)}</td></tr></tfoot></table></details></section>`}
function quadros(L){const h=new Date(),Y=L.filter(r=>new Date(r.t).getFullYear()==h.getFullYear()),q=(t,l)=>{const x=soma(l);return `<div><span>${t}</span><b>${km(x.k)} <small>km</small></b><span>${quantos(x.n)}</span></div>`};
 return `<div class="qs">${q(`Em ${nomeMes(h.getMonth())}`,Y.filter(r=>new Date(r.t).getMonth()==h.getMonth()))}${q(`Em ${h.getFullYear()}`,Y)}</div>`}
function tela(){
 const L=pedais(),s=segunda(),S=L.filter(r=>r.t>=s),maior=L.reduce((m,r)=>r.d>(m?.d||0)?r:m,null),ex=usaExemplo(),falta=!ex&&(!P.chave||P.recusada);
 return `<header class="topo"><h1>Ciclismo</h1><p>${ex?'Pedais de exemplo, só para mostrar como fica.':estado=='busca'?'Buscando os pedais...':L.length?`${L.length} ${L.length==1?'pedal':'pedais'} no total`:'Seus pedais aparecem aqui.'}</p></header>
 ${erro?`<p class="aviso ap" role="alert">${erro}</p>`:''}${falta?conectar():''}
 ${L.length||!falta?`<section class="hoje semana"><p>Nesta semana</p><strong>${km(S.reduce((n,r)=>n+r.d,0))} <span>km</span></strong><p>${S.length?`${S.length} ${S.length==1?'pedal':'pedais'}, ${tempo(S.reduce((n,r)=>n+r.s,0))}`:'Nenhum pedal ainda'}</p></section>`:''}
 ${L.length?quadros(L):''}
 ${maior?`<div class="rec maior">${I.taca}<span>Maior distância<b>${km(maior.d)} km</b>${data(maior.t,{day:'numeric',month:'long',year:'numeric'})}</span></div>`:''}
 ${L.length?grafico(L):''}
 ${L.length?`<h2 class="sec">Pedais</h2>${L.slice(0,aberto).map(r=>cartao(r,maior)).join('')}`:!falta&&estado!='busca'&&!erro?'<p class="vazio nada">Nenhum pedal chegou ainda. Depois de pedalar, abra o app Zepp para o relógio enviar.</p>':''}
 ${L.length>aberto?'<button class="grande claro" data-a="maispedais">Ver mais pedais</button>':''}${!ex&&!falta?`<button class="texto at" data-a="atualizapedal" ${estado?'disabled':''}>Atualizar</button>`:''}`}
return{tela,atualiza,usa:o=>{({data,I}=o)},
 abre:f=>{redesenha=f;aberto=6;anoG=0;mesG=-1;if(P.chave&&!P.recusada&&Date.now()-P.ult>10*6e4)atualiza()},
 liga:v=>{const c=v.trim();if(!/^[\x21-\x7e]{8,}$/.test(c))return false;P.chave=c;P.ult=0;delete P.recusada;atualiza();return true},
 mes:v=>{mesG=+v;redesenha()},ano:v=>{anoG=+v;mesG=-1;redesenha()},
 mais:()=>{aberto+=10;redesenha();(async()=>{for(const r of P.l.slice(0,aberto).filter(r=>r.p===undefined))try{await mapaDe(r)}catch(e){break}guarda();redesenha()})()}}
})();
