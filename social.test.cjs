const handler=require('./api/social'),assert=require('node:assert/strict')
Object.assign(process.env,{INSTAGRAM_APP_ID:'1',INSTAGRAM_APP_SECRET:'test',TIKTOK_CLIENT_KEY:'tt',TIKTOK_CLIENT_SECRET:'test2',SUPABASE_SECRET_KEY:'test3'})
let row,role='creator'
global.fetch=async (url,opt)=>{
 let data
 if(url.includes('auth/v1/user'))data={id:'12345678-1234-1234-1234-123456789012'}
 else if(url.includes('/profiles?'))data=[{account_role:role}]
 else if(url.includes('social_connections')){
  if(opt.method==='POST')row=JSON.parse(opt.body)
  if(opt.method==='DELETE')row=null
  data=[]
 }else if(url.includes('/me?'))data={id:'123',username:'ig'}
 else if(url.includes('/user/info/'))data={data:{user:{open_id:'456',display_name:'TT'}}}
 else data={access_token:'token_specimen',refresh_token:'refresh_specimen',expires_in:3600,open_id:'456'}
 return Response.json(data)
}
async function run(provider,action,query,cookie){
 const host='cliprush-nine.vercel.app'
 const res={setHeader(k,v){this[k]=v},status(x){this.code=x;return this},json(x){this.data=x},writeHead(s,h){this.next=h.Location},end(){}}
 await handler({method:query?'GET':'POST',url:'/api/social',headers:{host,origin:'https://'+host,authorization:'Bearer test','content-type':'application/json',cookie},query:{provider,...query},body:{action,provider}},res)
 return res
}
;(async()=>{
 for(const p of ['instagram','tiktok']){
  const start=await run(p,'start'), url=new URL(start.data.url),state=url.searchParams.get('state'),cookie=start['Set-Cookie'].split(';')[0]
  assert(cookie&&!cookie.includes(state))
  assert.equal((await run(p,null,{state:'bad',code:'x'},cookie)).next,'/cont.html#social-error')
  assert.equal((await run(p,null,{state,error:'denied'},cookie)).next,'/cont.html#social-cancel')
  assert.equal((await run(p,null,{state,code:'x'},cookie)).next,'/cont.html#social-ok')
  assert.equal(row.provider,p);assert(!JSON.stringify(row).includes('specimen'))
  await run(p,'disconnect');assert.equal(row,null)
  console.log(p,url.searchParams.get('redirect_uri'),'OK')
 }
 role='brand';assert.equal((await run('instagram','start')).code,403)
})()
