/* Contato que iria para o WhatsApp da recepção vira lead no C2S, para um corretor chamar a pessoa.
   Só liga quando a página tem <meta name="cm-lead" content="endereço do api/lead.php">.
   Sem a meta (ou vazia), os botões continuam abrindo o WhatsApp da recepção, como sempre.
   Links para o WhatsApp de um corretor nunca passam por aqui. */
(function(){
  var RECEPCAO='5519992754241';
  var m=document.querySelector('meta[name="cm-lead"]'), API=m?(m.getAttribute('content')||'').trim():'';
  if(/[?&]lead=teste/.test(location.search)) API=API||'teste';
  if(!API) return;
  var css='.cl-fundo{position:fixed;inset:0;z-index:9000;background:rgba(71,67,66,.42);display:flex;align-items:center;justify-content:center;padding:16px;opacity:0;transition:opacity .25s}'
   +'.cl-fundo.on{opacity:1}.cl-caixa{background:#FBF9F5;color:#474342;width:100%;max-width:440px;max-height:calc(100vh - 32px);overflow:auto;padding:32px 28px 26px;box-shadow:0 30px 80px rgba(0,0,0,.22);position:relative;font-family:Montserrat,system-ui,sans-serif}'
   +'.cl-caixa h2{font-family:"Playfair Display",Georgia,serif;font-weight:500;font-size:1.6rem;line-height:1.2;margin:0 0 10px;color:#474342}.cl-caixa p{font-family:Lora,Georgia,serif;font-size:1rem;line-height:1.55;margin:0 0 18px;color:rgba(71,67,66,.87)}'
   +'.cl-caixa label{display:block;font-size:.75rem;letter-spacing:.1em;text-transform:uppercase;margin:0 0 14px;color:rgba(71,67,66,.82)}.cl-caixa input{display:block;width:100%;box-sizing:border-box;margin-top:6px;padding:13px 14px;border:1px solid #D9D3C8;background:#fff;font:400 1rem Montserrat,system-ui,sans-serif;color:#474342;border-radius:0}'
   +'.cl-caixa input:focus{outline:2px solid #C89737;outline-offset:1px}.cl-caixa input.erro{border-color:#A8442A}.cl-msg{font-family:Montserrat,system-ui,sans-serif!important;font-size:.82rem!important;color:#A8442A!important;margin:-4px 0 12px!important;min-height:1.2em}'
   +'.cl-env{width:100%;padding:16px;border:0;background:#C89737;color:#2B2826;font:600 .8rem Montserrat,system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;cursor:pointer}.cl-env[disabled]{opacity:.6;cursor:wait}'
   +'.cl-wa{display:block;text-align:center;margin-top:16px;font-size:.82rem;color:#8A6316;text-underline-offset:4px}.cl-x{position:absolute;top:8px;right:8px;width:44px;height:44px;border:0;background:none;font-size:1.5rem;line-height:1;color:#474342;cursor:pointer}'
   +'.cl-hp{position:absolute;left:-9999px;width:1px;height:1px;opacity:0}@media (prefers-reduced-motion:reduce){.cl-fundo{transition:none}}';
  var st=document.createElement('style'); st.textContent=css; document.head.appendChild(st);
  function mascara(v){ v=v.replace(/\D/g,'').slice(0,11); if(v.length>10) return '('+v.slice(0,2)+') '+v.slice(2,7)+'-'+v.slice(7); if(v.length>6) return '('+v.slice(0,2)+') '+v.slice(2,6)+'-'+v.slice(6); if(v.length>2) return '('+v.slice(0,2)+') '+v.slice(2); return v; }
  function telOk(v){ v=v.replace(/\D/g,''); var d=+v.slice(0,2); return (v.length===10||v.length===11)&&d>=11&&!(v.length===11&&v.charAt(2)!=='9')&&!/^(\d)\1+$/.test(v); }
  var aberto=null, antes=null;
  function fecha(){ if(!aberto) return; var f=aberto; aberto=null; f.classList.remove('on'); setTimeout(function(){ f.remove(); },260); document.removeEventListener('keydown',tecla); if(antes&&antes.focus) antes.focus(); }
  function tecla(e){ if(e.key==='Escape') fecha(); }
  function abre(a){
    var u; try{ u=new URL(a.href); }catch(e){ return false; }
    var assunto=(u.searchParams.get('text')||'').replace(/^Olá!?\s*/,'').replace(/Vim pelo site da Cris Maciel( e)?\s*/,'').trim();
    var cod=(assunto.match(/\b([A-Z]{2}\d{3,5})\b/)||[])[1]||'';
    var emp=(new URLSearchParams(location.search)).get('emp')||'';
    antes=a;
    var f=document.createElement('div'); f.className='cl-fundo'; f.setAttribute('role','dialog'); f.setAttribute('aria-modal','true'); f.setAttribute('aria-labelledby','cl-tit');
    f.innerHTML='<form class="cl-caixa" novalidate><button type="button" class="cl-x" aria-label="Fechar">×</button>'
      +'<h2 id="cl-tit">Um corretor chama você.</h2><p>Deixe o seu nome e o seu WhatsApp. Quem cuida desse assunto entra em contato com você, sem pressa e sem insistência.</p>'
      +'<label>Seu nome<input name="nome" autocomplete="name" required></label>'
      +'<label>Seu WhatsApp<input name="telefone" type="tel" inputmode="numeric" autocomplete="tel" placeholder="(19) 90000-0000" required></label>'
      +'<input class="cl-hp" name="empresa" tabindex="-1" autocomplete="off" aria-hidden="true">'
      +'<p class="cl-msg" role="alert"></p><button class="cl-env" type="submit">Pedir o contato</button>'
      +'<a class="cl-wa" target="_blank" rel="noopener">Prefiro escrever agora pelo WhatsApp</a></form>';
    f.querySelector('.cl-wa').href=a.href;
    document.body.appendChild(f); aberto=f; requestAnimationFrame(function(){ f.classList.add('on'); f.querySelector('[name=nome]').focus(); });
    document.addEventListener('keydown',tecla);
    f.addEventListener('mousedown',function(e){ if(e.target===f) fecha(); });
    f.querySelector('.cl-x').addEventListener('click',fecha);
    f.querySelector('.cl-wa').addEventListener('click',function(){ setTimeout(fecha,50); });
    var tel=f.querySelector('[name=telefone]'), nome=f.querySelector('[name=nome]'), msg=f.querySelector('.cl-msg'), bt=f.querySelector('.cl-env');
    tel.addEventListener('input',function(){ tel.value=mascara(tel.value); });
    f.querySelector('form').addEventListener('submit',function(e){
      e.preventDefault(); nome.classList.remove('erro'); tel.classList.remove('erro'); msg.textContent='';
      if(nome.value.trim().length<2){ nome.classList.add('erro'); msg.textContent='Escreva o seu nome, por favor.'; nome.focus(); return; }
      if(!telOk(tel.value)){ tel.classList.add('erro'); msg.textContent='Confira o número, com o DDD.'; tel.focus(); return; }
      bt.disabled=true; bt.textContent='Enviando';
      var corpo={nome:nome.value.trim(),telefone:tel.value,empresa:f.querySelector('[name=empresa]').value,assunto:assunto,codigo:cod,lancamento:emp,aluguel:/alugar|loca[cç][aã]o/i.test(assunto),bloco:a.getAttribute('data-bloco')||(a.textContent||'').trim().slice(0,40),pagina:location.href};
      var envio=API==='teste'?new Promise(function(r){ setTimeout(function(){ console.log('lead de teste, não enviado',corpo); r({ok:true}); },500); })
        :fetch(API,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(corpo)}).then(function(r){ return r.json(); });
      envio.then(function(j){
        if(!j||!j.ok) throw new Error((j&&j.erro)||'erro');
        try{ if(window.gtag) gtag('event','gerar_lead',{formulario:'conversar',bloco:corpo.bloco}); }catch(x){}
        f.querySelector('form').innerHTML='<button type="button" class="cl-x" aria-label="Fechar">×</button><h2 id="cl-tit" tabindex="-1">Recebemos o seu pedido.</h2><p>Um corretor da nossa equipe vai chamar você no WhatsApp que você deixou.</p><button type="button" class="cl-env">Fechar</button>';
        f.querySelector('.cl-x').addEventListener('click',fecha); f.querySelector('.cl-env').addEventListener('click',fecha); f.querySelector('h2').focus();
      }).catch(function(){
        bt.disabled=false; bt.textContent='Pedir o contato';
        msg.textContent='Não conseguimos enviar agora. Você pode escrever pelo WhatsApp, logo abaixo.';
      });
    });
    return true;
  }
  document.addEventListener('click',function(e){
    var a=e.target.closest&&e.target.closest('a[href]'); if(!a||a.classList.contains('cl-wa')||a.hasAttribute('data-direto')) return;
    if(a.href.indexOf('wa.me/'+RECEPCAO)<0 && a.href.indexOf('phone='+RECEPCAO)<0) return;
    if(e.metaKey||e.ctrlKey||e.shiftKey||e.button) return;
    if(abre(a)) e.preventDefault();
  },true);
})();
