import test from 'node:test';
import assert from 'node:assert/strict';
import {Exact, ExactUnsupported} from '../src/exact.js';

const E=s=>Exact.fromDecimal(String(s));
const root=n=>Exact.sqrt(E(n));

test('decimais e notação científica são racionais exatos',()=>{
 assert.equal(E('0.1').add(E('0.2')).toString(),'3/10');
 assert.equal(E('1.25e-2').toString(),'1/80');
 assert.equal(E('-0.50').toString(),'-1/2');
 assert.equal(E('2').div(E('11')).toString(),'2/11');
});

test('raízes são simplificadas e denominadores são racionalizados',()=>{
 assert.equal(root(18).toString(),'3√2');
 assert.equal(Exact.sqrt(E('0.5')).toString(),'√2/2');
 assert.equal(root(6).mul(root(33)).toString(),'3√22');
 assert.equal(E(1).div(root(2)).toString(),'√2/2');
 const y=E(72).div(root(6).add(root(66)).neg());
 assert.equal(y.toString(),'6(√6 - √66)/5');
 assert.ok(Math.abs(y.toNumber()+6.8094583942233395)<1e-13);
});

test('inversão de somas com múltiplos radicais preserva identidades',()=>{
 const a=E(1).add(root(2)).add(root(3));
 assert.equal(E(1).div(a).mul(a).toString(),'1');
 assert.equal(root(2).add(root(3)).mul(root(3).sub(root(2))).toString(),'1');
 assert.ok(root(8).sub(root(2).mul(E(2))).isZero());
 assert.equal(root(2).add(E(1)).pow(-2).toString(),'3 - 2√2');
});

test('serialização usa multiplicação explícita e não perde frações',()=>{
 assert.equal(E(3).mul(root(2)).div(E(5)).toExpression(),'3*sqrt(2)/5');
 assert.equal(E(0).toExpression(),'0');
});

test('zero, raízes negativas e domínio exato possuem erros distintos',()=>{
 assert.throws(()=>E(1).div(root(8).sub(root(2).mul(E(2)))),/zero/i);
 assert.throws(()=>root(-1),/real|negativ/i);
 assert.throws(()=>Exact.sqrt(root(2)),ExactUnsupported);
 assert.throws(()=>E('1e10000'),ExactUnsupported);
});

test('conversão decimal evita estouro de inteiros e preserva números subnormais',()=>{
 assert.equal(E('1e-309').toNumber(),1e-309);
 assert.equal(E(1).add(E('1e-309')).toNumber(),1);
 assert.equal(root(2).sub(E('1.4142135623730951')).sign(),-1);
 assert.ok(root(2).sub(E('1.4142135623730951')).toNumber()<0);
 assert.equal(E(1).div(root(100000007)).mul(root(100000007)).toString(),'1');
});
