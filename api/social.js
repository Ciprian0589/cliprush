'use strict'
const {randomBytes,createCipheriv,createDecipheriv,hkdfSync}=require('node:crypto')
const origin='https://cliprush-nine.vercel.app'
const db='https://wtwuddmneuqmveuzrbmi.supabase.co'
const providers=['instagram','tiktok']
const env=process.env
function config(p){
 const ig=p==='instagram'
 return {ig,id:ig?env.INSTAGRAM_APP_ID:env.TIKTOK_CLIENT_KEY,
 secret:ig?env.INSTAGRAM_APP_SECRET:env.TIKTOK_CLIENT_SECRET,
 redirect:origin+'/api/social/'+(ig?'instagram':'tiktok')}
}
function check(ok,status=400,label=''){if(!ok)throw Object.assign(Error('Invalid request'+(label?' · '+label:'')),{status})}
async function call(url,options={}){
 const r=await fetch(url,{...options,redirect:'error',signal:AbortSignal.timeout(8000)})
 if(!r.ok){
  const body=await r.text().catch(()=>'')
  throw Object.assign(Error('upstream '+r.status+' '+new URL(url).host+new URL(url).pathname+' '+body.slice(0,300)),{status:r.status===409?409:502})
 }
 return r.status===204?null:r.json()
}
function crypt(secret,scope,value,decode=false){
 const key=hkdfSync('sha256',secret,'cliprush-social-v1',scope,32)
 const buf=decode?Buffer.from(value,'base64url'):randomBytes(12)
 const iv=buf.subarray(0,12)
 if(decode){
  const c=createDecipheriv('aes-256-gcm',key,iv)
  c.setAuthTag(buf.subarray(12,28))
  return JSON.parse(Buffer.concat([c.update(buf.subarray(28)),c.final()]).toString())
 }
 const c=createCipheriv('aes-256-gcm',key,iv)
 const data=Buffer.concat([c.update(JSON.stringify(value)),c.final()])
 return Buffer.concat([iv,c.getAuthTag(),data]).toString('base64url')
}
const rest=(path,method='GET',body)=>call(db+'/rest/v1/'+path,{method,headers:{
 apikey:env.SUPABASE_SECRET_KEY,'Content-Type':'application/json',
 Prefer:method==='POST'?'resolution=merge-duplicates,return=representation':'return=minimal'
},body:body?JSON.stringify(body):undefined})
async function creator(uid){
 check(/^[a-f0-9-]{36}$/i.test(uid),403,'uid')
 const rows=await rest('profiles?select=account_role&id=eq.'+uid)
 check(rows[0]?.account_role==='creator',403,'rol='+(rows[0]?.account_role??'lipsa'))
}
const bearer=t=>({headers:{Authorization:'Bearer '+t}})
// Imbogatirea profilului nu trebuie sa blocheze conectarea: daca pica, logam si mergem mai departe.
async function soft(fn){try{return await fn()}catch(e){console.error('[social] optional',(e&&e.message)||e);return null}}
function summarize(me,posts){
 const num=v=>Number.isFinite(Number(v))&&Number(v)>=0?Math.trunc(Number(v)):null
 const recent=(Array.isArray(posts)?posts:[]).filter(x=>x&&Number.isFinite(Number(x.like_count))).slice(0,12)
 const n=recent.length
 const mean=k=>n?recent.reduce((t,x)=>t+Number(x[k]||0),0)/n:null
 const likes=mean('like_count'),comments=mean('comments_count')
 const followers=num(me&&me.followers_count)
 // Meta nu da niciodata engagement calculat. Aprecieri plus comentarii, raportat la followeri, in procente.
 const rate=n&&followers?Math.min(999.999,100*(likes+comments)/followers):null
 const round=(v,d)=>v===null?null:Number(v.toFixed(d))
 return {account_type:(me&&me.account_type)||null,avatar_url:(me&&me.profile_picture_url)||null,
  followers,follows:num(me&&me.follows_count),media_count:num(me&&me.media_count),
  avg_likes:round(likes,2),avg_comments:round(comments,2),engagement_rate:round(rate,3),sampled_posts:n}
}
const history=x=>({followers:x.followers,follows:x.follows,media_count:x.media_count,
 avg_likes:x.avg_likes,avg_comments:x.avg_comments,engagement_rate:x.engagement_rate,sampled_posts:x.sampled_posts})
async function snapshot(c,token){
 if(!c.ig){
  const info=await soft(()=>call('https://open.tiktokapis.com/v2/user/info/?fields=open_id,display_name,avatar_url,follower_count,following_count,likes_count,video_count',bearer(token)))
  const u=(info&&info.data&&info.data.user)||null
  return u?summarize({followers_count:u.follower_count,follows_count:u.following_count,media_count:u.video_count,profile_picture_url:u.avatar_url},[]):null
 }
 const me=await soft(()=>call('https://graph.instagram.com/me?fields=account_type,profile_picture_url,followers_count,follows_count,media_count',bearer(token)))
 const media=await soft(()=>call('https://graph.instagram.com/me/media?limit=25&fields=id,media_type,timestamp,like_count,comments_count',bearer(token)))
 return me||media?summarize(me||{},(media&&media.data)||[]):null
}
async function store(uid,p,stats){
 await rest('social_connections?creator_id=eq.'+uid+'&provider=eq.'+p,'PATCH',{...stats,profile_synced_at:new Date().toISOString()})
 await soft(()=>rest('social_profile_snapshots','POST',{creator_id:uid,provider:p,...history(stats)}))
}
async function exchange(c,code){
 const common={client_secret:c.secret,grant_type:'authorization_code',code,redirect_uri:c.redirect}
 if(c.ig){
  const form=new FormData()
  for(const [k,v] of Object.entries({...common,client_id:c.id}))form.append(k,v)
  const short=await call('https://api.instagram.com/oauth/access_token',{method:'POST',body:form})
  check(short.access_token,502,'ig-token-scurt')
  const result=await call('https://graph.instagram.com/access_token?'+new URLSearchParams({
   grant_type:'ig_exchange_token',client_secret:c.secret,access_token:short.access_token}))
  check(result.access_token,502,'ig-token-lung')
  const me=await call('https://graph.instagram.com/me?fields=id,username',{headers:{Authorization:'Bearer '+result.access_token}})
  return {id:me.id,name:me.username&&'@'+me.username,result}
 }
 const result=await call('https://open.tiktokapis.com/v2/oauth/token/',{method:'POST',
  body:new URLSearchParams({...common,client_key:c.id})})
 check(result.access_token&&result.open_id,502)
 const info=await call('https://open.tiktokapis.com/v2/user/info/?fields=open_id,display_name',{
  headers:{Authorization:'Bearer '+result.access_token}})
 const me=info.data?.user
 check(me?.open_id===result.open_id,502)
 return {id:me.open_id,name:me.display_name,result}
}
module.exports=async function social(req,res){
 res.setHeader('Cache-Control','private, no-store')
 res.setHeader('Referrer-Policy','no-referrer')
 const callback=req.method==='GET'
 const finish=status=>{res.writeHead(303,{Location:'/cont.html#social-'+status});res.end()}
 const cookie=(p,v,ttl)=>res.setHeader('Set-Cookie','__Host-cr-'+p+'='+v+'; Max-Age='+ttl+'; Path=/; Secure; HttpOnly; SameSite=Lax')
 try{
  check(req.headers.host===new URL(origin).host,403,'host='+req.headers.host)
  check(callback||req.method==='POST',405,'metoda')
  const route=req.url.split('?')[0]
  const p=callback?(providers.find(x=>route==='/api/social/'+x)||req.query.provider):req.body?.provider
  const valid=providers.includes(p)
  const c=config(p)
  if(callback){
   check(valid&&c.id&&c.secret&&env.SUPABASE_SECRET_KEY,400,'config valid='+valid+' id='+!!c.id+' secret='+!!c.secret+' supabase='+!!env.SUPABASE_SECRET_KEY)
   const raw=(req.headers.cookie||'').split(/; */).find(x=>x.startsWith('__Host-cr-'+p+'='))?.split('=')[1]
   check(raw,400,'cookie lipsa')
   const s=crypt(c.secret,'state:'+p,raw,true)
   check(s.exp>Date.now(),400,'state expirat')
   check(s.nonce===req.query.state,400,'state nepotrivit')
   cookie(p,'',0)
   if(req.query.error)return finish('cancel')
   check(typeof req.query.code==='string'&&req.query.code.length>0,400,'cod lipsa')
   await creator(s.uid)
   const {id,name,result}=await exchange(c,req.query.code)
   check(typeof id==='string'&&id&&typeof name==='string'&&name&&Number(result.expires_in)>0,502,'campuri id='+!!id+' nume='+!!name+' expira='+result.expires_in)
   const credentials=crypt(c.secret,'tokens:'+p+':'+s.uid+':'+id,{access:result.access_token,refresh:result.refresh_token,scope:result.scope})
   await rest('social_connections?on_conflict=creator_id,provider&select=provider','POST',{
    creator_id:s.uid,provider:p,external_id:id,display_name:name,credentials,
    expires_at:new Date(Date.now()+result.expires_in*1000).toISOString(),connected_at:new Date().toISOString()})
   const stats=await snapshot(c,result.access_token)
   if(stats)await soft(()=>store(s.uid,p,stats))
   return finish('ok')
  }
  check(req.headers.origin===origin&&req.headers['content-type']?.startsWith('application/json'),403)
  check(/^Bearer [\w.-]+$/.test(req.headers.authorization||''),401)
  check(env.SUPABASE_SECRET_KEY,503)
  const auth=await fetch(db+'/auth/v1/user',{headers:{apikey:env.SUPABASE_SECRET_KEY,Authorization:req.headers.authorization},signal:AbortSignal.timeout(8000),redirect:'error'})
  check(auth.ok,auth.status===401||auth.status===403?401:502)
  const {id:uid}=await auth.json()
  await creator(uid)
  const path='social_connections?creator_id=eq.'+uid
  const {action}=req.body
  if(action==='list'){
   const accounts=await rest(path+'&select=provider,display_name,connected_at,expires_at,account_type,avatar_url,followers,follows,media_count,avg_likes,avg_comments,engagement_rate,sampled_posts,profile_synced_at')
   return res.json({accounts,available:providers.filter(x=>config(x).id&&config(x).secret)})
  }
  check(valid)
  if(action==='disconnect'){
   cookie(p,'',0)
   await rest(path+'&provider=eq.'+p,'DELETE')
   return res.json({ok:true})
  }
  if(action==='refresh'){
   check(c.secret,503,'config')
   const rows=await rest(path+'&provider=eq.'+p+'&select=external_id,credentials,expires_at')
   const row=rows&&rows[0]
   check(row,404,'conexiune inexistenta')
   check(Date.parse(row.expires_at)>Date.now(),409,'token expirat')
   const tok=crypt(c.secret,'tokens:'+p+':'+uid+':'+row.external_id,row.credentials,true)
   const stats=await snapshot(c,tok.access)
   check(stats,502,'profil indisponibil')
   await store(uid,p,stats)
   return res.json({ok:true,...stats})
  }
  check(action==='start')
  check(c.id&&c.secret,503)
  const nonce=randomBytes(32).toString('base64url')
  cookie(p,crypt(c.secret,'state:'+p,{uid,nonce,exp:Date.now()+600000}),600)
  const params=new URLSearchParams({response_type:'code',redirect_uri:c.redirect,state:nonce,...(c.ig?
   {client_id:c.id,scope:'instagram_business_basic',enable_fb_login:'0',force_authentication:'1'}:
   {client_key:c.id,scope:'user.info.basic'})})
  return res.json({url:(c.ig?'https://www.instagram.com/oauth/authorize?':'https://www.tiktok.com/v2/auth/authorize/?')+params})
 }catch(e){
  console.error('[social]',req.method,req.url.split('?')[0],'status='+(e&&e.status),(e&&e.message)||e,(e&&e.cause&&e.cause.message)||'')
  if(callback)return finish(e.status===409?'duplicate':'error')
  res.status(e.status||502).json({error:'social_unavailable'})
 }
}
