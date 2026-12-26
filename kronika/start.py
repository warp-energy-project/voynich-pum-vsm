"""Uruchomienie tylko na komputerze właściciela."""
import os, sys, webbrowser, subprocess, time, urllib.request, json
from pathlib import Path
import server
def ready():
    try:
        with urllib.request.urlopen(server.ORIGIN+'/api/state',timeout=1) as r:return r.read()==b'{"app":"kronika"}'
    except OSError:return False

def launch():
    if not ready():
        with (server.HOME/'serwer.log').open('ab') as log:
            subprocess.Popen([sys.executable,str(server.ROOT/'server.py')],stdout=log,stderr=log,stdin=subprocess.DEVNULL,cwd=server.ROOT,creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0))
        for _ in range(40):
            if ready():break
            time.sleep(.25)
        else:raise SystemExit('Nie udało się uruchomić lokalnej strony. Sprawdź dziennik serwera.')
    if 'serve' in sys.argv:return
    link=server.ORIGIN+'/'
    if 'moderator' in sys.argv:link+='#start='+server.code()
    chrome=Path(os.getenv('ProgramFiles','C:/Program Files'))/'Google/Chrome/Application/chrome.exe'
    if chrome.exists():subprocess.Popen([str(chrome),link])
    else:webbrowser.open(link)
if __name__=='__main__':launch()
