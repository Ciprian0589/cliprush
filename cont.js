'use strict'
const api='https://wtwuddmneuqmveuzrbmi.supabase.co',key='sb_publishable_2TuDALYqU7x3nThXOTHVPw_CwQ1Mp3-'
const $=q=>document.querySelector(q), main=$('main'),nav=$('nav'),notice=$('output')
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const money=n=>(n/100).toLocaleString('ro-RO',{style:'currency',currency:'RON'})
const net={instagram:'Instagram',tiktok:'TikTok',facebook:'Facebook'}
const labels={creator:'Creator',admin:'Administrator',brand:'Brand',active:'Activă',paused:'În pauză',closed:'Încheiată',pending:'În verificare',approved:'Aprobat',rejected:'Respins',review:'În analiză',archived:'Arhivat'}
let data,view='home',busy=false,timer,token=sessionStorage.crSession,brand=location.hash==='#brand'
if(location.hash.includes('access_token=')||location.hash.includes('error='))history.replaceState(null,'','cont.html')
const backFromSocial=location.hash.match(/^#social-(ok|cancel|duplicate|error)$/)?.[1]
if(backFromSocial){
 history.replaceState(null,'','cont.html')
 if(token)view='social'
}
let socialSeq=0,social=[]
const verifiedSocial=()=>social.some(x=>Date.parse(x.expires_at)>Date.now())
async function socialRequest(action,provider){
 const response=await fetch('/api/social',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({action,provider})})
 if(response.status===401){clear();throw Error('Intră din nou în cont.')}
 if(!response.ok)throw Error(response.status===503?'Conectarea se configurează. Revino în curând.':response.status===409?'Accesul a expirat. Reconectează contul.':'Nu am putut accesa conturile. Încearcă din nou.')
 return response.json()
}
const nr=n=>n==null?'—':Number(n).toLocaleString('ro-RO')
const dec=(n,d)=>n==null?'—':Number(n).toLocaleString('ro-RO',{minimumFractionDigits:d,maximumFractionDigits:d})
function figures(a){
 if(a.followers==null&&a.avg_likes==null)return '<p>Cifrele profilului nu au fost preluate încă.</p>'
 const cell=(t,v)=>`<div class="tile">${t}<strong>${v}</strong></div>`
 const note=[a.sampled_posts?'Mediile sunt calculate pe ultimele '+a.sampled_posts+' postări.':'',
  a.profile_synced_at?'Actualizat '+new Date(a.profile_synced_at).toLocaleString('ro-RO'):''].filter(Boolean).join(' ')
 return '<div class="grid">'+cell('Followeri',nr(a.followers))
  +cell('Engagement',a.engagement_rate==null?'—':dec(a.engagement_rate,2)+'%')
  +cell('Aprecieri / postare',dec(a.avg_likes,0))
  +cell('Comentarii / postare',dec(a.avg_comments,1))
  +cell('Postări',nr(a.media_count))+'</div>'+(note?'<p><small>'+note+'</small></p>':'')
}
async function uploadImage(bucket,prefix,file,maxBytes){
 if(!/^image\/(jpeg|png|webp)$/.test(file.type))throw Error('Folosește o imagine JPG, PNG sau WebP.')
 if(file.size>maxBytes)throw Error('Imaginea trebuie să aibă sub '+Math.round(maxBytes/1048576)+' MB.')
 const ext=file.type==='image/png'?'png':file.type==='image/webp'?'webp':'jpg'
 const path=data.profile.id+'/'+prefix+'-'+Date.now()+'.'+ext
 const res=await fetch(api+'/storage/v1/object/'+bucket+'/'+path,{method:'POST',
  headers:{apikey:key,Authorization:'Bearer '+token,'Content-Type':file.type,'x-upsert':'true'},body:file})
 if(!res.ok)throw Error(res.status===401?'Sesiunea a expirat. Intră din nou în cont.':'Nu am putut încărca imaginea.')
 return path
}
const uploadAvatar=file=>uploadImage('avatars','avatar',file,2*1048576)
const uploadCover=file=>uploadImage('covers','cover',file,4*1048576)
const currentProfile=extra=>({name:data.profile.display_name,bio:data.profile.bio||'',
 city:data.profile.city||'',website:data.profile.website||'',...extra})
function socialSummary(v){
 if(!v.length)return '<article class="warning"><h3>Niciun cont verificat</h3><p>Conectează Instagram sau TikTok ca să poți trimite clipuri în campanii.</p><button data-nav="social">Conectează un cont</button></article>'
 return '<h3>Conturi verificate</h3><div class="grid">'+v.map(x=>`<div class="tile">${net[x.provider]}<strong>${esc(x.display_name)}</strong><p>${x.followers==null?'Fără cifre încă':nr(x.followers)+' followeri · '+(x.engagement_rate==null?'—':dec(x.engagement_rate,2)+'% engagement')}</p></div>`).join('')+'</div>'
}
function profilePage(pr,r,clips){
 const verified=social.filter(x=>Date.parse(x.expires_at)>Date.now())
 const approved=clips.filter(x=>x.status==='approved').length
 const views=clips.reduce((n,x)=>n+Number(x.views||0),0)
 const ava=`<label class="avaWrap" title="Schimbă poza de profil">${pr.avatar_path?`<img class="ava" src="${esc(avatarUrl(pr.avatar_path))}" alt="Poza de profil">`:`<i class="ava">${esc(initialsOf(pr.display_name))}</i>`}<span class="avaEdit">Schimbă</span><input type="file" id="avatarFile" accept="image/jpeg,image/png,image/webp"></label>`
 const tile=(t,v)=>`<div class="tile">${t}<strong>${v}</strong></div>`
 return `<article class="prof"><div class="head">${ava}<div class="who"><h2>${esc(pr.display_name)}</h2>
  <div class="meta"><span class="tag">${labels[r]}</span>${pr.city?'<span>'+esc(pr.city)+'</span>':''}<span>Membru din ${new Date(pr.created_at).toLocaleDateString('ro-RO',{month:'long',year:'numeric'})}</span></div>
  ${pr.bio?'<p>'+esc(pr.bio)+'</p>':''}
  ${pr.website?'<p><a href="'+esc(pr.website)+'" target="_blank" rel="noopener noreferrer">'+esc(pr.website)+' ↗</a></p>':''}</div></div>
 <div class="grid">${tile('Clipuri trimise',clips.length)}${tile('Aprobate',approved)}${tile('Vizualizări',views?views.toLocaleString('ro-RO'):'—')}${r==='creator'?tile('Conturi verificate',verified.length):''}</div>
 ${r==='creator'?socialSummary(verified):''}
 <details><summary>Editează profilul</summary><form id="profileForm">
  <label>${r==='brand'?'Numele brandului':'Numele tău'}<input name="name" required minlength="2" maxlength="80" value="${esc(pr.display_name)}"></label>
  <label>Descriere scurtă<textarea name="bio" rows="3" maxlength="300">${esc(pr.bio||'')}</textarea></label>
  <label>Oraș<input name="city" maxlength="60" value="${esc(pr.city||'')}"></label>
  <label>Website<input name="website" type="url" placeholder="https://exemplu.ro" value="${esc(pr.website||'')}"></label>
  <button class="go">Salvează profilul</button></form></details>
 <button data-nav="logout">${icon('logout')}Ieșire</button></article>`
}
function openCampaign(id){
 const c=(data&&data.campaigns||[]).find(x=>x.id===id)
 if(!c)return
 const top=$('#sheetTitle'),body=$('#sheetBody'),box=$('#sheet')
 if(top)top.textContent=c.title
 if(body)body.innerHTML=campaign(c,data.profile.account_role)
 if(box&&box.showModal)box.showModal()
}
function closeSheet(){const box=$('#sheet');if(box&&box.close)box.close()}
function refreshSocial(p){
 perform(async()=>{await socialRequest('refresh',p);await loadSocial();msg('Cifrele au fost actualizate.')})
}
async function loadSocial(){
 const seq=++socialSeq,box=$('#connections')
 if(!box)return
 try{
  const {accounts,available}=await socialRequest('list')
  if(seq!==socialSeq||view!=='social')return
  box.innerHTML=['instagram','tiktok'].map(p=>{
   const a=accounts.find(x=>x.provider===p), expired=a&&Date.parse(a.expires_at)<=Date.now()
   const title=a?esc(a.display_name):p==='instagram'?'Cont profesional de tip Creator sau Business':'Profilul tău TikTok'
   const status=a?(expired?'Acces expirat':'Conectat'):available.includes(p)?'Neconectat':'În configurare'
   return `<article><small>${status.toUpperCase()}</small><h2>${net[p]}</h2><p>${title}</p>${a?'<p>Conectat pe '+new Date(a.connected_at).toLocaleDateString('ro-RO')+'</p>'+figures(a):''}<div class="actions">${available.includes(p)?'<button class="go" data-connect="'+p+'">'+(a?'Reconectează':'Conectează')+' '+net[p]+'</button>':''}${a&&!expired?'<button data-refresh="'+p+'">Reîmprospătează cifrele</button>':''}${a?'<button data-unlink="'+p+'">Deconectează</button>':''}</div></article>`
  }).join('')
 }catch(e){if(seq===socialSeq)box.textContent=e.message}
}
function changeSocial(p,remove){
 if(remove&&!confirm('Ștergi conexiunea '+net[p]+' din ClipRush? Poți retrage și permisiunea din setările '+net[p]+'.'))return
 perform(async()=>{
  const x=await socialRequest(remove?'disconnect':'start',p)
  if(remove){await loadSocial();msg('Cont deconectat din ClipRush.')}
  else location.assign(x.url)
 })
}

function msg(s){notice.hidden=false;notice.textContent=s;clearTimeout(timer);timer=setTimeout(()=>notice.hidden=true,7000)}
function clear(){delete sessionStorage.crSession;token=null;data=null;nav.innerHTML='';view='home';nav.classList.remove('expanded');login()}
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
const paths={social:'M10 13a5 5 0 0 0 7 0l4-4a5 5 0 0 0-7-7l-2 2M14 11a5 5 0 0 0-7 0l-4 4a5 5 0 0 0 7 7l2-2',safety:'M12 2l9 4v6q0 6-9 10Q3 18 3 12V6zM8 12l3 3 5-6',
 creator:'M3 5h18v14H3z M10 9l5 3-5 3z',brand:'M3 21V4h12v17M15 10h6v11H2M7 8h4M7 12h4M7 16h4',
 home:'M3 10l9-7 9 7v11h-7v-7h-4v7H3z',campaigns:'M3 10v5h5l12 5V4L8 10zM8 10v5l2 6H6l-2-6',
 clips:'M3 8h18v12H3zM3 8l17-5M10 12l4 2-4 2z',stats:'M3 3v18h18M8 16v-4m5 4V6m5 10V9',
 wallet:'M20 8H4a2 2 0 010-4h13v4M2 6v13h19V8M21 12h-6v4h6',
 profile:'M16 8a4 4 0 11-8 0 4 4 0 018 0M4 21a8 7 0 0116 0',
 guide:'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14',
 activity:'M3 12h5l3-9 4 18 2-9h4',logout:'M10 3H4v18h6M10 12h11m-5-5 5 5-5 5',
 arrow:'M4 12h16m-6-6 6 6-6 6',create:'M12 4v16M4 12h16',menu:'M3 6h18M3 12h18M3 18h18',
 refresh:'M20 10a8 8 0 10-1 7M20 4v6h-6'
}
const icon=k=>`<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[k]}"/></svg>`
const allowed=r=>r==='brand'||r==='creator'
function choose(join=false){
 main.innerHTML=`<section class="card auth"><small>${join?'FINALIZEAZĂ PROFILUL':'PASUL 1 DIN 2'}</small><h1>Creator sau brand?</h1><p>Alege cum vrei să folosești ClipRush.</p>
 ${['creator','brand'].map(r=>`<button class="pick" data-nav="${join?'join':'new'}-${r}"><i>${icon(r)}</i><span><b>${labels[r]}</b>${r==='creator'?'Filmez UGC sau editez clipuri pentru campanii.':'Lansez campanii și urmăresc rezultatele.'}</span>${icon('arrow')}</button>`).join('')}
 ${join?'':'<button class="switch" data-nav="login">Ai deja cont? Intră în cont</button>'}</section>`
}
function login(role){
 if(role==='signup')return choose()
 const register=allowed(role)
 main.innerHTML=`<section class="card auth"><small>${register?'PASUL 2 DIN 2':'STUDIO CLIPRUSH'}</small><h1>${register?'Cont de '+labels[role].toLowerCase():'Bine ai revenit'}</h1>
 <form id="${register?'signup':'login'}">${register?nameField(role):''}<label>E-mail<input name="email" type="email" required autocomplete="email"></label><label>Parolă<input name="password" type="password" required minlength="${register?10:1}" autocomplete="${register?'new-password':'current-password'}" placeholder="${register?'Minimum 10 caractere':''}"></label><button class="go">${register?'Creează contul':'Intră în cont'}</button></form>
 <button class="switch" data-nav="signup">${register?'← Schimbă tipul contului':'Creează un cont'}</button><small id="health" hidden></small>${register?'':'<a href="studio.html">Explorează versiunea demo ↗</a>'}</section>`
 health()
}
function nameField(role){
 return `<input type="hidden" name="role" value="${role}"><label>${role==='brand'?'Numele brandului':'Numele tău'}<input name="name" required minlength="2" maxlength="80" autocomplete="${role==='brand'?'organization':'name'}"></label>`
}
function profile(role){
 if(!allowed(role))return choose(true)
 main.innerHTML=`<form class="card auth" id="join"><small>PROFIL · ${labels[role]}</small><h1>Completează profilul</h1>${nameField(role)}<button class="go">Salvează profilul</button><button type="button" class="switch" data-nav="join">Schimbă tipul contului</button></form>`
}
const number=(title,name,min,step='0.01',required=true)=>`<label>${title}<input type="number" step="${step}" min="${min}" name="${name}" ${required?'required':''}></label>`
const formats={
 clipping:['Clipping','Creatorul montează materialele furnizate de brand.'],
 performance:['UGC Performance','Filmări originale, remunerate în funcție de vizualizări.'],
 product:['UGC Product','Brandul oferă produsul și plătește vizualizările eligibile.'],
 hybrid:['UGC Hybrid','Sumă fixă pentru clipul aprobat și bonus pentru vizualizări.']
}
let formatFilter='all'
function formatOf(c){
 const line=String(c.brief).split('\n',1)[0]
 return Object.keys(formats).find(k=>line==='Format · '+formats[k][0])||'clipping'
}
function options(){
 return `<article class="formats"><small>FORMATUL CAMPANIEI</small><h2>Ce vor crea participanții?</h2><div class="formatGrid">${Object.entries(formats).map(([k,[name,hint]])=>`<label><input type="radio" name="format" required value="${k}"><span>${icon(k==='clipping'?'clips':k==='product'?'brand':k==='hybrid'?'wallet':'creator')}<b>${name}</b></span>${hint}</label>`).join('')}</div></article>`
}
function ugcFields(k){
 if(k==='clipping')return ''
 return `<article><small>PRODUCȚIE UGC</small><h2>${formats[k][0]}</h2>
 <div class="grid"><label>Durată în secunde<input required type="number" min="5" max="600" name="seconds" value="30"></label>
 <label>Stil de filmare<select name="style"><option>Demonstrație</option><option>Unboxing</option><option>Tutorial</option><option>Prezentare în fața camerei</option><option>Voice-over</option><option>La alegerea creatorului</option></select></label>
 <label>Utilizare în reclame<select name="ads"><option>Fără reclame plătite</option><option>3 luni</option><option>6 luni</option><option>12 luni</option></select></label></div>
 <label>Ce trebuie să apară în filmare<textarea name="shots" required minlength="5" maxlength="450" rows="3" placeholder="Ex. Arată produsul în primele 3 secunde și demonstrează cum îl folosești."></textarea></label>
 <label>Exemplu video (opțional)<input type="url" pattern="https://.+" name="example" maxlength="300" placeholder="https://…"></label>
 ${k==='product'?'<label>Produs oferit<input name="product" required maxlength="100"></label><label>Condiții de livrare<input name="shipping" maxlength="180" required placeholder="Zone, termen și transport. Fără adrese personale."></label>':''}
 ${k==='hybrid'?number('Sumă fixă per clip aprobat (lei)','fixed',0.01):''}
 ${k!=='performance'?number('Număr de creatori · un clip per creator','slots',1,1)+'<p>Confirmă participarea individual înainte de filmare. Selecția, livrarea și plățile se gestionează manual.</p>':''}
 <label><input type="checkbox" name="preview"> Solicit aprobarea montajului înainte de postare</label>
 <label>Instrucțiuni de colaborare<input name="contact" maxlength="240" ${k!=='performance'?'required':''} placeholder="Canalul de contact al brandului pentru confirmări"></label>
 <p>Drepturile de utilizare se confirmă separat cu creatorul. Nu include date private în brief.</p></article>`
}
// Store the terms as a readable, version-compatible brief in the existing campaign RPC.
function makeBrief(d){
 const k=d.format
 if(!Object.hasOwn(formats,k)||d.brief.trim().length<10)throw Error('Alege formatul și scrie un brief de minimum 10 caractere.')
 const lines=['Format · '+formats[k][0]]
 if(k!=='clipping'){
 const clean=x=>String(x||'').trim().replace(/\s+/g,' ')
 if(clean(d.shots).length<5||((d.preview||k!=='performance')&&!clean(d.contact)))throw Error('Completează cerințele de filmare și instrucțiunile de colaborare.')
 lines.push('Filmări originale · '+d.style+' · '+d.seconds+' secunde','Cadre obligatorii · '+clean(d.shots),'Reclame · '+d.ads)
 if(d.example)lines.push('Exemplu · '+clean(d.example))
 if(k==='product'){
 if(!clean(d.product)||!clean(d.shipping))throw Error('Completează produsul și condițiile de livrare.')
 lines.push('Produs · '+clean(d.product),'Livrare · '+clean(d.shipping))
 }
 if(k==='hybrid'){
 if(cents(d.fixed)*Number(d.slots)>=cents(d.budget))throw Error('Bugetul trebuie să acopere sumele fixe și să lase bani pentru bonusuri.')
 lines.push('Sumă fixă per clip aprobat · '+money(cents(d.fixed))+' + bonus la 1.000 de vizualizări. Pragul și plafonul se aplică bonusului.')
 }
 if(k!=='performance')lines.push('Locuri propuse · '+d.slots+' · un clip per creator. Așteaptă confirmarea brandului înainte de filmare.')
 lines.push(d.preview?'Trimite montajul brandului și obține aprobarea înainte de publicare.':'Poți publica fără aprobarea prealabilă a montajului.')
 if(d.contact)lines.push('Colaborare · '+clean(d.contact))
 }
 const result=lines.join('\n')+'\n\n'+d.brief.trim()
 if(result.length>4000)throw Error('Scurtează descrierea cu cel puțin '+(result.length-4000)+' caractere.')
 return result
}
function catalog(campaigns,r,empty){
 const visible=campaigns.filter(c=>formatFilter==='all'||(formatFilter==='ugc'?formatOf(c)!=='clipping':formatOf(c)===formatFilter))
 return `<div class="formatTabs">${Object.entries({all:'Toate',clipping:'Clipping',ugc:'Toate UGC',performance:'Performance',product:'Product',hybrid:'Hybrid'}).map(([key,title])=>`<button data-format="${key}" aria-pressed="${formatFilter===key}">${title}</button>`).join('')}</div>`+(visible.length?`<div class="cards">${visible.map(c=>card(c,r)).join('')}</div>`:(formatFilter==='all'?empty:'<article class="empty"><h2>Nicio campanie în această categorie</h2><button data-format="all">Toate campaniile</button></article>'))
}
document.addEventListener('change',e=>{
 if(e.target.id==='avatarFile'){
  const file=e.target.files&&e.target.files[0]
  if(file)perform(async()=>{const path=await uploadAvatar(file);await rpc('profile',currentProfile({avatar:path}));msg('Poza de profil a fost actualizată.')})
  return
 }
 if(e.target.name!=='format')return
 const k=e.target.value
 $('#formBody').hidden=false
 $('#ugcFields').innerHTML=ugcFields(k)
 $('#briefLabel').textContent=k==='clipping'?'Brief și linkuri către materialele autorizate':'Brief, mesaj principal și restricții'
 $('#fees').textContent=k==='hybrid'?'02 / BUGET TOTAL ȘI BONUSURI':'02 / BUGET ȘI TARIFE'
})

function create(){return `<form id="campaign">${options()}<div hidden id="formBody"><article><small>01 / CONȚINUT</small><label>Titlul campaniei<input name="title" minlength="3" maxlength="100" required></label><label><span id="briefLabel">Brief</span><textarea rows="5" name="brief" minlength="10" maxlength="3970" required></textarea></label><label>Imagine de copertă, opțional<input type="file" id="coverFile" accept="image/jpeg,image/png,image/webp"></label><small>Apare pe cardul campaniei. Recomandat 1200×750, sub 4 MB.</small></article><div id="ugcFields"></div><article><small id="fees">02 / BUGET ȘI TARIFE</small><div class="grid">${number('Buget (lei)','budget',1)}${number('Lei / 1.000 vizualizări','rate',0.01)}${number('Prag de vizualizări','minimum',0,1)}${number('Plafon per clip (lei)','cap',0.01)}</div><p>Bifează platformele acceptate. Lasă tariful opțional gol pentru a folosi tariful de bază.</p><div class="grid">${Object.entries(net).map(([v,n])=>`<div class="tile"><label><input type="checkbox" name="use${v}"> ${n}</label>${number('Lei / 1.000 · opțional',v,0.01,0.01,false)}</div>`).join('')}</div></article><button class="go">Trimite spre aprobare</button></div></form>`}
const cmd=(act,id,s,label)=>`<button data-act="${act}" data-id="${id}" data-status="${s}">${label}</button>`
const short={instagram:'IG',tiktok:'TT',facebook:'FB'}
const hueOf=x=>{let h=0;for(const ch of String(x||''))h=(h*31+ch.charCodeAt(0))%360;return h}
const initialsOf=x=>String(x||'?').trim().split(/\s+/).slice(0,2).map(w=>w[0]).join('').toUpperCase()
const daysLeft=d=>{if(!d)return'fără termen';const n=Math.ceil((Date.parse(d)-Date.now())/864e5);return n>0?n+(n===1?' zi':' zile'):'încheiată'}
const avatarUrl=path=>api+'/storage/v1/object/public/avatars/'+path
const coverUrl=path=>api+'/storage/v1/object/public/covers/'+path
function card(c,r){
 const open=available(c),kind=formatOf(c),h=hueOf(c.brand||c.title)
 const rate=c.base_rate_bani_per_1000??(c.platforms||[])[0]?.rate_bani_per_1000??0
 const used=Math.round(100*(c.used_bani||0)/(c.budget_bani||1))
 return `<button class="camp${open?'':' closed'}" data-open="${c.id}">
 <div class="cover" style="${c.cover_path?`background:#120c23 center/cover no-repeat url('${esc(coverUrl(c.cover_path))}')`:`background:linear-gradient(145deg,hsl(${h} 62% 38%),hsl(${(h+48)%360} 58% 20%))`}">${c.cover_path?'':`<b>${esc(initialsOf(c.brand))}</b>`}
  <span class="pill${open?' on':''}">${labels[c.status]||'Ciornă'}</span><span class="kind">${formats[kind][0]}</span></div>
 <div class="body"><h3>${esc(c.title)}</h3>
  <div class="who"><span>${esc(c.brand)} · ${daysLeft(c.ends_at)}</span><span class="nets">${(c.platforms||[]).map(x=>`<i>${short[x.platform]||''}</i>`).join('')}</span></div>
  <div class="rate"><b>${money(rate)}</b><small>la 1.000 de vizualizări</small></div>
  <progress value="${c.used_bani||0}" max="${c.budget_bani||1}"></progress>
  <div class="foot"><span>${money((c.budget_bani||0)-(c.used_bani||0))} rămași</span><span>${used}% folosit</span></div>
  <span class="cta${open?' btn go':' off'}">${open?(r==='creator'?'Trimite un clip':'Deschide campania'):(labels[c.status]||'Ciornă')}</span>
 </div></button>`
}
function campaign(c,r){
 const open=available(c),kind=formatOf(c),ugc=kind!=='clipping'
 const description=String(c.brief).replace(/^Format · (Clipping|UGC Performance|UGC Product|UGC Hybrid)\n/,'').trim()
 return `<article>${c.cover_path?`<div class="banner" style="background:#120c23 center/cover no-repeat url('${esc(coverUrl(c.cover_path))}')"></div>`:''}<div class="line"><small>${esc(c.brand)} · <span class="typeBadge">${formats[kind][0]}</span></small><span class="tag">${labels[c.status]||'Ciornă'}</span></div><h2>${esc(c.title)}</h2><p>${esc(description)}</p><div class="grid">${(c.platforms||[]).map(p=>`<div class="tile">${net[p.platform]}<strong>${money(p.rate_bani_per_1000??c.base_rate_bani_per_1000)}</strong>${kind==='hybrid'?'bonus ':''}la 1.000 de vizualizări<p>Prag · ${p.minimum_views}<br>Plafon · ${p.cap_bani?money(p.cap_bani):'Nespecificat'}</p></div>`).join('')}</div><p>${money(c.budget_bani-c.used_bani)} disponibili din ${money(c.budget_bani)}</p><progress value="${c.used_bani}" max="${c.budget_bani}"></progress>
 ${r==='creator'&&open?(verifiedSocial()?`<details open><summary>Trimite un clip</summary><form id="clip-${c.id}">${ugc?'<label><input type="checkbox" required> Confirm că am filmat materialul original și am respectat condițiile și aprobările din brief.</label>':''}<label>Linkul complet al postării publice<input name="url" required type="url" placeholder="https://www.instagram.com/reel/…"></label><label><input type="checkbox" name="organic" required> Postarea este publică și îmi aparține. Nu am cumpărat vizualizări și nu am promovat clipul contra cost.</label><button class="go">Trimite spre verificare</button></form></details>`:'<article class="warning"><h3>Conectează un cont social</h3><p>Ca să trimiți clipuri ai nevoie de cel puțin un cont social conectat prin ClipRush. Așa știm că postarea îți aparține. Durează un minut.</p><button data-nav="social">Mergi la Conturi sociale</button></article>'):''}
 ${r==='admin'?'<div class="actions">'+({pending:cmd('moderate',c.id,'active','Aprobă')+cmd('moderate',c.id,'rejected','Respinge'),active:cmd('moderate',c.id,'paused','Pauză')+cmd('moderate',c.id,'closed','Încheie'),paused:cmd('moderate',c.id,'active','Reia')}[c.status]||'')+'</div>':''}</article>`
}
let queue='open'
const when=t=>new Date(t).toLocaleString('ro-RO',{dateStyle:'short',timeStyle:'short'})
const countStr=n=>n==null?'—':Number(n).toLocaleString('ro-RO')
const pending=x=>['pending','review'].includes(x.status)
const lastSample=x=>x.checks?.find(c=>c.kind==='sample')
function checkPanel(x){
 const checks=x.checks||[],m=lastSample(x),editable=pending(x)||x.status==='approved'
 const history=checks.map(c=>`<li><b>${c.kind==='sample'?'Observație manuală':labels[c.kind]}</b> · ${when(c.at)} · ${esc(c.by)}
 ${c.kind==='sample'?`<p>${countStr(c.views)} vizualizări · ${countStr(c.likes)} aprecieri · ${countStr(c.comments)} comentarii · ${countStr(c.shares)} distribuiri</p>`:''}
 <p>${esc(c.note)}</p>${(c.flags||[]).map(t=>'<p class="alertText">'+esc(t)+'</p>').join('')}</li>`).join('')
 const sample=checks.filter(c=>c.kind==='sample').slice(0,12).reverse()
 const chart=sample.length>1?`<div class="trend">${sample.map(s=>`<div><small>${when(s.at)}</small><progress max="${Math.max(1,...sample.map(z=>z.views))}" value="${s.views}"></progress><b>${countStr(s.views)}</b></div>`).join('')}</div>`:''
 return `<article class="control"><div class="line"><small>${esc(x.creator)} · ${net[x.platform]}</small><span class="tag">${labels[x.status]}</span></div>
 <h2>${esc(x.title)}</h2><a class="btn" target="_blank" rel="noopener noreferrer" href="${esc(x.url)}">Deschide postarea ↗</a>
 <p>${x.submitted_at?'Trimis la '+when(x.submitted_at)+' · ':''}${m?countStr(m.views)+' vizualizări observate manual':'Fără observații manuale'}</p>
 ${m?.flags?.length?'<div class="warning">'+m.flags.map(esc).join('<br>')+'</div>':m?'<p>Niciun semnal la ultima citire. Autenticitatea traficului rămâne de verificat.</p>':''}
 ${chart}
 ${editable?`<details><summary>Înregistrează statistici manual</summary>
 <form id="sample-${x.id}"><div class="grid">${[['views','Vizualizări'],['likes','Aprecieri'],['comments','Comentarii'],['shares','Distribuiri']].map(([key,title])=>number(title+(key==='views'?'':' · opțional'),key,0,1,key==='views')).join('')}</div>
 <label>Sursa observației<input name="note" required minlength="5" maxlength="500" placeholder="Ex. Postare publică verificată pe TikTok"></label>
 <p>Introdu totalurile curente. Lasă necompletate valorile indisponibile. Datele manuale nu generează câștiguri.</p><button class="go">Salvează observația</button></form></details>
 <details><summary>Decizie de moderare</summary><form id="review-${x.id}">
 <label>Acțiune<select name="status" required><option value="">Alege decizia</option>${x.status!=='review'?'<option value="review">Pune în analiză</option>':''}${m&&x.status!=='approved'?'<option value="approved">Aprobă clipul</option>':''}<option value="rejected">Respinge clipul</option></select></label>
 ${m?'<label><input type="checkbox" name="verified"> Am verificat autorul, data, brief-ul, traficul și eventualele alerte. Obligatoriu la aprobare.</label>':'<p>Înregistrează statistici înainte de aprobare.</p>'}
 <label>Motiv intern<textarea name="note" required minlength="5" maxlength="500"></textarea></label><button class="go">Salvează decizia</button></form></details>`:''}
 <details><summary>Istoric · ${checks.length}</summary><small>ID creator · ${esc(x.creator_id)}</small><ol>${history||'Nicio verificare înregistrată.'}</ol></details></article>`
}
function safety(clips){
 const groups={open:['De verificat',pending],review:['În analiză',x=>x.status==='review'],missing:['Fără observații',x=>pending(x)&&!lastSample(x)],all:['Toate',()=>true]}
 const list=clips.filter(groups[queue][1]).sort((a,b)=>Number(b.status==='review')-Number(a.status==='review'))
 return `<p>Verificare manuală · Meta și TikTok nu sunt conectate automat. Alertele cer analiză și nu dovedesc fraudă. Aprobarea nu inițiază plăți.</p>
 <div class="formatTabs">${Object.entries(groups).map(([k,[t,fn]])=>`<button data-queue="${k}" aria-pressed="${queue===k}">${t} · ${clips.filter(fn).length}</button>`).join('')}</div>
 ${list.map(checkPanel).join('')||'<article class="empty"><h2>Niciun clip în această categorie</h2><p>Postările primite apar aici pentru verificare.</p></article>'}
 <details><summary>Ce declanșează o alertă?</summary><p>Scăderea vizualizărilor, mai multe aprecieri decât vizualizări, sub 0,1% aprecieri la cel puțin 50.000 vizualizări sau creșteri de cel puțin 10.000 cu sub 0,1% aprecieri noi ori peste 10.000 vizualizări pe minut. Statisticile introduse greșit pot genera alerte. Compară cu postarea originală.</p></details>`
}

const pageNames={social:'Conturi sociale',safety:'Centru antifraudă',home:'Acasă',campaigns:'Campanii',clips:'Clipuri',stats:'Statistici',activity:'Activitate',wallet:'Portofel',profile:'Profil',guide:'Ghid',create:'Campanie nouă',logout:'Ieșire'}
const available=c=>c.status==='active'&&c.used_bani<c.budget_bani&&(!c.starts_at||Date.parse(c.starts_at)<=Date.now())&&(!c.ends_at||Date.parse(c.ends_at)>Date.now())
function render(){
 const {profile:p,campaigns,clips}=data
 social=data.social||[]
 nav.innerHTML='<button data-nav="logout">Ieșire</button>'
 if(!p)return profile()
 const r=p.account_role, creator=r==='creator', owner=r==='brand'
 if(view==='social'&&!creator)view='home'
 const active=campaigns.filter(available), count=clips.filter(pending).length
 const button=(k,title=pageNames[k],cl='')=>`<button class="${cl}" data-nav="${k}" ${k===view?'aria-current="page"':''}>${icon(k)}${title}</button>`
 const action=owner?button('create','Campanie nouă','go'):creator?button('campaigns','Trimite un clip','go'):button('safety','Centru antifraudă','go')
 nav.innerHTML=`<button class="toggle" data-nav="menu" aria-expanded="false">${icon('menu')} Meniu</button><div class="side">${action}<small>STUDIO</small>${button('home')}${button('campaigns')}${button('clips',creator?'Clipurile mele':'Clipuri')}${button('stats')}${button('activity')}${creator?button('wallet'):''}<small>CONT</small>${creator?button('social'):''}${button('profile')}${button('guide')}<div class="identity"><b>${esc(p.display_name)}</b>${labels[r]}</div>${button('logout')}</div>`
 const total=clips.reduce((n,x)=>n+Number(x.views||0),0)
 const stats=`<div class="grid metrics">${[['campaigns','Campanii active',active.length],['clips','Clipuri trimise',clips.length],['activity','În verificare',count],['stats','Vizualizări',clips.length&&clips.every(x=>x.views==null)?'—':total.toLocaleString('ro-RO')]].map(([k,t,n])=>`<button data-nav="${k}">${icon(k)}${t}<strong>${n}</strong></button>`).join('')}</div>`
 const blank=(k,title,text,cta)=>`<article class="empty"><i>${icon(k)}</i><h2>${title}</h2><p>${text}</p>${cta}</article>`
 const empty=blank('campaigns','Nicio campanie activă',creator?'Când un brand lansează o campanie, aici vei găsi materialele și tarifele.':owner?'Pregătește un brief, alege platformele și stabilește bugetul.':'Aici vor apărea campaniile trimise de branduri.',owner?action:button('guide','Vezi cum funcționează'))
 const guide=creator?[['Alege o campanie','Compară tariful pentru 1.000 de vizualizări, pragul minim și plafonul pe clip.'],['Filmează sau montează','Pentru UGC filmezi original. Pentru clipping montezi materialele primite. Verifică dacă ai nevoie de acord înainte să publici.'],['Trimite linkul','În Campanii, deschide „Trimite un clip” și introdu linkul public. Urmărește apoi starea în Clipurile mele.']]:owner?[['Pregătește campania','Alege Clipping sau UGC și descrie ce trebuie să conțină clipul.'],['Stabilește bugetul','Alege platformele, tarifele și pragul minim. Trimite campania spre aprobare.'],['Urmărește rezultatele','În Clipuri vezi postările, iar în Statistici găsești vizualizările disponibile.']]:[['Campanii','Verifică briefurile și aprobă sau respinge campaniile în așteptare.'],['Clipuri','Deschide postarea și verifică respectarea briefurilor înainte de aprobare.']]
 const intro=`<div class="grid">${guide.map(([t,d],i)=>`<article><small>0${i+1}</small><h3>${t}</h3><p>${d}</p></article>`).join('')}</div>`
 const recent=clips.map(x=>`<article class="clip"><div class="main"><b>${esc(x.title)}</b><small>${net[x.platform]} · ${x.views==null?'fără statistici încă':Number(x.views).toLocaleString('ro-RO')+' vizualizări'}</small></div><span class="tag">${labels[x.status]}</span><div class="actions"><a class="btn" target="_blank" rel="noopener noreferrer" href="${esc(x.url)}">Vezi ↗</a>${r==='admin'?button('safety','Verificări'):''}</div></article>`).join('')
 const pages={social:()=>`<p>Autorizează accesul la profilul tău. ClipRush nu va publica în numele tău.</p><div id="connections" class="grid">Se verifică profilurile…</div>`,safety:()=>r==='admin'?safety(clips):'',
 home:()=>stats+(r==='admin'?campaigns.filter(c=>c.status==='pending').map(c=>campaign(c,r)).join(''):'')+'<h2>Campanii active</h2>'+(active.length?'<div class="cards">'+active.slice(0,4).map(c=>card(c,r)).join('')+'</div>'+button('campaigns','Toate campaniile'):empty+intro),
 campaigns:()=>(creator&&active.length?'<p>Alege campania și apasă „Trimite un clip” pentru a adăuga linkul postării.</p>':'')+(catalog(campaigns,r,empty)),
 clips:()=>(recent?'<div class="rows">'+recent+'</div>':'')||blank('clips','Niciun clip trimis',creator?'Poți înscrie o postare din pagina unei campanii active.':'Clipurile trimise de creatori vor apărea aici.',button('campaigns','Vezi campaniile')),
 stats:()=>stats+'<h2>Rezultate pe platforme</h2><div class="grid">'+Object.entries(net).map(([k,t])=>{const arr=clips.filter(x=>x.platform===k),measured=arr.filter(x=>x.views!=null);return `<div class="tile">${t}<strong>${measured.length?measured.reduce((n,x)=>n+Number(x.views),0).toLocaleString('ro-RO'):'—'}</strong><p>${arr.length} ${arr.length===1?'clip':'clipuri'} · vizualizări raportate</p></div>`}).join('')+'</div><p>Se însumează doar vizualizările raportate.</p>',
 activity:()=>(x=>x?'<div class="rows">'+x+'</div>':'')([...clips,...campaigns].sort((a,b)=>Date.parse(b.submitted_at||b.created_at)-Date.parse(a.submitted_at||a.created_at)).map(x=>`<article class="clip"><div class="main"><b>${esc(x.title)}</b><small>${x.platform?net[x.platform]:'Campanie'}</small></div><span class="tag">${labels[x.status]||'Ciornă'}</span><div class="actions">${button(x.platform?'clips':'campaigns','Deschide')}</div></article>`).join(''))||blank('activity','Nicio activitate deocamdată','Aici poți verifica starea campaniilor și a clipurilor.',button('campaigns')),
 profile:()=>profilePage(p,r,clips),
 wallet:()=>blank('wallet','Sold indisponibil','Plățile și retragerile nu sunt încă activate. Sumele din calculatorul demo sunt estimări.',button('clips','Verifică postările')),
 guide:()=>intro+button('campaigns','Vezi campaniile'),create:()=>owner?create():''
 }
 main.innerHTML=`<div class="line"><div><small>STUDIO · ${labels[r]}</small><h1>${view==='home'?'Salut, '+esc(p.display_name)+'!':view==='clips'&&creator?'Clipurile mele':pageNames[view]}</h1></div>${view==='create'?'':owner&&active.length?action:button('refresh','Actualizează')}</div>${pages[view]()}`
 if(view==='social')loadSocial()
}
async function perform(fn){
 if(busy)return;busy=true;notice.hidden=true
 document.querySelectorAll('button').forEach(b=>b.disabled=true)
 try{await fn()}catch(err){msg(err instanceof TypeError?'Conexiune indisponibilă. Reîncearcă.':err.message)}finally{busy=false;document.querySelectorAll('button').forEach(b=>b.disabled=false)}
}
document.addEventListener('click',e=>{
 if(e.target.id==='sheet')return closeSheet()   // clic pe fundal
 const b=e.target.closest('button');if(!b)return
 if(b.dataset.refresh)return refreshSocial(b.dataset.refresh)
 if(b.dataset.open)return openCampaign(b.dataset.open)
 if(b.dataset.close)return closeSheet()
 if(b.dataset.connect||b.dataset.unlink)return changeSocial(b.dataset.connect||b.dataset.unlink,!!b.dataset.unlink)
 if(b.dataset.queue){queue=b.dataset.queue;render();return}
 if(b.dataset.format){formatFilter=b.dataset.format;render();return}
 const {nav:n,act,id,status}=b.dataset
 if(n==='campaigns'||n==='logout')formatFilter='all'
 if(act)perform(()=>rpc(act,{id,status}))
 if(!n)return
 if(n==='logout')queue='open'
 if(n==='logout')return perform(async()=>{try{await request('/auth/v1/logout?scope=local',{},true)}finally{clear()}})
 if(n==='menu'){b.setAttribute('aria-expanded',String(nav.classList.toggle('expanded')));return}
 nav.classList.remove('expanded')
 if(n==='safety')queue=view==='clips'?'all':'open'
 if(n==='refresh')return perform(()=>rpc())
 if(n==='join'||n.startsWith('join-'))return profile(n.slice(5))
 if(n==='signup'||n==='login'||n.startsWith('new-'))return login(n==='signup'?n:n.slice(4))
 window.scrollTo(0,0)
 view=n;render()
})
const cents=n=>Math.round(Number(n)*100)
document.addEventListener('submit',e=>{
 e.preventDefault();const f=e.target,d=Object.fromEntries(new FormData(f))
 perform(async()=>{
 if(['login','signup'].includes(f.id)){
 if(f.id==='signup'){
 if(!allowed(d.role)||d.name.trim().length<2)throw Error('Completează un nume de minimum două caractere.')
 d.data={cliprush_role:d.role,cliprush_name:d.name.trim()}
 delete d.name;delete d.role
 }
 const x=await request(f.id==='login'?'/auth/v1/token?grant_type=password':'/auth/v1/signup?redirect_to='+encodeURIComponent(location.origin+'/cont.html'),d)
 f.reset()
 if(!x.access_token){login();msg('Verifică e-mailul pentru confirmare, apoi intră în cont.');return}
 sessionStorage.crSession=token=x.access_token
 const meta=x.user?.user_metadata||d.data||{}
 data=await request('/rest/v1/rpc/cliprush',{action_name:'read',payload:{}},true)
 if(!data.profile&&allowed(meta.cliprush_role)&&typeof meta.cliprush_name==='string'&&meta.cliprush_name.trim().length>=2&&meta.cliprush_name.length<=80){
 try{await rpc('join',{role:meta.cliprush_role,name:meta.cliprush_name})}catch(err){if(token)render();throw err}
 }else render()
 return}
 if(f.id==='join')return rpc('join',d)
 if(f.id==='profileForm'){await rpc('profile',{name:d.name,bio:d.bio||'',city:d.city||'',website:d.website||''});msg('Profil salvat.');return}
 if(/^(sample|review)-/.test(f.id)){
 const action=f.id.split('-')[0],id=f.id.slice(action.length+1),x=data.clips.find(c=>c.id===id)
 if(!x||!Array.isArray(x.checks))throw Error('Actualizează înainte de verificare.')
 if(d.status==='approved'&&!d.verified)throw Error('Confirmă verificarea clipului.')
 await rpc(action,{...d,id,expected:x.status,last:x.checks[0]?.id??null,verified:!!d.verified})
 msg(action==='sample'?'Observația a fost înregistrată.':'Decizia a fost salvată.');return
 }
 if(f.id.startsWith('clip-')){await rpc('submit',{organic:!!d.organic,url:d.url,campaign:f.id.slice(5)});closeSheet();view='clips';render();msg('Clipul a fost trimis.');return}
 if(f.id==='campaign'){
 const platforms={}
 for(const v in net)if(d['use'+v])platforms[v]=d[v]?cents(d[v]):''
 if(!Object.keys(platforms).length)throw Error('Bifează cel puțin o platformă.')
 const picked=f.querySelector('#coverFile'),chosen=picked&&picked.files&&picked.files[0]
 const cover=chosen?await uploadCover(chosen):''
 await rpc('campaign',{title:d.title,brief:makeBrief(d),rate:cents(d.rate),budget:cents(d.budget),minimum:Number(d.minimum),cap:cents(d.cap),cover,platforms})
 formatFilter='all';view='campaigns';render();msg('Campania a fost trimisă spre aprobare.')}
 })
})
if(backFromSocial)setTimeout(()=>msg(({ok:'Profil conectat. Actualizează lista pentru verificare.',cancel:'Conectare anulată.',duplicate:'Profilul este deja asociat altui creator.',error:'Conectarea nu a reușit. Reîncearcă din Conturi sociale.'})[backFromSocial]),500)
if(token){main.innerHTML='<button data-nav="logout">Ieșire</button>';perform(()=>rpc())}else login(brand||location.hash==='#signup'?'signup':null)
async function health(){
 const el=$('#health')
 if(!el)return
 try{
 const res=await fetch(api+'/auth/v1/settings',{headers:{apikey:key}})
 const conf=await res.json()
 if(!res.ok||!conf.external?.email)throw Error('offline')
 el.textContent='● Autentificare prin e-mail disponibilă'
 }catch{el.hidden=false;el.textContent='Autentificarea nu este disponibilă momentan.'}
}
