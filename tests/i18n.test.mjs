import test from 'node:test';
import assert from 'node:assert/strict';
import {EN} from '../src/i18n-en.js';
import {STUDY_MODES} from '../src/study.js';
import {solveDetailed} from '../src/algebra.js';

// O idioma é detectado na importação: força inglês, independentemente do idioma do sistema.
Object.defineProperty(globalThis,'navigator',{value:{language:'en-US',languages:['en-US']},configurable:true});
const {tr,isEnglish,APP_NAME}=await import('../src/i18n.js');

test('o idioma forçado é inglês e o nome do app acompanha',()=>{
 assert.equal(isEnglish,true);
 assert.equal(APP_NAME,'AGLA Calculator');
});

test('cada tradução preserva as mesmas lacunas do texto em português',()=>{
 const slots=text=>[...text.matchAll(/\{\d+\}/g)].map(m=>m[0]).sort().join();
 for(const [pt,en] of Object.entries(EN))assert.equal(slots(en),slots(pt),pt);
});

test('frases fixas, modelos com valores e textos concatenados são traduzidos',()=>{
 assert.equal(tr('Produto escalar'),'Dot product');
 assert.equal(tr('Resultado copiado para A'),'Result copied to A');
 assert.equal(tr('Os versores são opostos: os vetores são paralelos, com sentidos opostos.'),'The unit vectors are opposite: the vectors are parallel, pointing opposite ways.');
 assert.equal(tr('k = -1 ou k = 1'),'k = -1 or k = 1');
 assert.equal(tr('k ≠ -1 e k ≠ 1: SPD (solução única)'),'k ≠ -1 and k ≠ 1: Determined (unique solution)');
 assert.equal(tr('0 ≤ e < 1'),'0 ≤ e < 1');
 const r=solveDetailed('2, 1; 1, 3','5, 7');
 assert.ok(!/[ãçéíóú]|\b(posto|igual|incógnita)\b/.test(tr(`Sistema possível e determinado (SPD): solução única. ${r.explanation}`)));
});

test('rótulos, ajudas e operações dos modos de estudo têm tradução',()=>{
 const missing=[];
 for(const config of Object.values(STUDY_MODES)){
  for(const text of [config.title,config.tag,...config.operations.map(op=>op.name)])if(tr(text)===text)missing.push(text);
  for(const field of Object.values(config.fields)){
   for(const text of [field.label,field.help,...(field.options??[]).map(option=>option[1])])if(text&&/\p{L}{3}/u.test(text)&&tr(text)===text&&/[ãõçáéíóúâêô]|\b(de|do|da|com|para|uma)\b/.test(text))missing.push(text);
  }
 }
 assert.deepEqual(missing,[]);
});
