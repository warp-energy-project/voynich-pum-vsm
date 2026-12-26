import os,tempfile,sys,time,threading,base64
temp=tempfile.TemporaryDirectory()
os.environ['KRONIKA_DATA']=temp.name
os.environ['KRONIKA_ORIGIN']='http://127.0.0.1:18727'
import server,uvicorn
from playwright.sync_api import sync_playwright
people={}
for k,n,b,d,r,m in [
('a','Aleksander Testowy','11.02.1852','ok. 1910','Krakow',''),
('b','Aleksandra Testowa','ok. 1850–1851','','Kraków','Fikcyjna'),
('x','Anna Testowa','','05.07.1922 (?)','','Przykładowa'),
('wac','Karol Testowy','07.02.1880','25.08.1942','Warszawa',''),
('y','Katarzyna Testowa','1881','07.12.1945','Warszawa','Wzorcowa'),
('p','Test A','1918','','',''),('r','Test B','1920','','','')]:
 people[k]=dict(name=n,b=b,d=d,r=r,maiden=m,bp='Kraków' if k in ('a','b','wac') else '',public=True)
families={'f':dict(parents=['a','b'],kids=['wac']),'f2':dict(parents=['x','wac'],kids=['p']),'f3':dict(parents=['wac','y'],kids=['r'])}
server.setup(dict(people=people,families=families))
cfg=uvicorn.Config(server.app,host='127.0.0.1',port=18727,log_level='warning')
srv=uvicorn.Server(cfg)
threading.Thread(target=srv.run,daemon=True).start()
time.sleep(.25)
assert srv.started and server.DB.parent==server.Path(temp.name)
with sync_playwright() as a:
 br=a.chromium.launch(channel='chrome',headless=True)
 for w,h in [(1366,830),(390,844)]:
  page=br.new_page(viewport={'width':w,'height':h},has_touch=True)
  page.set_default_timeout(3500)
  page.on('pageerror',lambda exc:print('PAGE ERR',exc))
  page.goto(server.ORIGIN+'/',wait_until='networkidle')
  assert page.locator('.person').count()==7 and page.locator('.treebtn').count()==0
  print(w,'bounds',page.locator('.person').evaluate_all('(els)=>els.slice(0,5).map(e=>{let r=e.getBoundingClientRect();return [Math.round(r.x), Math.round(r.right),Math.round(r.bottom)]})'))
  page.locator('#p-wac').tap()
  assert page.locator('#panel h1').inner_text()=='Karol Testowy'
  page.locator('summary').last.click()
  page.locator('#submitPost textarea').fill('Przykladowa wiadomosc nr '+str(w))
  page.locator('#submitPost button').last.click()
  page.wait_for_selector('#submitPost p:only-child')
  page.keyboard.press('Escape')
  assert not page.locator('.badge').count()
  before=page.locator('#zoom').inner_text()
  page.locator('#plus').click()
  assert page.locator('#zoom').inner_text()!=before
  page.locator('#target').click()
  if w<700:page.locator('#openSearch').click()
  page.locator('#query').fill('karol')
  page.locator('#results button').first.click()
  assert page.locator('#p-wac').count()==1 and page.locator('.person').count()==7
  t=page.locator('#world').get_attribute('style')
  page.mouse.move(260,350);page.mouse.down();page.mouse.move(180,300,steps=5);page.mouse.up()
  assert page.locator('#world').get_attribute('style')!=t
  page.close()
 p=br.new_page(viewport=dict(width=1440,height=910))
 p.set_default_timeout(4500)
 p.on('pageerror',lambda exc:print('PAGE ERR',exc))
 p.goto(server.ORIGIN+'/#start='+server.code(),wait_until='networkidle')
 assert p.locator('#account.active').count()==1
 p.locator('#account').click()
 p.locator('[data-do="ok"]').first.click()
 p.locator("article:has-text('Opublikowano')").first.wait_for()
 p.keyboard.press('Escape')
 assert p.locator('#p-wac .badge').count()==1
 for person,rel,name in [('a','father','Ancestor'),('p','childM','Descendant'),('wac','sibF','Sibling'),('wac','partner','Third'),('wac','childF','Another')]:
  p.evaluate('k=>line(k)',person)
  p.locator('#p-'+person).click()
  p.locator('[data-do=add]').click()
  p.locator('[name=relation]').select_option(rel)
  if name=='Another':p.locator('[name=pair]').select_option('f2')
  p.locator('[name=name]').fill(name)
  p.locator('#editor button[type=submit]').click()
  p.locator("#modal").wait_for(state="hidden")
 p.reload(wait_until='networkidle')
 assert p.evaluate("P[F.f2.kids[1]].name==='Another' && F.f3.kids.length===1 && partners('wac').length===3")
 p.locator('#scope').click()
 p.locator('[data-do="all"]').click()
 assert p.locator('.person').count()==12
 assert p.evaluate("""()=>{let a=[...document.querySelectorAll('.person')].map(e=>e.getBoundingClientRect());return a.every((r,i)=>a.every((s,j)=>i===j||s.right<=r.left||s.left>=r.right||s.bottom<=r.top||s.top>=r.bottom))}""")
 print('OK: two viewports, profile, queue, publication, zoom, movement, search, ancestor, descendant, sibling, partner, second family, save, layout')
 br.close()
srv.should_exit=True
time.sleep(.45)
