
const OrbitEngine=(()=>{
const cents=n=>Math.round(n*100)
const levels=[['Rookie',0,0],['Creator',15,250000],['Pro',40,2000000],['Elite',100,10000000],['Legend',200,50000000]]
function rank(count,views){return levels.reduce((level,[,min,v],i)=>count>=min&&views>=v?i:level,0)}
function postKey(url){let [host,path]=[url.split('/')[0],url.split('/').pop()];return host+':'+path}
function risk(c,views,likes,minutes){
 let reasons=[]
 if(!Number.isSafeInteger(views)||!Number.isSafeInteger(likes)||views<0||likes<0||views>1e9||likes>1e9||!Number.isInteger(minutes)||minutes<1)throw Error('Date de test invalide.')
 if(views<c.v)reasons.push('Vizualizările au scăzut față de ultima citire.')
 if(likes>views)reasons.push('Numărul de aprecieri depășește vizualizările.')
 if(views>=50000&&likes*1000<views)reasons.push('Sub 0,1% aprecieri la cel puțin 50.000 vizualizări.')
 if((views-c.v)/minutes>10000)reasons.push('Salt de peste 10.000 vizualizări pe minut.')
 return reasons
}
function quote(c,camp,views){
 const total=views<(camp.min??10000)?0:Math.min(cents(camp.cap??500),Math.floor(views*cents(camp.rates?.[c.n]??camp.rate)/1000))
 const remaining=Math.max(0,cents(camp.budget)-cents(camp.used))
 const gross=Math.min(remaining,Math.max(0,total-(c.gross||0)))
 const net=Math.floor(((c.gross||0)+gross)*c.share/100)-(c.net||0)
 return {gross,net,remaining}
}
function settle(c,camp,record,manual=false,now=Date.now()){
 if(c.s===2||now-c.created>30*86400000||camp.closed)throw Error('Perioada pentru acest clip s-a încheiat.')
 let {views,likes,minutes}=record
 let flags=risk(c,views,likes,minutes)
 if(views<c.v||likes>views)throw Error('Corectează valorile contradictorii înainte de aprobare.')
 if((flags.length||c.review)&&!manual)throw Error('Este necesară verificarea manuală.')
 const q=quote(c,camp,views)
 if(!q.remaining)throw Error('Buget epuizat.')
 camp.used=(cents(camp.used)+q.gross)/100
 c.s=0;c.v=views;c.likes=likes;c.gross=(c.gross||0)+q.gross;c.net=(c.net||0)+q.net
 c.last=now;c.review=null
 ;(c.history??=[]).push({...record,flags,manual,amount:q.net,at:now})
 return q
}
function refer(db,alias,code){
 const name=alias.trim().replace(/^@/,'').toLowerCase()
 if(code.trim().toUpperCase()!==db.code)throw Error('Cod incorect.')
 if(!/^[a-z0-9._]{3,30}$/.test(name))throw Error('Folosește un alias fictiv de 3–30 de caractere.')
 if(db.accounts.some(a=>a.id.toLowerCase()===name)||db.name.toLowerCase().replace(/\s/g,'')===name||db.refs.includes(name))throw Error('Alias propriu sau deja utilizat.')
 db.refs.push(name);db.bonus=true
}
return {rank,levels,cents,risk,quote,settle,postKey,refer}
})()
if(typeof module!=='undefined')module.exports=OrbitEngine

