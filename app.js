{
const KEY='meutreino.v1', $=(q,e=document)=>e.querySelector(q), app=$('#app');
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
let db={sessoes:[],atual:null}, semDisco=false;
try{const t=localStorage.getItem(KEY);if(t)db=JSON.parse(t)}catch(e){semDisco=true}
// treino aberto na versão antiga do app: guarda o que foi marcado e fecha
if(db.atual&&db.atual.v!=2){const a=db.atual,ex=a.ex.map(e=>({id:e.id,s:e.s.filter(x=>x.ok)})).filter(e=>e.s.length);if(ex.length)db.sessoes.push({w:a.w,ini:a.ini,fim:a.ini+36e5,ex});db.atual=null}
const salvar=()=>{try{localStorage.setItem(KEY,JSON.stringify(db));semDisco=false}catch(e){semDisco=true}};
try{navigator.storage?.persist?.()}catch(e){}

const num=v=>{const n=parseFloat(String(v??'').replace(',','.'));return isFinite(n)&&n>=0?n:null};
const fmt=n=>n==null?'':String(Math.round(n*100)/100).replace('.',',');
const carga=(id,kg)=>fmt(kg)+' kg';
const serieTxt=(id,s)=>EX[id].u&&s.kg!=null?`${carga(id,s.kg)} × ${s.reps}`:s.reps+(EX[id].seg?' s':EX[id].mob?' vezes':' reps');
const data=(t,o={day:'numeric',month:'short'})=>new Date(t).toLocaleDateString('pt-BR',o).replace('.','');
const feitas=e=>e.s.filter(x=>x.ok);
const uni=id=>EX[id].seg?' segundos':' repetições';
const historico=id=>db.sessoes.flatMap(S=>S.ex.filter(e=>e.id==id&&feitas(e).length).map(e=>({t:S.ini,s:feitas(e)})));
const valor=(id,s)=>EX[id].u?(s.kg||0):s.reps;
const recorde=id=>EX[id].mob?0:historico(id).flatMap(h=>h.s).reduce((m,s)=>Math.max(m,valor(id,s)),0);
// sugestão: o treino feito há mais tempo; os nunca feitos vêm antes, na ordem A, B, C
const proximo=()=>{const u=k=>db.sessoes.reduce((m,s)=>s.w==k?Math.max(m,s.ini):m,0);return Object.keys(TREINOS).reduce((a,b)=>u(b)<u(a)?b:a)};
const hojeFeito=()=>{const u=db.sessoes.at(-1);return u&&new Date(u.ini).toDateString()==new Date().toDateString()?u.w:null};
const absAtual=()=>{for(const S of [...db.sessoes].reverse()){const e=S.ex.find(e=>ABS.includes(e.id));if(e)return e.id}return ABS[0]};
const nomes=t=>t.ex.map(i=>i=='abs'?'Abdominal à escolha':EX[i].n).join(', ');
const img=(id,p='')=>`<img src="anim/${id}${p}.webp" alt="Animação: ${esc(EX[id].n)}" width="560" height="560" decoding="async">`;
const I={bici:'<svg viewBox="0 0 24 24"><circle cx="5.5" cy="16" r="3.8"/><circle cx="18.5" cy="16" r="3.8"/><path d="M5.5 16l4-7.5h6L12 16H5.5M9.5 8.500L12 16M15.500 8.500l3 7.500M15.500 8.500L14.700 6H17M8 8.500h2.500"/></svg>',check:'<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',volta:'<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',casa:'<svg viewBox="0 0 24 24"><path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/></svg>',lista:'<svg viewBox="0 0 24 24"><path d="M12 7v5l3.5 2M4 12a8 8 0 1 0 2.5-5.8M4 4v4h4"/></svg>',halter:'<svg viewBox="0 0 24 24"><path d="M3 9.5v5M6 7v10M18 7v10M21 9.5v5M6 12h12"/></svg>',taca:'<svg viewBox="0 0 24 24"><path d="M8 4h8v6a4 4 0 0 1-8 0zM8 6H4.5c0 3 1.5 4.5 3.7 4.7M16 6h3.5c0 3-1.5 4.5-3.7 4.7M12 14v4M8.5 20h7"/></svg>'};

// o que a última vez sugere para hoje
function sugestao(id){
 const h=historico(id).at(-1),x=EX[id];if(x.mob)return x.meta+'.';
 if(!h)return x.u?'Anote o peso para o app lembrar na próxima vez.':'';
 const m=Math.min(...h.s.map(s=>s.reps));
 if(m>=x.r[1])return x.u?'Da última vez foi bem. Hoje suba um pouco o peso.':'Da última vez foi bem. Hoje tente fazer mais.';
 if(m<x.r[0])return x.u?'Se estiver pesado, baixe um pouco o peso.':'Faça menos e com controle.';
 return x.u?'Mantenha o peso e tente mais repetições.':'Tente uma repetição a mais.';
}
// PR: passa o recorde das sessões anteriores e das séries já marcadas hoje
function marcaPR(e){if(EX[e.id].mob)return;let m=recorde(e.id);const havia=m>0;for(const s of e.s){s.pr=false;if(!s.ok)continue;const v=valor(e.id,s);if(havia&&v>m)s.pr=true;m=Math.max(m,v)}}

// navegação
let tela={n:'inicio'};
function ir(t,troca){tela=t;history[troca?'replaceState':'pushState'](t,'');desenha();scrollTo(0,0)}
addEventListener('popstate',e=>{fechaModal();tela=e.state||{n:'inicio'};if(tela.n=='treino'&&!db.atual)tela={n:'inicio'};desenha();scrollTo(0,0)});
function desenha(){document.body.dataset.tela=tela.n;app.innerHTML=({inicio,ver:verTreino,treino,exercicio,historia,resumo,exercicios,ciclismo:Pedal.tela})[tela.n]();if(tela.n=='treino')relogio();barra()}
function barra(){const nav=$('#nav');nav.hidden=!['inicio','historia','exercicios','ciclismo'].includes(tela.n);nav.innerHTML=[['inicio','Treinos',I.casa],['exercicios','Exercícios',I.halter],['ciclismo','Ciclismo',I.bici],['historia','Histórico',I.lista]].map(([n,t,i])=>`<button data-a="aba" data-v="${n}" ${tela.n==n?'aria-current="page"':''}>${i}<span>${t}</span></button>`).join('')}

function inicio(){
 const p=proximo(),T=TREINOS[p],at=db.atual,hj=hojeFeito(),W=at?at.w:p;
 const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()-(d.getDay()+6)%7);
 const sem=db.sessoes.filter(s=>s.ini>=+d).length;
 return `<header class="topo"><h1>Meu Treino</h1><p>${sem?`${sem} ${sem==1?'treino feito':'treinos feitos'} nesta semana`:'Nenhum treino feito nesta semana'}</p></header>
 <section class="hoje"><div class="tiras">${TREINOS[W].ex.filter(i=>i!='abs'&&!EX[i].mob).slice(0,3).map(i=>img(i,'_p')).join('')}</div>
 <p class="rot">${at?'Treino em andamento':hj?'Próximo treino':'Sugestão de hoje'}</p><h2>Treino ${W}</h2><p>${at?`Começou às ${new Date(at.ini).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})}`:(hj?`Treino ${hj} feito hoje. `:'')+T.foco}</p>
 <button class="grande" data-a="${at?'continuar':'comecar'}" data-v="${W}">${at?'Continuar treino':'Iniciar treino'}</button><button class="texto vt" data-a="vertreino" data-v="${W}">Ver o treino</button></section>
 <h2 class="sec">${at?'Todos os treinos':'Ou escolha o treino'}</h2>
 ${Object.entries(TREINOS).map(([k,t])=>{const u=db.sessoes.filter(s=>s.w==k).at(-1);return `<button class="cartao" data-a="vertreino" data-v="${k}"><span class="letra">${k}</span><span><b>${t.foco}</b><small>${nomes(t)}</small><small class="ult">${u?'Último: '+data(u.ini):'Ainda não feito'}</small></span></button>`}).join('')}
 ${instalar()}${semDisco?'<p class="aviso">Este navegador não está guardando os dados. Abra o app no Chrome ou no Safari, fora da navegação anônima.</p>':''}`;
}
// mostra o treino sem iniciar; só o botão Iniciar começa a contar
function verTreino(){const w=tela.w,T=TREINOS[w];if(!T)return inicio();const at=db.atual?.w==w,u=db.sessoes.filter(s=>s.w==w).at(-1);
 return `<header class="fixo so"><button class="ic" data-a="voltar" aria-label="Voltar">${I.volta}</button><div><b>Treino ${w}</b><small>${T.foco}</small></div></header>
 <main class="vtl"><p class="vtu">${T.ex.length} exercícios. ${u?'Último: '+data(u.ini):'Ainda não feito'}.</p>
 ${T.ex.map(i=>{const abs=i=='abs',id=abs?absAtual():i,x=EX[id],h=historico(id).at(-1)?.s;return `<button class="cab" data-a="${abs?'aba':'ver'}" data-v="${abs?'exercicios':id}">${img(id,'_p')}<span><b>${abs?'Abdominal à escolha':x.n}</b><small>${abs?'Você escolhe ao iniciar o treino':meta(x,SERIES)}</small>${h&&!abs&&!x.mob?`<small>Última vez: ${serieTxt(id,h[0])}</small>`:''}</span></button>`}).join('')}</main>
 <div class="pe"><button class="grande" data-a="${at?'continuar':'comecar'}" data-v="${w}">${at?'Continuar treino':'Iniciar treino'}</button></div>`}
let convite=null;addEventListener('beforeinstallprompt',e=>{e.preventDefault();convite=e;if(tela.n=='inicio')desenha()});
function instalar(){
 if(matchMedia('(display-mode: standalone)').matches||navigator.standalone||self!==top)return '';
 const ios=/iPhone|iPad/.test(navigator.userAgent);
 return `<section class="inst"><h2>Salvar no celular</h2>${convite?'<button class="grande claro" data-a="instalar">Instalar o app</button>':`<p>${ios?'No Safari, toque em Compartilhar e depois em "Adicionar à Tela de Início".':'No Chrome, toque nos três pontinhos e depois em "Adicionar à tela inicial".'}</p>`}</section>`;
}
const seriesDe=id=>{const x=EX[id],h=historico(id).at(-1)?.s;return Array.from({length:x.mob?x.mob.length:SERIES},(_,i)=>{const a=h&&(h[i]||h.at(-1));return{kg:x.u&&a?a.kg:null,reps:null,ok:false}})};
function comecar(w){
 db.atual={v:2,w,ini:Date.now(),ex:TREINOS[w].ex.map(i=>{const id=i=='abs'?absAtual():i;return{id,...(i=='abs'?{abs:1}:{}),s:seriesDe(id)}})};
 salvar();fechaModal();paraDescanso();ir({n:'treino'},tela.n=='ver');
}
function treino(){
 const A=db.atual;if(!A)return inicio();
 return `<header class="fixo"><button class="ic" data-a="voltar" aria-label="Voltar">${I.volta}</button><div><b>Treino ${A.w}</b><small id="tempo"></small></div><button class="fim" data-a="terminar">Terminar</button><i id="prog"></i></header>
 <main class="lista">${A.ex.map((e,i)=>bloco(e,i)).join('')}<button class="grande" data-a="terminar">Terminar treino</button><button class="texto" data-a="descartar">Descartar treino</button></main>`;
}
const meta=(x,n)=>x.meta||`${n} séries de ${x.r[0]} a ${x.r[1]}${x.seg?' segundos':''}`;
function opcoes(e,i){const f=feitas(e).length;return f?`<h2 class="abst">Abdominal</h2>`:`<h2 class="abst">Escolha o abdominal</h2><div class="abs" role="group" aria-label="Opções de abdominal">${ABS.map(a=>`<button data-a="abdominal" data-i="${i}" data-v="${a}" aria-pressed="${a==e.id}">${img(a,'_p')}<span>${EX[a].n}</span></button>`).join('')}</div>`}
function bloco(e,i){const x=EX[e.id],r=recorde(e.id),f=feitas(e).length;
 return `<article class="ex ${f==e.s.length?'pronto':''}" id="ex${i}">${e.abs?opcoes(e,i):''}<button class="cab" data-a="ver" data-v="${e.id}">${img(e.id,'_p')}<span><b>${x.n}</b><small>${meta(x,e.s.length)}</small><em>Ver como faz</em></span></button>
 ${x.mob?'<p class="sug"></p>':`<p class="sug">${sugestao(e.id)}${r?` <span>Recorde: ${x.u?carga(e.id,r):r+(x.seg?' s':' reps')}</span>`:''}</p>`}
 <div class="tab ${x.u?'':'sem'}"><div class="l h"><span>${x.mob?'Lado':'Série'}</span><span>Última</span>${x.u?`<span>Peso (kg)</span>`:''}<span>${x.seg?'Segundos':x.mob?'Vezes':'Reps'}</span><span></span></div>
 ${e.s.map((s,j)=>linha(e,i,s,j)).join('')}</div>
</article>`}
function linha(e,i,s,j){const x=EX[e.id],h=historico(e.id).at(-1)?.s,a=h&&h[j];
 return `<div class="l ${s.ok?'ok':''}" id="l${i}-${j}"><span class="ns">${s.pr?`<i class="pr">PR</i>`:x.mob?x.mob[j]:j+1}</span><span class="ant">${a?(x.u&&a.kg!=null?fmt(a.kg)+' × ':'')+a.reps:'–'}</span>
 ${x.u?`<input id="k${i}-${j}" inputmode="decimal" autocomplete="off" aria-label="Peso da série ${j+1}" data-c="kg" data-i="${i}" data-j="${j}" value="${fmt(s.kg)}" placeholder="0">`:''}
 <input id="r${i}-${j}" inputmode="numeric" autocomplete="off" aria-label="${x.seg?'Segundos':'Repetições'}, ${x.mob?'lado '+x.mob[j]:'série '+(j+1)}" data-c="reps" data-i="${i}" data-j="${j}" value="${s.reps??''}" placeholder="${a?a.reps:x.r[0]}">
 <button class="ck" data-a="marcar" data-i="${i}" data-j="${j}" aria-pressed="${s.ok}" aria-label="Marcar série ${j+1}">${I.check}</button></div>`}
function refaz(i){$('#ex'+i).outerHTML=bloco(db.atual.ex[i],i);progresso()}
function progresso(){const s=db.atual.ex.flatMap(e=>e.s),p=$('#prog');if(p)p.style.width=100*s.filter(x=>x.ok).length/s.length+'%'}
function relogio(){const t=$('#tempo');if(t&&db.atual){const m=Math.floor((Date.now()-db.atual.ini)/6e4);t.textContent=m<60?m+' min':`${Math.floor(m/60)} h ${m%60} min`;progresso()}}
setInterval(relogio,15e3);

function marcar(i,j){
 const e=db.atual.ex[i],s=e.s[j],x=EX[e.id];
 if(s.ok){s.ok=false;marcaPR(e);salvar();refaz(i);paraDescanso();return}
 const r=num($(`#r${i}-${j}`).value)??num($(`#r${i}-${j}`).placeholder);
 if(!r)return aviso(x.seg?'Escreva quantos segundos você fez.':'Escreva quantas repetições você fez.');
 s.reps=Math.round(r);
 if(x.u){s.kg=num($(`#k${i}-${j}`).value);if(s.kg==null){if(x.vazio)s.kg=0;else{$(`#k${i}-${j}`).focus();return aviso('Escreva o peso em kg.')}}}
 s.ok=true;marcaPR(e);
 for(const q of e.s.slice(j+1))if(!q.ok&&x.u)q.kg=s.kg;
 salvar();refaz(i);
 if(s.pr)festa(e.id,s);
 const falta=db.atual.ex.some(e=>e.s.some(q=>!q.ok));
 if(falta){if(x.d)descanso(x.d)}else{paraDescanso();if(!s.pr)aviso('Tudo feito! Toque em Terminar.')}
}
// descanso
let fimD=0,totD=0,som=null,tD=0;
function descanso(seg){try{som??=new (window.AudioContext||webkitAudioContext)();som.resume()}catch(e){}totD=seg;fimD=Date.now()+seg*1e3;clearInterval(tD);tD=setInterval(tica,250);tica()}
function paraDescanso(){clearInterval(tD);fimD=0;$('#desc').hidden=true;document.body.classList.remove('desc')}
function tica(){const f=Math.ceil((fimD-Date.now())/1e3),d=$('#desc');if(f<=0){paraDescanso();if(f>-3)bip();return}d.hidden=false;document.body.classList.add('desc');$('#dt').textContent=`${Math.floor(f/60)}:${String(f%60).padStart(2,'0')}`;$('#db').style.width=Math.min(100,100*f/totD)+'%'}
function bip(){navigator.vibrate?.([250,120,250]);aviso('Descanso terminou. Próxima série!');try{for(const k of[0,.25]){const o=som.createOscillator(),g=som.createGain();o.frequency.value=880;g.gain.setValueAtTime(.25,som.currentTime+k);g.gain.exponentialRampToValueAtTime(.001,som.currentTime+k+.2);o.connect(g).connect(som.destination);o.start(som.currentTime+k);o.stop(som.currentTime+k+.2)}}catch(e){}}
// avisos
let tA=0;function aviso(t){const a=$('#aviso');a.textContent=t;a.classList.add('v');clearTimeout(tA);tA=setTimeout(()=>a.classList.remove('v'),3200)}
function festa(id,s){navigator.vibrate?.([80,60,80,60,200]);modal(`<div class="taca">${I.taca}</div><h2>PR!</h2><p class="g">${EX[id].u?carga(id,s.kg):s.reps+uni(id)}</p><p>Novo recorde em ${esc(EX[id].n)}.</p><button class="grande" data-a="fecha">Boa!</button>`,'pr')}
function modal(h,c=''){const m=$('#modal');m.className=c;m.innerHTML=`<div role="dialog" aria-modal="true">${h}</div>`;m.hidden=false;$('button',m)?.focus()}
function fechaModal(){$('#modal').hidden=true}
const pergunta=(t,p,b,a,v='')=>modal(`<h2>${t}</h2><p>${p}</p><button class="grande" data-a="${a}" data-v="${v}">${b}</button><button class="texto" data-a="fecha">Voltar</button>`);

function terminar(ja){
 const A=db.atual,ok=A.ex.reduce((n,e)=>n+feitas(e).length,0),tot=A.ex.reduce((n,e)=>n+e.s.length,0);
 if(!ok)return pergunta('Nenhuma série marcada','Marque pelo menos uma série para salvar o treino, ou descarte.','Descartar treino','descarta');
 if(ok<tot&&!ja)return pergunta('Terminar assim mesmo?',`Você marcou ${ok} de ${tot} séries. Só as marcadas serão salvas.`,'Terminar treino','terminaja');
 const S={w:A.w,ini:A.ini,fim:Date.now(),ex:A.ex.map(e=>({id:e.id,s:feitas(e)})).filter(e=>e.s.length)};
 db.sessoes.push(S);db.atual=null;salvar();paraDescanso();ir({n:'resumo',i:db.sessoes.length-1},true);
}
const prs=S=>S.ex.flatMap(e=>{const p=e.s.filter(s=>s.pr).at(-1);return p?[[e.id,p]]:[]});
function resumo(){const S=db.sessoes[tela.i];if(!S)return inicio();const p=prs(S);
 return `<main class="res"><h1>Treino feito!</h1><p>Treino ${S.w}, ${data(S.ini,{weekday:'long',day:'numeric',month:'long'})}</p>
 <div class="nums"><div><b>${Math.max(1,Math.round((S.fim-S.ini)/6e4))}</b>minutos</div><div><b>${S.ex.reduce((n,e)=>n+e.s.length,0)}</b>séries</div><div><b>${p.length}</b>${p.length==1?'recorde':'recordes'}</div></div>
 ${corpo(S)}<p class="mt">Músculos treinados hoje</p>
 ${p.map(([id,s])=>`<div class="rec">${I.taca}<span><b>${EX[id].n}</b>${EX[id].u?carga(id,s.kg):s.reps+uni(id)}</span></div>`).join('')}
 <button class="grande" data-a="aba" data-v="inicio">Voltar ao início</button></main>`}

function exercicio(){const id=tela.id,x=EX[id],h=historico(id).slice(-5).reverse(),r=recorde(id);
 return `<header class="fixo so"><button class="ic" data-a="voltar" aria-label="Voltar">${I.volta}</button><div><b>${x.n}</b><small>${x.eq}</small></div></header>
 <main class="det"><div class="gif">${img(id)}</div>
 <div class="ms">${x.m.map(m=>`<span class="p">${m}</span>`).join('')}${x.s.map(m=>`<span>${m}</span>`).join('')}</div><p class="leg">Vermelho forte: trabalha mais.${x.s.length?' Claro: ajuda no movimento.':''}</p>
 <h2>Como fazer</h2><ol>${x.como.map(c=>`<li>${c}</li>`).join('')}</ol>
 <h2>Dicas</h2><ul>${x.dicas.map(c=>`<li>${c}</li>`).join('')}</ul>
 <h2>Dúvidas</h2>${x.duvidas.map(([q,a])=>`<details><summary>${q}</summary><p>${a}</p></details>`).join('')}
 <details><summary>E se doer ou eu não puder fazer?</summary><p>Pare e troque por: ${x.alt}. Se a dor continuar no dia seguinte, fale com o médico.</p></details>
 <h2>Suas últimas vezes</h2>${h.length?`${r?`<p class="rr">${I.taca} Recorde: <b>${x.u?carga(id,r):r+uni(id)}</b></p>`:''}<div class="hs">${h.map(q=>`<div><b>${data(q.t)}</b><span>${q.s.map(s=>serieTxt(id,s)).join('<br>')}</span></div>`).join('')}</div>`:'<p class="vazio">Você ainda não fez este exercício no app.</p>'}</main>`}
function exercicios(){const g=(t,l)=>`<h2 class="sec">${t}</h2><div class="grade">${l.map(i=>`<button data-a="ver" data-v="${i}">${img(i,'_p')}<b>${EX[i].n}</b><small>${EX[i].m.join(', ')}</small></button>`).join('')}</div>`;
 return `<header class="topo"><h1>Exercícios</h1><p>Toque para ver como faz.</p></header>${Object.entries(TREINOS).map(([k,t])=>g(`Treino ${k}: ${t.foco.toLowerCase()}`,t.ex.filter(i=>i!='abs'))).join('')}${g('Opções de abdominal',ABS)}
 <p class="cred">Boneco criado a partir do corpo base do MakeHuman (CC0) e adaptado de Fitnit Anatomy, de Caden Burleson (github.com/cadenburleson/fitnit-anatomy), licença <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. BodyParts3D, © The Database Center for Life Science, licença CC BY 4.0 Internacional.</p>`}
// músculos do dia: os principais em vermelho forte, os que ajudaram em vermelho claro (mobilidade não conta)
function musculos(S){const m=new Set,a=new Set;for(const e of S.ex){const x=EX[e.id];if(x.mob)continue;x.m.forEach(k=>m.add(k));x.s.forEach(k=>a.add(k))}const o=Object.keys(CORPO);return[o.filter(k=>m.has(k)),o.filter(k=>a.has(k)&&!m.has(k))]}
const corpo=S=>{const[m,a]=musculos(S),i=(k,c)=>`<img src="corpo/${k}.webp" alt="" class="${c}">`;return `<div class="corpo" role="img" aria-label="Músculos treinados: ${m.join(', ')||'nenhum'}">${i('base','')}${a.map(k=>i(CORPO[k],'aj')).join('')}${m.map(k=>i(CORPO[k],'')).join('')}</div>`};
const lista=l=>l.length>1?l.slice(0,-1).join(', ')+' e '+l.at(-1):l.join('');
function historia(){const L=db.sessoes.map((S,i)=>[S,i]).sort((a,b)=>b[0].ini-a[0].ini);
 return `<header class="topo"><h1>Histórico</h1><p>${L.length?`${L.length} ${L.length==1?'treino feito':'treinos feitos'}. Em vermelho, os músculos de cada dia.`:'Seus treinos aparecem aqui, com os músculos treinados em vermelho.'}</p></header>
 ${L.length?'':`<div class="dia">${corpo({ex:[]})}</div>`}
 ${L.map(([S,i])=>{const[m]=musculos(S),p=prs(S).length;return `<article class="dia"><div class="dt"><h2>${data(S.ini,{weekday:'long',day:'numeric',month:'long'})}</h2>${p?`<i class="pr">${p} PR</i>`:''}</div><small>Treino ${S.w}, ${Math.max(1,Math.round((S.fim-S.ini)/6e4))} min</small>
 ${corpo(S)}<p class="mt">${m.length?lista(m.map((k,j)=>j?k.toLowerCase():k)):'Só mobilidade'}</p>
 <details><summary>Ver exercícios e pesos</summary>${S.ex.map(e=>`<p><b>${EX[e.id].n}</b><br>${e.s.map(s=>serieTxt(e.id,s)).join(', ')}</p>`).join('')}<button class="texto" data-a="apagar" data-v="${i}">Apagar este treino</button></details></article>`}).join('')}`}

const A={
 aba:v=>{ir({n:v},v!='inicio'&&tela.n!='inicio');if(v=='ciclismo')Pedal.abre(()=>{if(tela.n!='ciclismo')return;const c=$('#chave')?.value;desenha();if(c&&$('#chave'))$('#chave').value=c})},
 ligar:()=>{if(!Pedal.liga($('#chave').value))aviso('Cole a chave inteira.')},atualizapedal:()=>Pedal.atualiza(),maispedais:()=>Pedal.mais(),mes:v=>{const t=$('.gm details').open;Pedal.mes(v);$('.gm details').open=t;$(`.gb [data-v="${v}"]`).focus({preventScroll:true})},ano:v=>{const t=$('.gm details').open;Pedal.ano(v);$('.gm details').open=t;$('.anos button')?.focus({preventScroll:true})},
 comecar:v=>{const a=db.atual;if(!a)return comecar(v);if(a.w==v)return A.continuar();
  if(!a.ex.some(e=>feitas(e).length))return comecar(v);
  modal(`<h2>O Treino ${a.w} está aberto</h2><p>Você já marcou séries nele. Se trocar, elas serão apagadas.</p><button class="grande" data-a="continuar">Continuar Treino ${a.w}</button><button class="texto" data-a="troca" data-v="${v}">Apagar e começar o Treino ${v}</button><button class="texto" data-a="fecha">Voltar</button>`)},
 troca:v=>comecar(v),vertreino:v=>ir({n:'ver',w:v}),
 abdominal:(v,d)=>{const e=db.atual.ex[d.i];if(feitas(e).length||e.id==v)return;e.id=v;e.s=seriesDe(v);salvar();refaz(+d.i)},
 continuar:()=>{fechaModal();ir({n:'treino'},tela.n=='ver')},ver:v=>ir({n:'exercicio',id:v}),voltar:()=>history.length>1&&history.state?.n?history.back():ir({n:'inicio'},true),
 marcar:(v,d)=>marcar(+d.i,+d.j),
 terminar:()=>terminar(),terminaja:()=>{fechaModal();terminar(true)},
 descartar:()=>pergunta('Descartar o treino?','O que você marcou hoje será apagado.','Descartar treino','descarta'),
 descarta:()=>{fechaModal();db.atual=null;salvar();paraDescanso();ir({n:'inicio'},true)},
 fecha:fechaModal,pular:paraDescanso,mais15:()=>{fimD+=15e3;totD+=15;tica()},
 apagar:v=>pergunta('Apagar este treino?','Não dá para desfazer.','Apagar treino','apaga',v),
 apaga:v=>{fechaModal();db.sessoes.splice(+v,1);salvar();desenha()},
 instalar:async()=>{convite.prompt();await convite.userChoice;convite=null;desenha()}
};
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b)A[b.dataset.a](b.dataset.v,b.dataset);else if(e.target.id=='modal')fechaModal()});
document.addEventListener('focusin',e=>{if(e.target.matches('.l input'))setTimeout(()=>e.target.select?.(),0)});
document.addEventListener('input',e=>{const d=e.target.dataset;if(!d.c)return;const x=db.atual.ex[d.i],s=x.s[d.j],n=num(e.target.value);s[d.c]=d.c=='reps'&&n!=null?Math.round(n):n;
 if(d.c=='kg')x.s.forEach((q,j)=>{if(j>d.j&&!q.ok){q.kg=n;const k=$(`#k${d.i}-${j}`);if(k)k.value=fmt(n)}});
 if(s.ok){if(!s.reps||(EX[x.id].u&&s.kg==null)){s.ok=false}marcaPR(x);const l=$(`#l${d.i}-${d.j}`);l.classList.toggle('ok',s.ok);$('.ck',l).setAttribute('aria-pressed',s.ok);progresso()}
 salvar()});
document.addEventListener('change',e=>{const d=e.target.dataset,s=d.c&&db.atual.ex[d.i].s[d.j];if(s?.pr&&d.c==(EX[db.atual.ex[d.i].id].u?'kg':'reps'))festa(db.atual.ex[d.i].id,s)});
Pedal.usa({data,I});history.replaceState({n:'inicio'},'');desenha();
if('serviceWorker'in navigator&&self===top&&isSecureContext)navigator.serviceWorker.register('sw.js').catch(()=>{});
}
