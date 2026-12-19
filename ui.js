'use strict'
const $ = id => document.getElementById(id)
const esc = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const picture = 'sora.png'
const photos={lake:'lake.jpg',classic:'classic.jpg',trail:'trail.jpg',mini:'mini.jpg',sip:'sip.jpg',sport:'sport.jpg'}
const photoOf=p=>p?.image||photos[p?.art]||''

const sum = (a,get=x=>x) => a.reduce((s,x)=>s+get(x),0)
const money = (cents,rounded=false) => new Intl.NumberFormat('en-US',{style:'currency',currency:db.currency,maximumFractionDigits:rounded?0:2,minimumFractionDigits:rounded?0:2}).format(cents/100)

const stockOf = p=>sum(Object.values(p.stock))
const product = id=>db.products.find(p=>p.id===id)
const key = (c,s)=>c+':'+s

const tones=[
 ['Sky Blue','#9acff5','none'],['Sage','#9fcbac','hue-rotate(-75deg) saturate(.45)'],
 ['Lilac','#c5acef','hue-rotate(58deg) saturate(.72)'],['Rose','#f1b5c5','hue-rotate(140deg) saturate(.68)'],
 ['Graphite','#485466','grayscale(1) brightness(.44)'],['Peach','#f8ae91','hue-rotate(176deg) saturate(.9)']]

function lineItem(p,c,s,qty){
 return {pid:p.id,name:p.name,cid:c.id,color:c.name,sid:s.id,size:s.name,price:s.price,qty}
}

function variants(p){
 return p.colors.flatMap(c=>p.sizes.map(s=>({p,c,s,k:key(c.id,s.id),qty:p.stock[key(c.id,s.id)]})))
}

const paths={
 home:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
 order:'M4 7h16l1 14H3L4 7z M8 9V6a4 4 0 0 1 8 0v3',
 box:'M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5M12 12v10M7.5 4.5l9 5',
 layers:'M2 7l10-5 10 5-10 5z M2 12l10 5 10-5 M2 17l10 5 10-5',
 people:'M15 21v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2 M8.5 3a4 4 0 1 0 0 8 4 4 0 1 0 0-8 M16 4a3.5 3.5 0 0 1 0 7 M17 14a6 6 0 0 1 5 6v1',
 eye:'M2 12Q6 4.5 12 4.5T22 12Q18 19.5 12 19.5T2 12 M12 9a3 3 0 1 0 0 6 3 3 0 1 0 0-6',
 settings:'M10 2h4l.8 2.4 2.1.9 2.3-1.1 2.3 3.6-1.9 2 .2 3.3 1.7 2.1-2.3 4-2.8-.8-1.8.8L14 22h-4l-.7-2.7-2.1-.9-2.4.8-2.3-4 1.8-2.1V10L2.5 8l2.3-3.8 2.4 1.1 2-.9z M12 8.5a3.5 3.5 0 1 1 0 7 3.5 3.5 0 1 1 0-7',
 plus:'M12 5v14 M5 12h14',down:'M6 9l6 6 6-6',calendar:'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2z M7 3v4 M17 3v4 M3 10h18',
 dollar:'M12 2v20 M17 7c-1-4-11-4-11 1 0 5 12 2 12 8 0 5-11 5-12 1',
 bottle:'M9 2h6v4H9z M10 6v2q-4 2-4 5v7q0 2 2 2h8q2 0 2-2v-7q0-3-4-5V6 M6 13h12 M6 18h12',
 card:'M4 4h16q2 0 2 2v12q0 2-2 2H4q-2 0-2-2V6q0-2 2-2z M2 9h20 M6 15h4',
 up:'M2 17l7-7 4 4 8-9 M15 5h6v6',drop:'M2 7l7 7 4-4 8 9 M15 19h6v-6',
 close:'M6 6l12 12 M6 18L18 6',menu:'M3 5h18 M3 12h18 M3 19h18',
 save:'M12 3v12 M7 10l5 5 5-5 M4 15v4q0 2 2 2h12q2 0 2-2v-4',
 search:'M10 3a7 7 0 1 0 0 14 7 7 0 1 0 0-14 M15 15l6 6',
 edit:'M15 5l4 4 M4 16L17 3a2 2 0 0 1 3 0l1 1a2 2 0 0 1 0 3L8 20l-5 1z',
 store:'M4 11v10h16V11M2 8l2-5h16l2 5q0 6-5 3-3 3-5 0-2 3-5 0-5 3-5-3zM9 21v-6h6v6',
 lock:'M5 10h14v11H5z M8 10V7a4 4 0 1 1 8 0v3 M12 14v3',
 zoom:'M10 3a7 7 0 1 0 0 14 7 7 0 1 0 0-14 M15 15l6 6 M7 10h6 M10 7v6',
 truck:'M2 17V5h12v12H8 M14 9h4l4 5v3h-2 M2 17h2 M14 17h2 M6 15a2 2 0 1 0 0 4 2 2 0 1 0 0-4 M18 15a2 2 0 1 0 0 4 2 2 0 1 0 0-4',
 water:'M12 2Q5 11 5 15a7 7 0 0 0 14 0Q19 11 12 2zM9 15q0 3 3 3'
}
const icon=n=>`<svg class="icon ${n==='down'?'down':''}" aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[n]}"/></svg>`
const brand=()=>`<a class="wordmark" href="#home"><svg viewBox="0 0 34 36" class="mark" aria-hidden="true"><path fill="currentColor" d="M17 0C13 5 2 16 2 22c0 8 7 14 15 14s15-6 15-14C32 15 21 4 17 0Z"/><path fill="none" stroke="white" stroke-linecap="round" stroke-width="2.8" d="M8 22c6-6 11 4 18-2 M10 27c6-4 8 3 14-1"/></svg><span>${esc(db.brand.toLowerCase())}</span></a>`
const btn=(label,fn,ic='',style='')=>`<button class="btn ${style}" type="button" onclick="${fn}">${ic?icon(ic):''}${label}</button>`

const options=(list,val)=>list.map(x=>`<option value="${esc(x)}" ${x===val?'selected':''}>${esc(x)}</option>`).join('')

const empty=text=>`<div class="empty">${text}</div>`

const mini=(p,c)=>`<span class="mini ${photoOf(p)?'custom':''}" aria-hidden="true" style="--tint:${tones[c?.tone||0][1]}36;--pic:url('${photoOf(p)||picture}');--tone:${tones[c?.tone||0][2]}"></span>`
function modal(title,content){
 const dlg=$('modal')
 dlg.innerHTML=`<div class="cardHead"><h2 id="modal-title">${esc(title)}</h2><button type="button" aria-label="Close" class="round" onclick="$('modal').close()">${icon('close')}</button></div><div class="pad stack">${content}</div>`
 if(!dlg.open)dlg.showModal()
 dlg.scrollTop=0
}
