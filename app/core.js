/* Forja: lógica pura (dados, XP, nível, sequência, projeções). Sem DOM. */
(function (root) {
  'use strict';
  var DAY = 864e5;
  var p2 = function (n) {
    return String(n).padStart(2, '0');
  };
  function iso(d) {
    d = new Date(d);
    return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
  }
  function parse(s) {
    var a = s.split('-').map(Number);
    return new Date(a[0], a[1] - 1, a[2]);
  }
  function addDays(s, n) {
    var d = parse(s);
    d.setDate(d.getDate() + n);
    return iso(d);
  }
  function diffDays(a, b) {
    return Math.round((parse(a) - parse(b)) / DAY);
  }
  function wday(s) {
    return parse(s).getDay();
  }
  function weekStart(s) {
    var w = wday(s);
    return addDays(s, -((w + 6) % 7));
  }
  function q(s) {
    return 'https://www.youtube.com/results?search_query=' + encodeURIComponent(s);
  }

  var XP = { set: 50, workout: 150, run: 300, habit: 30, allHabits: 100, weigh: 20 };
  var HABITS = ['water', 'protein', 'sleep', 'steps', 'ice'];

  function ex(id, o, n, sets, min, max, kind, load, g, tip, search) {
    return {
      id: id,
      o: o,
      n: n,
      sets: sets,
      min: min,
      max: max,
      kind: kind,
      load: load,
      step: kind === 'kg' ? 2.5 : 2.5,
      g: g || '',
      tip: tip,
      q: search,
    };
  }

  function defaultPlan() {
    return {
      A: {
        name: 'Treino A',
        sub: 'Puxar + pernas fortes',
        ex: [
          ex(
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
          ex(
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
          ex(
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
          ex(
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
          ex(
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
          ex(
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
          ex(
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
          ex(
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
          ex(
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
          ex(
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
          ex(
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
          ex(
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
          ex(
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
          ex(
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
          ex(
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
          ex(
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
          ex(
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
          ex(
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
          ex(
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
          ex(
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

  var RUN = [
    { a: 1, b: 2, t: '8 a 10 vezes: 1 min trotando + 2 min caminhando (cerca de 30 min).' },
    { a: 3, b: 4, t: '2 min trotando + 1 min caminhando, por cerca de 30 min.' },
    { a: 5, b: 6, t: '5 min trotando + 1 min caminhando, até completar 30 min.' },
    { a: 7, b: 8, t: 'Corrida contínua de 30 a 40 min em ritmo de conversa.' },
    {
      a: 9,
      b: 999,
      tue: '40 a 45 min leve; some 5 min a cada 2 semanas, até 50-60 min.',
      thu: '10 min de aquecimento, 8 tiros de 1 min fortes com 1:30 trotando ou caminhando, 5 min de volta à calma.',
    },
  ];

  /* Semana de calendário desde o início. */
  function programWeek(state, date) {
    return Math.max(1, Math.floor(diffDays(date, state.settings.start) / 7) + 1);
  }
  /* Corridas concluídas antes da data (e a mais recente). */
  function runsBefore(state, date) {
    var n = 0,
      last = null;
    Object.keys(state.logs).forEach(function (d) {
      var r = state.logs[d] && state.logs[d].run;
      if (d < date && r && r.done) {
        n++;
        if (!last || d > last) last = d;
      }
    });
    return { n: n, last: last };
  }
  /* Semana do programa de corrida: avança a cada 2 corridas concluídas, mas nunca
     mais rápido que o calendário. Quem perde semanas continua na etapa em que parou. */
  function runWeek(state, date) {
    var n = runsBefore(state, date).n;
    return Math.max(1, Math.min(programWeek(state, date), 1 + Math.floor(n / 2)));
  }
  function runText(state, date) {
    var w = runWeek(state, date),
      second = runsBefore(state, date).n % 2 === 1;
    for (var i = 0; i < RUN.length; i++) {
      var r = RUN[i];
      if (w >= r.a && w <= r.b) return r.t || (second ? r.thu : r.tue);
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
  var ACT_ICONS = ['fist', 'swords', 'flame', 'bolt', 'snow', 'steps', 'water', 'check', 'scale', 'play'];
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
    return HABITS.map(function (k) {
      return { id: k, name: '', type: 'builtin', on: true };
    });
  }
  function habitKeys(state) {
    return (state.settings.habitDefs || defaultHabitDefs())
      .filter(function (h) {
        return h.on;
      })
      .map(function (h) {
        return h.id;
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
        habits: { water: 3, protein: 140, sleep: 7, steps: 8000 },
        schedule: { 0: null, 1: 'A', 2: 'R', 3: 'B', 4: 'R', 5: 'C', 6: null },
        activities: [defaultActivity()],
        exArchive: {},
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

  /* ---- Números no formato brasileiro ----
     thousands !== false: "8.500" = 8500 e "8,5" = 8,5. Com thousands === false o ponto é sempre decimal. */
  function parseNum(str, thousands) {
    if (typeof str === 'number') return str;
    var s = String(str == null ? '' : str).replace(/\s/g, '');
    if (!s) return NaN;
    if (thousands !== false && /^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) s = s.replace(/\./g, '').replace(',', '.');
    else if (s.indexOf(',') >= 0 && s.indexOf('.') >= 0) {
      if (s.lastIndexOf(',') > s.lastIndexOf('.')) s = s.replace(/\./g, '').replace(',', '.');
      else s = s.replace(/,/g, '');
    } else s = s.replace(',', '.');
    return parseFloat(s);
  }

  /* ---- Validação e normalização (importação e leitura do armazenamento) ---- */
  var DATE_RE = /^\d{4}-\d\d-\d\d$/,
    TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/,
    WK = ['A', 'B', 'C', 'R'],
    ID_RE = /^[A-Za-z0-9_-]{1,24}$/;
  function isObj(o) {
    return !!o && typeof o === 'object' && !Array.isArray(o);
  }
  function numIn(v, def, min, max) {
    if (typeof v === 'string' && v.trim() !== '') v = Number(v);
    if (typeof v !== 'number' || !isFinite(v) || v < min || v > max) return def;
    return v;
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
  function inRange(key, v) {
    return typeof v === 'number' && isFinite(v) && v >= RANGE[key][0] && v <= RANGE[key][1];
  }
  function ranged(v, def, key) {
    return numIn(v, def, RANGE[key][0], RANGE[key][1]);
  }
  function strOr(v, def) {
    return typeof v === 'string' ? v : def;
  }
  function validate(j) {
    if (!isObj(j)) return 'o arquivo não é um backup do Forja.';
    if (typeof j.v === 'number' && j.v > 2) return 'este backup é de uma versão mais nova do app.';
    if (
      ['settings', 'plan', 'logs', 'weights'].every(function (k) {
        return j[k] === undefined;
      })
    )
      return 'não encontrei ajustes, treinos nem pesos neste arquivo.';
    if (j.settings !== undefined && !isObj(j.settings)) return 'o campo "settings" está inválido.';
    if (j.plan !== undefined && !isObj(j.plan)) return 'o campo "plan" está inválido.';
    if (j.logs !== undefined && !isObj(j.logs)) return 'o campo "logs" está inválido.';
    if (j.weights !== undefined && !Array.isArray(j.weights)) return 'o campo "weights" está inválido.';
    if (j.settings) {
      var ea = validateExArchive(j.settings.exArchive);
      if (ea) return ea;
    }
    var acts = j.settings && j.settings.activities;
    if (acts !== undefined) {
      if (!Array.isArray(acts)) return 'o campo "activities" está inválido.';
      if (acts.length > LIMITS.acts) return 'o backup tem mais de ' + LIMITS.acts + ' atividades.';
      var ids = {};
      for (var i = 0; i < acts.length; i++) {
        var a = acts[i];
        if (!isObj(a) || typeof a.id !== 'string' || !ID_RE.test(a.id))
          return 'uma atividade está sem identificador válido.';
        if (ids[a.id]) return 'há atividades com o mesmo identificador.';
        ids[a.id] = 1;
        if (
          a.days !== undefined &&
          (!Array.isArray(a.days) ||
            a.days.some(function (d) {
              return !(d === Math.floor(d) && d >= 0 && d <= 6);
            }))
        )
          return 'a atividade "' + String(a.name).slice(0, 30) + '" tem dias inválidos.';
        if (
          [a.time, a.end].some(function (t) {
            return t !== undefined && t !== null && t !== '' && !(typeof t === 'string' && TIME_RE.test(t));
          })
        )
          return 'a atividade "' + String(a.name).slice(0, 30) + '" tem horário inválido.';
        if (a.xp !== undefined && !(typeof a.xp === 'number' && a.xp >= 0 && a.xp <= 1000))
          return 'a atividade "' + String(a.name).slice(0, 30) + '" tem XP fora de 0 a 1000.';
        if (
          isObj(a.remind) &&
          a.remind.lead !== undefined &&
          !(typeof a.remind.lead === 'number' && a.remind.lead >= 0 && a.remind.lead <= 180)
        )
          return 'a atividade "' + String(a.name).slice(0, 30) + '" tem aviso fora de 0 a 180 minutos.';
      }
    }
    return null;
  }
  function normDays(d) {
    return Array.isArray(d)
      ? d
          .filter(function (x, i, arr) {
            return x === Math.floor(x) && x >= 0 && x <= 6 && arr.indexOf(x) === i;
          })
          .sort(function (a, b) {
            return a - b;
          })
      : [];
  }
  function timeOrNull(t) {
    return typeof t === 'string' && TIME_RE.test(t) ? t : null;
  }
  function normActivities(list) {
    var seen = {},
      out = [];
    list.forEach(function (a) {
      if (!isObj(a) || typeof a.id !== 'string' || !ID_RE.test(a.id) || seen[a.id] || out.length >= LIMITS.acts) return;
      seen[a.id] = 1;
      var rm = isObj(a.remind) ? a.remind : {};
      out.push({
        id: a.id,
        name: strOr(a.name, '').trim().slice(0, 24) || 'Atividade',
        icon: ACT_ICONS.indexOf(a.icon) >= 0 ? a.icon : 'check',
        days: normDays(a.days),
        time: timeOrNull(a.time),
        end: timeOrNull(a.end),
        remind: { on: !!rm.on, lead: Math.round(numIn(rm.lead, 0, 0, 180)) },
        xp: Math.round(numIn(a.xp, 150, 0, 1000)),
        streak: !!a.streak,
        on: a.on !== false,
      });
    });
    return out;
  }
  function normActMap(m, ids) {
    var o = {};
    if (isObj(m))
      Object.keys(m).forEach(function (k) {
        o[k] = normDays(m[k]);
      });
    return o;
  }
  function normHabitDefs(list) {
    var out = [],
      seen = {};
    var src = Array.isArray(list) ? list : [];
    HABITS.forEach(function (k) {
      var f = src.filter(function (h) {
        return isObj(h) && h.id === k;
      })[0];
      out.push({ id: k, name: '', type: 'builtin', on: f ? f.on !== false : true });
      seen[k] = 1;
    });
    var customs = 0;
    src.forEach(function (h) {
      if (
        !isObj(h) ||
        typeof h.id !== 'string' ||
        !/^h_[a-z0-9]+$/.test(h.id) ||
        seen[h.id] ||
        customs >= LIMITS.habits
      )
        return;
      seen[h.id] = 1;
      customs++;
      out.push({ id: h.id, name: strOr(h.name, '').trim().slice(0, 24) || 'Hábito', type: 'bool', on: h.on !== false });
    });
    return out;
  }
  function normSchedule(sc, def) {
    var o = {};
    for (var i = 0; i < 7; i++) {
      var v = sc ? sc[i] : undefined;
      o[i] = v === null || WK.indexOf(v) >= 0 ? v : def[i];
    }
    return o;
  }
  function normReminders(items) {
    var def = defaultReminders();
    if (!Array.isArray(items)) return def;
    var seen = {},
      out = [];
    items.forEach(function (it) {
      if (!isObj(it) || typeof it.id !== 'string' || !it.id || seen[it.id]) return;
      seen[it.id] = 1;
      var days = Array.isArray(it.days)
        ? it.days.filter(function (d, i, a) {
            return d === Math.floor(d) && d >= 0 && d <= 6 && a.indexOf(d) === i;
          })
        : [];
      if (it.id === 'fight') return; // migrou para a atividade padrão
      var label = strOr(it.label, it.id);
      if (it.id === 'habits' && label === 'Hábitos pendentes e banho gelado') label = 'Hábitos pendentes';
      out.push({
        id: it.id,
        label: label,
        time: TIME_RE.test(it.time) ? it.time : '08:00',
        lead: Math.round(numIn(it.lead, 0, 0, 180)),
        days: days,
        on: !!it.on,
      });
    });
    return out.length ||
      !items.filter(function (it) {
        return !(isObj(it) && it.id === 'fight');
      }).length
      ? out
      : def;
  }
  function normEx(e) {
    if (!isObj(e) || typeof e.id !== 'string' || !e.id) return null;
    var min = Math.round(numIn(e.min, 8, 1, 999)),
      max = Math.round(numIn(e.max, Math.max(min, 12), 1, 999));
    if (max < min) max = min;
    return {
      id: e.id,
      o: strOr(e.o, ''),
      n: strOr(e.n, 'Exercício') || 'Exercício',
      sets: Math.round(numIn(e.sets, 3, 1, 10)),
      min: min,
      max: max,
      kind: ['kg', 'corpo', 'tempo'].indexOf(e.kind) >= 0 ? e.kind : 'kg',
      load: numIn(e.load, 0, 0, 1000),
      step: numIn(e.step, 2.5, 0.1, 100),
      g: strOr(e.g, ''),
      tip: strOr(e.tip, ''),
      q: strOr(e.q, ''),
    };
  }
  function normPlan(p, def) {
    if (!isObj(p) || !Array.isArray(p.ex)) return def;
    var seen = {},
      ex = [];
    p.ex.forEach(function (e) {
      var n = normEx(e);
      if (n && !seen[n.id]) {
        seen[n.id] = 1;
        ex.push(n);
      }
    });
    if (p.ex.length && !ex.length) return def;
    return { name: strOr(p.name, '') || def.name, sub: strOr(p.sub, '') || def.sub, ex: ex };
  }
  function normLog(l) {
    var o = {};
    if (isObj(l.sets)) {
      o.sets = {};
      Object.keys(l.sets).forEach(function (id) {
        if (!Array.isArray(l.sets[id])) return;
        o.sets[id] = l.sets[id].slice(0, 12).map(function (x) {
          if (!isObj(x)) return null;
          var r = Number(x.r);
          return r > 0 && isFinite(r) ? { r: r, l: numIn(x.l, 0, 0, 1000) } : null;
        });
      });
    }
    function nums(src, keys) {
      var out = {};
      if (!isObj(src)) return out;
      keys.forEach(function (key) {
        if (src[key] !== undefined) {
          var v = numIn(src[key], undefined, 0, 1e7);
          if (v !== undefined) out[key] = v;
        }
      });
      return out;
    }
    if (isObj(l.h)) {
      o.h = nums(l.h, ['water', 'protein', 'sleep', 'steps']);
      if (l.h.ice !== undefined) o.h.ice = !!l.h.ice;
      Object.keys(l.h).forEach(function (k) {
        if (/^h_[a-z0-9]+$/.test(k) && l.h[k]) o.h[k] = true;
      });
    }
    if (isObj(l.hp)) o.hp = nums(l.hp, ['water', 'protein', 'sleep', 'steps']);
    if (isObj(l.loads)) {
      o.loads = {};
      Object.keys(l.loads).forEach(function (id) {
        var v = numIn(l.loads[id], undefined, 0, 1000);
        if (v !== undefined) o.loads[id] = v;
      });
    }
    if (isObj(l.run)) {
      o.run = nums(l.run, ['min', 'km']);
      o.run.done = !!l.run.done;
    }
    if (isObj(l.acts)) {
      o.acts = {};
      Object.keys(l.acts).forEach(function (id) {
        var a = l.acts[id];
        if (ID_RE.test(id) && isObj(a) && a.done)
          o.acts[id] = { done: true, xp: Math.round(numIn(a.xp, 0, 0, 1000)), n: strOr(a.n, id).slice(0, 24) };
      });
    }
    /* formato v1: luta feita / luta extra */
    if (l.fightDone) {
      o.acts = o.acts || {};
      if (!o.acts.fight) o.acts.fight = { done: true, xp: 250, n: 'Luta' };
    }
    var on = Array.isArray(l.actOn)
      ? l.actOn.filter(function (x) {
          return typeof x === 'string' && x;
        })
      : [];
    if (l.fightOn && !(o.acts && o.acts.fight) && on.indexOf('fight') < 0) on.push('fight');
    if (on.length)
      o.actOn = on.filter(function (x, i, arr) {
        return arr.indexOf(x) === i;
      });
    if (l.runOn) o.runOn = true;
    if (l.wk !== undefined && (l.wk === null || WK.indexOf(l.wk) >= 0)) o.wk = l.wk;
    if (isObj(l.snap) && Array.isArray(l.snap.hd)) {
      o.snap = {
        hd: l.snap.hd.filter(function (k2) {
          return typeof k2 === 'string';
        }),
        v: isObj(l.snap.v) ? l.snap.v : {},
        k:
          l.snap.k === undefined || l.snap.k === null || WK.indexOf(l.snap.k) >= 0
            ? l.snap.k === undefined
              ? null
              : l.snap.k
            : null,
        n: numIn(l.snap.n, 0, 0, 1e4),
        cmp: !!l.snap.cmp,
      };
      if (Array.isArray(l.snap.act))
        o.snap.act = l.snap.act.filter(function (k2) {
          return typeof k2 === 'string';
        });
    }
    return o;
  }

  function migrate(s, today) {
    var d = defaultState(today);
    if (!isObj(s)) return d;
    var st = isObj(s.settings) ? s.settings : {},
      ds = d.settings,
      hb = isObj(st.habits) ? st.habits : {},
      nt = isObj(st.notif) ? st.notif : {};
    var o = { v: 2 };
    o.settings = {
      start: typeof st.start === 'string' && DATE_RE.test(st.start) ? st.start : ds.start,
      months: Math.round(ranged(st.months, 6, 'months')),
      w0: ranged(st.w0, ds.w0, 'w0'),
      wg: ranged(st.wg, ds.wg, 'wg'),
      bf0: ranged(st.bf0, ds.bf0, 'bf0'),
      bfg: ranged(st.bfg, ds.bfg, 'bfg'),
      height: ranged(st.height, ds.height, 'height'),
      habits: {
        water: ranged(hb.water, ds.habits.water, 'water'),
        protein: ranged(hb.protein, ds.habits.protein, 'protein'),
        sleep: ranged(hb.sleep, ds.habits.sleep, 'sleep'),
        steps: ranged(hb.steps, ds.habits.steps, 'steps'),
      },
      schedule: normSchedule(st.schedule, ds.schedule),
      notif: { on: !!nt.on, items: normReminders(nt.items) },
      habitDefs: normHabitDefs(st.habitDefs),
      exArchive: normExArchive(st.exArchive),
      icsSeq: Math.round(numIn(st.icsSeq, 0, 0, 1e6)),
      icsAt: typeof st.icsAt === 'string' && DATE_RE.test(st.icsAt) ? st.icsAt : null,
    };
    if (st.demo === true) o.settings.demo = true; // dados de exemplo: nunca viram cópia de segurança
    /* v1 -> v2: a luta vira a primeira atividade (configuração e lembrete antigos são herdados) */
    if (Array.isArray(st.activities)) o.settings.activities = normActivities(st.activities);
    else {
      var fa = defaultActivity(),
        fm = isObj(st.fight) ? st.fight : {},
        legacy = (Array.isArray(nt.items) ? nt.items : []).filter(function (it) {
          return isObj(it) && it.id === 'fight';
        })[0];
      if (isObj(st.fight))
        fa.days = [0, 1, 2, 3, 4, 5, 6].filter(function (dw) {
          return fm[dw] === true;
        });
      if (legacy) {
        fa.remind.on = !!legacy.on;
        if (typeof legacy.time === 'string' && TIME_RE.test(legacy.time)) {
          var lt = legacy.time.split(':');
          fa.remind.lead = Math.max(0, Math.min(180, 19 * 60 + 30 - (+lt[0] * 60 + +lt[1])));
        }
      }
      o.settings.activities = [fa];
    }
    if (Array.isArray(st.schedHist)) {
      var hist = st.schedHist
        .filter(function (h) {
          return isObj(h) && typeof h.from === 'string' && DATE_RE.test(h.from);
        })
        .map(function (h) {
          var am = isObj(h.acts)
            ? normActMap(h.acts)
            : isObj(h.fight)
              ? {
                  fight: normDays(
                    [0, 1, 2, 3, 4, 5, 6].filter(function (dw) {
                      return h.fight[dw] === true;
                    }),
                  ),
                }
              : {};
          return { from: h.from, schedule: normSchedule(h.schedule, o.settings.schedule), acts: am };
        })
        .sort(function (a, b) {
          return a.from < b.from ? -1 : a.from > b.from ? 1 : 0;
        });
      if (hist.length) o.settings.schedHist = hist;
    }
    var pl = isObj(s.plan) ? s.plan : {};
    o.plan = { A: normPlan(pl.A, d.plan.A), B: normPlan(pl.B, d.plan.B), C: normPlan(pl.C, d.plan.C) };
    o.logs = {};
    if (isObj(s.logs))
      Object.keys(s.logs).forEach(function (k) {
        if (DATE_RE.test(k) && isObj(s.logs[k])) o.logs[k] = normLog(s.logs[k]);
      });
    var byDay = {};
    (Array.isArray(s.weights) ? s.weights : []).forEach(function (w) {
      if (!isObj(w) || typeof w.d !== 'string' || !DATE_RE.test(w.d)) return;
      var kg = ranged(w.kg, undefined, 'kg');
      if (kg === undefined) return;
      var x = { d: w.d, kg: kg },
        bf = ranged(w.bf, undefined, 'bf'),
        wa = ranged(w.waist, undefined, 'waist');
      if (bf !== undefined) x.bf = bf;
      if (wa !== undefined) x.waist = wa;
      var old = byDay[w.d]; // pesagem repetida: vale a última, sem perder gordura/cintura já lidas
      if (old)
        ['bf', 'waist'].forEach(function (k) {
          if (x[k] === undefined && old[k] !== undefined) x[k] = old[k];
        });
      byDay[w.d] = x;
    });
    o.weights = Object.keys(byDay)
      .sort()
      .map(function (k) {
        return byDay[k];
      });
    o.fired = {};
    if (isObj(s.fired))
      Object.keys(s.fired).forEach(function (k) {
        if (s.fired[k]) o.fired[k] = 1;
      });
    freeze(o, today);
    return o;
  }

  function logOf(state, date) {
    return state.logs[date] || null;
  }

  /* ---- Cronograma com histórico: mudar a agenda não reescreve dias passados ---- */
  function scheduleAt(state, date) {
    var h = state.settings.schedHist;
    if (Array.isArray(h)) for (var i = h.length - 1; i >= 0; i--) if (h[i].from <= date) return h[i];
    return state.settings;
  }
  function copyMap(m) {
    var o = {};
    for (var i = 0; i < 7; i++) o[i] = m[i];
    return o;
  }
  function actMapNow(state) {
    var m = {};
    (state.settings.activities || []).forEach(function (a) {
      if (a.on) m[a.id] = a.days.slice();
    });
    return m;
  }
  function copyActs(m) {
    var o = {};
    Object.keys(m).forEach(function (k) {
      o[k] = m[k].slice();
    });
    return o;
  }
  /* Executa fn (que altera settings.schedule e/ou as atividades) registrando a vigência a partir de hoje.
     Dias passados continuam usando a agenda da época. */
  function editSchedule(state, today, fn) {
    var st = state.settings;
    if (!Array.isArray(st.schedHist) || !st.schedHist.length)
      st.schedHist = [{ from: '0000-00-00', schedule: copyMap(st.schedule), acts: actMapNow(state) }];
    var last = st.schedHist[st.schedHist.length - 1];
    if (last.from !== today) {
      last = { from: today, schedule: copyMap(st.schedule), acts: copyActs(last.acts || actMapNow(state)) };
      st.schedHist.push(last);
    }
    fn();
    last.schedule = copyMap(st.schedule);
    last.acts = actMapNow(state);
  }

  /* Treino agendado para a data (A, B, C, R, null). */
  function workoutFor(state, date) {
    var l = state.logs[date];
    if (l && l.wk !== undefined) return l.wk;
    var v = scheduleAt(state, date).schedule[wday(date)];
    return v === undefined ? null : v;
  }
  /* Ids das atividades previstas para a data, pela agenda da época. */
  function actIdsAt(state, date) {
    var sc = scheduleAt(state, date),
      w = wday(date);
    if (sc.acts)
      return Object.keys(sc.acts).filter(function (id) {
        return sc.acts[id].indexOf(w) >= 0;
      });
    return (state.settings.activities || [])
      .filter(function (a) {
        return a.on && a.days.indexOf(w) >= 0;
      })
      .map(function (a) {
        return a.id;
      });
  }
  function findAct(state, id) {
    var l = state.settings.activities || [];
    for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i];
    return null;
  }
  /* Linhas de atividade do dia: previstas + extras + feitas (inclusive de atividades já removidas, com nome congelado). */
  function dayActivities(state, date) {
    var l = state.logs[date] || {},
      ids = [],
      sched = actIdsAt(state, date);
    function add(id) {
      if (ids.indexOf(id) < 0) ids.push(id);
    }
    sched.forEach(add);
    (l.actOn || []).forEach(add);
    Object.keys(l.acts || {}).forEach(add);
    var rows = [];
    ids.forEach(function (id) {
      var a = findAct(state, id),
        fr = l.acts && l.acts[id],
        done = !!(fr && fr.done);
      if (!a && !done) return;
      rows.push({
        id: id,
        name: a ? a.name : fr.n,
        icon: a ? a.icon : 'check',
        time: a ? a.time : null,
        xp: done ? fr.xp : a.xp,
        done: done,
        scheduled: sched.indexOf(id) >= 0,
        extra: sched.indexOf(id) < 0 && (l.actOn || []).indexOf(id) >= 0,
        removed: !a,
      });
    });
    rows.sort(function (x, y) {
      if (x.time && y.time) return x.time < y.time ? -1 : x.time > y.time ? 1 : x.name.localeCompare(y.name);
      if (x.time) return -1;
      if (y.time) return 1;
      return x.name.localeCompare(y.name);
    });
    return rows;
  }
  /* Dias com atividade prevista que conta para a sequência. */
  function streakActScheduled(state, date) {
    return actIdsAt(state, date).some(function (id) {
      var a = findAct(state, id);
      return a && a.streak;
    });
  }

  function habitValues(state, date) {
    var l = state.logs[date];
    return (l && l.h) || {};
  }
  function liveHabit(state, date, key) {
    var h = habitValues(state, date),
      c = state.settings.habits;
    if (key === 'water') return (h.water || 0) >= c.water * 1000;
    if (key === 'protein') return (h.protein || 0) >= c.protein;
    if (key === 'sleep') return (h.sleep || 0) >= c.sleep;
    if (key === 'steps') return (h.steps || 0) >= c.steps;
    if (key === 'ice') return !!h.ice;
    return !!h[key]; // hábitos sim/não criados pelo usuário
  }
  /* Dias passados usam o retrato (snap) gravado: mudar metas não apaga XP já ganho. */
  function habitDone(state, date, key) {
    var l = state.logs[date];
    if (l && l.snap && l.snap.hd) return l.snap.hd.indexOf(key) >= 0;
    return liveHabit(state, date, key);
  }

  function countSets(l) {
    var n = 0;
    if (!l || !l.sets) return 0;
    Object.keys(l.sets).forEach(function (id) {
      (l.sets[id] || []).forEach(function (s) {
        if (s && s.r > 0) n++;
      });
    });
    return n;
  }
  function plannedSets(state, key) {
    var w = state.plan[key];
    if (!w) return 0;
    return w.ex.reduce(function (a, e) {
      return a + e.sets;
    }, 0);
  }
  function doneSetsOfPlan(state, date, key) {
    var w = state.plan[key],
      l = state.logs[date],
      n = 0;
    if (!w || !l || !l.sets) return 0;
    w.ex.forEach(function (e) {
      (l.sets[e.id] || []).forEach(function (s, i) {
        if (s && s.r > 0 && i < e.sets) n++;
      });
    });
    return n;
  }

  function liveComplete(state, date, key) {
    var total = key && state.plan[key] ? plannedSets(state, key) : 0;
    return !!(key && state.plan[key] && total > 0 && doneSetsOfPlan(state, date, key) >= total);
  }
  /* Grava o retrato do dia (hábitos cumpridos e treino completo) com as metas da época.
     Ao reeditar um dia, só reavalia o que mudou; o resto continua como estava. */
  function stampDay(state, date) {
    var l = state.logs[date];
    if (!l) return;
    var old = l.snap,
      h = l.h || {},
      key = workoutFor(state, date),
      n = countSets(l),
      hd = [],
      v = {};
    /* hábitos que valiam no dia (snap.act): os ativos na época; sem isso, os 5 originais */
    var act = old ? (Array.isArray(old.act) ? old.act.slice() : HABITS.slice()) : habitKeys(state);
    if (old)
      habitKeys(state).forEach(function (k) {
        if (act.indexOf(k) < 0 && h[k]) act.push(k);
      });
    act.forEach(function (k) {
      var val = k === 'ice' || /^h_/.test(k) ? !!h[k] : h[k] || 0;
      v[k] = val;
      var keep = old && old.v && old.v[k] === val && Array.isArray(old.hd);
      if (keep ? old.hd.indexOf(k) >= 0 : liveHabit(state, date, k)) hd.push(k);
    });
    var cmp =
      old && old.k === key && old.n === n && typeof old.cmp === 'boolean' ? old.cmp : liveComplete(state, date, key);
    l.snap = { hd: hd, v: v, k: key, n: n, cmp: cmp, act: act };
  }
  /* Congela todos os dias anteriores a hoje que ainda não têm retrato (também migra dados antigos). */
  function freeze(state, today) {
    Object.keys(state.logs).forEach(function (d) {
      if (d < today && !state.logs[d].snap) stampDay(state, d);
    });
  }

  function dayBreakdown(state, date) {
    var l = state.logs[date] || {};
    var sets = countSets(l),
      key = workoutFor(state, date);
    var complete = l.snap ? !!(key && state.plan[key] && l.snap.cmp) : liveComplete(state, date, key);
    var keys = l.snap ? (Array.isArray(l.snap.act) ? l.snap.act : HABITS) : habitKeys(state);
    var habits = keys.filter(function (k) {
      return habitDone(state, date, k);
    });
    var run = !!(l.run && l.run.done);
    var acts = Object.keys(l.acts || {})
      .filter(function (id) {
        return l.acts[id].done;
      })
      .map(function (id) {
        var cur = findAct(state, id);
        return { id: id, n: cur ? cur.name : l.acts[id].n, xp: l.acts[id].xp };
      });
    var actXP = acts.reduce(function (t, a) {
      return t + a.xp;
    }, 0);
    var weigh = state.weights.some(function (w) {
      return w.d === date;
    });
    var all = keys.length >= 2 && habits.length === keys.length;
    var x = {
      sets: sets,
      setsXP: sets * XP.set,
      complete: complete,
      workoutXP: complete ? XP.workout : 0,
      run: run,
      runXP: run ? XP.run : 0,
      acts: acts,
      actXP: actXP,
      habits: habits,
      habitsXP: habits.length * XP.habit,
      habitTotal: keys.length,
      allHabits: all,
      allXP: all ? XP.allHabits : 0,
      weigh: weigh,
      weighXP: weigh ? XP.weigh : 0,
    };
    x.total = x.setsXP + x.workoutXP + x.runXP + x.actXP + x.habitsXP + x.allXP + x.weighXP;
    return x;
  }

  function allDates(state) {
    var m = {};
    Object.keys(state.logs).forEach(function (d) {
      m[d] = 1;
    });
    state.weights.forEach(function (w) {
      m[w.d] = 1;
    });
    return Object.keys(m).sort();
  }
  function xpMap(state) {
    var m = {};
    allDates(state).forEach(function (d) {
      m[d] = dayBreakdown(state, d).total;
    });
    return m;
  }
  function totalXP(state) {
    var m = xpMap(state),
      t = 0;
    Object.keys(m).forEach(function (d) {
      t += m[d];
    });
    return t;
  }

  function costOf(l) {
    return 500 + 150 * l;
  }
  function levelInfo(total) {
    var l = 1,
      rem = total;
    while (rem >= costOf(l)) {
      rem -= costOf(l);
      l++;
    }
    return { level: l, cur: rem, need: costOf(l), pct: rem / costOf(l) };
  }
  var RANKS = [
    [1, 'NOVATO'],
    [5, 'APRENDIZ'],
    [10, 'GUERREIRO'],
    [20, 'VETERANO'],
    [30, 'MESTRE'],
    [40, 'LENDA'],
  ];
  function rankOf(level) {
    for (var i = RANKS.length - 1; i > 0; i--) if (level >= RANKS[i][0]) break;
    return RANKS[i][1];
  }
  /* Próxima patente e o XP que falta para ela; null na última. */
  function nextRank(total) {
    var L = levelInfo(total),
      next = RANKS.filter(function (r) {
        return r[0] > L.level;
      })[0];
    if (!next) return null;
    var xp = -L.cur;
    for (var l = L.level; l < next[0]; l++) xp += costOf(l);
    return { level: next[0], name: next[1], xp: xp };
  }

  /* Sequência: dias com atividade; descanso agendado e o dia de hoje ainda vazio não quebram. */
  function streak(state, today, map) {
    map = map || xpMap(state);
    var s = 0,
      d = today,
      start = state.settings.start;
    for (var i = 0; i < 800; i++) {
      if (d < start) break;
      var act = (map[d] || 0) > 0;
      if (act) s++;
      else if (d === today) {
        /* hoje ainda não conta nem quebra */
      } else {
        var key = workoutFor(state, d),
          rest = !key && !streakActScheduled(state, d);
        if (!rest) break;
      }
      d = addDays(d, -1);
    }
    return s;
  }

  /* Resumo de um estado, para comparar o arquivo importado com o que está no aparelho. */
  function backupSummary(state) {
    var m = xpMap(state),
      days = Object.keys(m)
        .filter(function (d) {
          return m[d] > 0;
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
      var since = diffDays(today, snoozed);
      if (since >= 0 && since < 7) return false;
    }
    if (last && diffDays(today, last) <= 14) return false;
    map = map || xpMap(state);
    return (
      Object.keys(map).filter(function (d) {
        return map[d] > 0;
      }).length >= 7
    );
  }

  /* Pesos: inclui o peso inicial no dia de início. */
  function weightSeries(state) {
    var arr = state.weights
      .filter(function (w) {
        return w.kg > 0;
      })
      .map(function (w) {
        return { d: w.d, kg: w.kg, bf: w.bf, waist: w.waist };
      });
    var st = state.settings;
    if (
      !arr.some(function (w) {
        return w.d === st.start;
      })
    )
      arr.push({ d: st.start, kg: st.w0, bf: st.bf0 });
    arr.sort(function (a, b) {
      return a.d < b.d ? -1 : a.d > b.d ? 1 : 0;
    });
    return arr;
  }
  function lastWith(arr, key) {
    for (var i = arr.length - 1; i >= 0; i--) if (arr[i][key] > 0) return arr[i];
    return null;
  }
  /* Regressão nos últimos 28 dias. Exige 3 pesagens nos últimos 14 dias e 7 dias de intervalo entre a primeira e a última. */
  function regress(arr, today) {
    var from = addDays(today, -28),
      from14 = addDays(today, -14);
    var pts = arr.filter(function (w) {
      return w.d >= from;
    });
    if (
      pts.filter(function (w) {
        return w.d >= from14;
      }).length < 3 ||
      diffDays(pts[pts.length - 1].d, pts[0].d) < 7
    )
      return null;
    var x0 = parse(pts[0].d),
      n = pts.length,
      sx = 0,
      sy = 0,
      sxy = 0,
      sxx = 0;
    pts.forEach(function (p) {
      var x = (parse(p.d) - x0) / DAY / 7,
        y = p.kg;
      sx += x;
      sy += y;
      sxy += x * y;
      sxx += x * x;
    });
    var den = n * sxx - sx * sx;
    if (!den) return null;
    var slope = (n * sxy - sx * sy) / den,
      xl = (parse(pts[n - 1].d) - x0) / DAY / 7;
    return { slope: slope, fit: sy / n + slope * (xl - sx / n) };
  }
  /* kg por semana (negativo = perdendo). */
  function weightSlope(arr, today) {
    var r = regress(arr, today);
    return r ? r.slope : null;
  }
  /* Peso atual suavizado (valor da reta de tendência na última pesagem); null se faltar evidência. */
  function weightFit(arr, today) {
    var r = regress(arr, today);
    return r ? Math.round(r.fit * 10) / 10 : null;
  }
  function weeksToGoal(cur, goal, slope) {
    if (cur <= goal) return 0;
    if (slope === null || slope >= -0.02) return null;
    return Math.ceil((cur - goal) / -slope);
  }

  function sessionsOf(state, exId) {
    var out = [];
    Object.keys(state.logs)
      .sort()
      .forEach(function (d) {
        var s = (state.logs[d].sets || {})[exId];
        if (!s) return;
        var done = s.filter(function (x) {
          return x && x.r > 0;
        });
        if (done.length)
          out.push({
            d: d,
            sets: done,
            pos: s.map(function (x) {
              return x && x.r > 0 ? x : null;
            }),
          });
      });
    return out;
  }
  /* Carga de trabalho da sessão: a maior carga usada nas séries feitas. */
  function workLoad(sess) {
    return sess.sets.reduce(function (m, x) {
      return Math.max(m, x.l || 0);
    }, 0);
  }
  function lastSession(state, exId, before) {
    var all = sessionsOf(state, exId).filter(function (s) {
      return s.d < before;
    });
    return all.length ? all[all.length - 1] : null;
  }
  function currentExercise(state, id) {
    var found = null;
    ['A', 'B', 'C'].forEach(function (k) {
      state.plan[k].ex.forEach(function (e) {
        if (e.id === id) found = e;
      });
    });
    return found;
  }

  /* Estado do exercício na data: carga de hoje, meta por série, séries registradas e sugestão. */
  function exerciseToday(state, e, date) {
    var l = state.logs[date] || {};
    var rec = (l.sets && l.sets[e.id]) || [];
    var last = lastSession(state, e.id, date);
    var suggestion = null,
      load;
    var lastLoad = last ? workLoad(last) : e.load;
    if (
      last &&
      last.sets.length >= e.sets &&
      last.sets.every(function (s) {
        return s.r >= e.max;
      }) &&
      e.kind !== 'tempo'
    ) {
      suggestion = { add: e.step || 2.5, load: Math.round((lastLoad + (e.step || 2.5)) * 10) / 10 };
    }
    load = l.loads && l.loads[e.id] !== undefined ? l.loads[e.id] : lastLoad;
    var applied = !!(l.loads && l.loads[e.id] !== undefined && suggestion && l.loads[e.id] >= suggestion.load);
    /* Dupla progressão: parte do mínimo e sobe 1 repetição por sessão (5 s no tempo) em cada série,
       mantendo a posição de cada série; carga maior que a da última vez recomeça do mínimo. */
    var loadUp = !!(last && l.loads && l.loads[e.id] !== undefined && l.loads[e.id] > lastLoad);
    var inc = e.kind === 'tempo' ? 5 : 1,
      targets = [];
    var fallback = last
      ? Math.min.apply(
          null,
          last.sets.map(function (s) {
            return s.r;
          }),
        )
      : e.min;
    for (var i = 0; i < e.sets; i++) {
      var t = e.min;
      if (last && !loadUp) {
        var lr = last.pos[i] ? last.pos[i].r : fallback;
        t = Math.max(e.min, lr >= e.max ? e.max : Math.min(e.max, lr + inc));
      }
      targets.push(t);
    }
    var sets = [];
    for (var j = 0; j < e.sets; j++) sets.push(rec[j] && rec[j].r > 0 ? rec[j] : null);
    var firstPending = sets.findIndex(function (s) {
      return !s;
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

  function setLabel(e, s) {
    if (!s) return '';
    return e.kind === 'tempo' ? s.r + ' s' : s.r + ' reps';
  }

  /* ---- Dados de exemplo (determinísticos) ---- */
  function seedDemo(today) {
    var st = defaultState(addDays(today, -62));
    var seed = 7;
    function rnd() {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    }
    for (var i = 0; i <= 62; i++) {
      var d = addDays(st.settings.start, i),
        dow = wday(d),
        wk = Math.floor(i / 7);
      var key = st.settings.schedule[dow];
      var log = { sets: {}, h: {} };
      if (i === 62 && rnd() < 2) {
        /* hoje fica limpo */ continue;
      }
      if (rnd() < 0.08) continue;
      if (key === 'A' || key === 'B' || key === 'C') {
        st.plan[key].ex.forEach(function (e) {
          var arr = [];
          for (var k = 0; k < e.sets; k++) {
            var base = e.min + Math.min(e.max - e.min, Math.floor(wk / 2));
            arr.push({
              r: Math.max(e.min - 1, base - (k > 1 ? 1 : 0)),
              l: e.kind === 'corpo' ? (wk > 6 ? 2.5 : 0) : e.load + Math.floor(wk / 3) * 2.5,
            });
          }
          log.sets[e.id] = arr;
        });
      } else if (key === 'R') {
        log.run = { done: true, min: 30 + wk * 2, km: Math.round((4 + wk * 0.4) * 10) / 10 };
      }
      if (st.settings.activities[0].days.indexOf(dow) >= 0 && rnd() < 0.85)
        log.acts = { fight: { done: true, xp: 250, n: 'Luta' } };
      log.h = {
        water: 2000 + Math.floor(rnd() * 1500),
        protein: 90 + Math.floor(rnd() * 60),
        sleep: 6 + Math.round(rnd() * 3) / 1,
        steps: 5000 + Math.floor(rnd() * 6000),
        ice: rnd() < 0.7,
      };
      st.logs[d] = log;
      if (i % 2 === 0)
        st.weights.push({
          d: d,
          kg: Math.round((72 - i * 0.042 + (rnd() - 0.5) * 0.5) * 10) / 10,
          bf: i % 14 === 0 ? Math.round((15 - i * 0.03) * 10) / 10 : undefined,
        });
    }
    freeze(st, today);
    return st;
  }

  /* ---- Lembretes para o calendário (.ics) ---- */
  function icsEsc(v) {
    return String(v).replace(/\\/g, '\\\\').replace(/[;,]/g, '\\$&').replace(/\r?\n/g, '\\n');
  }
  function icsFold(line) {
    var out = [],
      cur = '',
      bytes = 0;
    Array.from(line).forEach(function (ch) {
      var c = ch.codePointAt(0),
        b = c < 0x80 ? 1 : c < 0x800 ? 2 : c < 0x10000 ? 3 : 4;
      if (bytes + b > 75) {
        out.push(cur);
        cur = ' ' + ch;
        bytes = 1 + b;
      } else {
        cur += ch;
        bytes += b;
      }
    });
    out.push(cur);
    return out.join('\r\n');
  }
  var BYDAY = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
  /* stamp: 'AAAAMMDDTHHMMSSZ'. Retorna null se nada tiver horário e aviso ligado. */
  function buildIcs(state, today, stamp, seq) {
    var st = state.settings,
      ev = [];
    function daysWhere(fn) {
      return [0, 1, 2, 3, 4, 5, 6].filter(fn);
    }
    st.notif.items.forEach(function (it) {
      var days = it.days;
      if (it.id === 'train')
        days = daysWhere(function (d) {
          return ['A', 'B', 'C'].indexOf(st.schedule[d]) >= 0;
        });
      if (it.id === 'run')
        days = daysWhere(function (d) {
          return st.schedule[d] === 'R';
        });
      ev.push({ id: it.id, name: it.label, time: it.time, end: null, lead: it.lead || 0, days: days, ok: it.on });
    });
    (st.activities || []).forEach(function (a) {
      ev.push({
        id: a.id,
        name: a.name,
        time: a.time,
        end: a.end,
        lead: a.remind.lead,
        days: a.days,
        ok: a.on && a.remind.on && !!a.time,
      });
    });
    var out = [];
    ev.forEach(function (e) {
      if (!e.ok || !e.days.length || !e.time) return;
      var first = today,
        i = 0;
      while (i < 7 && e.days.indexOf(wday(first)) < 0) {
        first = addDays(first, 1);
        i++;
      }
      var hm = e.time.split(':'),
        fmt = function (d, t) {
          return d.replace(/-/g, '') + 'T' + t.replace(':', '') + '00';
        };
      var endLine = 'DURATION:PT30M';
      if (e.end) endLine = 'DTEND:' + fmt(e.end < e.time ? addDays(first, 1) : first, e.end);
      var days = e.days.slice().sort(function (a, b) {
        return ((a + 6) % 7) - ((b + 6) % 7);
      });
      out.push(
        'BEGIN:VEVENT',
        'UID:forja-' + e.id + '@forja.local',
        'SEQUENCE:' + (seq || 0),
        'DTSTAMP:' + stamp,
        'DTSTART:' + fmt(first, e.time),
        endLine,
        'RRULE:FREQ=WEEKLY;BYDAY=' +
          days
            .map(function (d) {
              return BYDAY[d];
            })
            .join(','),
        'SUMMARY:' + icsEsc('Forja • ' + e.name),
        'DESCRIPTION:' + icsEsc('Lembrete do app Forja.'),
        'BEGIN:VALARM',
        'ACTION:DISPLAY',
        'DESCRIPTION:' + icsEsc('Forja • ' + e.name),
        'TRIGGER:-PT' + e.lead + 'M',
        'END:VALARM',
        'END:VEVENT',
      );
    });
    if (!out.length) return null;
    return (
      ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Forja//Lembretes//PT', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Forja']
        .concat(out, ['END:VCALENDAR'])
        .map(icsFold)
        .join('\r\n') + '\r\n'
    );
  }

  /* ---- Evolução histórica (Progresso) ----
     Tudo aqui é puro: lê o estado, não grava nada e recebe "hoje" por parâmetro. */
  var EX_KINDS = ['kg', 'corpo', 'tempo'];
  function normExArchive(a) {
    var o = {},
      n = 0;
    if (!isObj(a)) return o;
    Object.keys(a).forEach(function (id) {
      var v = a[id];
      if (
        n >= LIMITS.archive ||
        !id ||
        id === '__proto__' ||
        id.length > 64 ||
        !isObj(v) ||
        typeof v.n !== 'string' ||
        !v.n.trim() ||
        EX_KINDS.indexOf(v.kind) < 0
      )
        return;
      o[id] = { n: v.n.trim().slice(0, 60), kind: v.kind };
      n++;
    });
    return o;
  }
  function validateExArchive(a) {
    if (a === undefined) return null;
    if (!isObj(a)) return 'o campo "exArchive" está inválido.';
    var ks = Object.keys(a);
    if (ks.length > LIMITS.archive) return 'o backup tem mais de ' + LIMITS.archive + ' exercícios arquivados.';
    for (var i = 0; i < ks.length; i++) {
      var v = a[ks[i]];
      if (!ks[i] || ks[i].length > 64 || !isObj(v) || typeof v.n !== 'string' || !v.n.trim())
        return 'um exercício arquivado está sem nome válido.';
      if (v.n.length > 60) return 'um exercício arquivado tem nome com mais de 60 caracteres.';
      if (EX_KINDS.indexOf(v.kind) < 0) return 'um exercício arquivado tem tipo inválido.';
    }
    return null;
  }
  function archiveExercise(state, e) {
    var a = (state.settings.exArchive = isObj(state.settings.exArchive) ? state.settings.exArchive : {});
    delete a[e.id];
    a[e.id] = {
      n:
        String(e.n || 'Exercício')
          .trim()
          .slice(0, 60) || 'Exercício',
      kind: EX_KINDS.indexOf(e.kind) >= 0 ? e.kind : 'kg',
    };
    var ks = Object.keys(a);
    while (ks.length > LIMITS.archive) {
      delete a[ks.shift()];
    }
  }
  function firstDate(state) {
    var m = state.settings.start;
    Object.keys(state.logs).forEach(function (d) {
      if (d < m) m = d;
    });
    state.weights.forEach(function (w) {
      if (w.d < m) m = w.d;
    });
    return m;
  }
  /* Período resolvido em datas: 4 semanas e 3 meses alinhados à segunda-feira. */
  function periodRange(state, today, per) {
    var ws = weekStart(today),
      from;
    if (per === '4s') from = addDays(ws, -21);
    else if (per === '3m') from = addDays(ws, -84);
    else {
      per = 'tudo';
      from = weekStart(firstDate(state));
    }
    return { per: per, from: from, to: today };
  }
  function defaultPeriod(state, today) {
    return diffDays(today, firstDate(state)) <= 90 ? 'tudo' : '3m';
  }
  function exMeta(state, id) {
    var e = currentExercise(state, id),
      arc = isObj(state.settings.exArchive) ? state.settings.exArchive[id] : null;
    if (e) return { name: e.n, kind: e.kind, min: e.min, removed: false };
    return {
      name: arc ? arc.n : 'Exercício removido',
      kind: arc ? arc.kind : null,
      min: 1,
      removed: true,
      archived: !!arc,
    };
  }
  function sessionMetric(kind, min, sets) {
    var best = 0,
      extra = 0,
      reps = 0,
      ok = false;
    sets.forEach(function (s) {
      var l = s.l || 0;
      if (s.r > reps) reps = s.r;
      if (l > extra) extra = l;
    });
    if (kind === 'kg') {
      sets.forEach(function (s) {
        if (s.r >= min && (s.l || 0) > best) {
          best = s.l || 0;
          ok = true;
        }
      });
      if (!ok) best = extra;
    } else best = reps;
    return { best: best, extra: kind === 'corpo' ? extra : 0, reps: reps };
  }
  function history(state, opts) {
    opts = opts || {};
    var today = opts.today,
      st = state.settings,
      rg = opts.from
        ? { from: opts.from, to: opts.to || today }
        : periodRange(state, today, opts.per || defaultPeriod(state, today));
    var from = rg.from,
      to = rg.to;
    var logDates = Object.keys(state.logs).sort();
    /* ---- corpo: uma medição por data (vale a última do array) ---- */
    var byDay = {};
    state.weights.forEach(function (w) {
      if (w && w.kg > 0) byDay[w.d] = w;
    });
    var wdates = Object.keys(byDay).sort();
    function series(key) {
      var all = [];
      wdates.forEach(function (d) {
        var v = byDay[d][key];
        if (v > 0) all.push({ d: d, v: v });
      });
      var pts = all.filter(function (p) {
        return p.d >= from && p.d <= to;
      });
      pts.forEach(function (p, i) {
        var prev = i ? pts[i - 1].d : null;
        p.gap = !!prev && diffDays(p.d, prev) > 14;
      });
      return { pts: pts, all: all, first: all[0] || null, last: all.length ? all[all.length - 1] : null };
    }
    var kgS = series('kg'),
      bfS = series('bf'),
      wS = series('waist');
    var ws = weightSeries(state),
      fit = weightFit(ws, today),
      slope = weightSlope(ws, today);
    var body = {
      kg: kgS,
      bf: bfS,
      waist: wS,
      fit: fit,
      slope: slope,
      goal: { kg: st.wg, bf: st.bfg },
      start: {
        kg: kgS.first ? kgS.first.v : st.w0,
        kgSrc: kgS.first ? 'medição' : 'metas',
        bf: bfS.first ? bfS.first.v : st.bf0,
        bfSrc: bfS.first ? 'medição' : 'metas',
        waist: wS.first ? wS.first.v : null,
      },
    };
    /* ---- força ---- */
    var ids = [],
      seen = {},
      per = {};
    logDates.forEach(function (d) {
      var sets = state.logs[d].sets;
      if (!sets) return;
      Object.keys(sets).forEach(function (id) {
        var done = (sets[id] || []).filter(function (x) {
          return x && x.r > 0;
        });
        if (!done.length) return;
        if (!seen[id]) {
          seen[id] = 1;
          ids.push(id);
          per[id] = [];
        }
        per[id].push({ d: d, sets: done });
      });
    });
    var strength = ids.map(function (id) {
      var m = exMeta(state, id),
        kind =
          m.kind ||
          (per[id].some(function (s) {
            return s.sets.some(function (x) {
              return x.l > 0;
            });
          })
            ? 'kg'
            : 'corpo');
      var sess = per[id].map(function (s) {
        var mt = sessionMetric(kind, m.min, s.sets);
        return {
          d: s.d,
          v: mt.best,
          extra: mt.extra,
          reps: mt.reps,
          n: s.sets.length,
          sets: s.sets.map(function (x) {
            return { r: x.r, l: x.l || 0 };
          }),
        };
      });
      var inP = sess.filter(function (s) {
        return s.d >= from && s.d <= to;
      });
      var bestS = sess[0];
      sess.forEach(function (s) {
        if (s.v > bestS.v) bestS = s;
      });
      var last = sess[sess.length - 1],
        prevMax = 0;
      sess.slice(0, -1).forEach(function (s) {
        if (s.v > prevMax) prevMax = s.v;
      });
      return {
        id: id,
        name: m.name,
        kind: kind,
        removed: m.removed,
        unit: kind === 'kg' ? 'kg' : kind === 'corpo' ? 'reps' : 's',
        sessions: sess,
        period: inP,
        best: { d: bestS.d, v: bestS.v, extra: bestS.extra },
        last: last,
        first: sess[0],
        delta: inP.length >= 2 ? Math.round((inP[inP.length - 1].v - inP[0].v) * 100) / 100 : null,
        pr: sess.length >= 2 && last.v > prevMax && last.d >= from && last.d <= to,
      };
    });
    strength.sort(function (a, b) {
      return a.last.d < b.last.d ? 1 : a.last.d > b.last.d ? -1 : a.name < b.name ? -1 : 1;
    });
    /* ---- semanas ---- */
    var weeks = [],
      w0 = weekStart(from),
      wEnd = weekStart(today),
      pstart = weekStart(st.start);
    for (var ws0 = w0; ws0 <= wEnd; ws0 = addDays(ws0, 7)) {
      if (addDays(ws0, 6) < st.start) continue;
      var wk = {
        start: ws0,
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
      for (var i = 0; i < 7; i++) {
        var d = addDays(ws0, i);
        if (d > today) break;
        var l = state.logs[d],
          b = dayBreakdown(state, d);
        if (l || byDay[d]) wk.hasData = true;
        wk.xp += b.total;
        wk.sets += b.sets;
        if (l && l.run && l.run.done) {
          wk.runs++;
          wk.runMin += +l.run.min || 0;
          wk.runKm += +l.run.km || 0;
        }
        if (d < st.start) continue;
        var key = workoutFor(state, d);
        if (key === 'A' || key === 'B' || key === 'C') {
          if (b.complete) {
            wk.planned++;
            wk.done++;
          } else if (d < today) {
            wk.planned++;
            if (b.sets > 0) wk.partial++;
          }
        }
      }
      weeks.push(wk);
    }
    /* ---- mapa de dias: no máximo 26 semanas ---- */
    var hStart = w0,
      truncated = false;
    if (diffDays(wEnd, w0) / 7 + 1 > 26) {
      hStart = addDays(wEnd, -25 * 7);
      truncated = true;
    }
    var days = [],
      mx = 1;
    for (var hd = hStart; hd <= addDays(wEnd, 6); hd = addDays(hd, 1)) {
      var fut = hd > today,
        bb = fut ? null : dayBreakdown(state, hd);
      if (bb && bb.total > mx) mx = bb.total;
      days.push({ d: hd, future: fut, b: bb });
    }
    days = days.map(function (x) {
      var b = x.b,
        r = b ? b.total / mx : 0;
      return {
        d: x.d,
        future: x.future,
        xp: b ? b.total : 0,
        lvl: !b || !b.total ? 0 : r > 0.75 ? 4 : r > 0.5 ? 3 : r > 0.25 ? 2 : 1,
        w: !!(b && b.complete),
        r: !!(b && b.run),
        a: !!(b && b.acts.length),
      };
    });
    /* ---- corrida ---- */
    var runs = [],
      runAll = 0,
      kmAll = 0;
    logDates.forEach(function (d) {
      var r = state.logs[d].run;
      if (!r || !r.done) return;
      runAll++;
      kmAll += +r.km || 0;
      if (d >= from && d <= to) runs.push({ d: d, min: +r.min > 0 ? +r.min : 0, km: +r.km > 0 ? +r.km : 0 });
    });
    var longest = null,
      bestPace = null;
    runs.forEach(function (r) {
      if (!longest || r.km > longest.km || (r.km === longest.km && r.min > longest.min)) longest = r;
      if (r.min > 0 && r.km > 0) {
        var pc = r.min / r.km;
        if (!bestPace || pc < bestPace.v) bestPace = { d: r.d, v: pc, min: r.min, km: r.km };
      }
    });
    var run = { sessions: runs, longest: longest, bestPace: bestPace, total: runAll, km: kmAll };
    var res = { range: rg, body: body, strength: strength, weeks: weeks, days: days, truncated: truncated, run: run };
    res.summary = summarize(state, today, res);
    return res;
  }
  /* Veredito e destaques do Resumo: janelas fixas, independentes do período escolhido. */
  function summarize(state, today, h) {
    var st = state.settings,
      lose = st.wg < st.w0,
      hl = [];
    function win(all, days) {
      return all.filter(function (p) {
        return p.d >= addDays(today, -days) && p.d <= today;
      });
    }
    function spread(p) {
      return p.length >= 2 && diffDays(p[p.length - 1].d, p[0].d) >= 7;
    }
    var tones = [],
      verdict = [];
    /* força: maior ganho relativo nos últimos 90 dias */
    var bestG = null;
    h.strength.forEach(function (x) {
      var p = x.sessions.filter(function (s) {
        return s.d >= addDays(today, -90);
      });
      if (!spread(p) || p[0].v <= 0) return;
      var g = (p[p.length - 1].v - p[0].v) / p[0].v;
      if (g > 0 && (!bestG || g > bestG.g)) bestG = { g: g, x: x, a: p[0], b: p[p.length - 1] };
    });
    var kg28 = win(h.body.kg.all, 28),
      wa56 = win(h.body.waist.all, 56);
    var dKg = spread(kg28) ? Math.round((kg28[kg28.length - 1].v - kg28[0].v) * 10) / 10 : null;
    var dWa = spread(wa56) ? Math.round((wa56[wa56.length - 1].v - wa56[0].v) * 10) / 10 : null;
    var pl = 0,
      dn = 0,
      pa = 0,
      anyData = false;
    h.weeks.forEach(function (w) {
      if (w.start >= addDays(weekStart(today), -21)) {
        pl += w.planned;
        dn += w.done;
        pa += w.partial;
        if (w.hasData) anyData = true;
      }
    });
    if (bestG) {
      hl.push({
        k: 'forca',
        arrow: '▲',
        big: '+' + String(Math.round((bestG.b.v - bestG.a.v) * 10) / 10).replace('.', ',') + ' ' + bestG.x.unit,
        title: bestG.x.name,
        ctx: 'desde ' + bestG.a.d.slice(8) + '/' + bestG.a.d.slice(5, 7),
        good: true,
      });
      verdict.push('carga subindo em ' + bestG.x.name);
    }
    if (dKg !== null) {
      var okKg = dKg === 0 ? true : lose ? dKg < 0 : dKg > 0;
      var kgWeeks = Math.max(1, Math.round(diffDays(kg28[kg28.length - 1].d, kg28[0].d) / 7));
      hl.push({
        k: 'peso',
        arrow: dKg < 0 ? '▼' : dKg > 0 ? '▲' : '•',
        big: (dKg < 0 ? '−' : dKg > 0 ? '+' : '') + String(Math.abs(dKg)).replace('.', ',') + ' kg',
        title: 'Peso',
        ctx: 'em ' + kgWeeks + ' sem. • atual ' + String(kg28[kg28.length - 1].v).replace('.', ',') + ' kg',
        good: okKg || Math.abs(dKg) <= 0.3,
      });
      verdict.unshift(
        'peso ' +
          (dKg < 0 ? '−' : dKg > 0 ? '+' : '') +
          String(Math.abs(dKg)).replace('.', ',') +
          ' kg em ' +
          kgWeeks +
          (kgWeeks === 1 ? ' semana' : ' semanas'),
      );
      tones.push(okKg || Math.abs(dKg) <= 0.3);
    }
    if (pl >= 2 && anyData) {
      hl.push({
        k: 'treinos',
        arrow: dn / pl >= 0.5 ? '▲' : '▼',
        big: dn + ' de ' + pl,
        title: 'Treinos',
        ctx: 'completos nas últimas 4 semanas' + (pa ? ' (+' + pa + ' parcial)' : ''),
        good: dn / pl >= 0.5,
      });
      verdict.push(dn + ' de ' + pl + ' treinos');
      tones.push(dn / pl >= 0.5);
    }
    if (dWa !== null)
      hl.push({
        k: 'cintura',
        arrow: dWa < 0 ? '▼' : dWa > 0 ? '▲' : '•',
        big: (dWa < 0 ? '−' : dWa > 0 ? '+' : '') + String(Math.abs(dWa)).replace('.', ',') + ' cm',
        title: 'Cintura',
        ctx: 'nas últimas 8 semanas',
        good: dWa <= 0,
      });
    var r28 = h.run.sessions.filter(function (r) {
        return r.d >= addDays(today, -28);
      }),
      lg = null;
    r28.forEach(function (r) {
      if (!lg || r.km > lg.km || (r.km === lg.km && r.min > lg.min)) lg = r;
    });
    if (lg)
      hl.push({
        k: 'corrida',
        arrow: '•',
        big: lg.km ? String(lg.km).replace('.', ',') + ' km' : lg.min + ' min',
        title: 'Maior corrida',
        ctx: r28.length + (r28.length === 1 ? ' corrida' : ' corridas') + ' em 4 semanas',
        good: true,
      });
    hl = hl.slice(0, 3);
    var text;
    if (!hl.length) text = 'Ainda sem dados para comparar.';
    else {
      var good = tones.every(function (t) {
        return t;
      });
      text =
        (good ? 'Você está no caminho: ' : 'Atenção: ') +
        (verdict.length ? verdict.join(', ') : hl[0].title.toLowerCase() + ' ' + hl[0].big) +
        '.';
    }
    return { verdict: text, highlights: hl };
  }

  var api = {
    backupSummary: backupSummary,
    backupLooksOlder: backupLooksOlder,
    RANGE: RANGE,
    inRange: inRange,
    backupDue: backupDue,
    history: history,
    periodRange: periodRange,
    defaultPeriod: defaultPeriod,
    archiveExercise: archiveExercise,
    normExArchive: normExArchive,
    XP: XP,
    HABITS: HABITS,
    iso: iso,
    parse: parse,
    addDays: addDays,
    diffDays: diffDays,
    wday: wday,
    weekStart: weekStart,
    q: q,
    defaultPlan: defaultPlan,
    defaultState: defaultState,
    defaultReminders: defaultReminders,
    migrate: migrate,
    RUN: RUN,
    programWeek: programWeek,
    runText: runText,
    workoutFor: workoutFor,
    actIdsAt: actIdsAt,
    activityById: findAct,
    dayActivities: dayActivities,
    habitKeys: habitKeys,
    buildIcs: buildIcs,
    ACT_ICONS: ACT_ICONS,
    LIMITS: LIMITS,
    defaultActivity: defaultActivity,
    normActivities: normActivities,
    habitValues: habitValues,
    habitDone: habitDone,
    dayBreakdown: dayBreakdown,
    xpMap: xpMap,
    totalXP: totalXP,
    levelInfo: levelInfo,
    rankOf: rankOf,
    nextRank: nextRank,
    costOf: costOf,
    streak: streak,
    weightSeries: weightSeries,
    lastWith: lastWith,
    weightSlope: weightSlope,
    weeksToGoal: weeksToGoal,
    sessionsOf: sessionsOf,
    lastSession: lastSession,
    currentExercise: currentExercise,
    exerciseToday: exerciseToday,
    setLabel: setLabel,
    plannedSets: plannedSets,
    parseNum: parseNum,
    validate: validate,
    runWeek: runWeek,
    runsBefore: runsBefore,
    workLoad: workLoad,
    freeze: freeze,
    stampDay: stampDay,
    scheduleAt: scheduleAt,
    editSchedule: editSchedule,
    weightFit: weightFit,
    doneSetsOfPlan: doneSetsOfPlan,
    countSets: countSets,
    seedDemo: seedDemo,
    logOf: logOf,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Forja = api;
})(typeof window !== 'undefined' ? window : globalThis);
