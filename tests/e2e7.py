"""Rodada de melhorias 1: critérios de aceite da execução. Servidor em 127.0.0.1:8135."""
import os, tempfile
CHROME = os.environ.get('FORJA_CHROME', '/usr/bin/google-chrome')
import json, os, sys, tempfile
from playwright.sync_api import sync_playwright
from seed import skip_onboarding, open_settings_cards, show_section, HABITS_SECTION, WORKOUT_SECTION

URL = 'http://127.0.0.1:8135/'
NOW = '2027-01-01T10:00:00-03:00'   # sexta: treino C
TODAY = '2027-01-01'
MON = '2027-01-04T10:00:00-03:00'   # treino A
FAILS = []
def chk(cond, msg):
    print('OK  ' if cond else 'FAIL', msg)
    if not cond: FAILS.append(msg)

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
    ERRS = []

    def mk(vp=(390, 844), clock=NOW, rm=None, init=None):
        kw = dict(viewport={'width': vp[0], 'height': vp[1]}, locale='pt-BR', timezone_id='America/Sao_Paulo', accept_downloads=True)
        if rm: kw['reduced_motion'] = rm
        ctx = b.new_context(**kw); pg = ctx.new_page()
        pg.on('pageerror', lambda e: ERRS.append('pageerror: ' + str(e)))
        pg.on('console', lambda m: ERRS.append(m.text) if m.type == 'error' else None)
        if clock: pg.clock.install(time=clock)
        if init: pg.add_init_script(init)
        skip_onboarding(pg); open_settings_cards(pg)
        pg.goto(URL); pg.wait_for_selector('.screen'); pg.wait_for_timeout(300)
        return ctx, pg
    def wait(pg, ms=350): pg.wait_for_timeout(ms)
    def tab(pg, i): pg.click('.tab-bar button >> nth=%d' % i); wait(pg, 250)
    def ev(pg, js): return pg.evaluate('(function(){var S=window.__forja.state,F=window.Forja;' + js + '})()')
    def ls(pg, k): return pg.evaluate("k => localStorage.getItem(k)", k)
    def real(pg): return ev(pg, "return JSON.stringify([S.logs,S.weights,S.plan])")
    def sheet(pg, t): pg.click('[data-action=openSheet][data-sheet=%s]' % t); wait(pg)
    def demo(pg): tab(pg, 3); sheet(pg, 'demo'); pg.click('[data-action=confirmDemo]'); wait(pg, 600)
    def wipe(pg):   # apagar leva ao primeiro uso; ao recarregar, o helper grava o estado padrão
        tab(pg, 3); sheet(pg, 'wipe'); pg.click('[data-action=confirmWipe]'); wait(pg, 600)
        pg.reload(); pg.wait_for_selector('.tab-bar'); wait(pg)
    def restore(pg): tab(pg, 3); sheet(pg, 'restore'); pg.click('[data-action=confirmRestore]'); wait(pg, 600)
    def back(pg): tab(pg, 0); pg.click('[data-action=exitDemo]'); wait(pg, 600)
    def addWeight(pg, kg):
        show_section(pg, HABITS_SECTION); pg.click('.habit-row[data-key=weight] [data-action=openSheet]'); wait(pg); pg.fill('#weigh-weight', kg); pg.click('[data-action=saveWeight]'); wait(pg, 500)
    def record(pg):   # uma série, banho gelado e uma pesagem
        show_section(pg, WORKOUT_SECTION)
        pg.click('[data-action=toggleSet][data-index="0"] >> nth=0'); wait(pg)
        show_section(pg, HABITS_SECTION); pg.click('.habit-done[data-key=ice]'); wait(pg)
        addWeight(pg, '71,3')
    def closeLevel(pg):
        if pg.locator('.level-up').count(): pg.click('[data-action=closeLevelUp]'); wait(pg)

    def seed(pg, n):
        ev(pg, "for(var i=1;i<=%d;i++)S.logs[F.addDays('%s',-i)]={h:{ice:true}};window.__forja.render();" % (n, TODAY)); tab(pg, 0); show_section(pg, HABITS_SECTION)
    def persist(pg): pg.click('.habit-done[data-key=ice]'); wait(pg); pg.click('.habit-done[data-key=ice]'); wait(pg)

    # ---- P1: o exemplo nunca destrói os dados reais ----
    ctx, pg = mk(); record(pg); orig = real(pg)
    demo(pg); chk(ev(pg, "return S.settings.demo===true && Object.keys(S.logs).length>30"), 'P1 exemplo carregado e marcado')
    chk('Dados de exemplo. O que você marcar aqui não é guardado.' in pg.inner_text('#app'), 'P1 aviso do exemplo em Hoje')
    wipe(pg); restore(pg); chk(real(pg) == orig, 'P1a registrar, exemplo, apagar, restaurar: registros voltam')
    chk(ls(pg, 'forja.v1.real') is None, 'P1a .real removido')
    demo(pg); demo(pg); wipe(pg); restore(pg); chk(real(pg) == orig, 'P1b exemplo duas vezes, apagar, restaurar: registros voltam')
    demo(pg); pg.reload(); pg.wait_for_selector('.screen'); wait(pg)
    chk(ev(pg, "return S.settings.demo===true"), 'P1c marca de exemplo sobrevive a recarregar')
    prev = ls(pg, 'forja.v1.prev'); back(pg)
    chk(real(pg) == orig and ls(pg, 'forja.v1.prev') == prev, 'P1c voltar aos meus dados: logs, pesos e plano iguais; prev intocado')
    chk(ev(pg, "return !S.settings.demo") and ls(pg, 'forja.v1.real') is None and pg.locator('[data-action=exitDemo]').count() == 0, 'P1c saiu do exemplo')

    def mark_in_demo(pg):
        tab(pg, 0); before = ev(pg, "return JSON.stringify(S.logs['%s']||{})" % TODAY); show_section(pg, WORKOUT_SECTION)
        pg.click('[data-action=toggleSet][data-index="0"] >> nth=0'); wait(pg); closeLevel(pg)
        show_section(pg, HABITS_SECTION); pg.click('.habit-done[data-key=water]'); wait(pg); closeLevel(pg)
        addWeight(pg, '99,9'); closeLevel(pg)
        chk(ev(pg, "return JSON.stringify(S.logs['%s']||{})" % TODAY) != before and ev(pg, "return S.weights.some(function(w){return w.kg===99.9})"), 'P1f marcou série, hábito e peso no exemplo')
    demo(pg); mark_in_demo(pg); back(pg); chk(real(pg) == orig and '99.9' not in (ls(pg, 'forja.v1.prev') or ''), 'P1f sair por "voltar": nada do exemplo nos dados reais')
    demo(pg); mark_in_demo(pg); wipe(pg); restore(pg); chk(real(pg) == orig, 'P1f sair por apagar + restaurar: nada do exemplo nos dados reais')

    # apagar, exemplo, voltar: continua vazio
    wipe(pg); demo(pg); back(pg); chk(ev(pg, "return Object.keys(S.logs).length===0 && S.weights.length===0"), 'P1e apagado continua vazio depois do exemplo')
    # exportar no exemplo não conta como backup
    demo(pg); tab(pg, 3)
    with pg.expect_download(): pg.click('[data-action=exportBackup]')
    wait(pg); chk(ls(pg, 'forja.v1.lastBackup') is None, 'P1 exportar no exemplo não grava lastBackup')
    sheet(pg, 'wipe'); chk('até a próxima importação, exclusão ou dados fictícios' in pg.inner_text('.sheet'), 'D10.1 texto do apagar')
    ctx.close()

    # sem registros mas com plano editado
    ctx, pg = mk(); tab(pg, 2); sheet(pg, 'workoutName'); pg.fill('#workout-name', 'Meu treino'); pg.click('[data-action=saveWorkoutName]'); wait(pg)
    demo(pg); back(pg); chk(ev(pg, "return S.plan.A.name") == 'Meu treino', 'P1d plano editado sem registros é mantido'); ctx.close()

    # falha ao guardar .real: não carrega o exemplo
    ctx, pg = mk(init="var o=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k==='forja.v1.real')throw new Error('cheio');return o.call(this,k,v)};")
    record(pg); orig = real(pg); demo(pg)
    chk(real(pg) == orig and ev(pg, "return !S.settings.demo") and 'Não há espaço' in pg.inner_text('.sheet'), 'P1 sem espaço para .real: exemplo não carrega'); ctx.close()

    # ---- P2: aviso de backup ----
    ctx, pg = mk()
    seed(pg, 6); chk(pg.locator('.note-box.backup-notice').count() == 0, 'P2 6 dias: sem aviso')
    seed(pg, 7); persist(pg); chk(pg.locator('.note-box.backup-notice').count() == 1, 'P2 7 dias sem backup: aviso')
    for section in (WORKOUT_SECTION, HABITS_SECTION):
        show_section(pg, section); wait(pg)
        chk(pg.evaluate("(function(){var n=document.querySelector('.note-box.backup-notice');return !!n&&n.previousElementSibling.matches('.today-sections')&&n.nextElementSibling.matches('.card')})()"), 'P2 entre as seções e o cartão, nas duas')
    pg.click('[data-action=snoozeBackupNotice]'); wait(pg); chk(pg.locator('.note-box.backup-notice').count() == 0, 'P2 adiar esconde')
    pg.reload(); pg.wait_for_selector('.screen'); wait(pg); chk(pg.locator('.note-box.backup-notice').count() == 0, 'P2 adiamento sobrevive a recarregar')
    pg.evaluate("localStorage.setItem('forja.v1.bkpSnooze','2026-12-26')"); pg.reload(); pg.wait_for_selector('.screen'); wait(pg)
    chk(pg.locator('.note-box.backup-notice').count() == 0, 'P2 6 dias depois: ainda escondido')
    pg.evaluate("localStorage.setItem('forja.v1.bkpSnooze','2026-12-25')"); pg.reload(); pg.wait_for_selector('.screen'); wait(pg)
    chk(pg.locator('.note-box.backup-notice').count() == 1, 'P2 7 dias depois: volta')
    with pg.expect_download(): pg.click('.note-box.backup-notice [data-action=exportBackup]')
    wait(pg); chk(pg.locator('.note-box.backup-notice').count() == 0 and ls(pg, 'forja.v1.lastBackup') == TODAY, 'P2 exportar remove')
    ctx.close()
    ctx, pg = mk(); demo(pg); tab(pg, 0); chk(pg.locator('.note-box.backup-notice').count() == 0, 'P2 nunca no exemplo'); ctx.close()

    # ---- D1: 16 px entre cartões ----
    ctx, pg = mk(); demo(pg); tab(pg, 1)
    for k in ('resumo', 'corpo', 'forca', 'rotina'):
        pg.click('[data-action=selectProgressTab][data-key=%s]' % k); wait(pg, 700)
        gaps = pg.evaluate("(function(){var c=[].slice.call(document.querySelector('.progress-body').children),o=[];for(var i=1;i<c.length;i++)o.push(c[i].offsetTop-c[i-1].offsetTop-c[i-1].offsetHeight);return o})()")
        chk(all(g == 16 for g in gaps), 'D1 %s: 16 px entre cartões %s' % (k, gaps))
    ctx.close()

    # ---- P7: números inválidos avisam ----
    ctx, pg = mk(); tab(pg, 0); xp = ev(pg, "return F.totalXP(S)"); show_section(pg, HABITS_SECTION)
    pg.click('.habit-row[data-key=weight] [data-action=openSheet]'); wait(pg)
    chk(pg.input_value('#weigh-weight') == '' and pg.get_attribute('#weigh-weight', 'placeholder') == '72', 'P7 primeiro uso: campo vazio com peso inicial de placeholder')
    pg.click('[data-action=saveWeight]'); wait(pg)
    chk(pg.locator('#weight-error').is_visible() and ev(pg, "return S.weights.length") == 0 and ev(pg, "return F.totalXP(S)") == xp, 'P7 salvar sem digitar: sem pesagem nem XP, com aviso')
    pg.fill('#weigh-weight', '721'); pg.click('[data-action=saveWeight]'); wait(pg)
    chk('20 a 400' in pg.inner_text('#weight-error') and pg.get_attribute('#weight-error', 'role') == 'alert' and ev(pg, "return S.weights.length") == 0, 'P7 721: aviso e não grava')
    pg.fill('#weigh-weight', '71,5'); pg.fill('#weigh-waist', 'abc'); pg.click('[data-action=saveWeight]'); wait(pg)
    chk('Cintura' in pg.inner_text('#weight-error') and ev(pg, "return S.weights.length") == 0, 'P7 cintura ilegível: aviso e não grava')
    pg.fill('#weigh-waist', ''); pg.click('[data-action=saveWeight]'); wait(pg, 600); closeLevel(pg)
    chk(ev(pg, "return S.weights.length") == 1, 'P7 peso válido grava')
    pg.click('[data-action=changeDay][data-delta="-1"]'); wait(pg); show_section(pg, HABITS_SECTION); pg.click('.habit-row[data-key=weight] [data-action=openSheet]'); wait(pg)
    chk(pg.input_value('#weigh-weight') == '71,5', 'P7 com pesagem anterior o campo vem preenchido'); pg.keyboard.press('Escape'); wait(pg)
    tab(pg, 3)
    for bad in ('6', 'abc'):
        pg.fill('#goal-target-weight', bad); pg.dispatch_event('#goal-target-weight', 'change'); wait(pg)
        chk(pg.input_value('#goal-target-weight') == '65' and ev(pg, "return S.settings.wg") == 65 and pg.locator('.field-error[role=alert]').count() == 1, 'P7 meta "%s": aviso e volta ao salvo' % bad)
    pg.reload(); pg.wait_for_selector('.screen'); wait(pg); tab(pg, 3); chk(pg.input_value('#goal-target-weight') == '65', 'P7 igual após recarregar')
    pg.fill('#goal-water', '2,5'); pg.dispatch_event('#goal-water', 'change'); wait(pg); chk(ev(pg, "return S.settings.habits.water") == 2.5 and pg.locator('.field-error').count() == 0, 'P7 meta válida grava')
    ctx.close()

    # ---- P6: resumo antes de importar ----
    def pick(pg, data):
        f = tempfile.NamedTemporaryFile('w', suffix='.json', delete=False, encoding='utf-8'); f.write(data); f.close()
        tab(pg, 3); pg.set_input_files('#import-file', f.name); pg.wait_for_selector('.sheet'); wait(pg)
        return pg.inner_text('.sheet')
    ctx, pg = mk(); seed(pg, 3); persist(pg); orig = real(pg)
    full = ev(pg, "var x=F.defaultState('2026-11-01');x.logs['2026-11-02']={h:{ice:true}};x.logs['2026-11-03']={h:{ice:true}};x.weights=[{d:'2026-11-02',kg:70}];return JSON.stringify(x)")
    t = pick(pg, full)
    chk('Arquivo: 2 dias com registro, 1 pesagem, último em 3/11/2026.' in t and 'Neste aparelho: 3 dias com registro, 0 pesagens, último em 31/12/2026.' in t and 'Atenção' in t, 'P6 arquivo e aparelho com números corretos ' + t)
    pg.click('.sheet .button[data-action=closeSheet]'); wait(pg)
    t = pick(pg, '{"logs":{}}'); chk('Arquivo: 0 dias' in t and 'Atenção' in t, 'P6 arquivo vazio: 0 e aviso'); pg.click('.sheet .button[data-action=closeSheet]'); wait(pg)
    t = pick(pg, 'nada'); chk('Arquivo inválido' in t and real(pg) == orig, 'P6 ilegível: erro sem alterar dados'); pg.click('.sheet .button[data-action=closeSheet]'); wait(pg)
    demo(pg); t = pick(pg, full); chk('Neste aparelho: 3 dias' in t, 'P6 no exemplo compara com os dados reais ' + t)
    pg.click('[data-action=confirmImport]'); wait(pg, 600)
    chk(ev(pg, "return Object.keys(S.logs).length===2 && !S.settings.demo") and ls(pg, 'forja.v1.real') is None and '2026-12-31' in ls(pg, 'forja.v1.prev'), 'P6/P1 importar no exemplo guarda os dados reais em prev')
    ctx.close()

    # ---- P4: botões rápidos salvam na hora ----
    ctx, pg = mk(); tab(pg, 0)
    def openHab(pg, k): show_section(pg, HABITS_SECTION); pg.click('.habit-row[data-key=%s] .habit-main' % k); wait(pg)
    def val(pg, k): return ev(pg, "return (S.logs['%s']&&S.logs['%s'].h&&S.logs['%s'].h.%s)||0" % (TODAY, TODAY, TODAY, k))
    openHab(pg, 'water'); pg.click('[data-action=addHabitAmount][data-delta="500"]'); wait(pg)
    chk(pg.locator('.sheet').count() == 1 and pg.input_value('#habit-amount') == '500' and 'Total: 500 ml' in pg.inner_text('#live-region'), 'P4 sheet continua aberto e anuncia o total')
    chk(pg.evaluate("document.activeElement.dataset.delta") == '500', 'P4 foco continua no botão')
    pg.mouse.click(10, 10); wait(pg); chk(pg.locator('.sheet').count() == 0 and '0,5 L / 3 L' in pg.inner_text('.habit-row[data-key=water]'), 'P4 +500 e fundo: 0,5 L')
    openHab(pg, 'water'); pg.click('[data-action=addHabitAmount][data-delta="-250"]'); wait(pg); chk(val(pg, 'water') == 250, 'P4 -250: 0,25 L')
    pg.click('[data-action=addHabitAmount][data-delta="-250"]'); wait(pg); pg.click('[data-action=addHabitAmount][data-delta="-250"]'); wait(pg); chk(val(pg, 'water') == 0, 'P4 nunca abaixo de 0')
    pg.keyboard.press('Escape'); wait(pg)
    for k, v in (('water', '900'), ('protein', '80'), ('sleep', '6,5'), ('steps', '4000')):
        openHab(pg, k); pg.fill('#habit-amount', v); pg.click('[data-action=saveHabit]'); wait(pg)
        chk(val(pg, k) == float(v.replace(',', '.')) and pg.locator('.sheet').count() == 0, 'P4 digitar e salvar: ' + k)
    ctx.close()

    # ---- P3: só o exercício da vez abre sozinho; no superset ele alterna a cada série ----
    def opened(pg): return sorted(pg.eval_on_selector_all('.exercise.is-open', 'l=>l.map(e=>e.dataset.id)'))
    def mark(pg, i, k): pg.click('[data-action=toggleSet][data-id=%s][data-index="%d"]' % (i, k)); wait(pg); closeLevel(pg)
    def toggle(pg, i): pg.click('[data-action=toggleExercise][data-id=%s]' % i); wait(pg)
    ctx, pg = mk(clock=MON); tab(pg, 0)
    chk(opened(pg) == ['a1'], 'P3 exercício sem par abre sozinho')
    for k in range(4): mark(pg, 'a1', k)
    chk(opened(pg) == ['a2'], 'P3 concluído o 1, abre só o 2A %s' % opened(pg))
    mark(pg, 'a2', 0); chk(opened(pg) == ['a3'], 'P3 série do 2A passa a vez ao 2B %s' % opened(pg))
    mark(pg, 'a3', 0); chk(opened(pg) == ['a2'], 'P3 e volta ao 2A %s' % opened(pg))
    toggle(pg, 'a3'); toggle(pg, 'a3'); mark(pg, 'a2', 1)
    chk(opened(pg) == [], 'P3 2B fechado à mão não reabre na vez dele %s' % opened(pg))
    toggle(pg, 'a3'); mark(pg, 'a3', 1)
    chk(opened(pg) == ['a2', 'a3'], 'P3 2B aberto à mão continua aberto na vez do 2A %s' % opened(pg))
    pg.reload(); pg.wait_for_selector('.screen'); wait(pg); chk(opened(pg) == ['a2'], 'P3 ao recarregar abre só o da vez %s' % opened(pg))
    ctx.close()

    # ---- D3: alvos de toque de 44 px ----
    # altura clicável em volta do elemento, medida com elementFromPoint na coluna do meio
    HIT = """(e)=>{e.scrollIntoView({block:'center'});var r=e.getClientRects()[0],x=r.left+r.width/2,top=null,bot=null;
      for(var y=r.top-30;y<r.bottom+40;y+=0.5){var h=document.elementFromPoint(x,y);if(h&&(h===e||e.contains(h))){if(top===null)top=y;bot=y}}
      return {h:bot-top+0.5,up:r.top-top}}"""
    for vp in ((390, 844), (320, 640)):
        ctx, pg = mk(vp=vp, clock=MON); tab(pg, 3)
        hs = [pg.eval_on_selector_all('.switch', 'l=>l.length')]
        sw = [el.evaluate(HIT) for el in pg.query_selector_all('.switch')]
        chk(sw and all(a['h'] >= 44 for a in sw), 'D3 %d interruptores >= 44 px %s' % (len(sw), min(a['h'] for a in sw)))
        tab(pg, 0)
        for eid in ('a1', 'a2', 'a4', 'a6'):
            if pg.get_attribute('[data-action=toggleExercise][data-id=%s]' % eid, 'aria-expanded') != 'true': pg.click('[data-action=toggleExercise][data-id=%s]' % eid); wait(pg)
        for summary in pg.query_selector_all('.tip-box summary'): summary.click(); wait(pg)
        chk(pg.locator('.tip a').count() == 4, 'D3 %d dicas abertas' % vp[0])
        for i, a in enumerate(pg.query_selector_all('.tip a')):
            m = a.evaluate(HIT); chk(m['h'] >= 44 and m['up'] <= 1, 'D3 %d Ver vídeo %d: altura %.1f, topo +%.1f' % (vp[0], i, m['h'], m['up']))
        covered = pg.evaluate("""(()=>{var bad=[];document.querySelectorAll('.stepper [data-date]:not([data-date^="-"]), .exercise-header').forEach(function(e){e.scrollIntoView({block:'center'});var r=e.getBoundingClientRect();
          for(var x=r.left+3;x<r.right-2;x+=6)for(var y=r.top+0.5;y<r.bottom;y+=1){var h=document.elementFromPoint(x,y);if(h&&h.matches('a')){bad.push(e.className+' '+e.dataset.id+' '+(y-r.top));return}}});return bad})()""")
        chk(not covered, 'D3 %d o link não cobre o "+" nem o cabeçalho seguinte %s' % (vp[0], covered))
        ctx.close()

    # ---- D6: 320 px sem cortes ----
    FIT = "(l)=>l.filter(e=>e.scrollWidth>e.clientWidth+0.5).map(e=>e.textContent)"
    ctx, pg = mk(vp=(320, 640)); tab(pg, 0); show_section(pg, HABITS_SECTION)
    chk(not pg.eval_on_selector_all('.habit-body .habit-value, .habit-done, .habit-done .habit-done-label', FIT), 'D6 hábitos e botões inteiros %s' % pg.eval_on_selector_all('.habit-body .habit-value, .habit-done, .habit-done .habit-done-label', FIT))
    addWeight(pg, '72,1'); closeLevel(pg)
    chk('72,1 kg' in pg.inner_text('.habit-row[data-key=weight]').replace('\n', ' ').replace('72,1 KG', '72,1 kg') and not pg.eval_on_selector_all('.habit-done, .habit-done .habit-done-label', FIT), 'D6 "72,1 kg" inteiro')
    chk(pg.evaluate('document.documentElement.scrollWidth<=320'), 'D6 sem rolagem horizontal em Hoje')
    pg.click('.habit-row[data-key=weight] [data-action=openSheet]'); wait(pg)
    chk(pg.get_attribute('#weigh-body-fat', 'placeholder') == '–' and 'Gordura e cintura são opcionais.' in pg.inner_text('.sheet'), 'D6 placeholders do sheet de peso'); pg.keyboard.press('Escape'); wait(pg)
    demo(pg); tab(pg, 1); pg.click('[data-action=selectProgressTab][data-key=rotina]'); wait(pg, 900)
    for vp in ((320, 640), (390, 844)):
        pg.set_viewport_size({'width': vp[0], 'height': vp[1]}); wait(pg)
        d = pg.eval_on_selector_all('.dot', 'l=>l.map(e=>[e.getBoundingClientRect().width,e.getBoundingClientRect().height,e.getBoundingClientRect().right])')
        chk(len(d) == 10 and all(abs(w - h) < 0.6 and r <= vp[0] - 16 for w, h, r in d), 'D6 %d pontos circulares %s' % (vp[0], d[-1]))
        chk(pg.evaluate('document.documentElement.scrollWidth<=%d' % vp[0]), 'D6 %d sem rolagem horizontal' % vp[0])
    ctx.close()

    # ---- D2: X em todo sheet ----
    XCHK = """(()=>{var s=document.querySelector('.sheet'),x=s.querySelector('.sheet-close'),t=document.getElementById('sheet-title');if(!x)return 'sem X';
      var a=x.getBoundingClientRect(),r=document.createRange();r.selectNodeContents(t);var bad=[].some.call(r.getClientRects(),function(c){return c.right>a.left&&c.left<a.right&&c.bottom>a.top&&c.top<a.bottom});
      var h=document.elementFromPoint(a.left+22,a.top+22);
      if(a.width<44||a.height<44)return 'pequeno';if(bad)return 'cobre o título';if(!h||!x.contains(h))return 'coberto';if(a.top<s.getBoundingClientRect().top)return 'fora';return ''})()"""
    for vp in ((390, 844), (320, 640)):
        ctx, pg = mk(vp=vp, clock=MON); demo(pg); pg.evaluate("localStorage.setItem('forja.v1.prev', JSON.stringify(window.__forja.state))"); ev(pg, "window.__forja.render()")
        def xok(name, opener, focus=None):
            opener(); wait(pg)
            r = pg.evaluate(XCHK); chk(r == '', 'D2 %d %s %s' % (vp[0], name, r))
            if focus: chk(pg.evaluate("document.activeElement.matches('%s')" % focus), 'D2 %d %s: foco inicial em %s' % (vp[0], name, focus))
            pg.evaluate("document.querySelector('.sheet').scrollTop=9999"); wait(pg, 100); r = pg.evaluate(XCHK); chk(r in ('', 'cobre o título'), 'D2 %d %s rolado %s' % (vp[0], name, r))
            for i in range(30): pg.keyboard.press('Tab')
            chk(pg.evaluate("document.querySelector('.sheet').contains(document.activeElement)"), 'D2 %d %s: Tab preso' % (vp[0], name))
            pg.click('.sheet .sheet-close'); wait(pg); chk(pg.locator('.sheet').count() == 0, 'D2 %d %s: X fecha' % (vp[0], name))
        def at(t, sel=None):
            section = HABITS_SECTION if sel and 'habit-row' in sel else WORKOUT_SECTION
            return lambda: (tab(pg, t), t == 0 and show_section(pg, section), sel and pg.click(sel))
        for n, t in (('demo', 'demo'), ('wipe', 'wipe'), ('restore', 'restore'), ('bkptext', 'backupText')): xok(n, at(3, '[data-action=openSheet][data-sheet=%s] >> nth=0' % t), '.sheet')
        xok('rem', at(3, '[data-action=openSheet][data-sheet=reminder] >> nth=0'), '.sheet')
        xok('act', at(3, '[data-action=newActivity]'), '#activity-name'); xok('actedit', at(3, '[data-action=openSheet][data-sheet=activity] >> nth=0'), '#activity-name')
        xok('hdef', at(3, '[data-action=newHabitDefinition]'), '#habit-name')
        xok('hist', lambda: (tab(pg, 1), pg.click('[data-action=selectProgressTab][data-key=rotina]'), pg.click('[data-action=openSheet][data-sheet=history]')), '.sheet')
        xok('exhist', lambda: (tab(pg, 1), pg.click('[data-action=selectProgressTab][data-key=forca]'), pg.click('[data-action=openSheet][data-sheet=exerciseHistory] >> nth=0')), '.sheet')
        xok('dow', at(2, '[data-action=openSheet][data-sheet=weekday] >> nth=0'), '.sheet')
        xok('wname', at(2, '[data-action=openSheet][data-sheet=workoutName]'), '.sheet'); xok('ex', at(2, '[data-action=openSheet][data-sheet=exercise] >> nth=0'), '.sheet'); xok('exnew', at(2, '[data-action=openSheet][data-sheet=exerciseNew]'), '.sheet')
        xok('hab', at(0, '.habit-row[data-key=water] .habit-main'), '#habit-amount'); xok('weight', at(0, '.habit-row[data-key=weight] [data-action=openSheet]'), '#weigh-weight'); xok('wk', at(0, '[data-action=openSheet][data-sheet=workoutOfDay]'), '.sheet')
        xok('set', lambda: (tab(pg, 0), show_section(pg, WORKOUT_SECTION), pg.click('[data-action=toggleSet] >> nth=0'), closeLevel(pg), wait(pg), pg.locator('.sheet').count() or pg.click('[data-action=toggleSet] >> nth=0')), '.sheet')
        tab(pg, 3); sheet(pg, 'wipe'); pg.keyboard.press('Escape'); wait(pg); chk(pg.locator('.sheet').count() == 0, 'D2 Esc fecha')
        sheet(pg, 'wipe'); pg.mouse.click(10, 5); wait(pg); chk(pg.locator('.sheet').count() == 0, 'D2 fundo fecha')
        ctx.close()

    # ---- D4: gráfico de peso denso ----
    ctx, pg = mk(); demo(pg); tab(pg, 1); pg.click('[data-action=selectProgressTab][data-key=corpo]'); wait(pg); pg.click('[data-action=selectProgressPeriod][data-key=tudo]'); wait(pg, 900)
    rs = pg.eval_on_selector_all('circle[data-series=kg]', 'l=>l.map(e=>+e.getAttribute("r"))')
    n = ev(pg, "return F.history(S,{today:'%s',period:'tudo'}).body.kg.pts.length" % TODAY)
    chk(n > 12 and len(rs) == n and rs[0] == 5 and rs[-1] == 5 and set(rs[1:-1]) == {2.5}, 'D4 %d pontos: extremos 5, meio 2,5' % len(rs))
    pg.screenshot(path=os.path.join(tempfile.gettempdir(), 'forja-d4.png'), full_page=True)
    ctx.close()

    # ---- D9: botão de histórico ----
    ctx, pg = mk(); tab(pg, 1); pg.click('[data-action=selectProgressTab][data-key=rotina]'); wait(pg); chk(pg.locator('[data-action=openSheet][data-sheet=history]').count() == 0, 'D9 vazio não mostra o botão')
    seed(pg, 2); tab(pg, 1); bt = pg.locator('[data-action=openSheet][data-sheet=history]')
    chk(bt.count() == 1 and 'ghost' in bt.get_attribute('class') and bt.inner_text().upper() == 'VER HISTÓRICO COMPLETO', 'D9 com dados: botão ghost'); bt.click(); wait(pg); chk(pg.locator('.sheet').count() == 1, 'D9 abre o histórico'); ctx.close()

    # ---- D10.2 e D10.3 ----
    ctx, pg = mk(); tab(pg, 3); t = pg.inner_text('#app').lower()
    chk('push' not in t and 'próxima etapa' not in t and t.count('com o app fechado') == 1 and 'tela de início' in t, 'D10.2 um só aviso, sem termos de desenvolvimento')
    tab(pg, 0); h = pg.eval_on_selector('.screen .card .heading-2', 'e=>[e.textContent,e.getBoundingClientRect().height,parseFloat(getComputedStyle(e).lineHeight)]')
    chk(h[0] == 'Treino C' and h[1] < h[2] * 1.5 and 'Misto: posterior e costas' in pg.inner_text('.screen .card >> nth=0'), 'D10.3 título em uma linha %s' % h)
    ev(pg, "S.plan.C.name='<b>Novo</b>';S.plan.C.sub='<i>x</i>';window.__forja.render()"); wait(pg)
    chk(pg.eval_on_selector('.screen .card .heading-2', 'e=>e.textContent') == '<b>Novo</b>' and '<i>x</i>' in pg.inner_text('.screen .card >> nth=0'), 'D10.3 treino renomeado aparece, com escape')
    ctx.close()

    # ---- D5: dia passado ----
    def contrast(pg, sel):
        return pg.eval_on_selector(sel, """e=>{function rgb(s){return s.match(/[\\d.]+/g).slice(0,3).map(Number)}function L(c){var a=c.map(v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4)});return .2126*a[0]+.7152*a[1]+.0722*a[2]}
          var b=e;while(b&&getComputedStyle(b).backgroundColor==='rgba(0, 0, 0, 0)')b=b.parentElement;var x=L(rgb(getComputedStyle(e).color)),y=L(rgb(getComputedStyle(b).backgroundColor));return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)}""")
    for vp in ((390, 844), (320, 640)):
        ctx, pg = mk(vp=vp); tab(pg, 0)
        chk(pg.locator('.date-bar.is-past').count() == 0 and pg.locator('.past-label').count() == 0, 'D5 hoje sem faixa')
        pg.click('[data-action=changeDay][data-delta="-1"]'); wait(pg, 700)
        bt = pg.locator('.date-bar.is-past .button'); bb = bt.bounding_box()
        chk('EDITANDO DIA ANTERIOR' in pg.inner_text('.date-bar').upper() and bb['height'] >= 44, 'D5 %d faixa e botão >= 44 px' % vp[0])
        cs = [contrast(pg, s) for s in ('.past-label', '.date-bar .small', '.date-bar .date-bar-label', '.date-bar .button')]
        chk(min(cs) >= 4.5, 'D5 %d contraste %s' % (vp[0], ['%.1f' % c for c in cs]))
        chk(pg.evaluate('document.documentElement.scrollWidth<=%d' % vp[0]) and bt.evaluate('e=>e.scrollWidth<=e.clientWidth') and bb['height'] <= 52, 'D5 %d sem quebra' % vp[0])
        bt.click(); wait(pg); chk(pg.locator('.date-bar.is-past').count() == 0 and 'HOJE' in pg.inner_text('.date-bar').upper(), 'D5 %d volta para hoje' % vp[0])
        chk(pg.eval_on_selector('#compact-header', 'e=>e.textContent.indexOf("Editando")<0'), 'D5 mini sem mudança')
        ctx.close()

    # ---- P9: seções de Hoje (Treino | Hábitos N/M) ----
    TAP = "e=>e.getBoundingClientRect().height"
    for vp, rm in (((390, 844), None), ((320, 640), 'reduce')):
        ctx, pg = mk(vp=vp, rm=rm); tab(pg, 0); segment = pg.locator(HABITS_SECTION)
        chk(pg.locator('#day-habits').count() == 0 and pg.locator('.workout-card').count() == 1, 'P9 %d dia de treino abre em Treino' % vp[0])
        chk(segment.inner_text().upper() == 'HÁBITOS 0/5' and segment.evaluate(TAP) >= 40, 'P9 %d rótulo e alvo' % vp[0])
        segment.click(); wait(pg, 500); pg.click('.habit-done[data-key=ice]'); wait(pg, 900)
        chk(segment.inner_text().upper() == 'HÁBITOS 1/5' and pg.locator('#day-habits').count() == 1, 'P9 %d marcar conta e não troca de seção' % vp[0])
        chk(pg.evaluate('document.documentElement.scrollWidth<=%d' % vp[0]), 'P9 %d cabe' % vp[0])
        pg.click('[data-action=changeDay][data-delta="-1"]'); wait(pg, 700)
        chk(segment.get_attribute('aria-pressed') == 'true' and pg.locator('.date-bar.is-past').count() == 1, 'P9 %d dia passado mantém a seção e a faixa' % vp[0])
        chk(pg.locator('.date-bar .button').bounding_box()['height'] >= 44, 'P9 %d botão de voltar' % vp[0])
        ev(pg, "S.settings.habitDefs.forEach(function(h){h.on=false});window.__forja.render()"); wait(pg)
        chk(segment.inner_text().upper() == 'HÁBITOS' and pg.locator('.habit-row[data-key=weight]').count() == 1, 'P9 %d sem hábitos: sem contagem, peso continua' % vp[0])
        ctx.close()
    ctx, pg = mk(clock='2027-01-03T10:00:00-03:00'); tab(pg, 0)
    chk(pg.locator('#day-habits').count() == 1, 'P9 descanso abre em Hábitos')
    show_section(pg, WORKOUT_SECTION); wait(pg); chk('Dia de descanso'.upper() in pg.inner_text('.screen').upper(), 'P9 descanso continua na seção Treino')
    ctx.close()

    # ---- T1: tema ----
    ctx, pg = mk(); tab(pg, 3); before = ls(pg, 'forja.v1')
    theme = lambda: pg.evaluate("[document.documentElement.dataset.theme, document.querySelector('meta[name=theme-color]').content]")
    chk(theme() == ['light', '#f1e4cf'], 'T1 padrão Sistema com aparelho claro')
    pg.emulate_media(color_scheme='dark'); wait(pg); chk(theme() == ['dark', '#1b1410'], 'T1 Sistema acompanha o aparelho com o app aberto')
    pg.click('[data-action=chooseTheme][data-key=light]'); wait(pg); chk(theme()[0] == 'light', 'T1 Claro ignora o aparelho')
    pg.click('[data-action=chooseTheme][data-key=dark]'); wait(pg); chk(ls(pg, 'forja.v1') == before, 'T1 trocar de tema não mexe nos dados'); pg.emulate_media(color_scheme='light'); pg.reload(); pg.wait_for_selector('.screen'); wait(pg)
    chk(theme()[0] == 'dark' and ls(pg, 'forja.v1.theme') == 'dark', 'T1 Escuro sobrevive a recarregar')
    chk('theme' not in ls(pg, 'forja.v1'), 'T1 o tema fica fora dos dados')
    wipe(pg); chk(ls(pg, 'forja.v1.theme') == 'dark' and theme()[0] == 'dark', 'T1 apagar tudo não mexe no tema')
    ctx.close()

    # ---- T2: cartões de Ajustes recolhíveis ----
    context = b.new_context(viewport={'width': 360, 'height': 740}, locale='pt-BR', timezone_id='America/Sao_Paulo', reduced_motion='reduce')
    pg = context.new_page(); pg.on('pageerror', lambda e: ERRS.append('pageerror: ' + str(e)))
    skip_onboarding(pg); pg.goto(URL); pg.wait_for_selector('.screen'); tab(pg, 3)
    names = "l=>l.filter(e=>e.open).map(e=>e.dataset.remember)"
    chk(pg.eval_on_selector_all('.settings-card', names) == ['appearance'], 'T2 só Aparência começa aberta')
    chk('Nenhum backup ainda' in pg.inner_text('[data-remember=data] summary'), 'T2 Seus dados mostra o backup fechado')
    pg.click('[data-remember=habits] summary'); pg.eval_on_selector('[data-action=toggleHabitDefinition] >> nth=3', "e=>e.scrollIntoView({block:'center'})")
    y = pg.evaluate('scrollY'); pg.click('[data-action=toggleHabitDefinition] >> nth=3'); wait(pg)
    chk(pg.eval_on_selector_all('.settings-card', names) == ['appearance', 'habits'] and pg.evaluate('scrollY') == y, 'T2 alternar interruptor não fecha nem pula a rolagem')
    context.close()

    # ---- G1: Homem/Mulher e mascote ----
    for vp in ((360, 640), (360, 740), (320, 568)):
        context = b.new_context(viewport={'width': vp[0], 'height': vp[1]}, locale='pt-BR', timezone_id='America/Sao_Paulo', reduced_motion='reduce')
        pg = context.new_page(); pg.on('pageerror', lambda e: ERRS.append('pageerror: ' + str(e)))
        pg.goto(URL); pg.wait_for_selector('.is-choice'); wait(pg)
        fits = lambda: pg.evaluate('([document.documentElement.scrollHeight<=innerHeight, document.documentElement.scrollWidth<=innerWidth])') == [True, True]
        image = lambda: pg.eval_on_selector('.mascot, .onboarding-hero', 'e=>[e.getAttribute("src"), e.naturalWidth > 0, e.alt]')
        chk(image() == ['logo.png', True, ''] and fits(), 'G1 %s escolha com o logo, sem rolagem' % (vp,))
        pg.click('[data-mode=example]'); wait(pg)
        chk(pg.get_attribute('[data-action=selectOnboardingGender][data-key=male]', 'aria-pressed') == 'true' and fits(), 'G1 %s Homem vem marcado' % (vp,))
        pg.fill('#onboarding-name', 'Ana'); pg.click('[data-action=selectOnboardingGender][data-key=female]'); wait(pg)
        chk(image()[:2] == ['images/mascote-mulher.webp', True] and pg.input_value('#onboarding-name') == 'Ana' and fits(), 'G1 %s troca o mascote sem perder o digitado' % (vp,))
        pg.click('[data-action=previousOnboardingStep]'); wait(pg)
        chk(image()[0] == 'logo.png', 'G1 %s voltar mostra o logo' % (vp,))
        pg.click('[data-mode=empty]'); wait(pg)
        chk(image()[0] == 'images/mascote-mulher.webp', 'G1 %s trocar de modo mantém a opção' % (vp,))
        for _ in range(4): pg.click('[data-action=nextOnboardingStep]'); wait(pg)
        chk(ev(pg, 'return S.settings.gender') == 'female', 'G1 %s Concluir grava female' % (vp,))
        tab(pg, 3); pg.click('[data-remember=profile] summary'); pg.click('[data-action=chooseGender][data-key=male]'); wait(pg); pg.reload(); pg.wait_for_selector('.screen'); wait(pg)
        chk(ev(pg, 'return S.settings.gender') == 'male', 'G1 %s Ajustes > Perfil troca e salva' % (vp,))
        context.close()

    # ---- D8: veredito em caixa normal ----
    ctx, pg = mk(vp=(320, 640)); demo(pg); tab(pg, 1); pg.click('[data-action=selectProgressTab][data-key=resumo]'); wait(pg, 900)
    v = pg.eval_on_selector('.verdict:not(.small-size)', 'e=>{var c=getComputedStyle(e);return [c.textTransform,c.fontSize,Math.round(e.getBoundingClientRect().height/parseFloat(c.lineHeight))]}')
    chk(v[0] == 'none' and v[1] == '19px' and v[2] <= 4, 'D8 Resumo em caixa normal, %s linhas a 320 px' % v[2])
    pg.click('[data-action=selectProgressTab][data-key=rotina]'); wait(pg, 900)
    chk(pg.eval_on_selector('.verdict.small-size', 'e=>{var c=getComputedStyle(e);return c.textTransform+c.fontSize}') == 'uppercase19px', 'D8 veredito da Rotina inalterado')
    ctx.close()

    # ---- P8a: o cabeçalho abre a aba Sobre ----
    for vp in ((390, 844), (320, 640)):
        ctx, pg = mk(vp=vp); mi = '#compact-header button'
        pg.click(mi); wait(pg); a = pg.inner_text('.screen')
        for v in ev(pg, "return [F.XP.set,F.XP.workout,F.XP.run,F.XP.habit,F.XP.allHabits,F.XP.weigh]"): chk(str(v) in pg.eval_on_selector('[data-about=xp]', 'e=>e.textContent'), 'P8a XP %s na tabela' % v)
        chk('Júnior 5ª classe' in a and 'Júnior 4ª classe' in a and 'faltam 3.500 XP' in a, 'P8a patente atual, próxima e XP que falta')
        chk(pg.locator('.sheet').count() == 0 and pg.get_attribute('.tab-bar button[data-view=sobre]', 'aria-current') == 'page', 'P8a aba Sobre marcada, sem folha')
        pg.focus(mi); pg.keyboard.press('Enter'); wait(pg); chk(pg.locator('[data-about=ranks]').count() == 1, 'P8a abre pelo teclado')
        chk('Abrir Sobre' in pg.get_attribute(mi, 'aria-label') and pg.eval_on_selector(mi, 'e=>e.getBoundingClientRect().height') >= 44, 'P8a nome acessível e alvo de 44 px')
        chk(pg.evaluate('document.documentElement.scrollWidth<=%d' % vp[0]), 'P8a cabe')
        demo(pg); ev(pg, "for(var i=0;i<400;i++){var d=F.addDays('2025-01-01',i);S.logs[d]={acts:{x:{done:true,xp:1000,n:'x'}}}}window.__forja.render()"); wait(pg)
        pg.click(mi); wait(pg); t = pg.inner_text('[data-about=rank]'); chk('Rei Mago' in t and 'Próxima' not in t, 'P8a última patente sem "próxima"')
        ctx.close()

    # ---- R1: cabeçalho fixo do sheet, nada tocável ao lado do X ----
    SIDE = """(()=>{var s=document.querySelector('.sheet'),h=s.querySelector('.sheet-header');if(!h)return ['sem cabeçalho'];var r=h.getBoundingClientRect(),sr=s.getBoundingClientRect(),bad=[];
      if(r.width<s.clientWidth-1)bad.push('largura');if(Math.abs(r.top-sr.top)>3)bad.push('não está no topo '+(r.top-sr.top));
      for(var x=r.left+2;x<r.right-2;x+=4)for(var y=r.top+3;y<r.bottom-1;y+=4){var e=document.elementFromPoint(x,y);if(!e||!h.contains(e)){bad.push('vaza em '+Math.round(x)+','+Math.round(y));return bad}}return bad})()"""
    UNDER = "(()=>{var a=document.activeElement,h=document.querySelector('.sheet-header');if(!a||h.contains(a)||a.classList.contains('sheet'))return true;return a.getBoundingClientRect().top>=h.getBoundingClientRect().bottom-1})()"
    for vp in ((320, 640), (390, 844)):
        ctx, pg = mk(vp=vp); demo(pg)
        def long(name, opener):
            opener(); wait(pg)
            mx = pg.eval_on_selector('.sheet', 'e=>e.scrollHeight-e.clientHeight')
            for f in (0, 0.5, 1):
                pg.eval_on_selector('.sheet', '(e,y)=>{e.scrollTop=y}', mx * f); wait(pg, 100)
                r = pg.evaluate(SIDE); chk(r == [], 'R1 %d %s rolagem %d%%: %s' % (vp[0], name, f * 100, r))
            under = 0
            for i in range(45):
                pg.keyboard.press('Shift+Tab'); under += 0 if pg.evaluate(UNDER) else 1
            chk(under == 0, 'R1 %d %s: campo focado nunca atrás do cabeçalho (%d)' % (vp[0], name, under))
            pg.keyboard.press('Escape'); wait(pg)
        long('editar exercício', lambda: (tab(pg, 2), pg.click('[data-action=openSheet][data-sheet=exercise] >> nth=0')))
        long('editar atividade', lambda: (tab(pg, 3), pg.click('[data-action=openSheet][data-sheet=activity] >> nth=0')))
        long('histórico', lambda: (tab(pg, 1), pg.click('[data-action=selectProgressTab][data-key=rotina]'), pg.click('[data-action=openSheet][data-sheet=history]')))
        tab(pg, 2); pg.click('[data-action=openSheet][data-sheet=exercise] >> nth=0'); wait(pg); pg.fill('#exercise-name', 'editado'); pg.eval_on_selector('.sheet', 'e=>{e.scrollTop=e.scrollHeight/3}'); wait(pg, 100)
        top = pg.eval_on_selector('.sheet', 'e=>e.getBoundingClientRect().top')
        pg.mouse.click(40, top + 30); wait(pg); chk(pg.locator('.sheet').count() == 1 and pg.input_value('#exercise-name') == 'editado', 'R1 %d toque ao lado do X não fecha nem descarta' % vp[0])
        pg.screenshot(path=os.path.join(tempfile.gettempdir(), 'forja-r1-%d.png' % vp[0]))
        ctx.close()

    # ---- R2: o aviso de backup não desloca o alvo tocado ----
    ctx, pg = mk(vp=(320, 640)); seed(pg, 6); wa = '.habit-done[data-key=water]'
    pg.eval_on_selector(wa, "e=>e.scrollIntoView({block:'center'})"); wait(pg, 200)
    y0 = pg.eval_on_selector(wa, 'e=>e.getBoundingClientRect().top'); pg.click(wa); wait(pg, 900); closeLevel(pg)
    y1 = pg.eval_on_selector(wa, 'e=>e.getBoundingClientRect().top')
    chk(abs(y1 - y0) < 1 and pg.locator('.note-box.backup-notice').count() == 0, 'R2 7º dia: botão não se move (%.0f)' % (y1 - y0))
    tab(pg, 2); tab(pg, 0); wait(pg, 900); chk(pg.locator('.note-box.backup-notice').count() == 1, 'R2 aviso aparece na próxima entrada em Hoje')
    pg.eval_on_selector(wa, "e=>e.scrollIntoView({block:'center'})"); wait(pg, 200)
    y0 = pg.eval_on_selector(wa, 'e=>e.getBoundingClientRect().top'); pg.click(wa); wait(pg, 900)
    chk(abs(pg.eval_on_selector(wa, 'e=>e.getBoundingClientRect().top') - y0) < 1 and pg.locator('.note-box.backup-notice').count() == 1, 'R2 desfazer o 7º dia também não move o alvo')
    tab(pg, 2); tab(pg, 0); chk(pg.locator('.note-box.backup-notice').count() == 0, 'R2 na entrada seguinte a condição é reavaliada')
    ctx.close()

    # ---- R3: texto do restaurar no exemplo ----
    ctx, pg = mk(); record(pg); demo(pg); tab(pg, 3); sheet(pg, 'restore'); t = pg.inner_text('.sheet')
    chk('Os dados de exemplo são descartados. Os seus, de antes do exemplo, ficam guardados no lugar' in t and 'dados de agora' not in t, 'R3 no exemplo: diz o que é descartado')
    pg.click('[data-action=confirmRestore]'); wait(pg, 600); tab(pg, 3); sheet(pg, 'restore'); chk('Os dados de agora ficam guardados no lugar' in pg.inner_text('.sheet'), 'R3 fora do exemplo: texto de sempre')
    ctx.close()

    # ---- R4: carregar exemplo vai ao topo ----
    for vp in ((390, 844), (320, 640)):
        ctx, pg = mk(vp=vp); tab(pg, 3); pg.eval_on_selector('[data-action=openSheet][data-sheet=demo]', "e=>e.scrollIntoView({block:'center'})"); wait(pg, 200)
        y = pg.evaluate('scrollY'); sheet(pg, 'demo'); pg.click('[data-action=confirmDemo]'); wait(pg, 900)
        b_ = pg.locator('[data-action=exitDemo]').bounding_box()
        chk(y > 500 and pg.evaluate('scrollY') == 0 and 0 < b_['y'] < vp[1] - 80, 'R4 %d rola ao topo e o aviso fica visível (antes %d)' % (vp[0], y))
        ctx.close()

    # @@FIM@@
    chk(not ERRS, 'sem erros no console ' + str(ERRS))
    b.close()

print('\nRESUMO: %d falhas' % len(FAILS))
sys.exit(1 if FAILS else 0)
