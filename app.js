'use strict'
const sharedKey='flow45-pages-v1/'
const orderPrefix=sharedKey+'order/'
const sameSite=!cloudOn&&previewOrigin===location.origin&&/^https?:$/.test(location.protocol)
let db=cloudOn?structuredClone(catalog):readCatalog(),arg,paired=false,waiting=null,queuedId=null
const openerWindow=!cloudOn&&location.hash==='#linked'?window.opener:null
let pairingTimer
function readCatalog(){
 const fallback=bySize(structuredClone(catalog))
 if(!sameSite)return fallback
 try{
  const current=JSON.parse(localStorage.getItem(sharedKey+'catalog'))||fallback
  if(!Array.isArray(current.products))return fallback
  bySize(current)
  // Reserve items in this browser until the dashboard processes the order.
  for(const k of Object.keys(localStorage).filter(k=>k.startsWith(orderPrefix))){
   for(const line of JSON.parse(localStorage.getItem(k)).items){
    const p=current.products.find(p=>p.id===line.pid)
    const variant=line.sid
    if(p&&p.stock[variant]!=null&&Number.isSafeInteger(line.qty)&&line.qty>0)
     p.stock[variant]=Math.max(0,p.stock[variant]-line.qty)
   }
  }
  return current
 }catch{return fallback}
}
window.addEventListener('storage',event=>{
 if(!sameSite||!event.key?.startsWith(sharedKey)||waiting)return
 if(event.key===sharedKey+'result'&&event.newValue){
  const result=JSON.parse(event.newValue)
  if(queuedId===result.id&&$('modal').open&&$('modal-title').textContent==='Test order saved'){
   queuedId=null
   db=readCatalog()
   if(result.error)modal('Test order declined','<p>'+esc(result.error)+'</p>')
   else if(!bag.length)receipt(result.orderId)
  }
  return
 }
 if(paired&&openerWindow&&!openerWindow.closed)return
 const review=$('modal').open&&['Your bag','Checkout','Payment declined'].includes($('modal-title').textContent)
 db=readCatalog()
 initPreview(arg)
 showPreview()
 if(review)cart()
})
function navigateStore(){
 if($('modal').open)$('modal').close()
 const [route,id]=location.hash.slice(1).split('/')
 arg=route==='products'?'all':route==='product'?id:route==='preview'?id:undefined
 initPreview(arg)
 showPreview()
 window.scrollTo(0,0)
}
function receipt(id,queued=false){
 bag=[]
 initPreview(arg)
 showPreview()
 modal(id?'Test order #'+id+' received':queued?'Test order saved':'Test complete',
  '<div class="paidDemo">Simulated payment approved'+(id?' · F45-'+esc(id):'')+'</div><p>'+(id?'The linked test inventory was updated.':queued?'Saved in this browser for the demo store to process when its dashboard opens.':'This order was simulated in this tab only.')+' No payment or shipment was made.</p>'+
  btn('Keep shopping',"$('modal').close()",'','blue'))
}
let checkoutSignature=''
function signature(){return JSON.stringify([db.currency,bag])}
function checkout(){
 if(!bag.length||waiting)return
 checkoutSignature=signature()
 const total=money(sum(bag,i=>i.qty*i.price))
 modal('Checkout',`<div class="flowSummary">
 ${bag.map(it=>`<div><span>${esc(it.name)} × ${it.qty}</span><b>${money(it.price*it.qty)}</b></div>`).join('')}
 <div><strong>Total (${db.currency})</strong><strong>${total}</strong></div></div>
 <fieldset class="demoCards"><legend>Choose a test card</legend>
 <label><input name="testCard" type="radio" value="approve" checked>Demo card •••• 4242 <small>Approve</small></label>
 <label><input name="testCard" type="radio" value="decline" id="declineCard">Demo card •••• 0002 <small>Decline</small></label></fieldset>
 <p class="sub">Simulation only. No real card details, charge or delivery.</p>
 ${btn('Simulate payment · '+total,'simulatePayment()','','blue')}${btn('Back to bag','cart()')}`)
}
function simulatePayment(){
 if(waiting||!bag.length||checkoutSignature!==signature()){cart();return}
 if($('declineCard').checked){
  modal('Payment declined','<p>The test card was declined. Your bag is saved and no order was placed.</p>'+btn('Try another card','checkout()','','blue')+btn('Back to bag','cart()'))
  return
 }
 testOrder()
}
function testOrder(){
 if(waiting||!bag.length)return
 const request={type:'test-order',payment:'demo-approved',id:Date.now()+'-'+crypto.randomUUID(),currency:db.currency,items:bag.map(({pid,sid,price,qty})=>({pid,sid,price,qty}))}
 if(cloudOn){checkoutCloud(request);return}
 if(!paired||openerWindow?.closed){
  if(sameSite){
   try{localStorage.setItem(orderPrefix+request.id,JSON.stringify(request))}
   catch{modal('Test order not saved','<p>Allow browser storage or clear some space to sync test orders.</p>');return}
   queuedId=request.id
   db=readCatalog()
   receipt(null,true)
   return
  }
  for(const line of bag)product(line.pid).stock[line.sid]-=line.qty
  receipt()
  return
 }
 if(!openerWindow||openerWindow.closed){
  modal('Preview disconnected','<p>Reopen the shop from the original tab to submit a linked test order.</p>')
  return
 }
 const id=request.id
 const timer=setTimeout(()=>{
  if(waiting?.id===id){
   waiting=null
   modal('Connection interrupted','<p>Check the original tab for confirmation before trying again.</p>')
  }
 },8000)
 waiting={id,timer}
 modal('Processing demo payment','<p>Checking inventory…</p>')
 openerWindow.postMessage(request,previewOrigin)
}
window.addEventListener('message',event=>{
 if(!openerWindow||event.source!==openerWindow||event.origin!==previewOrigin)return
 const msg=event.data
 if(!msg||!Array.isArray(msg.catalog?.products))return
 if(msg.type==='result'&&waiting?.id===msg.id&&waiting){
  clearTimeout(waiting.timer)
  waiting=null
  db=bySize(msg.catalog)
  if(msg.orderId){receipt(msg.orderId);return}
  initPreview(arg);showPreview()
  modal('Order not saved',`<p>${esc(msg.error)}</p>`+btn('Review bag','cart()','','blue'))
 }else if(msg.type==='catalog'&&!waiting){
  clearTimeout(pairingTimer)
  paired=true
  db=bySize(msg.catalog)
  if($('modal').open)$('modal').close()
  initPreview(arg)
  showPreview()
 }
})
window.addEventListener('hashchange',navigateStore)
if(cloudOn){
 refreshStore(true)
 window.addEventListener('focus',()=>refreshStore())
 setInterval(()=>refreshStore(),20000)
}else navigateStore()
if(openerWindow&&previewOrigin&&previewOrigin!=='null'){
 openerWindow.postMessage({type:'ready'},previewOrigin)
 pairingTimer=setTimeout(()=>{if(!paired)modal('Standalone preview','<p>No linked tab was found. This page is using the saved catalog.</p>')},6500)
}
