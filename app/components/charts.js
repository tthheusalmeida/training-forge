/* Gráficos SVG e a tabela com os números. */
(function () {
  'use strict';
  var Forja = window.Forja;
  var context = window.ForjaContext;
  var escapeHtml = window.ForjaComponents.escapeHtml;
  var formatDayMonth = window.ForjaComponents.formatDayMonth;
  var formatNumber = window.ForjaComponents.formatNumber;
  var INK_COLOR = window.ForjaComponents.INK_COLOR;

  var chartCounter = 0;
  function niceTicks(low, high, count) {
    var span = high - low || 1,
      rawStep = span / count,
      magnitude = Math.pow(10, Math.floor(Math.log(rawStep) / Math.LN10)),
      normalizedStep = rawStep / magnitude;
    var step = (normalizedStep <= 1 ? 1 : normalizedStep <= 2 ? 2 : normalizedStep <= 5 ? 5 : 10) * magnitude,
      start = Math.floor(low / step + 1e-9) * step,
      end = Math.ceil(high / step - 1e-9) * step,
      ticks = [];
    for (var tick = start; tick <= end + step / 2; tick += step) ticks.push(Math.round(tick * 1000) / 1000);
    return ticks;
  }
  function tableHtml(head, rows) {
    return (
      '<table class="data-table"><thead><tr>' +
      head
        .map(function (cell) {
          return '<th scope="col">' + escapeHtml(cell) + '</th>';
        })
        .join('') +
      '</tr></thead><tbody>' +
      rows
        .map(function (row) {
          return (
            '<tr>' +
            row
              .map(function (cell) {
                return '<td>' + escapeHtml(cell) + '</td>';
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
      '<div class="chart-box">' +
      svg +
      '<div class="small">' +
      escapeHtml(summary) +
      '</div><details class="numbers"><summary>Ver números</summary>' +
      tableHtml(head, rows) +
      '</details></div>'
    );
  }
  function svgHeader(className, viewBox, title, description) {
    var chartId = ++chartCounter;
    return (
      '<svg class="' +
      className +
      '" viewBox="0 0 ' +
      viewBox +
      '" width="100%" role="img" aria-labelledby="chart-title-' +
      chartId +
      ' chart-description-' +
      chartId +
      '"><title id="chart-title-' +
      chartId +
      '">' +
      escapeHtml(title) +
      '</title><desc id="chart-description-' +
      chartId +
      '">' +
      escapeHtml(description) +
      '</desc>'
    );
  }
  var SERIES_STYLES = {
    kg: { color: '#1f7f8e', shape: 'circle', name: 'Peso', unit: 'kg' },
    bf: { color: '#a8790a', shape: 'square', name: 'Gordura', unit: '%' },
    waist: { color: '#d03a20', shape: 'triangle', name: 'Cintura', unit: 'cm' },
  };
  function marker(shape, centerX, centerY, color, attributes, radius) {
    radius = radius || 5;
    var strokeWidth = radius < 3 ? 0 : 1.5; // série densa: ponto pequeno e sem contorno, para não esconder a curva
    if (shape === 'square')
      return (
        '<rect ' +
        attributes +
        ' x="' +
        (centerX - radius + 0.5).toFixed(1) +
        '" y="' +
        (centerY - radius + 0.5).toFixed(1) +
        '" width="' +
        (2 * radius - 1) +
        '" height="' +
        (2 * radius - 1) +
        '" fill="' +
        color +
        '" stroke="' +
        INK_COLOR +
        '" stroke-width="' +
        strokeWidth +
        '"/>'
      );
    if (shape === 'triangle')
      return (
        '<polygon ' +
        attributes +
        ' points="' +
        centerX.toFixed(1) +
        ',' +
        (centerY - radius - 1).toFixed(1) +
        ' ' +
        (centerX + radius + 0.5).toFixed(1) +
        ',' +
        (centerY + radius - 0.5).toFixed(1) +
        ' ' +
        (centerX - radius - 0.5).toFixed(1) +
        ',' +
        (centerY + radius - 0.5).toFixed(1) +
        '" fill="' +
        color +
        '" stroke="' +
        INK_COLOR +
        '" stroke-width="' +
        strokeWidth +
        '"/>'
      );
    return (
      '<circle ' +
      attributes +
      ' cx="' +
      centerX.toFixed(1) +
      '" cy="' +
      centerY.toFixed(1) +
      '" r="' +
      (radius < 3 ? radius : 5) +
      '" fill="' +
      color +
      '" stroke="' +
      INK_COLOR +
      '" stroke-width="' +
      strokeWidth +
      '"/>'
    );
  }
  /* Gráfico de linha por data real. options: {key, points, startDate, endDate, goal, projection:{d0,v0,d1,v1}, title, description, decimals} */
  function lineChart(options) {
    var WIDTH = 300,
      HEIGHT = 200,
      PADDING_LEFT = 40,
      PADDING_RIGHT = 12,
      PADDING_TOP = 24,
      PADDING_BOTTOM = 32,
      style = SERIES_STYLES[options.key];
    var daySpan = Math.max(1, Forja.differenceInDays(options.endDate, options.startDate));
    var values = options.points.map(function (point) {
      return point.v;
    });
    if (options.goal != null) values.push(options.goal);
    if (options.projection) values.push(options.projection.v0, options.projection.v1);
    var ticks = niceTicks(Math.min.apply(null, values), Math.max.apply(null, values), 3),
      minimum = ticks[0],
      maximum = ticks[ticks.length - 1];
    if (maximum === minimum) {
      minimum -= 1;
      maximum += 1;
      ticks = [minimum, maximum];
    }
    if (options.goal != null && options.goal <= minimum) {
      minimum -= ticks[1] - ticks[0];
      ticks.unshift(Math.round(minimum * 1000) / 1000);
    } // meta fora do eixo X
    function scaleX(date) {
      return (
        PADDING_LEFT +
        (Forja.differenceInDays(date, options.startDate) / daySpan) * (WIDTH - PADDING_LEFT - PADDING_RIGHT)
      );
    }
    function scaleY(value) {
      return PADDING_TOP + (1 - (value - minimum) / (maximum - minimum)) * (HEIGHT - PADDING_TOP - PADDING_BOTTOM);
    }
    var grid = '',
      labelCount = context.root.clientWidth && context.root.clientWidth <= 340 ? 4 : 6,
      index;
    ticks.forEach(function (tick) {
      grid +=
        '<line x1="' +
        PADDING_LEFT +
        '" x2="' +
        (WIDTH - PADDING_RIGHT) +
        '" y1="' +
        scaleY(tick).toFixed(1) +
        '" y2="' +
        scaleY(tick).toFixed(1) +
        '" stroke="#d4c0a3" stroke-width="1"/><text x="' +
        (PADDING_LEFT - 6) +
        '" y="' +
        (scaleY(tick) + 4).toFixed(1) +
        '" text-anchor="end" font-size="12">' +
        formatNumber(tick, options.decimals == null ? 1 : options.decimals) +
        '</text>';
    });
    for (index = 0; index < labelCount; index++) {
      var labelDate = Forja.addDays(options.startDate, Math.round((index * daySpan) / (labelCount - 1))),
        labelX = scaleX(labelDate);
      grid +=
        '<text x="' +
        labelX.toFixed(1) +
        '" y="' +
        (HEIGHT - 10) +
        '" text-anchor="' +
        (index === 0 ? 'start' : index === labelCount - 1 ? 'end' : 'middle') +
        '" font-size="12" data-x-tick="' +
        labelDate +
        '">' +
        formatDayMonth(labelDate) +
        '</text>';
    }
    grid +=
      '<line x1="' +
      PADDING_LEFT +
      '" x2="' +
      PADDING_LEFT +
      '" y1="' +
      PADDING_TOP +
      '" y2="' +
      (HEIGHT - PADDING_BOTTOM) +
      '" stroke="' +
      INK_COLOR +
      '" stroke-width="2"/><line x1="' +
      PADDING_LEFT +
      '" x2="' +
      (WIDTH - PADDING_RIGHT) +
      '" y1="' +
      (HEIGHT - PADDING_BOTTOM) +
      '" y2="' +
      (HEIGHT - PADDING_BOTTOM) +
      '" stroke="' +
      INK_COLOR +
      '" stroke-width="2"/>';
    if (options.goal != null)
      grid +=
        '<line data-goal x1="' +
        PADDING_LEFT +
        '" x2="' +
        (WIDTH - PADDING_RIGHT) +
        '" y1="' +
        scaleY(options.goal).toFixed(1) +
        '" y2="' +
        scaleY(options.goal).toFixed(1) +
        '" stroke="#d03a20" stroke-width="1.5" stroke-dasharray="2 4"/><text x="' +
        (WIDTH - PADDING_RIGHT - 2) +
        '" y="' +
        (scaleY(options.goal) - 4).toFixed(1) +
        '" text-anchor="end" font-size="12" fill="#a82a14" style="fill:var(--red-dark)">Meta ' +
        formatNumber(options.goal, options.decimals == null ? 1 : options.decimals) +
        '</text>';
    var line = '';
    options.points.forEach(function (point, pointIndex) {
      if (!pointIndex) return;
      var previous = options.points[pointIndex - 1];
      line +=
        '<line x1="' +
        scaleX(previous.d).toFixed(1) +
        '" y1="' +
        scaleY(previous.v).toFixed(1) +
        '" x2="' +
        scaleX(point.d).toFixed(1) +
        '" y2="' +
        scaleY(point.v).toFixed(1) +
        '" stroke="' +
        style.color +
        '" stroke-width="3" stroke-linecap="round"' +
        (point.gap ? ' stroke-dasharray="3 6" data-gap' : '') +
        '/>';
    });
    if (options.projection)
      line +=
        '<line data-projection x1="' +
        scaleX(options.projection.d0).toFixed(1) +
        '" y1="' +
        scaleY(options.projection.v0).toFixed(1) +
        '" x2="' +
        scaleX(options.projection.d1).toFixed(1) +
        '" y2="' +
        scaleY(options.projection.v1).toFixed(1) +
        '" stroke="' +
        style.color +
        '" stroke-width="2.5" stroke-dasharray="3 5"/>';
    options.points.forEach(function (point, pointIndex) {
      var radius = options.points.length > 40 ? 2 : options.points.length > 12 ? 3.5 : 5;
      /* peso com muitos pontos: só o primeiro e o último em destaque, para a linha aparecer */
      if (options.thin && options.points.length > 12)
        radius = pointIndex === 0 || pointIndex === options.points.length - 1 ? 5 : 2.5;
      line += marker(
        style.shape,
        scaleX(point.d),
        scaleY(point.v),
        style.color,
        'data-point data-series="' + options.key + '" data-date="' + point.d + '"',
        radius,
      );
    });
    var lastPoint = options.points[options.points.length - 1];
    if (lastPoint)
      line +=
        '<text x="' +
        Math.min(WIDTH - PADDING_RIGHT - 2, Math.max(PADDING_LEFT + 2, scaleX(lastPoint.d))).toFixed(1) +
        '" y="' +
        (scaleY(lastPoint.v) - 10).toFixed(1) +
        '" text-anchor="' +
        (scaleX(lastPoint.d) > WIDTH - 40 ? 'end' : 'middle') +
        '" font-size="14" font-weight="700">' +
        formatNumber(lastPoint.v, options.decimals == null ? 1 : options.decimals) +
        '</text>';
    return svgHeader('chart line', WIDTH + ' ' + HEIGHT, options.title, options.description) + grid + line + '</svg>';
  }
  function sparkline(points, title, description) {
    var WIDTH = 72,
      HEIGHT = 28,
      values = points.map(function (point) {
        return point.v;
      }),
      minimum = Math.min.apply(null, values),
      maximum = Math.max.apply(null, values),
      valueSpan = maximum - minimum || 1;
    var svgStart = svgHeader('sparkline', WIDTH + ' ' + HEIGHT, title, description).replace(
      'width="100%"',
      'width="72" height="28"',
    );
    if (points.length < 2)
      return (
        svgStart +
        '<circle cx="' +
        WIDTH / 2 +
        '" cy="' +
        HEIGHT / 2 +
        '" r="4" fill="#1f7f8e" stroke="' +
        INK_COLOR +
        '" stroke-width="1.5"/></svg>'
      );
    var coordinates = points.map(function (point, index) {
      return [
        (4 + (index * (WIDTH - 8)) / (points.length - 1)).toFixed(1),
        (HEIGHT - 5 - ((point.v - minimum) / valueSpan) * (HEIGHT - 10)).toFixed(1),
      ];
    });
    return (
      svgStart +
      '<polyline points="' +
      coordinates
        .map(function (point) {
          return point.join(',');
        })
        .join(' ') +
      '" fill="none" stroke="#1f7f8e" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/><circle cx="' +
      coordinates[coordinates.length - 1][0] +
      '" cy="' +
      coordinates[coordinates.length - 1][1] +
      '" r="3.5" fill="#1f7f8e" stroke="' +
      INK_COLOR +
      '" stroke-width="1.5"/></svg>'
    );
  }
  /* Barras por semana. items: {l, v, c (total previsto, opcional), t (texto do valor), empty} */
  function barChart(items, title, description, fill) {
    var WIDTH = 300,
      HEIGHT = 150,
      baseline = 112,
      topPadding = 22,
      count = items.length,
      gap = 4,
      barWidth = Math.max(6, Math.min(26, (WIDTH - 16 - gap * (count - 1)) / count)),
      startX = (WIDTH - (barWidth * count + gap * (count - 1))) / 2;
    var maximum = 1;
    items.forEach(function (item) {
      maximum = Math.max(maximum, item.value, item.planned || 0);
    });
    var labelInterval = Math.ceil(count / 6),
      maximumIndex = -1,
      maximumValue = -1;
    items.forEach(function (item, index) {
      if (item.value > maximumValue) {
        maximumValue = item.value;
        maximumIndex = index;
      }
    });
    var svg =
      '<line x1="6" x2="' +
      (WIDTH - 6) +
      '" y1="' +
      baseline +
      '" y2="' +
      baseline +
      '" stroke="' +
      INK_COLOR +
      '" stroke-width="2"/>';
    items.forEach(function (item, index) {
      var left = startX + index * (barWidth + gap),
        barHeight = (item.value / maximum) * (baseline - topPadding),
        top = baseline - barHeight;
      if (item.empty)
        svg +=
          '<rect data-bar="empty" x="' +
          left.toFixed(1) +
          '" y="' +
          (baseline - 8) +
          '" width="' +
          barWidth.toFixed(1) +
          '" height="8" fill="none" stroke="#7d6a58" stroke-width="1.5" stroke-dasharray="3 3"/>';
      else {
        if (item.planned) {
          var innerHeight = (item.planned / maximum) * (baseline - topPadding);
          svg +=
            '<rect data-bar="plan" x="' +
            left.toFixed(1) +
            '" y="' +
            (baseline - innerHeight).toFixed(1) +
            '" width="' +
            barWidth.toFixed(1) +
            '" height="' +
            innerHeight.toFixed(1) +
            '" fill="none" stroke="' +
            INK_COLOR +
            '" stroke-width="1.5" stroke-dasharray="3 2"/>';
        }
        if (item.value > 0)
          svg +=
            '<rect data-bar="value" x="' +
            left.toFixed(1) +
            '" y="' +
            top.toFixed(1) +
            '" width="' +
            barWidth.toFixed(1) +
            '" height="' +
            Math.max(barHeight, 1).toFixed(1) +
            '" fill="' +
            (fill || '#f8d96a') +
            '" stroke="' +
            INK_COLOR +
            '" stroke-width="2"/>';
        if (count <= 13 || index === maximumIndex || index === count - 1)
          svg +=
            '<text x="' +
            (left + barWidth / 2).toFixed(1) +
            '" y="' +
            (Math.min(top, baseline - ((item.planned || 0) / maximum) * (baseline - topPadding)) - 5).toFixed(1) +
            '" text-anchor="middle" font-size="12" font-weight="700">' +
            escapeHtml(item.valueLabel) +
            '</text>';
      }
      if (index % labelInterval === 0 || index === count - 1)
        svg +=
          '<text x="' +
          (left + barWidth / 2).toFixed(1) +
          '" y="' +
          (baseline + 18) +
          '" text-anchor="middle" font-size="12">' +
          escapeHtml(item.label) +
          '</text>';
    });
    return svgHeader('chart bars', WIDTH + ' ' + HEIGHT, title, description) + svg + '</svg>';
  }
  function heatmap(days, columns) {
    var WIDTH = 300,
      labelPadding = 16,
      cellSize = Math.min(18, Math.floor((WIDTH - labelPadding - 4) / columns)),
      HEIGHT = 6 + 7 * cellSize + 4,
      svg = '',
      row,
      column;
    ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].forEach(function (initial, index) {
      svg +=
        '<text x="8" y="' +
        (6 + index * cellSize + cellSize * 0.72).toFixed(1) +
        '" text-anchor="middle" font-size="' +
        Math.min(11, cellSize) +
        '" fill="#6b5546" style="fill:var(--muted)">' +
        initial +
        '</text>';
    });
    days.forEach(function (day, index) {
      column = Math.floor(index / 7);
      row = index % 7;
      var left = labelPadding + column * cellSize,
        top = 6 + row * cellSize;
      svg +=
        '<rect data-date="' +
        day.d +
        '" data-level="' +
        day.level +
        '" class="heatmap-cell' +
        (day.future ? ' is-future' : ' level-' + day.level) +
        '" x="' +
        (left + 1) +
        '" y="' +
        top +
        '" width="' +
        (cellSize - 2) +
        '" height="' +
        (cellSize - 2) +
        '" rx="2"/>';
      if (day.workoutDone || day.runDone || day.activityDone)
        svg +=
          '<circle data-done class="heatmap-done-dot" cx="' +
          (left + cellSize / 2).toFixed(1) +
          '" cy="' +
          (top + (cellSize - 2) / 2).toFixed(1) +
          '" r="' +
          Math.max(1.6, cellSize * 0.17).toFixed(1) +
          '"/>';
    });
    return { content: svg, width: WIDTH, height: HEIGHT };
  }

  var ForjaComponents = (window.ForjaComponents = window.ForjaComponents || {});
  ForjaComponents.tableHtml = tableHtml;
  ForjaComponents.chartBox = chartBox;
  ForjaComponents.svgHeader = svgHeader;
  ForjaComponents.SERIES_STYLES = SERIES_STYLES;
  ForjaComponents.lineChart = lineChart;
  ForjaComponents.sparkline = sparkline;
  ForjaComponents.barChart = barChart;
  ForjaComponents.heatmap = heatmap;
})();
