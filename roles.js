
const roles={creator:'Creator',brand:'Brand',admin:'Admin'}
const selected=new URLSearchParams(location.search).get('rol')
const role=Object.hasOwn(roles,selected)?selected:!selected&&location.hash==='#review'?'admin':'creator'
const admin=role==='admin',client=role==='brand',creator=role==='creator'
db.ops??={};const ops=db.ops
ops.records??={};ops.log??=[];ops.cash??=[];ops.bills??=[];ops.fee??=10;ops.min??=0.01;ops.levels??=E.levels.map(a=>[...a]);ops.name??='Orbit Media'
E.levels.splice(0,E.levels.length,...ops.levels)
const stamp=t=>new Date(t).toLocaleString('ro-RO',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'})
function logEvent(text){ops.log.unshift({text,role,at:Date.now()});save()}
function record(i){return ops.records[i]??={status:'live'}}
function state(i){return camps[i].used>=camps[i].budget?'done':record(i).status}
const states={live:'Activă',paused:'În pauză',pending:'În aprobare',done:'Încheiată',rejected:'Respinsă'}
const ids=()=>indices().filter(i=>!creator||['live','done'].includes(state(i)))
const amount=(a,f)=>a.reduce((s,x)=>s+f(x),0)
const reserved=()=>Ledger.held(ops.cash)
const shareNow=()=>db.bonus?100:100-ops.fee
const chooseRole=()=>`<label class="picker">Demo<select aria-label="Schimbă rolul demo" onchange="location.href='studio.html?rol='+this.value">${list(Object.keys(roles),k=>`<option value="${k}" ${k===role?'selected':''}>${roles[k]}</option>`)}</select></label>`
const opsMenu={dashboard:['Prezentare generală','dashboard'],manage:['Campanii','explore'],posts:['Clipuri','film'],reports:['Rapoarte','stats'],billing:['Facturare','document'],business:['Profil brand','profile']}
const adminMenu={dashboard:['Prezentare generală','dashboard'],manage:['Campanii','explore'],members:['Utilizatori','profile'],posts:['Clipuri','film'],review:['Antifraudă','eye'],payouts:['Retrageri','wallet'],agreements:['Contracte','document'],billing:['Facturare','document'],levels:['Ranguri','rank'],referrals:['Invitații','cup'],inbox:['Suport','help'],config:['Setări','social'],audit:['Jurnal de activitate','stats']}
const menu=admin?adminMenu:opsMenu
const opsScreens={dashboard:overview,manage:management,members,posts,review:reviews,payouts,agreements,billing,levels,referrals,inbox,config,audit,reports,business}
const opLink=(k,title=menu[k]?.[0],cl='')=>link(k,title,cl)
const tasks=()=>({manage:ids().filter(i=>state(i)==='pending').length,posts:db.clips.filter(c=>c.s===1&&!c.review).length,review:db.clips.filter(c=>c.review).length,payouts:ops.cash.filter(x=>x.status==='pending').length,inbox:db.tickets.filter(t=>!t.reply).length,agreements:+!!(db.contractDone&&!ops.checked)})
function showOps(){
 const pending=tasks(),detail=detailId()
 page=detail>=0?"manage":Object.hasOwn(menu,location.hash.slice(1))?location.hash.slice(1):'dashboard'
 document.title=menu[page][0]+' · '+roles[role]+' · ClipRush'
 $('aside').innerHTML=brand+(client?btn(icon('plus')+'Campanie nouă','createCamp()','primary'):'')+list(Object.keys(menu),(k,i)=>(i===0?'<small>'+roles[role]+'</small>':admin&&i===5?'<small>Financiar</small>':admin&&i===8?'<small>Platformă</small>':'')+opLink(k,icon(menu[k][1])+menu[k][0]+(admin&&pending[k]?'<b class="number">'+pending[k]+'</b>':''),page===k?'on':''))+opLink(admin?'config':'business',`<span class="avatar">${admin?'A':'B'}</span><div>${admin?'Administrator':esc(ops.name)}<small>Cont demo</small></div>`,'account')
 $('main').innerHTML=`<header>${btn(icon('menu'),"document.body.classList.toggle('open')",'hamb')}<h1>${detail>=0?"Fișa campaniei":menu[page][0]}</h1>${chooseRole()}</header><div class="content">${detail>=0?campaignPage(detail):opsScreens[page]()}</div>`
}
function totals(){
 const all=ids().filter(i=>['live','paused','done'].includes(state(i)))
 const budget=amount(all,i=>E.cents(camps[i].budget)),spent=amount(all,i=>E.cents(camps[i].used))
 const active=all.filter(openCamp).length
 const fee=amount(db.clips,c=>c.gross-c.net)
 const pct=budget?Math.round(spent*100/budget):0
 return `<div class="overview"><div class="box credit summary"><div><small>Buget utilizat · ${esc(ops.name)}</small><strong>${money(spent)}</strong><small>din ${money(budget)} aprobați</small></div><div class="circle" style="--pct:${pct}%"><b>${pct}%</b></div></div>${metric('Campanii active',active)}${admin?metric('Comision din clipurile demo',money(fee)):metric('Buget rămas',money(budget-spent))}</div>`
}
function overview(){
 let todo=tasks()
 return totals()+`<div class="columns"><div>${row('<h2>Campanii recente</h2>',opLink('manage','Vezi toate'))}${list(ids().slice(0,4),campaignLine)}</div><div><h2>${admin?'În așteptare':'Activitate creatori'}</h2>${admin?box(list(Object.keys(todo),k=>opLink(k,icon(menu[k][1])+menu[k][0]+'<b>'+todo[k]+'</b>','task'))):box(row('Clipuri verificate','<b>'+verified().length+'</b>')+row('Vizualizări acceptate','<b>'+fmt(seen())+'</b>')+row('Aprecieri','<b>'+fmt(amount(verified(),c=>c.likes))+'</b>')+'<p>Datele includ clipurile creatorului demo din campaniile tale.</p>'+opLink('reports','Vezi raportul','sub'))}<h2>${admin?'Jurnal recent':'Buget'}</h2>${admin?logs(3):box('Bugetul se consumă doar după acceptarea statisticilor.'+'<p>Documentele emise în demo sunt disponibile în secțiunea Facturare.</p>'+opLink('billing','Facturare','sub'))}</div></div>`
}
function campaignLine(i){
 const c=camps[i]
 return `<button class="lineCard" onclick="manageOne(${i})"><img src="${c.v}.jpg" alt=""><div><div class="row"><b>${esc(c.n)}</b><span class="status ${state(i)}">${states[state(i)]}</span></div>${bar(100*c.used/c.budget)}<small>${lei(c.used)} din ${lei(c.budget)} · ${rateLabel(c,i)} / 1.000</small></div></button>`
}
let mode=0
function management(){const a=ids().filter(i=>!mode||Object.keys(states)[mode-1]===state(i))
 return row(tabs(['Toate',...Object.values(states)],mode,'mode'),btn('Campanie nouă','createCamp()','primary'))+'<div class="cols">'+(list(a,campaignLine)||empty('Nicio campanie în această categorie.'))+'</div>'}
function decision(i,next){
 let c=camps[i]
 if(!admin&&['live','rejected'].includes(next)&&state(i)!=='paused')return
 record(i).status=next
 logEvent(c.n+' · '+states[next]);note('Campanie · '+c.n+' · '+states[next]);mode=0;go(page)
}
function manageOne(i){
 const c=camps[i],status=state(i)
 let action=(t,s)=>btn(t,`decision(${i},'${s}')`,'sub')
 popup(esc(c.n),`<p>${esc(c.brief)}</p><p>${networks[i].map(n=>nets[n]).join(' · ')}</p>${box(row('Stare',states[status])+row('Tarif brut / 1.000',rateLabel(c,i))+row('Buget rămas',lei(c.budget-c.used))+row('Plafon / clip',lei(c.cap??500)))}<div class="tools">${detailId()<0?btn('Vezi fișa','brief('+i+')','sub'):''}${admin&&status==='pending'?action('Aprobă','live')+action('Respinge','rejected'):''}${status==='live'?action('Pune în pauză','paused'):status==='paused'?action('Reia','live'):''}${status!=='done'?btn('Editează','editCampaign('+i+')','sub'):''}${btn('Raport CSV','exportReport('+i+')','sub')}</div>`)
}
function editCampaign(i){
 let c=camps[i],editable=['pending','rejected'].includes(state(i))&&!db.clips.some(x=>x.i===i)&&!c.used
 popup('Editează campania',`<label>Nume<input required maxlength="45" name="title" value="${esc(c.n)}"></label><label>Cerințe<textarea name="brief" required maxlength="500">${esc(c.brief)}</textarea></label><label>Buget (lei)<input type="number" step=".01" name="budget" min="${Math.max(.01,c.used)}" max="1000000" required value="${c.budget}"></label>${editable?`<label>Tarif / 1.000<input name="rate" type="number" required min=".01" step=".01" max="1000000" value="${c.rate}"></label>`:''}<p>${client?'Modificările retrimit campania la aprobare.':'Tariful rămâne fix după aprobare.'}</p>${briefFields(c,editable)}${primary('Salvează')}`,d=>{
 if(!d.title.trim()||!d.brief.trim()||camps.some((o,j)=>j!==i&&o.n.toLowerCase()===d.title.trim().toLowerCase()))return err('Verifică numele și cerințele.')
 let patch={...fieldData(d,c,editable),n:d.title.trim(),brief:d.brief.trim(),budget:+d.budget,rate:editable?+d.rate:c.rate}
 Object.assign(c,patch);record(i).patch=patch
 if(client||state(i)==='rejected')record(i).status='pending'
 logEvent('Campanie actualizată · '+c.n);mode=0;go(page)
 })
}
function posts(){
 const items=db.clips.filter(c=>admin||c.s===0)
 return (admin?row('<h2>Moderare clipuri</h2>',opLink('review','Antifraudă','sub')):'<p>Clipuri verificate din campaniile tale.</p>')+(list(items,c=>reviewItem(c)+(admin&&c.s===1&&!c.review?btn('Respinge clipul','reject('+db.clips.indexOf(c)+')','rejectClip'):'') )||empty('Niciun clip disponibil.'))
}
function reports(){return totals()+list(ids(),i=>{let a=verified().filter(c=>c.i===i);return box(row('<b>'+esc(camps[i].n)+'</b>',btn('Export CSV','exportReport('+i+')','sub'))+'<p>'+a.length+' clipuri verificate · '+fmt(amount(a,c=>c.v))+' vizualizări · '+fmt(amount(a,c=>c.likes))+' aprecieri</p>')})}
function csv(file,rows){
 const safe=x=>'"'+String(x).replace(/^[\s]*[=+@-]/,"'$&").replaceAll('"','""')+'"'
 const url=URL.createObjectURL(new Blob(['\uFEFF'+rows.map(a=>a.map(safe).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}))
 let a=document.createElement('a');a.href=url;a.download=file+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)
}
function exportReport(i){csv('ClipRush-'+(i+1),[['Campanie','Platformă','Clip','Vizualizări','Aprecieri','Cost lei'],...verified().filter(c=>c.i===i).map(c=>[camps[i].n,nets[c.n],c.url||'Demo',c.v,c.likes,c.gross/100])])}
function members(){return box(row('<b>'+esc(db.name)+'</b>',btn(ops.block?'Reactivează':'Suspendă','suspend()','sub'))+'<p>'+badge()+' · '+db.clips.length+' clipuri · '+lei(balance())+' disponibili</p>'+list(db.accounts,a=>'<p>'+nets[a.net]+' · @'+esc(a.id)+' · '+(a.ok?'Verificat':'Neconfirmat')+'</p>'))+box(row(esc(ops.name),'Brand demo'))}
function suspend(){ops.block=!ops.block;logEvent(ops.block?'Creator suspendat':'Creator reactivat');note(ops.block?'Trimiterile și retragerile sunt suspendate.':'Cont reactivat.');draw()}
function requestCash(d){
 const cents=E.cents(+d.sum)
 if(!Ledger.request(ops.cash,cents,E.cents(balance()),E.cents(ops.min),creator&&!ops.block&&db.contractDone))return err('Verifică soldul, pragul minim și starea contului.')
 logEvent('Retragere solicitată · '+money(cents));note('Cererea a fost trimisă administratorului.');go('wallet')
}
const cashStatus={pending:'În analiză',paid:'Plătită · demo',rejected:'Respinsă'}
function cashList(){return list(ops.cash,(r,i)=>box(row('<b>'+money(r.cents)+'</b>',cashStatus[r.status])+'<small>'+stamp(r.at)+'</small>'+(admin&&r.status==='pending'?'<div class="reviewButtons tools">'+btn('Aprobă plata demo','resolveCash('+i+',true)','sub')+btn('Respinge','resolveCash('+i+',false)','sub')+'</div>':'')))}
function resolveCash(i,ok){
 let r=ops.cash[i];if(!admin||r.status!=='pending')return
 if(ok&&(ops.block||!db.contractDone||!ops.checked))return popup('Plată blocată','<p>Verifică starea creatorului și confirmă contractul demo înainte de aprobare.</p>'+link('agreements','Contracte','primary'))
 if(!Ledger.resolve(r,payments,ok,ops.checked&&!ops.block&&db.contractDone))return
 if(ok)localStorage.orbitPayments=JSON.stringify(payments)
 let t='Retragere · '+money(r.cents)+' · '+cashStatus[r.status];logEvent(t);note(t);draw()
}
function payouts(){return box(row('În analiză · '+money(reserved()),btn('Export CSV','cashExport()','sub'))+'<p>Cererile aprobate sunt marcate ca plătite doar în demo.</p>')+(cashList()||empty('Nu există cereri. Solicită o retragere din portofelul creatorului.'))}
function cashExport(){csv('Retrageri-demo',[['Creator','Sumă lei','Stare','Data'],...ops.cash.map(r=>[db.name,r.cents/100,cashStatus[r.status],stamp(r.at)])]);logEvent('Export retrageri demo')}
function agreements(){return box(row(esc(db.name),!db.contractDone?'Necompletat':ops.checked?'Verificat':btn('Confirmă verificarea','confirmContract()','sub'))+'<p>Se verifică doar starea contractului demo. Datele de identitate nu sunt stocate.</p>')}
function confirmContract(){ops.checked=true;logEvent('Contract demo verificat');note('Contract verificat.');draw()}
function billing(){return box('<b>Facturare demo</b><p>SmartBill nu este conectat. Documentele sunt simulări fără valoare fiscală.</p>'+(admin?btn('Document nou','issue()','primary'):''))+(list(ops.bills,b=>box(row('<b>'+esc(b.no)+'</b>',money(b.cents))+'<p>'+esc(b.title)+' · '+stamp(b.at)+'</p>'+btn('Descarcă CSV','billExport('+ops.bills.indexOf(b)+')','sub')))||empty('Niciun document emis.'))}
function issue(){
 let ready=ids().filter(i=>['live','paused','done'].includes(state(i))&&!ops.bills.some(b=>b.i===i))
 if(!ready.length)return popup('Facturare','Toate campaniile aprobate au documente.')
 popup('Document demonstrativ',`<label>Campanie și buget<select name="i">${list(ready,i=>`<option value="${i}">${esc(camps[i].n)} · ${lei(camps[i].budget)}</option>`)}</select></label><p>Un document per campanie, pentru bugetul aprobat.</p>${primary('Emite în demo')}`,d=>{
 const i=+d.i,b={no:'DEMO-'+(ops.bills.length+1),i,title:camps[i].n,cents:E.cents(camps[i].budget),at:Date.now()}
 ops.bills.unshift(b);logEvent('Emitere · '+b.no);go('billing')
 })
}
function billExport(i){let b=ops.bills[i];csv(b.no,[['Fără valoare fiscală','Campanie','Buget lei'],[b.no,b.title,b.cents/100]])}
function levels(){return box('<form onsubmit="changeLevels(event)">'+list(E.levels.slice(1),([t,c,v],j)=>`<h3>${t}</h3><div class="pair"><label>Clipuri plătite<input name="c${j}" type="number" min="1" max="1000000" required value="${c}"></label><label>Vizualizări<input name="v${j}" type="number" min="1" max="1000000000" required value="${v}"></label></div>`)+primary('Salvează pragurile')+'</form>')}
function changeLevels(e){
 e.preventDefault();let data=new FormData(e.target),a=E.levels.map(([n,c,v],j)=>j?[n,+data.get('c'+(j-1)),+data.get('v'+(j-1))]:[n,c,v])
 if(a.some((x,j)=>j&&(x[1]<=a[j-1][1]||x[2]<=a[j-1][2])))return popup('Praguri invalide','Ambele praguri trebuie să crească la fiecare rang.')
 ops.levels=a;E.levels.splice(0,E.levels.length,...a);logEvent('Praguri actualizate');popup('Praguri salvate','Rangul creatorului este acum '+badge()+'.')
}
function referrals(){return box(row(esc(db.name),esc(db.code))+'<p>'+db.refs.length+' înscrieri simulate · '+shareNow()+'% pentru clipuri noi</p>'+list(db.refs,x=>'<p>@'+esc(x)+'</p>')+(db.bonus?btn('Revocă bonusul',"db.bonus=false;logEvent('Bonus revocat');draw()",'sub'):''))}
function inbox(){return list(db.tickets,(t,i)=>box(row('<b>'+esc(t.title)+'</b>',t.reply?'Rezolvat':btn('Răspunde','reply('+i+')','sub'))+'<p>'+esc(t.msg)+'</p>'+(t.reply?'<p>'+esc(t.reply)+'</p>':'')))||empty('Nu sunt tichete. Creatorul poate deschide unul în Ajutor.')}
function reply(i){popup('Răspuns la tichet','<label>Mesaj<textarea name="msg" required maxlength="600"></textarea></label>'+primary('Răspunde în demo'),d=>{if(!d.msg.trim())return err('Introdu mesajul.');db.tickets[i].reply=d.msg;logEvent('Tichet rezolvat');note('Ai primit un răspuns în Ajutor.');go('inbox')})}
function config(){return box(`<form onsubmit="configure(event)"><h2>Reguli de plată</h2><label>Comision pentru clipurile noi fără bonus (%)<input type="number" name="fee" min="0" max="99" required value="${ops.fee}"></label><label>Retragere minimă (lei)<input type="number" min=".01" step=".01" max="1000000" name="minimum" required value="${ops.min}"></label>${primary('Salvează regulile')}</form>`)+box('<h2>Integrări</h2>'+list(['Instagram','TikTok','SmartBill'],t=>row(t,'Neconectat'))+'<p>Cheile API se configurează exclusiv pe server. Acest demo folosește date locale.</p>')}
function configure(e){e.preventDefault();let a=new FormData(e.target);ops.fee=+a.get('fee');ops.min=+a.get('minimum');logEvent('Comision '+ops.fee+'% · minim '+lei(ops.min));popup('Setări salvate','Clipurile existente păstrează procentul inițial.')}
function business(){return box(row('<b>'+esc(ops.name)+'</b>',btn('Editează','editBusiness()','sub'))+'<p>Brand demo · '+ids().length+' campanii</p>')}
function editBusiness(){popup('Profil brand','<label>Denumire<input required maxlength="40" name="title" value="'+esc(ops.name)+'"></label>'+primary('Salvează'),d=>{if(!d.title.trim())return err('Introdu denumirea.');ops.name=d.title.trim();logEvent('Profil brand editat');go('business')})}
function logs(n){return list(ops.log.slice(0,n),r=>box('<small>'+stamp(r.at)+' · '+roles[r.role]+'</small>'+esc(r.text)))||empty('Acțiunile din demo vor apărea aici.')}
function audit(){return logs(ops.log.length)}
Object.keys(ops.records).forEach(i=>Object.assign(camps[i],ops.records[i].patch||{}))
window.addEventListener('storage',e=>{if(e.key==='orbitStudio'||e.key==='orbitPayments')location.reload()})
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
draw()

