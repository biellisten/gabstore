const app=document.querySelector('#app'), toastEl=document.querySelector('#toast');
const money=v=>(v/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const safe=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const normalize=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const phone='5586994966480';
const whatsapp=message=>'https://wa.me/'+phone+'?text='+encodeURIComponent(message);
const icons={
 search:'<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
 bag:'<path d="M5 8h14l1 13H4L5 8Z"/><path d="M9 9V5a3 3 0 0 1 6 0v4"/>',
 pin:'<path d="M20 10c0 6-8 11-8 11S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
 arrow:'<path d="M4 12h15m-6-6 6 6-6 6"/>',
 chat:'<path d="M20.5 11.5a8.5 8.5 0 0 1-12.7 7.4L3 20l1.2-4.7A8.5 8.5 0 1 1 20.5 11.5Z"/><path d="M8.5 8c.5 3 3.5 6 6.5 6.5"/>',
 truck:'<path d="M2 5h13v12H2zM15 10h4l3 4v3h-7"/><circle cx="6" cy="18" r="2"/><circle cx="18" cy="18" r="2"/>',
 check:'<path d="m5 12 5 5 9-10"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',
 minus:'<path d="M5 12h14"/>',
 x:'<path d="m6 6 12 12M18 6 6 18"/>',
 grid:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
 phone:'<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>',
 home:'<path d="m3 10 9-7 9 7v10H3zM9 20v-7h6v7"/>',
 tool:'<path d="m14 6 4 4 3-3a6 6 0 0 1-7 8L7 22l-5-5 7-7a6 6 0 0 1 8-7z"/>',
 chair:'<path d="M7 4h10v9H7zM4 13h16v4H4zM12 17v4M8 21h8"/>',
 plant:'<path d="M12 15V4C6 3 3 7 6 12c2 2 4 3 6 3Zm0-2c5 0 8-4 8-8-5 0-8 3-8 8ZM6 16h12l-2 6H8z"/>',
 bike:'<circle cx="5" cy="17" r="4"/><circle cx="19" cy="17" r="4"/><path d="m5 17 6-9 4 9H5m6-9H8m7 9 4-11h-3"/>',
 lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3"/>',
 back:'<path d="m12 5-7 7 7 7M5 12h14"/>'
};
const icon=k=>'<svg class="icon" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(icons[k]||icons.grid)+'</svg>';
const labels={consultar:'Consulte disponibilidade',disponivel:'Disponível',encomenda:'Sob encomenda',vendido:'Vendido',indisponivel:'Indisponível'};
const status=p=>p.status==='disponivel'&&p.stock===0?'indisponivel':p.status;
const available=p=>!['vendido','indisponivel'].includes(status(p));
const price=p=>p.promo??p.price;
const picture=(p,klass='',src=p.images[0])=>src?'<img class="'+klass+'" src="'+safe(src)+'" alt="'+safe(p.name)+'" loading="lazy">':'<div class="no-photo '+klass+'">Sem foto</div>';
const categories=['Tecnologia e acessórios','Casa e cozinha','Ferramentas','Escritório','Decoração','Ciclismo'];
const categoryIcons=['phone','home','tool','chair','plant','bike'];
let products=[], category='Todos', search='', sort='featured', cart={}, cartOpen=false, edit=null, adminAuth=false, toastTimer, selectedImage=0, lastCartFocus=null;
try{cart=JSON.parse(localStorage.getItem('gabstore-cart')||'{}');if(!cart||typeof cart!=='object'||Array.isArray(cart))cart={}}catch{cart={}}
const persist=()=>localStorage.setItem('gabstore-cart',JSON.stringify(cart));
const current=p=>products.find(x=>x.id===p);
const cartItems=()=>Object.entries(cart).flatMap(([id,q])=>{const p=current(id);return p&&available(p)&&Number.isSafeInteger(q)&&q>0?[{p,q:Math.min(q,p.status==='disponivel'&&p.stock!==null?p.stock:99)}].filter(x=>x.q>0):[]});
const count=()=>cartItems().reduce((a,x)=>a+x.q,0);
const total=()=>cartItems().reduce((a,x)=>a+price(x.p)*x.q,0);
const categoryList=()=>[...new Set([...categories,...products.map(p=>p.category)])];
function toast(msg){toastEl.textContent=msg;toastEl.classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>toastEl.classList.remove('visible'),2800)}
async function api(url,method='GET',data){
 const response=await fetch(url,{method,headers:data!==undefined?{'Content-Type':'application/json'}:{},body:data!==undefined?JSON.stringify(data):undefined});
 const result=await response.json();if(!response.ok)throw Error(result.error||'Não foi possível concluir.');return result;
}
async function refresh(){products=await api('/api/products');for(const id of Object.keys(cart)){const p=current(id);if(!p||!available(p)||!Number.isSafeInteger(cart[id])||cart[id]<=0)delete cart[id];else cart[id]=Math.min(cart[id],p.status==='disponivel'&&p.stock!==null?p.stock:99)}try{persist()}catch{}}
function brand(){return '<a href="/" class="brand" data-link><span class="logo-mark">'+icon('bag')+'</span><span>Gab<span>Store</span><b>.</b></span></a>'}
function header(){return '<div class="sticky-store"><div class="topbar"><div class="wrap top-inner"><span>'+icon('pin')+' Teresina, Piauí</span><span>Compre pelo WhatsApp · Entrega ou retirada</span></div></div><header class="site-header"><div class="wrap header-main">'+brand()+'<form id="search-form" class="search-box" role="search">'+icon('search')+'<input id="search" aria-label="Pesquisar produtos" placeholder="O que você está procurando?" value="'+safe(search)+'"><button type="submit" aria-label="Pesquisar">'+icon('arrow')+'</button></form><a class="header-contact" href="'+whatsapp('Olá! Gostaria de saber mais sobre a GabStore.')+'" target="_blank" rel="noopener">'+icon('chat')+'<span>Atendimento</span></a><button id="cart-button" class="cart-button" data-action="open-cart" aria-label="Abrir carrinho">'+icon('bag')+'<span class="cart-label">Carrinho</span><span id="cart-count" class="cart-count">'+count()+'</span></button></div></header></div><nav class="nav"><div class="wrap nav-inner">'+['Todos',...categoryList()].map(c=>'<button data-category="'+safe(c)+'" class="nav-item '+(c===category?'active':'')+'">'+safe(c==='Todos'?'Todos os produtos':c)+'</button>').join('')+'</div></nav>'}
function footer(){return '<footer><div class="wrap footer-inner"><div>'+brand()+'<p>Produtos para a sua rotina, em Teresina, PI.</p></div><div><strong>Como comprar</strong><p>Escolha seus produtos e finalize pelo WhatsApp.</p><a href="'+whatsapp('Olá! Gostaria de tirar uma dúvida.')+'" target="_blank" rel="noopener">86 99496-6480</a></div><div><strong>Entrega e retirada</strong><p>Taxa de entrega de acordo com a localização.<br>Retirada em local combinado.</p></div></div><div class="wrap footer-bottom"><span>© '+new Date().getFullYear()+' GabStore</span><a href="/admin" data-link>Área administrativa</a></div></footer><a class="floating" href="'+whatsapp('Olá! Vim pelo site da GabStore.')+'" target="_blank" rel="noopener" aria-label="Falar com a GabStore pelo WhatsApp">'+icon('chat')+'</a>'}
function priceHtml(p){return '<div class="prices">'+(p.promo!==null?'<span class="old-price">'+money(p.price)+'</span>':'')+'<strong>'+money(price(p))+'</strong></div>'}
function statusHtml(p){return '<span class="status '+status(p)+'"><span></span>'+labels[status(p)]+'</span>'}
function card(p){return '<article class="product-card"><a class="photo-link" href="/produto/'+p.id+'" data-link>'+picture(p,'card-photo')+(p.promo!==null?'<span class="promo-tag">Oferta</span>':'')+'</a><div class="product-body"><div class="product-category">'+safe(p.category)+'</div><a class="product-name" href="/produto/'+p.id+'" data-link>'+safe(p.name)+'</a>'+statusHtml(p)+priceHtml(p)+'<button class="add-btn" data-add="'+p.id+'" '+(!available(p)?'disabled':'')+'>'+icon('bag')+' '+(available(p)?'Adicionar ao carrinho':labels[status(p)])+'</button></div></article>'}
function visibleProducts(){let list=products.filter(p=>(category==='Todos'||p.category===category)&&(!search||normalize(p.name+' '+p.category+' '+p.description).includes(normalize(search))));if(sort==='low')list.sort((a,b)=>price(a)-price(b));else if(sort==='high')list.sort((a,b)=>price(b)-price(a));else if(sort==='az')list.sort((a,b)=>a.name.localeCompare(b.name,'pt-BR'));else list.sort((a,b)=>Number(b.featured)-Number(a.featured));return list}
function catalog(){const list=visibleProducts();return '<div class="section-heading"><div><h2>'+(search?'Resultados da pesquisa':category==='Todos'?'Produtos em destaque':safe(category))+'</h2><p>'+list.length+' '+(list.length===1?'produto encontrado':'produtos encontrados')+'</p></div><label class="sort">Ordenar por <select id="sort"><option value="featured">Destaques</option><option value="low">Menor preço</option><option value="high">Maior preço</option><option value="az">Nome A–Z</option></select></label></div>'+(list.length?'<div class="product-grid">'+list.map(card).join('')+'</div>':'<div class="empty"><h3>Nenhum produto encontrado.</h3><p>Tente outra pesquisa ou categoria.</p><button class="primary" data-action="reset">Ver todos os produtos</button></div>')}
function hero(){const featured=products.filter(p=>p.featured&&p.images.length&&available(p));const a=featured.find(p=>p.id==='controle')||featured[0],b=featured.find(p=>p.id==='microfone')||featured[1];return '<section class="hero"><div class="hero-copy"><div class="hero-local">'+icon('pin')+' SUA LOJA EM TERESINA</div><h1>Qualidade, praticidade e <em>preço justo</em> em um só lugar.</h1><p>Tecnologia, ferramentas e utilidades para transformar o seu dia a dia.</p><button class="primary hero-button" data-action="browse">Explorar produtos '+icon('arrow')+'</button></div><div class="hero-visual">'+(a?'<a class="hero-photo main-photo" href="/produto/'+a.id+'" data-link>'+picture(a)+'</a>':'')+(b?'<a class="hero-photo secondary-photo" href="/produto/'+b.id+'" data-link>'+picture(b)+'</a>':'')+'</div></section>'}
function home(){document.title='GabStore | Sua loja em Teresina';app.innerHTML=header()+'<main class="wrap">'+hero()+'<section class="service-strip"><div>'+icon('truck')+'<span><strong>Entrega em Teresina</strong><small>Taxa de acordo com seu endereço</small></span></div><div>'+icon('pin')+'<span><strong>Retirada combinada</strong><small>Combine um local com a loja</small></span></div><div>'+icon('chat')+'<span><strong>Compra pelo WhatsApp</strong><small>Atendimento direto com a loja</small></span></div></section><section class="categories"><h2>Explore por categoria</h2><div class="categories-grid">'+categoryList().map(c=>'<button class="category-tile '+(category===c?'selected':'')+'" data-category="'+safe(c)+'"><span class="category-icon">'+icon(categoryIcons[categories.indexOf(c)]||'grid')+'</span><span>'+safe(c)+'</span></button>').join('')+'</div></section><section id="catalog" class="catalog">'+catalog()+'</section></main>'+footer();document.querySelector('#sort').value=sort;renderCart()}
function productPage(id){const p=current(id);if(!p){app.innerHTML=header()+'<main class="wrap empty"><h1>Produto não encontrado</h1><a class="primary" href="/" data-link>Voltar à loja</a></main>'+footer();return}document.title=p.name+' | GabStore';selectedImage=Math.min(selectedImage,Math.max(0,p.images.length-1));const related=products.filter(x=>x.id!==id).sort((a,b)=>Number(b.category===p.category)-Number(a.category===p.category)).slice(0,4);app.innerHTML=header()+'<main class="wrap product-page"><a class="back" href="/" data-link>'+icon('back')+' Voltar aos produtos</a><div class="detail"><div class="gallery"><div class="gallery-main">'+picture(p,'detail-photo',p.images[selectedImage])+'</div><div class="thumbnails">'+p.images.map((src,i)=>'<button class="thumb '+(i===selectedImage?'selected':'')+'" data-image="'+i+'" aria-label="Foto '+(i+1)+'">'+picture(p,'',src)+'</button>').join('')+'</div></div><div class="detail-info"><span class="product-category">'+safe(p.category)+'</span><h1>'+safe(p.name)+'</h1>'+statusHtml(p)+priceHtml(p)+'<p class="description">'+safe(p.description)+'</p><h3>Especificações</h3><ul class="specs">'+p.specs.map(s=>'<li>'+safe(s)+'</li>').join('')+'</ul>'+(p.status==='disponivel'&&p.stock!==null?'<p class="stock">'+p.stock+' unidade(s) em estoque</p>':'')+'<div class="detail-actions"><button class="primary" data-add="'+p.id+'" '+(!available(p)?'disabled':'')+'>'+icon('bag')+' Adicionar ao carrinho</button><a class="whatsapp-btn" href="'+whatsapp('Olá! Tenho interesse em '+p.name+' por '+money(price(p))+'. Pode confirmar a disponibilidade e a entrega?')+'" target="_blank" rel="noopener">'+icon('chat')+' '+(available(p)?'Comprar pelo WhatsApp':'Consultar pelo WhatsApp')+'</a></div><div class="detail-delivery">'+icon('truck')+'<span><strong>Entrega em Teresina, PI</strong><br>Taxa a combinar conforme localização. Retirada em local combinado.</span></div></div></div>'+(related.length?'<section class="catalog"><div class="section-heading"><h2>Você também pode gostar</h2></div><div class="product-grid">'+related.map(card).join('')+'</div></section>':'')+'</main>'+footer();renderCart()}
function flyToCart(button, product) {
  const target = document.querySelector('#cart-count');
  const source = button.closest('.product-card, .detail')?.querySelector('.card-photo, .detail-photo');
  const url = source?.currentSrc || product.images[0];
  if (!target || !url || !button.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const start = button.getBoundingClientRect();
  const end = target.getBoundingClientRect();
  const x = start.left + start.width / 2;
  const y = start.top + start.height / 2;
  const dx = end.left + end.width / 2 - x;
  const dy = end.top + end.height / 2 - y;
  const mini = new Image();
  mini.src = url;
  mini.alt = '';
  mini.className = 'cart-flight';
  document.body.appendChild(mini);
  const move = (a, b, scale) => 'translate3d('+ (x+a) +'px,'+ (y+b) +'px,0) scale('+scale+')';
  const flight = mini.animate([
    {transform:move(0,0,0.78), opacity:0.8},
    {transform:move(dx*0.36,dy*0.56,1), opacity:1, offset:0.43},
    {transform:move(dx,dy,0.28), opacity:0.92}
  ], {duration:560, easing:'cubic-bezier(.26,.52,.4,1)'});
  flight.oncancel = () => mini.remove();
  flight.onfinish = () => {
    mini.remove();
    if (target.isConnected) target.animate(
      [{transform:'scale(1)'},{transform:'scale(1.28)'},{transform:'scale(1)'}],
      {duration:230}
    );
  };
}

function add(id, inc=1, button=null) {
  const p=current(id);
  if(!p || !available(p)) return;
  const next=(cart[id]||0)+inc;
  const max=p.status==='disponivel' && p.stock!==null ? p.stock : 99;
  if(next>max){toast('Quantidade máxima disponível atingida.');return}
  if(next<=0) delete cart[id]; else cart[id]=next;
  try{persist()}catch{}
  const badge=document.querySelector('#cart-count');
  if(badge) badge.textContent=count();
  if(cartOpen) updateDrawer(p, next);
  else if(inc>0) {
    if(button) flyToCart(button,p);
    toast('Produto adicionado ao carrinho.');
  }
}

function updateDrawer(product, quantity) {
  const drawer=document.querySelector('#cart-overlay .drawer');
  if(!drawer) return;
  const list=drawer.querySelector('.drawer-list');
  const row=drawer.querySelector('[data-plus="'+product.id+'"]')?.closest('.cart-row');
  drawer.querySelector('.drawer-head small').textContent='('+count()+')';
  if(quantity>0 && row) {
    row.querySelector('.quantity span').textContent=quantity;
    row.lastElementChild.textContent=money(price(product)*quantity);
  } else if(row) {
    const focusTarget=(row.nextElementSibling || row.previousElementSibling)?.querySelector('[data-plus]');
    row.remove();
    if(!count()) {
      list.innerHTML=emptyCart();
      drawer.querySelector('.drawer-foot')?.remove();
      list.querySelector('button').focus({preventScroll:true});
      return;
    }
    focusTarget?.focus({preventScroll:true});
  }
  const subtotal=drawer.querySelector('.total strong');
  if(subtotal) subtotal.textContent=money(total());
}
function checkout(){const items=cartItems();if(!items.length)return;const method=document.querySelector('#delivery-method')?.value||'combinar';const location=document.querySelector('#location')?.value.trim()||'';const text=['Olá, GabStore! Gostaria de fazer este pedido:','',...items.map(({p,q})=>q+' × '+p.name+' — '+money(price(p)*q)),'','Subtotal dos produtos: '+money(total()),'Entrega/retirada: '+({combinar:'A combinar',retirada:'Retirada em local combinado',entrega:'Entrega em Teresina'}[method]),...(location?['Bairro/localização: '+location]:[]),'Taxa de entrega (se aplicável): a confirmar.','Pode confirmar a disponibilidade e o valor final?'].join('\n');window.open(whatsapp(text),'_blank','noopener,noreferrer')}
function emptyCart(){return '<div class="empty"><span class="large-icon">'+icon('bag')+'</span><h3>Seu carrinho está vazio</h3><p>Escolha algo que combine com você.</p><button class="primary" data-action="close-cart">Continuar comprando</button></div>'}
function renderCart(){if(!cartOpen || document.querySelector('#cart-overlay'))return;const items=cartItems();const overlay=document.createElement('div');overlay.id='cart-overlay';overlay.className='overlay';overlay.innerHTML='<div class="drawer" role="dialog" aria-modal="true" aria-label="Carrinho de compras"><div class="drawer-head"><h2>Seu carrinho <small>('+count()+')</small></h2><button class="icon-btn" data-action="close-cart" aria-label="Fechar carrinho">'+icon('x')+'</button></div><div class="drawer-list">'+(items.length?items.map(({p,q})=>'<div class="cart-row">'+picture(p,'cart-photo')+'<div class="cart-row-info"><strong>'+safe(p.name)+'</strong><span>'+money(price(p))+' / un.</span><div class="cart-row-controls"><div class="quantity"><button data-minus="'+p.id+'" aria-label="Diminuir quantidade">'+icon('minus')+'</button><span>'+q+'</span><button data-plus="'+p.id+'" aria-label="Aumentar quantidade">'+icon('plus')+'</button></div><button class="text-btn" data-remove="'+p.id+'">Remover</button></div></div><strong>'+money(price(p)*q)+'</strong></div>').join(''):emptyCart())+'</div>'+(items.length?'<div class="drawer-foot"><label>Como deseja receber?<select id="delivery-method"><option value="combinar">A combinar</option><option value="entrega">Entrega em Teresina</option><option value="retirada">Retirada em local combinado</option></select></label><label>Bairro ou localização (opcional)<input id="location" placeholder="Ex.: Centro"></label><div class="total"><span>Subtotal</span><strong>'+money(total())+'</strong></div><p>Taxa de entrega a confirmar com a loja.</p><button class="whatsapp-btn" data-action="checkout">'+icon('chat')+' Finalizar pelo WhatsApp</button></div>':'')+'</div>';document.body.appendChild(overlay);overlay.addEventListener('click',e=>{if(e.target===overlay)closeCart()});}
function openCart(){if(cartOpen)return;lastCartFocus=document.activeElement;cartOpen=true;document.body.classList.add('modal-open');renderCart();document.querySelector('[data-action="close-cart"]')?.focus()}
function closeCart(){cartOpen=false;document.body.classList.remove('modal-open');document.querySelector('#cart-overlay')?.remove();lastCartFocus?.focus({preventScroll:true});lastCartFocus=null}
function renderCatalog(scroll=false){const el=document.querySelector('#catalog');if(!el){navigate('/');if(scroll)document.querySelector('#catalog')?.scrollIntoView({behavior:'smooth'});return}el.innerHTML=catalog();document.querySelector('#sort').value=sort;document.querySelectorAll('[data-category]').forEach(b=>{b.classList.toggle('active',b.classList.contains('nav-item')&&b.dataset.category===category);b.classList.toggle('selected',b.classList.contains('category-tile')&&b.dataset.category===category)});if(scroll)el.scrollIntoView({behavior:'smooth',block:'start'})}
function navigate(path) {
  closeCart();
  if (location.pathname !== path) {
    history.pushState({}, '', path);
  }
  selectedImage = 0;
  route();
  if (!path.startsWith('/produto/')) {
    window.scrollTo(0, 0);
    return;
  }

  // Reset only on a new product click, never when switching gallery photos.
  const detail = document.querySelector('.product-page');
  if (detail) {
    detail.tabIndex = -1;
    detail.focus({preventScroll:true});
  }
  const resetTop = () => {
    if (location.pathname !== path || (detail && !detail.isConnected)) return;
    window.scrollTo({top:0, left:0, behavior:'instant'});
  };
  resetTop();
  // Let layout and the host router finish their scroll restoration.
  requestAnimationFrame(() => requestAnimationFrame(resetTop));
}
function route(){const path=location.pathname;if(path.startsWith('/admin')){adminPage();return}if(path.startsWith('/produto/'))productPage(path.split('/')[2]);else home()}
function adminShell(inner){document.title='Painel | GabStore';app.innerHTML='<header class="admin-header"><div class="wrap header-main">'+brand()+'<span>Painel administrativo</span><a class="back" href="/" data-link>'+icon('arrow')+' Ver loja</a>'+(adminAuth?'<button class="secondary" data-action="logout">Sair</button>':'')+'</div></header><main class="wrap admin-main">'+inner+'</main>'}
async function adminPage(){adminShell('<div class="loading">Verificando sessão…</div>');try{const result=await api('/api/admin/session');adminAuth=result.authenticated;if(!adminAuth){adminShell('<section class="login-card"><span class="category-icon">'+icon('lock')+'</span><h1>Acesso administrativo</h1><p>Entre para gerenciar os produtos da GabStore.</p>'+(!result.configured?'<div class="notice">O administrador precisa configurar ADMIN_PASSWORD no servidor para liberar o acesso.</div>':'')+'<form id="login-form"><label>Senha<input type="password" name="password" required autocomplete="current-password"></label><button class="primary" '+(!result.configured?'disabled':'')+'>Entrar</button><div class="form-error" role="alert"></div></form></section>');return}adminDashboard()}catch(e){adminShell('<div class="empty">'+safe(e.message)+'</div>')}}
function adminDashboard(){const stats=[['Produtos',products.length],['Disponíveis',products.filter(p=>status(p)==='disponivel').length],['Sob encomenda',products.filter(p=>p.status==='encomenda').length],['Vendidos/indisponíveis',products.filter(p=>!available(p)).length]];adminShell('<div class="section-heading"><div><h1>Gerenciar catálogo</h1><p>Atualize os produtos publicados na loja.</p></div><button class="primary" data-action="new-product">'+icon('plus')+' Novo produto</button></div><div class="stats">'+stats.map(([k,v])=>'<div><span>'+k+'</span><strong>'+v+'</strong></div>').join('')+'</div><div class="admin-table"><table><thead><tr><th>Produto</th><th>Preço</th><th>Estoque</th><th>Situação</th><th>Ações</th></tr></thead><tbody>'+products.map(p=>'<tr><td><div class="admin-product">'+picture(p,'admin-photo')+'<div><strong>'+safe(p.name)+'</strong><small>'+safe(p.category)+'</small></div></div></td><td>'+priceHtml(p)+'</td><td>'+(p.stock??'Não informado')+'</td><td>'+statusHtml(p)+'</td><td><div class="admin-actions"><button class="secondary" data-edit="'+p.id+'">Editar</button><button class="text-btn danger" data-delete="'+p.id+'">Excluir</button></div></td></tr>').join('')+'</tbody></table></div>')}
function adminEditor(p){edit={...(p||{id:null,name:'',price:null,promo:null,category:'',description:'',specs:[],status:'consultar',stock:null,images:[],featured:true}),images:[...(p?.images||[])]};adminShell('<div class="section-heading"><div><button class="back" data-action="cancel-edit">'+icon('back')+' Voltar ao catálogo</button><h1>'+(p?'Editar produto':'Novo produto')+'</h1></div></div><form id="product-form" class="editor"><div class="editor-fields"><label>Nome<input name="name" required maxlength="150" value="'+safe(edit.name)+'"></label><div class="field-grid"><label>Preço (R$)<input name="price" type="number" min="0.01" step="0.01" required value="'+(edit.price===null?'':edit.price/100)+'"></label><label>Preço promocional (R$)<input name="promo" type="number" min="0.01" step="0.01" placeholder="Opcional" value="'+(edit.promo===null?'':edit.promo/100)+'"></label></div><label>Categoria<input name="category" list="category-options" required maxlength="80" value="'+safe(edit.category)+'"><datalist id="category-options">'+categoryList().map(c=>'<option value="'+safe(c)+'"></option>').join('')+'</datalist></label><label>Descrição<textarea name="description" rows="5" maxlength="4000">'+safe(edit.description)+'</textarea></label><label>Especificações (uma por linha)<textarea name="specs" rows="4">'+safe(edit.specs.join('\n'))+'</textarea></label><div class="field-grid"><label>Situação<select name="status">'+Object.entries(labels).map(([k,v])=>'<option value="'+k+'" '+(edit.status===k?'selected':'')+'>'+v+'</option>').join('')+'</select></label><label>Estoque<input name="stock" type="number" min="0" step="1" placeholder="Não informado" value="'+(edit.stock??'')+'"></label></div><label class="check-label"><input name="featured" type="checkbox" '+(edit.featured?'checked':'')+'> Exibir em destaque</label></div><div class="editor-images"><h2>Fotografias</h2><p>A primeira imagem é a capa do produto.</p><div id="image-list"></div><label class="upload-label">'+icon('plus')+' Adicionar fotos<input id="image-upload" type="file" accept="image/jpeg,image/png,image/webp" multiple></label><small>JPG, PNG ou WebP · até 5 MB por foto · máximo 12.</small></div><div class="editor-footer"><div class="form-error" role="alert"></div><button type="button" class="secondary" data-action="cancel-edit">Cancelar</button><button type="submit" class="primary">Salvar produto</button></div></form>');renderImages()}
function renderImages(){document.querySelector('#image-list').innerHTML=edit.images.map((url,i)=>'<div class="edit-photo"><img src="'+safe(url)+'" alt="Foto '+(i+1)+'"><button type="button" class="icon-btn" data-photo-remove="'+i+'" aria-label="Remover foto">'+icon('x')+'</button>'+(i?'<button type="button" class="text-btn" data-photo-cover="'+i+'">Tornar capa</button>':'<small>Capa</small>')+'</div>').join('')}
document.addEventListener('click',async e=>{
 const link=e.target.closest('[data-link]');if(link&&e.button===0&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey){e.preventDefault();navigate(link.getAttribute('href'));return}
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.category){category=b.dataset.category;search='';const s=document.querySelector('#search');if(s)s.value='';renderCatalog(true);return}
 if(b.dataset.add){add(b.dataset.add,1,b);return}if(b.dataset.minus){add(b.dataset.minus,-1);return}if(b.dataset.plus){add(b.dataset.plus);return}
 if(b.dataset.remove){add(b.dataset.remove,-cart[b.dataset.remove]);return}
 if(b.dataset.image!==undefined){selectedImage=Number(b.dataset.image);productPage(location.pathname.split('/')[2]);return}
 if(b.dataset.edit){adminEditor(current(b.dataset.edit));return}
 if(b.dataset.delete){const p=current(b.dataset.delete);if(!p||!confirm('Excluir "'+p.name+'" do catálogo?'))return;try{await api('/api/admin/products/'+p.id,'DELETE');await refresh();adminDashboard();toast('Produto excluído.')}catch(e){toast(e.message)}return}
 if(b.dataset.photoRemove!==undefined){edit.images.splice(Number(b.dataset.photoRemove),1);renderImages();return}
 if(b.dataset.photoCover!==undefined){edit.images.unshift(...edit.images.splice(Number(b.dataset.photoCover),1));renderImages();return}
 switch(b.dataset.action){case 'browse':renderCatalog(true);break;case 'reset':category='Todos';search='';home();document.querySelector('#catalog').scrollIntoView();break;case 'open-cart':openCart();break;case 'close-cart':closeCart();break;case 'checkout':checkout();break;case 'new-product':adminEditor();break;case 'cancel-edit':edit=null;adminDashboard();break;case 'logout':try{await api('/api/admin/logout','POST',{});adminAuth=false;adminPage()}catch(e){toast(e.message)}break}
});
document.addEventListener('submit',async e=>{const f=e.target;if(!['search-form','login-form','product-form'].includes(f.id))return;e.preventDefault();if(f.id==='search-form'){search=f.querySelector('input').value.trim();category='Todos';renderCatalog(true);return}const submit=f.querySelector('button[type="submit"]')||f.querySelector('button');const err=f.querySelector('.form-error');submit.disabled=true;err.textContent='';try{const vals=new FormData(f);if(f.id==='login-form'){await api('/api/admin/login','POST',{password:vals.get('password')});adminAuth=true;await refresh();adminDashboard()}else{const cents=s=>Math.round(Number(s)*100);const p={name:vals.get('name'),price:cents(vals.get('price')),promo:vals.get('promo')?cents(vals.get('promo')):null,category:vals.get('category'),description:vals.get('description'),specs:vals.get('specs').split('\n'),stock:vals.get('stock')===''?null:Number(vals.get('stock')),status:vals.get('status'),featured:vals.has('featured'),images:edit.images};await api('/api/admin/products'+(edit.id?'/'+edit.id:''),edit.id?'PUT':'POST',p);await refresh();edit=null;adminDashboard();toast('Produto salvo e publicado.')}}catch(e){err.textContent=e.message;submit.disabled=false}});
document.addEventListener('input',e=>{if(e.target.id==='search'&&location.pathname==='/'){search=e.target.value;category='Todos';renderCatalog()}});
document.addEventListener('change',async e=>{if(e.target.id==='sort'){sort=e.target.value;renderCatalog()}if(e.target.id==='image-upload'){const input=e.target;const form=document.querySelector('#product-form');const save=form.querySelector('[type=submit]');input.disabled=true;save.disabled=true;try{for(const file of input.files){if(edit.images.length>=12)throw Error('Limite de 12 fotos.');if(file.size>5*1024*1024)throw Error('Cada foto deve ter até 5 MB.');const image=await new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=rej;r.readAsDataURL(file)});const result=await api('/api/admin/images','POST',{image});edit.images.push(result.url);renderImages()}toast('Foto adicionada. Salve o produto para publicar.')}catch(e){toast(e.message)}finally{input.disabled=false;save.disabled=false;input.value=''}}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&cartOpen)closeCart();if(e.key==='Tab'&&cartOpen){const controls=[...document.querySelectorAll('#cart-overlay button:not(:disabled),#cart-overlay input,#cart-overlay select')];if(!controls.length)return;const first=controls[0],last=controls.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}}});
window.addEventListener('popstate',()=>{closeCart();selectedImage=0;route()});
try{await refresh();route()}catch(e){app.innerHTML='<div class="empty"><h1>GabStore</h1><p>Não foi possível carregar o catálogo. Tente novamente.</p><button class="primary" id="retry">Recarregar</button></div>';document.querySelector('#retry').onclick=()=>location.reload()}
