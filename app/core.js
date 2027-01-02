/* Forja: lógica pura (dados, XP, nível, sequência, projeções). Sem DOM. */
(function (root) {
  'use strict';
  var DAY_IN_MILLISECONDS = 864e5;
  var padTwoDigits = function (value) {
    return String(value).padStart(2, '0');
  };
  function toIsoDate(date) {
    date = new Date(date);
    return date.getFullYear() + '-' + padTwoDigits(date.getMonth() + 1) + '-' + padTwoDigits(date.getDate());
  }
  function parseIsoDate(isoDate) {
    var dateParts = isoDate.split('-').map(Number);
    return new Date(dateParts[0], dateParts[1] - 1, dateParts[2]);
  }
  function addDays(isoDate, amount) {
    var date = parseIsoDate(isoDate);
    date.setDate(date.getDate() + amount);
    return toIsoDate(date);
  }
  function differenceInDays(laterDate, earlierDate) {
    return Math.round((parseIsoDate(laterDate) - parseIsoDate(earlierDate)) / DAY_IN_MILLISECONDS);
  }
  function weekdayOf(isoDate) {
    return parseIsoDate(isoDate).getDay();
  }
  function weekStart(isoDate) {
    return addDays(isoDate, -weekdayOf(isoDate));
  }
  function videoSearchUrl(searchTerm) {
    return 'https://www.youtube.com/results?search_query=' + encodeURIComponent(searchTerm);
  }

  var XP = { set: 50, workout: 150, run: 300, habit: 30, allHabits: 100, weigh: 20 };
  var HABITS = ['water', 'protein', 'sleep', 'steps', 'ice'];

  function buildExercise(id, order, name, sets, minReps, maxReps, kind, load, supersetGroup, tip, searchTerm) {
    return {
      id: id,
      o: order,
      n: name,
      sets: sets,
      min: minReps,
      max: maxReps,
      kind: kind,
      load: load,
      step: kind === 'kg' ? 2.5 : 2.5,
      g: supersetGroup || '',
      tip: tip,
      q: searchTerm,
    };
  }

  function defaultPlan() {
    return {
      A: {
        name: 'Treino A',
        sub: 'Puxar + pernas fortes',
        ex: [
          buildExercise(
            'a1',
            '1',
            'Agachamento livre com barra',
            4,
            5,
            8,
            'kg',
            40,
            '',
            'Descanse 2 min. Desça até as coxas ficarem paralelas ao chão, coluna reta.',
            'agachamento livre com barra execução correta',
          ),
          buildExercise(
            'a2',
            '2A',
            'Barra fixa',
            4,
            5,
            8,
            'corpo',
            0,
            '2',
            'Mãos mais abertas que os ombros; suba até o queixo passar da barra. Use lastro quando ficar fácil.',
            'barra fixa execução correta iniciante',
          ),
          buildExercise(
            'a3',
            '2B',
            'Paralelas (dips)',
            4,
            8,
            12,
            'corpo',
            0,
            '2',
            'Corpo levemente inclinado à frente; desça até o cotovelo ficar em 90°.',
            'paralelas dips execução correta',
          ),
          buildExercise(
            'a4',
            '3A',
            'Remada curvada com barra',
            3,
            8,
            10,
            'kg',
            30,
            '3',
            'Tronco inclinado cerca de 45°; puxe a barra até a barriga.',
            'remada curvada com barra execução correta',
          ),
          buildExercise(
            'a5',
            '3B',
            'Panturrilha em pé',
            3,
            12,
            15,
            'kg',
            30,
            '3',
            'Pausa de 1 s no alto e embaixo.',
            'panturrilha em pé execução correta',
          ),
          buildExercise(
            'a6',
            '4',
            'Elevação de pernas na barra',
            3,
            10,
            15,
            'corpo',
            0,
            '',
            'Pendurado, suba as pernas sem balançar o corpo.',
            'elevação de pernas na barra fixa execução',
          ),
        ],
      },
      B: {
        name: 'Treino B',
        sub: 'Empurrar + pernas leves',
        ex: [
          buildExercise(
            'b1',
            '1A',
            'Supino com barra ou halteres',
            4,
            6,
            10,
            'kg',
            30,
            '1',
            'Escápulas juntas e pés firmes no chão; desça até o peito e empurre.',
            'supino reto com barra execução correta',
          ),
          buildExercise(
            'b2',
            '1B',
            'Barra supinada (chin-up)',
            4,
            6,
            10,
            'corpo',
            0,
            '1',
            'Palmas viradas para você, mãos na largura dos ombros; suba até o queixo passar da barra.',
            'barra fixa supinada chin up execução',
          ),
          buildExercise(
            'b3',
            '2A',
            'Desenvolvimento com halteres',
            3,
            8,
            10,
            'kg',
            12,
            '2',
            'Sentado, empurre os halteres acima da cabeça sem arquear a lombar.',
            'desenvolvimento com halteres sentado execução',
          ),
          buildExercise(
            'b4',
            '2B',
            'Swing com kettlebell',
            3,
            15,
            15,
            'kg',
            12,
            '2',
            'O impulso vem do quadril, não dos braços; o kettlebell sobe até a altura do peito.',
            'kettlebell swing execução correta iniciante',
          ),
          buildExercise(
            'b5',
            '3A',
            'Elevação lateral',
            3,
            12,
            15,
            'kg',
            5,
            '3',
            'Cotovelos levemente flexionados; suba os halteres até a altura dos ombros.',
            'elevação lateral com halteres execução',
          ),
          buildExercise(
            'b6',
            '3B',
            'Roda abdominal',
            3,
            8,
            12,
            'corpo',
            0,
            '3',
            'Comece de joelhos, abdômen firme, sem deixar a lombar ceder.',
            'roda abdominal execução correta iniciante',
          ),
          buildExercise(
            'b7',
            '3C',
            'Panturrilha unilateral',
            3,
            12,
            15,
            'corpo',
            0,
            '3',
            'Em um degrau, uma perna por vez; pausa de 1 s no alto.',
            'panturrilha unilateral em pé execução',
          ),
        ],
      },
      C: {
        name: 'Treino C',
        sub: 'Misto: posterior e costas',
        ex: [
          buildExercise(
            'c1',
            '1',
            'Terra romeno com barra',
            3,
            8,
            10,
            'kg',
            40,
            '',
            'Descanse 2 min. Joelhos levemente dobrados, leve a barra rente às pernas empurrando o quadril para trás; coluna reta.',
            'levantamento terra romeno com barra execução correta',
          ),
          buildExercise(
            'c2',
            '2A',
            'Barra fixa pegada aberta',
            4,
            6,
            8,
            'corpo',
            0,
            '2',
            'Mãos bem abertas; puxe os cotovelos para baixo e para trás. Foco em largura das costas.',
            'barra fixa pegada aberta execução correta',
          ),
          buildExercise(
            'c3',
            '2B',
            'Supino inclinado',
            4,
            8,
            10,
            'kg',
            24,
            '2',
            'Banco inclinado a cerca de 30°; desça a barra ou os halteres até a parte alta do peito.',
            'supino inclinado com halteres execução correta',
          ),
          buildExercise(
            'c4',
            '3A',
            'Afundo ou goblet com kettlebell',
            3,
            10,
            10,
            'kg',
            12,
            '3',
            'Segure o kettlebell junto ao peito; tronco ereto, joelho da frente alinhado ao pé. Séries por perna.',
            'agachamento goblet kettlebell execução correta',
          ),
          buildExercise(
            'c5',
            '3B',
            'Face pull',
            3,
            15,
            15,
            'kg',
            15,
            '3',
            'Na polia alta com corda, puxe até o rosto abrindo os cotovelos. Com elástico também funciona.',
            'face pull polia execução correta',
          ),
          buildExercise(
            'c6',
            '4A',
            'L-sit ou prancha (segundos)',
            3,
            30,
            45,
            'tempo',
            0,
            '4',
            'No L-sit, apoie-se nas paralelas e mantenha as pernas esticadas à frente. Se for difícil, faça a prancha.',
            'l-sit nas paralelas iniciante como fazer',
          ),
          buildExercise(
            'c7',
            '4B',
            'Panturrilha sentado',
            3,
            15,
            20,
            'kg',
            20,
            '4',
            'Na máquina, pausa de 1 s no alto; amplitude completa.',
            'panturrilha sentado execução correta',
          ),
        ],
      },
    };
  }

  var RUN_STAGES = [
    { firstWeek: 1, lastWeek: 2, text: '8 a 10 vezes: 1 min trotando + 2 min caminhando (cerca de 30 min).' },
    { firstWeek: 3, lastWeek: 4, text: '2 min trotando + 1 min caminhando, por cerca de 30 min.' },
    { firstWeek: 5, lastWeek: 6, text: '5 min trotando + 1 min caminhando, até completar 30 min.' },
    { firstWeek: 7, lastWeek: 8, text: 'Corrida contínua de 30 a 40 min em ritmo de conversa.' },
    {
      firstWeek: 9,
      lastWeek: 999,
      firstRun: '40 a 45 min leve; some 5 min a cada 2 semanas, até 50-60 min.',
      secondRun:
        '10 min de aquecimento, 8 tiros de 1 min fortes com 1:30 trotando ou caminhando, 5 min de volta à calma.',
    },
  ];

  /* Semana de calendário desde o início. */
  function programWeek(state, date) {
    return Math.max(1, Math.floor(differenceInDays(date, state.settings.start) / 7) + 1);
  }
  /* Corridas concluídas antes da data (e a mais recente). */
  function runsBefore(state, date) {
    var total = 0,
      last = null;
    Object.keys(state.logs).forEach(function (logDate) {
      var run = state.logs[logDate] && state.logs[logDate].run;
      if (logDate < date && run && run.done) {
        total++;
        if (!last || logDate > last) last = logDate;
      }
    });
    return { total: total, last: last };
  }
  /* Semana do programa de corrida: avança a cada 2 corridas concluídas, mas nunca
     mais rápido que o calendário. Quem perde semanas continua na etapa em que parou. */
  function runWeek(state, date) {
    var completed = runsBefore(state, date).total;
    return Math.max(1, Math.min(programWeek(state, date), 1 + Math.floor(completed / 2)));
  }
  function runInstructions(state, date) {
    var week = runWeek(state, date),
      isSecondRun = runsBefore(state, date).total % 2 === 1;
    for (var index = 0; index < RUN_STAGES.length; index++) {
      var stage = RUN_STAGES[index];
      if (week >= stage.firstWeek && week <= stage.lastWeek)
        return stage.text || (isSecondRun ? stage.secondRun : stage.firstRun);
    }
    return '';
  }

  function defaultReminders() {
    return [
      { id: 'train', label: 'Treino do dia', time: '06:00', lead: 20, days: [1, 3, 5], on: true },
      { id: 'run', label: 'Corrida', time: '06:00', lead: 20, days: [2, 4], on: true },
      { id: 'water', label: 'Água', time: '15:00', lead: 0, days: [0, 1, 2, 3, 4, 5, 6], on: true },
      { id: 'habits', label: 'Hábitos pendentes', time: '21:00', lead: 0, days: [0, 1, 2, 3, 4, 5, 6], on: true },
      { id: 'week', label: 'Resumo da semana', time: '19:00', lead: 0, days: [0], on: false },
    ];
  }
  /* Ícones disponíveis para atividades (todos já existem no app). */
  var ACTIVITY_ICONS = ['fist', 'swords', 'flame', 'bolt', 'snow', 'steps', 'water', 'check', 'scale', 'play'];
  var LIMITS = { acts: 8, habits: 12, archive: 200 };
  function defaultActivity() {
    return {
      id: 'fight',
      name: 'Luta',
      icon: 'fist',
      days: [2, 4],
      time: '19:30',
      end: null,
      remind: { on: true, lead: 45 },
      xp: 250,
      streak: true,
      on: true,
    };
  }
  function defaultHabitDefs() {
    return HABITS.map(function (habitId) {
      return { id: habitId, name: '', type: 'builtin', on: true };
    });
  }
  function habitKeys(state) {
    return (state.settings.habitDefs || defaultHabitDefs())
      .filter(function (definition) {
        return definition.on;
      })
      .map(function (definition) {
        return definition.id;
      });
  }

  function defaultState(today) {
    return {
      v: 2,
      settings: {
        start: today,
        months: 6,
        w0: 72,
        wg: 65,
        bf0: 15,
        bfg: 8,
        height: 172,
        gender: 'male',
        habits: { water: 3, protein: 140, sleep: 7, steps: 8000 },
        schedule: { 0: null, 1: 'A', 2: 'R', 3: 'B', 4: 'R', 5: 'C', 6: null },
        activities: [defaultActivity()],
        exArchive: {},
        savedWorkouts: [],
        habitDefs: defaultHabitDefs(),
        icsSeq: 0,
        icsAt: null,
        notif: { on: false, items: defaultReminders() },
      },
      plan: defaultPlan(),
      logs: {},
      weights: [],
      fired: {},
    };
  }

  /* Começar do zero: nada cadastrado. Não é o preenchimento de dados antigos (esse é o defaultState). */
  var NAME_MAX_LENGTH = 24;
  /* só muda o mascote; dado antigo ou inválido vira 'male' */
  function normalizeGender(value) {
    return value === 'female' ? 'female' : 'male';
  }
  var GOAL_KEYS = ['w0', 'wg', 'bf0', 'bfg'];
  function createEmptyState(today) {
    var state = defaultState(today),
      settings = state.settings;
    GOAL_KEYS.forEach(function (key) {
      settings[key] = null;
    });
    Object.keys(settings.schedule).forEach(function (weekday) {
      settings.schedule[weekday] = null;
    });
    settings.activities = [];
    settings.habitDefs.forEach(function (definition) {
      definition.on = false;
    });
    ['A', 'B', 'C'].forEach(function (key) {
      state.plan[key] = { name: 'Treino ' + key, sub: 'Monte o seu treino', ex: [] };
    });
    return state;
  }
  function cleanName(value) {
    return typeof value === 'string' ? value.trim().slice(0, NAME_MAX_LENGTH).trim() : '';
  }

  /* ---- Números no formato brasileiro ----
     thousands !== false: "8.500" = 8500 e "8,5" = 8,5. Com thousands === false o ponto é sempre decimal. */
  function parseNumber(text, thousands) {
    if (typeof text === 'number') return text;
    var cleaned = String(text == null ? '' : text).replace(/\s/g, '');
    if (!cleaned) return NaN;
    if (thousands !== false && /^\d{1,3}(\.\d{3})+(,\d+)?$/.test(cleaned))
      cleaned = cleaned.replace(/\./g, '').replace(',', '.');
    else if (cleaned.indexOf(',') >= 0 && cleaned.indexOf('.') >= 0) {
      if (cleaned.lastIndexOf(',') > cleaned.lastIndexOf('.')) cleaned = cleaned.replace(/\./g, '').replace(',', '.');
      else cleaned = cleaned.replace(/,/g, '');
    } else cleaned = cleaned.replace(',', '.');
    return parseFloat(cleaned);
  }

  /* ---- Validação e normalização (importação e leitura do armazenamento) ---- */
  var DATE_PATTERN = /^\d{4}-\d\d-\d\d$/,
    TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/,
    WORKOUT_KEYS = ['A', 'B', 'C', 'R'],
    /* um dia registrado também pode ser um treino avulso; a semana não */
    LOG_WORKOUT_KEYS = ['A', 'B', 'C', 'R', 'X'],
    ID_PATTERN = /^[A-Za-z0-9_-]{1,24}$/;
  function isObject(value) {
    return !!value && typeof value === 'object' && !Array.isArray(value);
  }
  function numberWithin(value, fallback, minimum, maximum) {
    if (typeof value === 'string' && value.trim() !== '') value = Number(value);
    if (typeof value !== 'number' || !isFinite(value) || value < minimum || value > maximum) return fallback;
    return value;
  }
  /* Limites aceitos, usados por migrate e pela interface. */
  var RANGE = {
    w0: [20, 400],
    wg: [20, 400],
    bf0: [1, 80],
    bfg: [1, 80],
    height: [50, 260],
    months: [1, 24],
    water: [0.1, 20],
    protein: [1, 1000],
    sleep: [1, 24],
    steps: [100, 200000],
    kg: [20, 400],
    bf: [0.1, 80],
    waist: [20, 300],
  };
  function inRange(key, value) {
    return typeof value === 'number' && isFinite(value) && value >= RANGE[key][0] && value <= RANGE[key][1];
  }
  function ranged(value, fallback, key) {
    return numberWithin(value, fallback, RANGE[key][0], RANGE[key][1]);
  }
  /* Meta: null escolhido pela pessoa é mantido; ausente ou inválido vira o padrão. */
  function goalValue(value, fallback, key) {
    return value === null ? null : ranged(value, fallback, key);
  }
  function stringOr(value, fallback) {
    return typeof value === 'string' ? value : fallback;
  }
  function validate(backup) {
    if (!isObject(backup)) return 'o arquivo não é um backup do Forja.';
    if (typeof backup.v === 'number' && backup.v > 2) return 'este backup é de uma versão mais nova do app.';
    if (
      ['settings', 'plan', 'logs', 'weights'].every(function (field) {
        return backup[field] === undefined;
      })
    )
      return 'não encontrei ajustes, treinos nem pesos neste arquivo.';
    if (backup.settings !== undefined && !isObject(backup.settings)) return 'o campo "settings" está inválido.';
    if (backup.plan !== undefined && !isObject(backup.plan)) return 'o campo "plan" está inválido.';
    if (backup.logs !== undefined && !isObject(backup.logs)) return 'o campo "logs" está inválido.';
    if (backup.weights !== undefined && !Array.isArray(backup.weights)) return 'o campo "weights" está inválido.';
    if (backup.settings) {
      var archiveError = validateExArchive(backup.settings.exArchive);
      if (archiveError) return archiveError;
    }
    var activities = backup.settings && backup.settings.activities;
    if (activities !== undefined) {
      if (!Array.isArray(activities)) return 'o campo "activities" está inválido.';
      if (activities.length > LIMITS.acts) return 'o backup tem mais de ' + LIMITS.acts + ' atividades.';
      var seenIds = {};
      for (var index = 0; index < activities.length; index++) {
        var activity = activities[index];
        if (!isObject(activity) || typeof activity.id !== 'string' || !ID_PATTERN.test(activity.id))
          return 'uma atividade está sem identificador válido.';
        if (seenIds[activity.id]) return 'há atividades com o mesmo identificador.';
        seenIds[activity.id] = 1;
        if (
          activity.days !== undefined &&
          (!Array.isArray(activity.days) ||
            activity.days.some(function (weekday) {
              return !(weekday === Math.floor(weekday) && weekday >= 0 && weekday <= 6);
            }))
        )
          return 'a atividade "' + String(activity.name).slice(0, 30) + '" tem dias inválidos.';
        if (
          [activity.time, activity.end].some(function (time) {
            return (
              time !== undefined &&
              time !== null &&
              time !== '' &&
              !(typeof time === 'string' && TIME_PATTERN.test(time))
            );
          })
        )
          return 'a atividade "' + String(activity.name).slice(0, 30) + '" tem horário inválido.';
        if (activity.xp !== undefined && !(typeof activity.xp === 'number' && activity.xp >= 0 && activity.xp <= 1000))
          return 'a atividade "' + String(activity.name).slice(0, 30) + '" tem XP fora de 0 a 1000.';
        if (
          isObject(activity.remind) &&
          activity.remind.lead !== undefined &&
          !(typeof activity.remind.lead === 'number' && activity.remind.lead >= 0 && activity.remind.lead <= 180)
        )
          return 'a atividade "' + String(activity.name).slice(0, 30) + '" tem aviso fora de 0 a 180 minutos.';
      }
    }
    return null;
  }
  function normalizeDays(days) {
    return Array.isArray(days)
      ? days
          .filter(function (weekday, index, list) {
            return weekday === Math.floor(weekday) && weekday >= 0 && weekday <= 6 && list.indexOf(weekday) === index;
          })
          .sort(function (first, second) {
            return first - second;
          })
      : [];
  }
  function timeOrNull(time) {
    return typeof time === 'string' && TIME_PATTERN.test(time) ? time : null;
  }
  function normalizeActivities(list) {
    var seen = {},
      result = [];
    list.forEach(function (activity) {
      if (
        !isObject(activity) ||
        typeof activity.id !== 'string' ||
        !ID_PATTERN.test(activity.id) ||
        seen[activity.id] ||
        result.length >= LIMITS.acts
      )
        return;
      seen[activity.id] = 1;
      var reminder = isObject(activity.remind) ? activity.remind : {};
      result.push({
        id: activity.id,
        name: stringOr(activity.name, '').trim().slice(0, 24) || 'Atividade',
        icon: ACTIVITY_ICONS.indexOf(activity.icon) >= 0 ? activity.icon : 'check',
        days: normalizeDays(activity.days),
        time: timeOrNull(activity.time),
        end: timeOrNull(activity.end),
        remind: { on: !!reminder.on, lead: Math.round(numberWithin(reminder.lead, 0, 0, 180)) },
        xp: Math.round(numberWithin(activity.xp, 150, 0, 1000)),
        streak: !!activity.streak,
        on: activity.on !== false,
      });
    });
    return result;
  }
  function normalizeActivityMap(activityDays) {
    var result = {};
    if (isObject(activityDays))
      Object.keys(activityDays).forEach(function (activityId) {
        result[activityId] = normalizeDays(activityDays[activityId]);
      });
    return result;
  }
  function normalizeHabitDefinitions(list) {
    var result = [],
      seen = {};
    var source = Array.isArray(list) ? list : [];
    HABITS.forEach(function (habitId) {
      var found = source.filter(function (definition) {
        return isObject(definition) && definition.id === habitId;
      })[0];
      result.push({ id: habitId, name: '', type: 'builtin', on: found ? found.on !== false : true });
      seen[habitId] = 1;
    });
    var customCount = 0;
    source.forEach(function (definition) {
      if (
        !isObject(definition) ||
        typeof definition.id !== 'string' ||
        !/^h_[a-z0-9]+$/.test(definition.id) ||
        seen[definition.id] ||
        customCount >= LIMITS.habits
      )
        return;
      seen[definition.id] = 1;
      customCount++;
      result.push({
        id: definition.id,
        name: stringOr(definition.name, '').trim().slice(0, 24) || 'Hábito',
        type: 'bool',
        on: definition.on !== false,
      });
    });
    return result;
  }
  function normalizeSchedule(schedule, fallback) {
    var result = {};
    for (var weekday = 0; weekday < 7; weekday++) {
      var value = schedule ? schedule[weekday] : undefined;
      result[weekday] = value === null || WORKOUT_KEYS.indexOf(value) >= 0 ? value : fallback[weekday];
    }
    return result;
  }
  function normalizeReminders(items) {
    var fallback = defaultReminders();
    if (!Array.isArray(items)) return fallback;
    var seen = {},
      result = [];
    items.forEach(function (item) {
      if (!isObject(item) || typeof item.id !== 'string' || !item.id || seen[item.id]) return;
      seen[item.id] = 1;
      var days = Array.isArray(item.days)
        ? item.days.filter(function (weekday, index, list) {
            return weekday === Math.floor(weekday) && weekday >= 0 && weekday <= 6 && list.indexOf(weekday) === index;
          })
        : [];
      if (item.id === 'fight') return; // migrou para a atividade padrão
      var label = stringOr(item.label, item.id);
      if (item.id === 'habits' && label === 'Hábitos pendentes e banho gelado') label = 'Hábitos pendentes';
      result.push({
        id: item.id,
        label: label,
        time: TIME_PATTERN.test(item.time) ? item.time : '08:00',
        lead: Math.round(numberWithin(item.lead, 0, 0, 180)),
        days: days,
        on: !!item.on,
      });
    });
    return result.length ||
      !items.filter(function (item) {
        return !(isObject(item) && item.id === 'fight');
      }).length
      ? result
      : fallback;
  }
  function normalizeExercise(exercise) {
    if (!isObject(exercise) || typeof exercise.id !== 'string' || !exercise.id) return null;
    var minReps = Math.round(numberWithin(exercise.min, 8, 1, 999)),
      maxReps = Math.round(numberWithin(exercise.max, Math.max(minReps, 12), 1, 999));
    if (maxReps < minReps) maxReps = minReps;
    return {
      id: exercise.id,
      o: stringOr(exercise.o, ''),
      n: stringOr(exercise.n, 'Exercício') || 'Exercício',
      sets: Math.round(numberWithin(exercise.sets, 3, 1, 10)),
      min: minReps,
      max: maxReps,
      kind: ['kg', 'corpo', 'tempo'].indexOf(exercise.kind) >= 0 ? exercise.kind : 'kg',
      load: numberWithin(exercise.load, 0, 0, 1000),
      step: numberWithin(exercise.step, 2.5, 0.1, 100),
      g: stringOr(exercise.g, ''),
      tip: stringOr(exercise.tip, ''),
      q: stringOr(exercise.q, ''),
    };
  }
  function normalizePlan(plan, fallback) {
    if (!isObject(plan) || !Array.isArray(plan.ex)) return fallback;
    var seen = {},
      exercises = [];
    plan.ex.forEach(function (exercise) {
      var normalized = normalizeExercise(exercise);
      if (normalized && !seen[normalized.id]) {
        seen[normalized.id] = 1;
        exercises.push(normalized);
      }
    });
    if (plan.ex.length && !exercises.length) return fallback;
    return {
      name: stringOr(plan.name, '') || fallback.name,
      sub: stringOr(plan.sub, '') || fallback.sub,
      ex: exercises,
    };
  }
  function normalizeExerciseList(list) {
    var seen = {},
      result = [];
    (Array.isArray(list) ? list : []).forEach(function (exercise) {
      var normalized = normalizeExercise(exercise);
      if (normalized && !seen[normalized.id]) {
        seen[normalized.id] = 1;
        result.push(normalized);
      }
    });
    return result;
  }
  function normalizeSavedWorkouts(list) {
    return (Array.isArray(list) ? list : [])
      .filter(function (saved) {
        return isObject(saved) && typeof saved.id === 'string' && ID_PATTERN.test(saved.id);
      })
      .slice(0, SAVED_WORKOUTS_LIMIT)
      .map(function (saved) {
        return {
          id: saved.id,
          name: stringOr(saved.name, '').trim().slice(0, 40) || 'Treino avulso',
          ex: normalizeExerciseList(saved.ex),
        };
      });
  }
  function normalizeLog(log) {
    var normalized = {};
    if (isObject(log.custom)) {
      normalized.custom = {
        name: stringOr(log.custom.name, '').trim().slice(0, 40) || 'Treino avulso',
        ex: normalizeExerciseList(log.custom.ex),
        replaces: WORKOUT_KEYS.indexOf(log.custom.replaces) >= 0 ? log.custom.replaces : null,
      };
      if (typeof log.custom.savedId === 'string' && ID_PATTERN.test(log.custom.savedId))
        normalized.custom.savedId = log.custom.savedId;
    }
    if (isObject(log.done) && ['A', 'B', 'C'].indexOf(log.done.k) >= 0)
      normalized.done = {
        k: log.done.k,
        name: stringOr(log.done.name, '') || 'Treino ' + log.done.k,
        sub: stringOr(log.done.sub, ''),
        ex: normalizeExerciseList(log.done.ex),
      };
    if (isObject(log.sets)) {
      normalized.sets = {};
      Object.keys(log.sets).forEach(function (id) {
        if (!Array.isArray(log.sets[id])) return;
        normalized.sets[id] = log.sets[id].slice(0, 12).map(function (set) {
          if (!isObject(set)) return null;
          var reps = Number(set.r);
          return reps > 0 && isFinite(reps) ? { r: reps, l: numberWithin(set.l, 0, 0, 1000) } : null;
        });
      });
    }
    function pickNumbers(source, keys) {
      var result = {};
      if (!isObject(source)) return result;
      keys.forEach(function (key) {
        if (source[key] !== undefined) {
          var value = numberWithin(source[key], undefined, 0, 1e7);
          if (value !== undefined) result[key] = value;
        }
      });
      return result;
    }
    if (isObject(log.h)) {
      normalized.h = pickNumbers(log.h, ['water', 'protein', 'sleep', 'steps']);
      if (log.h.ice !== undefined) normalized.h.ice = !!log.h.ice;
      Object.keys(log.h).forEach(function (habitId) {
        if (/^h_[a-z0-9]+$/.test(habitId) && log.h[habitId]) normalized.h[habitId] = true;
      });
    }
    if (isObject(log.hp)) normalized.hp = pickNumbers(log.hp, ['water', 'protein', 'sleep', 'steps']);
    if (isObject(log.loads)) {
      normalized.loads = {};
      Object.keys(log.loads).forEach(function (id) {
        var value = numberWithin(log.loads[id], undefined, 0, 1000);
        if (value !== undefined) normalized.loads[id] = value;
      });
    }
    if (isObject(log.run)) {
      normalized.run = pickNumbers(log.run, ['min', 'km']);
      normalized.run.done = !!log.run.done;
    }
    if (isObject(log.acts)) {
      normalized.acts = {};
      Object.keys(log.acts).forEach(function (id) {
        var activity = log.acts[id];
        if (ID_PATTERN.test(id) && isObject(activity) && activity.done)
          normalized.acts[id] = {
            done: true,
            xp: Math.round(numberWithin(activity.xp, 0, 0, 1000)),
            n: stringOr(activity.n, id).slice(0, 24),
          };
      });
    }
    /* formato v1: luta feita / luta extra */
    if (log.fightDone) {
      normalized.acts = normalized.acts || {};
      if (!normalized.acts.fight) normalized.acts.fight = { done: true, xp: 250, n: 'Luta' };
    }
    var on = Array.isArray(log.actOn)
      ? log.actOn.filter(function (activityId) {
          return typeof activityId === 'string' && activityId;
        })
      : [];
    if (log.fightOn && !(normalized.acts && normalized.acts.fight) && on.indexOf('fight') < 0) on.push('fight');
    if (on.length)
      normalized.actOn = on.filter(function (activityId, index, list) {
        return list.indexOf(activityId) === index;
      });
    if (log.runOn) normalized.runOn = true;
    if (log.wk !== undefined && (log.wk === null || LOG_WORKOUT_KEYS.indexOf(log.wk) >= 0)) normalized.wk = log.wk;
    if (isObject(log.snap) && Array.isArray(log.snap.hd)) {
      normalized.snap = {
        hd: log.snap.hd.filter(function (habitId) {
          return typeof habitId === 'string';
        }),
        v: isObject(log.snap.v) ? log.snap.v : {},
        k:
          log.snap.k === undefined || log.snap.k === null || LOG_WORKOUT_KEYS.indexOf(log.snap.k) >= 0
            ? log.snap.k === undefined
              ? null
              : log.snap.k
            : null,
        n: numberWithin(log.snap.n, 0, 0, 1e4),
        cmp: !!log.snap.cmp,
      };
      if (Array.isArray(log.snap.act))
        normalized.snap.act = log.snap.act.filter(function (habitId) {
          return typeof habitId === 'string';
        });
    }
    return normalized;
  }

  function migrate(saved, today) {
    var defaults = defaultState(today);
    if (!isObject(saved)) return defaults;
    var settings = isObject(saved.settings) ? saved.settings : {},
      defaultSettings = defaults.settings,
      habitGoals = isObject(settings.habits) ? settings.habits : {},
      notifications = isObject(settings.notif) ? settings.notif : {};
    var result = { v: 2 };
    result.settings = {
      start:
        typeof settings.start === 'string' && DATE_PATTERN.test(settings.start)
          ? settings.start
          : defaultSettings.start,
      months: Math.round(ranged(settings.months, 6, 'months')),
      w0: goalValue(settings.w0, defaultSettings.w0, 'w0'),
      wg: goalValue(settings.wg, defaultSettings.wg, 'wg'),
      bf0: goalValue(settings.bf0, defaultSettings.bf0, 'bf0'),
      bfg: goalValue(settings.bfg, defaultSettings.bfg, 'bfg'),
      height: ranged(settings.height, defaultSettings.height, 'height'),
      gender: normalizeGender(settings.gender),
      habits: {
        water: ranged(habitGoals.water, defaultSettings.habits.water, 'water'),
        protein: ranged(habitGoals.protein, defaultSettings.habits.protein, 'protein'),
        sleep: ranged(habitGoals.sleep, defaultSettings.habits.sleep, 'sleep'),
        steps: ranged(habitGoals.steps, defaultSettings.habits.steps, 'steps'),
      },
      schedule: normalizeSchedule(settings.schedule, defaultSettings.schedule),
      notif: { on: !!notifications.on, items: normalizeReminders(notifications.items) },
      habitDefs: normalizeHabitDefinitions(settings.habitDefs),
      exArchive: normalizeExerciseArchive(settings.exArchive),
      savedWorkouts: normalizeSavedWorkouts(settings.savedWorkouts),
      icsSeq: Math.round(numberWithin(settings.icsSeq, 0, 0, 1e6)),
      icsAt: typeof settings.icsAt === 'string' && DATE_PATTERN.test(settings.icsAt) ? settings.icsAt : null,
    };
    var name = cleanName(settings.name);
    if (name) result.settings.name = name;
    if (settings.demo === true) result.settings.demo = true; // dados de exemplo: nunca viram cópia de segurança
    /* v1 -> v2: a luta vira a primeira atividade (configuração e lembrete antigos são herdados) */
    if (Array.isArray(settings.activities)) result.settings.activities = normalizeActivities(settings.activities);
    else {
      var fightActivity = defaultActivity(),
        fightDays = isObject(settings.fight) ? settings.fight : {},
        legacyReminder = (Array.isArray(notifications.items) ? notifications.items : []).filter(function (item) {
          return isObject(item) && item.id === 'fight';
        })[0];
      if (isObject(settings.fight))
        fightActivity.days = [0, 1, 2, 3, 4, 5, 6].filter(function (weekday) {
          return fightDays[weekday] === true;
        });
      if (legacyReminder) {
        fightActivity.remind.on = !!legacyReminder.on;
        if (typeof legacyReminder.time === 'string' && TIME_PATTERN.test(legacyReminder.time)) {
          var legacyTime = legacyReminder.time.split(':');
          fightActivity.remind.lead = Math.max(0, Math.min(180, 19 * 60 + 30 - (+legacyTime[0] * 60 + +legacyTime[1])));
        }
      }
      result.settings.activities = [fightActivity];
    }
    if (Array.isArray(settings.schedHist)) {
      var history = settings.schedHist
        .filter(function (entry) {
          return isObject(entry) && typeof entry.from === 'string' && DATE_PATTERN.test(entry.from);
        })
        .map(function (entry) {
          var activityDays = isObject(entry.acts)
            ? normalizeActivityMap(entry.acts)
            : isObject(entry.fight)
              ? {
                  fight: normalizeDays(
                    [0, 1, 2, 3, 4, 5, 6].filter(function (weekday) {
                      return entry.fight[weekday] === true;
                    }),
                  ),
                }
              : {};
          return {
            from: entry.from,
            schedule: normalizeSchedule(entry.schedule, result.settings.schedule),
            acts: activityDays,
          };
        })
        .sort(function (first, second) {
          return first.from < second.from ? -1 : first.from > second.from ? 1 : 0;
        });
      if (history.length) result.settings.schedHist = history;
    }
    var savedPlan = isObject(saved.plan) ? saved.plan : {};
    result.plan = {
      A: normalizePlan(savedPlan.A, defaults.plan.A),
      B: normalizePlan(savedPlan.B, defaults.plan.B),
      C: normalizePlan(savedPlan.C, defaults.plan.C),
    };
    result.logs = {};
    if (isObject(saved.logs))
      Object.keys(saved.logs).forEach(function (date) {
        if (DATE_PATTERN.test(date) && isObject(saved.logs[date])) result.logs[date] = normalizeLog(saved.logs[date]);
      });
    var weightByDate = {};
    (Array.isArray(saved.weights) ? saved.weights : []).forEach(function (entry) {
      if (!isObject(entry) || typeof entry.d !== 'string' || !DATE_PATTERN.test(entry.d)) return;
      var kg = ranged(entry.kg, undefined, 'kg');
      if (kg === undefined) return;
      var weighing = { d: entry.d, kg: kg },
        bf = ranged(entry.bf, undefined, 'bf'),
        waist = ranged(entry.waist, undefined, 'waist');
      if (bf !== undefined) weighing.bf = bf;
      if (waist !== undefined) weighing.waist = waist;
      var previous = weightByDate[entry.d]; // pesagem repetida: vale a última, sem perder gordura/cintura já lidas
      if (previous)
        ['bf', 'waist'].forEach(function (field) {
          if (weighing[field] === undefined && previous[field] !== undefined) weighing[field] = previous[field];
        });
      weightByDate[entry.d] = weighing;
    });
    result.weights = Object.keys(weightByDate)
      .sort()
      .map(function (date) {
        return weightByDate[date];
      });
    result.fired = {};
    if (isObject(saved.fired))
      Object.keys(saved.fired).forEach(function (key) {
        if (saved.fired[key]) result.fired[key] = 1;
      });
    freezePastDays(result, today);
    return result;
  }

  function logForDate(state, date) {
    return state.logs[date] || null;
  }

  /* ---- Cronograma com histórico: mudar a agenda não reescreve dias passados ---- */
  function scheduleAt(state, date) {
    var history = state.settings.schedHist;
    if (Array.isArray(history))
      for (var index = history.length - 1; index >= 0; index--) if (history[index].from <= date) return history[index];
    return state.settings;
  }
  function copyWeek(week) {
    var result = {};
    for (var weekday = 0; weekday < 7; weekday++) result[weekday] = week[weekday];
    return result;
  }
  function currentActivityMap(state) {
    var map = {};
    (state.settings.activities || []).forEach(function (activity) {
      if (activity.on) map[activity.id] = activity.days.slice();
    });
    return map;
  }
  function copyActivityMap(map) {
    var result = {};
    Object.keys(map).forEach(function (activityId) {
      result[activityId] = map[activityId].slice();
    });
    return result;
  }
  /* Executa fn (que altera settings.schedule e/ou as atividades) registrando a vigência a partir de hoje.
     Dias passados continuam usando a agenda da época. */
  function editSchedule(state, today, change) {
    var settings = state.settings;
    if (!Array.isArray(settings.schedHist) || !settings.schedHist.length)
      settings.schedHist = [
        { from: '0000-00-00', schedule: copyWeek(settings.schedule), acts: currentActivityMap(state) },
      ];
    var last = settings.schedHist[settings.schedHist.length - 1];
    if (last.from !== today) {
      last = {
        from: today,
        schedule: copyWeek(settings.schedule),
        acts: copyActivityMap(last.acts || currentActivityMap(state)),
      };
      settings.schedHist.push(last);
    }
    change();
    last.schedule = copyWeek(settings.schedule);
    last.acts = currentActivityMap(state);
  }

  /* Treino agendado para a data (A, B, C, R, null). */
  function workoutFor(state, date) {
    var log = state.logs[date];
    if (log && log.wk !== undefined) return log.wk;
    var scheduled = scheduleAt(state, date).schedule[weekdayOf(date)];
    return scheduled === undefined ? null : scheduled;
  }
  /* Ids das atividades previstas para a data, pela agenda da época. */
  function activityIdsOn(state, date) {
    var schedule = scheduleAt(state, date),
      weekday = weekdayOf(date);
    if (schedule.acts)
      return Object.keys(schedule.acts).filter(function (id) {
        return schedule.acts[id].indexOf(weekday) >= 0;
      });
    return (state.settings.activities || [])
      .filter(function (activity) {
        return activity.on && activity.days.indexOf(weekday) >= 0;
      })
      .map(function (activity) {
        return activity.id;
      });
  }
  function findActivity(state, id) {
    var activities = state.settings.activities || [];
    for (var index = 0; index < activities.length; index++) if (activities[index].id === id) return activities[index];
    return null;
  }
  /* Linhas de atividade do dia: previstas + extras + feitas (inclusive de atividades já removidas, com nome congelado). */
  function dayActivities(state, date) {
    var log = state.logs[date] || {},
      ids = [],
      scheduledIds = activityIdsOn(state, date);
    function add(id) {
      if (ids.indexOf(id) < 0) ids.push(id);
    }
    scheduledIds.forEach(add);
    (log.actOn || []).forEach(add);
    Object.keys(log.acts || {}).forEach(add);
    var rows = [];
    ids.forEach(function (id) {
      var activity = findActivity(state, id),
        frozen = log.acts && log.acts[id],
        done = !!(frozen && frozen.done);
      if (!activity && !done) return;
      rows.push({
        id: id,
        name: activity ? activity.name : frozen.n,
        icon: activity ? activity.icon : 'check',
        time: activity ? activity.time : null,
        xp: done ? frozen.xp : activity.xp,
        done: done,
        scheduled: scheduledIds.indexOf(id) >= 0,
        extra: scheduledIds.indexOf(id) < 0 && (log.actOn || []).indexOf(id) >= 0,
        removed: !activity,
      });
    });
    rows.sort(function (first, second) {
      if (first.time && second.time)
        return first.time < second.time ? -1 : first.time > second.time ? 1 : first.name.localeCompare(second.name);
      if (first.time) return -1;
      if (second.time) return 1;
      return first.name.localeCompare(second.name);
    });
    return rows;
  }
  /* Dias com atividade prevista que conta para a sequência. */
  function streakActScheduled(state, date) {
    return activityIdsOn(state, date).some(function (id) {
      var activity = findActivity(state, id);
      return activity && activity.streak;
    });
  }

  /* Há algum compromisso semanal na agenda vigente na data? Sem nenhum, não existe "dia de descanso". */
  function hasWeeklyCommitment(state, date) {
    var agenda = scheduleAt(state, date);
    var hasWorkoutDay = Object.keys(agenda.schedule).some(function (weekday) {
      return !!agenda.schedule[weekday];
    });
    if (hasWorkoutDay) return true;
    var daysById = agenda.acts || currentActivityMap(state);
    return Object.keys(daysById).some(function (id) {
      var activity = findActivity(state, id);
      return !!(activity && activity.streak && daysById[id].length);
    });
  }
  function isRestDay(state, date) {
    if (workoutFor(state, date) || streakActScheduled(state, date)) return false;
    var log = state.logs[date];
    return (!!log && log.wk === null) || hasWeeklyCommitment(state, date);
  }

  function habitValues(state, date) {
    var log = state.logs[date];
    return (log && log.h) || {};
  }
  function liveHabit(state, date, key) {
    var values = habitValues(state, date),
      goals = state.settings.habits;
    if (key === 'water') return (values.water || 0) >= goals.water * 1000;
    if (key === 'protein') return (values.protein || 0) >= goals.protein;
    if (key === 'sleep') return (values.sleep || 0) >= goals.sleep;
    if (key === 'steps') return (values.steps || 0) >= goals.steps;
    if (key === 'ice') return !!values.ice;
    return !!values[key]; // hábitos sim/não criados pelo usuário
  }
  /* Dias passados usam o retrato (snap) gravado: mudar metas não apaga XP já ganho. */
  function habitDone(state, date, key) {
    var log = state.logs[date];
    if (log && log.snap && log.snap.hd) return log.snap.hd.indexOf(key) >= 0;
    return liveHabit(state, date, key);
  }

  function countSets(log) {
    var total = 0;
    if (!log || !log.sets) return 0;
    Object.keys(log.sets).forEach(function (id) {
      (log.sets[id] || []).forEach(function (set) {
        if (set && set.r > 0) total++;
      });
    });
    return total;
  }
  /* ---- Qual treino vale numa data ----
     X = treino avulso, guardado no próprio dia. Dia passado com retrato (done) mostra o treino da época. */
  function workoutOn(state, date, key) {
    var log = (date && state.logs[date]) || {};
    if (key === 'X') return log.custom || null;
    if (log.done && log.done.k === key) return log.done;
    return state.plan[key] || null;
  }
  function plannedSets(state, key, date) {
    var workout = workoutOn(state, date, key);
    if (!workout) return 0;
    return workout.ex.reduce(function (total, exercise) {
      return total + exercise.sets;
    }, 0);
  }
  function doneSetsOfPlan(state, date, key) {
    var workout = workoutOn(state, date, key),
      log = state.logs[date],
      total = 0;
    if (!workout || !log || !log.sets) return 0;
    workout.ex.forEach(function (exercise) {
      (log.sets[exercise.id] || []).forEach(function (set, index) {
        if (set && set.r > 0 && index < exercise.sets) total++;
      });
    });
    return total;
  }

  function liveComplete(state, date, key) {
    var total = key ? plannedSets(state, key, date) : 0;
    return total > 0 && doneSetsOfPlan(state, date, key) >= total;
  }
  /* Grava o retrato do dia (hábitos cumpridos e treino completo) com as metas da época.
     Ao reeditar um dia, só reavalia o que mudou; o resto continua como estava. */
  function stampDay(state, date) {
    var log = state.logs[date];
    if (!log) return;
    var previous = log.snap,
      habits = log.h || {},
      key = workoutFor(state, date),
      setCount = countSets(log),
      doneHabits = [],
      values = {};
    /* hábitos que valiam no dia (snap.act): os ativos na época; sem isso, os 5 originais */
    var activeHabits = previous
      ? Array.isArray(previous.act)
        ? previous.act.slice()
        : HABITS.slice()
      : habitKeys(state);
    if (previous)
      habitKeys(state).forEach(function (habitId) {
        if (activeHabits.indexOf(habitId) < 0 && habits[habitId]) activeHabits.push(habitId);
      });
    activeHabits.forEach(function (habitId) {
      var value = habitId === 'ice' || /^h_/.test(habitId) ? !!habits[habitId] : habits[habitId] || 0;
      values[habitId] = value;
      var keep = previous && previous.v && previous.v[habitId] === value && Array.isArray(previous.hd);
      if (keep ? previous.hd.indexOf(habitId) >= 0 : liveHabit(state, date, habitId)) doneHabits.push(habitId);
    });
    var complete =
      previous && previous.k === key && previous.n === setCount && typeof previous.cmp === 'boolean'
        ? previous.cmp
        : liveComplete(state, date, key);
    log.snap = { hd: doneHabits, v: values, k: key, n: setCount, cmp: complete, act: activeHabits };
  }
  /* Congela todos os dias anteriores a hoje que ainda não têm retrato (também migra dados antigos). */
  function freezePastDays(state, today) {
    Object.keys(state.logs).forEach(function (date) {
      if (date < today && !state.logs[date].snap) stampDay(state, date);
    });
  }

  function dayBreakdown(state, date) {
    var log = state.logs[date] || {};
    var sets = countSets(log),
      key = workoutFor(state, date);
    var complete = log.snap ? !!(key && workoutOn(state, date, key) && log.snap.cmp) : liveComplete(state, date, key);
    var keys = log.snap ? (Array.isArray(log.snap.act) ? log.snap.act : HABITS) : habitKeys(state);
    var habits = keys.filter(function (habitId) {
      return habitDone(state, date, habitId);
    });
    var run = !!(log.run && log.run.done);
    var activities = Object.keys(log.acts || {})
      .filter(function (id) {
        return log.acts[id].done;
      })
      .map(function (id) {
        var current = findActivity(state, id);
        return { id: id, n: current ? current.name : log.acts[id].n, xp: log.acts[id].xp };
      });
    var activityXP = activities.reduce(function (sum, activity) {
      return sum + activity.xp;
    }, 0);
    var weigh = state.weights.some(function (entry) {
      return entry.d === date;
    });
    var all = keys.length >= 2 && habits.length === keys.length;
    var breakdown = {
      sets: sets,
      setsXP: sets * XP.set,
      complete: complete,
      workoutXP: complete ? XP.workout : 0,
      run: run,
      runXP: run ? XP.run : 0,
      acts: activities,
      actXP: activityXP,
      habits: habits,
      habitsXP: habits.length * XP.habit,
      habitTotal: keys.length,
      allHabits: all,
      allXP: all ? XP.allHabits : 0,
      weigh: weigh,
      weighXP: weigh ? XP.weigh : 0,
    };
    breakdown.total =
      breakdown.setsXP +
      breakdown.workoutXP +
      breakdown.runXP +
      breakdown.actXP +
      breakdown.habitsXP +
      breakdown.allXP +
      breakdown.weighXP;
    return breakdown;
  }

  function allDates(state) {
    var dates = {};
    Object.keys(state.logs).forEach(function (date) {
      dates[date] = 1;
    });
    state.weights.forEach(function (entry) {
      dates[entry.d] = 1;
    });
    return Object.keys(dates).sort();
  }
  function xpByDate(state) {
    var map = {};
    allDates(state).forEach(function (date) {
      map[date] = dayBreakdown(state, date).total;
    });
    return map;
  }
  function totalXP(state) {
    var map = xpByDate(state),
      total = 0;
    Object.keys(map).forEach(function (date) {
      total += map[date];
    });
    return total;
  }

  function levelCost(level) {
    return 500 + 150 * level;
  }
  function levelInfo(total) {
    var level = 1,
      remaining = total;
    while (remaining >= levelCost(level)) {
      remaining -= levelCost(level);
      level++;
    }
    return { level: level, cur: remaining, need: levelCost(level), pct: remaining / levelCost(level) };
  }
  /* Patentes: 17, uma a cada 4 níveis. Três famílias com classes da 5ª à 1ª, depois duas patentes únicas.
     Dentro da patente, as 3 estrelas acendem uma por nível; no nível 69 o Rei Mago completa as 3. */
  var RANK_COUNT = 17,
    LEVELS_PER_RANK = 4,
    STARS_PER_RANK = 3,
    CLASSES_PER_FAMILY = 5,
    FULL_STARS_LEVEL = 69;
  var CLASS_FAMILIES = [
    { family: 'junior', label: 'Júnior' },
    { family: 'intermediate', label: 'Intermediário' },
    { family: 'senior', label: 'Sênior' },
  ];
  var UNIQUE_RANKS = [
    { family: 'knight', label: 'Grande Cavaleiro Mágico' },
    { family: 'wizardKing', label: 'Rei Mago' },
  ];
  function rankStartLevel(index) {
    return index * LEVELS_PER_RANK + 1;
  }
  function rankByIndex(index) {
    var classRanks = CLASS_FAMILIES.length * CLASSES_PER_FAMILY;
    if (index >= classRanks) {
      var unique = UNIQUE_RANKS[index - classRanks];
      return { index: index, family: unique.family, classNumber: null, name: unique.label };
    }
    var group = CLASS_FAMILIES[Math.floor(index / CLASSES_PER_FAMILY)],
      classNumber = CLASSES_PER_FAMILY - (index % CLASSES_PER_FAMILY);
    return {
      index: index,
      family: group.family,
      classNumber: classNumber,
      name: group.label + ' ' + classNumber + 'ª classe',
    };
  }
  function rankInfo(level) {
    var info = rankByIndex(Math.min(RANK_COUNT - 1, Math.floor((level - 1) / LEVELS_PER_RANK)));
    info.filledStars = level >= FULL_STARS_LEVEL ? STARS_PER_RANK : (level - 1) % LEVELS_PER_RANK;
    return info;
  }
  function rankOf(level) {
    return rankInfo(level).name;
  }
  /* Próxima patente e o XP que falta para ela; null na última. */
  function nextRank(total) {
    var info = levelInfo(total),
      index = rankInfo(info.level).index;
    if (index === RANK_COUNT - 1) return null;
    var startLevel = rankStartLevel(index + 1),
      xp = -info.cur;
    for (var level = info.level; level < startLevel; level++) xp += levelCost(level);
    return { level: startLevel, name: rankByIndex(index + 1).name, xp: xp };
  }

  /* Sequência: dias com atividade; descanso agendado e o dia de hoje ainda vazio não quebram. */
  function streak(state, today, map) {
    map = map || xpByDate(state);
    var count = 0,
      date = today,
      start = state.settings.start;
    for (var index = 0; index < 800; index++) {
      if (date < start) break;
      var hasXP = (map[date] || 0) > 0;
      if (hasXP) count++;
      else if (date === today) {
        /* hoje ainda não conta nem quebra */
      } else if (!isRestDay(state, date)) break;
      date = addDays(date, -1);
    }
    return count;
  }

  /* Resumo de um estado, para comparar o arquivo importado com o que está no aparelho. */
  function backupSummary(state) {
    var map = xpByDate(state),
      days = Object.keys(map)
        .filter(function (date) {
          return map[date] > 0;
        })
        .sort();
    return { days: days.length, weights: state.weights.length, last: days.length ? days[days.length - 1] : null };
  }
  /* O arquivo parece ser o errado: vazio, com menos dias ou com último registro mais antigo. */
  function backupLooksOlder(file, here) {
    return file.days === 0 || file.days < here.days || (!!here.last && (!file.last || file.last < here.last));
  }

  /* Aviso de backup em Hoje: 7 dias com XP e último backup há mais de 14 dias (ou nenhum).
     "Lembrar em 7 dias" guarda a data do adiamento. Nunca no exemplo. */
  function backupDue(state, today, last, snoozed, map) {
    if (state.settings.demo) return false;
    if (snoozed) {
      var daysSince = differenceInDays(today, snoozed);
      if (daysSince >= 0 && daysSince < 7) return false;
    }
    if (last && differenceInDays(today, last) <= 14) return false;
    map = map || xpByDate(state);
    return (
      Object.keys(map).filter(function (date) {
        return map[date] > 0;
      }).length >= 7
    );
  }

  /* Pesos: inclui o peso inicial no dia de início. */
  function weightSeries(state) {
    var series = state.weights
      .filter(function (entry) {
        return entry.kg > 0;
      })
      .map(function (entry) {
        return { d: entry.d, kg: entry.kg, bf: entry.bf, waist: entry.waist };
      });
    var settings = state.settings;
    if (
      settings.w0 != null &&
      !series.some(function (entry) {
        return entry.d === settings.start;
      })
    )
      series.push({ d: settings.start, kg: settings.w0, bf: settings.bf0 });
    series.sort(function (first, second) {
      return first.d < second.d ? -1 : first.d > second.d ? 1 : 0;
    });
    return series;
  }
  function lastEntryWith(entries, key) {
    for (var index = entries.length - 1; index >= 0; index--) if (entries[index][key] > 0) return entries[index];
    return null;
  }
  /* Regressão nos últimos 28 dias. Exige 3 pesagens nos últimos 14 dias e 7 dias de intervalo entre a primeira e a última. */
  function linearTrend(entries, today) {
    var from = addDays(today, -28),
      from14Days = addDays(today, -14);
    var points = entries.filter(function (entry) {
      return entry.d >= from;
    });
    if (
      points.filter(function (entry) {
        return entry.d >= from14Days;
      }).length < 3 ||
      differenceInDays(points[points.length - 1].d, points[0].d) < 7
    )
      return null;
    var origin = parseIsoDate(points[0].d),
      count = points.length,
      sumX = 0,
      sumY = 0,
      sumXY = 0,
      sumXX = 0;
    points.forEach(function (point) {
      var weeks = (parseIsoDate(point.d) - origin) / DAY_IN_MILLISECONDS / 7,
        weight = point.kg;
      sumX += weeks;
      sumY += weight;
      sumXY += weeks * weight;
      sumXX += weeks * weeks;
    });
    var denominator = count * sumXX - sumX * sumX;
    if (!denominator) return null;
    var slope = (count * sumXY - sumX * sumY) / denominator,
      lastWeeks = (parseIsoDate(points[count - 1].d) - origin) / DAY_IN_MILLISECONDS / 7;
    return { slope: slope, fit: sumY / count + slope * (lastWeeks - sumX / count) };
  }
  /* kg por semana (negativo = perdendo). */
  function weightSlope(entries, today) {
    var trend = linearTrend(entries, today);
    return trend ? trend.slope : null;
  }
  /* Peso atual suavizado (valor da reta de tendência na última pesagem); null se faltar evidência. */
  function weightFit(entries, today) {
    var trend = linearTrend(entries, today);
    return trend ? Math.round(trend.fit * 10) / 10 : null;
  }
  function weeksToGoal(current, goal, slope) {
    if (goal == null) return null;
    if (current <= goal) return 0;
    if (slope === null || slope >= -0.02) return null;
    return Math.ceil((current - goal) / -slope);
  }

  function sessionsOf(state, exerciseId) {
    var result = [];
    Object.keys(state.logs)
      .sort()
      .forEach(function (date) {
        var sets = (state.logs[date].sets || {})[exerciseId];
        if (!sets) return;
        var done = sets.filter(function (set) {
          return set && set.r > 0;
        });
        if (done.length)
          result.push({
            d: date,
            sets: done,
            pos: sets.map(function (set) {
              return set && set.r > 0 ? set : null;
            }),
          });
      });
    return result;
  }
  /* Carga de trabalho da sessão: a maior carga usada nas séries feitas. */
  function workLoad(session) {
    return session.sets.reduce(function (maximum, set) {
      return Math.max(maximum, set.l || 0);
    }, 0);
  }
  function lastSession(state, exerciseId, before) {
    var sessions = sessionsOf(state, exerciseId).filter(function (session) {
      return session.d < before;
    });
    return sessions.length ? sessions[sessions.length - 1] : null;
  }
  function findExercise(workout, id) {
    return (
      ((workout && workout.ex) || []).filter(function (exercise) {
        return exercise.id === id;
      })[0] || null
    );
  }
  /* O exercício como existe hoje: nos treinos padrão, nos salvos ou em um avulso já registrado. */
  function currentExercise(state, id) {
    var workouts = [state.plan.A, state.plan.B, state.plan.C].concat(state.settings.savedWorkouts || []);
    for (var index = 0; index < workouts.length; index++) {
      var found = findExercise(workouts[index], id);
      if (found) return found;
    }
    var dates = Object.keys(state.logs).sort().reverse();
    for (var position = 0; position < dates.length; position++) {
      var adHoc = findExercise(state.logs[dates[position]].custom, id);
      if (adHoc) return adHoc;
    }
    return null;
  }
  /* O exercício como vale naquela data (é o que as telas do dia usam). */
  function exerciseOn(state, date, id) {
    return findExercise(workoutOn(state, date, workoutFor(state, date)), id) || currentExercise(state, id);
  }

  /* ---- Nada retroativo: antes de mudar um treino padrão, os dias passados guardam o que ele era ---- */
  function freezeWorkouts(state, today) {
    freezePastDays(state, today);
    Object.keys(state.logs).forEach(function (date) {
      var log = state.logs[date],
        key = workoutFor(state, date);
      if (date > today || log.done || !countSets(log) || ['A', 'B', 'C'].indexOf(key) < 0) return;
      /* hoje só entra se o treino já foi completado: senão, a mudança vale para ele */
      var isToday = date === today;
      if (isToday && !liveComplete(state, date, key)) return;
      if (isToday) stampDay(state, date);
      var workout = state.plan[key];
      log.done = { k: key, name: workout.name, sub: workout.sub, ex: copyExercises(workout.ex) };
    });
  }
  function copyExercises(list) {
    return list.map(function (exercise) {
      return Object.assign({}, exercise);
    });
  }

  /* ---- Treino avulso: entra no lugar do treino do dia, com a mesma pontuação ---- */
  var SAVED_WORKOUTS_LIMIT = 20;
  function hasAdHocSets(state, date) {
    return doneSetsOfPlan(state, date, 'X') > 0;
  }
  /* Não dá para trocar um treino já completado (o XP dele sairia) nem um avulso já começado. */
  function canStartAdHoc(state, date) {
    var key = workoutFor(state, date);
    if (key === 'X') return !hasAdHocSets(state, date);
    return !dayBreakdown(state, date).complete;
  }
  function startAdHoc(state, date, name, savedId) {
    if (!canStartAdHoc(state, date)) return false;
    var saved = (state.settings.savedWorkouts || []).filter(function (workout) {
      return workout.id === savedId;
    })[0];
    var log = (state.logs[date] = state.logs[date] || {});
    var previousKey = workoutFor(state, date);
    log.custom = {
      name:
        (saved
          ? saved.name
          : String(name || '')
              .trim()
              .slice(0, 40)) || 'Treino avulso',
      ex: saved ? copyExercises(saved.ex) : [],
      replaces: previousKey === 'X' ? log.custom.replaces : previousKey,
    };
    if (saved) log.custom.savedId = saved.id;
    log.wk = 'X';
    return true;
  }
  /* Volta ao treino que o avulso substituiu, enquanto nenhuma série dele foi marcada. */
  function cancelAdHoc(state, date) {
    var log = state.logs[date];
    if (!log || !log.custom || workoutFor(state, date) !== 'X' || hasAdHocSets(state, date)) return false;
    var replaced = log.custom.replaces;
    delete log.custom;
    delete log.wk;
    if (workoutFor(state, date) !== replaced) log.wk = replaced;
    return true;
  }
  /* Guarda o avulso do dia em "Meus treinos" (ou atualiza o que já estava salvo). */
  function saveAdHoc(state, date, id) {
    var log = state.logs[date];
    if (!log || !log.custom || !log.custom.ex.length) return false;
    var list = (state.settings.savedWorkouts = state.settings.savedWorkouts || []);
    var saved = list.filter(function (workout) {
      return workout.id === log.custom.savedId;
    })[0];
    if (!saved) {
      if (list.length >= SAVED_WORKOUTS_LIMIT) return false;
      saved = { id: id };
      list.push(saved);
      log.custom.savedId = id;
    }
    saved.name = log.custom.name;
    saved.ex = copyExercises(log.custom.ex);
    return true;
  }
  /* Os dias em que ele foi feito têm a própria cópia: remover daqui não muda nenhum. */
  function removeSavedWorkout(state, id) {
    state.settings.savedWorkouts = (state.settings.savedWorkouts || []).filter(function (workout) {
      return workout.id !== id;
    });
  }

  /* Estado do exercício na data: carga de hoje, meta por série, séries registradas e sugestão. */
  function exerciseToday(state, exercise, date) {
    var log = state.logs[date] || {};
    var recorded = (log.sets && log.sets[exercise.id]) || [];
    var last = lastSession(state, exercise.id, date);
    var suggestion = null,
      load;
    var lastLoad = last ? workLoad(last) : exercise.load;
    if (
      last &&
      last.sets.length >= exercise.sets &&
      last.sets.every(function (set) {
        return set.r >= exercise.max;
      }) &&
      exercise.kind !== 'tempo'
    ) {
      suggestion = { add: exercise.step || 2.5, load: Math.round((lastLoad + (exercise.step || 2.5)) * 10) / 10 };
    }
    load = log.loads && log.loads[exercise.id] !== undefined ? log.loads[exercise.id] : lastLoad;
    var applied = !!(
      log.loads &&
      log.loads[exercise.id] !== undefined &&
      suggestion &&
      log.loads[exercise.id] >= suggestion.load
    );
    /* Dupla progressão: parte do mínimo e sobe 1 repetição por sessão (5 s no tempo) em cada série,
       mantendo a posição de cada série; carga maior que a da última vez recomeça do mínimo. */
    var loadUp = !!(last && log.loads && log.loads[exercise.id] !== undefined && log.loads[exercise.id] > lastLoad);
    var increment = exercise.kind === 'tempo' ? 5 : 1,
      targets = [];
    var fallback = last
      ? Math.min.apply(
          null,
          last.sets.map(function (set) {
            return set.r;
          }),
        )
      : exercise.min;
    for (var targetIndex = 0; targetIndex < exercise.sets; targetIndex++) {
      var target = exercise.min;
      if (last && !loadUp) {
        var lastReps = last.pos[targetIndex] ? last.pos[targetIndex].r : fallback;
        target = Math.max(
          exercise.min,
          lastReps >= exercise.max ? exercise.max : Math.min(exercise.max, lastReps + increment),
        );
      }
      targets.push(target);
    }
    var sets = [];
    for (var slotIndex = 0; slotIndex < exercise.sets; slotIndex++)
      sets.push(recorded[slotIndex] && recorded[slotIndex].r > 0 ? recorded[slotIndex] : null);
    var firstPending = sets.findIndex(function (set) {
      return !set;
    });
    return {
      load: load,
      lastLoad: lastLoad,
      targets: targets,
      sets: sets,
      last: last,
      suggestion: applied ? null : suggestion,
      applied: applied,
      active: firstPending,
      done: sets.filter(Boolean).length,
    };
  }

  /* Exercício da vez: o primeiro pendente. No superset, o do par com menos séries feitas (2A, 2B, 2A...). */
  function exerciseOfTurn(state, planKey, date) {
    var workout = workoutOn(state, date, planKey);
    if (!workout) return null;
    var pending = workout.ex
      .map(function (exercise) {
        return { exercise: exercise, done: exerciseToday(state, exercise, date).done };
      })
      .filter(function (entry) {
        return entry.done < entry.exercise.sets;
      });
    if (!pending.length) return null;
    var turn = pending[0];
    pending.forEach(function (entry) {
      if (turn.exercise.g && entry.exercise.g === turn.exercise.g && entry.done < turn.done) turn = entry;
    });
    return turn.exercise.id;
  }

  function setLabel(exercise, set) {
    if (!set) return '';
    return exercise.kind === 'tempo' ? set.r + ' s' : set.r + ' reps';
  }

  /* ---- Dados de exemplo (determinísticos) ---- */
  function createDemoState(today) {
    var state = defaultState(addDays(today, -62));
    var seed = 7;
    function random() {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    }
    for (var dayOffset = 0; dayOffset <= 62; dayOffset++) {
      var date = addDays(state.settings.start, dayOffset),
        weekday = weekdayOf(date),
        week = Math.floor(dayOffset / 7);
      var key = state.settings.schedule[weekday];
      var log = { sets: {}, h: {} };
      if (dayOffset === 62 && random() < 2) {
        /* hoje fica limpo */ continue;
      }
      if (random() < 0.08) continue;
      if (key === 'A' || key === 'B' || key === 'C') {
        state.plan[key].ex.forEach(function (exercise) {
          var recorded = [];
          for (var index = 0; index < exercise.sets; index++) {
            var base = exercise.min + Math.min(exercise.max - exercise.min, Math.floor(week / 2));
            recorded.push({
              r: Math.max(exercise.min - 1, base - (index > 1 ? 1 : 0)),
              l: exercise.kind === 'corpo' ? (week > 6 ? 2.5 : 0) : exercise.load + Math.floor(week / 3) * 2.5,
            });
          }
          log.sets[exercise.id] = recorded;
        });
      } else if (key === 'R') {
        log.run = { done: true, min: 30 + week * 2, km: Math.round((4 + week * 0.4) * 10) / 10 };
      }
      if (state.settings.activities[0].days.indexOf(weekday) >= 0 && random() < 0.85)
        log.acts = { fight: { done: true, xp: 250, n: 'Luta' } };
      log.h = {
        water: 2000 + Math.floor(random() * 1500),
        protein: 90 + Math.floor(random() * 60),
        sleep: 6 + Math.round(random() * 3) / 1,
        steps: 5000 + Math.floor(random() * 6000),
        ice: random() < 0.7,
      };
      state.logs[date] = log;
      if (dayOffset % 2 === 0)
        state.weights.push({
          d: date,
          kg: Math.round((72 - dayOffset * 0.042 + (random() - 0.5) * 0.5) * 10) / 10,
          bf: dayOffset % 14 === 0 ? Math.round((15 - dayOffset * 0.03) * 10) / 10 : undefined,
        });
    }
    freezePastDays(state, today);
    return state;
  }

  /* ---- Lembretes para o calendário (.ics) ---- */
  function escapeIcsText(value) {
    return String(value).replace(/\\/g, '\\\\').replace(/[;,]/g, '\\$&').replace(/\r?\n/g, '\\n');
  }
  function foldIcsLine(line) {
    var result = [],
      current = '',
      bytes = 0;
    Array.from(line).forEach(function (character) {
      var codePoint = character.codePointAt(0),
        size = codePoint < 0x80 ? 1 : codePoint < 0x800 ? 2 : codePoint < 0x10000 ? 3 : 4;
      if (bytes + size > 75) {
        result.push(current);
        current = ' ' + character;
        bytes = 1 + size;
      } else {
        current += character;
        bytes += size;
      }
    });
    result.push(current);
    return result.join('\r\n');
  }
  var ICS_WEEKDAYS = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
  /* stamp: 'AAAAMMDDTHHMMSSZ'. Retorna null se nada tiver horário e aviso ligado. */
  function buildIcs(state, today, stamp, sequence) {
    var settings = state.settings,
      events = [];
    function daysWhere(predicate) {
      return [0, 1, 2, 3, 4, 5, 6].filter(predicate);
    }
    settings.notif.items.forEach(function (item) {
      var days = item.days;
      if (item.id === 'train')
        days = daysWhere(function (weekday) {
          return ['A', 'B', 'C'].indexOf(settings.schedule[weekday]) >= 0;
        });
      if (item.id === 'run')
        days = daysWhere(function (weekday) {
          return settings.schedule[weekday] === 'R';
        });
      events.push({
        id: item.id,
        name: item.label,
        time: item.time,
        end: null,
        lead: item.lead || 0,
        days: days,
        ok: item.on,
      });
    });
    (settings.activities || []).forEach(function (activity) {
      events.push({
        id: activity.id,
        name: activity.name,
        time: activity.time,
        end: activity.end,
        lead: activity.remind.lead,
        days: activity.days,
        ok: activity.on && activity.remind.on && !!activity.time,
      });
    });
    var lines = [];
    events.forEach(function (event) {
      if (!event.ok || !event.days.length || !event.time) return;
      var first = today,
        offset = 0;
      while (offset < 7 && event.days.indexOf(weekdayOf(first)) < 0) {
        first = addDays(first, 1);
        offset++;
      }
      var formatStamp = function (date, time) {
        return date.replace(/-/g, '') + 'T' + time.replace(':', '') + '00';
      };
      var endLine = 'DURATION:PT30M';
      if (event.end) endLine = 'DTEND:' + formatStamp(event.end < event.time ? addDays(first, 1) : first, event.end);
      var days = event.days.slice().sort(function (first, second) {
        return ((first + 6) % 7) - ((second + 6) % 7);
      });
      lines.push(
        'BEGIN:VEVENT',
        'UID:forja-' + event.id + '@forja.local',
        'SEQUENCE:' + (sequence || 0),
        'DTSTAMP:' + stamp,
        'DTSTART:' + formatStamp(first, event.time),
        endLine,
        'RRULE:FREQ=WEEKLY;BYDAY=' +
          days
            .map(function (weekday) {
              return ICS_WEEKDAYS[weekday];
            })
            .join(','),
        'SUMMARY:' + escapeIcsText('Forja • ' + event.name),
        'DESCRIPTION:' + escapeIcsText('Lembrete do app Forja.'),
        'BEGIN:VALARM',
        'ACTION:DISPLAY',
        'DESCRIPTION:' + escapeIcsText('Forja • ' + event.name),
        'TRIGGER:-PT' + event.lead + 'M',
        'END:VALARM',
        'END:VEVENT',
      );
    });
    if (!lines.length) return null;
    return (
      ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Forja//Lembretes//PT', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Forja']
        .concat(lines, ['END:VCALENDAR'])
        .map(foldIcsLine)
        .join('\r\n') + '\r\n'
    );
  }

  /* ---- Evolução histórica (Progresso) ----
     Tudo aqui é puro: lê o estado, não grava nada e recebe "hoje" por parâmetro. */
  var EXERCISE_KINDS = ['kg', 'corpo', 'tempo'];
  function normalizeExerciseArchive(archive) {
    var result = {},
      total = 0;
    if (!isObject(archive)) return result;
    Object.keys(archive).forEach(function (id) {
      var entry = archive[id];
      if (
        total >= LIMITS.archive ||
        !id ||
        id === '__proto__' ||
        id.length > 64 ||
        !isObject(entry) ||
        typeof entry.n !== 'string' ||
        !entry.n.trim() ||
        EXERCISE_KINDS.indexOf(entry.kind) < 0
      )
        return;
      result[id] = { n: entry.n.trim().slice(0, 60), kind: entry.kind };
      total++;
    });
    return result;
  }
  function validateExArchive(archive) {
    if (archive === undefined) return null;
    if (!isObject(archive)) return 'o campo "exArchive" está inválido.';
    var ids = Object.keys(archive);
    if (ids.length > LIMITS.archive) return 'o backup tem mais de ' + LIMITS.archive + ' exercícios arquivados.';
    for (var index = 0; index < ids.length; index++) {
      var entry = archive[ids[index]];
      if (!ids[index] || ids[index].length > 64 || !isObject(entry) || typeof entry.n !== 'string' || !entry.n.trim())
        return 'um exercício arquivado está sem nome válido.';
      if (entry.n.length > 60) return 'um exercício arquivado tem nome com mais de 60 caracteres.';
      if (EXERCISE_KINDS.indexOf(entry.kind) < 0) return 'um exercício arquivado tem tipo inválido.';
    }
    return null;
  }
  function archiveExercise(state, exercise) {
    var archive = (state.settings.exArchive = isObject(state.settings.exArchive) ? state.settings.exArchive : {});
    delete archive[exercise.id];
    archive[exercise.id] = {
      n:
        String(exercise.n || 'Exercício')
          .trim()
          .slice(0, 60) || 'Exercício',
      kind: EXERCISE_KINDS.indexOf(exercise.kind) >= 0 ? exercise.kind : 'kg',
    };
    var ids = Object.keys(archive);
    while (ids.length > LIMITS.archive) {
      delete archive[ids.shift()];
    }
  }
  function firstDate(state) {
    var earliest = state.settings.start;
    Object.keys(state.logs).forEach(function (date) {
      if (date < earliest) earliest = date;
    });
    state.weights.forEach(function (entry) {
      if (entry.d < earliest) earliest = entry.d;
    });
    return earliest;
  }
  /* Período resolvido em datas: 4 semanas e 3 meses alinhados ao domingo. */
  function periodRange(state, today, period) {
    var currentWeekStart = weekStart(today),
      from;
    if (period === '4s') from = addDays(currentWeekStart, -21);
    else if (period === '3m') from = addDays(currentWeekStart, -84);
    else {
      period = 'tudo';
      from = weekStart(firstDate(state));
    }
    return { period: period, from: from, to: today };
  }
  function defaultPeriod(state, today) {
    return differenceInDays(today, firstDate(state)) <= 90 ? 'tudo' : '3m';
  }
  function exerciseMetadata(state, id) {
    var exercise = currentExercise(state, id),
      archived = isObject(state.settings.exArchive) ? state.settings.exArchive[id] : null;
    if (exercise) return { name: exercise.n, kind: exercise.kind, min: exercise.min, removed: false };
    return {
      name: archived ? archived.n : 'Exercício removido',
      kind: archived ? archived.kind : null,
      min: 1,
      removed: true,
      archived: !!archived,
    };
  }
  function sessionMetric(kind, min, sets) {
    var best = 0,
      extra = 0,
      reps = 0,
      ok = false;
    sets.forEach(function (set) {
      var load = set.l || 0;
      if (set.r > reps) reps = set.r;
      if (load > extra) extra = load;
    });
    if (kind === 'kg') {
      sets.forEach(function (set) {
        if (set.r >= min && (set.l || 0) > best) {
          best = set.l || 0;
          ok = true;
        }
      });
      if (!ok) best = extra;
    } else best = reps;
    return { best: best, extra: kind === 'corpo' ? extra : 0, reps: reps };
  }
  function history(state, options) {
    options = options || {};
    var today = options.today,
      settings = state.settings,
      range = options.from
        ? { from: options.from, to: options.to || today }
        : periodRange(state, today, options.period || defaultPeriod(state, today));
    var rangeStart = range.from,
      rangeEnd = range.to;
    var logDates = Object.keys(state.logs).sort();
    /* ---- corpo: uma medição por data (vale a última do array) ---- */
    var byDay = {};
    state.weights.forEach(function (entry) {
      if (entry && entry.kg > 0) byDay[entry.d] = entry;
    });
    var weightDates = Object.keys(byDay).sort();
    function buildSeries(key) {
      var all = [];
      weightDates.forEach(function (date) {
        var value = byDay[date][key];
        if (value > 0) all.push({ d: date, v: value });
      });
      var points = all.filter(function (point) {
        return point.d >= rangeStart && point.d <= rangeEnd;
      });
      points.forEach(function (point, index) {
        var previous = index ? points[index - 1].d : null;
        point.gap = !!previous && differenceInDays(point.d, previous) > 14;
      });
      return { pts: points, all: all, first: all[0] || null, last: all.length ? all[all.length - 1] : null };
    }
    var weightSeriesData = buildSeries('kg'),
      fatSeriesData = buildSeries('bf'),
      waistSeriesData = buildSeries('waist');
    var weights = weightSeries(state),
      fit = weightFit(weights, today),
      slope = weightSlope(weights, today);
    var body = {
      kg: weightSeriesData,
      bf: fatSeriesData,
      waist: waistSeriesData,
      fit: fit,
      slope: slope,
      goal: { kg: settings.wg, bf: settings.bfg },
      start: {
        kg: weightSeriesData.first ? weightSeriesData.first.v : settings.w0,
        kgSrc: weightSeriesData.first ? 'medição' : 'metas',
        bf: fatSeriesData.first ? fatSeriesData.first.v : settings.bf0,
        bfSrc: fatSeriesData.first ? 'medição' : 'metas',
        waist: waistSeriesData.first ? waistSeriesData.first.v : null,
      },
    };
    /* ---- força ---- */
    var exerciseIds = [],
      seen = {},
      sessionsById = {};
    logDates.forEach(function (date) {
      var sets = state.logs[date].sets;
      if (!sets) return;
      Object.keys(sets).forEach(function (id) {
        var done = (sets[id] || []).filter(function (set) {
          return set && set.r > 0;
        });
        if (!done.length) return;
        if (!seen[id]) {
          seen[id] = 1;
          exerciseIds.push(id);
          sessionsById[id] = [];
        }
        sessionsById[id].push({ d: date, sets: done });
      });
    });
    var strength = exerciseIds.map(function (id) {
      var metadata = exerciseMetadata(state, id),
        kind =
          metadata.kind ||
          (sessionsById[id].some(function (session) {
            return session.sets.some(function (set) {
              return set.l > 0;
            });
          })
            ? 'kg'
            : 'corpo');
      var sessions = sessionsById[id].map(function (session) {
        var metric = sessionMetric(kind, metadata.min, session.sets);
        return {
          d: session.d,
          v: metric.best,
          extra: metric.extra,
          reps: metric.reps,
          n: session.sets.length,
          sets: session.sets.map(function (set) {
            return { r: set.r, l: set.l || 0 };
          }),
        };
      });
      var inPeriod = sessions.filter(function (session) {
        return session.d >= rangeStart && session.d <= rangeEnd;
      });
      var bestSession = sessions[0];
      sessions.forEach(function (session) {
        if (session.v > bestSession.v) bestSession = session;
      });
      var lastOne = sessions[sessions.length - 1],
        previousMaximum = 0;
      sessions.slice(0, -1).forEach(function (session) {
        if (session.v > previousMaximum) previousMaximum = session.v;
      });
      return {
        id: id,
        name: metadata.name,
        kind: kind,
        removed: metadata.removed,
        unit: kind === 'kg' ? 'kg' : kind === 'corpo' ? 'reps' : 's',
        sessions: sessions,
        period: inPeriod,
        best: { d: bestSession.d, v: bestSession.v, extra: bestSession.extra },
        last: lastOne,
        first: sessions[0],
        delta: inPeriod.length >= 2 ? Math.round((inPeriod[inPeriod.length - 1].v - inPeriod[0].v) * 100) / 100 : null,
        pr: sessions.length >= 2 && lastOne.v > previousMaximum && lastOne.d >= rangeStart && lastOne.d <= rangeEnd,
      };
    });
    strength.sort(function (first, second) {
      return first.last.d < second.last.d ? 1 : first.last.d > second.last.d ? -1 : first.name < second.name ? -1 : 1;
    });
    /* ---- semanas ---- */
    var weeks = [],
      firstWeek = weekStart(rangeStart),
      lastWeek = weekStart(today);
    for (var weekStartDate = firstWeek; weekStartDate <= lastWeek; weekStartDate = addDays(weekStartDate, 7)) {
      if (addDays(weekStartDate, 6) < settings.start) continue;
      var week = {
        start: weekStartDate,
        xp: 0,
        sets: 0,
        planned: 0,
        done: 0,
        partial: 0,
        runMin: 0,
        runKm: 0,
        runs: 0,
        hasData: false,
      };
      for (var dayInWeek = 0; dayInWeek < 7; dayInWeek++) {
        var currentDate = addDays(weekStartDate, dayInWeek);
        if (currentDate > today) break;
        var log = state.logs[currentDate],
          weekBreakdown = dayBreakdown(state, currentDate);
        if (log || byDay[currentDate]) week.hasData = true;
        week.xp += weekBreakdown.total;
        week.sets += weekBreakdown.sets;
        if (log && log.run && log.run.done) {
          week.runs++;
          week.runMin += +log.run.min || 0;
          week.runKm += +log.run.km || 0;
        }
        if (currentDate < settings.start) continue;
        var workoutKey = workoutFor(state, currentDate);
        if (['A', 'B', 'C', 'X'].indexOf(workoutKey) >= 0) {
          if (weekBreakdown.complete) {
            week.planned++;
            week.done++;
          } else if (currentDate < today) {
            week.planned++;
            if (weekBreakdown.sets > 0) week.partial++;
          }
        }
      }
      weeks.push(week);
    }
    /* ---- mapa de dias: no máximo 26 semanas ---- */
    var heatStart = firstWeek,
      truncated = false;
    if (differenceInDays(lastWeek, firstWeek) / 7 + 1 > 26) {
      heatStart = addDays(lastWeek, -25 * 7);
      truncated = true;
    }
    var days = [],
      maximum = 1;
    for (var heatDate = heatStart; heatDate <= addDays(lastWeek, 6); heatDate = addDays(heatDate, 1)) {
      var isFuture = heatDate > today,
        heatBreakdown = isFuture ? null : dayBreakdown(state, heatDate);
      if (heatBreakdown && heatBreakdown.total > maximum) maximum = heatBreakdown.total;
      days.push({ d: heatDate, future: isFuture, breakdown: heatBreakdown });
    }
    days = days.map(function (entry) {
      var breakdown = entry.breakdown,
        ratio = breakdown ? breakdown.total / maximum : 0;
      return {
        d: entry.d,
        future: entry.future,
        xp: breakdown ? breakdown.total : 0,
        level: !breakdown || !breakdown.total ? 0 : ratio > 0.75 ? 4 : ratio > 0.5 ? 3 : ratio > 0.25 ? 2 : 1,
        workoutDone: !!(breakdown && breakdown.complete),
        runDone: !!(breakdown && breakdown.run),
        activityDone: !!(breakdown && breakdown.acts.length),
      };
    });
    /* ---- corrida ---- */
    var runs = [],
      runAll = 0,
      totalKm = 0;
    logDates.forEach(function (date) {
      var run = state.logs[date].run;
      if (!run || !run.done) return;
      runAll++;
      totalKm += +run.km || 0;
      if (date >= rangeStart && date <= rangeEnd)
        runs.push({ d: date, min: +run.min > 0 ? +run.min : 0, km: +run.km > 0 ? +run.km : 0 });
    });
    var longest = null,
      bestPace = null;
    runs.forEach(function (run) {
      if (!longest || run.km > longest.km || (run.km === longest.km && run.min > longest.min)) longest = run;
      if (run.min > 0 && run.km > 0) {
        var pace = run.min / run.km;
        if (!bestPace || pace < bestPace.v) bestPace = { d: run.d, v: pace, min: run.min, km: run.km };
      }
    });
    var run = { sessions: runs, longest: longest, bestPace: bestPace, total: runAll, km: totalKm };
    var result = {
      range: range,
      body: body,
      strength: strength,
      weeks: weeks,
      days: days,
      truncated: truncated,
      run: run,
    };
    result.summary = summarize(state, today, result);
    return result;
  }
  /* Veredito e destaques do Resumo: janelas fixas, independentes do período escolhido. */
  function summarize(state, today, evolution) {
    var settings = state.settings,
      startWeight = settings.w0 != null ? settings.w0 : evolution.body.start.kg,
      losing = settings.wg != null && startWeight != null && settings.wg < startWeight,
      highlights = [];
    function windowOf(all, days) {
      return all.filter(function (point) {
        return point.d >= addDays(today, -days) && point.d <= today;
      });
    }
    function spread(points) {
      return points.length >= 2 && differenceInDays(points[points.length - 1].d, points[0].d) >= 7;
    }
    var tones = [],
      verdict = [];
    /* força: maior ganho relativo nos últimos 90 dias */
    var bestGain = null;
    evolution.strength.forEach(function (exercise) {
      var points = exercise.sessions.filter(function (session) {
        return session.d >= addDays(today, -90);
      });
      if (!spread(points) || points[0].v <= 0) return;
      var gain = (points[points.length - 1].v - points[0].v) / points[0].v;
      if (gain > 0 && (!bestGain || gain > bestGain.gain))
        bestGain = { gain: gain, exercise: exercise, first: points[0], last: points[points.length - 1] };
    });
    var weightLast28 = windowOf(evolution.body.kg.all, 28),
      waistLast56 = windowOf(evolution.body.waist.all, 56);
    var weightChange = spread(weightLast28)
      ? Math.round((weightLast28[weightLast28.length - 1].v - weightLast28[0].v) * 10) / 10
      : null;
    var waistChange = spread(waistLast56)
      ? Math.round((waistLast56[waistLast56.length - 1].v - waistLast56[0].v) * 10) / 10
      : null;
    var planned = 0,
      done = 0,
      partial = 0,
      anyData = false;
    evolution.weeks.forEach(function (week) {
      if (week.start >= addDays(weekStart(today), -21)) {
        planned += week.planned;
        done += week.done;
        partial += week.partial;
        if (week.hasData) anyData = true;
      }
    });
    if (bestGain) {
      highlights.push({
        k: 'forca',
        arrow: '▲',
        big:
          '+' +
          String(Math.round((bestGain.last.v - bestGain.first.v) * 10) / 10).replace('.', ',') +
          ' ' +
          bestGain.exercise.unit,
        title: bestGain.exercise.name,
        ctx: 'desde ' + bestGain.first.d.slice(8) + '/' + bestGain.first.d.slice(5, 7),
        good: true,
      });
      verdict.push('carga subindo em ' + bestGain.exercise.name);
    }
    if (weightChange !== null) {
      var weightOk = weightChange === 0 ? true : losing ? weightChange < 0 : weightChange > 0;
      var weightWeeks = Math.max(
        1,
        Math.round(differenceInDays(weightLast28[weightLast28.length - 1].d, weightLast28[0].d) / 7),
      );
      highlights.push({
        k: 'peso',
        arrow: weightChange < 0 ? '▼' : weightChange > 0 ? '▲' : '•',
        big:
          (weightChange < 0 ? '−' : weightChange > 0 ? '+' : '') +
          String(Math.abs(weightChange)).replace('.', ',') +
          ' kg',
        title: 'Peso',
        ctx:
          'em ' +
          weightWeeks +
          ' sem. • atual ' +
          String(weightLast28[weightLast28.length - 1].v).replace('.', ',') +
          ' kg',
        good: weightOk || Math.abs(weightChange) <= 0.3,
      });
      verdict.unshift(
        'peso ' +
          (weightChange < 0 ? '−' : weightChange > 0 ? '+' : '') +
          String(Math.abs(weightChange)).replace('.', ',') +
          ' kg em ' +
          weightWeeks +
          (weightWeeks === 1 ? ' semana' : ' semanas'),
      );
      tones.push(weightOk || Math.abs(weightChange) <= 0.3);
    }
    if (planned >= 2 && anyData) {
      highlights.push({
        k: 'treinos',
        arrow: done / planned >= 0.5 ? '▲' : '▼',
        big: done + ' de ' + planned,
        title: 'Treinos',
        ctx: 'completos nas últimas 4 semanas' + (partial ? ' (+' + partial + ' parcial)' : ''),
        good: done / planned >= 0.5,
      });
      verdict.push(done + ' de ' + planned + ' treinos');
      tones.push(done / planned >= 0.5);
    }
    if (waistChange !== null)
      highlights.push({
        k: 'cintura',
        arrow: waistChange < 0 ? '▼' : waistChange > 0 ? '▲' : '•',
        big:
          (waistChange < 0 ? '−' : waistChange > 0 ? '+' : '') +
          String(Math.abs(waistChange)).replace('.', ',') +
          ' cm',
        title: 'Cintura',
        ctx: 'nas últimas 8 semanas',
        good: waistChange <= 0,
      });
    var recentRuns = evolution.run.sessions.filter(function (run) {
        return run.d >= addDays(today, -28);
      }),
      longestRun = null;
    recentRuns.forEach(function (run) {
      if (!longestRun || run.km > longestRun.km || (run.km === longestRun.km && run.min > longestRun.min))
        longestRun = run;
    });
    if (longestRun)
      highlights.push({
        k: 'corrida',
        arrow: '•',
        big: longestRun.km ? String(longestRun.km).replace('.', ',') + ' km' : longestRun.min + ' min',
        title: 'Maior corrida',
        ctx: recentRuns.length + (recentRuns.length === 1 ? ' corrida' : ' corridas') + ' em 4 semanas',
        good: true,
      });
    highlights = highlights.slice(0, 3);
    var text;
    if (!highlights.length) text = 'Ainda sem dados para comparar.';
    else {
      var good = tones.every(function (tone) {
        return tone;
      });
      text =
        (good ? 'Você está no caminho: ' : 'Atenção: ') +
        (verdict.length ? verdict.join(', ') : highlights[0].title.toLowerCase() + ' ' + highlights[0].big) +
        '.';
    }
    return { verdict: text, highlights: highlights };
  }

  var publicApi = {
    backupSummary: backupSummary,
    backupLooksOlder: backupLooksOlder,
    RANGE: RANGE,
    inRange: inRange,
    backupDue: backupDue,
    history: history,
    periodRange: periodRange,
    defaultPeriod: defaultPeriod,
    archiveExercise: archiveExercise,
    workoutOn: workoutOn,
    exerciseOn: exerciseOn,
    freezeWorkouts: freezeWorkouts,
    canStartAdHoc: canStartAdHoc,
    startAdHoc: startAdHoc,
    cancelAdHoc: cancelAdHoc,
    saveAdHoc: saveAdHoc,
    removeSavedWorkout: removeSavedWorkout,
    SAVED_WORKOUTS_LIMIT: SAVED_WORKOUTS_LIMIT,
    normalizeExerciseArchive: normalizeExerciseArchive,
    XP: XP,
    HABITS: HABITS,
    toIsoDate: toIsoDate,
    parseIsoDate: parseIsoDate,
    addDays: addDays,
    differenceInDays: differenceInDays,
    weekdayOf: weekdayOf,
    weekStart: weekStart,
    videoSearchUrl: videoSearchUrl,
    defaultPlan: defaultPlan,
    defaultState: defaultState,
    createEmptyState: createEmptyState,
    cleanName: cleanName,
    GOAL_KEYS: GOAL_KEYS,
    NAME_MAX_LENGTH: NAME_MAX_LENGTH,
    defaultReminders: defaultReminders,
    migrate: migrate,
    RUN_STAGES: RUN_STAGES,
    programWeek: programWeek,
    runInstructions: runInstructions,
    workoutFor: workoutFor,
    activityIdsOn: activityIdsOn,
    activityById: findActivity,
    dayActivities: dayActivities,
    habitKeys: habitKeys,
    buildIcs: buildIcs,
    ACTIVITY_ICONS: ACTIVITY_ICONS,
    LIMITS: LIMITS,
    defaultActivity: defaultActivity,
    normalizeActivities: normalizeActivities,
    habitValues: habitValues,
    habitDone: habitDone,
    dayBreakdown: dayBreakdown,
    xpByDate: xpByDate,
    totalXP: totalXP,
    levelInfo: levelInfo,
    RANK_COUNT: RANK_COUNT,
    LEVELS_PER_RANK: LEVELS_PER_RANK,
    STARS_PER_RANK: STARS_PER_RANK,
    rankStartLevel: rankStartLevel,
    rankByIndex: rankByIndex,
    rankInfo: rankInfo,
    rankOf: rankOf,
    nextRank: nextRank,
    levelCost: levelCost,
    streak: streak,
    weightSeries: weightSeries,
    lastEntryWith: lastEntryWith,
    weightSlope: weightSlope,
    weeksToGoal: weeksToGoal,
    sessionsOf: sessionsOf,
    lastSession: lastSession,
    currentExercise: currentExercise,
    exerciseToday: exerciseToday,
    exerciseOfTurn: exerciseOfTurn,
    setLabel: setLabel,
    plannedSets: plannedSets,
    parseNumber: parseNumber,
    validate: validate,
    runWeek: runWeek,
    runsBefore: runsBefore,
    workLoad: workLoad,
    freezePastDays: freezePastDays,
    stampDay: stampDay,
    scheduleAt: scheduleAt,
    editSchedule: editSchedule,
    weightFit: weightFit,
    doneSetsOfPlan: doneSetsOfPlan,
    countSets: countSets,
    createDemoState: createDemoState,
    logForDate: logForDate,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = publicApi;
  else root.Forja = publicApi;
})(typeof window !== 'undefined' ? window : globalThis);
