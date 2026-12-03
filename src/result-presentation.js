/** Apresentação das retas ax + by + c = 0 sem alterar os coeficientes dos gráficos. */
import {GaalError} from './math.js';

const number=value=>Number(value.toPrecision(10)).toString();
const lineKeys=new Set(['diretriz','diretrizes','assintotas','retas']);
const isLine=value=>value&&typeof value==='object'&&['a','b','c'].every(key=>typeof value[key]==='number');

export function formatLineEquation(line){
 if(!isLine(line)||![line.a,line.b,line.c].every(Number.isFinite)||(line.a===0&&line.b===0))throw new GaalError('Coeficientes de reta inválidos.');
 let {a,b,c}=line;
 if(b===0&&Number.isFinite(-c/a))return `x = ${number(-c/a)}`;
 if(a===0&&Number.isFinite(-c/b))return `y = ${number(-c/b)}`;
 const original=[a,b,c],scale=Math.max(Math.abs(a),Math.abs(b)),normalized=original.map(value=>value/scale);
 if(normalized.every((value,i)=>Number.isFinite(value)&&(value!==0||original[i]===0)))[a,b,c]=normalized;
 if(a<0||a===0&&b<0){a=-a;b=-b;c=-c;}
 const term=(coefficient,variable)=>`${Math.abs(coefficient)===1?'':number(Math.abs(coefficient))}${variable}`;
 let equation=a!==0?term(a,'x'):'';
 if(b!==0)equation+=(equation?(b>0?' + ':' - '):b<0?'-':'')+term(b,'y');
 if(c!==0)equation+=`${c>0?' + ':' - '}${number(Math.abs(c))}`;
 return `${equation} = 0`;
}

export function presentLineResult(value,key){
 if(!lineKeys.has(key))return value;
 if(Array.isArray(value))return value.map(item=>isLine(item)?formatLineEquation(item):item);
 return isLine(value)?formatLineEquation(value):value;
}
