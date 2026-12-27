'use strict'
const api='https://wtwuddmneuqmveuzrbmi.supabase.co',key='sb_publishable_2TuDALYqU7x3nThXOTHVPw_CwQ1Mp3-'
const $=q=>document.querySelector(q), main=$('main'),nav=$('nav'),notice=$('output')
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const money=n=>(n/100).toLocaleString('ro-RO',{style:'currency',currency:'RON'})
const net={instagram:'Instagram',tiktok:'TikTok',facebook:'Facebook'}
const labels={creator:'Creator',admin:'Administrator',brand:'Brand',active:'Activă',paused:'În pauză',closed:'Încheiată',pending:'În verificare',approved:'Aprobat',rejected:'Respins',review:'În analiză',archived:'Arhivat'}
let data,view='campaigns',busy=false,timer,token=sessionStorage.crSession,brand=location.hash==='#brand'
if(location.hash.includes('access_token=')||location.hash.includes('error='))history.replaceState(null,'','cont.html')
function msg(s){notice.hidden=false;notice.textContent=s;clearTimeout(timer);timer=setTimeout(()=>notice.hidden=true,7000)}
function clear(){delete sessionStorage.crSession;token=null;data=null;nav.innerHTML='';view='campaigns';login()}
async function request(path,obj,auth=false){
 const response=await fetch(api+path,{method:'POST',headers:{apikey:key,'Content-Type':'application/json',...(auth?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(obj)})
 const d=await response.json().catch(()=>({}))
 if(!response.ok){
 if(auth&&response.status===401){clear();throw Error('Sesiunea a expirat. Intră din nou în cont.')}
 throw Error(d.code==='23505'?'Acest clip sau profil există deja.':d.code==='P0001'?d.message:response.status===429?'Prea multe cereri. Încearcă mai târziu.':d.error_code==='email_not_confirmed'?'Confirmă adresa din mesajul primit.':d.error_code==='invalid_credentials'?'E-mail sau parolă incorectă.':d.error_code==='email_address_not_authorized'?'Înscrierile externe nu sunt încă disponibile.':auth?'Operațiunea nu a putut fi salvată. Verifică informațiile.':'Nu am putut valida contul. Verifică datele și încearcă din nou.')}
 return d
}
async function rpc(action_name='read',payload={}){
 data=await request('/rest/v1/rpc/cliprush',{action_name,payload},true);render()
}
function login(register=false){
 main.innerHTML=`<section class="card"><small>CLIPRUSH / STUDIO</small><h1>${register?'Creează un cont':'Bine ai revenit'}</h1><p>${register?'După confirmarea adresei vei alege tipul de profil.':'Intră în cont ca să vezi campaniile și clipurile tale.'}</p><form id="${register?'signup':'login'}"><label>E-mail<input name="email" type="email" required autocomplete="email"></label><label>Parolă<input name="password" type="password" required minlength="${register?10:1}" autocomplete="${register?'new-password':'current-password'}"></label><button class="go">${register?'Înregistrează-te':'Intră în cont'}</button></form><button data-nav="${register?'login':'signup'}">${register?'Am deja cont':'Creează un cont'}</button><small id="health">Verificăm conexiunea…</small><p><a href="studio.html">Explorează versiunea demo ↗</a></p></section>`
 health()
}
 
function profile(){
 main.innerHTML=`<form class="card" id="join"><small>PROFIL NOU</small><h1>Cum vei folosi ClipRush?</h1><label>Tipul contului<select name="role"><option value="creator">Creator</option><option value="brand" ${brand?'selected':''}>Brand</option></select></label><label>Numele tău sau al brandului<input name="name" required minlength="2" maxlength="80"></label><p>Rolul ales va fi asociat contului tău.</p><button class="go">Salvează profilul</button></form>`
}
const number=(title,name,min,step='0.01',required=true)=>`<label>${title}<input type="number" step="${step}" min="${min}" name="${name}" ${required?'required':''}></label>`
function create(){return `<form id="campaign"><article><small>01 / CONȚINUT</small><label>Titlul campaniei<input name="title" minlength="3" maxlength="100" required></label><label>Brief, reguli și linkuri către materiale autorizate<textarea rows="6" name="brief" minlength="10" maxlength="4000" required></textarea></label></article><article><small>02 / BUGET ȘI TARIFE</small><div class="grid">${number('Buget (lei)','budget',1)}${number('Lei / 1.000 vizualizări','rate',0.01)}${number('Prag de vizualizări','minimum',0,1)}${number('Plafon per clip (lei)','cap',0.01)}</div><p>Bifează platformele acceptate. Lasă tariful opțional gol pentru a folosi tariful de bază.</p><div class="grid">${Object.entries(net).map(([v,n])=>`<div class="tile"><label><input type="checkbox" name="use${v}"> ${n}</label>${number('Lei / 1.000 · opțional',v,0.01,0.01,false)}</div>`).join('')}</div></article><button class="go">Trimite spre aprobare</button></form>`}
const cmd=(act,id,s,label)=>`<button data-act="${act}" data-id="${id}" data-status="${s}">${label}</button>`
function campaign(c,r){
 const open=c.status==='active'&&c.used_bani<c.budget_bani
 return `<article><div class="line"><small>${esc(c.brand)}</small><span class="tag">${labels[c.status]||'Ciornă'}</span></div><h2>${esc(c.title)}</h2><p>${esc(c.brief)}</p><div class="grid">${(c.platforms||[]).map(p=>`<div class="tile">${net[p.platform]}<strong>${money(p.rate_bani_per_1000??c.base_rate_bani_per_1000)}</strong>la 1.000 de vizualizări<p>Prag · ${p.minimum_views}<br>Plafon · ${p.cap_bani?money(p.cap_bani):'Nespecificat'}</p></div>`).join('')}</div><p>${money(c.budget_bani-c.used_bani)} disponibili din ${money(c.budget_bani)}</p><progress value="${c.used_bani}" max="${c.budget_bani}"></progress>
 ${r==='creator'&&open?`<details><summary>Trimite un clip</summary><form id="clip-${c.id}"><label>Linkul complet al postării publice<input name="url" required type="url" placeholder="https://www.instagram.com/reel/…"></label><button class="go">Trimite spre verificare</button></form></details>`:''}
 ${r==='admin'?'<div class="actions">'+({pending:cmd('moderate',c.id,'active','Aprobă')+cmd('moderate',c.id,'rejected','Respinge'),active:cmd('moderate',c.id,'paused','Pauză')+cmd('moderate',c.id,'closed','Încheie'),paused:cmd('moderate',c.id,'active','Reia')}[c.status]||'')+'</div>':''}</article>`
}
function render(){
 const {profile:p,campaigns,clips}=data
 nav.innerHTML='<button data-nav="logout">Ieșire</button>'
 if(!p)return profile()
 const r=p.account_role
 nav.innerHTML='<button data-nav="campaigns">Campanii</button><button data-nav="clips">Clipuri</button>'+nav.innerHTML
 main.innerHTML=`<small>${labels[r]} / ${esc(p.display_name)}</small><div class="line"><h1>${view==='create'?'Campanie nouă':view==='clips'?'Clipuri':'Campanii'}</h1>${r==='brand'&&view!=='create'?'<button class="go" data-nav="create">+ Campanie nouă</button>':''}</div>`
 if(view==='create'&&r==='brand'){main.innerHTML+=create();return}
 if(view==='clips'){
 main.innerHTML+=clips.map(x=>`<article><div class="line"><h2>${esc(x.title)}</h2><span class="tag">${labels[x.status]}</span></div><p>${net[x.platform]} · ${x.views===null?'Fără statistici încă':esc(x.views)+' vizualizări'}</p><div class="actions"><a class="btn" target="_blank" rel="noopener noreferrer" href="${esc(x.url)}">Vezi clipul ↗</a>${r==='admin'&&x.status==='pending'?cmd('review',x.id,'approved','Aprobă')+cmd('review',x.id,'rejected','Respinge'):''}</div></article>`).join('')||'<article>Nu există încă niciun clip.</article>';return}
 main.innerHTML+=campaigns.map(c=>campaign(c,r)).join('')||'<article><h2>Nu există încă nicio campanie.</h2><p>'+(r==='brand'?'Creează primul brief și trimite-l spre aprobare.':'Campaniile disponibile vor apărea aici.')+'</p></article>'
}
async function perform(fn){
 if(busy)return;busy=true;notice.hidden=true
 document.querySelectorAll('button').forEach(b=>b.disabled=true)
 try{await fn()}catch(err){msg(err instanceof TypeError?'Conexiune indisponibilă. Reîncearcă.':err.message)}finally{busy=false;document.querySelectorAll('button').forEach(b=>b.disabled=false)}
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return
 const {nav:n,act,id,status}=b.dataset
 if(act)perform(()=>rpc(act,{id,status}))
 if(!n)return
 if(n==='logout')return perform(async()=>{try{await request('/auth/v1/logout?scope=local',{},true)}finally{clear()}})
 if(['login','signup'].includes(n))return login(n==='signup')
 view=n;render()
})
const cents=n=>Math.round(Number(n)*100)
document.addEventListener('submit',e=>{
 e.preventDefault();const f=e.target,d=Object.fromEntries(new FormData(f))
 perform(async()=>{
 if(['login','signup'].includes(f.id)){
 const x=await request(f.id==='login'?'/auth/v1/token?grant_type=password':'/auth/v1/signup?redirect_to='+encodeURIComponent(location.origin+'/cont.html'),d)
 f.reset()
 if(!x.access_token){login();msg('Verifică e-mailul pentru confirmare, apoi intră în cont.');return}
 sessionStorage.crSession=token=x.access_token;await rpc();return}
 if(f.id==='join')return rpc('join',d)
 if(f.id.startsWith('clip-')){await rpc('submit',{url:d.url,campaign:f.id.slice(5)});view='clips';render();msg('Clipul a fost trimis.');return}
 if(f.id==='campaign'){
 const platforms={}
 for(const v in net)if(d['use'+v])platforms[v]=d[v]?cents(d[v]):''
 if(!Object.keys(platforms).length)throw Error('Bifează cel puțin o platformă.')
 await rpc('campaign',{title:d.title,brief:d.brief,rate:cents(d.rate),budget:cents(d.budget),minimum:Number(d.minimum),cap:cents(d.cap),platforms})
 view='campaigns';render();msg('Campania a fost trimisă spre aprobare.')}
 })
})
if(token){main.innerHTML='<button data-nav="logout">Ieșire</button>';perform(()=>rpc())}else login(brand)
async function health(){
 const el=$('#health')
 if(!el)return
 try{
 const res=await fetch(api+'/auth/v1/settings',{headers:{apikey:key}})
 const conf=await res.json()
 if(!res.ok||!conf.external?.email)throw Error('offline')
 el.textContent='● Autentificare prin e-mail disponibilă'
 }catch{el.textContent='Autentificarea nu este disponibilă momentan.'}
}
