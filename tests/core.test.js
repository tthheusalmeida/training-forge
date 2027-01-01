const assert = require('assert');
const F = require('../app/core.js');

let n = 0;
function t(name, fn) {
  fn();
  n++;
  console.log('ok', name);
}

t('datas', () => {
  assert.strictEqual(F.addDays('2026-12-31', 1), '2027-01-01');
  assert.strictEqual(F.diffDays('2027-01-01', '2026-12-31'), 1);
  assert.strictEqual(F.wday('2026-12-31'), 4); // quinta
  assert.strictEqual(F.weekStart('2026-12-31'), '2026-12-28'); // segunda
  assert.strictEqual(F.weekStart('2026-12-27'), '2026-12-21'); // domingo -> segunda anterior
});

t('nível', () => {
  assert.deepStrictEqual(F.levelInfo(0).level, 1);
  assert.strictEqual(F.levelInfo(649).level, 1);
  assert.strictEqual(F.levelInfo(650).level, 2);
  assert.strictEqual(F.levelInfo(4749).level, 5);
  assert.strictEqual(F.levelInfo(4750).level, 6);
  const li = F.levelInfo(650 + 800 + 100);
  assert.strictEqual(li.level, 3);
  assert.strictEqual(li.cur, 100);
  assert.strictEqual(li.need, 950);
  // LENDA (nível 40) só perto do fim dos 6 meses: custo acumulado ~136 mil XP (semana perfeita ~6,6 mil)
  let cum = 0;
  for (let l = 1; l < 40; l++) cum += F.costOf(l);
  assert.strictEqual(cum, 136500);
  assert.ok(cum / 6590 > 20, 'LENDA antes da semana 20 de uma semana perfeita');
  assert.ok(F.costOf(1) <= 700, 'níveis iniciais continuam rápidos');
  assert.strictEqual(F.rankOf(1), 'NOVATO');
  assert.strictEqual(F.rankOf(10), 'GUERREIRO');
  assert.strictEqual(F.rankOf(45), 'LENDA');
});

t('XP de um dia de treino completo', () => {
  const s = F.defaultState('2026-12-28'); // segunda
  const d = '2026-12-28';
  s.logs[d] = { sets: {}, h: {} };
  F.defaultPlan().A.ex.forEach((e) => {
    s.logs[d].sets[e.id] = Array.from({ length: e.sets }, () => ({ r: e.min, l: 10 }));
  });
  const total = 4 + 4 + 4 + 3 + 3 + 3; // 21 séries
  const b = F.dayBreakdown(s, d);
  assert.strictEqual(b.sets, total);
  assert.strictEqual(b.setsXP, total * 50);
  assert.ok(b.complete);
  assert.strictEqual(b.total, total * 50 + 150);
});

t('treino incompleto não dá bônus', () => {
  const s = F.defaultState('2026-12-28');
  s.logs['2026-12-28'] = {
    sets: {
      a1: [
        { r: 5, l: 40 },
        { r: 5, l: 40 },
      ],
    },
  };
  const b = F.dayBreakdown(s, '2026-12-28');
  assert.strictEqual(b.complete, false);
  assert.strictEqual(b.total, 100);
});

t('hábitos, bônus de todos e peso', () => {
  const s = F.defaultState('2026-12-28');
  const d = '2026-12-29';
  s.logs[d] = { h: { water: 3000, protein: 140, sleep: 7, steps: 8000, ice: true } };
  s.weights.push({ d, kg: 71.8 });
  const b = F.dayBreakdown(s, d);
  assert.strictEqual(b.habits.length, 5);
  assert.strictEqual(b.habitsXP, 150);
  assert.strictEqual(b.allXP, 100);
  assert.strictEqual(b.weighXP, 20);
  s.logs[d].h.water = 2999;
  assert.strictEqual(F.dayBreakdown(s, d).habits.length, 4);
});

t('corrida e luta', () => {
  const s = F.defaultState('2026-12-28');
  const d = '2026-12-29'; // terça
  assert.strictEqual(F.workoutFor(s, d), 'R');
  assert.ok(F.actIdsAt(s, d).indexOf('fight') >= 0);
  s.logs[d] = { run: { done: true }, acts: { fight: { done: true, xp: 250, n: 'Luta' } } };
  assert.strictEqual(F.dayBreakdown(s, d).total, 300 + 250);
});

t('troca de treino do dia', () => {
  const s = F.defaultState('2026-12-28');
  assert.strictEqual(F.workoutFor(s, '2026-12-28'), 'A');
  s.logs['2026-12-28'] = { wk: 'C' };
  assert.strictEqual(F.workoutFor(s, '2026-12-28'), 'C');
  s.logs['2026-12-28'] = { wk: null };
  assert.strictEqual(F.workoutFor(s, '2026-12-28'), null);
});

t('sequência: descanso e hoje vazio não quebram', () => {
  const s = F.defaultState('2026-12-21'); // segunda
  const act = (d) => {
    s.logs[d] = { h: { ice: true } };
  };
  // seg 21 ... sex 25 ativos, sáb/dom descanso, seg 28 ativo
  ['2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24', '2026-12-25', '2026-12-28'].forEach(act);
  const m = F.xpMap(s);
  assert.strictEqual(F.streak(s, '2026-12-28', m), 6);
  assert.strictEqual(F.streak(s, '2026-12-29', m), 6); // terça ainda vazia: não quebra
  assert.strictEqual(F.streak(s, '2026-12-30', m), 0); // terça passou vazia (dia de corrida): quebra
});

t('sequência quebra em dia útil perdido', () => {
  const s = F.defaultState('2026-12-21');
  ['2026-12-21', '2026-12-22', '2026-12-24'].forEach((d) => {
    s.logs[d] = { h: { ice: true } };
  }); // quarta 23 perdida
  const m = F.xpMap(s);
  assert.strictEqual(F.streak(s, '2026-12-24', m), 1);
});

t('sequência de fim de semana', () => {
  const s = F.defaultState('2026-12-21');
  ['2026-12-25', '2026-12-28'].forEach((d) => {
    s.logs[d] = { h: { ice: true } };
  });
  ['2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24'].forEach((d) => {
    s.logs[d] = { h: { ice: true } };
  });
  const m = F.xpMap(s);
  assert.strictEqual(F.streak(s, '2026-12-28', m), 6);
});

t('peso: série, tendência e semanas até a meta', () => {
  const s = F.defaultState('2026-12-01');
  const arr0 = F.weightSeries(s);
  assert.strictEqual(arr0.length, 1);
  assert.strictEqual(arr0[0].kg, 72);
  for (let i = 1; i <= 28; i += 2)
    s.weights.push({ d: F.addDays('2026-12-01', i), kg: Math.round((72 - i * 0.05) * 100) / 100 });
  const arr = F.weightSeries(s);
  const slope = F.weightSlope(arr, '2026-12-29');
  assert.ok(slope < -0.3 && slope > -0.4, 'slope ' + slope);
  const cur = arr[arr.length - 1].kg;
  const wks = F.weeksToGoal(cur, 65, slope);
  assert.ok(wks > 10 && wks < 20, 'wks ' + wks);
  assert.strictEqual(F.weeksToGoal(64, 65, slope), 0);
  assert.strictEqual(F.weeksToGoal(70, 65, null), null);
  assert.strictEqual(F.weeksToGoal(70, 65, 0.1), null);
});

t('progressão: sugere subir carga quando fecha o topo', () => {
  const s = F.defaultState('2026-12-14');
  const e = s.plan.A.ex[0]; // agachamento 4x5-8
  s.logs['2026-12-14'] = { sets: { [e.id]: [8, 8, 8, 8].map((r) => ({ r, l: 50 })) } };
  const x = F.exerciseToday(s, e, '2026-12-21');
  assert.ok(x.suggestion);
  assert.strictEqual(x.suggestion.load, 52.5);
  assert.strictEqual(x.load, 50);
  assert.deepStrictEqual(x.targets, [8, 8, 8, 8]);
  // aplicar: recomeça do mínimo com a carga nova
  s.logs['2026-12-21'] = { loads: { [e.id]: 52.5 } };
  const y = F.exerciseToday(s, e, '2026-12-21');
  assert.strictEqual(y.suggestion, null);
  assert.strictEqual(y.load, 52.5);
  assert.deepStrictEqual(y.targets, [5, 5, 5, 5]);
});

t('dupla progressão: parte do mínimo e sobe 1 rep por sessão até o topo', () => {
  const s = F.defaultState('2026-12-01');
  const e = s.plan.A.ex[0]; // 4x5-8
  let d = '2026-12-01',
    seen = [];
  for (let i = 0; i < 5; i++) {
    const x = F.exerciseToday(s, e, d);
    seen.push(x.targets.join(','));
    s.logs[d] = { sets: { [e.id]: x.targets.map((r) => ({ r, l: x.load })) } }; // um toque por série
    d = F.addDays(d, 7);
  }
  assert.deepStrictEqual(seen, ['5,5,5,5', '6,6,6,6', '7,7,7,7', '8,8,8,8', '8,8,8,8']);
  const last = F.exerciseToday(s, e, d);
  assert.ok(last.suggestion && last.suggestion.load === 42.5);
});

t('progressão: série pulada não desalinha os alvos', () => {
  const s = F.defaultState('2026-12-14');
  const e = s.plan.A.ex[0];
  s.logs['2026-12-14'] = { sets: { [e.id]: [{ r: 8, l: 50 }, null, { r: 7, l: 50 }, { r: 5, l: 50 }] } };
  const x = F.exerciseToday(s, e, '2026-12-21');
  assert.deepStrictEqual(x.targets, [8, 6, 8, 6]); // 2ª série pulada: usa o menor feito (5) +1; as outras mantêm a posição
});

t('progressão: carga de trabalho é a maior, não a da última série (drop-set)', () => {
  const s = F.defaultState('2026-12-14');
  const e = s.plan.A.ex[0];
  s.logs['2026-12-14'] = {
    sets: {
      [e.id]: [
        { r: 8, l: 50 },
        { r: 8, l: 50 },
        { r: 8, l: 50 },
        { r: 8, l: 40 },
      ],
    },
  };
  const x = F.exerciseToday(s, e, '2026-12-21');
  assert.strictEqual(x.load, 50);
  assert.strictEqual(x.suggestion.load, 52.5);
});

t('sem topo fechado: sem sugestão, meta sobe 1 rep (até o máximo)', () => {
  const s = F.defaultState('2026-12-14');
  const e = s.plan.A.ex[0];
  s.logs['2026-12-14'] = { sets: { [e.id]: [8, 7, 6, 5].map((r) => ({ r, l: 50 })) } };
  const x = F.exerciseToday(s, e, '2026-12-21');
  assert.strictEqual(x.suggestion, null);
  assert.deepStrictEqual(x.targets, [8, 8, 7, 6]);
});

t('exercício sem histórico usa carga padrão e mínimo', () => {
  const s = F.defaultState('2026-12-14');
  const e = s.plan.A.ex[0];
  const x = F.exerciseToday(s, e, '2026-12-14');
  assert.strictEqual(x.load, 40);
  assert.deepStrictEqual(x.targets, [5, 5, 5, 5]);
  assert.strictEqual(x.active, 0);
});

t('corrida: semana avança pelas corridas feitas, não só pelo calendário', () => {
  const s = F.defaultState('2026-12-28');
  assert.strictEqual(F.runWeek(s, '2026-12-29'), 1);
  assert.ok(/1 min trotando/.test(F.runText(s, '2026-12-29')));
  // 6 semanas depois sem ter corrido: continua na etapa 1 (não pula para corrida contínua)
  assert.strictEqual(F.programWeek(s, '2027-02-09'), 7);
  assert.strictEqual(F.runWeek(s, '2027-02-09'), 1);
  assert.ok(/1 min trotando/.test(F.runText(s, '2027-02-09')));
  // 2 corridas feitas na semana 1 -> semana 2 (vira 3 depois de 4 corridas)
  s.logs['2026-12-29'] = { run: { done: true } };
  s.logs['2026-12-31'] = { run: { done: true } };
  assert.strictEqual(F.runWeek(s, '2027-01-05'), 2);
  s.logs['2027-01-05'] = { run: { done: true } };
  s.logs['2027-01-07'] = { run: { done: true } };
  assert.strictEqual(F.runWeek(s, '2027-01-12'), 3);
  assert.ok(/2 min trotando/.test(F.runText(s, '2027-01-12')));
  // nunca mais rápido que o calendário
  const t2 = F.defaultState('2026-12-28');
  for (let i = 0; i < 12; i++) t2.logs[F.addDays('2026-12-28', i)] = { run: { done: true } };
  assert.strictEqual(F.runWeek(t2, '2027-01-12'), F.programWeek(t2, '2027-01-12'));
});

t('corrida: semana 9+ alterna terça/quinta pela contagem de corridas', () => {
  const s = F.defaultState('2026-01-05');
  for (let i = 0; i < 16; i++) s.logs[F.addDays('2026-01-06', i * 3)] = { run: { done: true } };
  assert.strictEqual(F.runWeek(s, '2026-03-30'), 9);
  assert.ok(/leve/.test(F.runText(s, '2026-03-30'))); // 16 feitas: par -> terça
  s.logs[F.addDays('2026-01-06', 16 * 3)] = { run: { done: true } };
  assert.ok(/tiros/.test(F.runText(s, '2026-04-03')));
});

t('parse numérico pt-BR', () => {
  assert.strictEqual(F.parseNum('8.500'), 8500);
  assert.strictEqual(F.parseNum('8,5'), 8.5);
  assert.strictEqual(F.parseNum('1.234.567'), 1234567);
  assert.strictEqual(F.parseNum('1.234,5'), 1234.5);
  assert.strictEqual(F.parseNum('2.000'), 2000);
  assert.strictEqual(F.parseNum('72.3', false), 72.3);
  assert.strictEqual(F.parseNum('2.500', false), 2.5);
  assert.strictEqual(F.parseNum('71,6', false), 71.6);
  assert.strictEqual(F.parseNum('1,234.5'), 1234.5);
  assert.ok(isNaN(F.parseNum('')) && isNaN(F.parseNum('abc')));
});

t('XP já ganho não muda ao mudar metas ou cronograma', () => {
  const s = F.defaultState('2026-12-21');
  s.logs['2026-12-22'] = { h: { water: 3000, protein: 140, sleep: 7, steps: 8000, ice: true } };
  s.logs['2026-12-23'] = { sets: {} };
  F.defaultPlan().B.ex.forEach((e) => {
    s.logs['2026-12-23'].sets[e.id] = Array.from({ length: e.sets }, () => ({ r: e.min, l: 10 }));
  });
  const before = F.totalXP(s);
  const m = F.migrate(JSON.parse(JSON.stringify(s)), '2026-12-31'); // dados antigos sem retrato: congela os dias passados
  assert.strictEqual(F.totalXP(m), before);
  m.settings.habits.steps = 20000;
  m.settings.habits.protein = 250;
  m.settings.habits.water = 6;
  F.editSchedule(m, '2026-12-31', () => {
    m.settings.schedule[3] = null;
    m.settings.schedule[2] = 'A';
    m.settings.activities[0].days = [4];
  });
  assert.strictEqual(F.totalXP(m), before, 'metas/cronograma novos não reescrevem o passado');
  assert.strictEqual(F.dayBreakdown(m, '2026-12-23').complete, true);
  assert.strictEqual(F.workoutFor(m, '2026-12-23'), 'B');
  assert.strictEqual(F.workoutFor(m, '2026-12-30'), 'B'); // quarta passada continua B; descanso vale de hoje em diante
  assert.strictEqual(F.workoutFor(m, '2027-01-06'), null);
  assert.ok(F.actIdsAt(m, '2026-12-22').indexOf('fight') >= 0); // terça passada tinha luta
  assert.ok(F.actIdsAt(m, '2027-01-05').indexOf('fight') < 0);
  // sobrevive a salvar/ler
  const r = F.migrate(JSON.parse(JSON.stringify(m)), '2026-12-31');
  assert.strictEqual(F.totalXP(r), before);
  // sem retrato (hoje), valem as metas atuais
  m.logs['2026-12-31'] = { h: { steps: 9000 } };
  assert.strictEqual(F.habitDone(m, '2026-12-31', 'steps'), false);
});

t('reeditar um dia passado só reavalia o que mudou', () => {
  const s = F.defaultState('2026-12-21');
  s.logs['2026-12-22'] = { h: { water: 3000, steps: 8000 } };
  F.freeze(s, '2026-12-31');
  s.settings.habits.steps = 12000;
  s.settings.habits.water = 4;
  s.logs['2026-12-22'].h.protein = 150;
  F.stampDay(s, '2026-12-22');
  assert.ok(
    F.habitDone(s, '2026-12-22', 'water') &&
      F.habitDone(s, '2026-12-22', 'steps') &&
      F.habitDone(s, '2026-12-22', 'protein'),
  );
});

t('peso: projeção exige 3 pesagens em 14 dias e é suavizada', () => {
  const s = F.defaultState('2026-12-01');
  s.weights.push({ d: '2026-12-10', kg: 71 }, { d: '2026-12-20', kg: 70.5 });
  assert.strictEqual(F.weightSlope(F.weightSeries(s), '2026-12-21'), null); // só 2 pesagens nos últimos 14 dias
  s.weights.push({ d: '2026-12-15', kg: 70.8 }, { d: '2026-12-27', kg: 70.2 });
  const arr = F.weightSeries(s),
    sl = F.weightSlope(arr, '2026-12-28'),
    fit = F.weightFit(arr, '2026-12-28');
  assert.ok(sl < 0 && fit !== null && Math.abs(fit - 70.2) < 0.6);
  // uma pesagem ruim (retenção) move o peso suavizado menos que o valor bruto
  const t2 = JSON.parse(JSON.stringify(s));
  t2.weights[t2.weights.length - 1].kg = 71.8;
  const fit2 = F.weightFit(F.weightSeries(t2), '2026-12-28');
  assert.ok(Math.abs(fit2 - fit) < 1.6 - 0.3, 'fit ' + fit + ' -> ' + fit2);
});

t('importação: valida e normaliza formatos ruins', () => {
  assert.ok(
    F.validate([]) &&
      F.validate(null) &&
      F.validate({}) &&
      F.validate({ a: 1 }) &&
      F.validate({ logs: [] }) &&
      F.validate({ weights: {} }) &&
      F.validate({ v: 9, logs: {} }),
  );
  assert.strictEqual(F.validate({ settings: {}, plan: { A: { ex: [] } } }), null);
  const bad = F.migrate(
    {
      settings: { months: 4345, w0: 'x', start: 'ontem' },
      plan: { A: { ex: [] }, B: null, C: { ex: [{ id: 'z' }, 5, null] } },
      logs: {
        '2026-12-30': null,
        lixo: {},
        '2026-12-29': { sets: { a1: [null, { r: 'x' }, { r: 8, l: -3 }] }, run: null, h: { water: 'abc' } },
      },
      weights: [{ d: '2026-12-29', kg: 'a' }, { d: '2026-12-29', kg: 71.5 }, null, { d: 'x', kg: 70 }],
    },
    '2026-12-31',
  );
  assert.strictEqual(bad.settings.months, 6);
  assert.strictEqual(bad.settings.w0, 72);
  assert.strictEqual(bad.settings.start, '2026-12-31');
  assert.ok(bad.plan.B.ex.length > 0 && bad.plan.A.ex.length === 0 && bad.plan.C.ex.length === 1);
  assert.deepStrictEqual(Object.keys(bad.logs), ['2026-12-29']);
  assert.deepStrictEqual(bad.logs['2026-12-29'].sets.a1, [null, null, { r: 8, l: 0 }]);
  assert.strictEqual(bad.weights.length, 1);
  assert.doesNotThrow(() => {
    F.xpMap(bad);
    F.weightSeries(bad);
    F.plannedSets(bad, 'A');
    F.exerciseToday(bad, bad.plan.C.ex[0], '2026-12-31');
    F.streak(bad, '2026-12-31');
  });
});

const fs = require('fs');
const V1 = () => JSON.parse(fs.readFileSync(__dirname + '/fixtures/v1-backup.json', 'utf8'));
const V1_XP = 40930,
  V1_STREAK = 18,
  V1_FIGHT_DAYS = 14; // calculados pelo app v1 (core.js anterior) sobre o mesmo arquivo

t('migração v1→v2: XP e sequência idênticos, luta vira atividade', () => {
  const m = F.migrate(V1(), '2026-12-31');
  assert.strictEqual(m.v, 2);
  assert.strictEqual(F.totalXP(m), V1_XP);
  assert.strictEqual(F.streak(m, '2026-12-31'), V1_STREAK);
  const f = m.settings.activities[0];
  assert.strictEqual(f.id, 'fight');
  assert.strictEqual(f.name, 'Luta');
  assert.strictEqual(f.xp, 250);
  assert.strictEqual(f.streak, true);
  assert.strictEqual(f.time, '19:30');
  assert.deepStrictEqual(f.days, [2, 4]);
  assert.strictEqual(f.remind.lead, 60); // lembrete antigo 18:30 -> 60 min antes de 19:30
  assert.strictEqual(
    Object.keys(m.logs).filter((d) => m.logs[d].acts && m.logs[d].acts.fight && m.logs[d].acts.fight.done).length,
    V1_FIGHT_DAYS,
  );
  assert.strictEqual(m.settings.fight, undefined);
  assert.ok(m.settings.notif.items.every((i) => i.id !== 'fight'));
  Object.keys(m.logs).forEach((d) => {
    assert.strictEqual(m.logs[d].fightDone, undefined);
    assert.strictEqual(m.logs[d].fightOn, undefined);
  });
});

t('migração: fightOn sem fightDone vira linha extra sem XP; schedHist.fight vira acts', () => {
  const m = F.migrate(V1(), '2026-12-31');
  assert.deepStrictEqual(m.logs['2026-12-30'].actOn, ['fight']);
  assert.ok(!m.logs['2026-12-30'].acts || !m.logs['2026-12-30'].acts.fight);
  assert.ok(m.settings.schedHist.every((h) => h.acts && h.fight === undefined));
  assert.deepStrictEqual(m.settings.schedHist[0].acts.fight, [2, 4]);
  assert.deepStrictEqual(m.settings.schedHist[1].acts.fight, [4]);
  const rows = F.dayActivities(m, '2026-12-30');
  assert.ok(rows.some((r) => r.id === 'fight' && r.extra && !r.done));
});

t('migração é idempotente e export é v2', () => {
  const a = F.migrate(V1(), '2026-12-31'),
    b = F.migrate(JSON.parse(JSON.stringify(a)), '2026-12-31');
  assert.deepStrictEqual(b, a);
  assert.deepStrictEqual(F.migrate(JSON.parse(JSON.stringify(b)), '2026-12-31'), a);
  assert.strictEqual(F.totalXP(b), V1_XP);
  const c = F.migrate(F.seedDemo('2026-12-31'), '2026-12-31');
  assert.deepStrictEqual(F.migrate(JSON.parse(JSON.stringify(c)), '2026-12-31'), c);
});

t('atividades: XP congelado, remover e mudar XP não alteram dias marcados', () => {
  const s = F.defaultState('2026-12-01');
  F.editSchedule(s, '2026-12-01', () => {
    s.settings.activities.push({
      id: 'a_nat',
      name: 'Natação',
      icon: 'water',
      days: [2],
      time: '07:00',
      end: null,
      remind: { on: true, lead: 15 },
      xp: 200,
      streak: false,
      on: true,
    });
  });
  s.logs['2026-12-22'] = {
    acts: { fight: { done: true, xp: 250, n: 'Luta' }, a_nat: { done: true, xp: 200, n: 'Natação' } },
  };
  const x0 = F.totalXP(s);
  assert.strictEqual(x0, 450);
  const rows = F.dayActivities(s, '2026-12-22');
  assert.deepStrictEqual(
    rows.map((r) => r.id),
    ['a_nat', 'fight'],
  ); // ordenadas por horário
  s.settings.activities[0].xp = 100;
  s.settings.activities[0].name = 'Jiu-jitsu';
  assert.strictEqual(F.totalXP(s), x0);
  F.editSchedule(s, '2026-12-31', () => {
    s.settings.activities = s.settings.activities.filter((a) => a.id !== 'fight');
  });
  assert.strictEqual(F.totalXP(s), x0);
  const r2 = F.dayActivities(s, '2026-12-22').find((r) => r.id === 'fight');
  assert.ok(r2 && r2.done && r2.removed && r2.name === 'Luta' && r2.xp === 250);
});

t('sequência com atividades: streak:true quebra, streak:false não, feita conta, editar hoje não muda ontem', () => {
  const s = F.defaultState('2026-12-21');
  s.settings.schedule = { 0: null, 1: null, 2: null, 3: null, 4: null, 5: null, 6: null };
  s.settings.activities = [
    {
      id: 'a1',
      name: 'Yoga',
      icon: 'check',
      days: [2],
      time: '07:00',
      end: null,
      remind: { on: false, lead: 0 },
      xp: 100,
      streak: true,
      on: true,
    },
    {
      id: 'a2',
      name: 'Bola',
      icon: 'check',
      days: [3],
      time: null,
      end: null,
      remind: { on: false, lead: 0 },
      xp: 100,
      streak: false,
      on: true,
    },
  ];
  s.logs['2026-12-21'] = { h: { ice: true } }; // segunda: ativa
  s.logs['2026-12-22'] = { h: { ice: true }, acts: { a1: { done: true, xp: 100, n: 'Yoga' } } };
  // quarta (a2, streak:false) perdida não quebra; terça feita conta
  assert.strictEqual(F.streak(s, '2026-12-24'), 2);
  // terça sem fazer a1 (streak:true) quebra
  s.logs['2026-12-22'] = {};
  s.logs['2026-12-23'] = { h: { ice: true } };
  assert.strictEqual(F.streak(s, '2026-12-23'), 1);
  // pausar/remover hoje não altera a terça passada
  F.editSchedule(s, '2026-12-28', () => {
    s.settings.activities[0].on = false;
  });
  assert.strictEqual(F.streak(s, '2026-12-23'), 1);
  assert.ok(F.actIdsAt(s, '2026-12-22').indexOf('a1') >= 0 && F.actIdsAt(s, '2027-01-05').indexOf('a1') < 0);
});

t('hábitos: desativar muda o bônus só de hoje em diante (snap.act)', () => {
  const s = F.defaultState('2026-12-21');
  s.logs['2026-12-22'] = { h: { water: 3000, protein: 140, sleep: 7, steps: 8000, ice: true } };
  F.freeze(s, '2026-12-31');
  assert.ok(F.dayBreakdown(s, '2026-12-22').allHabits);
  s.settings.habitDefs.forEach((h) => {
    if (h.id === 'steps' || h.id === 'ice') h.on = false;
  });
  assert.deepStrictEqual(F.habitKeys(s), ['water', 'protein', 'sleep']);
  assert.strictEqual(F.dayBreakdown(s, '2026-12-22').habitsXP, 150); // dia passado intacto
  assert.strictEqual(F.dayBreakdown(s, '2026-12-22').habitTotal, 5);
  s.logs['2026-12-31'] = { h: { water: 3000, protein: 140, sleep: 7 } };
  const b = F.dayBreakdown(s, '2026-12-31');
  assert.ok(b.allHabits && b.habitTotal === 3 && b.allXP === 100);
  // hábito sim/não
  s.settings.habitDefs.push({ id: 'h_crea', name: 'Creatina', type: 'bool', on: true });
  s.logs['2026-12-31'].h.h_crea = true;
  assert.strictEqual(F.dayBreakdown(s, '2026-12-31').habits.length, 4);
  // só com 1 hábito ativo não há bônus
  s.settings.habitDefs.forEach((h) => {
    h.on = h.id === 'water';
  });
  s.logs['2026-12-31'].h = { water: 3000 };
  assert.ok(!F.dayBreakdown(s, '2026-12-31').allHabits);
  // apagar o hábito customizado preserva o XP do dia passado
  const t2 = F.defaultState('2026-12-21');
  t2.settings.habitDefs.push({ id: 'h_x', name: 'X', type: 'bool', on: true });
  t2.logs['2026-12-22'] = { h: { h_x: true } };
  F.freeze(t2, '2026-12-31');
  const before = F.totalXP(t2);
  t2.settings.habitDefs = t2.settings.habitDefs.filter((h) => h.id !== 'h_x');
  assert.strictEqual(F.totalXP(t2), before);
});

t('importação: limites das atividades', () => {
  const base = () => ({ settings: { activities: [] }, logs: {} });
  const mk = (i) => ({ id: 'a' + i, name: 'N' + i, days: [1], time: '07:00', xp: 100, remind: { on: true, lead: 10 } });
  let j = base();
  for (let i = 0; i < 8; i++) j.settings.activities.push(mk(i));
  assert.strictEqual(F.validate(j), null);
  j.settings.activities.push(mk(8));
  assert.ok(F.validate(j));
  j = base();
  j.settings.activities = [mk(1), mk(1)];
  assert.ok(F.validate(j));
  j = base();
  j.settings.activities = [Object.assign(mk(1), { time: '25:99' })];
  assert.ok(F.validate(j));
  j = base();
  j.settings.activities = [Object.assign(mk(1), { days: [7] })];
  assert.ok(F.validate(j));
  j = base();
  j.settings.activities = [Object.assign(mk(1), { xp: 5000 })];
  assert.ok(F.validate(j));
  j = base();
  j.settings.activities = [Object.assign(mk(1), { remind: { on: true, lead: 200 } })];
  assert.ok(F.validate(j));
  assert.ok(F.validate({ v: 3, logs: {} }));
});

t('.ics: atividades, horário, aviso, fim cruzando meia-noite, escape, dobra e lembretes derivados', () => {
  const s = F.defaultState('2026-12-31');
  s.settings.activities[0].time = '20:15';
  s.settings.activities[0].remind.lead = 30;
  s.settings.activities.push({
    id: 'a_x',
    name: '<img src=x onerror=1>, ruim; ' + 'muito longo '.repeat(8),
    icon: 'bolt',
    days: [1, 5],
    time: '22:00',
    end: '00:30',
    remind: { on: true, lead: 0 },
    xp: 50,
    streak: false,
    on: true,
  });
  const txt = F.buildIcs(s, '2026-12-31', '20261231T120000Z', 3);
  const unfolded = txt.replace(/\r\n /g, '');
  assert.ok(
    /UID:forja-fight@forja\.local/.test(unfolded) &&
      /DTSTART:20261231T201500/.test(unfolded) &&
      /BYDAY=TU,TH/.test(unfolded) &&
      /TRIGGER:-PT30M/.test(unfolded) &&
      /SEQUENCE:3/.test(unfolded),
  );
  assert.ok(/DTSTART:20270101T220000\r\nDTEND:20270102T003000/.test(txt), 'DTEND no dia seguinte');
  assert.ok(/\\,/.test(unfolded) && /\\;/.test(unfolded));
  txt.split('\r\n').forEach((l) => assert.ok(Buffer.byteLength(l) <= 75, 'linha longa: ' + l));
  assert.ok(/BYDAY=MO,WE,FR/.test(unfolded) && /TRIGGER:-PT20M/.test(unfolded)); // treino: dias A/B/C do cronograma
  // sem nenhum dia R, a corrida não entra; atividade pausada ou sem aviso também não
  s.settings.schedule[2] = null;
  s.settings.schedule[4] = null;
  s.settings.activities[1].remind.on = false;
  const t2 = F.buildIcs(s, '2026-12-31', '20261231T120000Z', 4);
  assert.ok(!/forja-run@/.test(t2) && !/forja-a_x@/.test(t2));
  s.settings.notif.items.forEach((i) => {
    i.on = false;
  });
  s.settings.activities.forEach((a) => {
    a.on = false;
  });
  assert.strictEqual(F.buildIcs(s, '2026-12-31', 'x', 1), null);
});

t('lembretes migrados: treino e corrida mantêm horário com aviso 0; novos têm aviso 20', () => {
  const m = F.migrate(V1(), '2026-12-31');
  const tr = m.settings.notif.items.find((i) => i.id === 'train');
  assert.strictEqual(tr.time, '05:40');
  assert.strictEqual(tr.lead, 0);
  const d = F.defaultState('2026-12-31').settings.notif.items.find((i) => i.id === 'run');
  assert.strictEqual(d.time, '06:00');
  assert.strictEqual(d.lead, 20);
  const off = V1();
  off.settings.notif.items.find((i) => i.id === 'fight').on = false;
  assert.strictEqual(F.migrate(off, '2026-12-31').settings.activities[0].remind.on, false);
});

t('demo gera atividades e hábitos do novo modelo', () => {
  const s = F.seedDemo('2026-12-31');
  assert.strictEqual(s.v, 2);
  assert.strictEqual(s.settings.activities.length, 1);
  assert.strictEqual(s.settings.habitDefs.length, 5);
  assert.ok(Object.keys(s.logs).some((d) => s.logs[d].acts && s.logs[d].acts.fight));
});

t('nomes com HTML ficam como texto no modelo (esc é feito na UI) e são limitados a 24', () => {
  const m = F.migrate(
    { settings: { activities: [{ id: 'z', name: '<img src=x onerror=1>' + 'a'.repeat(40), days: [1] }] } },
    '2026-12-31',
  );
  assert.strictEqual(m.settings.activities[0].name.length, 24);
});

/* ---- Evolução histórica (Progresso): dados de referência calculados à mão ---- */
function histState() {
  const s = F.defaultState('2026-12-01'); // terça; cronograma padrão: seg A, qua B, sex C, ter/qui R
  const ex = s.plan.A.ex[0];
  ex.id = 'sq';
  ex.n = 'Agachamento';
  ex.kind = 'kg';
  ex.min = 5;
  s.plan.A.ex.push(
    {
      id: 'pu',
      o: '9',
      n: 'Flexão',
      sets: 3,
      min: 8,
      max: 12,
      kind: 'corpo',
      load: 0,
      step: 2.5,
      g: '',
      tip: '',
      q: '',
    },
    {
      id: 'pl',
      o: '9',
      n: 'Prancha',
      sets: 2,
      min: 30,
      max: 60,
      kind: 'tempo',
      load: 0,
      step: 2.5,
      g: '',
      tip: '',
      q: '',
    },
  );
  const snap = (k, cmp) => ({ hd: [], v: {}, k: k, n: 1, cmp: cmp, act: [] });
  s.logs['2026-12-07'] = {
    sets: {
      sq: [
        { r: 5, l: 40 },
        { r: 6, l: 50 },
        { r: 4, l: 60 },
      ],
    },
    snap: snap('A', true),
  };
  s.logs['2026-12-08'] = {
    sets: {
      pu: [
        { r: 8, l: 0 },
        { r: 10, l: 0 },
      ],
    },
    run: { done: true, min: 30, km: 5 },
  };
  s.logs['2026-12-09'] = { sets: { pl: [{ r: 30 }, { r: 45 }] } };
  s.logs['2026-12-10'] = { sets: { gone: [{ r: 5, l: 20 }] } };
  s.logs['2026-12-14'] = {
    sets: {
      sq: [
        { r: 5, l: 50 },
        { r: 5, l: 55 },
        { r: 3, l: 70 },
      ],
    },
    snap: snap('A', false),
  };
  s.logs['2026-12-15'] = { sets: { pu: [{ r: 12, l: 2.5 }] }, run: { done: true, min: 40 } };
  s.logs['2026-12-21'] = { sets: { sq: [{ r: 6, l: 60 }] }, snap: snap('A', true) };
  s.logs['2026-12-22'] = { run: { done: true, min: 35, km: 7 } };
  s.logs['2026-12-28'] = { snap: snap('A', true) };
  s.weights = [
    { d: '2026-12-01', kg: 72, bf: 15, waist: 90 },
    { d: '2026-12-10', kg: 71 },
    { d: '2026-12-10', kg: 70.5 },
    { d: '2026-12-31', kg: 69.5, waist: 86 },
  ];
  return s;
}
const HT = '2026-12-31';

t('periodRange: 4 semanas, 3 meses e tudo alinhados à segunda', () => {
  const s = histState();
  assert.deepStrictEqual(F.periodRange(s, HT, '4s'), { per: '4s', from: '2026-12-07', to: HT });
  assert.strictEqual(F.periodRange(s, HT, '3m').from, '2026-10-05');
  assert.strictEqual(F.periodRange(s, HT, 'tudo').from, '2026-11-30');
  assert.strictEqual(F.defaultPeriod(s, HT), 'tudo');
});

t('history: pura (não altera o estado)', () => {
  const s = histState(),
    before = JSON.stringify(s);
  F.history(s, { today: HT, per: 'tudo' });
  assert.strictEqual(JSON.stringify(s), before);
});

t('history.body: uma medição por data (vale a última), lacunas > 14 dias, início e Metas', () => {
  const b = F.history(histState(), { today: HT, per: 'tudo' }).body;
  assert.deepStrictEqual(
    b.kg.pts.map((p) => [p.d, p.v, p.gap]),
    [
      ['2026-12-01', 72, false],
      ['2026-12-10', 70.5, false],
      ['2026-12-31', 69.5, true],
    ],
  );
  assert.deepStrictEqual(
    b.bf.pts.map((p) => p.v),
    [15],
  );
  assert.deepStrictEqual(
    b.waist.pts.map((p) => p.v),
    [90, 86],
  );
  assert.strictEqual(b.start.kg, 72);
  assert.strictEqual(b.start.kgSrc, 'medição');
  assert.strictEqual(b.goal.kg, 65);
  const e = F.history(F.defaultState('2026-12-01'), { today: HT, per: 'tudo' }).body;
  assert.strictEqual(e.kg.pts.length, 0);
  assert.strictEqual(e.start.kgSrc, 'metas');
  assert.strictEqual(e.start.kg, 72);
  const p4 = F.history(histState(), { today: HT, per: '4s' }).body; // só 07/12 em diante
  assert.deepStrictEqual(
    p4.kg.pts.map((p) => p.d),
    ['2026-12-10', '2026-12-31'],
  );
  assert.strictEqual(p4.kg.pts[1].gap, true);
});

t('history.strength: carga de trabalho por tipo, PR, delta, removido e renomeado', () => {
  const s = histState(),
    h = F.history(s, { today: HT, per: 'tudo' }),
    by = (id) => h.strength.filter((x) => x.id === id)[0];
  const sq = by('sq');
  assert.deepStrictEqual(
    sq.sessions.map((x) => x.v),
    [50, 55, 60],
  ); // maior carga com >= 5 reps (a série de 3 reps com 70 kg não vale)
  assert.strictEqual(sq.best.v, 60);
  assert.strictEqual(sq.unit, 'kg');
  assert.strictEqual(sq.delta, 10);
  assert.strictEqual(sq.pr, true);
  const pu = by('pu');
  assert.deepStrictEqual(
    pu.sessions.map((x) => x.v),
    [10, 12],
  );
  assert.strictEqual(pu.best.extra, 2.5);
  assert.strictEqual(pu.unit, 'reps');
  assert.strictEqual(by('pl').best.v, 45);
  assert.strictEqual(by('pl').unit, 's');
  assert.strictEqual(by('pl').delta, null);
  assert.strictEqual(by('pl').pr, false);
  assert.strictEqual(by('gone').name, 'Exercício removido');
  assert.strictEqual(by('gone').removed, true);
  assert.deepStrictEqual(
    h.strength.map((x) => x.id),
    ['sq', 'pu', 'gone', 'pl'],
  ); // pela última sessão: 21/12, 15/12, 10/12, 09/12
  s.settings.exArchive = { gone: { n: 'Remo', kind: 'kg' } };
  assert.strictEqual(F.history(s, { today: HT, per: 'tudo' }).strength.filter((x) => x.id === 'gone')[0].name, 'Remo');
  s.plan.A.ex[0].n = 'Agachamento livre';
  assert.strictEqual(F.history(s, { today: HT, per: 'tudo' }).strength[0].name, 'Agachamento livre');
  const p4 = F.history(s, { today: HT, per: '4s' });
  assert.strictEqual(p4.strength.filter((x) => x.id === 'pu')[0].delta, 2); // 10 -> 12 dentro de 4 semanas
});

t('history.weeks: aderência pela agenda da época, parcial à parte, semana sem registro', () => {
  const s = histState(),
    w = F.history(s, { today: HT, per: 'tudo' }).weeks;
  assert.deepStrictEqual(
    w.map((x) => [x.start, x.planned, x.done, x.partial]),
    [
      ['2026-11-30', 2, 0, 0],
      ['2026-12-07', 3, 1, 1],
      ['2026-12-14', 3, 0, 1],
      ['2026-12-21', 3, 1, 0],
      ['2026-12-28', 2, 1, 0],
    ],
  );
  assert.deepStrictEqual(
    w.map((x) => x.runMin),
    [0, 30, 40, 35, 0],
  );
  assert.strictEqual(
    w[1].xp,
    F.xpMap(s)['2026-12-07'] + F.xpMap(s)['2026-12-08'] + F.xpMap(s)['2026-12-09'] + F.xpMap(s)['2026-12-10'],
  );
  // mudar o cronograma hoje não altera semanas passadas
  F.editSchedule(s, HT, () => {
    s.settings.schedule[1] = null;
    s.settings.schedule[3] = null;
  });
  const w2 = F.history(s, { today: HT, per: 'tudo' }).weeks;
  assert.deepStrictEqual(
    w2.slice(0, 4).map((x) => [x.planned, x.done]),
    [
      [2, 0],
      [3, 1],
      [3, 0],
      [3, 1],
    ],
  );
  // semana sem nenhum registro e semanas anteriores ao início
  const e = F.defaultState('2026-12-01');
  e.logs['2026-12-28'] = { sets: {} };
  const we = F.history(e, { today: HT, per: 'tudo' }).weeks;
  assert.strictEqual(we.filter((x) => !x.hasData).length, 4);
  assert.ok(we.every((x) => x.start >= '2026-11-30'));
  const es = F.history(F.defaultState('2026-12-15'), { today: HT, per: 'tudo' }).weeks;
  assert.strictEqual(es[0].start, '2026-12-14');
});

t('history.run: maior corrida e melhor ritmo só com minutos e km', () => {
  const r = F.history(histState(), { today: HT, per: 'tudo' }).run;
  assert.strictEqual(r.total, 3);
  assert.strictEqual(r.km, 12);
  assert.strictEqual(r.longest.d, '2026-12-22');
  assert.strictEqual(r.longest.km, 7);
  assert.strictEqual(r.bestPace.v, 5);
  assert.strictEqual(r.bestPace.d, '2026-12-22');
  const only = F.defaultState('2026-12-01');
  only.logs['2026-12-15'] = { run: { done: true, min: 40 } };
  const ro = F.history(only, { today: HT, per: 'tudo' }).run;
  assert.strictEqual(ro.bestPace, null);
  assert.strictEqual(ro.longest.min, 40);
  assert.ok(!JSON.stringify(ro).includes('null,"NaN'));
});

t('history.days: mapa com no máximo 26 semanas', () => {
  const h = F.history(histState(), { today: HT, per: 'tudo' });
  assert.strictEqual(h.days.length, 35);
  assert.strictEqual(h.truncated, false);
  assert.ok(h.days.filter((d) => d.d === '2026-12-07')[0].w);
  assert.ok(h.days.filter((d) => d.d === '2026-12-08')[0].r);
  assert.ok(h.days.filter((d) => d.d === '2027-01-01')[0].future);
  const old = F.defaultState('2026-03-01');
  old.logs['2026-03-02'] = { sets: {} };
  const ho = F.history(old, { today: HT, per: 'tudo' });
  assert.strictEqual(ho.days.length, 182);
  assert.strictEqual(ho.truncated, true);
});

t('history.summary: veredito e no máximo 3 destaques', () => {
  const sm = F.history(histState(), { today: HT, per: 'tudo' }).summary;
  assert.deepStrictEqual(
    sm.highlights.map((x) => [x.k, x.big]),
    [
      ['forca', '+10 kg'],
      ['peso', '−1 kg'],
      ['treinos', '3 de 11'],
    ],
  );
  assert.strictEqual(sm.highlights[0].title, 'Agachamento');
  assert.strictEqual(sm.highlights[1].arrow, '▼');
  assert.strictEqual(sm.verdict, 'Atenção: peso −1 kg em 3 semanas, carga subindo em Agachamento, 3 de 11 treinos.');
  const vz = F.history(F.defaultState('2026-12-01'), { today: HT, per: 'tudo' }).summary;
  assert.strictEqual(vz.verdict, 'Ainda sem dados para comparar.');
  assert.strictEqual(vz.highlights.length, 0);
  const one = F.defaultState('2026-12-01');
  one.weights = [
    { d: '2026-12-20', kg: 70 },
    { d: '2026-12-25', kg: 69 },
  ];
  assert.ok(!F.history(one, { today: HT, per: 'tudo' }).summary.highlights.some((x) => x.k === 'peso')); // menos de 7 dias entre as medições
  const demo = F.history(F.seedDemo(HT), { today: HT, per: 'tudo' }).summary;
  assert.ok(demo.highlights.length >= 1 && demo.highlights.length <= 3 && /^Você está no caminho/.test(demo.verdict));
});

t('history.summary: veredito usa o período real do peso', () => {
  const s = F.defaultState('2026-12-01');
  s.weights = [
    { d: '2026-12-17', kg: 71 },
    { d: '2026-12-31', kg: 70 },
  ];
  assert.ok(F.history(s, { today: HT, per: 'tudo' }).summary.verdict.includes('peso −1 kg em 2 semanas'));
  s.weights[0].d = '2026-12-24';
  assert.ok(/em 1 semana[,.]/.test(F.history(s, { today: HT, per: 'tudo' }).summary.verdict));
});

t('importação: pesagem repetida mantém gordura e cintura; __proto__ é descartado do exArchive', () => {
  const m = F.migrate(
    JSON.parse(
      '{"weights":[{"d":"2026-12-10","kg":71,"bf":15,"waist":90},{"d":"2026-12-10","kg":70.5,"waist":89}],"settings":{"exArchive":{"__proto__":{"n":"X","kind":"kg"},"a":{"n":"Ok","kind":"kg"}}}}',
    ),
    HT,
  );
  assert.deepStrictEqual(m.weights, [{ d: '2026-12-10', kg: 70.5, waist: 89, bf: 15 }]);
  assert.deepStrictEqual(Object.keys(m.settings.exArchive), ['a']);
  assert.strictEqual(Object.getPrototypeOf(m.settings.exArchive), Object.prototype);
});

t('exArchive: normalização, validação, limite e idempotência', () => {
  const s = F.defaultState('2026-12-01');
  assert.deepStrictEqual(s.settings.exArchive, {});
  F.archiveExercise(s, { id: 'x1', n: 'A'.repeat(80), kind: 'corpo' });
  assert.strictEqual(s.settings.exArchive.x1.n.length, 60);
  for (let i = 0; i < 205; i++) F.archiveExercise(s, { id: 'e' + i, n: 'Ex ' + i, kind: 'kg' });
  assert.strictEqual(Object.keys(s.settings.exArchive).length, 200);
  assert.ok(!s.settings.exArchive.x1);
  assert.ok(s.settings.exArchive.e204);
  assert.strictEqual(F.validate({ settings: { exArchive: { a: { n: 'x'.repeat(61), kind: 'kg' } } } }) !== null, true);
  assert.strictEqual(F.validate({ settings: { exArchive: { a: { n: 'ok', kind: 'xx' } } } }) !== null, true);
  assert.strictEqual(F.validate({ settings: { exArchive: { a: 'ok' } } }) !== null, true);
  const big = {};
  for (let i = 0; i < 201; i++) big['k' + i] = { n: 'n', kind: 'kg' };
  assert.ok(F.validate({ settings: { exArchive: big } }));
  assert.strictEqual(F.validate({ settings: { exArchive: { a: { n: 'Ok', kind: 'tempo' } } } }), null);
  const m = F.migrate(
    { settings: { exArchive: { a: { n: 'Ok', kind: 'tempo' }, b: { n: '', kind: 'kg' }, c: 5 } } },
    '2026-12-31',
  );
  assert.deepStrictEqual(m.settings.exArchive, { a: { n: 'Ok', kind: 'tempo' } });
  assert.strictEqual(m.v, 2);
  assert.deepStrictEqual(F.migrate(JSON.parse(JSON.stringify(m)), '2026-12-31'), m);
  // dados antigos (sem o campo) continuam iguais
  assert.deepStrictEqual(F.migrate({ settings: {} }, '2026-12-31').settings.exArchive, {});
});

t('history: desempenho com 400 dias e 20 exercícios (< 50 ms)', () => {
  const s = F.defaultState('2025-11-01');
  for (let i = 0; i < 20; i++)
    s.plan.B.ex.push({
      id: 'p' + i,
      o: String(i),
      n: 'Ex ' + i,
      sets: 3,
      min: 5,
      max: 8,
      kind: 'kg',
      load: 10,
      step: 2.5,
      g: '',
      tip: '',
      q: '',
    });
  for (let i = 0; i < 400; i++) {
    const d = F.addDays('2025-11-01', i),
      sets = {};
    for (let k = 0; k < 20; k++) sets['p' + k] = [{ r: 6, l: 10 + (i >> 4) }];
    s.logs[d] = { sets: sets, h: { water: 3000 } };
    if (i % 3 === 0) s.weights.push({ d: d, kg: 80 - i / 20 });
  }
  F.freeze(s, '2026-12-31');
  const t0 = Date.now();
  const h = F.history(s, { today: '2026-12-31', per: 'tudo' });
  const ms = Date.now() - t0;
  assert.ok(ms < 50, 'history levou ' + ms + ' ms');
  assert.strictEqual(h.strength.length, 20);
  assert.strictEqual(h.days.length, 182);
});

t('migrate: marca de exemplo é preservada e idempotente', () => {
  const s = F.seedDemo('2026-12-31');
  s.settings.demo = true;
  const m = F.migrate(JSON.parse(JSON.stringify(s)), '2026-12-31');
  assert.strictEqual(m.settings.demo, true);
  assert.deepStrictEqual(F.migrate(JSON.parse(JSON.stringify(m)), '2026-12-31'), m);
  assert.strictEqual(F.migrate({ settings: {} }, '2026-12-31').settings.demo, undefined);
  assert.strictEqual(F.migrate({ settings: { demo: 'sim' } }, '2026-12-31').settings.demo, undefined);
});

t('aviso de backup', () => {
  const s = F.defaultState('2026-12-01'),
    T = '2026-12-31';
  for (let i = 1; i <= 6; i++) s.logs['2026-12-0' + i] = { h: { ice: true } };
  assert.strictEqual(F.backupDue(s, T, null, null), false, '6 dias');
  s.logs['2026-12-07'] = {}; // log sem registro não conta
  assert.strictEqual(F.backupDue(s, T, null, null), false);
  s.logs['2026-12-07'] = { h: { ice: true } };
  assert.strictEqual(F.backupDue(s, T, null, null), true, '7 dias sem backup');
  assert.strictEqual(F.backupDue(s, T, '2026-12-17', null), false, 'backup há 14 dias');
  assert.strictEqual(F.backupDue(s, T, '2026-12-16', null), true, 'backup há 15 dias');
  assert.strictEqual(F.backupDue(s, T, null, '2026-12-25'), false, 'adiado há 6 dias');
  assert.strictEqual(F.backupDue(s, T, null, '2026-12-24'), true, 'adiamento vencido');
  s.settings.demo = true;
  assert.strictEqual(F.backupDue(s, T, null, null), false, 'nunca no exemplo');
});

t('limites de números: mesmos para a interface e para migrate', () => {
  assert.ok(
    F.inRange('kg', 20) &&
      F.inRange('kg', 400) &&
      !F.inRange('kg', 19.9) &&
      !F.inRange('kg', 721) &&
      !F.inRange('kg', NaN),
  );
  assert.ok(F.inRange('bf', 0.1) && !F.inRange('bf', 0) && !F.inRange('bf', 81));
  assert.ok(F.inRange('waist', 20) && !F.inRange('waist', 301));
  assert.ok(!F.inRange('wg', 6) && F.inRange('wg', 65) && !F.inRange('months', 25) && !F.inRange('steps', 99));
  Object.keys(F.RANGE).forEach((k) => assert.ok(F.RANGE[k][0] < F.RANGE[k][1], k));
  const m = F.migrate(
    {
      settings: { wg: 6, habits: { water: 50 } },
      weights: [
        { d: '2026-12-01', kg: 721 },
        { d: '2026-12-02', kg: 400, bf: 81, waist: 300 },
      ],
    },
    '2026-12-31',
  );
  assert.strictEqual(m.settings.wg, 65);
  assert.strictEqual(m.settings.habits.water, 3);
  assert.deepStrictEqual(m.weights, [{ d: '2026-12-02', kg: 400, waist: 300 }]);
});

t('resumo do backup: dias com XP, pesagens e último registro', () => {
  const s = F.defaultState('2026-12-01');
  assert.deepStrictEqual(F.backupSummary(s), { days: 0, weights: 0, last: null });
  s.logs['2026-12-02'] = { h: { ice: true } };
  s.logs['2026-12-09'] = {};
  s.weights.push({ d: '2026-12-05', kg: 70 });
  assert.deepStrictEqual(F.backupSummary(s), { days: 2, weights: 1, last: '2026-12-05' });
  const x = (days, last) => ({ days, weights: 0, last });
  assert.ok(F.backupLooksOlder(x(0, null), x(0, null)));
  assert.ok(F.backupLooksOlder(x(1, '2026-12-05'), x(2, '2026-12-05')));
  assert.ok(F.backupLooksOlder(x(3, '2026-12-04'), x(2, '2026-12-05')));
  assert.ok(!F.backupLooksOlder(x(2, '2026-12-05'), x(2, '2026-12-05')));
  assert.ok(!F.backupLooksOlder(x(1, '2026-12-05'), x(0, null)));
});

t('próxima patente e XP que falta', () => {
  assert.deepStrictEqual([1, 4, 5, 9, 10, 20, 30, 39, 40, 99].map(F.rankOf), [
    'NOVATO',
    'NOVATO',
    'APRENDIZ',
    'APRENDIZ',
    'GUERREIRO',
    'VETERANO',
    'MESTRE',
    'MESTRE',
    'LENDA',
    'LENDA',
  ]);
  assert.deepStrictEqual(F.nextRank(0), { level: 5, name: 'APRENDIZ', xp: 650 + 800 + 950 + 1100 });
  assert.strictEqual(F.nextRank(700).xp, 650 + 800 + 950 + 1100 - 700);
  assert.strictEqual(F.levelInfo(F.nextRank(700).xp + 700).level, 5);
  let cum = 0;
  for (let l = 1; l < 40; l++) cum += F.costOf(l);
  assert.strictEqual(F.nextRank(cum), null);
  assert.strictEqual(F.nextRank(cum - 1).name, 'LENDA');
});

console.log('\n' + n + ' testes passaram');
