/* O ajudante: um bonequinho discreto que aparece no canto quando a pessoa já olhou bastante coisa
   em Imóveis ou em Lançamentos e ainda não falou com ninguém.
   Ao tocar: primeiro o convite para conversar (quadro de contato, lx-media/lead.js, que vira lead no C2S).
   Quem prefere não conversar vê cinco sugestões montadas com o que olhou nesta visita.
   O que ele observa fica só nesta aba (sessionStorage 'cm-ajuda') e some quando a aba fecha.
   Para ver sem esperar: ?ajuda=ja no endereço. Para ajustar quando aparece: QUANDO, logo abaixo. */
(function(){
  var QUANDO={vistos:3, segundos:75, segundosSozinho:150, bolha:14};
  var K='cm-ajuda', eu=document.currentScript, BASE=eu?eu.src.replace(/lx-media\/ajuda\.js.*$/,''):'';
  var JA=/[?&]ajuda=ja/.test(location.search);
  function ler(){ try{ var p=JSON.parse(sessionStorage.getItem(K)||'null'); if(p&&p.v===1) return p; }catch(e){} return {v:1,im:{vistos:[],filtros:0,f:null,seg:0},lc:{vistos:[],tipos:[],seg:0},fechado:false,contato:false}; }
  function grava(){ try{ sessionStorage.setItem(K,JSON.stringify(S)); }catch(e){} }
  var S=ler();
  function esc(t){ return String(t==null?'':t).replace(/[&<>"]/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
  function brl(n){ if(n>=1e6){ var m=Math.round(n/1e5)/10; return 'R$ '+m.toLocaleString('pt-BR')+(m<2?' milhão':' milhões'); } if(n>=1e5&&n%1000===0) return 'R$ '+(n/1000)+' mil'; return 'R$ '+Math.round(n).toLocaleString('pt-BR'); }
  function redondo(n){ var p=n>=2e6?5e5:n>=1e6?1e5:n>=2e5?5e4:n>=2e4?1e3:500; return Math.ceil(n/p)*p; }
  function mediana(l){ l=l.filter(Boolean).sort(function(a,b){ return a-b; }); return l.length?l[l.length>>1]:0; }
  function maisVisto(l){ var m={},t=''; l.forEach(function(x){ if(!x) return; m[x]=(m[x]||0)+1; if(!t||m[x]>m[t]) t=x; }); return t&&m[t]>=Math.max(1,l.filter(Boolean).length/2)?t:''; }

  /* ---------- onde a pessoa está ---------- */
  function pagina(){ var h=(location.hash||'').replace(/^#\/?/,'').split(/[?&]/)[0]; if(!h){ var p=new URLSearchParams(location.search); h=p.get('p')||(p.get('imovel')?'imovel':p.get('emp')?'lancamento-ficha':''); } return h; }
  function area(){ if(document.getElementById('cm-imovel')) return 'im'; var p=pagina(); return p==='imoveis'||p==='imovel'||p==='busca'?'im':p==='lancamentos'||p==='lancamento-ficha'?'lc':''; }

  /* ---------- os imóveis e os lançamentos ---------- */
  var IMOVEIS=null, pedindo=false;
  function imoveis(feito){
    if(window.CM_CATALOGO&&CM_CATALOGO.todos){ feito(CM_CATALOGO.todos()); return; }
    if(IMOVEIS){ feito(IMOVEIS); return; }
    if(pedindo) return; pedindo=true;
    fetch(BASE+'imoveis.json').then(function(r){ return r.json(); }).then(function(j){ IMOVEIS=j.imoveis||[]; feito(IMOVEIS); }).catch(function(){ feito([]); });
  }
  function linkImovel(i){ return window.CM_CATALOGO&&CM_CATALOGO.link?CM_CATALOGO.link(i):BASE+'imovel/'+String(i.cod).replace(/[^A-Za-z0-9_-]/g,'_')+'/'; }
  function lancamentos(){ return window.CM_LANC?CM_LANC.todos():[]; }
  function valorLanc(e){ var m=String(e.apartir||'').replace(/\./g,'').match(/([\d,]+)\s*(mil|milh)/i); return m?parseFloat(m[1].replace(',','.'))*(/milh/i.test(m[2])?1e6:1e3):0; }

  /* ---------- o que ele observa ---------- */
  function viuImovel(i){ if(!i||!i.cod) return; var l=S.im.vistos; if(l.some(function(x){ return x.cod===String(i.cod); })) return;
    l.push({cod:String(i.cod),fin:i.fin==='locacao'?'locacao':'venda',tipo:i.tipo||'',preco:+i.preco||0,lugar:i.condominio||i.bairro||'',dorm:+i.dorm||0}); if(l.length>30) l.shift(); grava(); }
  function viuLanc(id){ if(!id||S.lc.vistos.indexOf(id)>=0) return; S.lc.vistos.push(id); if(S.lc.vistos.length>30) S.lc.vistos.shift(); grava(); }
  var ultimaUrl='', ultimoF='';
  function observa(){
    if(location.href!==ultimaUrl){ ultimaUrl=location.href;
      var p=new URLSearchParams(location.search), cod=p.get('imovel'), emp=p.get('emp');
      if(cod&&pagina()==='imovel') imoveis(function(l){ var i=l.filter(function(x){ return x.cod===cod; })[0]; if(i) viuImovel(i); });
      if(emp&&pagina()==='lancamento-ficha') viuLanc(emp);
    }
    if(window.CM_CATALOGO&&CM_CATALOGO.filtro&&pagina()==='imoveis'){ var f=CM_CATALOGO.filtro(), t=JSON.stringify(f); if(t!==ultimoF){ if(ultimoF&&(f.tipo||f.max||f.cond||f.bairro||f.dorm)){ S.im.filtros++; S.im.f=f; grava(); } ultimoF=t; } }
  }
  var noImovel=document.getElementById('cm-imovel');
  if(noImovel){ try{ viuImovel(JSON.parse(noImovel.textContent)); }catch(e){} }
  document.addEventListener('change',function(e){ var s=e.target; if(s&&s.tagName==='SELECT'&&s.closest&&s.closest('#lx-filtros')){ var v=s.options[s.selectedIndex]?s.options[s.selectedIndex].text:''; if(lancamentos().some(function(x){ return x.tipo===v; })){ S.lc.tipos.push(v); grava(); } } });
  /* quem já pediu contato ou abriu o WhatsApp não precisa de convite */
  document.addEventListener('cm-contato',function(){ S.contato=true; grava(); some(); });
  document.addEventListener('click',function(e){ var a=e.target.closest&&e.target.closest('a[href*="wa.me/"],a[href*="whatsapp.com/send"]'); if(a&&!a.closest('.aj')){ S.contato=true; grava(); some(); } },true);

  /* ---------- a leitura do que a pessoa procura ---------- */
  var PLURAL={'Casa':'casa de rua','Casa em condomínio':'casa em condomínio','Apartamento':'apartamento','Terreno':'terreno','Terreno em condomínio':'terreno em condomínio','Chácara':'chácara','Galpão':'galpão','Sala comercial':'sala comercial','Sobrado':'sobrado'};
  function retratoIm(){
    var v=S.im.vistos, f=S.im.f||{};
    var fin=f.fin||maisVisto(v.map(function(x){ return x.fin; }))||'venda';
    var doFin=v.filter(function(x){ return x.fin===fin; });
    var tipo=f.tipo||maisVisto(doFin.map(function(x){ return x.tipo; }));
    var teto=+f.max||0, meio=mediana(doFin.map(function(x){ return x.preco; }));
    var lugar=f.cond||f.bairro||maisVisto(doFin.map(function(x){ return x.lugar; }));
    var tem=!!(tipo||teto||meio||lugar);
    var frase='';
    if(tem){ frase=(tipo?(PLURAL[tipo]||tipo.toLowerCase()):'imóvel')+(fin==='locacao'?' para alugar':'')+(lugar?' no '+lugar:'')+(teto?' até '+brl(teto)+(fin==='locacao'?' por mês':''):meio?' na faixa de '+brl(redondo(meio))+(fin==='locacao'?' por mês':''):''); }
    return {tem:tem,fin:fin,tipo:tipo,teto:teto,meio:meio,lugar:lugar,frase:frase};
  }
  function sugereIm(l,r){
    var vistos={}; S.im.vistos.forEach(function(x){ vistos[x.cod]=1; });
    var alvo=r.teto||r.meio;
    var cand=l.filter(function(i){ return i.fin===r.fin && !vistos[i.cod] && i.preco>0; });
    if(r.teto){ var dentro=cand.filter(function(i){ return i.preco<=r.teto*1.03; }); if(dentro.length>=5) cand=dentro; }
    else if(alvo){ var perto=cand.filter(function(i){ return i.preco<=alvo*1.6 && i.preco>=alvo*0.55; }); if(perto.length>=5) cand=perto; }
    if(r.tipo){ var doTipo=cand.filter(function(i){ return i.tipo===r.tipo; }); if(doTipo.length>=3) cand=doTipo; }
    function nota(i){ var n=0; if(r.tipo&&i.tipo===r.tipo) n+=.35; if(alvo){ var d=Math.abs(Math.log(i.preco/(r.teto?r.teto*0.85:alvo))); n+=.4*Math.max(0,1-d/0.7); } if(r.lugar&&(i.condominio===r.lugar||i.bairroNome===r.lugar||i.bairro===r.lugar)) n+=.25; if(i.nfotos>8||(i.fotos&&i.fotos.length>1)) n+=.02; return n; }
    return cand.map(function(i){ return [nota(i),i]; }).sort(function(a,b){ return b[0]-a[0]; }).slice(0,5).map(function(x){ return x[1]; });
  }
  function retratoLc(){
    var L=lancamentos(), vistos=L.filter(function(e){ return S.lc.vistos.indexOf(e.id)>=0; });
    var tipo=S.lc.tipos[S.lc.tipos.length-1]||maisVisto(vistos.map(function(e){ return e.tipo; }));
    var meio=mediana(vistos.map(valorLanc)), regiao=maisVisto(vistos.map(function(e){ return e.regiao; }));
    var nome={'Loteamento':'terreno em loteamento','Apartamento':'apartamento na planta','Casa em condomínio':'casa em condomínio','Uso misto':'empreendimento de uso misto'}[tipo]||'';
    var frase=(nome||(meio?'lançamento':''))+(meio?' a partir de cerca de '+brl(redondo(meio)):'');
    return {tem:!!(tipo||meio),tipo:tipo,meio:meio,regiao:regiao,frase:frase};
  }
  function sugereLc(r){
    var L=lancamentos().filter(function(e){ return S.lc.vistos.indexOf(e.id)<0; });
    if(r.tipo){ var t=L.filter(function(e){ return e.tipo===r.tipo; }); if(t.length>=3) L=t; }
    function nota(e){ var n=0, v=valorLanc(e); if(r.tipo&&e.tipo===r.tipo) n+=.5; if(r.meio&&v) n+=.3*Math.max(0,1-Math.abs(Math.log(v/r.meio))/0.7); if(r.regiao&&e.regiao===r.regiao) n+=.2; if(v) n+=.03; if(e.video||e.videos||e.capaVideo) n+=.02; if(e.sit==='Em breve') n-=.2; return n; }
    return L.map(function(e,k){ return [nota(e),-k,e]; }).sort(function(a,b){ return b[0]-a[0]||b[1]-a[1]; }).slice(0,5).map(function(x){ return x[2]; });
  }
  function resumo(a){
    if(a==='lc'){ var L=lancamentos(), n=L.filter(function(e){ return S.lc.vistos.indexOf(e.id)>=0; }).map(function(e){ return e.nome; }).slice(-6); var r=retratoLc(); return [n.length?'lançamentos '+n.join(', '):'', r.frase?'parece procurar '+r.frase:''].filter(Boolean).join('; '); }
    var c=S.im.vistos.map(function(x){ return x.cod; }).slice(-8), ri=retratoIm(); return [c.length?'imóveis '+c.join(', '):'', ri.frase?'parece procurar '+ri.frase:''].filter(Boolean).join('; ');
  }
  function marcadas(a){
    if(a==='lc'){ var r=retratoLc(), l=['Lançamento']; if(r.tipo==='Loteamento') l.push('Terreno'); if(r.tipo==='Apartamento') l.push('Apartamento'); return l; }
    var ri=retratoIm(), t=ri.tipo||'', o=[]; if(/^Casa|Sobrado|Chácara/.test(t)) o.push('Casa'); if(/^Apartamento|Cobertura|Duplex/.test(t)) o.push('Apartamento'); if(/^Terreno/.test(t)) o.push('Terreno');
    if(/^(Galpão|Loja|Sala comercial)/.test(t)){ o.push('Comercial'); o.push(t.replace(/^Sala comercial.*/,'Sala comercial')); } if(ri.fin==='locacao') o.push('Para alugar'); return o;
  }

  /* ---------- o bonequinho e o painel ---------- */
  var css='.aj{position:fixed;left:18px;bottom:18px;z-index:44;font-family:Montserrat,system-ui,sans-serif;color:#474342;display:flex;align-items:flex-end;gap:10px;opacity:0;transform:translateY(12px);transition:opacity .5s,transform .5s cubic-bezier(.2,.7,.2,1);pointer-events:none}'
   +'.aj.on{opacity:1;transform:none;pointer-events:auto}body:has(.aviso.visivel) .aj{bottom:104px}body.lx-barra-on .aj{bottom:calc(78px + env(safe-area-inset-bottom))}'
   +'.aj-boneco{width:58px;height:58px;border-radius:50%;border:1px solid #E2DACB;background:#FBF9F5;box-shadow:0 2px 6px rgba(71,67,66,.10),0 14px 34px rgba(71,67,66,.16);cursor:pointer;padding:0;display:grid;place-items:center;flex:none;transition:transform .25s,border-color .25s}'
   +'.aj-boneco:hover{transform:translateY(-2px);border-color:#C89737}.aj-boneco:focus-visible,.aj button:focus-visible,.aj a:focus-visible{outline:2px solid #C89737;outline-offset:3px}'
   +'.aj-boneco svg{width:34px;height:34px;overflow:visible}.aj-braco{transform-origin:22px 22px;animation:aj-aceno 2.6s ease-in-out 3}@keyframes aj-aceno{0%,60%,100%{transform:rotate(0)}70%{transform:rotate(-16deg)}80%{transform:rotate(8deg)}90%{transform:rotate(-10deg)}}'
   +'.aj-bolha{position:relative;background:#FBF9F5;border:1px solid #E2DACB;box-shadow:0 10px 30px rgba(71,67,66,.14);padding:12px 38px 12px 14px;max-width:240px;font-size:.875rem;line-height:1.4;margin-bottom:8px;cursor:pointer;text-align:left;font-family:inherit;color:inherit}'
   +'.aj-bolha b{font-weight:600}.aj-bolha[hidden]{display:none}.aj-x{position:absolute;top:0;right:0;width:36px;height:36px;border:0;background:none;font-size:1.15rem;line-height:1;color:rgba(71,67,66,.82);cursor:pointer}'
   +'.aj-painel{position:fixed;left:18px;bottom:88px;z-index:47;width:min(380px,calc(100vw - 36px));max-height:min(620px,calc(100vh - 120px));max-height:min(620px,calc(100dvh - 120px));overflow:auto;background:#FBF9F5;border:1px solid #E2DACB;box-shadow:0 24px 70px rgba(71,67,66,.24);padding:24px 22px 20px;box-sizing:border-box;font-family:Montserrat,system-ui,sans-serif;color:#474342}'
   +'body:has(.aviso.visivel) .aj-painel{bottom:174px}body.lx-barra-on .aj-painel{bottom:calc(148px + env(safe-area-inset-bottom))}'
   +'.aj-painel[hidden]{display:none}.aj-painel h2{font-family:"Playfair Display",Georgia,serif;font-weight:500;font-size:1.4rem;line-height:1.22;margin:0 30px 10px 0;color:#474342}.aj-painel p{font-family:Lora,Georgia,serif;font-size:.9375rem;line-height:1.55;margin:0 0 16px;color:rgba(71,67,66,.87)}'
   +'.aj-painel p b{font-weight:600;color:#474342}.aj-ir{display:block;width:100%;box-sizing:border-box;padding:15px;border:0;background:#C89737;color:#2B2826;font:600 .78rem Montserrat,system-ui,sans-serif;letter-spacing:.13em;text-transform:uppercase;cursor:pointer;text-align:center;text-decoration:none}'
   +'.aj-outro{display:block;width:100%;margin-top:12px;padding:8px;border:0;background:none;font:500 .8125rem Montserrat,system-ui,sans-serif;color:#8A6316;text-decoration:underline;text-underline-offset:4px;cursor:pointer;text-align:center}'
   +'.aj-lista{list-style:none;margin:0 0 16px;padding:0;border-top:1px solid #E7E1D6}.aj-lista a{display:grid;grid-template-columns:76px 1fr;gap:12px;align-items:center;padding:10px 0;border-bottom:1px solid #E7E1D6;text-decoration:none;color:inherit}'
   +'.aj-lista i{display:block;width:76px;height:58px;background:#E6E2DB center/cover no-repeat}.aj-lista b{display:block;font-family:"Playfair Display",Georgia,serif;font-weight:500;font-size:1rem;line-height:1.25}.aj-lista small{display:block;font-size:.75rem;line-height:1.4;color:rgba(71,67,66,.82);margin-top:2px}.aj-lista em{display:block;font-style:normal;font-size:.8125rem;font-weight:600;margin-top:3px;font-variant-numeric:tabular-nums}'
   +'.aj-lista a:hover b{color:#8A6316}'
   +'@media (max-width:760px){.aj{left:14px;bottom:14px}.aj-boneco{width:52px;height:52px}.aj-bolha{max-width:200px}.aj-painel{left:10px;width:calc(100vw - 20px);bottom:78px;max-height:calc(100dvh - 150px)}}'
   +'@media (max-width:980px){body:has(.zap) .aj{bottom:78px}body:has(.zap) .aj-painel{bottom:148px}}'
   +'@media (prefers-reduced-motion:reduce){.aj{transition:none;transform:none}.aj-braco{animation:none}.aj-boneco{transition:none}}';
  var BONECO='<svg viewBox="0 0 34 34" fill="none" stroke="#A87B22" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="15" cy="10" r="5"/><path d="M6 30v-3.5c0-4.4 4-7.5 9-7.5 2.2 0 4.2.6 5.8 1.7"/><path class="aj-braco" d="M22 22l5.5-8.5"/><path d="M12.6 10.6c.7 1 1.5 1.4 2.4 1.4s1.7-.4 2.4-1.4" stroke-width="1.2"/></svg>';
  var raiz=null, painel=null, bolha=null, mostrado=false;
  function some(){ if(raiz){ raiz.classList.remove('on'); } if(painel) painel.hidden=true; }
  function monta(){
    if(raiz) return;
    var st=document.createElement('style'); st.textContent=css; document.head.appendChild(st);
    raiz=document.createElement('div'); raiz.className='aj';
    raiz.innerHTML='<button type="button" class="aj-boneco" aria-label="Abrir a ajuda para encontrar o que você procura" aria-expanded="false">'+BONECO+'</button><div class="aj-bolha" role="button" tabindex="0"><span></span><button type="button" class="aj-x" aria-label="Dispensar a ajuda">×</button></div>';
    painel=document.createElement('div'); painel.className='aj-painel aj'; painel.className='aj-painel'; painel.hidden=true; painel.setAttribute('role','dialog'); painel.setAttribute('aria-label','Ajuda para encontrar o que você procura');
    document.body.appendChild(raiz); document.body.appendChild(painel);
    bolha=raiz.querySelector('.aj-bolha');
    raiz.querySelector('.aj-boneco').addEventListener('click',function(){ painel.hidden?abre():fechaPainel(); });
    bolha.addEventListener('click',function(e){ if(e.target.closest('.aj-x')){ S.fechado=true; grava(); some(); return; } abre(); });
    bolha.addEventListener('keydown',function(e){ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); abre(); } });
    document.addEventListener('keydown',function(e){ if(e.key==='Escape'&&painel&&!painel.hidden) fechaPainel(); });
  }
  function fechaPainel(){ painel.hidden=true; raiz.querySelector('.aj-boneco').setAttribute('aria-expanded','false'); }
  function mostra(a){
    monta(); mostrado=true;
    bolha.querySelector('span').innerHTML='Quer ajuda para encontrar o seu <b>'+(a==='lc'?'lançamento':'imóvel')+'</b>?';
    bolha.hidden=false; raiz.setAttribute('data-area',a);
    requestAnimationFrame(function(){ raiz.classList.add('on'); });
    setTimeout(function(){ if(painel.hidden) bolha.hidden=true; },QUANDO.bolha*1000);
    try{ if(window.gtag) gtag('event','ajuda_apareceu',{area:a}); }catch(e){}
  }
  function cabeca(t){ return '<button type="button" class="aj-x" data-fechar aria-label="Fechar">×</button><h2>'+t+'</h2>'; }
  function abre(){
    var a=area()||raiz.getAttribute('data-area')||'im', lc=a==='lc', r=lc?retratoLc():retratoIm();
    bolha.hidden=true; painel.hidden=false; raiz.querySelector('.aj-boneco').setAttribute('aria-expanded','true');
    painel.innerHTML=cabeca('Quer ajuda para encontrar o seu '+(lc?'lançamento':'imóvel')+'?')
      +'<p>'+(r.tem&&r.frase?'Pelo que você olhou, parece que você procura <b>'+esc(r.frase)+'</b>. ':'')+'Conte o que você procura e um corretor da nossa equipe chama você no WhatsApp, sem pressa.</p>'
      +'<button type="button" class="aj-ir" data-conversar>Conversar pelo WhatsApp</button><button type="button" class="aj-outro" data-sugestoes>Agora não. Prefiro ver sugestões aqui no site</button>';
    painel.querySelector('h2').setAttribute('tabindex','-1'); painel.querySelector('[data-conversar]').focus();
    try{ if(window.gtag) gtag('event','ajuda_aberta',{area:a}); }catch(e){}
  }
  function conversa(cods){
    var a=area()||raiz.getAttribute('data-area')||'im';
    fechaPainel();
    if(!window.CMLead){ window.open('https://wa.me/5519992754241?text='+encodeURIComponent('Olá! Vim pelo site da Cris Maciel e quero ajuda para encontrar '+(a==='lc'?'um lançamento':'um imóvel')+'.'),'_blank','noopener'); return; }
    CMLead.abre({titulo:'Conte o que você procura.',texto:'Deixe o seu nome e o seu WhatsApp. Um corretor da nossa equipe chama você e continua a busca com você.',
      busca:marcadas(a),resumo:resumo(a)+(cods&&cods.length?'; sugestões do site: '+cods.join(', '):''),bloco:'ajudante-'+(a==='lc'?'lancamentos':'imoveis'),
      assunto:'Quero ajuda para encontrar '+(a==='lc'?'um lançamento.':'um imóvel.')});
  }
  function sugestoes(){
    var a=area()||raiz.getAttribute('data-area')||'im';
    function pinta(itens,frase){
      if(!itens.length){ painel.innerHTML=cabeca('Vamos procurar com você.')+'<p>Ainda não temos no site algo parecido com o que você olhou. Um corretor pode procurar fora do que está publicado.</p><button type="button" class="aj-ir" data-conversar>Conversar pelo WhatsApp</button>'; return; }
      painel.innerHTML=cabeca(frase?'O que a gente separou para você.':'Cinco '+(a==='lc'?'lançamentos':'imóveis')+' para começar.')
        +'<p>'+(frase?'Escolhidos pelo que você olhou até aqui: <b>'+esc(frase)+'</b>.':'Você ainda olhou pouca coisa para a gente entender o que procura. Estes são um bom começo.')+'</p>'
        +'<ul class="aj-lista">'+itens.map(function(x){ return '<li><a href="'+esc(x.link)+'"><i style="background-image:'+esc(x.foto)+'"></i><span><b>'+esc(x.titulo)+'</b><small>'+esc(x.onde)+'</small><em>'+esc(x.valor)+'</em></span></a></li>'; }).join('')+'</ul>'
        +'<button type="button" class="aj-ir" data-conversar data-cods="'+esc(itens.map(function(x){ return x.cod; }).join(','))+'">Quero conversar sobre estes</button>';
      painel.scrollTop=0; painel.querySelector('h2').setAttribute('tabindex','-1'); painel.querySelector('h2').focus();
    }
    try{ if(window.gtag) gtag('event','ajuda_sugestoes',{area:a}); }catch(e){}
    if(a==='lc'){ var r=retratoLc(); pinta(sugereLc(r).map(function(e){ return {cod:e.nome,link:(BASE||'')+'?emp='+encodeURIComponent(e.id)+'#lancamento-ficha',foto:CM_LANC.foto(e),titulo:e.nome,onde:[e.tipo,e.onde||e.regiao].filter(Boolean).join(' · '),valor:e.apartir?'A partir de '+e.apartir:e.sit==='Em breve'?'Em breve':'Valor na visita'}; }),r.frase); return; }
    imoveis(function(l){ var ri=retratoIm(); pinta(sugereIm(l,ri).map(function(i){ return {cod:i.cod,link:linkImovel(i),foto:i.fotos&&i.fotos[0]?"url('"+String(i.fotos[0]).replace(/'/g,'%27')+"')":'',titulo:i.titulo,onde:i.condominio||i.bairro||i.cidade||'',valor:brl(i.preco)+(i.fin==='locacao'?' por mês':'')}; }),ri.frase); });
  }
  document.addEventListener('click',function(e){
    if(!painel||!e.target.closest) return;
    var t=e.target.closest('.aj-painel [data-fechar],.aj-painel [data-conversar],.aj-painel [data-sugestoes]'); if(!t) return;
    if(t.hasAttribute('data-fechar')) fechaPainel();
    else if(t.hasAttribute('data-conversar')) conversa((t.getAttribute('data-cods')||'').split(',').filter(Boolean));
    else sugestoes();
  });

  /* ---------- a hora de aparecer ---------- */
  function hora(a){
    var d=S[a], v=d.vistos.length, mexeu=a==='im'?d.filtros:d.tipos.length;
    return v>=QUANDO.vistos || (d.seg>=QUANDO.segundos && (v>=1||mexeu>=2)) || d.seg>=QUANDO.segundosSozinho;
  }
  setInterval(function(){
    observa();
    var a=area();
    if(!a){ if(raiz&&painel.hidden) raiz.classList.remove('on'); return; }
    if(document.visibilityState==='visible'){ S[a].seg++; if(S[a].seg%5===0) grava(); }
    if(S.fechado||S.contato) return;
    if(mostrado){ if(raiz&&!raiz.classList.contains('on')){ raiz.setAttribute('data-area',a); raiz.classList.add('on'); } return; }
    if(JA||hora(a)) mostra(a);
  },1000);
  observa();
})();
