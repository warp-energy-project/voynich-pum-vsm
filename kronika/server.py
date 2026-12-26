"""Lokalna Kronika. Jedna aplikacja, jedna baza poza katalogiem publicznym."""
import base64, hashlib, io, json, os, re, secrets, sqlite3, time, sys, webbrowser
from collections import defaultdict, deque
from contextlib import contextmanager
from pathlib import Path
from urllib.parse import quote
from fastapi import FastAPI, Request, HTTPException, UploadFile, File, Form
from fastapi.responses import JSONResponse, Response
from fastapi.staticfiles import StaticFiles
from PIL import Image, ImageOps
from starlette.middleware.trustedhost import TrustedHostMiddleware

ROOT=Path(__file__).resolve().parent
HOME=Path(os.getenv("KRONIKA_DATA",ROOT.parent/"prywatne")).resolve()
HOME.mkdir(exist_ok=True,parents=True)
DB=HOME/"kronika.db"
ORIGIN=os.getenv("KRONIKA_ORIGIN","http://127.0.0.1:8726")
app=FastAPI(docs_url=None,redoc_url=None,openapi_url=None)
app.add_middleware(TrustedHostMiddleware,allowed_hosts=[ORIGIN.split('/')[2].split(':')[0],"localhost","127.0.0.1"])
LIMIT=12*1024*1024
def check(ok,msg="Nieprawidłowe dane.",code=400):
    if not ok: raise HTTPException(code,msg)
def pack(data):return json.dumps(data,ensure_ascii=False,separators=(',',':'))
def now():return int(time.time())
def sha(data):return hashlib.sha256(data).hexdigest()
@contextmanager
def db(write=False):
    c=sqlite3.connect(DB,timeout=15)
    try:
        c.execute("BEGIN IMMEDIATE" if write else "BEGIN")
        yield c
        c.commit()
    finally:c.close()
def setup(data=None,assets=None):
    with db(True) as c:
        c.executescript("""
        CREATE TABLE IF NOT EXISTS rev(id INTEGER PRIMARY KEY, t INTEGER, label TEXT, data TEXT);
        CREATE TABLE IF NOT EXISTS files(id TEXT PRIMARY KEY, name TEXT, data BLOB);
        CREATE TABLE IF NOT EXISTS posts(id INTEGER PRIMARY KEY, pid TEXT, kind TEXT, author TEXT, message TEXT, contact TEXT, file TEXT, state TEXT, t INTEGER);
        CREATE TABLE IF NOT EXISTS auth(id TEXT PRIMARY KEY, kind TEXT, exp INTEGER);
        CREATE TABLE IF NOT EXISTS config(key TEXT PRIMARY KEY, val TEXT);""")
        if not c.execute("select 1 from rev").fetchone():
            data=data or dict(people={},families={})
            validate(data)
            c.execute("insert into rev values(1,?,?,?)",(now(),'Założenie kroniki',pack(data)))
            c.executemany("insert into files values(?,?,?)",[(k,*v) for k,v in (assets or {}).items()])
def validate(g):
    p,f=g['people'],g['families']
    key=lambda k:isinstance(k,str) and re.fullmatch('[a-zA-Z0-9_-]{1,64}',k) and k not in ('constructor','prototype','__proto__')
    edges=defaultdict(set);degree=dict.fromkeys(p,0)
    for k,v in p.items():
        check(key(k) and 0<len(v['name'].strip())<=120)
        check(all(type(x) in (str,bool) or field=='files' and isinstance(x,list) and all(isinstance(m,str) for m in x) for field,x in v.items()))
        check(not v.get('portrait') or v['portrait'] in v.get('files',[]))
    pairs=set();seen=set()
    for k,v in f.items():
        a,b=v['parents'],v['kids']
        check(key(k) and len(a)<=2 and (a or b) and len(set(a+b))==len(a+b) and set(a+b)<=set(p),'Sprawdź powtarzające się osoby i powiązania.')
        check(not seen.intersection(b),'Dziecko już ma przypisaną rodzinę. Najpierw popraw jej skład.')
        seen.update(b)
        if len(a)==2:
            check(tuple(sorted(a)) not in pairs,'Ta para jest już w drzewie.')
            pairs.add(tuple(sorted(a)))
        for parent in a:
            edges[parent].update(b)
            for child in b:degree[child]+=1
    queue=deque(k for k in p if not degree[k]);visited=0
    while queue:
        k=queue.popleft();visited+=1
        for kid in edges[k]:
            degree[kid]-=1
            if not degree[kid]:queue.append(kid)
    check(visited==len(p),'Nie można uczynić osoby własnym przodkiem.')
def graph(c,rev=None):
    row=c.execute('select id,data from rev '+('where id=?' if rev else 'order by id desc limit 1'),(rev,) if rev else ()).fetchone()
    check(row,'Nie ma takiej wersji.')
    return row[0],json.loads(row[1])
def view(g):
    p={k:{field:x for field,x in v.items() if field in 'name b d r bp dp maiden alias christ job bio mil src grave link status'.split()} for k,v in g['people'].items() if v.get('public') is True}
    f={}
    for k,v in g['families'].items():
        a=[i for i in v['parents'] if i in p];b=[i for i in v['kids'] if i in p]
        if a and len(a+b)>1:
            f[k]=dict(parents=a,kids=b,event=v.get('event','') if len(a)==2 else '',uncertain=[i for i in v.get('uncertain',[]) if i in p],quality=v.get('quality','') if len(a)==2 else '')
    return dict(people=p,families=f)
def admin(req,c):
    token=sha(req.cookies.get('ses','').encode())
    return bool(c.execute("select 1 from auth where id=? and kind='ses' and exp>?",(token,now())).fetchone())
def require(req,c):check(admin(req,c),'Zaloguj się jako moderator.',403)
def code():
    token=secrets.token_urlsafe(32)
    with db(True) as c:
        c.execute("delete from auth where exp<? or kind='code'",(now(),))
        c.execute("insert into auth values(?,'code',?)",(sha(token.encode()),now()+120))
    return token
rates=defaultdict(deque)
def rate(req,key,n):
    q=rates[(req.client.host,key)]
    while q and q[0]<now()-300:q.popleft()
    check(len(q)<n,'Zbyt wiele prób. Odczekaj pięć minut.',429);q.append(now())
@app.middleware("http")
async def guard(req,call_next):
    if req.method not in ('HEAD','GET'):
        if req.headers.get('origin',ORIGIN)!=ORIGIN or req.headers.get('x-kronika')!='1':
            return JSONResponse({'detail':'Nieznane źródło żądania.'},403)
        size=req.headers.get('content-length','')
        if not size.isdigit() or int(size)>LIMIT+256000:
            return JSONResponse({'detail':'Za duży plik lub formularz.'},413)
    res=await call_next(req)
    res.headers.update({'Cache-Control':'no-store' if req.url.path.startswith('/api') else 'no-cache','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'"})
    return res
def password(pw,salt):return hashlib.scrypt(pw.encode(),salt=bytes.fromhex(salt),n=2**15,r=8,p=1,maxmem=96*1024*1024).hex()
@app.post('/api/login')
def login(req:Request,data:dict):
    rate(req,'login',12)
    with db(True) as c:
        t=sha(str(data.get('code','')).encode())
        ok=c.execute("delete from auth where kind='code' and exp>? and id=?",(now(),t)).rowcount
        if not ok:
            a=c.execute("select val from config where key='pwd'").fetchone()
            check(a,'Pierwsze wejście otwórz skrótem Moderator na komputerze właściciela.',403)
            salt,key=a[0].split('.')
            check(secrets.compare_digest(password(str(data.get('password','')),salt),key),'Nieprawidłowe hasło lub wygasły link.',403)
        tok=secrets.token_urlsafe(32)
        c.execute("insert into auth values(?,'ses',?)",(sha(tok.encode()),now()+8*3600))
    res=JSONResponse({'ok':True});res.set_cookie('ses',tok,httponly=True,samesite='strict',secure=ORIGIN.startswith('https:'),max_age=28800)
    return res
@app.post('/api/logout')
def logout(req:Request):
    with db(True) as c:c.execute('delete from auth where id=?',(sha(req.cookies.get('ses','').encode()),))
    res=JSONResponse({'ok':True});res.delete_cookie('ses');return res
@app.post('/api/password')
def change_password(req:Request,data:dict):
    with db(True) as c:
        require(req,c);pw=data.get('password','')
        check(12<=len(pw)<=256,'Hasło musi mieć od 12 do 256 znaków.')
        salt=secrets.token_hex(16)
        c.execute("insert or replace into config values('pwd',?)",(salt+'.'+password(pw,salt),))
        c.execute("delete from auth where id!=?",(sha(req.cookies['ses'].encode()),))
    return {'ok':True}
def posts(c):
    cols='id pid kind author message contact file state t'.split()
    return [dict(zip(cols,r)) for r in c.execute('select * from posts order by id desc')]
@app.get('/api/tree')
def tree(req:Request):
    with db() as c:
        i,g=graph(c)
        if admin(req,c):
            return dict(**g,admin=True,rev=i,posts=posts(c),docs=dict(c.execute('select id,name from files')),history=list(c.execute("select id,t,label from rev order by id desc limit 200")))
        data=view(g)
        return dict(**data,admin=False,posts=[{k:r[k] for k in ('id','pid','author','message','t','state')} for r in posts(c) if r['kind']=='comment' and r['pid'] in data['people'] and r['state']=='ok'])
@app.post('/api/change')
def change(req:Request,d:dict):
    with db(True) as c:
        require(req,c);i,old=graph(c)
        check(i==d.get('rev'),'Drzewo zmieniono w innym oknie. Odśwież stronę.',409)
        g=graph(c,int(d['restore']))[1] if 'restore' in d else d['graph']
        try:validate(g)
        except (TypeError,KeyError,ValueError,AttributeError): raise HTTPException(400,'Nieprawidłowy format drzewa.')
        check(all(m in dictfiles for dictfiles in [set(r[0] for r in c.execute('select id from files'))] for p in g['people'].values() for m in p.get('files',[])),'Brakuje załącznika.')
        if d.get("merge"):
            a,b=d["merge"]
            check(a in old['people'] and a not in g['people'] and b in g['people'])
            c.execute("update posts set pid=?,state='wait' where pid=?",(b,a))
        label=str(d.get('label','Aktualizacja'))[:180]
        c.execute("insert into rev(t,label,data) values(?,?,?)",(now(),label,pack(g)))
    return {'ok':True}
def clean(data,filename):
    check(0<len(data)<=LIMIT,'Maksymalnie 12 MB.')
    label=Path(filename or 'plik').stem[:90]
    if data.startswith(b'%PDF-'):
        check(b'%%EOF' in data[-2048:] and not re.search(rb'/(?:JS|JavaScript|OpenAction|AA|EmbeddedFile|Launch|RichMedia|Encrypt|XFA)\b',data,re.I),'Prześlij zwykły skan PDF bez aktywnych elementów.')
        return label+'.pdf',data
    try:
        with Image.open(io.BytesIO(data),formats=['PNG','JPEG','WEBP']) as im:
            if im.width*im.height>24000000:raise ValueError()
            img=ImageOps.exif_transpose(im).convert('RGB')
            out=io.BytesIO();img.save(out,format='JPEG',quality=94)
            return label+'.jpg',out.getvalue()
    except Exception:raise HTTPException(400,'Dozwolone są zdjęcia JPG, PNG, WebP do 24 MP i pliki PDF.')
def attach(c,file):
    name,data=clean(file.file.read(LIMIT+1),file.filename)
    mid=sha(data);c.execute('insert or ignore into files values(?,?,?)',(mid,name,data))
    return mid
@app.post('/api/upload')
def upload(req:Request,file:UploadFile=File(...)):
    with db(True) as c:
        require(req,c);return {'id':attach(c,file)}
@app.get('/api/file/{mid}')
def file(req:Request,mid:str):
    with db() as c:
        require(req,c);row=c.execute('select name,data from files where id=?',(mid,)).fetchone()
        check(row,'Brak pliku.',404)
        name,data=row
    mime={'.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.png':'image/png','.txt':'text/plain; charset=utf-8'}.get(Path(name).suffix.lower())
    mode='inline' if mime else 'attachment'
    return Response(data,media_type=mime or 'application/octet-stream',headers={'Content-Disposition':mode+"; filename*=UTF-8''"+quote(name,safe='')})
@app.post('/api/submit')
def submit(req:Request,kind:str=Form(),message:str=Form(),author:str=Form(''),contact:str=Form(''),pid:str=Form(''),website:str=Form(''),file:UploadFile|None=File(None)):
    rate(req,'post',8)
    check(not website and kind in ('comment','contact','fix') and 2<=len(message.strip())<=4000 and len(contact)<=200 and len(author)<=80)
    with db(True) as c:
        g=graph(c)[1];g=g if admin(req,c) else view(g)
        check(pid in g['people'] or not pid and kind=='contact','Brak dostępnego profilu.')
        mid=attach(c,file) if file and file.filename else ''
        c.execute("insert into posts values(null,?,?,?,?,?,?,'wait',?)",(pid,kind,author.strip() or 'Gość',message.strip(),contact,mid,now()))
    return {'ok':True}
@app.post('/api/mod')
def moderate(req:Request,d:dict):
    with db(True) as c:
        require(req,c);s=d.get('state');check(s in ('ok','no','hide','wait'))
        check(c.execute("update posts set state=? where id=? and (kind='comment' or ?!='ok')",(s,d.get('id'),s)).rowcount,'Prywatna wiadomość nie może być opublikowana.')
    return {'ok':True}
@app.post('/api/ocr')
def ocr(req:Request,file:UploadFile=File(...)):
    with db() as c:require(req,c)
    name,data=clean(file.file.read(LIMIT+1),file.filename)
    check(name.endswith('.jpg'),'Do odczytu użyj zdjęcia strony.')
    try:
        import tesserocr
        return {'text':tesserocr.image_to_text(Image.open(io.BytesIO(data)),lang='pol+rus',path=str(HOME.parent/'tessdata'))}
    except Exception: raise HTTPException(503,'Brak lokalnego OCR. Wpisz transkrypcję ręcznie.')
@app.get('/api/export/{fmt}')
def export(req:Request,fmt:str):
    with db() as c:
        require(req,c);g=graph(c)[1];check(fmt in ('json','ged','db'))
        if fmt=='db':data=c.serialize()
        elif fmt=='json':data=pack(dict(**g,posts=posts(c),files=dict(c.execute('select id,name from files')))).encode()
        else:
            def one(v):return ' '.join(v.splitlines())
            lines=['0 HEAD','1 SOUR Kronika','1 GEDC','2 VERS 5.5.1','2 FORM LINEAGE-LINKED','1 CHAR UTF-8']
            for k,p in g['people'].items():
                lines+=['0 @I'+k+'@ INDI','1 NAME '+one(p['name'])]
                for field,title in [('b','BIRT'),('d','DEAT')]:
                    if p.get(field) or p.get(field+'p'):
                        lines+=['1 '+title]
                        if p.get(field):lines+=['2 DATE ('+one(p[field])+')']
                        if p.get(field+'p'):lines+=['2 PLAC '+one(p[field+'p'])]
                for field in ('maiden','alias','christ','r','grave','src','link','bio','mil','note'):
                    if p.get(field):lines+=['1 NOTE '+field+' '+one(p[field])]
                for fid,v in g['families'].items():
                    if k in v['parents']:lines+=['1 FAMS @F'+fid+'@']
                    if k in v['kids']:lines+=['1 FAMC @F'+fid+'@']
            for k,f in g['families'].items():
                lines+=['0 @F'+k+'@ FAM']
                for a in f['parents']:
                    tag='WIFE' if g['people'][a].get('sex')=='F' else 'HUSB'
                    lines+=['1 '+tag+' @I'+a+'@']
                for a in f['kids']:lines+=['1 CHIL @I'+a+'@']
                if f.get('event'):lines+=['1 NOTE '+one(f['event'])]
            data=('\r\n'.join(lines+['0 TRLR',''])).encode()
    return Response(data,media_type='application/octet-stream',headers={'Content-Disposition':'attachment; filename=kronika.'+fmt})
@app.get('/api/state')
def state():return {'app':'kronika'}
app.mount('/',StaticFiles(directory=ROOT/'web',html=True),name='www')
if __name__=='__main__':
    setup()
    if 'moderator' in sys.argv:
        webbrowser.open(ORIGIN+'/#start='+code())
    else:
        import uvicorn
        uvicorn.run(app,host='127.0.0.1',port=8726,proxy_headers=False,access_log=False)
