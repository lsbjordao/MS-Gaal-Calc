import test from 'node:test';
import assert from 'node:assert/strict';
import {parsePolynomial,equationPolynomial} from '../src/polynomial.js';
const strings=p=>Object.fromEntries([...p].map(([k,v])=>[k,v.toExpression()]));
test('expands implicit products and exact scalar coefficients',()=>{
 assert.deepEqual(strings(parsePolynomial('2x + (x-y)^2 + sqrt(2)/2*y',['x','y'])),{'1,0':'2','2,0':'1','1,1':'-2','0,2':'1','0,1':'sqrt(2)/2'});
 assert.deepEqual(strings(equationPolynomial('2x+y=3-x',['x','y'],1)),{'1,0':'3','0,1':'1','0,0':'-3'});
 assert.deepEqual(strings(equationPolynomial('x-x',['x'])),{});
});
test('rejects nonpolynomial, unsafe, malformed and excessive inputs',()=>{
 for(const text of ['1/x','sqrt(x)','sin(x)','x^-1','x^0.5','x^5','unknown','globalThis.alert(1)','x=1=2','(x+1','x//2'])assert.throws(()=>parsePolynomial(text,['x']));
 assert.throws(()=>equationPolynomial('x=1=2',['x']));
 assert.deepEqual(strings(parsePolynomial('-x^2 + (2x)^0',['x'])),{'2':'-1','0':'1'});
});
