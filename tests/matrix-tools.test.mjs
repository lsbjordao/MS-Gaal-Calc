import test from 'node:test';
import assert from 'node:assert/strict';
import * as tools from '../src/matrix-tools.js';
const {inferProductDimensions}=tools;

test('produto 2×3 por 3×5 conserva as dimensões externas',()=>{
 const r=tools.productDimensions('2','3','3','5');
 assert.equal(r.value.A,'2 × 3');assert.equal(r.value.B,'3 × 5');
 assert.equal(r.value['A × B'],'2 × 5');
 assert.ok(r.extra.steps.some(step=>step.includes('3 = 3')));
});

test('dimensões internas incompatíveis impedem o produto',()=>{
 assert.equal(tools.productDimensions('2','3','4','5').value['A × B'],'O produto não existe');
 assert.equal(tools.productDimensions('3','5','2','3').value['A × B'],'O produto não existe');
});

test('dimensões de matrizes linha e coluna são aceitas',()=>{
 assert.equal(tools.productDimensions('1','3','3','1').value['A × B'],'1 × 1');
 assert.equal(tools.productDimensions('3','1','1','5').value['A × B'],'3 × 5');
 assert.equal(tools.productDimensions('100000','1','1','100000').value['A × B'],'100000 × 100000');
});

test('todos os campos do produto exigem dimensões inteiras positivas válidas',()=>{
 assert.equal(typeof tools.productDimensions,'function');
 for(let i=0;i<4;i++)for(const invalid of ['','0','-1','2.5','100001','[1,2]','x']){
  const dims=['2','3','3','5'];dims[i]=invalid;
  assert.throws(()=>tools.productDimensions(...dims),Error,`Campo ${i}: ${invalid}`);
 }
});

test('questão 28 infere dimensões do produto M N transposta',()=>{
 const r=inferProductDimensions('3','2','7');
 assert.equal(r.value.M,'7 × 2');
 assert.equal(r.value.P,'7 × 3');
 assert.ok(r.extra.steps.length>=3);
});

test('dimensões são editáveis e devem ser inteiros positivos',()=>{
 assert.equal(inferProductDimensions('4','5','2').value.M,'2 × 5');
 for(const invalid of ['0','-2','2.5',''])assert.throws(()=>inferProductDimensions(invalid,'2','7'));
});
