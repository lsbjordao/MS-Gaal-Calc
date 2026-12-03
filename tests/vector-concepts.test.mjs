import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../src/vector-concepts.js';
import {GaalError} from '../src/math.js';

test('produto misto zero permite concluir coplanaridade e dependência linear',()=>{
 const r=C.interpretTripleProduct('zero');
 assert.equal(r.value['Estão no mesmo plano'],'Sim');
 assert.equal(r.value['São linearmente independentes'],'Não');
 assert.equal(r.value['Volume do paralelepípedo'],'Zero');
 assert.equal(r.value['São ortogonais dois a dois'],'Não se pode concluir');
 assert.equal(r.value['Todos têm módulo zero'],'Não se pode concluir');
 assert.ok(r.extra.steps.some(s=>s.includes('linearmente dependentes')));
});

test('produto misto não zero caracteriza três vetores independentes no espaço',()=>{
 const r=C.interpretTripleProduct('nonzero');
 assert.equal(r.value['Estão no mesmo plano'],'Não');
 assert.equal(r.value['São linearmente independentes'],'Sim');
 assert.equal(r.value['Volume do paralelepípedo'],'Diferente de zero');
 assert.equal(r.value['São ortogonais dois a dois'],'Não se pode concluir');
 assert.equal(r.value['Todos têm módulo zero'],'Não: nenhum deles é nulo');
});

test('identidades do enunciado são axiomas, existência de produto escalar não é',()=>{
 for(const id of ['additiveIdentity','additiveInverse','vectorDistributivity']){
  assert.equal(C.inspectVectorSpaceProperty(id).value['É axioma de espaço vetorial'],'Sim');
 }
 const r=C.inspectVectorSpaceProperty('innerProduct');
 assert.equal(r.value['É axioma de espaço vetorial'],'Não');
 assert.match(r.note,/estrutura adicional/i);
 assert.ok(r.extra.steps.some(s=>s.includes('ku')&&s.includes('u · v')));
});

test('demais propriedades fundamentais incluem as duas distributividades',()=>{
 for(const id of ['additionClosure','scalarClosure','additiveAssociativity','additiveCommutativity','scalarDistributivity','scalarCompatibility','scalarIdentity']){
  assert.equal(C.inspectVectorSpaceProperty(id).value['É axioma de espaço vetorial'],'Sim');
 }
});

test('condições e propriedades desconhecidas são rejeitadas',()=>{
 for(const input of ['', 'unknown', null, 'toString','constructor']){
  assert.throws(()=>C.interpretTripleProduct(input),GaalError);
  assert.throws(()=>C.inspectVectorSpaceProperty(input),GaalError);
 }
});
