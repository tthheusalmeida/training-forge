import os, tempfile
CHROME = os.environ.get('FORJA_CHROME', '/usr/bin/google-chrome')
import sys, json, subprocess, time, os
from playwright.sync_api import sync_playwright
from seed import skip_onboarding, open_settings_cards, show_section, HABITS_SECTION

OUT = 'shots'
os.makedirs(OUT, exist_ok=True)
URL = 'http://127.0.0.1:8126/index.html'
errors = []

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, locale='pt-BR', timezone_id='America/Sao_Paulo')
    pg = ctx.new_page(); pg.clock.install(time='2026-12-31T10:00:00-03:00')
    skip_onboarding(pg); open_settings_cards(pg)
    pg.on('console', lambda m: errors.append(('console', m.type, m.text)) if m.type in ('error', 'warning') and 'fonts.g' not in m.text and 'ERR_' not in m.text else None)
    pg.on('pageerror', lambda e: errors.append(('pageerror', str(e))))
    pg.goto(URL)
    pg.wait_for_selector('.screen')

    def shot(name, full=True):
        pg.screenshot(path=f'{OUT}/{name}.png', full_page=full)

    # --- vazio
    pg.evaluate('document.fonts.ready'); pg.wait_for_timeout(300)
    shot('01-hoje-vazio')
    pg.click('[data-action=completeRun]'); shot('01b-hoje-corrida-feita')
    pg.click('[data-action=openSheet][data-sheet=workoutOfDay]'); pg.click('[data-action=chooseWorkout][data-key=A]')

    # --- marcar séries
    pg.click('.exercise-header >> nth=0')  # fecha/abre primeiro
    pg.click('.exercise-header >> nth=0')
    sets = pg.query_selector_all('.set')
    print('sets visíveis', len(sets))
    pg.click('.set >> nth=0')
    pg.click('.set >> nth=1')
    st = pg.evaluate('window.__forja.state')
    day = list(st['logs'].keys())[0]
    print('log', json.dumps(st['logs'][day])[:200])
    shot('02-hoje-series')

    # --- hábitos
    show_section(pg, HABITS_SECTION)
    pg.click("[data-action=completeHabit][data-key=ice]")
    pg.click('[data-action=openSheet][data-sheet=habit][data-key=water]')
    pg.click('[data-action=addHabitAmount][data-delta="500"]')
    pg.click('[data-action=saveHabit]')
    pg.click('[data-action=openSheet][data-sheet=weight]')
    pg.fill('#weigh-weight', '71,6')
    pg.click('[data-action=saveWeight]')
    st = pg.evaluate('window.__forja.state')
    print('pesos', st['weights'], 'água', st['logs'][day]['h'])
    shot('03-hoje-habitos')

    # --- dados de exemplo
    pg.click('.tab-bar button >> nth=3')
    pg.click('[data-action=openSheet][data-sheet=demo]')
    pg.click('[data-action=confirmDemo]')
    pg.wait_for_selector('.screen')
    shot('04-hoje-demo')
    for nm, idx in (('05-progresso', 1), ('07-plano', 2), ('08-ajustes', 3)):
        pg.click(f'.tab-bar button >> nth={idx}')
        pg.wait_for_timeout(100)
        shot(nm)
        if nm == '05-progresso':
            pg.click('[data-action=selectProgressTab][data-key=rotina]'); pg.click('[data-action=selectProgressMode][data-mode=mes]'); shot('06-progresso-mes'); pg.click('[data-action=selectProgressMode][data-mode=semana]')
    pg.click('.tab-bar button >> nth=2')
    pg.click('[data-action=openSheet][data-sheet=exercise] >> nth=0'); pg.wait_for_selector('.sheet'); shot('09-sheet-exercicio', full=False)
    pg.click('[data-action=dismissSheet]', position={'x': 10, 'y': 10})
    pg.click('[data-action=selectPlanTab][data-key=R]'); shot('10-plano-corrida')
    pg.click('.tab-bar button >> nth=1')
    pg.click('[data-action=selectProgressTab][data-key=rotina]'); pg.click('[data-action=openSheet][data-sheet=history]'); pg.wait_for_selector('.sheet'); shot('11-historico', full=False)

    # --- recarrega: persistência
    pg.reload(); pg.wait_for_selector('.screen')
    st2 = pg.evaluate('window.__forja.state')
    print('persistiu', len(st2['logs']), 'dias,', len(st2['weights']), 'pesos')

    # --- subir de nível mostra overlay (sem movimento: o clique não espera o recolhimento)
    pg.emulate_media(reduced_motion='reduce')
    pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_selector('.screen')
    pg.click('[data-action=openSheet][data-sheet=workoutOfDay]'); pg.click('[data-action=chooseWorkout][data-key=A]')
    for i in range(16):
        live = '.set.is-active:not([data-ghost] *)'  # fora da cópia do exercício que está fechando
        if pg.query_selector(live): pg.click(live)
        else:
            nx = pg.query_selector('.exercise-header[aria-expanded=false]')
            if nx: nx.click()
    pg.wait_for_timeout(700)
    print('level overlay', bool(pg.query_selector('.level-up')))
    shot('12-levelup', full=False)
    b.close()

print('ERROS:', json.dumps(errors, ensure_ascii=False))
