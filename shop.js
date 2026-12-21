'use strict'
let selected,ci=0,si=0,qty=1,view=0,bag=[]
const activeProducts=()=>db.products.filter(p=>p.status==='Active')
const zooms=['none','translateY(92%) scale(3)','translateY(-48%) scale(3)']
const blankFilter=()=>({text:'',size:'',sort:'featured',stock:false})
let browse=blankFilter()
function initPreview(id){
 const ps=activeProducts()
 if(!id)browse=blankFilter()
 selected=ps.find(p=>p.id===id)
 ci=0;si=0;qty=1;view=0
 if(selected){
  const p=selected
  const filtered=p.sizes.findIndex(s=>s.name===browse.size)
  si=filtered!==-1?filtered:p.sizes.length>1&&p.id==='everyday'?1:0
  if(!p.stock[key(p.colors[0].id,p.sizes[si].id)]){
   const rows=variants(p).filter(x=>x.qty>0)
   const v=rows.find(x=>x.s===p.sizes[si])||(filtered<0?rows[0]:null)
   if(v){ci=p.colors.indexOf(v.c);si=p.sizes.indexOf(v.s)}
  }
 }
 bag=bag.flatMap(it=>{
  const p=ps.find(x=>x.id===it.pid),c=p?.colors.find(x=>x.id===it.cid),s=p?.sizes.find(x=>x.id===it.sid)
  if(!c||!s||!p.stock[key(c.id,s.id)])return []
  return [lineItem(p,c,s,Math.min(it.qty,p.stock[key(c.id,s.id)]))]
 })
}
function shopHeader(){
 const nav=`<a href="#home" ${!arg?'aria-current="page"':''}>Home</a><a href="#products" ${arg==='all'?'aria-current="page"':''}>All products</a>`
 return `<div class="demoNote">Demo store · Simulated payments only</div><header class="shopHead">
 <button class="shopMenu" aria-label="Open store menu" onclick="openStoreMenu()">${icon('menu')}</button>
 ${brand()}
 <nav aria-label="Store">${nav}</nav>
 <div class="shopActions">
 <button class="bag" onclick="cart()" aria-label="Open shopping bag">${icon('order')}<strong>Bag</strong><span>${sum(bag,it=>it.qty)}</span></button>
 </div></header>`
}
function openStoreMenu(){
 modal(db.brand,`<a href="#home" onclick="$('modal').close()">Home</a><a href="#products" onclick="$('modal').close()">All products</a>
 
 `)
}
function showPreview(){
 const ps=activeProducts()
 let content
 if(!arg)content=homePage(ps)
 else if(arg==='all')content=catalogPage(ps)
 else if(selected)content=productDetail(selected)
 else content=`<div class="empty">This product is unavailable. <a class="under" href="#products">See all products</a></div>`
 document.title=db.brand+' · '+(!arg?'Home':arg==='all'?'All products':selected?.name||'Store')
 $('app').innerHTML=`<div class="store">${shopHeader()}${content}
 <footer class="shopFoot"><div><a href="#home">Home</a><a href="#products">All products</a></div><span>Flow45° · ${db.currency} · Test orders only</span></footer></div>`
}
const entryPrice=p=>Math.min(...p.sizes.map(s=>s.price))
const shortMoney=n=>money(n,n%100===0)
function card(p){
 const color=p.colors[0],img=photoOf(p)||picture
 const choice=browse.size?p.sizes.find(s=>s.name===browse.size):null
 const stock=choice?sum(p.colors,c=>p.stock[key(c.id,choice.id)]):stockOf(p)
 const price=choice?choice.price:entryPrice(p)
 return `<div class="pick">
 <a href="#product/${p.id}" aria-label="${esc(p.name)}">
 <div class="packShot"><img alt="${esc(p.name+' in '+color.name)}" src="${img}" style="filter:${photoOf(p)?'none':tones[color.tone][2]}">${stock?'':'<span class="sold">Sold out</span>'}</div>
 <div class="pickLine"><h3>${esc(p.name)}</h3><span>${!choice&&p.sizes.some(s=>s.price!==price)?'From ':''}${shortMoney(price)}</span></div>
 <div class="sizeNote">${esc(p.sizes.map(s=>s.name).join(' · '))}</div></a>
 ${stock?`<button class="quick" aria-label="Quick add ${esc(p.name)}" title="Quick add" onclick="quickAdd('${p.id}')">${icon('plus')}</button>`:''}</div>`
}
function homePage(ps){
 const picks=ps.filter(p=>p.featured&&stockOf(p)>0)
 const ready=ps.filter(p=>stockOf(p)>0)
 const list=picks.length?picks:ready.slice(0,4)
 return `<main class="homeMain">
 <section class="hero">
 <img src="flow45.jpg" alt="Two pastel Flow45° bottles on a café table between green chairs" fetchpriority="high">
 <div class="heroBody">
 <h1>Find your <br>flow<span>.</span></h1>
 <p>Colorful bottles for everyday moments.</p>
 <a href="#products" class="shopAll">${ps.length?'Shop all products':'Explore the collection'} <span aria-hidden="true">↗</span></a></div>
 </section>
 ${!ps.length?'<section class="flowLaunch"><span class="launchDot"></span><h2>Our first collection is coming soon.</h2></section>':`
 <section class="shelf">
 <div class="shelfHead"><h2>${picks.length?'Recommended for you':'Explore the collection'}</h2><a class="under" href="#products">View all products</a></div>
 ${list.length?`<div class="pickGrid">${list.map(card).join('')}</div>`:empty('No products in stock at the moment.')}
 </section>`}</main>`
}
function listing(ps){
 const t=browse.text.trim().toLowerCase()
 const result=ps.filter(p=>[p.name,p.tag,...p.colors.map(c=>c.name),...p.sizes.map(s=>s.name)].join(' ').toLowerCase().includes(t)&&variants(p).some(v=>(!browse.size||v.s.name===browse.size)&&(!browse.stock||v.qty>0)))
 const price=p=>p.sizes.find(s=>s.name===browse.size)?.price??entryPrice(p)
 if(browse.sort==='low')result.sort((a,b)=>price(a)-price(b))
 if(browse.sort==='high')result.sort((a,b)=>price(b)-price(a))
 if(browse.sort==='name')result.sort((a,b)=>a.name.localeCompare(b.name))
 if(browse.sort==='featured')result.sort((a,b)=>Number(!!b.featured)-Number(!!a.featured))
 const count=`<span class="matchCount" role="status">${result.length} product${result.length===1?'':'s'}</span>`
 return count+(result.length?`<div class="pickGrid">${result.map(card).join('')}</div>`:empty(`No products match your choices. <button class="under" onclick="clearCatalog()">Clear filters</button>`))
}
function refreshCatalog(){$('collection').innerHTML=listing(activeProducts())}
function clearCatalog(){browse=blankFilter();showPreview()}
function catalogPage(ps){
 if(!ps.length)return `<main class="catalogMain shelf"><div class="path"><a href="#home">Home</a><span>/</span>All products</div><h1>All products</h1>
 <section class="flowEmpty"><span class="launchDot"></span><h2>Coming soon</h2><p>Our first collection will appear here when it launches.</p><a href="#home" class="under">Back to home</a></section></main>`
 const sizes=[...new Set(ps.flatMap(p=>p.sizes.map(s=>s.name)))]
 const ml=s=>parseFloat(s)*(/ml/i.test(s)?1:1000)
 sizes.sort((a,b)=>ml(a)-ml(b))
 if(!sizes.includes(browse.size))browse.size=''
 return `<main class="catalogMain shelf">
 <div class="path"><a href="#home">Home</a><span>/</span>All products</div>
 <h1>All products</h1>
 <div class="catalogBar">
 <label class="findBottle">${icon('search')}<input type="search" aria-label="Search products" placeholder="Search products" value="${esc(browse.text)}" oninput="browse.text=this.value;refreshCatalog()"></label>
 <label class="shopSelect"><select aria-label="Filter by size" onchange="browse.size=this.value;refreshCatalog()"><option value="">All sizes</option>${options(sizes,browse.size)}</select>${icon('down')}</label>
 <label class="onlyStock"><input type="checkbox" ${browse.stock?'checked':''} onchange="browse.stock=this.checked;refreshCatalog()">In stock only</label>
 <label class="shopSelect sorting"><select aria-label="Sort products" onchange="browse.sort=this.value;refreshCatalog()">${[['featured','Featured'],['low','Price low to high'],['high','Price high to low'],['name','Name A–Z']].map(([value,label])=>`<option value="${value}" ${value===browse.sort?'selected':''}>${label}</option>`).join('')}</select>${icon('down')}</label>
 </div><div id="collection">${listing(ps)}</div></main>`
}
function quickAdd(id){
 const p=product(id)
 if(!p||p.status!=='Active')return
 const choices=variants(p).filter(v=>v.qty>inBag(p,v.c,v.s))
 if(!choices.length){cart();return}
 if(p.sizes.length*p.colors.length===1){const {c,s}=choices[0];putInBag(p,c,s,1);return}
 const preferred=choices.findIndex(v=>v.s.name===browse.size)
 modal('Quick add',`<div class="thumbRow">${mini(p,p.colors[0])}<h3>${esc(p.name)}</h3></div>
 <label class="field">Color and size<select class="input" id="quickChoice">${choices.map(({c,s},i)=>`<option value="${i}" ${i===preferred?'selected':''}>${esc(c.name)} · ${esc(s.name)} · ${money(s.price)}</option>`).join('')}</select></label>
 <button class="btn blue" id="confirmQuick">Add to bag</button><a class="textBtn" href="#product/${p.id}">View product details</a>`)
 $('confirmQuick').onclick=()=>{const choice=choices[+$('quickChoice').value];putInBag(p,choice.c,choice.s,1)}
}
function shot(p,c){
 return `--picture:url('${photoOf(p)||picture}');--tone:${tones[c.tone][2]};--display:${photoOf(p)?'none':'block'}`
}
function productDetail(p){

 const c=p.colors[ci],s=p.sizes[si]
 const stock=p.stock[key(c.id,s.id)],left=stock-inBag(p,c,s)
 const gallery=photoOf(p)?['none','scale(2)']:zooms
 const info=(ic,name,body)=>body?`<details><summary>${icon(ic)}${name}</summary><p>${esc(body)}</p></details>`:''
 return `<div class="path detailPath"><a href="#home">Home</a><span>/</span><a href="#products">All products</a><span>/</span><span class="truncate">${esc(p.name)}</span></div>
 <main id="shop" style="${shot(p,c)}"><section><button class="photo" onclick="zoom()" aria-label="Enlarge bottle photo"><span class="shot" style="transform:${gallery[view]}"></span><span class="zoom">${icon('zoom')}</span></button>
 <div class="choices">${gallery.map((z,i)=>`<button class="thumb" aria-label="Photo ${i+1}" aria-pressed="${i===view}" onclick="view=${i};showPreview()"><span class="shot" style="transform:${z}"></span></button>`).join('')}</div></section>
 <article><div class="tag">${esc(p.tag.toUpperCase())}</div><h1>${esc(p.name)}</h1><div id="price">${money(s.price)}</div>
 <p>${esc(p.description)}</p><hr><b>Color</b><span id="tone">${esc(c.name)}</span>
 <div class="choices">${p.colors.map((x,i)=>`<button class="dot" title="${esc(x.name)}" aria-label="${esc(x.name)}" aria-pressed="${i===ci}" style="background:${tones[x.tone][1]}" onclick="ci=${i};qty=1;showPreview()"></button>`).join('')}</div>
 <b>Size</b><div class="choices">${p.sizes.map((x,i)=>`<button class="size" aria-pressed="${i===si}" onclick="si=${i};qty=1;showPreview()">${esc(x.name)}</button>`).join('')}</div>
 <div class="buy"><div class="step"><button aria-label="Decrease quantity" onclick="qty--;showPreview()" ${qty<2?'disabled':''}>−</button>${qty}<button aria-label="Increase quantity" onclick="qty++;showPreview()" ${qty>=left?'disabled':''}>+</button></div>
 <button class="primary" onclick="addItem()" ${left<qty?'disabled':''}>${stock?left>0?'Add to bag · '+money(s.price*qty):'All stock in bag':'Sold out'}</button></div>
 ${stock>0&&stock<=db.threshold?`<p id="stockNote">Only ${stock} left in stock</p>`:''}
 ${info('box','Product details',p.details)}${info('water','Care instructions',p.care)}${info('truck','Shipping &amp; returns',db.shipping)}
 </article></main>`
}
function zoom(){
 $('modal').innerHTML=`<button aria-label="Close photo" class="zoomed" style="${shot(selected,selected.colors[ci])}" onclick="$('modal').close()"><span class="shot" style="transform:${photoOf(selected)?['none','scale(2)'][view]:zooms[view]}"></span></button>`
 $('modal').showModal()
}
const inBag=(p,c,s)=>bag.find(i=>i.pid===p.id&&i.cid===c.id&&i.sid===s.id)?.qty||0
function addItem(){putInBag(selected,selected.colors[ci],selected.sizes[si],qty)}
function putInBag(p,c,s,n){
 const item=bag.find(i=>i.pid===p.id&&i.cid===c.id&&i.sid===s.id)
 if(inBag(p,c,s)+n>p.stock[key(c.id,s.id)])return
 if(item)item.qty+=n;else bag.push(lineItem(p,c,s,n))
 qty=1;showPreview();cart()
}
function updateBag(i,n){
 const it=bag[i]
 if(n+it.qty>product(it.pid).stock[key(it.cid,it.sid)])return
 it.qty+=n
 if(it.qty===0)bag.splice(i,1)
 qty=1;showPreview();cart()
}
function cart(){
 modal('Your bag',bag.map((it,i)=>{
  const p=product(it.pid),c=p.colors.find(x=>x.id===it.cid)
  return `<div class="flex between"><div class="thumbRow">${mini(p,c)}<div><h3>${esc(it.name)}</h3><p class="sub">${esc(it.color)} · ${esc(it.size)}</p></div></div>
  <div class="flex"><button aria-label="Decrease quantity or remove" class="btn" onclick="updateBag(${i},-1)">−</button>${it.qty}<button aria-label="Increase quantity" class="btn" onclick="updateBag(${i},1)" ${it.qty>=p.stock[key(it.cid,it.sid)]?'disabled':''}>+</button><b>${money(it.qty*it.price)}</b></div></div>`
 }).join('')+(bag.length?`<div class="flex between line"><b>Subtotal (${db.currency})</b><b>${money(sum(bag,it=>it.qty*it.price))}</b></div>
 <p class="sub">${paired||sameSite?'This test order syncs with the demo inventory in this browser.':'This sample order stays in this tab.'} No payment is taken.</p>${btn('Checkout','checkout()','','blue')}`:'<p>Your bag is empty.</p>')+btn('Continue shopping',"$('modal').close()"))
}
