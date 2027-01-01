/* Trava de nomes: classes, ids e atributos data-* escritos por extenso. Uso: node tests/naming.test.js */
const assert = require('assert');
const fileSystem = require('fs');
const path = require('path');

const APP = path.join(__dirname, '..', 'app');
const ABBREVIATIONS = (
  'btn sm cnt bk pt proj hab ex exh exm exn exs exrow hbody hdone hmain hrow hlink hl hlb hlt ' +
  'mlv mxp mst mbar sp1 sp2 sp3 sp4 sp6 cap rb h2 h3 hc hd tbl seg wd pex li chev iconbtn setw ico ferr xt'
).split(' ');

/* Arquivos .js do app, inclusive os de subpastas (componentes e telas). */
function scripts(directory) {
  return fileSystem.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(directory, entry.name);
    if (entry.isDirectory()) return scripts(full);
    return entry.name.endsWith('.js') ? [full] : [];
  });
}

const read = (file) => fileSystem.readFileSync(file, 'utf8');
const markup = [path.join(APP, 'index.html'), ...scripts(APP)].map(read).join('\n');
const css = read(path.join(APP, 'styles.css')).replace(/\/\*[\s\S]*?\*\/|url\([^)]*\)/g, '');

const found = { classe: new Set(), id: new Set(), 'data-*': new Set(), 'variável CSS': new Set() };
for (const match of css.matchAll(/\.([A-Za-z_][\w-]*)/g)) found.classe.add(match[1]);
for (const match of markup.matchAll(/\bclass="([\w -]*)/g))
  match[1]
    .split(' ')
    .filter(Boolean)
    .forEach((name) => found.classe.add(name));
for (const match of markup.matchAll(/\bid="([\w-]+)/g)) found.id.add(match[1]);
for (const match of markup.matchAll(/\bdata-([a-z][a-z0-9-]*)/g)) found['data-*'].add(match[1]);
for (const match of css.matchAll(/--([\w-]+)\s*:/g)) found['variável CSS'].add(match[1]);

const problems = [];
for (const [kind, names] of Object.entries(found)) {
  assert.ok(names.size > 5, `a varredura de ${kind} não achou quase nada: confira as expressões`);
  for (const name of names) {
    /* "id-" é o começo de um id montado em partes (ex.: id="switch-' + nome) */
    if (kind === 'data-*' && name === 'id') continue;
    const short = name.replace(/-$/, '').length < 3;
    if (short || ABBREVIATIONS.includes(name)) problems.push(`${kind} abreviada: ${name}`);
  }
}

assert.deepStrictEqual(problems, []);
console.log(
  'ok nomes por extenso (' +
    Object.entries(found)
      .map(([kind, names]) => `${names.size} ${kind}`)
      .join(', ') +
    ')',
);
