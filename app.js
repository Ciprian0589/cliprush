const $=q=>document.querySelector(q), modal=$('dialog'),fmt=n=>n.toLocaleString('ro-RO',{maximumFractionDigits:2}),lei=n=>fmt(n)+' lei'
const camps=[
{n:'Din culise',tag:'Podcast',rate:2.5,v:1,budget:10000,used:6200,views:128000,brief:'Alege un moment surprinzător din interviu. Păstrează contextul și adaugă subtitrări în română.'},
{n:'Ultima rundă',tag:'Gaming',rate:2,v:2,budget:5000,used:1750,views:96000,brief:'Surprinde reacția jucătoarei și momentul decisiv din meci în maximum 45 de secunde.'},
{n:'Street Session',tag:'Sport',rate:3,v:0,budget:8000,used:6000,views:84000,brief:'Montează o secvență verticală de 15–30 de secunde. Include elanul, trucul și aterizarea.'}]
const originals=[
 {n:'Sunet de studio',tag:'UGC Performance',rate:8,v:1,budget:6000,used:1800,views:35000,brief:'Filmează cu telefonul un test de căști de 30 de secunde. Arată comenzile și explică ce observi în timpul înregistrării. Publică pe Reels. Fără utilizare în reclame.'},
 {n:'Setup de gaming',tag:'UGC Product',rate:6,v:2,budget:4000,used:1600,views:50000,brief:'Primești o tastatură după confirmarea brandului. Filmează despachetarea și un test de sunet de 20 de secunde. Trimite montajul spre aprobare înainte de publicare. Produsul se adaugă remunerației.'},
 {n:'O zi pe placă',tag:'UGC Hybrid',rate:5,v:0,budget:8000,used:2400,views:40000,fixed:100,brief:'Filmează o prezentare originală a echipamentului de skate. Confirmă participarea înainte de filmare. Primești 100 lei pentru clipul aprobat și un bonus pentru vizualizări. Utilizarea în reclame se negociază separat.'}
]
const examples=[...camps,...originals]
const snapshot=JSON.parse(localStorage.orbitStudio||'null')
for(let c of snapshot?.clips||[])if(camps[c.i])camps[c.i].used=(Math.round(camps[c.i].used*100)+(c.gross||0)-(c.initial||0))/100
const names=['Alex M.','Daria T.','Matei V.','Ioana D.','Radu C.','Mara P.']
let user=localStorage.orbitUser, saved=JSON.parse(localStorage.orbitSaved||'[]'), payments=JSON.parse(localStorage.orbitPayments||'[]'),stopMotion=matchMedia('(prefers-reduced-motion: reduce)').matches
const paths={play:'M7 4L20 12L7 20Z',pause:'M8 5V19M16 5V19',mute:'M3 9H7L12 5V19L7 15H3ZM16 9L22 15M22 9L16 15',wallet:'M21 7H5a2 2 0 0 1 0-4h13v4M3 5v14a2 2 0 0 0 2 2h16V7M21 12h-6v4h6',eye:'M2 12Q12 -4 22 12Q12 28 2 12ZM9 12a3 3 0 1 0 6 0a3 3 0 1 0 -6 0',star:'M12 2Q12 12 22 12Q12 12 12 22Q12 12 2 12Q12 12 12 2Z',film:'M3 6H21V20H3ZM3 6L20 2M8 6L10 3M14 6L16 3M10 10L15 13L10 16Z',cup:'M7 3H17V9Q17 16 12 16Q7 16 7 9ZM7 5H3Q3 12 8 12M17 5H21Q21 12 16 12M12 16V21M7 21H17',menu:'M3 6H21M3 12H21M3 18H21'}
const icon=k=>'<svg width="20" height="20" viewBox="0 0 24 24" fill="'+(['star','play'].includes(k)?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[k]+'"/></svg>'
const logo='<a class="logo" href="#home"><i></i>ClipRush</a>'
function show(s){$('article').innerHTML=s;modal.showModal();modal.scrollTop=0}
function link(t,id){return '<a href="#'+id+'">'+t+'</a>'}
function video(i){let c=camps[i];return '<div class="reel"><video muted loop playsinline preload="metadata" '+(stopMotion?'':'autoplay')+' poster="'+c.v+'.jpg" src="'+c.v+'.mp4" aria-label="'+c.n+'"></video><button class="pause" aria-label="Redare sau pauză" onclick="toggle(this)">'+icon(stopMotion?'play':'pause')+'</button><span>'+icon('play')+c.views/1000+'K</span><div class="timeline"></div></div>'}
function toggle(b){let v=b.previousElementSibling;if(v.paused){v.play();delete v.dataset.stopped}else{v.pause();v.dataset.stopped=1}}
function watch(){document.querySelectorAll('video').forEach(v=>{v.muted=true;v.onplay=v.onpause=()=>v.nextElementSibling.innerHTML=icon(v.paused?'play':'pause');v.ontimeupdate=()=>v.parentNode.lastElementChild.style.width=(100*v.currentTime/v.duration||0)+'%';observer.observe(v)})}
const observer=new IntersectionObserver(es=>es.forEach(e=>{let v=e.target;if(!e.isIntersecting)v.pause();else if(!stopMotion&&!v.dataset.stopped)v.play().catch(()=>v.nextElementSibling.innerHTML=icon('play'))}))
function calculator(i=0){return '<div class="glass calc"><div class="row"><label for="views">'+icon('eye')+' Vizualizări</label><b id="count"></b></div><input type="range" min="0" max="250000" step="1000" id="views" value="'+examples[i].views+'"><div class="row range"><small>0</small><small>250.000</small></div><select aria-label="Campanie" id="choice">'+examples.map((c,j)=>'<option '+(i===j?'selected':'')+' value="'+c.rate+'">'+c.n+' · '+lei(c.rate)+' / 1.000</option>').join('')+'</select><div class="row result"><label>'+icon('wallet')+' Câștig estimat</label><strong></strong></div><small id="limit"></small></div>'}
function bind(){
 const v=$('#views'),c=$('#choice');if(!v)return
 v.oninput=c.onchange=()=>{
 const n=+v.value,ex=examples[c.selectedIndex],fixed=ex.fixed||0
 const bonus=n<10000?0:Math.min(500,n*ex.rate/1000)
 $('#count').textContent=fmt(n);v.style.setProperty('--pos',n/2500+'%')
 $('.calc strong').textContent=lei(Math.min(fixed+bonus,Math.max(0,ex.budget-ex.used)))
 $('#limit').textContent=(fixed?'100 lei la aprobare + bonus · ':ex.tag==='UGC Product'?'Produs + plată · ':'Simulare brută · ')+(n<10000?'Sub pragul de 10.000 pentru vizualizări.':bonus>=500?'Plafon atins pentru vizualizări.':'Prag 10.000 · Plafon 500 lei pentru vizualizări')
 };v.oninput()
}
function cards(){return '<section id="campanii"><div class="row bar"><h2>Campanii demo</h2><div class="filters"></div></div><div id="cards" class="grid"></div></section>'}
function filter(k){
 $('.filters').innerHTML=['Toate','Clipping','UGC'].map((t,j)=>'<button aria-pressed="'+(k===j)+'" onclick="filter('+j+')">'+t+'</button>').join('')
 $('#cards').innerHTML=examples.map((c,i)=>!k||(k===1?i<camps.length:i>=camps.length)?card(i):'').join('')
}
function card(i){let c=examples[i],p=Math.round(100*c.used/c.budget);return '<button class="glass card" onclick="detail('+i+')"><div class="cover" style="background-image:url('+c.v+'.jpg)"><span>'+c.tag+'</span></div><div class="info"><div class="row"><h3>'+c.n+'</h3><b>'+(c.fixed?'100 lei + ':'')+lei(c.rate)+' / 1.000</b></div><div class="meter"><div style="width:'+p+'%"></div></div><div class="row"><small>'+lei(c.budget-c.used)+' disponibili</small><small>'+p+'% utilizat</small></div></div></button>'}
function detail(i){let c=examples[i];if(i>=camps.length)return show('<small>'+c.tag+' · Demo</small><h2>'+c.n+'</h2><p>'+c.brief+'</p><p>'+lei(c.rate)+' / 1.000 de vizualizări eligibile</p><button class="primary" onclick="estimate('+i+')">Simulează câștigul</button> <a class="ghost" href="cont.html#signup">Începe acum</a>');show('<a class="ghost" href="studio.html?rol=creator#campanie-'+i+'">Vezi fișa completă</a><small>'+c.tag+' · Demo</small><h2>'+c.n+'</h2><p>'+c.brief+'</p><p>'+lei(c.budget-c.used)+' rămași din '+lei(c.budget)+'. Monitorizare 30 de zile, minimum 10.000 de vizualizări eligibile, maximum 500 lei pe clip.</p><button class="primary" onclick="save('+i+')">'+(saved.includes(i)?'Elimină din lista mea':'Salvează campania')+'</button> <button class="ghost" onclick="estimate('+i+')">Simulează câștigul</button>')}
function save(i){saved=saved.includes(i)?saved.filter(j=>j!==i):[...saved,i];localStorage.orbitSaved=JSON.stringify(saved);modal.close();if(location.hash==='#dashboard')render();else detail(i)}
function estimate(i){modal.close();if(!$('#choice')){show('<h2>Calculator</h2>'+calculator(i));bind()}else{$('#choice').selectedIndex=i;$('#views').value=examples[i].views;bind();$('.calc').scrollIntoView({block:'center'})}}
function guide(){show('<h2>Cum funcționează</h2><h3>Alege o campanie</h3><p>Verifică tariful, bugetul rămas și cerințele de montaj.</p><h3>Filmează sau editează</h3><p>La UGC filmezi tu. La clipping folosești materialele primite. Respectă aprobările din brief și marchează parteneriatul în postare.</p><h3>Urmărește clipul</h3><p>În dashboard poți explora rezultate simulate. Demo-ul nu colectează linkuri sau date de pe rețelele sociale.</p><a class="primary" href="#campanii" onclick="modal.close()">Vezi campaniile</a>')}
function brands(){show('<h2>Pentru branduri</h2><p>Alege clipping pentru materialele existente sau UGC pentru filmări originale. Poți oferi produse sau combina o sumă fixă cu un bonus la vizualizări. Calculatorul de mai jos simulează doar plata la vizualizări.</p><label>Buget demo în lei<input id="budget" type="number" value="4000" min="0" max="1000000"></label><p>La 4 lei pentru 1.000 de vizualizări, bugetul acoperă până la</p><strong id="total"></strong><p>Estimare fără garanție de audiență.</p><a class="primary" href="cont.html#brand">Creează un cont de brand</a>');let b=$('#budget');(b.oninput=()=>$('#total').textContent=b.value&&b.validity.valid?fmt(Math.floor(b.value*250))+' vizualizări':'Introdu între 0 și 1.000.000 lei')()}
function ranking(prev=0){let scores=prev?[1120,855,688,620,515,399]:[1540,1280,920,810,711,512];let who=names.slice()
if(snapshot?.start&&!prev){
let start=new Date();start.setHours(0,0,0,0);start.setDate(start.getDate()-(start.getDay()+6)%7)
scores[5]=snapshot.clips.reduce((a,c)=>a+(snapshot.start>=start?c.initial||0:0)+(c.history||[]).filter(r=>r.at>=start).reduce((v,r)=>v+r.amount,0),0)/100
who[5]=snapshot.name.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const sorted=scores.map((n,i)=>[n,who[i]]).sort((a,b)=>b[0]-a[0]);scores=sorted.map(a=>a[0]);who=sorted.map(a=>a[1])
}
$('#top').innerHTML='<div class="row bar"><h2>Clasamentul creatorilor · Demo</h2><select aria-label="Săptămână" onchange="ranking(+this.value)"><option value="0">Săptămâna aceasta</option><option value="1" '+(prev?'selected':'')+'>Săptămâna trecută</option></select></div><div class="glass rank">'+scores.map((a,i)=>'<div class="row"><label><b>'+(i+1)+'</b><i class="avatar" style="--h:'+(i*47+250)+'">'+who[(i+prev)%6][0]+'</i>'+who[(i+prev)%6]+'</label><b>'+lei(a)+'</b></div>').join('')+'</div>'}
function home(){return `<div class="intro"><div class="copy"><h1>Creezi clipuri.<br>Le publici.<br><em>Câștigi bani.</em></h1><p>Filmează conținut original pentru branduri (UGC) sau montează clipuri din materialele lor (clipping). Publică pe TikTok, Instagram sau Facebook. Câștigi bani pentru vizualizările eligibile.</p><div class="start"><a class="primary" href="cont.html${user?'':'#signup'}">${user?'Deschide studioul':'Începe acum'}</a><button class="ghost" onclick="guide()">${icon('guidePlay')} Cum funcționează</button></div></div><div class="showcase"><div class="screen"></div><div class="rail">${camps.map((c,i)=>`<button onclick="switchClip(${i})" aria-label="${c.n}"><img alt="" src="${c.v}.jpg"></button>`).join('')}</div></div></div>`+cards()+'<section id="calculator"><div><h2>Calculator de câștiguri · Demo</h2><p>Alege campania și ajustează numărul de vizualizări. Estimarea ține cont de pragul minim și de plafonul pe clip.</p></div>'+calculator()+'</section><section id="top"></section>'}
paths.guidePlay='M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M10 8l6 4-6 4z'
function switchClip(i){
 const c=camps[i],screen=$('.screen'),old=screen.querySelector('video')
 if(old){observer.unobserve(old);old.pause()}
 screen.innerHTML=`<video muted playsinline preload="metadata" poster="${c.v}.jpg" src="${c.v}.mp4" aria-label="${c.n}"></video><button class="pause" aria-label="Redare sau pauză">${icon(stopMotion?'play':'pause')}</button><div class="caption"><small>${c.tag} · Exemplu</small><h3>${c.n}</h3><div>${icon('eye')} ${fmt(c.views)} vizualizări</div></div><div class="timeline"></div>`
 const v=screen.querySelector('video'),b=v.nextElementSibling
 b.onclick=()=>toggle(b)
 v.onclick=()=>toggle(b)
 v.onended=()=>{if(stopMotion)return;switchClip((i+1)%3)}
 document.querySelectorAll('.rail button').forEach((el,j)=>el.setAttribute('aria-pressed',j===i))
 watch()
}
function login(){return '<section class="glass login"><div class="avatar">M</div><h2>Intră în ClipRush</h2><p>Alege rolul de test. Datele sunt comune în acest browser.</p><button class="primary" onclick="enter()">Creator · Mara P.</button><a class="ghost" href="studio.html?rol=brand">Brand</a><a class="ghost" href="studio.html?rol=admin">Administrator</a><a class="ghost" href="#home">Înapoi la pagina principală</a></section>'}
function enter(){localStorage.orbitUser=user='Mara';if(location.hash==='#'+dest)render();else location.hash=dest}
function leave(){localStorage.removeItem('orbitUser');user=null;location.replace('index.html')}
function topnav(w){return '<div class="row bar"><h2>'+(w?'Portofel':'Salut, Mara!')+'</h2><div class="filters"><a aria-pressed="'+!w+'" href="cont.html">Dashboard</a><a href="#wallet" aria-pressed="'+w+'">Portofel</a></div></div>'}
function balance(){return (-(snapshot?.ops?.cash||[]).reduce((s,r)=>s+(r.status==="pending"?r.cents:0),0)+(JSON.parse(localStorage.orbitStudio||'null')?.clips?.reduce((s,c)=>s+(c.net??Math.round(c.v*camps[c.i].rate/10)),0)??51200)-payments.reduce((s,n)=>s+Math.round(n*100),0))/100}
function dash(){return '<section>'+topnav(false)+'<div class="grid">'+[['Vizualizări',fmt(224000)],['Câștig săptămânal','512 lei'],['Sold disponibil',lei(balance())]].map(([t,v])=>'<div class="glass stat"><small>'+t+'</small><strong>'+v+'</strong></div>').join('')+'</div><h3>Vizualizări în ultimele 7 zile</h3><div class="glass chart">'+[18,27,21,49,32,41,36].map((n,i)=>'<div><small>'+n+'k</small><i style="height:'+n*2.7+'px"></i><small>'+['Lu','Ma','Mi','Jo','Vi','Sâ','Du'][i]+'</small></div>').join('')+'</div><h3>Clipurile mele</h3>'+camps.slice(0,2).map((c,i)=>'<button class="row item" onclick="detail('+i+')"><label><img src="'+c.v+'.jpg">'+c.n+'</label><small>'+fmt(c.views)+' viz.</small><b>'+lei(c.views*c.rate/1000)+'</b></button>').join('')+'<h3>Campanii salvate</h3><div class="grid">'+saved.map(card).join('')+'</div>'+(saved.length?'':'<p>Deschide o campanie și salveaz-o pentru a o vedea aici.</p>')+'<a class="primary" href="#campanii">Vezi campaniile</a></section>'}
function wallet(){return '<section>'+topnav(true)+'<div class="glass stat credit">Sold disponibil<strong>'+lei(balance())+'</strong><button class="primary" '+(balance()<1?'disabled':'')+' onclick="withdraw()">Simulează o retragere</button><p>Sold demonstrativ. Nu se transferă bani.</p></div><h3>Istoric tranzacții</h3>'+[...payments.map(n=>['Retragere simulată',-n]),['Din culise',320],['Ultima rundă',192]].map(([t,n])=>'<div class="row item">'+t+'<b>'+(n>0?'+':'')+lei(n)+'</b></div>').join('')+(payments.length?'<button class="ghost" onclick="payments=[];localStorage.orbitPayments=JSON.stringify(payments);render()">Resetează simularea</button>':'')+'</section>'}
function withdraw(){show('<h2>Retragere demo</h2><form><label>Suma în lei<input required type="number" step="1" min="1" max="'+balance()+'" value="'+balance()+'"></label><p>Simularea modifică doar soldul local.</p><button class="primary">Confirmă simularea</button></form>');$('form').onsubmit=e=>{e.preventDefault();payments.unshift(+$('form input').value);localStorage.orbitPayments=JSON.stringify(payments);modal.close();render()}}
let dest='dashboard'
function render(){if($('.screen')&&['campanii','top','calculator','home'].includes(location.hash.slice(1))){let target=$(location.hash);if(target)target.scrollIntoView();else window.scrollTo(0,0);return}observer.disconnect();modal.close();let h=location.hash.slice(1)||'home';if(['wallet','dashboard','login'].includes(h)){dest=h==='wallet'?'wallet':'dashboard';h=user?dest:'login'}
if(user&&['dashboard','wallet'].includes(h)){location.replace('studio.html#'+h);return}
$('header').innerHTML='<nav class="row">'+logo+'<div class="links">'+link('Campanii','campanii')+link('Calculator','calculator')+link('Clasament','top')+'<button onclick="brands()">Pentru branduri</button>'+(user?'<button onclick="leave()">Ieșire</button>':'')+'</div><div class="right">'+(user?'<a class="ghost" href="#wallet">'+icon('wallet')+lei(balance())+'</a>':'')+'<a class="primary" href="cont.html">'+(user?'Dashboard':'Intră în cont')+'</a><button aria-label="Meniu" class="menu" onclick="$(\'nav\').classList.toggle(\'open\')">'+icon('menu')+'</button></div></nav>'
$('main').innerHTML=h==='login'?login():h==='dashboard'?dash():h==='wallet'?wallet():home()
$('footer').innerHTML=logo+'<small>Demo · Campanii, clasament și plăți simulate</small><button onclick="guide()">Cum funcționează</button>'
if($('#cards')){filter(0);ranking();bind();switchClip(0)}
if(['campanii','top','calculator'].includes(h))$('#'+h).scrollIntoView();else window.scrollTo({top:0,behavior:'instant'})
document.querySelectorAll('section').forEach(el=>reveal.observe(el))}
const reveal=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('visible');reveal.unobserve(e.target)}}))
$('.stars').innerHTML=Array.from({length:48},()=>'<i style="left:'+Math.random()*100+'%;top:'+Math.random()*100+'%;animation-delay:-'+Math.random()*9+'s"></i>').join('')
window.onhashchange=render;document.addEventListener('click',e=>{if(!e.target.closest('.menu'))$('nav').classList.remove('open')});render()
