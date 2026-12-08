/* O quadro de contato do site: nome, WhatsApp e o que a pessoa procura.
   Com <meta name="cm-lead" content="endereço do api/lead.php"> o contato vira lead no C2S, para um corretor chamar.
   Sem a meta, o quadro abre o WhatsApp da recepção com tudo já escrito.
   Quem chama o quadro: o ajudante (lx-media/ajuda.js) e, quando a meta existe, todo botão que abriria o
   WhatsApp da recepção. Links para o WhatsApp de um corretor nunca passam por aqui.
   Para ver o quadro sem enviar nada: ?lead=teste no endereço. */
(function(){
  var RECEPCAO='5519992754241';
  var m=document.querySelector('meta[name="cm-lead"]'), API=m?(m.getAttribute('content')||'').trim():'';
  if(/[?&]lead=teste/.test(location.search)) API='teste';
  var OPCOES=['Casa','Apartamento','Terreno','Lançamento','Imóvel para investir','Comercial','Para alugar','Outro'];
  var COMERCIAL=['Galpão','Loja','Sala comercial'];
  var css='.cl-fundo{position:fixed;inset:0;z-index:9000;background:rgba(71,67,66,.42);display:flex;align-items:center;justify-content:center;padding:16px;opacity:0;transition:opacity .25s}'
   +'.cl-fundo.on{opacity:1}.cl-caixa{background:#FBF9F5;color:#474342;width:100%;max-width:460px;max-height:calc(100vh - 32px);max-height:calc(100dvh - 32px);overflow:auto;padding:32px 28px 26px;box-shadow:0 30px 80px rgba(0,0,0,.22);position:relative;font-family:Montserrat,system-ui,sans-serif;box-sizing:border-box}'
   +'.cl-caixa h2{font-family:"Playfair Display",Georgia,serif;font-weight:500;font-size:1.6rem;line-height:1.2;margin:0 32px 10px 0;color:#474342}.cl-caixa p{font-family:Lora,Georgia,serif;font-size:1rem;line-height:1.55;margin:0 0 18px;color:rgba(71,67,66,.87)}'
   +'.cl-caixa label,.cl-rot{display:block;font-size:.75rem;letter-spacing:.1em;text-transform:uppercase;margin:0 0 14px;color:rgba(71,67,66,.82)}.cl-caixa input[type=text],.cl-caixa input[type=tel]{display:block;width:100%;box-sizing:border-box;margin-top:6px;padding:13px 14px;border:1px solid #D9D3C8;background:#fff;font:400 1rem Montserrat,system-ui,sans-serif;color:#474342;border-radius:0}'
   +'.cl-caixa input:focus-visible,.cl-chip:focus-visible,.cl-env:focus-visible,.cl-x:focus-visible{outline:2px solid #C89737;outline-offset:2px}.cl-caixa input.erro{border-color:#A8442A}'
   +'.cl-rot{margin-bottom:8px}.cl-chips{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 14px}.cl-chip{border:1px solid #D9D3C8;background:#fff;color:#474342;font:500 .8125rem Montserrat,system-ui,sans-serif;padding:10px 14px;min-height:40px;cursor:pointer;border-radius:999px;transition:background .2s,border-color .2s}'
   +'.cl-chip[aria-pressed=true]{background:#474342;border-color:#474342;color:#FBF9F5}.cl-sub{margin:-4px 0 14px;padding-left:12px;border-left:2px solid #C89737}.cl-sub .cl-chips{margin-bottom:0}'
   +'.cl-msg{font-family:Montserrat,system-ui,sans-serif!important;font-size:.8125rem!important;color:#A8442A!important;margin:-4px 0 12px!important;min-height:1.2em}'
   +'.cl-nota{font-family:Montserrat,system-ui,sans-serif!important;font-size:.75rem!important;line-height:1.5!important;margin:14px 0 0!important;color:rgba(71,67,66,.82)!important}'
   +'.cl-env{width:100%;padding:16px;border:0;background:#C89737;color:#2B2826;font:600 .8rem Montserrat,system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;cursor:pointer}.cl-env[disabled]{opacity:.6;cursor:wait}'
   +'.cl-wa{display:block;text-align:center;margin-top:16px;font-size:.8125rem;color:#8A6316;text-underline-offset:4px}.cl-x{position:absolute;top:8px;right:8px;width:44px;height:44px;border:0;background:none;font-size:1.5rem;line-height:1;color:#474342;cursor:pointer}'
   +'.cl-hp{position:absolute;left:-9999px;width:1px;height:1px;opacity:0}@media (max-width:520px){.cl-fundo{align-items:flex-end;padding:0}.cl-caixa{max-width:none;max-height:92vh;max-height:92dvh;padding:26px 20px calc(22px + env(safe-area-inset-bottom))}}@media (prefers-reduced-motion:reduce){.cl-fundo{transition:none}}';
  var st=document.createElement('style'); st.textContent=css; document.head.appendChild(st);
  function esc(t){ return String(t==null?'':t).replace(/[&<>"]/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
  function mascara(v){ v=v.replace(/\D/g,'').slice(0,11); if(v.length>10) return '('+v.slice(0,2)+') '+v.slice(2,7)+'-'+v.slice(7); if(v.length>6) return '('+v.slice(0,2)+') '+v.slice(2,6)+'-'+v.slice(6); if(v.length>2) return '('+v.slice(0,2)+') '+v.slice(2); return v; }
  function telOk(v){ v=v.replace(/\D/g,''); var d=+v.slice(0,2); return (v.length===10||v.length===11)&&d>=11&&!(v.length===11&&v.charAt(2)!=='9')&&!/^(\d)\1+$/.test(v); }
  var aberto=null, antes=null;
  function fecha(){ if(!aberto) return; var f=aberto; aberto=null; f.classList.remove('on'); setTimeout(function(){ f.remove(); },260); document.removeEventListener('keydown',tecla); if(antes&&antes.focus) try{ antes.focus(); }catch(e){} }
  function tecla(e){ if(e.key==='Escape') fecha(); }

  /* o = {assunto, busca:[opções já marcadas], resumo (o que a pessoa olhou no site), codigo, lancamento, bloco, wa (link pronto), titulo, texto} */
  function abre(o){
    o=o||{}; if(aberto) fecha();
    antes=document.activeElement;
    var marcadas={}; (o.busca||[]).forEach(function(b){ marcadas[b]=1; });
    var f=document.createElement('div'); f.className='cl-fundo'; f.setAttribute('role','dialog'); f.setAttribute('aria-modal','true'); f.setAttribute('aria-labelledby','cl-tit');
    f.innerHTML='<form class="cl-caixa" novalidate><button type="button" class="cl-x" aria-label="Fechar">×</button>'
      +'<h2 id="cl-tit">'+esc(o.titulo||'Um corretor chama você.')+'</h2><p>'+esc(o.texto||'Deixe o seu nome e o seu WhatsApp e conte o que você procura. Quem cuida desse assunto entra em contato com você.')+'</p>'
      +'<label>Seu nome<input type="text" name="nome" autocomplete="name" required></label>'
      +'<label>Seu WhatsApp<input name="telefone" type="tel" inputmode="numeric" autocomplete="tel" placeholder="(19) 90000-0000" required></label>'
      +'<span class="cl-rot" id="cl-rot-b">O que você procura</span><div class="cl-chips" role="group" aria-labelledby="cl-rot-b">'
      +OPCOES.map(function(n){ return '<button type="button" class="cl-chip" data-b="'+n+'" aria-pressed="'+(marcadas[n]?'true':'false')+'">'+n+'</button>'; }).join('')+'</div>'
      +'<div class="cl-sub" data-sub="Comercial" hidden><div class="cl-chips" role="group" aria-label="Que tipo de imóvel comercial">'+COMERCIAL.map(function(n){ return '<button type="button" class="cl-chip" data-c="'+n+'" aria-pressed="'+(marcadas[n]?'true':'false')+'">'+n+'</button>'; }).join('')+'</div></div>'
      +'<div class="cl-sub" data-sub="Outro" hidden><label style="margin:0">Conte em poucas palavras<input type="text" name="detalhe" maxlength="160" autocomplete="off"></label></div>'
      +'<input class="cl-hp" name="empresa" tabindex="-1" autocomplete="off" aria-hidden="true">'
      +'<p class="cl-msg" role="alert"></p><button class="cl-env" type="submit">Pedir o contato</button>'
      +(API?'<a class="cl-wa" target="_blank" rel="noopener" data-direto>Prefiro escrever agora pelo WhatsApp</a>':'')
      +(o.resumo?'<p class="cl-nota">Junto vai um resumo do que você olhou no site, para o corretor já chegar sabendo: '+esc(o.resumo)+'.</p>':'')+'</form>';
    document.body.appendChild(f); aberto=f;
    var q=function(s){ return f.querySelector(s); }, nome=q('[name=nome]'), tel=q('[name=telefone]'), msg=q('.cl-msg'), bt=q('.cl-env'), det=q('[name=detalhe]');
    function subs(){ ['Comercial','Outro'].forEach(function(n){ var on=q('[data-b="'+n+'"]').getAttribute('aria-pressed')==='true'; q('[data-sub="'+n+'"]').hidden=!on; }); }
    function escolhidas(){ var l=[]; f.querySelectorAll('[data-b][aria-pressed=true]').forEach(function(b){ var n=b.getAttribute('data-b'); if(n==='Comercial'){ var c=[]; f.querySelectorAll('[data-c][aria-pressed=true]').forEach(function(x){ c.push(x.getAttribute('data-c')); }); l.push(c.length?'Comercial ('+c.join(', ')+')':'Comercial'); } else if(n==='Outro'){ l.push(det.value.trim()?'Outro: '+det.value.trim():'Outro'); } else l.push(n); }); return l; }
    function textoWa(n){ var b=escolhidas(); return 'Olá! Vim pelo site da Cris Maciel.'+(n?' Meu nome é '+n+'.':'')+(b.length?' Procuro: '+b.join(', ')+'.':'')+(o.assunto?' '+o.assunto:'')+(o.resumo?' No site eu olhei: '+o.resumo+'.':''); }
    function linkWa(n){ return 'https://wa.me/'+RECEPCAO+'?text='+encodeURIComponent(textoWa(n)); }
    f.addEventListener('click',function(e){ var c=e.target.closest('.cl-chip'); if(c){ c.setAttribute('aria-pressed',c.getAttribute('aria-pressed')==='true'?'false':'true'); subs(); if(c.getAttribute('data-b')==='Outro'&&c.getAttribute('aria-pressed')==='true') det.focus(); } });
    subs();
    requestAnimationFrame(function(){ f.classList.add('on'); nome.focus(); });
    document.addEventListener('keydown',tecla);
    f.addEventListener('mousedown',function(e){ if(e.target===f) fecha(); });
    q('.cl-x').addEventListener('click',fecha);
    var wa=q('.cl-wa'); if(wa){ wa.href=o.wa||linkWa(''); wa.addEventListener('click',function(){ wa.href=o.wa||linkWa(nome.value.trim()); setTimeout(fecha,50); }); }
    tel.addEventListener('input',function(){ tel.value=mascara(tel.value); });
    function pronto(titulo,texto){
      q('form').innerHTML='<button type="button" class="cl-x" aria-label="Fechar">×</button><h2 id="cl-tit" tabindex="-1">'+titulo+'</h2><p>'+texto+'</p><button type="button" class="cl-env">Fechar</button>';
      q('.cl-x').addEventListener('click',fecha); q('.cl-env').addEventListener('click',fecha); q('h2').focus();
      try{ document.dispatchEvent(new CustomEvent('cm-contato')); }catch(x){}
    }
    q('form').addEventListener('submit',function(e){
      e.preventDefault(); nome.classList.remove('erro'); tel.classList.remove('erro'); msg.textContent='';
      if(nome.value.trim().length<2){ nome.classList.add('erro'); msg.textContent='Escreva o seu nome, por favor.'; nome.focus(); return; }
      if(!telOk(tel.value)){ tel.classList.add('erro'); msg.textContent='Confira o número, com o DDD.'; tel.focus(); return; }
      var busca=escolhidas();
      try{ if(window.gtag) gtag('event','gerar_lead',{formulario:'conversar',bloco:o.bloco||''}); }catch(x){}
      if(!API){ /* sem servidor de leads: a conversa abre no WhatsApp da recepção, já com tudo escrito */
        window.open(linkWa(nome.value.trim()),'_blank','noopener');
        pronto('A conversa abriu no WhatsApp.','É só enviar a mensagem que já está escrita. Se ela não abriu, toque em Fechar e use o botão Conversar, no alto da página.'); return;
      }
      bt.disabled=true; bt.textContent='Enviando';
      var corpo={nome:nome.value.trim(),telefone:tel.value,empresa:q('[name=empresa]').value,assunto:o.assunto||'',busca:busca,resumo:o.resumo||'',codigo:o.codigo||'',lancamento:o.lancamento||'',
        aluguel:busca.indexOf('Para alugar')>=0||/alugar|loca[cç][aã]o/i.test(o.assunto||''),bloco:o.bloco||'',pagina:location.href};
      var envio=API==='teste'?new Promise(function(r){ setTimeout(function(){ console.log('lead de teste, não enviado',corpo); r({ok:true}); },500); })
        :fetch(API,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(corpo)}).then(function(r){ return r.json(); });
      envio.then(function(j){
        if(!j||!j.ok) throw new Error((j&&j.erro)||'erro');
        pronto('Recebemos o seu pedido.','Um corretor da nossa equipe vai chamar você no WhatsApp que você deixou.');
      }).catch(function(){
        bt.disabled=false; bt.textContent='Pedir o contato';
        msg.textContent='Não conseguimos enviar agora. Você pode escrever pelo WhatsApp, logo abaixo.';
      });
    });
  }
  window.CMLead={abre:abre,ligado:function(){ return !!API; }};

  /* com servidor de leads, todo botão da recepção passa pelo quadro */
  document.addEventListener('click',function(e){
    if(!API) return;
    var a=e.target.closest&&e.target.closest('a[href]'); if(!a||a.hasAttribute('data-direto')) return;
    if(a.href.indexOf('wa.me/'+RECEPCAO)<0 && a.href.indexOf('phone='+RECEPCAO)<0) return;
    if(e.metaKey||e.ctrlKey||e.shiftKey||e.button) return;
    var u; try{ u=new URL(a.href); }catch(x){ return; }
    var assunto=(u.searchParams.get('text')||'').replace(/^Olá!?\s*/,'').replace(/Vim pelo site da Cris Maciel( e)?\s*/,'').trim();
    e.preventDefault();
    abre({assunto:assunto,codigo:(assunto.match(/\b([A-Z]{2}\d{3,5})\b/)||[])[1]||'',lancamento:(new URLSearchParams(location.search)).get('emp')||'',
      bloco:a.getAttribute('data-bloco')||(a.textContent||'').trim().slice(0,40),wa:a.href});
  },true);
})();
