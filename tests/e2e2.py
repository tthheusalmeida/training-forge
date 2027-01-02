import os, tempfile
CHROME = os.environ.get('FORJA_CHROME', '/usr/bin/google-chrome')
import json, sys
from playwright.sync_api import sync_playwright
from seed import skip_onboarding, start_on_habits
URL='http://127.0.0.1:8126/'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME,args=['--no-sandbox'])
    ctx=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,locale='pt-BR',timezone_id='America/Sao_Paulo')
    pg=ctx.new_page(); errs=[]; pg.clock.install(time='2026-12-31T10:00:00-03:00')
    skip_onboarding(pg); start_on_habits(pg)
    pg.on('console',lambda m: errs.append(m.text) if m.type=='error' and 'fonts.g' not in m.text and 'ERR_' not in m.text else None)
    pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.goto(URL); pg.wait_for_selector('.screen'); pg.wait_for_timeout(900)
    day=pg.evaluate('window.__forja.state.settings.start') and None
    # header em todas as telas
    for i,n in enumerate(['hoje','progresso','plano','ajustes']):
        pg.click(f'.tab-bar button >> nth={i}'); pg.wait_for_timeout(1000)
        print(n,'hero:',pg.locator('.hero').count(),'mini:',pg.evaluate("document.getElementById('compact-header').classList.contains('is-visible')"),pg.inner_text('#compact-header .compact-header-level'))
        pg.screenshot(path=f'shots/n-{n}.png')
    pg.click('.tab-bar button >> nth=0'); pg.wait_for_timeout(900)
    # hábito individual
    print('antes agua:', pg.evaluate('(()=>{var s=window.__forja.state,d=Object.keys(s.logs).pop();return JSON.stringify(s.logs[d]&&s.logs[d].h)})()'))
    pg.locator('.habit-row[data-key=water]').scroll_into_view_if_needed()
    pg.click('.habit-done[data-key=water]'); pg.wait_for_timeout(250)
    pg.screenshot(path='shots/n-hab-anim.png')
    pg.wait_for_timeout(900)
    print('agua feito:', pg.get_attribute('.habit-done[data-key=water]','aria-pressed'), pg.inner_text('.habit-row[data-key=water] .habit-value'))
    pg.click('.habit-done[data-key=ice]'); pg.wait_for_timeout(900)
    pg.click('.habit-done[data-key=protein]'); pg.wait_for_timeout(900)
    pg.screenshot(path='shots/n-habitos.png')
    print('xp no dia:', pg.inner_text('.date-bar .small'))
    # desfazer
    pg.click('.habit-done[data-key=water]'); pg.wait_for_timeout(500)
    print('agua desfeito:', pg.get_attribute('.habit-done[data-key=water]','aria-pressed'), pg.inner_text('.habit-row[data-key=water] .habit-value'))
    print('mini sempre visivel:', pg.evaluate("document.getElementById('compact-header').classList.contains('is-visible')"), 'hero:', pg.locator('.hero').count())
    # persiste
    pg.reload(); pg.wait_for_selector('.screen'); pg.wait_for_timeout(600)
    print('persistiu gelo:', pg.get_attribute('.habit-done[data-key=ice]','aria-pressed'), 'prot:', pg.get_attribute('.habit-done[data-key=protein]','aria-pressed'))
    print('ERROS:',errs)
    b.close()
