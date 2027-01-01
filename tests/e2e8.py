"""Rodada 2: patentes, aba Sobre, estado vazio, wizard e proteção dos dados. Servidor em 127.0.0.1:8140."""
import json, os, re, sys
from playwright.sync_api import sync_playwright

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

    def open_app(viewport=(390, 844), reduced_motion=None, stored=None):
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
        chk('foguinho' in page.inner_text('[data-about=streak]'), 'S2 explicação do foguinho')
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
    today_text = page.inner_text('#app')
    chk('Nenhum treino planejado' in today_text.replace('NENHUM TREINO PLANEJADO', 'Nenhum treino planejado')
        and page.locator('[data-action=nav][data-view=plano].button').count() == 1
        and 'Nenhum hábito ligado' in today_text, 'E4 Hoje vazio com atalhos')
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
            opener = '[data-action=openSheet][data-sheet=%s], [data-action=new%s]' % (sheet, sheet[0].upper() + sheet[1:])
            if page.locator(opener).count():
                page.locator(opener).first.click()
                wait(page)
                bad_texts(page, 'folha ' + sheet)
                page.keyboard.press('Escape')
                wait(page)
    chk(run(page, 'return F.totalXP(S)') == 0, 'E3 estado vazio: XP 0')

    # E7: treino A sem exercícios no dia
    tab(page, 0)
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

    chk(not ERRORS, 'sem erros de console: %s' % ERRORS)
    browser.close()

print('\n%d falha(s)' % len(FAILS))
sys.exit(1 if FAILS else 0)
