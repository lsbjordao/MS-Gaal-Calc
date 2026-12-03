/** Polinômios esparsos com coeficientes exatos; entrada interpretada, nunca executada. */
import {Exact} from './exact.js';
import {GaalError} from './math.js';
const zero=Exact.rational(0n),one=Exact.rational(1n);
const fail=message=>{throw new GaalError(message);};

export function parsePolynomial(expression,variables,maxDegree=4){
 if(!Array.isArray(variables)||new Set(variables).size!==variables.length||variables.some(v=>! /^[A-Za-z][A-Za-z0-9_]*$/.test(v)||v==='sqrt'))fail('Nomes de variáveis inválidos.');
 if(!Number.isInteger(maxDegree)||maxDegree<0||maxDegree>12)fail('Limite de grau inválido.');
 const constantKey=variables.map(()=>0).join(',');
 const constant=x=>x.isZero()?new Map():new Map([[constantKey,x]]);
 const add=(a,b,sign=1)=>{const out=new Map(a);for(const [k,v] of b){const x=(out.get(k)||zero).add(sign===1?v:v.neg());if(x.isZero())out.delete(k);else out.set(k,x);}return out;};
 const mul=(a,b)=>{const out=new Map();for(const [ka,va] of a)for(const [kb,vb] of b){const powers=variables.length?ka.split(',').map((x,i)=>Number(x)+Number(kb.split(',')[i])):[];if(powers.reduce((s,x)=>s+x,0)>maxDegree)fail(`O polinômio excede o grau ${maxDegree}.`);const k=powers.join(','),v=(out.get(k)||zero).add(va.mul(vb));if(v.isZero())out.delete(k);else out.set(k,v);}return out;};
 const scalar=p=>{if([...p.keys()].some(k=>k!==constantKey))fail('Esta operação exige uma constante; denominadores e raízes não podem conter variáveis.');return p.get(constantKey)||zero;};
 let source=String(expression??'').trim().replace(/[×·]/g,'*').replace(/÷/g,'/').replace(/−/g,'-').replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g,powers=>'^'+[...powers].map(power=>'⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(power)).join('')).replace(/√\s*(\d+(?:\.\d+)?)/g,'sqrt($1)').replace(/√\s*\(/g,'sqrt(');
 if(!source||source.length>4096)fail('Informe uma expressão polinomial de até 4096 caracteres.');
 const pattern=/\s*([A-Za-z_][A-Za-z_0-9]*|(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|[()+\-*/^])\s*/gy,tokens=[];
 let index=0,p=0,depth=0;
 while(index<source.length){pattern.lastIndex=index;const match=pattern.exec(source);if(!match)fail('Símbolo inválido na expressão polinomial.');const token=match[1];if(token!=='sqrt'&&!variables.includes(token)&&token.length>1&&[...token].every(letter=>variables.includes(letter)))tokens.push(...token);else tokens.push(token);index=pattern.lastIndex;if(tokens.length>400)fail('Expressão polinomial muito longa.');}
 const peek=()=>tokens[p],pop=()=>tokens[p++];
 function atom(){
  const token=pop();
  if(token==='+'||token==='-'){const value=calc(25);return token==='-'?mul(constant(one.neg()),value):value;}
  if(token==='('){const result=calc(0);if(pop()!==')')fail('Falta fechar parênteses.');return result;}
  if(/^\d|^\./.test(token??''))return constant(Exact.fromDecimal(token));
  if(token==='sqrt'){
   if(pop()!=='(')fail('Use sqrt(constante).');const value=scalar(calc(0));if(pop()!==')')fail('Falta fechar parênteses.');return constant(Exact.sqrt(value));
  }
  if(variables.includes(token)){const key=variables.map(v=>v===token?1:0).join(',');if(maxDegree<1)fail('Variáveis não são permitidas nesta constante.');return new Map([[key,one]]);}
  fail(`Variável ou expressão inválida: ${token??'fim da entrada'}.`);
 }
 function calc(min){
  if(++depth>64)fail('Expressão com aninhamento excessivo.');let left=atom();
  while(true){let op=peek(),prec=op==='+'||op==='-'?10:op==='*'||op==='/'?20:op==='^'?30:-1;const implicit=prec<0&&(op==='('||/^[A-Za-z_\d.]/.test(op??''));if(implicit){op='*';prec=20;}if(prec<min)break;if(!implicit)pop();const right=calc(prec+(op==='^'?0:1));
   if(op==='+')left=add(left,right);else if(op==='-')left=add(left,right,-1);else if(op==='*')left=mul(left,right);else if(op==='/')left=mul(left,constant(scalar(right).inverse()));else{
    const exponent=scalar(right).rational();if(!exponent||exponent.d!==1n||exponent.n<0n||exponent.n>100n)fail('O expoente deve ser um inteiro não negativo de até 100.');let result=constant(one);for(let i=0;i<Number(exponent.n);i++)result=mul(result,left);left=result;
   }
  }
  depth--;return left;
 }
 const result=calc(0);if(p!==tokens.length)fail('Expressão polinomial incompleta ou inválida.');return result;
}

export function equationPolynomial(equation,variables,maxDegree=4){
 const sides=String(equation??'').split('=');if(sides.length>2||sides.some(s=>!s.trim()))fail('Informe uma equação válida, com no máximo um sinal de igualdade.');
 const left=parsePolynomial(sides[0],variables,maxDegree),right=parsePolynomial(sides[1]??'0',variables,maxDegree);
 for(const [key,value] of right){const result=(left.get(key)||zero).sub(value);if(result.isZero())left.delete(key);else left.set(key,result);}return left;
}
