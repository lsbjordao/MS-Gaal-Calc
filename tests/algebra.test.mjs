import test from 'node:test';
import assert from 'node:assert/strict';
import {evaluateAlgebra, solveDetailed} from '../src/algebra.js';

const question17={A:'5,2;2,-1',B:'14,-2;3,-1',C:'sqrt(6),sqrt(33);sqrt(2),-1'};
test('questão 17 combina matrizes nomeadas e racionaliza a resposta exata',()=>{
 const r=evaluateAlgebra('det(A)*det(B)/det(C)',question17);
 assert.equal(r.exactText,'6(√6 - √66)/5');
 assert.ok(Math.abs(r.value+6.8094583942233395)<1e-12);
 assert.ok(r.steps.some(s=>s.includes('det(A)')&&s.includes('-9')));
 assert.ok(r.steps.some(s=>s.includes('det(B)')&&s.includes('-8')));
 assert.ok(r.steps.some(s=>s.includes('det(C)')&&s.includes('√66')));
 assert.ok(r.steps.some(s=>/racionaliz/i.test(s)));
 assert.ok(r.steps.some(s=>s.includes('√6 - √66')&&s.includes('conjugado')));
 assert.ok(r.steps.some(s=>s.includes('6 − 66 = -60')));
 assert.equal(evaluateAlgebra(r.exactInput).exactText,r.exactText);
});

test('expressões matriciais encadeiam soma, transposta, inversa e potência',()=>{
 assert.deepEqual(evaluateAlgebra('2*transpose(A+B)',{A:'1,2;3,4',B:'1,0;0,1',C:'inválida'}).value,[[4,6],[4,10]]);
 assert.deepEqual(evaluateAlgebra('2(A+B)^T',{A:'1,2;3,4',B:'1,0;0,1'}).value,[[4,6],[4,10]]);
 assert.equal(evaluateAlgebra('det(2*inv(A))',{A:'2,1;1,-2'}).exactText,'-4/5');
 assert.deepEqual(evaluateAlgebra('A^-1*A',{A:'3,1;2,2'}).value,[[1,0],[0,1]]);
 assert.equal(evaluateAlgebra('det(A)',{A:'5,2;2,-1',B:'',C:''}).value,-9);
});

test('precedência, frações e raízes não passam por reconhecimento decimal',()=>{
 for(const [expression,want] of [['0.1+0.2','3/10'],['-2^2','-4'],['2^3^2','512'],['sqrt(18)','3√2'],['1/(sqrt(2)+sqrt(3))','-√2 + √3'],['6(√6-√66)/5','6(√6 - √66)/5']]){
  assert.equal(evaluateAlgebra(expression).exactText,want);
 }
});

test('funções fora do domínio exato continuam numéricas sem falsa forma exata',()=>{
 const r=evaluateAlgebra('sin(1)+1');
 assert.equal(r.exactText,null);
 assert.ok(Math.abs(r.value-(Math.sin(1)+1))<1e-14);
 assert.equal(evaluateAlgebra('sqrt(sqrt(2))').exactText,null);
});

test('interpretador rejeita campos ausentes, dimensões, singularidade e código',()=>{
 for(const [expression,context] of [
  ['det(B)',{A:'1'}],['A+B',{A:'1,2',B:'1;2'}],['inv(A)',{A:'1,2;2,4'}],
  ['1/(sqrt(8)-2*sqrt(2))',{}],['alert(1)',{}],['A.constructor',{A:'1'}],['2+',{}],
  ['sqrt(-1)',{}],['det(A)',{A:'1,2,3;4,5,6'}],['A^0.5',{A:'1,0;0,1'}]
 ])assert.throws(()=>evaluateAlgebra(expression,context),Error,expression);
});

test('sistema único mostra solução racional e matrizes de cada etapa',()=>{
 const r=solveDetailed('3,4;-2,1','8,-1');
 assert.equal(r.classification,'unique');
 assert.equal(r.exactText,'[12/11, 13/11]');
 assert.ok(r.stages.length>=4);
 assert.deepEqual(r.stages[0].matrix,[['3','4','8'],['-2','1','-1']]);
 assert.deepEqual(r.stages.at(-1).matrix,[['1','0','12/11'],['0','1','13/11']]);
 assert.deepEqual(r.exactRref,[['1','0','12/11'],['0','1','13/11']]);
 assert.match(r.explanation,/SPD/);
 assert.match(r.generalSolution,/x.*12\/11/);
});

test('sistemas exatos tratam troca de linhas, radicais, SPI e SI',()=>{
 const swapped=solveDetailed('0,1;1,0','2,3');
 assert.equal(swapped.exactText,'[3, 2]');
 assert.ok(swapped.stages.some(s=>s.description.includes('↔')));
 assert.equal(solveDetailed('sqrt(2),0;0,1','1,1/3').exactText,'[√2/2, 1/3]');
 const infinite=solveDetailed('1,1,1;0,1,1','3,2');
 assert.equal(infinite.classification,'infinite');
 assert.equal(infinite.generalSolution,'(x, y, z) = (1, 2, 0) + t·(0, -1, 1)');
 assert.match(infinite.explanation,/SPI/);
 const impossible=solveDetailed('1,1;2,2','2,5');
 assert.equal(impossible.classification,'inconsistent');
 assert.match(impossible.explanation,/SI.*0 = 1|0 = 1.*SI/);
 assert.equal(impossible.exactText,null);
});

test('classificação usa aritmética exata mesmo com diferenças pequenas',()=>{
 const r=solveDetailed('1,1;1,1.000000000001','2,2.000000000001');
 assert.equal(r.classification,'unique');
 assert.equal(r.exactText,'[1, 1]');
 const zero=solveDetailed('0,0;0,0','0,0');
 assert.equal(zero.classification,'infinite');
 assert.equal(zero.rank,0);
});

test('sistemas com funções não algébricas preservam alternativa numérica',()=>{
 const r=solveDetailed('sin(1),0;0,1','1,2');
 assert.equal(r.classification,'unique');
 assert.equal(r.exactText,null);
 assert.ok(Math.abs(r.particular[0]-1/Math.sin(1))<1e-12);
 assert.equal(r.exact,false);
});

test('expoentes não inteiros não são arredondados para obter uma falsa forma exata',()=>{
 assert.equal(evaluateAlgebra('4^(1+1e-20)').exactText,null);
 assert.throws(()=>evaluateAlgebra('A^(1+1e-20)',{A:'1,0;0,1'}),/inteiro/i);
 assert.throws(()=>evaluateAlgebra('(-2)^1.0000000000000001'),/real|definido/i);
 const value=evaluateAlgebra('abs(sqrt(2)-1.4142135623730951)');
 assert.ok(value.value>0);
 assert.equal(value.exactText,'(14142135623730951 - 10000000000000000√2)/10000000000000000');
 assert.ok(Math.abs(evaluateAlgebra('sin(1e-309)*1e308').value-0.1)<1e-14);
});

test('inversa também é apresentada com fator comum, como nas alternativas da questão 25',()=>{
 const r=evaluateAlgebra('inv(A)',{A:'3,1;2,2'});
 assert.equal(r.factored.factor,'1/4');
 assert.deepEqual(r.factored.entries,[['2','-1'],['-2','3']]);
 assert.equal(evaluateAlgebra('A',{A:'1,2;3,4'}).factored,null);
});

test('solução geral preserva nomes das incógnitas informadas',()=>{
 assert.equal(solveDetailed('1,1','1',['y','z']).generalSolution,'(y, z) = (1, 0) + t·(-1, 1)');
 assert.equal(solveDetailed('1','2',['z']).generalSolution,'(z) = (2)');
 assert.match(solveDetailed('sin(1),1','2',['y','z']).generalSolution,/^\(y, z\)/);
});

test('inversa por Gauss–Jordan mostra cada etapa de [A | I]',async()=>{
 const {inverseStages}=await import('../src/algebra.js');
 const r=inverseStages('1, 3; 2, 7');
 assert.equal(r.invertible,true);
 assert.deepEqual(r.stages[0].matrix,[['1','3','1','0'],['2','7','0','1']]);
 assert.match(r.stages[1].description,/L2 ← L2 − \(2\)L1/);
 assert.deepEqual(r.stages[1].matrix,[['1','3','1','0'],['0','1','-2','1']]);
 assert.deepEqual(r.stages.at(-2).matrix,[['1','0','7','-3'],['0','1','-2','1']]);
 assert.ok(r.stages.every(stage=>!stage.matrix||stage.split===2));
 const swap=inverseStages('0, 2; 3, 1');
 assert.match(swap.stages[1].description,/L1 ↔ L2/);
 assert.deepEqual(swap.stages.at(-2).matrix,[['1','0','-1/6','1/3'],['0','1','1/2','0']]);
 const singular=inverseStages('1, 2; 2, 4');
 assert.equal(singular.invertible,false);
 assert.match(singular.stages.at(-1).description,/não é inversível/);
});

test('solução geral do SPI também aparece na forma expandida',()=>{
 const r=solveDetailed('1,2,-1;0,1,4;0,0,0','3,2,0');
 assert.equal(r.expandedSolution,'(−1 + 9t, 2 − 4t, t)');
 assert.match(r.exactText,/\(x, y, z\) = \(-1, 2, 0\) \+ t·\(9, -4, 1\)\n\s+= \(−1 \+ 9t, 2 − 4t, t\)/);
 assert.equal(solveDetailed('1,2,3','6').expandedSolution,'(6 − 2t1 − 3t2, t1, t2)');
 assert.equal(solveDetailed('1,0,1/2;0,1,-1','1,0').expandedSolution,'(1 − (1/2)t, t, t)');
 assert.equal(solveDetailed('1,1;1,1','0,0').expandedSolution,'(−t, t)');
 assert.equal(solveDetailed('3,4;-2,1','8,-1').expandedSolution,null);
});
