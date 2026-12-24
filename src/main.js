import './style.css';
// Beal Imports — vitrine (/) e painel do dono (/admin), ligados à API em /api (Neon Postgres).
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const brl=n=>(+n||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const ADMIN=location.pathname==='/admin'||location.pathname.startsWith('/admin/');

/* estado carregado da API: cats, products, promos (faixas), cfg (dados da loja) */
let DB={cats:[],products:[],promos:[],cfg:{card:18,bol:48,bolNote:'',stores:[]}};
let ME=null,LOCKED=false,SEC={fails:0};

async function api(path,{method='GET',body}={}){
 let r;
 try{r=await fetch('/api/'+path,{method,headers:body?{'Content-Type':'application/json'}:{},body:body?JSON.stringify(body):undefined,credentials:'same-origin'})}
 catch(e){throw new Error('Sem conexão. Confira a internet e tente de novo.')}
 let d=null;try{d=await r.json()}catch(e){}
 if(r.status===401&&ADMIN&&path!=='login'){ME=null;showLogin();throw new Error((d&&d.error)||'Faça login novamente.')}
 if(!r.ok)throw new Error((d&&d.error)||'Algo deu errado. Tente de novo.');
 return d;
}
/* roda uma ação no servidor; se falhar, mostra o erro e devolve null */
async function run(fn,okMsg,undo){try{const r=await fn();if(okMsg)toast(okMsg,undo);return r??true}catch(e){toast(e.message);return null}}
const putP=(p,patch)=>api('products?id='+p.id,{method:'PUT',body:patch}).then(r=>{Object.assign(p,r);return r});
const cat=id=>DB.cats.find(c=>c.id==id)||{name:'Sem categoria',type:'acessorio',icon:'box'};
const fin=p=>p.promo>0&&p.promo<p.price?p.promo:p.price;
const off=p=>p.promo>0&&p.promo<p.price?Math.round((1-p.promo/p.price)*100):0;
const ord=['Novo','Seminovo','Vitrine'];
const num=v=>parseFloat(String(v).replace(/\./g,'').replace(',','.'))||0;
/* arte padrão do produto quando o dono ainda não enviou foto */
const HUE={'preto':'#2b2f33','meia-noite':'#22283a','branco':'#e8ece9','transparente':'#cfe9e3','azul':'#5a7aa3','rosa':'#e7b7c2','verde':'#8fc3a5','roxo':'#8e7aa8','titânio deserto':'#c9a985','titânio natural':'#b9b3a8','dourado':'#d9c08f','vermelho':'#b8434b','prata':'#c9cdd0'};
let artN=0;
function art(p){
 const c=HUE[(p.color||'').toLowerCase()]||'#7fcdb7',k=cat(p.cat).icon,g='g'+(++artN);
 let body='';
 if(k==='phone')body=`<g transform="rotate(-14 100 104)"><rect x="62" y="34" width="76" height="146" rx="16" fill="url(#${g})"/><rect x="62" y="34" width="76" height="146" rx="16" fill="none" stroke="rgba(255,255,255,.35)"/><rect x="70" y="42" width="34" height="34" rx="9" fill="rgba(0,0,0,.22)"/><circle cx="80" cy="52" r="6" fill="#0d0f10" stroke="#555"/><circle cx="94" cy="52" r="6" fill="#0d0f10" stroke="#555"/><circle cx="80" cy="66" r="6" fill="#0d0f10" stroke="#555"/><path d="M92 112l8-8 8 8" stroke="rgba(0,0,0,.18)" stroke-width="3" fill="none"/></g>`;
 else if(k==='ear')body=`<rect x="58" y="86" width="84" height="66" rx="30" fill="url(#${g})"/><path d="M58 112h84" stroke="rgba(0,0,0,.15)"/><circle cx="100" cy="132" r="3" fill="rgba(0,0,0,.25)"/><rect x="76" y="54" width="16" height="40" rx="8" fill="url(#${g})"/><rect x="108" y="54" width="16" height="40" rx="8" fill="url(#${g})"/>`;
 else if(k==='watch')body=`<rect x="80" y="30" width="40" height="150" rx="14" fill="rgba(0,0,0,.35)"/><rect x="66" y="66" width="68" height="80" rx="20" fill="url(#${g})"/><rect x="73" y="73" width="54" height="66" rx="14" fill="#0b0d0e"/><text x="100" y="112" fill="#8ef0c4" font-size="16" font-family="Montserrat" font-weight="700" text-anchor="middle">10:09</text>`;
 else if(k==='speaker')body=`<rect x="44" y="82" width="112" height="56" rx="28" fill="url(#${g})"/><circle cx="62" cy="110" r="12" fill="rgba(0,0,0,.25)"/><circle cx="138" cy="110" r="12" fill="rgba(0,0,0,.25)"/><rect x="82" y="102" width="36" height="16" rx="5" fill="rgba(255,255,255,.3)"/>`;
 else if(k==='plug')body=`<rect x="70" y="72" width="60" height="62" rx="12" fill="url(#${g})"/><rect x="82" y="56" width="8" height="18" rx="2" fill="#9aa"/><rect x="110" y="56" width="8" height="18" rx="2" fill="#9aa"/><path d="M100 134v26c0 12 22 10 22 24" stroke="url(#${g})" stroke-width="7" fill="none" stroke-linecap="round"/>`;
 else body=`<g transform="rotate(-10 100 104)"><rect x="64" y="36" width="72" height="140" rx="18" fill="url(#${g})" opacity=".85"/><rect x="72" y="44" width="30" height="30" rx="8" fill="rgba(0,0,0,.18)"/><circle cx="100" cy="124" r="20" fill="none" stroke="rgba(255,255,255,.5)" stroke-width="3"/></g>`;
 return `<svg viewBox="0 0 200 200" role="img" aria-label="${esc(p.name)}"><defs><radialGradient id="r${g}" cx=".7" cy=".2" r=".9"><stop offset="0" stop-color="#1f3a35"/><stop offset="1" stop-color="#121516"/></radialGradient><linearGradient id="${g}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c}"/><stop offset="1" stop-color="${c}" stop-opacity=".62"/></linearGradient></defs><rect width="200" height="200" fill="url(#r${g})"/><ellipse cx="100" cy="186" rx="56" ry="7" fill="rgba(0,0,0,.45)"/>${body}</svg>`;
}
const pic=p=>p.img?`<img src="${esc(p.img)}" alt="${esc(p.name)}" loading="lazy">`:art(p);
const specs=p=>[p.storage,p.color,cat(p.cat).type==='aparelho'&&p.cond==='Seminovo'&&p.battery?`Bateria ${p.battery}%`:'',cat(p.cat).type==='acessorio'?p.compat:''].filter(Boolean).map(esc).join(' · ');

/* ---------- toast ---------- */
let tt;function toast(m,undo){const t=$('#toast');t.innerHTML=`<span>${esc(m)}</span>`+(undo?'<button>Desfazer</button>':'');if(undo)t.querySelector('button').onclick=()=>{undo();t.classList.remove('on')};t.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on'),undo?6000:2800)}

/* ---------- modal ---------- */
function openSheet(html,onReady){$('#sheet').innerHTML=html;$('#ov').classList.add('on');document.body.style.overflow='hidden';$('#sheet').querySelectorAll('[data-close]').forEach(b=>b.onclick=closeSheet);onReady&&onReady($('#sheet'))}
function closeSheet(){$('#ov').classList.remove('on');document.body.style.overflow=''}
$('#ov').addEventListener('click',e=>{if(e.target.id==='ov')closeSheet()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeSheet()});
function confirmBox(msg,ok,label='Excluir'){openSheet(`<div class="sh-h"><b>Confirmar</b><button class="x" data-close aria-label="Fechar"><svg class="ic"><use href="#i-x"/></svg></button></div><div class="sh-b"><p style="margin:0 0 18px">${esc(msg)}</p><div style="display:flex;gap:10px"><button class="btn" data-close style="flex:1">Cancelar</button><button class="btn danger" id="cOk" style="flex:1">${esc(label)}</button></div></div>`,s=>s.querySelector('#cOk').onclick=()=>{closeSheet();ok()})}

/* ---------- WhatsApp ---------- */
function waPick(msg){const st=DB.cfg.stores;openSheet(`<div class="sh-h"><b>Escolha a loja</b><button class="x" data-close aria-label="Fechar"><svg class="ic"><use href="#i-x"/></svg></button></div><div class="sh-b"><div class="pick">${st.map(s=>`<a class="btn" style="justify-content:space-between;min-height:62px;text-align:left" href="https://wa.me/55${esc(s.wa.replace(/\D/g,''))}?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener"><span><b>Atendimento ${esc(s.name)}</b><small style="display:block;color:var(--mut);font-weight:500">${esc(fmtTel(s.wa))}</small></span><svg class="ic" style="color:var(--mint)"><use href="#i-wa"/></svg></a>`).join('')}</div><p class="note">Abre o WhatsApp com a mensagem pronta.</p></div>`)}
const fmtTel=t=>{const d=String(t).replace(/\D/g,'');return d.length===11?`(${d.slice(0,2)}) ${d.slice(2,7)}-${d.slice(7)}`:t};
document.addEventListener('click',e=>{const b=e.target.closest('[data-wa]');if(b){e.preventDefault();waPick(b.dataset.wa)}});

/* =================== VITRINE =================== */
let fCat='',spotI=0,spotT;
function renderLoja(){
 const c=DB.cfg;$('#pCard').textContent=c.card+'x';$('#pBol').textContent=c.bol+'x';$('#pBolNote').textContent=c.bolNote;
 $('#heroLine').textContent=`Em até ${c.card}x no cartão ou ${c.bol}x no boleto*. Veja o preço aqui e retire na loja.`;
 const pr=DB.promos.filter(p=>p.active!==false).map(p=>`<span>${esc(p.title)}</span>`).join('');
 $('#strip').style.display=pr?'':'none';faixa($('#run'),pr,40);try{localStorage.setItem('beal_faixa',pr)}catch{}
 const live=DB.products.filter(p=>p.visible);
 $('#chips').innerHTML=`<button class="chip ${fCat?'':'on'}" data-c="">Tudo <em>${live.length}</em></button>`+DB.cats.map(k=>{const n=live.filter(p=>p.cat===k.id).length;return n?`<button class="chip ${fCat==k.id?'on':''}" data-c="${esc(k.id)}">${esc(k.name)} <em>${n}</em></button>`:''}).join('');
 grid();
 $('#stores').innerHTML=c.stores.map(s=>`<article class="store">${s.img?`<div class="ph" style="background-image:url('${esc(s.img)}')"></div>`:''}<div class="in"><div class="mono lbl">${esc(s.sub)}</div><h3>Atendimento ${esc(s.name)}</h3><div class="ad"><svg class="ic"><use href="#i-pin"/></svg><span>${esc(s.addr)}<br>Francisco Beltrão · PR</span></div><div class="acts"><a class="btn sm pri" href="https://wa.me/55${esc(s.wa.replace(/\D/g,''))}" target="_blank" rel="noopener"><svg class="ic"><use href="#i-wa"/></svg><span>${esc(fmtTel(s.wa))}</span></a><a class="btn sm" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(s.addr.split('·')[0]+' Francisco Beltrão PR')}" target="_blank" rel="noopener"><svg class="ic"><use href="#i-pin"/></svg>Como chegar</a></div></div></article>`).join('');
 spot();
}
function credit(){const n=$('#vitrine .note');if(!n)return;const demo=DB.products.some(p=>(p.img||'').startsWith('/img/'));
 n.textContent='*Parcelamento no boleto mediante análise bancária. Preços sujeitos a alteração; confirme no WhatsApp.'+(demo?' Fotos de demonstração: Wikimedia Commons (CC BY / CC BY-SA).':'')}
function grid(){credit();
 const q=$('#q').value.trim().toLowerCase(),cond=$('#fCond').value,so=$('#sort').value;
 let L=DB.products.filter(p=>p.visible&&(!fCat||p.cat==fCat)&&(!cond||p.cond===cond)&&(!q||[p.name,p.storage,p.color,p.compat,cat(p.cat).name].join(' ').toLowerCase().includes(q)));
 L.sort((a,b)=>(b.stock>0)-(a.stock>0)||(so==='low'?fin(a)-fin(b):so==='high'?fin(b)-fin(a):so==='promo'?off(b)-off(a):(b.featured-a.featured)||off(b)-off(a)));
 $('#vCount').textContent=L.length+(L.length===1?' produto':' produtos');
 $('#grid').innerHTML=L.length?L.map(p=>{const o=off(p),low=p.stock>0&&p.stock<=2&&cat(p.cat).type==='aparelho';return `<button class="card ${p.stock>0?'':'out'}" data-p="${esc(p.id)}"><div class="art">${pic(p)}</div><div class="badges"><span class="bd">${esc(p.stock>0?p.cond:'Esgotado')}</span>${o?`<span class="bd off">-${o}%</span>`:''}</div><div class="in"><h3>${esc(p.name)}</h3><div class="spec">${specs(p)}</div><div class="price">${o?`<div class="old">${brl(p.price)}</div>`:''}<div class="now">${brl(fin(p))}</div><div class="inst">em até ${DB.cfg.card}x no cartão</div>${low?`<div class="stockw"><svg class="ic" style="width:13px;height:13px"><use href="#i-alert"/></svg>${p.stock===1?'Última unidade':'Últimas '+p.stock+' unidades'}</div>`:''}</div></div></button>`}).join(''):`<div class="empty">Nada encontrado com esses filtros.<br><button class="btn sm" style="margin-top:14px" id="clr">Limpar filtros</button></div>`;
 const clr=$('#clr');if(clr)clr.onclick=()=>{fCat='';$('#q').value='';$('#fCond').value='';renderLoja()};
}
function spot(){
 const F=DB.products.filter(p=>p.visible&&p.featured&&p.stock>0);const el=$('#spot');
 if(!F.length){el.style.display='none';return}el.style.display='';
 spotI%=F.length;const p=F[spotI],o=off(p);
 el.innerHTML=`<div class="art">${pic(p)}</div><div><div class="mono lbl">Em destaque</div><h3>${esc(p.name)}</h3><div class="spec">${esc(p.cond)}${p.storage?' · '+esc(p.storage):''}</div><div style="margin-top:6px">${o?`<span class="old">${brl(p.price)}</span> `:''}<span class="now">${brl(fin(p))}</span></div><button class="btn sm" style="margin-top:10px" data-p="${esc(p.id)}">Ver detalhes<svg class="ic"><use href="#i-plus"/></svg></button><div class="dots">${F.map((_,i)=>`<i class="${i===spotI?'on':''}"></i>`).join('')}</div></div>`;
 clearTimeout(spotT);spotT=setTimeout(()=>{spotI++;if(!ADMIN)spot()},3500);
}
function detail(id){
 const p=DB.products.find(x=>x.id==id);if(!p)return;const o=off(p),k=cat(p.cat);
 const msg=`Olá! Vi no site da Beal: ${p.name}${p.storage?' '+p.storage:''}${p.color?' '+p.color:''} (${p.cond}) por ${brl(fin(p))}. Ainda está disponível?`;
 openSheet(`<div class="sh-h"><b>${esc(k.name)}</b><button class="x" data-close aria-label="Fechar"><svg class="ic"><use href="#i-x"/></svg></button></div><div class="sh-b det"><div class="art">${pic(p)}</div><h2>${esc(p.name)}</h2><div class="kv"><span>${esc(p.cond)}</span>${p.storage?`<span>${esc(p.storage)}</span>`:''}${p.color?`<span>${esc(p.color)}</span>`:''}${p.battery&&p.cond==='Seminovo'?`<span>Bateria ${esc(p.battery)}%</span>`:''}${p.compat?`<span>${esc(p.compat)}</span>`:''}</div>${o?`<div class="old">${brl(p.price)} <span class="bd off" style="text-decoration:none;margin-left:6px">-${o}%</span></div>`:''}<div class="now">${brl(fin(p))}</div><div class="inst">em até ${DB.cfg.card}x no cartão · ${DB.cfg.bol}x no boleto*</div>${p.desc?`<p>${esc(p.desc)}</p>`:''}<p style="font-size:13px;color:${p.stock>0?'var(--mint)':'var(--red)'}">${p.stock>0?(p.stock<=2?(p.stock===1?'Última unidade em estoque':`Últimas ${p.stock} unidades em estoque`):'Disponível em estoque'):'Esgotado no momento — peça para avisar quando chegar'}</p><button class="btn pri" style="width:100%" data-wa="${esc(p.stock>0?msg:`Olá! Quero ser avisado quando chegar: ${p.name} ${p.storage||''}.`)}"><svg class="ic"><use href="#i-wa"/></svg><span>${p.stock>0?'Quero esse — chamar no WhatsApp':'Avise-me quando chegar'}</span></button><p class="note">*${esc(DB.cfg.bolNote)}</p></div>`);
}
$('#chips').addEventListener('click',e=>{const b=e.target.closest('[data-c]');if(b){fCat=b.dataset.c;renderLoja()}});
['#q','#fCond','#sort'].forEach(s=>$(s).addEventListener('input',grid));
document.addEventListener('click',e=>{const b=e.target.closest('[data-p]');if(b&&!ADMIN)detail(b.dataset.p)});
$('#burger').onclick=()=>{$('#burger').classList.toggle('x');$('#menu').classList.toggle('on')};
$('#menu').onclick=e=>{if(e.target.closest('a')){$('#burger').classList.remove('x');$('#menu').classList.remove('on')}};
addEventListener('scroll',()=>$('#top').classList.toggle('sc',scrollY>10),{passive:true});

/* =================== LOGIN =================== */
function showLogin(){
 $$('.view').forEach(v=>v.classList.toggle('on',v.id==='v-login'));document.title='Beal · Entrar';closeSheet();
 setTimeout(()=>$('#lu').focus(),50);
}
$('#lpeye').onclick=()=>{const i=$('#lp'),sh=i.type==='password';i.type=sh?'text':'password';$('#lpeye').innerHTML=`<svg class="ic"><use href="#i-${sh?'eyeoff':'eye'}"/></svg>`};
$('#lform').onsubmit=async e=>{e.preventDefault();const btn=$('#lform .btn.pri');if(btn.disabled)return;
 btn.disabled=true;btn.querySelector('span').textContent='Entrando…';
 try{const r=await api('login',{method:'POST',body:{email:$('#lu').value.trim(),pass:$('#lp').value,remember:$('#lrem').checked}});
  ME=r.email;$('#lerr').classList.remove('on');$('#lp').value='';await openPainel();
 }catch(err){$('#lerr span').textContent=err.message;$('#lerr').classList.add('on');const f=$('#lform');f.classList.remove('shake');void f.offsetWidth;f.classList.add('shake')}
 finally{btn.disabled=false;btn.querySelector('span').textContent='Entrar no painel'}};

/* =================== PAINEL =================== */
let tab='inicio',aq='',acat='';
async function openPainel(){
 $$('.view').forEach(v=>v.classList.toggle('on',v.id==='v-painel'));document.title='Beal · Painel';
 $('#amain').innerHTML='<p class="note">Carregando…</p>';
 try{
  const [products,cats,promos,s]=await Promise.all([api('products'),api('categories'),api('banners'),api('settings')]);
  DB={products,cats,promos,cfg:s.store};ME=s.email;LOCKED=!!s.accountLocked;SEC=s.security||{fails:0};renderPainel();
 }catch(e){if(ME)$('#amain').innerHTML=`<div class="empty">${esc(e.message)}<br><button class="btn sm" style="margin-top:14px" id="retry">Tentar de novo</button></div>`;const r=$('#retry');if(r)r.onclick=openPainel}
}
$('#tabs').onclick=e=>{const b=e.target.closest('[data-t]');if(b){tab=b.dataset.t;renderPainel();scrollTo(0,0)}};
/* puxar para atualizar (public/ptr.js): no painel busca os dados e continua na mesma aba */
if(ADMIN)window.ptrApp={atualizar:()=>ME?openPainel():false};
$('#logout').onclick=async()=>{await run(()=>api('session',{method:'DELETE'}));ME=null;showLogin();toast('Você saiu do painel.')};
function renderPainel(){
 $('#aWho').textContent=ME||'';
 $$('#tabs button').forEach(b=>b.classList.toggle('on',b.dataset.t===tab));
 ({inicio:pInicio,produtos:pProdutos,promos:pPromos,cats:pCats,loja:pLoja})[tab]();
}
const lowL=()=>DB.products.filter(p=>p.stock<=p.min);
function pInicio(){
 const P=DB.products,vis=P.filter(p=>p.visible&&p.stock>0).length,pr=P.filter(off).length,low=lowL();
 $('#amain').innerHTML=`<div class="ttl"><div><h1>Olá, Beal.</h1><p>Tudo o que você muda aqui aparece na vitrine na hora.</p></div><button class="btn pri" id="newP"><svg class="ic"><use href="#i-plus"/></svg><span>Novo produto</span></button></div>
 ${SEC.fails?`<div class="err on" style="margin-bottom:14px"><svg class="ic"><use href="#i-alert"/></svg><span>${SEC.fails} ${SEC.fails===1?'tentativa':'tentativas'} de login com senha errada nas últimas 24h${SEC.last?' (última às '+new Date(SEC.last).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})+')':''}. Se não foi você, fale com o suporte.</span></div>`:''}
 <div class="stats"><button class="st hl" data-go="produtos"><span class="n">${vis}</span><span class="k">Na vitrine agora</span></button><button class="st" data-go="promos"><span class="n">${pr}</span><span class="k">Em promoção</span></button><button class="st ${low.length?'w':''}" data-go="produtos" data-f="low"><span class="n">${low.length}</span><span class="k">Estoque baixo</span></button><button class="st" data-go="produtos" data-f="hid"><span class="n">${P.filter(p=>!p.visible).length}</span><span class="k">Ocultos da vitrine</span></button></div>
 <div class="two"><section class="panel"><h2>Repor estoque <span class="pill w">${low.length}</span></h2>${low.length?low.map(p=>`<div class="li"><div class="th">${pic(p)}</div><div class="t"><b>${esc(p.name)}</b><small>${p.stock} em estoque · alerta em ${p.min}</small></div><span class="pill ${p.stock?'w':'r'}">${p.stock?'Baixo':'Zerado'}</span></div>`).join(''):'<p class="note" style="margin:0">Nenhum produto abaixo do mínimo.</p>'}</section>
 <section class="panel"><h2>Em destaque no topo do site</h2>${P.filter(p=>p.featured).map(p=>`<div class="li"><div class="th">${pic(p)}</div><div class="t"><b>${esc(p.name)}</b><small>${brl(fin(p))}${off(p)?' · -'+off(p)+'%':''}</small></div><span class="pill ${p.visible&&p.stock?'g':''}">${p.visible&&p.stock?'No ar':'Fora'}</span></div>`).join('')||'<p class="note" style="margin:0">Marque produtos como destaque no cadastro.</p>'}</section></div>`;
 $('#newP').onclick=()=>form();
 $$('[data-go]').forEach(b=>b.onclick=()=>{tab=b.dataset.go;aq=b.dataset.f==='low'?'@baixo':b.dataset.f==='hid'?'@oculto':'';renderPainel()});
}
function pProdutos(){
 $('#amain').innerHTML=`<div class="ttl"><div><h1>Produtos</h1><p>${DB.products.length} cadastrados · estoque ligado direto à vitrine</p></div><button class="btn pri" id="newP"><svg class="ic"><use href="#i-plus"/></svg><span>Novo produto</span></button></div>
 <div class="tools"><label class="search"><svg class="ic"><use href="#i-search"/></svg><input id="aq" type="search" placeholder="Buscar produto" value="${esc(aq.startsWith('@')?'':aq)}"></label><select class="sel" id="acat"><option value="">Todas as categorias</option>${DB.cats.map(c=>`<option value="${esc(c.id)}" ${acat==c.id?'selected':''}>${esc(c.name)}</option>`).join('')}</select></div>
 <div class="chips" id="aflt">${[['','Todos'],['@baixo','Estoque baixo'],['@oculto','Ocultos'],['@promo','Em promoção']].map(([v,l])=>`<button class="chip ${aq===v||(!aq.startsWith('@')&&!v)?'on':''}" data-f="${v}">${l}</button>`).join('')}</div>
 <div id="plist"></div>`;
 $('#newP').onclick=()=>form();
 $('#aq').oninput=e=>{aq=e.target.value;plist()};$('#acat').onchange=e=>{acat=e.target.value;plist()};
 $('#aflt').onclick=e=>{const b=e.target.closest('[data-f]');if(b){aq=b.dataset.f;$('#aq').value='';$$('#aflt .chip').forEach(c=>c.classList.toggle('on',c===b));plist()}};
 plist();
}
function plist(){
 const el=$('#plist');if(!el)return;const q=aq.toLowerCase();
 const L=DB.products.filter(p=>(!acat||p.cat==acat)&&(q==='@baixo'?p.stock<=p.min:q==='@oculto'?!p.visible:q==='@promo'?off(p):!q||(p.name+' '+(p.storage||'')+' '+(p.color||'')).toLowerCase().includes(q)));
 el.innerHTML=L.length?L.map(p=>{const o=off(p);return `<article class="prow" data-id="${esc(p.id)}"><div class="th">${pic(p)}</div><div><h3>${esc(p.name)} ${p.featured?'<svg class="ic" style="width:14px;height:14px;color:var(--mint);vertical-align:-2px"><use href="#i-star"/></svg>':''}</h3><div class="m">${esc(cat(p.cat).name)} · ${esc(p.cond)}${specs(p)?' · '+specs(p):''}</div><div class="pr">${o?`<span class="old">${brl(p.price)}</span>`:''}<b>${brl(fin(p))}</b>${o?`<span class="pill g">-${o}%</span>`:''}${p.stock<=p.min?`<span class="pill ${p.stock?'w':'r'}">${p.stock?'Estoque baixo':'Zerado'}</span>`:''}</div></div>
 <div class="ctl"><div class="stp"><button data-a="m" aria-label="Diminuir">−</button><span>${p.stock}</span><button data-a="p" aria-label="Aumentar">+</button></div><label class="tg"><input type="checkbox" data-a="v" ${p.visible?'checked':''}><span>Vitrine</span></label><div class="ra"><button class="icb" data-a="e" aria-label="Editar"><svg class="ic"><use href="#i-edit"/></svg></button><button class="icb r" data-a="d" aria-label="Excluir"><svg class="ic"><use href="#i-trash"/></svg></button></div></div></article>`}).join(''):'<div class="empty">Nenhum produto aqui.</div>';
}
/* estoque: junta cliques rápidos em uma só gravação */
const stockT={};
document.addEventListener('click',e=>{
 const a=e.target.closest('#plist [data-a]');if(!a||a.dataset.a==='v')return;
 const p=DB.products.find(x=>x.id==a.closest('[data-id]').dataset.id);if(!p)return;
 if(a.dataset.a==='p'||a.dataset.a==='m'){
  if(stockT[p.id]==null)stockT[p.id]={old:p.stock};
  p.stock=Math.max(0,p.stock+(a.dataset.a==='p'?1:-1));plist();
  clearTimeout(stockT[p.id].t);stockT[p.id].t=setTimeout(async()=>{const old=stockT[p.id].old;delete stockT[p.id];
   if(!await run(()=>putP(p,{stock:p.stock}))){p.stock=old}plist()},600);
 }
 if(a.dataset.a==='e')form(p);
 if(a.dataset.a==='d')confirmBox(`Excluir "${p.name}"? Ele sai da vitrine.`,async()=>{
  if(!await run(()=>api('products?id='+p.id,{method:'DELETE'})))return;
  DB.products=DB.products.filter(x=>x!==p);plist();
  toast('Produto excluído.',()=>run(async()=>{const r=await api('products',{method:'POST',body:p});DB.products.unshift(r);plist()},'Produto restaurado.'))});
});
document.addEventListener('change',async e=>{const a=e.target.closest('#plist [data-a="v"]');if(!a)return;const p=DB.products.find(x=>x.id==a.closest('[data-id]').dataset.id);
 const v=a.checked;if(!await run(()=>putP(p,{visible:v}),v?'Agora aparece na vitrine.':'Escondido da vitrine.'))a.checked=!v});

/* reduz a foto no próprio celular antes de enviar (máx. 1000px, JPEG) */
function shrink(file){return new Promise((ok,no)=>{const r=new FileReader();r.onerror=()=>no(new Error('Não consegui ler a foto.'));r.onload=()=>{const im=new Image();im.onerror=()=>no(new Error('Arquivo de imagem inválido.'));im.onload=()=>{const m=1000,sc=Math.min(1,m/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*sc);c.height=Math.round(im.height*sc);c.getContext('2d').drawImage(im,0,0,c.width,c.height);ok(c.toDataURL('image/jpeg',.82))};im.src=r.result};r.readAsDataURL(file)})}

function form(src){
 const isNew=!src;const p=src?{...src}:{name:'',cat:acat||DB.cats[0]?.id,cond:'Novo',storage:'',color:'',battery:'',compat:'',price:'',promo:'',stock:1,min:1,visible:true,featured:false,desc:'',img:''};
 let newImg=null;
 openSheet(`<div class="sh-h"><b>${isNew?'Novo produto':'Editar produto'}</b><button class="x" data-close aria-label="Fechar"><svg class="ic"><use href="#i-x"/></svg></button></div>
 <form class="sh-b" id="pf" novalidate><div class="fgrid">
 <div class="fld full up"><div class="th" id="fimg">${pic(p)}</div><div style="display:grid;gap:8px"><label class="btn sm"><svg class="ic"><use href="#i-cam"/></svg><span id="fimgl">${p.img?'Trocar foto':'Enviar foto'}</span><input type="file" accept="image/*" id="ffile" hidden></label>${p.img?'<button type="button" class="btn sm ghost" id="frm">Remover foto</button>':''}<span class="hint" style="font-size:11.5px;color:var(--mut)">Tire a foto pelo celular. Sem foto, a vitrine mostra uma arte na cor do aparelho.</span></div></div>
 <div class="fld full"><label for="fn">Nome do produto *</label><input class="inp" id="fn" value="${esc(p.name)}" placeholder="Ex.: iPhone 15 Pro" maxlength="120"></div>
 <div class="fld"><label for="fc">Categoria</label><select class="inp sel" id="fc">${DB.cats.map(c=>`<option value="${esc(c.id)}" ${c.id==p.cat?'selected':''}>${esc(c.name)}</option>`).join('')}</select></div>
 <div class="fld"><label>Condição</label><div class="segs" id="fcond">${ord.map(o=>`<button type="button" class="${p.cond===o?'on':''}">${o}</button>`).join('')}</div></div>
 <div id="dyn" class="full fgrid" style="grid-column:1/-1"></div>
 <div class="fld"><label for="fpr">Preço (R$) *</label><input class="inp" id="fpr" inputmode="decimal" value="${p.price?esc(String(p.price).replace('.',',')):''}" placeholder="0,00"></div>
 <div class="fld"><label for="fpp">Preço promocional (R$)</label><input class="inp" id="fpp" inputmode="decimal" value="${p.promo?esc(String(p.promo).replace('.',',')):''}" placeholder="Deixe vazio se não tiver"></div>
 <div class="fld"><label for="fs">Quantidade em estoque</label><input class="inp" id="fs" type="number" min="0" inputmode="numeric" value="${esc(p.stock)}"></div>
 <div class="fld"><label for="fm">Avisar quando chegar em</label><input class="inp" id="fm" type="number" min="0" inputmode="numeric" value="${esc(p.min)}"><span class="hint">Alerta de estoque baixo no painel.</span></div>
 <div class="fld full"><label for="fd">Descrição na vitrine</label><textarea class="inp" id="fd" maxlength="1000" placeholder="Garantia, o que acompanha, estado…">${esc(p.desc)}</textarea></div>
 <div class="full" style="display:flex;flex-wrap:wrap;gap:18px"><label class="tg"><input type="checkbox" id="fv" ${p.visible?'checked':''}>Mostrar na vitrine</label><label class="tg"><input type="checkbox" id="ff" ${p.featured?'checked':''}>Destaque no topo do site</label></div>
 <div class="full pv" id="fpv"></div>
 <div class="err full" id="ferr"><svg class="ic"><use href="#i-alert"/></svg><span></span></div>
 </div></form><div class="foot"><button class="btn" data-close>Cancelar</button><button class="btn pri" id="fsave"><span>${isNew?'Publicar na vitrine':'Salvar alterações'}</span></button></div>`,s=>{
  const dyn=()=>{const t=cat($('#fc').value).type,semi=p.cond==='Seminovo';
   $('#dyn').innerHTML=t==='aparelho'?`<div class="fld"><label for="fst">Armazenamento / versão</label><input class="inp" id="fst" value="${esc(p.storage)}" placeholder="128GB, 256GB, GPS…" list="stl"><datalist id="stl"><option>64GB<option>128GB<option>256GB<option>512GB<option>1TB</datalist></div><div class="fld"><label for="fco">Cor</label><input class="inp" id="fco" value="${esc(p.color)}" placeholder="Preto, Titânio natural…"></div>${semi?`<div class="fld"><label for="fb">Saúde da bateria (%)</label><input class="inp" id="fb" type="number" min="50" max="100" inputmode="numeric" value="${esc(p.battery??'')}" placeholder="Ex.: 88"></div>`:''}`
   :`<div class="fld"><label for="fcp">Compatível com</label><input class="inp" id="fcp" value="${esc(p.compat)}" placeholder="iPhone 15, Bluetooth, USB-C…"></div><div class="fld"><label for="fco">Cor</label><input class="inp" id="fco" value="${esc(p.color)}" placeholder="Opcional"></div>`;
   s.querySelectorAll('#dyn input').forEach(i=>i.oninput=sync)};
  const sync=()=>{p.name=$('#fn').value;p.cat=+$('#fc').value;p.price=num($('#fpr').value);p.promo=num($('#fpp').value);p.stock=Math.max(0,parseInt($('#fs').value)||0);p.min=Math.max(0,parseInt($('#fm').value)||0);p.desc=$('#fd').value;p.visible=$('#fv').checked;p.featured=$('#ff').checked;
   if($('#fst'))p.storage=$('#fst').value;if($('#fco'))p.color=$('#fco').value;if($('#fb'))p.battery=$('#fb').value;if($('#fcp'))p.compat=$('#fcp').value;
   const o=off(p);$('#fpv').innerHTML=`<svg class="ic" style="color:var(--mint)"><use href="#i-eye"/></svg><span>Na vitrine: <b>${brl(fin(p))}</b>${o?` <span class="old">${brl(p.price)}</span> <span class="pill g">-${o}%</span>`:''}${p.promo&&p.promo>=p.price?' <span class="pill w">Promo maior que o preço</span>':''}</span>`;
   if(!p.img&&!newImg)$('#fimg').innerHTML=art(p)};
  s.querySelectorAll('#fcond button').forEach(b=>b.onclick=()=>{p.cond=b.textContent;s.querySelectorAll('#fcond button').forEach(x=>x.classList.toggle('on',x===b));sync();dyn()});
  $('#fc').onchange=()=>{sync();dyn();sync()};
  s.querySelectorAll('#pf input,#pf textarea').forEach(i=>i.addEventListener('input',sync));
  $('#ffile').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{newImg=await shrink(f);$('#fimg').innerHTML=`<img src="${newImg}" alt="">`;$('#fimgl').textContent='Trocar foto'}catch(er){toast(er.message)}};
  const rm=$('#frm');if(rm)rm.onclick=()=>{p.img='';newImg=null;rm.remove();sync()};
  $('#pf').onsubmit=e=>e.preventDefault();
  const err=m=>{$('#ferr span').textContent=m;$('#ferr').classList.add('on')};
  $('#fsave').onclick=async()=>{sync();const btn=$('#fsave');if(btn.disabled)return;
   const er=!p.name.trim()?'Dê um nome ao produto.':!p.price?'Informe o preço.':p.promo&&p.promo>=p.price?'O preço promocional precisa ser menor que o preço normal.':!DB.cats.length?'Crie uma categoria primeiro.':'';
   if(er)return err(er);
   btn.disabled=true;const lbl=btn.querySelector('span'),old=lbl.textContent;
   try{
    if(newImg){lbl.textContent='Enviando foto…';p.img=(await api('upload',{method:'POST',body:{data:newImg}})).url}
    lbl.textContent='Salvando…';
    const body={name:p.name.trim(),cat:p.cat,cond:p.cond,storage:p.storage||'',color:p.color||'',battery:p.cond==='Seminovo'?p.battery:'',compat:p.compat||'',price:p.price,promo:p.promo||0,stock:p.stock,min:p.min,visible:p.visible,featured:p.featured,desc:p.desc,img:p.img||''};
    const r=isNew?await api('products',{method:'POST',body}):await api('products?id='+src.id,{method:'PUT',body});
    if(isNew)DB.products.unshift(r);else Object.assign(src,r);
    closeSheet();renderPainel();toast(isNew?'Publicado na vitrine.':'Alterações salvas.');
   }catch(e){err(e.message)}finally{btn.disabled=false;lbl.textContent=old}};
  dyn();sync();
 });
}

let ptab='prod',pq='',pcat='';
function pPromos(){
 const T=[['prod','Por produto','Um aparelho de cada vez'],['massa','Em massa','Mesmo % em vários'],['faixa','Faixas do site','Avisos que rolam no topo']];
 $('#amain').innerHTML=`<div class="ttl"><div><h1>Promoções</h1><p>${DB.products.filter(off).length} produtos em promoção agora. Escolha como quer criar:</p></div></div>
 <div class="ptabs">${T.map(([k,l,d])=>`<button class="${ptab===k?'on':''}" data-pt="${k}"><b>${l}</b><small>${d}</small></button>`).join('')}</div><div id="pbody"></div>`;
 $$('.ptabs button').forEach(b=>b.onclick=()=>{ptab=b.dataset.pt;pPromos()});
 ({prod:promoProd,massa:promoMassa,faixa:promoFaixa})[ptab]();
}
function promoProd(){
 $('#pbody').innerHTML=`<p class="help">Toque num desconto rápido ou digite o preço promocional. O preço normal aparece riscado na vitrine na hora.</p>
 <div class="tools"><label class="search"><svg class="ic"><use href="#i-search"/></svg><input id="pq" type="search" placeholder="Buscar produto" value="${esc(pq)}"></label><select class="sel" id="pcat"><option value="">Todas as categorias</option>${DB.cats.map(c=>`<option value="${esc(c.id)}" ${pcat==c.id?'selected':''}>${esc(c.name)}</option>`).join('')}</select></div><div id="pp"></div>`;
 $('#pq').oninput=e=>{pq=e.target.value;list()};$('#pcat').onchange=e=>{pcat=e.target.value;list()};
 const list=()=>{const q=pq.toLowerCase(),L=DB.products.filter(p=>(!pcat||p.cat==pcat)&&(!q||p.name.toLowerCase().includes(q)));
  $('#pp').innerHTML=L.map(p=>{const o=off(p);return `<article class="prm ${o?'is':''}" data-id="${esc(p.id)}"><div class="th">${pic(p)}</div><div class="t"><b>${esc(p.name)}${p.storage?' '+esc(p.storage):''}</b><small>Preço normal ${brl(p.price)}</small><div class="st2">${o?`<span class="pill g">Em promoção · -${o}%</span> <b>${brl(fin(p))}</b>`:'<span class="pill">Sem promoção</span>'}</div></div>
  <div class="pc"><div class="q">${[5,10,15,20].map(n=>`<button data-pc="${n}">-${n}%</button>`).join('')}</div><div class="pin"><label>R$<input inputmode="decimal" data-pv placeholder="Preço promocional" value="${o?String(p.promo).replace('.',','):''}" aria-label="Preço promocional de ${esc(p.name)}"></label>${o?'<button class="btn sm danger" data-rm>Tirar</button>':''}</div></div></article>`}).join('')||'<div class="empty">Nenhum produto encontrado.</div>';
 };
 const set=async(p,v)=>{const old=p.promo;if(await run(()=>putP(p,{promo:v}),v?`${p.name}: ${brl(v)} na vitrine.`:`Promoção de ${p.name} removida.`,()=>run(()=>putP(p,{promo:old})).then(list)))list()};
 $('#pp').onclick=e=>{const r=e.target.closest('[data-id]');if(!r)return;const p=DB.products.find(x=>x.id==r.dataset.id);
  const b=e.target.closest('[data-pc]');if(b)set(p,Math.round(p.price*(1-b.dataset.pc/100)));
  if(e.target.closest('[data-rm]'))set(p,0)};
 $('#pp').onchange=e=>{const i=e.target.closest('[data-pv]');if(!i)return;const p=DB.products.find(x=>x.id==i.closest('[data-id]').dataset.id);
  const v=num(i.value);
  if(v&&v>=p.price){toast('O preço promocional precisa ser menor que '+brl(p.price)+'.');i.value='';return}set(p,v)};
 list();
}
function promoMassa(){
 $('#pbody').innerHTML=`<section class="panel"><p class="help" style="margin-top:0">Para campanhas como a Black Friday: aplica o mesmo desconto em uma categoria inteira ou em toda a loja. Para mudar um produto só, use <button class="lnk" data-pt2="prod">Por produto</button>.</p><div class="disc"><div class="fld" style="margin:0"><label for="dc">Aplicar em</label><select class="inp sel" id="dc"><option value="">Todos os produtos</option>${DB.cats.map(c=>`<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('')}</select></div><div class="fld" style="margin:0"><label for="dp">Desconto %</label><input class="inp" id="dp" type="number" min="1" max="90" value="10" inputmode="numeric"></div><button class="btn pri" id="dapl"><span>Aplicar desconto</span></button><button class="btn danger" id="drm">Tirar promoções</button></div><p class="note" id="dinfo"></p></section>`;
 $('[data-pt2]').onclick=()=>{ptab='prod';pPromos()};
 const info=()=>{const c=$('#dc').value,L=DB.products.filter(p=>!c||p.cat==c),pc=Math.min(90,Math.max(1,+$('#dp').value||0));$('#dinfo').textContent=`Vai mudar ${L.length} ${L.length===1?'produto':'produtos'}. Ex.: ${L[0]?L[0].name+' de '+brl(L[0].price)+' por '+brl(Math.round(L[0].price*(1-pc/100))):''}`};
 $('#dc').onchange=info;$('#dp').oninput=info;info();
 const go=async percent=>{const c=$('#dc').value,snap=DB.products.map(p=>({id:p.id,promo:p.promo}));
  const r=await run(()=>api('bulk-promo',{method:'POST',body:{cat:c||null,percent}}),percent?`Desconto de ${percent}% aplicado.`:'Promoções removidas.',
   ()=>run(async()=>{DB.products=await api('bulk-promo',{method:'POST',body:{restore:snap}});pPromos()}));
  if(r){DB.products=r;pPromos()}};
 $('#dapl').onclick=()=>go(Math.min(90,Math.max(1,+$('#dp').value||0)));
 $('#drm').onclick=()=>confirmBox('Tirar a promoção de todos os produtos selecionados?',()=>go(0),'Tirar promoções');
}
function promoFaixa(){
 $('#pbody').innerHTML=`<section class="panel"><h2>Faixas de aviso <button class="btn sm" id="pnew"><svg class="ic"><use href="#i-plus"/></svg>Nova</button></h2><p class="help" style="margin-top:0">São só textos de aviso (ex.: "18x no cartão") que passam rolando no topo da vitrine. Não mudam preço.</p><div id="plst"></div></section>`;
 const draw=()=>{$('#plst').innerHTML=DB.promos.map(p=>`<div class="li" data-id="${esc(p.id)}"><input class="inp" value="${esc(p.title)}" data-k="t" maxlength="80" aria-label="Texto da faixa" style="min-height:44px"><label class="tg"><input type="checkbox" data-k="a" ${p.active?'checked':''} aria-label="Mostrar no site"></label><button class="icb r" data-k="d" aria-label="Excluir faixa"><svg class="ic"><use href="#i-trash"/></svg></button></div>`).join('')||'<p class="note">Nenhuma faixa.</p>';
  $$('#plst [data-k]').forEach(el=>{const p=DB.promos.find(x=>x.id==el.closest('[data-id]').dataset.id);
   if(el.dataset.k==='t')el.onchange=async()=>{const t=el.value.trim();if(!t){el.value=p.title;return}const r=await run(()=>api('banners?id='+p.id,{method:'PUT',body:{title:t}}),'Faixa atualizada.');if(r)Object.assign(p,r)};
   if(el.dataset.k==='a')el.onchange=async()=>{const v=el.checked;const r=await run(()=>api('banners?id='+p.id,{method:'PUT',body:{active:v}}),v?'Faixa aparecendo no site.':'Faixa escondida.');if(r)Object.assign(p,r);else el.checked=!v};
   if(el.dataset.k==='d')el.onclick=async()=>{if(!await run(()=>api('banners?id='+p.id,{method:'DELETE'})))return;DB.promos=DB.promos.filter(x=>x!==p);draw();
    toast('Faixa excluída.',()=>run(async()=>{DB.promos.unshift(await api('banners',{method:'POST',body:{title:p.title,active:p.active}}));draw()}))}})};
 $('#pnew').onclick=async()=>{const r=await run(()=>api('banners',{method:'POST',body:{title:'Nova promoção',active:true}}));if(r){DB.promos.unshift(r);draw();const i=$('#plst input');i.focus();i.select()}};
 draw();
}
function pCats(){
 $('#amain').innerHTML=`<div class="ttl"><div><h1>Categorias</h1><p>Crie quantas quiser. "Aparelho" pede armazenamento, cor e bateria; "Acessório" pede compatibilidade.</p></div></div>
 <section class="panel"><h2>Nova categoria</h2><div class="newcat"><input class="inp" id="cn" maxlength="60" placeholder="Ex.: Notebooks, Perfumes, Películas"><div class="segs" id="ct"><button type="button" class="on" data-v="aparelho">Aparelho</button><button type="button" data-v="acessorio">Acessório</button></div><button class="btn pri" id="cadd"><span>Criar</span></button></div></section>
 <section class="panel"><h2>Suas categorias</h2>${DB.cats.map(c=>{const n=DB.products.filter(p=>p.cat==c.id).length;return `<div class="catrow" data-id="${esc(c.id)}"><input class="inp" value="${esc(c.name)}" maxlength="60" aria-label="Nome da categoria"><span class="pill">${n} ${n===1?'item':'itens'}</span><select class="sel" style="min-height:44px" aria-label="Tipo"><option value="aparelho" ${c.type==='aparelho'?'selected':''}>Aparelho</option><option value="acessorio" ${c.type==='acessorio'?'selected':''}>Acessório</option></select><button class="icb r" aria-label="Excluir"><svg class="ic"><use href="#i-trash"/></svg></button></div>`}).join('')||'<p class="note">Nenhuma categoria ainda.</p>'}</section>`;
 let ty='aparelho';$$('#ct button').forEach(b=>b.onclick=()=>{ty=b.dataset.v;$$('#ct button').forEach(x=>x.classList.toggle('on',x===b))});
 $('#cadd').onclick=async()=>{const n=$('#cn').value.trim();if(!n){$('#cn').focus();return}const r=await run(()=>api('categories',{method:'POST',body:{name:n,type:ty}}),'Categoria criada.');if(r){DB.cats.push(r);pCats()}};
 $$('#amain .catrow').forEach(r=>{const c=DB.cats.find(x=>x.id==r.dataset.id);
  const upd=async(patch,msg)=>{const x=await run(()=>api('categories?id='+c.id,{method:'PUT',body:{name:c.name,type:c.type,...patch}}),msg);if(x)Object.assign(c,x);return x};
  r.querySelector('input').onchange=async e=>{const v=e.target.value.trim();if(!v){e.target.value=c.name;return}if(!await upd({name:v},'Categoria renomeada.'))e.target.value=c.name};
  r.querySelector('select').onchange=async e=>{if(!await upd({type:e.target.value},'Tipo atualizado.'))e.target.value=c.type};
  r.querySelector('button').onclick=()=>{const n=DB.products.filter(p=>p.cat==c.id).length;if(n){toast(`Mova ou exclua os ${n} produtos dessa categoria antes.`);return}
   confirmBox(`Excluir a categoria "${c.name}"?`,async()=>{if(await run(()=>api('categories?id='+c.id,{method:'DELETE'}),'Categoria excluída.')){DB.cats=DB.cats.filter(x=>x!==c);pCats()}})}});
}
function pLoja(){
 const c=DB.cfg;
 $('#amain').innerHTML=`<div class="ttl"><div><h1>Loja</h1><p>${LOCKED?'Contatos e parcelamento.':'Contatos, parcelamento e acesso ao painel.'}</p></div></div>
 <form id="cf" novalidate>
 ${c.stores.map((s,i)=>`<section class="panel"><h2>Unidade ${i+1} · ${esc(s.name)}</h2><div class="fgrid"><div class="fld"><label>Nome do atendimento</label><input class="inp" data-s="${i}" data-k="name" value="${esc(s.name)}"></div><div class="fld"><label>WhatsApp (com DDD)</label><input class="inp" data-s="${i}" data-k="wa" inputmode="tel" value="${esc(s.wa)}"></div><div class="fld full"><label>Endereço</label><input class="inp" data-s="${i}" data-k="addr" value="${esc(s.addr)}"></div></div></section>`).join('')}
 <section class="panel"><h2>Parcelamento</h2><div class="fgrid"><div class="fld"><label for="cc">Máximo no cartão</label><input class="inp" id="cc" type="number" min="1" value="${esc(c.card)}"></div><div class="fld"><label for="cb">Máximo no boleto</label><input class="inp" id="cb" type="number" min="1" value="${esc(c.bol)}"></div><div class="fld full"><label for="cbn">Aviso do boleto</label><input class="inp" id="cbn" value="${esc(c.bolNote)}"></div></div></section>
 <button class="btn pri" id="csave"><span>Salvar loja</span></button></form>
 ${LOCKED?'':`<form id="af" novalidate style="margin-top:18px"><section class="panel"><h2>Acesso ao painel</h2><div class="fgrid"><div class="fld"><label for="cu">E-mail de login</label><input class="inp" id="cu" type="email" autocomplete="username" value="${esc(ME)}"></div><div class="fld"><label for="cp">Nova senha</label><input class="inp" id="cp" type="password" placeholder="Deixe vazio para manter" autocomplete="new-password"><span class="hint">Mínimo de 8 caracteres.</span></div><div class="fld full"><label for="ccur">Senha atual *</label><input class="inp" id="ccur" type="password" autocomplete="current-password" placeholder="Para confirmar que é você"></div></div></section>
 <button class="btn" id="asave">Salvar acesso</button></form>`}`;
 $('#cf').onsubmit=async e=>{e.preventDefault();
  const store=JSON.parse(JSON.stringify(c));
  $$('#cf [data-s]').forEach(i=>{store.stores[i.dataset.s][i.dataset.k]=i.value.trim()});
  store.card=Math.max(1,+$('#cc').value||1);store.bol=Math.max(1,+$('#cb').value||1);store.bolNote=$('#cbn').value.trim();
  const r=await run(()=>api('settings',{method:'PUT',body:{store}}),'Dados da loja salvos.');if(r){DB.cfg=r.store;pLoja()}};
 if($('#af'))$('#af').onsubmit=async e=>{e.preventDefault();const pw=$('#cp').value;
  if(pw&&pw.length<8)return toast('A nova senha precisa de 8 caracteres ou mais.');
  if(!$('#ccur').value)return toast('Digite a senha atual para confirmar.');
  const r=await run(()=>api('settings',{method:'POST',body:{email:$('#cu').value.trim(),newPass:pw,currentPass:$('#ccur').value}}),pw?'Senha alterada.':'E-mail de acesso salvo.');
  if(r){ME=r.email;renderPainel()}};
}

/* =================== INÍCIO =================== */
let heroDone=false;
async function boot(){
 if(ADMIN){
  $('#v-loja').remove();
  try{const s=await api('session');ME=s.email}catch(e){}
  if(ME)openPainel();else showLogin();
  return;
 }
 $$('.view').forEach(v=>v.classList.toggle('on',v.id==='v-loja'));
 $('#grid').innerHTML='<div class="empty">Carregando produtos…</div>';
 requestAnimationFrame(()=>$('#hero').classList.add('go'));setTimeout(()=>$('#hero').classList.add('ready'),1400);
 try{
  try{const c=localStorage.getItem('beal_faixa');if(c)faixa($('#run'),c,40)}catch{}
  const d=await api('public');
  DB={cats:d.cats,products:d.products,promos:d.banners,cfg:d.store};
  renderLoja();
  if(location.hash){const t=document.getElementById(location.hash.slice(1));if(t)t.scrollIntoView()}
 }catch(e){$('#grid').innerHTML=`<div class="empty">Não foi possível carregar a vitrine agora.<br><button class="btn sm" style="margin-top:14px" id="reload">Tentar de novo</button></div>`;$('#reload').onclick=()=>location.reload()}
}
boot();

/* Faixa rolante: só começa a andar quando o texto e a fonte estão prontos,
   repete o suficiente para cobrir a tela e anda sempre na mesma velocidade. */
function faixa(run,html,vel){
 if(!run||!html||run.dataset.h===html)return;run.dataset.h=html;
 run.classList.remove('on');run.innerHTML=html;
 const go=()=>{const w=run.scrollWidth;if(!w)return;
  const n=Math.max(1,Math.ceil(innerWidth*1.25/w));
  run.innerHTML=html.repeat(n*2);run.style.setProperty('--dur',(w*n/vel).toFixed(2)+'s');
  void run.offsetWidth;run.classList.add('on')};
 (document.fonts&&document.fonts.ready||Promise.resolve()).then(()=>requestAnimationFrame(go));
 if(!run._obs&&'IntersectionObserver'in window){run._obs=new IntersectionObserver(e=>run.classList.toggle('pausa',!e[0].isIntersecting));run._obs.observe(run)}
 if(!run._rs){let t;run._rs=1;addEventListener('resize',()=>{clearTimeout(t);t=setTimeout(()=>{const h=run.dataset.h;run.dataset.h='';faixa(run,h,vel)},300)})}
}
