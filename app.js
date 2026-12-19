'use strict'
const sharedKey='sora-pages-v1/'
const orderPrefix=sharedKey+'order/'
const sameSite=previewOrigin===location.origin&&/^https?:$/.test(location.protocol)
let db=readCatalog(),arg,paired=false,waiting=null,queuedId=null
const openerWindow=location.hash==='#linked'?window.opener:null
let pairingTimer
function readCatalog(){
 const fallback=structuredClone(catalog)
 if(!sameSite)return fallback
 try{
  const current=JSON.parse(localStorage.getItem(sharedKey+'catalog'))||fallback
  if(!Array.isArray(current.products))return fallback
  // Reserve items in this browser until the dashboard processes the order.
  for(const k of Object.keys(localStorage).filter(k=>k.startsWith(orderPrefix))){
   for(const line of JSON.parse(localStorage.getItem(k)).items){
    const p=current.products.find(p=>p.id===line.pid)
    const variant=key(line.cid,line.sid)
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
   else receipt(result.orderId)
  }
  return
 }
 if(paired&&openerWindow&&!openerWindow.closed)return
 const review=$('modal').open&&$('modal-title').textContent==='Your bag'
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
  '<p>'+(id?'The linked test inventory was updated.':queued?'Saved in this browser for the demo store to process when its dashboard opens.':'This order was simulated in this tab only.')+' No payment or shipment was made.</p>'+
  btn('Keep shopping',"$('modal').close()",'','blue'))
}
function testOrder(){
 if(waiting||!bag.length)return
 const request={type:'test-order',id:Date.now()+'-'+crypto.randomUUID(),currency:db.currency,items:bag.map(({pid,cid,sid,price,qty})=>({pid,cid,sid,price,qty}))}
 if(!paired||openerWindow?.closed){
  if(sameSite){
   try{localStorage.setItem(orderPrefix+request.id,JSON.stringify(request))}
   catch{modal('Test order not saved','<p>Allow browser storage or clear some space to sync test orders.</p>');return}
   queuedId=request.id
   db=readCatalog()
   receipt(null,true)
   return
  }
  for(const line of bag)product(line.pid).stock[key(line.cid,line.sid)]-=line.qty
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
 modal('Sending test order','<p>Checking inventory…</p>')
 openerWindow.postMessage(request,previewOrigin)
}
window.addEventListener('message',event=>{
 if(!openerWindow||event.source!==openerWindow||event.origin!==previewOrigin)return
 const msg=event.data
 if(!msg||!Array.isArray(msg.catalog?.products))return
 if(msg.type==='result'&&waiting?.id===msg.id&&waiting){
  clearTimeout(waiting.timer)
  waiting=null
  db=msg.catalog
  if(msg.orderId){receipt(msg.orderId);return}
  initPreview(arg);showPreview()
  modal('Order not saved',`<p>${esc(msg.error)}</p>`+btn('Review bag','cart()','','blue'))
 }else if(msg.type==='catalog'&&!waiting){
  clearTimeout(pairingTimer)
  paired=true
  db=msg.catalog
  if($('modal').open)$('modal').close()
  initPreview(arg)
  showPreview()
 }
})
window.addEventListener('hashchange',navigateStore)
navigateStore()
if(openerWindow&&previewOrigin&&previewOrigin!=='null'){
 openerWindow.postMessage({type:'ready'},previewOrigin)
 pairingTimer=setTimeout(()=>{if(!paired)modal('Standalone preview','<p>No linked tab was found. This page is using the saved catalog.</p>')},6500)
}
