/** Identifica o tipo geométrico de uma transformação linear do plano a partir da matriz 2×2. */
import {GaalError,fmt,exactText} from './math.js';

const fail=message=>{throw new GaalError(message);};
const degrees=radians=>{const d=radians*180/Math.PI,r=Math.round(d);return Math.abs(d-r)<1e-7?r:d;};
const angleText=d=>`${num(d)}°`;
// Mostra √3/2 em vez de 0.8660254038 quando o valor é reconhecido.
const num=x=>{const r=Math.round(x);if(Math.abs(x-r)<1e-9)return String(r===0?0:r);return exactText(x)??fmt(x);};

/** Reta pela origem que faz o ângulo φ (em graus, de 0 a 180) com o eixo x. */
function lineThroughOrigin(phi){
 const p=((phi%180)+180)%180;
 if(p===0)return 'ao eixo x (y = 0)';
 if(p===90)return 'ao eixo y (x = 0)';
 if(p===45)return 'à reta y = x';
 if(p===135)return 'à reta y = −x';
 return `à reta pela origem que faz ${angleText(p)} com o eixo x (y = ${num(Math.tan(p*Math.PI/180))}·x)`;
}

/**
 * @param {number[][]} T matriz 2×2 [[a, b], [c, d]]
 * @returns {{value:object,steps:string[]}}
 */
export function identifyTransformation(T){
 if(!Array.isArray(T)||T.length!==2||T.some(row=>!Array.isArray(row)||row.length!==2||row.some(x=>!Number.isFinite(x))))fail('Informe uma matriz 2 × 2.');
 const [[a,b],[c,d]]=T,scale=Math.max(1,...T.flat().map(Math.abs)),near=(x,y)=>Math.abs(x-y)<=1e-9*scale;
 const det=a*d-b*c,area=Math.abs(Math.abs(det)-Math.round(Math.abs(det)))<1e-9?Math.round(Math.abs(det)):Math.abs(det);
 const steps=[`T = [${num(a)}, ${num(b)}; ${num(c)}, ${num(d)}], det T = ${num(det)}.`];
 const value={};
 const set=(tipo,descricao,comprimentos,angulos,quadrado)=>Object.assign(value,{tipo,descricao,comprimentos,angulos,fatorDeArea:area,orientacao:near(det,0)?'não se aplica (o plano é achatado)':det>0?'preservada':'invertida',quadrado});

 if([a,b,c,d].every(x=>near(x,0))){
  set('Transformação nula','Leva todo vetor ao vetor nulo.','todos viram 0','não se aplicam','vira um único ponto, a origem');
  return {value,steps};
 }
 const orthogonal=near(a*a+c*c,1)&&near(b*b+d*d,1)&&near(a*b+c*d,0);
 if(orthogonal)steps.push('As colunas são unitárias e perpendiculares: Tᵀ·T = I, então T é ortogonal e preserva comprimentos e ângulos.');
 if(orthogonal&&det>0){
  const theta=degrees(Math.atan2(c,a));
  steps.push(`Uma rotação tem a forma [cos θ, −sen θ; sen θ, cos θ]. Aqui cos θ = ${num(a)} e sen θ = ${num(c)}, então θ = ${angleText(theta)}.`);
  if(theta===0)set('Identidade','Não altera nenhum vetor.','preservados','preservados','continua o mesmo quadrado');
  else if(Math.abs(theta)===180)set('Rotação','Rotação de 180° em torno da origem (simetria central: v ↦ −v).','preservados','preservados','vira um quadrado de mesmo lado, girado 180°');
  else{
   const sense=theta>0?'anti-horário':'horário',size=angleText(Math.abs(theta));
   set('Rotação',`Rotação de ${size} no sentido ${sense}, em torno da origem.`,'preservados','preservados',`vira um quadrado de mesmo lado, girado ${size} no sentido ${sense}`);
  }
  return {value,steps};
 }
 if(orthogonal){
  const phi=degrees(Math.atan2(c,a))/2;
  steps.push(`Uma reflexão tem a forma [cos 2φ, sen 2φ; sen 2φ, −cos 2φ], com det = −1. Aqui 2φ = ${angleText(2*phi)}, então o eixo faz φ = ${angleText(((phi%180)+180)%180)} com o eixo x.`);
  set('Reflexão',`Reflexão em relação ${lineThroughOrigin(phi)}.`,'preservados','preservados (com orientação invertida)','vira um quadrado de mesmo lado, refletido');
  return {value,steps};
 }
 if(near(det,0)){
  const projection=near(a*a+b*c,a)&&near(a*b+b*d,b)&&near(c*a+d*c,c)&&near(c*b+d*d,d);
  const column=near(a,0)&&near(c,0)?[b,d]:[a,c];
  steps.push(`det T = 0: a imagem de T é a reta gerada por (${num(column[0])}, ${num(column[1])}).`);
  if(projection)steps.push('T² = T: aplicar duas vezes dá o mesmo resultado, então T é uma projeção.');
  set(projection?'Projeção':'Transformação singular',projection?`Projeção sobre a reta gerada por (${num(column[0])}, ${num(column[1])}).`:`Achata o plano sobre a reta gerada por (${num(column[0])}, ${num(column[1])}); não tem inversa.`,'não são preservados','não são preservados','é achatado num segmento de reta');
  return {value,steps};
 }
 if(near(b,0)&&near(c,0)){
  if(near(a,d)){
   const k=a;
   steps.push(`T = ${num(k)}·I: todos os vetores são multiplicados por ${num(k)}.`);
   set('Homotetia (escala uniforme)',`Escala uniforme de fator ${num(k)}${k<0?' (inclui a simetria em relação à origem)':''}.`,`multiplicados por ${num(Math.abs(k))}`,'preservados',`vira um quadrado de lado ${num(Math.abs(k))} vezes maior`);
  }else{
   steps.push(`T é diagonal: x é multiplicado por ${num(a)} e y por ${num(d)}.`);
   set('Escala',`Escala de fator ${num(a)} na direção x e ${num(d)} na direção y${a<0||d<0?' (o sinal negativo inclui uma reflexão)':''}.`,'mudam conforme a direção','não são preservados em geral',near(det,0)?'é achatado num segmento':'vira um retângulo');
  }
  return {value,steps};
 }
 if(near(a,d)&&near(b,-c)){
  const r=Math.hypot(a,c),theta=degrees(Math.atan2(c,a));
  steps.push(`T tem a forma r·[cos θ, −sen θ; sen θ, cos θ], com r = √(${num(a)}² + ${num(c)}²) = ${num(r)} e θ = ${angleText(theta)}.`);
  set('Rotação com escala (semelhança)',`Rotação de ${angleText(Math.abs(theta))} no sentido ${theta>0?'anti-horário':'horário'}, composta com escala de fator ${num(r)}.`,`multiplicados por ${num(r)}`,'preservados',`vira um quadrado de lado ${num(r)} vezes maior, girado ${angleText(Math.abs(theta))}`);
  return {value,steps};
 }
 if(near(a,1)&&near(d,1)&&(near(b,0)!==near(c,0))){
  const horizontal=near(c,0),k=horizontal?b:c;
  steps.push(horizontal?`T(x, y) = (x + ${num(k)}y, y): cada ponto desliza na horizontal, proporcionalmente a y.`:`T(x, y) = (x, ${num(k)}x + y): cada ponto desliza na vertical, proporcionalmente a x.`);
  set('Cisalhamento',`Cisalhamento ${horizontal?'horizontal':'vertical'} de fator ${num(k)}.`,'não são preservados em geral','não são preservados em geral','vira um paralelogramo de mesma área');
  return {value,steps};
 }
 steps.push(`T não é rotação, reflexão, escala nem cisalhamento puro. O fator de área é |det T| = ${num(Math.abs(det))}${det<0?' e a orientação é invertida':''}.`);
 set('Transformação linear geral','Combinação de rotações, escalas e cisalhamentos.','não são preservados em geral','não são preservados em geral','vira um paralelogramo');
 return {value,steps};
}
