import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../src/math.js';

test('classificação identifica os vetores ortogonais do enunciado',()=>{
 const r=M.classifyVectors([1,2],[4,-2]);
 assert.equal(r.orthogonal,true);assert.equal(r.parallel,false);assert.equal(r.equalNorms,false);
 assert.equal(r.dotProduct,0);assert.equal(r.angleDegrees,90);assert.equal(r.angleType,'reto');
 assert.ok(Math.abs(r.normU-Math.sqrt(5))<1e-12);
 assert.ok(Math.abs(r.normV-Math.sqrt(20))<1e-12);
});

test('paralelismo distingue mesmo sentido de sentidos opostos',()=>{
 const same=M.classifyVectors([1,2,3],[2,4,6]);
 assert.equal(same.parallel,true);assert.equal(same.sense,'mesmo');assert.equal(same.angleType,'nulo');assert.equal(same.angleDegrees,0);
 const opposite=M.classifyVectors([1,2,3],[-2,-4,-6]);
 assert.equal(opposite.parallel,true);assert.equal(opposite.sense,'oposto');assert.equal(opposite.angleType,'raso');assert.equal(opposite.angleDegrees,180);
});

test('ângulos agudo e obtuso não são confundidos com paralelismo',()=>{
 const acute=M.classifyVectors([1,0],[1,1]);
 assert.equal(acute.angleType,'agudo');assert.equal(acute.parallel,false);assert.equal(acute.orthogonal,false);
 assert.ok(Math.abs(acute.angleDegrees-45)<1e-10);
 const obtuse=M.classifyVectors([1,0],[-1,1]);
 assert.equal(obtuse.angleType,'obtuso');assert.ok(Math.abs(obtuse.angleDegrees-135)<1e-10);
 assert.equal(M.classifyVectors([1,0],[1,1e-6]).parallel,false);
});

test('igualdade dos módulos é independente das outras relações',()=>{
 const r=M.classifyVectors([1,0],[.6,.8]);
 assert.equal(r.equalNorms,true);assert.equal(r.parallel,false);assert.equal(r.orthogonal,false);
 assert.equal(M.classifyVectors([1e-8,0],[2e-8,0]).equalNorms,false);
});

test('classificação relativa não transforma vetores pequenos em nulos ou ortogonais',()=>{
 const r=M.classifyVectors([1e-8,0],[1e-8,1e-8]);
 assert.equal(r.orthogonal,false);assert.equal(r.angleType,'agudo');assert.equal(r.equalNorms,false);
 assert.deepEqual(r.nullVectors,[]);
 const large=M.classifyVectors([1e100,0],[0,1e100]);
 assert.equal(large.orthogonal,true);assert.equal(large.equalNorms,true);
});

test('vetor nulo tem ortogonalidade algébrica sem direção ou ângulo',()=>{
 for(const [u,v,nullVectors,equal] of [
  [[0,0],[1,2],['u'],false],[[1,2],[0,0],['v'],false],[[0,0],[0,0],['u','v'],true]
 ]){
  const r=M.classifyVectors(u,v);
  assert.equal(r.dotProduct,0);assert.equal(r.orthogonal,true);assert.equal(r.equalNorms,equal);
  assert.equal(r.parallel,null);assert.equal(r.angleDegrees,null);assert.equal(r.angleType,'indefinido');assert.equal(r.sense,null);
  assert.deepEqual(r.nullVectors,nullVectors);
 }
});

test('classificação rejeita componentes inválidas e dimensões diferentes',()=>{
 assert.equal(typeof M.classifyVectors,'function');
 for(const [u,v] of [[[1,2],[1,2,3]],[[],[]],[[NaN,0],[1,2]],[[1,2],[Infinity,0]]])assert.throws(()=>M.classifyVectors(u,v),M.GaalError);
});
