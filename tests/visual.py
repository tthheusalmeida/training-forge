"""Trava de pixel do refactor.

Capturar:  python tests/visual.py --app <pasta do app> --out <pasta das imagens>
Comparar:  python tests/visual.py --compare <pasta A> <pasta B>

As imagens dependem da máquina: gere as duas pastas no mesmo computador (a base com
`git archive <commit> app`). Os seletores têm dois dialetos porque o refactor renomeou o DOM.
"""
import argparse, functools, http.server, json, os, sys, threading

HERE = os.path.dirname(os.path.abspath(__file__))
FIXTURES = os.path.join(HERE, 'fixtures')
CHROME = os.environ.get('FORJA_CHROME', '/usr/bin/google-chrome')
NOW = '2027-01-01T10:00:00-03:00'   # sexta-feira: treino C
WIDTHS = (390, 320)

# seletor antigo (até o commit base); os nomes novos entram em DIALECTS['new']
DIALECTS = {
    'old': {
        'action': 'data-a', 'sheet_attr': 'data-t', 'key': 'data-k', 'delta': 'data-d', 'index': 'data-i',
        'screen': '.screen', 'set': '.set', 'done_toggle': '.hdone', 'habit_main': '.hmain', 'row': '.hrow',
        'level_up': '.levelup', 'exercise_rows': '.exrow',
        'tab_bar': '.tabbar', 'sheet_box': '.sheet',
        'actions': {}, 'sheets': {},
    },
    'new': {
        'action': 'data-action', 'sheet_attr': 'data-sheet', 'key': 'data-key', 'delta': 'data-delta',
        'index': 'data-index', 'screen': '.screen', 'set': '.set', 'done_toggle': '.habit-done',
        'habit_main': '.habit-main', 'row': '.habit-row', 'level_up': '.level-up', 'exercise_rows': '.exercise-row',
        'tab_bar': '.tab-bar', 'sheet_box': '.sheet',
        'actions': {
            'day': 'changeDay',
            'ptab2': 'selectProgressTab',
            'pper': 'selectProgressPeriod',
            'bser': 'selectBodySeries',
            'sheet': 'openSheet',
            'heatMonth': 'showMonthCalendar',
            'ptab': 'selectPlanTab',
            'actNew': 'newActivity',
            'hdefNew': 'newHabitDefinition',
            'hdefSave': 'saveHabitDefinition',
            'importGo': 'confirmImport',
            'lvlClose': 'closeLevelUp',
        },
        'sheets': {
            'exhist': 'exerciseHistory',
            'hist': 'history',
            'dow': 'weekday',
            'wname': 'workoutName',
            'ex': 'exercise',
            'exnew': 'exerciseNew',
            'exdel': 'exerciseDelete',
            'how': 'howItWorks',
            'rem': 'reminder',
            'act': 'activity',
            'bkptext': 'backupText',
            'actdel': 'activityDelete',
            'hdef': 'habitDefinition',
            'hdefdel': 'habitDefinitionDelete',
            'wk': 'workoutOfDay',
        },
    },
}


def dialect_of(app_dir):
    with open(os.path.join(app_dir, 'app.js'), encoding='utf-8') as file:
        return 'new' if 'data-action' in file.read() else 'old'


class Page:
    def __init__(self, page, dialect):
        self.page = page
        self.names = DIALECTS[dialect]

    def action(self, name, extra=''):
        name = self.names['actions'].get(name, name)
        return '[%s="%s"]%s' % (self.names['action'], name, extra)

    def attr(self, kind, value):
        if kind == 'sheet_attr':
            value = self.names['sheets'].get(value, value)
        return '[%s="%s"]' % (self.names[kind], value)

    def click(self, selector):
        self.page.click(selector)
        self.page.wait_for_timeout(120)

    def tab(self, index):
        self.click(self.names['tab_bar'] + ' button >> nth=%d' % index)

    def open_sheet(self, sheet, extra=''):
        self.click(self.action('sheet', self.attr('sheet_attr', sheet) + extra) + ' >> nth=0')

    def close_sheet(self):
        self.page.keyboard.press('Escape')
        self.page.wait_for_timeout(250)


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *arguments):
        pass


def serve(directory):
    handler = functools.partial(Quiet, directory=directory)
    server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return server


def read_fixture(name):
    with open(os.path.join(FIXTURES, name), encoding='utf-8') as file:
        return file.read()


def near_level_state():
    # 12 séries feitas ontem = 600 XP; a próxima série sobe para o nível 2
    four = [{'r': 5, 'l': 40}] * 4
    return json.dumps({'v': 2, 'settings': {'start': '2026-12-28'},
                       'logs': {'2026-12-31': {'sets': {'a1': four, 'a2': four, 'a3': four}}}})


def capture(app_dir, out_dir):
    from playwright.sync_api import sync_playwright
    from seed import skip_onboarding
    os.makedirs(out_dir, exist_ok=True)
    dialect = dialect_of(app_dir)
    server = serve(os.path.abspath(app_dir))
    url = 'http://127.0.0.1:%d/index.html' % server.server_address[1]
    errors = []
    states = {'empty': None, 'demo': read_fixture('visual-demo.json'), 'v1': read_fixture('v1-backup.json')}

    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=CHROME, args=[
            '--no-sandbox', '--font-render-hinting=none', '--disable-lcd-antialiasing', '--disable-gpu',
            '--disable-partial-raster', '--disable-skia-runtime-opts', '--force-color-profile=srgb'])

        def open_app(width, stored):
            height = 844 if width == 390 else 640
            context = browser.new_context(viewport={'width': width, 'height': height}, locale='pt-BR',
                                          timezone_id='America/Sao_Paulo', reduced_motion='reduce',
                                          service_workers='block')
            page = context.new_page()
            page.on('pageerror', lambda error: errors.append(str(error)))
            page.on('console', lambda message: errors.append(message.text) if message.type == 'error' else None)
            page.clock.set_fixed_time(NOW)
            if stored is not None:
                page.add_init_script("if(!sessionStorage.getItem('seeded')){localStorage.setItem('forja.v1',%s);"
                                     "sessionStorage.setItem('seeded','1')}" % json.dumps(stored))
            skip_onboarding(page)
            page.goto(url)
            page.wait_for_selector('.screen')
            page.evaluate('document.fonts.ready.then(() => 1)')
            page.wait_for_timeout(200)
            return context, Page(page, dialect)

        def shot(app, name, full=True):
            app.page.evaluate('document.fonts.ready.then(() => 1)')
            app.page.mouse.move(0, 0)
            # dois quadros para o desenho assentar antes da captura
            app.page.evaluate('new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))')
            app.page.wait_for_timeout(60)
            app.page.screenshot(path=os.path.join(out_dir, name + '.png'), full_page=full)

        def sheet_shot(app, name):
            shot(app, name, full=False)
            app.page.evaluate("document.querySelector('.sheet').scrollTop = 99999")
            app.page.wait_for_timeout(80)
            shot(app, name + '-end', full=False)

        for width in WIDTHS:
            for state_name, stored in states.items():
                prefix = '%d-%s' % (width, state_name)
                context, app = open_app(width, stored)
                page = app.page

                # ----- Hoje
                shot(app, prefix + '-today')
                shot(app, prefix + '-today-view', full=False)
                for day in range(1, 7):
                    app.click(app.action('day', app.attr('delta', '-1')))
                    if day in (1, 2, 5, 6):
                        shot(app, '%s-past-%d' % (prefix, day))
                app.click(app.action('goToday'))

                # ----- Progresso
                app.tab(1)
                for section in ('resumo', 'corpo', 'forca', 'rotina'):
                    app.click(app.action('ptab2', app.attr('key', section)))
                    if section == 'resumo':
                        shot(app, prefix + '-progress-resumo')
                        continue
                    for period in ('4s', '3m', 'tudo'):
                        app.click(app.action('pper', app.attr('key', period)))
                        shot(app, '%s-progress-%s-%s' % (prefix, section, period))
                    if section == 'corpo':
                        for series in ('bf', 'waist', 'kg'):
                            app.click(app.action('bser', app.attr('key', series)))
                            shot(app, '%s-progress-corpo-series-%s' % (prefix, series))
                    if section == 'forca' and page.locator(app.action('sheet', app.attr('sheet_attr', 'exhist'))).count():
                        app.open_sheet('exhist')
                        sheet_shot(app, prefix + '-sheet-exhist')
                        app.close_sheet()
                    if section == 'rotina':
                        if page.locator(app.action('heatMonth')).count():
                            app.click(app.action('heatMonth'))
                            shot(app, prefix + '-progress-month')
                        if page.locator(app.action('sheet', app.attr('sheet_attr', 'hist'))).count():
                            app.open_sheet('hist')
                            sheet_shot(app, prefix + '-sheet-hist')
                            app.close_sheet()

                # ----- Plano
                app.tab(2)
                for plan in ('A', 'B', 'C', 'R'):
                    app.click(app.action('ptab', app.attr('key', plan)))
                    shot(app, '%s-plan-%s' % (prefix, plan))
                app.click(app.action('ptab', app.attr('key', 'A')))
                for sheet in ('dow', 'wname', 'ex', 'exnew'):
                    app.open_sheet(sheet)
                    sheet_shot(app, '%s-sheet-%s' % (prefix, sheet))
                    app.close_sheet()
                app.open_sheet('ex')
                app.open_sheet('exdel')
                sheet_shot(app, prefix + '-sheet-exdel')
                app.close_sheet()

                # ----- Ajustes
                app.tab(3)
                shot(app, prefix + '-settings')
                for sheet in ('how', 'rem', 'act', 'demo', 'wipe', 'bkptext'):
                    # "como funciona" virou a aba Sobre: só existe em versões antigas
                    if not page.locator(app.action('sheet', app.attr('sheet_attr', sheet))).count():
                        continue
                    app.open_sheet(sheet)
                    sheet_shot(app, '%s-sheet-%s' % (prefix, sheet))
                    app.close_sheet()
                app.open_sheet('act')
                app.open_sheet('actdel')
                sheet_shot(app, prefix + '-sheet-actdel')
                app.close_sheet()
                app.click(app.action('actNew'))
                sheet_shot(app, prefix + '-sheet-act-new')
                app.close_sheet()
                app.click(app.action('hdefNew'))
                sheet_shot(app, prefix + '-sheet-hdef-new')
                page.fill('.sheet input', 'Creatina')
                app.click(app.action('hdefSave'))
                shot(app, prefix + '-settings-habit')
                app.open_sheet('hdef')
                sheet_shot(app, prefix + '-sheet-hdef')
                app.open_sheet('hdefdel')
                sheet_shot(app, prefix + '-sheet-hdefdel')
                app.close_sheet()
                page.set_input_files('input[type=file]', {'name': 'bom.json', 'mimeType': 'application/json',
                                                          'buffer': read_fixture('v1-backup.json').encode('utf-8')})
                page.wait_for_selector('.sheet')
                sheet_shot(app, prefix + '-sheet-import')
                app.click(app.action('importGo'))
                app.tab(3)
                # a cópia anterior só existe quando havia registros; o estado vazio ganha uma à força
                page.evaluate("if(!localStorage.getItem('forja.v1.prev'))"
                              "{localStorage.setItem('forja.v1.prev', localStorage.getItem('forja.v1'))}")
                app.tab(0)
                app.tab(3)
                app.open_sheet('restore')
                sheet_shot(app, prefix + '-sheet-restore')
                app.close_sheet()
                page.set_input_files('input[type=file]', {'name': 'ruim.json', 'mimeType': 'application/json',
                                                          'buffer': b'{"a":1}'})
                page.wait_for_selector('.sheet')
                sheet_shot(app, prefix + '-sheet-import-error')
                app.close_sheet()
                context.close()

                # ----- sheets de Hoje (contexto novo, sem as alterações acima)
                context, app = open_app(width, stored)
                page = app.page
                for habit in ('water', 'steps'):
                    app.click('%s%s %s' % (app.names['row'], app.attr('key', habit), app.names['habit_main']))
                    sheet_shot(app, '%s-sheet-habit-%s' % (prefix, habit))
                    app.close_sheet()
                app.open_sheet('weight')
                sheet_shot(app, prefix + '-sheet-weight')
                app.close_sheet()
                app.open_sheet('wk')
                sheet_shot(app, prefix + '-sheet-workout')
                app.close_sheet()
                app.click(app.names['set'] + ' >> nth=0')
                page.wait_for_timeout(600)
                shot(app, prefix + '-today-set-done')
                if page.locator(app.names['level_up']).count():
                    app.click(app.action('lvlClose'))
                app.click(app.names['set'] + ' >> nth=0')
                sheet_shot(app, prefix + '-sheet-set')
                app.close_sheet()
                app.click(app.names['done_toggle'] + app.attr('key', 'ice'))
                shot(app, prefix + '-today-habit-done')
                context.close()

            # ----- overlay de nível
            context, app = open_app(width, near_level_state())
            app.click(app.names['set'] + ' >> nth=0')
            app.page.wait_for_selector(app.names['level_up'])
            app.page.wait_for_timeout(1300)
            shot(app, '%d-level-up' % width, full=False)
            context.close()
        browser.close()
    server.shutdown()
    count = len([name for name in os.listdir(out_dir) if name.endswith('.png')])
    print('%d capturas em %s (dialeto %s)' % (count, out_dir, dialect))
    if errors:
        print('ERROS no console:', errors[:10])
        return 1
    return 0


def compare(first, second):
    from PIL import Image, ImageChops
    first_names = {name for name in os.listdir(first) if name.endswith('.png')}
    second_names = {name for name in os.listdir(second) if name.endswith('.png')}
    problems = ['só em %s: %s' % (first, name) for name in sorted(first_names - second_names)]
    problems += ['só em %s: %s' % (second, name) for name in sorted(second_names - first_names)]
    for name in sorted(first_names & second_names):
        one = Image.open(os.path.join(first, name)).convert('RGB')
        two = Image.open(os.path.join(second, name)).convert('RGB')
        if one.size != two.size:
            problems.append('%s: tamanho %s x %s' % (name, one.size, two.size))
            continue
        box = ImageChops.difference(one, two).getbbox()
        if box:
            problems.append('%s: pixels diferentes em %s' % (name, box))
    for problem in problems:
        print(problem)
    print('%d imagens comparadas, %d diferença(s)' % (len(first_names & second_names), len(problems)))
    return 1 if problems or not first_names else 0


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--app')
    parser.add_argument('--out')
    parser.add_argument('--compare', nargs=2)
    options = parser.parse_args()
    if options.compare:
        return compare(*options.compare)
    if not (options.app and options.out):
        parser.error('use --app e --out, ou --compare A B')
    return capture(options.app, options.out)


if __name__ == '__main__':
    sys.exit(main())
