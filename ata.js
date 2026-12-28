let dados=JSON.parse(localStorage.getItem('scorf')||'[]');
let pendentes=JSON.parse(localStorage.getItem('scorf_pendentes')||'[]');
let editIndex=-1, editOrigem='', selRow=0;
const ids=["numAta","dataAta","congregacao","endCong","tipo","pauta","horaIni","horaFim","usuario","presidente","responsavel","funcResp","quemIniciou","funcIniciou","tempoOracao","quemCantou","funcCantou","qtdHino","numHinos","leitura","funcLeitura","livro","capitulo","versA","versAte","respAvisos","funcAvisos","disc1","discCong1","rec1","recCong1","fechada","alteracao","matriculaVoz","nomeVoz","oracaoJoelhos"];
const API_ATAS = 'https://script.google.com/macros/s/AKfycbx1LmuCxotQM3ePfHKDHm60fByhm5CZi3-7d8qyJAV1Xysvj8KCNxeKpBSHAXoTPHLzVA/exec';
const API_IGREJAS = 'https://script.google.com/macros/s/AKfycbycTnPctym3hLXZmsG-M-pgl_ZXNxqmY70GBXlSB9AytjVMVJP4jRZH6jYUx8OcnYiBuQ/exec';
// 1 A 5 + DISCIPLINA E RECONCILIACAO - BUSCA NO CADASTRO
const API_CADASTRO='https://script.google.com/macros/s/AKfycbzd_hobzlk6pb1cfdq-cZlmUDUJKzd67NgYOqTVt9fAy7YvTppf4c-Dsh1PFwVVUYCWMQ/exec';
let CADASTRO_LISTA=[];
let IGREJAS_LISTA = [];
async function carregarCongregacoes(){
  try{
    let r = await fetch(API_IGREJAS + '?action=igrejas');
    IGREJAS_LISTA = await r.json();
  }catch(e){}
}

let elCong = document.getElementById('congregacao');
let sugCong = document.getElementById('sugCong');
if(elCong && sugCong){
  elCong.addEventListener('input', ()=>{
    let termo = (elCong.value||'').trim().toUpperCase();
    if(termo.length < 2){ sugCong.style.display='none'; return; }
    // PESQUISA SÓ PELA COLUNA B = nome
    let achados = IGREJAS_LISTA.filter(x => (x.nome||'').toUpperCase().includes(termo)).slice(0,20);
    if(!achados.length){ sugCong.style.display='none'; return; }
    sugCong.innerHTML = achados.map((x,i)=>`<div data-i="${i}" style="padding:8px 10px;font-size:12px;font-weight:700;border-bottom:1px solid #eee;cursor:pointer">${x.nome.toUpperCase()}</div>`).join('');
    sugCong.style.display='block';
    sugCong.querySelectorAll('div').forEach(div=>{
      div.onclick = ()=>{
        let ig = achados[parseInt(div.dataset.i)];
        elCong.value = ig.nome.toUpperCase();
        let end = [ig.rua, ig.cidade, ig.uf, ig.cep].filter(Boolean).join(' - ');
        document.getElementById('endCong').value = end.toUpperCase();
        sugCong.style.display='none';
      };
    });
  });
}

function fmtData(v){
  if(!v) return '';
  let s = String(v).trim();
  // já está dd/mm/yyyy
  if(/^\d{2}\/\d{2}\/\d{4}$/.test(s)) return s;
  // vem yyyy-mm-dd ou yyyy-mm-ddT...
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if(m) return m[3]+'/'+m[2]+'/'+m[1];
  // vem como Date do Sheets: Thu Dec 10 2026...
  let d = new Date(v);
  if(!isNaN(d)) return String(d.getDate()).padStart(2,'0')+'/'+String(d.getMonth()+1).padStart(2,'0')+'/'+d.getFullYear();
  return s;
}
function dataParaInput(v){
  if(!v) return '';
  let s = String(v).trim();
  let m = s.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if(m) return m[3]+'-'+m[2]+'-'+m[1];
  let m2 = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if(m2) return m2[1]+'-'+m2[2]+'-'+m2[3];
  let d = new Date(v);
  if(!isNaN(d)) return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  return s;
}

let focoAposMsg=null;
function msgScorf(texto, campo){
  focoAposMsg=campo||null;
  let m=document.getElementById('msgScorf');
  let t=document.getElementById('msgScorfTexto');
  if(!m||!t){ alert(texto); return; }
  t.textContent=texto.toLowerCase().replace(/(^|\n)(\p{L})/gu,(m,p,l)=>p+l.toUpperCase());
  m.style.display='flex';
}
function fecharMsgScorf(){
  let m=document.getElementById('msgScorf');
  if(m) m.style.display='none';
  if(focoAposMsg){
    let el=document.getElementById(focoAposMsg);
    if(el){ el.scrollIntoView({behavior:'smooth',block:'center'}); setTimeout(()=>el.focus(),100); }
    focoAposMsg=null;
  }
}
function gerarNumAta(){ let d=new Date(); let p=n=>String(n).padStart(2,'0'); return ""+d.getFullYear()+p(d.getMonth()+1)+p(d.getDate())+p(d.getHours())+p(d.getMinutes())+p(d.getSeconds()); }

function novoNumAta(){
  let e=document.getElementById('numAta');
  if(e) e.value=gerarNumAta();
  let d=document.getElementById('dataAta');
  if(d){
    let hoje=new Date(), p=n=>String(n).padStart(2,'0');
    d.value=p(hoje.getDate())+'/'+p(hoje.getMonth()+1)+'/'+hoje.getFullYear();
    d.disabled=true;
  }
}

function salvarPendentes(){ localStorage.setItem('scorf_pendentes', JSON.stringify(pendentes)); }

function criarAviso(){
  let el=document.getElementById('avisoSync');
  if(el){
    let b=document.getElementById('btnSync'); if(b) b.onclick=sincronizar;
    let f=document.getElementById('btnFecharSync'); if(f) f.onclick=()=>{ el.style.display='none'; };
    return;
  }
  let div=document.createElement('div');
  div.id='avisoSync';
  div.style.cssText='display:none;position:fixed;top:10px;left:50%;transform:translateX(-50%);background:#ff9800;color:#fff;padding:12px 16px;border-radius:12px;font-weight:800;font-size:13px;z-index:9999;box-shadow:0 4px 20px rgba(0,0,0,.3);text-align:center;max-width:92%';
  div.innerHTML='<span id="avisoSyncTexto"></span> <button id="btnSync" onclick="sincronizar()" style="margin-left:8px;padding:8px 14px;background:#fff;color:#000;border:none;border-radius:8px;font-weight:800">SINCRONIZAR AGORA</button> <button id="btnFecharSync" style="margin-left:4px;padding:8px 10px;background:rgba(0,0,0,.2);color:#fff;border:none;border-radius:8px;font-weight:800">X</button>';
  document.body.appendChild(div);
  document.getElementById('btnSync').onclick=sincronizar;
  document.getElementById('btnFecharSync').onclick=()=>{ document.getElementById('avisoSync').style.display='none'; };
}

function mostrarAvisoSync(texto){ criarAviso(); document.getElementById('avisoSyncTexto').textContent='SCORF - '+texto; document.getElementById('avisoSync').style.display='block'; }
function esconderAvisoSync(){ let a=document.getElementById('avisoSync'); if(a) a.style.display='none'; }
function atualizarAvisoPendentes(){ if(pendentes.length>0 && navigator.onLine) mostrarAvisoSync('VOCÊ VOLTOU ONLINE - '+pendentes.length+' ATA(S) PENDENTE(S) PARA SINCRONIZAR'); else if(pendentes.length>0 && !navigator.onLine) mostrarAvisoSync('OFFLINE - '+pendentes.length+' ATA(S) PENDENTE(S) - VAI SINCRONIZAR QUANDO VOLTAR A INTERNET'); else esconderAvisoSync(); }
async function enviarParaApi(item){
  let r=await fetch(API_ATAS,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(item)});
  let txt=await r.text();
  if(!txt.includes('"ok":true')) throw new Error(txt);
  return true;
}
async function carregarDaPlanilha(){
  if(!navigator.onLine) return;
  try{
    let r=await fetch(API_ATAS+'?action=listar');
    let j=await r.json();
    if(Array.isArray(j)){
      dados=j;
      localStorage.setItem('scorf',JSON.stringify(dados));
      render();
    }
  }catch(e){}
}

async function atualizarComBarra(){
  const barra=document.getElementById('barraAtualizar');
  const fill=document.getElementById('barraAtualizarFill');
  const txt=document.getElementById('barraAtualizarTxt');
  barra.style.display='block';
  let p=0;
  fill.style.width='0%'; txt.textContent='0%';
  const timer=setInterval(()=>{
    if(p<90) p+=Math.ceil(Math.random()*10);
    if(p>90) p=90;
    fill.style.width=p+'%'; txt.textContent=p+'%';
  },200);
  await carregarDaPlanilha();
  clearInterval(timer);
  fill.style.width='100%'; txt.textContent='100%';
  setTimeout(()=>{ barra.style.display='none'; },600);
}

async function sincronizar(){
  if(!navigator.onLine){ msgScorf('VOCÊ AINDA ESTÁ OFFLINE'); return; }
  if(pendentes.length===0){ msgScorf('NADA PARA SINCRONIZAR'); esconderAvisoSync(); return; }
  document.getElementById('avisoSyncTexto').textContent='SCORF - SINCRONIZANDO '+pendentes.length+' ATA(S)... NÃO FECHE';
  let falharam=[];
  let ultimoErro='';
  for(let item of [...pendentes]){
    try{
      await enviarParaApi(item);
      pendentes=pendentes.filter(p=>p.numAta!==item.numAta);
      salvarPendentes();
    }catch(e){ ultimoErro=e.message||e; falharam.push(item); }
  }
  if(falharam.length===0){
    msgScorf('SINCRONIZADO COM SUCESSO ✅');
    esconderAvisoSync();
    await carregarDaPlanilha();
  } else {
    msgScorf('FALHOU NA PLANILHA: '+ultimoErro);
    atualizarAvisoPendentes();
  }
  render();
}
window.addEventListener('online',()=>{ atualizarAvisoPendentes(); });
window.addEventListener('offline',()=>{ atualizarAvisoPendentes(); });

const campos=ids.map(id=>document.getElementById(id)).filter(Boolean);
// CORREÇÃO BO 1: se a lista suspensa tá aberta, o Enter é da lista, não pula campo
const SUG_POR_CAMPO={congregacao:'sugCong', responsavel:'sugResp', quemIniciou:'sugQuem', quemCantou:'sugCantou', respAvisos:'sugAvisos', leitura:'sugLeitura', tipo:'sugTipo', livro:'sugLivro'};
function sugAberta(id){
  const sugId=SUG_POR_CAMPO[id];
  if(!sugId) return false;
  const s=document.getElementById(sugId);
  return s && s.style.display!=='none' && s.querySelectorAll('div').length>0;
}
campos.forEach((c,i)=>{c.addEventListener('keydown',e=>{if(e.key==='Enter' && c.id!=='pauta'){
  if(sugAberta(c.id)) return; // deixa o bloco da lista resolver
  e.preventDefault(); campos[i+1]?campos[i+1].focus():salvar()
}})});
function getForm(){ let o={}; ids.forEach(id=>{ let el=document.getElementById(id); if(el) o[id]= id==='pauta' ? el.value.trim() : el.value.trim().toUpperCase(); else o[id]=''; }); 
let nomeSolto=(document.getElementById('disc1Input')?.value||'').trim().toUpperCase();
let congSolta=(document.getElementById('discCong1')?.value||'').trim().toUpperCase();
let todosDisc=[...listaDiscArr];
if(nomeSolto){
  let junto=congSolta ? nomeSolto+' - '+congSolta : nomeSolto;
  if(!todosDisc.includes(junto)) todosDisc.push(junto);
}
o.disc1 = todosDisc.join(' ; ');
o.discCong1 = todosDisc.map(x=>x.includes(' - ') ? x.split(' - ').slice(1).join(' - ') : '').filter(Boolean).join(' ; ');
o.rec1 = listaRecArr.join(' ; ');
return o;
}


function validarObrigatorios(){
  const v = id => (document.getElementById(id)?.value || '').trim();
  const falta = (msg, id) => { msgScorf(msg, id); return false; };

  if(!v('congregacao'))  return falta('Preencha LOCAL DE REALIZAÇÃO', 'congregacao');
  if(!v('tipo'))         return falta('Preencha TIPO REUNIÃO', 'tipo');
  if(!v('horaIni'))      return falta('Preencha HORA INICIAL', 'horaIni');
  if(!v('horaFim'))      return falta('Preencha HORA FINAL', 'horaFim');
  const min = h => { const p = h.split(':'); return (+p[0]) * 60 + (+p[1]); };
  if(min(v('horaFim')) <= min(v('horaIni')))
                         return falta('HORA FINAL tem que ser maior que a HORA INICIAL', 'horaFim');
  if(!v('responsavel'))  return falta('Preencha RESPONSÁVEL PELA REUNIÃO', 'responsavel');
  if(!v('oracaoJoelhos')) return falta('Informe ORAÇÃO JOELHOS: SIM ou NÃO', 'oracaoJoelhos');
  if(v('oracaoJoelhos')==='SIM' && !v('quemIniciou'))
                         return falta('Teve oração de joelhos, pois informe o RESPONSAVEL ORAÇÃO DE JOELHOS', 'quemIniciou');
  if(v('oracaoJoelhos')==='SIM' && !v('tempoOracao'))
                         return falta('Teve oração, informe TEMPO ORAÇÃO', 'tempoOracao');
  if(!v('respAvisos'))   return falta('Preencha RESPONSÁVEL AVISOS', 'respAvisos');
  if(!v('leitura'))      return falta('Preencha LEITURA BÍBLICA', 'leitura');
  if(!v('livro'))        return falta('Preencha LIVRO', 'livro');
  if(!/^\d{2,3}\.\d{2,3}-\d{2,3}$/.test(v('capVers')))
                         return falta('Preencha CAP. VERS. - VERS. completo\nEx: 01.01-10', 'capVers');

  // Quem cantou: só obriga o resto se for informado
  if(v('quemCantou')){
    const q = parseInt(v('qtdHino'), 10) || 0;
    if(q < 1)            return falta('Informou QUEM CANTOU, agora informe QTD HINO', 'qtdHino');
    const idsHinos = ['numHinos', 'numHinos2', 'numHinos3'];
    for(let i = 0; i < q; i++){
      if(!v(idsHinos[i]))
        return falta('Preencha Nº HINOS' + (i ? ' ' + (i + 1) : '') + '\nQtd informada: ' + q, idsHinos[i]);
    }
  }
  return true;
}

async function salvar(){
  let o=getForm();
  if(!validarObrigatorios()) return false;
  if(navigator.onLine){
    try{
      await enviarParaApi(o);
      if(editOrigem==='pendente' && editIndex>=0) pendentes.splice(editIndex,1);
      if(editOrigem==='pendente') salvarPendentes();
      editIndex=-1; editOrigem='';
      limpar(); render(); atualizarAvisoPendentes();
      msgScorf('Ata Registrada ✅');
      carregarDaPlanilha();
      return;
    }catch(e){
      let idx=pendentes.findIndex(p=>p.numAta===o.numAta);
      if(idx>=0) pendentes[idx]=o; else pendentes.push(o);
      salvarPendentes();
      editIndex=-1; editOrigem='';
      limpar(); render(); atualizarAvisoPendentes();
      msgScorf('FALHOU NA PLANILHA: '+(e.message||e)+' - SALVO COMO PENDENTE');
      return;
    }
  }
  if(editOrigem==='pendente' && editIndex>=0){ pendentes[editIndex]=o; }
  else{
    let idx=pendentes.findIndex(p=>p.numAta===o.numAta);
    if(idx>=0) pendentes[idx]=o; else pendentes.push(o);
  }
  editIndex=-1; editOrigem='';
  salvarPendentes();
  limpar(); render(); atualizarAvisoPendentes();
  msgScorf('SALVO OFFLINE ✅ - VAI SINCRONIZAR QUANDO VOLTAR A INTERNET');
}

function limpar(){
  if(document.getElementById('abaPesquisa')?.style.display==='block'){
    const p=document.getElementById('pesquisa');
    p.value=''; render(); p.focus();
    return;
  }
  ids.forEach(id=>{ let el=document.getElementById(id); if(el && id!=='presidente'&&id!=='numAta') el.value=''; });
  // Campos que não estão no ids e por isso não limpavam
  ['numHinos2','numHinos3','capVers','disc1Input','rec1Input','discCong1','recCong1'].forEach(id=>{
    let el=document.getElementById(id); if(el) el.value='';
  });
  let p=document.getElementById('presidente'); if(p) p.value='PR ELIEZER MIRANDA BARBOSA';
  let f=document.getElementById('fechada'); if(f) f.value='EM ABERTO';
  listaDiscArr=[]; listaRecArr=[]; renderDisc(); renderRec(); novoNumAta(); editIndex=-1; editOrigem='';
  // Atualiza hinos pra congelar os 3 de novo e limpar a leitura
  if(typeof atualizarHinos==='function') atualizarHinos();
  let dh=document.getElementById('descHinos'); if(dh) dh.textContent='';
  let dc=document.getElementById('descCapVers'); if(dc) dc.textContent='';
}

let MEMBROS={};
async function carregarMembros(){ let cache=JSON.parse(localStorage.getItem('scorf_membros')||'[]'); if(cache.length) cache.forEach(m=>{ let nome=(m.nome||'').toUpperCase(); let funcao=(m.funcao||'').toUpperCase(); if(nome) MEMBROS[nome]=funcao; }); if(navigator.onLine){ try{ let r=await fetch(API_ATAS+'?action=membros'); let j=await r.json(); if(Array.isArray(j) && j.length){ localStorage.setItem('scorf_membros',JSON.stringify(j)); j.forEach(m=>{ let nome=(m.nome||m.name||'').toUpperCase(); let funcao=(m.funcao||m.cargo||m.role||'').toUpperCase(); if(nome) MEMBROS[nome]=funcao; }); } }catch(e){} } if(!Object.keys(MEMBROS).length) MEMBROS={"PR ELIEZER MIRANDA BARBOSA":"PRESIDENTE","JOÃO SILVA":"DIÁCONO","MARIA SOUZA":"DIACONISA"}; let dl=document.getElementById('listaMembros'); if(dl) dl.innerHTML=Object.keys(MEMBROS).map(n=>`<option value="${n}">`).join(''); preencherFuncao('responsavel','funcResp'); preencherFuncao('quemIniciou','funcIniciou'); }
function preencherFuncao(idNome,idFuncao){ let a=document.getElementById(idNome), b=document.getElementById(idFuncao); if(!a||!b) return; let nome=a.value.trim().toUpperCase(); if(MEMBROS[nome]) b.value=MEMBROS[nome]; }

['responsavel','quemIniciou'].forEach(id=>{ let el=document.getElementById(id); if(!el) return; let func=id==='responsavel'?'funcResp':'funcIniciou'; el.addEventListener('change',()=>preencherFuncao(id,func)); el.addEventListener('input',()=>preencherFuncao(id,func)); });

// BUSCA RESPONSÁVEL E QUEM INICIOU - IGUAL LOCAL, MAS USANDO MEMBROS
function setupBuscaMembro(idInput, idSug){
  let inp = document.getElementById(idInput);
  let sug = document.getElementById(idSug);
  if(!inp || !sug) return;
  inp.addEventListener('input', ()=>{
    let termo = (inp.value||'').trim().toUpperCase();
    if(termo.length < 2){ sug.style.display='none'; return; }
    let achados = Object.keys(MEMBROS).filter(n => n.includes(termo)).slice(0,20);
    if(!achados.length){ sug.style.display='none'; return; }
    sug.innerHTML = achados.map(n=>`<div style="padding:10px 12px;font-weight:800;border-bottom:1px solid #eee;cursor:pointer">${n}</div>`).join('');
    sug.style.display='block';
    sug.querySelectorAll('div').forEach((div,i)=>{
      div.onclick = ()=>{
        inp.value = achados[i];
        sug.style.display='none';
        let func = idInput==='responsavel' ? 'funcResp' : 'funcIniciou';
        preencherFuncao(idInput, func);
        inp.dispatchEvent(new Event('change'));
      };
    });
  });
  document.addEventListener('click', e=>{ if(!inp.contains(e.target) && !sug.contains(e.target)) sug.style.display='none'; });
}
carregarMembros();

let listaDiscArr=[];
let listaRecArr=[];
function addDisc(){
  let inp=document.getElementById('disc1Input');
  let cong=document.getElementById('discCong1');
  if(!inp) return;
  let nome=inp.value.trim().toUpperCase();
  let c=cong ? cong.value.trim().toUpperCase() : '';
  if(!nome){ msgScorf('Digite o nome do disciplinado','disc1Input'); return; }
  let junto=c ? nome+' - '+c : nome;
  if(!listaDiscArr.includes(junto)) listaDiscArr.push(junto);
  inp.value=''; if(cong) cong.value='';
  renderDisc(); carregarDisciplinados();
  inp.focus();
}


function delDisc(i){ listaDiscArr.splice(i,1); renderDisc(); carregarDisciplinados(); }

function renderDisc(){
  let el=document.getElementById('listaDisc'); if(!el) return;
  el.innerHTML=listaDiscArr.map((n,i)=>{
    let partes=n.split(' - ');
    let nome=partes[0];
    let cong=partes.slice(1).join(' - ');
    return `<div class="disc-linha"><span class="disc-nome">${nome}</span><span class="disc-cong">${cong}</span><button onclick="delDisc(${i})">X</button></div>`;
  }).join('');
  let h=document.getElementById('disc1'); if(h) h.value=listaDiscArr.join(' ; ');
}

let discInput=document.getElementById('disc1Input');
if(discInput) discInput.addEventListener('keydown',e=>{ if(e.key==='Enter'){ let s=document.getElementById('sugDisc'); if(s&&s.style.display!=='none') return; e.preventDefault(); addDisc();} });

function carregarDisciplinados(){ let todos=[]; dados.forEach(d=>{ if(d.disc1) d.disc1.split(' ; ').forEach(n=>{ if(n.trim()) todos.push({nome:n.trim(),cong:d.discCong1||''}); }); }); listaDiscArr.forEach(n=> todos.push({nome:n,cong:document.getElementById('discCong1')?.value||''})); let dl=document.getElementById('listaDisciplinados'); if(dl) dl.innerHTML=[...new Map(todos.map(x=>[x.nome,x])).values()].map(x=>`<option value="${x.nome}">`).join(''); return todos; }

function addRec(){
  let inp=document.getElementById('rec1Input'); if(!inp) return;
  let v=inp.value.trim().toUpperCase(); if(!v) return;
  let todos=carregarDisciplinados();
  let achado=todos.find(x=>x.nome===v || x.nome.split(' - ')[0]===v);
  let rc=document.getElementById('recCong1');
  if(achado && achado.cong && rc) rc.value=achado.cong;
  let congRec=(rc?.value||'').trim().toUpperCase();
  if(congRec.includes(' - ')) congRec=congRec.split(' - ').slice(1).join(' - ');
  let nomeLimpo=v.split(' - ')[0];
  let juntoRec=congRec ? nomeLimpo+' - '+congRec : nomeLimpo;
  if(!listaRecArr.includes(juntoRec)) listaRecArr.push(juntoRec);
  inp.value=''; if(rc) rc.value='';
  renderRec(); inp.focus();
}

function delRec(i){ listaRecArr.splice(i,1); renderRec(); }
function renderRec(){
  let el=document.getElementById('listaRec'); if(!el) return;
  el.innerHTML=listaRecArr.map((n,i)=>{
    let partes=n.split(' - ');
    let nome=partes[0];
    let cong=partes.slice(1).join(' - ');
    return `<div class="disc-linha"><span class="disc-nome">${nome}</span><span class="disc-cong">${cong}</span><button onclick="delRec(${i})">X</button></div>`;
  }).join('');
  let h=document.getElementById('rec1'); if(h) h.value=listaRecArr.join(' ; ');
}

let recInput=document.getElementById('rec1Input');
if(recInput){ recInput.addEventListener('focus',carregarDisciplinados); recInput.addEventListener('keydown',e=>{ if(e.key==='Enter'){ let s=document.getElementById('sugRec'); if(s&&s.style.display!=='none') return; e.preventDefault(); addRec();} }); }
let micLiberado=false;
async function pedirPermissaoMic(){ try{ let s=await navigator.mediaDevices.getUserMedia({audio:true}); s.getTracks().forEach(t=>t.stop()); micLiberado=true; let st=document.getElementById('statusVoz'); if(st) st.textContent='SCORF - ✅ MICROFONE LIBERADO - PODE FALAR DIRETO'; }catch(e){ let st=document.getElementById('statusVoz'); if(st) st.textContent='SCORF - ❌ CLIQUE EM PERMITIR AO ACESSAR O SITE, SENÃO ELE VAI PERGUNTAR TODA VEZ'; } }
function norm(s){ return (s||'').toUpperCase().replace(/[^A-Z0-9 ]/g,' ').replace(/\s+/g,' ').trim(); }

let recVoz=null;
async function iniciarVoz(){
  let st=document.getElementById('statusVoz');
  if(recVoz){ recVoz.stop(); recVoz=null; if(st) st.textContent='SCORF - ⏹️ PAROU DE OUVIR'; return; }
  let Rec=window.SpeechRecognition || window.webkitSpeechRecognition;
  if(!Rec){ msgScorf('SEU CELULAR NÃO SUPORTA VOZ, DIGITE'); return; }
  let rec=new Rec(); recVoz=rec;
  rec.lang='pt-BR'; rec.continuous=true; rec.interimResults=true;
  if(st) st.textContent='SCORF - 🎤 OUVINDO... FALE, CLIQUE DE NOVO PRA PARAR';
  rec.onresult=e=>{
    for(let i=e.resultIndex;i<e.results.length;i++){
      if(e.results[i].isFinal){
        let falado=e.results[i][0].transcript.trim();
        if(!falado) continue;
        let pauta=document.getElementById('pauta');
        pauta.value=(pauta.value ? pauta.value+' ' : '')+falado;
      }
    }
  };
  rec.onerror=e=>{
    if(e.error==='no-speech' || e.error==='aborted') return;
    if(st) st.textContent='SCORF - ❌ ERRO NO MICROFONE: '+e.error;
    recVoz=null;
  };
  rec.onend=()=>{ if(recVoz===rec){ try{ rec.start(); }catch(e){} } };
  rec.start();
}

function render(){
  let pesqEl=document.getElementById('pesquisa'); if(!pesqEl) return;
  let q=(pesqEl.value||'').toUpperCase();
  let todos=[...pendentes.map(d=>({...d,_origem:'pendente'})), ...dados.map(d=>({...d,_origem:'planilha'}))];
  let lista=todos.filter(d=>ids.map(id=>d[id]||'').join(' ').toUpperCase().includes(q));
  document.getElementById('tbody').innerHTML=lista.map((d,i)=>{

let vals=[d.numAta,fmtData(d.dataAta),d.congregacao,d.endCong,d.tipo,d.pauta,d.horaIni,d.horaFim,d.usuario,d.presidente,d.responsavel,d.funcResp,d.quemIniciou,d.funcIniciou,d.tempoOracao,d.quemCantou,d.funcCantou,d.qtdHino,d.numHinos,d.leitura,d.funcLeitura,d.livro,d.capitulo,d.versA,d.versAte,d.respAvisos,d.funcAvisos,d.disc1,d.discCong1,d.rec1,d.recCong1,d.fechada,d.alteracao,d.matriculaVoz,d.nomeVoz,d.oracaoJoelhos];
      let chave = "'" + String(d.numAta).replace(/'/g,"") + "','" + d._origem + "'";return `<tr tabindex="0" onclick="selecionar(this,${i})" ondblclick="editarPorNumAta(${chave})"><td><input type="checkbox"></td>${vals.map(v=>`<td>${v||''}</td>`).join('')}</tr>`
  }).join('')||'<tr><td colspan="37" style="text-align:center;padding:20px">NENHUM REGISTRO</td></tr>';
  document.getElementById('total').textContent=todos.length+' REGISTROS';
  document.getElementById('contador').textContent=lista.length+' / '+todos.length;
}

function selecionar(tr,i){document.querySelectorAll('tbody tr').forEach(r=>r.classList.remove('sel')); tr.classList.add('sel'); selRow=i}

function editarPorNumAta(numAta, origem){
  let d=null;
  if(origem==='pendente'){
    editIndex=pendentes.findIndex(p=>String(p.numAta)===String(numAta));
    if(editIndex>=0){ d=pendentes[editIndex]; editOrigem='pendente'; }
  } else {
    let idx=dados.findIndex(p=>String(p.numAta)===String(numAta));
    if(idx>=0){ d=dados[idx]; editIndex=-1; editOrigem='planilha'; }
  }
  if(!d) return;
  ids.forEach(id=>{ let el=document.getElementById(id); if(!el) return; if(id==='dataAta') el.value=dataParaInput(d[id]||''); else el.value=d[id]||''; });
  listaDiscArr = d.disc1 ? d.disc1.split(' ; ').map(s=>s.trim()).filter(Boolean) : [];
  listaRecArr = d.rec1 ? d.rec1.split(' ; ').map(s=>s.trim()).filter(Boolean) : [];
  renderDisc(); renderRec();
  if(typeof trocarAba==='function') trocarAba('cadastro'); else window.scrollTo({top:0,behavior:'smooth'});
}
function editar(i){
  let todos=[...pendentes, ...dados];
  let d=todos[i];
  if(!d) return;
  editarPorNumAta(d.numAta, i < pendentes.length ? 'pendente' : 'planilha');
}

function marcarTodos(v){document.querySelectorAll('#tbody input[type=checkbox]').forEach(c=>c.checked=v)}
// CORREÇÃO BO 2: seta + Enter na tabela - só quando o foco tá na tabela/pesquisa, não digitando
document.addEventListener('keydown',e=>{
  const foco=document.activeElement;
  const naTabela = foco && (foco.closest('#tbody') || foco.id==='pesquisa');
  if(!naTabela) return;
  let rows=[...document.querySelectorAll('#tbody tr')]; if(!rows.length) return;
  if(e.key==='ArrowDown'){ e.preventDefault(); selRow=Math.min(selRow+1,rows.length-1); rows[selRow].focus(); selecionar(rows[selRow],selRow); }
  else if(e.key==='ArrowUp'){ e.preventDefault(); selRow=Math.max(selRow-1,0); rows[selRow].focus(); selecionar(rows[selRow],selRow); }
  else if(e.key==='Enter' && foco.closest('#tbody')){ e.preventDefault(); rows[selRow]?.dispatchEvent(new MouseEvent('dblclick',{bubbles:true})); }
});
function trocarAba(qual){ let cadastro=document.getElementById('abaCadastro'); let ata=document.getElementById('abaAta'); let pesquisa=document.getElementById('abaPesquisa'); let btnSalvar=document.getElementById('btnSalvar'); let btnLimpar=document.getElementById('btnLimpar'); let btnNovo=document.getElementById('btnNovo'); let btnAta=document.getElementById('btnAta'); let btnPesquisa=document.getElementById('btnPesquisa'); if(cadastro) cadastro.style.display=qual==='cadastro'?'flex':'none'; if(ata) ata.style.display=qual==='ata'?'block':'none'; if(pesquisa) pesquisa.style.display=qual==='pesquisa'?'block':'none'; let travado=qual==='pesquisa'; if(btnSalvar) btnSalvar.disabled=travado; if(btnLimpar) btnLimpar.disabled=false; if(btnNovo) btnNovo.disabled=travado; if(btnAta){ if(qual==='ata'){ btnAta.textContent='Voltar'; btnAta.onclick=()=>trocarAba('cadastro'); } else{ btnAta.textContent='Pauta'; btnAta.onclick=()=>trocarAba('ata'); } } if(btnPesquisa){ if(qual==='pesquisa'){ btnPesquisa.textContent='Voltar'; btnPesquisa.onclick=()=>trocarAba('cadastro'); } else{ btnPesquisa.textContent='Pesquisa'; btnPesquisa.onclick=()=>trocarAba('pesquisa'); } } if(qual==='pesquisa'){ render(); let p=document.getElementById('pesquisa'); if(p) p.focus(); } if(qual==='ata'){ let p=document.getElementById('pauta'); if(p) p.focus(); } window.scrollTo({top:0,behavior:'smooth'}); }

novoNumAta();
let pres=document.getElementById('presidente'); if(pres) pres.value='PR ELIEZER MIRANDA BARBOSA';
render(); atualizarAvisoPendentes(); carregarDisciplinados(); carregarDaPlanilha(); carregarCongregacoes();

// CAPVERS - DIGITA SÓ NÚMERO E ELE FORMATA 00.00-00 ou 000.00-00

function numExtenso(n){
  n = parseInt(n,10); if(isNaN(n)) return '';
  let u = ['zero','um','dois','três','quatro','cinco','seis','sete','oito','nove','dez','onze','doze','treze','quatorze','quinze','dezesseis','dezessete','dezoito','dezenove'];
  let d = ['','','vinte','trinta','quarenta','cinquenta','sessenta','setenta','oitenta','noventa'];
  if(n < 20) return u[n];
  if(n < 100) return d[Math.floor(n/10)] + (n%10 ? ' e '+u[n%10] : '');
  if(n === 100) return 'cem';
  if(n < 200) return 'cento' + (n%100 ? ' e '+numExtenso(n%100) : '');
  return String(n);
}

let inpCapVers = document.getElementById('capVers');
let inpLivro = document.getElementById('livro');
if(inpCapVers){
  function formatarCapVers(){
    let raw = inpCapVers.value.trim();
    // Deixa só número, ponto e traço enquanto digita
    let limpo = raw.replace(/[^0-9.\-]/g,'');
    if(limpo !== raw) inpCapVers.value = limpo;
    // Só formata quando já tem as 3 partes
    let partes = limpo.split(/[.\-]+/).map(p => p.replace(/\D/g,'')).filter(p => p !== '');
    if(partes.length === 3){
      let cap = partes[0].length >= 3 ? partes[0].slice(0,3) : partes[0].padStart(2,'0');
      let vA = partes[1].length >= 3 ? partes[1].slice(0,3) : partes[1].padStart(2,'0');
      let vAte = partes[2].length >= 3 ? partes[2].slice(0,3) : partes[2].padStart(2,'0');
      inpCapVers.value = cap + '.' + vA + '-' + vAte;
      document.getElementById('capitulo').value = cap;
      document.getElementById('versA').value = vA;
      document.getElementById('versAte').value = vAte;
      let livroRaw = inpLivro ? inpLivro.value.trim().toLowerCase() : '';
      let livroTxt = livroRaw ? 'Livro de ' + livroRaw.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ') + ', ' : '';
      let desc = document.getElementById('descCapVers');
      if(desc) desc.textContent = `${livroTxt}Capítulo ${numExtenso(cap)}, versículo ${numExtenso(vA)} ao versículo ${numExtenso(vAte)}`;
    } else {
      let desc = document.getElementById('descCapVers');
      if(desc) desc.textContent = limpo ? 'Continue digitando...' : '';
    }
  }
  // Enquanto digita, não trava. Quando sair do campo, arruma.
  inpCapVers.addEventListener('input', ()=>{
    let v = inpCapVers.value.replace(/[^0-9.\-]/g,'');
    if(v !== inpCapVers.value) inpCapVers.value = v;
  });
  inpCapVers.addEventListener('blur', formatarCapVers);
  inpCapVers.addEventListener('change', formatarCapVers);
  if(inpLivro) inpLivro.addEventListener('input', formatarCapVers);
}

// QTD HINO - LIBERA CONFORME A QTD + LEITURA POR EXTENSO
let qtdEl = document.getElementById('qtdHino');
let h1 = document.getElementById('numHinos');
let h2 = document.getElementById('numHinos2');
let h3 = document.getElementById('numHinos3');
let descH = document.getElementById('descHinos');

function atualizarHinos(){
  let q = parseInt(qtdEl.value, 10) || 0;
  if(q > 3){ q = 3; qtdEl.value = '3'; }
  const campos = [h1, h2, h3];
  campos.forEach((el, i) => {
    const liberar = i < q;
    el.disabled = !liberar;
    el.style.opacity = liberar ? '1' : '.45';
    if(!liberar) el.value = '';
  });
  const nums = campos.slice(0, q).map(e => e.value.trim()).filter(v => v !== '');
  if(!nums.length){ if(descH) descH.textContent = ''; return; }
  const ext = nums.map(n => numExtensoHino(n));
  const texto = ext.length === 1
    ? 'Foi cantado o hino ' + ext[0] + '.'
    : 'Foi cantado os hinos ' + ext.slice(0, -1).join(', ') + ' e ' + ext[ext.length - 1] + '.';
  if(descH) descH.textContent = texto;
}
if(qtdEl) qtdEl.addEventListener('input', () => {
  qtdEl.value = qtdEl.value.replace(/\D/g, '').slice(0, 1);
  atualizarHinos();
});
[h1, h2, h3].forEach(el => { if(el) el.addEventListener('input', () => {
  el.value = el.value.replace(/\D/g, '').slice(0, 3);
  atualizarHinos();
});});
atualizarHinos();

function numExtensoHino(n){
  n = parseInt(n,10); if(isNaN(n)) return '';
  if(n === 0) return 'zero';
  if(n === 100) return 'cem';
  const u = ['','um','dois','três','quatro','cinco','seis','sete','oito','nove','dez','onze','doze','treze','quatorze','quinze','dezesseis','dezessete','dezoito','dezenove'];
  const d = ['','','vinte','trinta','quarenta','cinquenta','sessenta','setenta','oitenta','noventa'];
  const c = ['','cento','duzentos','trezentos','quatrocentos','quinhentos','seiscentos','setecentos','oitocentos','novecentos'];
  const cent = Math.floor(n/100), resto = n%100;
  let txt = '';
  if(cent > 0) txt = c[cent];
  if(resto > 0){
    if(txt) txt += ' e ';
    if(resto < 20) txt += u[resto];
    else{
      txt += d[Math.floor(resto/10)];
      if(resto % 10 > 0) txt += ' e ' + u[resto % 10];
    }
  }
  return txt;
}

// SETA + ENTER NAS LISTAS - AGORA SEM BRIGA, SÓ KEYDOWN - PC + CELULAR
(function(){
  function ligar(inputId, sugId){
    const input = document.getElementById(inputId);
    const sug = document.getElementById(sugId);
    if(!input || !sug) return;
    let idx = -1;
    const itens = ()=> [...sug.querySelectorAll('div')];
    function pintar(){
      itens().forEach((d,i)=>{
        d.style.background = i===idx ? '#0f2a4a' : '';
        d.style.color = i===idx ? '#fff' : '';
      });
    }
    // CELULAR - toque: dispara o click da lista antes do campo perder o foco
    sug.addEventListener('touchstart', (e)=>{
      const div = e.target.closest('div');
      if(!div) return;
      e.preventDefault();
      div.click();
    }, {passive:false});
    sug.addEventListener('mousedown', (e)=>{
      const div = e.target.closest('div');
      if(!div) return;
      e.preventDefault();
      div.click();
    });
    input.addEventListener('input', ()=>{ idx=-1; });
    input.addEventListener('keydown', (e)=>{
      const lista = itens();
      const visivel = sug.style.display!=='none' && lista.length>0;
      if(!visivel) return;
      if(e.key==='ArrowDown'){
        e.preventDefault(); e.stopPropagation();
        idx = (idx+1) % lista.length; pintar();
      } else if(e.key==='ArrowUp'){
        e.preventDefault(); e.stopPropagation();
        idx = (idx-1+lista.length) % lista.length; pintar();
      } else if(e.key==='Enter'){
        e.preventDefault(); e.stopPropagation();
        const alvo = lista[idx>=0 ? idx : 0];
        if(!alvo) return;
        const textoAntes = input.value;
        const textoAlvo = alvo.textContent.trim();
        // PC - usa o click original que já preenche endereço/função
        alvo.click();
        idx=-1;
        // CELULAR / FALLBACK - se o click não preencheu, preenche na mão
        setTimeout(()=>{
          if(input.value===textoAntes || input.value!==textoAlvo){
            input.value = textoAlvo;
            if(inputId==='congregacao'){
              const ig = IGREJAS_LISTA.find(x=>(x.nome||'').toUpperCase()===textoAlvo);
              if(ig){ const end=[ig.rua, ig.cidade, ig.uf, ig.cep].filter(Boolean).join(' - '); const elEnd=document.getElementById('endCong'); if(elEnd) elEnd.value=end.toUpperCase(); }
            } else {
              const func = inputId==='responsavel' ? 'funcResp' : 'funcIniciou';
              preencherFuncao(inputId, func);
            }
          }
          sug.style.display='none';
        }, 30);
      }
    });
  }
  ligar('congregacao','sugCong');
})();

// HORA HH:MM - DIGITA 1350 VIRA 13:50
['horaIni','horaFim'].forEach(id=>{
  let el=document.getElementById(id);
  if(!el) return;
  el.addEventListener('input',()=>{
    let v=el.value.replace(/\D/g,'').slice(0,4);
    if(v.length>2) v=v.slice(0,2)+':'+v.slice(2);
    el.value=v;
  });
  el.addEventListener('blur',()=>{
    let v=el.value.replace(/\D/g,'');
    if(!v){ el.value=''; return; }
    v=v.padStart(4,'0').slice(0,4);
    let h=Math.min(parseInt(v.slice(0,2)),23);
    let m=Math.min(parseInt(v.slice(2)),59);
    el.value=String(h).padStart(2,'0')+':'+String(m).padStart(2,'0');
  });
});

// TIPO REUNIAO - LISTA IGUAL A DO LOCAL
(function(){
  const TIPOS=['ASSEMBLEIA GERAL','CEIA E BATISMO','CEIA MENSAL','COORDENADOR DE SETOR','DIREGENTE DE CONGREGAÇAO','DIRETORIA GERAL','FIM DE ANO','LIDERES DE DEPARTAMENTO','MINISTERIO GERAL','MISSOES','PASTOR DE CAMPO','POSSE DE DIRIGENTE','VIGILIA NO MONTE'];
  const inp=document.getElementById('tipo');
  const sug=document.getElementById('sugTipo');
  if(!inp||!sug) return;
  let idx=-1;

  function mostrar(){
    const termo=(inp.value||'').trim().toUpperCase();
    if(termo.length<1){ sug.style.display='none'; return; }
    const achados=TIPOS.filter(t=>t.includes(termo));
    if(!achados.length){ sug.style.display='none'; return; }
    sug.innerHTML=achados.map(t=>`<div style="padding:8px 10px;font-size:12px;font-weight:700;border-bottom:1px solid #eee;cursor:pointer">${t}</div>`).join('');
    sug.style.display='block'; idx=-1;
    sug.querySelectorAll('div').forEach((div,i)=>{
      div.onclick=()=>{ inp.value=div.textContent.trim(); sug.style.display='none'; };
      div.onmouseenter=()=>{
        idx=i;
        sug.querySelectorAll('div').forEach((d,j)=>{ d.style.background=j===idx?'#0f2a4a':''; d.style.color=j===idx?'#fff':''; });
      };
      div.onmouseleave=()=>{ div.style.background=''; div.style.color=''; };
    });
  }
  inp.addEventListener('input',mostrar);
  inp.addEventListener('keydown',e=>{
    const itens=[...sug.querySelectorAll('div')];
    if(sug.style.display==='none'||!itens.length) return;
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){
      e.preventDefault(); e.stopPropagation();
      idx=e.key==='ArrowDown' ? (idx+1)%itens.length : (idx-1+itens.length)%itens.length;
      itens.forEach((d,i)=>{ d.style.background=i===idx?'#0f2a4a':''; d.style.color=i===idx?'#fff':''; });
    } else if(e.key==='Enter'){
      e.preventDefault(); e.stopPropagation();
      itens[idx>=0?idx:0].click();
    }
  });
  sug.addEventListener('touchstart',e=>{ const d=e.target.closest('div'); if(d){ e.preventDefault(); d.click(); } },{passive:false});
  sug.addEventListener('mousedown',e=>{ const d=e.target.closest('div'); if(d){ e.preventDefault(); d.click(); } });
  document.addEventListener('click',e=>{ if(!inp.contains(e.target)&&!sug.contains(e.target)) sug.style.display='none'; });
})();

// DATA DD/MM/AAAA - DIGITA 14022026 VIRA 14/02/2026
(function(){
  let el=document.getElementById('dataAta');
  if(!el) return;
  el.addEventListener('input',()=>{
    let v=el.value.replace(/\D/g,'').slice(0,8);
    if(v.length>4) v=v.slice(0,2)+'/'+v.slice(2,4)+'/'+v.slice(4);
    else if(v.length>2) v=v.slice(0,2)+'/'+v.slice(2);
    el.value=v;
  });
  el.addEventListener('blur',()=>{
    let v=el.value.replace(/\D/g,'');
    if(!v){ el.value=''; return; }
    if(v.length<8) return;
    let d=Math.min(Math.max(parseInt(v.slice(0,2)),1),31);
    let m=Math.min(Math.max(parseInt(v.slice(2,4)),1),12);
    el.value=String(d).padStart(2,'0')+'/'+String(m).padStart(2,'0')+'/'+v.slice(4);
  });
})();
// EDITAR: AGORA O CAMPO E TEXTO, ENTAO VOLTA DD/MM/AAAA E NAO MAIS AAAA-MM-DD
function dataParaInput(v){ return fmtData(v); }

// LIVRO - 66 LIVROS - LISTA IGUAL A DO TIPO REUNIAO
(function(){

  const LIVROS=['GÊNESIS','ÊXODO','LEVÍTICO','NÚMEROS','DEUTERONÔMIO','JOSUÉ','JUÍZES','RUTE','1 SAMUEL','2 SAMUEL','1 REIS','2 REIS','1 CRÔNICAS','2 CRÔNICAS','ESDRAS','NEEMIAS','ESTER','JÓ','SALMOS','PROVÉRBIOS','ECLESIASTES','CANTARES','ISAÍAS','JEREMIAS','LAMENTAÇÕES','EZEQUIEL','DANIEL','OSEIAS','JOEL','AMÓS','OBADIAS','JONAS','MIQUEIAS','NAUM','HABACUQUE','SOFONIAS','AGEU','ZACARIAS','MALAQUIAS','MATEUS','MARCOS','LUCAS','JOÃO','ATOS','ROMANOS','1 CORÍNTIOS','2 CORÍNTIOS','GÁLATAS','EFÉSIOS','FILIPENSES','COLOSSENSES','1 TESSALONICENSES','2 TESSALONICENSES','1 TIMÓTEO','2 TIMÓTEO','TITO','FILEMOM','HEBREUS','TIAGO','1 PEDRO','2 PEDRO','1 JOÃO','2 JOÃO','3 JOÃO','JUDAS','APOCALIPSE'];
  const inp=document.getElementById('livro');
  const sug=document.getElementById('sugLivro');
  if(!inp||!sug) return;
  let idx=-1, ignorar=false;
  const semAcento=s=>(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase();
  function mostrar(){
    if(ignorar) return;
    const termo=semAcento(inp.value.trim());
    if(termo.length<1){ sug.style.display='none'; return; }
    const achados=LIVROS.filter(l=>semAcento(l).includes(termo));
    if(!achados.length){ sug.style.display='none'; return; }
    sug.innerHTML=achados.map(l=>`<div style="padding:8px 10px;font-size:12px;font-weight:700;border-bottom:1px solid #eee;cursor:pointer">${l}</div>`).join('');
    sug.style.display='block'; idx=-1;
    sug.querySelectorAll('div').forEach((div,i)=>{
      div.onclick=()=>{
        inp.value=div.textContent.trim();
        sug.style.display='none';
        ignorar=true;
        inp.dispatchEvent(new Event('input'));
        ignorar=false;
      };
      div.onmouseenter=()=>{
        idx=i;
        sug.querySelectorAll('div').forEach((d,j)=>{ d.style.background=j===idx?'#0f2a4a':''; d.style.color=j===idx?'#fff':''; });
      };
      div.onmouseleave=()=>{ div.style.background=''; div.style.color=''; };
    });
  }
  inp.addEventListener('input',mostrar);
  inp.addEventListener('keydown',e=>{
    const itens=[...sug.querySelectorAll('div')];
    if(sug.style.display==='none'||!itens.length) return;
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){
      e.preventDefault(); e.stopPropagation();
      idx=e.key==='ArrowDown' ? (idx+1)%itens.length : (idx-1+itens.length)%itens.length;
      itens.forEach((d,i)=>{ d.style.background=i===idx?'#0f2a4a':''; d.style.color=i===idx?'#fff':''; });
      itens[idx].scrollIntoView({block:'nearest'});
    } else if(e.key==='Enter'){
      e.preventDefault(); e.stopPropagation();
      itens[idx>=0?idx:0].click();
    }
  });
  sug.addEventListener('touchstart',e=>{ const d=e.target.closest('div'); if(d){ e.preventDefault(); d.click(); } },{passive:false});
  sug.addEventListener('mousedown',e=>{ const d=e.target.closest('div'); if(d){ e.preventDefault(); d.click(); } });
  document.addEventListener('click',e=>{ if(!inp.contains(e.target)&&!sug.contains(e.target)) sug.style.display='none'; });
})();

// DISC CONG E REC CONG - BUSCA IGUAL AO LOCAL
(function(){
  function ligarCong(idInput,idSug){
    const inp=document.getElementById(idInput), sug=document.getElementById(idSug);
    if(!inp||!sug) return;
    let idx=-1;
    inp.addEventListener('input',()=>{
      const termo=(inp.value||'').trim().toUpperCase(); idx=-1;
      if(termo.length<2){ sug.style.display='none'; return; }
      const achados=IGREJAS_LISTA.filter(x=>(x.nome||'').toUpperCase().includes(termo)).slice(0,20);
      if(!achados.length){ sug.style.display='none'; return; }
      sug.innerHTML=achados.map(x=>`<div style="padding:8px 10px;font-size:12px;font-weight:700;border-bottom:1px solid #eee;cursor:pointer">${x.nome.toUpperCase()}</div>`).join('');
      sug.style.display='block';
      sug.querySelectorAll('div').forEach(div=>{ div.onclick=()=>{ inp.value=div.textContent.trim(); sug.style.display='none'; inp.focus(); }; });
    });
    inp.addEventListener('keydown',e=>{
      const itens=[...sug.querySelectorAll('div')];
      if(sug.style.display==='none'||!itens.length) return;
      if(e.key==='ArrowDown'||e.key==='ArrowUp'){
        e.preventDefault(); e.stopPropagation();
        idx=e.key==='ArrowDown'?(idx+1)%itens.length:(idx-1+itens.length)%itens.length;
        itens.forEach((d,i)=>{ d.style.background=i===idx?'#0f2a4a':''; d.style.color=i===idx?'#fff':''; });
        itens[idx].scrollIntoView({block:'nearest'});
      } else if(e.key==='Enter'){
        e.preventDefault(); e.stopPropagation();
        itens[idx>=0?idx:0].click();
      }
    });
    sug.addEventListener('touchstart',e=>{ const d=e.target.closest('div'); if(d){ e.preventDefault(); d.click(); } },{passive:false});
    sug.addEventListener('mousedown',e=>{ const d=e.target.closest('div'); if(d){ e.preventDefault(); d.click(); } });
    document.addEventListener('click',e=>{ if(!inp.contains(e.target)&&!sug.contains(e.target)) sug.style.display='none'; });
  }
  ligarCong('discCong1','sugDiscCong');
  ligarCong('recCong1','sugRecCong');
})();

async function carregarCadastro(){
  let cache=JSON.parse(localStorage.getItem('scorf_cadastro')||'[]');
  if(cache.length && typeof cache[0].funcao==='string') CADASTRO_LISTA=cache;
  if(!navigator.onLine) return;
  try{
    let r=await fetch(API_CADASTRO);
    let j=await r.json();
    if(!Array.isArray(j)||!j.length) return;
    CADASTRO_LISTA=j.map(x=>{
      let k={}; Object.keys(x).forEach(ch=>k[ch.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z]/g,'')]=x[ch]);
      const txt = ch => String(k[ch]||'').trim().toUpperCase();
      const fx = txt('funcaoeclesiastica');
      const fy = txt('funcaocongregacao');
      const aa = txt('funcaodepartamento').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
      const ab = txt('outrasfuncoes');
      return {
        nome:String(k.nomecompleto||k.nome||'').trim().toUpperCase(),
        congregacao:String(k.congregacao||k.cong||'').trim().toUpperCase(),
        funcao: fx || fy || (aa==='LIDER' ? 'Lider' : '') || ab || 'COMPLETAR O CADASTRO DA PESSOA'
      };
    }).filter(x=>x.nome);
    if(CADASTRO_LISTA.length) localStorage.setItem('scorf_cadastro',JSON.stringify(CADASTRO_LISTA));
  }catch(e){}
}
carregarCadastro();


(function(){
  function ligarCadastro(idInput,idSug,idDestino){
    const inp=document.getElementById(idInput), sug=document.getElementById(idSug);
    if(!inp||!sug) return;
    let idx=-1;
    inp.addEventListener('input',()=>{
      const termo=(inp.value||'').trim().toUpperCase(); idx=-1;
      if(termo.length<2){ sug.style.display='none'; return; }
      const achados=CADASTRO_LISTA.filter(x=>x.nome.includes(termo)).slice(0,20);
      if(!achados.length){ sug.style.display='none'; return; }
      sug.innerHTML=achados.map((x,i)=>`<div data-i="${i}" style="padding:8px 10px;font-size:12px;font-weight:700;border-bottom:1px solid #eee;cursor:pointer">${x.nome}</div>`).join('');
      sug.style.display='block';
      sug.querySelectorAll('div').forEach(div=>{ div.onclick=()=>{
        const p=achados[parseInt(div.dataset.i)];
        inp.value=p.nome;
        const dest=document.getElementById(idDestino);
        if(dest){
          if(idDestino==='discCong1'||idDestino==='recCong1'){
            dest.value=p.congregacao;
          } else if(p.funcao==='COMPLETAR O CADASTRO DA PESSOA'){
            dest.value='';
            msgScorf('COMPLETAR O CADASTRO DA PESSOA\n'+p.nome+'\nPrecisa informar a função dela no formulário de cadastro', idInput);
          } else {
            dest.value=p.funcao;
          }
        }
        sug.style.display='none'; inp.focus();
      }; });
    });
    inp.addEventListener('keydown',e=>{
      const itens=[...sug.querySelectorAll('div')];
      if(sug.style.display==='none'||!itens.length) return;
      if(e.key==='ArrowDown'||e.key==='ArrowUp'){
        e.preventDefault(); e.stopPropagation();
        idx=e.key==='ArrowDown'?(idx+1)%itens.length:(idx-1+itens.length)%itens.length;
        itens.forEach((d,i)=>{ d.style.background=i===idx?'#0f2a4a':''; d.style.color=i===idx?'#fff':''; });
        itens[idx].scrollIntoView({block:'nearest'});
      } else if(e.key==='Enter'){
        e.preventDefault(); e.stopPropagation();
        itens[idx>=0?idx:0].click();
      }
    });
    sug.addEventListener('touchstart',e=>{ const d=e.target.closest('div'); if(d){ e.preventDefault(); d.click(); } },{passive:false});
    sug.addEventListener('mousedown',e=>{ const d=e.target.closest('div'); if(d){ e.preventDefault(); d.click(); } });
    document.addEventListener('click',e=>{ if(!inp.contains(e.target)&&!sug.contains(e.target)) sug.style.display='none'; });
  }
  ligarCadastro('responsavel','sugResp','funcResp');
  ligarCadastro('quemIniciou','sugQuem','funcIniciou');
  ligarCadastro('quemCantou','sugCantou','funcCantou');
  ligarCadastro('respAvisos','sugAvisos','funcAvisos');
  ligarCadastro('leitura','sugLeitura','funcLeitura');
  ligarCadastro('disc1Input','sugDisc','discCong1');
  ligarCadastro('rec1Input','sugRec','recCong1');
})();
// DOIS TOQUES PRA CONFIRMAR NA LISTA - 1º marca, 2º preenche
(function(){
  let marcado = null;

  function ehItemLista(el){
    if(!el || el.tagName !== 'DIV') return false;
    const pai = el.parentElement;
    return pai && pai.id && pai.id.startsWith('sug');
  }

  function limparMarca(){
    if(marcado){
      marcado.style.background = '';
      marcado.style.color = '';
      marcado = null;
    }
  }

  function tratar(e){
    const div = e.target.closest('div');
    if(!ehItemLista(div)) return;

    // 2º toque no mesmo item: libera, o código original preenche
    if(marcado === div){
      limparMarca();
      return;
    }

    // 1º toque: só marca, não preenche
    e.preventDefault();
    e.stopPropagation();
    limparMarca();
    marcado = div;
    div.style.background = '#0f2a4a';
    div.style.color = '#fff';
  }

  // capture = roda antes dos touchstart/mousedown que já existem nas listas
  document.addEventListener('touchstart', tratar, {capture:true, passive:false});
  document.addEventListener('mousedown', tratar, {capture:true});

  // digitou de novo ou clicou fora, desmarca
  document.addEventListener('input', limparMarca, true);
})();

// ESCOLHEU NA LISTA = FOCUS JÁ VAI PRO PRÓXIMO CAMPO
(function(){
  const PROXIMO = {
    sugCong:    'tipo',
    sugTipo:    'horaIni',
    sugResp:    'oracaoJoelhos',
    sugQuem:    'tempoOracao',
    sugCantou:  'qtdHino',
    sugAvisos:  'leitura',
    sugLeitura: 'livro',
    sugLivro:   'capVers',
    sugDisc:    'discCong1',
    sugRec:     'recCong1'
  };
  // Disc Cong e Rec Cong: próximo é o botão + (Enter adiciona)
  const PROXIMO_BOTAO = {
    sugDiscCong: '#discCong1 + button',
    sugRecCong:  '#recCong1 + button'
  };

  document.addEventListener('click', e=>{
    const div = e.target.closest('div');
    if(!div || !div.parentElement) return;
    const sugId = div.parentElement.id;
    if(!sugId || !sugId.startsWith('sug')) return;

    // espera o clique original preencher o campo primeiro
    setTimeout(()=>{
      let alvo = null;
      if(PROXIMO[sugId]) alvo = document.getElementById(PROXIMO[sugId]);
      else if(PROXIMO_BOTAO[sugId]) alvo = document.querySelector(PROXIMO_BOTAO[sugId]);
      if(alvo) alvo.focus();
    }, 60);
  });
})();

// ENTER SEGUE A ORDEM DA TELA, NÃO A ORDEM DO ids
(function(){
  const ORDEM = [
    'congregacao','tipo','horaIni','horaFim',
    'responsavel','oracaoJoelhos','quemIniciou','tempoOracao',
    'quemCantou','qtdHino','numHinos','numHinos2','numHinos3',
    'respAvisos','leitura','livro','capVers',
    'disc1Input','fechada','rec1Input','alteracao'
  ];

  document.addEventListener('keydown', e=>{
    if(e.key !== 'Enter') return;
    const id = e.target.id;
    const i = ORDEM.indexOf(id);
    if(i < 0) return;
    // Disciplina/Reconciliação com nome: Enter adiciona, não pula
    if((id==='disc1Input' || id==='rec1Input') && e.target.value.trim()) return;

    // lista aberta: o Enter é da lista, não pula
    const caixa = e.target.closest('.f');
    const sug = caixa ? caixa.querySelector('div[id^="sug"]') : null;
    if(sug && sug.style.display !== 'none' && sug.querySelectorAll('div').length) return;

    e.preventDefault();
    e.stopPropagation();

    // próximo da ordem, pulando campo congelado (hino 2 e 3)
    for(let j = i + 1; j < ORDEM.length; j++){
      const prox = document.getElementById(ORDEM[j]);
      if(prox && !prox.disabled){ prox.focus(); return; }
    }
  }, true); // capture: roda antes do Enter antigo
})();

// PAUTA SÓ DEPOIS DE SALVAR A PÁGINA ANTERIOR
(function(){
  window.numAtaSalvo = '';

  // Trava a entrada na Pauta
  document.addEventListener('click', e=>{
    if(e.target.id !== 'btnAta') return;
    if(e.target.textContent.trim() !== 'Pauta') return; // é o Voltar, libera
    const num = document.getElementById('numAta').value;
    const pauta = document.getElementById('pauta').value.trim();
    if(window.numAtaSalvo === num || pauta) return; // já salvou, ou ata editada que já tem pauta
    // Nada preenchido ainda: entra sem aviso
    const camposInfo = ['congregacao','tipo','horaIni','horaFim','responsavel','quemIniciou','tempoOracao','quemCantou','qtdHino','respAvisos','leitura','livro','capVers','disc1Input','discCong1','rec1Input','recCong1'];
    const temInfo = camposInfo.some(id => (document.getElementById(id)?.value || '').trim())
      || listaDiscArr.length || listaRecArr.length;
    if(!temInfo) return;
    e.preventDefault();
    e.stopPropagation();
    msgScorf('SALVE PRIMEIRO AS INFORMAÇÕES\nDA PÁGINA ANTERIOR', 'btnSalvar');
  }, true);

  // Salvar em 2 etapas: 1ª sem pauta guarda e libera, 2ª com pauta finaliza
  const salvarOriginal = salvar;
  salvar = async function(){
    const antes = getForm();
    const extras = {};
    ['numHinos2','numHinos3','capVers'].forEach(id=>{
      extras[id] = document.getElementById(id)?.value || '';
    });

    // Já tem pauta: salva normal e limpa tudo
    if(antes.pauta || !antes.congregacao){
      await salvarOriginal();
      return;
    }

    // 1ª etapa: salva o cadastro
    // 1ª etapa: salva o cadastro
    const ok = await salvarOriginal();
    if(ok === false) return; // faltou campo, não libera a Pauta

    // Restaura os campos que o limpar() apagou, na mesma ata
    ids.forEach(id=>{
      const el = document.getElementById(id);
      if(el) el.value = antes[id] || '';
    });
    Object.keys(extras).forEach(id=>{
      const el = document.getElementById(id);
      if(el) el.value = extras[id];
    });
    listaDiscArr = antes.disc1 ? antes.disc1.split(' ; ').filter(Boolean) : [];
    listaRecArr  = antes.rec1  ? antes.rec1.split(' ; ').filter(Boolean)  : [];
    renderDisc(); renderRec();
    if(typeof atualizarHinos === 'function') atualizarHinos();

    window.numAtaSalvo = antes.numAta;
    msgScorf('CADASTRO SALVO ✅\nAGORA PODE DIGITAR A PAUTA');
    trocarAba('ata');
  };
})();

// RASCUNHO DA PAUTA: CAIU A NET OU FECHOU, VOLTA ONDE PAROU
(function(){
  const CHAVE = 'scorf_rascunho';
  let ultimoTexto = null;

  function gravarRascunho(){
    const pauta = document.getElementById('pauta');
    if(!pauta || !pauta.value.trim()) return;
    if(pauta.value === ultimoTexto) return;
    ultimoTexto = pauta.value;
    const r = getForm();
    ['numHinos2','numHinos3','capVers'].forEach(id=>{
      r[id] = document.getElementById(id)?.value || '';
    });
    r._disc = [...listaDiscArr];
    r._rec = [...listaRecArr];
    localStorage.setItem(CHAVE, JSON.stringify(r));
  }

  // digitando
  document.getElementById('pauta')?.addEventListener('input', gravarRascunho);
  // falando: a voz não dispara input, então confere de tempos em tempos
  setInterval(gravarRascunho, 700);
  window.addEventListener('beforeunload', gravarRascunho);

  // Salvou de verdade ou limpou: apaga o rascunho
  const limparAntes = limpar;
  limpar = function(){
    localStorage.removeItem(CHAVE);
    ultimoTexto = null;
    limparAntes();
  };

  // Ao abrir: tem rascunho? restaura tudo e cai na Pauta
  try{
    const r = JSON.parse(localStorage.getItem(CHAVE) || 'null');
    if(r && r.pauta){
      ids.forEach(id=>{
        const el = document.getElementById(id);
        if(el) el.value = r[id] || '';
      });
      ['numHinos2','numHinos3','capVers'].forEach(id=>{
        const el = document.getElementById(id);
        if(el) el.value = r[id] || '';
      });
      listaDiscArr = r._disc || [];
      listaRecArr = r._rec || [];
      renderDisc(); renderRec();
      if(typeof atualizarHinos === 'function') atualizarHinos();
      document.getElementById('capVers')?.dispatchEvent(new Event('change'));
      ultimoTexto = r.pauta;
      window.numAtaSalvo = r.numAta; // cadastro já tinha sido salvo
      trocarAba('ata');
      const st = document.getElementById('statusVoz');
      if(st) st.textContent = 'SCORF - ♻️ RASCUNHO RESTAURADO, CONTINUE DE ONDE PAROU';
      const p = document.getElementById('pauta');
      p.focus();
      p.setSelectionRange(p.value.length, p.value.length);
    }
  }catch(e){}
})();

// ORAÇÃO JOELHOS: SIM PEDE O NOME, NÃO TRAVA RESPONSÁVEL E TEMPO
(function(){
  const sel = document.getElementById('oracaoJoelhos');
  const quem = document.getElementById('quemIniciou');
  const tempo = document.getElementById('tempoOracao');
  if(!sel || !quem || !tempo) return;

  function aplicar(focar){
    const sim = sel.value === 'SIM';
    quem.disabled = !sim;
    tempo.disabled = !sim;
    quem.style.opacity = sim ? '1' : '.45';
    tempo.style.opacity = sim ? '1' : '.45';
    if(!sim){
      quem.value = '';
      tempo.value = '';
      const func = document.getElementById('funcIniciou');
      if(func) func.value = '';
      const sug = document.getElementById('sugQuem');
      if(sug) sug.style.display = 'none';
    }
    if(sim && focar) quem.focus();
  }

  sel.addEventListener('change', ()=>aplicar(true));
  aplicar(false);

  // Limpar/editar/restaurar mudam o select sem disparar change: confere e acerta
  setInterval(()=>{
    const sim = sel.value === 'SIM';
    if(quem.disabled === sim) aplicar(false);
  }, 500);
})();

// SÓ ACEITA NOME QUE TÁ NA LISTA
(function(){
  const TIPOS=['ASSEMBLEIA GERAL','CEIA E BATISMO','CEIA MENSAL','COORDENADOR DE SETOR','DIREGENTE DE CONGREGAÇAO','DIRETORIA GERAL','FIM DE ANO','LIDERES DE DEPARTAMENTO','MINISTERIO GERAL','MISSOES','PASTOR DE CAMPO','POSSE DE DIRIGENTE','VIGILIA NO MONTE'];
  const LIVROS=['GÊNESIS','ÊXODO','LEVÍTICO','NÚMEROS','DEUTERONÔMIO','JOSUÉ','JUÍZES','RUTE','1 SAMUEL','2 SAMUEL','1 REIS','2 REIS','1 CRÔNICAS','2 CRÔNICAS','ESDRAS','NEEMIAS','ESTER','JÓ','SALMOS','PROVÉRBIOS','ECLESIASTES','CANTARES','ISAÍAS','JEREMIAS','LAMENTAÇÕES','EZEQUIEL','DANIEL','OSEIAS','JOEL','AMÓS','OBADIAS','JONAS','MIQUEIAS','NAUM','HABACUQUE','SOFONIAS','AGEU','ZACARIAS','MALAQUIAS','MATEUS','MARCOS','LUCAS','JOÃO','ATOS','ROMANOS','1 CORÍNTIOS','2 CORÍNTIOS','GÁLATAS','EFÉSIOS','FILIPENSES','COLOSSENSES','1 TESSALONICENSES','2 TESSALONICENSES','1 TIMÓTEO','2 TIMÓTEO','TITO','FILEMOM','HEBREUS','TIAGO','1 PEDRO','2 PEDRO','1 JOÃO','2 JOÃO','3 JOÃO','JUDAS','APOCALIPSE'];
  const semAcento = s => (s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toUpperCase();

  const validarAntes = validarObrigatorios;
  validarObrigatorios = function(){
    if(!validarAntes()) return false;
    const v = id => (document.getElementById(id)?.value || '').trim().toUpperCase();
    const fora = (nome, id) => { msgScorf(nome+' não está catalogado no cadastro\nPor gentileza, reveja situação', id); return false; };

    // Congregações
    if(IGREJAS_LISTA.length){
      const nomes = IGREJAS_LISTA.map(x => (x.nome||'').trim().toUpperCase());
      if(v('congregacao') && !nomes.includes(v('congregacao'))) return fora('LOCAL DE REALIZAÇÃO', 'congregacao');
      if(v('discCong1') && !nomes.includes(v('discCong1'))) return fora('DISC CONG 1', 'discCong1');
      if(v('recCong1') && !nomes.includes(v('recCong1'))) return fora('REC CONG 1', 'recCong1');
    }
    // Tipo e Livro
    if(v('tipo') && !TIPOS.map(semAcento).includes(semAcento(v('tipo')))) return fora('TIPO REUNIÃO', 'tipo');
    if(v('livro') && !LIVROS.map(semAcento).includes(semAcento(v('livro')))) return fora('LIVRO', 'livro');
    // Pessoas do cadastro
    if(CADASTRO_LISTA.length){
      const pessoas = CADASTRO_LISTA.map(x => x.nome);
      const campos = [
        ['responsavel','RESPONSÁVEL PELA REUNIÃO'],
        ['quemIniciou','RESPONSAVEL ORAÇÃO DE JOELHOS'],
        ['quemCantou','QUEM CANTOU HINO HARPA'],
        ['respAvisos','RESPONSÁVEL AVISOS'],
        ['leitura','LEITURA BÍBLICA'],
        ['disc1Input','DISCIPLINA 1'],
        ['rec1Input','RECONCILIAÇÃO 1']
      ];
      for(const [id, nome] of campos){
        if(v(id) && !pessoas.includes(v(id))) return fora(nome, id);
      }
    }
    return true;
  };
})();

// Nº HINOS NÃO PODE REPETIR
(function(){
  const validarAntes = validarObrigatorios;
  validarObrigatorios = function(){
    if(!validarAntes()) return false;
    const ids = ['numHinos','numHinos2','numHinos3'];
    const vistos = {};
    for(const id of ids){
      const el = document.getElementById(id);
      const v = (el?.value || '').trim();
      if(!v || el.disabled) continue;
      if(vistos[v]){
        msgScorf('Nº HINO '+v+' repetido\nTroca esse número', id);
        return false;
      }
      vistos[v] = id;
    }
    return true;
  };
})();

// AVISO DE CADASTRO INCOMPLETO NÃO GRAVA NA ATA
(function(){
  const getFormAntes = getForm;
  getForm = function(){
    const o = getFormAntes();
    ['funcResp','funcIniciou','funcCantou','funcAvisos','funcLeitura'].forEach(id=>{
      if(o[id] === 'COMPLETAR O CADASTRO DA PESSOA') o[id] = '';
    });
    return o;
  };
})();

// AGUARDE SALVANDO
(function(){
  const div=document.createElement('div');
  div.id='aguardeSalvar';
  div.style.cssText='display:none;position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:10000;align-items:center;justify-content:center';
  div.innerHTML='<div style="background:#fff;border-radius:16px;padding:28px 34px;text-align:center;font-weight:800;font-size:16px;color:#0f2a4a">Aguarde, salvando dados...</div>';
  document.body.appendChild(div);

  const msgAntes=msgScorf;
  msgScorf=function(texto,campo){
    div.style.display='none';
    msgAntes(texto,campo);
  };

  const salvarAntes=salvar;
  salvar=async function(){
    div.style.display='flex';
    try{
      return await salvarAntes();
    }finally{
      div.style.display='none';
    }
  };
})();

// HINOS JUNTOS NA PLANILHA, SEPARADOS NA TELA
(function(){
  const getFormAntes=getForm;
  getForm=function(){
    const o=getFormAntes();
    const nums=['numHinos','numHinos2','numHinos3']
      .map(id=>document.getElementById(id)?.value.trim())
      .filter(Boolean);
    o.numHinos = nums.length<2 ? (nums[0]||'')
      : nums.slice(0,-1).join(', ')+' E '+nums[nums.length-1];
    return o;
  };

  const editarAntes=editarPorNumAta;
  editarPorNumAta=function(numAta,origem){
    editarAntes(numAta,origem);
    const campo=document.getElementById('numHinos');
    const nums=(campo?.value||'').match(/\d+/g)||[];
    ['numHinos','numHinos2','numHinos3'].forEach((id,i)=>{
      const el=document.getElementById(id);
      if(el) el.value=nums[i]||'';
    });
    const q=document.getElementById('qtdHino');
    if(q && nums.length) q.value=nums.length;
    if(typeof atualizarHinos==='function') atualizarHinos();
    ['numHinos','numHinos2','numHinos3'].forEach((id,i)=>{
      const el=document.getElementById(id);
      if(el) el.value=nums[i]||'';
    });
  };
})();

// CAP VERS NA PESQUISA
(function(){
  const editarAntes=editarPorNumAta;
  editarPorNumAta=function(numAta,origem){
    editarAntes(numAta,origem);
    const cap=document.getElementById('capitulo')?.value||'';
    const va=document.getElementById('versA')?.value||'';
    const vt=document.getElementById('versAte')?.value||'';
    const campo=document.getElementById('capVers');
    if(!campo) return;
    const p=v=>String(v).padStart(2,'0');
    campo.value = cap ? p(cap)+'.'+p(va||0)+(vt?'-'+p(vt):'') : '';
    campo.dispatchEvent(new Event('input',{bubbles:true}));
  };
})();

// CLICAR NA LISTA SOBE PROS CAMPOS, + SUBSTITUI O SELECIONADO
let selDisc=-1, selRec=-1;

(function(){
  const editarAntes=editarPorNumAta;
  editarPorNumAta=function(numAta,origem){
    editarAntes(numAta,origem);
    selDisc=-1; selRec=-1;
    ['disc1Input','discCong1','rec1Input','recCong1']
      .forEach(id=>document.getElementById(id).value='');
  };
})();

function subirDisc(i){
  selDisc=i;
  const partes=(listaDiscArr[i]||'').split(' - ');
  document.getElementById('disc1Input').value=partes[0]||'';
  document.getElementById('discCong1').value=partes.slice(1).join(' - ');
  document.getElementById('disc1Input').focus();
}
function subirRec(i){
  selRec=i;
  const partes=(listaRecArr[i]||'').split(' - ');
  document.getElementById('rec1Input').value=partes[0]||'';
  document.getElementById('recCong1').value=partes.slice(1).join(' - ');
  document.getElementById('rec1Input').focus();
}

renderDisc=function(){
  const el=document.getElementById('listaDisc'); if(!el) return;
  el.innerHTML=listaDiscArr.map((n,i)=>{
    const p=n.split(' - ');
    return `<div class="disc-linha" onclick="subirDisc(${i})" style="cursor:pointer"><span class="disc-nome">${p[0]}</span><span class="disc-cong">${p.slice(1).join(' - ')}</span><button onclick="event.stopPropagation();delDisc(${i})">X</button></div>`;
  }).join('');
  const h=document.getElementById('disc1'); if(h) h.value=listaDiscArr.join(' ; ');
};
renderRec=function(){
  const el=document.getElementById('listaRec'); if(!el) return;
  el.innerHTML=listaRecArr.map((n,i)=>{
    const p=n.split(' - ');
    return `<div class="disc-linha" onclick="subirRec(${i})" style="cursor:pointer"><span class="disc-nome">${p[0]}</span><span class="disc-cong">${p.slice(1).join(' - ')}</span><button onclick="event.stopPropagation();delRec(${i})">X</button></div>`;
  }).join('');
  const h=document.getElementById('rec1'); if(h) h.value=listaRecArr.join(' ; ');
};

// + COM ITEM SELECIONADO SUBSTITUI, SEM SELECIONADO ADICIONA
(function(){
  const addDiscAntes=addDisc;
  addDisc=function(){
    if(selDisc<0) return addDiscAntes();
    const nome=document.getElementById('disc1Input').value.trim().toUpperCase();
    const cong=document.getElementById('discCong1').value.trim().toUpperCase();
    if(!nome){ msgScorf('Digite o nome do disciplinado','disc1Input'); return; }
    listaDiscArr[selDisc]=cong ? nome+' - '+cong : nome;
    selDisc=-1;
    document.getElementById('disc1Input').value='';
    document.getElementById('discCong1').value='';
    renderDisc(); carregarDisciplinados();
  };

  const addRecAntes=addRec;
  addRec=function(){
    if(selRec<0) return addRecAntes();
    const nome=document.getElementById('rec1Input').value.trim().toUpperCase().split(' - ')[0];
    const cong=document.getElementById('recCong1').value.trim().toUpperCase();
    if(!nome) return;
    listaRecArr[selRec]=cong ? nome+' - '+cong : nome;
    selRec=-1;
    document.getElementById('rec1Input').value='';
    document.getElementById('recCong1').value='';
    renderRec();
  };

  const delDiscAntes=delDisc;
  delDisc=function(i){ selDisc=-1; delDiscAntes(i); };
  const delRecAntes=delRec;
  delRec=function(i){ selRec=-1; delRecAntes(i); };
})();

// SALVAR COM ITEM SELECIONADO SUBSTITUI TAMBÉM, NÃO DUPLICA
(function(){
  const getFormAntes=getForm;
  getForm=function(){
    const o=getFormAntes();

    const nomeD=(document.getElementById('disc1Input')?.value||'').trim().toUpperCase();
    const congD=(document.getElementById('discCong1')?.value||'').trim().toUpperCase();
    const todosD=[...listaDiscArr];
    if(nomeD){
      const junto=congD ? nomeD+' - '+congD : nomeD;
      if(selDisc>=0) todosD[selDisc]=junto;
      else if(!todosD.includes(junto)) todosD.push(junto);
    }
    o.disc1=todosD.join(' ; ');
    o.discCong1=todosD.map(x=>x.includes(' - ') ? x.split(' - ').slice(1).join(' - ') : '').filter(Boolean).join(' ; ');

    const nomeR=(document.getElementById('rec1Input')?.value||'').trim().toUpperCase();
    const congR=(document.getElementById('recCong1')?.value||'').trim().toUpperCase();
    const todosR=[...listaRecArr];
    if(nomeR){
      const junto=congR ? nomeR+' - '+congR : nomeR;
      if(selRec>=0) todosR[selRec]=junto;
      else if(!todosR.includes(junto)) todosR.push(junto);
    }
    o.rec1=todosR.join(' ; ');
    o.recCong1=todosR.map(x=>x.includes(' - ') ? x.split(' - ').slice(1).join(' - ') : '').filter(Boolean).join(' ; ');

    return o;
  };
})();

// MÃOZINHA E DESTAQUE AO PASSAR NAS LISTAS E NA TABELA
(function(){
  const estilo=document.createElement('style');
  estilo.textContent=`
    div[id^="sug"] > div,
    .disc-linha,
    #tbody tr{
      cursor:pointer;
    }
    div[id^="sug"] > div:hover,
    .disc-linha:hover,
    #tbody tr:hover{
      background:#dbeafe !important;
      color:#0f2a4a !important;
    }
  `;
  document.head.appendChild(estilo);
})();


// PDF DA ATA - MONTA O TEXTO COM OS CAMPOS E BAIXA DIRETO
function gerarPDF(){
  const o=getForm();
  const capVers=document.getElementById('capVers')?.value||'';
  const pautaOriginal=(document.getElementById('pauta')?.value.trim().toLowerCase()||'')
    .replace(/(^\s*|[.!?]\s+)([a-zà-ú])/g,(t,antes,letra)=>antes+letra.toUpperCase());
  const meses=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
  const minusculas=['de','da','do','das','dos','e','a','o','as','os','em','na','no','nas','nos'];

  function nomeProprio(s){
    return String(s||'').trim().toLowerCase().split(/\s+/)
      .map((p,i)=> (i>0 && minusculas.includes(p)) ? p : p.charAt(0).toUpperCase()+p.slice(1))
      .join(' ');
  }
  function anoExtenso(a){
    a=parseInt(a,10);
    if(a>=2000 && a<2100){
      const resto=a-2000;
      return 'dois mil'+(resto ? ' e '+numExtensoHino(resto) : '');
    }
    return String(a);
  }
  function horaExtenso(h){
    const m=String(h||'').match(/^(\d{1,2}):(\d{2})$/);
    if(!m) return h||'';
    const horas=['zero','uma','duas','três','quatro','cinco','seis','sete','oito','nove','dez','onze','doze','treze','quatorze','quinze','dezesseis','dezessete','dezoito','dezenove','vinte','vinte e uma','vinte e duas','vinte e três'];
    const hh=parseInt(m[1],10), mm=parseInt(m[2],10);
    let txt=horas[hh]+(hh===1?' hora':' horas');
    if(mm) txt+=' e '+numExtensoHino(mm)+(mm===1?' minuto':' minutos');
    return txt;
  }

  function duracaoExtenso(s){
    s=String(s||'').trim().toLowerCase();
    if(!s) return '';
    const relogio=s.match(/^(\d{1,2}):(\d{2})$/);
    let h=0, min=0;
    if(relogio){ h=parseInt(relogio[1],10); min=parseInt(relogio[2],10); }
    else{
      const mh=s.match(/(\d+)\s*h/);
      const mm=s.match(/(\d+)\s*min/);
      if(mh) h=parseInt(mh[1],10);
      if(mm) min=parseInt(mm[1],10);
      if(!mh && !mm && /^\d+$/.test(s)) min=parseInt(s,10);
      if(!h && !min) return s;
    }
    const partes=[];
    if(h) partes.push((h===1?'uma':h===2?'duas':numExtensoHino(h))+(h===1?' hora':' horas'));
    if(min) partes.push(numExtensoHino(min)+(min===1?' minuto':' minutos'));
    return partes.join(' e ');
  }

  function capituloExtenso(){
    const m=capVers.match(/^(\d+)\.(\d+)-(\d+)$/);
    if(!m) return '';
    return 'capítulo '+numExtensoHino(m[1])+
      ', versículo '+numExtensoHino(m[2])+
      ' ao versículo '+numExtensoHino(m[3]);
  }

  let dataTxt=o.dataAta;
  const m=o.dataAta.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if(m){
    const dia=parseInt(m[1],10);
    dataTxt='Aos '+(dia===1?'primeiro dia':numExtensoHino(dia)+' dias')+
      ' do mês de '+meses[parseInt(m[2],10)-1]+
      ' do ano de '+anoExtenso(m[3]);
  }

  const funcoesAntes=['pastor','evangelista','presbitero','diacono','missionario','missionaria'];
  const pessoa=(nome,funcao)=>{
    if(!nome) return '';
    if(!funcao) return nomeProprio(nome);
    const f=String(funcao).trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
    return funcoesAntes.includes(f)
      ? nomeProprio(funcao)+' '+nomeProprio(nome)
      : nomeProprio(nome)+', '+nomeProprio(funcao);
  };
  const paragrafos=[];

  paragrafos.push(
    dataTxt+', às '+horaExtenso(o.horaIni)+', realizou-se a reunião de '+
    nomeProprio(o.tipo)+', na congregação '+nomeProprio(o.congregacao)+
    (o.endCong?', localizada à '+nomeProprio(o.endCong):'')+
    ', sob a presidência de '+pessoa(o.presidente,'PRESIDENTE')+
    (o.responsavel?', sendo responsável pela reunião '+pessoa(o.responsavel,o.funcResp):'')+'.'
  );

  if(o.oracaoJoelhos==='SIM' && o.quemIniciou){
    paragrafos.push(
      'A reunião foi iniciada com oração de joelhos, conduzida pelo(a) '+
      pessoa(o.quemIniciou,o.funcIniciou)+
       (o.tempoOracao?', com duração de '+duracaoExtenso(o.tempoOracao):'')+'.'
    );
  }

  if(o.quemCantou){
    const nums=(o.numHinos.match(/\d+/g)||[]).map(n=>numExtensoHino(n));
    const listaHinos=nums.length<2 ? (nums[0]||'')
      : nums.slice(0,-1).join(', ')+' e '+nums[nums.length-1];
    paragrafos.push(
      'Em seguida, '+pessoa(o.quemCantou,o.funcCantou)+' entoou '+
      (o.qtdHino?o.qtdHino+' hino(s) da Harpa Cristã':'hinos da Harpa Cristã')+
      (listaHinos?', sendo '+(nums.length===1?'o hino, ':'os hinos, ')+listaHinos:'')+'.'
    );
  }

  if(o.leitura){
    const cap=capituloExtenso();
    paragrafos.push(
      'A leitura bíblica foi realizada por '+pessoa(o.leitura,o.funcLeitura)+
      (o.livro?', no livro de '+nomeProprio(o.livro):'')+
      (cap?', '+cap:'')+'.'
    );
  }

  if(o.respAvisos){
    paragrafos.push('Os avisos foram apresentados por '+pessoa(o.respAvisos,o.funcAvisos)+'.');
  }

  if(pautaOriginal) paragrafos.push(pautaOriginal);

  if(o.disc1){
    paragrafos.push('Na ocasião, foi(ram) colocado(s) em disciplina: '+
      o.disc1.split(' ; ').map(x=>{
        const p=x.split(' - ');
        return nomeProprio(p[0])+(p[1]?' - '+nomeProprio(p.slice(1).join(' - ')):'');
      }).join('; ')+'.');
  }

  if(o.rec1){
    paragrafos.push('Na ocasião, foi(ram) reconciliado(s): '+
      o.rec1.split(' ; ').map(x=>{
        const p=x.split(' - ');
        return nomeProprio(p[0])+(p[1]?' - '+nomeProprio(p.slice(1).join(' - ')):'');
      }).join('; ')+'.');
  }

  paragrafos.push(
    'Nada mais havendo a tratar, a reunião foi encerrada às '+horaExtenso(o.horaFim)+
    '. E, para constar, eu, '+(o.usuario?nomeProprio(o.usuario):'____________________')+
    ', lavrei a presente ata, que vai assinada por mim e pelo presidente.'
  );

  const { jsPDF }=window.jspdf;
  const doc=new jsPDF({unit:'mm',format:'a4'});
  const margem=20, largura=170;
  let y=25;

  doc.setFont('times','bold'); doc.setFontSize(15);
  doc.text('ATA DE REUNIÃO',105,y,{align:'center'}); y+=8;
  doc.setFont('times','normal'); doc.setFontSize(12);
  doc.text('Nº '+o.numAta+'  -  '+nomeProprio(o.congregacao),105,y,{align:'center'}); y+=14;

  doc.setFontSize(13);
  paragrafos.forEach(p=>{
    const texto='          '+p;
    const altura=doc.splitTextToSize(texto,largura).length*7.5;
    if(y+altura>275 && altura<250){ doc.addPage(); y=25; }
    doc.text(texto,margem,y,{align:'justify',maxWidth:largura,lineHeightFactor:1.5});
    y+=altura+4;
  });

  y+=25;
  if(y>260){ doc.addPage(); y=40; }
  doc.setFontSize(11);
  doc.line(margem,y,margem+75,y);
  doc.line(115,y,190,y);
  doc.text(nomeProprio(o.usuario),margem+37.5,y+6,{align:'center'});
  doc.text('Secretário(a)',margem+37.5,y+12,{align:'center'});
  doc.text(nomeProprio(o.presidente),152.5,y+6,{align:'center'});
  doc.text('Presidente',152.5,y+12,{align:'center'});

  doc.save('ata-'+o.numAta+'.pdf');
}

// CORREÇÃO ORTOGRÁFICA E GRAMATICAL DA PAUTA
async function corrigirPauta(){
  const campo=document.getElementById('pauta');
  const status=document.getElementById('statusVoz');
  let texto=campo.value.trim().toLowerCase();
  if(!texto){ msgScorf('DIGITE A ATA PRIMEIRO'); return; }
  status.textContent='Corrigindo...';

  // primeira letra de cada frase em minúscula, senão ele acha que é nome próprio
  const envio=texto.replace(/(^\s*|[.!?]\s+)([A-ZÀ-Ú])/g,
    (t,antes,letra)=>antes+letra.toLowerCase());

  try{
    const r=await fetch('https://api.languagetool.org/v2/check',{
      method:'POST',
      headers:{'Content-Type':'application/x-www-form-urlencoded'},
      body:new URLSearchParams({text:envio,language:'pt-BR'})
    });
    const dados=await r.json();
    let corrigido=envio;
    const erros=(dados.matches||[]).filter(e=>e.replacements && e.replacements.length
      && e.replacements[0].value!==envio.slice(e.offset,e.offset+e.length));
    erros.sort((a,b)=>b.offset-a.offset).forEach(e=>{
      corrigido=corrigido.slice(0,e.offset)+e.replacements[0].value+corrigido.slice(e.offset+e.length);
    });

    // volta a maiúscula no começo de cada frase
    corrigido=corrigido.replace(/(^\s*|[.!?]\s+)([a-zà-ú])/g,
      (t,antes,letra)=>antes+letra.toUpperCase());

    campo.value=corrigido;
    status.textContent=erros.length
      ? erros.length+' correção(ões) feita(s). Confira o texto.'
      : 'Nenhum erro encontrado.';
  }catch(e){
    status.textContent='Sem internet pra corrigir agora.';
  }
}
