const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict')
const nodes={},get=k=>nodes[k]??={innerHTML:''}
const env={sessionStorage:{},location:{hash:''},document:{querySelector:get,addEventListener(){}},fetch:async()=>({ok:true,json:async()=>({external:{email:true}})}),setTimeout,clearTimeout}
vm.createContext(env)
const run=code=>vm.runInContext(code,env)
run(fs.readFileSync('public/cont.js','utf8'))
assert.match(get('main').innerHTML,/Bine ai revenit/)
for(const role of ['brand','creator','admin']){
env.fixture={profile:{account_role:role,display_name:'<svg>'},campaigns:[{id:'a',title:'<script>',budget_bani:1000,used_bani:200,platforms:[{platform:'instagram',minimum_views:1}],status:role==='admin'?'pending':'active'}],clips:[]}
run('data=fixture;render()')
let html=get('main').innerHTML
assert(!html.includes('<script>')&&!html.includes('<svg>'))
assert.equal(html.includes('Trimite un clip'),role==='creator')
assert.equal(html.includes('Aprobă'),role==='admin')
assert.equal(html.includes('Campanie nouă'),role==='brand')
}
assert.equal(run('cents("1.12")'),112)
console.log('Roles and escaping OK')
