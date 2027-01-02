/* Ícones SVG. */
(function () {
  'use strict';
  var INK_COLOR = window.ForjaComponents.INK_COLOR;

  var HABIT_ICON_NAMES = {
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
  /* ---------- ícones ---------- */
  var iconPaths = {
    swords:
      '<path d="M14.5 17.5 3 6V3h3l11.5 11.5M13 19l6-6M16 16l4 4M19 21l2-2M14.5 6.5 18 3h3v3l-3.5 3.5M5 14l4 4M7 17l-3 3M3 19l2 2"/>',
    scroll:
      '<path d="M15 12h-5M15 8h-5M19 17V5a2 2 0 0 0-2-2H4M8 21h12a2 2 0 0 0 2-2v-1a1 1 0 0 0-1-1H11a1 1 0 0 0-1 1v1a2 2 0 1 1-4 0V5a2 2 0 1 0-4 0v2a1 1 0 0 0 1 1h3"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M19.1 4.9 17 7M7 17l-2.1 2.1"/>',
    flame: '<path d="M12 3c1 4 5 6 5 11a5 5 0 0 1-10 0c0-3 2-4 3-7 1 1 1 2 2 3 1-2 1-4 0-7z"/>',
    snow: '<path d="M12 2v20M4.9 7l14.2 10M4.9 17 19.1 7M9 3.5l3 2.5 3-2.5M9 20.5l3-2.5 3 2.5"/>',
    play: '<path d="M7 4v16l13-8z"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.1"/>',
    pencil: '<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    chev: '<path d="m6 9 6 6 6-6"/>',
    swap: '<path d="M4 8h14M14 4l4 4-4 4M20 16H6M10 12l-4 4 4 4"/>',
    left: '<path d="m15 6-6 6 6 6"/>',
    right: '<path d="m9 6 6 6-6 6"/>',
    bolt: '<path d="M13 2 3 14h9l-1 8 10-12h-9z"/>',
    check: '<path d="M5 12l4 4 10-10"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    fist: '<path d="M7 11V8a2 2 0 0 1 4 0v-1a2 2 0 0 1 4 0v1a2 2 0 0 1 4 0v6a6 6 0 0 1-6 6h-1a6 6 0 0 1-6-6v-3z"/>',
    person: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4.500 4-6 8-6s7 1.500 8 6"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    scale: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 9a4 4 0 0 1 8 0z M12 9l2-2"/>',
  };
  function activityIcon(iconName) {
    return iconPaths[iconName] ? renderIcon(iconName, 28, INK_COLOR, 2) : habitIcon(iconName);
  }
  function renderIcon(name, size, color, strokeWidth, fill) {
    return (
      '<svg width="' +
      (size || 24) +
      '" height="' +
      (size || 24) +
      '" viewBox="0 0 24 24" fill="' +
      (fill || 'none') +
      '" stroke="' +
      (color || 'currentColor') +
      '" stroke-width="' +
      (strokeWidth || 2.2) +
      '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      iconPaths[name] +
      '</svg>'
    );
  }
  function habitIcon(habitId) {
    var name =
      'width="40" height="40" viewBox="0 0 48 48" stroke="' +
      INK_COLOR +
      '" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"';
    if (habitId === 'water')
      return (
        '<svg ' +
        name +
        '><rect x="19" y="3" width="10" height="6" rx="1" fill="#1f7f8e"/><path d="M20 9h8v5l5 6v21a3 3 0 0 1-3 3H18a3 3 0 0 1-3-3V20l5-6z" fill="#bfe3ea"/><path d="M15 28c3-2 5 2 9 0s6 2 9 0" fill="none"/><path d="M33 22h4a3 3 0 0 1 0 8h-4" fill="none"/></svg>'
      );
    if (habitId === 'protein')
      return (
        '<svg ' +
        name +
        '><ellipse cx="24" cy="38" rx="19" ry="6" fill="#fcf5e8"/><path d="M30 9c6 0 11 5 9 12-1 6-7 10-13 9l-9 8a4 4 0 1 1-5-5l8-9c-1-6 4-15 10-15z" fill="#e8a64a"/><path d="M28 14c3 0 5 2 5 4" fill="none"/></svg>'
      );
    if (habitId === 'sleep')
      return (
        '<svg ' +
        name +
        '><path d="M7 14c11-5 23-5 34 0 3 9 3 13 0 21-11 5-23 5-34 0-3-8-3-12 0-21z" fill="#d9d0fa"/><path d="M14 20c4 2 4 6 0 8M34 20c-4 2-4 6 0 8" fill="none"/></svg>'
      );
    if (habitId === 'steps')
      return (
        '<svg ' +
        name +
        '><path d="M5 34c0-5 3-8 7-8l7-3 5 5h11c5 0 8 3 8 7v4H5z" fill="#f3c27a"/><path d="M5 38h38M19 23l-2 5M24 28l-2 4" fill="none"/></svg>'
      );
    if (habitId === 'ice')
      return (
        '<svg ' +
        name +
        '><circle cx="24" cy="24" r="19" fill="#d3ecef"/><path d="M24 8v32M10 16l28 16M10 32l28-16M19 10l5 4 5-4M19 38l5-4 5 4" fill="none" stroke="#1f7f8e"/></svg>'
      );
    if (habitId === 'weight')
      return (
        '<svg ' +
        name +
        '><rect x="6" y="8" width="36" height="32" rx="5" fill="#fcf5e8"/><path d="M14 20a10 10 0 0 1 20 0z" fill="#f8d96a"/><path d="M24 20l4-6" fill="none"/></svg>'
      );
    return '';
  }

  var ForjaComponents = (window.ForjaComponents = window.ForjaComponents || {});
  ForjaComponents.HABIT_ICON_NAMES = HABIT_ICON_NAMES;
  ForjaComponents.activityIcon = activityIcon;
  ForjaComponents.renderIcon = renderIcon;
  ForjaComponents.habitIcon = habitIcon;
})();
