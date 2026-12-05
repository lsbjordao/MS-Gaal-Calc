import test from 'node:test';
import assert from 'node:assert/strict';
import {identifyTransformation as f} from '../src/transform-identify.js';

const s3=Math.sqrt(3)/2;
const kind=T=>f(T).value;

test('rotação de 30° no sentido anti-horário preserva lados e área do quadrado',()=>{
 const r=f([[s3,-1/2],[1/2,s3]]);
 assert.equal(r.value.tipo,'Rotação');
 assert.match(r.value.descricao,/30° no sentido anti-horário/);
 assert.equal(r.value.fatorDeArea,1);
 assert.match(r.value.quadrado,/mesmo lado, girado 30°/);
 assert.ok(r.steps.some(s=>s.includes('cos θ = √3/2')));
});

test('distingue rotações, reflexões, escalas, cisalhamentos e projeções',()=>{
 assert.match(kind([[0,1],[-1,0]]).descricao,/90° no sentido horário/);
 assert.match(kind([[-1,0],[0,-1]]).descricao,/180°/);
 assert.equal(kind([[1,0],[0,1]]).tipo,'Identidade');
 assert.match(kind([[0,1],[1,0]]).descricao,/à reta y = x/);
 assert.match(kind([[1,0],[0,-1]]).descricao,/ao eixo x/);
 assert.match(kind([[1/2,s3],[s3,-1/2]]).descricao,/30° com o eixo x/);
 assert.equal(kind([[2,0],[0,2]]).tipo,'Homotetia (escala uniforme)');
 assert.equal(kind([[2,0],[0,3]]).tipo,'Escala');
 assert.match(kind([[1,-1],[1,1]]).descricao,/45° no sentido anti-horário, composta com escala de fator √2/);
 assert.match(kind([[1,2],[0,1]]).descricao,/Cisalhamento horizontal de fator 2/);
 assert.equal(kind([[1,0],[0,0]]).tipo,'Projeção');
 assert.equal(kind([[1,2],[2,4]]).tipo,'Transformação singular');
 assert.equal(kind([[0,0],[0,0]]).tipo,'Transformação nula');
 assert.equal(kind([[2,1],[1,-3]]).orientacao,'invertida');
 assert.throws(()=>f([[1,2,3],[4,5,6]]),/2 × 2/);
});
