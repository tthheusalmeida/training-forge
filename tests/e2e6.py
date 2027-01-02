"""Debate 2 — evolução histórica no Progresso: os 27 critérios de aceitação. Servidor em 127.0.0.1:8131."""
import os, tempfile
CHROME = os.environ.get('FORJA_CHROME', '/usr/bin/google-chrome')
TMP = tempfile.gettempdir()
import json, os, re, subprocess, sys, tempfile, time
from playwright.sync_api import sync_playwright
from seed import skip_onboarding, open_settings_cards

URL = 'http://127.0.0.1:8131/'
HERE = os.path.dirname(os.path.abspath(__file__)); APP = os.path.join(HERE, '..', 'app'); FIX = os.path.join(HERE, 'fixtures')
NOW = '2027-01-01T10:00:00-03:00'
R = {}
def chk(n, cond, msg):
    R.setdefault(n, []).append((bool(cond), msg))
    print(('OK  ' if cond else 'FAIL'), 'P%d' % n, msg)

IGN = ('fonts.g',)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])

    def mk(vp=(390, 844), clock=NOW, rm=None):
        kw = dict(viewport={'width': vp[0], 'height': vp[1]}, locale='pt-BR', timezone_id='America/Sao_Paulo', accept_downloads=True)
        if rm: kw['reduced_motion'] = rm
        ctx = b.new_context(**kw); pg = ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
        pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' and not any(i in m.text for i in IGN) else None)
        if clock: pg.clock.install(time=clock)
        skip_onboarding(pg); open_settings_cards(pg)
        pg.goto(URL); pg.wait_for_selector('.screen'); pg.wait_for_timeout(250)
        return ctx, pg, errs
    def tab(pg, i): pg.click('.tab-bar button >> nth=%d' % i); pg.wait_for_timeout(200)
    def demo(pg):
        tab(pg, 3); pg.click('[data-action=openSheet][data-sheet=demo]'); pg.click('[data-action=confirmDemo]'); pg.wait_for_timeout(500)
    def prog(pg, k='resumo', per=None):
        tab(pg, 1); pg.click('[data-action=selectProgressTab][data-key=%s]' % k); pg.wait_for_timeout(200)
        if per: pg.click('[data-action=selectProgressPeriod][data-key="%s"]' % per); pg.wait_for_timeout(200)
    def ev(pg, js): return pg.evaluate('(function(){var S=window.__forja.state,F=window.Forja;' + js + '})()')
    def mut(pg, js): pg.evaluate('(function(){var S=window.__forja.state,F=window.Forja;' + js + ';window.__forja.render()})()'); pg.wait_for_timeout(200)
    def imp(pg, obj):
        fp = tempfile.mktemp(suffix='.json', dir=TMP); json.dump(obj, open(fp, 'w'))
        tab(pg, 3); pg.set_input_files('#import-file', fp); pg.wait_for_selector('.sheet'); return fp
    def body(pg): return pg.inner_text('#app')
    def noerr(pg): return pg.evaluate("!/NaN|undefined/.test(document.getElementById('app').innerHTML)")

    # ---------- P1 / P2 : estrutura e vazio
    ctx, pg, errs = mk()
    tab(pg, 1)
    chk(1, pg.get_attribute('[data-action=selectProgressTab][data-key=resumo]', 'aria-pressed') == 'true', 'abre na aba Resumo')
    chk(1, pg.locator('.segmented.four-options button').count() == 4 and pg.locator('.segmented:not(.four-options)').count() == 0, '4 abas internas e Resumo sem período')
    pg.evaluate("window.__mark=1"); ls0 = pg.evaluate("JSON.stringify(Object.keys(localStorage).sort().map(k=>[k,localStorage[k]]))")
    for k in ('corpo', 'forca', 'rotina'):
        pg.click('[data-action=selectProgressTab][data-key=%s]' % k); pg.wait_for_timeout(150)
        chk(1, pg.locator('[data-action=selectProgressPeriod]').count() == 3 and pg.locator('.segmented.four-options').count() == 1, 'aba %s tem o segundo .segmented (3 períodos)' % k)
        for per in ('4s', '3m', 'tudo'): pg.click('[data-action=selectProgressPeriod][data-key="%s"]' % per); pg.wait_for_timeout(100)
    chk(1, pg.evaluate("window.__mark") == 1, 'trocar aba/período não recarrega a página')
    chk(1, pg.evaluate("JSON.stringify(Object.keys(localStorage).sort().map(k=>[k,localStorage[k]]))") == ls0, 'localStorage não muda ao trocar aba/período')
    # vazio
    prog(pg, 'resumo'); t = body(pg)
    chk(2, noerr(pg) and 'AINDA SEM DADOS PARA COMPARAR' in t.upper() and pg.locator('.progress-body svg.chart, .progress-body svg.heatmap, .progress-body svg.sparkline').count() == 0, 'Resumo vazio: sem gráfico, sem NaN')
    chk(2, pg.locator('.pending-task button').count() == 3 and 'O QUE REGISTRAR' in t.upper(), 'Resumo vazio: 3 coisas a registrar com botões')
    prog(pg, 'corpo')
    chk(2, noerr(pg) and 'Registre seu peso em pelo menos 2 dias diferentes para ver a curva. Gordura e cintura são opcionais no mesmo registro.' in body(pg) and pg.locator('.card [data-action=openSheet][data-sheet=weight]').count() == 1, 'Corpo vazio: frase e botão Registrar peso')
    prog(pg, 'forca')
    chk(2, noerr(pg) and 'Marque as séries de um treino em Hoje. A partir da 2ª sessão do mesmo exercício aparece a evolução.' in body(pg) and pg.locator('.card [data-action=nav][data-view=hoje]').count() == 1, 'Força vazio: frase e botão Ir para Hoje')
    prog(pg, 'rotina')
    chk(2, noerr(pg) and 'Conclua treinos e corridas em Hoje. A primeira semana completa aparece aqui.' in body(pg) and pg.locator('.card [data-action=nav][data-view=hoje]').count() == 1, 'Rotina vazio: frase e botão Ir para Hoje')
    pg.click('.card [data-action=nav][data-view=hoje]'); pg.wait_for_timeout(200)
    chk(2, pg.locator('.date-bar').count() == 1, 'botão "Ir para Hoje" leva à tela Hoje')
    chk(2, not errs, 'sem erros de console ' + str(errs)); ctx.close()

    # ---------- P3 / P4 : Resumo com dados
    ctx, pg, errs = mk(); demo(pg); prog(pg, 'resumo')
    r = pg.evaluate("""(function(){var v=document.querySelector('.verdict').getBoundingClientRect().bottom,hl=[].slice.call(document.querySelectorAll('.highlight'));
      return {v:v,n:hl.length,b:hl.map(function(e){return e.getBoundingClientRect().bottom}),ar:hl.map(function(e){return e.querySelector('.highlight-arrow').textContent}),big:hl.map(function(e){return e.querySelector('.highlight-value').textContent}),ctx:hl.map(function(e){return e.querySelector('.highlight-text .small').textContent})}})()""")
    chk(3, r['v'] <= 844 and 1 <= r['n'] <= 3 and all(x <= 844 for x in r['b']), 'veredito e %d destaques cabem nos primeiros 844 px (sem rolar)' % r['n'])
    chk(3, all(a in ('▲', '▼', '•') for a in r['ar']) and all(re.search(r'\d', x) for x in r['big']) and all(c.strip() for c in r['ctx']), 'destaques com número, seta em texto e contexto: %s' % r['big'])
    chk(3, 'VOCÊ ESTÁ NO CAMINHO' in body(pg).upper(), 'frase de veredito calculada por regra')
    mut(pg, "S.weights=[{d:'2026-12-25',kg:70},{d:'2026-12-30',kg:69}];S.logs={}"); 
    chk(3, 'PESO' not in ' '.join(pg.eval_on_selector_all('.highlight .highlight-text b', 'e=>e.map(x=>x.textContent.toUpperCase())')), 'duas pesagens com menos de 7 dias de intervalo não geram destaque de peso')
    # P4
    mut(pg, "S.weights=[];S.logs={'2026-12-28':{sets:{'"+"x"+"':[{r:5,l:10}]}}}")
    t = body(pg)
    chk(4, 'valor inicial das Metas' in t and '72 kg*' in t.replace('\n', ' ') or '72 KG*' in t.upper(), 'sem medição: início usa as Metas e diz "valor inicial das Metas"')
    chk(4, pg.locator('table.before-after tbody tr').count() >= 3 and 'CINTURA' in t.upper(), 'linhas de Peso, Gordura e Cintura')
    cells = pg.eval_on_selector_all('table.before-after tbody tr', 'rs=>rs.map(r=>[].map.call(r.children,c=>c.textContent))')
    chk(4, cells[0][3] == '65 kg' and cells[2][1] == '–' and cells[2][2] == '–', 'coluna Meta vem das Metas; sem medição mostra "–": %s' % cells[:3])
    mut(pg, "S.weights=[{d:'2026-12-01',kg:71.8,bf:14.2,waist:88},{d:'2026-12-30',kg:69.3,bf:13.3,waist:84}]")
    cells = pg.eval_on_selector_all('table.before-after tbody tr', 'rs=>rs.map(r=>[].map.call(r.children,c=>c.textContent))')
    chk(4, cells[0][1] == '71,8 kg' and cells[0][2] == '69,3 kg' and cells[2][1] == '88 cm' and cells[2][2] == '84 cm', 'início = primeira medição, hoje = última: %s' % cells[:3])
    chk(4, not errs, 'sem erros ' + str(errs)); ctx.close()

    # ---------- P5: Corpo
    ctx, pg, errs = mk()
    mut(pg, "S.weights=[{d:'2026-12-28',kg:71.5}]"); prog(pg, 'corpo', 'tudo')
    chk(5, pg.locator('[data-point][data-series=kg]').count() == 1 and 'pelo menos 2 dias diferentes' in body(pg), '1 pesagem: 1 ponto e frase de orientação')
    chk(5, '71,5' in pg.text_content('svg.line') and pg.locator('svg.line line[stroke-width="3"]').count() == 0, '1 pesagem: valor no ponto e nenhuma linha')
    mut(pg, "S.weights=[{d:'2026-12-14',kg:72},{d:'2026-12-21',kg:71},{d:'2026-12-28',kg:70.2}]")
    chk(5, pg.locator('[data-point][data-series=kg]').count() == 3 and pg.locator('svg.line line[stroke-width="3"]').count() == 2, '2+ datas distintas: linha desenhada')
    w = pg.evaluate("(function(){var s=document.querySelector('svg.line').getBoundingClientRect(),c=document.querySelector('.card').getBoundingClientRect();return [s.width,c.width]})()")
    chk(5, w[0] >= w[1] - 44, 'gráfico em largura total do cartão (%d de %d px)' % (w[0], w[1]))
    xt = pg.eval_on_selector_all('svg.line text[data-x-tick]', 'e=>e.map(x=>x.textContent)')
    chk(5, 2 <= len(xt) <= 6 and all(re.match(r'^\d\d/\d\d$', x) for x in xt), 'rótulos de data d/m (%d, máx. 6 a 390 px): %s' % (len(xt), xt))
    yt = pg.eval_on_selector_all('svg.line text:not([data-x-tick])', 'e=>e.map(x=>x.textContent)')
    chk(5, sum(1 for y in yt if re.match(r'^\d+(,\d+)?$', y)) >= 3, 'eixo Y numérico: %s' % yt)
    chk(5, pg.locator('svg.line [data-goal]').count() == 1, 'linha da meta')
    mut(pg, "S.weights=[{d:'2026-12-14',kg:72},{d:'2026-12-21',kg:71},{d:'2026-12-28',kg:70.2},{d:'2026-12-31',kg:70}]")
    chk(5, pg.locator('svg.line [data-projection]').count() == 1, 'projeção pontilhada (tendência disponível)')
    ctx2, pg2, e2 = mk(vp=(320, 568)); mut(pg2, "S.weights=[{d:'2026-12-14',kg:72},{d:'2026-12-28',kg:70.2}]"); prog(pg2, 'corpo', 'tudo')
    chk(5, pg2.locator('svg.line text[data-x-tick]').count() <= 4, 'a 320 px no máximo 4 rótulos de data (%d)' % pg2.locator('svg.line text[data-x-tick]').count()); ctx2.close()
    ctx.close()

    # ---------- P6 / P7: duplicadas, lacunas, antes do início
    ctx, pg, errs = mk()
    wts = [{'d': '2026-12-01', 'kg': 72.0}, {'d': '2026-12-10', 'kg': 71.0}, {'d': '2026-12-10', 'kg': 70.5}, {'d': '2026-12-30', 'kg': 69.5}]
    imp(pg, {'v': 2, 'settings': {'start': '2026-12-01'}, 'weights': wts}); pg.click('[data-action=confirmImport]'); pg.wait_for_timeout(500)
    prog(pg, 'corpo', 'tudo')
    pts = pg.eval_on_selector_all('[data-point][data-series=kg]', 'e=>e.map(x=>x.dataset.date)')
    chk(6, pts == ['2026-12-01', '2026-12-10', '2026-12-30'] and all(pts), 'duplicata no mesmo dia: 3 datas distintas, todos com data-date: %s' % pts)
    chk(6, '70,5' in pg.text_content('svg.line') or ev(pg, "return F.history(S,{today:'2027-01-01',period:'tudo'}).body.kg.pts[1].v") == 70.5, 'vale a última pesagem do dia (70,5)')
    chk(7, pg.locator('svg.line line[data-gap][stroke-dasharray]').count() == 1, 'trecho com mais de 14 dias fica tracejado')
    ctx.close()
    ctx, pg, errs = mk()
    imp(pg, {'v': 2, 'settings': {'start': '2026-12-10'}, 'weights': [{'d': '2026-12-01', 'kg': 72.0}, {'d': '2026-12-20', 'kg': 70.0}]}); pg.click('[data-action=confirmImport]'); pg.wait_for_timeout(500)
    prog(pg, 'corpo', 'tudo')
    pts = pg.eval_on_selector_all('[data-point][data-series=kg]', 'e=>e.map(x=>x.dataset.date)')
    chk(7, pts == ['2026-12-01', '2026-12-20'] and pg.locator('svg.line line[data-gap]').count() == 1, 'só as datas medidas; pesagem anterior ao início aparece na data certa: %s' % pts)
    # ---------- P9: metas
    mut(pg, "S.weights=[{d:'2026-12-14',kg:72},{d:'2026-12-21',kg:71},{d:'2026-12-28',kg:70.2}]")
    prog(pg, 'corpo', 'tudo'); y0 = pg.eval_on_selector('svg.line [data-goal]', 'e=>e.getAttribute("y1")')
    tab(pg, 3); pg.fill('[data-field="settings.wg"]', '71'); pg.dispatch_event('[data-field="settings.wg"]', 'change'); pg.fill('[data-field="settings.bfg"]', '10'); pg.dispatch_event('[data-field="settings.bfg"]', 'change')
    pg.fill('[data-field="settings.start"]', '2026-12-05'); pg.dispatch_event('[data-field="settings.start"]', 'change'); pg.wait_for_timeout(200)
    prog(pg, 'corpo', 'tudo'); y1 = pg.eval_on_selector('svg.line [data-goal]', 'e=>e.getAttribute("y1")')
    chk(9, y0 != y1 and pg.locator('[data-point][data-series=kg]').count() == 3 and ev(pg, "return S.settings.wg") == 71, 'mudar meta/início move a linha da meta e mantém os 3 pontos')
    chk(9, 'Meta 71' in pg.text_content('svg.line'), 'rótulo da meta atualizado')
    ctx.close()

    # ---------- P8: séries
    ctx, pg, errs = mk(); demo(pg)
    mut(pg, "S.weights.forEach(function(w,i){if(i%4===0)w.waist=90-i*0.2});"); prog(pg, 'corpo', 'tudo')
    nbf = ev(pg, "return F.history(S,{today:'2027-01-01',period:'tudo'}).body.bf.pts.length"); nw = ev(pg, "return F.history(S,{today:'2027-01-01',period:'tudo'}).body.waist.pts.length")
    pg.click('[data-action=selectBodySeries][data-key=bf]'); pg.wait_for_timeout(200)
    chk(8, pg.locator('svg.line rect[data-series=bf]').count() == nbf and pg.locator('svg.line circle[data-point]').count() == 0 and nbf >= 1, 'Gordura: só medições reais, marcador quadrado (%d)' % nbf)
    pg.click('[data-action=selectBodySeries][data-key=waist]'); pg.wait_for_timeout(200)
    chk(8, pg.locator('svg.line polygon[data-series=waist]').count() == nw and nw >= 1, 'Cintura: marcador triângulo (%d)' % nw)
    pg.click('[data-action=selectBodySeries][data-key=kg]'); pg.wait_for_timeout(200)
    chk(8, pg.locator('svg.line circle[data-series=kg]').count() >= 2, 'Peso: marcador círculo')
    mut(pg, "S.weights.forEach(function(w){delete w.bf})"); pg.click('[data-action=selectBodySeries][data-key=bf]'); pg.wait_for_timeout(200)
    chk(8, 'Sem medição de gordura' in body(pg) and pg.locator('.card [data-action=openSheet][data-sheet=weight]').count() == 1 and pg.locator('svg.line').count() == 0, 'sem medição: mensagem com botão Registrar')
    chk(8, not errs, 'sem erros ' + str(errs)); ctx.close()

    # ---------- P10 / P11 / P12: Força
    ctx, pg, errs = mk(); demo(pg); prog(pg, 'forca', 'tudo')
    ids = pg.eval_on_selector_all('.exercise-row', 'e=>e.map(x=>x.dataset.id)')
    exp = ev(pg, "return F.history(S,{today:'2027-01-01',period:'tudo'}).strength.map(function(x){return x.id})")
    chk(10, len(ids) == 20 == len(exp) and ids == exp, 'todos os %d exercícios, ordenados pela última sessão' % len(ids))
    chk(10, pg.locator('.exercise-row svg.sparkline').count() == 20 and all('Melhor' in x for x in pg.eval_on_selector_all('.exercise-row .exercise-row-sets', 'e=>e.map(x=>x.textContent)')), 'cada linha: sparkline e melhor marca')
    chk(10, any(re.search(r'[+−]\d', x) for x in pg.eval_on_selector_all('.exercise-row .exercise-row-sets', 'e=>e.map(x=>x.textContent)')) and pg.locator('.exercise-row .exercise-row-sets em').count() >= 1, 'Δ do período e "PR" em texto')
    chk(10, pg.evaluate("[].every.call(document.querySelectorAll('.exercise-row'),function(e){return e.getBoundingClientRect().height>=44})"), 'linhas com pelo menos 44 px')
    pg.click('.exercise-row >> nth=2'); pg.wait_for_selector('.sheet'); 
    did = pg.evaluate("document.querySelector('.exercise-row:focus, [data-action=openSheet][data-sheet=exerciseHistory]') && 1")
    chk(11, pg.locator('.sheet svg.chart').count() == 1 and pg.locator('.sheet table.data-table').count() == 1 and 'Melhor' in pg.inner_text('.sheet'), 'sheet: gráfico, tabela de sessões e melhor marca')
    pg.keyboard.press('Escape'); pg.wait_for_timeout(400)
    chk(11, pg.locator('.sheet').count() == 0 and pg.evaluate("document.activeElement.dataset.id") == ids[2], 'Esc fecha e o foco volta à linha')
    mut(pg, "S.logs={};S.weights=[];S.logs['2026-12-30']={sets:{'%s':[{r:8,l:20}]}}" % ids[0])
    pg.click('.exercise-row >> nth=0'); pg.wait_for_selector('.sheet')
    chk(11, '1 sessão' in pg.inner_text('.sheet') and pg.locator('.sheet svg.chart').count() == 0 and pg.locator('.sheet table').count() == 1, '1 sessão: só a tabela e a frase "1 sessão"')
    pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
    # valores
    mut(pg, """var a=S.plan.A.ex;a[0].id='sq';a[0].n='Agachamento';a[0].kind='kg';a[0].min=5;
      a.push({id:'pu',o:'9',n:'Flexão',sets:3,min:8,max:12,kind:'corpo',load:0,step:2.5,g:'',tip:'',q:''},{id:'pl',o:'9',n:'Prancha',sets:2,min:30,max:60,kind:'tempo',load:0,step:2.5,g:'',tip:'',q:''});
      S.logs={'2026-12-07':{sets:{sq:[{r:5,l:40},{r:6,l:50},{r:4,l:60}]}},'2026-12-14':{sets:{sq:[{r:5,l:50},{r:5,l:55},{r:3,l:70}]}},'2026-12-21':{sets:{sq:[{r:6,l:60}]}},
        '2026-12-08':{sets:{pu:[{r:8,l:0},{r:10,l:0}]}},'2026-12-15':{sets:{pu:[{r:12,l:2.5}]}},'2026-12-09':{sets:{pl:[{r:30},{r:45}]}}}""")
    rows = {x['id']: x['t'] for x in pg.eval_on_selector_all('.exercise-row', 'e=>e.map(x=>({id:x.dataset.id,t:x.querySelector(".exercise-row-sets").textContent}))')}
    chk(12, rows['sq'].startswith('Melhor 60 kg') and '+10 kg' in rows['sq'], 'kg: maior carga com ≥ min reps (60 kg, Δ +10): %s' % rows['sq'])
    chk(12, rows['pu'].startswith('Melhor 12 reps (+2,5 kg)'), 'corpo: maior nº de reps com lastro: %s' % rows['pu'])
    chk(12, rows['pl'].startswith('Melhor 45 s'), 'tempo: maior duração: %s' % rows['pl'])
    chk(12, 'PR' in pg.inner_text('.exercise-row[data-id=sq]'), 'PR do agachamento em texto'); ctx.close()

    # ---------- P13: renomeado / removido / arquivo / import
    ctx, pg, errs = mk(); demo(pg)
    eid = ev(pg, "return S.plan.A.ex[0].id"); ename = ev(pg, "return S.plan.A.ex[0].n")
    mut(pg, "S.plan.A.ex[0].n='Agachamento novo'"); prog(pg, 'forca', 'tudo')
    chk(13, 'AGACHAMENTO NOVO' in pg.inner_text('.exercise-row[data-id="%s"]' % eid).upper(), 'renomeado mostra o nome novo')
    mut(pg, "S.plan.A.ex[0].n=%s" % json.dumps(ename))
    tab(pg, 2); pg.click('[data-action=openSheet][data-sheet=exercise][data-id="%s"]' % eid); pg.click('[data-action=openSheet][data-sheet=exerciseDelete]'); pg.click('[data-action=confirmDeleteExercise]'); pg.wait_for_timeout(300)
    prog(pg, 'forca', 'tudo')
    chk(13, ename.upper() in pg.inner_text('.exercise-row[data-id="%s"]' % eid).upper() and '(REMOVIDO)' in pg.inner_text('.exercise-row[data-id="%s"]' % eid).upper() and ev(pg, "return S.settings.exArchive['%s'].n" % eid) == ename, 'removido pelo app: nome arquivado e histórico mantido')
    mut(pg, "delete S.settings.exArchive['%s']" % eid)
    chk(13, 'EXERCÍCIO REMOVIDO' in pg.inner_text('.exercise-row[data-id="%s"]' % eid).upper(), 'sem arquivo: "Exercício removido"')
    mut(pg, "S.settings.exArchive['%s']={n:%s,kind:'kg'}" % (eid, json.dumps(ename)))
    tab(pg, 3)
    with pg.expect_download() as d: pg.click('[data-action=exportBackup]')
    exp_json = json.load(open(d.value.path()))
    chk(13, exp_json['settings']['exArchive'][eid]['n'] == ename, 'export inclui exArchive')
    fp = os.path.join(TMP, 'e6_imp.json'); json.dump(exp_json, open(fp, 'w')); tab(pg, 3); pg.set_input_files('#import-file', fp); pg.wait_for_selector('.sheet'); pg.click('[data-action=confirmImport]'); pg.wait_for_timeout(500)
    chk(13, ev(pg, "return S.settings.exArchive['%s'].n" % eid) == ename, 'import preserva exArchive')
    bad = {'nome > 60': {'a': {'n': 'x' * 61, 'kind': 'kg'}}, '201 entradas': {('k%d' % i): {'n': 'n', 'kind': 'kg'} for i in range(201)}, 'tipo inválido': {'a': {'n': 'ok', 'kind': 'zzz'}}}
    for nm, arc in bad.items():
        j = dict(exp_json); j['settings'] = dict(exp_json['settings']); j['settings']['exArchive'] = arc
        imp(pg, j); t4 = pg.inner_text('.sheet')
        chk(13, 'Arquivo inválido' in t4 and pg.locator('[data-action=confirmImport]').count() == 0, 'import recusado (%s)' % nm)
        pg.click('[data-action=closeSheet]'); pg.wait_for_timeout(250)
    ctx.close()

    # ---------- P14 / P15 / P16 / P17: Rotina
    ctx, pg, errs = mk(); demo(pg); prog(pg, 'rotina', 'tudo')
    txtv = pg.inner_text('.verdict.small-size')
    chk(14, re.match(r'^\d+ DE \d+ COMPLETOS', txtv.upper()), 'frase "X de Y completos": %s' % txtv)
    mut(pg, "S.logs['2026-12-15']={sets:{}};"); 
    part = ev(pg, "return F.history(S,{today:'2027-01-01',period:'tudo'}).weeks.reduce(function(a,w){return a+w.partial},0)")
    mut(pg, "var d='2026-12-23';S.logs[d]={sets:{}};S.logs[d].sets[S.plan.B.ex[0].id]=[{r:5,l:10}]")
    txtv = pg.inner_text('.verdict.small-size')
    chk(14, '(+' in txtv and 'PARCIAL' in txtv.upper(), 'parcial visível ao lado do número: %s' % txtv)
    a1 = ev(pg, "return JSON.stringify(F.history(S,{today:'2027-01-01',period:'tudo'}).weeks.slice(0,-1).map(function(w){return [w.start,w.planned,w.done,w.partial]}))")
    mut(pg, "F.editSchedule(S,'2027-01-01',function(){S.settings.schedule[1]=null;S.settings.schedule[3]=null})")
    a2 = ev(pg, "return JSON.stringify(F.history(S,{today:'2027-01-01',period:'tudo'}).weeks.slice(0,-1).map(function(w){return [w.start,w.planned,w.done,w.partial]}))")
    chk(14, a1 == a2, 'mudar o cronograma hoje não altera semanas passadas')
    first = ev(pg, "return F.history(S,{today:'2027-01-01',period:'tudo'}).weeks[0].start"); wk0 = ev(pg, "return F.weekStart(S.settings.start)")
    chk(14, first == wk0, 'semanas anteriores ao início não aparecem (primeira = %s)' % first)
    mut(pg, "S.logs={'2026-12-28':{sets:{}}};S.weights=[]"); 
    chk(14, pg.locator('svg.bars [data-bar=empty]').count() >= 1 and 'sem registro' in pg.inner_text('details.numbers').lower() + ' '.join(pg.eval_on_selector_all('details.numbers', 'e=>e.map(x=>x.textContent)')).lower(), 'semana sem nenhum registro: barra contornada e "sem registro"')
    ctx.close()
    ctx, pg, errs = mk(); demo(pg); prog(pg, 'rotina', 'tudo')
    cols = pg.evaluate("document.querySelectorAll('.heatmap rect[data-date]').length/7")
    chk(15, cols == int(cols) and cols <= 26 and pg.locator('.heatmap text').count() == 7, 'mapa com 7 linhas e %d colunas (≤ 26)' % cols)
    done = ev(pg, "return F.history(S,{today:'2027-01-01',period:'tudo'}).days.filter(function(x){return x.workoutDone||x.runDone||x.activityDone}).length")
    chk(15, pg.locator('.heatmap [data-done]').count() == done and done > 0, 'ponto interno nos %d dias concluídos' % done)
    chk(15, pg.locator('.heatmap rect.level-4').count() > 0 and pg.locator('.heatmap rect.level-1,.heatmap rect.level-2,.heatmap rect.level-3').count() > 0, 'níveis de cor por XP do dia')
    mut(pg, "S.settings.start='2026-05-01';for(var i=0;i<230;i++){var d=F.addDays('2026-05-10',i);S.logs[d]=S.logs[d]||{h:{ice:true}}}")
    chk(15, 'Mostrando as últimas 26 semanas' in pg.inner_text('#app') and pg.locator('.heatmap rect[data-date]').count() == 182, '180+ dias em Tudo: frase "Mostrando as últimas 26 semanas" e 26 colunas')
    ctx.close()
    ctx, pg, errs = mk(vp=(320, 568)); demo(pg)
    mut(pg, "S.settings.start='2026-05-01';for(var i=0;i<230;i++){var d=F.addDays('2026-05-10',i);S.logs[d]=S.logs[d]||{h:{ice:true}}}"); prog(pg, 'rotina', 'tudo')
    chk(15, pg.evaluate("document.documentElement.scrollWidth") <= 320, '320 px sem rolagem horizontal com 26 colunas'); ctx.close()
    ctx, pg, errs = mk(); demo(pg); prog(pg, 'rotina', 'tudo')
    chk(16, pg.locator('.card:has(h2:text-is("Corrida")) svg.bars').count() == 1 and 'Maior corrida: 7,2 km' in body(pg) and 'Melhor ritmo: 6,4 min/km' in body(pg), 'barras de minutos por semana, maior corrida e melhor ritmo')
    mut(pg, "Object.keys(S.logs).forEach(function(d){var r=S.logs[d].run;if(r&&r.done){r.km=0}})")
    chk(16, noerr(pg) and 'registre minutos e km' in body(pg), 'corridas só com minutos: sem NaN e ritmo não calculado')
    mut(pg, "Object.keys(S.logs).forEach(function(d){var r=S.logs[d].run;if(r)r.km=5})")
    chk(17, pg.locator('#xp-by-day').count() == 1 and 'XP POR DIA' in pg.inner_text('#xp-by-day').upper(), 'cartão "XP por dia" mantido')
    pg.click('#xp-by-day [data-action=selectProgressMode][data-mode=mes]'); pg.wait_for_timeout(200)
    chk(17, pg.locator('#xp-by-day .calendar').count() == 1, 'XP por dia: modo Mês'); pg.click('#xp-by-day [data-action=selectProgressMode][data-mode=semana]'); pg.wait_for_timeout(200)
    chk(17, 'BANHOS GELADOS' in body(pg).upper() and pg.locator('.ten-dots .dot').count() == 10, 'Banhos gelados: 10 bolinhas e total')
    chk(17, re.search(r'CORRIDA:\s*\d+ SESS', body(pg).upper()) is not None and 'KM' in body(pg).upper(), 'linha Corrida (sessões e km)')
    pg.click('[data-action=openSheet][data-sheet=history]'); pg.wait_for_selector('.sheet')
    chk(17, 'Histórico' in pg.inner_text('.sheet') or 'HISTÓRICO' in pg.inner_text('.sheet').upper(), '"Ver histórico completo" abre a sheet de histórico')
    pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
    pg.click('[data-action=showMonthCalendar]'); pg.wait_for_timeout(300)
    chk(17, pg.locator('#xp-by-day .calendar').count() == 1, 'botão do mapa leva ao calendário do mês')
    ctx.close()

    # ---------- P18: atividades
    ctx, pg, errs = mk(); demo(pg)
    tab(pg, 3); pg.click('[data-action=openSheet][data-sheet=activity][data-id=fight]'); pg.fill('#activity-name', 'Jiu-jitsu'); pg.click('[data-action=saveActivity]'); pg.wait_for_timeout(300)
    tab(pg, 1); pg.click('[data-action=selectProgressTab][data-key=rotina]'); pg.click('[data-action=openSheet][data-sheet=history]'); pg.wait_for_selector('.sheet'); hs = pg.inner_text('.sheet').upper()
    chk(18, 'JIU-JITSU' in hs and 'LUTA' not in hs, 'atividade renomeada: histórico mostra o nome atual')
    pg.keyboard.press('Escape'); pg.wait_for_timeout(250)
    tab(pg, 3); pg.click('[data-action=openSheet][data-sheet=activity][data-id=fight]'); pg.click('[data-action=openSheet][data-sheet=activityDelete]'); pg.click('[data-action=confirmDeleteActivity]'); pg.wait_for_timeout(300)
    tab(pg, 1); pg.click('[data-action=selectProgressTab][data-key=rotina]'); pg.click('[data-action=openSheet][data-sheet=history]'); pg.wait_for_selector('.sheet')
    chk(18, 'LUTA' in pg.inner_text('.sheet').upper(), 'atividade removida: histórico mantém o nome congelado'); ctx.close()

    # ---------- P19 / P20: acessibilidade e cor
    ctx, pg, errs = mk(); demo(pg)
    problems = []; nchart = 0
    for k in ('resumo', 'corpo', 'forca', 'rotina'):
        prog(pg, k, 'tudo' if k != 'resumo' else None)
        r = pg.evaluate("""(function(){var bad=[],n=0;document.querySelectorAll('#app svg.chart,#app svg.heatmap,#app svg.sparkline').forEach(function(s){n++;
          if(s.getAttribute('role')!=='img'){bad.push('role')}
          var t=s.querySelector('title'),d=s.querySelector('desc');if(!t||!t.textContent.trim()||!d||!d.textContent.trim())bad.push('title/desc');
          var ids=(s.getAttribute('aria-labelledby')||'').split(' ');if(ids.some(function(i){return !document.getElementById(i)}))bad.push('labelledby');
          if(s.classList.contains('chart')||s.classList.contains('heatmap')){var bx=s.closest('.chart-box');if(!bx||!bx.querySelector('.small')||!bx.querySelector('details.numbers table'))bad.push('box')}});
          document.querySelectorAll('#app button,#app a,#app input,#app select').forEach(function(e){var nm=(e.getAttribute('aria-label')||e.textContent||'').trim()||(e.labels&&e.labels.length);if(!nm)bad.push('sem nome:'+e.outerHTML.slice(0,60))});
          return {bad:bad,n:n}})()""")
        nchart += r['n']; problems += r['bad']
    chk(19, nchart > 10 and not problems, '%d gráficos com role=img/title/desc, resumo visível e "Ver números"; botões com nome %s' % (nchart, problems[:3]))
    prog(pg, 'forca'); pg.click('.exercise-row >> nth=0'); pg.wait_for_selector('.sheet')
    chk(19, pg.evaluate("document.querySelector('.sheet').getAttribute('aria-labelledby')==='sheet-title' && !!document.getElementById('sheet-title')") and pg.locator('.sheet svg[role=img] title').count() >= 1, 'sheet de detalhe com nome e gráfico acessível')
    pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
    for sel in ('[data-action=selectProgressTab][data-key=corpo]', '[data-action=selectProgressPeriod][data-key="3m"]', '[data-action=selectBodySeries][data-key=bf]'):
        pg.click(sel); pg.wait_for_timeout(200)
        chk(19, pg.evaluate("document.activeElement.dataset.action") == sel.split('=')[1].split(']')[0] and pg.evaluate("document.activeElement.matches(arguments[0])", ) if False else pg.evaluate("(function(s){return document.activeElement.matches(s)})", sel), 'foco volta ao botão %s após render' % sel)
        if 'ptab2' in sel: pass
    prog(pg, 'corpo', 'tudo'); pg.click('[data-action=selectBodySeries][data-key=kg]')
    shapes = [pg.locator('svg.line %s[data-series]' % s).count() for s in ('circle', 'rect', 'polygon')]
    chk(20, shapes[0] >= 2, 'peso com círculos; gordura quadrados e cintura triângulos (testado em P8)')
    prog(pg, 'rotina', 'tudo')
    chk(20, any('/' in x for x in pg.eval_on_selector_all('svg.bars text', 'e=>e.map(x=>x.textContent)')) and any(re.match(r'^\d', x) for x in pg.eval_on_selector_all('svg.bars text', 'e=>e.map(x=>x.textContent)')), 'barras com rótulo de valor')
    prog(pg, 'forca', 'tudo'); chk(20, pg.locator('.exercise-row-sets em').count() >= 1 and all(x == 'PR' for x in pg.eval_on_selector_all('.exercise-row-sets em', 'e=>e.map(x=>x.textContent)')), 'PR em texto')
    prog(pg, 'resumo'); chk(20, pg.locator('.highlight .highlight-arrow').count() >= 1 and all(x in '▲▼•' for x in pg.eval_on_selector_all('.highlight .highlight-arrow', 'e=>e.map(x=>x.textContent)')), 'destaques com ▲/▼ em texto')
    chk(19, not errs, 'sem erros de console ' + str(errs)); ctx.close()

    # ---------- P21: reduced motion
    ctx, pg, errs = mk(rm='reduce'); demo(pg)
    bad = []
    for k in ('corpo', 'forca', 'rotina'):
        prog(pg, k, 'tudo'); pg.wait_for_timeout(500)
        n = pg.evaluate("document.getAnimations().length")
        d = pg.evaluate("""(function(){var bad=0;document.querySelectorAll('.chart-box *,.heatmap *,.exercise-row *,svg *').forEach(function(e){var c=getComputedStyle(e);if(parseFloat(c.animationDuration)>0||parseFloat(c.transitionDuration)>0)bad++});return bad})()""")
        if n or d: bad.append((k, n, d))
    chk(21, not bad, 'getAnimations vazio e nenhuma animação/transição > 0 nos gráficos: %s' % bad); ctx.close()

    # ---------- P22: desempenho (relógio real)
    ctx, pg, errs = mk(clock=None); demo(pg)
    mut(pg, """var a=S.plan.B.ex;for(var i=0;i<20;i++)a.push({id:'p'+i,o:String(i),n:'Ex '+i,sets:3,min:5,max:8,kind:'kg',load:10,step:2.5,g:'',tip:'',q:''});
      var t=F.toIsoDate(new Date());S.logs={};S.weights=[];S.settings.start=F.addDays(t,-400);
      for(var i=0;i<400;i++){var d=F.addDays(t,-i),sets={};for(var k=0;k<20;k++)sets['p'+k]=[{r:6,l:10+(i>>4)}];S.logs[d]={sets:sets,h:{water:3000}};if(i%3===0)S.weights.push({d:d,kg:80-i/20})}
      F.freezePastDays(S,t)""")
    tab(pg, 1); res = {}
    for k in ('resumo', 'corpo', 'forca', 'rotina'):
        pg.click('[data-action=selectProgressTab][data-key=%s]' % k); pg.wait_for_timeout(150)
        res[k] = pg.evaluate("(function(){var t=performance.now();for(var i=0;i<10;i++)window.__forja.render();return (performance.now()-t)/10})()")
    pg.click('[data-action=selectProgressTab][data-key=forca]'); pg.wait_for_timeout(100)
    per = pg.evaluate("(function(){var ks=['4s','3m','tudo'],t=performance.now();for(var i=0;i<9;i++){document.querySelector('[data-action=selectProgressPeriod][data-key=\"'+ks[i%3]+'\"]').click()}return (performance.now()-t)/9})()")
    chk(22, all(v < 150 for v in res.values()) and per < 150, 'render médio por aba (ms): %s; troca de período %.0f ms' % ({k: round(v) for k, v in res.items()}, per))
    chk(22, subprocess.run(['node', os.path.join(HERE, 'core.test.js')], capture_output=True).returncode == 0, 'F.history < 50 ms (core.test.js)')
    ctx.close()

    # ---------- P23 / P24: largura e HTML
    for vp in ((390, 844), (320, 568)):
        ctx, pg, errs = mk(vp=vp); demo(pg)
        mut(pg, "S.plan.A.ex[0].n='W'.repeat(24);S.plan.A.ex[1].n='<img src=x onerror=x=1>'")
        wide = []
        for k in ('resumo', 'corpo', 'forca', 'rotina'):
            prog(pg, k, 'tudo' if k != 'resumo' else None)
            if pg.evaluate("document.documentElement.scrollWidth") > vp[0]: wide.append(k)
        prog(pg, 'forca'); pg.click('.exercise-row >> nth=0'); pg.wait_for_selector('.sheet')
        sw = pg.evaluate("[document.documentElement.scrollWidth, document.querySelector('.sheet').scrollWidth, document.querySelector('.sheet').clientWidth]")
        chk(23, not wide and sw[0] <= vp[0] and sw[1] <= sw[2], '%dx%d: 4 abas e detalhe sem rolagem horizontal (nome de 24 letras) %s %s' % (vp[0], vp[1], wide, sw))
        pg.keyboard.press('Escape'); pg.wait_for_timeout(250)
        if vp[0] == 390:
            prog(pg, 'forca', 'tudo')
            ids2 = pg.eval_on_selector_all('.exercise-row', 'e=>e.map(x=>[x.dataset.id,x.textContent])')
            hid = ev(pg, "return S.plan.A.ex[1].id")
            chk(24, pg.locator('#app img').count() == 0 and pg.evaluate("window.x") is None and any('<img src=x onerror=x=1>' in t for i, t in ids2), 'HTML aparece como texto na lista de Força')
            tt = pg.eval_on_selector('.exercise-row[data-id="%s"] svg title' % hid, 'e=>e.textContent')
            pg.click('.exercise-row[data-id="%s"]' % hid); pg.wait_for_selector('.sheet')
            chk(24, '<img src=x onerror=x=1>' in tt and '<img src=x onerror=x=1>' in pg.text_content('.sheet') and pg.locator('.sheet img, #app img').count() == 0 and pg.evaluate("window.x") is None, '…em <title>, na sheet e na tabela; window.x indefinido')
            pg.keyboard.press('Escape'); pg.wait_for_timeout(250)
            prog(pg, 'corpo'); 
        chk(23, not errs, 'sem erros de console ' + str(errs)); ctx.close()

    # ---------- P25: sem regressão visual (pixels: tests/visual.py; estilos: tests/css-equivalence.js)
    r = subprocess.run(['node', os.path.join(HERE, 'css-equivalence.js'), '--allow-additions'], capture_output=True, text=True, encoding='utf-8')
    chk(25, r.returncode == 0, 'css-equivalence.js: as regras anteriores continuam iguais ' + r.stdout[-400:])

    # ---------- P27: service worker
    sw = open(os.path.join(APP, 'sw.js')).read(); ver = int(re.search(r"CACHE = 'forja-v(\d+)'", sw).group(1))
    chk(27, ver > 6, 'sw.js CACHE = forja-v%d (> v6)' % ver)
    ctx, pg, errs = mk(clock=None)
    names = []
    for _ in range(30):
        names = pg.evaluate("caches.keys()")
        if names: break
        pg.wait_for_timeout(500)
    chk(27, ('forja-v%d' % ver) in names, 'cache criado no navegador: %s' % names)
    ctx.close()
    b.close()

# ---------- P26: suítes antigas (cópias com a porta 8131)
def run_old():
    ok = subprocess.run(['node', os.path.join(HERE, 'core.test.js')], capture_output=True).returncode == 0
    chk(26, ok, 'core.test.js passa (45+ testes)')
    for nm in ('e2e', 'e2e2', 'e2e3', 'e2e4', 'e2e5'):
        src = open(os.path.join(HERE, nm + '.py')).read(); src = re.sub(r'127\.0\.0\.1:81\d\d', '127.0.0.1:8131', src).replace("os.path.join(HERE, 'core.test.js')", "os.path.join(HERE, 'core.test.js')")
        tmp = os.path.join(HERE, '_tmp_' + nm + '.py'); open(tmp, 'w').write(src)
        try:
            r = subprocess.run([sys.executable, tmp], capture_output=True, text=True, timeout=900)
            out = r.stdout + r.stderr
            chk(26, r.returncode == 0 and 'Traceback' not in out and 'FAIL' not in out, '%s.py passa sem erros de console (rc=%d)' % (nm, r.returncode))
            if r.returncode: print(out[-1500:])
        finally: os.remove(tmp)
if '--skip-old' not in sys.argv: run_old()
bad = [(n, m) for n, l in R.items() for ok, m in l if not ok]
print('\nRESUMO: %d verificações, %d falhas' % (sum(len(l) for l in R.values()), len(bad)))
for n, m in bad: print('  FALHA P%d: %s' % (n, m))
sys.exit(1 if bad else 0)
