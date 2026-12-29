'use strict';
function readTree({people,families:F,events:E,context={}}){
const P=Object.entries(people).map(([id,d])=>({id,places:[],...d}));E.filter(e=>!e.glyph).forEach(d=>d.img=artwork[+d.id.slice(1)]);
const $=id=>document.getElementById(id);
const icons={map:'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16M15 5v16',mail:'M2 5h20v14H2z M2 6l10 7L22 6',paper:'M5 2h10l4 4v16H5z M14 2v6h5 M9 12h6M9 16h6',
branch:'M9 3h6v5H9zM3 16h6v5H3zM15 16h6v5h-6zM12 8v4M6 16v-4h12v4',
book:'M12 6C9 4 5 4 2 5v14c3-1 7-1 10 1 3-2 7-2 10-1V5c-3-1-7-1-10 1v14',
person:'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M13 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M17 3.5a4 4 0 0 1 0 7.5M22 21v-2a4 4 0 0 0-3-4',
zoom:'M17.5 10a7.5 7.5 0 1 0-15 0 7.5 7.5 0 1 0 15 0M15.5 15.5 22 22',pin:'M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v6M12 7v.5',plus:'M5 12h14M12 5v14',minus:'M5 12h14',cross:'M5 5l14 14M5 19 19 5',up:'M12 20V4M5 11l7-7 7 7',left:'M20 12H4M12 4l-8 8 8 8',right:'M5 12h14M12 5l7 7-7 7',focus:'M8 3H3v5M16 3h5v5M3 16v5h5M21 16v5h-5M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0'};
function ic(i){return '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="'+icons[i]+'"/></svg>'}
document.querySelectorAll('[data-i]').forEach(el=>el.innerHTML=ic(el.dataset.i));
const esc=s=>String(s||'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
function ext(url,label){return /^https:\/\//.test(url)?'<a href="'+esc(url)+'" rel="noreferrer noopener" target="_blank">'+esc(label)+' ↗</a>':''}
const st=$('stage'),world=$('world'),dr=$('drawer'),sheet=$('sheet'),rail=$('rail'),all=[...P,...E],byId=Object.fromEntries(all.map(d=>[d.id,d])),hist=$('history');
const {at,W,H,origin,wires,rings:bands,dots,twinLabels}=positionTree(P,F,E);
world.style.width=W+'px';world.style.height=H+'px';
const layer=$('edges');layer.setAttribute('width',W);layer.setAttribute('height',H);
layer.innerHTML='<g transform="translate('+origin+' 0)">'+wires.map(([x,y,u,v,soft])=>'<path d="M'+x+' '+y+'L'+u+' '+v+'" '+(soft?'stroke-dasharray="6 6"':'')+'/>').join('')+
dots.map(([x,y])=>'<path d="M'+x+' '+(y-4)+'l4 4-4 4-4-4Z" fill="#e1be77"/>').join('')+
twinLabels.map(([x,y])=>'<text class="twins" text-anchor="middle" style="font-size:19px" x="'+x+'" y="'+y+'">Bliźnięta</text>').join('')+
bands.map(([x,y,order])=>'<circle cx="'+(x-3)+'" cy="'+y+'" r="5.5"/><circle cx="'+(x+3)+'" cy="'+y+'" r="5.5"/>'+(order?'<text text-anchor="middle" x="'+x+'" y="'+(y-15)+'">'+order+'</text>':'')).join('')+'</g>';
const base=()=>Math.min(1.18,Math.max(.69,Math.min(.90,st.clientWidth/462),st.clientWidth/1490));
const minZoom=()=>Math.min(st.clientHeight/H,st.clientWidth/W),maxZoom=()=>Math.max(2.25,base()*2);
function start(){closePanel();setHistory(true);resizeWorld(base());let span=st.clientHeight/sc;let mid=span>600?Math.max(at.wac.y+148,at.krz.y+139-span/2):at.wac.y+86;pan(origin+(st.clientWidth<605?0:-112),mid,false);updateRail()}
function browseSources(){
 const all=P.filter(p=>p.src||p.link||p.sources).sort((a,b)=>a.name.localeCompare(b.name,'pl'));
 return '<h2>Źródła rodzinne</h2><p class="sub">Każde nazwisko prowadzi do opisu osoby i dokumentów. W metrykach U oznacza urodzenie, M małżeństwo, Z zgon.</p><input id="filter" type="search" aria-label="Filtruj źródła" placeholder="Nazwisko, parafia lub akt…"><div id="matches">'+all.map(p=>row(p.id,p.name,p.a)).join('')+'</div>'
}
function quick(){
 return '<div class="quick"><button data-action="map">Mapa drzewa</button><button data-action="people">Osoby</button><button data-action="events">Wydarzenia</button><button data-action="sources">Źródła</button><button data-action="start">Wacław i Zofia</button><button data-jump="andrzej">Najstarsi przodkowie</button><button data-action="mail">Kontakt</button></div>'
}
function mailbox(){return '<h2>Napisz do mnie</h2><p>Masz rodzinne wspomnienie lub chcesz sprostować wpis? W profilu osoby wybierz „Napisz do Tomasza”, aby dodać jej nazwisko do tematu wiadomości.</p>'+contact('')+'<p>tomasz.grab37@gmail.com</p><button data-mail="copy">Kopiuj adres e-mail</button>'}
function age(p,e){
 if(p.yr>e.yr)return 'ur. '+p.a;
 let date=when(p.b),christ=!date&&p.christ&&when(p.christ),n=e.yr-p.yr;
 if(e.day&&(date||christ)>e.day)n--;
 if(n===0&&p.yr<e.yr)return christ?'poniżej roku od chrztu':'poniżej roku';
 if(n<=0)return christ?'rok chrztu':'rok urodzenia';
 if(christ)return (e.day?'':'ok. ')+n+' l. od chrztu';
 return (date&&e.day&&!p.a.includes('?')?'':'ok. ')+n+' '+(n===1?'rok':(n%10>=2&&n%10<=4&&(n%100<12||n%100>14))?'lata':'lat')
}
function matchTerms(s,q){let hay=normalize(s);return normalize(q).trim().split(/\s+/).every(t=>hay.includes(t))}
function displayName(p){return p.name+(p.maiden?' z d. '+p.maiden:'')}
function hint(p){
 if(p.id==='luc'||p.id==='kaz')return p.alias+' · bliźnięta';
 if(p.id==='jan')return 'brat Wacława';
 if(p.id==='jan1')return 'mąż Cecylii';
 if(p.id==='zs')return 'siostra Wacława';
 if(p.id==='zof')return 'żona Wacława';
 return '';
}
const byName=(a,b)=>a.name.localeCompare(b.name,'pl')||(a.yr||0)-(b.yr||0);
function number(a){return a.length>5?'<em class="'+(a.length>8?'tiny':'')+'">'+a+'</em>':a}
function medal(d){if(d.kinOnly)return '<span class="medal"><span class="inside mono">'+esc(d.name[0])+'</span></span>';return '<span class="medal"><span class="inside">'+number(d.a)+'<u></u>'+number(d.z)+'</span></span>'}
const loc=n=>'v'+n;
$('nodes').innerHTML=P.map(p=>'<div class="person '+(p.separate?"separate ":"")+(p.name.length>17?'long':'')+'" id="n'+p.id+'" style="left:'+p.x+'px;top:'+(p.y-63)+'px"><button class="who" data-go="'+p.id+'" aria-label="'+p.name+(p.kinOnly?'':' '+p.a+' – '+p.z)+'">'+medal(p)+'<span class="name">'+p.name+'</span>'+((p.id==='luc'||p.id==='kaz')?'<span class="maiden">„'+esc(p.alias)+'”</span>':'')+(p.maiden?'<span class="maiden">z d. ' +p.maiden+'</span>':'')+'</button>'+(p.village?'<button class="village" data-go="'+loc(p.village)+'">'+ic('pin')+p.village+'</button>':'')+'</div>').join('');
$('portraits').innerHTML=E.map(e=>'<button id="n'+e.id+'" data-go="'+e.id+'" class="event '+(e.glyph?"chronicle ": "")+([1764,1772,1773,1940,1943,1981].includes(e.yr)?'vert':'')+'" style="left:'+e.x+'px;top:'+e.y+'px">'+cover(e)+'<span class="year">'+e.label+'</span><span class="ename">'+e.title+'</span></button>').join('');
const years=[1600,1683,1773,1791,1811,1822,1830,1845,1863,1892,1918,1920,1939,1956,1989].map(y=>[y,E.findLastIndex(e=>e.yr===y && (y!==1918||e.end===1918))]).filter(([,i])=>i>=0);
const beh=()=>matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth';
let sc=1,historyOn=true,stack=[],query='',original=null;
function resizeWorld(zoom){sc=zoom;world.style.transform='scale('+sc+')';$('size').style.width=Math.round(W*sc)+'px';$('size').style.height=Math.round(H*sc)+'px';world.style.left=Math.max(0,(st.clientWidth-W*sc)/2)+'px';$('scale').textContent=Math.round(sc*100)+'%';document.querySelector('[data-action=out]').disabled=sc<=minZoom()+.001;document.querySelector('[data-action=in]').disabled=sc>=maxZoom()-.001}
function center(){return [(st.scrollLeft+st.clientWidth/2-world.offsetLeft)/sc,(st.scrollTop+st.clientHeight/2)/sc]}
function pan(x,y,motion=true){st.scrollTo({left:x*sc+world.offsetLeft-st.clientWidth/2,top:y*sc-st.clientHeight/2,behavior:motion?beh():'instant'})}
function changeZoom(s){let [x,y]=center();resizeWorld(Math.max(minZoom(),Math.min(maxZoom(),s)));pan(x,y,false)}
function updateRail(){let c=center()[1],list=[...rail.children].filter(b=>b.offsetWidth),nearest=list.sort((a,b)=>Math.abs(byId[a.dataset.year].y-c)-Math.abs(byId[b.dataset.year].y-c))[0];if(st.scrollTop<5)nearest=rail.firstElementChild;if(st.scrollTop+st.clientHeight>st.scrollHeight-5)nearest=rail.lastElementChild;if(nearest&&!nearest.classList.contains('active')&&rail.scrollWidth>rail.clientWidth)rail.scrollLeft=nearest.offsetLeft-rail.clientWidth/2+nearest.offsetWidth/2;for(let b of rail.children)b.classList.toggle('active',b===nearest)}
let viewBeforeResize=[origin,at.wac.y];st.addEventListener('scroll',()=>{viewBeforeResize=center();updateRail()},{passive:true});
window.addEventListener('resize',()=>{if(document.activeElement?.tagName==="INPUT")return;let [x,y]=viewBeforeResize;resizeWorld(Math.max(minZoom(),sc));pan(x,y,false);updateRail()});
function setHistory(state){historyOn=state;hist.setAttribute('aria-pressed',state);world.classList.toggle('off',!state);$('lead').hidden=$('end').hidden=!state;rail.classList.toggle('short',!state);rail.innerHTML=(state?years.map(([y,i])=>[E[i].id,y]):[['andrzej','1739'],['dom','1785'],['roch','1819'],['asr','1857'],['ant','1897'],['wac','1923'],['zof','1931']]).map(([id,y])=>'<button data-year="'+id+'" title="'+(byId[id].title||byId[id].name)+'">'+y+'</button>').join('');
 if(!state&&(center()[1]<750||center()[1]>at.krz.y+140))pan(origin,center()[1]<750?1130:at.wac.y);updateRail()}
function when(s){let m=(s||'').match(/^(\d\d)\.(\d\d)\.(\d{4})/);return m?+m[2]*100+ +m[1]:null}
function overlap(p,e){if(!p.yr||!p.last||p.last<e.yr||p.yr>e.end)return false;
 if(p.last===e.yr&&(!when(p.d)||!e.day||p.d.startsWith('przed')))return false;
 if(e.day&&e.yr===e.end&&p.yr===e.yr&&when(p.b||p.christ)>e.day)return false;
 if(e.day&&p.last===e.yr&&when(p.d)&&when(p.d)<e.day)return false;
 
 return true}
function mark(id,others=[]){for(let d of all){let n=$('n'+d.id);n.classList.toggle('sel',id===d.id);n.classList.toggle('lit',others.includes(d.id));n.classList.toggle('faded',!!id&&d.id!==id&&!others.includes(d.id))}}
function row(id,title,end){return '<button class="row" data-go="'+esc(id)+'"><span>'+esc(title)+'</span><b>'+esc(end)+'</b>'+ic('right')+'</button>'}
function placeButton(name){return '<button class="inline" data-go="'+esc(loc(name))+'">'+ic('pin')+esc(name)+'</button>'}
function jump(d){return '<button class="target" data-jump="'+d.id+'">'+ic('focus')+'Pokaż na drzewie</button>'}
const allF=Object.values(F);
function relatives(id){
 const home=allF.find(f=>f.kids.includes(id)),own=allF.filter(f=>f.parents.includes(id)).sort((a,b)=>(a.order?.[id]||1)-(b.order?.[id]||1));
 const sib=home?home.kids.filter(i=>i!==id):[],half=home?allF.filter(f=>f!==home&&f.parents.some(k=>home.parents.includes(k))).flatMap(f=>f.kids):[];
 return {home,own,sib,half,near:[...home?.parents||[],...sib,...half,...own.flatMap(f=>[...f.kids,...f.parents])]}
}
function kin(id,f,tag=''){
 const p=at[id];return row(id,p.name+(p.maiden?' z d. '+p.maiden:''),tag||(f?.uncertain?.includes(id)?(p.a==='?'?'?':p.a+' · ?'):(p.a==='?'?'':p.a)))}
function family(id){
 let {home,own,sib,half}=relatives(id),h='';
 if(home){h+='<h3>Rodzice</h3>'+home.parents.map(k=>kin(k)).join('');
 if(home.quality||home.uncertain.includes(id)||home.tentative)h+='<p class="sub">'+esc(home.quality||'Przypisanie wymaga potwierdzenia.')+'</p>'}
 for(let f of own){
 let spouse=f.parents.find(k=>k!==id),n=f.order?.[id];
 if(spouse) h+='<h3>'+(n?(n===1?'Pierwsze':'Drugie')+' małżeństwo':'Małżeństwo')+'</h3>'+kin(spouse)+(f.event?'<div class="date">'+esc(f.event)+'</div>':'')+(f.quality?'<p class="sub">'+esc(f.quality)+'</p>':'');
 if(!spouse&&f.quality)h+='<p class="sub">'+esc(f.quality)+'</p>';if(f.kids.length)h+='<h3>'+(f.twins?'Dzieci · bliźnięta':f.kids.length>1?'Dzieci':'Dziecko')+'</h3>'+f.kids.map(k=>kin(k,f)).join('')
 }
 if(sib.length)h+='<h3>'+(home.twins?'Brat bliźniak':home.uncertain.includes(id)?'Możliwe rodzeństwo':'Rodzeństwo')+'</h3>'+sib.map(k=>kin(k,home)).join('');
 if(half.length)h+='<h3>'+([F.f17,F.f18].includes(home)?'Rodzeństwo przyrodnie':'Prawdopodobne rodzeństwo przyrodnie')+'</h3>'+half.map(k=>kin(k)).join('');
 return h
}
const contact=name=>'<div class="sources"><small>Archiwum rodzinne</small>Masz zdjęcie, metrykę lub wspomnienie? <a href="mailto:tomasz.grab37@gmail.com?subject='+encodeURIComponent('Kronika Gierachów'+(name?' — '+name:''))+'">Napisz do Tomasza</a></div>';
function details(p){
 let text='<div class="sources"><small>Źródła rodzinne i archiwalne</small>'+esc(p.src||'');
 if(p.link)text+='<br>'+ext(p.link,p.link.includes('mogily.pl')?'Indeks cmentarny':'Zobacz dokument');
 for(let [label,link] of p.sources||[])text+='<br>'+ext(link,label);
 return text+'</div>'+contact(p.name)
}
function person(p){
 const events=E.filter(e=>cue(p,e)||overlap(p,e));mark(p.id,[...events.map(e=>e.id),...relatives(p.id).near]);
 let t='<div class="profile">'+medal(p)+'<div><h2>'+esc(p.name)+'</h2>'+(p.maiden?'<div class="intro">z domu '+esc(p.maiden)+'</div>':'')+jump(p)+'</div></div>';
 if(p.kinOnly)return t+(p.id==='luc'?'<p>W rodzinie nazywany Lutkiem. Brat bliźniak Kazimierza.</p>':'')+(p.id==='zs'?'<p>Siostra Wacława Gieracha</p>':'')+'<section id="kin">'+family(p.id)+'</section>';
 if(p.status)t+='<div class="badge">'+esc(p.status)+'</div>';if(p.separate)t+='<p class="note">Osobna rodzina z metryk. Nie ustaliliśmy jej pokrewieństwa z przodkami Wacława.</p>';
 if(p.b)t+='<div>Ur. '+(p.id==='zof'?'ok. ':'')+esc(p.b)+(p.bp?' · '+esc(p.bp):'')+'</div>';
 if(p.christ)t+='<div>Chrzest '+esc(p.christ)+'</div>';
 if(p.d)t+='<div>'+(p.d==='1847–1875'?'Zgon między 1847 a 1875 r.':'Zm. '+esc(p.d))+(p.dp?' · '+esc(p.dp):'')+'</div>';
 if(p.grave)t+='<div>Pochówek · '+esc(p.grave)+'</div>';
 if(p.r)t+='<div>Miejsce zamieszkania · '+esc(p.r)+'</div>';if(p.job)t+='<div>'+esc(p.job)+'</div>';
 if(p.alias)t+='<p class="sub">Inne zapisy · '+esc(p.alias)+'</p>';
 t+='<div class="tabs"><button data-to="kin">Rodzina</button><button data-to="era">Wydarzenia</button><button data-to="src">Źródła</button></div>';
 if(p.bio)t+='<section id="life"><h3>Historia życia</h3><p>'+esc(p.bio)+'</p>'+(p.memory?'<h3>Wspomnienia rodzinne</h3><p>'+esc(p.memory)+'</p>':'')+(p.research?'<p>'+esc(p.research)+'</p>':'')+'</section>';
 if(p.mil)t+='<p>'+esc(p.mil)+'</p>';
 t+='<section id="kin">'+family(p.id)+'</section>';
 if(p.places.length)t+='<h3>Miejsca w kronice</h3>'+p.places.map(placeButton).join('');
 return t+era(p)+'<section id="src">'+details(p)+'</section>'+(location.protocol.startsWith('http')?'<button class="target" data-copy="'+p.id+'">Kopiuj link do profilu</button>':'')
}
function mapView(){
 const [x,y]=center(),w=st.clientWidth/sc,h=st.clientHeight/sc;
 return '<h2>Mapa drzewa</h2><p>'+P.length+' osób · '+E.length+' wydarzeń historycznych</p><p class="sub">Dotknij wybranego miejsca. W ramce widać obecną część drzewa.</p><button id="atlas" aria-label="Przenieś widok drzewa"><svg viewBox="0 0 '+W+' '+H+'"><g transform="translate('+origin+' 0)" stroke="#caaa6a" stroke-width="12" fill="none">'+wires.map(([x,y,a,b])=>'<path d="M'+x+' '+y+'L'+a+' '+b+'"/>').join('')+'</g>'+P.map(p=>'<circle cx="'+p.x+'" cy="'+p.y+'" r="54" fill="'+(p.separate?'#91b2ae':'#e6c388')+'"/>').join('')+E.map(e=>'<circle cx="'+e.x+'" cy="'+e.y+'" r="32" fill="#527468"/>').join('')+'<rect x="'+(x-w/2)+'" y="'+(y-h/2)+'" width="'+w+'" height="'+h+'" fill="#f4cf8e22" stroke="#fff3c3" stroke-width="22"/></svg></button><h3>Przenieś się do rodziny</h3>'+['andrzej','dom','stef','roch','ant','an','wac','jan','zof','jw','ar','gwi'].map(k=>'<button class="row" data-jump="'+k+'"><span>'+at[k].name+'</span><b>'+at[k].a+'</b>'+ic('focus')+'</button>').join('')+'<h3>Osobne rodziny z metryk</h3>'+kin('ag45')+kin('agna')+contact('')
}
function illustration(e){
 const i=e.glyph-1,group=i<48?Math.floor(i/16):i<67?3:4;
 const col=[4,4,4,5,2][group],rows=group===4?2:4,n=i-[0,16,32,48,67][group];
 const x=n%col*100/(col-1),y=Math.floor(n/col)*100/(rows-1);
 return '<span aria-hidden="true" class="rycina '+'abcde'[group]+'" style="--rozmiar:'+100*col+'% '+100*rows+'%;--xy:'+x+'% '+y+'%"></span>'
}
function cover(e){
 if(e.glyph)return illustration(e);
 return '<span class="scene"><img alt="" draggable="false" src="'+e.img+'"></span>';
}
function cue(p,e){return context[p.id]?.[e.yr]||''}
function era(p){
 const dated=E.filter(e=>cue(p,e)),life=E.filter(e=>!cue(p,e)&&overlap(p,e));
 let t='<section id="era">';
 if(dated.length){
  t+='<h3>Co działo się w tym czasie?</h3>';
  t+=dated.map(e=>'<div class="annual"><small>'+esc(cue(p,e))+'</small>'+row(e.id,e.label+' · '+e.title,'')+'<p>'+esc(e.description)+'</p></div>').join('');
  t+='<p class="sub">Wydarzenia z tego samego roku mogły przypaść przed datą rodzinną lub po niej. Zbieżność dat nie oznacza udziału.</p>';
 }
 if(life.length){
  t+='<h3>Za życia tej osoby</h3><p class="sub">Wiek na początku wydarzenia według znanych lub przybliżonych dat.</p>'+life.map(e=>row(e.id,e.label+' · '+e.title,age(p,e))).join('');
 }
 return t+'</section>'
}
function entry(e){
 const matches=P.filter(p=>cue(p,e)).sort(byName),people=P.filter(p=>!cue(p,e)&&overlap(p,e)).sort((a,b)=>a.yr-b.yr);
 mark(e.id,[...matches,...people].map(p=>p.id));
 let t=(e.glyph?'<figure class="kadr">'+illustration(e)+'<figcaption>Współczesna ilustracja wykonana z pomocą AI</figcaption></figure>':'<figure><img alt="'+esc(e.credit)+'" src="'+e.img+'"></figure>')+'<div class="intro">'+e.label+'</div><h2>'+esc(e.title)+'</h2>'+jump(e)+'<p>'+esc(e.description)+'</p>';
 if(matches.length)t+='<h3>Ten rok w rodzinie</h3><p class="sub">Wpis może dotyczyć krewnego albo wspominać osobę wcześniej zmarłą. Wybierz imię, by zobaczyć źródła rodzinne.</p>'+matches.map(p=>row(p.id,p.name,cue(p,e))).join('');
 if(people.length)t+='<h3>Kto wtedy żył?</h3><p class="sub">Według znanych i przybliżonych dat życia. Wiek odnosi się do początku wydarzenia. Zbieżność dat nie świadczy o udziale.</p>'+people.map(p=>row(p.id,p.name,age(p,e))).join('');
 t+='<div class="sources">'+ext(e.url,'Źródło historyczne · '+new URL(e.url).hostname.replace(/^www\./,''));
 if(!e.glyph)t+='<br><br><small>Ilustracja</small>'+esc(e.credit)+'<br>'+ext(e.art,'Wikimedia Commons')+(e.cc?' · '+ext('https://creativecommons.org/licenses/by-sa/'+e.cc+'/','CC BY-SA '+e.cc)+'<br>Miniatura z miękkimi krawędziami i tonowaniem kolorów na tej samej licencji.':'');
 return t+'</div>'
}
const localNotes={'Czerwonka':'W Czerwonce odnotowano chrzty Dominika, Stefana i Augustyna. W akcie zgonu Andrzeja pojawiają się jego synowie z Czerwonki i Zielonego.','Zielone':'W lutym 1811 roku Dominik mieszkał już w Zielonem. W metrykach jego dzieci pojawia się dom nr 2. W 1819 roku przyszedł tam na świat Jacek Roch.','Radwanka':'Z Radwanką łączą się kolejne pokolenia Gierachów. W 1918 roku mieszkał tu Antoni, a w 1923 urodził się Wacław, jak podaje rodzina.','Wólka Gonciarska':'Tu urodził się Józef Wilczyński. Córka Zofii wskazała tę wieś także jako miejsce urodzenia swojej mamy. Czekamy na potwierdzenie w metryce.','Kowalków':'W Kowalkowie urodziła się Antonina Ruszkowska. Na tutejszym cmentarzu rodzina rozpoznała grób nr 449.','Wincencin':'Według wspomnień rodziny Wacław i Zofia mieszkali tu po wojnie.','Dziurdzioły':'Z tej wsi pochodziła Antonina Najder. Miejscowość pojawia się w badaniach nad rodziną jej ojca, Wawrzyńca.'};
function village(name){let people=P.filter(p=>p.places.includes(name));mark('v',people.map(p=>p.id));return '<h2>'+esc(name)+'</h2><p>'+esc(localNotes[name]||'Miejscowość występuje we wpisach dotyczących tych osób. Wybierz imię, żeby poznać szczegóły i źródła.')+'</p><h3>Osoby związane z tym miejscem</h3>'+people.map(p=>row(p.id,p.name,p.a)).join('')}
const tips='<h2>Rodzina na tle historii</h2><p>Przesuwaj drzewo myszą lub palcem. Wybierz rok na dolnej osi, żeby przenieść się do danego fragmentu.</p><h3>Trzy sposoby czytania</h3><p>Wybierz medalion, by zobaczyć wydarzenia z życia pokolenia. Wybierz ilustrację, aby przeczytać o wydarzeniu i zobaczyć, z kim łączy je data. Nazwa wsi prowadzi do powiązanych z nią osób.</p><h3>Jak czytać znaki?</h3><p>Obrączki łączą parę. Cyfry I i II wskazują kolejność małżeństw. Przy dwóch oznaczeniach czytaj od lewej osoby do prawej. Niebieskie wnętrze medalionu oznacza osobną rodzinę o nieustalonym pokrewieństwie z główną linią. Linia przerywana wskazuje związek wymagający potwierdzenia. Znak zapytania oznacza niepewność lub brak daty.</p><p>Górna data w medalionie oznacza narodziny lub, gdy zapisano „chrz.”, chrzest. Dolna oznacza zgon. Tylda (~) poprzedza datę przybliżoną. Zakres 1847–75 oznacza zgon między 1847 a 1875 rokiem.</p><h3>O kronice</h3><p>Pokazujemy publiczne gałęzie rodziny. Dane żyjących pozostają poza drzewem. Tło kończy się w 1989 roku. Wiek jest obliczany na podstawie dostępnych dat, a przy niepełnych danych podajemy szacunek.</p><p>Kontekst dziejowy pomaga stawiać pytania. O osobistym udziale przodka w wydarzeniu mogą świadczyć dopiero konkretne źródła.</p><div class="sources">Drzewo, motyw dębu i złote ramy pochodzą z '+ext('https://navisearchai.com/','Kroniki Gierachów')+'. Wykorzystano również ustalenia rodzinne o przodkach Zofii. Źródła ilustracji znajdują się przy wydarzeniach.<br><br>Liternictwo Cormorant Garamond, Lora i DM Sans na licencji SIL OFL.</div>';
const normalize=s=>(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('ł','l');
function search(mode){let q=normalize(query.trim()),hits=s=>matchTerms(s,q),t='';
 if(mode!=='events'){let pp=P.filter(p=>hits([p.name,hint(p),p.maiden,p.alias,p.a,p.z,p.b,p.d,p.job,p.grave,...p.places,...Object.keys(context[p.id]||{})].join(' ')));if(pp.length)t+='<h3>Osoby</h3>'+pp.sort(byName).map(p=>row(p.id,displayName(p)+(hint(p)?' · '+hint(p):''),p.kinOnly?'':p.a+' – '+p.z)).join('')}
 if(mode==='search'){let places=[...new Set(P.flatMap(p=>p.places))].filter(hits).sort((a,b)=>a.localeCompare(b,'pl'));if(places.length)t+='<h3>Miejscowości</h3>'+places.map(placeButton).join('')}
 if(mode!=='people'){let ev=E.filter(e=>hits(e.title+' '+e.label)||(+q>=e.yr&&+q<=e.end));if(ev.length)t+='<h3>Wydarzenia</h3>'+ev.map(e=>row(e.id,e.title,e.label)).join('')}
 $('hits').innerHTML=t||'<p>Nie znaleziono wpisu w tym fragmencie kroniki.</p>'}
function panel(id){let d=byId[id];mark();dr.hidden=false;
 $('back').hidden=stack.length<2;
 let title={map:'Mapa',mail:'Kontakt',sources:'Dokumenty',events:'Indeks wydarzeń',people:'Indeks osób',help:'Legenda',search:'Szukaj w kronice'}[id]||(d?(d.title?'Wydarzenie':'Wpis rodzinny'):'Miejscowość');
 $('kind').textContent=title;
 let find=['people','events','search'].includes(id);
 document.querySelectorAll("nav button").forEach(b=>b.classList.toggle('chosen',b.dataset.action===(find?id:(id==='sources'?id:'start'))));
 if(find){sheet.innerHTML='<input type="search" id="query" aria-label="Szukaj" placeholder="'+(id==='people'?'Imię lub nazwisko':id==='events'?'Rok lub wydarzenie':'Osoba, miejsce, rok…')+'"><div id="hits"></div>';
 let input=$('query');input.value=query;input.oninput=()=>{query=input.value;search(id)};search(id);if(id==='search')input.focus({preventScroll:true})}
 else {sheet.innerHTML=id==='help'?quick()+tips+contact(''):id==='map'?mapView():id==='mail'?mailbox():id==='sources'?browseSources():d?d.title?entry(d):person(d):village(id.slice(1));$('close').focus({preventScroll:true})}
 if(id==='sources')$('filter').oninput=()=>{$('matches').innerHTML=P.filter(p=>matchTerms([displayName(p),p.alias,p.src,p.sources?.map(t=>t[0]).join(' ')].join(' '),$('filter').value)).sort(byName).map(p=>row(p.id,displayName(p),p.a)).join('')||'<p>Brak dopasowań.</p>'};
 if(d&&d.title&&!historyOn)setHistory(true);sheet.scrollTop=0;
}
function show(id,fresh=false){if(dr.hidden){original=document.activeElement;stack=[]}if(fresh){stack=[];query=''}if(stack.at(-1)!==id)stack.push(id);panel(id)}
function closePanel(){if(!dr.hidden){dr.hidden=true;document.querySelectorAll("nav button").forEach(b=>b.classList.toggle("chosen",b.dataset.action==="start"));stack=[];mark();if(original&&original.isConnected)original.focus({preventScroll:true})}}
function go(id,instant=false){const d=byId[id];closePanel();if(!d)return;if(d.title&&!historyOn)setHistory(true);if(sc<.74)resizeWorld(Math.max(.8,base()));pan(d.x,d.y+30,!instant);let n=$('n'+id);n.classList.add('lit');setTimeout(()=>n.classList.remove('lit'),1750)}
function zoomHere(s,x,y,pt){
 const a=st.getBoundingClientRect();x-=a.left;y-=a.top;
 const [u,v]=pt||[(st.scrollLeft+x-world.offsetLeft)/sc,(st.scrollTop+y)/sc];
 resizeWorld(Math.max(minZoom(),Math.min(maxZoom(),s)));
 st.scrollTo({left:u*sc-x+world.offsetLeft,top:v*sc-y,behavior:'instant'})
}
const fingers=new Map();let drag,skip=false;
function anchor(){
 let [a,b]=[...fingers.values()],r=st.getBoundingClientRect();
 if(!a){drag=null;return}
 let x=b?(a.x+b.x)/2:a.x,y=b?(a.y+b.y)/2:a.y;
 drag={x,y,l:st.scrollLeft,t:st.scrollTop,sc,pt:[(st.scrollLeft+x-r.left-world.offsetLeft)/sc,(st.scrollTop+y-r.top)/sc],dist:b?Math.hypot(a.x-b.x,a.y-b.y)||1:0}
}
st.addEventListener('pointerdown',e=>{if(e.button!==0)return;if(!fingers.size)skip=false;else skip=true;fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});anchor()});
window.addEventListener('pointermove',e=>{
 if(!drag||!fingers.has(e.pointerId))return;
 fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
 let [a,b]=[...fingers.values()];
 if(b){zoomHere(drag.sc*Math.hypot(a.x-b.x,a.y-b.y)/drag.dist,(a.x+b.x)/2,(a.y+b.y)/2,drag.pt);return}
 let x=a.x-drag.x,y=a.y-drag.y;
 if(Math.hypot(x,y)>5){skip=true;st.classList.add('drag')}
 if(skip){st.scrollLeft=drag.l-x;st.scrollTop=drag.t-y}
});
function release(e){fingers.delete(e.pointerId);anchor();if(!drag){st.classList.remove('drag');setTimeout(()=>skip=false,160)}}
window.addEventListener('pointerup',release);window.addEventListener('pointercancel',release);window.addEventListener('blur',()=>{fingers.clear();skip=false;anchor()});
st.addEventListener('wheel',e=>{if(!e.ctrlKey&&!e.metaKey&&!e.shiftKey){e.preventDefault();zoomHere(sc*Math.exp(-Math.max(-200,Math.min(200,e.deltaY))*.00165),e.clientX,e.clientY)}},{passive:false});
document.addEventListener('click',async e=>{
 if(skip&&st.contains(e.target)&&e.detail)return;
 let b=e.target.closest('button');if(!b){if(st.contains(e.target))closePanel();return}
 let {go:id,action:a,year,jump:j,to,copy}=b.dataset;
 if(b.id==='atlas'){
 let r=b.querySelector('svg').getBoundingClientRect(),x=e.detail?(e.clientX-r.left)*W/r.width:origin,y=e.detail?(e.clientY-r.top)*H/r.height:at.wac.y;
 closePanel();if(sc<.58)resizeWorld(.8);pan(x,y);return
 }
 if(b.dataset.mail){try{await navigator.clipboard.writeText('tomasz.grab37@gmail.com');b.textContent='Adres skopiowany'}catch{b.outerHTML='<input readonly aria-label="Adres" value="tomasz.grab37@gmail.com">'}return}
 if(copy){let url=location.href.split('#')[0]+'#osoba-'+copy;try{await navigator.clipboard.writeText(url);b.textContent='Link skopiowany'}catch{b.outerHTML='<input readonly aria-label="Adres profilu" value="'+esc(url)+'">'}return}
 if(to){sheet.scrollTo({top:$(to).getBoundingClientRect().top-sheet.getBoundingClientRect().top+sheet.scrollTop-54,behavior:beh()});return}
 if(id)show(id,!dr.contains(b));else if(j)go(j);
 else if(year!==undefined)go(year);
 else if(a==='in')changeZoom(sc*1.2);else if(a==='out')changeZoom(sc/1.2);else if(a==='fit'){closePanel();if(sc<=minZoom()+.01)start();else {resizeWorld(minZoom());pan(origin,H/2,false)}}
 else if(a==='start')start();
 else if(a==='history'){closePanel();setHistory(!historyOn)}
 else if(a==='close')closePanel();else if(a==='back'&&stack.length>1){stack.pop();panel(stack.at(-1))}else if(a)show(a,true)
});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){closePanel();return}
 if(e.target.tagName==='INPUT'||e.ctrlKey||e.metaKey||e.altKey)return;
 if(e.key==='/'){e.preventDefault();show('search',true)}
 if(e.key==='+'||e.key==='=')changeZoom(sc*1.2);if(e.key==='-')changeZoom(sc/1.2);
 if(e.key==='Home'){e.preventDefault();start()}
});
function fromHash(){let id=location.hash.match(/^#osoba-([a-z0-9]+)$/)?.[1];if(id&&Object.hasOwn(at,id)){go(id,true);show(id,true)}}
start();viewBeforeResize=center();fromHash();window.addEventListener('hashchange',fromHash);

}
fetch('drzewo.json?v=261229t').then(r=>{if(!r.ok)throw Error(r.status);return r.json()}).then(readTree).catch(e=>{console.error(e);document.querySelector('main').innerHTML='<p style="padding:30px">Nie udało się wczytać drzewa. Odśwież stronę, by ponowić próbę.</p>'});