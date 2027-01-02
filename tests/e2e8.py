"""Rodada 2: patentes, aba Sobre, estado vazio, wizard e proteção dos dados. Servidor em 127.0.0.1:8140."""
import functools, http.server, io, json, os, re, shutil, subprocess, sys, tarfile, tempfile, threading
from playwright.sync_api import sync_playwright
from seed import skip_onboarding, open_settings_cards, show_section, HABITS_SECTION, WORKOUT_SECTION

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CHROME = os.environ.get('FORJA_CHROME', '/usr/bin/google-chrome')
URL = 'http://127.0.0.1:8140/'
NOW = '2027-01-01T10:00:00-03:00'  # sexta: treino C
TODAY = '2027-01-01'
FAILS = []


def chk(condition, message):
    print('OK  ' if condition else 'FAIL', message)
    if not condition:
        FAILS.append(message)


with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
    ERRORS = []

    def open_app(viewport=(390, 844), reduced_motion=None, stored=None, first_use=False):
        options = dict(viewport={'width': viewport[0], 'height': viewport[1]}, locale='pt-BR',
                       timezone_id='America/Sao_Paulo', accept_downloads=True)
        if reduced_motion:
            options['reduced_motion'] = reduced_motion
        context = browser.new_context(**options)
        page = context.new_page()
        page.on('pageerror', lambda error: ERRORS.append('pageerror: ' + str(error)))
        page.on('console', lambda message: ERRORS.append(message.text) if message.type == 'error' else None)
        page.clock.install(time=NOW)
        if stored is not None:  # semeia uma vez: recarregar mantém o que o app gravou
            page.add_init_script("if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1');"
                                 "localStorage.setItem('forja.v1', %s); }" % json.dumps(stored))
        if not first_use:
            skip_onboarding(page)
        open_settings_cards(page)
        page.goto(URL)
        page.wait_for_selector('.screen')
        page.wait_for_timeout(300)
        return context, page

    def wait(page, milliseconds=350):
        page.wait_for_timeout(milliseconds)

    def tab(page, index):
        page.click('.tab-bar button >> nth=%d' % index)
        wait(page, 250)

    def run(page, body):
        return page.evaluate('(function(){var S=window.__forja.state,F=window.Forja;' + body + '})()')

    def total_at_level(page, level):
        return run(page, 'var t=0;for(var i=1;i<%d;i++)t+=F.levelCost(i);return t' % level)

    def set_total_xp(page, total):
        # um único registro antigo com uma atividade valendo o total pedido
        run(page, "S.logs={};S.logs['2026-12-01']={acts:{x:{done:true,xp:%d,n:'x'}}};window.__forja.render();" % total)
        wait(page)

    def badge_state(page, selector):
        return page.eval_on_selector(selector, """badge => ({
            lit: badge.querySelectorAll('.rank-star.is-lit').length,
            stars: badge.querySelectorAll('.rank-star').length,
            starsRightOfIcon: badge.querySelector('.rank-stars').getBoundingClientRect().left
                >= badge.querySelector('.rank-icon').getBoundingClientRect().right,
            starsWidth: Math.round(badge.querySelector('.rank-stars').getBoundingClientRect().width),
        })""")

    # ---- P5: sempre 3 estrelas, ao lado do ícone, com rótulo acessível ----
    context, page = open_app()
    widths = []
    for level, lit, name in ((1, 0, 'Júnior 5ª classe'), (2, 1, 'Júnior 5ª classe'), (23, 2, 'Intermediário 5ª classe'),
                             (44, 3, 'Sênior 5ª classe'), (61, 0, 'Grande Cavaleiro Mágico'), (69, 3, 'Rei Mago')):
        set_total_xp(page, total_at_level(page, level))
        state = badge_state(page, '#compact-header .rank-badge')
        widths.append(state['starsWidth'])
        label = page.get_attribute('#compact-header button', 'aria-label')
        chk(state['stars'] == 3 and state['lit'] == lit and state['starsRightOfIcon'],
            'P5 nível %d: 3 estrelas, %d acesas, ao lado do ícone (%s)' % (level, lit, state))
        chk('%s, %d de 3 estrelas' % (name, lit) in label, 'P5 nível %d: rótulo "%s"' % (level, label))
    chk(len(set(widths)) == 1, 'P5 largura das estrelas fixa: %s' % widths)
    context.close()

    # ---- P6: cabeçalho a 320 px, nível 68 e XP de 5 dígitos ----
    for width in (320, 340, 390):
        context, page = open_app(viewport=(width, 640))
        set_total_xp(page, total_at_level(page, 68) + 10000)
        header = page.eval_on_selector('#compact-header .compact-header-content', """content => {
            const bar = content.querySelector('.compact-header-bar').getBoundingClientRect();
            const parts = [...content.children].filter(part => getComputedStyle(part).display !== 'none')
                .map(part => part.getBoundingClientRect());
            return {height: content.getBoundingClientRect().height, bar: bar.width,
                    right: Math.max(...parts.map(part => part.right)),
                    overflow: content.scrollWidth > content.clientWidth,
                    page: document.documentElement.scrollWidth};
        }""")
        chk(header['height'] == 44 and header['bar'] >= 32 and header['right'] <= width and not header['overflow']
            and header['page'] <= width, 'P6 %d px: cabeçalho inteiro %s' % (width, header))
        page.screenshot(path='shots/p6-%d.png' % width)
        context.close()

    # ---- P7: subir de nível para uma patente nova ----
    context, page = open_app()
    set_total_xp(page, total_at_level(page, 5) - 5)
    page.click('[data-action=toggleSet][data-index="0"] >> nth=0')
    page.wait_for_selector('.level-up')
    text = page.inner_text('.level-up')
    chk('NÍVEL 5' in text and 'nova patente' in text.lower() and 'júnior 4ª classe' in text.lower(),
        'P7 overlay com a nova patente: %r' % text)
    # o ícone é carimbado até 650 ms (o relógio é simulado, a animação CSS não)
    page.evaluate('Promise.all(document.getAnimations().map(animation => animation.finished))')
    chk(badge_state(page, '.level-up .rank-badge') == dict(lit=0, stars=3, starsRightOfIcon=True, starsWidth=68),
        'P7 selo grande: %s' % badge_state(page, '.level-up .rank-badge'))
    page.screenshot(path='shots/p7.png')
    page.click('[data-action=closeLevelUp]')
    wait(page)
    set_total_xp(page, total_at_level(page, 6) - 5)
    page.click('[data-action=toggleSet][data-index="0"] >> nth=0')
    page.wait_for_selector('.level-up')
    text = page.inner_text('.level-up')
    chk('nova patente' not in text.lower(), 'P7 mesmo nível de patente: sem "Nova patente"')
    chk(page.locator('.level-up .rank-star.is-new').count() == 1, 'P7 só a estrela recém-acesa anima')
    context.close()

    # ---- S1 a S4: aba Sobre ----
    for width in (390, 320):
        context, page = open_app(viewport=(width, 700))
        stored = page.evaluate("localStorage.getItem('forja.v1')")
        page.click('#compact-header button')
        wait(page)
        chk(page.locator('[data-about=rank]').count() == 1, 'S1 %d px: tocar no cabeçalho abre a aba Sobre' % width)
        names = page.eval_on_selector_all('[data-about=ranks] .setting-title', 'els => els.map(e => e.textContent)')
        chk(len(names) == 17 and len(set(names)) == 17 and names[-1] == 'Rei Mago', 'S2 17 patentes: %d' % len(names))
        chk('foguinho' in page.text_content('[data-about=streak]'), 'S2 explicação do foguinho')
        table = page.eval_on_selector('[data-about=xp]', 'e => e.textContent')
        chk(all(str(value) in table for value in run(page, 'return Object.keys(F.XP).map(function(k){return F.XP[k]})')),
            'S2 XP igual às constantes')
        for index in range(page.locator('.about-card summary').count()):
            page.click('.about-card summary >> nth=%d' % index)
        heights = page.eval_on_selector_all('.about-card summary, .tab-bar button',
                                            'els => els.map(e => e.getBoundingClientRect().height)')
        tabs = page.eval_on_selector_all('.tab-bar button', """els => els.map(e => ({
            right: e.getBoundingClientRect().right, width: e.getBoundingClientRect().width,
            fits: e.querySelector('span').scrollWidth <= e.clientWidth}))""")
        chk(len(tabs) == 5 and min(heights) >= 44 and all(t['fits'] and t['width'] >= 44 for t in tabs)
            and page.evaluate('document.documentElement.scrollWidth') <= width,
            'S4 %d px: 5 abas sem rolagem e alvos de 44 px %s' % (width, tabs))
        page.screenshot(path='shots/sobre-%d.png' % width, full_page=True)
        for index in range(5):
            tab(page, index)
        chk(page.evaluate("localStorage.getItem('forja.v1')") == stored, 'S3 navegar não muda o que está salvo')
        context.close()

    # ---- E4, E7, A1, A2: estado vazio (do zero), nome e metas ----
    context, page = open_app()
    empty_state = page.evaluate("JSON.stringify(window.Forja.createEmptyState('%s'))" % TODAY)
    context.close()

    def bad_texts(page, where):
        text = page.inner_text('body')
        found = re.findall(r'\bnull\b|\bNaN\b|\bundefined\b|\b0 de 0\b|– ?kg', text)
        chk(not found, 'E4 %s sem textos quebrados %s' % (where, found))

    context, page = open_app(stored=empty_state)
    habits_text = page.inner_text('#app')  # sem plano, Hoje abre em Hábitos
    chk(page.locator('#day-habits').count() == 1, 'E4 sem plano abre em Hábitos')
    show_section(page, WORKOUT_SECTION)
    wait(page)
    today_text = page.inner_text('#app')
    chk('Nenhum treino planejado' in today_text.replace('NENHUM TREINO PLANEJADO', 'Nenhum treino planejado')
        and page.locator('[data-action=nav][data-view=plano].button').count() == 1
        and 'Nenhum hábito ligado' in habits_text, 'E4 Hoje vazio com atalhos')
    for index, name in enumerate(('hoje', 'progresso', 'plano', 'ajustes', 'sobre')):
        tab(page, index)
        bad_texts(page, name)
        if name == 'progresso':
            chk('Defina sua meta em Ajustes' in page.inner_text('#app').replace('DEFINA SUA META EM AJUSTES', 'Defina sua meta em Ajustes'),
                'E4 sem meta: convite para definir')
            for key in ('corpo', 'forca', 'rotina'):
                page.click('[data-action=selectProgressTab][data-key=%s]' % key)
                wait(page)
                bad_texts(page, 'progresso ' + key)
    for index, sheets in ((0, ('weight', 'workoutOfDay')), (2, ('weekday', 'exerciseNew')),
                          (3, ('activity', 'habitDefinition', 'reminder', 'demo', 'wipe'))):
        tab(page, index)
        for sheet in sheets:
            if index == 0:
                show_section(page, HABITS_SECTION if sheet == 'weight' else WORKOUT_SECTION)
                wait(page)
            opener = '[data-action=openSheet][data-sheet=%s], [data-action=new%s]' % (sheet, sheet[0].upper() + sheet[1:])
            chk(sheet != 'workoutOfDay' or page.locator(opener).count() == 1, 'E4 %s tem de onde abrir' % sheet)
            if page.locator(opener).count():
                page.locator(opener).first.click()
                wait(page)
                bad_texts(page, 'folha ' + sheet)
                page.keyboard.press('Escape')
                wait(page)
    chk(run(page, 'return F.totalXP(S)') == 0, 'E3 estado vazio: XP 0')

    # E7: treino A sem exercícios no dia
    tab(page, 0)
    show_section(page, WORKOUT_SECTION)
    run(page, "S.settings.schedule[5]='A';window.__forja.render();")
    wait(page)
    text = page.inner_text('#app').lower()
    chk('adicione exercícios' in text and 'séries' not in text, 'E7 treino sem exercícios: atalho, sem contagem de séries')
    chk(run(page, 'return F.totalXP(S)') == 0, 'E7 sem XP de treino')
    page.click('[data-action=editWorkoutPlan]')
    wait(page)
    chk(page.get_attribute('[data-action=selectPlanTab][data-key=A]', 'aria-pressed') == 'true', 'E7 atalho abre o treino A no Plano')
    run(page, "S.plan.A.ex=[{id:'e1',o:'1',n:'Flexão',sets:2,min:8,max:12,kind:'corpo',load:0,step:2.5,g:'',tip:'',q:''}];window.__forja.render();")
    tab(page, 0)
    for index in range(2):
        page.click('[data-action=toggleSet][data-index="%d"]' % index)
        wait(page)
    chk(run(page, 'return F.totalXP(S)') == 2 * 50 + 150, 'E7 séries e bônus: %s' % run(page, 'return F.totalXP(S)'))

    # A1: editar o nome muda só o nome
    tab(page, 3)
    before = run(page, 'return JSON.stringify(Object.assign({}, S.settings, {name: undefined}))')
    page.fill('#profile-name', '  Ana <b>  ')
    page.press('#profile-name', 'Tab')
    wait(page)
    chk(run(page, 'return S.settings.name') == 'Ana <b>'
        and run(page, 'return JSON.stringify(Object.assign({}, S.settings, {name: undefined}))') == before, 'A1 só o nome muda')
    tab(page, 4)
    chk('Ana <b>' in page.inner_text('[data-about=rank]'), 'W11 nome aparece como texto em Sobre')
    tab(page, 3)
    page.fill('#profile-name', '')
    page.press('#profile-name', 'Tab')
    wait(page)
    chk(run(page, "return 'name' in S.settings") is False, 'A1 apagar o nome remove o campo')

    # A2: apagar a meta de peso grava null
    page.fill('#goal-target-weight', '70')
    page.press('#goal-target-weight', 'Tab')
    wait(page)
    page.fill('#goal-target-weight', '')
    page.press('#goal-target-weight', 'Tab')
    wait(page)
    page.reload()
    page.wait_for_selector('.screen')
    wait(page)
    chk(run(page, 'return S.settings.wg') is None, 'A2 meta apagada continua null após recarregar')
    context.close()

    # ---- W e E: primeiro uso ----
    KEY = "localStorage.getItem('forja.v1')"

    def choose(page, mode):
        page.click('[data-action=chooseStart][data-mode=%s]' % mode)
        wait(page)

    def press(page, action):
        page.click('[data-action=%sOnboardingStep]' % action)
        wait(page)

    def skip_all(page):
        for _ in range(4):
            press(page, 'skip')

    context, page = open_app(first_use=True)
    chk('bem-vindo à forja' in page.inner_text('#app').lower() and page.locator('.tab-bar').count() == 0
        and not page.is_visible('#compact-header'), 'W1 armazenamento vazio: tela de escolha')
    chk(page.locator('[data-sheet=restore]').count() == 0, 'W1 sem cópia anterior, sem "Restaurar"')
    page.screenshot(path='shots/wizard-escolha.png')
    choose(page, 'empty')
    chk(page.text_content('.onboarding-header .caption') == 'Passo 1 de 4'
        and page.evaluate('document.activeElement.id') == 'onboarding-title', 'W passo 1 de 4 com foco no título')
    for text in ('abc', '5'):
        page.fill('#onboarding-weight', text)
        press(page, 'next')
        chk(page.locator('[role=alert]').count() == 1 and page.locator('#onboarding-weight').count() == 1,
            'W9 peso "%s": erro e não avança' % text)
    page.fill('#onboarding-weight', '72,5')
    press(page, 'next')
    chk(page.text_content('.onboarding-header .caption') == 'Passo 2 de 4', 'W9 "72,5" é aceito')
    press(page, 'previous')
    chk(page.input_value('#onboarding-weight') == '72,5', 'W8 voltar preserva o que foi digitado')
    press(page, 'next')
    press(page, 'next')
    page.screenshot(path='shots/wizard-semana.png', full_page=True)
    marker = "getComputedStyle(document.querySelector('.onboarding-times summary'), '::after').content"
    closed = page.evaluate(marker)
    page.click('.onboarding-times summary')
    chk(closed == '"+"' and page.evaluate(marker) == '"\u2212"', 'D3 "Horários" mostra + fechado e − aberto')
    page.evaluate("window.dispatchEvent(new Event('pagehide'))")
    chk(page.evaluate(KEY) is None, 'W2 pagehide no passo 3 não grava')
    page.reload()
    page.wait_for_selector('.screen')
    wait(page)
    chk(page.locator('[data-action=chooseStart]').count() == 2 and page.evaluate(KEY) is None,
        'W2 recarregar no meio volta ao primeiro uso')
    choose(page, 'empty')
    page.fill('#onboarding-weight', '72,5')
    page.fill('#onboarding-name', '<b>Ana</b>')
    for _ in range(3):
        press(page, 'next')
    chk(page.locator('.onboarding-rank .rank-star').count() == 3
        and page.locator('.onboarding-rank .is-lit').count() == 0, 'W passo 4: Júnior 5ª com 3 estrelas apagadas')
    page.screenshot(path='shots/wizard-habitos.png', full_page=True)
    press(page, 'next')
    state = run(page, 'return {weights: S.weights.length, xp: F.totalXP(S), w0: S.settings.w0, name: S.settings.name,'
                      'start: S.settings.start, hist: !!S.settings.schedHist, acts: S.settings.activities.length}')
    chk(state == dict(weights=0, xp=0, w0=72.5, name='<b>Ana</b>', start=TODAY, hist=False, acts=0),
        'W10 concluir: sem pesagem, XP 0 %s' % state)
    tab(page, 3)
    chk(page.input_value('#profile-name') == '<b>Ana</b>', 'W11 nome como texto em Ajustes')
    tab(page, 4)
    chk('<b>Ana</b>' in page.inner_text('[data-about=rank]'), 'W11 nome como texto em Sobre')
    set_total_xp(page, total_at_level(page, 2) - 5)
    run(page, "S.settings.habitDefs[4].on=true;window.__forja.render();")
    tab(page, 0)
    show_section(page, HABITS_SECTION)
    page.click('.habit-done[data-key=ice]')
    page.wait_for_selector('.level-up')
    chk('<b>Ana</b>' in page.inner_text('.level-up'), 'W11 nome como texto no aviso de nível')
    page.reload()
    page.wait_for_selector('.tab-bar')
    chk(page.locator('[data-action=chooseStart]').count() == 0, 'W12 concluir e recarregar: sem primeiro uso')
    context.close()

    context, page = open_app(first_use=True)
    choose(page, 'empty')
    skip_all(page)
    chk(page.locator('.tab-bar').count() == 1, 'W13 pular tudo abre o app')
    empty = run(page, 'return {plans: ["A","B","C"].map(function(k){return S.plan[k].ex.length}).join(),'
                      'week: Object.values(S.settings.schedule).filter(Boolean).length,'
                      'acts: S.settings.activities.length,'
                      'habits: S.settings.habitDefs.filter(function(h){return h.on}).length,'
                      'goals: [S.settings.w0,S.settings.wg,S.settings.bf0,S.settings.bfg]'
                      '.filter(function(v){return v!==null}).length,'
                      'logs: Object.keys(S.logs).length, xp: F.totalXP(S)}')
    chk(empty == dict(plans='0,0,0', week=0, acts=0, habits=0, goals=0, logs=0, xp=0), 'E3 do zero, tudo vazio %s' % empty)
    context.close()

    for fight in (True, False):
        context, page = open_app(first_use=True)
        choose(page, 'example')
        press(page, 'next')
        press(page, 'next')
        if not fight:
            page.click('[data-action=toggleOnboardingFight]')
            wait(page)
        press(page, 'next')
        press(page, 'next')
        example = run(page, 'var d=F.defaultState("%s");return {plan: JSON.stringify(S.plan)===JSON.stringify(d.plan),'
                            'week: JSON.stringify(S.settings.schedule)===JSON.stringify(d.settings.schedule),'
                            'acts: S.settings.activities.length, logs: Object.keys(S.logs).length,'
                            'weights: S.weights.length, demo: !!S.settings.demo}' % TODAY)
        chk(example == dict(plan=True, week=True, acts=1 if fight else 0, logs=0, weights=0, demo=False),
            'E%d exemplo %s' % (1 if fight else 2, example))
        if fight:
            page.click('[data-action=toggleSet][data-index="0"] >> nth=0')
            wait(page)
            page.reload()
            page.wait_for_selector('.tab-bar')
            chk(run(page, 'return F.totalXP(S)') == 50, 'E1 marcações persistem')
        context.close()

    # W3, W4 e W6: com algo gravado, nunca há primeiro uso
    context, page = open_app()
    default_text = page.evaluate("JSON.stringify(window.Forja.defaultState('%s'))" % TODAY)
    context.close()
    fixture_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fixtures', 'v1-backup.json')
    fixture = open(fixture_path, encoding='utf-8').read()
    for label, text in (('W3 padrão', default_text), ('W4 ilegível', '{broken'), ('W6 fixture v1', fixture)):
        context, page = open_app(stored=text, first_use=True)
        chk(page.locator('[data-action=chooseStart]').count() == 0, label + ': sem primeiro uso')
        if label.startswith('W4'):
            chk('não puderam ser lidos' in page.inner_text('#app') and page.evaluate(KEY) == '{broken',
                'W4 aviso atual e texto preservado')
        if label.startswith('W6'):
            chk(page.evaluate("localStorage.getItem('forja.v1.prev')") == text, 'W6 prev com o texto original')
        context.close()

    # W5 e E8: dados fictícios não caem no primeiro uso e os dados reais voltam idênticos
    context, page = open_app()
    page.click('[data-action=toggleSet][data-index="0"] >> nth=0')
    wait(page)
    snapshot = 'return JSON.stringify([S.logs,S.weights,S.plan,S.settings])'
    real = run(page, snapshot)
    tab(page, 3)
    page.click('[data-action=openSheet][data-sheet=demo]')
    wait(page)
    page.click('[data-action=confirmDemo]')
    wait(page, 600)
    page.reload()
    page.wait_for_selector('.tab-bar')
    chk(page.locator('[data-action=chooseStart]').count() == 0, 'W5 dados fictícios e recarregar: sem primeiro uso')
    page.click('[data-action=exitDemo]')
    wait(page, 600)
    chk(run(page, snapshot) == real, 'E8 dados reais idênticos')

    # A3: apagar tudo
    tab(page, 3)
    page.click('[data-action=openSheet][data-sheet=wipe]')
    wait(page)
    page.click('[data-action=confirmWipe]')
    wait(page, 600)
    chk(page.locator('[data-action=chooseStart]').count() == 2 and page.evaluate(KEY) is None
        and page.evaluate("localStorage.getItem('forja.v1.prev')") is not None, 'A3 apagar: primeiro uso e cópia guardada')
    page.click('[data-sheet=restore]')
    wait(page)
    page.click('[data-action=confirmRestore]')
    wait(page, 600)
    chk(page.locator('.tab-bar').count() == 1 and run(page, 'return Object.keys(S.logs).length') == 1,
        'A3 "Restaurar" traz os registros de volta')

    # A4: apagar e recarregar no meio do passo a passo
    tab(page, 3)
    page.click('[data-action=openSheet][data-sheet=wipe]')
    wait(page)
    page.click('[data-action=confirmWipe]')
    wait(page, 600)
    context.close()
    context, page = open_app(first_use=True)
    choose(page, 'example')
    page.reload()
    page.wait_for_selector('.screen')
    wait(page)
    chk(page.locator('[data-action=chooseStart]').count() == 2, 'A4 recarregar no meio continua no primeiro uso')
    context.close()

    # W7: importar pelo primeiro uso
    context, page = open_app(first_use=True)
    page.set_input_files('#import-file', files=[dict(name='ruim.json', mimeType='application/json', buffer=b'{x')])
    wait(page, 600)
    chk(page.locator('.sheet').count() == 1 and page.locator('[data-action=chooseStart]').count() == 2,
        'W7 inválido: erro e continua no primeiro uso')
    page.keyboard.press('Escape')
    wait(page)
    page.set_input_files('#import-file',
                         files=[dict(name='bom.json', mimeType='application/json', buffer=default_text.encode())])
    wait(page, 600)
    page.click('[data-action=confirmImport]')
    wait(page, 600)
    chk(page.locator('.tab-bar').count() == 1 and page.evaluate(KEY) is not None, 'W7 válido: o app abre com o backup')
    context.close()

    # ---- D1: duas abas. Uma aba desatualizada nunca grava por cima da outra ----
    def second_tab(context, muted):
        page = context.new_page()
        page.on('pageerror', lambda error: ERRORS.append('pageerror: ' + str(error)))
        page.on('console', lambda message: ERRORS.append(message.text) if message.type == 'error' else None)
        if muted:  # sem o evento "storage": prova a trava na hora de agir e de gravar
            page.add_init_script("window.addEventListener('storage', event => event.stopImmediatePropagation(), true)")
        page.goto(URL)
        page.wait_for_selector('.screen')
        wait(page)
        return page

    def use_app_in(page):
        choose(page, 'example')
        skip_all(page)
        page.click('[data-action=toggleSet][data-index="0"] >> nth=0')
        wait(page)
        return page.evaluate(KEY)

    for muted in (False, True):
        label = 'D1 %s evento storage: ' % ('sem' if muted else 'com')

        # concluir o passo a passo numa aba antiga
        context, first = open_app(first_use=True)
        stale = second_tab(context, muted)
        choose(stale, 'empty')
        for _ in range(3):
            press(stale, 'next')
        saved = use_app_in(first)
        wait(stale, 600)
        if muted:
            press(stale, 'next')
            wait(stale, 600)
        chk(first.evaluate(KEY) == saved and stale.locator('.tab-bar').count() == 1,
            label + 'concluir na aba antiga recarrega e não grava')
        context.close()

        # importar na tela de primeiro uso de uma aba antiga
        context, first = open_app(first_use=True)
        stale = second_tab(context, muted)
        stale.set_input_files('#import-file',
                              files=[dict(name='bom.json', mimeType='application/json', buffer=default_text.encode())])
        wait(stale, 600)
        saved = use_app_in(first)
        wait(stale, 600)
        if muted:
            stale.click('[data-action=confirmImport]')
            wait(stale, 600)
        chk(first.evaluate(KEY) == saved and stale.locator('.tab-bar').count() == 1
            and stale.locator('.sheet').count() == 0, label + 'importar na aba antiga recarrega e não grava')
        context.close()

        # restaurar a cópia anterior numa aba antiga
        context, first = open_app(first_use=True)
        first.evaluate("text => localStorage.setItem('forja.v1.prev', text)", default_text)
        first.reload()
        first.wait_for_selector('.screen')
        stale = second_tab(context, muted)
        stale.click('[data-sheet=restore]')
        wait(stale)
        saved = use_app_in(first)
        wait(stale, 600)
        if muted:
            stale.click('[data-action=confirmRestore]')
            wait(stale, 600)
        chk(first.evaluate(KEY) == saved and stale.locator('.tab-bar').count() == 1
            and first.evaluate("localStorage.getItem('forja.v1.prev')") == default_text,
            label + 'restaurar na aba antiga recarrega e não grava')
        context.close()

        # app principal já aberto em outra aba: "Apagar tudo" não é desfeito
        context, first = open_app()
        first.click('[data-action=toggleSet][data-index="0"] >> nth=0')
        wait(first)
        stale = second_tab(context, muted)
        tab(first, 3)
        first.click('[data-action=openSheet][data-sheet=wipe]')
        wait(first)
        first.click('[data-action=confirmWipe]')
        wait(first, 600)
        wait(stale, 600)
        if muted:
            stale.reload()  # dispara "pagehide", que gravaria o estado antigo
            stale.wait_for_selector('.screen')
            wait(stale)
        chk(first.evaluate(KEY) is None and stale.locator('[data-action=chooseStart]').count() == 2,
            label + 'aba antiga não desfaz "Apagar tudo"')
        context.close()

        # app principal já aberto em outra aba: uma importação não é desfeita
        context, first = open_app()
        stale = second_tab(context, muted)
        tab(first, 3)
        first.set_input_files('#import-file', files=[dict(name='v1.json', mimeType='application/json',
                                                          buffer=fixture.encode())])
        wait(first, 600)
        first.click('[data-action=confirmImport]')
        wait(first, 600)
        saved = first.evaluate(KEY)
        wait(stale, 600)
        if muted:
            stale.click('[data-action=toggleSet][data-index="0"] >> nth=0')
            wait(stale, 600)
        chk(first.evaluate(KEY) == saved and stale.evaluate('Object.keys(window.__forja.state.logs).length') > 0,
            label + 'aba antiga não desfaz a importação')
        context.close()

    # ---- C2 e C3: instalar a v10, publicar a versão nova e abrir sem internet ----
    def app_at_v10(folder):
        archive = subprocess.run(['git', 'archive', '--format=tar', '4953d71', 'app'], cwd=ROOT, check=True,
                                 capture_output=True).stdout
        with tarfile.open(fileobj=io.BytesIO(archive)) as tar:
            tar.extractall(folder, filter='data')

    class QuietHandler(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *arguments):
            pass

        def end_headers(self):
            self.send_header('Cache-Control', 'no-cache')
            super().end_headers()

    class Server(http.server.ThreadingHTTPServer):
        request_queue_size = 128

    with tempfile.TemporaryDirectory() as folder:
        app_at_v10(folder)
        served = os.path.join(folder, 'app')
        server = Server(('127.0.0.1', 0), functools.partial(QuietHandler, directory=served))
        threading.Thread(target=server.serve_forever, daemon=True).start()
        address = 'http://127.0.0.1:%d/' % server.server_address[1]
        context = browser.new_context(viewport={'width': 390, 'height': 844}, locale='pt-BR')
        page = context.new_page()
        page.on('pageerror', lambda error: ERRORS.append('pageerror: ' + str(error)))
        page.goto(address)
        page.wait_for_function('navigator.serviceWorker.controller !== null', timeout=30000)
        page.wait_for_selector('.screen')
        page.click('.hdone[data-k=ice]')  # nomes da versão antiga
        wait(page, 500)
        before = page.evaluate("JSON.parse(localStorage.getItem('forja.v1')).logs")
        shutil.copytree(os.path.join(ROOT, 'app'), served, dirs_exist_ok=True)
        page.evaluate('navigator.serviceWorker.getRegistration().then(registration => registration.update())')
        page.wait_for_selector('.tab-bar button[data-view=sobre]', timeout=40000)  # recarrega sozinho
        wait(page, 1000)
        cache_names = page.evaluate('caches.keys()')
        with open(os.path.join(ROOT, 'app', 'sw.js'), encoding='utf-8') as file:
            current_cache = re.search(r"var CACHE = '([^']+)'", file.read()).group(1)
        chk(cache_names == [current_cache], 'C3 atualizou o cache: %s' % cache_names)
        chk(page.evaluate("JSON.parse(localStorage.getItem('forja.v1')).logs") == before and before,
            'C3 dados mantidos depois de atualizar')
        server.shutdown()
        server.server_close()
        context.set_offline(True)
        page.reload()
        page.wait_for_selector('.tab-bar')
        page.click('.tab-bar button[data-view=sobre]')
        wait(page)
        chk(page.locator('.rank-badge').count() > 17, 'C2 sem internet o app abre completo')
        context.close()

    chk(not ERRORS, 'sem erros de console: %s' % ERRORS)
    browser.close()

print('\n%d falha(s)' % len(FAILS))
sys.exit(1 if FAILS else 0)
