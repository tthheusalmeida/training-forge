/* Trava de arquivos: o que o index.html carrega, o que o sw.js guarda e o que existe no disco
   são a mesma lista. Uso: node tests/files.test.js */
const assert = require('assert');
const fileSystem = require('fs');
const path = require('path');

const APP = path.join(__dirname, '..', 'app');
const read = (name) => fileSystem.readFileSync(path.join(APP, name), 'utf8');

function filesOnDisk(directory) {
  return fileSystem.readdirSync(path.join(APP, directory), { withFileTypes: true }).flatMap((entry) => {
    const name = directory ? `${directory}/${entry.name}` : entry.name;
    if (entry.isDirectory()) return filesOnDisk(name);
    return /\.(js|css)$/.test(entry.name) && name !== 'sw.js' ? [name] : [];
  });
}

const page = read('index.html');
const scripts = [...page.matchAll(/<script src="([^"]+)"/g)].map((match) => match[1]);
const styles = [...page.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map((match) => match[1]);
const coreList = /var CORE = \[([\s\S]*?)\];/.exec(read('sw.js'))[1];
const cached = [...coreList.matchAll(/'([^']+)'/g)].map((match) => match[1]);

assert.ok(scripts.length > 2 && styles.length > 0, 'não achei os scripts e estilos no index.html');
assert.deepStrictEqual([...scripts, ...styles].sort(), filesOnDisk('').sort(), 'index.html e disco diferem');
assert.deepStrictEqual(
  cached.filter((name) => /\.(js|css)$/.test(name)).sort(),
  [...scripts, ...styles].sort(),
  'CORE do sw.js e index.html diferem',
);
for (const name of cached.filter((entry) => entry !== './'))
  assert.ok(fileSystem.existsSync(path.join(APP, name)), `o CORE lista um arquivo que não existe: ${name}`);
assert.strictEqual(scripts[scripts.length - 1], 'app.js', 'app.js é o último script');

console.log(`ok arquivos do app (${scripts.length} scripts, ${styles.length} estilo)`);
