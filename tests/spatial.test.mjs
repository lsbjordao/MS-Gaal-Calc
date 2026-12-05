import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../src/spatial.js';

const close=(actual,want)=>assert.ok(Math.abs(actual-want)<1e-10,`${actual} != ${want}`);
test('equação simétrica extrai ponto e diretor com os sinais do enunciado',()=>{
 const r=S.lineFromEquation('(x-1)/2 = (y+3)/(-1) = z/4');
 assert.deepEqual(r.value.point,[1,-3,0]);
 assert.deepEqual(r.value.direction,[2,-1,4]);
 assert.deepEqual(r.scene.lines3d[0].point,[1,-3,0]);
 assert.ok(r.extra.steps.some(step=>step.includes('y - (-3)')));
});
test('equação paramétrica separa constantes e coeficientes de t',()=>{
 for(const [equation,p,d] of [
  ['(t,t,0)',[0,0,0],[1,1,0]],
  ['(1+2t, -3-t, 4t)',[1,-3,0],[2,-1,4]],
  ['z=4t; x=1+2t; y=-3-t',[1,-3,0],[2,-1,4]],
  ['(t/2, 1-t)',[0,1],[.5,-1]]
 ]){
  const r=S.lineFromEquation(equation);
  assert.deepEqual(r.value.point,p,equation);assert.deepEqual(r.value.direction,d,equation);
 }
});
test('equações preservam frações e radicais e aceitam coordenadas fixas',()=>{
 const r=S.lineFromEquation('(x-1/2)/sqrt(2) = (y+3)/(-1); z=0');
 assert.deepEqual(r.value.point,[.5,-3,0]);
 assert.equal(r.exactElements.Ponto,'(1/2, -3, 0)');
 assert.equal(r.exactElements['Vetor diretor'],'(√2, -1, 0)');
 const a=S.lineFromEquation('(y+2)/3=(x-1)/2');
 assert.deepEqual(a.value.point,[1,-2]);assert.deepEqual(a.value.direction,[2,3]);
 assert.equal(a.view,'2d');
});
test('equações inválidas não são tratadas como retas',()=>{
 for(const equation of ['', '(1,2,3)', '(t^2,t,0)', '(t,1/t,0)', '(t,,0)',
  '(x-1)/0=y=z', 'x=y=x', 'x=z', 'x+y=z', 'x=1; y=2',
  'x=t; y=t; y=2t', 'x=t; z=t', '(t,t,0,1)', 'globalThis.alert(1)']){
  assert.throws(()=>S.lineFromEquation(equation),Error,equation);
 }
});
test('interseção reta-plano resolve Q51 e preserva frações em Q57',()=>{
 const a=S.intersectLinePlane('1,2,5','1,-2,-3','2,-1,1,-3');
 assert.deepEqual(a.value,[-1,6,11]);
 assert.equal(a.classification,'unique');
 const b=S.intersectLinePlane('0,0,0','-1,1,2','1,1,1,-1');
 assert.deepEqual(b.value,[-.5,.5,1]);
 assert.equal(b.exactText,'[-1/2, 1/2, 1]');
 assert.equal(S.intersectLinePlane('1,2,3','3,3,3','2,-1,3,-7').classification,'unique');
});
test('reta paralela ao plano distingue nenhuma de infinitas interseções',()=>{
 assert.equal(S.intersectLinePlane('0,0,1','1,0,0','0,0,1,0').classification,'none');
 assert.equal(S.intersectLinePlane('0,0,0','1,0,0','0,0,1,0').classification,'infinite');
});
test('distâncias de Q54, Q55 e Q59 são exatas',()=>{
 const a=S.distancePointPlane('1,3,0','-1,1,2,4');
 close(a.value,Math.sqrt(6));assert.equal(a.exactText,'√6');
 assert.equal(S.distancePointLine('0,2,0','0,0,1','2,2,1').exactText,'2');
 assert.equal(S.distancePointPlane('-4,2,5','2,1,-2,8').exactText,'8/3');
 assert.equal(S.distancePointLine('2,3','0,0','1,0').value,3);
});
test('Q53 distingue ângulo entre retas do ângulo entre vetores orientados',()=>{
 const r=S.angleLines('1,1,-2','-2,1,1');
 close(r.value,60);close(r.vectorAngleDegrees,120);
 assert.equal(S.angleLines('1,0','-1,0').value,0);
});
test('retas em duas e três dimensões distinguem paralelas, coincidentes, concorrentes e reversas',()=>{
 assert.equal(S.relateLines('0,0','1,1','0,1','1,1').classification,'parallel');
 assert.equal(S.relateLines('0,0,0','1,2,3','2,4,6','-2,-4,-6').classification,'coincident');
 const r=S.relateLines('0,0','1,1','0,2','1,-1');
 assert.equal(r.classification,'intersecting');assert.deepEqual(r.value.point,[1,1]);
 assert.equal(S.relateLines('0,0,0','1,0,0','0,1,1','0,1,0').classification,'skew');
 assert.deepEqual(S.relateLines('0,0,0','1,0,0','1,-1,0','0,1,0').value.point,[1,0,0]);
});
test('Q62 e planos coincidentes/intersecantes classificam sem divisões por zero',()=>{
 assert.equal(S.relatePlanes('2,-1,1,-1','1,-1/2,1/2,-9').classification,'parallel');
 assert.equal(S.relatePlanes('0,0,1,-2','0,0,-2,4').classification,'coincident');
 const r=S.relatePlanes('1,0,0,-1','0,1,0,-2');
 assert.equal(r.classification,'intersecting');
 assert.deepEqual(r.value.point,[1,2,0]);assert.deepEqual(r.value.direction,[0,0,1]);
});
test('reta por dois pontos oferece formas geral e simétrica e fixa coordenadas sem dividir por zero',()=>{
 const a=S.lineThroughPoints('1,2','3,-1');
 assert.deepEqual(a.value.direction,[2,-3]);
 assert.match(a.value.symmetric,/\(x - 1\)\/\(2\).*\(y - 2\)\/\(-3\)/);
 assert.deepEqual(a.value.general,[3,2,-7]);
 const b=S.lineThroughPoints('1,2,3','1,4,3');
 assert.match(b.value.symmetric,/x = 1/);assert.match(b.value.symmetric,/z = 3/);
 assert.deepEqual(b.value.general,[[2,0,0,-2],[0,0,2,-6]]);
});
test('reta e circunferência calculam tangência, secância e ausência de pontos',()=>{
 const tangent=S.relateLineCircle('0,0','2','0,1,-2');
 assert.equal(tangent.classification,'tangent');assert.deepEqual(tangent.value.points,[[0,2]]);
 const secant=S.relateLineCircle('0,0','sqrt(2)','1,0,0');
 assert.equal(secant.classification,'secant');
 close(secant.value.points[0][1],Math.sqrt(2));
 assert.equal(S.relateLineCircle('0,0','2','0,1,-3').classification,'disjoint');
});
test('entradas degeneradas e dimensões incompatíveis são rejeitadas',()=>{
 for(const run of [
 ()=>S.intersectLinePlane('0,0,0','0,0,0','1,1,1,0'),
 ()=>S.distancePointPlane('0,0,0','0,0,0,1'),
 ()=>S.distancePointLine('0,0','0,0','0,0'),
 ()=>S.angleLines('1,0','1,0,0'),
 ()=>S.relateLines('0,0','1,0','0,0,0','1,0,0'),
 ()=>S.relatePlanes('1,2,3','1,2,3,4'),
 ()=>S.lineThroughPoints('1,2','1,2'),
 ()=>S.relateLineCircle('0,0','-1','1,0,0'),
 ()=>S.relateLineCircle('0,0','1','0,0,2')
 ])assert.throws(run,Error);
});
test('coordenadas aceitam expressões escalares e classificação exata de diferenças pequenas',()=>{
 assert.equal(S.distancePointPlane('sqrt(2),0,0','1,0,0,0').exactText,'√2');
 assert.equal(S.intersectLinePlane('0,0,0','1,0,1e-20','0,0,1,-1').classification,'unique');
 assert.equal(S.relateLines('0,0','1,1','0,1','1,1.000000000001').classification,'intersecting');
 assert.equal(S.distancePointLine('sin(1),0','0,0','0,1').exactText,null);
});
test('retas concorrentes com funções trigonométricas não viram reversas por erro de ponto flutuante',()=>{
 assert.equal(S.relateLines('0,0','sin(1),cos(1)','1,1','cos(1),sin(1)').classification,'intersecting');
 assert.equal(S.relateLines('0,0,0','sin(1),cos(1),0','1,1,0','cos(1),sin(1),0').classification,'intersecting');
 assert.equal(S.relateLines('0,0,0','1,0,0','0,1,1e-20','0,1,0').classification,'skew');
});

test('aproximações trigonométricas não expandem expressões internas sem limite',()=>{
 const result=S.distancePointLine('1,2,3','0,0,0','sin(1),cos(1),1');
 const dot=Math.sin(1)+2*Math.cos(1)+3,want=Math.sqrt(14-dot*dot/2);
 assert.ok(Math.abs(result.value-want)<1e-12);
 assert.equal(result.exactText,null);
});

test('reta por dois pontos com incógnitas no diretor e num ponto da reta',async()=>{
 const {lineWithUnknowns}=await import('../src/spatial.js');
 const r=lineWithUnknowns('1,2,3','-2,4,1','a,-2,b','4,t,p','a+b+t+p');
 assert.deepEqual(r.value.direction,[3,-2,2]);
 assert.deepEqual(r.value.point,[4,0,5]);
 assert.deepEqual(r.value.assignments,{a:'3',b:'2',t:'0',p:'5'});
 assert.equal(r.value.valorDaExpressao,'10');
 assert.deepEqual(lineWithUnknowns('1,2','3,5','2,m','','').value.assignments,{m:'3'});
 assert.throws(()=>lineWithUnknowns('1,2,3','-2,4,1','a,-2,5','',''),/não é paralelo/);
 assert.throws(()=>lineWithUnknowns('1,2,3','-2,4,1','','4,t,9',''),/não está na reta/);
 assert.throws(()=>lineWithUnknowns('1,2,3','-2,4,1','a,-2,b','','a+c'),/c, que não foi determinado/);
 assert.throws(()=>lineWithUnknowns('1,2,3','-2,4,1','','',''),/vetor diretor ou o ponto/);
 assert.throws(()=>lineWithUnknowns('1,2,3','1,4,1','','1,t,p',''),/pelo menos uma coordenada numérica/);
});
