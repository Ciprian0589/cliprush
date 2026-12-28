// Verifica imbogatirea profilului: cifre de la Instagram, calculul engagement-ului,
// scrierea istoricului si actiunea de reimprospatare.
const handler=require('./api/social'),assert=require('node:assert/strict')
Object.assign(process.env,{INSTAGRAM_APP_ID:'1',INSTAGRAM_APP_SECRET:'test',SUPABASE_SECRET_KEY:'k'})
const UID='12345678-1234-1234-1234-123456789012'
let connection=null, snapshots=[]
const media={data:[
 {id:'1',like_count:400,comments_count:10},
 {id:'2',like_count:500,comments_count:20},
 {id:'3',like_count:600,comments_count:30},
 {id:'4',media_type:'IMAGE'}]}          // fara like_count: nu intra in medie
global.fetch=async(url,opt={})=>{
 const m=opt.method||'GET'
 if(url.includes('auth/v1/user'))return Response.json({id:UID})
 if(url.includes('/profiles?'))return Response.json([{account_role:'creator'}])
 if(url.includes('social_profile_snapshots')){snapshots.push(JSON.parse(opt.body));return Response.json([])}
 if(url.includes('social_connections')){
  if(m==='POST')connection=JSON.parse(opt.body)
  if(m==='PATCH')Object.assign(connection,JSON.parse(opt.body))
  return Response.json(connection?[connection]:[])
 }
 if(url.includes('/me/media'))return Response.json(media)
 if(url.includes('/me?fields=account_type'))return Response.json(
  {account_type:'BUSINESS',profile_picture_url:'https://cdn.test/p.jpg',followers_count:16000,follows_count:300,media_count:120})
 if(url.includes('/me?'))return Response.json({id:'IG123',username:'stancumarius_'})
 return Response.json({access_token:'tok_specimen',expires_in:5183944})
}
const host='cliprush-nine.vercel.app'
async function run(action,query,cookie){
 const res={setHeader(k,v){this[k]=v},status(x){this.code=x;return this},json(x){this.data=x},writeHead(s,h){this.next=h.Location},end(){}}
 await handler({method:query?'GET':'POST',url:query?'/api/social/instagram':'/api/social',
  headers:{host,origin:'https://'+host,authorization:'Bearer t','content-type':'application/json',cookie},
  query:{provider:'instagram',...query},body:{action,provider:'instagram'}},res)
 return res
}
;(async()=>{
 const start=await run('start')
 const state=new URL(start.data.url).searchParams.get('state')
 const cookie=start['Set-Cookie'].split(';')[0]
 assert.equal((await run(null,{state,code:'x'},cookie)).next,'/cont.html#social-ok','conectarea a esuat')

 assert.equal(connection.followers,16000,'followeri')
 assert.equal(connection.follows,300)
 assert.equal(connection.media_count,120)
 assert.equal(connection.avg_likes,500,'media aprecierilor')
 assert.equal(connection.avg_comments,20,'media comentariilor')
 assert.equal(connection.engagement_rate,3.25,'engagement: 100*(500+20)/16000')
 assert.equal(connection.sampled_posts,3,'postarea fara like_count trebuie ignorata')
 assert.equal(connection.account_type,'BUSINESS')
 assert.ok(connection.profile_synced_at)
 console.log('Profil la conectare OK ·',connection.followers,'followeri ·',connection.engagement_rate+'% engagement')

 assert.equal(snapshots.length,1,'trebuie scris un instantaneu')
 assert.equal(snapshots[0].followers,16000)
 assert.equal(snapshots[0].creator_id,UID)
 for(const k of ['account_type','avatar_url','credentials','external_id'])
  assert.ok(!(k in snapshots[0]),'istoricul nu trebuie sa contina '+k)
 assert.ok(!JSON.stringify(snapshots).includes('specimen'),'tokenul nu are ce cauta in istoric')
 console.log('Istoric OK · doar cifre, fara token')

 media.data[0].like_count=1000                       // contul creste intre doua citiri
 const refreshed=await run('refresh')
 assert.equal(refreshed.data.ok,true,'reimprospatarea a esuat: '+JSON.stringify(refreshed.data))
 assert.equal(refreshed.data.avg_likes,700,'media noua: (1000+500+600)/3')
 assert.equal(snapshots.length,2,'reimprospatarea trebuie sa adauge in istoric')
 assert.equal(connection.avg_likes,700,'conexiunea trebuie actualizata')
 console.log('Reimprospatare OK · serie temporala cu',snapshots.length,'puncte')

 const list=await run('list')
 assert.ok('engagement_rate' in list.data.accounts[0],'lista trebuie sa includa cifrele')
 console.log('Lista OK')
})()
