/* Forja: interface. Dados só no aparelho (localStorage). */
(function () {
  'use strict';
  var F = window.Forja;
  var KEY = 'forja.v1';
  var DOW = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
  var DOW3 = ['DOM', 'SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB'];
  var DOW1 = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
  var MON = [
    'janeiro',
    'fevereiro',
    'março',
    'abril',
    'maio',
    'junho',
    'julho',
    'agosto',
    'setembro',
    'outubro',
    'novembro',
    'dezembro',
  ];
  var HNAME = { water: 'Água', protein: 'Proteína', sleep: 'Sono', steps: 'Passos', ice: 'Banho gelado' };
  var ICON_NAME = {
    fist: 'Luva',
    swords: 'Espadas',
    flame: 'Chama',
    bolt: 'Raio',
    snow: 'Floco',
    steps: 'Tênis',
    water: 'Gota',
    check: 'Check',
    scale: 'Balança',
    play: 'Play',
  };
  var KIND = { kg: 'com carga', corpo: 'peso do corpo', tempo: 'por tempo' };

  /* ---------- utilitários ---------- */
  function today() {
    return F.iso(new Date());
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function fmtTime(t) {
    return String(t).replace(':', 'h');
  }
  function dec(n) {
    return n == null || n === '' ? '' : String(n).replace('.', ',');
  }
  function num(n, d) {
    if (n == null || isNaN(n)) return '–';
    return Number(n).toLocaleString('pt-BR', { maximumFractionDigits: d == null ? 1 : d });
  }
  function $(sel, el) {
    return (el || document).querySelector(sel);
  }
  function $$(sel, el) {
    return Array.prototype.slice.call((el || document).querySelectorAll(sel));
  }
  function dayLabel(d) {
    var p = F.parse(d);
    return DOW[p.getDay()] + ', ' + p.getDate() + ' de ' + MON[p.getMonth()];
  }
  function shortDate(d) {
    var p = F.parse(d);
    return p.getDate() + '/' + (p.getMonth() + 1);
  }

  var KEY_CORRUPT = KEY + '.corrupt',
    KEY_PREV = KEY + '.prev',
    KEY_PREV_AT = KEY + '.prevAt',
    KEY_BKP = KEY + '.lastBackup',
    KEY_REAL = KEY + '.real',
    KEY_SNOOZE = KEY + '.bkpSnooze'; // .real: dados de antes do exemplo
  var memoryOnly = false,
    corrupt = false,
    dirty = false,
    persisted = null,
    S;
  function lsGet(k) {
    try {
      return localStorage.getItem(k);
    } catch (e) {
      return null;
    }
  }
  function lsSet(k, v) {
    try {
      localStorage.setItem(k, v);
      return true;
    } catch (e) {
      return false;
    }
  }
  function load() {
    var raw = null;
    try {
      raw = localStorage.getItem(KEY);
    } catch (e) {
      memoryOnly = true;
      return F.defaultState(today());
    }
    if (raw) {
      try {
        var j = JSON.parse(raw),
          err = F.validate(j);
        if (err) throw new Error(err);
        var ns = F.migrate(j, today());
        /* dados no formato antigo: guarda o texto original antes do primeiro save v2 */
        if (!(j.v >= 2) && (!lsGet(KEY_PREV) || (lsGet(KEY_PREV_AT) || '') < today())) {
          if (lsSet(KEY_PREV, raw)) lsSet(KEY_PREV_AT, today());
        }
        return ns;
      } catch (e) {
        /* Nunca sobrescreve texto ilegível sem antes guardar uma cópia do original. */
        corrupt = true;
        var prevCopy = lsGet(KEY_CORRUPT);
        if (prevCopy !== raw) {
          if (prevCopy) lsSet(KEY_CORRUPT + '.old', prevCopy);
          lsSet(KEY_CORRUPT, raw);
        }
      }
    }
    return F.defaultState(today());
  }
  var saveT = null;
  function write() {
    if (corrupt && !dirty) return true; // nada novo para gravar: preserva o texto original
    try {
      localStorage.setItem(KEY, JSON.stringify(S));
      return true;
    } catch (e) {
      memoryOnly = true;
      return false;
    }
  }
  function save() {
    dirty = true;
    clearTimeout(saveT);
    saveT = setTimeout(write, 60);
  }
  function flushSave() {
    clearTimeout(saveT);
    return write();
  }
  /* Cópia de segurança de uma geração, antes de importar, carregar exemplo, apagar ou restaurar. */
  function hasData(st) {
    return Object.keys(st.logs).length > 0 || st.weights.length > 0;
  }
  function snapshotPrev() {
    if (memoryOnly) return true;
    var text = null;
    if (S.settings.demo) {
      // o exemplo nunca vira cópia: guarda os dados reais de antes dele
      var real = lsGet(KEY_REAL);
      try {
        if (real && hasData(JSON.parse(real))) text = real;
      } catch (e) {}
    } else if (hasData(S)) text = JSON.stringify(S);
    if (text === null) return true;
    if (!lsSet(KEY_PREV, text)) return false;
    lsSet(KEY_PREV_AT, today());
    return true;
  }

  S = load();
  var view = 'hoje',
    date = today(),
    lastToday = today(),
    pendingRoll = false,
    openerSel = null,
    lvSel = null,
    lastTouch = 0,
    updatePending = false,
    sheet = null,
    progMode = 'semana',
    progMonth = null,
    planTab = 'A',
    openOv = {},
    deferredPrompt = null,
    perm = 'default';

  function logFor(d) {
    if (!S.logs[d]) S.logs[d] = {};
    return S.logs[d];
  }
  function totalNow() {
    return F.totalXP(S);
  }

  /* ---------- ícones ---------- */
  var P = {
    swords:
      '<path d="M14.5 17.5 3 6V3h3l11.5 11.5M13 19l6-6M16 16l4 4M19 21l2-2M14.5 6.5 18 3h3v3l-3.5 3.5M5 14l4 4M7 17l-3 3M3 19l2 2"/>',
    scroll:
      '<path d="M15 12h-5M15 8h-5M19 17V5a2 2 0 0 0-2-2H4M8 21h12a2 2 0 0 0 2-2v-1a1 1 0 0 0-1-1H11a1 1 0 0 0-1 1v1a2 2 0 1 1-4 0V5a2 2 0 1 0-4 0v2a1 1 0 0 0 1 1h3"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M19.1 4.9 17 7M7 17l-2.1 2.1"/>',
    flame: '<path d="M12 3c1 4 5 6 5 11a5 5 0 0 1-10 0c0-3 2-4 3-7 1 1 1 2 2 3 1-2 1-4 0-7z"/>',
    snow: '<path d="M12 2v20M4.9 7l14.2 10M4.9 17 19.1 7M9 3.5l3 2.5 3-2.5M9 20.5l3-2.5 3 2.5"/>',
    play: '<path d="M7 4v16l13-8z"/>',
    pencil: '<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    chev: '<path d="m6 9 6 6 6-6"/>',
    left: '<path d="m15 6-6 6 6 6"/>',
    right: '<path d="m9 6 6 6-6 6"/>',
    bolt: '<path d="M13 2 3 14h9l-1 8 10-12h-9z"/>',
    check: '<path d="M5 12l4 4 10-10"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    fist: '<path d="M7 11V8a2 2 0 0 1 4 0v-1a2 2 0 0 1 4 0v1a2 2 0 0 1 4 0v6a6 6 0 0 1-6 6h-1a6 6 0 0 1-6-6v-3z"/>',
    scale: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 9a4 4 0 0 1 8 0z M12 9l2-2"/>',
  };
  function actIcon(k) {
    return P[k] ? ic(k, 28, INK, 2) : habIcon(k);
  }
  function ic(n, s, color, w, fill) {
    return (
      '<svg width="' +
      (s || 24) +
      '" height="' +
      (s || 24) +
      '" viewBox="0 0 24 24" fill="' +
      (fill || 'none') +
      '" stroke="' +
      (color || 'currentColor') +
      '" stroke-width="' +
      (w || 2.2) +
      '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      P[n] +
      '</svg>'
    );
  }
  var INK = '#2a1a14';
  function habIcon(k) {
    var a =
      'width="40" height="40" viewBox="0 0 48 48" stroke="' +
      INK +
      '" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"';
    if (k === 'water')
      return (
        '<svg ' +
        a +
        '><rect x="19" y="3" width="10" height="6" rx="1" fill="#1f7f8e"/><path d="M20 9h8v5l5 6v21a3 3 0 0 1-3 3H18a3 3 0 0 1-3-3V20l5-6z" fill="#bfe3ea"/><path d="M15 28c3-2 5 2 9 0s6 2 9 0" fill="none"/><path d="M33 22h4a3 3 0 0 1 0 8h-4" fill="none"/></svg>'
      );
    if (k === 'protein')
      return (
        '<svg ' +
        a +
        '><ellipse cx="24" cy="38" rx="19" ry="6" fill="#fcf5e8"/><path d="M30 9c6 0 11 5 9 12-1 6-7 10-13 9l-9 8a4 4 0 1 1-5-5l8-9c-1-6 4-15 10-15z" fill="#e8a64a"/><path d="M28 14c3 0 5 2 5 4" fill="none"/></svg>'
      );
    if (k === 'sleep')
      return (
        '<svg ' +
        a +
        '><path d="M7 14c11-5 23-5 34 0 3 9 3 13 0 21-11 5-23 5-34 0-3-8-3-12 0-21z" fill="#d9d0fa"/><path d="M14 20c4 2 4 6 0 8M34 20c-4 2-4 6 0 8" fill="none"/></svg>'
      );
    if (k === 'steps')
      return (
        '<svg ' +
        a +
        '><path d="M5 34c0-5 3-8 7-8l7-3 5 5h11c5 0 8 3 8 7v4H5z" fill="#f3c27a"/><path d="M5 38h38M19 23l-2 5M24 28l-2 4" fill="none"/></svg>'
      );
    if (k === 'ice')
      return (
        '<svg ' +
        a +
        '><circle cx="24" cy="24" r="19" fill="#d3ecef"/><path d="M24 8v32M10 16l28 16M10 32l28-16M19 10l5 4 5-4M19 38l5-4 5 4" fill="none" stroke="#1f7f8e"/></svg>'
      );
    if (k === 'weight')
      return (
        '<svg ' +
        a +
        '><rect x="6" y="8" width="36" height="32" rx="5" fill="#fcf5e8"/><path d="M14 20a10 10 0 0 1 20 0z" fill="#f8d96a"/><path d="M24 20l4-6" fill="none"/></svg>'
      );
    return '';
  }
  function raysSvg(w, h, count) {
    var cx = w / 2,
      cy = h / 2,
      out = '';
    for (var i = 0; i < count; i++) {
      var a = (i / count) * Math.PI * 2 + 0.05,
        r1 = 26 + (i % 4) * 6,
        r2 = 260;
      out +=
        '<line x1="' +
        (cx + r1 * Math.cos(a) * 3).toFixed(0) +
        '" y1="' +
        (cy + r1 * Math.sin(a)).toFixed(0) +
        '" x2="' +
        (cx + r2 * Math.cos(a) * 2).toFixed(0) +
        '" y2="' +
        (cy + r2 * Math.sin(a) * 2).toFixed(0) +
        '" stroke-width="' +
        (0.8 + (i % 3) * 0.7) +
        '"/>';
    }
    return (
      '<svg class="rays" viewBox="0 0 ' +
      w +
      ' ' +
      h +
      '" preserveAspectRatio="none" aria-hidden="true"><g stroke="' +
      INK +
      '" opacity=".55">' +
      out +
      '</g></svg>'
    );
  }
  function flame(x, y, rot, s) {
    return (
      '<g transform="translate(' +
      x +
      ' ' +
      y +
      ') rotate(' +
      rot +
      ') scale(' +
      s +
      ')"><path d="M20 0C24 14 38 22 36 40 35 52 28 60 20 60 12 60 5 52 4 40 3 32 8 26 12 20c1 6 4 8 6 8-1-10-2-20 2-28z" fill="#d8402a" stroke="' +
      INK +
      '" stroke-width="2.4" stroke-linejoin="round"/><path d="M20 26c4 6 8 10 7 17-1 5-4 8-7 8s-6-3-7-8c0-5 3-9 7-17z" fill="#f39a2c"/></g>'
    );
  }
  function burstSvg() {
    var cx = 180,
      cy = 92,
      n = 44,
      pat = [1, 0.9, 1.06, 0.84, 1, 0.94],
      pts = [],
      i,
      a,
      r;
    for (i = 0; i < n; i++) {
      a = (i / n) * Math.PI * 2 - Math.PI / 2;
      r = i % 2 === 0 ? pat[(i / 2) % pat.length] : 0.66;
      pts.push((cx + 168 * r * Math.cos(a)).toFixed(0) + ',' + (cy + 78 * r * Math.sin(a)).toFixed(0));
    }
    return (
      '<svg viewBox="0 0 360 174" preserveAspectRatio="none" aria-hidden="true"><polygon points="' +
      pts.join(' ') +
      '" fill="#fdf0b8" stroke="' +
      INK +
      '" stroke-width="3" stroke-linejoin="round"/>' +
      flame(8, 22, -18, 0.8) +
      flame(318, 14, 16, 0.85) +
      flame(22, 112, -8, 0.6) +
      flame(326, 108, 12, 0.62) +
      '</svg>'
    );
  }

  /* ---------- peças de tela ---------- */
  function masthead() {
    return (
      '<div class="masthead">' +
      raysSvg(360, 70, 44) +
      '<div class="halftone"></div><div class="logo"><span>FORJA</span></div></div>'
    );
  }
  function smallHead(title, sub, ribbon) {
    return (
      '<div class="titlebox' +
      (ribbon ? ' rb' : '') +
      '"><h1>' +
      title +
      '</h1><span class="cap">' +
      sub +
      '</span>' +
      (ribbon ? '<div class="ribbon">' + ribbon + '</div>' : '') +
      '</div>'
    );
  }
  function goalLine() {
    var s = S.settings;
    return (
      'META: ' +
      num(s.w0) +
      ' kg → ' +
      num(s.wg) +
      ' kg (' +
      num(s.bf0) +
      '% → ' +
      num(s.bfg) +
      '% BF) • ' +
      s.months +
      ' MESES'
    );
  }
  function tabbar() {
    function b(id, label, icon) {
      var on = view === id;
      return (
        '<button class="' +
        (on ? 'on' : '') +
        '" data-a="nav" data-v="' +
        id +
        '" aria-label="' +
        label +
        '"' +
        (on ? ' aria-current="page"' : '') +
        '>' +
        icon +
        '<span>' +
        label +
        '</span></button>'
      );
    }
    var home =
      view === 'hoje'
        ? '<svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#d03a20" stroke="' +
          INK +
          '" stroke-width="1.6"/><path d="M7 12.5l3.2 3.2L17 9" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>'
        : ic('swords', 26);
    var bars =
      '<svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor" stroke="' +
      (view === 'progresso' ? '#d03a20' : INK) +
      '" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="12" width="5" height="9"/><rect x="9.5" y="5" width="5" height="16"/><rect x="16" y="9" width="5" height="12"/></svg>';
    return (
      '<nav class="tabbar" aria-label="Principal">' +
      b('hoje', 'Hoje', home) +
      b('progresso', 'Progresso', bars) +
      b('plano', 'Plano', ic('scroll', 26)) +
      b('ajustes', 'Ajustes', ic('gear', 26)) +
      '</nav>'
    );
  }

  /* ---------- HOJE ---------- */
  var heroInfo = null;
  function heroHTML(map) {
    map = map || F.xpMap(S);
    var total = 0;
    Object.keys(map).forEach(function (d) {
      total += map[d];
    });
    var L = F.levelInfo(total),
      st = F.streak(S, today(), map);
    heroInfo = { L: L, st: st };
    return (
      '<div class="hero"><div class="top">' +
      raysSvg(360, 70, 44) +
      '<div class="halftone"></div><div class="logo"><span>FORJA</span></div></div>' +
      '<div class="burst"><div class="dots"></div>' +
      burstSvg() +
      '<div class="txt"><div class="lvl">NÍVEL ' +
      L.level +
      '</div><div class="rank">' +
      F.rankOf(L.level) +
      ' • <span data-cnt="xp" data-v="' +
      L.cur +
      '">' +
      num(L.cur, 0) +
      '</span> / ' +
      num(L.need, 0) +
      ' XP</div></div></div>' +
      '<div class="strip"><div class="bar"><i data-bk="xp" class="' +
      (L.cur === 0 ? 'z' : '') +
      '" style="width:' +
      Math.max(0, Math.min(100, L.pct * 100)).toFixed(1) +
      '%"></i></div>' +
      '<div class="l1">XP PARA PRÓXIMO NÍVEL • ' +
      st +
      (st === 1 ? ' DIA SEGUIDO ' : ' DIAS SEGUIDOS ') +
      '<span class="flick">' +
      ic('flame', 16, '#d03a20', 1.8, '#d03a20') +
      '</span></div>' +
      '<div class="l2">' +
      goalLine() +
      '</div></div></div>'
    );
  }

  function exBlock(e, key) {
    var x = F.exerciseToday(S, e, date);
    var isOpen = openOv[date + e.id];
    if (isOpen === undefined) isOpen = false;
    var grp =
      S.plan[key].ex.filter(function (o) {
        return o.g && o.g === e.g;
      }).length > 1;
    var rng = e.min === e.max ? e.min : e.min + '-' + e.max;
    var unit = e.kind === 'tempo' ? ' s' : '';
    var h =
      '<div class="ex' +
      (isOpen ? ' open' : '') +
      '" data-id="' +
      e.id +
      '"><button class="exh" data-a="toggleEx" data-id="' +
      e.id +
      '" aria-expanded="' +
      isOpen +
      '">' +
      '<span class="badge' +
      (x.done === e.sets ? ' ok' : '') +
      '">' +
      esc(e.o) +
      '</span>' +
      '<span class="grow"><span class="t">' +
      esc(e.n) +
      '</span><br><span class="m">' +
      e.sets +
      ' × ' +
      rng +
      unit +
      (grp ? ' • superset' : '') +
      '</span></span>' +
      '<span class="m">' +
      x.done +
      '/' +
      e.sets +
      '</span><span class="chev">' +
      ic('chev', 22) +
      '</span></button>';
    if (isOpen) {
      if (x.last) {
        var ls = x.last.sets
          .map(function (s) {
            return s.r;
          })
          .join(' · ');
        var ll = F.workLoad(x.last);
        h +=
          '<div class="small" style="margin-top:4px">Última vez (' +
          shortDate(x.last.d) +
          '): ' +
          (e.kind === 'kg' ? num(ll) + ' kg × ' : e.kind === 'corpo' && ll > 0 ? '+' + num(ll) + ' kg × ' : '') +
          ls +
          unit +
          '</div>';
      }
      h += '<div class="sets' + (e.sets === 3 ? ' n3' : '') + '">';
      for (var i = 0; i < e.sets; i++) {
        var s = x.sets[i],
          cls = s ? 'done' : i === x.active ? 'active' : 'pend';
        var shown = s ? s.r : x.targets[i];
        h +=
          '<div class="setw"><button class="set ' +
          cls +
          '" data-a="set" data-id="' +
          e.id +
          '" data-i="' +
          i +
          '" aria-label="Série ' +
          (i + 1) +
          ': ' +
          (s ? 'feita, ' : 'pendente, ') +
          shown +
          (e.kind === 'tempo' ? ' segundos' : ' repetições') +
          '"><span class="a">Série ' +
          (i + 1) +
          '</span><span class="b">' +
          (s ? ic('check', 18, INK, 3.2) : '') +
          shown +
          (e.kind === 'tempo' ? ' S' : ' REPS') +
          '</span><span class="c">+' +
          F.XP.set +
          ' XP</span></button><div class="stat">' +
          (s ? 'FEITA' : i === x.active ? 'ATIVA' : 'PENDENTE') +
          '</div></div>';
      }
      h += '</div>';
      if (x.suggestion) {
        h +=
          '<div style="margin-top:12px"><button class="btn" data-a="applySug" data-id="' +
          e.id +
          '">' +
          ic('bolt', 20, '#fff', 2, '#fff') +
          (e.kind === 'kg'
            ? 'Subir carga para ' + num(x.suggestion.load) + ' kg'
            : 'Lastro de +' + num(x.suggestion.load) + ' kg') +
          ' →</button><div class="small" style="margin-top:8px">Você fechou ' +
          e.max +
          ' repetições em todas as séries da última vez.</div></div>';
      }
      if (e.kind !== 'tempo') {
        h +=
          '<div class="loadrow"><span class="cap">' +
          (e.kind === 'kg' ? 'Carga' : 'Lastro') +
          '</span><div class="step"><button data-a="load" data-id="' +
          e.id +
          '" data-d="-' +
          (e.step || 2.5) +
          '" aria-label="Diminuir">−</button><span class="v">' +
          (e.kind === 'corpo' && !x.load ? 'sem' : (e.kind === 'corpo' ? '+' : '') + num(x.load) + ' kg') +
          '</span><button data-a="load" data-id="' +
          e.id +
          '" data-d="' +
          (e.step || 2.5) +
          '" aria-label="Aumentar">+</button></div></div>';
      }
      h +=
        '<div class="tip">' +
        esc(e.tip) +
        ' <a href="' +
        F.q(e.q || e.n + ' execução') +
        '" target="_blank" rel="noopener">Ver vídeo</a></div>';
    }
    return h + '</div>';
  }

  function itemOf(id) {
    return (
      S.settings.notif.items.filter(function (r) {
        return r.id === id;
      })[0] || null
    );
  }
  function timeLine(id) {
    var it = itemOf(id);
    if (!it) return '';
    return (
      '<div class="small start-time" style="margin-top:4px">Início às ' +
      fmtTime(it.time) +
      (it.on && it.lead ? ' • aviso ' + it.lead + ' min antes' : '') +
      '</div>'
    );
  }
  function runCard(swap) {
    var l = S.logs[date] || {},
      r = l.run || {};
    return (
      '<div class="card"><div class="row" style="align-items:flex-start;gap:8px">' +
      ic('flame', 22) +
      '<h2 class="h2 grow">Corrida do dia • semana\u00a0' +
      F.runWeek(S, date) +
      '</h2></div>' +
      timeLine('run') +
      '<p style="margin:12px 0;font-size:17px;line-height:1.4">' +
      esc(F.runText(S, date)) +
      '</p>' +
      '<div class="grid2" style="margin-bottom:12px"><div class="field"><label for="runmin">Minutos</label><input id="runmin" data-f="runmin" inputmode="decimal" value="' +
      (r.min || '') +
      '" placeholder="30"></div><div class="field"><label for="runkm">Quilômetros</label><input id="runkm" data-f="runkm" inputmode="decimal" value="' +
      (r.km ? String(r.km).replace('.', ',') : '') +
      '" placeholder="opcional"></div></div>' +
      '<button class="btn ' +
      (r.done ? 'yellow' : '') +
      '" data-a="runDone">' +
      (r.done
        ? ic('check', 20, INK, 3) + 'Corrida concluída +' + F.XP.run + ' XP'
        : 'Concluir corrida +' + F.XP.run + ' XP') +
      '</button>' +
      (swap || '') +
      '</div>'
    );
  }
  function extraRun() {
    var l = S.logs[date];
    return !!(l && (l.runOn || (l.run && (l.run.done || l.run.min || l.run.km))));
  }
  function workoutCard() {
    var key = F.workoutFor(S, date),
      bd = F.dayBreakdown(S, date);
    var extra = key !== 'R' && extraRun() ? runCard('') : '';
    var swap =
      '<button class="btn ghost sm" data-a="sheet" data-t="wk" style="margin-top:12px">Trocar treino do dia</button>';
    if (key && S.plan[key] && key !== 'R') {
      var w = S.plan[key];
      var h =
        '<div class="card"><div class="row" style="gap:8px;align-items:flex-start">' +
        ic('swords', 22) +
        '<div class="grow"><h2 class="h2">' +
        esc(w.name) +
        '</h2><div class="small">' +
        esc(w.sub) +
        '</div></div></div>' +
        timeLine('train');
      var dn = F.doneSetsOfPlan(S, date, key),
        tot = F.plannedSets(S, key);
      h +=
        '<div class="row between small" style="margin:8px 0 12px"><span>' +
        dn +
        ' de ' +
        tot +
        ' séries</span><span>' +
        (bd.complete ? 'Treino completo: +' + F.XP.workout + ' XP' : 'Completar: +' + F.XP.workout + ' XP') +
        '</span></div><div class="bar sm" style="margin-bottom:12px"><i data-bk="wk" class="' +
        (dn ? '' : 'z') +
        '" style="width:' +
        (tot ? (dn / tot) * 100 : 0).toFixed(0) +
        '%"></i></div>';
      var firstOpen = null;
      w.ex.forEach(function (e) {
        if (firstOpen === null && F.exerciseToday(S, e, date).done < e.sets) firstOpen = e.id;
      });
      var first = w.ex.filter(function (e) {
        return e.id === firstOpen;
      })[0];
      w.ex.forEach(function (e) {
        /* o próximo exercício abre junto com o par do superset; o que foi fechado à mão fica fechado */
        var pair = first && first.g && e.g === first.g && F.exerciseToday(S, e, date).done < e.sets;
        if (openOv[date + e.id] === undefined && (e.id === firstOpen || pair)) openOv[date + e.id] = true;
        h += exBlock(e, key);
      });
      h +=
        '<div class="small" style="margin-top:8px">Toque numa série para marcar. Toque numa série feita para ajustar repetições e carga.</div>' +
        swap +
        '</div>';
      return h + extra;
    }
    if (key === 'R') return runCard(swap);
    return (
      '<div class="card"><h2 class="h2">Dia de descanso</h2><p class="small" style="margin:8px 0 0">Músculo cresce na recuperação. Durma bem, beba água e caminhe. Se quiser treinar mesmo assim, troque o treino do dia.</p>' +
      swap +
      '</div>' +
      extra
    );
  }

  function habitsCard() {
    var c = S.settings.habits,
      h = F.habitValues(S, date),
      bd = F.dayBreakdown(S, date),
      X = F.XP;
    var tick = ic('check', 16, '#3f8f4f', 3.4);
    function btn(o) {
      return (
        '<button class="hdone' +
        (o.done ? ' on' : '') +
        (o.cls ? ' ' + o.cls : '') +
        '" data-a="' +
        o.act +
        '" data-k="' +
        o.k +
        '"' +
        (o.sheet ? ' data-t="' + o.sheet + '"' : '') +
        ' aria-pressed="' +
        !!o.done +
        '" aria-label="' +
        (o.done ? 'Desfazer: ' : 'Concluir: ') +
        o.name +
        '">' +
        '<span class="l">' +
        o.label +
        '</span><span class="x">+' +
        o.xp +
        ' XP</span></button>'
      );
    }
    function row(o) {
      var main =
        '<span class="ico">' +
        o.icon +
        '</span><span class="hbody"><span class="n">' +
        o.name +
        (o.done ? tick : '') +
        '</span><span class="v">' +
        o.sub +
        '</span>' +
        (o.pct === undefined
          ? ''
          : '<span class="bar sm"><i data-bk="h-' +
            o.k +
            '" class="' +
            (o.pct > 0 ? '' : 'z') +
            '" style="width:' +
            Math.max(0, Math.min(100, o.pct)).toFixed(0) +
            '%;background:' +
            o.color +
            '"></i></span>') +
        '</span>';
      o.label = o.label || (o.done ? ic('check', 18, '#fff', 3.4) + 'Feito' : 'Concluir');
      o.act = o.act || 'habDone';
      return (
        '<div class="hrow' +
        (o.done ? ' done' : '') +
        '" data-k="' +
        o.k +
        '">' +
        (o.tap
          ? '<button class="hmain" data-a="sheet" data-t="' +
            o.tap +
            '" data-k="' +
            o.k +
            '" aria-label="Ajustar ' +
            o.name +
            '">' +
            main +
            '</button>'
          : '<div class="hmain">' + main + '</div>') +
        btn(o) +
        '</div>'
      );
    }
    var html = '<div class="card" id="habitos"><h2 class="h2" style="margin-bottom:4px">Hábitos do dia</h2>';
    function num1(v, t) {
      return Math.min(100, (v / t) * 100);
    }
    var d = function (k) {
      return F.habitDone(S, date, k);
    };
    var keys = F.habitKeys(S);
    var HROW = {
      water: function () {
        return {
          name: 'Água',
          sub: num((h.water || 0) / 1000) + ' L / ' + num(c.water) + ' L',
          pct: num1(h.water || 0, c.water * 1000),
          color: '#1f7f8e',
          icon: habIcon('water'),
          tap: 'hab',
        };
      },
      protein: function () {
        return {
          name: 'Proteína',
          sub: num(h.protein || 0, 0) + ' g / ' + num(c.protein, 0) + ' g',
          pct: num1(h.protein || 0, c.protein),
          color: '#3f8f4f',
          icon: habIcon('protein'),
          tap: 'hab',
        };
      },
      sleep: function () {
        return {
          name: 'Sono',
          sub: num(h.sleep || 0) + ' h / ' + num(c.sleep) + ' h',
          pct: num1(h.sleep || 0, c.sleep),
          color: '#6f5bd0',
          icon: habIcon('sleep'),
          tap: 'hab',
        };
      },
      steps: function () {
        return {
          name: 'Passos',
          sub: num(h.steps || 0, 0) + ' / ' + num(c.steps, 0),
          pct: num1(h.steps || 0, c.steps),
          color: '#e0a91f',
          icon: habIcon('steps'),
          tap: 'hab',
        };
      },
      ice: function () {
        return { name: 'Banho gelado', sub: 'Água fria, sem negociar', icon: habIcon('ice') };
      },
    };
    S.settings.habitDefs.forEach(function (hd) {
      if (!hd.on) return;
      var o = HROW[hd.id] ? HROW[hd.id]() : { name: esc(hd.name), sub: 'Sim ou não', icon: ic('check', 28, INK, 2) };
      o.k = hd.id;
      o.done = d(hd.id);
      o.xp = X.habit;
      html += row(o);
    });
    F.dayActivities(S, date).forEach(function (r) {
      var sub =
        (r.time ? fmtTime(r.time) : 'Sem horário') +
        (r.extra ? ' • extra de hoje' : '') +
        (r.removed ? ' • atividade removida' : '');
      html += row({
        k: r.id,
        name: esc(r.name),
        sub: sub,
        done: r.done,
        icon: actIcon(r.icon),
        xp: r.xp,
        act: 'actDone',
      });
    });
    var wt = S.weights.filter(function (w) {
      return w.d === date;
    })[0];
    html += row({
      k: 'weight',
      name: 'Peso de hoje',
      sub: wt ? 'Registrado' : 'Pese-se em jejum',
      done: !!wt,
      icon: ic('scale', 28, INK, 2),
      xp: X.weigh,
      act: 'sheet',
      tap: 'weight',
      cls: 'w',
      label: wt ? num(wt.kg) + ' kg' : 'Registrar',
    }).replace('data-a="sheet" data-k="weight"', 'data-a="sheet" data-t="weight" data-k="weight"');
    html +=
      '<div class="small" style="margin-top:12px">Concluir marca a meta inteira. Toque no hábito para lançar um valor parcial. Completos: ' +
      bd.habits.length +
      ' de ' +
      bd.habitTotal +
      (bd.allHabits ? ' • bônus +' + X.allHabits + ' XP' : ' • todos juntos dão +' + X.allHabits + ' XP') +
      '</div></div>';
    return html;
  }

  /* Decidido ao entrar em Hoje: aparecer ou sumir no redesenho de um toque moveria o alvo sob o dedo. */
  var bkpShow = null;
  function backupNotice(map) {
    var last = lsGet(KEY_BKP);
    if (bkpShow === null) bkpShow = F.backupDue(S, today(), last, lsGet(KEY_SNOOZE), map);
    if (!bkpShow || S.settings.demo) return '';
    return (
      '<div class="notebox bkp">Seus registros só existem neste aparelho. ' +
      (last
        ? 'Último backup em ' + shortDate(last) + '/' + last.slice(0, 4) + '.'
        : 'Você ainda não exportou um backup.') +
      '<div class="row" style="margin-top:8px;flex-wrap:wrap"><button class="btn ghost sm grow" data-a="export">Exportar agora</button><button class="btn ghost sm grow" data-a="bkpSnooze">Lembrar em 7 dias</button></div></div>'
    );
  }

  function habitsLink() {
    var bd = F.dayBreakdown(S, date);
    return bd.habitTotal
      ? ' • <a href="#" class="hlink" data-a="goHabits">Hábitos ' + bd.habits.length + '/' + bd.habitTotal + '</a>'
      : '';
  }

  function viewHoje() {
    var map = F.xpMap(S),
      isToday = date === today();
    var h = '<div class="screen">';
    h +=
      '<div class="datebar' +
      (isToday ? '' : ' past') +
      '"><button class="iconbtn" data-a="day" data-d="-1" aria-label="Dia anterior">' +
      ic('left', 22) +
      '</button><div class="d">' +
      (isToday ? 'Hoje • ' : '') +
      dayLabel(date) +
      '<div class="small" style="font-family:var(--body);text-transform:none;font-weight:400">+' +
      num(F.dayBreakdown(S, date).total, 0) +
      ' XP no dia' +
      habitsLink() +
      '</div>' +
      (isToday
        ? ''
        : '<div class="past-tag">Editando dia anterior</div><button class="btn sm" data-a="goToday">Voltar para hoje</button>') +
      '</div><button class="iconbtn" data-a="day" data-d="1" aria-label="Próximo dia"' +
      (date >= today() ? ' disabled' : '') +
      '>' +
      ic('right', 22) +
      '</button></div>';
    if (S.settings.demo)
      h +=
        '<div class="notebox demo">Dados de exemplo. O que você marcar aqui não é guardado.<button class="btn ghost sm" style="margin-top:8px;width:100%" data-a="demoExit">Voltar aos meus dados</button></div>';
    h += workoutCard() + backupNotice(map) + habitsCard();
    if (corrupt)
      h +=
        '<div class="notebox" role="alert">Seus dados salvos não puderam ser lidos. Guardamos uma cópia do texto original neste aparelho (baixe em Ajustes, Seus dados). Você pode importar um backup ou começar do zero; nada é apagado até você registrar algo novo.</div>';
    if (memoryOnly)
      h +=
        '<div class="notebox">Este navegador não permite guardar dados. O que você registrar vale só até fechar a página.</div>';
    return h + '</div>';
  }

  function weekBars(map) {
    var ws = F.weekStart(date === today() ? today() : date),
      vals = [],
      mx = 100,
      i;
    for (i = 0; i < 7; i++) {
      var d = F.addDays(ws, i),
        b = F.dayBreakdown(S, d);
      var res = b.runXP + b.actXP,
        rows = F.dayActivities(S, d).filter(function (r) {
          return r.done || r.scheduled;
        });
      vals.push({
        d: d,
        t: b.total,
        res: res,
        lab: rows.length ? rows[0].name.slice(0, 4).toUpperCase() : '',
        run: b.run,
      });
      if (b.total > mx) mx = b.total;
    }
    var W = 330,
      H = 170,
      bw = 32,
      gap = (W - 7 * bw) / 8,
      base = 130,
      top = 26,
      bars = '';
    vals.forEach(function (v, k) {
      var x = gap + k * (bw + gap),
        hh = (v.t / mx) * (base - top),
        y = base - hh,
        rh = v.t ? Math.min(hh, (v.res / mx) * (base - top)) : 0;
      bars +=
        '<rect x="' +
        x.toFixed(1) +
        '" y="' +
        y.toFixed(1) +
        '" width="' +
        bw +
        '" height="' +
        Math.max(hh, 0).toFixed(1) +
        '" fill="#f8d96a" stroke="' +
        INK +
        '" stroke-width="2"/>';
      if (rh > 2)
        bars +=
          '<rect x="' +
          x.toFixed(1) +
          '" y="' +
          (base - rh).toFixed(1) +
          '" width="' +
          bw +
          '" height="' +
          rh.toFixed(1) +
          '" fill="#1f7f8e" stroke="' +
          INK +
          '" stroke-width="2"/>';
      bars +=
        '<text x="' +
        (x + bw / 2).toFixed(1) +
        '" y="' +
        (y - 6).toFixed(1) +
        '" text-anchor="middle" font-size="15" font-weight="600">' +
        (v.t ? num(v.t, 0) : '0') +
        '</text>';
      bars +=
        '<text x="' +
        (x + bw / 2).toFixed(1) +
        '" y="' +
        (base + 20) +
        '" text-anchor="middle" font-size="15" font-weight="' +
        (v.d === today() ? 800 : 500) +
        '">' +
        DOW3[F.wday(v.d)] +
        '</text>';
      if (v.lab)
        bars +=
          '<text x="' +
          (x + bw / 2).toFixed(1) +
          '" y="' +
          (base + 36) +
          '" text-anchor="middle" font-size="12" font-weight="600" fill="#6b5546">' +
          esc(v.lab) +
          '</text>';
    });
    var sumDays = vals.filter(function (v) {
        return v.d <= today();
      }),
      tot = vals.reduce(function (a, v) {
        return a + v.t;
      }, 0);
    var avg = sumDays.length ? tot / sumDays.length : 0;
    return {
      vals: vals,
      svg:
        svgHead('chart', W + ' ' + H, 'XP por dia da semana', 'XP de cada dia da semana atual, de segunda a domingo') +
        '<line x1="6" x2="' +
        (W - 6) +
        '" y1="' +
        base +
        '" y2="' +
        base +
        '" stroke="' +
        INK +
        '" stroke-width="2"/>' +
        bars +
        '</svg>',
      avg: avg,
      tot: tot,
    };
  }

  function monthView() {
    var base = progMonth || date.slice(0, 7),
      y = +base.slice(0, 4),
      m = +base.slice(5, 7) - 1;
    var first = y + '-' + String(m + 1).padStart(2, '0') + '-01',
      days = new Date(y, m + 1, 0).getDate();
    var lead = (F.wday(first) + 6) % 7,
      cells = '',
      i,
      tot = 0,
      ses = 0,
      act = 0,
      mx = 1;
    var vals = [];
    for (i = 1; i <= days; i++) {
      var d = base + '-' + String(i).padStart(2, '0'),
        b = F.dayBreakdown(S, d);
      vals.push({ d: d, i: i, b: b });
      if (b.total > mx) mx = b.total;
      tot += b.total;
      if (b.sets || b.run) ses++;
      if (b.total) act++;
    }
    ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'].forEach(function (w) {
      cells += '<div class="w">' + w + '</div>';
    });
    for (i = 0; i < lead; i++) cells += '<div></div>';
    vals.forEach(function (v) {
      var r = v.b.total / mx,
        lvl = !v.b.total ? '' : r > 0.75 ? 'l4' : r > 0.5 ? 'l3' : r > 0.25 ? 'l2' : 'l1';
      var fut = v.d > today();
      cells +=
        '<button class="c ' +
        lvl +
        (v.d === today() ? ' today' : '') +
        (fut ? ' off' : '') +
        '" data-a="pickDay" data-d="' +
        v.d +
        '" style="padding:0"' +
        (fut ? ' disabled aria-disabled="true"' : '') +
        ' aria-label="Dia ' +
        v.i +
        ': ' +
        v.b.total +
        ' XP' +
        (fut ? ' (ainda não chegou)' : '') +
        '">' +
        v.i +
        '</button>';
    });
    var prev = new Date(y, m - 1, 1),
      next = new Date(y, m + 1, 1);
    function mk(dt) {
      return dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0');
    }
    return (
      '<div class="row between" style="margin:8px 0"><button class="iconbtn" data-a="month" data-m="' +
      mk(prev) +
      '" aria-label="Mês anterior">' +
      ic('left', 22) +
      '</button><div class="h3">' +
      MON[m] +
      ' de ' +
      y +
      '</div><button class="iconbtn" data-a="month" data-m="' +
      mk(next) +
      '" aria-label="Próximo mês">' +
      ic('right', 22) +
      '</button></div>' +
      '<div class="cal">' +
      cells +
      '</div><div class="small" style="margin-top:12px">' +
      ses +
      ' sessões • ' +
      act +
      ' dias ativos • ' +
      num(tot, 0) +
      ' XP no mês • média ' +
      num(act ? tot / act : 0, 0) +
      ' XP por dia ativo</div>'
    );
  }

  /* ---------- PROGRESSO ---------- */
  var progTab = 'resumo',
    progPer = null,
    bodySer = 'kg',
    cid = 0;
  function fmtD(d) {
    return d.slice(8) + '/' + d.slice(5, 7);
  }
  function kfmt(v) {
    return v >= 1000 ? num(v / 1000, 1) + 'k' : num(v, 0);
  }
  function niceTicks(lo, hi, n) {
    var span = hi - lo || 1,
      raw = span / n,
      mag = Math.pow(10, Math.floor(Math.log(raw) / Math.LN10)),
      f = raw / mag;
    var step = (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * mag,
      a = Math.floor(lo / step + 1e-9) * step,
      b = Math.ceil(hi / step - 1e-9) * step,
      t = [];
    for (var v = a; v <= b + step / 2; v += step) t.push(Math.round(v * 1000) / 1000);
    return t;
  }
  function tblHTML(head, rows) {
    return (
      '<table class="tbl"><thead><tr>' +
      head
        .map(function (x) {
          return '<th scope="col">' + esc(x) + '</th>';
        })
        .join('') +
      '</tr></thead><tbody>' +
      rows
        .map(function (r) {
          return (
            '<tr>' +
            r
              .map(function (x) {
                return '<td>' + esc(x) + '</td>';
              })
              .join('') +
            '</tr>'
          );
        })
        .join('') +
      '</tbody></table>'
    );
  }
  /* Todo gráfico grande: svg com título e descrição, resumo visível e tabela "Ver números". */
  function chartBox(svg, summary, head, rows) {
    return (
      '<div class="chartbox">' +
      svg +
      '<div class="small">' +
      esc(summary) +
      '</div><details class="nums"><summary>Ver números</summary>' +
      tblHTML(head, rows) +
      '</details></div>'
    );
  }
  function svgHead(cls, vb, title, desc) {
    var i = ++cid;
    return (
      '<svg class="' +
      cls +
      '" viewBox="0 0 ' +
      vb +
      '" width="100%" role="img" aria-labelledby="t' +
      i +
      ' d' +
      i +
      '"><title id="t' +
      i +
      '">' +
      esc(title) +
      '</title><desc id="d' +
      i +
      '">' +
      esc(desc) +
      '</desc>'
    );
  }
  var SER = {
    kg: { col: '#1f7f8e', shape: 'circle', name: 'Peso', unit: 'kg' },
    bf: { col: '#a8790a', shape: 'square', name: 'Gordura', unit: '%' },
    waist: { col: '#d03a20', shape: 'triangle', name: 'Cintura', unit: 'cm' },
  };
  function marker(shape, x, y, col, attrs, r) {
    r = r || 5;
    var sw = r < 3 ? 0 : 1.5; // série densa: ponto pequeno e sem contorno, para não esconder a curva
    if (shape === 'square')
      return (
        '<rect ' +
        attrs +
        ' x="' +
        (x - r + 0.5).toFixed(1) +
        '" y="' +
        (y - r + 0.5).toFixed(1) +
        '" width="' +
        (2 * r - 1) +
        '" height="' +
        (2 * r - 1) +
        '" fill="' +
        col +
        '" stroke="' +
        INK +
        '" stroke-width="' +
        sw +
        '"/>'
      );
    if (shape === 'triangle')
      return (
        '<polygon ' +
        attrs +
        ' points="' +
        x.toFixed(1) +
        ',' +
        (y - r - 1).toFixed(1) +
        ' ' +
        (x + r + 0.5).toFixed(1) +
        ',' +
        (y + r - 0.5).toFixed(1) +
        ' ' +
        (x - r - 0.5).toFixed(1) +
        ',' +
        (y + r - 0.5).toFixed(1) +
        '" fill="' +
        col +
        '" stroke="' +
        INK +
        '" stroke-width="' +
        sw +
        '"/>'
      );
    return (
      '<circle ' +
      attrs +
      ' cx="' +
      x.toFixed(1) +
      '" cy="' +
      y.toFixed(1) +
      '" r="' +
      (r < 3 ? r : 5) +
      '" fill="' +
      col +
      '" stroke="' +
      INK +
      '" stroke-width="' +
      sw +
      '"/>'
    );
  }
  /* Gráfico de linha por data real. o: {key, pts, x0, x1, goal, proj:{d0,v0,d1,v1}, title, desc, dec} */
  function lineChart(o) {
    var W = 300,
      H = 200,
      L = 40,
      R = 12,
      T = 24,
      B = 32,
      sr = SER[o.key];
    var d0 = F.parse(o.x0).getTime(),
      span = Math.max(1, F.diffDays(o.x1, o.x0));
    var vals = o.pts.map(function (p) {
      return p.v;
    });
    if (o.goal != null) vals.push(o.goal);
    if (o.proj) vals.push(o.proj.v0, o.proj.v1);
    var ticks = niceTicks(Math.min.apply(null, vals), Math.max.apply(null, vals), 3),
      lo = ticks[0],
      hi = ticks[ticks.length - 1];
    if (hi === lo) {
      lo -= 1;
      hi += 1;
      ticks = [lo, hi];
    }
    if (o.goal != null && o.goal <= lo) {
      lo -= ticks[1] - ticks[0];
      ticks.unshift(Math.round(lo * 1000) / 1000);
    } // meta fora do eixo X
    function X(d) {
      return L + (F.diffDays(d, o.x0) / span) * (W - L - R);
    }
    function Y(v) {
      return T + (1 - (v - lo) / (hi - lo)) * (H - T - B);
    }
    var g = '',
      nx = root.clientWidth && root.clientWidth <= 340 ? 4 : 6,
      i;
    ticks.forEach(function (t) {
      g +=
        '<line x1="' +
        L +
        '" x2="' +
        (W - R) +
        '" y1="' +
        Y(t).toFixed(1) +
        '" y2="' +
        Y(t).toFixed(1) +
        '" stroke="#d4c0a3" stroke-width="1"/><text x="' +
        (L - 6) +
        '" y="' +
        (Y(t) + 4).toFixed(1) +
        '" text-anchor="end" font-size="12">' +
        num(t, o.dec == null ? 1 : o.dec) +
        '</text>';
    });
    for (i = 0; i < nx; i++) {
      var dd = F.addDays(o.x0, Math.round((i * span) / (nx - 1))),
        xx = X(dd);
      g +=
        '<text x="' +
        xx.toFixed(1) +
        '" y="' +
        (H - 10) +
        '" text-anchor="' +
        (i === 0 ? 'start' : i === nx - 1 ? 'end' : 'middle') +
        '" font-size="12" data-xt="' +
        dd +
        '">' +
        fmtD(dd) +
        '</text>';
    }
    g +=
      '<line x1="' +
      L +
      '" x2="' +
      L +
      '" y1="' +
      T +
      '" y2="' +
      (H - B) +
      '" stroke="' +
      INK +
      '" stroke-width="2"/><line x1="' +
      L +
      '" x2="' +
      (W - R) +
      '" y1="' +
      (H - B) +
      '" y2="' +
      (H - B) +
      '" stroke="' +
      INK +
      '" stroke-width="2"/>';
    if (o.goal != null)
      g +=
        '<line data-goal x1="' +
        L +
        '" x2="' +
        (W - R) +
        '" y1="' +
        Y(o.goal).toFixed(1) +
        '" y2="' +
        Y(o.goal).toFixed(1) +
        '" stroke="#d03a20" stroke-width="1.5" stroke-dasharray="2 4"/><text x="' +
        (W - R - 2) +
        '" y="' +
        (Y(o.goal) - 4).toFixed(1) +
        '" text-anchor="end" font-size="12" fill="#a82a14" style="fill:#a82a14">Meta ' +
        num(o.goal, o.dec == null ? 1 : o.dec) +
        '</text>';
    var line = '';
    o.pts.forEach(function (p, k) {
      if (!k) return;
      var a = o.pts[k - 1];
      line +=
        '<line x1="' +
        X(a.d).toFixed(1) +
        '" y1="' +
        Y(a.v).toFixed(1) +
        '" x2="' +
        X(p.d).toFixed(1) +
        '" y2="' +
        Y(p.v).toFixed(1) +
        '" stroke="' +
        sr.col +
        '" stroke-width="3" stroke-linecap="round"' +
        (p.gap ? ' stroke-dasharray="3 6" data-gap' : '') +
        '/>';
    });
    if (o.proj)
      line +=
        '<line data-proj x1="' +
        X(o.proj.d0).toFixed(1) +
        '" y1="' +
        Y(o.proj.v0).toFixed(1) +
        '" x2="' +
        X(o.proj.d1).toFixed(1) +
        '" y2="' +
        Y(o.proj.v1).toFixed(1) +
        '" stroke="' +
        sr.col +
        '" stroke-width="2.5" stroke-dasharray="3 5"/>';
    o.pts.forEach(function (p, k) {
      var r = o.pts.length > 40 ? 2 : o.pts.length > 12 ? 3.5 : 5;
      /* peso com muitos pontos: só o primeiro e o último em destaque, para a linha aparecer */
      if (o.thin && o.pts.length > 12) r = k === 0 || k === o.pts.length - 1 ? 5 : 2.5;
      line += marker(sr.shape, X(p.d), Y(p.v), sr.col, 'data-pt data-series="' + o.key + '" data-d="' + p.d + '"', r);
    });
    var lp = o.pts[o.pts.length - 1];
    if (lp)
      line +=
        '<text x="' +
        Math.min(W - R - 2, Math.max(L + 2, X(lp.d))).toFixed(1) +
        '" y="' +
        (Y(lp.v) - 10).toFixed(1) +
        '" text-anchor="' +
        (X(lp.d) > W - 40 ? 'end' : 'middle') +
        '" font-size="14" font-weight="700">' +
        num(lp.v, o.dec == null ? 1 : o.dec) +
        '</text>';
    return svgHead('chart line', W + ' ' + H, o.title, o.desc) + g + line + '</svg>';
  }
  function spark(pts, title, desc) {
    var W = 72,
      H = 28,
      vs = pts.map(function (p) {
        return p.v;
      }),
      lo = Math.min.apply(null, vs),
      hi = Math.max.apply(null, vs),
      span = hi - lo || 1;
    var c = svgHead('spark', W + ' ' + H, title, desc).replace('width="100%"', 'width="72" height="28"');
    if (pts.length < 2)
      return (
        c +
        '<circle cx="' +
        W / 2 +
        '" cy="' +
        H / 2 +
        '" r="4" fill="#1f7f8e" stroke="' +
        INK +
        '" stroke-width="1.5"/></svg>'
      );
    var xy = pts.map(function (p, i) {
      return [(4 + (i * (W - 8)) / (pts.length - 1)).toFixed(1), (H - 5 - ((p.v - lo) / span) * (H - 10)).toFixed(1)];
    });
    return (
      c +
      '<polyline points="' +
      xy
        .map(function (p) {
          return p.join(',');
        })
        .join(' ') +
      '" fill="none" stroke="#1f7f8e" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/><circle cx="' +
      xy[xy.length - 1][0] +
      '" cy="' +
      xy[xy.length - 1][1] +
      '" r="3.5" fill="#1f7f8e" stroke="' +
      INK +
      '" stroke-width="1.5"/></svg>'
    );
  }
  /* Barras por semana. items: {l, v, c (total previsto, opcional), t (texto do valor), empty} */
  function barChart(items, title, desc, fill) {
    var W = 300,
      H = 150,
      base = 112,
      top = 22,
      n = items.length,
      gap = 4,
      bw = Math.max(6, Math.min(26, (W - 16 - gap * (n - 1)) / n)),
      x0 = (W - (bw * n + gap * (n - 1))) / 2;
    var mx = 1;
    items.forEach(function (it) {
      mx = Math.max(mx, it.v, it.c || 0);
    });
    var every = Math.ceil(n / 6),
      mi = -1,
      mv = -1;
    items.forEach(function (it, i) {
      if (it.v > mv) {
        mv = it.v;
        mi = i;
      }
    });
    var g =
      '<line x1="6" x2="' + (W - 6) + '" y1="' + base + '" y2="' + base + '" stroke="' + INK + '" stroke-width="2"/>';
    items.forEach(function (it, i) {
      var x = x0 + i * (bw + gap),
        hh = (it.v / mx) * (base - top),
        y = base - hh;
      if (it.empty)
        g +=
          '<rect data-bar="empty" x="' +
          x.toFixed(1) +
          '" y="' +
          (base - 8) +
          '" width="' +
          bw.toFixed(1) +
          '" height="8" fill="none" stroke="#7d6a58" stroke-width="1.5" stroke-dasharray="3 3"/>';
      else {
        if (it.c) {
          var ch = (it.c / mx) * (base - top);
          g +=
            '<rect data-bar="plan" x="' +
            x.toFixed(1) +
            '" y="' +
            (base - ch).toFixed(1) +
            '" width="' +
            bw.toFixed(1) +
            '" height="' +
            ch.toFixed(1) +
            '" fill="none" stroke="' +
            INK +
            '" stroke-width="1.5" stroke-dasharray="3 2"/>';
        }
        if (it.v > 0)
          g +=
            '<rect data-bar="val" x="' +
            x.toFixed(1) +
            '" y="' +
            y.toFixed(1) +
            '" width="' +
            bw.toFixed(1) +
            '" height="' +
            Math.max(hh, 1).toFixed(1) +
            '" fill="' +
            (fill || '#f8d96a') +
            '" stroke="' +
            INK +
            '" stroke-width="2"/>';
        if (n <= 13 || i === mi || i === n - 1)
          g +=
            '<text x="' +
            (x + bw / 2).toFixed(1) +
            '" y="' +
            (Math.min(y, base - ((it.c || 0) / mx) * (base - top)) - 5).toFixed(1) +
            '" text-anchor="middle" font-size="12" font-weight="700">' +
            esc(it.t) +
            '</text>';
      }
      if (i % every === 0 || i === n - 1)
        g +=
          '<text x="' +
          (x + bw / 2).toFixed(1) +
          '" y="' +
          (base + 18) +
          '" text-anchor="middle" font-size="12">' +
          esc(it.l) +
          '</text>';
    });
    return svgHead('chart bars', W + ' ' + H, title, desc) + g + '</svg>';
  }
  function heat(days, cols) {
    var W = 300,
      lp = 16,
      cs = Math.min(18, Math.floor((W - lp - 4) / cols)),
      H = 6 + 7 * cs + 4,
      g = '',
      r,
      c;
    ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'].forEach(function (w, i) {
      g +=
        '<text x="8" y="' +
        (6 + i * cs + cs * 0.72).toFixed(1) +
        '" text-anchor="middle" font-size="' +
        Math.min(11, cs) +
        '" fill="#6b5546" style="fill:#6b5546">' +
        w +
        '</text>';
    });
    days.forEach(function (x, i) {
      c = Math.floor(i / 7);
      r = i % 7;
      var px = lp + c * cs,
        py = 6 + r * cs;
      g +=
        '<rect data-d="' +
        x.d +
        '" data-l="' +
        x.lvl +
        '" class="hc' +
        (x.future ? ' f' : ' l' + x.lvl) +
        '" x="' +
        (px + 1) +
        '" y="' +
        py +
        '" width="' +
        (cs - 2) +
        '" height="' +
        (cs - 2) +
        '" rx="2"/>';
      if (x.w || x.r || x.a)
        g +=
          '<circle data-done class="hd" cx="' +
          (px + cs / 2).toFixed(1) +
          '" cy="' +
          (py + (cs - 2) / 2).toFixed(1) +
          '" r="' +
          Math.max(1.6, cs * 0.17).toFixed(1) +
          '"/>';
    });
    return { g: g, W: W, H: H };
  }

  function emptyBox(msg, btn) {
    return '<div class="card"><div class="empty" role="status">' + esc(msg) + '</div>' + btn + '</div>';
  }
  function btnWeight() {
    return (
      '<button class="btn ghost sm" style="width:100%" data-a="sheet" data-t="weight">' +
      ic('scale', 20, INK, 2) +
      ' Registrar peso</button>'
    );
  }
  function btnHoje() {
    return '<button class="btn ghost sm" style="width:100%" data-a="nav" data-v="hoje">Ir para Hoje</button>';
  }
  function trend(sign, v, unit, d) {
    return (v < 0 ? '−' : v > 0 ? '+' : '') + num(Math.abs(v), d == null ? 1 : d) + ' ' + unit;
  }

  function progSeg(cur) {
    var tabs = [
      ['resumo', 'Resumo'],
      ['corpo', 'Corpo'],
      ['forca', 'Força'],
      ['rotina', 'Rotina'],
    ];
    return (
      '<div class="seg four" role="group" aria-label="Seções do progresso">' +
      tabs
        .map(function (t) {
          return (
            '<button class="' +
            (cur === t[0] ? 'on' : '') +
            '" data-a="ptab2" data-k="' +
            t[0] +
            '" aria-pressed="' +
            (cur === t[0]) +
            '">' +
            t[1] +
            '</button>'
          );
        })
        .join('') +
      '</div>'
    );
  }
  function perSeg(cur) {
    var ps = [
      ['4s', '4 sem'],
      ['3m', '3 meses'],
      ['tudo', 'Tudo'],
    ];
    return (
      '<div class="seg" style="margin-top:8px" role="group" aria-label="Período">' +
      ps
        .map(function (t) {
          return (
            '<button class="' +
            (cur === t[0] ? 'on' : '') +
            '" data-a="pper" data-k="' +
            t[0] +
            '" aria-pressed="' +
            (cur === t[0]) +
            '">' +
            t[1] +
            '</button>'
          );
        })
        .join('') +
      '</div>'
    );
  }

  function progResumo(H) {
    var sm = H.summary,
      kgAll = H.body.kg.all,
      h = '';
    h +=
      '<div class="card"><div class="cap">Como estou indo</div><div class="verdict" role="status">' +
      esc(sm.verdict) +
      '</div>';
    sm.highlights.forEach(function (x) {
      h +=
        '<div class="hl"><div class="hlb"><span class="ar" aria-hidden="true">' +
        x.arrow +
        '</span> ' +
        esc(x.big) +
        '</div><div class="hlt"><b>' +
        esc(x.title) +
        '</b><span class="small">' +
        esc(x.ctx) +
        '</span></div></div>';
    });
    h += '</div>';
    var hasAny = kgAll.length > 0 || H.strength.length > 0 || H.run.total > 0;
    if (!sm.highlights.length) {
      var t = '';
      if (kgAll.length < 2)
        t +=
          '<div class="todo"><span>Registrar o peso em 2 dias diferentes</span><button class="btn ghost sm" data-a="sheet" data-t="weight">Registrar peso</button></div>';
      if (!H.strength.length)
        t +=
          '<div class="todo"><span>Marcar as séries de um treino</span><button class="btn ghost sm" data-a="nav" data-v="hoje">Ir para Hoje</button></div>';
      if (!H.run.total && runDays().length)
        t +=
          '<div class="todo"><span>Concluir uma corrida</span><button class="btn ghost sm" data-a="nav" data-v="hoje">Ir para Hoje</button></div>';
      h +=
        '<div class="card"><h2 class="h2" style="margin-bottom:8px">O que registrar</h2>' +
        (t ||
          '<div class="small">Continue registrando: os destaques aparecem com 2 medições separadas por uma semana.</div>') +
        '</div>';
    }
    if (hasAny) {
      var b = H.body,
        st = S.settings,
        rows = [];
      function row(l, a, z, m) {
        rows.push('<tr><th scope="row">' + esc(l) + '</th><td>' + a + '</td><td>' + z + '</td><td>' + m + '</td></tr>');
      }
      var kgL = kgAll.length ? kgAll[kgAll.length - 1].v : null;
      row(
        'Peso',
        num(b.start.kg) + ' kg' + (b.start.kgSrc === 'metas' ? '*' : ''),
        kgL != null ? num(kgL) + ' kg' : '–',
        num(st.wg) + ' kg',
      );
      var bfL = b.bf.last ? b.bf.last.v : null;
      row(
        'Gordura',
        num(b.start.bf) + '%' + (b.start.bfSrc === 'metas' ? '*' : ''),
        bfL != null ? num(bfL) + '%' : '–',
        num(st.bfg) + '%',
      );
      row(
        'Cintura',
        b.start.waist != null ? num(b.start.waist) + ' cm' : '–',
        b.waist.last ? num(b.waist.last.v) + ' cm' : '–',
        '–',
      );
      H.strength
        .filter(function (x) {
          return x.kind === 'kg' && !x.removed;
        })
        .sort(function (a, z) {
          return z.best.v - a.best.v;
        })
        .slice(0, 3)
        .forEach(function (x) {
          row(x.name, num(x.first.v) + ' kg', num(x.last.v) + ' kg', '–');
        });
      if (H.run.longest)
        row('Maior corrida', '–', H.run.longest.km ? num(H.run.longest.km) + ' km' : H.run.longest.min + ' min', '–');
      if (H.run.bestPace) row('Melhor ritmo', '–', num(H.run.bestPace.v, 1) + ' min/km', '–');
      h +=
        '<div class="card"><h2 class="h2" style="margin-bottom:8px">Antes × agora</h2><table class="tbl ba"><thead><tr><th scope="col"><span class="sr-only">Medida</span></th><th scope="col">Início</th><th scope="col">Atual</th><th scope="col">Meta</th></tr></thead><tbody>' +
        rows.join('') +
        '</tbody></table>' +
        (b.start.kgSrc === 'metas' || b.start.bfSrc === 'metas'
          ? '<div class="small">* valor inicial das Metas (ainda sem medição)</div>'
          : '') +
        '</div>';
    }
    return h;
  }

  function progCorpo(H) {
    var b = H.body,
      k = bodySer,
      sr = SER[k],
      s = b[k],
      pts = s.pts,
      h = '',
      st = S.settings;
    var segB =
      '<div class="seg" style="margin-bottom:12px" role="group" aria-label="Medida">' +
      ['kg', 'bf', 'waist']
        .map(function (x) {
          return (
            '<button class="' +
            (k === x ? 'on' : '') +
            '" data-a="bser" data-k="' +
            x +
            '" aria-pressed="' +
            (k === x) +
            '">' +
            SER[x].name +
            '</button>'
          );
        })
        .join('') +
      '</div>';
    h +=
      '<div class="card"><h2 class="h2" style="margin-bottom:8px">Curva de ' +
      sr.name.toLowerCase() +
      ' &amp; metas</h2>' +
      segB;
    var goal = k === 'kg' ? st.wg : k === 'bf' ? st.bfg : null;
    if (!s.all.length) {
      h +=
        '<div class="empty" role="status">' +
        (k === 'kg'
          ? 'Registre seu peso em pelo menos 2 dias diferentes para ver a curva. Gordura e cintura são opcionais no mesmo registro.'
          : 'Sem medição de ' +
            sr.name.toLowerCase() +
            ' ainda. Preencha esse campo ao registrar o peso para ver a curva.') +
        '</div>' +
        btnWeight() +
        '</div>';
      return h;
    }
    var lastD = s.last.d,
      x1 = H.range.to,
      x0 = H.range.from;
    if (pts.length) {
      if (pts[0].d < x0) x0 = pts[0].d;
    } else {
      x0 = F.addDays(x1, -28);
    }
    var proj = null;
    if (k === 'kg' && b.slope !== null && pts.length >= 2) {
      var cur = b.fit !== null ? b.fit : s.last.v,
        wks = F.weeksToGoal(cur, st.wg, b.slope);
      var ext = H.range.per === '4s' ? 14 : H.range.per === '3m' ? 28 : 56;
      var days = wks !== null ? Math.min(ext, Math.round(wks * 7)) : ext;
      proj = { d0: x1, v0: cur, d1: F.addDays(x1, days), v1: cur + (b.slope / 7) * days };
      x1 = F.addDays(x1, ext);
      if (proj.v1 < st.wg) proj.v1 = st.wg;
    }
    if (F.diffDays(x1, x0) < 7) x0 = F.addDays(x1, -7);
    var first = pts[0],
      last = pts[pts.length - 1];
    var dl = pts.length >= 2 ? Math.round((last.v - first.v) * 10) / 10 : null;
    var title = 'Curva de ' + sr.name.toLowerCase() + ' de ' + fmtD(H.range.from) + ' a ' + fmtD(H.range.to);
    var desc = pts.length
      ? pts.length +
        (pts.length === 1 ? ' medição' : ' medições') +
        ', de ' +
        num(first.v) +
        ' a ' +
        num(last.v) +
        ' ' +
        sr.unit +
        (goal != null ? ', meta ' + num(goal) + ' ' + sr.unit : '')
      : 'Sem medições no período';
    var chart = pts.length
      ? lineChart({
          key: k,
          thin: k === 'kg',
          pts: pts,
          x0: x0,
          x1: x1,
          goal: goal,
          proj: proj,
          title: title,
          desc: desc,
          dec: 1,
        })
      : '';
    var sum = !pts.length
      ? 'Nenhuma medição neste período. Escolha um período maior.'
      : dl === null
        ? 'Uma medição no período: ' +
          num(last.v) +
          ' ' +
          sr.unit +
          ' em ' +
          fmtD(last.d) +
          '. Registre em outro dia para ver a curva.'
        : trend(0, dl, sr.unit) +
          ' no período (' +
          fmtD(first.d) +
          ' a ' +
          fmtD(last.d) +
          ')' +
          (k === 'kg' && b.slope !== null ? '; tendência ' + trend(0, b.slope, 'kg/sem', 2) : '') +
          (goal != null && last.v > goal ? '; faltam ' + num(last.v - goal) + ' ' + sr.unit : '');
    if (pts.length)
      h += chartBox(
        chart,
        sum,
        ['Data', sr.name + ' (' + sr.unit + ')'],
        pts.map(function (p) {
          return [fmtD(p.d), num(p.v)];
        }),
      );
    else h += '<div class="small">' + esc(sum) + '</div>';
    var cur2 = s.last.v;
    h +=
      '<div class="grid3 nums3"><div><div class="k">Atual</div><div class="v">' +
      num(cur2) +
      ' ' +
      sr.unit +
      '</div></div><div><div class="k">Meta</div><div class="v">' +
      (goal != null ? num(goal) + ' ' + sr.unit : '–') +
      '</div></div><div><div class="k">Faltam</div><div class="v">' +
      (goal != null ? (cur2 <= goal ? 'META ATINGIDA' : num(cur2 - goal) + ' ' + sr.unit) : '–') +
      '</div></div></div>';
    if (k === 'kg') {
      var cf = b.fit !== null ? b.fit : cur2,
        wk2 = F.weeksToGoal(cf, st.wg, b.slope);
      h +=
        '<div class="small" style="margin-top:8px">Ritmo: ' +
        (cf <= st.wg
          ? 'meta atingida'
          : wk2 !== null
            ? 'chegada em ' + wk2 + (wk2 === 1 ? ' semana' : ' semanas')
            : 'registre mais pesos para estimar') +
        '.</div>';
    }
    if (pts.length < 2)
      h +=
        '<div class="empty" role="status" style="padding:8px 0">' +
        (k === 'kg'
          ? 'Registre seu peso em pelo menos 2 dias diferentes para ver a curva. Gordura e cintura são opcionais no mesmo registro.'
          : 'Registre ' + sr.name.toLowerCase() + ' em pelo menos 2 dias diferentes para ver a curva.') +
        '</div>';
    h +=
      '<button class="btn ghost sm" style="margin-top:12px;width:100%" data-a="sheet" data-t="weight">' +
      ic('scale', 20, INK, 2) +
      ' Registrar peso</button></div>';
    return h;
  }

  function exLine(x) {
    var unit = x.unit;
    return (
      'Melhor ' +
      num(x.best.v) +
      ' ' +
      unit +
      (x.best.extra > 0 ? ' (+' + num(x.best.extra) + ' kg)' : '') +
      (x.delta !== null ? ' • ' + trend(0, x.delta, unit) : '') +
      (x.sessions.length === 1 ? ' • 1 sessão' : '')
    );
  }
  function progForca(H) {
    if (!H.strength.length)
      return emptyBox(
        'Marque as séries de um treino em Hoje. A partir da 2ª sessão do mesmo exercício aparece a evolução.',
        btnHoje(),
      );
    var h =
      '<div class="card"><h2 class="h2" style="margin-bottom:4px">Força por exercício</h2><div class="small" style="margin-bottom:8px">Carga de trabalho: maior carga com o mínimo de repetições do exercício. Toque para ver as sessões.</div>';
    H.strength.forEach(function (x) {
      var pts = x.period.map(function (s) {
        return { d: s.d, v: s.v };
      });
      h +=
        '<button class="exrow" data-a="sheet" data-t="exhist" data-id="' +
        esc(x.id) +
        '" aria-label="' +
        esc(x.name) +
        ': ' +
        esc(exLine(x)) +
        (x.pr ? ' • recorde' : '') +
        '"><span class="exm"><span class="exn">' +
        esc(x.name) +
        (x.removed ? ' <span class="small">(removido)</span>' : '') +
        '</span><span class="exs">' +
        esc(exLine(x)) +
        (x.pr ? ' • <em>PR</em>' : '') +
        '</span></span>' +
        spark(pts, x.name, pts.length + ' sessões no período, última ' + num(x.last.v) + ' ' + x.unit) +
        '</button>';
    });
    return h + '</div>';
  }
  function exDetail(id) {
    var H = F.history(S, { today: today(), per: 'tudo' }),
      x = H.strength.filter(function (y) {
        return y.id === id;
      })[0];
    if (!x)
      return '<h2 class="h2" id="sheet-title">Exercício</h2><p class="small">Sem sessões registradas.</p><button class="btn ghost" data-a="closeSheet">Fechar</button>';
    var pts = x.sessions.map(function (s) {
        return { d: s.d, v: s.v, gap: false };
      }),
      h =
        '<h2 class="h2">' +
        esc(x.name) +
        '</h2><div class="small">' +
        esc(exLine(x)) +
        ' • melhor em ' +
        fmtD(x.best.d) +
        '</div>';
    if (x.sessions.length === 1)
      h += '<div class="small" style="margin:8px 0">1 sessão registrada. A evolução aparece a partir da 2ª.</div>';
    else {
      var x0 = pts[0].d,
        x1 = pts[pts.length - 1].d;
      h +=
        '<div class="chartbox">' +
        lineChart({
          key: 'kg',
          pts: pts,
          x0: x0,
          x1: F.diffDays(x1, x0) < 7 ? F.addDays(x0, 7) : x1,
          goal: null,
          proj: null,
          dec: 1,
          title: 'Evolução de ' + x.name,
          desc: pts.length + ' sessões, de ' + num(pts[0].v) + ' a ' + num(pts[pts.length - 1].v) + ' ' + x.unit,
        }) +
        '</div>';
    }
    h += tblHTML(
      ['Data', 'Melhor (' + x.unit + ')', 'Séries'],
      x.sessions
        .slice()
        .reverse()
        .map(function (s) {
          return [
            fmtD(s.d),
            num(s.v) + (s.extra > 0 ? ' (+' + num(s.extra) + ' kg)' : ''),
            s.sets
              .map(function (t) {
                return t.r + (t.l ? '×' + num(t.l) : '');
              })
              .join(' '),
          ];
        }),
    );
    return h + '<button class="btn ghost" data-a="closeSheet" style="margin-top:12px">Fechar</button>';
  }

  function progRotina(H, map) {
    var weeks = H.weeks,
      h = '',
      any =
        weeks.some(function (w) {
          return w.hasData;
        }) || H.run.total > 0;
    if (!any)
      return emptyBox('Conclua treinos e corridas em Hoje. A primeira semana completa aparece aqui.', btnHoje());
    var pl = 0,
      dn = 0,
      pa = 0;
    weeks.forEach(function (w) {
      pl += w.planned;
      dn += w.done;
      pa += w.partial;
    });
    /* aderência */
    var items = weeks.map(function (w) {
      return {
        l: fmtD(w.start),
        v: w.done,
        c: w.planned,
        t: w.planned ? w.done + '/' + w.planned : '–',
        empty: !w.hasData,
      };
    });
    h += '<div class="card"><h2 class="h2" style="margin-bottom:8px">Treinos por semana</h2>';
    var tline = pl
      ? dn + ' de ' + pl + ' completos' + (pa ? ' (+' + pa + ' parcial)' : '')
      : 'Nenhum treino previsto no período';
    h +=
      '<div class="verdict sm">' +
      esc(tline) +
      '</div>' +
      chartBox(
        barChart(items.slice(-26), 'Treinos completos por semana', tline, '#1f7f8e'),
        'Barra cheia: completos. Contorno tracejado: previstos. Semana sem registro: contorno pontilhado.',
        ['Semana', 'Completos', 'Previstos', 'Parciais'],
        weeks.map(function (w) {
          return [fmtD(w.start), w.hasData ? String(w.done) : 'sem registro', String(w.planned), String(w.partial)];
        }),
      ) +
      '</div>';
    /* mapa */
    var cols = H.days.length / 7,
      hm = heat(H.days, cols),
      doneWhat =
        runDays().length ||
        H.days.some(function (x) {
          return x.r;
        })
          ? 'treino, corrida ou atividade'
          : 'treino ou atividade',
      doneN = H.days.filter(function (x) {
        return x.w || x.r || x.a;
      }).length;
    h +=
      '<div class="card"><h2 class="h2" style="margin-bottom:8px">Mapa de dias</h2><div class="chartbox">' +
      svgHead(
        'heat',
        hm.W + ' ' + hm.H,
        'Mapa de dias',
        cols + ' semanas, ' + doneN + ' dias com ' + doneWhat + ' concluídos',
      ) +
      hm.g +
      '</svg>' +
      '<div class="small">' +
      (H.truncated ? 'Mostrando as últimas 26 semanas. ' : '') +
      'Linhas: segunda a domingo. Cor: XP do dia. Ponto: ' +
      doneWhat +
      ' concluídos (' +
      doneN +
      ' dias).</div>' +
      '<div class="legend" aria-hidden="true"><span class="hc l0"></span> 0 <span class="hc l1"></span><span class="hc l2"></span><span class="hc l3"></span><span class="hc l4"></span> mais XP</div>' +
      '<details class="nums"><summary>Ver números</summary>' +
      tblHTML(
        ['Semana', 'Dias com XP', 'Dias concluídos'],
        weeks.slice(-26).map(function (w) {
          var ds = H.days.filter(function (x) {
            return x.d >= w.start && x.d <= F.addDays(w.start, 6);
          });
          return [
            fmtD(w.start),
            String(
              ds.filter(function (x) {
                return x.xp > 0;
              }).length,
            ),
            String(
              ds.filter(function (x) {
                return x.w || x.r || x.a;
              }).length,
            ),
          ];
        }),
      ) +
      '</details></div>' +
      '<button class="btn ghost sm" style="margin-top:8px;width:100%" data-a="heatMonth">Ver calendário do mês</button></div>';
    /* corrida */
    var R = H.run,
      rItems = weeks.map(function (w) {
        return { l: fmtD(w.start), v: w.runMin, t: String(Math.round(w.runMin)), empty: !w.hasData };
      });
    if (runDays().length || R.total) h += '<div class="card"><h2 class="h2" style="margin-bottom:8px">Corrida</h2>';
    if (!runDays().length && !R.total) {
      /* sem dias de corrida no cronograma: o bloco inteiro some */
    } else if (R.sessions.length) {
      h +=
        '<div class="small" style="margin-bottom:6px">' +
        (R.longest ? 'Maior corrida: ' + (R.longest.km ? num(R.longest.km) + ' km' : R.longest.min + ' min') : '') +
        (R.bestPace ? ' • Melhor ritmo: ' + num(R.bestPace.v, 1) + ' min/km' : ' • Ritmo: registre minutos e km') +
        '</div>' +
        chartBox(
          barChart(
            rItems.slice(-26),
            'Minutos de corrida por semana',
            R.sessions.length + ' corridas no período',
            '#f8d96a',
          ),
          'Minutos de corrida por semana.',
          ['Semana', 'Minutos', 'Km'],
          weeks.map(function (w) {
            return [fmtD(w.start), w.hasData ? num(w.runMin, 0) : 'sem registro', num(w.runKm)];
          }),
        );
    } else
      h += '<div class="empty" role="status">Nenhuma corrida neste período. Conclua a corrida do dia em Hoje.</div>';
    if (R.total)
      h +=
        '<div class="li"><b>Corrida:</b> ' +
        R.total +
        (R.total === 1 ? ' sessão' : ' sessões') +
        (R.km ? ' • ' + num(R.km) + ' km' : '') +
        '</div>';
    if (runDays().length || R.total) h += '</div>';
    /* xp por semana */
    var xItems = weeks.map(function (w) {
      return { l: fmtD(w.start), v: w.xp, t: kfmt(w.xp), empty: !w.hasData };
    });
    h +=
      '<div class="card"><h2 class="h2" style="margin-bottom:8px">XP por semana</h2>' +
      chartBox(
        barChart(xItems.slice(-26), 'XP por semana', 'Total de XP ganho em cada semana', '#f8d96a'),
        'XP ganho em cada semana do período.',
        ['Semana', 'XP'],
        weeks.map(function (w) {
          return [fmtD(w.start), w.hasData ? num(w.xp, 0) : 'sem registro'];
        }),
      ) +
      '</div>';
    /* xp por dia (existente) */
    h +=
      '<div class="card" id="xpdia"><h2 class="h2" style="margin-bottom:12px">XP por dia • ' +
      (progMode === 'semana' ? 'Semana atual' : 'Mês') +
      '</h2><div class="seg" style="margin-bottom:12px"><button class="' +
      (progMode === 'semana' ? 'on' : '') +
      '" data-a="pmode" data-m="semana">Semana</button><button class="' +
      (progMode === 'mes' ? 'on' : '') +
      '" data-a="pmode" data-m="mes">Mês</button></div>';
    if (progMode === 'semana') {
      var wb = weekBars(map);
      h +=
        '<div class="chartbox">' +
        wb.svg +
        '<div class="small" style="margin-top:8px"><span style="display:inline-block;width:12px;height:12px;background:#1f7f8e;border:2px solid ' +
        INK +
        ';vertical-align:-2px"></span> ' +
        (runDays().length ? 'corrida e ' : '') +
        'atividades &nbsp; <span style="display:inline-block;width:12px;height:12px;background:#f8d96a;border:2px solid ' +
        INK +
        ';vertical-align:-2px"></span> treino e hábitos</div><details class="nums"><summary>Ver números</summary>' +
        tblHTML(
          ['Dia', 'XP'],
          wb.vals.map(function (v) {
            return [DOW3[F.wday(v.d)] + ' ' + fmtD(v.d), num(v.t, 0)];
          }),
        ) +
        '</details></div><div class="cap" style="margin-top:8px;color:var(--ink)">MÉDIA: ' +
        num(wb.avg, 0) +
        ' XP/DIA • SEQUÊNCIA: ' +
        F.streak(S, today(), map) +
        ' DIAS ' +
        ic('flame', 14, '#d03a20', 1.8, '#d03a20') +
        '</div>';
    } else h += monthView();
    h += '</div>';
    /* banhos gelados (existente) */
    if (F.habitKeys(S).indexOf('ice') >= 0) {
      var last10 = [],
        i,
        got = 0;
      for (i = 9; i >= 0; i--) {
        var d = F.addDays(today(), -i),
          ok = !!F.habitValues(S, d).ice;
        last10.push(ok);
        if (ok) got++;
      }
      var allIce = 0;
      Object.keys(S.logs).forEach(function (dd) {
        if (S.logs[dd].h && S.logs[dd].h.ice) allIce++;
      });
      h +=
        '<div class="card"><div class="li"><b>Banhos gelados ' +
        ic('snow', 15, '#1f7f8e', 2) +
        ':</b> ' +
        got +
        ' / 10 dias concluídos • ' +
        allIce +
        ' no total</div><div class="dots10">' +
        last10
          .map(function (ok) {
            return (
              '<span class="dot ' + (ok ? '' : 'no') + '">' + (ok ? ic('snow', 18, '#1f7f8e', 2.2) : '') + '</span>'
            );
          })
          .join('') +
        '</div></div>';
    }
    return h;
  }

  function viewProgresso() {
    var map = progTab === 'rotina' ? F.xpMap(S) : null,
      per = progPer || F.defaultPeriod(S, today());
    var H = F.history(S, { today: today(), per: progTab === 'resumo' ? 'tudo' : per });
    var h = '<div class="screen">' + smallHead('PROGRESSO', goalLine()) + progSeg(progTab);
    if (progTab !== 'resumo') h += perSeg(per);
    h += '<div class="pbody" style="margin-top:12px">';
    if (progTab === 'resumo') h += progResumo(H);
    else if (progTab === 'corpo') h += progCorpo(H);
    else if (progTab === 'forca') h += progForca(H);
    else h += progRotina(H, map);
    h += '</div>';
    if (
      progTab === 'rotina' &&
      Object.keys(map).some(function (d) {
        return map[d] > 0;
      })
    )
      h += '<button class="btn ghost" data-a="sheet" data-t="hist">Ver histórico completo</button>';
    return h + '</div>';
  }

  /* ---------- PLANO ---------- */
  function curActs() {
    return S.settings.activities.filter(function (a) {
      return a.on;
    });
  }
  function runDays() {
    return [1, 2, 3, 4, 5, 6, 0].filter(function (d) {
      return S.settings.schedule[d] === 'R';
    });
  }
  function planSummary() {
    var sc = S.settings.schedule,
      f = [0, 1, 2, 3, 4, 5, 6].filter(function (d) {
        return ['A', 'B', 'C'].indexOf(sc[d]) >= 0;
      }).length,
      r = runDays().length,
      p = [];
    if (f) p.push(f + ' FORÇA');
    if (r) p.push(r + ' CORRIDA');
    curActs().forEach(function (a) {
      p.push(esc(a.name));
    });
    return p.length ? p.join(' + ') + ' • ' : '';
  }
  function viewPlano() {
    var st = S.settings,
      wk = F.programWeek(S, today()),
      rw = F.runWeek(S, today()),
      total = st.months * 4.345;
    var hasRun = runDays().length > 0;
    if (!hasRun && planTab === 'R') planTab = 'A';
    var h =
      '<div class="screen">' +
      smallHead('PLANO', planSummary() + st.months + ' MESES', 'SEMANA ' + wk + ' DE ' + Math.round(total));
    h += '<div class="card"><h2 class="h2" style="margin-bottom:12px">Semana</h2><div class="week">';
    [1, 2, 3, 4, 5, 6, 0].forEach(function (dw) {
      var k = st.schedule[dw],
        on = !!k,
        lab = k === 'R' ? 'Co' : k || '–';
      var dayActs = curActs().filter(function (a) {
        return a.days.indexOf(dw) >= 0;
      });
      h +=
        '<button class="wd" data-a="sheet" data-t="dow" data-w="' +
        dw +
        '" aria-label="' +
        DOW[dw] +
        ': ' +
        (k === 'R' ? 'corrida' : k ? 'treino ' + k : 'descanso') +
        dayActs
          .map(function (a) {
            return ', ' + esc(a.name);
          })
          .join('') +
        '"><span class="a">' +
        DOW3[dw] +
        '</span><span class="t ' +
        (on ? 'on' : '') +
        (dw === F.wday(today()) ? ' today' : '') +
        '">' +
        lab +
        '</span><span class="f">' +
        (dayActs.length ? esc(dayActs[0].name.slice(0, 4).toLowerCase()) + (dayActs.length > 1 ? '+' : '') : '') +
        '</span></button>';
    });
    h +=
      '</div><div class="small" style="margin-top:8px">A, B e C: força. ' +
      (runDays().length ? 'Co: corrida. ' : '') +
      'Atividades extras ficam em Ajustes. Toque num dia para mudar.</div></div>';
    h +=
      '<div class="seg"><button class="' +
      (planTab === 'A' ? 'on' : '') +
      '" data-a="ptab" data-k="A">A</button><button class="' +
      (planTab === 'B' ? 'on' : '') +
      '" data-a="ptab" data-k="B">B</button><button class="' +
      (planTab === 'C' ? 'on' : '') +
      '" data-a="ptab" data-k="C">C</button>' +
      (hasRun
        ? '<button class="' + (planTab === 'R' ? 'on' : '') + '" data-a="ptab" data-k="R">Corrida</button>'
        : '') +
      '</div>';
    if (planTab === 'R') {
      h +=
        '<div class="card"><h2 class="h2">Corrida</h2><p class="small" style="margin:4px 0 8px">Dias: ' +
        runDays()
          .map(function (d) {
            return DOW[d];
          })
          .join(', ') +
        (itemOf('run') ? '. Início às ' + fmtTime(itemOf('run').time) : '') +
        '. Quem está voltando começa alternando trote e caminhada e só depois acrescenta os tiros da 2ª corrida da semana.</p><table class="table"><tbody>';
      F.RUN.forEach(function (r) {
        var cur = rw >= r.a && rw <= r.b;
        h +=
          '<tr class="' +
          (cur ? 'cur' : '') +
          '"><td>' +
          (r.b === 999 ? 'Sem. ' + r.a + '+' : 'Sem. ' + r.a + '-' + r.b) +
          '</td><td>' +
          (r.t ? esc(r.t) : '<b>1ª corrida:</b> ' + esc(r.tue) + '<br><b>2ª corrida:</b> ' + esc(r.thu)) +
          '</td></tr>';
      });
      h +=
        '</tbody></table><div class="notebox" style="margin-top:12px">Ritmo de conversa: você consegue falar frases inteiras correndo. Se a canela ou o joelho doerem, troque uma corrida por bicicleta ou elíptico.</div></div>';
    } else {
      var w = S.plan[planTab];
      h +=
        '<div class="card"><div class="row between"><div class="grow"><h2 class="h2">' +
        esc(w.name) +
        '</h2><div class="small">' +
        esc(w.sub) +
        ' • cerca de 50 min</div></div><button class="iconbtn" data-a="sheet" data-t="wname" aria-label="Renomear treino">' +
        ic('pencil', 20) +
        '</button></div><div style="margin-top:8px">';
      w.ex.forEach(function (e, idx) {
        var grp =
          e.g &&
          w.ex.filter(function (o) {
            return o.g === e.g;
          }).length > 1;
        h +=
          '<div class="pex' +
          (grp ? ' ss' : '') +
          '"><span class="o">' +
          esc(e.o) +
          '</span><div><div class="n">' +
          esc(e.n) +
          '</div><div class="small">' +
          e.sets +
          ' × ' +
          (e.min === e.max ? e.min : e.min + '-' + e.max) +
          (e.kind === 'tempo' ? ' s' : '') +
          ' • ' +
          KIND[e.kind] +
          (grp ? ' • superset' : '') +
          '</div></div><a class="iconbtn" href="' +
          F.q(e.q || e.n + ' execução') +
          '" target="_blank" rel="noopener" aria-label="Ver vídeo de ' +
          esc(e.n) +
          '">' +
          ic('play', 18, INK, 2, INK) +
          '</a><button class="iconbtn" data-a="sheet" data-t="ex" data-id="' +
          e.id +
          '" aria-label="Editar ' +
          esc(e.n) +
          '">' +
          ic('pencil', 20) +
          '</button></div>';
      });
      h +=
        '</div><button class="btn ghost" style="margin-top:12px;border-style:dashed;box-shadow:none" data-a="sheet" data-t="exnew">' +
        ic('plus', 20) +
        ' Adicionar exercício</button><div class="small" style="margin-top:12px">Exercícios com o mesmo número de superset (2A e 2B) são feitos em sequência: um, depois o outro, descanso de 1:30 a 2 min.</div></div>';
    }
    return h + '</div>';
  }

  /* ---------- AJUSTES ---------- */
  function viewAjustes() {
    var st = S.settings,
      n = st.notif,
      h =
        '<div class="screen">' +
        smallHead('AJUSTES', 'Lembretes, metas e backup') +
        '<button class="btn ghost" data-a="sheet" data-t="how" data-k="aj">Como funciona</button>';
    var granted = perm === 'granted',
      denied = perm === 'denied',
      unsup = perm === 'unsupported';
    h += '<div class="card"><h2 class="h2" style="margin-bottom:8px">Notificações</h2>';
    h +=
      '<div class="set-row"><div class="grow"><div class="t">Receber lembretes</div><div class="small" style="color:' +
      (granted ? '#3f8f4f' : denied ? '#a82a14' : 'var(--muted)') +
      '">' +
      (unsup
        ? 'Este navegador não suporta notificações'
        : granted
          ? 'Permitido neste aparelho'
          : denied
            ? 'Bloqueado nas configurações do navegador'
            : 'Toque para permitir') +
      '</div></div><button class="switch ' +
      (n.on && granted ? 'on' : '') +
      '" role="switch" aria-checked="' +
      (n.on && granted) +
      '" aria-label="Receber lembretes" data-a="notifMain"><i></i></button></div>';
    n.items.forEach(function (it) {
      if (it.id === 'run' && !runDays().length) return;
      var dl =
        it.id === 'train'
          ? [1, 2, 3, 4, 5, 6, 0].filter(function (d) {
              return ['A', 'B', 'C'].indexOf(S.settings.schedule[d]) >= 0;
            })
          : it.id === 'run'
            ? runDays()
            : it.days;
      var days =
        dl.length === 7
          ? 'Todo dia'
          : dl.length
            ? dl
                .map(function (d) {
                  return DOW3[d];
                })
                .join(', ')
            : 'Nenhum dia';
      h +=
        '<div class="set-row"><button class="grow" style="text-align:left;background:none;border:0;padding:0;min-height:44px" data-a="sheet" data-t="rem" data-id="' +
        it.id +
        '"><div class="t">' +
        esc(it.label) +
        '</div><div class="small">' +
        days +
        ' • ' +
        it.time +
        (it.id === 'train' || it.id === 'run' ? ' • aviso ' + (it.lead || 0) + ' min antes' : '') +
        '</div></button><button class="switch ' +
        (it.on ? 'on' : '') +
        '" role="switch" aria-checked="' +
        it.on +
        '" aria-label="' +
        esc(it.label) +
        '" data-a="remOn" data-id="' +
        it.id +
        '"><i></i></button></div>';
    });
    h +=
      '<div class="row" style="margin-top:12px"><button class="btn ghost sm grow" data-a="testNotif">Testar notificação</button></div>';
    h +=
      '<div class="row" style="margin-top:12px"><button class="btn ghost sm grow" data-a="exportIcs">Exportar lembretes (.ics)</button></div><div class="small" style="margin-top:8px">No iPhone, adicione o app à Tela de Início antes de ativar.' +
      (st.icsAt
        ? ' Último arquivo gerado em ' +
          shortDate(st.icsAt) +
          '/' +
          st.icsAt.slice(0, 4) +
          '; exporte de novo se mudar a rotina.'
        : '') +
      '</div>';
    h +=
      '<div class="notebox" style="margin-top:12px">Os lembretes aparecem só com o app aberto ou aberto há pouco. Para ser avisado com o app fechado, importe o arquivo de calendário (.ics) no celular.</div></div>';
    h +=
      '<div class="card"><h2 class="h2" style="margin-bottom:8px">Atividades</h2><p class="small" style="margin:0 0 8px">Natação, futebol, yoga ou o que você fizer além do treino. Cada uma tem dias, horário, aviso e XP próprios.</p>';
    if (!st.activities.length) h += '<div class="empty">Nenhuma atividade cadastrada.</div>';
    st.activities.forEach(function (a) {
      var dl =
        a.days.length === 7
          ? 'Todo dia'
          : a.days.length
            ? [1, 2, 3, 4, 5, 6, 0]
                .filter(function (d) {
                  return a.days.indexOf(d) >= 0;
                })
                .map(function (d) {
                  return DOW3[d];
                })
                .join(', ')
            : 'Sem dias fixos';
      h +=
        '<div class="set-row"><button class="grow" style="text-align:left;background:none;border:0;padding:0;min-height:44px" data-a="sheet" data-t="act" data-id="' +
        a.id +
        '"><div class="t">' +
        esc(a.name) +
        '</div><div class="small">' +
        dl +
        (a.time ? ' • ' + a.time : '') +
        (a.remind.on && a.time ? ' • aviso ' + a.remind.lead + ' min' : '') +
        ' • ' +
        a.xp +
        ' XP</div></button><button class="switch ' +
        (a.on ? 'on' : '') +
        '" role="switch" aria-checked="' +
        a.on +
        '" aria-label="' +
        esc(a.name) +
        '" data-a="actPause" data-id="' +
        a.id +
        '"><i></i></button></div>';
    });
    h +=
      '<button class="btn ghost sm" style="margin-top:12px;width:100%" data-a="actNew">' +
      ic('plus', 18) +
      ' Adicionar atividade</button></div>';
    h +=
      '<div class="card"><h2 class="h2" style="margin-bottom:8px">Hábitos</h2><p class="small" style="margin:0 0 8px">Ligue só o que faz sentido para você. Você também pode criar hábitos de sim ou não.</p>';
    st.habitDefs.forEach(function (hd) {
      var nm = esc(hd.type === 'builtin' ? HNAME[hd.id] : hd.name);
      h +=
        '<div class="set-row">' +
        (hd.type === 'builtin'
          ? '<div class="grow"><div class="t">' + nm + '</div></div>'
          : '<button class="grow" style="text-align:left;background:none;border:0;padding:0;min-height:44px" data-a="sheet" data-t="hdef" data-id="' +
            hd.id +
            '"><div class="t">' +
            nm +
            '</div><div class="small">Sim ou não</div></button>') +
        '<button class="switch ' +
        (hd.on ? 'on' : '') +
        '" role="switch" aria-checked="' +
        hd.on +
        '" aria-label="' +
        nm +
        '" data-a="hdefOn" data-id="' +
        hd.id +
        '"><i></i></button></div>';
    });
    h +=
      '<button class="btn ghost sm" style="margin-top:12px;width:100%" data-a="hdefNew">' +
      ic('plus', 18) +
      ' Adicionar hábito</button></div>';
    h +=
      '<div class="card"><h2 class="h2" style="margin-bottom:12px">Metas</h2><div class="gap12"><div class="grid2"><div class="field"><label for="f1">Peso inicial (kg)</label><input id="f1" data-f="s.w0" inputmode="decimal" value="' +
      dec(st.w0) +
      '"></div><div class="field"><label for="f2">Peso meta (kg)</label><input id="f2" data-f="s.wg" inputmode="decimal" value="' +
      dec(st.wg) +
      '"></div></div><div class="grid2"><div class="field"><label for="f3">Gordura inicial (%)</label><input id="f3" data-f="s.bf0" inputmode="decimal" value="' +
      dec(st.bf0) +
      '"></div><div class="field"><label for="f4">Gordura meta (%)</label><input id="f4" data-f="s.bfg" inputmode="decimal" value="' +
      dec(st.bfg) +
      '"></div></div><div class="grid2"><div class="field"><label for="f5">Início</label><input id="f5" type="date" data-f="s.start" value="' +
      st.start +
      '"></div><div class="field"><label for="f6">Duração (meses)</label><input id="f6" data-f="s.months" inputmode="numeric" value="' +
      st.months +
      '"></div></div></div></div>';
    h +=
      '<div class="card"><h2 class="h2" style="margin-bottom:12px">Metas de hábitos por dia</h2><div class="gap12"><div class="grid2"><div class="field"><label for="g1">Água (litros)</label><input id="g1" data-f="h.water" inputmode="decimal" value="' +
      dec(st.habits.water) +
      '"></div><div class="field"><label for="g2">Proteína (g)</label><input id="g2" data-f="h.protein" inputmode="numeric" value="' +
      st.habits.protein +
      '"></div></div><div class="grid2"><div class="field"><label for="g3">Sono (horas)</label><input id="g3" data-f="h.sleep" inputmode="decimal" value="' +
      dec(st.habits.sleep) +
      '"></div><div class="field"><label for="g4">Passos</label><input id="g4" data-f="h.steps" inputmode="numeric" value="' +
      st.habits.steps +
      '"></div></div></div></div>';
    var lb = lsGet(KEY_BKP),
      prevAt = lsGet(KEY_PREV_AT),
      hasPrev = !!lsGet(KEY_PREV),
      hasCorrupt = !!lsGet(KEY_CORRUPT);
    var lbTxt = lb
      ? 'Último backup: ' +
        shortDate(lb) +
        '/' +
        lb.slice(0, 4) +
        (F.diffDays(today(), lb) > 14 ? '. Faz mais de 14 dias, exporte de novo.' : '.')
      : 'Você ainda não exportou nenhum backup.';
    h +=
      '<div class="card"><h2 class="h2" style="margin-bottom:8px">Seus dados</h2><p class="small" style="margin:0 0 8px">Tudo fica só neste aparelho. Exporte um backup de vez em quando, principalmente antes de trocar de celular.</p><p class="small" style="margin:0 0 12px">' +
      lbTxt +
      (persisted === true ? ' Armazenamento protegido pelo navegador.' : '') +
      '</p><div class="grid2"><button class="btn ghost sm" data-a="export">Exportar</button><button class="btn ghost sm" data-a="importPick">Importar</button></div><input type="file" id="imp" accept="application/json,.json" hidden><div class="grid2" style="margin-top:12px"><button class="btn ghost sm" data-a="sheet" data-t="demo">Ver com dados de exemplo</button><button class="btn danger sm" data-a="sheet" data-t="wipe">Apagar tudo</button></div>' +
      '<button class="btn ghost sm" style="margin-top:12px;width:100%" data-a="sheet" data-t="bkptext">Copiar backup como texto</button>' +
      (hasPrev
        ? '<button class="btn ghost sm" style="margin-top:12px;width:100%" data-a="sheet" data-t="restore">Restaurar versão anterior' +
          (prevAt ? ' (' + shortDate(prevAt) + ')' : '') +
          '</button><div class="small" style="margin-top:8px">Guardada automaticamente antes de importar, apagar ou carregar o exemplo.</div>'
        : '') +
      (hasCorrupt
        ? '<button class="btn ghost sm" style="margin-top:12px;width:100%" data-a="corruptDl">Baixar cópia dos dados ilegíveis</button>'
        : '') +
      '</div>';
    if (deferredPrompt) h += '<button class="btn yellow" data-a="install">Instalar o app</button>';
    h += '<div class="small" style="text-align:center">Forja 1.0 • dados guardados no aparelho</div></div>';
    return h;
  }

  /* ---------- sheets ---------- */
  function field(id, label, val, attrs) {
    return (
      '<div class="field"><label for="' +
      id +
      '">' +
      label +
      '</label><input id="' +
      id +
      '" ' +
      (attrs || '') +
      ' value="' +
      esc(val) +
      '"></div>'
    );
  }
  function stepper(id, val, step, label) {
    return (
      '<div class="field"><label for="' +
      id +
      '">' +
      label +
      '</label><div class="step" style="justify-content:space-between"><button type="button" data-a="nudge" data-for="' +
      id +
      '" data-d="-' +
      step +
      '" aria-label="Diminuir ' +
      label.toLowerCase() +
      '">−</button><input id="' +
      id +
      '" inputmode="decimal" value="' +
      dec(val) +
      '" style="text-align:center;max-width:140px"><button type="button" data-a="nudge" data-for="' +
      id +
      '" data-d="' +
      step +
      '" aria-label="Aumentar ' +
      label.toLowerCase() +
      '">+</button></div></div>'
    );
  }
  function readNum(id, thousands) {
    var el = $('#' + id);
    if (!el) return NaN;
    return F.parseNum(el.value, thousands);
  }
  function dowActs(dw) {
    return S.settings.activities
      .map(function (a) {
        return (
          '<div class="set-row"><div class="t" id="dw-' +
          a.id +
          '">' +
          esc(a.name) +
          '</div><button class="switch ' +
          (a.days.indexOf(dw) >= 0 ? 'on' : '') +
          '" role="switch" aria-checked="' +
          (a.days.indexOf(dw) >= 0) +
          '" aria-labelledby="dw-' +
          a.id +
          '" data-a="dowAct" data-w="' +
          dw +
          '" data-id="' +
          a.id +
          '"><i></i></button></div>'
        );
      })
      .join('');
  }
  function extrasHTML() {
    var l = S.logs[date] || {},
      sched = F.actIdsAt(S, date),
      out = '';
    S.settings.activities.forEach(function (a) {
      if (!a.on || sched.indexOf(a.id) >= 0 || (l.acts && l.acts[a.id])) return;
      var inOn = (l.actOn || []).indexOf(a.id) >= 0;
      out +=
        '<button class="btn ghost" data-a="' +
        (inOn ? 'delExtra' : 'addExtra') +
        '" data-id="' +
        a.id +
        '">' +
        (inOn ? 'Tirar ' : 'Adicionar atividade extra: ') +
        esc(a.name) +
        (inOn ? ' de hoje' : '') +
        '</button>';
    });
    return out;
  }
  function actForm(a, id) {
    var ic2 = F.ACT_ICONS.map(function (k) {
      return (
        '<button type="button" role="radio" aria-checked="' +
        (a.icon === k) +
        '" data-a="actIcon" data-i="' +
        k +
        '" aria-label="' +
        ICON_NAME[k] +
        '" style="' +
        (a.icon === k ? 'background:var(--yellow)' : '') +
        '">' +
        actIcon(k) +
        '</button>'
      );
    }).join('');
    var dy = [1, 2, 3, 4, 5, 6, 0]
      .map(function (d) {
        return (
          '<button type="button" data-a="actDay" data-d="' +
          d +
          '" aria-pressed="' +
          (a.days.indexOf(d) >= 0) +
          '" aria-label="' +
          DOW[d] +
          '" style="' +
          (a.days.indexOf(d) >= 0 ? 'background:var(--yellow)' : '') +
          '">' +
          DOW3[d] +
          '</button>'
        );
      })
      .join('');
    function sw(flag, label, on) {
      return (
        '<div class="set-row"><div class="t" id="sw-' +
        flag +
        '">' +
        label +
        '</div><button type="button" class="switch ' +
        (on ? 'on' : '') +
        '" role="switch" aria-checked="' +
        on +
        '" aria-labelledby="sw-' +
        flag +
        '" data-a="actFlag" data-f="' +
        flag +
        '"><i></i></button></div>'
      );
    }
    return (
      '<h2 class="h2">' +
      (id ? 'Editar atividade' : 'Nova atividade') +
      '</h2>' +
      field('an', 'Nome', a.name, 'maxlength="24" autocomplete="off"') +
      '<div class="field"><label id="ai-l">Ícone</label><div class="quick" role="radiogroup" aria-labelledby="ai-l">' +
      ic2 +
      '</div></div>' +
      '<div class="field"><label id="ad-l">Dias</label><div class="quick" role="group" aria-labelledby="ad-l">' +
      dy +
      '</div></div>' +
      '<div class="grid2">' +
      field('at', 'Início', a.time || '', 'type="time"') +
      field('ae', 'Fim (opcional)', a.end || '', 'type="time"') +
      '</div>' +
      '<div class="grid2">' +
      field('al', 'Avisar antes (min)', a.remind.lead, 'inputmode="numeric"') +
      field('ax', 'XP', a.xp, 'inputmode="numeric"') +
      '</div>' +
      sw('remind', 'Avisar no horário', a.remind.on) +
      sw('streak', 'Conta para a sequência', a.streak) +
      '<div class="small">Ao marcar, o XP fica gravado: mudar o valor depois não altera dias já marcados. Atividades novas não quebram a sequência se você perder.</div>' +
      '<div id="acterr" class="small" role="alert" style="color:var(--red-d);min-height:18px"></div>' +
      '<button class="btn" data-a="actSave" data-id="' +
      (id || '') +
      '">Salvar</button>' +
      (id
        ? '<button class="btn danger" data-a="sheet" data-t="actdel" data-id="' + id + '">Remover atividade</button>'
        : '') +
      '<button class="btn ghost" data-a="closeSheet">Cancelar</button>'
    );
  }
  function sheetHTML() {
    var s = sheet,
      h = '';
    if (s.t === 'set') {
      var e = F.currentExercise(S, s.id),
        x = F.exerciseToday(S, e, date),
        cur = x.sets[s.i];
      var kind = e.kind;
      h =
        '<h2 class="h2">' +
        esc(e.n) +
        ' • série ' +
        (s.i + 1) +
        '</h2>' +
        stepper('sr', cur ? cur.r : x.targets[s.i], 1, kind === 'tempo' ? 'Segundos' : 'Repetições') +
        (kind !== 'tempo'
          ? stepper('sl', cur ? cur.l || 0 : x.load, e.step || 2.5, kind === 'kg' ? 'Carga (kg)' : 'Lastro (kg)')
          : '') +
        '<button class="btn" data-a="setSave">Salvar</button><button class="btn danger" data-a="setUndo">Desfazer série</button>';
    } else if (s.t === 'hab') {
      var k = s.k,
        hv = F.habitValues(S, date),
        cfg = S.settings.habits;
      var T = {
        water: [
          'Água',
          'ml',
          hv.water || 0,
          [
            ['-250', -250],
            ['+250', 250],
            ['+500', 500],
            ['+1 L', 1000],
          ],
        ],
        protein: [
          'Proteína',
          'g',
          hv.protein || 0,
          [
            ['-10', -10],
            ['+10', 10],
            ['+25', 25],
            ['+50', 50],
          ],
        ],
        sleep: [
          'Sono',
          'horas',
          hv.sleep || 0,
          [
            ['-0,5', -0.5],
            ['+0,5', 0.5],
            ['+1', 1],
          ],
        ],
        steps: [
          'Passos',
          'passos',
          hv.steps || 0,
          [
            ['-1.000', -1000],
            ['+1.000', 1000],
            ['+2.500', 2500],
          ],
        ],
      }[k];
      var goal = {
        water: num(cfg.water) + ' L',
        protein: cfg.protein + ' g',
        sleep: cfg.sleep + ' h',
        steps: num(cfg.steps, 0),
      }[k];
      h =
        '<h2 class="h2">' +
        T[0] +
        '</h2><div class="small">Meta do dia: ' +
        goal +
        '</div>' +
        field('hv', T[0] + ' (' + T[1] + ')', dec(T[2]), 'inputmode="decimal"') +
        '<div class="quick">' +
        T[3]
          .map(function (q) {
            return '<button data-a="habAdd" data-k="' + k + '" data-d="' + q[1] + '">' + q[0] + '</button>';
          })
          .join('') +
        '</div><button class="btn" data-a="habSave" data-k="' +
        k +
        '">Salvar</button>';
    } else if (s.t === 'weight') {
      var wt =
          S.weights.filter(function (w) {
            return w.d === date;
          })[0] || {},
        lw = S.weights[S.weights.length - 1] || {};
      h =
        '<h2 class="h2">Peso • ' +
        dayLabel(date) +
        '</h2><div class="small">Pese em jejum, depois de ir ao banheiro. Olhe a média da semana, não o dia. Gordura e cintura são opcionais.</div>' +
        '<div class="grid3">' +
        field('wk', 'Peso (kg)', dec(wt.kg || lw.kg), 'inputmode="decimal" placeholder="' + dec(S.settings.w0) + '"') +
        field('wb', 'Gordura (%)', dec(wt.bf || ''), 'inputmode="decimal" placeholder="–"') +
        field('ww', 'Cintura (cm)', dec(wt.waist || ''), 'inputmode="decimal" placeholder="–"') +
        '</div><div id="wterr" class="small" role="alert" style="color:var(--red-d)" hidden></div><button class="btn" data-a="weightSave">Salvar +' +
        F.XP.weigh +
        ' XP</button>' +
        (wt.kg ? '<button class="btn danger" data-a="weightDel">Remover registro</button>' : '');
    } else if (s.t === 'wk') {
      var cur2 = F.workoutFor(S, date);
      function opt(k, lab) {
        return (
          '<button class="btn ' +
          (cur2 === k ? 'yellow' : 'ghost') +
          '" data-a="setWk" data-k="' +
          (k || '') +
          '">' +
          lab +
          '</button>'
        );
      }
      h =
        '<h2 class="h2">Treino de ' +
        dayLabel(date) +
        '</h2>' +
        opt('A', 'A • ' + esc(S.plan.A.sub)) +
        opt('B', 'B • ' + esc(S.plan.B.sub)) +
        opt('C', 'C • ' + esc(S.plan.C.sub)) +
        opt('R', 'Corrida') +
        opt(null, 'Descanso') +
        (cur2 !== 'R' &&
        !(S.logs[date] && S.logs[date].run && (S.logs[date].run.done || S.logs[date].run.min || S.logs[date].run.km))
          ? '<button class="btn ghost" data-a="toggleRun">' +
            (S.logs[date] && S.logs[date].runOn ? 'Tirar a corrida de hoje' : 'Também registrar corrida hoje') +
            '</button>'
          : '') +
        extrasHTML();
    } else if (s.t === 'dow') {
      var dw = s.w,
        k2 = S.settings.schedule[dw];
      function o2(k, lab) {
        return (
          '<button class="btn sm ' +
          (k2 === k ? 'yellow' : 'ghost') +
          '" style="flex:1" data-a="dowSet" data-w="' +
          dw +
          '" data-k="' +
          (k || '') +
          '">' +
          lab +
          '</button>'
        );
      }
      h =
        '<h2 class="h2">' +
        DOW[dw] +
        '</h2><div class="row" style="flex-wrap:wrap">' +
        o2('A', 'A') +
        o2('B', 'B') +
        o2('C', 'C') +
        o2('R', 'Corrida') +
        o2(null, 'Descanso') +
        '</div>' +
        dowActs(dw) +
        '<button class="btn ghost" data-a="closeSheet">Fechar</button>';
    } else if (s.t === 'ex' || s.t === 'exnew') {
      var ex =
        s.t === 'ex'
          ? F.currentExercise(S, s.id)
          : { n: '', o: '', sets: 3, min: 8, max: 12, kind: 'kg', load: 0, g: '', tip: '', q: '' };
      h =
        '<h2 class="h2">' +
        (s.t === 'ex' ? 'Editar exercício' : 'Novo exercício') +
        '</h2>' +
        field('en', 'Nome', ex.n, 'maxlength="60"') +
        '<div class="grid3">' +
        field('eo', 'Ordem', ex.o, 'maxlength="4" placeholder="2A"') +
        field('es', 'Séries', ex.sets, 'inputmode="numeric"') +
        field('eg', 'Superset', ex.g, 'maxlength="2" placeholder="2"') +
        '</div><div class="grid2">' +
        field('emi', 'Repetições (mín.)', ex.min, 'inputmode="numeric"') +
        field('ema', 'Repetições (máx.)', ex.max, 'inputmode="numeric"') +
        '</div><div class="grid2"><div class="field"><label for="ek">Tipo</label><select id="ek"><option value="kg"' +
        (ex.kind === 'kg' ? ' selected' : '') +
        '>Com carga</option><option value="corpo"' +
        (ex.kind === 'corpo' ? ' selected' : '') +
        '>Peso do corpo</option><option value="tempo"' +
        (ex.kind === 'tempo' ? ' selected' : '') +
        '>Por tempo</option></select></div>' +
        field('el', 'Carga inicial (kg)', ex.load, 'inputmode="decimal"') +
        '</div><div class="field"><label for="et">Como fazer</label><textarea id="et">' +
        esc(ex.tip) +
        '</textarea></div><button class="btn" data-a="exSave" data-id="' +
        (s.id || '') +
        '">Salvar</button>' +
        (s.t === 'ex'
          ? '<div class="grid2"><button class="btn ghost sm" data-a="exMove" data-id="' +
            s.id +
            '" data-d="-1">Subir na lista</button><button class="btn ghost sm" data-a="exMove" data-id="' +
            s.id +
            '" data-d="1">Descer na lista</button></div><button class="btn danger" data-a="sheet" data-t="exdel" data-id="' +
            s.id +
            '">Remover exercício</button>'
          : '');
    } else if (s.t === 'exdel') {
      var xe = F.currentExercise(S, s.id);
      h =
        '<h2 class="h2">Remover exercício?</h2><p class="small">' +
        esc(xe ? xe.n : '') +
        ' sai do treino. As séries que você já registrou continuam guardadas no histórico.</p><button class="btn danger" data-a="exDel" data-id="' +
        s.id +
        '">Remover</button><button class="btn ghost" data-a="closeSheet">Cancelar</button>';
    } else if (s.t === 'restore') {
      var pa = lsGet(KEY_PREV_AT);
      var after = ' Os dados de agora ficam guardados no lugar, então dá para desfazer.';
      if (S.settings.demo)
        after =
          ' Os dados de exemplo são descartados.' +
          (hasData(realState())
            ? ' Os seus, de antes do exemplo, ficam guardados no lugar, então dá para desfazer.'
            : '');
      h =
        '<h2 class="h2">Restaurar versão anterior?</h2><p class="small">Volta para a cópia guardada automaticamente' +
        (pa ? ' em ' + shortDate(pa) : '') +
        '.' +
        after +
        '</p><button class="btn" data-a="restoreGo">Restaurar</button><button class="btn ghost" data-a="closeSheet">Cancelar</button>';
    } else if (s.t === 'importErr') {
      h =
        '<h2 class="h2">' +
        esc(s.title || 'Não foi possível importar') +
        '</h2><p class="small">' +
        esc(s.msg) +
        (s.title ? '' : ' Seus dados atuais não foram alterados.') +
        '</p><button class="btn ghost" data-a="closeSheet">Fechar</button>';
    } else if (s.t === 'bkptext') {
      h =
        '<h2 class="h2">' +
        esc(s.title || 'Backup como texto') +
        '</h2><p class="small">Se o download não funcionar, copie o texto abaixo e cole em um arquivo ou em uma nota.</p><div class="field"><label for="bt">Conteúdo</label><textarea id="bt" readonly rows="6">' +
        esc(s.text != null ? s.text : JSON.stringify(S)) +
        '</textarea></div><button class="btn" data-a="copyText">Copiar</button><button class="btn ghost" data-a="closeSheet">Fechar</button>';
    } else if (s.t === 'wname') {
      var w = S.plan[planTab];
      h =
        '<h2 class="h2">Renomear treino</h2>' +
        field('wn', 'Nome', w.name) +
        field('ws', 'Foco', w.sub) +
        '<button class="btn" data-a="wnameSave">Salvar</button>';
    } else if (s.t === 'rem') {
      var it = itemOf(s.id),
        derived = it.id === 'train' || it.id === 'run';
      h =
        '<h2 class="h2">' +
        esc(it.label) +
        '</h2><div class="field"><label for="rt">' +
        (derived ? 'Horário de início' : 'Horário') +
        '</label><input id="rt" type="time" value="' +
        it.time +
        '"></div>' +
        (derived
          ? '<div class="field"><label for="rl">Avisar antes (min)</label><input id="rl" inputmode="numeric" value="' +
            (it.lead || 0) +
            '"></div><div class="small">Os dias vêm do cronograma do Plano.</div>'
          : '<div class="field"><label>Dias</label><div class="quick">' +
            [1, 2, 3, 4, 5, 6, 0]
              .map(function (d) {
                return (
                  '<button type="button" data-a="remDay" data-id="' +
                  it.id +
                  '" data-d="' +
                  d +
                  '" aria-pressed="' +
                  (it.days.indexOf(d) >= 0) +
                  '" style="' +
                  (it.days.indexOf(d) >= 0 ? 'background:var(--yellow)' : '') +
                  '">' +
                  DOW3[d] +
                  '</button>'
                );
              })
              .join('') +
            '</div></div>') +
        '<button class="btn" data-a="remSave" data-id="' +
        it.id +
        '">Salvar</button>';
    } else if (s.t === 'act') {
      var a0 = s.id ? F.activityById(S, s.id) : null;
      h = actForm(
        a0
          ? JSON.parse(JSON.stringify(a0))
          : {
              name: '',
              icon: 'fist',
              days: [],
              time: null,
              end: null,
              remind: { on: false, lead: 30 },
              xp: 150,
              streak: false,
            },
        s.id,
      );
    } else if (s.t === 'actdel') {
      var a1 = F.activityById(S, s.id);
      h =
        '<h2 class="h2">Remover atividade?</h2><p class="small">' +
        esc(a1 ? a1.name : '') +
        ' sai da sua rotina e dos lembretes. O XP já ganho continua valendo e os dias marcados mantêm o nome.</p><button class="btn danger" data-a="actDelGo" data-id="' +
        s.id +
        '">Remover</button><button class="btn ghost" data-a="closeSheet">Cancelar</button>';
    } else if (s.t === 'hdef') {
      var hd = s.id
        ? S.settings.habitDefs.filter(function (x) {
            return x.id === s.id;
          })[0]
        : null;
      h =
        '<h2 class="h2">' +
        (hd ? 'Editar hábito' : 'Novo hábito') +
        '</h2>' +
        field('hn', 'Nome', hd ? hd.name : '', 'maxlength="24" autocomplete="off"') +
        '<div class="small">Hábito de sim ou não: um toque conclui e vale +' +
        F.XP.habit +
        ' XP.</div><div id="hderr" class="small" role="alert" style="color:var(--red-d);min-height:18px"></div><button class="btn" data-a="hdefSave" data-id="' +
        (s.id || '') +
        '">Salvar</button>' +
        (hd
          ? '<button class="btn danger" data-a="sheet" data-t="hdefdel" data-id="' + s.id + '">Apagar hábito</button>'
          : '') +
        '<button class="btn ghost" data-a="closeSheet">Cancelar</button>';
    } else if (s.t === 'hdefdel') {
      var hd2 = S.settings.habitDefs.filter(function (x) {
        return x.id === s.id;
      })[0];
      h =
        '<h2 class="h2">Apagar hábito?</h2><p class="small">' +
        esc(hd2 ? hd2.name : '') +
        ' some de Hoje. O XP dos dias passados continua valendo.</p><button class="btn danger" data-a="hdefDelGo" data-id="' +
        s.id +
        '">Apagar</button><button class="btn ghost" data-a="closeSheet">Cancelar</button>';
    } else if (s.t === 'exhist') {
      h = exDetail(s.id);
    } else if (s.t === 'hist') {
      var dates = F.xpMap(S),
        ks = Object.keys(dates).sort().reverse();
      h = '<h2 class="h2">Histórico completo</h2>';
      if (!ks.length) h += '<div class="empty">Nada registrado ainda.</div>';
      ks.forEach(function (d) {
        var b = F.dayBreakdown(S, d),
          k3 = F.workoutFor(S, d),
          parts = [];
        if (b.sets) parts.push(b.sets + ' séries' + (k3 && k3 !== 'R' ? ' (' + k3 + ')' : ''));
        if (b.run) parts.push('corrida');
        b.acts.forEach(function (a) {
          parts.push(esc(a.n));
        });
        if (b.habits.length) {
          parts.push(b.habits.length + '/' + b.habitTotal + ' hábitos');
          S.settings.habitDefs.forEach(function (hd) {
            if (hd.type === 'bool' && b.habits.indexOf(hd.id) >= 0) parts.push(esc(hd.name));
          });
        }
        if (b.weigh) {
          var wv = S.weights.filter(function (w) {
            return w.d === d;
          })[0];
          parts.push(num(wv.kg) + ' kg');
        }
        h +=
          '<button class="hab" style="grid-template-columns:1fr auto" data-a="pickDay" data-d="' +
          d +
          '"><div><div class="n">' +
          dayLabel(d) +
          '</div><div class="small">' +
          (parts.join(' • ') || 'sem registro') +
          '</div></div><span class="chip y">+' +
          num(b.total, 0) +
          ' XP</span></button>';
      });
      h += '<button class="btn ghost" data-a="closeSheet">Fechar</button>';
    } else if (s.t === 'how') {
      var tot = totalNow(),
        lvl = F.levelInfo(tot).level,
        nr = F.nextRank(tot),
        X = F.XP;
      h =
        '<h2 class="h2">Como funciona</h2><p class="small">Patente atual: <b>' +
        F.rankOf(lvl) +
        '</b> (nível ' +
        lvl +
        ').' +
        (nr ? ' Próxima: <b>' + nr.name + '</b> no nível ' + nr.level + ', faltam ' + num(nr.xp, 0) + ' XP.' : '') +
        '</p>' +
        tblHTML(
          ['Ação', 'XP'],
          [
            ['Série concluída', X.set],
            ['Treino completo (bônus)', '+' + X.workout],
            ['Corrida concluída', X.run],
            ['Atividade', 'o XP de cada uma'],
            ['Hábito concluído', X.habit],
            ['Todos os hábitos do dia (2 ou mais ativos)', '+' + X.allHabits],
            ['Pesagem', X.weigh],
          ],
        ) +
        '<h3 class="h3">Sequência</h3><p class="small">Conta os dias seguidos com XP. Dia de descanso agendado e o dia de hoje ainda vazio não quebram. Perder uma atividade que não conta para a sequência também não.</p><button class="btn ghost" data-a="closeSheet">Fechar</button>';
    } else if (s.t === 'demo') {
      h =
        '<h2 class="h2">Dados de exemplo</h2><p class="small">Isto substitui o que você registrou por 9 semanas de dados fictícios, só para ver o app cheio. Exporte um backup antes se já tem dados seus.</p><button class="btn" data-a="demoGo">Carregar exemplo</button><button class="btn ghost" data-a="closeSheet">Cancelar</button>';
    } else if (s.t === 'wipe') {
      h =
        '<h2 class="h2">Apagar tudo?</h2><p class="small">Treinos, pesos, hábitos e ajustes saem deste aparelho. Se houver registros, uma cópia fica em Ajustes, Restaurar versão anterior, até a próxima importação, exclusão ou exemplo.</p><button class="btn danger" data-a="wipeGo">Apagar tudo</button><button class="btn ghost" data-a="closeSheet">Cancelar</button>';
    } else if (s.t === 'import') {
      var line = function (x) {
        return (
          x.days +
          (x.days === 1 ? ' dia' : ' dias') +
          ' com registro, ' +
          x.weights +
          (x.weights === 1 ? ' pesagem' : ' pesagens') +
          (x.last ? ', último em ' + shortDate(x.last) + '/' + x.last.slice(0, 4) : '')
        );
      };
      h =
        '<h2 class="h2">Importar backup?</h2><p class="small">O backup substitui o que está neste aparelho.</p><p class="small"><b>Arquivo:</b> ' +
        line(s.file) +
        '.<br><b>Neste aparelho:</b> ' +
        line(s.here) +
        '.</p>' +
        (F.backupLooksOlder(s.file, s.here)
          ? '<div class="notebox" role="alert">Atenção: o arquivo parece ter menos registros, ou mais antigos, que este aparelho.</div>'
          : '') +
        '<button class="btn" data-a="importGo">Importar</button><button class="btn ghost" data-a="closeSheet">Cancelar</button>';
    }
    h = h.replace('<h2 class="h2">', '<h2 class="h2" id="sheet-title">');
    return (
      '<div class="scrim" data-a="scrim"><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-title"><div class="sheethead"><div class="grab"></div><button type="button" class="iconbtn sheetx" data-a="closeSheet" aria-label="Fechar">' +
      ic('x', 22) +
      '</button></div>' +
      h +
      '</div></div>'
    );
  }

  /* ---------- render ---------- */
  var layer = null,
    root = null,
    mini = null;
  var RM = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  var fx = [],
    navFx = false,
    prevBars = {},
    prevCnt = {},
    seenTotal = null,
    seenLevel = null,
    closing = false;

  /* ---- foco: render recria o DOM, então guardamos e devolvemos o foco ---- */
  var FOCUS_ATTRS = ['a', 'id', 'i', 'k', 'v', 'd', 't', 'm', 'w', 'for', 'f'];
  function selFor(el) {
    if (!el || !el.dataset || !el.dataset.a) return el && el.id ? '#' + el.id : null;
    return (
      '[data-a="' +
      el.dataset.a +
      '"]' +
      FOCUS_ATTRS.slice(1)
        .filter(function (a) {
          return el.dataset[a] !== undefined;
        })
        .map(function (a) {
          return '[data-' + a + '="' + el.dataset[a] + '"]';
        })
        .join('')
    );
  }
  function captureFocus() {
    var el = document.activeElement;
    if (!el || el === document.body || !(root.contains(el) || layer.contains(el) || (mini && mini.contains(el))))
      return null;
    return selFor(el);
  }
  function restoreFocus(sel) {
    if (!sel) return false;
    var el = null;
    try {
      el = $(sel, layer) || $(sel, root) || $(sel);
    } catch (e) {}
    if (el && el !== document.activeElement) {
      try {
        el.focus({ preventScroll: true });
      } catch (e) {}
    }
    return !!el;
  }
  function restoreOpener() {
    if (!openerSel) return;
    var sel = openerSel;
    openerSel = null;
    restoreFocus(sel);
  }
  function render() {
    if (view !== 'hoje') bkpShow = null;
    var y = window.scrollY,
      fsel = captureFocus(),
      hadSheet = !!$('.sheet', layer);
    prevBars = {};
    $$('[data-bk]', root).forEach(function (el) {
      prevBars[view + '|' + date + '|' + el.dataset.bk] = el.style.width;
    });
    root.className = (navFx ? 'nav ' : '') + 'nohero';
    root.innerHTML =
      (view === 'hoje'
        ? viewHoje()
        : view === 'progresso'
          ? viewProgresso()
          : view === 'plano'
            ? viewPlano()
            : viewAjustes()) + tabbar();
    layer.innerHTML = sheet ? sheetHTML() : '';
    window.scrollTo(0, y);
    afterRender();
    lockBg(!!sheet || !!$('.levelup'));
    var sh = $('.sheet', layer);
    if (sh) {
      sh.setAttribute('tabindex', '-1');
      if (hadSheet) sh.style.animation = 'none'; // redesenhar o sheet aberto não repete a entrada
      if (!hadSheet) {
        var f1 = sheet && (sheet.t === 'act' || sheet.t === 'hdef') ? $('#an, #hn', sh) : null;
        if (f1) f1.focus({ preventScroll: true });
        else if (!(sheet && (sheet.t === 'hab' || sheet.t === 'weight'))) sh.focus({ preventScroll: true });
      } else restoreFocus(fsel);
    } else if (hadSheet) restoreOpener();
    else restoreFocus(fsel);
  }
  function afterRender() {
    var tn = totalNow(),
      lv = F.levelInfo(tn).level;
    if (seenTotal !== null && tn > seenTotal) fx.push({ sel: '.hero .burst', cls: 'pulse' });
    if (seenLevel !== null && lv !== seenLevel) fx.push({ sel: '.hero .lvl', cls: 'bump' });
    seenTotal = tn;
    seenLevel = lv;
    if (!RM) {
      $$('[data-bk]', root).forEach(function (el) {
        var old = prevBars[view + '|' + date + '|' + el.dataset.bk],
          nw = el.style.width;
        if (old !== undefined && old !== nw) {
          el.style.transition = 'none';
          el.style.width = old;
          void el.offsetWidth;
          el.style.transition = 'width .7s cubic-bezier(.2,.8,.2,1)';
          el.style.width = nw;
        }
      });
      $$('[data-cnt]', root).forEach(function (el) {
        var key = el.dataset.cnt,
          nv = +el.dataset.v,
          ov = prevCnt[key];
        prevCnt[key] = nv;
        if (ov !== undefined && nv > ov) {
          var t0 = performance.now(),
            dur = 700;
          (function step(t) {
            var p = Math.min(1, (t - t0) / dur),
              e = 1 - Math.pow(1 - p, 3);
            el.textContent = num(Math.round(ov + (nv - ov) * e), 0);
            if (p < 1 && el.isConnected) requestAnimationFrame(step);
            else if (el.isConnected) el.textContent = num(nv, 0);
          })(t0);
        }
      });
      fx.forEach(function (f) {
        $$(f.sel, root).forEach(function (el) {
          el.classList.remove(f.cls);
          void el.offsetWidth;
          el.classList.add(f.cls);
          el.addEventListener('animationend', function h(ev) {
            if (ev.target !== el) return;
            el.classList.remove(f.cls);
            el.removeEventListener('animationend', h);
          });
        });
      });
    }
    fx = [];
    navFx = false;
    updateMini();
    onScroll();
  }
  function updateMini() {
    if (!mini) return;
    var map = F.xpMap(S),
      tot = 0;
    Object.keys(map).forEach(function (d) {
      tot += map[d];
    });
    heroInfo = { L: F.levelInfo(tot), st: F.streak(S, today(), map) };
    var L = heroInfo.L;
    $('.mlv', mini).textContent = 'NV ' + L.level + ' • ' + F.rankOf(L.level);
    $('.mxp', mini).textContent = num(L.cur, 0) + ' / ' + num(L.need, 0);
    $('.mbar i', mini).style.width = Math.max(0, Math.min(100, L.pct * 100)).toFixed(1) + '%';
    $('.mst b', mini).textContent = heroInfo.st;
    $('.mini-in', mini).setAttribute(
      'aria-label',
      'Nível ' +
        L.level +
        ', ' +
        F.rankOf(L.level) +
        ', ' +
        num(L.cur, 0) +
        ' de ' +
        num(L.need, 0) +
        ' XP, sequência de ' +
        heroInfo.st +
        (heroInfo.st === 1 ? ' dia' : ' dias') +
        '. Como funciona',
    );
  }
  function onScroll() {
    var h = $('.hero', root);
    if (mini) mini.classList.add('show');
  }
  function confetti(n) {
    if (RM) return;
    var cols = ['#d03a20', '#f8d96a', '#1f7f8e', '#3f8f4f', '#6f5bd0'],
      box = document.createElement('div');
    box.className = 'confetti';
    for (var i = 0; i < n; i++) {
      var q = document.createElement('i'),
        a = Math.random() * Math.PI * 2,
        dist = 90 + Math.random() * 140;
      q.style.setProperty('--dx', (Math.cos(a) * dist).toFixed(0) + 'px');
      q.style.setProperty('--dy', (Math.sin(a) * dist - 50).toFixed(0) + 'px');
      q.style.setProperty('--r', Math.round(Math.random() * 540 - 270) + 'deg');
      q.style.background = cols[i % cols.length];
      q.style.animationDelay = (Math.random() * 0.08).toFixed(2) + 's';
      box.appendChild(q);
    }
    document.body.appendChild(box);
    setTimeout(function () {
      box.remove();
    }, 1400);
  }
  function announce(txt) {
    var lv = $('#live');
    if (lv) {
      lv.textContent = '';
      setTimeout(function () {
        lv.textContent = txt;
      }, 30);
    }
  }
  function popText(txt) {
    announce(txt);
    var p = document.createElement('div');
    p.className = 'pop';
    p.setAttribute('aria-hidden', 'true');
    p.textContent = txt;
    document.body.appendChild(p);
    setTimeout(function () {
      p.remove();
    }, 1000);
  }
  function levelUp(l) {
    var o = document.createElement('div');
    o.className = 'levelup';
    o.innerHTML =
      '<div class="box" role="alertdialog" aria-label="Novo nível"><div class="cap" style="color:var(--ink)">SUBIU DE NÍVEL</div><div class="big">NÍVEL ' +
      l +
      '</div><div class="h3" style="margin:8px 0 16px">' +
      F.rankOf(l) +
      '</div><button class="btn" data-a="lvlClose">Continuar</button></div>';
    document.body.appendChild(o);
    confetti(30);
    announce('Subiu de nível. Nível ' + l + ', ' + F.rankOf(l) + '.');
    lvSel = captureFocus();
    lockBg(true);
    var b = $('button', o);
    if (b) b.focus();
  }
  function lockBg(on) {
    ['app', 'mini'].forEach(function (id) {
      var el = document.getElementById(id);
      if (!el) return;
      if (on) el.setAttribute('inert', '');
      else el.removeAttribute('inert');
    });
  }
  function closeLevelUp(el) {
    var o = el.closest('.levelup');
    if (o) o.remove();
    if (!sheet) lockBg(false);
    var sel = lvSel;
    lvSel = null;
    restoreFocus(sel);
  }
  /* Dias passados guardam o retrato das metas da época; hoje e o futuro sempre usam as metas atuais. */
  function stampDate(d) {
    var l = S.logs[d];
    if (!l) return;
    if (d < today()) F.stampDay(S, d);
    else delete l.snap;
  }
  /* aplica uma mudança, salva, anima XP e nível */
  function commit(fn, opts) {
    var before = totalNow(),
      lb = F.levelInfo(before).level,
      b0 = F.dayBreakdown(S, date),
      c0 = b0.complete,
      a0 = b0.allHabits;
    fn();
    stampDate(date);
    save();
    var after = totalNow(),
      la = F.levelInfo(after).level,
      b1 = F.dayBreakdown(S, date);
    render();
    if (!(opts && opts.quiet)) {
      if ((!c0 && b1.complete) || (!a0 && b1.allHabits)) confetti(20);
      if (after > before) popText('+' + num(after - before, 0) + ' XP');
      if (la > lb)
        setTimeout(function () {
          levelUp(la);
        }, 350);
    }
  }
  function closeSheet() {
    var sc = $('.scrim', layer);
    if (sc && !RM && !closing) {
      closing = true;
      sc.classList.add('out');
      setTimeout(function () {
        closing = false;
        sheet = null;
        render();
        if (pendingRoll) checkDay();
      }, 170);
    } else if (!closing) {
      sheet = null;
      render();
      if (pendingRoll) checkDay();
    }
  }
  /* Virada de dia com o app aberto: se o usuário via "hoje", acompanha; se foi para outro dia de propósito, mantém. */
  function checkDay() {
    var t = today();
    if (t === lastToday) return;
    if (sheet) {
      pendingRoll = true;
      return;
    }
    var was = date === lastToday;
    lastToday = t;
    pendingRoll = false;
    F.freeze(S, t);
    save();
    if (was) date = t;
    bkpShow = null;
    navFx = false;
    render();
  }

  /* ---------- ações ---------- */
  document.addEventListener('change', function (ev) {
    var t = ev.target;
    if (!t || t.id !== 'at' || !t.value || !layer || !layer.contains(t)) return;
    var sw2 = layer.querySelector('[data-f="remind"]');
    if (
      sw2 &&
      !sw2.classList.contains('on') &&
      !sw2.dataset.touched &&
      !layer.querySelector('[data-a="actSave"]').dataset.id
    ) {
      sw2.classList.add('on');
      sw2.setAttribute('aria-checked', 'true');
    }
  });
  var A = {
    nav: function (el) {
      if (view !== el.dataset.v) navFx = true;
      view = el.dataset.v;
      bkpShow = null;
      sheet = null;
      window.scrollTo(0, 0);
      render();
    },
    day: function (el) {
      var d = F.addDays(date, +el.dataset.d);
      if (d > today()) return;
      date = d;
      navFx = true;
      render();
    },
    goHabits: function () {
      // rola até o cartão, deixando o título abaixo do cabeçalho fixo
      var c = $('#habitos');
      if (!c) return;
      window.scrollTo({
        top: c.getBoundingClientRect().top + window.scrollY - ((mini && mini.offsetHeight) || 44) - 8,
        behavior: RM ? 'auto' : 'smooth',
      });
    },
    goToday: function () {
      date = today();
      navFx = true;
      render();
    },
    pickDay: function (el) {
      if (el.dataset.d > today()) return;
      date = el.dataset.d;
      view = 'hoje';
      navFx = true;
      sheet = null;
      window.scrollTo(0, 0);
      render();
    },
    toggleEx: function (el) {
      var k = date + el.dataset.id;
      openOv[k] = !openOv[k];
      if (openOv[k]) fx = [{ sel: '.ex[data-id="' + el.dataset.id + '"]', cls: 'opening' }];
      render();
    },
    set: function (el) {
      var id = el.dataset.id,
        i = +el.dataset.i,
        e = F.currentExercise(S, id),
        x = F.exerciseToday(S, e, date);
      if (x.sets[i]) {
        sheet = { t: 'set', id: id, i: i };
        render();
        return;
      }
      fx = [{ sel: '.set[data-id="' + id + '"][data-i="' + i + '"]', cls: 'stamp' }];
      commit(function () {
        var l = logFor(date);
        l.sets = l.sets || {};
        var arr = l.sets[id] || [];
        while (arr.length < e.sets) arr.push(null);
        arr[i] = { r: x.targets[i], l: e.kind === 'tempo' ? 0 : x.load };
        l.sets[id] = arr;
        var xx = F.exerciseToday(S, e, date);
        if (xx.done === e.sets) {
          var key = F.workoutFor(S, date),
            nxt = null;
          if (S.plan[key])
            S.plan[key].ex.forEach(function (o) {
              if (nxt === null && F.exerciseToday(S, o, date).done < o.sets) nxt = o.id;
            });
          openOv[date + id] = false;
          var ne = nxt && F.currentExercise(S, nxt);
          if (ne && !(e.g && ne.g === e.g && openOv[date + nxt] === false)) openOv[date + nxt] = true;
        }
      });
    },
    setSave: function () {
      var s = sheet,
        e = F.currentExercise(S, s.id),
        r = readNum('sr', false),
        l = e.kind === 'tempo' ? 0 : readNum('sl', false);
      if (!(r > 0)) return;
      sheet = null;
      commit(
        function () {
          var lg = logFor(date);
          lg.sets = lg.sets || {};
          var arr = lg.sets[s.id] || [];
          while (arr.length < e.sets) arr.push(null);
          arr[s.i] = { r: r, l: isNaN(l) ? 0 : l };
          lg.sets[s.id] = arr;
        },
        { quiet: true },
      );
    },
    setUndo: function () {
      var s = sheet;
      sheet = null;
      commit(function () {
        var lg = logFor(date);
        if (lg.sets && lg.sets[s.id]) lg.sets[s.id][s.i] = null;
      });
    },
    load: function (el) {
      var id = el.dataset.id,
        e = F.currentExercise(S, id),
        x = F.exerciseToday(S, e, date),
        nl = Math.max(0, Math.round((x.load + +el.dataset.d) * 10) / 10);
      commit(
        function () {
          var l = logFor(date);
          l.loads = l.loads || {};
          l.loads[id] = nl;
          /* séries já feitas hoje com a carga antiga acompanham a nova (as editadas à mão ficam como estão) */
          if (e.kind !== 'tempo' && l.sets && l.sets[id])
            l.sets[id].forEach(function (st) {
              if (st && (st.l || 0) === x.load) st.l = nl;
            });
        },
        { quiet: true },
      );
    },
    applySug: function (el) {
      var id = el.dataset.id,
        e = F.currentExercise(S, id),
        x = F.exerciseToday(S, e, date);
      commit(
        function () {
          var l = logFor(date);
          l.loads = l.loads || {};
          l.loads[id] = x.suggestion.load;
        },
        { quiet: true },
      );
    },
    runDone: function () {
      fx = [{ sel: '[data-a="runDone"]', cls: 'stamp' }];
      commit(function () {
        var l = logFor(date);
        l.run = l.run || {};
        l.run.done = !l.run.done;
      });
    },
    habDone: function (el) {
      var k = el.dataset.k,
        c = S.settings.habits,
        tgt = { water: c.water * 1000, protein: c.protein, sleep: c.sleep, steps: c.steps }[k];
      fx = [
        { sel: '.hdone[data-k="' + k + '"]', cls: 'stamp' },
        { sel: '.hrow[data-k="' + k + '"]', cls: 'flash' },
      ];
      commit(function () {
        var l = logFor(date);
        l.h = l.h || {};
        l.hp = l.hp || {};
        if (k === 'ice' || /^h_/.test(k)) {
          l.h[k] = !l.h[k];
          return;
        }
        if (F.habitDone(S, date, k)) {
          l.h[k] = l.hp[k] != null ? l.hp[k] : 0;
          delete l.hp[k];
        } else {
          l.hp[k] = l.h[k] || 0;
          l.h[k] = tgt;
        }
      });
    },
    actDone: function (el) {
      var id = el.dataset.k,
        a = F.activityById(S, id);
      fx = [
        { sel: '.hdone[data-k="' + id + '"]', cls: 'stamp' },
        { sel: '.hrow[data-k="' + id + '"]', cls: 'flash' },
      ];
      commit(function () {
        var l = logFor(date);
        l.acts = l.acts || {};
        if (l.acts[id] && l.acts[id].done) delete l.acts[id];
        else if (a) l.acts[id] = { done: true, xp: a.xp, n: a.name };
      });
    },
    addExtra: function (el) {
      sheet = null;
      commit(
        function () {
          var l = logFor(date);
          l.actOn = l.actOn || [];
          if (l.actOn.indexOf(el.dataset.id) < 0) l.actOn.push(el.dataset.id);
        },
        { quiet: true },
      );
    },
    delExtra: function (el) {
      sheet = null;
      commit(
        function () {
          var l = logFor(date);
          l.actOn = (l.actOn || []).filter(function (x) {
            return x !== el.dataset.id;
          });
          if (!l.actOn.length) delete l.actOn;
        },
        { quiet: true },
      );
    },
    sheet: function (el) {
      openerSel = selFor(el);
      sheet = { t: el.dataset.t, k: el.dataset.k, id: el.dataset.id, w: el.dataset.w ? +el.dataset.w : undefined };
      render();
      var f = $('.sheet input');
      if (f && (sheet.t === 'hab' || sheet.t === 'weight')) {
        try {
          f.focus({ preventScroll: true });
          f.select();
        } catch (e) {}
      }
    },
    scrim: function (el, ev) {
      if (ev.target === el) closeSheet();
    },
    closeSheet: closeSheet,
    nudge: function (el) {
      var inp = $('#' + el.dataset.for);
      if (!inp) return;
      var v = F.parseNum(inp.value, false) || 0;
      v = Math.max(0, Math.round((v + +el.dataset.d) * 100) / 100);
      inp.value = dec(v);
    },
    habAdd: function (el) {
      // soma e salva na hora; o sheet continua aberto
      var k = el.dataset.k,
        v = Math.max(0, Math.round(((readNum('hv', k !== 'sleep') || 0) + +el.dataset.d) * 100) / 100);
      commit(function () {
        setHabit(k, v);
      });
      announce('Total: ' + num(v) + ' ' + { water: 'ml', protein: 'g', sleep: 'horas', steps: 'passos' }[k]);
    },
    habSave: function (el) {
      var k = el.dataset.k,
        v = readNum('hv', k !== 'sleep');
      if (isNaN(v)) v = 0;
      sheet = null;
      commit(function () {
        setHabit(k, v);
      });
    },
    weightSave: function () {
      var kg = readNum('wk', false),
        bf = readNum('wb', false),
        wa = readNum('ww', false);
      var bad = [
        ['wk', 'kg', kg, 'Peso', true],
        ['wb', 'bf', bf, 'Gordura', false],
        ['ww', 'waist', wa, 'Cintura', false],
      ].filter(function (c) {
        return (c[4] || $('#' + c[0]).value.trim()) && !F.inRange(c[1], c[2]);
      })[0];
      if (bad) {
        var err = $('#wterr', layer),
          r = F.RANGE[bad[1]];
        err.textContent = bad[3] + ': digite um número de ' + num(r[0]) + ' a ' + num(r[1]) + '.';
        err.hidden = false;
        $('#' + bad[0]).focus();
        return;
      }
      sheet = null;
      commit(function () {
        S.weights = S.weights.filter(function (w) {
          return w.d !== date;
        });
        var o = { d: date, kg: Math.round(kg * 10) / 10 };
        if (!isNaN(bf)) o.bf = bf;
        if (!isNaN(wa)) o.waist = wa;
        S.weights.push(o);
        S.weights.sort(function (a, b) {
          return a.d < b.d ? -1 : 1;
        });
      });
    },
    weightDel: function () {
      sheet = null;
      commit(function () {
        S.weights = S.weights.filter(function (w) {
          return w.d !== date;
        });
      });
    },
    setWk: function (el) {
      var k = el.dataset.k || null;
      sheet = null;
      commit(function () {
        logFor(date).wk = k;
      });
    },
    toggleRun: function () {
      sheet = null;
      commit(
        function () {
          var l = logFor(date);
          if (l.runOn) delete l.runOn;
          else l.runOn = true;
        },
        { quiet: true },
      );
    },
    ptab2: function (el) {
      progTab = el.dataset.k;
      render();
    },
    pper: function (el) {
      progPer = el.dataset.k;
      render();
    },
    bser: function (el) {
      bodySer = el.dataset.k;
      render();
    },
    heatMonth: function () {
      progMode = 'mes';
      render();
      var c = $('#xpdia');
      if (c && c.scrollIntoView) c.scrollIntoView({ block: 'start', behavior: RM ? 'auto' : 'smooth' });
    },
    pmode: function (el) {
      progMode = el.dataset.m;
      render();
    },
    month: function (el) {
      progMonth = el.dataset.m;
      render();
    },
    ptab: function (el) {
      planTab = el.dataset.k;
      render();
    },
    dowSet: function (el) {
      var w = el.dataset.w,
        k = el.dataset.k || null;
      F.editSchedule(S, today(), function () {
        S.settings.schedule[w] = k;
      });
      save();
      render();
    },
    dowAct: function (el) {
      var w = +el.dataset.w,
        a = F.activityById(S, el.dataset.id);
      if (!a) return;
      F.editSchedule(S, today(), function () {
        var i = a.days.indexOf(w);
        if (i >= 0) a.days.splice(i, 1);
        else a.days.push(w);
        a.days.sort(function (x, y) {
          return x - y;
        });
      });
      save();
      render();
    },
    actNew: function () {
      if (S.settings.activities.length >= F.LIMITS.acts) {
        sheet = {
          t: 'importErr',
          title: 'Limite de atividades',
          msg: 'Você pode ter até ' + F.LIMITS.acts + ' atividades. Remova ou pause uma para criar outra.',
        };
        openerSel = '[data-a="actNew"]';
        render();
        return;
      }
      openerSel = '[data-a="actNew"]';
      sheet = { t: 'act' };
      render();
    },
    actPause: function (el) {
      var a = F.activityById(S, el.dataset.id);
      if (!a) return;
      F.editSchedule(S, today(), function () {
        a.on = !a.on;
      });
      save();
      render();
    },
    actIcon: function (el) {
      $$('[data-a="actIcon"]', layer).forEach(function (b) {
        var on = b === el;
        b.setAttribute('aria-checked', on);
        b.style.background = on ? 'var(--yellow)' : '';
      });
    },
    actDay: function (el) {
      var on = el.getAttribute('aria-pressed') !== 'true';
      el.setAttribute('aria-pressed', on);
      el.style.background = on ? 'var(--yellow)' : '';
    },
    actFlag: function (el) {
      el.dataset.touched = '1';
      var on = !el.classList.contains('on');
      el.classList.toggle('on', on);
      el.setAttribute('aria-checked', on);
    },
    actSave: function (el) {
      var id = el.dataset.id,
        err = $('#acterr', layer),
        name = ($('#an').value || '').trim();
      function fail(m) {
        if (err) err.textContent = m;
        announce(m);
        var f = $('#an');
        if (f && !name) f.focus();
      }
      if (!name) return fail('Digite um nome para a atividade.');
      var ib = $('[data-a="actIcon"][aria-checked="true"]', layer),
        icon = ib ? ib.dataset.i : 'check';
      var days = $$('[data-a="actDay"][aria-pressed="true"]', layer)
        .map(function (b) {
          return +b.dataset.d;
        })
        .sort(function (x, y) {
          return x - y;
        });
      var time = $('#at').value || null,
        end = $('#ae').value || null;
      var lead = Math.round(F.parseNum($('#al').value, true)),
        xp = Math.round(F.parseNum($('#ax').value, true));
      if (isNaN(lead)) lead = 0;
      if (isNaN(xp)) xp = 0;
      lead = Math.max(0, Math.min(180, lead));
      xp = Math.max(0, Math.min(1000, xp));
      var rem = $('[data-f="remind"]', layer).classList.contains('on'),
        streak = $('[data-f="streak"]', layer).classList.contains('on');
      if (rem && !time) {
        var tf = $('#at');
        if (tf) tf.focus();
        return fail('Para receber aviso, preencha o horário de início (ou desligue o aviso).');
      }
      var o = {
        name: name.slice(0, 24),
        icon: icon,
        days: days,
        time: time,
        end: end,
        remind: { on: rem, lead: lead },
        xp: xp,
        streak: streak,
        on: true,
      };
      F.editSchedule(S, today(), function () {
        if (id) {
          var a = F.activityById(S, id);
          if (a) {
            o.on = a.on;
            o.id = a.id;
            Object.keys(o).forEach(function (k) {
              a[k] = o[k];
            });
          }
        } else {
          o.id = 'a' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36);
          S.settings.activities.push(o);
        }
      });
      sheet = null;
      save();
      announce('Atividade salva.');
      render();
    },
    actDelGo: function (el) {
      F.editSchedule(S, today(), function () {
        S.settings.activities = S.settings.activities.filter(function (a) {
          return a.id !== el.dataset.id;
        });
      });
      sheet = null;
      openerSel = null;
      save();
      announce('Atividade removida.');
      render();
    },
    hdefOn: function (el) {
      var hd = S.settings.habitDefs.filter(function (x) {
        return x.id === el.dataset.id;
      })[0];
      if (!hd) return;
      if (!hd.on && F.habitKeys(S).length >= F.LIMITS.habits) {
        sheet = {
          t: 'importErr',
          title: 'Limite de hábitos',
          msg: 'Você pode ter até ' + F.LIMITS.habits + ' hábitos ligados.',
        };
        render();
        return;
      }
      commit(
        function () {
          hd.on = !hd.on;
        },
        { quiet: true },
      );
    },
    hdefNew: function () {
      if (F.habitKeys(S).length >= F.LIMITS.habits) {
        sheet = {
          t: 'importErr',
          title: 'Limite de hábitos',
          msg: 'Você pode ter até ' + F.LIMITS.habits + ' hábitos ligados.',
        };
        openerSel = '[data-a="hdefNew"]';
        render();
        return;
      }
      openerSel = '[data-a="hdefNew"]';
      sheet = { t: 'hdef' };
      render();
    },
    hdefSave: function (el) {
      var name = ($('#hn').value || '').trim().slice(0, 24),
        err = $('#hderr', layer);
      if (!name) {
        if (err) err.textContent = 'Digite um nome para o hábito.';
        announce('Digite um nome para o hábito.');
        return;
      }
      var id = el.dataset.id;
      if (id) {
        var hd = S.settings.habitDefs.filter(function (x) {
          return x.id === id;
        })[0];
        if (hd) hd.name = name;
      } else
        S.settings.habitDefs.push({
          id: 'h_' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36),
          name: name,
          type: 'bool',
          on: true,
        });
      sheet = null;
      save();
      render();
    },
    hdefDelGo: function (el) {
      var id = el.dataset.id;
      S.settings.habitDefs = S.settings.habitDefs.filter(function (x) {
        return x.id !== id;
      });
      Object.keys(S.logs).forEach(function (d) {
        if (S.logs[d].h && d >= today()) delete S.logs[d].h[id];
      });
      sheet = null;
      openerSel = null;
      save();
      render();
    },
    exSave: function (el) {
      var name = ($('#en').value || '').trim();
      if (!name) return;
      var o = {
        n: name,
        o: ($('#eo').value || '').trim(),
        sets: Math.max(1, Math.min(10, parseInt($('#es').value, 10) || 3)),
        g: ($('#eg').value || '').trim(),
        min: Math.max(1, parseInt($('#emi').value, 10) || 8),
        max: Math.max(1, parseInt($('#ema').value, 10) || 12),
        kind: $('#ek').value,
        load: Math.max(0, readNum('el', false) || 0),
        tip: $('#et').value || '',
      };
      if (o.max < o.min) o.max = o.min;
      var w = S.plan[planTab],
        id = el.dataset.id;
      if (id) {
        var e = F.currentExercise(S, id);
        Object.assign(e, o, { q: e.n === name ? e.q : '' });
      } else {
        o.id = 'x' + Date.now().toString(36);
        o.step = 2.5;
        o.q = '';
        if (!o.o) o.o = String(w.ex.length + 1);
        w.ex.push(o);
      }
      sheet = null;
      save();
      render();
    },
    exMove: function (el) {
      var w = S.plan[planTab],
        i = w.ex.findIndex(function (e) {
          return e.id === el.dataset.id;
        }),
        j = i + +el.dataset.d;
      if (j < 0 || j >= w.ex.length) return;
      var t = w.ex[i];
      w.ex[i] = w.ex[j];
      w.ex[j] = t;
      save();
      render();
    },
    exDel: function (el) {
      var w = S.plan[planTab];
      var gone = w.ex.filter(function (e) {
        return e.id === el.dataset.id;
      })[0];
      if (gone) F.archiveExercise(S, gone);
      w.ex = w.ex.filter(function (e) {
        return e.id !== el.dataset.id;
      });
      sheet = null;
      save();
      render();
    },
    wnameSave: function () {
      var w = S.plan[planTab];
      w.name = ($('#wn').value || '').trim() || w.name;
      w.sub = ($('#ws').value || '').trim() || w.sub;
      sheet = null;
      save();
      render();
    },
    remOn: function (el) {
      var it = S.settings.notif.items.filter(function (r) {
        return r.id === el.dataset.id;
      })[0];
      it.on = !it.on;
      save();
      render();
      if (it.on && perm !== 'granted') askPerm();
    },
    remDay: function (el) {
      var it = S.settings.notif.items.filter(function (r) {
          return r.id === el.dataset.id;
        })[0],
        d = +el.dataset.d,
        i = it.days.indexOf(d);
      if (i >= 0) it.days.splice(i, 1);
      else it.days.push(d);
      save();
      render();
    },
    remSave: function (el) {
      var it = itemOf(el.dataset.id),
        t = $('#rt').value,
        rl = $('#rl');
      if (/^\d\d:\d\d$/.test(t)) it.time = t;
      if (rl) {
        var lv = Math.round(F.parseNum(rl.value, true));
        it.lead = isNaN(lv) ? 0 : Math.max(0, Math.min(180, lv));
      }
      sheet = null;
      save();
      render();
    },
    notifMain: function () {
      var n = S.settings.notif;
      if (perm === 'unsupported') return;
      if (perm !== 'granted') {
        askPerm(true);
        return;
      }
      n.on = !n.on;
      save();
      render();
    },
    testNotif: function () {
      if (perm !== 'granted') {
        askPerm(false, true);
        return;
      }
      fire('Forja', 'Lembrete de teste: tudo certo por aqui.', 'test');
    },
    export: function () {
      flushSave();
      var text = JSON.stringify(S, null, 1);
      if (download('forja-backup-' + today() + '.json', text, 'application/json')) {
        if (!S.settings.demo) lsSet(KEY_BKP, today());
        bkpShow = null;
        announce('Backup exportado.');
        render();
      } else {
        sheet = { t: 'bkptext', title: 'Backup como texto', text: text };
        render();
      }
    },
    bkpSnooze: function () {
      lsSet(KEY_SNOOZE, today());
      bkpShow = null;
      announce('Aviso de backup adiado por 7 dias.');
      render();
    },
    exportIcs: function () {
      var txt = icsText();
      if (!txt) {
        popText('Ligue um lembrete');
        return;
      }
      announce('Arquivo de lembretes gerado.');
      if (!download('forja-lembretes.ics', txt, 'text/calendar')) {
        sheet = { t: 'bkptext', title: 'Lembretes (.ics)', text: txt };
        render();
      }
    },
    copyText: function () {
      var ta = $('#bt');
      if (!ta) return;
      ta.focus();
      ta.select();
      var done = function (ok) {
        popText(ok ? 'Copiado' : 'Copie à mão');
      };
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(ta.value).then(
            function () {
              done(true);
            },
            function () {
              var ok = false;
              try {
                ok = document.execCommand('copy');
              } catch (e) {}
              done(ok);
            },
          );
          return;
        }
        done(document.execCommand('copy'));
      } catch (e) {
        done(false);
      }
    },
    corruptDl: function () {
      var raw = lsGet(KEY_CORRUPT);
      if (raw == null) return;
      if (!download('forja-dados-ilegiveis-' + today() + '.txt', raw, 'text/plain')) {
        sheet = { t: 'bkptext', title: 'Cópia dos dados ilegíveis', text: raw };
        render();
      }
    },
    importPick: function () {
      var f = $('#imp');
      if (f) f.click();
    },
    importGo: function () {
      var ns;
      try {
        ns = F.migrate(pendingImport, today());
        F.xpMap(ns);
        F.weightSeries(ns);
        F.streak(ns, today());
        F.levelInfo(F.totalXP(ns));
        ns.plan.A.ex.forEach(function (e) {
          F.exerciseToday(ns, e, today());
        });
      } catch (e) {
        pendingImport = null;
        sheet = { t: 'importErr', msg: 'O arquivo tem dados que o app não consegue ler.' };
        render();
        return;
      }
      if (!snapshotPrev()) {
        sheet = { t: 'importErr', msg: 'Não há espaço para guardar uma cópia de segurança antes de importar.' };
        render();
        return;
      }
      pendingImport = null;
      leaveDemo(ns);
      announce('Backup importado.');
    },
    restoreGo: function () {
      var raw = lsGet(KEY_PREV),
        ns;
      try {
        var j = JSON.parse(raw),
          err = F.validate(j);
        if (err) throw new Error(err);
        ns = F.migrate(j, today());
      } catch (e) {
        sheet = { t: 'importErr', msg: 'A cópia anterior não pôde ser lida.' };
        render();
        return;
      }
      if (!snapshotPrev()) {
        sheet = { t: 'importErr', msg: 'Não há espaço para guardar os dados de agora antes de restaurar.' };
        render();
        return;
      }
      leaveDemo(ns);
      announce('Versão anterior restaurada.');
    },
    demoGo: function () {
      /* já no exemplo: .real e prev continuam com os dados de antes */
      if (!S.settings.demo && !(lsSet(KEY_REAL, JSON.stringify(S)) && snapshotPrev())) {
        sheet = {
          t: 'importErr',
          title: 'Não foi possível carregar o exemplo',
          msg: 'Não há espaço para guardar uma cópia de segurança antes de carregar o exemplo.',
        };
        render();
        return;
      }
      var ns = F.seedDemo(today());
      ns.settings.notif.on = false;
      ns.settings.demo = true;
      window.scrollTo(0, 0);
      replaceState(ns); // o aviso do exemplo fica no topo de Hoje
    },
    demoExit: function () {
      var raw = lsGet(KEY_REAL),
        ns;
      try {
        ns = raw ? F.migrate(JSON.parse(raw), today()) : F.defaultState(today());
      } catch (e) {
        sheet = {
          t: 'importErr',
          title: 'Não foi possível voltar',
          msg: 'Os dados guardados antes do exemplo não puderam ser lidos.',
        };
        render();
        return;
      }
      leaveDemo(ns);
      announce('Você voltou aos seus dados.');
    },
    wipeGo: function () {
      if (!snapshotPrev()) {
        sheet = { t: 'importErr', msg: 'Não há espaço para guardar uma cópia de segurança antes de apagar.' };
        render();
        return;
      }
      leaveDemo(F.defaultState(today()));
    },
    install: function () {
      if (!deferredPrompt) return;
      deferredPrompt.prompt();
      deferredPrompt.userChoice.then(function () {
        deferredPrompt = null;
        render();
      });
    },
    lvlClose: function (el) {
      closeLevelUp(el);
    },
  };
  function setHabit(k, v) {
    var l = logFor(date);
    l.h = l.h || {};
    l.h[k] = v;
    if (l.hp) delete l.hp[k];
  }
  var pendingImport = null;
  /* Estado real do aparelho: no exemplo, o de antes dele (sem a cópia, vazio). */
  function realState() {
    if (!S.settings.demo) return S;
    try {
      var raw = lsGet(KEY_REAL);
      if (raw) return F.migrate(JSON.parse(raw), today());
    } catch (e) {}
    return F.defaultState(today());
  }
  function openImport(j) {
    try {
      sheet = { t: 'import', file: F.backupSummary(F.migrate(j, today())), here: F.backupSummary(realState()) };
      pendingImport = j;
    } catch (e) {
      pendingImport = null;
      sheet = { t: 'importErr', msg: 'O arquivo tem dados que o app não consegue ler.' };
    }
    render();
  }
  function replaceState(ns) {
    S = ns;
    dirty = true;
    corrupt = false;
    bkpShow = null;
    sheet = null;
    date = today();
    lastToday = date;
    view = 'hoje';
    openOv = {};
    var ok = flushSave();
    seenTotal = null;
    seenLevel = null;
    render();
    return ok;
  }
  /* Troca o estado e só então descarta os dados guardados de antes do exemplo. */
  function leaveDemo(ns) {
    if (replaceState(ns)) {
      try {
        localStorage.removeItem(KEY_REAL);
      } catch (e) {}
    }
  }
  function download(name, text, mime) {
    try {
      var a = document.createElement('a');
      if (!('download' in a) || typeof Blob === 'undefined' || !window.URL || !URL.createObjectURL) return false;
      var url = URL.createObjectURL(new Blob([text], { type: mime }));
      a.href = url;
      a.download = name;
      a.rel = 'noopener';
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      setTimeout(function () {
        a.remove();
        URL.revokeObjectURL(url);
      }, 30000);
      return true;
    } catch (e) {
      return false;
    }
  }
  /* Lembretes recorrentes para o calendário do celular (tocam com o app fechado). */
  function icsText() {
    var n = new Date(),
      p2 = function (v) {
        return String(v).padStart(2, '0');
      };
    var stamp =
      n.getUTCFullYear() +
      p2(n.getUTCMonth() + 1) +
      p2(n.getUTCDate()) +
      'T' +
      p2(n.getUTCHours()) +
      p2(n.getUTCMinutes()) +
      p2(n.getUTCSeconds()) +
      'Z';
    var seq = (S.settings.icsSeq || 0) + 1,
      txt = F.buildIcs(S, today(), stamp, seq);
    if (txt) {
      S.settings.icsSeq = seq;
      S.settings.icsAt = today();
      save();
    }
    return txt;
  }

  document.addEventListener('click', function (ev) {
    var el = ev.target.closest('[data-a]');
    if (!el) return;
    var fn = A[el.dataset.a];
    if (!fn) return;
    if (el.tagName === 'A' && el.getAttribute('href') === '#') ev.preventDefault();
    fn(el, ev);
  });
  document.addEventListener('change', function (ev) {
    var el = ev.target,
      f = el.dataset && el.dataset.f;
    if (el.id === 'imp' && el.files && el.files[0]) {
      var rd = new FileReader(),
        file = el.files[0];
      rd.onload = function () {
        var j = null,
          err = null;
        try {
          j = JSON.parse(rd.result);
          err = F.validate(j);
        } catch (e) {
          err = 'o arquivo não é um JSON válido.';
        }
        if (err) {
          announce('Arquivo inválido');
          sheet = { t: 'importErr', msg: 'Arquivo inválido: ' + err };
          render();
        } else openImport(j);
      };
      rd.onerror = function () {
        sheet = { t: 'importErr', msg: 'Não foi possível ler o arquivo.' };
        render();
      };
      rd.readAsText(file);
      el.value = '';
      return;
    }
    if (!f) return;
    var v = F.parseNum(el.value, f === 'h.protein' || f === 'h.steps' || f === 'runmin');
    if (f === 'runmin' || f === 'runkm') {
      var l = logFor(date);
      l.run = l.run || {};
      l.run[f === 'runmin' ? 'min' : 'km'] = isNaN(v) ? 0 : v;
      save();
      return;
    }
    var p = f.split('.'),
      key = p[1];
    if (key === 'start') {
      if (/^\d{4}-\d\d-\d\d$/.test(el.value)) S.settings.start = el.value;
      save();
      return;
    }
    var target = p[0] === 's' ? S.settings : p[0] === 'h' ? S.settings.habits : null;
    if (!target) return;
    var card = el.closest('.card'),
      old = $('.ferr', card);
    if (old) old.remove();
    if (!F.inRange(key, v)) {
      // mesmo limite de migrate: senão o valor voltaria ao padrão na próxima abertura
      el.value = dec(target[key]);
      var msg = document.createElement('div');
      msg.className = 'small ferr';
      msg.setAttribute('role', 'alert');
      msg.style.cssText = 'color:var(--red-d);margin-top:8px';
      msg.textContent =
        card.querySelector('label[for="' + el.id + '"]').textContent +
        ': use um número de ' +
        num(F.RANGE[key][0]) +
        ' a ' +
        num(F.RANGE[key][1]) +
        '. O valor anterior foi mantido.';
      card.appendChild(msg);
      return;
    }
    target[key] = key === 'months' ? Math.round(v) : v;
    save();
  });
  document.addEventListener(
    'pointerdown',
    function () {
      lastTouch = Date.now();
    },
    true,
  );
  document.addEventListener('keydown', function (ev) {
    lastTouch = Date.now();
    var lu = $('.levelup');
    if (ev.key === 'Escape') {
      if (lu) {
        var cb = $('button', lu);
        if (cb) closeLevelUp(cb);
      } else if (sheet) closeSheet();
      return;
    }
    if (ev.key !== 'Tab') return;
    var box = lu ? $('.box', lu) : sheet ? $('.sheet', layer) : null;
    if (!box) return;
    var fs = $$('button:not([disabled]), input:not([type=hidden]):not([disabled]), textarea, select, a[href]', box);
    if (!fs.length) {
      ev.preventDefault();
      return;
    }
    var first = fs[0],
      last = fs[fs.length - 1],
      cur = document.activeElement;
    if (ev.shiftKey && (cur === first || cur === box || !box.contains(cur))) {
      ev.preventDefault();
      last.focus();
    } else if (!ev.shiftKey && (cur === last || !box.contains(cur))) {
      ev.preventDefault();
      first.focus();
    }
  });

  /* ---------- notificações ---------- */
  var swReg = null;
  function readPerm() {
    perm = 'Notification' in window ? Notification.permission : 'unsupported';
  }
  function askPerm(turnOn, thenTest) {
    if (!('Notification' in window)) {
      perm = 'unsupported';
      render();
      return;
    }
    var p;
    try {
      p = Notification.requestPermission();
    } catch (e) {
      render();
      return;
    }
    Promise.resolve(p).then(function (r) {
      perm = r;
      if (r === 'granted') {
        S.settings.notif.on = true;
        save();
        if (thenTest) fire('Forja', 'Lembrete de teste: tudo certo por aqui.', 'test');
      }
      render();
    });
  }
  function fire(title, body, tag) {
    if (perm !== 'granted') return;
    try {
      if (swReg && swReg.showNotification)
        swReg.showNotification(title, {
          body: body,
          icon: 'icon-192.png',
          badge: 'icon-192.png',
          tag: tag,
          data: { url: './' },
        });
      else new Notification(title, { body: body, icon: 'icon-192.png', tag: tag });
    } catch (e) {}
  }
  function reminderBody(it, d) {
    var key = F.workoutFor(S, d),
      c = S.settings.habits,
      h = F.habitValues(S, d);
    if (it.id === 'train')
      return key && S.plan[key] && key !== 'R'
        ? S.plan[key].name + ': ' + S.plan[key].sub + '. ' + F.plannedSets(S, key) + ' séries, cerca de 50 min.'
        : 'Hoje não tem treino de força agendado.';
    if (it.id === 'run') return 'Corrida da semana ' + F.runWeek(S, d) + ': ' + F.runText(S, d);
    if (it.id === 'water') {
      var falta = Math.max(0, c.water * 1000 - (h.water || 0));
      return falta ? 'Faltam ' + num(falta, 0) + ' ml para fechar a meta de água.' : 'Meta de água batida. Boa!';
    }
    if (it.id === 'habits') {
      var keys = F.habitKeys(S),
        left = keys.filter(function (k) {
          return !F.habitDone(S, d, k);
        });
      var nm = function (k) {
        if (HNAME[k]) return HNAME[k].toLowerCase();
        var hd = S.settings.habitDefs.filter(function (x) {
          return x.id === k;
        })[0];
        return hd ? hd.name : k;
      };
      return left.length
        ? 'Pendentes: ' + left.map(nm).join(', ') + '. Dá tempo.'
        : 'Todos os hábitos feitos hoje. +' + F.XP.allHabits + ' XP de bônus.';
    }
    if (it.id === 'week') return 'Semana fechada: veja o XP e o peso no Progresso.';
    return it.label;
  }
  function toMin(t) {
    var p = t.split(':');
    return +p[0] * 60 + +p[1];
  }
  /* Lembretes do app aberto: cada evento dispara em (início − aviso), dentro de 45 min. */
  function checkReminders() {
    var n = S.settings.notif;
    readPerm();
    if (!n.on || perm !== 'granted') return;
    var now = new Date(),
      d = F.iso(now),
      mins = now.getHours() * 60 + now.getMinutes(),
      changed = false,
      off;
    for (off = 0; off <= 1; off++) {
      var dd = F.addDays(d, off),
        dw = F.wday(dd),
        wk = F.workoutFor(S, dd);
      var evs = [];
      n.items.forEach(function (it) {
        if (!it.on) return;
        var ok =
          it.id === 'train'
            ? ['A', 'B', 'C'].indexOf(wk) >= 0
            : it.id === 'run'
              ? wk === 'R'
              : it.days.indexOf(dw) >= 0;
        if (ok)
          evs.push({
            key: dd + it.id,
            title: 'Forja • ' + it.label,
            start: toMin(it.time),
            lead: it.id === 'train' || it.id === 'run' ? it.lead || 0 : 0,
            tag: it.id,
            body: function () {
              return reminderBody(it, dd);
            },
            skip:
              (it.id === 'water' && F.habitDone(S, dd, 'water')) ||
              (it.id === 'habits' &&
                F.habitKeys(S).every(function (k) {
                  return F.habitDone(S, dd, k);
                })),
          });
      });
      S.settings.activities.forEach(function (a) {
        if (!a.on || !a.remind.on || !a.time || F.actIdsAt(S, dd).indexOf(a.id) < 0) return;
        var lg = S.logs[dd];
        evs.push({
          key: dd + a.id,
          title: 'Forja • ' + a.name,
          start: toMin(a.time),
          lead: a.remind.lead,
          tag: a.id,
          body: function () {
            return a.name + ' às ' + fmtTime(a.time) + '.';
          },
          skip: !!(lg && lg.acts && lg.acts[a.id]),
        });
      });
      evs.forEach(function (e) {
        var fireAt = e.start - e.lead; // minutos desde 00:00 do dia do evento
        if (off === 0) {
          if (fireAt < 0) return;
        } else {
          if (fireAt >= 0) return;
          fireAt += 1440;
        } // aviso que cai na noite anterior
        if (mins >= fireAt && mins <= fireAt + 45 && !S.fired[e.key]) {
          S.fired[e.key] = 1;
          changed = true;
          if (!e.skip) fire(e.title, e.body(), e.tag);
        }
      });
    }
    Object.keys(S.fired).forEach(function (k) {
      if (k.slice(0, 10) < F.addDays(d, -3)) {
        delete S.fired[k];
        changed = true;
      }
    });
    if (changed) save();
  }

  /* Nova versão do app: recarrega sozinho, mas só quando é seguro (sem sheet aberta nem toque recente). */
  function tryUpdate() {
    if (!updatePending) return;
    if (sheet || $('.levelup') || Date.now() - lastTouch < 5000 || closing) {
      setTimeout(tryUpdate, 4000);
      return;
    }
    flushSave();
    updatePending = false;
    location.reload();
  }

  /* ---------- início ---------- */
  function init() {
    root = $('#app');
    layer = $('#layer');
    mini = $('#mini');
    if (mini) {
      mini.innerHTML =
        '<button type="button" class="mini-in" data-a="sheet" data-t="how" data-k="mini"><span class="mlv"></span><span class="bar sm mbar"><i></i></span><span class="mxp"></span><span class="mst">' +
        ic('flame', 16, '#d03a20', 1.8, '#d03a20') +
        '<b></b></span></button>';
      window.addEventListener('scroll', onScroll, { passive: true });
    }
    readPerm();
    window.addEventListener('beforeinstallprompt', function (e) {
      e.preventDefault();
      deferredPrompt = e;
      if (view === 'ajustes') render();
    });
    window.addEventListener('pagehide', flushSave);
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'hidden') flushSave();
      else {
        checkDay();
        checkReminders();
        readPerm();
      }
    });
    window.addEventListener('pageshow', function () {
      checkDay();
    });
    window.addEventListener('focus', function () {
      checkDay();
    });
    try {
      if (navigator.storage && navigator.storage.persist)
        navigator.storage.persist().then(
          function (ok) {
            persisted = !!ok;
            if (view === 'ajustes' && !sheet) render();
          },
          function () {},
        );
    } catch (e) {}
    if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
      var hadCtl = !!navigator.serviceWorker.controller;
      navigator.serviceWorker.addEventListener('controllerchange', function () {
        if (!hadCtl) {
          hadCtl = true;
          return;
        } // primeira instalação: nada para recarregar
        updatePending = true;
        tryUpdate();
      });
      navigator.serviceWorker
        .register('sw.js')
        .then(function (r) {
          swReg = r;
        })
        .catch(function () {});
    }
    render();
    checkReminders();
    setInterval(function () {
      checkDay();
      checkReminders();
    }, 30000);
  }
  init();
  window.__forja = {
    get state() {
      return S;
    },
    render: render,
    setView: function (v) {
      view = v;
      render();
    },
  };
})();
