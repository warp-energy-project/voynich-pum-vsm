// Połącz partnerów w bloki, wyznacz poziomy według relacji rodziców,
// a następnie wyrównaj rzędy do środków rodzin przy zachowaniu odstępów.
function layout(people, families, focus, measure=()=>({w:324,h:290})) {
  const ids=Object.keys(people), fs=Object.values(families), partners=new Map(ids.map(id=>[id,new Set()]))
  for(const {parents:[a,b]} of fs) if(a&&b){partners.get(a).add(b);partners.get(b).add(a)}
  const groups=[], group={}, pos={}
  for(const id of ids) {
    if(group[id])continue
    let g={list:[id],up:new Set(),down:new Set(),level:0,x:0,w:0}
    group[id]=g;groups.push(g)
    for(const k of g.list)for(const o of partners.get(k))if(!group[o]){group[o]=g;g.list.push(o)}
    const pivot=g.list.reduce((a,b)=>partners.get(a).size>=partners.get(b).size?a:b)
    let near=fs.filter(f=>f.parents.includes(pivot)).flatMap(f=>f.parents).filter(x=>x!==pivot)
    let ordered=near.length>1?[near[0],pivot,...near.slice(1)]:fs.find(f=>f.parents.includes(pivot)&&f.parents.length===2)?.parents||[pivot]
    g.list=[...new Set([...ordered,...g.list])]
    for(const k of g.list){let {w,h}=measure(k);pos[k]={w,h,dx:g.w+w/2};g.w+=w}
    for(const k of g.list)pos[k].dx-=g.w/2
  }
  for(const f of fs)for(const k of f.kids){
    let a=group[f.parents[0]],b=group[k]
    if(a&&a!==b){a.down.add(b);b.up.add(a)}
  }
  const queue=groups.filter(g=>!g.up.size)
  for(const g of groups)g.deg=g.up.size
  for(const g of queue)for(const c of g.down){c.level=Math.max(c.level,g.level+1);if(!--c.deg)queue.push(c)}
  // Krótkie linie wyrównujemy względem wspólnego potomka.
  // Także przy niespójnych odległościach pokoleń zachowaj porządek rodzic–dziecko.
  for(const start of groups){
    if(start.placed)continue
    const cluster=[start]
    start.placed=true;start.depth=0
    let ok=true,lo=0
    for(const g of cluster)for(const [near,d] of [[g.up,-1],[g.down,1]]){
      for(const other of near){
        const next=g.depth+d
        if(other.placed){if(other.depth!==next)ok=false;continue}
        other.placed=true;other.depth=next;lo=Math.min(lo,next);cluster.push(other)
      }
    }
    if(ok)for(const g of cluster)g.level=g.depth-lo
  }
  for(const g of groups)g.next=new Set()
  for(const f of fs)for(let j=1;j<f.kids.length;j++){
    const a=group[f.kids[j-1]], b=group[f.kids[j]]
    if(a!==b && a.level===b.level)a.next.add(b)
  }
  // Zachowaj odrębne, uporządkowane pasma dzieci kolejnych par.
  const origins=new Map(), desc=new Map()
  for(const f of fs){
    if(!f.parents.length||!f.kids.length)continue
    const block=group[f.parents[0]]
    if(!desc.has(block))desc.set(block,[])
    desc.get(block).push(f)
    for(const child of f.kids)origins.set(child,block)
  }
  for(const [block,sets] of desc){
    sets.sort((a,b)=>a.parents.reduce((v,k)=>v+pos[k].dx,0)/a.parents.length-b.parents.reduce((v,k)=>v+pos[k].dx,0)/b.parents.length)
    for(let i=1;i<sets.length;i++){
      const g=group[sets[i-1].kids.at(-1)],h=group[sets[i].kids[0]]
      if(g!==h&&g.level===h.level)g.next.add(h)
    }
  }
  for(const g of groups){
    const parents=g.list.map(k=>origins.get(k)).filter(Boolean)
    for(let j=1;j<parents.length;j++)if(parents[j-1]!==parents[j]&&parents[j-1].level===parents[j].level)parents[j-1].next.add(parents[j])
  }
  function orderRow(row){
    const left=new Set(row)
    for(const g of row)g.incoming=0
    for(const g of row)for(const q of g.next)q.incoming++
    const free=row.filter(g=>!g.incoming), ordered=[]
    while(free.length){
      free.sort((a,b)=>b.dest-a.dest)
      const g=free.pop();ordered.push(g);left.delete(g)
      for(const q of g.next)if(!--q.incoming)free.push(q)
    }
    row.splice(0,row.length,...ordered,...left)
  }
  const levels=[]
  for(const g of groups)(levels[g.level]??=[]).push(g)
  let y=0
  const mean=arr=>arr.reduce((a,b)=>a+b,0)/arr.length
  for(const row of levels){
    if(!row)continue
    let x=-row.reduce((a,g)=>a+g.w,0)/2,h=0
    for(const g of row){
      g.x=x+g.w/2;x+=g.w
      for(const k of g.list){pos[k].y=y;pos[k].level=g.level;h=Math.max(h,pos[k].h)}
    }
    y+=h+91
  }
  // Cel przesunięcia wyznaczamy na podstawie osoby, a nie środka wieloosobowej grupy.
  for(let it=0;it<13;it++){
    const upwards=it%2===0
    for(let i=0;i<levels.length;i++){
      let row=levels[upwards?levels.length-1-i:i]
      if(!row)continue
      for(const g of row)g.aim=[]
      for(const f of fs){
        if(!f.parents.length||!f.kids.length)continue
        const a=group[f.parents[0]], dx=mean(f.parents.map(k=>pos[k].dx))
        if(upwards){
          if(a.level!==row[0].level)continue
          const middle=f.kids
          a.aim.push(mean(middle.map(k=>group[k].x+pos[k].dx))-dx)
        }else{
          const widths=f.kids.map(k=>group[k].w)
          let span=-widths.reduce((x,y)=>x+y,0)/2
          f.kids.forEach((k,j)=>{
            const g=group[k]
            if(g.level===row[0].level){
              const desired=a.x+dx+span+widths[j]/2
              g.aim.push(f.kids.length===1?desired-pos[k].dx:desired)

            }
            span+=widths[j]
          })
        }
      }
      for(const g of row)g.dest=g.aim.length?mean(g.aim):g.x
      orderRow(row)
      // Regresja izotoniczna na środkach bloków po odjęciu ich szerokości.
      const runs=[];let x=0
      for(const g of row){
        g.base=x+g.w/2;x+=g.w
        let r={v:g.dest-g.base,n:1}
        while(runs.length&&runs.at(-1).v>r.v){
          let last=runs.pop();r={v:(last.v*last.n+r.v*r.n)/(last.n+r.n),n:last.n+r.n}
        }
        runs.push(r)
      }
      let j=0
      for(const r of runs)for(let h=0;h<r.n;h++){const g=row[j++];g.x=g.base+r.v}
    }
  }
  for(const k of ids)pos[k].x=group[k].x+pos[k].dx
  return {pos,levels:levels.length,width:Math.max(...ids.map(k=>pos[k].x+pos[k].w/2))-Math.min(...ids.map(k=>pos[k].x-pos[k].w/2)),height:y-91}
}
if(typeof module!=='undefined')module.exports=layout
