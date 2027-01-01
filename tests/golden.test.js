/* Trava de dados: o estado migrado, o XP, o nível e a sequência de backups reais não podem mudar.
   O esperado foi gravado no commit base (4953d71). Só regrave (--write) se a regra mudar de propósito. */
const assert = require('assert');
const fileSystem = require('fs');
const path = require('path');
const core = require('../app/core.js');

const FIXTURES = path.join(__dirname, 'fixtures');
const EXPECTED_FILE = path.join(FIXTURES, 'golden-expected.json');
const TODAY = '2027-01-01';
const INPUTS = ['v1-backup.json', 'golden-v2-rich.json'];

function describeState(fileName) {
  const input = JSON.parse(fileSystem.readFileSync(path.join(FIXTURES, fileName), 'utf8'));
  const state = core.migrate(input, TODAY);
  const totalXP = core.totalXP(state);
  return {
    state: JSON.stringify(state),
    totalXP: totalXP,
    level: core.levelInfo(totalXP).level,
    streak: core.streak(state, TODAY),
  };
}

if (process.argv.includes('--write')) {
  const expected = {};
  for (const fileName of INPUTS) expected[fileName] = describeState(fileName);
  fileSystem.writeFileSync(EXPECTED_FILE, JSON.stringify(expected, null, 2) + '\n');
  console.log('golden: esperado regravado');
} else {
  const expected = JSON.parse(fileSystem.readFileSync(EXPECTED_FILE, 'utf8'));
  for (const fileName of INPUTS) {
    const actual = describeState(fileName);
    assert.deepStrictEqual(
      JSON.parse(actual.state),
      JSON.parse(expected[fileName].state),
      `${fileName}: estado migrado`,
    );
    assert.strictEqual(actual.state, expected[fileName].state, `${fileName}: estado migrado (texto)`);
    assert.strictEqual(actual.totalXP, expected[fileName].totalXP, `${fileName}: XP`);
    assert.strictEqual(actual.level, expected[fileName].level, `${fileName}: nível`);
    assert.strictEqual(actual.streak, expected[fileName].streak, `${fileName}: sequência`);
    console.log('ok', fileName, `XP ${actual.totalXP}, nível ${actual.level}, sequência ${actual.streak}`);
  }
}
