import test from 'node:test';
import assert from 'node:assert/strict';
import {parseGraphExpression,evaluateGraphObject,intersectLineConic,intersectLines,intersectCircles,pointLineDistance} from '../src/graphical-analysis.js';

const object=(text,parameters={})=>evaluateGraphObject(parseGraphExpression(text),parameters);
const near=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-8,`${actual} ≠ ${expected}`);

test('parser identifica parâmetros compartilhados e pontos sem executar código',()=>{
 for(const [text,expected] of [
  ['y=mx+b',['m','b']],['xy=k',['k']],['y^2=4px',['p']],['y=sin(ax)',['a']],
  ['y=pi*x',[]],['y=1e-3*x',[]],['A=(2,1)',[]],['P=(a,b)',['a','b']]
 ])assert.deepEqual(parseGraphExpression(text).parameters,expected);
 assert.deepEqual(object('P=(a,b)',{a:2,b:-3}).point,[2,-3]);
 near(object('P=(√9,1/2)').point[0],3);
 assert.throws(()=>parseGraphExpression('x=globalThis.alert(1)'));
});

test('classifica retas, pontos e cônicas, inclusive degeneradas',()=>{
 assert.equal(object('x=3').type,'line');
 assert.equal(object('y=2').type,'line');
 assert.equal(object('(2,1)').type,'point');
 for(const [expression,expected] of [
  ['x^2+y^2=4','circle'],['y^2=8x','parabola'],
  ['x^2/16+y^2/4=1','ellipse'],['x^2/16-y^2/4=1','hyperbola'],
  ['xy=1','hyperbola'],['x^2=4','parallel-lines'],
  ['x^2+y^2=0','point'],['x^2+y^2=-1','empty']
 ])assert.equal(object(expression).classification,expected,expression);
 assert.equal(object('0=0').classification,'identity');
 assert.equal(object('0=1').classification,'empty');
 assert.throws(()=>object('x^2/a^2+y^2=1',{a:0}),/indefinida/);
});

test('reta e cônica encontram secância, tangência e exterior sem depender do viewport',()=>{
 const parabola=object('8y^2+32y=2x+8');
 for(const [k,classification,expected] of [
  [9,'secant',[[-19,-2.5],[-11,-0.5]]],[13,'tangent',[[-19,-1.5]]],[17,'none',[]]
 ]){
  const result=intersectLineConic(object('x-4y+k=0',{k}),parabola);
  assert.equal(result.classification,classification);assert.equal(result.points.length,expected.length);
  assert.deepEqual(result.substitution.coefficients,[8,24,2*(k-4)]);
  result.points.sort((a,b)=>a[0]-b[0]).forEach((p,i)=>{near(p[0],expected[i][0]);near(p[1],expected[i][1]);});
 }
});

test('interseções distantes e equações reescaladas preservam o grau e as raízes',()=>{
 const large=intersectLineConic(object('y=0'),object('x^2+y^2=1000000000000000'));
 assert.equal(large.classification,'secant');
 near(Math.abs(large.points[0][0]),Math.sqrt(1000000000000000));
 const small=intersectLineConic(object('y=0'),object('0.00000001*x^2+0.00000001*y^2=0.00000001'));
 assert.equal(small.classification,'secant');
});

test('reta e circunferência distinguem secância, tangência e ausência de interseção',()=>{
 const circle=object('x^2+y^2=4');
 assert.equal(intersectLineConic(object('y=0'),circle).classification,'secant');
 const tangent=intersectLineConic(object('y=2'),circle);
 assert.equal(tangent.classification,'tangent');near(tangent.points[0][0],0);near(tangent.points[0][1],2);
 assert.equal(intersectLineConic(object('y=3'),circle).classification,'none');
});

test('equações degeneradas distinguem coincidência e interseção linear',()=>{
 const parallel=object('x^2=4');
 assert.equal(intersectLineConic(object('x=2'),parallel).classification,'coincident');
 assert.equal(intersectLineConic(object('x=3'),parallel).classification,'none');
 const parabola=object('y^2=4x');
 assert.equal(intersectLineConic(object('y=0'),parabola).classification,'unique');
});

test('retas concorrentes, paralelas e coincidentes são distinguidas',()=>{
 const line=object('y=x');
 assert.deepEqual(intersectLines(line,object('y=-x+2')).points,[[1,1]]);
 assert.equal(intersectLines(line,object('y=x+1')).classification,'parallel');
 assert.equal(intersectLines(line,object('2y=2x')).classification,'coincident');
});

test('circunferências e ponto-reta oferecem relações métricas',()=>{
 const first=object('x^2+y^2=4');
 assert.equal(intersectCircles(first,object('(x-2)^2+y^2=4')).classification,'secant');
 assert.equal(intersectCircles(first,object('(x-4)^2+y^2=4')).classification,'tangent');
 assert.equal(intersectCircles(first,object('(x-5)^2+y^2=4')).classification,'none');
 assert.equal(intersectCircles(first,object('2x^2+2y^2=8')).classification,'coincident');
 near(pointLineDistance(object('(0,3)'),object('y=1')).distance,2);
});

test('funções explícitas preservam singularidades e reportam parâmetros inválidos',()=>{
 const fn=object('y=1/x');assert.equal(fn.type,'function');assert.equal(fn.evaluate(2),0.5);
 assert.throws(()=>fn.evaluate(0),/indefinida/);
});
