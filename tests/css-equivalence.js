/* Trava do refactor: sem olhar os seletores, as regras e declarações do CSS continuam as mesmas.
   Uso: node tests/css-equivalence.js [--allow-additions] [referência-git-base]
   - tools/rename-map.json: nomes novos de variáveis CSS e keyframes;
   - tools/dead-css.json: regras removidas ou alteradas de propósito, uma a uma. */
const childProcess = require('child_process');
const fileSystem = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const allowAdditions = process.argv.includes('--allow-additions');
const baseReference = process.argv.slice(2).find((argument) => !argument.startsWith('--')) || '4953d71';

function readToolFile(name, fallback) {
  const file = path.join(ROOT, 'tools', name);
  return fileSystem.existsSync(file) ? JSON.parse(fileSystem.readFileSync(file, 'utf8')) : fallback;
}

const renameMap = readToolFile('rename-map.json', {});
const deadCss = readToolFile('dead-css.json', {});

/* Prettier muda só a escrita: aspas, zeros, caixa das cores e espaços. */
function normalizeText(text) {
  return text
    .toLowerCase()
    .replace(/["']/g, '')
    .replace(/\s+/g, ' ')
    .replace(/ ?([(),:;{}>+~*/!]) ?/g, '$1')
    .replace(/(^|[^\d.])0+\.(\d)/g, '$1.$2')
    .replace(/(\.\d*?[1-9])0+(?!\d)/g, '$1')
    .trim();
}

/* Devolve a lista ordenada de regras: { context, selector, declarations }. */
function parseRules(css) {
  const source = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const rules = [];
  const context = [];
  let buffer = '';
  let selector = null;
  let quote = '';
  let depth = 0;
  for (const character of source) {
    if (quote) {
      buffer += character;
      if (character === quote) quote = '';
      continue;
    }
    if (character === '"' || character === "'") {
      quote = character;
      buffer += character;
      continue;
    }
    if (character === '(') depth += 1;
    if (character === ')') depth -= 1;
    if (character === '{' && depth === 0) {
      const prelude = buffer.trim();
      buffer = '';
      if (/^@(media|supports|keyframes)/.test(prelude)) context.push(prelude);
      else selector = prelude;
    } else if (character === '}' && depth === 0) {
      if (selector !== null) {
        rules.push({ context: context.slice(), selector, body: buffer });
        selector = null;
      } else context.pop();
      buffer = '';
    } else buffer += character;
  }
  return rules;
}

function splitDeclarations(body) {
  const parts = [];
  let current = '';
  let depth = 0;
  let quote = '';
  for (const character of body) {
    if (quote) {
      current += character;
      if (character === quote) quote = '';
      continue;
    }
    if (character === '"' || character === "'") quote = character;
    if (character === '(') depth += 1;
    if (character === ')') depth -= 1;
    if (character === ';' && depth === 0) {
      parts.push(current);
      current = '';
    } else current += character;
  }
  parts.push(current);
  return parts.filter((part) => part.trim());
}

function applyNames(text) {
  let result = text;
  for (const [oldName, newName] of Object.entries(renameMap.cssVariables || {})) {
    result = result.replace(new RegExp(`${oldName}(?![\\w-])`, 'g'), newName);
  }
  for (const [oldName, newName] of Object.entries(renameMap.keyframes || {})) {
    result = result.replace(new RegExp(`(^|[\\s:,])${oldName}(?=$|[\\s,;!])`, 'g'), `$1${newName}`);
  }
  return result;
}

/* Os tempos de transição e animação mudam de propósito (são conferidos no e2e9). */
function ignoreDurations(declaration) {
  if (!/^(transition|animation|--motion-)/.test(declaration)) return declaration;
  return declaration.replace(/(\d*\.?\d+)(ms|s)(?![\w-])/g, 'tempo');
}

/* A "forma" do seletor: sem os nomes, mas com combinadores e pseudo-classes. */
function selectorShape(selector) {
  return normalizeText(selector)
    .replace(/\[[^\]]*\]/g, '[x]')
    .replace(/[.#][a-z_][\w-]*/g, (name) => name[0] + 'x');
}

function describe(rule, mapNames) {
  const rename = mapNames ? applyNames : (text) => text;
  const isKeyframes = rule.context.some((prelude) => prelude.startsWith('@keyframes'));
  const context = rule.context.map((prelude) => {
    const name = /^@keyframes\s+([\w-]+)/.exec(prelude);
    if (name && mapNames) return '@keyframes ' + ((renameMap.keyframes || {})[name[1]] || name[1]);
    return normalizeText(prelude);
  });
  const declarations = splitDeclarations(rule.body).map((declaration) =>
    ignoreDurations(normalizeText(rename(declaration))),
  );
  /* nos keyframes o "seletor" é o momento da animação: faz parte da regra */
  const shape = isKeyframes ? normalizeText(rule.selector) : selectorShape(rule.selector);
  return { key: JSON.stringify([context.map(normalizeText), declarations]), shape, selector: rule.selector };
}

const baseCss = childProcess.execFileSync('git', ['show', `${baseReference}:app/styles.css`], {
  cwd: ROOT,
  encoding: 'utf8',
});
const currentCss = fileSystem.readFileSync(path.join(ROOT, 'app', 'styles.css'), 'utf8');

const skipped = [...(deadCss.removed || []), ...(deadCss.changed || [])].map(normalizeText);
const unusedSkips = new Set(skipped);
const baseRules = parseRules(baseCss)
  .filter((rule) => {
    const isKeyframes = rule.context.find((prelude) => prelude.startsWith('@keyframes'));
    const label = normalizeText(isKeyframes ? isKeyframes : rule.selector);
    const key = skipped.find((entry) => entry === label);
    if (!key) return true;
    unusedSkips.delete(key);
    return false;
  })
  .map((rule) => describe(rule, true));
const currentRules = parseRules(currentCss).map((rule) => describe(rule, false));

const problems = [];
let position = 0;
for (const rule of baseRules) {
  if (allowAdditions) {
    let found = position;
    while (found < currentRules.length && currentRules[found].key !== rule.key) found += 1;
    if (found === currentRules.length) problems.push(`regra anterior sumiu ou mudou: ${rule.selector}`);
    else position = found + 1;
  } else {
    const current = currentRules[position];
    if (!current || current.key !== rule.key) {
      problems.push(
        `diferença na regra ${position}: antes "${rule.selector}", agora "${current ? current.selector : '(fim)'}"\n  ${rule.key}\n  ${current ? current.key : ''}`,
      );
      break;
    }
    if (current.shape !== rule.shape)
      problems.push(`seletor com outra forma: "${rule.selector}" -> "${current.selector}"`);
    position += 1;
  }
}
if (!allowAdditions && !problems.length && position !== currentRules.length) {
  problems.push(
    `há ${currentRules.length - position} regra(s) a mais, a partir de "${currentRules[position].selector}"`,
  );
}
for (const entry of unusedSkips) problems.push(`tools/dead-css.json cita uma regra que não existe na base: ${entry}`);

if (problems.length) {
  console.log(problems.slice(0, 20).join('\n'));
  console.log(`\ncss-equivalence: ${problems.length} problema(s)`);
  process.exit(1);
}
console.log(`css-equivalence: ${baseRules.length} regras da base preservadas (${currentRules.length} no atual).`);
