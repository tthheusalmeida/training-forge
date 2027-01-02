const assert = require('assert');
const core = require('../app/core.js');

let testCount = 0;
function test(name, body) {
  body();
  testCount++;
  console.log('ok', name);
}

test('datas', () => {
  assert.strictEqual(core.addDays('2026-12-31', 1), '2027-01-01');
  assert.strictEqual(core.differenceInDays('2027-01-01', '2026-12-31'), 1);
  assert.strictEqual(core.weekdayOf('2026-12-31'), 4); // quinta
  assert.strictEqual(core.weekStart('2026-12-31'), '2026-12-27'); // domingo
  assert.strictEqual(core.weekStart('2026-12-27'), '2026-12-27'); // o próprio domingo
});

test('nível', () => {
  assert.deepStrictEqual(core.levelInfo(0).level, 1);
  assert.strictEqual(core.levelInfo(649).level, 1);
  assert.strictEqual(core.levelInfo(650).level, 2);
  assert.strictEqual(core.levelInfo(4749).level, 5);
  assert.strictEqual(core.levelInfo(4750).level, 6);
  const levelProgress = core.levelInfo(650 + 800 + 100);
  assert.strictEqual(levelProgress.level, 3);
  assert.strictEqual(levelProgress.cur, 100);
  assert.strictEqual(levelProgress.need, 950);
  // nível 40 só perto do fim dos 6 meses: custo acumulado ~136 mil XP (semana perfeita ~6,6 mil)
  let cumulative = 0;
  for (let level = 1; level < 40; level++) cumulative += core.levelCost(level);
  assert.strictEqual(cumulative, 136500);
  assert.ok(cumulative / 6590 > 20, 'nível 40 antes da semana 20 de uma semana perfeita');
  assert.ok(core.levelCost(1) <= 700, 'níveis iniciais continuam rápidos');
  assert.strictEqual(core.rankOf(1), 'Júnior 5ª classe');
  assert.strictEqual(core.rankOf(40), 'Intermediário 1ª classe');
  assert.strictEqual(core.rankOf(69), 'Rei Mago');
});

test('XP de um dia de treino completo', () => {
  const state = core.defaultState('2026-12-28'); // segunda
  const date = '2026-12-28';
  state.logs[date] = { sets: {}, h: {} };
  core.defaultPlan().A.ex.forEach((exercise) => {
    state.logs[date].sets[exercise.id] = Array.from({ length: exercise.sets }, () => ({ r: exercise.min, l: 10 }));
  });
  const total = 4 + 4 + 4 + 3 + 3 + 3; // 21 séries
  const breakdown = core.dayBreakdown(state, date);
  assert.strictEqual(breakdown.sets, total);
  assert.strictEqual(breakdown.setsXP, total * 50);
  assert.ok(breakdown.complete);
  assert.strictEqual(breakdown.total, total * 50 + 150);
});

test('treino incompleto não dá bônus', () => {
  const state = core.defaultState('2026-12-28');
  state.logs['2026-12-28'] = {
    sets: {
      a1: [
        { r: 5, l: 40 },
        { r: 5, l: 40 },
      ],
    },
  };
  const breakdown = core.dayBreakdown(state, '2026-12-28');
  assert.strictEqual(breakdown.complete, false);
  assert.strictEqual(breakdown.total, 100);
});

test('hábitos, bônus de todos e peso', () => {
  const state = core.defaultState('2026-12-28');
  const date = '2026-12-29';
  state.logs[date] = { h: { water: 3000, protein: 140, sleep: 7, steps: 8000, ice: true } };
  state.weights.push({ d: date, kg: 71.8 });
  const breakdown = core.dayBreakdown(state, date);
  assert.strictEqual(breakdown.habits.length, 5);
  assert.strictEqual(breakdown.habitsXP, 150);
  assert.strictEqual(breakdown.allXP, 100);
  assert.strictEqual(breakdown.weighXP, 20);
  state.logs[date].h.water = 2999;
  assert.strictEqual(core.dayBreakdown(state, date).habits.length, 4);
});

test('corrida e luta', () => {
  const state = core.defaultState('2026-12-28');
  const date = '2026-12-29'; // terça
  assert.strictEqual(core.workoutFor(state, date), 'R');
  assert.ok(core.activityIdsOn(state, date).indexOf('fight') >= 0);
  state.logs[date] = { run: { done: true }, acts: { fight: { done: true, xp: 250, n: 'Luta' } } };
  assert.strictEqual(core.dayBreakdown(state, date).total, 300 + 250);
});

test('troca de treino do dia', () => {
  const state = core.defaultState('2026-12-28');
  assert.strictEqual(core.workoutFor(state, '2026-12-28'), 'A');
  state.logs['2026-12-28'] = { wk: 'C' };
  assert.strictEqual(core.workoutFor(state, '2026-12-28'), 'C');
  state.logs['2026-12-28'] = { wk: null };
  assert.strictEqual(core.workoutFor(state, '2026-12-28'), null);
});

test('sequência: descanso e hoje vazio não quebram', () => {
  const state = core.defaultState('2026-12-21'); // segunda
  const markActive = (date) => {
    state.logs[date] = { h: { ice: true } };
  };
  // seg 21 ... sex 25 ativos, sáb/dom descanso, seg 28 ativo
  ['2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24', '2026-12-25', '2026-12-28'].forEach(markActive);
  const xpMap = core.xpByDate(state);
  assert.strictEqual(core.streak(state, '2026-12-28', xpMap), 6);
  assert.strictEqual(core.streak(state, '2026-12-29', xpMap), 6); // terça ainda vazia: não quebra
  assert.strictEqual(core.streak(state, '2026-12-30', xpMap), 0); // terça passou vazia (dia de corrida): quebra
});

test('sequência quebra em dia útil perdido', () => {
  const state = core.defaultState('2026-12-21');
  ['2026-12-21', '2026-12-22', '2026-12-24'].forEach((date) => {
    state.logs[date] = { h: { ice: true } };
  }); // quarta 23 perdida
  const xpMap = core.xpByDate(state);
  assert.strictEqual(core.streak(state, '2026-12-24', xpMap), 1);
});

test('sequência de fim de semana', () => {
  const state = core.defaultState('2026-12-21');
  ['2026-12-25', '2026-12-28'].forEach((date) => {
    state.logs[date] = { h: { ice: true } };
  });
  ['2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24'].forEach((date) => {
    state.logs[date] = { h: { ice: true } };
  });
  const xpMap = core.xpByDate(state);
  assert.strictEqual(core.streak(state, '2026-12-28', xpMap), 6);
});

test('peso: série, tendência e semanas até a meta', () => {
  const state = core.defaultState('2026-12-01');
  const initialSeries = core.weightSeries(state);
  assert.strictEqual(initialSeries.length, 1);
  assert.strictEqual(initialSeries[0].kg, 72);
  for (let index = 1; index <= 28; index += 2)
    state.weights.push({ d: core.addDays('2026-12-01', index), kg: Math.round((72 - index * 0.05) * 100) / 100 });
  const series = core.weightSeries(state);
  const slope = core.weightSlope(series, '2026-12-29');
  assert.ok(slope < -0.3 && slope > -0.4, 'slope ' + slope);
  const current = series[series.length - 1].kg;
  const weeks = core.weeksToGoal(current, 65, slope);
  assert.ok(weeks > 10 && weeks < 20, 'wks ' + weeks);
  assert.strictEqual(core.weeksToGoal(64, 65, slope), 0);
  assert.strictEqual(core.weeksToGoal(70, 65, null), null);
  assert.strictEqual(core.weeksToGoal(70, 65, 0.1), null);
});

test('progressão: sugere subir carga quando fecha o topo', () => {
  const state = core.defaultState('2026-12-14');
  const exercise = state.plan.A.ex[0]; // agachamento 4x5-8
  state.logs['2026-12-14'] = { sets: { [exercise.id]: [8, 8, 8, 8].map((reps) => ({ r: reps, l: 50 })) } };
  const today = core.exerciseToday(state, exercise, '2026-12-21');
  assert.ok(today.suggestion);
  assert.strictEqual(today.suggestion.load, 52.5);
  assert.strictEqual(today.load, 50);
  assert.deepStrictEqual(today.targets, [8, 8, 8, 8]);
  // aplicar: recomeça do mínimo com a carga nova
  state.logs['2026-12-21'] = { loads: { [exercise.id]: 52.5 } };
  const afterApply = core.exerciseToday(state, exercise, '2026-12-21');
  assert.strictEqual(afterApply.suggestion, null);
  assert.strictEqual(afterApply.load, 52.5);
  assert.deepStrictEqual(afterApply.targets, [5, 5, 5, 5]);
});

test('dupla progressão: parte do mínimo e sobe 1 rep por sessão até o topo', () => {
  const state = core.defaultState('2026-12-01');
  const exercise = state.plan.A.ex[0]; // 4x5-8
  let date = '2026-12-01',
    seen = [];
  for (let index = 0; index < 5; index++) {
    const today = core.exerciseToday(state, exercise, date);
    seen.push(today.targets.join(','));
    state.logs[date] = { sets: { [exercise.id]: today.targets.map((reps) => ({ r: reps, l: today.load })) } }; // um toque por série
    date = core.addDays(date, 7);
  }
  assert.deepStrictEqual(seen, ['5,5,5,5', '6,6,6,6', '7,7,7,7', '8,8,8,8', '8,8,8,8']);
  const last = core.exerciseToday(state, exercise, date);
  assert.ok(last.suggestion && last.suggestion.load === 42.5);
});

test('progressão: série pulada não desalinha os alvos', () => {
  const state = core.defaultState('2026-12-14');
  const exercise = state.plan.A.ex[0];
  state.logs['2026-12-14'] = { sets: { [exercise.id]: [{ r: 8, l: 50 }, null, { r: 7, l: 50 }, { r: 5, l: 50 }] } };
  const today = core.exerciseToday(state, exercise, '2026-12-21');
  assert.deepStrictEqual(today.targets, [8, 6, 8, 6]); // 2ª série pulada: usa o menor feito (5) +1; as outras mantêm a posição
});

test('progressão: carga de trabalho é a maior, não a da última série (drop-set)', () => {
  const state = core.defaultState('2026-12-14');
  const exercise = state.plan.A.ex[0];
  state.logs['2026-12-14'] = {
    sets: {
      [exercise.id]: [
        { r: 8, l: 50 },
        { r: 8, l: 50 },
        { r: 8, l: 50 },
        { r: 8, l: 40 },
      ],
    },
  };
  const today = core.exerciseToday(state, exercise, '2026-12-21');
  assert.strictEqual(today.load, 50);
  assert.strictEqual(today.suggestion.load, 52.5);
});

test('sem topo fechado: sem sugestão, meta sobe 1 rep (até o máximo)', () => {
  const state = core.defaultState('2026-12-14');
  const exercise = state.plan.A.ex[0];
  state.logs['2026-12-14'] = { sets: { [exercise.id]: [8, 7, 6, 5].map((reps) => ({ r: reps, l: 50 })) } };
  const today = core.exerciseToday(state, exercise, '2026-12-21');
  assert.strictEqual(today.suggestion, null);
  assert.deepStrictEqual(today.targets, [8, 8, 7, 6]);
});

test('exercício sem histórico usa carga padrão e mínimo', () => {
  const state = core.defaultState('2026-12-14');
  const exercise = state.plan.A.ex[0];
  const today = core.exerciseToday(state, exercise, '2026-12-14');
  assert.strictEqual(today.load, 40);
  assert.deepStrictEqual(today.targets, [5, 5, 5, 5]);
  assert.strictEqual(today.active, 0);
});

test('corrida: semana avança pelas corridas feitas, não só pelo calendário', () => {
  const state = core.defaultState('2026-12-28');
  assert.strictEqual(core.runWeek(state, '2026-12-29'), 1);
  assert.ok(/1 min trotando/.test(core.runInstructions(state, '2026-12-29')));
  // 6 semanas depois sem ter corrido: continua na etapa 1 (não pula para corrida contínua)
  assert.strictEqual(core.programWeek(state, '2027-02-09'), 7);
  assert.strictEqual(core.runWeek(state, '2027-02-09'), 1);
  assert.ok(/1 min trotando/.test(core.runInstructions(state, '2027-02-09')));
  // 2 corridas feitas na semana 1 -> semana 2 (vira 3 depois de 4 corridas)
  state.logs['2026-12-29'] = { run: { done: true } };
  state.logs['2026-12-31'] = { run: { done: true } };
  assert.strictEqual(core.runWeek(state, '2027-01-05'), 2);
  state.logs['2027-01-05'] = { run: { done: true } };
  state.logs['2027-01-07'] = { run: { done: true } };
  assert.strictEqual(core.runWeek(state, '2027-01-12'), 3);
  assert.ok(/2 min trotando/.test(core.runInstructions(state, '2027-01-12')));
  // nunca mais rápido que o calendário
  const other = core.defaultState('2026-12-28');
  for (let index = 0; index < 12; index++) other.logs[core.addDays('2026-12-28', index)] = { run: { done: true } };
  assert.strictEqual(core.runWeek(other, '2027-01-12'), core.programWeek(other, '2027-01-12'));
});

test('corrida: semana 9+ alterna terça/quinta pela contagem de corridas', () => {
  const state = core.defaultState('2026-01-05');
  for (let index = 0; index < 16; index++) state.logs[core.addDays('2026-01-06', index * 3)] = { run: { done: true } };
  assert.strictEqual(core.runWeek(state, '2026-03-30'), 9);
  assert.ok(/leve/.test(core.runInstructions(state, '2026-03-30'))); // 16 feitas: par -> terça
  state.logs[core.addDays('2026-01-06', 16 * 3)] = { run: { done: true } };
  assert.ok(/tiros/.test(core.runInstructions(state, '2026-04-03')));
});

test('parse numérico pt-BR', () => {
  assert.strictEqual(core.parseNumber('8.500'), 8500);
  assert.strictEqual(core.parseNumber('8,5'), 8.5);
  assert.strictEqual(core.parseNumber('1.234.567'), 1234567);
  assert.strictEqual(core.parseNumber('1.234,5'), 1234.5);
  assert.strictEqual(core.parseNumber('2.000'), 2000);
  assert.strictEqual(core.parseNumber('72.3', false), 72.3);
  assert.strictEqual(core.parseNumber('2.500', false), 2.5);
  assert.strictEqual(core.parseNumber('71,6', false), 71.6);
  assert.strictEqual(core.parseNumber('1,234.5'), 1234.5);
  assert.ok(isNaN(core.parseNumber('')) && isNaN(core.parseNumber('abc')));
});

test('XP já ganho não muda ao mudar metas ou cronograma', () => {
  const state = core.defaultState('2026-12-21');
  state.logs['2026-12-22'] = { h: { water: 3000, protein: 140, sleep: 7, steps: 8000, ice: true } };
  state.logs['2026-12-23'] = { sets: {} };
  core.defaultPlan().B.ex.forEach((exercise) => {
    state.logs['2026-12-23'].sets[exercise.id] = Array.from({ length: exercise.sets }, () => ({
      r: exercise.min,
      l: 10,
    }));
  });
  const before = core.totalXP(state);
  const migrated = core.migrate(JSON.parse(JSON.stringify(state)), '2026-12-31'); // dados antigos sem retrato: congela os dias passados
  assert.strictEqual(core.totalXP(migrated), before);
  migrated.settings.habits.steps = 20000;
  migrated.settings.habits.protein = 250;
  migrated.settings.habits.water = 6;
  core.editSchedule(migrated, '2026-12-31', () => {
    migrated.settings.schedule[3] = null;
    migrated.settings.schedule[2] = 'A';
    migrated.settings.activities[0].days = [4];
  });
  assert.strictEqual(core.totalXP(migrated), before, 'metas/cronograma novos não reescrevem o passado');
  assert.strictEqual(core.dayBreakdown(migrated, '2026-12-23').complete, true);
  assert.strictEqual(core.workoutFor(migrated, '2026-12-23'), 'B');
  assert.strictEqual(core.workoutFor(migrated, '2026-12-30'), 'B'); // quarta passada continua B; descanso vale de hoje em diante
  assert.strictEqual(core.workoutFor(migrated, '2027-01-06'), null);
  assert.ok(core.activityIdsOn(migrated, '2026-12-22').indexOf('fight') >= 0); // terça passada tinha luta
  assert.ok(core.activityIdsOn(migrated, '2027-01-05').indexOf('fight') < 0);
  // sobrevive a salvar/ler
  const reloaded = core.migrate(JSON.parse(JSON.stringify(migrated)), '2026-12-31');
  assert.strictEqual(core.totalXP(reloaded), before);
  // sem retrato (hoje), valem as metas atuais
  migrated.logs['2026-12-31'] = { h: { steps: 9000 } };
  assert.strictEqual(core.habitDone(migrated, '2026-12-31', 'steps'), false);
});

test('reeditar um dia passado só reavalia o que mudou', () => {
  const state = core.defaultState('2026-12-21');
  state.logs['2026-12-22'] = { h: { water: 3000, steps: 8000 } };
  core.freezePastDays(state, '2026-12-31');
  state.settings.habits.steps = 12000;
  state.settings.habits.water = 4;
  state.logs['2026-12-22'].h.protein = 150;
  core.stampDay(state, '2026-12-22');
  assert.ok(
    core.habitDone(state, '2026-12-22', 'water') &&
      core.habitDone(state, '2026-12-22', 'steps') &&
      core.habitDone(state, '2026-12-22', 'protein'),
  );
});

test('peso: projeção exige 3 pesagens em 14 dias e é suavizada', () => {
  const state = core.defaultState('2026-12-01');
  state.weights.push({ d: '2026-12-10', kg: 71 }, { d: '2026-12-20', kg: 70.5 });
  assert.strictEqual(core.weightSlope(core.weightSeries(state), '2026-12-21'), null); // só 2 pesagens nos últimos 14 dias
  state.weights.push({ d: '2026-12-15', kg: 70.8 }, { d: '2026-12-27', kg: 70.2 });
  const series = core.weightSeries(state),
    slope = core.weightSlope(series, '2026-12-28'),
    fit = core.weightFit(series, '2026-12-28');
  assert.ok(slope < 0 && fit !== null && Math.abs(fit - 70.2) < 0.6);
  // uma pesagem ruim (retenção) move o peso suavizado menos que o valor bruto
  const other = JSON.parse(JSON.stringify(state));
  other.weights[other.weights.length - 1].kg = 71.8;
  const otherFit = core.weightFit(core.weightSeries(other), '2026-12-28');
  assert.ok(Math.abs(otherFit - fit) < 1.6 - 0.3, 'fit ' + fit + ' -> ' + otherFit);
});

test('importação: valida e normaliza formatos ruins', () => {
  assert.ok(
    core.validate([]) &&
      core.validate(null) &&
      core.validate({}) &&
      core.validate({ a: 1 }) &&
      core.validate({ logs: [] }) &&
      core.validate({ weights: {} }) &&
      core.validate({ v: 9, logs: {} }),
  );
  assert.strictEqual(core.validate({ settings: {}, plan: { A: { ex: [] } } }), null);
  const bad = core.migrate(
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
    core.xpByDate(bad);
    core.weightSeries(bad);
    core.plannedSets(bad, 'A');
    core.exerciseToday(bad, bad.plan.C.ex[0], '2026-12-31');
    core.streak(bad, '2026-12-31');
  });
});

const fileSystem = require('fs');
const readV1 = () => JSON.parse(fileSystem.readFileSync(__dirname + '/fixtures/v1-backup.json', 'utf8'));
const V1_XP = 40930,
  V1_STREAK = 18,
  V1_FIGHT_DAYS = 14; // calculados pelo app v1 (core.js anterior) sobre o mesmo arquivo

test('migração v1→v2: XP e sequência idênticos, luta vira atividade', () => {
  const migrated = core.migrate(readV1(), '2026-12-31');
  assert.strictEqual(migrated.v, 2);
  assert.strictEqual(core.totalXP(migrated), V1_XP);
  assert.strictEqual(core.streak(migrated, '2026-12-31'), V1_STREAK);
  const fight = migrated.settings.activities[0];
  assert.strictEqual(fight.id, 'fight');
  assert.strictEqual(fight.name, 'Luta');
  assert.strictEqual(fight.xp, 250);
  assert.strictEqual(fight.streak, true);
  assert.strictEqual(fight.time, '19:30');
  assert.deepStrictEqual(fight.days, [2, 4]);
  assert.strictEqual(fight.remind.lead, 60); // lembrete antigo 18:30 -> 60 min antes de 19:30
  assert.strictEqual(
    Object.keys(migrated.logs).filter(
      (date) => migrated.logs[date].acts && migrated.logs[date].acts.fight && migrated.logs[date].acts.fight.done,
    ).length,
    V1_FIGHT_DAYS,
  );
  assert.strictEqual(migrated.settings.fight, undefined);
  assert.ok(migrated.settings.notif.items.every((item) => item.id !== 'fight'));
  Object.keys(migrated.logs).forEach((date) => {
    assert.strictEqual(migrated.logs[date].fightDone, undefined);
    assert.strictEqual(migrated.logs[date].fightOn, undefined);
  });
});

test('migração: fightOn sem fightDone vira linha extra sem XP; schedHist.fight vira acts', () => {
  const migrated = core.migrate(readV1(), '2026-12-31');
  assert.deepStrictEqual(migrated.logs['2026-12-30'].actOn, ['fight']);
  assert.ok(!migrated.logs['2026-12-30'].acts || !migrated.logs['2026-12-30'].acts.fight);
  assert.ok(migrated.settings.schedHist.every((entry) => entry.acts && entry.fight === undefined));
  assert.deepStrictEqual(migrated.settings.schedHist[0].acts.fight, [2, 4]);
  assert.deepStrictEqual(migrated.settings.schedHist[1].acts.fight, [4]);
  const rows = core.dayActivities(migrated, '2026-12-30');
  assert.ok(rows.some((row) => row.id === 'fight' && row.extra && !row.done));
});

test('migração é idempotente e export é v2', () => {
  const first = core.migrate(readV1(), '2026-12-31'),
    second = core.migrate(JSON.parse(JSON.stringify(first)), '2026-12-31');
  assert.deepStrictEqual(second, first);
  assert.deepStrictEqual(core.migrate(JSON.parse(JSON.stringify(second)), '2026-12-31'), first);
  assert.strictEqual(core.totalXP(second), V1_XP);
  const demo = core.migrate(core.createDemoState('2026-12-31'), '2026-12-31');
  assert.deepStrictEqual(core.migrate(JSON.parse(JSON.stringify(demo)), '2026-12-31'), demo);
});

test('atividades: XP congelado, remover e mudar XP não alteram dias marcados', () => {
  const state = core.defaultState('2026-12-01');
  core.editSchedule(state, '2026-12-01', () => {
    state.settings.activities.push({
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
  state.logs['2026-12-22'] = {
    acts: { fight: { done: true, xp: 250, n: 'Luta' }, a_nat: { done: true, xp: 200, n: 'Natação' } },
  };
  const initialXP = core.totalXP(state);
  assert.strictEqual(initialXP, 450);
  const rows = core.dayActivities(state, '2026-12-22');
  assert.deepStrictEqual(
    rows.map((row) => row.id),
    ['a_nat', 'fight'],
  ); // ordenadas por horário
  state.settings.activities[0].xp = 100;
  state.settings.activities[0].name = 'Jiu-jitsu';
  assert.strictEqual(core.totalXP(state), initialXP);
  core.editSchedule(state, '2026-12-31', () => {
    state.settings.activities = state.settings.activities.filter((activity) => activity.id !== 'fight');
  });
  assert.strictEqual(core.totalXP(state), initialXP);
  const removed = core.dayActivities(state, '2026-12-22').find((row) => row.id === 'fight');
  assert.ok(removed && removed.done && removed.removed && removed.name === 'Luta' && removed.xp === 250);
});

test('sequência com atividades: streak:true quebra, streak:false não, feita conta, editar hoje não muda ontem', () => {
  const state = core.defaultState('2026-12-21');
  state.settings.schedule = { 0: null, 1: null, 2: null, 3: null, 4: null, 5: null, 6: null };
  state.settings.activities = [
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
  state.logs['2026-12-21'] = { h: { ice: true } }; // segunda: ativa
  state.logs['2026-12-22'] = { h: { ice: true }, acts: { a1: { done: true, xp: 100, n: 'Yoga' } } };
  // quarta (a2, streak:false) perdida não quebra; terça feita conta
  assert.strictEqual(core.streak(state, '2026-12-24'), 2);
  // terça sem fazer a1 (streak:true) quebra
  state.logs['2026-12-22'] = {};
  state.logs['2026-12-23'] = { h: { ice: true } };
  assert.strictEqual(core.streak(state, '2026-12-23'), 1);
  // pausar/remover hoje não altera a terça passada
  core.editSchedule(state, '2026-12-28', () => {
    state.settings.activities[0].on = false;
  });
  assert.strictEqual(core.streak(state, '2026-12-23'), 1);
  assert.ok(
    core.activityIdsOn(state, '2026-12-22').indexOf('a1') >= 0 &&
      core.activityIdsOn(state, '2027-01-05').indexOf('a1') < 0,
  );
});

test('hábitos: desativar muda o bônus só de hoje em diante (snap.act)', () => {
  const state = core.defaultState('2026-12-21');
  state.logs['2026-12-22'] = { h: { water: 3000, protein: 140, sleep: 7, steps: 8000, ice: true } };
  core.freezePastDays(state, '2026-12-31');
  assert.ok(core.dayBreakdown(state, '2026-12-22').allHabits);
  state.settings.habitDefs.forEach((habit) => {
    if (habit.id === 'steps' || habit.id === 'ice') habit.on = false;
  });
  assert.deepStrictEqual(core.habitKeys(state), ['water', 'protein', 'sleep']);
  assert.strictEqual(core.dayBreakdown(state, '2026-12-22').habitsXP, 150); // dia passado intacto
  assert.strictEqual(core.dayBreakdown(state, '2026-12-22').habitTotal, 5);
  state.logs['2026-12-31'] = { h: { water: 3000, protein: 140, sleep: 7 } };
  const breakdown = core.dayBreakdown(state, '2026-12-31');
  assert.ok(breakdown.allHabits && breakdown.habitTotal === 3 && breakdown.allXP === 100);
  // hábito sim/não
  state.settings.habitDefs.push({ id: 'h_crea', name: 'Creatina', type: 'bool', on: true });
  state.logs['2026-12-31'].h.h_crea = true;
  assert.strictEqual(core.dayBreakdown(state, '2026-12-31').habits.length, 4);
  // só com 1 hábito ativo não há bônus
  state.settings.habitDefs.forEach((habit) => {
    habit.on = habit.id === 'water';
  });
  state.logs['2026-12-31'].h = { water: 3000 };
  assert.ok(!core.dayBreakdown(state, '2026-12-31').allHabits);
  // apagar o hábito customizado preserva o XP do dia passado
  const other = core.defaultState('2026-12-21');
  other.settings.habitDefs.push({ id: 'h_x', name: 'X', type: 'bool', on: true });
  other.logs['2026-12-22'] = { h: { h_x: true } };
  core.freezePastDays(other, '2026-12-31');
  const before = core.totalXP(other);
  other.settings.habitDefs = other.settings.habitDefs.filter((habit) => habit.id !== 'h_x');
  assert.strictEqual(core.totalXP(other), before);
});

test('importação: limites das atividades', () => {
  const baseBackup = () => ({ settings: { activities: [] }, logs: {} });
  const buildActivity = (index) => ({
    id: 'a' + index,
    name: 'N' + index,
    days: [1],
    time: '07:00',
    xp: 100,
    remind: { on: true, lead: 10 },
  });
  let backup = baseBackup();
  for (let index = 0; index < 8; index++) backup.settings.activities.push(buildActivity(index));
  assert.strictEqual(core.validate(backup), null);
  backup.settings.activities.push(buildActivity(8));
  assert.ok(core.validate(backup));
  backup = baseBackup();
  backup.settings.activities = [buildActivity(1), buildActivity(1)];
  assert.ok(core.validate(backup));
  backup = baseBackup();
  backup.settings.activities = [Object.assign(buildActivity(1), { time: '25:99' })];
  assert.ok(core.validate(backup));
  backup = baseBackup();
  backup.settings.activities = [Object.assign(buildActivity(1), { days: [7] })];
  assert.ok(core.validate(backup));
  backup = baseBackup();
  backup.settings.activities = [Object.assign(buildActivity(1), { xp: 5000 })];
  assert.ok(core.validate(backup));
  backup = baseBackup();
  backup.settings.activities = [Object.assign(buildActivity(1), { remind: { on: true, lead: 200 } })];
  assert.ok(core.validate(backup));
  assert.ok(core.validate({ v: 3, logs: {} }));
});

test('.ics: atividades, horário, aviso, fim cruzando meia-noite, escape, dobra e lembretes derivados', () => {
  const state = core.defaultState('2026-12-31');
  state.settings.activities[0].time = '20:15';
  state.settings.activities[0].remind.lead = 30;
  state.settings.activities.push({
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
  const calendar = core.buildIcs(state, '2026-12-31', '20261231T120000Z', 3);
  const unfolded = calendar.replace(/\r\n /g, '');
  assert.ok(
    /UID:forja-fight@forja\.local/.test(unfolded) &&
      /DTSTART:20261231T201500/.test(unfolded) &&
      /BYDAY=TU,TH/.test(unfolded) &&
      /TRIGGER:-PT30M/.test(unfolded) &&
      /SEQUENCE:3/.test(unfolded),
  );
  assert.ok(/DTSTART:20270101T220000\r\nDTEND:20270102T003000/.test(calendar), 'DTEND no dia seguinte');
  assert.ok(/\\,/.test(unfolded) && /\\;/.test(unfolded));
  calendar.split('\r\n').forEach((line) => assert.ok(Buffer.byteLength(line) <= 75, 'linha longa: ' + line));
  assert.ok(/BYDAY=MO,WE,FR/.test(unfolded) && /TRIGGER:-PT20M/.test(unfolded)); // treino: dias A/B/C do cronograma
  // sem nenhum dia R, a corrida não entra; atividade pausada ou sem aviso também não
  state.settings.schedule[2] = null;
  state.settings.schedule[4] = null;
  state.settings.activities[1].remind.on = false;
  const reduced = core.buildIcs(state, '2026-12-31', '20261231T120000Z', 4);
  assert.ok(!/forja-run@/.test(reduced) && !/forja-a_x@/.test(reduced));
  state.settings.notif.items.forEach((item) => {
    item.on = false;
  });
  state.settings.activities.forEach((activity) => {
    activity.on = false;
  });
  assert.strictEqual(core.buildIcs(state, '2026-12-31', 'x', 1), null);
});

test('lembretes migrados: treino e corrida mantêm horário com aviso 0; novos têm aviso 20', () => {
  const migrated = core.migrate(readV1(), '2026-12-31');
  const trainReminder = migrated.settings.notif.items.find((item) => item.id === 'train');
  assert.strictEqual(trainReminder.time, '05:40');
  assert.strictEqual(trainReminder.lead, 0);
  const defaultReminder = core.defaultState('2026-12-31').settings.notif.items.find((item) => item.id === 'run');
  assert.strictEqual(defaultReminder.time, '06:00');
  assert.strictEqual(defaultReminder.lead, 20);
  const withoutRemind = readV1();
  withoutRemind.settings.notif.items.find((item) => item.id === 'fight').on = false;
  assert.strictEqual(core.migrate(withoutRemind, '2026-12-31').settings.activities[0].remind.on, false);
});

test('demo gera atividades e hábitos do novo modelo', () => {
  const state = core.createDemoState('2026-12-31');
  assert.strictEqual(state.v, 2);
  assert.strictEqual(state.settings.activities.length, 1);
  assert.strictEqual(state.settings.habitDefs.length, 5);
  assert.ok(Object.keys(state.logs).some((date) => state.logs[date].acts && state.logs[date].acts.fight));
});

test('nomes com HTML ficam como texto no modelo (esc é feito na UI) e são limitados a 24', () => {
  const migrated = core.migrate(
    { settings: { activities: [{ id: 'z', name: '<img src=x onerror=1>' + 'a'.repeat(40), days: [1] }] } },
    '2026-12-31',
  );
  assert.strictEqual(migrated.settings.activities[0].name.length, 24);
});

/* ---- Evolução histórica (Progresso): dados de referência calculados à mão ---- */
function histState() {
  const state = core.defaultState('2026-12-01'); // terça; cronograma padrão: seg A, qua B, sex C, ter/qui R
  const exercise = state.plan.A.ex[0];
  exercise.id = 'sq';
  exercise.n = 'Agachamento';
  exercise.kind = 'kg';
  exercise.min = 5;
  state.plan.A.ex.push(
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
  const buildSnapshot = (workoutKey, complete) => ({ hd: [], v: {}, k: workoutKey, n: 1, cmp: complete, act: [] });
  state.logs['2026-12-07'] = {
    sets: {
      sq: [
        { r: 5, l: 40 },
        { r: 6, l: 50 },
        { r: 4, l: 60 },
      ],
    },
    snap: buildSnapshot('A', true),
  };
  state.logs['2026-12-08'] = {
    sets: {
      pu: [
        { r: 8, l: 0 },
        { r: 10, l: 0 },
      ],
    },
    run: { done: true, min: 30, km: 5 },
  };
  state.logs['2026-12-09'] = { sets: { pl: [{ r: 30 }, { r: 45 }] } };
  state.logs['2026-12-10'] = { sets: { gone: [{ r: 5, l: 20 }] } };
  state.logs['2026-12-14'] = {
    sets: {
      sq: [
        { r: 5, l: 50 },
        { r: 5, l: 55 },
        { r: 3, l: 70 },
      ],
    },
    snap: buildSnapshot('A', false),
  };
  state.logs['2026-12-15'] = { sets: { pu: [{ r: 12, l: 2.5 }] }, run: { done: true, min: 40 } };
  state.logs['2026-12-21'] = { sets: { sq: [{ r: 6, l: 60 }] }, snap: buildSnapshot('A', true) };
  state.logs['2026-12-22'] = { run: { done: true, min: 35, km: 7 } };
  state.logs['2026-12-28'] = { snap: buildSnapshot('A', true) };
  state.weights = [
    { d: '2026-12-01', kg: 72, bf: 15, waist: 90 },
    { d: '2026-12-10', kg: 71 },
    { d: '2026-12-10', kg: 70.5 },
    { d: '2026-12-31', kg: 69.5, waist: 86 },
  ];
  return state;
}
const HISTORY_TODAY = '2026-12-31';

test('periodRange: 4 semanas, 3 meses e tudo alinhados ao domingo', () => {
  const state = histState();
  assert.deepStrictEqual(core.periodRange(state, HISTORY_TODAY, '4s'), {
    period: '4s',
    from: '2026-12-06',
    to: HISTORY_TODAY,
  });
  assert.strictEqual(core.periodRange(state, HISTORY_TODAY, '3m').from, '2026-10-04');
  assert.strictEqual(core.periodRange(state, HISTORY_TODAY, 'tudo').from, '2026-11-29');
  assert.strictEqual(core.defaultPeriod(state, HISTORY_TODAY), 'tudo');
});

test('history: pura (não altera o estado)', () => {
  const state = histState(),
    before = JSON.stringify(state);
  core.history(state, { today: HISTORY_TODAY, period: 'tudo' });
  assert.strictEqual(JSON.stringify(state), before);
});

test('history.body: uma medição por data (vale a última), lacunas > 14 dias, início e Metas', () => {
  const body = core.history(histState(), { today: HISTORY_TODAY, period: 'tudo' }).body;
  assert.deepStrictEqual(
    body.kg.pts.map((point) => [point.d, point.v, point.gap]),
    [
      ['2026-12-01', 72, false],
      ['2026-12-10', 70.5, false],
      ['2026-12-31', 69.5, true],
    ],
  );
  assert.deepStrictEqual(
    body.bf.pts.map((point) => point.v),
    [15],
  );
  assert.deepStrictEqual(
    body.waist.pts.map((point) => point.v),
    [90, 86],
  );
  assert.strictEqual(body.start.kg, 72);
  assert.strictEqual(body.start.kgSrc, 'medição');
  assert.strictEqual(body.goal.kg, 65);
  const emptyBody = core.history(core.defaultState('2026-12-01'), { today: HISTORY_TODAY, period: 'tudo' }).body;
  assert.strictEqual(emptyBody.kg.pts.length, 0);
  assert.strictEqual(emptyBody.start.kgSrc, 'metas');
  assert.strictEqual(emptyBody.start.kg, 72);
  const fourWeeks = core.history(histState(), { today: HISTORY_TODAY, period: '4s' }).body; // só 07/12 em diante
  assert.deepStrictEqual(
    fourWeeks.kg.pts.map((point) => point.d),
    ['2026-12-10', '2026-12-31'],
  );
  assert.strictEqual(fourWeeks.kg.pts[1].gap, true);
});

test('history.strength: carga de trabalho por tipo, PR, delta, removido e renomeado', () => {
  const state = histState(),
    result = core.history(state, { today: HISTORY_TODAY, period: 'tudo' }),
    byId = (id) => result.strength.filter((entry) => entry.id === id)[0];
  const squat = byId('sq');
  assert.deepStrictEqual(
    squat.sessions.map((session) => session.v),
    [50, 55, 60],
  ); // maior carga com >= 5 reps (a série de 3 reps com 70 kg não vale)
  assert.strictEqual(squat.best.v, 60);
  assert.strictEqual(squat.unit, 'kg');
  assert.strictEqual(squat.delta, 10);
  assert.strictEqual(squat.pr, true);
  const pushUp = byId('pu');
  assert.deepStrictEqual(
    pushUp.sessions.map((session) => session.v),
    [10, 12],
  );
  assert.strictEqual(pushUp.best.extra, 2.5);
  assert.strictEqual(pushUp.unit, 'reps');
  assert.strictEqual(byId('pl').best.v, 45);
  assert.strictEqual(byId('pl').unit, 's');
  assert.strictEqual(byId('pl').delta, null);
  assert.strictEqual(byId('pl').pr, false);
  assert.strictEqual(byId('gone').name, 'Exercício removido');
  assert.strictEqual(byId('gone').removed, true);
  assert.deepStrictEqual(
    result.strength.map((entry) => entry.id),
    ['sq', 'pu', 'gone', 'pl'],
  ); // pela última sessão: 21/12, 15/12, 10/12, 09/12
  state.settings.exArchive = { gone: { n: 'Remo', kind: 'kg' } };
  assert.strictEqual(
    core.history(state, { today: HISTORY_TODAY, period: 'tudo' }).strength.filter((entry) => entry.id === 'gone')[0]
      .name,
    'Remo',
  );
  state.plan.A.ex[0].n = 'Agachamento livre';
  assert.strictEqual(
    core.history(state, { today: HISTORY_TODAY, period: 'tudo' }).strength[0].name,
    'Agachamento livre',
  );
  const fourWeeks = core.history(state, { today: HISTORY_TODAY, period: '4s' });
  assert.strictEqual(fourWeeks.strength.filter((entry) => entry.id === 'pu')[0].delta, 2); // 10 -> 12 dentro de 4 semanas
});

test('history.weeks: aderência pela agenda da época, parcial à parte, semana sem registro', () => {
  const state = histState(),
    weeks = core.history(state, { today: HISTORY_TODAY, period: 'tudo' }).weeks;
  assert.deepStrictEqual(
    weeks.map((week) => [week.start, week.planned, week.done, week.partial]),
    [
      ['2026-11-29', 2, 0, 0],
      ['2026-12-06', 3, 1, 1],
      ['2026-12-13', 3, 0, 1],
      ['2026-12-20', 3, 1, 0],
      ['2026-12-27', 2, 1, 0],
    ],
  );
  assert.deepStrictEqual(
    weeks.map((week) => week.runMin),
    [0, 30, 40, 35, 0],
  );
  assert.strictEqual(
    weeks[1].xp,
    core.xpByDate(state)['2026-12-07'] +
      core.xpByDate(state)['2026-12-08'] +
      core.xpByDate(state)['2026-12-09'] +
      core.xpByDate(state)['2026-12-10'],
  );
  // mudar o cronograma hoje não altera semanas passadas
  core.editSchedule(state, HISTORY_TODAY, () => {
    state.settings.schedule[1] = null;
    state.settings.schedule[3] = null;
  });
  const weeksAfter = core.history(state, { today: HISTORY_TODAY, period: 'tudo' }).weeks;
  assert.deepStrictEqual(
    weeksAfter.slice(0, 4).map((week) => [week.planned, week.done]),
    [
      [2, 0],
      [3, 1],
      [3, 0],
      [3, 1],
    ],
  );
  // semana sem nenhum registro e semanas anteriores ao início
  const empty = core.defaultState('2026-12-01');
  empty.logs['2026-12-28'] = { sets: {} };
  const emptyWeeks = core.history(empty, { today: HISTORY_TODAY, period: 'tudo' }).weeks;
  assert.strictEqual(emptyWeeks.filter((week) => !week.hasData).length, 4);
  assert.ok(emptyWeeks.every((week) => week.start >= '2026-11-29'));
  const startWeeks = core.history(core.defaultState('2026-12-15'), { today: HISTORY_TODAY, period: 'tudo' }).weeks;
  assert.strictEqual(startWeeks[0].start, '2026-12-13');
});

test('history.run: maior corrida e melhor ritmo só com minutos e km', () => {
  const run = core.history(histState(), { today: HISTORY_TODAY, period: 'tudo' }).run;
  assert.strictEqual(run.total, 3);
  assert.strictEqual(run.km, 12);
  assert.strictEqual(run.longest.d, '2026-12-22');
  assert.strictEqual(run.longest.km, 7);
  assert.strictEqual(run.bestPace.v, 5);
  assert.strictEqual(run.bestPace.d, '2026-12-22');
  const onlyMinutes = core.defaultState('2026-12-01');
  onlyMinutes.logs['2026-12-15'] = { run: { done: true, min: 40 } };
  const minutesRun = core.history(onlyMinutes, { today: HISTORY_TODAY, period: 'tudo' }).run;
  assert.strictEqual(minutesRun.bestPace, null);
  assert.strictEqual(minutesRun.longest.min, 40);
  assert.ok(!JSON.stringify(minutesRun).includes('null,"NaN'));
});

test('history.days: mapa com no máximo 26 semanas', () => {
  const result = core.history(histState(), { today: HISTORY_TODAY, period: 'tudo' });
  assert.strictEqual(result.days.length, 35);
  assert.strictEqual(result.truncated, false);
  assert.ok(result.days.filter((day) => day.d === '2026-12-07')[0].workoutDone);
  assert.ok(result.days.filter((day) => day.d === '2026-12-08')[0].runDone);
  assert.ok(result.days.filter((day) => day.d === '2027-01-01')[0].future);
  const old = core.defaultState('2026-03-01');
  old.logs['2026-03-02'] = { sets: {} };
  const oldResult = core.history(old, { today: HISTORY_TODAY, period: 'tudo' });
  assert.strictEqual(oldResult.days.length, 182);
  assert.strictEqual(oldResult.truncated, true);
});

test('history.summary: veredito e no máximo 3 destaques', () => {
  const summary = core.history(histState(), { today: HISTORY_TODAY, period: 'tudo' }).summary;
  assert.deepStrictEqual(
    summary.highlights.map((highlight) => [highlight.k, highlight.big]),
    [
      ['forca', '+10 kg'],
      ['peso', '−1 kg'],
      ['treinos', '3 de 11'],
    ],
  );
  assert.strictEqual(summary.highlights[0].title, 'Agachamento');
  assert.strictEqual(summary.highlights[1].arrow, '▼');
  assert.strictEqual(
    summary.verdict,
    'Atenção: peso −1 kg em 3 semanas, carga subindo em Agachamento, 3 de 11 treinos.',
  );
  const emptySummary = core.history(core.defaultState('2026-12-01'), { today: HISTORY_TODAY, period: 'tudo' }).summary;
  assert.strictEqual(emptySummary.verdict, 'Ainda sem dados para comparar.');
  assert.strictEqual(emptySummary.highlights.length, 0);
  const single = core.defaultState('2026-12-01');
  single.weights = [
    { d: '2026-12-20', kg: 70 },
    { d: '2026-12-25', kg: 69 },
  ];
  assert.ok(
    !core
      .history(single, { today: HISTORY_TODAY, period: 'tudo' })
      .summary.highlights.some((highlight) => highlight.k === 'peso'),
  ); // menos de 7 dias entre as medições
  const demo = core.history(core.createDemoState(HISTORY_TODAY), { today: HISTORY_TODAY, period: 'tudo' }).summary;
  assert.ok(demo.highlights.length >= 1 && demo.highlights.length <= 3 && /^Você está no caminho/.test(demo.verdict));
});

test('history.summary: veredito usa o período real do peso', () => {
  const state = core.defaultState('2026-12-01');
  state.weights = [
    { d: '2026-12-17', kg: 71 },
    { d: '2026-12-31', kg: 70 },
  ];
  assert.ok(
    core.history(state, { today: HISTORY_TODAY, period: 'tudo' }).summary.verdict.includes('peso −1 kg em 2 semanas'),
  );
  state.weights[0].d = '2026-12-24';
  assert.ok(/em 1 semana[,.]/.test(core.history(state, { today: HISTORY_TODAY, period: 'tudo' }).summary.verdict));
});

test('importação: pesagem repetida mantém gordura e cintura; __proto__ é descartado do exArchive', () => {
  const migrated = core.migrate(
    JSON.parse(
      '{"weights":[{"d":"2026-12-10","kg":71,"bf":15,"waist":90},{"d":"2026-12-10","kg":70.5,"waist":89}],"settings":{"exArchive":{"__proto__":{"n":"X","kind":"kg"},"a":{"n":"Ok","kind":"kg"}}}}',
    ),
    HISTORY_TODAY,
  );
  assert.deepStrictEqual(migrated.weights, [{ d: '2026-12-10', kg: 70.5, waist: 89, bf: 15 }]);
  assert.deepStrictEqual(Object.keys(migrated.settings.exArchive), ['a']);
  assert.strictEqual(Object.getPrototypeOf(migrated.settings.exArchive), Object.prototype);
});

test('exArchive: normalização, validação, limite e idempotência', () => {
  const state = core.defaultState('2026-12-01');
  assert.deepStrictEqual(state.settings.exArchive, {});
  core.archiveExercise(state, { id: 'x1', n: 'A'.repeat(80), kind: 'corpo' });
  assert.strictEqual(state.settings.exArchive.x1.n.length, 60);
  for (let index = 0; index < 205; index++)
    core.archiveExercise(state, { id: 'e' + index, n: 'Ex ' + index, kind: 'kg' });
  assert.strictEqual(Object.keys(state.settings.exArchive).length, 200);
  assert.ok(!state.settings.exArchive.x1);
  assert.ok(state.settings.exArchive.e204);
  assert.strictEqual(
    core.validate({ settings: { exArchive: { a: { n: 'x'.repeat(61), kind: 'kg' } } } }) !== null,
    true,
  );
  assert.strictEqual(core.validate({ settings: { exArchive: { a: { n: 'ok', kind: 'xx' } } } }) !== null, true);
  assert.strictEqual(core.validate({ settings: { exArchive: { a: 'ok' } } }) !== null, true);
  const big = {};
  for (let index = 0; index < 201; index++) big['k' + index] = { n: 'n', kind: 'kg' };
  assert.ok(core.validate({ settings: { exArchive: big } }));
  assert.strictEqual(core.validate({ settings: { exArchive: { a: { n: 'Ok', kind: 'tempo' } } } }), null);
  const migrated = core.migrate(
    { settings: { exArchive: { a: { n: 'Ok', kind: 'tempo' }, b: { n: '', kind: 'kg' }, c: 5 } } },
    '2026-12-31',
  );
  assert.deepStrictEqual(migrated.settings.exArchive, { a: { n: 'Ok', kind: 'tempo' } });
  assert.strictEqual(migrated.v, 2);
  assert.deepStrictEqual(core.migrate(JSON.parse(JSON.stringify(migrated)), '2026-12-31'), migrated);
  // dados antigos (sem o campo) continuam iguais
  assert.deepStrictEqual(core.migrate({ settings: {} }, '2026-12-31').settings.exArchive, {});
});

test('history: desempenho com 400 dias e 20 exercícios (< 50 ms)', () => {
  const state = core.defaultState('2025-11-01');
  for (let index = 0; index < 20; index++)
    state.plan.B.ex.push({
      id: 'p' + index,
      o: String(index),
      n: 'Ex ' + index,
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
  for (let index = 0; index < 400; index++) {
    const date = core.addDays('2025-11-01', index),
      sets = {};
    for (let setIndex = 0; setIndex < 20; setIndex++) sets['p' + setIndex] = [{ r: 6, l: 10 + (index >> 4) }];
    state.logs[date] = { sets: sets, h: { water: 3000 } };
    if (index % 3 === 0) state.weights.push({ d: date, kg: 80 - index / 20 });
  }
  core.freezePastDays(state, '2026-12-31');
  const startTime = Date.now();
  const result = core.history(state, { today: '2026-12-31', period: 'tudo' });
  const milliseconds = Date.now() - startTime;
  assert.ok(milliseconds < 50, 'history levou ' + milliseconds + ' ms');
  assert.strictEqual(result.strength.length, 20);
  assert.strictEqual(result.days.length, 182);
});

test('migrate: marca de exemplo é preservada e idempotente', () => {
  const state = core.createDemoState('2026-12-31');
  state.settings.demo = true;
  const migrated = core.migrate(JSON.parse(JSON.stringify(state)), '2026-12-31');
  assert.strictEqual(migrated.settings.demo, true);
  assert.deepStrictEqual(core.migrate(JSON.parse(JSON.stringify(migrated)), '2026-12-31'), migrated);
  assert.strictEqual(core.migrate({ settings: {} }, '2026-12-31').settings.demo, undefined);
  assert.strictEqual(core.migrate({ settings: { demo: 'sim' } }, '2026-12-31').settings.demo, undefined);
});

test('aviso de backup', () => {
  const state = core.defaultState('2026-12-01'),
    TODAY = '2026-12-31';
  for (let index = 1; index <= 6; index++) state.logs['2026-12-0' + index] = { h: { ice: true } };
  assert.strictEqual(core.backupDue(state, TODAY, null, null), false, '6 dias');
  state.logs['2026-12-07'] = {}; // log sem registro não conta
  assert.strictEqual(core.backupDue(state, TODAY, null, null), false);
  state.logs['2026-12-07'] = { h: { ice: true } };
  assert.strictEqual(core.backupDue(state, TODAY, null, null), true, '7 dias sem backup');
  assert.strictEqual(core.backupDue(state, TODAY, '2026-12-17', null), false, 'backup há 14 dias');
  assert.strictEqual(core.backupDue(state, TODAY, '2026-12-16', null), true, 'backup há 15 dias');
  assert.strictEqual(core.backupDue(state, TODAY, null, '2026-12-25'), false, 'adiado há 6 dias');
  assert.strictEqual(core.backupDue(state, TODAY, null, '2026-12-24'), true, 'adiamento vencido');
  state.settings.demo = true;
  assert.strictEqual(core.backupDue(state, TODAY, null, null), false, 'nunca no exemplo');
});

test('limites de números: mesmos para a interface e para migrate', () => {
  assert.ok(
    core.inRange('kg', 20) &&
      core.inRange('kg', 400) &&
      !core.inRange('kg', 19.9) &&
      !core.inRange('kg', 721) &&
      !core.inRange('kg', NaN),
  );
  assert.ok(core.inRange('bf', 0.1) && !core.inRange('bf', 0) && !core.inRange('bf', 81));
  assert.ok(core.inRange('waist', 20) && !core.inRange('waist', 301));
  assert.ok(
    !core.inRange('wg', 6) && core.inRange('wg', 65) && !core.inRange('months', 25) && !core.inRange('steps', 99),
  );
  Object.keys(core.RANGE).forEach((key) => assert.ok(core.RANGE[key][0] < core.RANGE[key][1], key));
  const migrated = core.migrate(
    {
      settings: { wg: 6, habits: { water: 50 } },
      weights: [
        { d: '2026-12-01', kg: 721 },
        { d: '2026-12-02', kg: 400, bf: 81, waist: 300 },
      ],
    },
    '2026-12-31',
  );
  assert.strictEqual(migrated.settings.wg, 65);
  assert.strictEqual(migrated.settings.habits.water, 3);
  assert.deepStrictEqual(migrated.weights, [{ d: '2026-12-02', kg: 400, waist: 300 }]);
});

test('resumo do backup: dias com XP, pesagens e último registro', () => {
  const state = core.defaultState('2026-12-01');
  assert.deepStrictEqual(core.backupSummary(state), { days: 0, weights: 0, last: null });
  state.logs['2026-12-02'] = { h: { ice: true } };
  state.logs['2026-12-09'] = {};
  state.weights.push({ d: '2026-12-05', kg: 70 });
  assert.deepStrictEqual(core.backupSummary(state), { days: 2, weights: 1, last: '2026-12-05' });
  const summaryOf = (days, last) => ({ days: days, weights: 0, last: last });
  assert.ok(core.backupLooksOlder(summaryOf(0, null), summaryOf(0, null)));
  assert.ok(core.backupLooksOlder(summaryOf(1, '2026-12-05'), summaryOf(2, '2026-12-05')));
  assert.ok(core.backupLooksOlder(summaryOf(3, '2026-12-04'), summaryOf(2, '2026-12-05')));
  assert.ok(!core.backupLooksOlder(summaryOf(2, '2026-12-05'), summaryOf(2, '2026-12-05')));
  assert.ok(!core.backupLooksOlder(summaryOf(1, '2026-12-05'), summaryOf(0, null)));
});

const totalAtLevel = (level) => {
  let total = 0;
  for (let previous = 1; previous < level; previous++) total += core.levelCost(previous);
  return total;
};
const rankSummary = (level) => {
  const info = core.rankInfo(level);
  return [info.name, info.filledStars];
};

test('P1: estrelas acendem a cada nível dentro da patente', () => {
  assert.deepStrictEqual([1, 2, 4, 5].map(rankSummary), [
    ['Júnior 5ª classe', 0],
    ['Júnior 5ª classe', 1],
    ['Júnior 5ª classe', 3],
    ['Júnior 4ª classe', 0],
  ]);
});

test('P2: a família muda nos níveis 21, 41, 61 e 65', () => {
  assert.deepStrictEqual([20, 21, 40, 41, 60, 61, 64, 65].map(core.rankOf), [
    'Júnior 1ª classe',
    'Intermediário 5ª classe',
    'Intermediário 1ª classe',
    'Sênior 5ª classe',
    'Sênior 1ª classe',
    'Grande Cavaleiro Mágico',
    'Grande Cavaleiro Mágico',
    'Rei Mago',
  ]);
});

test('P3: Rei Mago completa as 3 estrelas e não tem próxima', () => {
  assert.deepStrictEqual([68, 69, 200].map(rankSummary), [
    ['Rei Mago', 3],
    ['Rei Mago', 3],
    ['Rei Mago', 3],
  ]);
  for (const level of [65, 68, 69, 200]) assert.strictEqual(core.nextRank(totalAtLevel(level)), null);
  assert.strictEqual(core.RANK_COUNT, 17);
  assert.strictEqual(new Set(Array.from({ length: 17 }, (empty, index) => core.rankByIndex(index).name)).size, 17);
});

test('próxima patente e XP que falta', () => {
  assert.deepStrictEqual(core.nextRank(0), { level: 5, name: 'Júnior 4ª classe', xp: 650 + 800 + 950 + 1100 });
  assert.strictEqual(core.nextRank(700).xp, 650 + 800 + 950 + 1100 - 700);
  assert.strictEqual(core.levelInfo(core.nextRank(700).xp + 700).level, 5);
  assert.strictEqual(core.nextRank(totalAtLevel(65) - 1).name, 'Rei Mago');
});

const dayState = (today, days) => {
  const state = core.createEmptyState(core.addDays(today, -10));
  for (const offset of days) state.logs[core.addDays(today, -offset)] = { acts: { x: { done: true, xp: 10, n: 'x' } } };
  return state;
};

test('E5: estado vazio não muda ao passar duas vezes pelo migrate', () => {
  const empty = core.createEmptyState('2027-01-01');
  const once = core.migrate(JSON.parse(JSON.stringify(empty)), '2027-01-01');
  assert.deepStrictEqual(core.migrate(JSON.parse(JSON.stringify(once)), '2027-01-01'), once);
  assert.deepStrictEqual(
    [once.settings.w0, once.settings.wg, once.settings.bf0, once.settings.bfg],
    [null, null, null, null],
  );
  assert.deepStrictEqual(once.settings.activities, []);
  assert.ok(once.settings.habitDefs.every((definition) => !definition.on));
  assert.ok(Object.values(once.settings.schedule).every((workout) => workout === null));
  assert.deepStrictEqual(
    ['A', 'B', 'C'].map((key) => once.plan[key].ex.length),
    [0, 0, 0],
  );
  assert.strictEqual(once.settings.notif.on, false);
});

test('E6: sem peso inicial, a tendência usa só as pesagens; sem meta, não há semanas', () => {
  const state = core.createEmptyState('2026-12-01');
  state.weights = [
    { d: '2026-12-18', kg: 80 },
    { d: '2026-12-25', kg: 79 },
    { d: '2026-12-31', kg: 78 },
  ];
  assert.deepStrictEqual(
    core.weightSeries(state).map((entry) => entry.d),
    ['2026-12-18', '2026-12-25', '2026-12-31'],
  );
  assert.strictEqual(core.weeksToGoal(78, null, -0.5), null);
});

test('Q1: sem nenhum compromisso, um dia vazio encerra a sequência', () => {
  assert.strictEqual(core.streak(dayState('2027-01-01', [0, 2]), '2027-01-01'), 1);
});

test('Q2: com treinos na semana, o dia de descanso não quebra', () => {
  const state = dayState('2027-01-01', [0, 2]);
  state.settings.schedule = { 0: null, 1: 'A', 2: null, 3: 'B', 4: null, 5: 'C', 6: null };
  assert.strictEqual(core.streak(state, '2027-01-01'), 2); // 31/12 é quinta, descanso
});

test('Q3: só uma atividade que conta às terças já faz os outros dias serem descanso', () => {
  const state = dayState('2027-01-01', [0, 2]);
  state.settings.activities = core.defaultState('2027-01-01').settings.activities;
  state.settings.activities[0].days = [2];
  state.settings.activities[0].streak = true;
  assert.strictEqual(core.streak(state, '2027-01-01'), 2);
});

test('Q3b: dia marcado como Descanso vale mesmo sem agenda', () => {
  const state = dayState('2027-01-01', [0, 2]);
  state.logs['2026-12-31'] = { wk: null };
  assert.strictEqual(core.streak(state, '2027-01-01'), 2);
});

test('Q4: hoje vazio não quebra', () => {
  assert.strictEqual(core.streak(dayState('2027-01-01', [1, 2]), '2027-01-01'), 2);
});

test('Q5: esvaziar a agenda hoje não muda os dias anteriores', () => {
  const state = dayState('2027-01-01', [0, 2]);
  state.settings.schedule = { 0: null, 1: 'A', 2: null, 3: 'B', 4: null, 5: 'C', 6: null };
  core.editSchedule(state, '2027-01-01', () => {
    for (let weekday = 0; weekday < 7; weekday++) state.settings.schedule[weekday] = null;
  });
  assert.strictEqual(core.streak(state, '2027-01-01'), 2);
});

test('M1 e M2: nome e metas nulas na migração', () => {
  const saved = core.defaultState('2027-01-01');
  const migrated = core.migrate(JSON.parse(JSON.stringify(saved)), '2027-01-01');
  assert.ok(!('name' in migrated.settings));
  assert.strictEqual(migrated.settings.w0, 72);
  saved.settings.name = '  ' + 'a'.repeat(100);
  assert.strictEqual(core.migrate(saved, '2027-01-01').settings.name, 'a'.repeat(24));
  saved.settings.name = 42;
  assert.ok(!('name' in core.migrate(saved, '2027-01-01').settings));
  saved.settings.w0 = 'abc';
  delete saved.settings.wg;
  const repaired = core.migrate(saved, '2027-01-01').settings;
  assert.deepStrictEqual([repaired.w0, repaired.wg], [72, 65]);
});

test('M3: exportar e importar preserva nome e metas nulas', () => {
  const state = core.createEmptyState('2027-01-01');
  state.settings.name = 'Ana';
  const imported = JSON.parse(JSON.stringify(state));
  assert.strictEqual(core.validate(imported), null);
  const result = core.migrate(imported, '2027-01-01').settings;
  assert.deepStrictEqual([result.name, result.w0, result.bfg], ['Ana', null, null]);
});

test('exercício da vez: primeiro pendente e alternância do superset', () => {
  const state = core.createEmptyState('2027-01-01');
  const exercise = (id, group) => ({ id, n: id, o: id, sets: 2, min: 8, max: 10, kind: 'kg', load: 10, g: group });
  state.plan.A.ex = [exercise('first', ''), exercise('left', '2'), exercise('right', '2')];
  const log = (state.logs['2027-01-01'] = { sets: {} });
  const turn = () => core.exerciseOfTurn(state, 'A', '2027-01-01');
  const mark = (id) => (log.sets[id] = [...(log.sets[id] || []), { r: 8, l: 10 }]);
  const order = [];
  while (turn()) {
    order.push(turn());
    mark(turn());
  }
  assert.deepStrictEqual(order, ['first', 'first', 'left', 'right', 'left', 'right']);
  assert.strictEqual(core.exerciseOfTurn(state, 'inexistente', '2027-01-01'), null);
});

test('gênero do mascote: padrão, dado antigo, inválido, idempotência e backup', () => {
  assert.strictEqual(core.createEmptyState('2027-01-01').settings.gender, 'male');
  const old = core.defaultState('2027-01-01');
  delete old.settings.gender;
  const xp = core.totalXP(core.migrate(old, '2027-01-01'));
  assert.strictEqual(core.migrate(old, '2027-01-01').settings.gender, 'male');
  old.settings.gender = 'outro';
  assert.strictEqual(core.migrate(old, '2027-01-01').settings.gender, 'male');
  old.settings.gender = 'female';
  const migrated = core.migrate(old, '2027-01-01');
  const imported = core.migrate(JSON.parse(JSON.stringify(migrated)), '2027-01-01');
  assert.strictEqual(imported.settings.gender, 'female');
  assert.deepStrictEqual(core.migrate(migrated, '2027-01-01'), migrated);
  assert.strictEqual(core.totalXP(migrated), xp);
});

const day = '2027-01-01';
const holdExercise = { id: 'lsit', o: '1', n: 'L-sit', sets: 2, min: 10, max: 20, kind: 'tempo', load: 0, g: '' };

test('avulso entra no lugar do treino do dia, com a mesma pontuação', () => {
  const state = core.defaultState(day);
  state.settings.schedule[core.weekdayOf(day)] = 'A';
  assert.strictEqual(core.startAdHoc(state, day, 'Front lever'), true);
  assert.strictEqual(core.workoutFor(state, day), 'X');
  assert.strictEqual(state.logs[day].custom.replaces, 'A');
  state.logs[day].custom.ex = [holdExercise];
  state.logs[day].sets = {
    lsit: [
      { r: 10, l: 0 },
      { r: 10, l: 0 },
    ],
  };
  core.stampDay(state, day);
  const breakdown = core.dayBreakdown(state, day);
  assert.strictEqual(breakdown.setsXP, 2 * core.XP.set);
  assert.strictEqual(breakdown.workoutXP, core.XP.workout);
  assert.strictEqual(core.canStartAdHoc(state, day), false);
  assert.strictEqual(core.cancelAdHoc(state, day), false);
});

test('avulso sem série marcada pode ser desfeito; treino completo não é trocado', () => {
  const state = core.defaultState(day);
  state.settings.schedule[core.weekdayOf(day)] = 'A';
  core.startAdHoc(state, day, 'L-sit');
  assert.strictEqual(core.cancelAdHoc(state, day), true);
  assert.strictEqual(core.workoutFor(state, day), 'A');
  state.plan.A.ex = [{ ...holdExercise, id: 'only', sets: 1 }];
  state.logs[day].sets = { only: [{ r: 10, l: 0 }] };
  assert.strictEqual(core.startAdHoc(state, day, 'Outro'), false);
});

test('meus treinos: salvar, repetir, remover, backup; dias feitos não mudam', () => {
  const state = core.defaultState(day);
  core.startAdHoc(state, day, 'L-sit');
  state.logs[day].custom.ex = [holdExercise];
  assert.strictEqual(core.saveAdHoc(state, day, 'saved1'), true);
  const migrated = core.migrate(JSON.parse(JSON.stringify(state)), day);
  assert.strictEqual(migrated.settings.savedWorkouts[0].name, 'L-sit');
  assert.strictEqual(core.startAdHoc(migrated, '2027-01-02', '', 'saved1'), true);
  assert.strictEqual(migrated.logs['2027-01-02'].custom.ex[0].id, 'lsit');
  core.removeSavedWorkout(migrated, 'saved1');
  assert.strictEqual(migrated.logs[day].custom.ex[0].n, 'L-sit');
  assert.strictEqual(core.currentExercise(migrated, 'lsit').n, 'L-sit');
});

test('mudar A, B ou C não é retroativo', () => {
  const state = core.defaultState(day);
  const past = '2026-12-30';
  state.settings.schedule[core.weekdayOf(past)] = 'A';
  const first = state.plan.A.ex[0];
  const before = { id: first.id, name: first.n, count: state.plan.A.ex.length };
  state.logs[past] = { sets: { [first.id]: [{ r: 8, l: 20 }] } };
  core.stampDay(state, past);
  const xp = core.totalXP(state);
  core.freezeWorkouts(state, day);
  state.plan.A.ex = [{ ...holdExercise }];
  const migrated = core.migrate(JSON.parse(JSON.stringify(state)), day);
  const then = core.workoutOn(migrated, past, 'A');
  assert.strictEqual(then.ex.length, before.count);
  assert.strictEqual(core.exerciseOn(migrated, past, before.id).n, before.name);
  assert.strictEqual(core.workoutOn(migrated, day, 'A').ex.length, 1);
  assert.strictEqual(core.totalXP(migrated), xp);
});

test('treino completado hoje não perde o bônus se o plano mudar depois', () => {
  const state = core.defaultState(day);
  state.settings.schedule[core.weekdayOf(day)] = 'A';
  state.plan.A.ex = [{ ...holdExercise, id: 'only', sets: 1 }];
  state.logs[day] = { sets: { only: [{ r: 10, l: 0 }] } };
  const xp = core.totalXP(state);
  core.freezeWorkouts(state, day);
  state.plan.A.ex.push({ ...holdExercise, id: 'extra' });
  core.freezePastDays(state, '2027-01-02');
  assert.strictEqual(core.totalXP(state), xp);
});

console.log('\n' + testCount + ' testes passaram');
