import test from 'node:test';
import assert from 'node:assert/strict';
import {formatLineEquation,presentLineResult} from '../src/result-presentation.js';
import {conicFromEquation} from '../src/study.js';
import {equationPolynomial} from '../src/polynomial.js';
import {GaalError} from '../src/math.js';

test('retas horizontais e verticais são exibidas como equações',()=>{
 assert.equal(formatLineEquation({a:2,b:0,c:-6}),'x = 3');
 assert.equal(formatLineEquation({a:0,b:-2,c:6}),'y = 3');
});

test('equações gerais normalizam escala e sinais sem omitir termos pequenos',()=>{
 assert.equal(formatLineEquation({a:2,b:-2,c:0}),'x - y = 0');
 assert.equal(formatLineEquation({a:-2,b:-2,c:4}),'x + y - 2 = 0');
 assert.equal(formatLineEquation({a:1,b:2,c:-6}),'0.5x + y - 3 = 0');
 assert.equal(formatLineEquation({a:1,b:1e-14,c:1e-16}),'x + 1e-14y + 1e-16 = 0');
});

test('diretrizes e assíntotas da hipérbole rotacionada não viram object Object',()=>{
 const result=conicFromEquation('2x^2-y^2-4xy-5x+4y+10=0');
 for(const key of ['diretrizes','assintotas']){
  const raw=result.value[key],before=JSON.stringify(raw),lines=presentLineResult(raw,key);
  assert.equal(lines.length,2);
  lines.forEach((text,i)=>{
   assert.equal(typeof text,'string');assert.doesNotMatch(text,/object Object/);
   const p=equationPolynomial(text,['x','y'],1);
   const a=p.get('1,0')?.toNumber()??0,b=p.get('0,1')?.toNumber()??0,c=p.get('0,0')?.toNumber()??0;
   const original=raw[i];
   for(const x of [0,1]){
    const y=-(original.a*x+original.c)/original.b;
    assert.ok(Math.abs(a*x+b*y+c)<1e-8,text);
   }
  });
  assert.equal(JSON.stringify(raw),before,'A apresentação não deve alterar os dados do gráfico');
 }
});

test('diretriz única e pares de retas degeneradas também têm equações',()=>{
 const parabola=conicFromEquation('y^2=12x');
 assert.equal(presentLineResult(parabola.value.diretriz,'diretriz'),'x = -3');
 const pair=conicFromEquation('x^2-y^2=0');
 assert.deepEqual(presentLineResult(pair.value.retas,'retas'),['x - y = 0','x + y = 0']);
});

test('coordenadas e demais objetos não são convertidos em retas',()=>{
 const points=[[1,2],[3,4]],coefficients={a:1,b:2,c:3};
 assert.equal(presentLineResult(points,'focos'),points);
 assert.equal(presentLineResult(coefficients,'outro'),coefficients);
});

test('coeficientes de reta inválidos não produzem equações enganosas',()=>{
 for(const line of [{a:0,b:0,c:1},{a:NaN,b:1,c:0},{a:1,b:0,c:Infinity}])assert.throws(()=>formatLineEquation(line),GaalError);
});
