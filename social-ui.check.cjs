// Randeaza cardul din Conturi sociale fara dependente externe, ca si check.cjs.
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict')
const nodes={},get=k=>nodes[k]??={innerHTML:'',textContent:''}
const account={provider:'instagram',display_name:'@stancumarius_',
 connected_at:'2026-12-28T21:00:00Z',expires_at:new Date(Date.now()+9e9).toISOString(),
 followers:14419,follows:1815,media_count:15,avg_likes:291.83,avg_comments:0.17,
 engagement_rate:2.025,sampled_posts:12,profile_synced_at:'2026-12-28T21:04:58Z'}
let sent=[]
const env={sessionStorage:{},location:{hash:''},setTimeout,clearTimeout,
 document:{querySelector:get,addEventListener(){},querySelectorAll:()=>[]},
 fetch:async(url,opt={})=>{
  const body=opt.body?JSON.parse(opt.body):{}
  sent.push({url:String(url),action:body.action})
  const data=String(url).includes('/api/social')
   ?(body.action==='list'?{accounts:[account],available:['instagram']}:{ok:true})
   :{external:{email:true}}
  return {ok:true,status:200,json:async()=>data}
 }}
vm.createContext(env)
const run=code=>vm.runInContext(code,env)
run(fs.readFileSync('public/cont.js','utf8'))
;(async()=>{
 run("view='social'")
 await run('loadSocial()')
 const html=get('#connections').innerHTML
 assert.ok(html.includes('14.419'),'followerii nu sunt formatati romaneste: '+html.slice(0,300))
 assert.ok(/2,0\d%/.test(html),'lipseste engagement-ul in procente')
 assert.ok(html.includes('292'),'media aprecierilor nu e rotunjita')
 assert.ok(html.includes('0,2'),'media comentariilor trebuie afisata cu o zecimala')
 assert.ok(html.includes('ultimele 12 postări'),'lipseste nota cu esantionul')
 assert.ok(html.includes('data-refresh="instagram"'),'lipseste butonul de reimprospatare')
 assert.ok(!/NaN|undefined|null/.test(html),'se scurg valori goale in pagina')
 assert.equal(sent.filter(x=>x.action==='list').length,1)

 for(const k of ['followers','follows','media_count','avg_likes','avg_comments','engagement_rate','sampled_posts','profile_synced_at'])account[k]=null
 await run('loadSocial()')
 const empty=get('#connections').innerHTML
 assert.ok(empty.includes('nu au fost preluate'),'lipseste mesajul pentru cont fara cifre')
 assert.ok(!/NaN|undefined|null/.test(empty),'se scurg valori goale cand lipsesc cifrele')

 account.expires_at=new Date(Date.now()-1000).toISOString()
 await run('loadSocial()')
 const expired=get('#connections').innerHTML
 assert.ok(expired.includes('ACCES EXPIRAT'),'starea de acces expirat')
 assert.ok(!expired.includes('data-refresh'),'nu oferi reimprospatare pe un token expirat')
 console.log('Social UI OK')
})()
