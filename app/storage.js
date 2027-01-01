/* Chaves e leitura/gravação no localStorage. */
(function () {
  'use strict';
  var Forja = window.Forja;
  var context = window.ForjaContext;
  var today = window.ForjaComponents.today;

  var STORAGE_KEY = 'forja.v1';
  var KEY_CORRUPT = STORAGE_KEY + '.corrupt',
    KEY_PREVIOUS = STORAGE_KEY + '.prev',
    KEY_PREVIOUS_AT = STORAGE_KEY + '.prevAt',
    KEY_LAST_BACKUP = STORAGE_KEY + '.lastBackup',
    KEY_REAL_DATA = STORAGE_KEY + '.real',
    KEY_BACKUP_SNOOZE = STORAGE_KEY + '.bkpSnooze'; // .real: dados de antes do exemplo
  function readStorage(key) {
    try {
      return localStorage.getItem(key);
    } catch (error) {
      return null;
    }
  }
  function writeStorage(key, value) {
    try {
      localStorage.setItem(key, value);
      return true;
    } catch (error) {
      return false;
    }
  }
  /* Cópia de segurança de uma geração, antes de importar, carregar exemplo, apagar ou restaurar. */
  function hasData(state) {
    return Object.keys(state.logs).length > 0 || state.weights.length > 0;
  }
  /* Estado real do aparelho: no exemplo, o de antes dele (sem a cópia, vazio). */
  function realState() {
    if (!context.appState.settings.demo) return context.appState;
    try {
      var rawText = readStorage(KEY_REAL_DATA);
      if (rawText) return Forja.migrate(JSON.parse(rawText), today());
    } catch (error) {}
    return Forja.defaultState(today());
  }

  var ForjaStorage = (window.ForjaStorage = window.ForjaStorage || {});
  ForjaStorage.STORAGE_KEY = STORAGE_KEY;
  ForjaStorage.KEY_CORRUPT = KEY_CORRUPT;
  ForjaStorage.KEY_PREVIOUS = KEY_PREVIOUS;
  ForjaStorage.KEY_PREVIOUS_AT = KEY_PREVIOUS_AT;
  ForjaStorage.KEY_LAST_BACKUP = KEY_LAST_BACKUP;
  ForjaStorage.KEY_REAL_DATA = KEY_REAL_DATA;
  ForjaStorage.KEY_BACKUP_SNOOZE = KEY_BACKUP_SNOOZE;
  ForjaStorage.readStorage = readStorage;
  ForjaStorage.writeStorage = writeStorage;
  ForjaStorage.hasData = hasData;
  ForjaStorage.realState = realState;
})();
