import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';

const require=createRequire(import.meta.url);
const {LEVELS,stepZoom,zoomDirection,savedZoom}=require('../desktop/zoom.js');
const key=(key,extra={})=>({type:'keyDown',control:true,meta:false,alt:false,key,code:'',...extra});

test('zoom do app da Store: passos de 50 % a 300 %', ()=>{
 assert.equal(stepZoom(1,1),1.1);
 assert.equal(stepZoom(1,-1),.9);
 assert.equal(stepZoom(1.75,0),1);
 assert.equal(stepZoom(3,1),3,'para no máximo');
 assert.equal(stepZoom(.5,-1),.5,'para no mínimo');
 assert.equal(stepZoom(1.2,1),1.25,'valor fora da lista vai ao próximo passo');
 let factor=1;for(let i=0;i<LEVELS.length;i++)factor=stepZoom(factor,1);
 assert.equal(factor,3);
});

test('zoom do app da Store: atalhos de teclado', ()=>{
 assert.equal(zoomDirection(key('=')),1);
 assert.equal(zoomDirection(key('+')),1);
 assert.equal(zoomDirection(key('+',{code:'NumpadAdd'})),1);
 assert.equal(zoomDirection(key('-')),-1);
 assert.equal(zoomDirection(key('-',{code:'NumpadSubtract'})),-1);
 assert.equal(zoomDirection(key('0',{code:'Digit0'})),0);
 assert.equal(zoomDirection(key('=',{control:false,meta:true})),1,'Cmd no macOS');
 assert.equal(zoomDirection(key('=',{control:false})),null,'sem Ctrl, a tecla vai para a calculadora');
 assert.equal(zoomDirection(key('k')),null,'Ctrl+K continua sendo a busca');
 assert.equal(zoomDirection(key('=',{alt:true})),null);
 assert.equal(zoomDirection(key('=',{type:'keyUp'})),null);
});

test('zoom do app da Store: valor salvo', ()=>{
 assert.equal(savedZoom('{"zoomFactor":1.25}'),1.25);
 assert.equal(savedZoom('{"zoomFactor":7}'),1);
 assert.equal(savedZoom('lixo'),1);
});

test('o pacote do Electron leva todo arquivo local exigido por main.js', ()=>{
 const main=readFileSync(new URL('../desktop/main.js',import.meta.url),'utf8');
 const config=require('node:fs').readFileSync(new URL('../desktop/electron-builder.config.cjs',import.meta.url),'utf8');
 const files=JSON.parse(config.match(/files: (\[[^\]]*\])/)[1].replace(/'/g,'"'));
 const local=[...main.matchAll(/require\('\.\/([^']+)'\)/g)].map(m=>m[1]);
 assert.ok(local.includes('zoom.js'));
 assert.deepEqual(local.filter(file=>!files.includes(file)),[]);
});
