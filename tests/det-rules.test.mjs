import test from 'node:test';
import assert from 'node:assert/strict';
import {determinantOfExpression as f} from '../src/det-rules.js';
import {evaluateAlgebra} from '../src/algebra.js';

test('det(2AᵀB) com ordem 3, det A = 2 e det B = −3 vale −48',()=>{
 for(const expression of ['2*transpose(A)*B','det(2*transpose(A)*B)','2AᵀB','2*A^T*B','2 · Aᵀ · B']){
  const r=f('3',{A:'2',B:'-3'},expression);assert.equal(r.exactText,'-48',expression);
 }
 const steps=f('3',{A:'2',B:'-3'},'2*transpose(A)*B').extra.steps;
 assert.ok(steps.some(s=>/2³/.test(s)));assert.ok(steps.some(s=>/transposta não muda/.test(s)));
});

test('inversa, potência, escalar negativo, frações e raízes',()=>{
 assert.equal(f('2',{A:'4',B:'-2'},'3*inv(A)*B^2').exactText,'9');
 assert.equal(f('3',{A:'2'},'inv(2*A)').exactText,'1/16');
 assert.equal(f('2',{A:'2',B:'3'},'transpose(A*B)^3').exactText,'216');
 assert.equal(f('3',{A:'2'},'-A').exactText,'-2');
 assert.equal(f('4',{A:'1/2'},'A^-1').exactText,'2');
 assert.equal(f('3',{A:'2'},'A/2').exactText,'1/4');
 assert.equal(f('3',{A:'sqrt(2)'},'2A').exactText,'8√2');
 assert.equal(f('3',{A:'2',B:'-3'},'det(A)*det(B)').exactText,'-6');
});

test('casos não determinados ou inválidos são explicados',()=>{
 assert.throws(()=>f('3',{A:'2',B:'-3'},'A+B'),/não se distribui na soma/);
 assert.throws(()=>f('3',{A:'0'},'inv(A)'),/não tem inversa/);
 assert.throws(()=>f('3',{A:'2'},'A*B'),/det B não foi informado/);
 assert.throws(()=>f('3',{A:'2',B:'5'},'A/B'),/divisão por matriz/);
 assert.throws(()=>f('0',{A:'2'},'A'),/ordem/);
 assert.throws(()=>f('3',{A:'2'},'2*A)'),/Sobrou/);
});

test('as regras coincidem com o cálculo direto em matrizes concretas',()=>{
 const A='1, 2, 0; 0, 1, 3; 1, 0, 1',B='1, 0, 2; 0, -1, 1; 1, 1, 0';
 const dA=evaluateAlgebra('det(A)',{A}).value,dB=evaluateAlgebra('det(B)',{B}).value;
 for(const [rules,direct] of [['2*transpose(A)*B','det(2*transpose(A)*B)'],['inv(A)*B^2','det(inv(A)*B*B)'],['3*A*inv(B)','det(3*A*inv(B))']]){
  const expected=evaluateAlgebra(direct,{A,B}).value;
  assert.ok(Math.abs(f('3',{A:String(dA),B:String(dB)},rules).value-expected)<1e-9,rules);
 }
});
