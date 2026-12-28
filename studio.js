const $=q=>document.querySelector(q), modal=$('dialog'),fmt=n=>n.toLocaleString('ro-RO',{maximumFractionDigits:2}),lei=n=>fmt(n)+' lei'
const camps=[
{n:'Din culise',tag:'Podcast',rate:2.5,v:1,budget:10000,used:6200,views:128000,brief:'Alege un moment surprinzător din interviu. Păstrează contextul și adaugă subtitrări în română.'},
{n:'Ultima rundă',tag:'Gaming',rate:2,v:2,budget:5000,used:1750,views:96000,brief:'Surprinde reacția jucătoarei și momentul decisiv din meci în maximum 45 de secunde.'},
{n:'Street Session',tag:'Sport',rate:3,v:0,budget:8000,used:6000,views:84000,brief:'Montează o secvență verticală de 15–30 de secunde. Include elanul, trucul și aterizarea.'}]
const paths={play:'M7 4L20 12L7 20Z',pause:'M8 5V19M16 5V19',mute:'M3 9H7L12 5V19L7 15H3ZM16 9L22 15M22 9L16 15',wallet:'M21 7H5a2 2 0 0 1 0-4h13v4M3 5v14a2 2 0 0 0 2 2h16V7M21 12h-6v4h6',eye:'M2 12Q12 -4 22 12Q12 28 2 12ZM9 12a3 3 0 1 0 6 0a3 3 0 1 0 -6 0',star:'M12 2Q12 12 22 12Q12 12 12 22Q12 12 2 12Q12 12 12 2Z',film:'M3 6H21V20H3ZM3 6L20 2M8 6L10 3M14 6L16 3M10 10L15 13L10 16Z',cup:'M7 3H17V9Q17 16 12 16Q7 16 7 9ZM7 5H3Q3 12 8 12M17 5H21Q21 12 16 12M12 16V21M7 21H17',menu:'M3 6H21M3 12H21M3 18H21'}
const icon=k=>'<svg width="20" height="20" viewBox="0 0 24 24" fill="'+(['star','play'].includes(k)?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[k]+'"/></svg>'

Object.assign(paths,{dashboard:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',explore:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M16 8l-3 5-5 3 3-5z',stats:'M3 3v18h18M8 16v-5m5 5V5m5 11V8',rank:'M19 9a7 7 0 1 1-14 0 7 7 0 1 1 14 0M7 14l-2 8 7-4 7 4-2-8',social:'M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0V8v5q1 6 6 0A10 10 0 1 0 17 21',bell:'M4 17h16l-2-4V9a6 6 0 0 0-12 0v4zM10 21h4',profile:'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 7 0 0 1 16 0',guide:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M10 8l6 4-6 4z',help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4 3l-1 2m0 3h.01',bookmark:'M5 3h14v18l-7-5-7 5z',plus:'M5 12h14M12 5v14'})
const pages={dashboard:'Acasă',explore:'Campanii',film:'Clipurile mele',stats:'Statistici',cup:'Clasament',rank:'Rangul meu',wallet:'Portofel',contract:'Contract de colaborare',social:'Conturi sociale',bell:'Notificări',profile:'Profil',guide:'Ghid',help:'Ajutor'}
const nets=['TikTok','Instagram','Facebook'], statuses=['Verificate','În așteptare','Respinse','Istoric'],periods=['Săptămână','Lună','Total']
let db=JSON.parse(localStorage.orbitStudio||'null')||{name:'Mara P.',accounts:[{net:0,id:'mara.demo',ok:true}],clips:[{i:0,n:0,s:0,v:128000},{i:1,n:1,s:0,v:96000}],tickets:[],notes:['Bine ai venit în ClipRush! Explorează campaniile și alege primul tău montaj.'],read:0}
let fav=JSON.parse(localStorage.orbitSaved||'[]'),payments=JSON.parse(localStorage.orbitPayments||'[]')
let page,cat=0,net=0,kind=0,platform=0,order=0,period=0,query='',accountNet=0
const save=()=>localStorage.orbitStudio=JSON.stringify(db),note=t=>{db.notes.unshift(t);save()},balance=()=>Ledger.available(earned(),payments,ops.cash)/100
const esc=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const list=(arr,f)=>arr.map(f).join(''),row=(a,b='')=>`<div class="row"><div>${a}</div>${b}</div>`,box=s=>`<div class="box">${s}</div>`,btn=(t,act,cl='')=>`<button ${cl.startsWith("mark")?'aria-label="Favorite"':cl==="hamb"?'aria-label="Meniu"':""} class="${cl}" onclick="${act}">${t}</button>`,link=(p,t=pages[p],cl='')=>`<a href="#${p}" class="${cl}">${t}</a>`,tabs=(arr,x,key)=>`<div class="tabs">${list(arr,(t,i)=>btn(t,key+'='+i+';draw()',x===i?'on':''))}</div>`,bar=p=>`<div class="bar"><i style="width:${Math.min(100,p)}%"></i></div>`
const metric=(t,n)=>box(`<small>${t}</small><strong>${n}</strong>`),empty=t=>box(`<p>${t}</p>`),go=p=>{modal.close();if(page===p)draw();else location.hash=p}
function popup(t,s,submit){$('article').innerHTML=`<h2>${t}</h2>`+(submit?`<form>${s}<p id="error" role="alert"></p></form>`:s);if(submit)$('dialog form').onsubmit=e=>{e.preventDefault();submit(Object.fromEntries(new FormData(e.target)))};if(!modal.open)modal.showModal()}
const err=t=>$('#error').textContent=t
const primary=t=>`<button class="primary">${t}</button>`
const brand=`<a class="logo" href="index.html#home"><i></i>ClipRush</a>`
const avatar=()=>`<span class="avatar">${esc(db.name.slice(0,1).toUpperCase())}</span>`
function draw(){
const detail=detailId()
document.body.classList.toggle('viewBrief',detail>=0)
if(!creator){showOps();return}
if(detail>=0)page='explore'
else
page=location.hash!=="#review"&&Object.hasOwn(pages,location.hash.slice(1))?location.hash.slice(1):'dashboard'
document.body.classList.toggle("agreement",page==="contract");document.title=pages[page]+' · ClipRush'
if(page==='bell'){db.read=db.notes.length;save()}
$('aside').innerHTML=brand+(detail>=0&&!openCamp(detail)?'':btn(icon('plus')+'Trimite un clip',detail>=0?'send('+detail+')':'send()','primary'))+list(Object.keys(pages).filter(k=>k!=="contract"&&k!=="review"),(p,i)=>([0,2,7].includes(i)?`<small>${i===0?'Descoperă':i===2?'Activitate':'Cont'}</small>`:'')+link(p,icon(p)+pages[p],(page===p||page==='contract'&&p==='wallet')?'on':''))+link('profile',avatar()+`<div>${esc(db.name)}<small>${badge()} · ${lei(balance())}</small></div>`,'account')
$('main').innerHTML=`<header>${btn(icon('menu'),"document.body.classList.toggle('open')",'hamb')}<h1>${detail>=0?'Fișa campaniei':page==='dashboard'?'Salut, '+esc(db.name.split(' ')[0])+'!':pages[page]}</h1>${chooseRole()}${link('bell',icon('bell')+(db.notes.length>db.read?'<i></i>':''),'bell')}${link('profile',avatar())}</header><div class="content">${detail>=0?campaignPage(detail):screens[page]()}</div>`
if(detail>=0){forecast(detail);watchBrief()}
}
camps.push({...camps[0],n:'După microfon',budget:4000,used:4000})
const networks=[[0,1,2],[0,1],[1,2],[0,2]]
function bookmark(i){fav=fav.includes(i)?fav.filter(j=>j!==i):fav.concat(i);localStorage.orbitSaved=JSON.stringify(fav);draw()}
function campaign(c,i){
let p=Math.round(100*c.used/c.budget)
return `<div class="campaign"><button class="cover" onclick="brief(${i})" style="background-image:linear-gradient(0deg,#17132c,transparent 85%),url(${c.v}.jpg)"><span>${c.tag}</span><b>${esc(c.n)}</b></button>${btn(icon('bookmark'),'bookmark('+i+')','mark '+(fav.includes(i)?'marked':''))}<div class="pad">${row(networks[i].map(n=>nets[n]).join(' · '),`<b class="green">${rateLabel(c,i)} / 1K</b>`)}${bar(p)}${row(!openCamp(i)?'Încheiată':lei(c.budget-c.used)+' disponibili',`<b>${p}% utilizat</b>`)}<small>Buget ${lei(c.budget)} · ${([86,44,58,98][i]||0)+db.clips.filter(x=>!x.s&&x.i===i&&!x.initial).length} clipuri · ${fmt(Math.round((c.used-db.clips.filter(x=>x.i===i).reduce((a,x)=>a+((x.gross||0)-(x.initial||0))/100,0))*1000/c.rate)+db.clips.filter(x=>!x.s&&x.i===i).reduce((a,x)=>a+x.v-(x.initialViews||0),0))} viz.</small></div></div>`
}
function explore(){return tabs(['Toate','Branduri','Personal brand','Noi','Favorite'],cat,'cat')+`<div class="tools">${tabs(['Toate rețelele',...nets],net,'net')}<input type="search" placeholder="Caută o campanie" aria-label="Caută campanii" value="${esc(query)}" oninput="query=this.value;document.getElementById('results').innerHTML=results()"></div><div id="results">${results()}</div>`}



function send(i=0){
if(ops.block)return popup("Cont suspendat","Contactează echipa prin Ajutor.")
document.body.classList.remove('open');if(!openCamp(i)){i=camps.findIndex((c,j)=>openCamp(j));if(i<0)return popup('Campanii','<p>Nu mai sunt campanii active.</p>')}
let accounts=db.accounts.filter(a=>a.ok&&networks[i].includes(a.net))
popup('Trimite un clip',`<label>Campanie<select onchange="send(+this.value)">${list(indices().filter(openCamp),j=>`<option value="${j}" ${i===j?'selected':''}>${esc(camps[j].n)}</option>`)}</select></label><p>${esc(camps[i].brief)}</p>${accounts.length?`<label>Cont<select name="a">${list(accounts,(a,j)=>`<option value="${j}">${nets[a.net]} · @${esc(a.id)}</option>`)}</select></label><label>Link public<input required type="url" name="url" placeholder="https://…"></label>${btn('Folosește un exemplu',"example("+i+")","sub").replace('<button','<button type="button"')}<p>Simulare locală. Nu publicăm și nu verificăm postarea online.</p>${primary('Trimite pentru verificare')}`:link('social','Adaugă un cont compatibil','primary')}`,d=>{
let a=accounts[d.a],u=new URL(d.url),host=['tiktok.com','instagram.com','facebook.com'][a.net]
if(u.protocol!=='https:'||u.username||u.password||!(u.hostname===host||u.hostname.endsWith('.'+host))||![/\/video\/\d+|^\/t\/.+/,/^\/(reels?|p)\/[\w-]+/,/\/(reel|videos)\/\d+/][a.net].test(u.pathname))return err('Introdu linkul HTTPS al unei postări de pe '+nets[a.net]+'.')
let url=host+u.pathname.replace(/\/$/,'')
if(db.clips.some(c=>c.url&&OrbitEngine.postKey(c.url)===OrbitEngine.postKey(url)))return err('Ai trimis deja acest clip.')
logEvent("Clip trimis · "+camps[i].n);db.clips.unshift({i,n:a.net,url,s:1,v:0,net:0,gross:0,likes:0,created:Date.now(),share:shareNow()});note('Clipul pentru „'+camps[i].n+'” a intrat în verificare.');kind=1;order=platform=0;go('film')
})
}
function example(i){let a=db.accounts.filter(a=>a.ok&&networks[i].includes(a.net))[$('select[name=a]').value];$('input[name=url]').value='https://www.'+['tiktok.com/@'+a.id+'/video/','instagram.com/reel/','facebook.com/reel/'][a.net]+Date.now()}
function clips(){
let items=db.clips.filter(c=>(kind===3||(c.review?1:c.s)===kind)&&(!platform||c.n===platform-1))
if(order)items.reverse()
return tabs(statuses.map((t,i)=>t+' · '+db.clips.filter(c=>i===3||(c.review?1:c.s)===i).length),kind,'kind')+`<div class="tools">${tabs(['Toate',...nets],platform,'platform')}${tabs(['Cele mai noi','Cele mai vechi'],order,'order')}</div>`+(list(items,reviewItem)||empty('Niciun clip în această categorie. '+link('explore','Vezi campaniile')))
}


function chart(){
let {values,labels,total}=series();if(period===2)return box(row("Câștiguri totale","<strong>"+lei(total)+"</strong>"))
let pts=values.map((n,i)=>[10+580*i/(values.length-1),157-140*n/Math.max(1,...values)])
let path='M'+pts.join(' L')
return box(row('<small>Câștiguri · '+periods[period]+'</small><strong>'+lei(total)+'</strong>',link('stats','Statistici'))+`<svg class="plot" viewBox="0 0 600 180" role="img" aria-label="Câștiguri în lei"><defs><linearGradient id="fill" x2="0" y2="1"><stop stop-color="#ab78ff" stop-opacity=".55"/><stop offset="1" stop-color="#ad72ff" stop-opacity="0"/></linearGradient></defs><path d="M10 24H590M10 69H590M10 114H590M10 159H590" stroke="#ffffff22" stroke-dasharray="5 6"/><path d="${path}V180H10Z" fill="url(#fill)"/><path d="${path}" fill="none" stroke="#bc90ff" stroke-width="4" stroke-linejoin="round"/>${list(pts,([x,y],i)=>`<circle cx="${x}" cy="${y}" r="6" fill="white" stroke="#ab72ff" stroke-width="3"><title>${labels[i]} · ${values[i]} lei</title></circle>`)}</svg><div class="row">${list(labels,x=>'<small>'+x+'</small>')}</div>`)}

function funds(){return `<div class="credit box">${row('<small>Sold disponibil</small><strong>'+lei(balance())+'</strong>',balance()?btn('Retrage','withdraw()','primary'):link('wallet','Portofel','primary'))}</div>`}
function dashboard(){return `<div class="split"><div>${funds()}${chart()}</div><div>${box(row(icon('film')+' Clipurile mele',link('film','Vezi toate'))+'<strong>'+verified().length+' verificate</strong><small>'+db.clips.filter(c=>c.s===1||c.review).length+' în așteptare · ' + fmt(seen())+' vizualizări</small>')}${box(row('<b>'+icon('rank')+' '+badge()+'</b>',link('rank','Rangul meu'))+progress())}${box(row('<b>Invită un prieten</b>',btn('Invită','invite()','sub'))+'<small>'+ (db.bonus?'Tarif integral deblocat în demo':'Deblochează 100% din tariful următoarei campanii.')+'</small>')}</div></div>${row('<h2>Campanii active</h2>',link('explore','Vezi toate'))}<div class="grid">${liveCards()}</div>`}


function cup(){
let people=['Alex M.','Daria T.','Matei V.','Ioana D.','Radu C.',db.name,'Toma B.','Eva C.','Mihai S.','Lara D.']
let scores=[[1540,1280,920,810,711,512,406,364,203,110],[2800,3150,1900,1520,1700,512,1030,720,430,200],[6000,7000,8820,4930,3700,512,2500,1370,1550,840]][period];scores[5]=series().total
let sorted=people.map((t,i)=>({t:esc(t),i,n:scores[i]})).sort((a,b)=>b.n-a.n)
return tabs(periods,period,'period')+`<div class="podium">${list([1,0,2],j=>`<div><span class="avatar">${sorted[j].t[0]}</span><b>${sorted[j].t}</b><small>${lei(sorted[j].n)}</small><strong style="height:${105-j*24}px">${j+1}</strong></div>`)}</div>`+list(sorted.slice(3),({t,i,n},j)=>box(row((j+4)+'　'+t+(i===5?' · Tu':''),'<b>'+lei(n)+'</b>')))}

function wallet(){return `<div class="credit box"><small>Sold disponibil</small><strong>${lei(balance())}</strong>${balance()?btn('Retrage','withdraw()','primary'):''}<p>Simulare locală, fără transfer bancar.</p></div>${contractLink()}<h2>Cereri de retragere</h2>${cashList()||empty("Nu ai cereri.")}<h2>Istoric tranzacții</h2>`+list([...payments.map(n=>['Retragere simulată',-n]),...entries().map(r=>[esc(camps[r.i].n),r.amount/100])],([t,n])=>box(row(t,(n>0?'+':'')+lei(n))))}
function paymentForm(){popup('Retragere demo',`<label>Suma în lei<input required name="sum" type="number" min="${ops.min}" step="0.01" max="${balance()}" value="${balance()}"></label>`+primary('Trimite cererea demo'),requestCash)}
function social(){return box(tabs(nets,accountNet,'accountNet')+`<form onsubmit="addAccount(event)"><label>Nume de utilizator<input name="handle" placeholder="@nume" required maxlength="32"></label><p>Folosește un nume fictiv. Verificarea este simulată în browser.</p>${primary('Adaugă contul')}</form>`)+list(db.accounts,(a,j)=>box(row(nets[a.net]+' · @'+esc(a.id),a.ok?'Verificat · demo':btn('Simulează verificarea','db.accounts['+j+'].ok=true;save();draw()','sub'))+(a.ok?'':'<p>Cod pentru biografie în demo · '+a.code+'</p>')))}
function addAccount(e){e.preventDefault();let input=e.target.handle,id=input.value.trim().replace(/^@/,'');input.oninput=()=>input.setCustomValidity('');if(!/^[a-z0-9._]{2,30}$/i.test(id)||db.accounts.some(a=>a.net===accountNet&&a.id.toLowerCase()===id.toLowerCase())){input.setCustomValidity('Nume invalid sau deja adăugat.');return input.reportValidity()}db.accounts.push({id,net:accountNet,code:'CR'+Date.now().toString().slice(-5)});save();draw()}
function profile(){return box(row(avatar()+' '+esc(db.name)+' · '+badge(),btn('Editează','edit()','sub')))+metrics()+contractLink()+box(btn('Invită un prieten','invite()','sub'))+list(['rank','social','bell','help','guide','cup','wallet'],p=>link(p,icon(p)+' '+pages[p],'box'))+btn('Ieși din cont',"localStorage.removeItem('orbitUser');location.replace('index.html#home')",'sub')}
function edit(){popup('Editează profilul',`<label>Nume afișat<input name="name" required maxlength="26" value="${esc(db.name)}"></label>`+primary('Salvează'),d=>{if(!d.name.trim())return err('Introdu un nume.');db.name=d.name.trim();save();go('profile')})}
function guide(){return `<div class="split"><video controls playsinline src="1.mp4" poster="1.jpg"></video><div>`+list(['Alege o campanie și descarcă materialul demo din fișa ei.','Montează în format vertical, 1080 × 1920. Ține subtitrările în centru, departe de butoanele laterale.','Alege contul social și trimite linkul postării. În demo poți folosi un exemplu.','Urmărește starea în Clipurile mele. Doar vizualizările eligibile intră în calcul.'],(t,i)=>box('<b>'+['Campania','Montajul','Postarea','Plata'][i]+'</b><p>'+t+'</p>'))+link('explore','Vezi campaniile','primary')+'</div></div>'}
function help(){return box('<b>Ai nevoie de ajutor?</b><p>Tichetele demo rămân în acest browser. Evită datele personale.</p>'+btn('Tichet nou','ticket()','primary'))+'<h2>Tichetele mele</h2>'+(list(db.tickets,t=>box(row(esc(t.title),t.reply?'Rezolvat':'Deschis · demo')+'<p>'+esc(t.msg)+'</p>'+(t.reply?'<b>Răspuns</b><p>'+esc(t.reply)+'</p>':'')))||empty('Nu ai tichete deschise.'))}
function ticket(){popup('Tichet nou','<label>Subiect<input required name="title" maxlength="70"></label><label>Mesaj<textarea required name="msg" maxlength="600"></textarea></label>'+primary('Salvează tichetul demo'),d=>{if(!d.title.trim()||!d.msg.trim())return err('Completează ambele câmpuri.');db.tickets.unshift(d);note('Tichet salvat local · '+d.title);go('help')})}
const screens={contract, dashboard,explore,film:clips,stats,cup,rank,wallet,social,bell:()=>list(db.notes,t=>box(icon('bell')+' '+esc(t))),profile,guide,help}
window.onhashchange=()=>{modal.close();document.body.classList.remove('open');draw();window.scrollTo(0,0);if(page!=="contract"){resetDraft();if(resumePayment&&page==="wallet"&&balance())paymentForm();resumePayment=false}}
document.addEventListener('click',e=>{if(!e.target.closest('.hamb')&&(!e.target.closest('aside')||e.target.closest('a')))document.body.classList.remove('open')})
modal.onclose=()=>{if(!modal.open){modal.classList.remove('sheet');$('article').innerHTML=''}}

paths.document='M6 2h8l5 5v15H5V2h1M14 2v6h5M9 12h6M9 16h6'
const contractLink=()=>link('contract',row(icon('document')+' Contractul meu','<small>'+(db.contractDone?'Semnat · demo':'De completat')+'</small>'),'box')
let step=0,draft={},resumePayment=false,fromWithdrawal=false
function resetDraft(){step=0;draft={};fromWithdrawal=false}
function withdraw(){
 if(ops.block||balance()<ops.min)return popup("Retragere indisponibilă",ops.block?"Cont suspendat.":"Pragul minim este "+lei(ops.min)+".")
 if(!balance())return
 if(db.contractDone)return paymentForm()
 modal.classList.add('sheet')
 popup('Retrage bani',`<div class="paper">${icon('document')}</div><h3>Mai întâi, contractul</h3><p>Înainte de prima retragere, completezi și semnezi contractul de colaborare o singură dată. În demo folosești date fictive de identitate și un IBAN de test.</p>`+btn('Completează contractul',"fromWithdrawal=true;go('contract')",'primary'))
}
const fields=[
 ['full','Nume și prenume','Mara Exemplu','Cel puțin două cuvinte.',60],
 ['pid','CNP','0000000000000','13 cifre fictive.',13],
 ['series','Serie CI','XX','',2],['number','Număr CI','000000','',6],
 ['address','Domiciliu','Brașov, Str. Exemplu nr. 10, jud. Brașov','Localitate, stradă, număr și județ.',140],
 ['phone','Telefon','0700 000 000','',18],
 ['mail','E-mail','mara@example.invalid','',80],
 ['bank','Cont IBAN','RO00 DEMO 0000 0000 0000 0000','IBAN românesc fictiv, 24 de caractere.',32]]
function field([key,title,sample,help,max]){
 const numeric=['pid','number','phone'].includes(key)
 return `<label>${title}<input autocomplete="off" name="${key}" maxlength="${max}" ${numeric?'inputmode="numeric"':''} ${key==='mail'?'type="email"':''} required placeholder="${sample}" value="${esc(draft[key]||'')}">${help?'<small>'+help+'</small>':''}</label>`
}
function fillDemo(){fields.forEach(([key,,sample])=>{let input=$('#agreementForm').elements[key];input.value=sample;input.setCustomValidity('')})}
function contract(){
 if(db.contractDone)return box(`<div class="paper">${icon('document')}</div><h2>Contract semnat în demo</h2><p>Poți solicita o retragere simulată. Am păstrat doar starea contractului în acest browser.</p>${link('wallet','Deschide portofelul','primary')}${btn('Reia demonstrația contractului','delete db.contractDone;ops.checked=false;save();resetDraft();draw()','sub')}`)
 const steps=['Datele tale','Activitate','Semnătură']
 let part
 if(step===0)part=`<div class="testline">${btn('Completează cu date fictive','fillDemo()','sub').replace('<button','<button type="button"')}</div>${field(fields[0])}${field(fields[1])}<div class="idpair">${field(fields[2])}${field(fields[3])}</div>${list(fields.slice(4),field)}`
 if(step===1)part=`<label>Activitatea ta<select name="work"><option>Montaj și publicare de clipuri scurte</option><option ${draft.work?.startsWith('Montaj de')?'selected':''}>Montaj de materiale video</option></select></label><fieldset><legend>Unde publici clipurile?</legend>${list(nets,t=>`<label class="check"><input type="checkbox" name="channels" value="${t}" ${(draft.channels||[]).includes(t)?'checked':''}>${t}</label>`)}</fieldset><p>Poți alege mai multe platforme.</p>`
 if(step===2)part=`<h2>Verifică rezumatul</h2><p>${esc(draft.full)} · ${esc(draft.mail)}</p><p>${esc(draft.work)}<br>${esc(draft.channels.join(' · '))}</p><p>IBAN · •••• ${esc(draft.bank.slice(-4))}</p><hr><h3>Contract demonstrativ</h3><p>Creatorul editează materialele autorizate și publică videoclipurile conform cerințelor campaniei. Câștigurile simulate se calculează în funcție de vizualizările eligibile și tariful afișat.</p><label class="check"><input type="checkbox" required>Am verificat rezumatul și înțeleg că semnarea este fictivă, fără efect juridic.</label>`
 return `<p>Completezi contractul o singură dată, înainte de prima retragere. Folosește doar date fictive. Datele din formular se șterg când închei sau părăsești acest flux.</p><div class="steps">${list(steps,(t,i)=>`<button ${i>=step?'disabled':''} class="${i===step?'primary':''}" onclick="backStep(${i})">${i+1}. ${t}</button>`)}</div><form class="box" id="agreementForm" autocomplete="off" oninput="event.target.setCustomValidity('')" onsubmit="nextStep(event)">${part}<p role="alert" id="contractError"></p><div class="flowBtns">${step?`<button type="button" class="sub" onclick="backStep(${step-1})">Înapoi</button>`:''}${primary(step===2?'Simulează semnarea':'Continuă')}</div></form>${link('wallet','Înapoi la portofel')}`
}
function readDraft(){let data=new FormData($('#agreementForm'));if(step===1)draft.channels=data.getAll('channels');for(let [k,v] of data)if(k!=='channels')draft[k]=v.trim()}
function backStep(i){readDraft();step=i;draw();window.scrollTo(0,0)}
function nextStep(e){
 e.preventDefault();readDraft()
 if(step===0){
 const tests={full:/^\S+\s+\S+/,pid:/^\d{13}$/,series:/^[a-z]{2}$/i,number:/^\d{6}$/,address:/.{5,}/,phone:/^\+?\d{9,15}$/,bank:/^RO\d{2}[a-z]{4}[a-z0-9]{16}$/i}
 for(let k in tests){let v=draft[k];if(k==='bank'||k==='phone')v=v.replace(/\s/g,'')
 if(!tests[k].test(v)){let el=e.target.elements[k];el.setCustomValidity('Verifică formatul sau folosește datele fictive din exemplu.');el.reportValidity();return}}
 }
 if(step===1&&!draft.channels.length){$('#contractError').textContent='Selectează cel puțin o platformă.';return}
 if(step<2){step++;draw();window.scrollTo(0,0);return}
 db.contractDone=true;ops.checked=false;logEvent('Contract semnat în demo');resumePayment=fromWithdrawal;resetDraft()
 if(resumePayment)go('wallet');else draw()

}

const E=OrbitEngine, money=n=>lei(n/100)
paths.review=paths.eye;pages.review='Verificări';screens.review=reviews
db.extra??=[];db.refs??=[];db.code??='CR-'+Math.random().toString(36).slice(2,9).toUpperCase()
db.start??=Date.now()
db.extra.forEach(c=>{camps.push({...c,used:0});networks.push(c.channels)})
db.clips.forEach(c=>{
 if(c.share===undefined){
 c.share=c.s===0||db.bonus?100:90;c.created=db.start
 c.net=c.gross=c.s===0?Math.round(c.v*camps[c.i].rate/10):0
 c.initial=c.net;c.initialViews=c.v;c.likes=Math.round(c.v*.04)
 }
 let camp=camps[c.i];camp.used=(E.cents(camp.used)+(c.gross||0)-(c.initial||0))/100
})
save()
const paid=()=>db.clips.filter(c=>c.net>0),paidViews=()=>paid().reduce((s,c)=>s+c.v,0),level=()=>E.rank(paid().length,paidViews()),badge=()=>E.levels[level()][0]
const earned=()=>db.clips.reduce((s,c)=>s+(c.net||0),0)
const verified=()=>db.clips.filter(c=>!c.s&&!c.review)
const seen=()=>db.clips.filter(c=>!c.s).reduce((s,c)=>s+c.v,0)
const openCamp=i=>state(i)==='live'
const indices=()=>[...camps.slice(4).map((_,i)=>i+4).reverse(),0,1,2,3]
function liveCards(){return list(indices().filter(openCamp),i=>campaign(camps[i],i))||empty('Momentan nu sunt campanii active.')}
function results(){
 const matches=i=>(!net||networks[i].includes(net-1))&&[true,i===1||i===2||i>3,i===0||i===3,i===2||i>3,fav.includes(i)][cat]&&camps[i].n.toLowerCase().includes(query.trim().toLowerCase())
 return list([true,false],active=>{
 const ids=indices().filter(i=>['live','done'].includes(state(i))&&matches(i)&&openCamp(i)===active)
 return `<h2>${active?'Campanii active':'Campanii încheiate'} (${ids.length})</h2><div class="grid">${list(ids,i=>campaign(camps[i],i))||empty('Nicio campanie pentru selecția ta.')}</div>`})
}
function createCamp(){
 popup('Campanie nouă',`<p>Mod brand · Campanie locală. Plățile simulate se calculează doar pentru vizualizări.</p>
 <label>Format<select name="kind"><option>Clipping</option><option>UGC Performance</option><option>UGC Product</option><option>UGC Hybrid</option></select></label>
 <label>Nume<input required maxlength="45" name="title" placeholder="Numele campaniei"></label>
 <label>Copertă demo<select name="source">${list(camps.slice(0,3),(c,i)=>`<option value="${i}">${c.tag}</option>`)}</select></label>
 <label>Cerințe<textarea name="brief" required maxlength="500" placeholder="Descrie filmarea sau montajul, produsele, plata și drepturile de utilizare."></textarea></label>
 <div class="pair">${[['budget','Buget (lei)',3000],['rate','Lei / 1.000 viz.',2.5],['min','Prag vizualizări',10000],['cap','Plafon / clip (lei)',500]].map(([key,title,n])=>`<label>${title}<input type="number" required name="${key}" min="${key==='min'?1:0.01}" max="${key==='min'?1e9:1000000}" step="${key==='min'?1:0.01}" value="${n}"></label>`).join('')}</div>
 <label>Platformă<select name="network"><option value="">Toate</option>${list(nets,(n,j)=>`<option value="${j}">${n}</option>`)}</select></label>${briefFields({new:true},true)}${primary(admin?'Publică în demo':'Trimite spre aprobare')}`,d=>{
 if(!d.title.trim()||!d.brief.trim()||camps.some(c=>c.n.toLowerCase()===d.title.trim().toLowerCase()))return err('Completează cerințele și alege un nume unic.')
 let src=camps[d.source],c={n:d.title.trim(),tag:d.kind==="Clipping"?src.tag:esc(d.kind),v:src.v,budget:+d.budget,rate:+d.rate,min:+d.min,cap:+d.cap,brief:d.brief.trim(),channels:d.network===''?[0,1,2]:[+d.network]}
 if(d.kind.startsWith('UGC')){d.rules=d.rules||'Filmează material original conform cerințelor. Marchează colaborarea publicitară.';d.texts=d.texts||'Prezintă experiența ta cu produsul.'}Object.assign(c,fieldData(d,c,true));db.extra.push(c);camps.push({...c,used:0});networks.push(c.channels);cat=net=0;query='';record(camps.length-1).status=admin?'live':'pending';mode=0;logEvent('Campanie creată · '+c.n);if(admin)note('Campanie nouă · '+c.n);go('manage')
 })
}
function reviewItem(c){
 const i=db.clips.indexOf(c),camp=camps[c.i],r=c.review
 if(client)return box(row('<b>'+esc(camp.n)+'</b>',money(c.gross))+'<p>'+nets[c.n]+' · '+fmt(c.v)+' vizualizări · '+fmt(c.likes)+' aprecieri</p><small>'+esc(c.url||'Exemplu decontat')+'</small>')
 let state=r?'Verificare manuală':c.s===2?'Respins':c.s?'În așteptare':'Verificat'
 const active=c.s!==2&&openCamp(c.i)&&Date.now()-c.created<=2592000000
 return box(row(`<div class="flex"><img src="${camp.v}.jpg" alt=""><div><b>${esc(camp.n)}</b><small>${nets[c.n]} · ${fmt(c.v)} vizualizări · ${fmt(c.likes)} aprecieri</small><small>${esc(c.url||'Exemplu decontat')}</small></div></div>`,`<div class="${r?'amber':'green'}">${state}<small>${money(c.net)} · ${c.share}% din tarif</small></div>`)+
 (r?`<div class="notice"><b>${fmt(r.views)} vizualizări raportate · în analiză</b><p>${esc(r.flags.join(' '))}</p></div>`:'')+
 (c.reason?'<p>'+esc(c.reason)+'</p>':'')+
 `<div class="tools reviewButtons">${admin&&active&&!r?btn('Simulează statistici','measure('+i+')','sub'):''}${(admin&&r&&active?btn('Aprobă citirea','approve('+i+')','primary'):'')+(admin&&r?btn('Respinge citirea','reject('+i+')','sub'):'')}${c.history?.length?btn('Istoric citiri','historyOf('+i+')','sub'):''}</div>`)
}
function reviews(){
 let queue=db.clips.filter(c=>c.review)
 return box(row('<b>Monitorizare demo</b>',btn('Testează un clip','sampleClip()','primary'))+'<p>Simulează o citire normală sau un vârf de trafic. Citirile suspecte rămân blocate până la o decizie manuală. Doar datele acceptate modifică soldul.</p>')+
 '<h2>De analizat ('+queue.length+')</h2>'+ (list(queue,reviewItem)||empty('Nicio alertă activă.'))+'<h2>Clipuri monitorizate</h2>'+list(db.clips.filter(c=>!c.review&&c.s!==2),reviewItem)
}
function sampleClip(){
 let i=camps.findIndex((c,j)=>openCamp(j)&&networks[j].includes(0))
 if(i<0)return createCamp()
 db.clips.unshift({i,n:0,url:'Demo #'+Date.now(),s:1,v:0,likes:0,net:0,gross:0,share:shareNow(),created:Date.now()})
 save();draw();measure(0)
}
function measure(i){
 if(db.clips[i].review)return go('review')
 const c=db.clips[i],camp=camps[c.i]
 popup('Simulează statistici',`<p>${esc(camp.n)} · ${lei(price(camp,c.n))} / 1.000 · cota ta ${c.share}%</p><div class="tools">${['Normal','Vârf suspect'].map((t,j)=>btn(t,'preset('+i+','+j+')','sub').replace('<button','<button type="button"')).join('')}</div>
 <label>Vizualizări totale<input name="views" type="number" min="0" max="1000000000" required></label>
 <div class="pair"><label>Aprecieri totale<input name="likes" type="number" min="0" max="1000000000" required></label><label>Interval (minute)<input name="minutes" type="number" min="1" max="1000000" required></label></div>
 <div class="notice" id="projection"></div><small>Exemplu local. Nu se citesc date de pe rețelele sociale.</small>${primary('Procesează citirea')}`,()=>{
 try{
 const rec=reading(),flags=E.risk(c,rec.views,rec.likes,rec.minutes)
 if(flags.length){logEvent('Alertă antifraudă · '+camp.n);c.review={...rec,flags};note('Citire blocată pentru verificare · '+camp.n);go('review')}
 else credit(i,rec,false)
 }catch(e){err(e.message)}
 })
 $('dialog form').oninput=()=>projection(i);preset(i,0)
}
function reading(){const d=Object.fromEntries(new FormData($('dialog form')));return {views:+d.views,likes:+d.likes,minutes:+d.minutes}}
function preset(i,j){const c=db.clips[i],v=c.v+(j?120000:20000),f=$('dialog form').elements
 f.views.value=v;f.likes.value=j?c.likes+5:Math.round(v*.04);f.minutes.value=j?2:1440;projection(i)}
function projection(i){
 const c=db.clips[i],camp=camps[c.i],rec=reading(),q=E.quote(c,camp,rec.views)
 try{const flags=E.risk(c,rec.views,rec.likes,rec.minutes)
 $('#projection').innerHTML=row('Buget consumat suplimentar',money(q.gross))+row('Câștig suplimentar',money(q.net))+'<small>'+(flags.length?'Necesită verificare · '+flags.join(' '):rec.views<(camp.min??10000)?'Pragul nu a fost atins.':'Se plătește doar diferența față de ultima citire acceptată.')+'</small>'
 }catch{$('#projection').textContent='Verifică valorile.'}
}
function credit(i,rec,manual){
 let c=db.clips[i],camp=camps[c.i],q=E.settle(c,camp,rec,manual)
 kind=0;c.reason='';logEvent('Citire acceptată · '+camp.n+' · '+money(q.net));note(camp.n+' · '+money(q.net)+' adăugați în sold.');kind=0;platform=0;go(page)
 popup('Citire acceptată',box(row('Vizualizări',fmt(c.v))+row('Câștig suplimentar',money(q.net))+row('Sold disponibil',lei(balance())))+btn('Închide','modal.close()','primary'))
}
function approve(i){let c=db.clips[i];popup('Verificare manuală','<p>'+esc(c.review.flags.join(' '))+'</p><p>Aprobarea va actualiza soldul demo cu '+money(E.quote(c,camps[c.i],c.review.views).net)+'.</p>'+primary('Confirmă aprobarea'),()=>{try{credit(i,c.review,true)}catch(e){err(e.message)}})}
function reject(i){let c=db.clips[i];popup('Respinge citirea','<label>Motiv<input required maxlength="140" name="reason" value="Date neconfirmate"></label>'+primary('Confirmă respingerea'),d=>{
 logEvent('Respingere · '+camps[c.i].n);c.reason=d.reason;c.review=null;if(c.s===1)c.s=2;note('Citire respinsă · '+camps[c.i].n);go(page)
})}
function historyOf(i){popup('Citiri acceptate',list([...db.clips[i].history].reverse(),r=>box(row(fmt(r.views)+' vizualizări',money(r.amount))+'<small>'+new Date(r.at).toLocaleString('ro-RO')+' · '+(r.manual?'Verificare manuală':'Automat')+'</small>')))}
function invite(){
 popup('Invită un prieten',`<p>Codul tău de invitație</p>${box(row('<b>'+db.code+'</b>',btn('Copiază','copyCode(this)','sub').replace('<button','<button type="button"')))}<p>${db.refs.length} înscrieri simulate · ${shareNow()}% din tarif</p><p>Prima înscriere deblochează tariful integral pentru clipurile trimise ulterior. Codul este valabil doar în acest demo local.</p><label>Aliasul fictiv al invitatului<input name="alias" required placeholder="editor.demo" maxlength="30"></label><label>Cod de invitație<input name="code" required value="${db.code}"></label>${primary('Simulează înscrierea')}`,d=>{
 try{E.refer(db,d.alias,d.code);logEvent('Invitație confirmată');note('Invitație confirmată. Tarif integral pentru clipurile noi.');go(page);popup('Invitație confirmată','<p>Primești 100% din tarif pentru noile clipuri.</p>')}catch(e){err(e.message)}
 })
}
async function copyCode(b){try{await navigator.clipboard.writeText(db.code);b.textContent='Copiat'}catch{b.textContent='Copiază manual codul'}}
function progress(){
 const next=E.levels[level()+1];if(!next)return '<p>Ai atins ultimul rang.</p>'
 return bar(paid().length*100/next[1])+'<small>'+paid().length+' / '+next[1]+' clipuri plătite pentru '+next[0]+'</small>'+bar(paidViews()*100/next[2])+'<small>'+fmt(paidViews())+' / '+fmt(next[2])+' vizualizări</small>'
}
function rank(){return `<div class="center"><div class="medal">${icon('cup')}</div><h2>${badge()}</h2>${paid().length} clipuri plătite · ${fmt(paidViews())} vizualizări</div>`+box(progress()+'<p>Ambele praguri trebuie atinse.</p>')+list(E.levels,([name,n,v],i)=>box(row(icon('rank')+' '+name,i===level()?'Rangul tău':i<level()?'Deblocat':n+' clipuri · '+fmt(v)+' viz.')+'<small>'+['Campanii deschise','Insignă de creator','Prioritate la selecție','Campanii exclusive','Colaborări directe'][i]+'</small>'))}


function entries(){
 return db.clips.flatMap(c=>[...(c.initial?[{amount:c.initial,at:db.start}]:[]),...(c.history||[])].filter(r=>r.amount).map(r=>({...r,i:c.i}))).sort((a,b)=>b.at-a.at)
}
function series(){
 const now=new Date(),start=new Date(now.getFullYear(),now.getMonth(),now.getDate())
 start.setDate(start.getDate()-(now.getDay()+6)%7)
 const labels=period===0?['Lu','Ma','Mi','Jo','Vi','Sâ','Du']:period===1?['1–7','8–14','15–21','22–28','29–31']:['Total']
 let values=labels.map(()=>0)
 for(let r of entries()){const d=new Date(r.at)
 if(period===0&&d>=start)values[(d.getDay()+6)%7]+=r.amount
 if(period===1&&d.getMonth()===now.getMonth()&&d.getFullYear()===now.getFullYear())values[Math.floor((d.getDate()-1)/7)]+=r.amount
 if(period===2)values[0]+=r.amount
 }
 return {labels,values:values.map(n=>n/100),total:values.reduce((a,b)=>a+b,0)/100}
}
function metrics(){return '<div class="grid">'+metric('Vizualizări',fmt(seen()))+metric('Clipuri verificate',verified().length)+metric('Câștiguri',money(earned()))+'</div>'}
function stats(){return tabs(periods,period,'period')+chart()+'<h2>Total cont</h2>'+metrics()+'<h2>Plăți</h2>'+box(row('Citiri în analiză',link('film',db.clips.filter(c=>c.review).length+''))+row('Rezervat pentru retrageri',money(reserved()))+row('Retrageri simulate',lei(payments.reduce((a,b)=>a+b,0)))+row('Sold disponibil',link('wallet',lei(balance())))+'<p>Doar citirile acceptate intră în sold. În demo, creditarea este imediată.</p>')+link('film','Vezi clipurile mele')}


