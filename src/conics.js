/** Cônicas reais por diagonalização ortogonal da forma quadrática. */
import {GaalError, fmt} from './math.js';
import {evaluateAlgebra} from './algebra.js';
import {Exact,ExactUnsupported} from './exact.js';
import {parsePolynomial} from './polynomial.js';

const EPS=1e-12;
const dot=(u,v)=>u[0]*v[0]+u[1]*v[1];
const add=(u,v)=>[u[0]+v[0],u[1]+v[1]];
const mul=(a,v)=>[a*v[0],a*v[1]];
const clean=n=>Object.is(n,-0)?0:n;
const attemptExact=fn=>{try{return fn();}catch(error){if(error instanceof ExactUnsupported)return null;throw error;}};
const point=p=>p.map(clean);
const world=(u,v,s,t)=>point(add(mul(s,u),mul(t,v)));
const offset=(center,axis,d)=>point(add(center,mul(d,axis)));
const pair=(center,axis,d)=>[-1,1].map(sign=>offset(center,axis,sign*d));
const line=(normal,d)=>({a:clean(normal[0]),b:clean(normal[1]),c:clean(-d)});
const sample=(lo,hi,fn,n=160)=>Array.from({length:n+1},(_,i)=>point(fn(lo+(hi-lo)*i/n)));
const linePath=(equation,span=10)=>{
 const {a,b,c}=equation,n=Math.hypot(a,b),normal=[a/n,b/n],center=mul(-c/n,normal),axis=[-normal[1],normal[0]];
 return [offset(center,axis,-span),offset(center,axis,span)];
};
const orientation=axis=>axis[1]===0?'horizontal':axis[0]===0?'vertical':'rotacionada';
const named=(prefix,points)=>points.map((xy,i)=>({name:`${prefix}${points.length>1?i+1:''}`,xy}));

/** [A,B,C,D,E,F] representa Ax²+Bxy+Cy²+Dx+Ey+F=0. */
export function analyzeConic(coefficients){
 if(!Array.isArray(coefficients)||coefficients.length!==6)throw new GaalError('Informe os seis coeficientes A, B, C, D, E e F.');
 const inputs=coefficients.map(value=>{
  if(typeof value!=='number'&&typeof value!=='string')throw new GaalError('Os coeficientes devem ser números ou expressões numéricas.');
  const result=evaluateAlgebra(String(value));
  if(!Number.isFinite(result.value))throw new GaalError('Os coeficientes devem ser finitos.');
  return result;
 });
 const original=inputs.map(result=>result.value);
 const exact=inputs.every(result=>result.exactInput!==null)?attemptExact(()=>inputs.map(result=>parsePolynomial(result.exactInput,[],0).get('')??Exact.rational(0n))):null;
 const invariants=exact?attemptExact(()=>{
  const [a,b,c,d,e,f]=exact,two=Exact.rational(2n),four=Exact.rational(4n),halfB=b.div(two),det=a.mul(c).sub(halfB.mul(halfB));
  if(!det.isZero()){
   const h=halfB.mul(e).sub(c.mul(d)).div(det.mul(two)),k=halfB.mul(d).sub(a.mul(e)).div(det.mul(two));
   return {det,center:[h.toNumber(),k.toNumber()],constant:f.add(d.mul(h).add(e.mul(k)).div(two)),circle:b.isZero()&&a.sub(c).isZero()};
  }
  const trace=a.add(c);
  if(trace.isZero())return {det};
  const nullLinear=!a.isZero()||!b.isZero()?a.mul(e).mul(two).sub(b.mul(d)):d;
  const projected=a.mul(d.mul(d)).add(b.mul(d).mul(e)).add(c.mul(e.mul(e)));
  return {det,nullLinear,constant:f.sub(projected.div(four.mul(trace.mul(trace))))};
 }):null;
 const quadraticScale=Math.max(...original.slice(0,3).map(Math.abs));
 const scale=quadraticScale||Math.max(...original.map(Math.abs))||1;
 const [A,B,C,D,E,F]=original.map(n=>n/scale);
 if(![A,B,C,D,E,F].every(Number.isFinite))throw new GaalError('A escala dos coeficientes excede a precisão numérica disponível.');
 const rotated=B!==0;
 const discriminant=B*B-4*A*C;
 const originalDiscriminant=original[1]*original[1]-4*original[0]*original[2];
 const steps=[Number.isFinite(originalDiscriminant)?`Discriminante B² − 4AC = ${fmt(originalDiscriminant)}.`:`Discriminante normalizado B² − 4AC = ${fmt(discriminant)}.`, 'A parte quadrática é representada por Q = [[A, B/2], [B/2, C]].'];
 let u,v,l1,l2;
 if(!rotated){u=[1,0];v=[0,1];l1=A;l2=C;}
 else {
  const theta=Math.atan2(B,A-C)/2;
  u=[Math.cos(theta),Math.sin(theta)];v=[-u[1],u[0]];
  l1=(A+C+Math.hypot(A-C,B))/2;
  l2=(A+C-Math.hypot(A-C,B))/2;
  // O determinante evita cancelamento no menor autovalor.
  if(Math.abs(l1)>=Math.abs(l2)&&l1!==0)l2=(A*C-B*B/4)/l1;
  else if(l2!==0)l1=(A*C-B*B/4)/l2;
  steps.push(`Rotação ortogonal: u = (${u.map(fmt).join(', ')}), v = (${v.map(fmt).join(', ')}).`);
 }
 const qTolerance=EPS*Math.max(Math.abs(l1),Math.abs(l2));
 let nonzero1=Math.abs(l1)>qTolerance,nonzero2=Math.abs(l2)>qTolerance;
 if(invariants){
  if(!invariants.det.isZero()){
   if(l1===0||l2===0)throw new GaalError('Precisão numérica insuficiente para os eixos desta cônica. Reescale os coeficientes.');
   nonzero1=true;nonzero2=true;
  }else if(l1!==0||l2!==0){
   nonzero1=Math.abs(l1)>=Math.abs(l2);nonzero2=!nonzero1;
   if(nonzero1)l2=0;else l1=0;
  }
 }
 const linear=[D,E],d1=dot(linear,u),d2=dot(linear,v);
 const scene={paths:[],points:[],lines:[]};
 const baseNote='O discriminante isolado é insuficiente para detectar degenerescência: também são examinados os termos lineares e a constante após completar quadrados.';
 function finish(classification,value){
  const numbers=[];
  const inspect=x=>{if(typeof x==='number')numbers.push(x);else if(Array.isArray(x))x.forEach(inspect);else if(x&&typeof x==='object')Object.values(x).forEach(inspect);};
  inspect(value);inspect(scene);
  if(numbers.some(n=>!Number.isFinite(n)))throw new GaalError('Os elementos da cônica excedem a faixa numérica disponível.');
  return {value,note:`${baseNote} ${rotated?'Elementos e rotação calculados numericamente; coordenadas aproximadas.':'Elementos calculados numericamente; decimais podem ser aproximados.'}`,extra:{steps,classification,discriminant:Number.isFinite(originalDiscriminant)?originalDiscriminant:null,normalizedDiscriminant:discriminant},scene,view:'2d'};
 }
 function degenerateLines(classification,tipo,lines){
  scene.lines=lines;scene.paths=lines.map(l=>linePath(l));
  return finish(classification,{tipo,retas:lines});
 }
 if(!nonzero1&&!nonzero2){
  if(D!==0||E!==0)return degenerateLines('line','reta',[line([D,E],-F)]);
  return finish(F===0?'plane':'empty',{tipo:F===0?'plano inteiro':'conjunto vazio'});
 }
 if(nonzero1&&nonzero2){
  const s0=-d1/(2*l1),t0=-d2/(2*l2),center=invariants?.center??world(u,v,s0,t0);
  const K=invariants?.constant?invariants.constant.toNumber()/scale:F-d1*d1/(4*l1)-d2*d2/(4*l2);
  if(!Number.isFinite(K)||(K===0&&invariants?.constant&&!invariants.constant.isZero()))throw new GaalError('Precisão numérica insuficiente para representar os elementos desta cônica.');
  const kTolerance=4*Number.EPSILON*Math.max(Math.abs(F),Math.abs(d1*d1/(4*l1)),Math.abs(d2*d2/(4*l2)),Number.MIN_VALUE);
  steps.push(`Centro C = (${center.map(fmt).join(', ')}); translação X = C + su + tv.`, `Equação central: (${fmt(l1)})s² + (${fmt(l2)})t² + (${fmt(K)}) = 0.`);
  if(invariants?.constant?invariants.constant.isZero():Math.abs(K)<=kTolerance){
   if(l1*l2>0){scene.points=named('C',[center]);return finish('point',{tipo:'ponto',centro:center});}
   const ratio=Math.sqrt(-l1/l2);
   const lines=[-1,1].map(sign=>{const normal=add(v,mul(sign*ratio,u));return line(normal,dot(normal,center));});
   return degenerateLines('intersecting-lines','duas retas concorrentes',lines);
  }
  const r1=-K/l1,r2=-K/l2;
  if(l1*l2>0){
   if(r1<0||r2<0)return finish('empty',{tipo:'conjunto vazio',centro:center});
   const major=r1>=r2?u:v,minor=r1>=r2?v:u;
   const a=Math.sqrt(Math.max(r1,r2)),b=Math.sqrt(Math.min(r1,r2));
   const circle=invariants?invariants.circle:Math.abs(l1-l2)<=EPS*Math.max(Math.abs(l1),Math.abs(l2));
   const c=Math.sqrt(Math.max(0,a*a-b*b)),e=c/a,vertices=pair(center,major,a),covertices=pair(center,minor,b),foci=pair(center,major,c);
   scene.paths=[sample(0,2*Math.PI,t=>add(center,add(mul(a*Math.cos(t),major),mul(b*Math.sin(t),minor))))];
   scene.points=[...named('C',[center]),...named('V',vertices),...(circle?[]:named('F',foci))];
   if(circle){steps.push(`r² = ${fmt(r1)}; r = ${fmt(a)}.`);return finish('circle',{tipo:'circunferência',centro:center,raio:a,excentricidade:0});}
   const directrices=[-1,1].map(sign=>line(major,dot(major,center)+sign*a/e));
   steps.push(`a² = ${fmt(a*a)}, b² = ${fmt(b*b)}; c² = a² − b²; e = c/a.`);
   return finish('ellipse',{tipo:'elipse',orientacao:orientation(point(major)),centro:center,semieixoMaior:a,semieixoMenor:b,semidistanciaFocal:c,vertices,covertices,focos:foci,excentricidade:e,diretrizes:directrices,eixoMaior:point(major)});
  }
  const axis=r1>0?u:v,conjugate=r1>0?v:u;
  const a=Math.sqrt(r1>0?r1:r2),b=Math.sqrt(-(r1>0?r2:r1)),c=Math.hypot(a,b),e=c/a;
  const vertices=pair(center,axis,a),foci=pair(center,axis,c);
  const asymptotes=[-1,1].map(sign=>{const normal=add(mul(b,axis),mul(sign*a,conjugate));return line(normal,dot(normal,center));});
  const directrices=[-1,1].map(sign=>line(axis,dot(axis,center)+sign*a/e));
  scene.paths=[-1,1].map(sign=>sample(-2.4,2.4,t=>add(center,add(mul(sign*a*Math.cosh(t),axis),mul(b*Math.sinh(t),conjugate)))));
  scene.points=[...named('C',[center]),...named('V',vertices),...named('F',foci)];
  steps.push(`a² = ${fmt(a*a)}, b² = ${fmt(b*b)}; c² = a² + b²; e = c/a.`);
  return finish('hyperbola',{tipo:'hipérbole',orientacao:orientation(point(axis)),centro:center,semieixoReal:a,semieixoImaginario:b,semidistanciaFocal:c,vertices,focos:foci,excentricidade:e,diretrizes:directrices,assintotas:asymptotes,eixoReal:point(axis)});
 }
 // Posto 1: um quadrado e, possivelmente, um termo linear no eixo nulo.
 const transverse=nonzero1?u:v,axis=nonzero1?v:u,q=nonzero1?l1:l2,ds=nonzero1?d1:d2,dt=nonzero1?d2:d1;
 const s0=-ds/(2*q),K=invariants?.constant?invariants.constant.toNumber()/scale:F-ds*ds/(4*q);
 if(!Number.isFinite(K)||(K===0&&invariants?.constant&&!invariants.constant.isZero()))throw new GaalError('Precisão numérica insuficiente para representar os elementos desta cônica.');
 const linearTolerance=EPS*Math.max(Math.abs(D),Math.abs(E));
 steps.push(`Completando o quadrado: (${fmt(q)})(s − (${fmt(s0)}))² + (${fmt(dt)})t + (${fmt(K)}) = 0.`);
 if(invariants?.nullLinear?!invariants.nullLinear.isZero():Math.abs(dt)>linearTolerance){
  if(dt===0)throw new GaalError('Precisão numérica insuficiente para o eixo da parábola.');
  const t0=-K/dt,vertex=world(transverse,axis,s0,t0),p=-dt/(4*q),focus=offset(vertex,axis,p),directrix=line(axis,dot(axis,vertex)-p);
  scene.paths=[sample(-4,4,t=>add(vertex,add(mul(2*p*t,transverse),mul(p*t*t,axis))))];
  scene.points=[...named('V',[vertex]),...named('F',[focus])];
  steps.push(`No vértice, s'² = 4pt', com p = ${fmt(p)}. O foco está a p ao longo do eixo; a diretriz está a −p.`);
  return finish('parabola',{tipo:'parábola',orientacao:orientation(point(axis)),vertice:vertex,foco:focus,diretriz:directrix,parametro:p,distanciaFocal:Math.abs(p),excentricidade:1,eixo:point(axis),sentidoAbertura:point(mul(Math.sign(p),axis))});
 }
 const rootsSquared=-K/q,tolerance=4*Number.EPSILON*Math.max(Math.abs(F/q),s0*s0,Number.MIN_VALUE);
 if(rootsSquared < (invariants?.constant?0:-tolerance))return finish('empty',{tipo:'conjunto vazio'});
 if(invariants?.constant?invariants.constant.isZero():Math.abs(rootsSquared)<=tolerance)return degenerateLines('double-line','reta dupla',[line(transverse,s0)]);
 return degenerateLines('parallel-lines','duas retas paralelas',[-1,1].map(sign=>line(transverse,s0+sign*Math.sqrt(rootsSquared))));
}

export function equilateralConic(type){
 if(type!=='ellipse'&&type!=='hyperbola')throw new GaalError('Escolha elipse ou hipérbole equilátera.');
 const root=Exact.sqrt(Exact.rational(2n)),exact=type==='ellipse'?root.div(Exact.rational(2n)):root;
 const steps=type==='ellipse'?['Na elipse: a² = b² + c².', 'Se b = c, então a² = 2c².', 'e = c/a = 1/√2 = √2/2.']:['Na hipérbole: c² = a² + b².', 'Se a = b, então c² = 2a².', 'e = c/a = √2.'];
 return {value:{tipo:type==='ellipse'?'elipse equilátera':'hipérbole equilátera',excentricidade:exact.toNumber()},exactText:exact.toString(),note:'Excentricidade exata obtida da relação métrica e da condição de igualdade entre os parâmetros.',extra:{steps}};
}
