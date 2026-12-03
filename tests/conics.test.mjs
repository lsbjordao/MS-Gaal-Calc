import test from 'node:test';
import assert from 'node:assert/strict';
import {analyzeConic, equilateralConic} from '../src/conics.js';
const close=(actual,expected,tolerance=1e-8)=>assert.ok(Math.abs(actual-expected)<tolerance, `${actual} ≠ ${expected}`);
const xy=(actual,expected)=>actual.forEach((v,i)=>close(v,expected[i]));
const residual=([A,B,C,D,E,F],[x,y])=>A*x*x+B*x*y+C*y*y+D*x+E*y+F;

test('Q4 circle has translated center and radius',()=>{
 const result=analyzeConic([1,0,1,-8,4,-29]);
 assert.equal(result.value.tipo,'circunferência');xy(result.value.centro,[4,-2]);close(result.value.raio,7);
 assert.equal(result.view,'2d');assert.ok(result.extra.steps.length>1);
 for(const point of result.scene.paths[0])close(residual([1,0,1,-8,4,-29],point),0);
});
test('Q9 horizontal parabola identifies focus and directrix',()=>{
 const result=analyzeConic([0,0,1,-12,0,0]);
 assert.equal(result.value.tipo,'parábola');xy(result.value.vertice,[0,0]);xy(result.value.foco,[3,0]);
 assert.deepEqual(result.value.diretriz,{a:1,b:0,c:3});close(result.value.excentricidade,1);
});
test('Q10 hyperbola returns vertical transverse axis and exact equation elements',()=>{
 const result=analyzeConic(['-1/16',0,'1/9','-1/4','-2/3','-1/4']);
 assert.equal(result.value.tipo,'hipérbole');xy(result.value.centro,[-2,3]);
 close(result.value.semieixoReal,3);close(result.value.semieixoImaginario,4);
 assert.ok(result.value.vertices.some(p=>Math.hypot(p[0]+2,p[1]-6)<1e-8));
 assert.ok(result.value.focos.some(p=>Math.hypot(p[0]+2,p[1]-8)<1e-8));
 close(result.value.excentricidade,5/3);assert.equal(result.scene.paths.length,2);
});
test('translated ellipse has major vertices, foci and both directrices',()=>{
 // (x-1)^2/25 + (y+2)^2/9 = 1.
 const result=analyzeConic(['1/25',0,'1/9','-2/25','4/9','-116/225']);
 assert.equal(result.value.tipo,'elipse');xy(result.value.centro,[1,-2]);
 close(result.value.semieixoMaior,5);close(result.value.semieixoMenor,3);close(result.value.excentricidade,0.8);
 assert.ok(result.value.focos.some(p=>Math.hypot(p[0]-5,p[1]+2)<1e-8));assert.equal(result.value.diretrizes.length,2);
});
test('rotation preserves ellipse geometry and samples satisfy its equation',()=>{
 const coeff=[5,-6,5,0,0,-8]; // u²/4+v²=1, u=(x+y)/sqrt(2).
 const result=analyzeConic(coeff);
 assert.equal(result.value.tipo,'elipse');close(result.value.semieixoMaior,2);close(result.value.semieixoMenor,1);
 assert.match(result.note,/aproximad|numéric/i);
 for(const point of result.scene.paths[0])close(residual(coeff,point),0);
});
test('rotated translated parabola identifies its actual focus and locus',()=>{
 // (x-y-3)² = 4(x+y+1); vertex (1,-2), p=sqrt(2)/2.
 const coeff=[1,-2,1,-10,2,5],result=analyzeConic(coeff);
 assert.equal(result.value.tipo,'parábola');xy(result.value.vertice,[1,-2]);xy(result.value.foco,[1.5,-1.5]);
 for(const point of result.scene.paths[0])close(residual(coeff,point),0);
});
test('full quadratic distinguishes real degeneracies sharing a discriminant',()=>{
 const cases=[
  [[1,0,1,0,0,0],'point'],[[1,0,1,0,0,1],'empty'],
  [[1,0,-1,0,0,0],'intersecting-lines'],[[1,0,0,0,0,-4],'parallel-lines'],
  [[1,0,0,-4,0,4],'double-line'],[[1,0,0,0,0,4],'empty'],
  [[0,0,0,1,2,-3],'line'],[[0,0,0,0,0,0],'plane'],[[0,0,0,0,0,1],'empty'],
 ];
 for(const [coeff,classification] of cases){
  const result=analyzeConic(coeff);assert.equal(result.extra.classification,classification);
  assert.match(result.note,/discriminante.*insuficiente/i);
  for(const path of result.scene?.paths??[])for(const point of path)close(residual(coeff,point),0);
 }
});
test('negative scale and tiny common scale do not change geometry',()=>{
 for(const factor of [-3,1e-20]){
  const result=analyzeConic([1,0,1,-8,4,-29].map(v=>v*factor));
  assert.equal(result.value.tipo,'circunferência');xy(result.value.centro,[4,-2]);close(result.value.raio,7);
 }
});
test('equilateral eccentricities use rigorous radical expressions',()=>{
 const ellipse=equilateralConic('ellipse'),hyperbola=equilateralConic('hyperbola');
 assert.equal(ellipse.exactText,'√2/2');assert.equal(hyperbola.exactText,'√2');
 close(ellipse.value.excentricidade,Math.SQRT1_2);close(hyperbola.value.excentricidade,Math.SQRT2);
});
test('invalid coefficients and unsupported equilateral types fail clearly',()=>{
 for(const input of [null,[],[1,2,3], [1,0,1,0,0,Infinity], [1,0,1,0,0,{}], [1,0,1,0,0,'x']])assert.throws(()=>analyzeConic(input));
 assert.throws(()=>equilateralConic('parabola'));
});

test('Q13 classifies all five options, including rotated parabola and empty ellipse',()=>{
 const options=[
  [[2,-4,2,0,-4,10],'parabola'],
  [[1,0,1,-5,4,10],'circle'],
  [[2,0,1,-5,4,10],'empty'],
  [[2,1,1,-5,4,10],'ellipse'],
  [[2,-4,-1,-5,4,10],'hyperbola'],
 ];
 for(const [coeff,classification] of options)assert.equal(analyzeConic(coeff).extra.classification,classification);
});
test('tiny expression coefficients preserve the locus instead of rounding to zero',()=>{
 const result=analyzeConic(['1e-20',0,'1e-20','-8e-20','4e-20','-29e-20']);
 assert.equal(result.value.tipo,'circunferência');xy(result.value.centro,[4,-2]);close(result.value.raio,7);
});
test('negative vertical parabola uses signed p and correct directrix',()=>{
 // (x-2)^2 = -8(y-3).
 const result=analyzeConic([1,0,0,-4,8,-20]);
 xy(result.value.vertice,[2,3]);xy(result.value.foco,[2,1]);
 assert.deepEqual(result.value.diretriz,{a:0,b:1,c:-5});close(result.value.parametro,-2);
});
test('rotated intersecting and parallel lines satisfy their original locus',()=>{
 for(const coeff of [[0,1,0,-2,-1,2],[1,2,1,-2,-2,0]]){
  const result=analyzeConic(coeff);
  assert.ok(['intersecting-lines','parallel-lines'].includes(result.extra.classification));
  for(const path of result.scene.paths)for(const p of path)close(residual(coeff,p),0);
 }
});

test('axis orientation and discriminant explain Q10 and Q13 classifications',()=>{
 const hyperbola=analyzeConic([-1/16,0,1/9,-1/4,-2/3,-1/4]);
 assert.equal(hyperbola.value.orientacao,'vertical');
 const rotated=analyzeConic([2,-4,-1,-5,4,10]);
 assert.equal(rotated.value.orientacao,'rotacionada');close(rotated.extra.discriminant,24);
 const parabola=analyzeConic([0,0,1,-12,0,0]);
 assert.equal(parabola.value.orientacao,'horizontal');
});

test('large translations retain a resolved radius and separated parallel lines',()=>{
 const circle=analyzeConic([1,0,1,-2000000,-2000000,1999999999999]);
 assert.equal(circle.value.tipo,'circunferência');close(circle.value.raio,1);
 const lines=analyzeConic([1,0,0,-2000000,0,999999999999]);
 assert.equal(lines.extra.classification,'parallel-lines');
 close(Math.abs(lines.value.retas[0].c-lines.value.retas[1].c),2);
});

test('exact nonzero coefficients are not discarded by relative rank tolerances',()=>{
 assert.equal(analyzeConic([1,0,'1e-13',0,0,-1]).extra.classification,'ellipse');
 assert.equal(analyzeConic([1,0,0,'1e13',1,0]).extra.classification,'parabola');
 assert.equal(analyzeConic([1,0,'1.0000000000001',0,0,-1]).extra.classification,'ellipse');
 const big=analyzeConic([1,0,1,'-2e12','-2e12','2e24-1']);
 assert.equal(big.extra.classification,'circle');assert.ok(Math.abs(big.value.raio-1)<1e-10);
});
