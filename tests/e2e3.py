import os, tempfile
CHROME = os.environ.get('FORJA_CHROME', '/usr/bin/google-chrome')
TMP = tempfile.gettempdir()
import json
from playwright.sync_api import sync_playwright
from seed import skip_onboarding, open_settings_cards, show_section, HABITS_SECTION, WORKOUT_SECTION
URL='http://127.0.0.1:8126/'
ok=lambda c,m: print(('OK  ' if c else 'FAIL'),m)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME,args=['--no-sandbox'])
    def newpage(init=None, clock=None):
        ctx=b.new_context(viewport={'width':390,'height':844},locale='pt-BR',timezone_id='America/Sao_Paulo',accept_downloads=True)
        pg=ctx.new_page(); errs=[]
        pg.on('pageerror',lambda e: errs.append(str(e)))
        pg.on('console',lambda m: errs.append(m.text) if m.type=='error' and 'ERR_' not in m.text and 'fonts.g' not in m.text else None)
        if clock: pg.clock.install(time=clock)
        if init: pg.add_init_script(init)
        skip_onboarding(pg); open_settings_cards(pg)
        return ctx,pg,errs
    # C3 corrompido
    ctx,pg,errs=newpage("if(!sessionStorage.s){localStorage.setItem('forja.v1','{broken');sessionStorage.s=1}")
    pg.goto(URL); pg.wait_for_selector('.screen')
    ok('Seus dados salvos' in pg.inner_text('.note-box'),'mensagem de corrompido')
    ok(pg.evaluate("localStorage.getItem('forja.v1.corrupt')")=='{broken','cópia guardada')
    pg.reload(); pg.wait_for_selector('.screen')
    ok(pg.evaluate("localStorage.getItem('forja.v1')")=='{broken','texto original não sobrescrito sem ação')
    ok(not errs,'sem erros '+str(errs)); ctx.close()
    # C4 import inválido + C5 prev + backup
    ctx,pg,errs=newpage(); pg.goto(URL); pg.wait_for_selector('.screen')
    show_section(pg, HABITS_SECTION); pg.click('.habit-done[data-key=ice]')
    pg.click('.tab-bar button >> nth=3')
    open(os.path.join(TMP,'bad.json'),'w').write('{"a":1}'); open(os.path.join(TMP,'bad2.json'),'w').write('{"settings":{},"plan":{"A":{"ex":[]}},"logs":{"2026-12-30":null}}')
    pg.set_input_files('#import-file',os.path.join(TMP,'bad.json')); pg.wait_for_selector('.sheet')
    ok('Arquivo inválido' in pg.inner_text('.sheet'),'import inválido recusado')
    pg.click('[data-action=closeSheet]'); pg.wait_for_timeout(300)
    pg.set_input_files('#import-file',os.path.join(TMP,'bad2.json')); pg.wait_for_selector('.sheet')
    pg.click('[data-action=confirmImport]'); pg.wait_for_timeout(300)
    for i in range(4):
        pg.click(f'.tab-bar button >> nth={i}'); pg.wait_for_timeout(150)
    ok(not errs,'telas abrem após import ruim '+str(errs))
    ok(pg.evaluate("!!localStorage.getItem('forja.v1.prev')"),'cópia prev criada')
    pg.click('.tab-bar button >> nth=3'); pg.click('[data-action=openSheet][data-sheet=restore]'); pg.click('[data-action=confirmRestore]'); pg.wait_for_timeout(300)
    ok(pg.evaluate("window.__forja.state.logs[Object.keys(window.__forja.state.logs)[0]].h.ice")==True,'restaurar traz dado anterior')
    pg.click('.tab-bar button >> nth=3')
    with pg.expect_download() as d: pg.click('[data-action=exportBackup]')
    pg.wait_for_timeout(200)
    ok('Último backup' in pg.inner_text('.screen'),'último backup'); 
    with pg.expect_download() as d2: pg.click('[data-action=exportCalendar]')
    txt=open(d2.value.path()).read(); ok('RRULE:FREQ=WEEKLY;BYDAY=MO,WE,FR' in txt and 'BYDAY=TU,TH' in txt,'ics ok')
    ctx.close()
    # C10 futuro + C11
    ctx,pg,errs=newpage(); pg.goto(URL); pg.wait_for_selector('.screen')
    pg.evaluate("window.__forja.state.weights.push({d:Forja.toIsoDate(new Date()),kg:72});window.__forja.render()")
    pg.click('.tab-bar button >> nth=1'); pg.click('[data-action=selectProgressTab][data-key=rotina]'); pg.click('[data-action=selectProgressMode][data-mode=mes]'); pg.click('[data-action=changeMonth][aria-label="Próximo mês"]')
    ok(pg.is_disabled('.calendar .calendar-day >> nth=3'),'dias futuros desabilitados')
    pg.click('.tab-bar button >> nth=0')
    show_section(pg, HABITS_SECTION); pg.click('[data-action=openSheet][data-sheet=habit][data-key=steps]'); pg.fill('#habit-amount','8.500'); pg.click('[data-action=saveHabit]')
    ok(pg.evaluate("Object.values(window.__forja.state.logs)[0].h.steps")==8500,'8.500 = 8500')
    pg.click('[data-action=openSheet][data-sheet=habit][data-key=sleep]'); pg.fill('#habit-amount','7,5'); pg.click('[data-action=saveHabit]')
    ok(pg.evaluate("Object.values(window.__forja.state.logs)[0].h.sleep")==7.5,'7,5 = 7.5')
    # sheet: foco/inert/Esc
    show_section(pg, WORKOUT_SECTION); pg.click('[data-action=openSheet][data-sheet=workoutOfDay]'); 
    ok(pg.evaluate("document.getElementById('app').hasAttribute('inert')"),'fundo inert')
    pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
    ok(not pg.evaluate("document.getElementById('app').hasAttribute('inert')"),'inert removido')
    ok(pg.evaluate("document.activeElement.dataset.sheet")=='workoutOfDay','foco volta ao botão de origem')
    ok(not errs,'sem erros '+str(errs)); ctx.close()
    # C1 virada de dia
    ctx,pg,errs=newpage(clock='2026-12-31T23:50:00-03:00'); pg.goto(URL); pg.wait_for_selector('.screen')
    ok('31 DE DEZEMBRO' in pg.inner_text('.date-bar').upper(),'dia inicial')
    pg.clock.fast_forward(20*60*1000); pg.wait_for_timeout(300)
    pg.clock.run_for(31000); pg.wait_for_timeout(300)
    ok('1 DE JANEIRO' in pg.inner_text('.date-bar').upper() and 'HOJE' in pg.inner_text('.date-bar').upper(),'virou para 1 de janeiro: '+pg.inner_text('.date-bar').replace('\n',' '))
    ok(not errs,'sem erros '+str(errs)); ctx.close()
    b.close()
