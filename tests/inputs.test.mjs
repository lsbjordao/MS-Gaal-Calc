import test from 'node:test';
import assert from 'node:assert/strict';
import {parseFormInputs, formInputKeys} from '../src/inputs.js';
import * as M from '../src/math.js';

test('distância, ponto médio e reta AB dispensam o ponto C',()=>{
 for(const [operation,run,want] of [
  ['distance',M.distance,5],
  ['midpoint',M.midpoint,[1.5,2]],
  ['line',M.line2,{a:-4,b:3,c:0,slope:4/3,direction:[3,4]}]
 ]){
  for(const c of ['', 'inválido', '7,8,9']){
   const input=parseFormInputs('geometry',{a:'0,0',b:'3,4',c},operation);
   assert.deepEqual(input,{a:[0,0],b:[3,4]},operation);
   assert.deepEqual(run(input.a,input.b),want,operation);
  }
  assert.throws(()=>parseFormInputs('geometry',{a:'0,0',b:'',c:'1,2'},operation),M.GaalError);
 }
});

test('área, plano e circunferência por três pontos continuam exigindo C',()=>{
 for(const operation of ['area','plane','circle']){
  assert.deepEqual(formInputKeys('geometry',operation),['a','b','c']);
  for(const c of ['', 'inválido'])assert.throws(()=>parseFormInputs('geometry',{a:'0,0',b:'3,0',c},operation),M.GaalError);
 }
 const {a,b,c}=parseFormInputs('geometry',{a:'0,0',b:'3,0',c:'0,4'},'area');
 assert.equal(M.triangleArea(a,b,c),6);
});

test('operações com dois vetores dispensam w vazio ou inválido',()=>{
 for(const operation of ['vadd','vsub','dot','cross','angle','proj','distance','classify']){
  for(const c of ['', 'inválido']){
   const input=parseFormInputs('vectors',{a:'4,0',b:'1,2',c},operation);
   assert.deepEqual(input,{a:[4,0],b:[1,2]},operation);
  }
  assert.throws(()=>parseFormInputs('vectors',{a:'4,0',b:'',c:'1,1'},operation),M.GaalError);
 }
 const {a,b}=parseFormInputs('vectors',{a:'4,0',b:'1,2',c:''},'vsub');
 assert.deepEqual(M.vsub(a,b),[3,-2]);
});

test('norma e versor exigem apenas u',()=>{
 for(const operation of ['norm','unit']){
  assert.deepEqual(formInputKeys('vectors',operation),['a']);
  const {a}=parseFormInputs('vectors',{a:'3,4',b:'',c:'inválido'},operation);
  assert.equal(M.norm(a),5);
  assert.throws(()=>parseFormInputs('vectors',{a:'',b:'1,2',c:'1,1'},operation),M.GaalError);
 }
});

test('classificação preserva componentes pequenas antes de comparar os vetores',()=>{
 for(const small of ['1e-14','1/100000000000000']){
  const {a,b}=parseFormInputs('vectors',{a:`${small},0`,b:`${small},${small}`,c:''},'classify');
  assert.deepEqual(a,[1e-14,0]);assert.deepEqual(b,[1e-14,1e-14]);
  const result=M.classifyVectors(a,b);
  assert.deepEqual(result.nullVectors,[]);assert.equal(result.orthogonal,false);assert.equal(result.equalNorms,false);
  assert.ok(Math.abs(result.angleDegrees-45)<1e-10);
 }
});

test('produto misto continua exigindo os três vetores',()=>{
 assert.deepEqual(formInputKeys('vectors','triple'),['a','b','c']);
 const input=parseFormInputs('vectors',{a:'1,0,0',b:'0,1,0',c:'0,0,1'},'triple');
 assert.equal(M.tripleProduct(input.a,input.b,input.c),1);
 for(const c of ['', 'inválido'])assert.throws(()=>parseFormInputs('vectors',{a:'1,0,0',b:'0,1,0',c},'triple'),M.GaalError);
});

test('determinante usa somente A, mesmo com B e escalar vazios ou inválidos',()=>{
 for(const unused of ['', 'inválido']){
  const {a}=parseFormInputs('matrices',{a:'5, 2; 2, -1',b:unused,k:unused},'det');
  assert.equal(M.det(a),-9);
 }
});

test('expressão preserva matrizes em texto e valida somente as referências na execução',()=>{
 const raw={a:'5,2;2,-1',b:'',c:'inválida',k:'',expression:'det(A)'};
 const parsed=parseFormInputs('matrices',raw,'expression');
 assert.equal(parsed.expression,'det(A)');
 assert.deepEqual(parsed.named,{A:raw.a,B:'',C:'inválida'});
 assert.deepEqual(formInputKeys('matrices','det'),['a']);
 assert.deepEqual(formInputKeys('matrices','expression'),['a','b','c','expression']);
 assert.deepEqual(formInputKeys('systems','rankcoef'),['a']);
 assert.equal(parseFormInputs('systems',{a:'1,0;0,1',b:''},'rankcoef').a.length,2);
});

test('determinante continua rejeitando A vazia, inválida ou não quadrada',()=>{
 for(const a of ['', 'inválido', '1,2,3;4,5,6']){
  assert.throws(()=>M.det(parseFormInputs('matrices',{a,b:'',k:''},'det').a),M.GaalError);
 }
});

test('operações binárias exigem B, mas dispensam o escalar',()=>{
 for(const [operation,run,want] of [
  ['matadd',M.matadd,[[6,2],[2,0]]],
  ['matsub',M.matsub,[[4,2],[2,-2]]],
  ['matmul',M.matmul,[[5,2],[2,-1]]]
 ]){
  const {a,b}=parseFormInputs('matrices',{a:'5,2;2,-1',b:'1,0;0,1',k:''},operation);
  assert.deepEqual(run(a,b),want);
  for(const invalid of ['', 'inválido']){
   assert.throws(()=>parseFormInputs('matrices',{a:'5,2;2,-1',b:invalid,k:'2'},operation),M.GaalError);
  }
 }
});

test('escala e potência exigem k, mas dispensam B',()=>{
 for(const [operation,run,want] of [
  ['scale',({a,k})=>M.mscale(k,a),[[4,0],[0,6]]],
  ['power',({a,k})=>M.power(a,k),[[4,0],[0,9]]]
 ]){
  assert.deepEqual(run(parseFormInputs('matrices',{a:'2,0;0,3',b:'',k:'2'},operation)),want);
  for(const invalid of ['', 'inválido']){
   assert.throws(()=>parseFormInputs('matrices',{a:'2,0;0,3',b:'1,0;0,1',k:invalid},operation),M.GaalError);
  }
 }
});

test('validação de formulários não arredonda denominadores exatos para zero',()=>{
 const a='1/(1-0.99999999999999),0;0,1';
 assert.equal(parseFormInputs('matrices',{a,b:'',k:''},'det').a[0][0],100000000000000);
 const system=parseFormInputs('systems',{a,b:'1/(1-0.99999999999999),1'},'solve');
 assert.deepEqual(system.b,[100000000000000,1]);
});

test('reta por dois pontos nos gráficos 2D e 3D usa só os pontos A e B',()=>{
 assert.deepEqual(formInputKeys('graph2d','line'),['a','b']);
 assert.deepEqual(formInputKeys('graph3d','line'),['a','b']);
 assert.equal(formInputKeys('graph2d','vectors'),null);
});
