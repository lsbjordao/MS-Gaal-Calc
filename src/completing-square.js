/** Identidade ax²+bx+c = a(x-h)²+k com coeficientes exatos. */
import {parsePolynomial} from './polynomial.js';
import {Exact,ExactUnsupported} from './exact.js';
import {GaalError} from './math.js';

const zero=Exact.rational(0n),one=Exact.rational(1n),two=Exact.rational(2n);
const atom=value=>value.terms.size>1?`(${value})`:value.toString();
const square=(variable,h)=>h.isZero()?`${variable}²`:`(${variable} ${h.sign()>0?'-':'+'} ${atom(h.sign()>0?h:h.neg())})²`;

export function completeSquare(rawExpression){
 try{
  const poly=parsePolynomial(rawExpression,['x','y'],2);
  const uses=dimension=>[...poly.keys()].some(key=>Number(key.split(',')[dimension])>0);
  const usesX=uses(0),usesY=uses(1);
  if(usesX&&usesY)throw new GaalError('Use uma expressão quadrática em apenas x ou apenas y, sem misturar variáveis.');
  const variable=usesY?'y':'x';
  const a=poly.get(usesY?'0,2':'2,0')??zero,b=poly.get(usesY?'0,1':'1,0')??zero,c=poly.get('0,0')??zero;
  if(a.isZero())throw new GaalError('A expressão precisa ter grau 2, com coeficiente quadrático diferente de zero.');
  const half=b.div(two.mul(a)),halfSquared=half.mul(half),h=half.neg(),compensation=a.mul(halfSquared),k=c.sub(compensation);
  const rational=a.rational(),factor=a.sub(one).isZero()?'':a.add(one).isZero()?'-':rational?.d===1n?a.toString():`(${a})`;
  const result=factor+square(variable,h)+(k.isZero()?'':` ${k.sign()>0?'+':'-'} ${atom(k.sign()>0?k:k.neg())}`);
  const exactInput=`(${a.toExpression()})*(${variable}-(${h.toExpression()}))^2+(${k.toExpression()})`;
  return {value:result,exactInput,exact:true,metadata:'Identidade algébrica · coeficientes exatos',
   note:'A expressão foi reescrita completando o quadrado. A igualdade vale para todo valor da variável.',extra:{steps:[
    `Identificamos a = ${a}, b = ${b} e c = ${c} na forma a${variable}² + b${variable} + c.`,
    a.sub(one).isZero()?`O coeficiente de ${variable}² já é 1.`:`Colocamos a = ${a} em evidência nos termos quadrático e linear: (${a})[${variable}² + (${b.div(a)})${variable}] + (${c}).`,
    `Metade do coeficiente linear dentro do quadrado: (b/a)/2 = b/(2a) = ${half}.`,
    `Seu quadrado é (${half})² = ${halfSquared}. Somamos e subtraímos esse valor dentro do termo multiplicado por a.`,
    `O quadrado perfeito é ${square(variable,h)}. A compensação externa é a·(${half})² = ${compensation}; a constante final é c − a·(${half})² = ${k}.`,
    `Resultado: ${result}.`
   ]}};
 }catch(error){
  if(error instanceof ExactUnsupported)throw new GaalError('Expressão fora dos limites do cálculo exato. Simplifique os coeficientes.');
  throw error;
 }
}
