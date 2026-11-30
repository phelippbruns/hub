(function(){
var tip=document.createElement('div');tip.id='hub-dica';tip.className='hub-dica';tip.setAttribute('role','tooltip');tip.hidden=true;
tip.innerHTML='<p class="hub-dica-titulo"></p><p class="hub-dica-texto"></p><span class="hub-dica-seta" aria-hidden="true"></span>';
document.body.appendChild(tip);
var titulo=tip.children[0],texto=tip.children[1],atual=null,tAbrir=null,tFechar=null,tLongo=null;
function alvo(n){return n&&n.closest?n.closest('[data-dica]'):null}
function posicionar(el){var r=el.getBoundingClientRect(),w=tip.offsetWidth,h=tip.offsetHeight,m=8,g=10;
var lado=el.getAttribute('data-dica-lado')||'cima';
if(lado==='cima'&&r.top-h-g<m)lado='baixo';else if(lado==='baixo'&&r.bottom+h+g>innerHeight-m)lado='cima';
var top=lado==='cima'?r.top-h-g:r.bottom+g,cx=r.left+r.width/2,left=Math.min(Math.max(cx-w/2,m),innerWidth-w-m);
tip.dataset.lado=lado;tip.style.left=Math.round(left)+'px';tip.style.top=Math.round(top)+'px';
tip.style.setProperty('--seta-x',Math.round(Math.min(Math.max(cx-left,14),w-14))+'px')}
function abrir(el){clearTimeout(tFechar);clearTimeout(tAbrir);if(atual===el)return;fechar(true);atual=el;
titulo.textContent=el.getAttribute('data-dica-titulo')||'';texto.textContent=el.getAttribute('data-dica');
tip.hidden=false;posicionar(el);tip.offsetWidth;tip.classList.add('visivel');
var d=(el.getAttribute('aria-describedby')||'').split(' ').filter(Boolean);if(d.indexOf('hub-dica')<0){d.push('hub-dica');el.setAttribute('aria-describedby',d.join(' '))}}
function fechar(agora){clearTimeout(tAbrir);if(!atual)return;var el=atual;
var f=function(){var d=(el.getAttribute('aria-describedby')||'').split(' ').filter(function(x){return x&&x!=='hub-dica'});
if(d.length)el.setAttribute('aria-describedby',d.join(' '));else el.removeAttribute('aria-describedby');
tip.classList.remove('visivel');tip.hidden=true;if(atual===el)atual=null};
if(agora)f();else{clearTimeout(tFechar);tFechar=setTimeout(f,150)}}
document.addEventListener('pointerover',function(e){if(e.pointerType!=='mouse')return;
if(tip.contains(e.target)){clearTimeout(tFechar);return}var el=alvo(e.target);if(!el)return;
clearTimeout(tFechar);if(atual===el)return;clearTimeout(tAbrir);tAbrir=setTimeout(function(){abrir(el)},atual?0:400)});
document.addEventListener('pointerout',function(e){if(e.pointerType!=='mouse')return;var de=alvo(e.target)||(tip.contains(e.target)?tip:null);if(!de)return;
var para=e.relatedTarget;if(para&&(de.contains(para)||tip.contains(para)||alvo(para)===atual))return;clearTimeout(tAbrir);fechar(false)});
document.addEventListener('focusin',function(e){var el=alvo(e.target);if(el&&e.target.matches(':focus-visible'))abrir(el)});
document.addEventListener('focusout',function(e){if(alvo(e.target)===atual)fechar(true)});
document.addEventListener('keydown',function(e){if(e.key==='Escape'&&atual){fechar(true)}});
document.addEventListener('pointerdown',function(e){var el=alvo(e.target);
if(e.pointerType==='mouse'){if(!el&&!tip.contains(e.target))fechar(true);return}
if(el&&el.hasAttribute('data-dica-info'))return;
clearTimeout(tLongo);if(!el){fechar(true);return}tLongo=setTimeout(function(){abrir(el)},500)});
document.addEventListener('pointerup',function(){clearTimeout(tLongo)});
document.addEventListener('click',function(e){var el=alvo(e.target);if(el&&el.hasAttribute('data-dica-info')){e.preventDefault();if(e.pointerType==='mouse'){abrir(el);return}if(atual===el)fechar(true);else abrir(el)}});
addEventListener('scroll',function(){fechar(true)},true);addEventListener('resize',function(){fechar(true)});
})();
