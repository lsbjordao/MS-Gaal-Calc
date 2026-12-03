/** Leitura segura de retas simétricas e paramétricas com coeficientes exatos. */
import {parsePolynomial} from './polynomial.js';
import {Exact} from './exact.js';
import {GaalError} from './math.js';

const zero=Exact.rational(0n),one=Exact.rational(1n);
const fail=message=>{throw new GaalError(message);};
const names=['x','y','z'];
const tuple=v=>'('+v.map(x=>x.toString()).join(', ')+')';

function splitTopLevel(source,separators){
 const parts=[];let depth=0,start=0;
 for(let i=0;i<source.length;i++){
  if(source[i]==='('||source[i]==='[')depth++;
  if(source[i]===')'||source[i]===']')depth--;
  if(depth<0)fail('Parênteses ou colchetes desequilibrados na equação da reta.');
  if(depth===0&&separators.includes(source[i])){parts.push(source.slice(start,i).trim());start=i+1;}
 }
 if(depth!==0)fail('Parênteses ou colchetes desequilibrados na equação da reta.');
 parts.push(source.slice(start).trim());
 if(parts.some(x=>!x))fail('Informe todas as expressões da reta, sem separadores vazios.');
 return parts;
}

export function parseLineEquation(raw){
 const source=String(raw??'').trim().replace(/−/g,'-');
 if(!source||source.length>4096)fail('Informe a equação da reta, com até 4096 caracteres.');
 const p=[],d=[],steps=[];
 const hasParameter=/(?<![A-Za-z_])t(?![A-Za-z_0-9])/.test(source);
 const isTuple=(source.startsWith('(')&&source.endsWith(')')||source.startsWith('[')&&source.endsWith(']'))&&source.includes(',');
 const parametric=hasParameter||isTuple;
 if(parametric){
  let components;
  if(isTuple)components=splitTopLevel(source.slice(1,-1),',');
  else{
   const assignments=new Map();
   for(const part of splitTopLevel(source,';\n')){
    const match=part.match(/^([xyz])\s*=\s*(.+)$/);
    if(!match||assignments.has(match[1]))fail('Use x=…; y=…; z=… uma vez por coordenada, com parâmetro t.');
    assignments.set(match[1],match[2]);
   }
   const coords=names.slice(0,assignments.size);
   if(coords.some(name=>!assignments.has(name)))fail('Informe x e y, e também z para uma reta no espaço.');
   components=coords.map(name=>assignments.get(name));
  }
  if(![2,3].includes(components.length))fail('Informe duas ou três coordenadas na forma (1+2t, -3-t, 4t).');
  components.forEach((expression,i)=>{
   const poly=parsePolynomial(expression,['t'],1);
   p.push(poly.get('0')??zero);d.push(poly.get('1')??zero);
   steps.push(`${names[i]} = (${p[i]}) + (${d[i]})t: termo constante ${p[i]}, coeficiente de t ${d[i]}.`);
  });
 }else{
  const coordinates=new Map();
  for(const part of splitTopLevel(source,';\n')){
   const fixed=part.match(/^([xyz])\s*=\s*(.+)$/);
   if(fixed&&!/\b[xyz]\b/.test(fixed[2])){
    if(coordinates.has(fixed[1]))fail('Cada coordenada deve aparecer uma única vez.');
    const poly=parsePolynomial(fixed[2],[],0),value=poly.get('')??zero;
    coordinates.set(fixed[1],{point:value,direction:zero});
    steps.push(`${fixed[1]} = ${value}: coordenada constante, componente do diretor igual a 0.`);
    continue;
   }
   for(const expression of splitTopLevel(part,'=')){
    const poly=parsePolynomial(expression,names,1);
    const coefficients=names.map((_,i)=>poly.get(names.map((_,j)=>i===j?1:0).join(','))??zero);
    const active=coefficients.flatMap((a,i)=>a.isZero()?[]:[i]);
    if(active.length!==1)fail('Cada razão da forma simétrica deve conter uma só coordenada: (x-x₀)/a = (y-y₀)/b = (z-z₀)/c.');
    const i=active[0],name=names[i];
    if(coordinates.has(name))fail('Cada coordenada deve aparecer uma única vez.');
    const coefficient=coefficients[i],constant=poly.get('0,0,0')??zero;
    const point=constant.neg().div(coefficient),direction=one.div(coefficient);
    coordinates.set(name,{point,direction});
    steps.push(`Igualando ${expression} a t: ${name} - (${point}) = (${direction})t; ponto ${point}, componente do diretor ${direction}.`);
   }
  }
  if(![2,3].includes(coordinates.size)||names.slice(0,coordinates.size).some(name=>!coordinates.has(name)))fail('Informe x e y, e também z para uma reta no espaço.');
  for(const name of names.slice(0,coordinates.size)){
   const coordinate=coordinates.get(name);p.push(coordinate.point);d.push(coordinate.direction);
  }
 }
 if(d.every(x=>x.isZero()))fail('A equação descreve um ponto: o vetor diretor não pode ser nulo.');
 steps.push(`Em t = 0, obtemos o ponto P = ${tuple(p)}.`,`Os coeficientes de t formam o vetor diretor v = ${tuple(d)}.`);
 return {point:p,direction:d,steps,form:parametric?'paramétrica':'simétrica'};
}
