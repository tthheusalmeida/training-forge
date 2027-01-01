/* Tela Progresso. */
(function () {
  'use strict';
  var segmentedTabs = window.ForjaComponents.segmentedTabs;
  var cardOpening = window.ForjaComponents.cardOpening;
  var Forja = window.Forja;
  var context = window.ForjaContext;
  var escapeHtml = window.ForjaComponents.escapeHtml;
  var formatCompact = window.ForjaComponents.formatCompact;
  var formatDayMonth = window.ForjaComponents.formatDayMonth;
  var formatNumber = window.ForjaComponents.formatNumber;
  var formatWithUnit = window.ForjaComponents.formatWithUnit;
  var INK_COLOR = window.ForjaComponents.INK_COLOR;
  var MONTH_NAMES = window.ForjaComponents.MONTH_NAMES;
  var today = window.ForjaComponents.today;
  var WEEKDAY_SHORT_NAMES = window.ForjaComponents.WEEKDAY_SHORT_NAMES;
  var renderIcon = window.ForjaComponents.renderIcon;
  var barChart = window.ForjaComponents.barChart;
  var chartBox = window.ForjaComponents.chartBox;
  var heatmap = window.ForjaComponents.heatmap;
  var lineChart = window.ForjaComponents.lineChart;
  var SERIES_STYLES = window.ForjaComponents.SERIES_STYLES;
  var sparkline = window.ForjaComponents.sparkline;
  var svgHeader = window.ForjaComponents.svgHeader;
  var tableHtml = window.ForjaComponents.tableHtml;
  var goalLine = window.ForjaScreens.goalLine;
  var runDays = window.ForjaScreens.runDays;
  var smallHead = window.ForjaScreens.smallHead;

  function weekBars() {
    var monday = Forja.weekStart(context.date === today() ? today() : context.date),
      values = [],
      maximum = 100,
      index;
    for (index = 0; index < 7; index++) {
      var dayDate = Forja.addDays(monday, index),
        breakdown = Forja.dayBreakdown(context.appState, dayDate);
      var restXP = breakdown.runXP + breakdown.actXP,
        activities = Forja.dayActivities(context.appState, dayDate).filter(function (activity) {
          return activity.done || activity.scheduled;
        });
      values.push({
        date: dayDate,
        total: breakdown.total,
        restXP: restXP,
        activityLabel: activities.length ? activities[0].name.slice(0, 4).toUpperCase() : '',
        run: breakdown.run,
      });
      if (breakdown.total > maximum) maximum = breakdown.total;
    }
    var WIDTH = 330,
      HEIGHT = 170,
      barWidth = 32,
      gap = (WIDTH - 7 * barWidth) / 8,
      base = 130,
      topPadding = 26,
      bars = '';
    values.forEach(function (entry, dayIndex) {
      var left = gap + dayIndex * (barWidth + gap),
        barHeight = (entry.total / maximum) * (base - topPadding),
        top = base - barHeight,
        restHeight = entry.total ? Math.min(barHeight, (entry.restXP / maximum) * (base - topPadding)) : 0;
      bars +=
        '<rect x="' +
        left.toFixed(1) +
        '" y="' +
        top.toFixed(1) +
        '" width="' +
        barWidth +
        '" height="' +
        Math.max(barHeight, 0).toFixed(1) +
        '" fill="#f8d96a" stroke="' +
        INK_COLOR +
        '" stroke-width="2"/>';
      if (restHeight > 2)
        bars +=
          '<rect x="' +
          left.toFixed(1) +
          '" y="' +
          (base - restHeight).toFixed(1) +
          '" width="' +
          barWidth +
          '" height="' +
          restHeight.toFixed(1) +
          '" fill="#1f7f8e" stroke="' +
          INK_COLOR +
          '" stroke-width="2"/>';
      bars +=
        '<text x="' +
        (left + barWidth / 2).toFixed(1) +
        '" y="' +
        (top - 6).toFixed(1) +
        '" text-anchor="middle" font-size="15" font-weight="600">' +
        (entry.total ? formatNumber(entry.total, 0) : '0') +
        '</text>';
      bars +=
        '<text x="' +
        (left + barWidth / 2).toFixed(1) +
        '" y="' +
        (base + 20) +
        '" text-anchor="middle" font-size="15" font-weight="' +
        (entry.date === today() ? 800 : 500) +
        '">' +
        WEEKDAY_SHORT_NAMES[Forja.weekdayOf(entry.date)] +
        '</text>';
      if (entry.activityLabel)
        bars +=
          '<text x="' +
          (left + barWidth / 2).toFixed(1) +
          '" y="' +
          (base + 36) +
          '" text-anchor="middle" font-size="12" font-weight="600" fill="#6b5546">' +
          escapeHtml(entry.activityLabel) +
          '</text>';
    });
    var sumDays = values.filter(function (entry) {
        return entry.date <= today();
      }),
      total = values.reduce(function (sum, entry) {
        return sum + entry.total;
      }, 0);
    var average = sumDays.length ? total / sumDays.length : 0;
    return {
      values: values,
      svg:
        svgHeader(
          'chart',
          WIDTH + ' ' + HEIGHT,
          'XP por dia da semana',
          'XP de cada dia da semana atual, de segunda a domingo',
        ) +
        '<line x1="6" x2="' +
        (WIDTH - 6) +
        '" y1="' +
        base +
        '" y2="' +
        base +
        '" stroke="' +
        INK_COLOR +
        '" stroke-width="2"/>' +
        bars +
        '</svg>',
      average: average,
      total: total,
    };
  }
  function monthView() {
    var monthKey = context.progressMonth || context.date.slice(0, 7),
      year = +monthKey.slice(0, 4),
      month = +monthKey.slice(5, 7) - 1;
    var firstDate = year + '-' + String(month + 1).padStart(2, '0') + '-01',
      daysInMonth = new Date(year, month + 1, 0).getDate();
    var leadingBlanks = (Forja.weekdayOf(firstDate) + 6) % 7,
      cells = '',
      dayNumber,
      total = 0,
      sessions = 0,
      activityCount = 0,
      maximum = 1;
    var values = [];
    for (dayNumber = 1; dayNumber <= daysInMonth; dayNumber++) {
      var monthDay = monthKey + '-' + String(dayNumber).padStart(2, '0'),
        breakdown = Forja.dayBreakdown(context.appState, monthDay);
      values.push({ date: monthDay, day: dayNumber, breakdown: breakdown });
      if (breakdown.total > maximum) maximum = breakdown.total;
      total += breakdown.total;
      if (breakdown.sets || breakdown.run) sessions++;
      if (breakdown.total) activityCount++;
    }
    ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'].forEach(function (initial) {
      cells += '<div class="calendar-weekday">' + initial + '</div>';
    });
    for (dayNumber = 0; dayNumber < leadingBlanks; dayNumber++) cells += '<div></div>';
    values.forEach(function (entry) {
      var ratio = entry.breakdown.total / maximum,
        levelClass = !entry.breakdown.total
          ? ''
          : ratio > 0.75
            ? 'level-4'
            : ratio > 0.5
              ? 'level-3'
              : ratio > 0.25
                ? 'level-2'
                : 'level-1';
      var isFuture = entry.date > today();
      cells +=
        '<button class="calendar-day ' +
        levelClass +
        (entry.date === today() ? ' is-today' : '') +
        (isFuture ? ' is-future' : '') +
        '" data-action="pickDay" data-date="' +
        entry.date +
        '" style="padding:0"' +
        (isFuture ? ' disabled aria-disabled="true"' : '') +
        ' aria-label="Dia ' +
        entry.day +
        ': ' +
        entry.breakdown.total +
        ' XP' +
        (isFuture ? ' (ainda não chegou)' : '') +
        '">' +
        entry.day +
        '</button>';
    });
    var previousMonth = new Date(year, month - 1, 1),
      nextMonth = new Date(year, month + 1, 1);
    function toMonthKey(date) {
      return date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0');
    }
    return (
      '<div class="row space-between" style="margin:8px 0"><button class="icon-button" data-action="changeMonth" data-month="' +
      toMonthKey(previousMonth) +
      '" aria-label="Mês anterior">' +
      renderIcon('left', 22) +
      '</button><div class="heading-3">' +
      MONTH_NAMES[month] +
      ' de ' +
      year +
      '</div><button class="icon-button" data-action="changeMonth" data-month="' +
      toMonthKey(nextMonth) +
      '" aria-label="Próximo mês">' +
      renderIcon('right', 22) +
      '</button></div>' +
      '<div class="calendar">' +
      cells +
      '</div><div class="small" style="margin-top:12px">' +
      sessions +
      ' sessões • ' +
      activityCount +
      ' dias ativos • ' +
      formatNumber(total, 0) +
      ' XP no mês • média ' +
      formatNumber(activityCount ? total / activityCount : 0, 0) +
      ' XP por dia ativo</div>'
    );
  }
  function emptyBox(message, button) {
    return '<div class="card"><div class="empty" role="status">' + escapeHtml(message) + '</div>' + button + '</div>';
  }
  function weightButton() {
    return (
      '<button class="button ghost small-size" style="width:100%" data-action="openSheet" data-sheet="weight">' +
      renderIcon('scale', 20, INK_COLOR, 2) +
      ' Registrar peso</button>'
    );
  }
  function todayButton() {
    return '<button class="button ghost small-size" style="width:100%" data-action="nav" data-view="hoje">Ir para Hoje</button>';
  }
  function trendBadge(sign, value, unit, digits) {
    return (
      (value < 0 ? '−' : value > 0 ? '+' : '') + formatNumber(Math.abs(value), digits == null ? 1 : digits) + ' ' + unit
    );
  }
  function progressSegments(current) {
    var tabs = [
      ['resumo', 'Resumo'],
      ['corpo', 'Corpo'],
      ['forca', 'Força'],
      ['rotina', 'Rotina'],
    ];
    return segmentedTabs(tabs, {
      current: current,
      action: 'selectProgressTab',
      className: 'four-options',
      groupLabel: 'Seções do progresso',
    });
  }
  function periodSegments(current) {
    var periods = [
      ['4s', '4 sem'],
      ['3m', '3 meses'],
      ['tudo', 'Tudo'],
    ];
    return segmentedTabs(periods, {
      current: current,
      action: 'selectProgressPeriod',
      style: 'margin-top:8px',
      groupLabel: 'Período',
    });
  }
  function renderProgressSummary(report) {
    var summary = report.summary,
      allWeights = report.body.kg.all,
      html = '';
    html +=
      '<div class="card"><div class="caption">Como estou indo</div><div class="verdict" role="status">' +
      escapeHtml(summary.verdict) +
      '</div>';
    summary.highlights.forEach(function (highlight) {
      html +=
        '<div class="highlight"><div class="highlight-value"><span class="highlight-arrow" aria-hidden="true">' +
        highlight.arrow +
        '</span> ' +
        escapeHtml(highlight.big) +
        '</div><div class="highlight-text"><b>' +
        escapeHtml(highlight.title) +
        '</b><span class="small">' +
        escapeHtml(highlight.ctx) +
        '</span></div></div>';
    });
    html += '</div>';
    var hasAny = allWeights.length > 0 || report.strength.length > 0 || report.run.total > 0;
    if (!summary.highlights.length) {
      var tilesHtml = '';
      if (allWeights.length < 2)
        tilesHtml +=
          '<div class="pending-task"><span>Registrar o peso em 2 dias diferentes</span><button class="button ghost small-size" data-action="openSheet" data-sheet="weight">Registrar peso</button></div>';
      if (!report.strength.length)
        tilesHtml +=
          '<div class="pending-task"><span>Marcar as séries de um treino</span><button class="button ghost small-size" data-action="nav" data-view="hoje">Ir para Hoje</button></div>';
      if (!report.run.total && runDays().length)
        tilesHtml +=
          '<div class="pending-task"><span>Concluir uma corrida</span><button class="button ghost small-size" data-action="nav" data-view="hoje">Ir para Hoje</button></div>';
      html +=
        cardOpening('O que registrar', 8) +
        (tilesHtml ||
          '<div class="small">Continue registrando: os destaques aparecem com 2 medições separadas por uma semana.</div>') +
        '</div>';
    }
    if (hasAny) {
      var body = report.body,
        settings = context.appState.settings,
        rows = [];
      function renderRow(label, initial, current, goal) {
        rows.push(
          '<tr><th scope="row">' +
            escapeHtml(label) +
            '</th><td>' +
            initial +
            '</td><td>' +
            current +
            '</td><td>' +
            goal +
            '</td></tr>',
        );
      }
      var lastWeight = allWeights.length ? allWeights[allWeights.length - 1].v : null;
      renderRow(
        'Peso',
        formatWithUnit(body.start.kg, ' kg') + (body.start.kg != null && body.start.kgSrc === 'metas' ? '*' : ''),
        lastWeight != null ? formatNumber(lastWeight) + ' kg' : '–',
        formatWithUnit(settings.wg, ' kg'),
      );
      var lastFat = body.bf.last ? body.bf.last.v : null;
      renderRow(
        'Gordura',
        formatWithUnit(body.start.bf, '%') + (body.start.bf != null && body.start.bfSrc === 'metas' ? '*' : ''),
        lastFat != null ? formatNumber(lastFat) + '%' : '–',
        formatWithUnit(settings.bfg, '%'),
      );
      renderRow(
        'Cintura',
        body.start.waist != null ? formatNumber(body.start.waist) + ' cm' : '–',
        body.waist.last ? formatNumber(body.waist.last.v) + ' cm' : '–',
        '–',
      );
      report.strength
        .filter(function (exercise) {
          return exercise.kind === 'kg' && !exercise.removed;
        })
        .sort(function (first, second) {
          return second.best.v - first.best.v;
        })
        .slice(0, 3)
        .forEach(function (exercise) {
          renderRow(exercise.name, formatNumber(exercise.first.v) + ' kg', formatNumber(exercise.last.v) + ' kg', '–');
        });
      if (report.run.longest)
        renderRow(
          'Maior corrida',
          '–',
          report.run.longest.km ? formatNumber(report.run.longest.km) + ' km' : report.run.longest.min + ' min',
          '–',
        );
      if (report.run.bestPace) renderRow('Melhor ritmo', '–', formatNumber(report.run.bestPace.v, 1) + ' min/km', '–');
      html +=
        cardOpening('Antes × agora', 8) +
        '<table class="data-table before-after"><thead><tr><th scope="col"><span class="screen-reader-only">Medida</span></th><th scope="col">Início</th><th scope="col">Atual</th><th scope="col">Meta</th></tr></thead><tbody>' +
        rows.join('') +
        '</tbody></table>' +
        (body.start.kgSrc === 'metas' || body.start.bfSrc === 'metas'
          ? '<div class="small">* valor inicial das Metas (ainda sem medição)</div>'
          : '') +
        '</div>';
    }
    return html;
  }
  function renderProgressBody(report) {
    var body = report.body,
      seriesKey = context.bodySeries,
      style = SERIES_STYLES[seriesKey],
      series = body[seriesKey],
      points = series.pts,
      html = '',
      settings = context.appState.settings;
    var segments = segmentedTabs(
      ['kg', 'bf', 'waist'].map(function (option) {
        return [option, SERIES_STYLES[option].name];
      }),
      { current: seriesKey, action: 'selectBodySeries', style: 'margin-bottom:12px', groupLabel: 'Medida' },
    );
    html +=
      '<div class="card"><h2 class="heading-2" style="margin-bottom:8px">Curva de ' +
      style.name.toLowerCase() +
      ' &amp; metas</h2>' +
      segments;
    var goal = seriesKey === 'kg' ? settings.wg : seriesKey === 'bf' ? settings.bfg : null;
    if (!series.all.length) {
      html +=
        '<div class="empty" role="status">' +
        (seriesKey === 'kg'
          ? 'Registre seu peso em pelo menos 2 dias diferentes para ver a curva. Gordura e cintura são opcionais no mesmo registro.'
          : 'Sem medição de ' +
            style.name.toLowerCase() +
            ' ainda. Preencha esse campo ao registrar o peso para ver a curva.') +
        '</div>' +
        weightButton() +
        '</div>';
      return html;
    }
    var endDate = report.range.to,
      startDate = report.range.from;
    if (points.length) {
      if (points[0].d < startDate) startDate = points[0].d;
    } else {
      startDate = Forja.addDays(endDate, -28);
    }
    var projection = null;
    if (seriesKey === 'kg' && body.slope !== null && points.length >= 2) {
      var currentValue = body.fit !== null ? body.fit : series.last.v,
        weeksLeft = Forja.weeksToGoal(currentValue, settings.wg, body.slope);
      var extensionDays = report.range.period === '4s' ? 14 : report.range.period === '3m' ? 28 : 56;
      var projectedDays = weeksLeft !== null ? Math.min(extensionDays, Math.round(weeksLeft * 7)) : extensionDays;
      projection = {
        d0: endDate,
        v0: currentValue,
        d1: Forja.addDays(endDate, projectedDays),
        v1: currentValue + (body.slope / 7) * projectedDays,
      };
      endDate = Forja.addDays(endDate, extensionDays);
      if (projection.v1 < settings.wg) projection.v1 = settings.wg;
    }
    if (Forja.differenceInDays(endDate, startDate) < 7) startDate = Forja.addDays(endDate, -7);
    var firstPoint = points[0],
      lastPoint = points[points.length - 1];
    var change = points.length >= 2 ? Math.round((lastPoint.v - firstPoint.v) * 10) / 10 : null;
    var title =
      'Curva de ' +
      style.name.toLowerCase() +
      ' de ' +
      formatDayMonth(report.range.from) +
      ' a ' +
      formatDayMonth(report.range.to);
    var description = points.length
      ? points.length +
        (points.length === 1 ? ' medição' : ' medições') +
        ', de ' +
        formatNumber(firstPoint.v) +
        ' a ' +
        formatNumber(lastPoint.v) +
        ' ' +
        style.unit +
        (goal != null ? ', meta ' + formatNumber(goal) + ' ' + style.unit : '')
      : 'Sem medições no período';
    var chart = points.length
      ? lineChart({
          key: seriesKey,
          thin: seriesKey === 'kg',
          points: points,
          startDate: startDate,
          endDate: endDate,
          goal: goal,
          projection: projection,
          title: title,
          description: description,
          decimals: 1,
        })
      : '';
    var summary = !points.length
      ? 'Nenhuma medição neste período. Escolha um período maior.'
      : change === null
        ? 'Uma medição no período: ' +
          formatNumber(lastPoint.v) +
          ' ' +
          style.unit +
          ' em ' +
          formatDayMonth(lastPoint.d) +
          '. Registre em outro dia para ver a curva.'
        : trendBadge(0, change, style.unit) +
          ' no período (' +
          formatDayMonth(firstPoint.d) +
          ' a ' +
          formatDayMonth(lastPoint.d) +
          ')' +
          (seriesKey === 'kg' && body.slope !== null ? '; tendência ' + trendBadge(0, body.slope, 'kg/sem', 2) : '') +
          (goal != null && lastPoint.v > goal ? '; faltam ' + formatNumber(lastPoint.v - goal) + ' ' + style.unit : '');
    if (points.length)
      html += chartBox(
        chart,
        summary,
        ['Data', style.name + ' (' + style.unit + ')'],
        points.map(function (point) {
          return [formatDayMonth(point.d), formatNumber(point.v)];
        }),
      );
    else html += '<div class="small">' + escapeHtml(summary) + '</div>';
    var latestValue = series.last.v;
    html +=
      '<div class="three-columns number-summary"><div><div class="number-label">Atual</div><div class="number-value">' +
      formatNumber(latestValue) +
      ' ' +
      style.unit +
      '</div></div><div><div class="number-label">Meta</div><div class="number-value">' +
      (goal != null ? formatNumber(goal) + ' ' + style.unit : '–') +
      '</div></div><div><div class="number-label">Faltam</div><div class="number-value">' +
      (goal != null
        ? latestValue <= goal
          ? 'META ATINGIDA'
          : formatNumber(latestValue - goal) + ' ' + style.unit
        : '–') +
      '</div></div></div>';
    if (seriesKey === 'kg') {
      var fittedValue = body.fit !== null ? body.fit : latestValue,
        weeksRemaining = Forja.weeksToGoal(fittedValue, settings.wg, body.slope);
      html +=
        '<div class="small" style="margin-top:8px">Ritmo: ' +
        (settings.wg == null
          ? 'defina uma meta de peso em Ajustes'
          : fittedValue <= settings.wg
            ? 'meta atingida'
            : weeksRemaining !== null
              ? 'chegada em ' + weeksRemaining + (weeksRemaining === 1 ? ' semana' : ' semanas')
              : 'registre mais pesos para estimar') +
        '.</div>';
    }
    if (points.length < 2)
      html +=
        '<div class="empty" role="status" style="padding:8px 0">' +
        (seriesKey === 'kg'
          ? 'Registre seu peso em pelo menos 2 dias diferentes para ver a curva. Gordura e cintura são opcionais no mesmo registro.'
          : 'Registre ' + style.name.toLowerCase() + ' em pelo menos 2 dias diferentes para ver a curva.') +
        '</div>';
    html +=
      '<button class="button ghost small-size" style="margin-top:12px;width:100%" data-action="openSheet" data-sheet="weight">' +
      renderIcon('scale', 20, INK_COLOR, 2) +
      ' Registrar peso</button></div>';
    return html;
  }
  function exerciseLine(exercise) {
    var unit = exercise.unit;
    return (
      'Melhor ' +
      formatNumber(exercise.best.v) +
      ' ' +
      unit +
      (exercise.best.extra > 0 ? ' (+' + formatNumber(exercise.best.extra) + ' kg)' : '') +
      (exercise.delta !== null ? ' • ' + trendBadge(0, exercise.delta, unit) : '') +
      (exercise.sessions.length === 1 ? ' • 1 sessão' : '')
    );
  }
  function renderProgressStrength(report) {
    if (!report.strength.length)
      return emptyBox(
        'Marque as séries de um treino em Hoje. A partir da 2ª sessão do mesmo exercício aparece a evolução.',
        todayButton(),
      );
    var html =
      cardOpening('Força por exercício', 4) +
      '<div class="small" style="margin-bottom:8px">Carga de trabalho: maior carga com o mínimo de repetições do exercício. Toque para ver as sessões.</div>';
    report.strength.forEach(function (exercise) {
      var points = exercise.period.map(function (session) {
        return { d: session.d, v: session.v };
      });
      html +=
        '<button class="exercise-row" data-action="openSheet" data-sheet="exerciseHistory" data-id="' +
        escapeHtml(exercise.id) +
        '" aria-label="' +
        escapeHtml(exercise.name) +
        ': ' +
        escapeHtml(exerciseLine(exercise)) +
        (exercise.pr ? ' • recorde' : '') +
        '"><span class="exercise-row-main"><span class="exercise-row-name">' +
        escapeHtml(exercise.name) +
        (exercise.removed ? ' <span class="small">(removido)</span>' : '') +
        '</span><span class="exercise-row-sets">' +
        escapeHtml(exerciseLine(exercise)) +
        (exercise.pr ? ' • <em>PR</em>' : '') +
        '</span></span>' +
        sparkline(
          points,
          exercise.name,
          points.length + ' sessões no período, última ' + formatNumber(exercise.last.v) + ' ' + exercise.unit,
        ) +
        '</button>';
    });
    return html + '</div>';
  }
  function exDetail(id) {
    var report = Forja.history(context.appState, { today: today(), period: 'tudo' }),
      exercise = report.strength.filter(function (entry) {
        return entry.id === id;
      })[0];
    if (!exercise)
      return '<h2 class="heading-2" id="sheet-title">Exercício</h2><p class="small">Sem sessões registradas.</p><button class="button ghost" data-action="closeSheet">Fechar</button>';
    var points = exercise.sessions.map(function (session) {
        return { d: session.d, v: session.v, gap: false };
      }),
      html =
        '<h2 class="heading-2">' +
        escapeHtml(exercise.name) +
        '</h2><div class="small">' +
        escapeHtml(exerciseLine(exercise)) +
        ' • melhor em ' +
        formatDayMonth(exercise.best.d) +
        '</div>';
    if (exercise.sessions.length === 1)
      html += '<div class="small" style="margin:8px 0">1 sessão registrada. A evolução aparece a partir da 2ª.</div>';
    else {
      var startDate = points[0].d,
        endDate = points[points.length - 1].d;
      html +=
        '<div class="chart-box">' +
        lineChart({
          key: 'kg',
          points: points,
          startDate: startDate,
          endDate: Forja.differenceInDays(endDate, startDate) < 7 ? Forja.addDays(startDate, 7) : endDate,
          goal: null,
          projection: null,
          decimals: 1,
          title: 'Evolução de ' + exercise.name,
          description:
            points.length +
            ' sessões, de ' +
            formatNumber(points[0].v) +
            ' a ' +
            formatNumber(points[points.length - 1].v) +
            ' ' +
            exercise.unit,
        }) +
        '</div>';
    }
    html += tableHtml(
      ['Data', 'Melhor (' + exercise.unit + ')', 'Séries'],
      exercise.sessions
        .slice()
        .reverse()
        .map(function (session) {
          return [
            formatDayMonth(session.d),
            formatNumber(session.v) + (session.extra > 0 ? ' (+' + formatNumber(session.extra) + ' kg)' : ''),
            session.sets
              .map(function (loggedSet) {
                return loggedSet.r + (loggedSet.l ? '×' + formatNumber(loggedSet.l) : '');
              })
              .join(' '),
          ];
        }),
    );
    return html + '<button class="button ghost" data-action="closeSheet" style="margin-top:12px">Fechar</button>';
  }
  function renderProgressRoutine(report, xpMap) {
    var weeks = report.weeks,
      html = '',
      hasAny =
        weeks.some(function (week) {
          return week.hasData;
        }) || report.run.total > 0;
    if (!hasAny)
      return emptyBox('Conclua treinos e corridas em Hoje. A primeira semana completa aparece aqui.', todayButton());
    var planned = 0,
      done = 0,
      partial = 0;
    weeks.forEach(function (week) {
      planned += week.planned;
      done += week.done;
      partial += week.partial;
    });
    /* aderência */
    var items = weeks.map(function (week) {
      return {
        label: formatDayMonth(week.start),
        value: week.done,
        planned: week.planned,
        valueLabel: week.planned ? week.done + '/' + week.planned : '–',
        empty: !week.hasData,
      };
    });
    html += cardOpening('Treinos por semana', 8);
    var plannedLine = planned
      ? done + ' de ' + planned + ' completos' + (partial ? ' (+' + partial + ' parcial)' : '')
      : 'Nenhum treino previsto no período';
    html +=
      '<div class="verdict small-size">' +
      escapeHtml(plannedLine) +
      '</div>' +
      chartBox(
        barChart(items.slice(-26), 'Treinos completos por semana', plannedLine, '#1f7f8e'),
        'Barra cheia: completos. Contorno tracejado: previstos. Semana sem registro: contorno pontilhado.',
        ['Semana', 'Completos', 'Previstos', 'Parciais'],
        weeks.map(function (week) {
          return [
            formatDayMonth(week.start),
            week.hasData ? String(week.done) : 'sem registro',
            String(week.planned),
            String(week.partial),
          ];
        }),
      ) +
      '</div>';
    /* mapa */
    var columns = report.days.length / 7,
      heatmapSvg = heatmap(report.days, columns),
      doneWhat =
        runDays().length ||
        report.days.some(function (day) {
          return day.runDone;
        })
          ? 'treino, corrida ou atividade'
          : 'treino ou atividade',
      doneN = report.days.filter(function (day) {
        return day.workoutDone || day.runDone || day.activityDone;
      }).length;
    html +=
      cardOpening('Mapa de dias', 8) +
      '<div class="chart-box">' +
      svgHeader(
        'heatmap',
        heatmapSvg.width + ' ' + heatmapSvg.height,
        'Mapa de dias',
        columns + ' semanas, ' + doneN + ' dias com ' + doneWhat + ' concluídos',
      ) +
      heatmapSvg.content +
      '</svg>' +
      '<div class="small">' +
      (report.truncated ? 'Mostrando as últimas 26 semanas. ' : '') +
      'Linhas: segunda a domingo. Cor: XP do dia. Ponto: ' +
      doneWhat +
      ' concluídos (' +
      doneN +
      ' dias).</div>' +
      '<div class="legend" aria-hidden="true"><span class="heatmap-cell level-0"></span> 0 <span class="heatmap-cell level-1"></span><span class="heatmap-cell level-2"></span><span class="heatmap-cell level-3"></span><span class="heatmap-cell level-4"></span> mais XP</div>' +
      '<details class="numbers"><summary>Ver números</summary>' +
      tableHtml(
        ['Semana', 'Dias com XP', 'Dias concluídos'],
        weeks.slice(-26).map(function (week) {
          var weekDays = report.days.filter(function (day) {
            return day.d >= week.start && day.d <= Forja.addDays(week.start, 6);
          });
          return [
            formatDayMonth(week.start),
            String(
              weekDays.filter(function (day) {
                return day.xp > 0;
              }).length,
            ),
            String(
              weekDays.filter(function (day) {
                return day.workoutDone || day.runDone || day.activityDone;
              }).length,
            ),
          ];
        }),
      ) +
      '</details></div>' +
      '<button class="button ghost small-size" style="margin-top:8px;width:100%" data-action="showMonthCalendar">Ver calendário do mês</button></div>';
    /* corrida */
    var run = report.run,
      minuteItems = weeks.map(function (week) {
        return {
          label: formatDayMonth(week.start),
          value: week.runMin,
          valueLabel: String(Math.round(week.runMin)),
          empty: !week.hasData,
        };
      });
    if (runDays().length || run.total) html += cardOpening('Corrida', 8);
    if (!runDays().length && !run.total) {
      /* sem dias de corrida no cronograma: o bloco inteiro some */
    } else if (run.sessions.length) {
      html +=
        '<div class="small" style="margin-bottom:6px">' +
        (run.longest
          ? 'Maior corrida: ' + (run.longest.km ? formatNumber(run.longest.km) + ' km' : run.longest.min + ' min')
          : '') +
        (run.bestPace
          ? ' • Melhor ritmo: ' + formatNumber(run.bestPace.v, 1) + ' min/km'
          : ' • Ritmo: registre minutos e km') +
        '</div>' +
        chartBox(
          barChart(
            minuteItems.slice(-26),
            'Minutos de corrida por semana',
            run.sessions.length + ' corridas no período',
            '#f8d96a',
          ),
          'Minutos de corrida por semana.',
          ['Semana', 'Minutos', 'Km'],
          weeks.map(function (week) {
            return [
              formatDayMonth(week.start),
              week.hasData ? formatNumber(week.runMin, 0) : 'sem registro',
              formatNumber(week.runKm),
            ];
          }),
        );
    } else
      html += '<div class="empty" role="status">Nenhuma corrida neste período. Conclua a corrida do dia em Hoje.</div>';
    if (run.total)
      html +=
        '<div class="list-item"><b>Corrida:</b> ' +
        run.total +
        (run.total === 1 ? ' sessão' : ' sessões') +
        (run.km ? ' • ' + formatNumber(run.km) + ' km' : '') +
        '</div>';
    if (runDays().length || run.total) html += '</div>';
    /* xp por semana */
    var xpItems = weeks.map(function (week) {
      return {
        label: formatDayMonth(week.start),
        value: week.xp,
        valueLabel: formatCompact(week.xp),
        empty: !week.hasData,
      };
    });
    html +=
      cardOpening('XP por semana', 8) +
      chartBox(
        barChart(xpItems.slice(-26), 'XP por semana', 'Total de XP ganho em cada semana', '#f8d96a'),
        'XP ganho em cada semana do período.',
        ['Semana', 'XP'],
        weeks.map(function (week) {
          return [formatDayMonth(week.start), week.hasData ? formatNumber(week.xp, 0) : 'sem registro'];
        }),
      ) +
      '</div>';
    /* xp por dia (existente) */
    html +=
      '<div class="card" id="xp-by-day"><h2 class="heading-2" style="margin-bottom:12px">XP por dia • ' +
      (context.progressMode === 'semana' ? 'Semana atual' : 'Mês') +
      '</h2>' +
      segmentedTabs(
        [
          ['semana', 'Semana'],
          ['mes', 'Mês'],
        ],
        {
          current: context.progressMode,
          action: 'selectProgressMode',
          keyAttribute: 'data-mode',
          style: 'margin-bottom:12px',
        },
      );
    if (context.progressMode === 'semana') {
      var weekSummary = weekBars();
      html +=
        '<div class="chart-box">' +
        weekSummary.svg +
        '<div class="small" style="margin-top:8px"><span style="display:inline-block;width:12px;height:12px;background:#1f7f8e;border:2px solid ' +
        INK_COLOR +
        ';vertical-align:-2px"></span> ' +
        (runDays().length ? 'corrida e ' : '') +
        'atividades &nbsp; <span style="display:inline-block;width:12px;height:12px;background:#f8d96a;border:2px solid ' +
        INK_COLOR +
        ';vertical-align:-2px"></span> treino e hábitos</div><details class="numbers"><summary>Ver números</summary>' +
        tableHtml(
          ['Dia', 'XP'],
          weekSummary.values.map(function (entry) {
            return [
              WEEKDAY_SHORT_NAMES[Forja.weekdayOf(entry.date)] + ' ' + formatDayMonth(entry.date),
              formatNumber(entry.total, 0),
            ];
          }),
        ) +
        '</details></div><div class="caption" style="margin-top:8px;color:var(--ink)">MÉDIA: ' +
        formatNumber(weekSummary.average, 0) +
        ' XP/DIA • SEQUÊNCIA: ' +
        Forja.streak(context.appState, today(), xpMap) +
        ' DIAS ' +
        renderIcon('flame', 14, '#d03a20', 1.8, '#d03a20') +
        '</div>';
    } else html += monthView();
    html += '</div>';
    /* banhos gelados (existente) */
    if (Forja.habitKeys(context.appState).indexOf('ice') >= 0) {
      var lastDays = [],
        index,
        doneCount = 0;
      for (index = 9; index >= 0; index--) {
        var date = Forja.addDays(today(), -index),
          ok = !!Forja.habitValues(context.appState, date).ice;
        lastDays.push(ok);
        if (ok) doneCount++;
      }
      var totalIce = 0;
      Object.keys(context.appState.logs).forEach(function (logDate) {
        if (context.appState.logs[logDate].h && context.appState.logs[logDate].h.ice) totalIce++;
      });
      html +=
        '<div class="card"><div class="list-item"><b>Banhos gelados ' +
        renderIcon('snow', 15, '#1f7f8e', 2) +
        ':</b> ' +
        doneCount +
        ' / 10 dias concluídos • ' +
        totalIce +
        ' no total</div><div class="ten-dots">' +
        lastDays
          .map(function (ok) {
            return (
              '<span class="dot ' +
              (ok ? '' : 'is-missed') +
              '">' +
              (ok ? renderIcon('snow', 18, '#1f7f8e', 2.2) : '') +
              '</span>'
            );
          })
          .join('') +
        '</div></div>';
    }
    return html;
  }
  function viewProgress() {
    var xpMap = context.progressTab === 'rotina' ? Forja.xpByDate(context.appState) : null,
      period = context.progressPeriod || Forja.defaultPeriod(context.appState, today());
    var report = Forja.history(context.appState, {
      today: today(),
      period: context.progressTab === 'resumo' ? 'tudo' : period,
    });
    var html = '<div class="screen">' + smallHead('PROGRESSO', goalLine()) + progressSegments(context.progressTab);
    if (context.progressTab !== 'resumo') html += periodSegments(period);
    html += '<div class="progress-body" style="margin-top:12px">';
    if (context.progressTab === 'resumo') html += renderProgressSummary(report);
    else if (context.progressTab === 'corpo') html += renderProgressBody(report);
    else if (context.progressTab === 'forca') html += renderProgressStrength(report);
    else html += renderProgressRoutine(report, xpMap);
    html += '</div>';
    if (
      context.progressTab === 'rotina' &&
      Object.keys(xpMap).some(function (date) {
        return xpMap[date] > 0;
      })
    )
      html +=
        '<button class="button ghost" data-action="openSheet" data-sheet="history">Ver histórico completo</button>';
    return html + '</div>';
  }

  var ForjaScreens = (window.ForjaScreens = window.ForjaScreens || {});
  ForjaScreens.exDetail = exDetail;
  ForjaScreens.viewProgress = viewProgress;
})();
