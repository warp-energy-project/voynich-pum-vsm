"""Izolowane testy na danych syntetycznych. Uruchom przez python test_app.py."""
from tempfile import TemporaryDirectory
from pathlib import Path
import os,copy,sqlite3,io
sandbox=TemporaryDirectory()
os.environ['KRONIKA_DATA']=sandbox.name
os.environ['KRONIKA_ORIGIN']='http://127.0.0.1:18736'
import server
from fastapi.testclient import TestClient
from PIL import Image
p={k:dict(name='Test '+k,public=k!='secret',note='internal',sex='F' if k in ('b','c') else 'M') for k in ['a','b','c','d','secret']}
g=dict(people=p,families={'u1':dict(parents=['a','b'],kids=['d']),'u2':dict(parents=['a','c'],kids=['secret'])})
server.setup(g)
def browser():return TestClient(server.app,base_url=server.ORIGIN,headers={'x-kronika':'1'})
guest=browser(); owner=browser()
def post(path,payload,status=200,user=owner):
    r=user.post('/api/'+path,json=payload)
    assert r.status_code==status,(path,r.status_code,r.text)
    return r.json()
def tree(user=guest):return user.get('/api/tree').json()
def check(secret):
    assert not any(secret in guest.get('/api/tree').text for ignored in [1])
check('secret');check('internal')
post('change',{},403,guest)
assert guest.get('/api/export/db').status_code==403
assert guest.post('/api/login',headers={'origin':'https://example.invalid'},json={}).status_code==403
token=server.code()
post('login',{'code':token})
post('login',{'code':token},403,guest)
assert tree(owner)['admin']
assert len(tree(owner)['families'])==2 and tree(owner)['families']['u2']['kids']==['secret']
bad=copy.deepcopy(g);bad['families']['u3']=dict(parents=['secret'],kids=['a'])
post('change',dict(rev=1,graph=bad),400)
new=copy.deepcopy(g);new['people']['a']['r']='Nowy adres'
post('change',dict(rev=1,graph=new))
post('change',dict(rev=1,graph=g),409)
assert tree()['people']['a']['r']=='Nowy adres'
post('change',dict(rev=2,restore=1))
assert 'r' not in tree()['people']['a']
photo=io.BytesIO();Image.new('RGB',(18,30)).save(photo,'PNG')
mid=owner.post('/api/upload',files={'file':('test.png',photo.getvalue())}).json()['id']
assert guest.get('/api/file/'+mid).status_code==403
assert owner.get('/api/file/'+mid).headers['content-type']=='image/jpeg'
assert owner.post('/api/upload',files={'file':('test.jpg',b'<script/>')}).status_code==400
assert owner.post('/api/upload',files={'file':('test.pdf',b'%PDF-1.2 /JavaScript %%EOF')}).status_code==400
doc=owner.post('/api/upload',files={'file':('test.pdf',b'%PDF-1.7\n%%EOF')}).json()['id']
assert owner.get('/api/file/'+doc).headers['content-disposition'].startswith('attachment')
for kind in ['comment','contact','fix']:
    assert guest.post('/api/submit',data=dict(kind=kind,pid='a',message='sample',contact='private')).status_code==200
assert guest.post('/api/submit',data=dict(kind='comment',pid='secret',message='sample')).status_code==400
check('sample')
post('mod',dict(id=2,state='ok'),400)
post('mod',dict(id=1,state='ok'))
assert tree()['posts'][0]['message']=='sample'
check('private')
post('mod',dict(id=1,state='hide'))
check('sample')
assert owner.get('/api/export/json').json()['families']==g['families']
assert '1 CHIL @Isecret@' in owner.get('/api/export/ged').text
backup=owner.get('/api/export/db').content
copy_db=Path(sandbox.name)/'restored.db'
copy_db.write_bytes(backup)
c=sqlite3.connect(copy_db)
assert c.execute('pragma integrity_check').fetchone()[0]=='ok'
assert server.graph(c)[1]==g and len(server.posts(c))==3
assert c.execute('select count(*) from files').fetchone()[0]==2
c.close()
post('password',dict(password='test-123456789'))
post('logout',{})
assert not tree(owner)['admin']
post('login',dict(password='test-123456789'))
assert tree(owner)['admin']
print('OK · ACL, prywatność, sesje, dwie rodziny, cykl, konflikt zmian, cofnięcie, pliki, moderacja, eksport i odtworzenie bazy')
