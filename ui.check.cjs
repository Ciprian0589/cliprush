// Catalogul compact, detaliul campaniei, conditionarea trimiterii si pagina de profil.
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict')
const nodes={},get=k=>nodes[k]??={innerHTML:'',textContent:''}
const env={sessionStorage:{},location:{hash:''},setTimeout,clearTimeout,
 document:{querySelector:get,addEventListener(){},querySelectorAll:()=>[]},
 fetch:async()=>({ok:true,status:200,json:async()=>({external:{email:true}})})}
vm.createContext(env)
const run=code=>vm.runInContext(code,env)
run(fs.readFileSync('public/cont.js','utf8'))

const soon=new Date(Date.now()+12*864e5).toISOString()
const base={
 profile:{id:'u1',account_role:'creator',display_name:'Ciprian',created_at:'2026-12-01T00:00:00Z'},
 campaigns:[{id:'c1',title:'Campanie de test',brief:'Brief destul de lung pentru afisare',brand:'NewGen <script>',
  status:'active',budget_bani:1000000,used_bani:250000,base_rate_bani_per_1000:500,ends_at:soon,
  platforms:[{platform:'instagram',rate_bani_per_1000:500,minimum_views:25000,cap_bani:50000}]}],
 clips:[],social:[]}
const show=(fixture,view='campaigns')=>{
 env.fx=JSON.parse(JSON.stringify(fixture))
 run(`data=fx;view=${JSON.stringify(view)};render()`)
 return get('main').innerHTML
}
const openSheet=fixture=>{show(fixture);run("openCampaign('c1')");return get('#sheetBody').innerHTML}

// 1. catalogul e o grila de carduri, nu articole pe toata latimea
let html=show(base)
assert.ok(html.includes('class="cards"'),'catalogul nu e grila')
assert.ok(html.includes('data-open="c1"'),'cardul nu deschide campania')
assert.ok(html.includes('5,00'),'lipseste tariful pe card')
assert.ok(html.includes('12 zile'),'lipsesc zilele ramase')
assert.ok(html.includes('>IG<'),'lipseste platforma pe card')
assert.ok(!html.includes('Brief destul de lung'),'brieful nu trebuie sa apara pe card')
assert.ok(!html.includes('<script>'),'escapare: numele brandului se scurge ca HTML')
// coperta reala inlocuieste degradeul, si apare ca banner in fereastra
const withCover={...base,campaigns:[{...base.campaigns[0],cover_path:'u9/cover-1.jpg'}]}
let cov=show(withCover)
assert.ok(cov.includes('/storage/v1/object/public/covers/u9/cover-1.jpg'),'coperta nu ajunge pe card')
assert.ok(!cov.includes('linear-gradient'),'degradeul nu trebuie folosit cand exista coperta')
assert.ok(!/>N<|>NG</.test(cov),'initialele nu se mai afiseaza peste coperta')
assert.ok(show(base).includes('linear-gradient'),'fara coperta trebuie sa ramana degradeul')
assert.ok(openSheet(withCover).includes('class="banner"'),'lipseste bannerul din fereastra')
console.log('Coperta de campanie OK')
console.log('Catalog OK')

// 2. detaliul arata brieful; fara cont verificat nu se poate trimite
html=openSheet(base)
assert.ok(html.includes('Brief destul de lung'),'fereastra nu arata brieful')
assert.equal(get('#sheetTitle').textContent,'Campanie de test','titlul ferestrei')
assert.ok(!show(base).includes('Brief destul de lung'),'brieful nu trebuie sa ramana in pagina')
assert.ok(html.includes('Conectează un cont social'),'ar trebui sa ceara cont verificat')
assert.ok(!html.includes('Trimite spre verificare'),'nu oferi formularul fara cont verificat')
console.log('Fereastra de campanie OK')

// 3. cu un cont valid apare formularul
const withSocial={...base,social:[{provider:'instagram',display_name:'@ciprian',followers:14419,
 engagement_rate:2.025,expires_at:soon,connected_at:'2026-12-28T21:00:00Z'}]}
html=openSheet(withSocial)
assert.ok(html.includes('Trimite spre verificare'),'formularul lipseste desi contul e verificat')
assert.ok(!html.includes('Conectează un cont social'),'nu mai cere cont, e deja conectat')
// un cont expirat nu conteaza
html=openSheet({...base,social:[{provider:'instagram',display_name:'@x',expires_at:'2020-01-01T00:00:00Z'}]})
assert.ok(html.includes('Conectează un cont social'),'un cont expirat nu trebuie sa dea drept de trimitere')
console.log('Conditionarea trimiterii OK')

// 4. profilul
html=show({...withSocial,clips:[{id:'k1',status:'approved',views:1200,title:'T',platform:'instagram',url:'https://x'},
 {id:'k2',status:'pending',views:null,title:'T2',platform:'instagram',url:'https://y'}]},'profile')
assert.ok(html.includes('class="prof"'),'profilul nu foloseste noul card')
assert.ok(html.includes('>C<'),'lipsesc initialele cand nu e poza')
assert.ok(html.includes('Clipuri trimise'),'lipsesc statisticile')
assert.ok(html.includes('1.200'),'vizualizarile nu sunt insumate si formatate')
assert.ok(html.includes('14.419 followeri'),'lipseste rezumatul contului verificat')
assert.ok(html.includes('id="avatarFile"'),'lipseste campul pentru poza')
assert.ok(html.includes('Salvează profilul'),'lipseste formularul de editare')
assert.ok(!/NaN|undefined/.test(html),'valori goale in profil')
// cu poza si cu date complete
html=show({...withSocial,profile:{...base.profile,avatar_path:'u1/avatar-1.png',bio:'Editor video',city:'București',website:'https://cliprush.ro'}},'profile')
assert.ok(html.includes('/storage/v1/object/public/avatars/u1/avatar-1.png'),'poza nu e servita din storage')
assert.ok(html.includes('Editor video')&&html.includes('București')&&html.includes('cliprush.ro'),'lipsesc informatiile de profil')
// brandul nu are sectiune de conturi sociale
html=show({...base,profile:{...base.profile,account_role:'brand'}},'profile')
assert.ok(!html.includes('Conturi verificate'),'brandul nu are conturi sociale')
console.log('Profil OK')
