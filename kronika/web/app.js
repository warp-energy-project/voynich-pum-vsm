"use strict"
const published=document.documentElement.dataset.site==='pages'
const research='W trakcie badań'
function label(p){return p.status===research?'<span class="study">'+research+'</span>':''}
const $=id=>document.getElementById(id), values=Object.values, keys=Object.keys
const paths={
 tree:'M9 3h6v5H9z M12 8v4M5 16v-4h14v4M2 16h6v5H2z M16 16h6v5h-6z',
 users:'M3 20v-2a5 5 0 0 1 5-5h3a5 5 0 0 1 5 5v2M9 10a3.6 3.6 0 1 0 0-7.2A3.6 3.6 0 0 0 9 10M16 3a3.5 3.5 0 0 1 0 7M18 13q4 1 4 6',
 book:'M12 6q-4-3-10-2v15q6-1 10 2 4-3 10-2V4q-6-1-10 2v15',
 search:'M17 17l5 5M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0',
 lock:'M7 10V7a5 5 0 0 1 10 0v3M4 10h16v11H4ZM12 15v2',
 pin:'M20 10q0 5-8 12Q4 15 4 10a8 8 0 0 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 mail:'M2 5h20v14H2ZM2 6l10 7 10-7',minus:'M5 12h14',plus:'M5 12h14M12 5v14',fit:'M3 9V3h6M15 3h6v6M3 15v6h6M15 21h6v-6',target:'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M12 1v5m0 12v5M1 12h5m12 0h5M11 12h2',down:'M6 9l6 6 6-6',up:'M6 15l6-6 6 6',right:'M9 5l7 7-7 7',close:'M5 5l14 14M19 5L5 19',back:'M20 12H4m7-7-7 7 7 7',edit:'M4 16L16 4l4 4L8 20l-5 1zM13 7l4 4',chat:'M21 11a9 8 0 0 1-12 8l-6 2 1-5A9 8 0 1 1 21 11Z'}
const ic=n=>'<svg class="ico" aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[n]+'"/></svg>'
const esc=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[x])
const norm=s=>String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('ł','l').trim()
const id=()=>crypto.randomUUID()
const btn=(text,action,val='',cls='secondary',icon='')=>'<button type="button" data-do="'+action+'" data-v="'+esc(val)+'" class="'+cls+'">'+(icon?ic(icon):'')+esc(text)+'</button>'
const row=(...a)=>'<div class="row">'+a.join('')+'</div>'
const fileurl=m=>'/api/file/'+encodeURIComponent(m)
const date=t=>new Date(t*1000).toLocaleString('pl-PL')
const filelink=m=>'<a target="_blank" rel="noopener" href="'+fileurl(m)+'">'+esc(D.docs[m])+'</a>'
const img=m=>/\.(jpe?g|webp|png)$/i.test(D.docs?.[m]||'')
let D,P,F,focus,main='wac',mode='all',shown=new Set(),coords={},x=0,y=0,z=1,backAction=null,toastTimer,ignore=false
let s=$('stage'),world=$('world'),modal=$('modal'),panel=$('panel')
document.querySelectorAll('[data-i]').forEach(b=>{if(!b.getAttribute('aria-label'))b.setAttribute('aria-label',b.textContent);b.insertAdjacentHTML('afterbegin',ic(b.dataset.i))})
$('search').insertAdjacentHTML('afterbegin',ic('search'));$('scope').insertAdjacentHTML('beforeend',ic('down'))
function notice(t){let box=$('toast');box.textContent=t;box.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>box.hidden=true,4200)}
function error(e){let msg=e.message||e;if(modal.open){panel.querySelector('.error')?.remove();panel.insertAdjacentHTML('beforeend','<div class="error" role="alert">'+esc(msg)+'</div>');modal.scrollTop=modal.scrollHeight}else notice(msg)}
async function api(path,data){
  const form=data instanceof FormData
  const r=await fetch('/api/'+path,data?{method:'POST',headers:{'x-kronika':'1',...(!form?{'Content-Type':'application/json'}:{})},body:form?data:JSON.stringify(data)}:{})
  const obj=await r.json();if(!r.ok)throw Error(typeof obj.detail==='string'?obj.detail:'Sprawdź dane w formularzu.')
  return obj
}
async function load(){
  if(published){
    const response=await fetch('./drzewo.json',{cache:'no-cache'})
    if(!response.ok)throw Error('Nie udało się otworzyć kroniki. Odśwież stronę.')
    D=await response.json();D.admin=false
  }else D=await api('tree')
  P=D.people;F=D.families;main=P.wac?'wac':keys(P)[0]
  if(published)return
  const waiting=D.posts.filter(r=>r.state==='wait').length
  $('account').innerHTML=ic(D.admin?'edit':'lock')+(waiting?'<b>'+waiting+'</b>':'')
  $('account').classList.toggle('active',D.admin)
  $('account').title=D.admin?'Panel moderatora':'Logowanie moderatora'
}
const parentFamily=k=>values(F).find(f=>f.kids.includes(k))
const unions=k=>values(F).filter(f=>f.parents.includes(k))
const parents=k=>parentFamily(k)?.parents||[]
const children=k=>unions(k).flatMap(f=>f.kids)
const partners=k=>unions(k).flatMap(f=>f.parents.filter(i=>i!==k))
const comments=k=>D.posts.filter(p=>p.pid===k&&p.state==='ok')
const names=arr=>arr.map(i=>P[i]?.name).join(' i ')
function line(k=main){
  focus=k;mode='all'
  render()
  if(k===main)centerInitial()
  else if(coords[k])center(k)
}
function frame(p){
  function yr(a){const years=a?.match(/\d{4}/g);if(!years)return '–'
    const span=years.length===2&&years[0].slice(0,2)===years[1].slice(0,2)?years[0]+'–'+years[1].slice(2):years.join('–'),v=(a.includes('przed')?'‹ ':a.includes('ok.')?'~':'')+span+(a.includes('?')?'?':'')
    return '<span class="'+(v.length>5?'wide':'')+'">'+esc(v)+'</span>'}
  let h=p.portrait?'<img src="'+fileurl(p.portrait)+'" alt="'+esc(p.name)+'">':p.b||p.d?yr(p.b)+'<i>◆</i>'+yr(p.d):p.christ?'<small>chrzest</small>'+yr(p.christ):'<small>brak dat</small>'
  return '<div class="frame"><div class="inside">'+h+'</div></div>'
}
function node(k){
  const p=P[k],nc=comments(k).filter(r=>r.id>Number(localStorage.getItem('seen.'+k)||0)).length
  const lt=(t,d,pl)=>d||pl?'<span class="line"><b>'+t+'</b><span>'+[d,pl].filter(Boolean).map(esc).join(' · ')+'</span></span>':''
  return '<button class="person '+(k===focus?'selected':'')+'" id="p-'+k+'" data-do="show" data-v="'+k+'">'+frame(p)+'<span class="name">'+esc(p.name)+'</span>'+(p.maiden?'<span class="maiden">z d. '+esc(p.maiden)+'</span>':'')+lt('✳',p.b,p.bp)+lt('†',p.d,p.dp)+(p.christ&&!p.b?lt('◇','chrz. '+p.christ,''):'')+(p.r?'<span class="line place">'+ic('pin')+esc(p.r)+'</span>':'')+label(p)+(nc?'<span class="badge">Nowe wpisy · '+nc+'</span>':'')+'</button>'
}
function render(){
  shown=new Set(keys(P))
  const visible=P,fs=F
  $('nodes').innerHTML=[...shown].map(node).join('')
  const narrow=innerWidth<710
  const nodeWidth=k=>!narrow?342:parents(focus).includes(k)?217:158
  for(const i of shown){
    let el=$('p-'+i);el.style.width=nodeWidth(i)-(narrow?10:36)+'px'
    el.classList.toggle('topPair',parents(focus).includes(i))
  }
  let {pos,levels}=layout(visible,fs,focus,k=>{let el=$('p-'+k);return {w:nodeWidth(k),h:el.offsetHeight}})
  coords=pos
  let edges=''
  const path=(d,cl='')=>edges+='<path class="'+cl+'" d="'+d+'"/>'
  const ring=(a,b)=>{edges+='<g stroke-width="2"><circle cx="'+(a-5)+'" cy="'+b+'" r="8"/><circle cx="'+(a+5)+'" cy="'+b+'" r="8"/></g>'}
  // Wspólna wysokość linii nie może łączyć dzieci dwóch różnych par.
  const tracks={}, byLevel={}
  for(const [id,f] of Object.entries(fs)){
    if(!f.kids.length)continue
    const xx=f.parents.map(k=>pos[k].x),mid=xx.reduce((a,b)=>a+b,0)/(xx.length||1)
    const span=[mid,...f.kids.map(k=>pos[k].x)]
    const l=Math.min(...span),r=Math.max(...span),t=pos[f.kids[0]].level
    const bands=byLevel[t]??=[]
    let j=bands.findIndex(band=>band.every(([a,b])=>l>b+10||r<a-10))
    if(j===-1){j=bands.length;bands.push([])}
    bands[j].push([l,r]);tracks[id]=j
  }
  for(const [key,f] of Object.entries(fs)){
    const [u,v]=f.parents.map(k=>pos[k]);if(!u){
      let kk=f.kids.map(i=>pos[i]);if(kk.length>1){
        const yy=Math.min(...kk.map(q=>q.y))-29
        path('M'+Math.min(...kk.map(q=>q.x))+' '+yy+'H'+Math.max(...kk.map(q=>q.x)),'uncertain')
        for(const c of kk)path('M'+c.x+' '+yy+'V'+c.y,'uncertain')
      }
      continue
    }
    const a=v?(u.x+v.x)/2:u.x, b=u.y+(narrow?(u.w===217?71:60):88), gap=v&&Math.abs(v.x-u.x)>(u.w+v.w)/2+10
    let start=b+8
    if(v){
      let l=Math.min(u.x,v.x),r=Math.max(u.x,v.x)
      if(gap){start=u.y-24;path('M'+l+' '+u.y+'V'+start+'H'+r+'V'+v.y)}
      else {const pad=narrow?(u.w===217?66:54):84;path('M'+(l+pad)+' '+b+'H'+(a-13)+'M'+(a+13)+' '+b+'H'+(r-pad));ring(a,b)}
    }else start=u.y+u.h+5
    if(f.kids.length){
      let kids=f.kids.map(k=>pos[k]),yy=Math.min(...kids.map(c=>c.y))-45+Math.min(27,tracks[key]*13)
      if(gap){start=u.y+u.h+12}
      path('M'+a+' '+start+'V'+yy)
      let left=Math.min(a,...kids.map(c=>c.x)),right=Math.max(a,...kids.map(c=>c.x))
      path('M'+left+' '+yy+'H'+right)
      for(let j=0;j<kids.length;j++){
        const c=kids[j]
        path('M'+c.x+' '+yy+'V'+(c.y-4),f.uncertain?.includes(f.kids[j])?'uncertain':'')
      }
      edges+='<path class="joint" d="M'+a+' '+(yy-4)+'l4 4-4 4-4-4Z"/>'
    }
  }
  for(const [k,c] of Object.entries(pos)){
    const el=$('p-'+k);el.style.left=c.x-(c.w-(narrow?10:36))/2+'px';el.style.top=c.y+'px'
  }
  $('edges').innerHTML=edges
  $('count').textContent=keys(P).length+' os. · '+levels+' pokoleń'
  $('scope').querySelector('span').textContent='Całe drzewo'
  const map=$('mini'),a=values(coords)
  if(!a.length){map.replaceChildren();$('map').hidden=true;return}
  const lines=edges.replaceAll('stroke-width="2"','')
  const [l,t,w,h]=bounds()
  map.setAttribute('viewBox',[l,t,w,h].join(' '))
  const dot=Math.max(33,w/146)
  map.innerHTML='<g fill="none" stroke="#937c50" stroke-width="'+(dot*.41)+'">'+lines+'</g>'+Object.entries(coords).map(([k,v])=>'<circle cx="'+v.x+'" cy="'+(v.y+v.w*.27)+'" r="'+dot+'" fill="'+(k===focus?'#ffecb1':'#cda96b')+'"/>').join('')+'<rect id="zone" vector-effect="non-scaling-stroke" fill="#d2bb6e30" stroke="#ffe5a8" stroke-width="1.3" rx="8"/>'
}
function bounds(){
  const a=values(coords)
  const l=Math.min(...a.map(v=>v.x-v.w/2)),r=Math.max(...a.map(v=>v.x+v.w/2)),
        t=Math.min(...a.map(v=>v.y))-30,b=Math.max(...a.map(v=>v.y+v.h))+30
  return [l,t,r-l,b-t]
}
function transform(){
  world.style.transform='translate('+x+'px,'+y+'px) scale('+z+')'
  $('zoom').textContent=Math.round(z*100)+'%'
  const v=$('zone')
  if(!v)return
  $('map').hidden=mode==='fit'
  for(const [a,b] of Object.entries({x:-x/z,y:-y/z,width:s.clientWidth/z,height:s.clientHeight/z}))v.setAttribute(a,b)
}
$('map').onclick=e=>{
  if(!e.detail)return fit()
  const pt=new DOMPoint(e.clientX,e.clientY).matrixTransform($('mini').getScreenCTM().inverse())
  const nearest=keys(coords).sort((a,b)=>dist(a)-dist(b))[0]
  function dist(i){return Math.hypot(coords[i].x-pt.x,coords[i].y+70-pt.y)}
  if(nearest)center(nearest)
}
function centerInitial(){
  if(!coords[focus])return
  const c=coords[focus],mobile=s.clientWidth<710
  const group=[c,...partners(focus).map(i=>coords[i]),...parents(focus).map(i=>coords[i])]
  const top=Math.min(...group.map(q=>q.y)),bottom=Math.max(...group.map(q=>q.y+q.h))
  const available=s.clientHeight-(mobile?150:122)
  z=Math.max(.48,Math.min(1.06,available/(bottom-top),mobile?s.clientWidth/478:s.clientWidth/1160))
  x=s.clientWidth/2-c.x*z
  y=(s.clientHeight-(bottom-top)*z)/2-top*z+(mobile?0:-19)
  mode='all';transform()
}
function center(k){
  const c=coords[k];if(!c)return
  z=Math.min(1,s.clientWidth/340);x=s.clientWidth/2-c.x*z;y=s.clientHeight/2-(c.y+c.h/2)*z;mode='all';transform()
}
function fit(){
  if(!keys(coords).length)return
  const [l,t,w,h]=bounds()
  z=Math.min(1.2,(s.clientWidth-20)/w,(s.clientHeight-166)/h)
  x=s.clientWidth/2-(l+w/2)*z;y=s.clientHeight/2-(t+h/2)*z;mode='fit';transform()
}
function zoom(n,a=s.clientWidth/2,b=s.clientHeight/2){
  let zz=Math.min(3,Math.max(.01,n));x=a-(a-x)*zz/z;y=b-(b-y)*zz/z;z=zz;mode='all';transform()
}
const points=new Map()
let dragStart
s.onpointerdown=e=>{if(e.button!==0)return
  points.set(e.pointerId,[e.clientX,e.clientY]);dragStart=[e.clientX,e.clientY];ignore=false
}
const distance=()=>{const [a,b]=[...points.values()];return Math.hypot(a[0]-b[0],a[1]-b[1])}
s.onpointermove=e=>{
  if(!points.has(e.pointerId))return
  const [a,b]=points.get(e.pointerId),mult=points.size===2,old=mult?distance():0
  if(!ignore&&!mult&&Math.hypot(dragStart[0]-e.clientX,dragStart[1]-e.clientY)<5)return
  ignore=true;s.setPointerCapture(e.pointerId);s.classList.add('drag');points.set(e.pointerId,[e.clientX,e.clientY])
  x+=(e.clientX-a)/(mult?2:1);y+=(e.clientY-b)/(mult?2:1)
  if(mult&&old){let [l,r]=[...points.values()];zoom(z*distance()/old,(l[0]+r[0])/2,(l[1]+r[1])/2-s.offsetTop)}else transform()
}
window.onpointerup=window.onpointercancel=e=>{points.delete(e.pointerId);if(!points.size){s.classList.remove('drag');setTimeout(()=>ignore=false,80)}}
s.addEventListener('wheel',e=>{e.preventDefault();zoom(z*Math.exp(-e.deltaY*.0014),e.clientX,e.clientY-s.offsetTop)},{passive:false})
$('plus').onclick=()=>zoom(z*1.24);$('minus').onclick=()=>zoom(z/1.24);$('zoom').onclick=()=>zoom(1);$('fit').onclick=fit
$('home').onclick=$('target').onclick=$('logo').onclick=()=>line()
let lastWidth=innerWidth
window.addEventListener('resize',()=>{if(lastWidth!==innerWidth){x+=(innerWidth-lastWidth)/2;lastWidth=innerWidth;if(focus){render();if(mode==='fit')fit();else if(focus===main)centerInitial();else center(focus)}}})
s.onkeydown=e=>{if(e.key.startsWith('Arrow')){e.preventDefault();x+=e.key==='ArrowLeft'?72:e.key==='ArrowRight'?-72:0;y+=e.key==='ArrowUp'?72:e.key==='ArrowDown'?-72:0;transform()}}

function openPanel(label,html,back=null){
  backAction=back;panel.innerHTML='<div class="top">'+(back?btn('Wróć','back','','','back'):'<span class="cap">Kronika Gierachów</span>')+'<button aria-label="Zamknij" data-do="close">'+ic('close')+'</button></div>'+(label?'<h1>'+esc(label)+'</h1>':'')+html
  if(!modal.open)modal.showModal();modal.scrollTop=0
}
modal.onclick=e=>{if(e.target===modal&&e.clientX<modal.getBoundingClientRect().left)modal.close()}
function result(k,sub,act='show'){
  let p=P[k];if(!p)return ''
  return '<button class="item" data-do="'+act+'" data-v="'+k+'"><span>'+esc(p.name)+(p.maiden?' z d. '+esc(p.maiden):'')+'<small>'+esc(sub||[p.b,p.d,p.r||p.bp].filter(Boolean).join(' · ')||p.status)+'</small></span>'+ic('right')+'</button>'
}
function find(q){
  const terms=norm(q).split(/\s+/)
  return keys(P).filter(i=>{let v=P[i];const str=norm([v.name,v.alias,v.maiden,v.b,v.d,v.bp,v.r,v.dp,v.status].join(' '));return terms.every(t=>str.includes(t))}).sort((a,b)=>P[a].name.localeCompare(P[b].name,'pl'))
}
function search(){
  let q=$('query').value,ks=find(q)
  $('results').innerHTML=ks.slice(0,10).map(k=>result(k,'','locate')).join('')||'Brak wyników.'
  $('results').hidden=!q
}
function hideSearch(){$('results').hidden=true;$('query').value='';document.querySelector('header').classList.remove('searching');$('openSearch').innerHTML=ic('search')}
$('query').oninput=search;$('query').onkeydown=e=>{if(e.key==='Escape')hideSearch();if(e.key==='Enter')$('results').querySelector('button')?.click()}
$('openSearch').onclick=()=>{if(document.querySelector('header').classList.contains('searching'))return hideSearch();document.querySelector('header').classList.add('searching');$('openSearch').innerHTML=ic('close');$('query').focus()}
window.onkeydown=e=>{if(e.key==='/'&&!modal.open&&e.target!==$('query')){e.preventDefault();if(innerWidth<711)$('openSearch').click();$('query').focus()}}
function listing(arch=false){
  openPanel(arch?'Źródła':'Osoby w kronice','<input type="search" id="filter" placeholder="'+(arch?'Parafia, rok, nazwisko lub dokument':'Imię, nazwisko, rok lub miejsce')+'"><p class="fine" id="stats"></p><div id="found"></div>')
  const update=()=>{
    const q=$('filter').value,ks=arch?find('').filter(i=>P[i].src&&norm([P[i].name,P[i].src,P[i].link,...(P[i].files||[]).map(m=>D.docs[m])].join(' ')).includes(norm(q))):find(q)
    $('stats').textContent='Liczba profili · '+ks.length
    $('found').innerHTML=ks.map(k=>result(k,arch?P[k].src:'',arch?'source':'locate')).join('')
  }
  $('filter').oninput=update;update()
}
$('persons').onclick=()=>listing();$('archive').onclick=()=>listing(true)
$('scope').onclick=()=>openPanel('Widok drzewa',[
  ['start','Rodzina Wacława','Przesuń widok do Wacława i jego rodziców.'],['all','Dopasuj do ekranu','Obejrzyj wszystkie pokolenia w mniejszej skali.'],['people','Osoby','Znajdź osobę i skup na niej drzewo.'],['archive','Źródła','Przejrzyj opisy metryk i dokumentów.'],['contact','Napisz do moderatora','Przekaż rodzinną wiadomość lub skan.']
].map(([a,n,t])=>'<button class="item" data-do="'+a+'"><span>'+n+'<small>'+t+'</small></span>'+ic('right')+'</button>').join(''))
$('help').onclick=()=>openPanel('Jak czytać drzewo?','<p>Przesuń drzewo myszą lub palcem. Zmieniaj skalę kółkiem, dwoma palcami albo przyciskami u dołu.</p><p>Wybierz medalion lub imię, żeby otworzyć profil. Wszystkie gałęzie są stale widoczne. Miniatura pokazuje całe drzewo. Dotknij jej, by przenieść widok. Przycisk z czterema narożnikami dopasowuje drzewo do ekranu.</p><p>✳ &nbsp; Urodzenie<br>† &nbsp; Śmierć<br>◇ &nbsp; Chrzest<br>~ &nbsp; Rok przybliżony<br>‹ &nbsp; Przed podanym rokiem<br>— &nbsp; Brak danych</p><p>Obrączki łączą parę. Przerywana gałąź wskazuje niepewne przypisanie. Grób i miejsce zgonu opisujemy osobno.</p><p class="fine">Motyw dwóch smoków i orlich piór jest autorskim pomysłem Drako. Złota rama i dęby są współczesnymi ilustracjami. Portrety pochodzą z rodzinnego archiwum.</p>'+btn('Kontakt z moderatorem','contact','','primary','mail'))
const email='tomasz.grab37@gmail.com'
function mailBox(k=''){
  const who=k?P[k].name+(P[k].maiden?' z d. '+P[k].maiden:''):''
  const topic='Kronika Gierachów'+(who?' — '+who:'')
  const href='mailto:'+email+'?subject='+encodeURIComponent(topic)
  return '<aside class="letter"><h3>Kontakt z moderatorem</h3><p>'+(k?'Masz zdjęcie, dokument lub wspomnienie o tej osobie?':'Chcesz coś uzupełnić lub podzielić się rodzinnym wspomnieniem?')+'</p><strong>Tomasz</strong><a class="addr" href="'+esc(href)+'">'+email+'</a>'+row('<a class="primary write" href="'+esc(href)+'">'+ic('mail')+'Napisz do mnie</a>',btn('Kopiuj adres','mailcopy'))+'<small>Wiadomość otworzy się w aplikacji pocztowej. Zdjęcia i skany możesz dołączyć przed wysłaniem.</small></aside>'
}
function field(label,k,v='',kind='text',more=''){
  return '<label>'+esc(label)+(kind==='textarea'?'<textarea name="'+k+'" '+more+'>'+esc(v)+'</textarea>':'<input name="'+k+'" type="'+kind+'" value="'+esc(v)+'" '+more+'>')+'</label>'
}
function select(label,k,items,v=''){return '<label>'+label+'<select name="'+k+'">'+items.map(([a,n])=>'<option value="'+esc(a)+'" '+(a===v?'selected':'')+'>'+esc(n)+'</option>').join('')+'</select></label>'}
const send=t=>'<button type="submit" class="primary">'+t+'</button>'
function postform(k){
  return '<form id="submitPost">'+(k?select('Rodzaj wpisu','kind',[['comment','Wspomnienie do publikacji'],['fix','Prywatna poprawka dla moderatora']]):'<input type="hidden" name="kind" value="contact">')+'<input type="hidden" name="pid" value="'+k+'">'+field('Twoja wiadomość','message','','textarea','required minlength="2" maxlength="4000"')+field('Podpis (opcjonalnie)','author','','text','maxlength="80"')+field('Prywatny e-mail do odpowiedzi (opcjonalnie)','contact','','email')+'<label>Zdjęcie lub skan · do 12 MB<input type="file" name="file" accept=".jpg,.jpeg,.png,.webp,.pdf"></label><input name="website" tabindex="-1" autocomplete="off" class="hp" aria-hidden="true"><p class="fine">'+(k?'Podpis i treść wspomnienia mogą się pojawić po zatwierdzeniu przez moderatora. ':'')+'Kontakt i załącznik pozostają prywatne.</p>'+send('Wyślij do moderatora')+'</form>'
}
function bindpost(){
  $('submitPost').onsubmit=async e=>{e.preventDefault();const form=e.target
    await busy(form,async()=>{const fd=new FormData(form);if(!fd.get('file').name)fd.delete('file')
      await api('submit',fd);form.innerHTML='<p>Dziękujemy. Wiadomość czeka na sprawdzenie przez moderatora.</p>';if(D.admin)await load()})
  }
}
function contact(){openPanel('Napisz do mnie',mailBox()+'<h2>Wiadomość lokalna</h2>'+postform(''));bindpost()}
$('contact').onclick=contact
function profile(k,source=false,back=null){
  const p=P[k];if(!p)return
  const par=parentFamily(k),family=unions(k)
  const siblings=[...new Set([...(par?.kids||[]),...parents(k).flatMap(children)])].filter(i=>i!==k)
  const relatives=(title,ids)=>ids.length?'<h3>'+esc(title)+'</h3>'+ids.map(i=>result(i,'','relative')).join(''):''
  const fact=(label,...a)=>{let v=a.filter(Boolean).map(esc).join(' · ');return v?'<div><dt>'+label+'</dt><dd>'+v+'</dd></div>':''}
  const docs=(p.files||[]).map(m=>'<div class="item">'+(img(m)?'<img class="thumb" src="'+fileurl(m)+'" alt="">':ic('book'))+filelink(m)+'</div>').join('')
  const post=comments(k);if(post.length){localStorage.setItem('seen.'+k,Math.max(...post.map(p=>p.id)));$('p-'+k)?.querySelector('.badge')?.remove()}
  openPanel('','<div class="center">'+frame(p)+'<h1>'+esc(p.name)+'</h1>'+(p.maiden?'<span class="maiden">z domu '+esc(p.maiden)+'</span>':'')+
    label(p)+row(btn('Pokaż w drzewie','locate',k,'secondary','target'),D.admin?btn('Edytuj','edit',k,'secondary','edit'):'')+'</div>'+
    (D.admin?row(btn('Dodaj członka rodziny','add',k,'primary','plus'),btn('Dodaj osobę z aktu','act',k)):'')+
    '<dl>'+fact('Urodzenie',p.b,p.bp)+fact('Chrzest',p.christ)+fact('Śmierć',p.d,p.dp)+fact('Pochówek',p.grave)+fact('Miejsca życia',p.r)+fact('Zawód',p.job)+fact('Inne zapisy',p.alias)+'</dl>'+
    (p.bio?'<h2>Historia</h2><p>'+esc(p.bio)+'</p>':'')+(p.mil?'<h2>Służba wojskowa</h2><p>'+esc(p.mil)+'</p>':'')+
    '<details '+(source?'':'open')+'><summary>Rodzina</summary><br>'+relatives('Rodzice',parents(k))+(par?.quality?'<p class="fine">'+esc(par.quality)+'</p>':'')+family.map((f,j)=>'<section>'+relatives(family.length>1?'Związek '+(j+1):'Małżeństwo',f.parents.filter(i=>i!==k))+'<p class="fine">'+esc([f.event,f.quality].filter(Boolean).join(' · '))+'</p>'+relatives('Dzieci',f.kids)+'</section>').join('')+relatives('Rodzeństwo, także przyrodnie',siblings)+'</details>'+
    '<details open id="sources"><summary>Źródła i zapisy</summary><p class="cap">'+esc(p.status)+'</p><p>'+esc(p.src||'Źródło do uzupełnienia')+'</p>'+(/^https?:\/\//i.test(p.link)?'<a href="'+esc(p.link)+'" target="_blank" rel="noopener noreferrer">Otwórz źródło ↗</a>':'')+docs+
    (p.note?'<article><h3>Prywatne notatki</h3><p>'+esc(p.note)+'</p></article>':'')+'</details>'+
    mailBox(k)+'<h2>Wspomnienia · '+post.length+'</h2>'+post.map(r=>'<article><strong>'+esc(r.author)+'</strong> <time>'+date(r.t)+'</time><p>'+esc(r.message)+'</p></article>').join('')+
    '<details><summary>Dodaj wspomnienie lub poprawkę</summary>'+postform(k)+'</details>',back)
  panel.dataset.person=k;bindpost();if(source)$('sources').scrollIntoView()
}
async function busy(el,fn){
  if(el.classList.contains('busy'))return;el.classList.add('busy')
  try{await fn()}catch(e){error(e)}finally{el.classList.remove('busy')}
}
function adminPanel(){
  if(!D.admin){
    openPanel('Wejście moderatora','<form id="login">'+field('Hasło','password','','password','required autocomplete="current-password"')+send('Zaloguj się')+'</form><p class="fine">Przy pierwszym wejściu skorzystaj ze skrótu Moderator na komputerze właściciela. Następnie możesz ustawić hasło w panelu.</p>')
    $('login').onsubmit=e=>{e.preventDefault();busy(e.target,async()=>{await api('login',Object.fromEntries(new FormData(e.target)));await load();line();adminPanel()})};return
  }
  const pending=D.posts.filter(r=>r.state==='wait')
  openPanel('Panel moderatora',row(btn('Nowa osoba','add','','primary','plus'),btn('Dodaj osobę z aktu','act'),btn('Wyloguj','logout'))+
  '<h2>Wiadomości · '+pending.length+' do sprawdzenia</h2>'+(!D.posts.length?'<p class="fine">Nie ma jeszcze zgłoszeń.</p>':'')+D.posts.map(r=>'<article><h3>'+({wait:'Czeka',ok:'Opublikowano',hide:'Ukryto',no:'Odrzucono'})[r.state]+' · '+(r.kind==='comment'?'Wpis':'Prywatne')+'</h3>'+(r.pid?result(r.pid):'')+'<p>'+esc(r.message)+'</p><small>'+esc(r.author)+' · '+date(r.t)+'<br>'+esc(r.contact)+'</small>'+(r.file?'<p>'+filelink(r.file)+'</p>':'')+row(r.kind==='comment'&&r.state!=='ok'?btn('Zatwierdź','ok',r.id,'primary'):'',btn('Ukryj','hide',r.id),btn('Odrzuć','no',r.id,'danger'))+'</article>').join('')+
  '<details><summary>Historia zmian</summary><p class="fine">Przywrócenie tworzy nową wersję całego drzewa. Zgłoszenia pozostają bez zmian.</p>'+D.history.map(([i,t,label])=>'<div class="item"><span>'+esc(label)+'<small>'+date(t)+'</small></span>'+(D.rev!==i?btn('Przywróć','restore',i):'Aktualna')+'</div>').join('')+'</details>'+
  '<details><summary>Eksport i kopia</summary><p>Pliki zawierają także dane prywatne. Przechowuj je w bezpiecznym miejscu.</p><p><a href="/api/export/db" download>Pełna kopia SQLite wraz z plikami</a></p><p><a href="/api/export/json" download>Dane JSON z listą materiałów</a></p><p><a href="/api/export/ged" download>Drzewo GEDCOM</a></p></details>'+
  '<details><summary>Ustaw hasło</summary><form id="passwd">'+field('Minimum 12 znaków','password','','password','required minlength="12" autocomplete="new-password"')+send('Zapisz hasło')+'</form></details>')
  $('passwd').onsubmit=e=>{e.preventDefault();busy(e.target,async()=>{await api('password',Object.fromEntries(new FormData(e.target)));e.target.innerHTML='<p>Hasło zapisane.</p>'})}
}
$('account').onclick=adminPanel

const labels={name:'Imię i nazwisko',maiden:'Nazwisko rodowe',b:'Data urodzenia',bp:'Miejsce urodzenia',d:'Data śmierci',dp:'Miejsce śmierci',r:'Miejsca zamieszkania',grave:'Cmentarz i grób',christ:'Chrzest',alias:'Inne zapisy',job:'Zawód',bio:'Biografia i wydarzenia',mil:'Służba i odznaczenia',src:'Źródła i ich przypisanie do faktów',link:'Odsyłacz do źródła',note:'Prywatne uwagi, odpis lub tłumaczenie'}
function selectPerson(label,key,v,ids=keys(P)){
  return select(label,key,[['','—'],...ids.map(k=>[k,P[k].name+' '+(P[k].b||'')+' · '+k.slice(0,5)])],v)
}
async function saveGraph(graph,label,k,extra={}){
  await api('change',{graph,label,rev:D.rev,...extra});await load();modal.close();line(P[k]?k:main);notice('Zapisano w kronice.')
}
function manage(k,edit=false,act=false){
  const p=edit?P[k]:{}, links=Object.entries(F).filter(([i,v])=>v.parents.includes(k)||v.kids.includes(k))
  const rels=[['childM','Syn'],['childF','Córka'],['partner','Małżonek lub kolejne małżeństwo'],['father','Ojciec'],['mother','Matka'],['sibM','Brat'],['sibF','Siostra']]
  const fileInput='<label>Fotografia lub dokument<input type="file" id="upload" accept=".jpg,.jpeg,.png,.webp,.pdf"></label>'
  const doc=act?fileInput+'<p class="fine">OCR obsługuje zdjęcia po polsku i rosyjsku. Sprawdź ręcznie pismo historyczne. Odczyt trafia tylko do prywatnych uwag.</p>'+btn('Odczytaj zdjęcie','ocr')+'<img hidden class="pic" id="scan" alt="Podgląd aktu">':''
  openPanel(edit?'Edycja profilu':act?'Dodaj osobę z aktu':'Dodaj członka rodziny','<form id="editor">'+doc+(k&&!edit?'<h2>'+esc(P[k].name)+'</h2>'+select('Kim będzie nowa osoba?','relation',rels)+
  '<div id="pair">'+select('Wybierz rodzinę dziecka','pair',[['','Tylko wskazany rodzic'],...links.filter(([i,v])=>v.parents.includes(k)&&v.parents.length===2).map(([i,v])=>[i,names(v.parents)])])+'</div><div id="marriage" hidden>'+field('Data i miejsce ślubu','event')+'</div>':'')+
  field(labels.name,'name',p.name,'text','required maxlength="120"')+'<div class="two">'+select('Płeć','sex',[['','Nieustalona'],['F','Kobieta'],['M','Mężczyzna']],p.sex)+['maiden','b','bp','d','dp','r','grave','christ','alias'].map(a=>field(labels[a],a,p[a])).join('')+'</div>'+
  select('Pochodzenie informacji','status',[research,'Nieustalone','Odpis aktu','Dokument','Inskrypcja','Relacja rodzinna','Hipoteza','Indeks','Różne źródła','Sprzeczne'].map(s=>[s,s]),p.status)+field(labels.src,'src',p.src,'textarea')+field(labels.note,'note',p.note,'textarea')+
  '<details><summary>Historia i źródła</summary>'+['job','bio','mil','link'].map(a=>field(labels[a],a,p[a],a==='link'?'url':a==='job'?'text':'textarea')).join('')+'</details>'+
  (edit?'<details><summary>Popraw relacje</summary><p class="fine">Zmiana rodziców dotyczy wszystkich dzieci danej pary. Puste pole odłącza osobę od grupy.</p>'+links.map(([i,v])=>'<article><h3>'+esc(names(v.parents)||'Rodzeństwo')+'</h3>'+selectPerson('Rodzic 1',i+'a',v.parents[0])+selectPerson('Rodzic 2',i+'b',v.parents[1])+field('Ślub',i+'e',v.event)+field('Źródło relacji',i+'q',v.quality)+v.kids.map((c,n)=>selectPerson('Dziecko '+(n+1),i+'k'+n,c)).join('')+'</article>').join('')+'</details>':'')+
  (act?'':fileInput)+'<label><input type="checkbox" name="cover"> Użyj nowego zdjęcia jako portretu</label>'+
  (p.files?.length?select('Portret w medalionie','portrait',[['','Lata życia'],...p.files.filter(img).map(m=>[m,D.docs[m]])],p.portrait):'')+
  '<label><input type="checkbox" name="public" '+(p.public?'checked':'')+'> Udostępnij dane gościom</label><p class="fine">Wymagana zgoda na ujawnienie danych osoby żyjącej. Pliki i prywatne uwagi pozostaną dostępne tylko dla moderatora.</p>'+
  send('Zapisz osobę')+'</form>'+(edit?'<details><summary>Porządkowanie</summary><p>Wskaż drugi zapis tej samej osoby. Obecny profil pozostanie główny. Dane drugiego trafią też do prywatnych uwag.</p>'+selectPerson('Duplikat','duplicate','',keys(P).filter(i=>i!==k))+row(btn('Połącz wpisy','merge',k),btn('Usuń profil','remove',k,'danger'))+'</details>':''),k?()=>profile(k):adminPanel)
  const form=$('editor')
  if(form.relation)form.relation.onchange=()=>{$('pair').hidden=!form.relation.value.startsWith('child');$('marriage').hidden=form.relation.value!=='partner'}
  if(act)$('upload').onchange=()=>{const f=$('upload').files[0];$('scan').hidden=!f?.type.startsWith('image');if(!$('scan').hidden)$('scan').src=URL.createObjectURL(f)}
  form.onsubmit=e=>{e.preventDefault();busy(form,async()=>{
    const data=Object.fromEntries(new FormData(form)),cur=edit?k:id(),g=structuredClone({people:P,families:F})
    const person={...p,public:!!data.public,sex:data.sex,status:data.status}
    for(const a of keys(labels))person[a]=(data[a]||'').trim()
    if(!person.name)throw Error('Uzupełnij imię.')
    const conflicts=keys(P).filter(i=>i!==cur&&norm(P[i].name)===norm(person.name))
    if(conflicts.length&&!confirm('Podobne wpisy: '+conflicts.map(i=>P[i].name+' '+(P[i].b||P[i].r||'')).join(', ')+'. Zachować osobno?'))return
    if(data.portrait!==undefined)person.portrait=data.portrait
    g.people[cur]=person
    if(edit){
      for(const [i,v] of links){
        const f=g.families[i]
        f.parents=[data[i+'a'],data[i+'b']].filter(Boolean);f.kids=v.kids.map((c,n)=>data[i+'k'+n]).filter(Boolean)
        f.event=data[i+'e'];f.quality=data[i+'q']
        if(!f.parents.length&&!f.kids.length)delete g.families[i]
      }
    }else if(k){
      const type=data.relation
      if(!person.sex)person.sex=type==='father'||type.endsWith('M')?'M':type==='mother'||type.endsWith('F')?'F':''
      const newFamily=(parents,kids,event='')=>g.families[id()]={parents,kids,event,quality:data.status}
      if(type==='partner')newFamily([k,cur],[],data.event)
      else if(type.startsWith('child')){
        const u=data.pair?g.families[data.pair]:values(g.families).find(f=>f.parents.length===1&&f.parents[0]===k)||newFamily([k],[])
        u.kids.push(cur)
      }else{
        const u=values(g.families).find(f=>f.kids.includes(k))||newFamily([],[k])
        if(type.startsWith('sib'))u.kids.push(cur)
        else {if(u.parents.length>=2)throw Error('Oboje rodzice są już wpisani. Skorzystaj z edycji relacji.');u.parents.push(cur)}
      }
    }
    let file=$('upload').files[0]
    if(file){
      if(data.cover&&!file.type.startsWith('image/'))throw Error('Portret musi być zdjęciem.')
      const fd=new FormData();fd.set('file',file)
      const doc=(await api('upload',fd)).id
      person.files=[...new Set([...(p.files||[]),doc])];if(data.cover)person.portrait=doc
    }
    await saveGraph(g,(edit?'Edycja · ':'Dodano · ')+person.name,cur)
  })}
}
async function remove(k,into){
  if(!k||!confirm(into?'Połączyć potwierdzone duplikaty?':'Usunąć osobę i odłączyć jej relacje?'))return
  const g=structuredClone({people:P,families:F})
  if(into){
    const p=g.people[into],other=g.people[k]
    p.note=(p.note||'')+'\nPołączony wpis · '+JSON.stringify(other);p.files=[...new Set([...(p.files||[]),...(other.files||[])])]
    for(const key of keys(labels))if(!p[key])p[key]=other[key]
    p.public=false
  }
  delete g.people[k]
  for(const [i,f] of Object.entries(g.families)){
    for(let field of ['parents','kids','uncertain'])f[field]=[...new Set((f[field]||[]).map(a=>a===k?into:a).filter(Boolean))]
    if(f.parents.length+f.kids.length<2)delete g.families[i]
  }
  await saveGraph(g,(into?'Scalenie · ':'Usunięcie · ')+P[k].name,into||main,into?{merge:[k,into]}:{})
}
async function run(act,k){
  if(act==='mailcopy'){
    const button=panel.querySelector('[data-do=mailcopy]')
    try{await navigator.clipboard.writeText(email);button.textContent='Skopiowano'}
    catch{
      const range=document.createRange();range.selectNodeContents(panel.querySelector('.addr'))
      const selection=window.getSelection();selection.removeAllRanges();selection.addRange(range)
      button.textContent='Zaznaczono adres'
    }
  }
  if(act==='close')modal.close()
  if(act==='back')backAction?.()
  if(act==='show'||act==='source')profile(k,act==='source',act==='source'?()=>listing(true):null)
  if(act==='relative'){let prev=panel.dataset.person;profile(k,false,()=>profile(prev))}
  if(act==='locate'||act==='start'){modal.close();line(k||main)}
  if(act==='all'){modal.close();fit()}
  if(act==='people')listing()
  if(act==='archive')listing(true)
  if(act==='contact')contact()
  if(['add','edit','act'].includes(act))manage(k,act==='edit',act==='act')
  if(act==='ocr'){
    const file=$('upload').files[0];if(!file)throw Error('Wybierz zdjęcie aktu.')
    await busy($('editor'),async()=>{const fd=new FormData();fd.set('file',file)
      const t=await api('ocr',fd);const note=$('editor').elements.note;note.value+='\nOCR · odczyt do sprawdzenia\n'+(t.text.trim()||'Nie rozpoznano tekstu.');note.focus()})
  }
  if(act==='remove')await remove(k)
  if(act==='merge'){const value=panel.querySelector('[name=duplicate]').value;if(!value)throw Error('Wybierz duplikat.');await remove(value,k)}
  if(act==='logout'){await api('logout',{});await load();modal.close();panel.replaceChildren();line()}
  if(['ok','no','hide'].includes(act)){await api('mod',{id:Number(k),state:act});await load();render();adminPanel()}
  if(act==='restore'&&confirm('Przywrócić stan całego drzewa z tego momentu?'))await saveGraph(null,'Przywrócono wersję '+k,main,{restore:Number(k)})
}
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-do]')
  if(!e.composedPath().includes($('openSearch'))&&!e.target.closest('#search'))hideSearch()
  if(b&&!(ignore&&s.contains(b))){if(b.closest('#search'))hideSearch();run(b.dataset.do,b.dataset.v||'').catch(error)}
})
async function start(){
  if(!published&&location.hash.startsWith('#start=')){
    const code=location.hash.slice(7);history.replaceState(null,'','/')
    try{await api('login',{code})}catch(e){notice(e.message)}
  }
  await load();line()
  if(location.hash.startsWith('#osoba-')){
    const k=location.hash.slice(7)
    if(Object.hasOwn(P,k)){line(k);profile(k)}
  }
  if(!main)notice(D.admin?'Otwórz panel moderatora, aby dodać osobę.':'Kronika nie ma jeszcze publicznych wpisów.')
}
start().catch(error)
