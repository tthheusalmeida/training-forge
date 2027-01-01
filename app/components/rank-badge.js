/* Selo da patente: o ícone da família e as 3 estrelas ao lado. */
(function () {
  'use strict';
  var Forja = window.Forja;
  var escapeHtml = window.ForjaComponents.escapeHtml;

  /* Desenhos em 24×24. O número da classe é escrito por cima (famílias com classe). */
  var RANK_SHAPES = {
    junior: '<circle class="rank-shape is-junior" cx="12" cy="12" r="10"/>',
    intermediate: '<path class="rank-shape is-intermediate" d="M12 2 21 5v7c0 5-4 8.500-9 10-5-1.500-9-5-9-10V5Z"/>',
    senior: '<path class="rank-shape is-senior" d="M12 1.500 21 6.750v10.500L12 22.500 3 17.250V6.750Z"/>',
    knight:
      '<path class="rank-shape is-knight" d="M7 6 1 4l1.500 5L1 10l3 3-1 2 5 1ZM17 6l6-2-1.500 5 1.500 1-3 3 1 2-5 1Z"/>' +
      '<path class="rank-shape is-knight" d="M12 2.500 18 5v7c0 4.500-2.500 7.500-6 9.500-3.500-2-6-5-6-9.500V5Z"/>' +
      '<path class="rank-gem" d="M12 7.500 15 11l-3 4.500L9 11Z"/>',
    wizardKing: '<path class="rank-shape is-wizard-king" d="M2 7l5.500 4L12 3.500l4.500 7.500L22 7l-2.500 13h-15Z"/>',
  };
  var STAR_PATH = 'M12 2l3 6.500 7 .800-5.200 4.800 1.400 7L12 17.500 5.800 21.100l1.400-7L2 9.300l7-.800Z';

  function rankIcon(rank) {
    var classNumber = rank.classNumber
      ? '<text class="rank-number" x="12" y="16.500" text-anchor="middle">' + rank.classNumber + '</text>'
      : '';
    return (
      '<svg class="rank-icon" viewBox="0 0 24 24" aria-hidden="true">' +
      RANK_SHAPES[rank.family] +
      classNumber +
      '</svg>'
    );
  }

  function rankStars(filledStars, newStar) {
    var stars = '';
    for (var position = 1; position <= Forja.STARS_PER_RANK; position++) {
      var className = position <= filledStars ? ' is-lit' : '';
      if (position === newStar) className += ' is-new';
      stars +=
        '<svg class="rank-star' +
        className +
        '" viewBox="0 0 24 24" aria-hidden="true"><path d="' +
        STAR_PATH +
        '"/></svg>';
    }
    return '<span class="rank-stars" aria-hidden="true">' + stars + '</span>';
  }

  function rankLabel(rankIndex, filledStars) {
    return Forja.rankByIndex(rankIndex).name + ', ' + filledStars + ' de ' + Forja.STARS_PER_RANK + ' estrelas';
  }

  /* size: 'small' | 'medium' | 'large'. decorative: o elemento pai já descreve a patente.
     newStar: posição (1 a 3) da estrela que acabou de acender, para animar só ela. */
  function rankBadge(options) {
    var rank = Forja.rankByIndex(options.rankIndex);
    var accessibility = options.decorative
      ? 'aria-hidden="true"'
      : 'role="img" aria-label="' + escapeHtml(rankLabel(options.rankIndex, options.filledStars)) + '"';
    var sizeClass = 'is-' + options.size;
    return (
      '<span class="rank-badge ' +
      sizeClass +
      '" ' +
      accessibility +
      '>' +
      rankIcon(rank) +
      rankStars(options.filledStars, options.newStar) +
      (options.showName ? '<span class="rank-name" aria-hidden="true">' + escapeHtml(rank.name) + '</span>' : '') +
      '</span>'
    );
  }

  var ForjaComponents = (window.ForjaComponents = window.ForjaComponents || {});
  ForjaComponents.rankBadge = rankBadge;
  ForjaComponents.rankLabel = rankLabel;
})();
