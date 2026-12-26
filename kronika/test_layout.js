const layout=require('./web/layout.js'),assert=require('node:assert')
function verify(g){
 const start=performance.now()
 const {pos,levels}=layout(g.people,g.families,'wac')
 assert.equal(Object.keys(pos).length,Object.keys(g.people).length)
 const rows=Array.from({length:levels},()=>[])
 for(const p of Object.values(pos))rows[p.level].push(p)
 for(const row of rows){
  row.sort((a,b)=>a.x-b.x)
  row.slice(1).forEach((v,i)=>assert.ok(v.x-row[i].x+0.001>=(v.w+row[i].w)/2))
 }
 for(const f of Object.values(g.families)){
  if(f.parents.length===2)assert.equal(pos[f.parents[0]].level,pos[f.parents[1]].level)
  for(const k of f.kids)for(const p of f.parents)assert.ok(pos[p].level<pos[k].level)
 }
 console.log('OK',Object.keys(pos).length,'profiles,',levels,'levels,',Math.round(performance.now()-start),'ms')
}
let g={people:{},families:{}}
for(let i=1;i<=2047;i++){
 g.people['p'+i]={}
 if(i<=1023)g.families['f'+i]={parents:['p'+i],kids:['p'+2*i,'p'+(2*i+1)]}
}
verify(g)
if(process.argv[2])verify(JSON.parse(require('fs').readFileSync(process.argv[2],'utf8')))
