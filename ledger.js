
const Ledger={
 held:rows=>rows.reduce((s,r)=>s+(r.status==='pending'?r.cents:0),0),
 available:(earned,paid,rows)=>earned-paid.reduce((sum,n)=>sum+Math.round(n*100),0)-Ledger.held(rows),
 request(rows,cents,available,minimum,allowed){
  if(!allowed||!Number.isSafeInteger(cents)||cents<Math.max(1,minimum)||cents>available)return false
  rows.unshift({cents,status:'pending',at:Date.now()});return true
 },
 resolve(r,paid,ok,approved){
  if(!r||r.status!=='pending'||(ok&&!approved))return false
  r.status=ok?'paid':'rejected'
  if(ok)paid.unshift(r.cents/100)
  return true
 }
}
if(typeof module!=='undefined')module.exports=Ledger

