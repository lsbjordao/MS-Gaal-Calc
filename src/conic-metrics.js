/** Relações métricas das quatro cônicas, com consulta sem medidas e cálculo opcional. */
import {parsePolynomial} from './polynomial.js';
import {Exact,ExactUnsupported} from './exact.js';
import {evaluateAlgebra} from './algebra.js';
import {GaalError} from './math.js';

function scalar(text){
 const result=evaluateAlgebra(text);
 if(typeof result.value!=='number')throw new GaalError('Informe uma expressão escalar para cada medida.');
 return {...result,exact:result.exactInput!==null?(parsePolynomial(result.exactInput,[],0).get('')??Exact.rational(0n)):null,
  expression:result.exactInput??String(result.value)};
}
const show=(result,approximate=false)=>!approximate&&result.exactText!==null?result.exactText:`${Number(result.value.toPrecision(10))} (aproximado)`;

export function conicMetricInputKeys(type='hyperbola'){
 if(type==='circle')return ['metricType','metricRadius'];
 if(type==='parabola')return ['metricType','metricP'];
 return ['metricType','metricA','metricB'];
}

function circleMetrics(rawRadius){
 const value={'Tipo de cônica':'Circunferência','Relação notável':'a = b = r; c = 0','Condição para e':'e = 0',c:'0',e:'0',
  'Equação reduzida':'(x − h)² + (y − k)² = r², com r > 0','Significado de r':'Raio; (h, k) é o centro'};
 const steps=['A circunferência é o caso da elipse em que a = b = r > 0.',
  'Como c² = a² − b² = 0, temos c = 0: os focos coincidem no centro.',
  'A excentricidade é e = c/a = 0/r = 0.'];
 let metadata='Relações métricas da circunferência';
 if(String(rawRadius??'').trim()){
  const r=scalar(rawRadius);
  if((r.exact?r.exact.sign():Math.sign(r.value))<=0)throw new GaalError('O raio da circunferência deve ser positivo.');
  const approximate=r.exactText===null,diameter=evaluateAlgebra(`2*(${r.expression})`),rSquared=evaluateAlgebra(`(${r.expression})^2`);
  Object.assign(value,{'Raio r':show(r),'Diâmetro':show(diameter,approximate),'r²':show(rSquared,approximate)});
  steps.push(`Para r = ${show(r)}, o diâmetro é 2r = ${show(diameter,approximate)} e r² = ${show(rSquared,approximate)}.`);
  metadata=approximate||diameter.exactText===null||rSquared.exactText===null?'Relações métricas · aproximações identificadas':'Relações métricas · medidas exatas';
 }
 return {value,note:'A circunferência tem excentricidade zero. O raio é opcional para esta consulta.',metadata,extra:{steps}};
}

function parabolaMetrics(rawP){
 const value={'Tipo de cônica':'Parábola','Relação notável':'PF = d(P, diretriz)','Condição para e':'e = 1',e:'1',
  'Formas canônicas (vértice na origem)':'y² = 4px ou x² = 4py, com p ≠ 0',
  'Significado de p':'Parâmetro orientado: |p| é a distância do vértice ao foco; o sinal determina o sentido da abertura'};
 const steps=['Todo ponto P da parábola tem a mesma distância ao foco F e à diretriz: PF = d(P, diretriz).',
  'A excentricidade é a razão entre essas distâncias. Como elas são iguais, e = PF/d(P, diretriz) = 1.',
  'Na convenção y² = 4px ou x² = 4py, o foco fica a |p| do vértice e a distância foco–diretriz é 2|p|.'];
 let metadata='Relações métricas da parábola';
 if(String(rawP??'').trim()){
  const p=scalar(rawP);
  if((p.exact?p.exact.sign():Math.sign(p.value))===0)throw new GaalError('O parâmetro p da parábola deve ser diferente de zero.');
  const approximate=p.exactText===null,coefficient=evaluateAlgebra(`4*(${p.expression})`),distance=evaluateAlgebra(`abs(${p.expression})`),focalDistance=evaluateAlgebra(`2*abs(${p.expression})`);
  Object.assign(value,{p:show(p),'Coeficiente 4p':show(coefficient,approximate),'Distância foco–vértice':show(distance,approximate),'Distância foco–diretriz':show(focalDistance,approximate)});
  steps.push(`Para p = ${show(p)}, 4p = ${show(coefficient,approximate)}; a distância foco–vértice é ${show(distance,approximate)} e a distância foco–diretriz é ${show(focalDistance,approximate)}.`);
  metadata=approximate||[coefficient,distance,focalDistance].some(result=>result.exactText===null)?'Relações métricas · aproximações identificadas':'Relações métricas · medidas exatas';
 }
 return {value,note:'As formas canônicas apresentadas têm vértice na origem. A parábola não usa os semieixos a e b nem a semidistância focal c da elipse e da hipérbole.',metadata,extra:{steps}};
}

export function conicMetricRelations(type,rawA='',rawB='',options={}){
 try{
  if(type==='circle')return circleMetrics(options.radius);
  if(type==='parabola')return parabolaMetrics(options.p);
  if(!['hyperbola','ellipse'].includes(type))throw new GaalError('Selecione Hipérbole, Elipse, Circunferência ou Parábola.');
  const hyperbola=type==='hyperbola';
  const value={
   'Tipo de cônica':hyperbola?'Hipérbole':'Elipse',
   'Relação notável':hyperbola?'c² = a² + b²':'a² = b² + c²',
   'Excentricidade':'e = c/a',
   'Condição para e':hyperbola?'e > 1':'0 ≤ e < 1',
   'Significado de a':hyperbola?'Medida do semieixo real':'Medida do semieixo maior',
   'Significado de b':hyperbola?'Medida do semieixo imaginário':'Medida do semieixo menor',
   'Significado de c':'Semidistância focal: metade da distância entre os focos'
  };
  const steps=hyperbola?[
   'Os semieixos têm medidas a > 0 e b > 0. Na hipérbole, c² = a² + b².',
   'Como b² > 0, temos c² > a². As medidas são positivas, portanto c > a.',
   'A excentricidade é e = c/a. Como c > a > 0, concluímos e > 1.'
  ]:[
   'Na elipse, a ≥ b > 0 e a² = b² + c²; assim, c² = a² − b².',
   'Temos 0 ≤ c < a. Portanto, e = c/a satisfaz 0 ≤ e < 1.',
   'Se a > b, então c > 0 e 0 < e < 1. Se a = b, os focos coincidem: c = 0 e e = 0, caso da circunferência.'
  ];
  let note=hyperbola?'Na hipérbole, a relação tem soma e a excentricidade é maior que 1.':'Na elipse não circular, 0 < e < 1. O caso a = b é uma circunferência, com e = 0.';
  let metadata='Relações métricas de elipse e hipérbole';
  const inputA=String(rawA??'').trim(),inputB=String(rawB??'').trim();
  if(Boolean(inputA)!==Boolean(inputB))throw new GaalError('Informe a e b para calcular, ou deixe ambos vazios para consultar somente as relações.');
  if(inputA&&inputB){
   const a=scalar(inputA),b=scalar(inputB);
   if((a.exact?a.exact.sign():Math.sign(a.value))<=0||(b.exact?b.exact.sign():Math.sign(b.value))<=0)throw new GaalError('As medidas a e b devem ser positivas.');
   const comparison=a.exact&&b.exact?a.exact.sub(b.exact).sign():Math.sign(a.value-b.value);
   if(!hyperbola&&comparison<0)throw new GaalError('Na elipse, a é o semieixo maior: informe a ≥ b > 0.');
   const cSquared=evaluateAlgebra(`(${a.expression})^2${hyperbola?'+':'-'}(${b.expression})^2`);
   const squaredExpression=cSquared.exactInput??String(cSquared.value);
   const c=evaluateAlgebra(`sqrt(${squaredExpression})`),e=evaluateAlgebra(`sqrt(${squaredExpression})/(${a.expression})`);
   const approximate=a.exactText===null||b.exactText===null||cSquared.exactText===null;
   Object.assign(value,{a:show(a),b:show(b),c:show(c,approximate),e:show(e,approximate)});
   steps.push(`Substituindo: c² = (${show(a)})² ${hyperbola?'+':'−'} (${show(b)})² = ${show(cSquared,approximate)}. Logo, c = ${show(c,approximate)}.`,
    `e = c/a = (${show(c,approximate)})/(${show(a)}) = ${show(e,approximate)}.`);
   if(!hyperbola&&comparison===0)note='Como a = b, temos c = 0 e e = 0: a elipse é uma circunferência.';
   metadata=!approximate&&c.exactText!==null&&e.exactText!==null?'Relações métricas · medidas exatas':'Relações métricas · aproximações identificadas';
  }
  return {value,note,metadata,extra:{steps}};
 }catch(error){
  if(error instanceof ExactUnsupported)throw new GaalError('Medidas fora dos limites do cálculo exato. Simplifique os valores informados.');
  throw error;
 }
}
