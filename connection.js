// Preview messages are accepted only from the original window at this exact origin.
// For a separate seller hostname, replace location.origin with 'https://admin.example.com'.
// Use the protocol and hostname (and port, if any), with no path or trailing slash.
const previewOrigin = location.origin

// Only publishable project settings go here. Offline backups always stay local.
const cloudProject='https://pmvgiqglsodmmelgsewr.supabase.co'
const publishableKey='sb_publishable_j_4AME-RddReaqpX3Okq2Q_N5sY2dFf'
const cloudOn=!!cloudProject && (typeof snapshot==='undefined'||!snapshot) && location.protocol==='https:'
async function flowRpc(op,payload={}){
 if(!cloudOn||!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(cloudProject)||!publishableKey.startsWith('sb_publishable_'))throw Error('config')
 const res=await fetch(cloudProject+'/rest/v1/rpc/flow45_api',{
  method:'POST',cache:'no-store',credentials:'omit',redirect:'error',signal:AbortSignal.timeout(20000),
  headers:{apikey:publishableKey,'Content-Type':'application/json'},
  body:JSON.stringify({op,payload})
 })
 const data=await res.json()
 if(!res.ok)throw Error(data.message||'cloud_error')
 return data
}


let shopLoading=false,previousRequest=null
async function refreshStore(first=false){
 if(shopLoading||waiting||document.hidden&&!first||$('modal').open&&!first)return
 shopLoading=true
 try{
  const fresh=await flowRpc('catalog')
  if(waiting||$('modal').open&&!first)return
  if(first||JSON.stringify(fresh)!==JSON.stringify(db)){
   const size=selected?.sizes[si]?.id
   db=fresh
   if(first)navigateStore()
   else{
    initPreview(arg)
    const pos=selected?.sizes.findIndex(s=>s.id===size)
    if(pos>=0)si=pos
    showPreview()
   }
  }
 }catch{
  if(first)$('app').innerHTML='<main class="pad stack"><h1>Flow45°</h1><p>The store is temporarily unavailable.</p><button class="btn" onclick="location.reload()">Try again</button></main>'
 }finally{shopLoading=false}
}
async function checkoutCloud(request){
 if(waiting||!request)return
 const {id}=request
 previousRequest=request
 waiting={id}
 modal('Placing order','<p>Checking inventory…</p>')
 try{
  const result=await flowRpc('checkout',request)
  previousRequest=null
  for(const line of request.items){
   const product=db.products.find(p=>p.id===line.pid)
   if(product)product.stock[line.sid]=Math.max(0,product.stock[line.sid]-line.qty)
  }
  const unchanged=checkoutSignature===signature()
  const keep=unchanged?[]:bag
  receipt(result.orderId)
  if(!unchanged){bag=keep;initPreview(arg);showPreview()}
 }catch(err){
  if(['insufficient_stock','listing_changed','invalid_order','invalid_quantity'].includes(err.message)){
   previousRequest=null
   modal('Order not placed','<p>Stock or prices changed. Please check your bag again.</p>'+btn('Review bag','reviewCloudBag()','','blue'))
  }else retryOrder()
 }finally{waiting=null}
}
function retryOrder(){
 modal('Check order status','<p>We could not confirm the last order. Retry to check it without placing a duplicate.</p>'+btn('Retry','checkoutCloud(previousRequest)','','blue'))
}
async function reviewCloudBag(){
 $('modal').close()
 await refreshStore()
 cart()
}
