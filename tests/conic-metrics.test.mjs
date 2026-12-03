import test from 'node:test';
import assert from 'node:assert/strict';
import {conicMetricRelations} from '../src/conic-metrics.js';
import {GaalError} from '../src/math.js';

test('hipérbole sem valores mostra a relação notável e e maior que 1',()=>{
 const r=conicMetricRelations('hyperbola');
 assert.equal(r.value['Relação notável'],'c² = a² + b²');
 assert.equal(r.value['Excentricidade'],'e = c/a');
 assert.equal(r.value['Condição para e'],'e > 1');
 assert.match(r.value['Significado de a'],/real/);assert.match(r.value['Significado de b'],/imaginário/);
 assert.ok(r.extra.steps.some(step=>step.includes('c > a')));
});

test('elipse sem valores distingue a condição geral do caso não circular',()=>{
 const r=conicMetricRelations('ellipse','','');
 assert.equal(r.value['Relação notável'],'a² = b² + c²');
 assert.equal(r.value['Condição para e'],'0 ≤ e < 1');
 assert.match(r.note,/0 < e < 1/);assert.match(r.note,/circunferência/);
});

test('valores conhecidos produzem c e e exatos',()=>{
 const hyperbola=conicMetricRelations('hyperbola','3','4');
 assert.equal(hyperbola.value.c,'5');assert.equal(hyperbola.value.e,'5/3');
 const ellipse=conicMetricRelations('ellipse','5','3');
 assert.equal(ellipse.value.c,'4');assert.equal(ellipse.value.e,'4/5');
 const root=conicMetricRelations('hyperbola','sqrt(2)','sqrt(3)');
 assert.equal(root.value.c,'√5');assert.equal(root.value.e,'√10/2');
 const fraction=conicMetricRelations('hyperbola','1/2','1/4');
 assert.equal(fraction.value.c,'√5/4');assert.equal(fraction.value.e,'√5/2');
});

test('caso circular tem c e e iguais a zero',()=>{
 const r=conicMetricRelations('ellipse','2','2');
 assert.equal(r.value.c,'0');assert.equal(r.value.e,'0');
 assert.match(r.note,/circunferência/);
});

test('circunferência tem relação própria sem exigir semieixos',()=>{
 const r=conicMetricRelations('circle','inválido','inválido');
 assert.equal(r.value['Relação notável'],'a = b = r; c = 0');
 assert.equal(r.value['Condição para e'],'e = 0');
 assert.equal(r.value.e,'0');assert.equal(r.value.c,'0');
 const numeric=conicMetricRelations('circle','','',{radius:'sqrt(2)'});
 assert.equal(numeric.value['Raio r'],'√2');assert.equal(numeric.value['Diâmetro'],'2√2');
 assert.equal(numeric.value['r²'],'2');
});

test('parábola usa foco e diretriz com e igual a 1, sem a,b,c',()=>{
 const r=conicMetricRelations('parabola','inválido','inválido');
 assert.equal(r.value['Condição para e'],'e = 1');assert.equal(r.value.e,'1');
 assert.equal(r.value['Relação notável'],'PF = d(P, diretriz)');
 assert.ok(!Object.hasOwn(r.value,'Significado de a'));
 assert.match(r.note,/vértice na origem/);
});

test('parâmetro orientado da parábola preserva distâncias positivas',()=>{
 for(const [p,coefficient,distance] of [['2','8','2'],['-2','-8','2'],['1/2','2','1/2']]){
  const r=conicMetricRelations('parabola','','',{p});
  assert.equal(r.value['Coeficiente 4p'],coefficient);
  assert.equal(r.value['Distância foco–vértice'],distance);
 }
 assert.equal(conicMetricRelations('parabola','','',{p:'-2'}).value['Distância foco–diretriz'],'4');
});

test('raio e parâmetro opcionais têm validação própria',()=>{
 for(const radius of ['0','-1','x'])assert.throws(()=>conicMetricRelations('circle','','',{radius}),GaalError);
 for(const p of ['0','x'])assert.throws(()=>conicMetricRelations('parabola','','',{p}),GaalError);
 const circle=conicMetricRelations('circle','','',{radius:'pi',p:'inválido'});
 assert.match(circle.value['Raio r'],/aproximado/);assert.match(circle.value['Diâmetro'],/aproximado/);
 assert.equal(conicMetricRelations('parabola','','',{radius:'inválido'}).value.e,'1');
});

test('medida derivada aproximada não é anunciada como exata',()=>{
 const radius='sqrt(2)+sqrt(3)+sqrt(5)+sqrt(7)+sqrt(11)+sqrt(13)+sqrt(17)+sqrt(19)+sqrt(23)';
 const r=conicMetricRelations('circle','','',{radius});
 assert.match(r.value['r²'],/aproximado/);
 assert.match(r.metadata,/aproximações/);
});

test('radical composto fora da simplificação exata identifica aproximações',()=>{
 const r=conicMetricRelations('hyperbola','1+sqrt(2)','1');
 assert.match(r.value.c,/aproximado/);assert.match(r.value.e,/aproximado/);
});

test('medidas aceitam a linguagem escalar existente e propagam aproximações',()=>{
 for(const a of ['pi','sin(1)','sqrt(1+sqrt(2))']){
  const r=conicMetricRelations('hyperbola',a,'1');
  assert.match(r.value.a,/aproximado/,a);
  assert.match(r.value.c,/aproximado/,a);assert.match(r.value.e,/aproximado/,a);
  assert.ok(parseFloat(r.value.e)>1,a);assert.match(r.metadata,/aproximações/);
 }
});

test('medidas e tipos incompatíveis são rejeitados',()=>{
 for(const args of [
  ['unknown'],['constructor'],['hyperbola','3',''],['ellipse','','2'],
  ['hyperbola','0','1'],['hyperbola','1','-1'],['ellipse','2','3'],
  ['hyperbola','x','2'],['hyperbola','[1,2]','3']
 ])assert.throws(()=>conicMetricRelations(...args),GaalError,String(args));
});
