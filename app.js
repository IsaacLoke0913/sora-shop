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
  if(queuedId===result.id&&$('modal').open&&$('modal-title').textContent==='Order saved'){
   queuedId=null
   db=readCatalog()
   if(result.error)modal('Order declined','<p>'+esc(result.error)+'</p>')
   else if(!bag.length)receipt(result.orderId)
  }
  return
 }
 if(paired&&openerWindow&&!openerWindow.closed)return
 const review=$('modal').open&&['Your bag','Checkout','Confirm card payment'].includes($('modal-title').textContent)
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
let checkoutSignature='',method='cod',orderTotal=''
function signature(){return JSON.stringify([db.currency,bag])}
function receipt(id,queued=false){
 bag=[]
 initPreview(arg)
 showPreview()
 const cod=method==='cod'
 modal(id?'Order #'+id+' received':queued?'Order saved':'Order received',
  '<div class="paymentResult">'+(queued?'Awaiting confirmation':cod?'Cash on delivery · '+orderTotal+' due':'Bank card •••• 4242 · '+orderTotal+' approved')+'</div>'+
  '<p class="sub">No money will be collected and no parcel will be sent.</p>'+
  btn('Keep shopping',"$('modal').close()",'','blue'))
}
function checkout(){
 if(waiting)return
 if(cloudOn&&previousRequest){retryOrder();return}
 if(!bag.length)return
 checkoutSignature=signature()
 orderTotal=money(sum(bag,i=>i.qty*i.price))
 modal('Checkout',`<div class="flowSummary">
 ${bag.map(it=>`<div><span>${esc(it.name)} · ${esc(it.size)} × ${it.qty}</span><b>${money(it.price*it.qty)}</b></div>`).join('')}
 <div><strong>Total (${db.currency})</strong><strong>${orderTotal}</strong></div></div>
 <fieldset class="paymentMethods" onchange="chooseMethod(event.target.value)"><legend>Payment method</legend>
 <label><input name="method" type="radio" value="cod" ${method==='cod'?'checked':''}>Cash on delivery <small>COD</small></label>
 <label><input name="method" type="radio" value="card" ${method==='card'?'checked':''}>Debit or credit card <small>•••• 4242</small></label></fieldset>
 <p id="paymentHint"></p>
 <p class="sub">No money will be collected and no parcel will be sent.</p>
 <button id="continueOrder" class="btn blue" type="button" onclick="reviewPayment()"></button>${btn('Back to bag','cart()')}`)
 chooseMethod(method)
}
function chooseMethod(value){
 method=value
 $('paymentHint').textContent=value==='cod'?'The full amount is due on delivery.':'Review your virtual card before confirming.'
 $('continueOrder').textContent=value==='cod'?'Place order · '+orderTotal:'Review card payment'
}
function reviewPayment(){
 if(method==='cod'){submitOrder();return}
 modal('Confirm card payment',`<div class="virtualCard"><strong>Flow45°</strong><span>Virtual card</span><b>•••• &nbsp; •••• &nbsp; •••• &nbsp; 4242</b></div>
 <div class="flowSummary"><div><span>Merchant</span><b>Flow45°</b></div><div><strong>Total</strong><strong>${orderTotal}</strong></div></div>
 <p class="sub">This virtual card will not charge a bank account or trigger delivery.</p>
 ${btn('Confirm payment · '+orderTotal,'submitOrder()','','blue')}${btn('Change payment method','checkout()')}`)
}
function submitOrder(){
 if(waiting||!bag.length)return
 if(checkoutSignature!==signature()){cart();return}
 const request={type:'test-order',payment:method,id:crypto.randomUUID(),currency:db.currency,items:bag.map(({pid,sid,price,qty})=>({pid,sid,price,qty}))}
 if(cloudOn){checkoutCloud(request);return}
 if(!paired||openerWindow?.closed){
  if(sameSite){
   try{localStorage.setItem(orderPrefix+request.id,JSON.stringify(request))}
   catch{modal('Order not saved','<p>Allow browser storage or clear some space to sync orders.</p>');return}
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
  modal('Preview disconnected','<p>Reopen the shop from the original tab to submit a linked order.</p>')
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
 modal('Placing order','<p>Checking inventory…</p>')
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
