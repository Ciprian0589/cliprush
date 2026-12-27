
function brief(i){modal.close();location.hash='campanie-'+i}
function detailId(){
 const m=location.hash.match(/^#campanie-(\d+)$/)
 if(!m||!camps[+m[1]])return -1
 const i=+m[1]
 return creator&&!['live','done'].includes(state(i))?-1:i
}
function price(c,n){return c.rates?.[n]??c.rate}
function rateLabel(c,i){
 const rates=networks[i].map(n=>price(c,n))
 return (Math.min(...rates)!==Math.max(...rates)?'de la ':'')+lei(Math.min(...rates))
}
const copyBank=[
 ['A fost la o secundă de aterizarea perfectă.','Uită-te la poziția picioarelor chiar înainte de salt.','Ai încerca mișcarea asta?','Secretul e în elan.','Ultimele două secunde merită văzute cu încetinitorul.'],
 ['Întrebarea care a schimbat direcția interviului.','Ce ai fi răspuns în locul lui?','Ascultă și ultima parte a răspunsului.','Un minut din culisele conversației.','Pauza de dinaintea răspunsului spune multe.','Momentul în care discuția a devenit personală.'],
 ['Tu ce ai fi făcut în ultima rundă?','Urmărește ce se întâmplă în colțul ecranului.','O decizie a schimbat tot meciul.','Ai observat capcana?','Ultimele cinci secunde, din perspectiva jucătoarei.']
]
function defaults(c){
 return {rules:'Folosește materialul autorizat din campanie și păstrează sensul original.\nPublică un montaj vertical 9:16 cu subtitrări în română.\nMarchează colaborarea publicitară și păstrează postarea publică în perioada de monitorizare.',avoid:'Nu reutiliza un montaj deja trimis.\nNu cumpăra vizualizări și nu folosi trafic automatizat.',texts:copyBank[c.v].join('\n')}
}
function briefFields(c,editable){
 const values={...defaults(c),...c}
 return `<details class="bfedit"><summary>Reguli, texte și tarife pe platforme</summary>${editable?'<p>Lasă liber pentru tariful de bază. Se aplică doar rețelelor selectate.</p>'+list(nets,(name,j)=>`<label>${name} · lei / 1.000<input type="number" step=".01" min=".01" max="1000000" name="rate${j}" value="${c.rates?.[j]??''}"></label>`):''}${list([['rules','Cerințe obligatorii'],['avoid','Restricții'],['texts','Texte pentru clipuri']],([k,t])=>`<label>${t}<textarea name="${k}" maxlength="3000" placeholder="O idee pe rând">${esc(c.new?'':values[k])}</textarea></label>`)}<small>Fiecare rând devine un element separat. Câmpurile goale folosesc exemplele demo.</small></details>`
}
function fieldData(d,c,editable){
 let data=defaults(c)
 for(const k of Object.keys(data))if(d[k]?.trim())data[k]=d[k].trim()
 data.rates=editable?nets.map((_,n)=>d['rate'+n]?+d['rate'+n]:null):c.rates
 return data
}
function linesOf(s){return s.split('\n').map(l=>l.trim()).filter(Boolean)}
async function copyBrief(b,t){
 try{await navigator.clipboard.writeText(t);let v=b.innerHTML;b.textContent='Copiat ✓';setTimeout(()=>b.innerHTML=v,1600)}
 catch{popup('Copiază manual',`<textarea readonly aria-label="Text de copiat">${esc(t)}</textarea>`);$('dialog textarea').select()}
}
function jumpTo(b,id){
 document.getElementById(id).scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
}
function watchBrief(){
 const nodes=[...document.querySelectorAll('.briefnav button')]
 if(!nodes.length)return
 let idx=nodes.reduce((p,b,i)=>document.getElementById(b.dataset.id)?.getBoundingClientRect().top<125?i:p,0)
 if(innerHeight+scrollY>=document.documentElement.scrollHeight-4)idx=nodes.length-1
 nodes.forEach((b,j)=>b.classList.toggle('chosen',idx===j))
}
window.addEventListener('scroll',watchBrief,{passive:true})
function campaignPage(i){
 const c=camps[i],data={...defaults(c),...c},live=openCamp(i),left=Math.max(0,c.budget-c.used),pct=c.used/c.budget*100
 const listRules=(k,mark)=>list(linesOf(data[k]),t=>`<li><span>${mark}</span>${esc(t)}</li>`)
 const sections=[['pay','Tarife'],['terms','Cerințe'],['assets','Materiale'],['copy','Texte pentru clipuri']]
 const actions=creator?(live?btn('Trimite un clip','send('+i+')','primary'):'<span class="closed">Trimiteri închise</span>'):btn('Gestionează campania','manageOne('+i+')','primary')
 const texts=linesOf(data.texts)
 return `<div class="briefpage">
 <div class="heroBrief" style="--art:url('${c.v}.jpg')">
 <div class="briefActions">${link(creator?'explore':'manage','‹　Campanii','return')}<div>${creator?btn(icon('bookmark')+(fav.includes(i)?' Salvată':' Salvează'),'bookmark('+i+')','glassB'):''}${btn('Copiază linkul','copyBrief(this,creatorURL())','glassB')}</div></div>
 <div class="bc"><span class="status ${state(i)}">${states[state(i)]}</span><b>${esc(ops.name)} · ${c.tag}</b></div>
 <h2>${esc(c.n)}</h2><p>${esc(c.brief)}</p></div>
 <div class="briefgrid"><div class="leftBrief">
 <div class="briefnav">${list(sections,([id,t],j)=>`<button data-id="${id}" class="${j?'':'chosen'}" onclick="jumpTo(this,'${id}')">${t}</button>`)}</div>
 <section id="pay"><h3>Tarife pe platforme</h3>
 ${list(networks[i],n=>`<div class="networkBox"><b class="net"><i class="n${n}">${['♪','◎','f'][n]}</i>${nets[n]}</b><div><small>Tarif brut / 1.000</small><b>${lei(price(c,n))}</b></div><div><small>Prag de plată</small><b>${fmt(c.min??10000)} viz.</b></div><div><small>Plafon brut / clip</small><b>${lei(c.cap??500)}</b></div></div>`)}
 <p>Monitorizare timp de 30 de zile. La atingerea pragului, se iau în calcul toate vizualizările eligibile, în limita plafonului și a bugetului disponibil.</p></section>
 <section id="terms"><h3>Cerințe obligatorii</h3><ul>${listRules('rules','✓')}</ul><h3>Ce trebuie evitat</h3><ul class="avoid">${listRules('avoid','×')}</ul></section>
 <section id="assets"><h3>Materiale pentru montaj</h3><div class="assetrow"><video controls playsinline preload="none" poster="${c.v}.jpg" src="${c.v}.mp4"></video><div><b>${esc(c.n)}</b><p>Exemplu video · MP4 · 9:16</p><a class="sub" download="ClipRush-${i+1}.mp4" href="${c.v}.mp4">Descarcă materialul</a></div></div></section>
 <section id="copy"><h3>Texte pentru clipuri <span>${texts.length}</span></h3><p>Alege o variantă potrivită momentului din clip.</p>${list(texts,t=>`<div class="copyrow"><span>${esc(t)}</span>${btn('Copiază','copyBrief(this,this.previousElementSibling.textContent)','sub')}</div>`)}</section></div>
 <div class="rightBrief"><section class="fund"><small>Buget disponibil</small><strong>${lei(left)}</strong>${bar(pct)}${row(lei(c.used)+' utilizați','din '+lei(c.budget))}
 ${live?'':'<p>Campania nu mai acceptă clipuri. Câștigurile deja confirmate rămân în portofel.</p>'}${actions}</section>
 ${creator&&live?`<section class="example"><h3>Estimează câștigul</h3><label>Platformă<select onchange="forecast(${i})" id="network">${list(networks[i],n=>`<option value="${n}">${nets[n]}</option>`)}</select></label><label>Vizualizări eligibile<input id="amountViews" type="number" min="0" max="1000000000" value="20000" oninput="forecast(${i})"></label><strong id="projected" aria-live="polite"></strong><small>Primești ${shareNow()}% din tariful brut pentru clipurile noi.</small>${!db.bonus&&ops.fee?btn('Invită un prieten pentru 100%','invite()','sub'):''}</section>`:''}</div></div></div>`
}
function forecast(i){
 const field=$('#amountViews')
 if(!field)return
 const c=camps[i],n=+$('#network').value
 $('#projected').textContent=field.value&&field.validity.valid?money(E.quote({n,share:shareNow()},c,+field.value).net):'Verifică valoarea'
}


function creatorURL(){let u=new URL(location.href);u.search='?rol=creator';return u.href}
