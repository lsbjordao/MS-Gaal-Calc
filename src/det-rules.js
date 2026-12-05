/**
 * Determinante de uma expressão com matrizes quadradas de ordem n, conhecendo apenas
 * det A, det B e det C. Aplica as propriedades do determinante com aritmética exata:
 *   det(M·N) = det M · det N      det(Mᵀ) = det M      det(M⁻¹) = 1 / det M
 *   det(Mᵏ) = (det M)ᵏ            det(k·M) = kⁿ · det M
 * Somas de matrizes são simplificadas antes (distributiva, I·X = X, Xᵀ = X para as simétricas
 * informadas, termos semelhantes): se sobrar um único termo k·M, o determinante é calculado.
 * A expressão é interpretada por um analisador próprio, nunca executada.
 */
import {Exact} from './exact.js';
import {GaalError} from './math.js';
import {parsePolynomial} from './polynomial.js';

const fail=message=>{throw new GaalError(message);};
const ONE=Exact.rational(1n);
const constant=text=>{
 const raw=String(text??'').trim();
 if(!raw)return null;
 try{return parsePolynomial(raw,[],0).get('')||Exact.rational(0n);}catch{fail(`Valor inválido: "${raw}".`);}
};
const paren=x=>{const t=`${x}`;return x.sign()<0||/[/√\s]/.test(t)?`(${t})`:t;};
const superscript=k=>String(k).replace(/-/g,'⁻').replace(/\d/g,d=>'⁰¹²³⁴⁵⁶⁷⁸⁹'[d]);
const powExact=(x,k)=>{
 if(k===0)return ONE;
 let r=ONE;for(let i=0;i<Math.abs(k);i++)r=r.mul(x);
 return k<0?ONE.div(r):r;
};

function tokenize(source){
 const s=String(source??'').replace(/[×·]/g,'*').replace(/−/g,'-').replace(/ᵀ/g,'^T').replace(/⁻¹/g,'^-1').replace(/\s+/g,'');
 if(!s)fail('Digite uma expressão, como 2*transpose(A)*B.');
 if(s.length>300)fail('Expressão longa demais.');
 const tokens=[],re=/(\d+(?:\.\d+)?|transpose|inv|det|[ABCI]|T|[()*/^+\-,])/y;
 let i=0;
 while(i<s.length){re.lastIndex=i;const m=re.exec(s);if(!m)fail(`Símbolo não reconhecido em "${s.slice(i,i+8)}". Use A, B, C, I, números, *, /, ^, transpose(), inv() e det().`);tokens.push(m[1]);i=re.lastIndex;}
 return tokens;
}

/**
 * @param {string|number} order ordem n das matrizes
 * @param {{A?:string,B?:string,C?:string}} dets determinantes conhecidos
 * @param {string} expression ex.: 2*transpose(A)*B, det(3*inv(A)*B^2)
 */
export function determinantOfExpression(order,dets,expression,symmetric=''){
 const n=Number(String(order??'').trim());
 if(!Number.isInteger(n)||n<1||n>10)fail('A ordem das matrizes deve ser um inteiro de 1 a 10.');
 const known={A:constant(dets.A),B:constant(dets.B),C:constant(dets.C)};
 const symmetricNames=symmetricLetters(symmetric);
 try{return evaluateDeterminant(n,known,tokenize(expression)).response;}
 catch(error){
  if(!(error instanceof GaalError)||!/não se distribui na soma/.test(error.message))throw error;
  return simplifiedDeterminant(n,known,tokenize(expression),symmetricNames);
 }
}

function symmetricLetters(text){
 const raw=String(text??'').trim();if(!raw)return new Set();
 const letters=raw.split(/\s*(?:,|;|\be\b|\band\b|\s)\s*/).filter(Boolean);
 if(letters.some(letter=>!/^[ABC]$/.test(letter)))fail('Matrizes simétricas: informe letras A, B ou C, como "A" ou "A, B".');
 return new Set(letters);
}

function evaluateDeterminant(n,known,tokens){
 const steps=[];
 let p=0;
 const peek=()=>tokens[p],pop=()=>tokens[p++];
 const expect=t=>{if(pop()!==t)fail(`Esperado "${t}" na expressão.`);};
 const matrix=(det,text,atomic=false,postfix=false)=>({kind:'matrix',det,text,atomic,postfix});
 const scalar=(value,text,composite=false)=>({kind:'scalar',value,text:text??`${value}`,composite});
 const wrap=x=>x.atomic||x.kind==='scalar'?x.text:`(${x.text})`;

 function primary(){
  const t=pop();
  if(t===undefined)fail('Expressão incompleta.');
  if(/^\d/.test(t))return scalar(Exact.fromDecimal(t));
  if(t==='I')return matrix(ONE,'I',true);
  if(['A','B','C'].includes(t)){
   if(known[t]===null)fail(`A expressão usa ${t}, mas det ${t} não foi informado.`);
   return matrix(known[t],t,true);
  }
  if(t==='('){const x=sum();expect(')');return x.kind==='scalar'?x:{...x,atomic:x.atomic};}
  if(t==='transpose'||t==='inv'||t==='det'){
   expect('(');const x=sum();expect(')');
   if(x.kind!=='matrix')fail(`${t}() deve receber uma matriz.`);
   if(t==='transpose')return transposeOf(x);
   if(t==='inv')return powerOf(x,-1);
   steps.push(`det(${x.text}) = ${x.det}.`);
   return scalar(x.det,`det(${x.text})`);
  }
  if(t==='-'){const x=power();return negate(x);}
  if(t==='+')return power();
  fail(`Símbolo inesperado: "${t}".`);
 }
 function transposeOf(x){
  const text=`${x.postfix?`(${x.text})`:wrap(x)}ᵀ`;
  steps.push(`det(${text}) = det(${x.text}) = ${paren(x.det)}: a transposta não muda o determinante.`);
  return matrix(x.det,text,true,true);
 }
 function powerOf(x,k){
  if(x.kind==='scalar')return scalar(powExact(x.value,k),`${wrap(x)}${superscript(k)}`);
  if(k<0&&x.det.isZero())fail(`det(${x.text}) = 0: a matriz não tem inversa, então ${x.text}${superscript(k)} não existe.`);
  const det=powExact(x.det,k),text=`${x.postfix?`(${x.text})`:wrap(x)}${superscript(k)}`;
  if(k===-1)steps.push(`det(${text}) = 1 / det(${x.text}) = 1 / ${paren(x.det)} = ${det}.`);
  else if(k===0)steps.push(`${text} = I (identidade): det = 1.`);
  else steps.push(`det(${text}) = (det(${x.text}))${superscript(k)} = ${paren(x.det)}${superscript(k)} = ${det}.`);
  return matrix(det,text,true,true);
 }
 function negate(x){
  if(x.kind==='scalar')return scalar(x.value.neg(),`−${wrap(x)}`);
  return scaleMatrix(Exact.rational(-1n),'−1',x);
 }
 function scaleMatrix(k,kText,x){
  const factor=powExact(k,n),det=factor.mul(x.det),text=`${kText}·${wrap(x)}`;
  steps.push(`det(${text}) = ${paren(k)}${superscript(n)}·det(${x.text}) = ${paren(factor)}·${paren(x.det)} = ${det}, pois a ordem é ${n} (cada uma das ${n} linhas é multiplicada).`);
  return matrix(det,text);
 }
 function power(){
  let base=primary();
  while(peek()==='^'){
   pop();
   if(peek()==='T'){pop();if(base.kind!=='matrix')fail('A transposta (^T) só se aplica a matrizes.');base=transposeOf(base);continue;}
   let sign=1;if(peek()==='-'){pop();sign=-1;}else if(peek()==='+')pop();
   const t=pop();if(!/^\d+$/.test(t??''))fail('O expoente deve ser um inteiro, como A^2, A^-1 ou A^T.');
   const k=sign*Number(t);if(Math.abs(k)>50)fail('Expoente grande demais (máximo 50).');
   base=powerOf(base,k);
  }
  return base;
 }
 function product(){
  let left=power();
  while(true){
   let op=peek();
   const implicit=op!==undefined&&(op==='('||/^[ABCI]$|^\d|^transpose$|^inv$|^det$/.test(op));
   if(op==='*'||op==='/')pop();else if(implicit)op='*';else break;
   const right=power();
   if(op==='/'){
    if(right.kind==='matrix')fail('Não existe divisão por matriz. Use a inversa: inv(B) ou B^-1.');
    if(right.value.isZero())fail('Divisão por zero.');
    const inverse=ONE.div(right.value);
    left=left.kind==='scalar'?scalar(left.value.mul(inverse),`${left.text}/${wrap(right)}`):scaleMatrix(inverse,`(1/${right.text})`,left);
    continue;
   }
   if(left.kind==='scalar'&&right.kind==='scalar')left=scalar(left.value.mul(right.value),`${left.text}·${wrap(right)}`,true);
   else if(left.kind==='scalar')left=scaleMatrix(left.value,wrap(left),right);
   else if(right.kind==='scalar')left=scaleMatrix(right.value,wrap(right),left);
   else{
    const det=left.det.mul(right.det),text=`${left.text}·${wrap(right)}`;
    steps.push(`det(${text}) = det(${left.text})·det(${right.text}) = ${paren(left.det)}·${paren(right.det)} = ${det}.`);
    left=matrix(det,text);
   }
  }
  return left;
 }
 function sum(){
  let left=product();
  while(peek()==='+'||peek()==='-'){
   const op=pop(),right=product();
   if(left.kind==='matrix'||right.kind==='matrix')fail(`O determinante não se distribui na soma: det(X ${op==='+'?'+':'−'} Y) não é det X ${op==='+'?'+':'−'} det Y. Só com os determinantes não é possível calcular essa expressão.`);
   left=scalar(op==='+'?left.value.add(right.value):left.value.sub(right.value),`${left.text} ${op==='+'?'+':'−'} ${right.text}`,true);
  }
  return left;
 }

 const result=sum();
 if(p!==tokens.length)fail(`Sobrou "${tokens.slice(p).join('')}" na expressão.`);
 const value=result.kind==='matrix'?result.det:result.value;
 if(result.kind==='scalar'&&(result.composite||!steps.length))steps.push(`${result.text} = ${value}.`);
 if(result.kind==='matrix'&&!steps.length)steps.push(`det(${result.text}) = ${value}, valor informado.`);
 return {exact:value,response:{value:value.toNumber(),exactText:`${value}`,exactInput:value.toExpression(),note:`Propriedades usadas com matrizes de ordem ${n}: produto, transposta, inversa, potência e escalar (kⁿ).`,extra:{steps}}};
}

/*
 * Simplificação de somas: a expressão vira uma combinação linear de produtos de matrizes.
 * Cada produto é uma lista ordenada de fatores {name, t (transposta), k (expoente)};
 * a ordem importa, pois o produto de matrizes não é comutativo.
 */
const MAX_TERMS=64;
const factorText=f=>`${f.name}${f.t?'ᵀ':''}${f.k!==1?superscript(f.k):''}`;
const wordText=word=>word.length?word.map(factorText).join('·'):'I';
const wordKey=word=>word.map(f=>`${f.name}${f.t?'T':''}^${f.k}`).join('*');
function normalizeWord(word){
 const out=[];
 for(const f of word){
  const last=out.at(-1);
  if(last&&last.name===f.name&&last.t===f.t){const k=last.k+f.k;out.pop();if(k!==0)out.push({...f,k});}
  else if(f.k!==0)out.push({...f});
 }
 return out;
}
const isOne=x=>x.sub(ONE).isZero();
function termsText(terms){
 if(!terms.length)return '0 (matriz nula)';
 return terms.map(({coef,word},i)=>{
  const negative=coef.sign()<0,size=negative?coef.neg():coef,body=wordText(word);
  const text=isOne(size)?body:`${paren(size)}·${body}`;
  return i===0?(negative?`−${text}`:text):`${negative?' − ':' + '}${text}`;
 }).join('');
}
function collect(terms){
 const map=new Map();
 for(const term of terms){const key=wordKey(term.word),prev=map.get(key);map.set(key,prev?{...prev,coef:prev.coef.add(term.coef)}:term);}
 return [...map.values()].filter(term=>!term.coef.isZero());
}
const termExpression=({coef,word})=>{
 const factors=word.map(f=>`${f.t?`transpose(${f.name})`:f.name}${f.k!==1?`^${f.k}`:''}`).join('*')||'I';
 return isOne(coef)?factors:`(${coef.toExpression()})*${factors}`;
};

function simplifiedDeterminant(n,known,tokens,symmetricNames){
 let p=0,usesIdentity=false;const innerSteps=[];
 const peek=()=>tokens[p],pop=()=>tokens[p++];
 const expect=t=>{if(pop()!==t)fail(`Esperado "${t}" na expressão.`);};
 const scalar=value=>({kind:'scalar',value});
 const matrix=terms=>{if(terms.length>MAX_TERMS)fail('A expressão gera termos demais para simplificar.');return {kind:'matrix',terms};};
 const scale=(x,k)=>matrix(x.terms.map(term=>({...term,coef:term.coef.mul(k)})));
 const transposeOf=x=>x.kind==='scalar'?x:matrix(x.terms.map(term=>({...term,word:normalizeWord(term.word.slice().reverse().map(f=>({...f,t:!f.t})))})));
 function multiply(a,b){
  if(a.kind==='scalar'&&b.kind==='scalar')return scalar(a.value.mul(b.value));
  if(a.kind==='scalar')return scale(b,a.value);
  if(b.kind==='scalar')return scale(a,b.value);
  const terms=[];
  for(const x of a.terms)for(const y of b.terms)terms.push({coef:x.coef.mul(y.coef),word:normalizeWord([...x.word,...y.word])});
  return matrix(terms);
 }
 function powerOf(x,k){
  if(x.kind==='scalar')return scalar(powExact(x.value,k));
  if(k<0){
   const merged=collect(x.terms);
   if(merged.length!==1)fail('A inversa de uma soma de matrizes não pode ser obtida só pelos determinantes.');
   const [{coef,word}]=merged;
   x=matrix([{coef:ONE.div(coef),word:normalizeWord(word.slice().reverse().map(f=>({...f,k:-f.k})))}]);k=-k;
  }
  let result=matrix([{coef:ONE,word:[]}]);
  for(let i=0;i<k;i++)result=multiply(result,x);
  return result;
 }
 function add(a,b,sign){
  if(a.kind!==b.kind)fail('Não é possível somar um número com uma matriz. Para um múltiplo da identidade, use k·I.');
  if(a.kind==='scalar')return scalar(sign>0?a.value.add(b.value):a.value.sub(b.value));
  return matrix([...a.terms,...(sign>0?b.terms:scale(b,ONE.neg()).terms)]);
 }
 function determinantOf(x){
  if(x.kind!=='matrix')fail('det() deve receber uma matriz.');
  const merged=collect(applySymmetry(x.terms));
  if(!merged.length)return scalar(Exact.rational(0n));
  if(merged.length>1)fail(`det(${termsText(merged)}): o determinante não se distribui na soma.`);
  const inner=evaluateDeterminant(n,known,tokenize(termExpression(merged[0])));
  innerSteps.push(`${termsText(x.terms)} = ${termsText(merged)}.`,...inner.response.extra.steps);
  return scalar(inner.exact);
 }
 function primary(){
  const t=pop();
  if(t===undefined)fail('Expressão incompleta.');
  if(/^\d/.test(t))return scalar(Exact.fromDecimal(t));
  if(t==='I'){usesIdentity=true;return matrix([{coef:ONE,word:[]}]);}
  if(['A','B','C'].includes(t)){
   if(known[t]===null)fail(`A expressão usa ${t}, mas det ${t} não foi informado.`);
   return matrix([{coef:ONE,word:[{name:t,t:false,k:1}]}]);
  }
  if(t==='('){const x=sum();expect(')');return x;}
  if(t==='transpose'||t==='inv'||t==='det'){
   expect('(');const x=sum();expect(')');
   if(t==='det')return determinantOf(x);
   if(x.kind!=='matrix')fail(`${t}() deve receber uma matriz.`);
   return t==='transpose'?transposeOf(x):powerOf(x,-1);
  }
  if(t==='-')return multiply(scalar(ONE.neg()),power());
  if(t==='+')return power();
  fail(`Símbolo inesperado: "${t}".`);
 }
 function power(){
  let base=primary();
  while(peek()==='^'){
   pop();
   if(peek()==='T'){pop();if(base.kind!=='matrix')fail('A transposta (^T) só se aplica a matrizes.');base=transposeOf(base);continue;}
   let sign=1;if(peek()==='-'){pop();sign=-1;}else if(peek()==='+')pop();
   const t=pop();if(!/^\d+$/.test(t??''))fail('O expoente deve ser um inteiro, como A^2, A^-1 ou A^T.');
   const k=sign*Number(t);if(Math.abs(k)>50)fail('Expoente grande demais (máximo 50).');
   base=powerOf(base,k);
  }
  return base;
 }
 function product(){
  let left=power();
  while(true){
   let op=peek();
   const implicit=op!==undefined&&(op==='('||/^[ABCI]$|^\d|^transpose$|^inv$|^det$/.test(op));
   if(op==='*'||op==='/')pop();else if(implicit)op='*';else break;
   const right=power();
   if(op==='/'){
    if(right.kind==='matrix')fail('Não existe divisão por matriz. Use a inversa: inv(B) ou B^-1.');
    if(right.value.isZero())fail('Divisão por zero.');
    left=multiply(left,scalar(ONE.div(right.value)));continue;
   }
   left=multiply(left,right);
  }
  return left;
 }
 function sum(){
  let left=product();
  while(peek()==='+'||peek()==='-'){const op=pop();left=add(left,product(),op==='+'?1:-1);}
  return left;
 }
 const applySymmetry=terms=>terms.map(term=>({...term,word:normalizeWord(term.word.map(f=>symmetricNames.has(f.name)?{...f,t:false}:f))}));

 const result=sum();
 if(p!==tokens.length)fail(`Sobrou "${tokens.slice(p).join('')}" na expressão.`);
 const steps=['Como det(X + Y) ≠ det X + det Y, simplificamos a matriz antes de calcular o determinante.'];
 if(result.kind==='scalar'){
  const value=result.value;
  return {value:value.toNumber(),exactText:`${value}`,exactInput:value.toExpression(),note:`Somas de matrizes simplificadas antes de cada determinante, com matrizes de ordem ${n}.`,extra:{steps:[...steps,...innerSteps,`Resultado: ${value}.`]}};
 }
 if(usesIdentity)steps.push('A identidade não altera o produto: I·X = X·I = X.');
 const expanded=result.terms;
 steps.push(`Distribuindo os produtos: ${termsText(expanded)}.`);
 const symmetricUsed=[...symmetricNames].filter(name=>expanded.some(term=>term.word.some(f=>f.name===name&&f.t))).sort();
 let current=expanded;
 if(symmetricUsed.length){
  current=applySymmetry(expanded);
  steps.push(`${symmetricUsed.map(name=>`${name}ᵀ = ${name}`).join(' e ')} (matriz simétrica): ${termsText(current)}.`);
 }
 const collected=collect(current);
 if(termsText(collected)!==termsText(current))steps.push(`Juntando os termos semelhantes: ${termsText(collected)}.`);
 if(!collected.length){
  steps.push('A matriz resultante é a matriz nula, e o determinante da matriz nula é 0.');
  return {value:0,exactText:'0',exactInput:'0',note:`Expressão simplificada antes do determinante, com matrizes de ordem ${n}.`,extra:{steps}};
 }
 if(collected.length>1)fail(`Depois de simplificar, ainda sobra uma soma de matrizes: ${termsText(collected)}. O determinante não se distribui na soma, então só os determinantes não bastam.${symmetricNames.size?'':' Se alguma matriz for simétrica, informe-a no campo Matrizes simétricas.'}`);
 const inner=evaluateDeterminant(n,known,tokenize(termExpression(collected[0]))).response;
 return {...inner,note:`Expressão simplificada para ${termsText(collected)} antes do determinante. ${inner.note}`,extra:{steps:[...steps,...inner.extra.steps]}};
}
