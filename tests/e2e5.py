"""Rodada 6: P1 (CACHE v6), P2 (renomear vale no histórico), defaults da atividade, a11y, 320px. Porta 8128."""
import os, tempfile
CHROME = os.environ.get('FORJA_CHROME', '/usr/bin/google-chrome')
import os, re, sys
from playwright.sync_api import sync_playwright
URL='http://127.0.0.1:8128/'; HERE=os.path.dirname(os.path.abspath(__file__)); F=[]
def chk(c,m):
    print('OK  ' if c else 'FAIL',m); 
    if not c: F.append(m)
chk(int(re.search(r"CACHE = 'forja-v(\d+)'", open(os.path.join(HERE,'..','app','sw.js')).read()).group(1)) >= 6, 'P1 sw.js CACHE >= forja-v6')
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME,args=['--no-sandbox'])
    def mk(vp=(390,844)):
        ctx=b.new_context(viewport={'width':vp[0],'height':vp[1]},locale='pt-BR',timezone_id='America/Sao_Paulo'); pg=ctx.new_page(); errs=[]
        pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
        pg.clock.install(time='2027-01-05T10:00:00-03:00'); pg.goto(URL); pg.wait_for_selector('.screen'); pg.wait_for_timeout(300); return ctx,pg,errs
    tab=lambda pg,i:(pg.click('.tabbar button >> nth=%d'%i),pg.wait_for_timeout(250))
    # P2
    ctx,pg,errs=mk()
    pg.click('[data-a=day][data-d="-1"]'); pg.click('[data-a=day][data-d="-1"]'); pg.click('.hdone[data-k=fight]') if pg.locator('.hdone[data-k=fight]').count() else None
    pg.click('[data-a=goToday]'); pg.click('.hdone[data-k=fight]'); pg.wait_for_timeout(300)
    tab(pg,3); pg.click('[data-a=sheet][data-t=act][data-id=fight]'); pg.fill('#an','Jiu-jitsu'); pg.click('[data-a=actSave]'); pg.wait_for_timeout(300)
    tab(pg,0); chk('JIU-JITSU' in pg.inner_text('.hrow[data-k=fight]').upper(),'P2 Hoje usa nome atual')
    tab(pg,1); pg.click('[data-a=ptab2][data-k=rotina]'); pg.click('[data-a=sheet][data-t=hist]'); pg.wait_for_selector('.sheet'); t=pg.inner_text('.sheet').upper()
    chk('JIU-JITSU' in t and 'LUTA' not in t,'P2 Histórico usa nome atual'); pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
    chk('LUTA' not in pg.inner_text('#app').upper(),'P2 Progresso sem nome antigo')
    tab(pg,3); pg.click('[data-a=sheet][data-t=act][data-id=fight]'); pg.click('[data-a=sheet][data-t=actdel]'); pg.click('[data-a=actDelGo]'); pg.wait_for_timeout(300)
    tab(pg,1); pg.click('[data-a=ptab2][data-k=rotina]'); pg.click('[data-a=sheet][data-t=hist]'); pg.wait_for_selector('.sheet')
    chk('LUTA' in pg.inner_text('.sheet').upper(),'P2 removida: mantém nome congelado (da época)'); pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
    # M: default sem horário
    tab(pg,3); pg.click('[data-a=actNew]'); pg.wait_for_selector('#an')
    chk(pg.get_attribute('[data-f=remind]','aria-checked')=='false','M aviso nasce desligado')
    chk(pg.get_attribute('.sheet','aria-labelledby')=='sheet-title' and pg.locator('#sheet-title').count()==1,'M dialog com aria-labelledby')
    chk(all(pg.evaluate("(function(){var e=document.querySelector('[data-f=%s]');return !!(e.getAttribute('aria-label')||document.getElementById(e.getAttribute('aria-labelledby')))})()"%f) for f in ('remind','streak')),'M interruptores com nome acessível')
    pg.fill('#at','08:00'); pg.dispatch_event('#at','change'); chk(pg.get_attribute('[data-f=remind]','aria-checked')=='true','M aviso liga ao preencher horário')
    pg.fill('#at',''); pg.fill('#an','Só nome'); pg.click('[data-a=actSave]'); pg.wait_for_timeout(200)
    chk('horário' in pg.inner_text('#acterr'),'M erro claro no campo: '+pg.inner_text('#acterr'))
    pg.click('[data-f=remind]'); pg.click('[data-a=actSave]'); pg.wait_for_timeout(300)
    chk(pg.evaluate("__forja.state.settings.activities.some(a=>a.name==='Só nome')"),'M só nome salva com aviso desligado'); ctx.close()
    # M: 320px
    ctx,pg,errs=mk((320,568))
    tab(pg,3); pg.click('[data-a=actNew]'); pg.wait_for_selector('#an'); pg.fill('#an','W'*24); pg.click('[data-a=actDay][data-d="2"]'); pg.fill('#at','09:00'); pg.click('[data-a=actSave]'); pg.wait_for_timeout(300)
    ok=True
    for i in (3,0,1,2):
        tab(pg,i); w=pg.evaluate('document.documentElement.scrollWidth')
        if w>320: ok=False; print('  scrollWidth',i,w)
    chk(ok,'M nome de 24 letras sem espaço: sem rolagem horizontal a 320px'); chk(not errs,'sem erros '+str(errs)); ctx.close(); b.close()
print('FALHAS:',F); sys.exit(1 if F else 0)
