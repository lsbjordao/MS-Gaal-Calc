import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';

// O app funciona offline com os arquivos da lista FILES do sw.js; um módulo fora dela quebra o modo offline.
test('o cache do service worker inclui todos os módulos de src/',async()=>{
 const sw=await readFile(new URL('../sw.js',import.meta.url),'utf8');
 const files=JSON.parse(sw.match(/const FILES=(\[[^\]]*\])/)[1].replace(/'/g,'"'));
 const modules=(await readdir(new URL('../src/',import.meta.url))).filter(name=>name.endsWith('.js')).map(name=>`./src/${name}`);
 assert.deepEqual(modules.filter(path=>!files.includes(path)),[]);
 assert.deepEqual(files.filter(path=>path.startsWith('./src/')&&!modules.includes(path)),[]);
});
