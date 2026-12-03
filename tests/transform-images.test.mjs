import test from 'node:test';
import assert from 'node:assert/strict';
import {matrixFromImages} from '../src/transform-images.js';

test('imagens da base canônica viram as colunas da matriz',()=>{
 const r=matrixFromImages('1, 0','2, 1','0, 1','-1, 3','2, 1');
 assert.equal(r.canonical,true);
 assert.deepEqual(r.matrix,[[2,-1],[1,3]]);
 assert.equal(r.typed,'2, -1; 1, 3');
 assert.deepEqual(r.image,[3,5]);
 assert.equal(r.imageText,'[3, 5]');
 assert.match(r.steps[0],/1ª coluna/);
 assert.equal(r.coefficients,null);
});

test('imagens de vetores quaisquer usam M = W·U⁻¹ e as coordenadas de v',()=>{
 const r=matrixFromImages('1, 1','3, 2','1, -1','1, 0','2, 5');
 assert.equal(r.canonical,false);
 assert.deepEqual(r.matrix,[[2,1],[1,1]]);
 assert.deepEqual(r.image,[9,7]);
 assert.equal(r.coefficients,'(7/2, -3/2)');
});

test('sem v calcula só a matriz; aceita parênteses, frações e raízes',()=>{
 const r=matrixFromImages('(1, 0)','(2, 1)','(0, 1)','(-1, 3)','');
 assert.equal(r.image,null);assert.deepEqual(r.matrix,[[2,-1],[1,3]]);
 const s=matrixFromImages('2, 0','1, sqrt(2)','0, 3','1/2, 1','1, 1');
 assert.equal(s.typed,'1/2, 1/6; √2/2, 1/3');
 assert.equal(s.imageText,'[2/3, (2 + 3√2)/6]');
});

test('vetores paralelos ou entradas inválidas são informados',()=>{
 assert.throws(()=>matrixFromImages('1, 2','3, 1','2, 4','1, 1',''),/paralelos/);
 assert.throws(()=>matrixFromImages('1','3, 1','0, 1','1, 1',''),/2 componentes/);
 assert.throws(()=>matrixFromImages('1, 0','x, 1','0, 1','1, 1',''),/inválido/);
});
