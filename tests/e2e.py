import os, tempfile
CHROME = os.environ.get('FORJA_CHROME', '/usr/bin/google-chrome')
import sys, json, subprocess, time, os
from playwright.sync_api import sync_playwright

OUT = 'shots'
os.makedirs(OUT, exist_ok=True)
URL = 'http://127.0.0.1:8126/index.html'
errors = []

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, locale='pt-BR', timezone_id='America/Sao_Paulo')
    pg = ctx.new_page(); pg.clock.install(time='2026-12-31T10:00:00-03:00')
    pg.on('console', lambda m: errors.append(('console', m.type, m.text)) if m.type in ('error', 'warning') and 'fonts.g' not in m.text and 'ERR_' not in m.text else None)
    pg.on('pageerror', lambda e: errors.append(('pageerror', str(e))))
    pg.goto(URL)
    pg.wait_for_selector('.screen')

    def shot(name, full=True):
        pg.screenshot(path=f'{OUT}/{name}.png', full_page=full)

    # --- vazio
    pg.evaluate('document.fonts.ready'); pg.wait_for_timeout(300)
    shot('01-hoje-vazio')
    pg.click('[data-a=runDone]'); shot('01b-hoje-corrida-feita')
    pg.click('[data-a=sheet][data-t=wk]'); pg.click('[data-a=setWk][data-k=A]')

    # --- marcar séries
    pg.click('.exh >> nth=0')  # fecha/abre primeiro
    pg.click('.exh >> nth=0')
    sets = pg.query_selector_all('.set')
    print('sets visíveis', len(sets))
    pg.click('.set >> nth=0')
    pg.click('.set >> nth=1')
    st = pg.evaluate('window.__forja.state')
    day = list(st['logs'].keys())[0]
    print('log', json.dumps(st['logs'][day])[:200])
    shot('02-hoje-series')

    # --- hábitos
    pg.click("[data-a=habDone][data-k=ice]")
    pg.click('[data-a=sheet][data-t=hab][data-k=water]')
    pg.click('[data-a=habAdd][data-d="500"]')
    pg.click('[data-a=habSave]')
    pg.click('[data-a=sheet][data-t=weight]')
    pg.fill('#wk', '71,6')
    pg.click('[data-a=weightSave]')
    st = pg.evaluate('window.__forja.state')
    print('pesos', st['weights'], 'água', st['logs'][day]['h'])
    shot('03-hoje-habitos')

    # --- dados de exemplo
    pg.click('.tabbar button >> nth=3')
    pg.click('[data-a=sheet][data-t=demo]')
    pg.click('[data-a=demoGo]')
    pg.wait_for_selector('.screen')
    shot('04-hoje-demo')
    for nm, idx in (('05-progresso', 1), ('07-plano', 2), ('08-ajustes', 3)):
        pg.click(f'.tabbar button >> nth={idx}')
        pg.wait_for_timeout(100)
        shot(nm)
        if nm == '05-progresso':
            pg.click('[data-a=ptab2][data-k=rotina]'); pg.click('[data-a=pmode][data-m=mes]'); shot('06-progresso-mes'); pg.click('[data-a=pmode][data-m=semana]')
    pg.click('.tabbar button >> nth=2')
    pg.click('[data-a=sheet][data-t=ex] >> nth=0'); pg.wait_for_selector('.sheet'); shot('09-sheet-exercicio', full=False)
    pg.click('[data-a=scrim]', position={'x': 10, 'y': 10})
    pg.click('[data-a=ptab][data-k=R]'); shot('10-plano-corrida')
    pg.click('.tabbar button >> nth=1')
    pg.click('[data-a=ptab2][data-k=rotina]'); pg.click('[data-a=sheet][data-t=hist]'); pg.wait_for_selector('.sheet'); shot('11-historico', full=False)

    # --- recarrega: persistência
    pg.reload(); pg.wait_for_selector('.screen')
    st2 = pg.evaluate('window.__forja.state')
    print('persistiu', len(st2['logs']), 'dias,', len(st2['weights']), 'pesos')

    # --- subir de nível mostra overlay
    pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_selector('.screen')
    pg.click('[data-a=sheet][data-t=wk]'); pg.click('[data-a=setWk][data-k=A]')
    for i in range(16):
        if pg.query_selector('.set.active'): pg.click('.set.active')
        else:
            nx = pg.query_selector('.exh[aria-expanded=false]')
            if nx: nx.click()
    pg.wait_for_timeout(700)
    print('level overlay', bool(pg.query_selector('.levelup')))
    shot('12-levelup', full=False)
    b.close()

print('ERROS:', json.dumps(errors, ensure_ascii=False))
