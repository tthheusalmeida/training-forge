"""Critérios de aceitação das atividades/hábitos configuráveis (C1..C24). Servidor em 127.0.0.1:8126."""
import os, tempfile
CHROME = os.environ.get('FORJA_CHROME', '/usr/bin/google-chrome')
TMP = tempfile.gettempdir()
import json, os, re, subprocess, sys
from playwright.sync_api import sync_playwright
from seed import skip_onboarding, open_settings_cards, start_on_habits, show_section, HABITS_SECTION, WORKOUT_SECTION

URL = 'http://127.0.0.1:8126/'
HERE = os.path.dirname(os.path.abspath(__file__))
APP = os.path.join(HERE, '..', 'app')
R = {}
def chk(n, cond, msg):
    R.setdefault(n, []).append((bool(cond), msg))
    print(('OK  ' if cond else 'FAIL'), 'C%d' % n, msg)

TUE = '2027-01-05T10:00:00-03:00'
MON = '2027-01-04T10:00:00-03:00'
NOTIF_INIT = """window.__notifs=[];(function(){function F(t,o){window.__notifs.push(t)}F.permission='granted';F.requestPermission=function(){return Promise.resolve('granted')};window.Notification=F;if(window.ServiceWorkerRegistration)ServiceWorkerRegistration.prototype.showNotification=function(t,o){window.__notifs.push(t);return Promise.resolve()}})();"""
IGN = ('fonts.g',)

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])

    def newpage(clock=TUE, init=None, vp=(390, 844), perms=None):
        ctx = b.new_context(viewport={'width': vp[0], 'height': vp[1]}, locale='pt-BR', timezone_id='America/Sao_Paulo', accept_downloads=True, permissions=perms or [])
        pg = ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
        pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' and not any(i in m.text for i in IGN) else None)
        if clock: pg.clock.install(time=clock)
        if init: pg.add_init_script(init)
        skip_onboarding(pg); open_settings_cards(pg); start_on_habits(pg)
        pg.goto(URL); pg.wait_for_selector('.screen'); pg.wait_for_timeout(300)
        return ctx, pg, errs

    def tab(pg, i): pg.click('.tab-bar button >> nth=%d' % i); pg.wait_for_timeout(250)
    def txt(pg): return pg.inner_text('#app')
    def st(pg, expr): return pg.evaluate('(function(){var S=window.__forja.state,F=window.Forja;return ' + expr + '})()')
    def new_act(pg, name, days, time=None, end=None, lead=None, xp=None, remind=None, streak=None, icon=None):
        tab(pg, 3); pg.click('[data-action=newActivity]'); pg.wait_for_selector('#activity-name')
        pg.fill('#activity-name', name)
        for d in days: pg.click('[data-action=toggleActivityDay][data-weekday="%d"]' % d)
        if time is not None: pg.fill('#activity-time', time)
        if end is not None: pg.fill('#activity-end', end)
        if lead is not None: pg.fill('#activity-lead', str(lead))
        if xp is not None: pg.fill('#activity-xp', str(xp))
        if icon: pg.click('[data-action=chooseActivityIcon][data-icon=%s]' % icon)
        if remind is False: pg.click('[data-field=remind]')
        if streak: pg.click('[data-field=streak]')
        pg.click('[data-action=saveActivity]'); pg.wait_for_timeout(300)
    def edit_act(pg, aid):
        tab(pg, 3); pg.click('[data-action=openSheet][data-sheet=activity][data-id="%s"]' % aid); pg.wait_for_selector('#activity-name')
    def ics(pg):
        tab(pg, 3)
        with pg.expect_download() as d: pg.click('[data-action=exportCalendar]')
        t = open(d.value.path(), newline='').read()
        return t
    def events(t):
        un = t.replace('\r\n ', '')
        return {re.search(r'UID:(.*)', e).group(1).strip(): e for e in un.split('BEGIN:VEVENT')[1:]}

    # ---------- C1
    ctx, pg, errs = newpage()
    r = pg.inner_text('.habit-row[data-key=fight]')
    chk(1, 'LUTA' in r.upper() and '19h30' in r and '+250' in r, 'Hoje (terça) mostra Luta 19h30 +250 XP: ' + r.replace('\n', ' '))
    chk(1, 'M7 11V8' in pg.inner_html('.habit-row[data-key=fight] .icon-box'), 'ícone de luva')
    tab(pg, 3); t = txt(pg)
    chk(1, re.search(r'LUTA\s+TER, QUI • 19:30 • aviso 45 min • 250 XP', t), 'Ajustes lista Luta (ter, qui, 19:30, aviso 45, 250 XP)')
    chk(1, not errs, 'sem erros ' + str(errs)); ctx.close()

    # ---------- C2 / C22 (acessibilidade da sheet)
    ctx, pg, errs = newpage()
    tab(pg, 3); pg.click('[data-action=newActivity]'); pg.wait_for_selector('#activity-name')
    chk(2, pg.locator('[data-action=chooseActivityIcon]').count() >= 8, 'ícones: %d' % pg.locator('[data-action=chooseActivityIcon]').count())
    chk(2, all(pg.locator(s).count() == 1 for s in ('#activity-name', '#activity-time', '#activity-end', '#activity-lead', '#activity-xp', '[data-field=remind]', '[data-field=streak]')) and pg.locator('[data-action=toggleActivityDay]').count() == 7, 'campos do formulário')
    n0 = st(pg, 'S.settings.activities.length')
    pg.click('[data-action=saveActivity]'); pg.wait_for_timeout(200)
    err = pg.inner_text('#activity-error')
    chk(2, err.strip() != '' and pg.get_attribute('#activity-error', 'role') == 'alert' and st(pg, 'S.settings.activities.length') == n0, 'salvar sem nome: "%s"' % err)
    chk(22, pg.evaluate("document.activeElement.id") == 'activity-name', 'foco inicial no nome')
    chk(22, pg.evaluate("Array.from(document.querySelectorAll('.sheet input')).every(i=>i.labels.length>0)"), 'todos os inputs têm label')
    chk(22, pg.evaluate("Array.from(document.querySelectorAll('[data-action=toggleActivityDay]')).every(b=>b.hasAttribute('aria-pressed'))"), 'dias com aria-pressed')
    inside = True
    for i in range(70):
        pg.keyboard.press('Tab')
        if not pg.evaluate("!!document.activeElement.closest('.sheet')"): inside = False; break
    chk(22, inside, 'Tab fica preso na sheet (70 Tabs)')
    inside = True
    for i in range(70):
        pg.keyboard.press('Shift+Tab')
        if not pg.evaluate("!!document.activeElement.closest('.sheet')"): inside = False; break
    chk(22, inside, 'Shift+Tab fica preso')
    pg.keyboard.press('Escape'); pg.wait_for_timeout(400)
    chk(22, pg.locator('.sheet').count() == 0, 'Esc fecha a sheet')
    chk(22, not errs, 'sem erros de console ' + str(errs)); ctx.close()

    # ---------- C3 / C4 / C5 / C6 / C21
    ctx, pg, errs = newpage()
    new_act(pg, 'Natação', [2], time='07:00', xp=200)
    a = st(pg, 'S.settings.activities[1]')
    chk(3, a['name'] == 'Natação' and a['streak'] is False and a['xp'] == 200, 'Natação criada com streak:false')
    tab(pg, 0)
    names = pg.eval_on_selector_all('.habit-row[data-key^=a] .habit-name, .habit-row[data-key=fight] .habit-name', 'els=>els.map(e=>e.innerText)')
    chk(3, names[:2] == ['NATAÇÃO', 'LUTA'] or [n.upper() for n in names][:2] == ['NATAÇÃO', 'LUTA'], 'ordem por horário: %s' % names)
    chk(3, '07h00' in pg.inner_text('.habit-row[data-key="%s"]' % a['id']), 'mostra 07h00')
    pg.click('.habit-done[data-key="%s"]' % a['id']); pg.wait_for_timeout(300)
    chk(3, '+200 XP no dia' in pg.inner_text('.date-bar'), 'marcar soma 200')
    pg.click('.habit-done[data-key="%s"]' % a['id']); pg.wait_for_timeout(300)
    chk(3, '+0 XP no dia' in pg.inner_text('.date-bar'), 'desmarcar devolve 200')
    # C4 grep
    bad = ['Treino de luta', '(terça/quinta)', 'FORÇA E LUTA', 'Luta: à noite', '3 FORÇA + 2 CORRIDA + LUTA']
    app_files = [os.path.join(folder, name) for folder, _, names in os.walk(APP) for name in names if name.endswith(('.js', '.html'))]
    src = ''.join(open(path, encoding='utf-8').read() for path in app_files)
    chk(4, not [x for x in bad if x in src], 'nenhum texto fixo de luta no código')
    edit_act(pg, 'fight'); pg.fill('#activity-name', 'Jiu-jitsu'); pg.click('[data-action=chooseActivityIcon][data-icon=swords]'); pg.click('[data-action=saveActivity]'); pg.wait_for_timeout(300)
    tab(pg, 0); t0 = txt(pg)
    alltxt = [t0]
    chk(4, 'Jiu-jitsu' in t0 or 'JIU-JITSU' in t0.upper(), 'Hoje mostra novo nome')
    for i in (1, 2, 3):
        tab(pg, i); alltxt.append(txt(pg))
    tab(pg, 0); pg.click('.habit-done[data-key=ice]'); pg.wait_for_timeout(300)   # o botão de histórico só aparece com algum registro
    tab(pg, 1); pg.click('[data-action=selectProgressTab][data-key=rotina]'); pg.click('[data-action=openSheet][data-sheet=history]'); pg.wait_for_selector('.sheet'); alltxt.append(pg.inner_text('.sheet')); pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
    chk(4, not any(re.search(r'\bluta\b', x, re.I) for x in alltxt), 'nenhuma aba/Histórico mostra "Luta" após renomear')
    chk(4, 'M14.5 17.5' in pg.evaluate("(function(){window.__forja.setView('hoje');return document.querySelector('.habit-row[data-key=fight] .icon-box').innerHTML})()"), 'ícone trocado para espadas')
    # C21 plano
    tab(pg, 2); plan = txt(pg).upper()
    chk(21, all(x in plan for x in ('3 FORÇA + 2 CORRIDA', 'NATAÇÃO', 'JIU-JITSU')), 'resumo do Plano derivado')
    pg.click('[data-action=selectPlanTab][data-key=R]'); pg.wait_for_timeout(200)
    chk(21, 'Terça e quinta' not in txt(pg), 'sem "Terça e quinta" fixo')
    pg.click('[data-action=selectPlanTab][data-key=A]')
    ctx.close()

    # C5
    ctx, pg, errs = newpage()
    pg.click('.habit-done[data-key=fight]'); pg.wait_for_timeout(300)
    xp0 = st(pg, 'F.totalXP(S)'); lv0 = st(pg, 'F.levelInfo(F.totalXP(S)).level')
    chk(5, xp0 == 250, 'Luta marcada: 250 XP')
    edit_act(pg, 'fight'); pg.click('[data-action=openSheet][data-sheet=activityDelete]'); pg.click('[data-action=confirmDeleteActivity]'); pg.wait_for_timeout(300)
    chk(5, st(pg, 'S.settings.activities.length') == 0, 'atividade removida')
    chk(5, st(pg, 'F.totalXP(S)') == xp0 and st(pg, 'F.levelInfo(F.totalXP(S)).level') == lv0, 'XP e nível iguais após remover')
    tab(pg, 1); pg.click('[data-action=selectProgressTab][data-key=rotina]'); pg.click('[data-action=openSheet][data-sheet=history]'); pg.wait_for_selector('.sheet')
    chk(5, 'Luta' in pg.inner_text('.sheet'), 'Histórico mantém "Luta" (nome congelado)')
    pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
    tab(pg, 2); chk(21, '3 FORÇA + 2 CORRIDA' in txt(pg).upper() and 'LUTA' not in txt(pg).upper(), 'sem atividades o resumo omite essa parte')
    ctx.close()

    # C6
    ctx, pg, errs = newpage()
    for i in range(7): pg.click('[data-action=changeDay][data-delta="-1"]'); pg.wait_for_timeout(60)
    pg.click('.habit-done[data-key=fight]'); pg.wait_for_timeout(300)
    chk(6, st(pg, 'F.totalXP(S)') == 250, 'dia passado marcado com 250')
    edit_act(pg, 'fight'); pg.fill('#activity-xp', '100'); pg.click('[data-action=saveActivity]'); pg.wait_for_timeout(300)
    chk(6, st(pg, 'F.totalXP(S)') == 250, 'mudar XP para 100 não altera dia marcado')
    tab(pg, 0); pg.click('[data-action=goToday]') if pg.locator('[data-action=goToday]').count() else None
    pg.wait_for_timeout(200); pg.click('.habit-done[data-key=fight]'); pg.wait_for_timeout(300)
    chk(6, st(pg, 'F.totalXP(S)') == 350, 'novo dia usa 100')
    ctx.close()

    # C7 / C8 / C9 (migração v1)
    fx = open(os.path.join(HERE, 'fixtures', 'v1-backup.json')).read()
    ctx, pg, errs = newpage(clock=None)
    tab(pg, 3); pg.set_input_files('#import-file', os.path.join(HERE, 'fixtures', 'v1-backup.json')); pg.wait_for_selector('.sheet'); pg.click('[data-action=confirmImport]'); pg.wait_for_timeout(500)
    chk(7, st(pg, 'F.totalXP(S)') == 40930, 'XP idêntico ao app antigo (40.930): %s' % st(pg, 'F.totalXP(S)'))
    chk(7, st(pg, 'Object.keys(S.logs).filter(d=>S.logs[d].acts&&S.logs[d].acts.fight&&S.logs[d].acts.fight.done).length') == 14, '14 dias com acts.fight')
    chk(7, st(pg, 'S.v') == 2, 'estado v2')
    chk(7, st(pg, "JSON.stringify(F.migrate(JSON.parse(JSON.stringify(S)),F.toIsoDate(new Date())))===JSON.stringify(S)"), 'migrate(migrate(x)) == migrate(x)')
    tab(pg, 3)
    with pg.expect_download() as d: pg.click('[data-action=exportBackup]')
    chk(7, json.load(open(d.value.path()))['v'] == 2, 'export com v:2')
    chk(8, st(pg, "S.logs['2026-12-30'].actOn") == ['fight'] and st(pg, "!(S.logs['2026-12-30'].acts&&S.logs['2026-12-30'].acts.fight)"), 'fightOn -> actOn sem XP')
    chk(8, st(pg, "S.settings.schedHist.every(h=>h.acts&&!h.fight)") and st(pg, "S.settings.schedHist[1].acts.fight.join()") == '4', 'schedHist.fight -> acts.fight')
    chk(8, st(pg, "F.streak(S,'2026-12-31')") == 18, 'sequência inalterada (18)')
    ctx.close()
    ctx, pg, errs = newpage(clock=None, init="if(!localStorage.getItem('forja.v1')){localStorage.setItem('forja.v1'," + json.dumps(fx) + ")}")
    chk(9, pg.evaluate("localStorage.getItem('forja.v1.prev')") == fx, 'prev contém o texto v1 exato (antes do save)')
    pg.click('.habit-done[data-key=ice]'); pg.wait_for_timeout(400)
    chk(9, json.loads(pg.evaluate("localStorage.getItem('forja.v1')"))['v'] == 2 and pg.evaluate("localStorage.getItem('forja.v1.prev')") == fx, 'primeiro save grava v2 e preserva prev')
    tab(pg, 3); pg.click('[data-action=openSheet][data-sheet=restore]'); pg.click('[data-action=confirmRestore]'); pg.wait_for_timeout(400)
    chk(9, st(pg, 'F.totalXP(S)') == 40930 and pg.locator('.screen').count() == 1, 'restaurar volta ao v1 (migrado) e o app carrega')
    chk(9, not errs, 'sem erros ' + str(errs)); ctx.close()

    # C10 / C11
    ctx, pg, errs = newpage()
    pg.click('[data-action=changeDay][data-delta="-1"]')
    for k in ('water', 'protein', 'sleep', 'steps', 'ice'):
        pg.click('.habit-done[data-key=%s]' % k); pg.wait_for_timeout(120)
    pg.click('[data-action=goToday]'); pg.wait_for_timeout(200)
    tab(pg, 3)
    for k in ('steps', 'ice'): pg.click('[data-action=toggleHabitDefinition][data-id=%s]' % k); pg.wait_for_timeout(150)
    tab(pg, 0)
    rows = pg.eval_on_selector_all('.habit-row', 'els=>els.map(e=>e.dataset.key)')
    chk(10, 'steps' not in rows and 'ice' not in rows and all(k in rows for k in ('water', 'protein', 'sleep')), 'Hoje sem Passos/Banho gelado: %s' % rows)
    chk(10, '0/3' in pg.inner_text(HABITS_SECTION) or '3/3' in pg.inner_text(HABITS_SECTION), 'seção Hábitos conta 3: ' + pg.inner_text(HABITS_SECTION))
    for k in ('water', 'protein', 'sleep'): pg.click('.habit-done[data-key=%s]' % k); pg.wait_for_timeout(120)
    chk(10, 'bônus +100' in pg.inner_text('#day-habits'), 'bônus exige os 3')
    pg.click('[data-action=changeDay][data-delta="-1"]'); pg.wait_for_timeout(200)
    ft = pg.inner_text(HABITS_SECTION) + pg.inner_text('#day-habits')
    chk(10, '5/5' in ft and 'bônus +100' in ft, 'dia passado mantém 5/5 (snap.act)')
    pg.click('[data-action=goToday]'); pg.wait_for_timeout(200)
    tab(pg, 3); pg.click('[data-action=newHabitDefinition]'); pg.wait_for_selector('#habit-name'); pg.fill('#habit-name', 'Creatina'); pg.click('[data-action=saveHabitDefinition]'); pg.wait_for_timeout(300)
    hid = st(pg, "S.settings.habitDefs.filter(h=>h.type==='bool')[0].id")
    tab(pg, 0); xb = st(pg, 'F.totalXP(S)')
    pg.click('.habit-done[data-key="%s"]' % hid); pg.wait_for_timeout(300)
    chk(11, st(pg, 'F.totalXP(S)') - xb >= 30, 'Creatina soma 30 XP (+bônus se fechar todos)')
    pg.click('[data-action=changeDay][data-delta="-1"]'); pg.wait_for_timeout(200); pg.click('.habit-done[data-key="%s"]' % hid); pg.wait_for_timeout(300)
    ypast = st(pg, "F.dayBreakdown(S,F.addDays(F.toIsoDate(new Date()),-1)).total")
    tab(pg, 1); pg.click('[data-action=selectProgressTab][data-key=rotina]'); pg.click('[data-action=openSheet][data-sheet=history]'); pg.wait_for_selector('.sheet')
    chk(11, 'Creatina' in pg.inner_text('.sheet'), 'aparece no Histórico')
    pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
    tab(pg, 3); pg.click('[data-action=openSheet][data-sheet=habitDefinition][data-id="%s"]' % hid); pg.fill('#habit-name', 'Creatina 5g'); pg.click('[data-action=saveHabitDefinition]'); pg.wait_for_timeout(300)
    chk(11, 'CREATINA 5G' in txt(pg).upper(), 'renomeado')
    pg.click('[data-action=openSheet][data-sheet=habitDefinition][data-id="%s"]' % hid); pg.click('[data-action=openSheet][data-sheet=habitDefinitionDelete]'); pg.click('[data-action=confirmDeleteHabitDefinition]'); pg.wait_for_timeout(300)
    chk(11, st(pg, "S.settings.habitDefs.every(h=>h.id!=='%s')" % hid) and st(pg, "F.dayBreakdown(S,F.addDays(F.toIsoDate(new Date()),-1)).total") == ypast, 'apagado; XP do dia passado preservado')
    ctx.close()

    # C12
    ctx, pg, errs = newpage()
    show_section(pg, WORKOUT_SECTION)
    chk(12, 'Início às 06h00' in pg.inner_text('.start-time'), 'Corrida do dia mostra horário: ' + pg.inner_text('.start-time'))
    tab(pg, 3); pg.click('[data-action=openSheet][data-sheet=reminder][data-id=run]'); pg.wait_for_selector('#reminder-time')
    chk(12, pg.locator('#reminder-lead').count() == 1 and pg.locator('[data-action=toggleReminderDay]').count() == 0, 'sheet da corrida: horário e aviso, sem seletor de dias')
    pg.fill('#reminder-time', '06:30'); pg.fill('#reminder-lead', '15'); pg.click('[data-action=saveReminder]'); pg.wait_for_timeout(300)
    tab(pg, 0)
    chk(12, 'Início às 06h30 • aviso 15 min antes' in pg.inner_text('.start-time'), 'horário e aviso editados')
    for dw in (2, 4):
        tab(pg, 2); pg.click('[data-action=openSheet][data-sheet=weekday][data-weekday="%d"]' % dw); pg.click('[data-action=setWeekdayWorkout][data-weekday="%d"][data-key=""]' % dw); pg.click('[data-action=closeSheet]'); pg.wait_for_timeout(300)
    tab(pg, 2)
    chk(12, pg.locator('[data-action=selectPlanTab][data-key=R]').count() == 0, 'aba Corrida some do Plano')
    tab(pg, 3)
    chk(12, pg.locator('[data-action=toggleReminder][data-id=run]').count() == 0, 'sem lembrete run em Ajustes')
    t2 = ics(pg)
    chk(12, 'forja-run@' not in t2 and 'forja-train@' in t2, '.ics sem evento de corrida')
    texts = []
    for i in (0, 1, 2, 3): tab(pg, i); texts.append(txt(pg))
    tab(pg, 0); show_section(pg, WORKOUT_SECTION); texts.append(txt(pg)); show_section(pg, HABITS_SECTION)
    chk(12, not any(re.search(r'corrida', x, re.I) for x in texts), 'nenhum texto "corrida" nas 4 abas sem dias R')
    ctx.close()

    # C13 (segunda)
    ctx, pg, errs = newpage(clock=MON)
    show_section(pg, WORKOUT_SECTION)
    chk(13, 'Início às 06h00' in pg.inner_text('.start-time'), 'Treino do dia mostra horário')
    t3 = events(ics(pg))['forja-train@forja.local']
    chk(13, 'BYDAY=MO,WE,FR' in t3 and 'T060000' in t3 and 'TRIGGER:-PT20M' in t3, 'ics train só A/B/C')
    ctx.close()

    # C14 / C15 / C18 (ics)
    ctx, pg, errs = newpage()
    edit_act(pg, 'fight'); pg.fill('#activity-time', '20:15'); pg.fill('#activity-lead', '30'); pg.click('[data-action=saveActivity]'); pg.wait_for_timeout(300)
    i1 = ics(pg); e1 = events(i1)['forja-fight@forja.local']
    i2 = ics(pg); e2 = events(i2)['forja-fight@forja.local']
    s1 = int(re.search(r'SEQUENCE:(\d+)', e1).group(1)); s2 = int(re.search(r'SEQUENCE:(\d+)', e2).group(1))
    chk(14, 'T201500' in e1 and 'BYDAY=TU,TH' in e1 and 'TRIGGER:-PT30M' in e1 and 'UID:forja-fight@forja.local' in e1, 'DTSTART T201500, BYDAY=TU,TH, TRIGGER -PT30M, UID estável')
    chk(14, s2 > s1, 'SEQUENCE cresce (%d -> %d)' % (s1, s2))
    new_act(pg, 'Yoga noturna', [1], time='22:00', end='00:30', lead=10)
    yid = st(pg, "S.settings.activities.filter(a=>a.name==='Yoga noturna')[0].id")
    chk(15, st(pg, "S.settings.activities.filter(a=>a.name==='Yoga noturna')[0].end") == '00:30', 'formulário aceita fim < início')
    ev = events(ics(pg))['forja-%s@forja.local' % yid]
    ds = re.search(r'DTSTART:(\d{8})T220000', ev).group(1); de = re.search(r'DTEND:(\d{8})T003000', ev)
    chk(15, de and int(de.group(1)) == int(ds) + 1 or (de and de.group(1)[4:6] != ds[4:6]), 'DTEND no dia seguinte (%s -> %s)' % (ds, de.group(1) if de else None))
    # C18
    new_act(pg, '<img src=x onerror=x=1>', [2], time='08:00')
    new_act(pg, 'A,B;C', [2], time='09:00')
    tab(pg, 0)
    chk(18, pg.locator('#app img').count() == 0 and pg.evaluate('window.x') is None, 'nome com HTML vira texto (Hoje)')
    tab(pg, 3); chk(18, pg.locator('#app img').count() == 0 and pg.evaluate('window.x') is None and '<IMG SRC=X ONERROR=X=1>' in txt(pg).upper(), 'texto em Ajustes')
    aid = st(pg, "S.settings.activities.filter(a=>a.name.indexOf('<img')===0)[0].id")
    chk(18, pg.get_attribute('[data-action=toggleActivity][data-id="%s"]' % aid, 'aria-label') == '<img src=x onerror=x=1>', 'aria-label com texto literal')
    tab(pg, 0); pg.click('.habit-done[data-key="%s"]' % aid); pg.wait_for_timeout(300)
    tab(pg, 1); pg.click('[data-action=selectProgressTab][data-key=rotina]'); pg.click('[data-action=openSheet][data-sheet=history]'); pg.wait_for_selector('.sheet')
    chk(18, pg.locator('.sheet img').count() == 0 and pg.evaluate('window.x') is None and '<IMG SRC=X ONERROR=X=1>' in pg.inner_text('.sheet').upper(), 'texto no Histórico')
    pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
    it = ics(pg); un = it.replace('\r\n ', '')
    chk(18, 'SUMMARY:Forja • A\\,B\\;C' in un, 'vírgula e ; escapados no .ics')
    chk(18, all(len(l.encode()) <= 75 for l in it.split('\r\n')), 'linhas <= 75 octetos')
    ctx.close()

    # C16 (320px)
    ctx, pg, errs = newpage(vp=(320, 568))
    new_act(pg, 'Bike', [2], time='07:00'); new_act(pg, 'Bola', [2], time='12:00')
    tab(pg, 0)
    order = pg.eval_on_selector_all('.habit-row', 'els=>els.map(e=>e.dataset.key)')
    acts = [k for k in order if k not in ('water', 'protein', 'sleep', 'steps', 'ice', 'weight')]
    nm = st(pg, 'S.settings.activities.map(a=>[a.id,a.time])')
    times = [dict(nm)[k] for k in acts]
    chk(16, len(acts) == 3 and times == sorted(times), 'três atividades ordenadas por horário: %s' % times)
    ok = True
    for i in range(4):
        tab(pg, i); w = pg.evaluate('document.documentElement.scrollWidth')
        if w > 320: ok = False; print('   scrollWidth', i, w)
    chk(16, ok, 'sem rolagem horizontal a 320px nas 4 abas')
    chk(16, not errs, 'sem erros ' + str(errs)); ctx.close()

    # C17
    ctx, pg, errs = newpage()
    for i in range(7): new_act(pg, 'Ativ %d' % i, [1], time='0%d:00' % (i + 1))
    chk(17, st(pg, 'S.settings.activities.length') == 8, '8 atividades criadas')
    tab(pg, 3); pg.click('[data-action=newActivity]'); pg.wait_for_selector('.sheet')
    chk(17, 'Limite' in pg.inner_text('.sheet') or 'LIMITE' in pg.inner_text('.sheet').upper() and pg.locator('#activity-name').count() == 0 and st(pg, 'S.settings.activities.length') == 8, 'a 9ª é bloqueada com mensagem')
    pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
    def mk(i, **kw):
        o = {'id': 'a%d' % i, 'name': 'N%d' % i, 'days': [1], 'time': '07:00', 'xp': 100, 'remind': {'on': True, 'lead': 10}}; o.update(kw); return o
    cases = {'nove': [mk(i) for i in range(9)], 'idrep': [mk(1), mk(1)], 'hora': [mk(1, time='25:99')], 'dias': [mk(1, days=[7])]}
    for nme, lst in cases.items():
        fp = os.path.join(TMP, 'imp_%s.json' % nme); json.dump({'settings': {'activities': lst}, 'logs': {}}, open(fp, 'w'))
        tab(pg, 3); pg.set_input_files('#import-file', fp); pg.wait_for_selector('.sheet'); t4 = pg.inner_text('.sheet')
        chk(17, 'Arquivo inválido' in t4 and pg.locator('[data-action=confirmImport]').count() == 0, 'import recusado (%s): %s' % (nme, t4.split('\n')[1][:60]))
        pg.click('[data-action=closeSheet]'); pg.wait_for_timeout(300)
    ctx.close()

    # C19 lembretes
    def scen(setup, clock='2027-01-05T18:00:00-03:00', init_extra=None, steps=(30, 20, 30)):
        c, g, e = newpage(clock=clock, init=NOTIF_INIT + (init_extra or ''), perms=['notifications'])
        g.evaluate("(function(){var s=__forja.state;s.settings.notif.on=true;s.settings.notif.items.forEach(function(i){i.on=false});" + setup + "})()")
        out = []
        for m in steps:
            g.clock.run_for(m * 60 * 1000); out.append(g.evaluate('window.__notifs.length'))
        titles = g.evaluate('window.__notifs'); c.close(); return out, titles
    o, tt = scen('')
    chk(19, o == [0, 1, 1] and tt == ['Forja • Luta'], 'dispara em 18:45 (início 19:30 − 45) uma só vez: %s %s' % (o, tt))
    o, tt = scen("s.settings.activities[0].on=false;")
    chk(19, o[-1] == 0, 'pausada não dispara')
    o, tt = scen("s.settings.activities=[];")
    chk(19, o[-1] == 0, 'removida não dispara')
    o, tt = scen('', clock='2027-01-06T18:00:00-03:00')
    chk(19, o[-1] == 0, 'fora dos dias (quarta) não dispara')
    v1 = json.loads(fx); [i.update(on=False) for i in v1['settings']['notif']['items'] if i['id'] != 'fight']
    [i.update(on=False) for i in v1['settings']['notif']['items'] if i['id'] == 'fight']; v1['settings']['notif']['on'] = True
    o, tt = scen('', init_extra="if(!localStorage.getItem('forja.v1')){localStorage.setItem('forja.v1'," + json.dumps(json.dumps(v1)) + ")}")
    chk(19, o[-1] == 0, 'item fight on:false migrado não dispara')
    o, tt = scen("s.settings.activities[0].remind.on=false;")
    chk(19, o[-1] == 0, 'aviso desligado não dispara')

    # C20: coberto em core.test.js ('sequência com atividades')
    chk(20, subprocess.run(['node', os.path.join(HERE, 'core.test.js')], capture_output=True, text=True).returncode == 0, 'core.test.js (inclui sequência com streak true/false/pausa) passa')

    # C23 persistência / export / offline
    ctx, pg, errs = newpage()
    new_act(pg, 'Remo', [3], time='07:30', xp=120)
    tab(pg, 3); pg.click('[data-action=newHabitDefinition]'); pg.wait_for_selector('#habit-name'); pg.fill('#habit-name', 'Alongar'); pg.click('[data-action=saveHabitDefinition]'); pg.wait_for_timeout(300)
    pg.reload(); pg.wait_for_selector('.screen'); pg.wait_for_timeout(300)
    chk(23, st(pg, "S.settings.activities.some(a=>a.name==='Remo')") and st(pg, "S.settings.habitDefs.some(h=>h.name==='Alongar')"), 'persistem após reload')
    tab(pg, 3)
    with pg.expect_download() as d: pg.click('[data-action=exportBackup]')
    path = d.value.path()
    pg.wait_for_function("navigator.serviceWorker.controller!==null", timeout=15000) if False else None
    pg.wait_for_timeout(1500)
    ctx2, pg2, errs2 = newpage(clock=None)
    tab(pg2, 3); pg2.set_input_files('#import-file', path); pg2.wait_for_selector('.sheet'); pg2.click('[data-action=confirmImport]'); pg2.wait_for_timeout(500)
    chk(23, st(pg2, "S.settings.activities.some(a=>a.name==='Remo')") and st(pg2, "S.settings.habitDefs.some(h=>h.name==='Alongar')"), 'export/import preserva')
    # offline
    pg2.wait_for_timeout(2000); pg2.evaluate("navigator.serviceWorker.ready.then(()=>1)")
    ctx2.set_offline(True); pg2.reload(); pg2.wait_for_selector('.screen'); pg2.wait_for_timeout(300)
    chk(23, st(pg2, "S.settings.activities.some(a=>a.name==='Remo')") and pg2.locator('.screen').count() == 1, 'carrega offline com os dados')
    chk(23, not errs and not errs2, 'sem erros de console ' + str(errs + errs2))
    ctx.close(); ctx2.close()

    # C24: demo
    ctx, pg, errs = newpage()
    tab(pg, 3); pg.click('[data-action=openSheet][data-sheet=demo]'); pg.click('[data-action=confirmDemo]'); pg.wait_for_timeout(500)
    chk(24, st(pg, 'S.v') == 2 and st(pg, 'S.settings.activities.length') == 1 and st(pg, 'S.settings.habitDefs.length') == 5 and st(pg, "Object.keys(S.logs).some(d=>S.logs[d].acts&&S.logs[d].acts.fight)"), 'demo gera atividades e hábitos do novo modelo')
    chk(24, not errs, 'sem erros ' + str(errs)); ctx.close()
    b.close()

bad = [(n, m) for n, l in R.items() for ok, m in l if not ok]
print('\nRESUMO: %d verificações, %d falhas' % (sum(len(l) for l in R.values()), len(bad)))
for n, m in bad: print('  FALHA C%d: %s' % (n, m))
sys.exit(1 if bad else 0)
