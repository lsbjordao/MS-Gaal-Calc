import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {APP_VERSION} from '../src/version.js';

const read=path=>readFileSync(new URL(`../${path}`,import.meta.url),'utf8');

test('a versão exibida, o cache e o pacote da Store usam o mesmo número', ()=>{
 assert.match(APP_VERSION,/^\d+\.\d+\.\d+$/);
 assert.equal(read('sw.js').match(/const CACHE='agla-shell-v([^']+)'/)[1],APP_VERSION,'sw.js: troque o nome do cache');
 assert.equal(JSON.parse(read('desktop/package.json')).version,APP_VERSION,'desktop/package.json');
 const lock=JSON.parse(read('desktop/package-lock.json'));
 assert.equal(lock.version,APP_VERSION,'desktop/package-lock.json');
 assert.equal(lock.packages[''].version,APP_VERSION,'desktop/package-lock.json (packages[""])');
});
