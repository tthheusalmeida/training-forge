"""Animações e transições (casos M1 a M20). Servidor em 127.0.0.1:8140 (M14 sobe o próprio).
O relógio não é simulado: as animações são lidas com document.getAnimations() logo depois de cada ação."""
import functools, http.server, json, os, shutil, tempfile, threading
from playwright.sync_api import sync_playwright
from seed import skip_onboarding, open_settings_cards, show_section, HABITS_SECTION

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CHROME = os.environ.get('FORJA_CHROME', '/usr/bin/google-chrome')
URL = 'http://127.0.0.1:8140/'
NOW = '2027-01-01T10:00:00-03:00'  # sexta: treino C
TODAY = '2027-01-01'
FAILS = []
ERRORS = []

ANIMATIONS = """() => document.getAnimations().map(animation => {
    const timing = animation.effect.getTiming(), target = animation.effect.target;
    return {
        name: animation.animationName || 'transition:' + animation.transitionProperty,
        target: target.getAttribute('class') || target.tagName.toLowerCase(),
        duration: timing.duration,
        delay: timing.delay,
        state: animation.playState,
        ghost: !!target.closest('[data-ghost]'),
    };
})"""


def chk(condition, message):
    print('OK  ' if condition else 'FAIL', message)
    if not condition:
        FAILS.append(message)


def names(page):
    return {animation['name'] for animation in page.evaluate(ANIMATIONS)}


def animation(page, name):
    return [item for item in page.evaluate(ANIMATIONS) if item['name'] == name]


def running(page):
    return [item for item in page.evaluate(ANIMATIONS) if item['state'] == 'running']


def run(page, body):
    return page.evaluate('(function(){var S=window.__forja.state,F=window.Forja;' + body + '})()')


def wait(page, milliseconds=450):
    page.wait_for_timeout(milliseconds)


def tab(page, view):
    page.click('.tab-bar [data-view="%s"]' % view)


def center(page, selector):
    box = page.locator(selector).first.bounding_box()
    return box['x'] + box['width'] / 2, box['y'] + box['height'] / 2


def stored(page):
    return json.loads(page.evaluate("localStorage.getItem('forja.v1')") or 'null')


def sets_done(page):
    return run(page, "var d=S.logs['%s']||{};return Object.values(d.sets||{})"
                     ".reduce((t,l)=>t+l.filter(Boolean).length,0)" % TODAY)


def near_level_state(level, missing):
    """Estado com um registro antigo que deixa o XP a `missing` pontos do nível."""
    total = COSTS[level] - missing
    # cada atividade vale no máximo 1000 XP, como no app
    activities = {'x%d' % part: {'done': True, 'xp': min(1000, total - part * 1000), 'n': 'x'}
                  for part in range((total + 999) // 1000)}
    return json.dumps({'v': 2, 'settings': {'start': '2026-12-28'}, 'plan': {}, 'weights': [],
                       'logs': {'2026-12-01': {'acts': activities}}})


with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])

    def watch(page):
        page.on('pageerror', lambda error: ERRORS.append('pageerror: ' + str(error)))
        page.on('console', lambda message: ERRORS.append(message.text) if message.type == 'error' else None)

    def open_app(viewport=(390, 844), reduced_motion=None, state=None, first_use=False, fixed_time=True,
                 url=URL):
        options = dict(viewport={'width': viewport[0], 'height': viewport[1]}, locale='pt-BR',
                       timezone_id='America/Sao_Paulo', accept_downloads=True)
        if reduced_motion:
            options['reduced_motion'] = reduced_motion
        context = browser.new_context(**options)
        page = context.new_page()
        watch(page)
        if fixed_time:
            page.clock.set_fixed_time(NOW)
        if state is not None:
            page.add_init_script("if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1');"
                                 "localStorage.setItem('forja.v1', %s); }" % json.dumps(state))
        if not first_use:
            skip_onboarding(page)
        open_settings_cards(page)
        page.goto(url)
        page.wait_for_selector('.screen')
        wait(page)
        return context, page

    context, page = open_app()
    COSTS = {level: run(page, 'var t=0;for(var i=1;i<%d;i++)t+=F.levelCost(i);return t' % level)
             for level in range(1, 8)}
    context.close()

    def first_exercise(page):
        return page.locator('.exercise.is-open').first.get_attribute('data-id')

    # ---- M1 e M2: quatro séries seguidas, um só "+XP", sem reentrada; recarga guarda o registro ----
    context, page = open_app()
    exercise = first_exercise(page)
    total = page.locator('.exercise[data-id="%s"] .set' % exercise).count()
    for index in range(total):
        page.click('.set[data-id="%s"][data-index="%d"]' % (exercise, index))
    found = names(page)
    chk(sets_done(page) == total, 'M1 %d séries seguidas gravadas' % total)
    chk(page.locator('.pop').count() <= 1, 'M1 no máximo um "+XP"')
    chk(not found & {'rise-soft', 'enter-from-left', 'enter-from-right'}, 'M1 a tela não reentra')
    badge = page.eval_on_selector('.exercise[data-id="%s"] .badge' % exercise, 'badge => badge.className')
    # o concluído vira botão compacto, sem seta: só a do próximo gira
    chk('stamp' in badge and 'chevron-open' in found and 'rise' in found,
        'M1 exercício concluído: selo carimbado e o próximo entra (%s)' % sorted(found))
    page.reload()
    page.wait_for_selector('.screen')
    chk(sets_done(page) == total, 'M1 as séries continuam após recarregar')
    context.close()

    context, page = open_app()
    page.click('.set >> nth=0')
    wait(page, 100)
    page.reload()
    page.wait_for_selector('.screen')
    chk(sets_done(page) == 1, 'M2 recarga 100 ms depois do toque mantém o registro')
    context.close()

    # ---- M3 e M4: aviso de nível, patente nova e só estrela ----
    context, page = open_app(state=near_level_state(2, 10))
    page.click('.set >> nth=0')
    page.wait_for_selector('.level-up')
    found = names(page)
    chk(page.evaluate("document.activeElement.dataset.action") == 'closeLevelUp', 'M3 "Continuar" tem o foco')
    chk('star-light' in found and 'rank-stamp' not in found, 'M4 subindo só estrela, só ela anima')
    wait(page, 100)
    chk(page.inner_text('#live-region').startswith('Subiu de nível. Nível 2'), 'M3 nível anunciado')
    page.click('[data-action="closeLevelUp"]')
    leaving = animation(page, 'fade-out')
    chk(leaving and leaving[0]['ghost'] and leaving[0]['duration'] == 260 and 'box-leave' in names(page),
        'M3 aviso sai animado numa cópia (%s)' % leaving)
    chk(page.locator('.level-up:not([data-ghost])').count() == 0, 'M3 "Continuar" responde na hora')
    chk('stamp' in page.get_attribute('.compact-header-rank', 'class'), 'M4 selo do cabeçalho carimbado')
    wait(page, 500)
    chk(page.locator('.level-up').count() == 0, 'M3 cópia removida')
    context.close()

    context, page = open_app(state=near_level_state(5, 10))
    page.click('.set >> nth=0')
    page.wait_for_selector('.level-up.is-new-rank')
    stamps = animation(page, 'rank-stamp')
    ends = sorted((item['delay'], item['delay'] + item['duration']) for item in stamps)
    chk(ends == [(150, 750), (600, 950)], 'M4 patente nova: ícone 150-750 ms, faixa 600-950 ms (%s)' % ends)
    chk(page.is_enabled('[data-action="closeLevelUp"]'), 'M4 "Continuar" utilizável desde o início')
    context.close()

    # ---- M5, M6 e M7: saída de folha ----
    context, page = open_app()
    opener = '.habit-row[data-key="weight"] .habit-done'
    show_section(page, HABITS_SECTION)
    wait(page)
    page.click(opener)
    chk('fade' in names(page) and 'sheet-enter' in names(page), 'M5 folha entra com o fundo em fade')
    page.fill('#weigh-weight', '72,5')
    x, y = center(page, '.sheet [data-action="saveWeight"]')
    page.mouse.click(x, y)
    leaving = [item for item in page.evaluate(ANIMATIONS) if item['ghost']]
    chk(run(page, 'return S.weights.length') == 1, 'M5 dado gravado na hora')
    chk({(item['name'], item['duration']) for item in leaving} == {('fade-out', 270), ('sheet-leave', 270)},
        'M5 folha salva sai em 270 ms (%s)' % leaving)
    chk(page.evaluate("document.activeElement.matches('[data-sheet=\"weight\"]')"), 'M5 foco volta à origem')
    chk(page.locator('[data-ghost] [id], [data-ghost] [data-action], [data-ghost][data-action]').count() == 0,
        'M5 cópia sem id nem ação')
    page.mouse.click(x, y)  # M6: onde estava "Salvar", com a folha saindo
    chk(run(page, 'return S.weights.length') == 1 and page.locator('.sheet:not([data-ghost] *)').count() == 0,
        'M6 o toque sobre a folha saindo não faz nada')
    wait(page, 500)
    chk(page.locator('[data-ghost]').count() == 0, 'M5 sem cópia depois de 500 ms')
    chk(stored(page)['weights'][0]['kg'] == 72.5, 'M5 peso no armazenamento')

    page.click(opener)
    wait(page, 500)
    chk(not running(page), 'M7 folha parada')
    page.click('.sheet-close')
    page.keyboard.press('Escape')
    page.mouse.click(195, 40)
    wait(page, 500)
    chk(page.get_attribute('#app', 'inert') is None and page.locator('[data-ghost]').count() == 0,
        'M7 app volta a responder')
    page.click(opener)
    page.click('[data-action="saveWeight"]') if page.input_value('#weigh-weight') else page.keyboard.press('Escape')
    wait(page)
    tab(page, 'plano')
    chk(page.locator('.week').count() == 1, 'M7 toques funcionam depois')
    # redesenho com a folha aberta não repete a entrada
    page.click('[data-action="openSheet"][data-sheet="exercise"] >> nth=0')
    wait(page)
    before = run(page, 'return S.plan.A.ex.map(e=>e.id)')
    page.click('[data-action="moveExercise"][data-delta="1"]')
    found = names(page)
    chk(not found & {'fade', 'sheet-enter'}, 'M7 redesenhar a folha aberta não pisca (%s)' % sorted(found))
    chk('flash' in page.get_attribute('.plan-exercise[data-id="%s"]' % before[0], 'class'), 'E10 linha movida pisca')
    context.close()

    # ---- M8: primeiro uso com direção ----
    context, page = open_app(first_use=True)
    choice = page.evaluate(ANIMATIONS)
    chk(page.get_attribute('#app', 'class') == 'is-navigating-choice ', 'E10 abertura da tela de escolha')
    page.click('[data-mode="empty"]')
    forward = animation(page, 'step-from-right')
    chk(len(forward) == 2 and all(item['duration'] == 320 for item in forward)  # cabeçalho (com a barra) e cartão
        and not any('onboarding-actions' in item['target'] for item in forward),
        'M8 avançar vem da direita, botões parados (%s)' % forward)
    page.fill('#onboarding-name', 'Ana')
    page.click('[data-action="nextOnboardingStep"]')
    page.click('[data-action="previousOnboardingStep"]')
    chk('step-from-left' in names(page), 'M8 voltar vem da esquerda')
    chk(page.evaluate('document.activeElement.id') == 'onboarding-title', 'M8 título recebe o foco')
    chk(page.input_value('#onboarding-name') == 'Ana', 'M8 o digitado permanece')
    page.fill('#onboarding-weight', 'abc')
    page.click('[data-action="nextOnboardingStep"]')
    chk(not names(page) & {'step-from-left', 'step-from-right'}, 'M8 com erro o passo não reanima')
    page.fill('#onboarding-weight', '')
    for _ in range(3):
        page.click('[data-action="nextOnboardingStep"]')
    chk(len(animation(page, 'stamp')) == 2, 'E10 passo 4 carimba selo e nome')
    page.click('[data-action="toggleOnboardingHabit"][data-key="water"]')
    found = names(page)
    chk(found & {'switch-on', 'switch-off'} and not found & {'stamp', 'step-from-right'},
        'M9 no primeiro uso o pino desliza e o passo não reentra (%s)' % sorted(found))
    page.click('[data-action="nextOnboardingStep"]')
    found = names(page)
    chk('rise-soft' in found and 'header-arrive' in found, 'M17 concluir o primeiro uso: chegada (%s)' % sorted(found))
    chk(page.locator('.confetti').count() == 0, 'M17 chegada sem confete')
    context.close()

    # ---- M9, M19 e M20: interruptores, desfazer e campo salvo ----
    context, page = open_app()
    ice = '.habit-done[data-key="ice"]'
    show_section(page, HABITS_SECTION)
    wait(page)
    page.click(ice)
    chk({'stamp', 'flash'} <= names(page), 'M19 concluir comemora')
    wait(page, 900)
    page.click(ice)
    chk(not names(page) & {'stamp', 'flash'}, 'M19 desfazer sem carimbo nem flash (%s)' % sorted(names(page)))
    tab(page, 'ajustes')
    wait(page)
    switch = '[data-action="toggleHabitDefinition"][data-id="ice"]'
    page.click(switch)
    moved = animation(page, 'switch-off')
    chk(len(moved) == 1 and moved[0]['duration'] == 280, 'M9 desligar desliza uma vez (%s)' % moved)
    wait(page)
    page.click(switch)
    chk(len(animation(page, 'switch-on')) == 1, 'M9 ligar desliza uma vez')
    wait(page)
    page.click('[data-action="toggleActivity"] >> nth=0')
    chk(len(animation(page, 'switch-off')) == 1 and not animation(page, 'switch-on'),
        'M9 outro redesenho não mexe no primeiro')
    page.click('[data-action="toggleReminder"] >> nth=0')
    chk(names(page) & {'switch-on', 'switch-off'}, 'M9 lembrete desliza')
    wait(page)
    page.fill('#goal-water', '3,5')
    page.press('#goal-water', 'Tab')
    wait(page, 60)
    chk('field-flash' in names(page), 'M20 valor válido pisca')
    chk(page.inner_text('#live-region') == 'Salvo', 'M20 anuncia "Salvo"')
    wait(page, 900)
    page.fill('#goal-water', '99')
    page.press('#goal-water', 'Tab')
    chk('field-flash' not in names(page) and page.input_value('#goal-water') == '3,5',
        'M20 valor inválido mantém o anterior e não pisca')
    page.reload()
    page.wait_for_selector('.screen')
    chk(stored(page)['settings']['habits']['water'] == 3.5, 'M20 persiste')
    context.close()

    # ---- abas, dias e abas internas ----
    context, page = open_app()
    tab(page, 'plano')
    items = animation(page, 'rise-soft')
    ends = max(item['delay'] + item['duration'] for item in items)
    chk(items and ends <= 450, 'E3 troca de aba termina em no máximo 450 ms (%s)' % ends)
    chk(float(page.evaluate("getComputedStyle(document.querySelector('.screen > *')).opacity")) >= 0.35,
        'E3 a tela nunca fica vazia')
    wait(page)
    page.click('[data-action="selectPlanTab"][data-key="B"]')
    chk({'choose', 'section-enter'} <= names(page), 'E10 abas internas do Plano')
    tab(page, 'progresso')
    wait(page)
    page.click('[data-action="selectProgressTab"][data-key="rotina"]')
    chk({'choose', 'section-enter'} <= names(page), 'E10 abas internas do Progresso')
    tab(page, 'hoje')
    wait(page)
    page.click('[data-action="changeDay"][data-delta="-1"]')
    found = page.evaluate(ANIMATIONS)
    chk({item['name'] for item in found} == {'enter-from-left'}
        and not any('date-bar' in item['target'] for item in found),
        'E3 dia anterior entra da esquerda, barra de data e abas paradas (%s)' % found)
    wait(page)
    page.click('[data-action="goToday"]')
    chk(names(page) == {'enter-from-right'}, 'E3 voltar para hoje entra da direita')
    # ---- M15: toque durante a entrada ----
    tab(page, 'plano')
    wait(page)
    tab(page, 'hoje')
    wait(page, 100)
    page.mouse.click(*center(page, '.set >> nth=0'))
    chk(sets_done(page) == 1, 'M15 toque aos 100 ms executa a ação certa')
    # ---- M12: minimizar e voltar ----
    wait(page, 1500)
    page.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
    page.evaluate("window.dispatchEvent(new Event('focus'))")
    chk(not running(page), 'M12 minimizar e voltar não repete nada (%s)' % running(page))
    # ---- M11: movimento reduzido ligado com o app aberto ----
    page.emulate_media(reduced_motion='reduce')
    tab(page, 'plano')
    chk(not page.evaluate(ANIMATIONS), 'M11 CSS para de animar sem recarregar')
    page.click('[data-action="openSheet"][data-sheet="workoutName"]')
    page.keyboard.press('Escape')
    chk(page.locator('[data-ghost]').count() == 0, 'M11 o JavaScript não cria cópia')
    context.close()

    # ---- M16: 320 px sem rolagem lateral no meio das animações ----
    def no_side_scroll(page, what):
        wait(page, 40)
        width = page.evaluate('[document.documentElement.scrollWidth, window.scrollX]')
        chk(width == [320, 0], 'M16 320 px sem rolagem lateral: %s %s' % (what, width))

    context, page = open_app(viewport=(320, 640))
    page.click('[data-action="changeDay"][data-delta="-1"]')
    no_side_scroll(page, 'dia anterior')
    page.click('[data-action="changeDay"][data-delta="1"]')
    no_side_scroll(page, 'dia seguinte')
    show_section(page, HABITS_SECTION)
    no_side_scroll(page, 'troca de seção')
    page.click('.habit-row[data-key="water"] .habit-main')
    no_side_scroll(page, 'folha entrando')
    page.keyboard.press('Escape')
    no_side_scroll(page, 'folha saindo')
    context.close()
    context, page = open_app(viewport=(320, 640), first_use=True)
    page.click('[data-mode="example"]')
    no_side_scroll(page, 'passo seguinte')
    page.click('[data-action="previousOnboardingStep"]')
    no_side_scroll(page, 'passo anterior')
    context.close()

    # ---- M17: importar, sair do exemplo e restaurar ----
    with open(os.path.join(ROOT, 'tests', 'fixtures', 'v1-backup.json'), 'rb') as file:
        backup = file.read()
    context, page = open_app()
    tab(page, 'ajustes')
    wait(page)

    def arrived(page, what, expected_xp):
        found = page.evaluate(ANIMATIONS)
        headers = [item for item in found if item['name'] == 'header-arrive']
        total = run(page, 'return F.totalXP(S)')
        chk(len(headers) == 1 and any(item['name'] == 'rise-soft' for item in found) and total == expected_xp,
            'M17 %s: entra uma vez e o XP confere (%s)' % (what, total))
        chk(page.locator('.confetti, .level-up').count() == 0, 'M17 %s sem confete' % what)
        wait(page, 600)

    imported_xp = page.evaluate('text => window.Forja.totalXP(window.Forja.migrate(JSON.parse(text), "%s"))' % TODAY,
                                backup.decode('utf-8'))
    page.set_input_files('#import-file', {'name': 'bom.json', 'mimeType': 'application/json', 'buffer': backup})
    page.wait_for_selector('[data-action="confirmImport"]')
    page.click('[data-action="confirmImport"]')
    arrived(page, 'importar', imported_xp)
    tab(page, 'ajustes')
    page.click('[data-sheet="demo"]')
    page.click('[data-action="confirmDemo"]')
    chk('header-arrive' in names(page), 'M17 carregar o exemplo: chegada')
    wait(page, 600)
    page.click('[data-action="exitDemo"]')
    arrived(page, 'sair do exemplo', imported_xp)
    tab(page, 'ajustes')
    page.click('[data-sheet="restore"] >> nth=0')
    page.click('[data-action="confirmRestore"]')
    arrived(page, 'restaurar', run(page, "return F.totalXP(F.migrate(JSON.parse(localStorage.getItem('forja.v1')),'%s'))"
                                   % TODAY))
    context.close()

    # ---- M18 e cartão da Sobre ----
    context, page = open_app()
    page.click('.compact-header-content')
    wait(page)
    page.click('[data-about="xp"] summary')
    found = names(page)
    chk({'card-content-enter', 'turn-sign'} <= found, 'E9 abrir cartão anima (%s)' % sorted(found))
    wait(page)
    page.click('.compact-header-content')
    chk(page.evaluate("document.querySelector('[data-about=\"xp\"]').open"), 'M18 o cartão continua aberto')
    wait(page)
    page.click('[data-about="xp"] summary')
    wait(page, 500)
    chk(not page.evaluate("document.querySelector('[data-about=\"xp\"]').open"), 'E9 cartão fechado')
    # toque: o item afunda
    x, y = center(page, '[data-about="load"] summary')
    page.mouse.move(x, y)
    page.mouse.down()
    wait(page, 150)
    chk(page.evaluate("getComputedStyle(document.querySelector('[data-about=\"load\"] summary')).opacity") == '0.6',
        'E2 item sem botão responde ao toque')
    page.mouse.up()
    context.close()

    # ---- M13: aba desatualizada recarrega sem comemorar ----
    context = browser.new_context(viewport={'width': 390, 'height': 844}, locale='pt-BR',
                                  timezone_id='America/Sao_Paulo')
    first, second = context.new_page(), context.new_page()
    for current in (first, second):
        watch(current)
        current.clock.set_fixed_time(NOW)
        skip_onboarding(current)
        current.goto(URL)
        current.wait_for_selector('.screen')
        wait(current)
    second.evaluate('window.__marker = 1')
    first.click('.set >> nth=0')
    second.wait_for_function('window.__marker === undefined && window.__forja')
    wait(second, 60)
    chk(second.get_attribute('#app', 'class') == 'below-compact-header'
        and second.locator('.pop, .confetti, .is-arriving').count() == 0, 'M13 recarga sem chegada, confete nem "+XP"')
    chk(sets_done(second) == 1, 'M13 os dados da outra aba ficam')
    context.close()

    # ---- M14: versão nova só recarrega quando é seguro, sem animar ----
    directory = tempfile.mkdtemp(prefix='forja-e2e9-')
    application = os.path.join(directory, 'app')
    shutil.copytree(os.path.join(ROOT, 'app'), application)

    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *arguments):
            pass

    server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=application))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    context, page = open_app(fixed_time=False, url='http://127.0.0.1:%d/' % server.server_address[1])
    page.wait_for_function('!!navigator.serviceWorker.controller', timeout=20000)
    show_section(page, HABITS_SECTION)
    page.click('.habit-row[data-key="water"] .habit-main')
    page.evaluate('window.__marker = 1')
    service_worker = os.path.join(application, 'sw.js')
    with open(service_worker, encoding='utf-8') as file:
        text = file.read()
    with open(service_worker, 'w', encoding='utf-8') as file:
        file.write(text.replace("CACHE = 'forja-v", "CACHE = 'forja-teste-v"))
    page.evaluate('navigator.serviceWorker.getRegistration().then(registration => registration.update())')
    wait(page, 7000)
    chk(page.evaluate('window.__marker') == 1, 'M14 com folha aberta, espera')
    page.keyboard.press('Escape')
    page.wait_for_function('window.__marker === undefined && window.__forja', timeout=20000)
    wait(page, 60)
    chk(page.get_attribute('#app', 'class') == 'below-compact-header' and page.locator('[data-ghost]').count() == 0,
        'M14 depois recarrega sem animar')
    context.close()
    server.shutdown()
    shutil.rmtree(directory, ignore_errors=True)

    # ---- M10: movimento reduzido no percurso inteiro ----
    context, page = open_app(reduced_motion='reduce', state=near_level_state(5, 10))

    def still(what):
        found = page.evaluate(ANIMATIONS)
        chk(not found and page.locator('[data-ghost], .confetti').count() == 0, 'M10 parado: %s %s' % (what, found))

    page.click('.set >> nth=0')
    chk(page.evaluate("getComputedStyle(document.querySelector('.pop')).opacity") == '1', 'M10 "+XP" visível e parado')
    page.wait_for_selector('.level-up.is-new-rank')
    still('aviso de patente')
    page.click('[data-action="closeLevelUp"]')
    chk(page.locator('.level-up').count() == 0, 'M10 aviso some na hora')
    still('fechar aviso')
    page.click('[data-action="changeDay"][data-delta="-1"]')
    still('dia')
    tab(page, 'plano')
    still('aba')
    page.click('[data-action="openSheet"][data-sheet="workoutName"]')
    still('folha entrando')
    page.keyboard.press('Escape')
    chk(page.locator('.sheet').count() == 0, 'M10 folha some na hora')
    still('folha saindo')
    tab(page, 'ajustes')
    page.click('[data-action="toggleHabitDefinition"] >> nth=0')
    still('interruptor')
    context.close()
    context, page = open_app(reduced_motion='reduce', first_use=True)
    still('escolha')
    page.click('[data-mode="example"]')
    still('passo')
    for _ in range(4):
        page.click('[data-action="nextOnboardingStep"]')
    still('chegada')
    context.close()

    # ---- M21: a cópia que sai mostra o que estava escolhido nas listas ----
    context, page = open_app()
    tab(page, 'plano')
    page.click('[data-action="openSheet"][data-sheet="exercise"] >> nth=0')
    wait(page)
    page.select_option('#exercise-kind', 'tempo')
    shown = page.evaluate("""() => { document.querySelector('.sheet-close').click();
        return [...document.querySelectorAll('[data-ghost] select')].map(select => select.value); }""")
    chk(shown == ['tempo'], 'M21 a cópia mantém a opção escolhida (%s)' % shown)
    context.close()

    # ---- M22: o carimbo do título da tela de escolha não sai da tela ----
    for width in (320, 390):
        context, page = open_app(viewport=(width, 640), first_use=True)
        page.reload()
        page.wait_for_selector('.onboarding-title')
        edges = page.evaluate("""() => {
            const title = document.querySelector('.onboarding-title'), stamp = title.getAnimations()[0];
            const range = document.createRange();
            range.selectNodeContents(title);
            stamp.pause();
            let left = Infinity, right = 0, scroll = 0;
            for (let time = 0; time <= 420; time += 10) {
                stamp.currentTime = time;
                const box = range.getBoundingClientRect();
                left = Math.min(left, box.left);
                right = Math.max(right, box.right);
                scroll = Math.max(scroll, document.documentElement.scrollWidth);
            }
            return [left, right, scroll];
        }""")
        chk(edges[0] >= 0 and edges[1] <= width and edges[2] <= width,
            'M22 %d px: título inteiro na tela durante o carimbo (esquerda, direita, rolagem: %s)' % (width, edges))
        context.close()

    # ---- M23: a vez passa animada, também dentro do superset ----
    context, page = open_app()
    exercise = first_exercise(page)
    for index in range(page.locator('.exercise[data-id="%s"] .set' % exercise).count()):
        page.click('.set[data-id="%s"][data-index="%d"]' % (exercise, index))
    entering = """done => [...document.querySelectorAll('.exercise.is-open')]
        .filter(element => element.dataset.id !== done)
        .map(element => [element.dataset.id, element.classList.contains('is-opening'),
                         element.querySelector('.chevron').classList.contains('is-turning-open')])"""
    opened = page.evaluate(entering, exercise)
    chk(len(opened) == 1 and opened[0][1:] == [True, True], 'M23 o 2A entra e gira a seta (%s)' % opened)
    wait(page, 900)
    page.click('.set[data-id="%s"][data-index="0"]' % opened[0][0])
    turn = page.evaluate(entering, opened[0][0])
    chk(len(turn) == 1 and turn[0][0] != opened[0][0] and turn[0][1:] == [True, True],
        'M23 uma série depois, o 2B entra no lugar (%s)' % turn)
    context.close()

    # ---- M24 a M26: recolhíveis animam abrindo e fechando ----
    context, page = open_app()
    page.click('.compact-header-content')
    wait(page, 700)
    card = '[data-about="xp"]'
    height = "document.querySelector('[data-about=\"xp\"]').getAnimations().filter(item => !item.animationName).length"
    closed = page.evaluate("document.querySelector('[data-about=\"xp\"]').offsetHeight")
    page.click(card + ' summary')
    chk(page.evaluate(height) == 1, 'M24 cartão abre animando a altura')
    wait(page, 500)
    page.click(card + ' summary')
    chk(page.evaluate(height) == 1 and page.evaluate("document.querySelector('[data-about=\"xp\"]').open"),
        'M24 cartão fecha animando a altura')
    wait(page, 500)
    chk(page.evaluate("""() => { const card = document.querySelector('[data-about="xp"]');
        return [card.open, card.offsetHeight]; }""") == [False, closed], 'M24 no fim fica fechado, sem sobra')
    page.click(card + ' summary')
    wait(page, 100)
    page.click(card + ' summary')
    wait(page, 100)
    page.click(card + ' summary')
    wait(page, 500)
    chk(page.evaluate("document.querySelector('[data-about=\"xp\"]').open"), 'M24 toques rápidos terminam no último')
    context.close()

    context, page = open_app()
    exercise = first_exercise(page)
    selector = '.exercise[data-id="%s"]' % exercise
    if page.get_attribute(selector + ' .exercise-header', 'aria-expanded') == 'true':
        page.click(selector + ' .exercise-header')
        wait(page, 500)
    animations = "document.querySelector('.exercise[data-id=\"%s\"]').getAnimations().length" % exercise
    page.click(selector + ' .exercise-header')
    chk(page.evaluate(animations) == 1, 'M25 exercício abre animando a altura')
    wait(page, 500)
    page.click(selector + ' .exercise-header')
    chk(page.evaluate(animations) == 1 and page.locator(selector + ' [data-ghost] [data-action]').count() == 0,
        'M25 exercício fecha animando, com a cópia sem ações')
    wait(page, 500)
    chk(page.locator('[data-ghost]').count() == 0, 'M25 sem cópia depois de fechar')
    context.close()

    # ---- M26: a lista de patentes mostra onde a pessoa está ----
    context, page = open_app(state=near_level_state(6, 10))
    page.click('.compact-header-content')
    wait(page, 700)
    rows = page.evaluate("""() => [...document.querySelectorAll('[data-about="ranks"] .about-rank')]
        .map(row => [row.querySelectorAll('.rank-star.is-lit').length, row.classList.contains('is-current')])""")
    chk(rows[0] == [3, False], 'M26 patente passada com 3 estrelas (%s)' % rows[:3])
    chk(rows[1][1] and [current for _, current in rows].count(True) == 1, 'M26 só a atual é destacada')
    chk(all(stars == 0 for stars, _ in rows[2:]), 'M26 as próximas apagadas')
    context.close()

    browser.close()

chk(not ERRORS, 'sem erro no console %s' % ERRORS[:5])
print('FALHAS: %d' % len(FAILS))
raise SystemExit(1 if FAILS else 0)
