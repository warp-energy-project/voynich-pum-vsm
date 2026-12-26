"""Budowa publicznej strony gościa z gotowej, sprawdzonej listy profili."""
from pathlib import Path
import shutil,hashlib,json
home=Path(__file__).resolve().parent
src=home/'web'
site=home/'site'
site.mkdir(exist_ok=True)
for name in ['CNAME','deby.webp','smok.webp','layout.js','styl.css']:
    shutil.copyfile(src/name,site/name)
(site/'.nojekyll').write_text('')
html=(src/'index.html').read_text('utf8').replace('<html lang="pl">','<html lang="pl" data-site="pages">')
html=html.replace('<meta name="theme-color"','''<meta name="description" content="Historia Gierachów i rodzin spokrewnionych. Poznaj kolejne pokolenia i źródła rodzinnej kroniki.">
<meta name="robots" content="noindex, noarchive">
<meta name="referrer" content="no-referrer">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'">
<meta name="theme-color"''')
html=html.replace('<button id="account" title="Moderator" aria-label="Moderator"></button>','')

html=html.replace('app.js','kronika.js?v=2').replace('styl.css','styl.css?v=2')
(site/'index.html').write_text(html,'utf8')
s=(src/'app.js').read_text('utf8')
def replacepart(a,b,value):
    global s
    i=s.index(a);j=s.index(b,i)
    s=s[:i]+value+s[j:]
replacepart('async function api(', 'const parentFamily=',"""async function load(){
  const response=await fetch('./drzewo.json',{cache:'no-cache'})
  if(!response.ok)throw Error('Nie udało się otworzyć kroniki. Odśwież stronę.')
  D=await response.json()
  P=D.people;F=D.families;main=P.wac?'wac':keys(P)[0]
}
""")
replacepart('const fileurl=', 'let D,P,F,',"""const date=t=>new Date(t*1000).toLocaleString('pl-PL')
""")
s=s.replace("let h=p.portrait?","let h=false?")
replacepart("let h=false?","p.b||p.d?",'let h=')
s=s.replace("['contact','Napisz do moderatora','Przekaż rodzinną wiadomość lub skan.']","['contact','Napisz do mnie','Wyślij wiadomość do moderatora kroniki.']")
s=s.replace("btn('Kontakt z moderatorem','contact','','primary','mail')","btn('Napisz do mnie','contact','','primary','mail')")
replacepart('function field(', 'function profile(','''function contact(){
  openPanel('Napisz do mnie',mailBox()+'<h2>O kronice</h2><p>W tej kronice zbieramy dzieje Gierachów i spokrewnionych rodzin. Ślady kolejnych pokoleń prowadzą przez Czerwonkę, Zielone, Radwankę i Wincencin.</p><p>W każdym profilu możesz sprawdzić, skąd pochodzą informacje. Oznaczenie „W trakcie badań” wskazuje ustalenia, które wymagają uzupełnienia.</p><p>Drzewo zawiera wybrane wpisy historyczne. Prywatne materiały pozostają w rodzinnym archiwum. Wspomnienia i poprawki przyjmuję teraz e-mailem.</p>'+row(btn('Zobacz źródła','archive','','primary','book'),btn('Znajdź osobę','people','','secondary','users')))
}
$('contact').onclick=contact
''')
replacepart("  const docs=(p.files", "  const post=comments(k)", "")
replacepart("label(p)+row(btn('Pokaż w drzewie'", "    '<dl>'+fact", """label(p)+row(btn('Pokaż w drzewie','locate',k,'secondary','target'),btn('Kopiuj link','copy',k))+'</div>'+
""")
replacepart(' +docs+','    \'<h2>Wspomnienia', '') if ' +docs+' in s else None
replacepart(":'')+docs+", "function busy(el,fn)", """ :'')+'</details>'+mailBox(k),back)
  panel.dataset.person=k;if(source)$('sources').scrollIntoView()
}
async """)
replacepart('async function busy(', 'async function run(', '')
replacepart("  if(['add','edit','act']", "document.addEventListener('click'", """  if(act==='copy'){
    await navigator.clipboard.writeText(location.origin+location.pathname+'#osoba-'+k)
    panel.querySelector('[data-do=copy]').textContent='Skopiowano'
  }
}
""")
replacepart("  if(!published&&location.hash", "  await load();line()", "")
s=s.replace("D.admin?'Otwórz panel moderatora, aby dodać osobę.':","")
s=s.replace(",...(P[i].files||[]).map(m=>D.docs[m])","")
s=s.replace('const published=document.documentElement.dataset.site===\'pages\'','')
s=s.replace("const id=()=>crypto.randomUUID()","")
assert all(v not in s for v in ('/api/', 'password','upload','D.admin','portrait','p.note','D.docs','submitPost','localhost','127.0.0.1'))
(site/'kronika.js').write_text(s,'utf8')
assert (site/'CNAME').read_text('utf8').strip()=='navisearchai.com'
assert set(k.name for k in site.iterdir())==set('CNAME deby.webp smok.webp layout.js styl.css index.html kronika.js drzewo.json .nojekyll'.split())
print('Pliki publiczne',len(list(site.iterdir())))
