/** Interpretação segura e geometria da análise gráfica 2D. */
import {GaalError} from './math.js';
import {analyzeConic} from './conics.js';

const functions={sin:Math.sin,cos:Math.cos,tan:Math.tan,sqrt:Math.sqrt,abs:Math.abs,ln:Math.log,log:Math.log10,exp:Math.exp};
const constants={pi:Math.PI,e:Math.E};
const fail=message=>{throw new GaalError(message);};
const funcs=Object.keys(functions).sort((a,b)=>b.length-a.length);

function tokenize(source){
 const text=String(source).replace(/[×·]/g,'*').replace(/÷/g,'/').replace(/−/g,'-').replace(/π/g,'pi')
  .replace(/√\s*(\d+(?:\.\d+)?)/g,'sqrt($1)').replace(/√\s*\(/g,'sqrt(')
  .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g,s=>'^'+[...s].map(c=>'⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c)).join(''));
 if(!text.trim()||text.length>512)fail('Informe uma expressão de até 512 caracteres.');
 const result=[];let i=0;
 while(i<text.length){
  if(/\s/.test(text[i])){i++;continue;}
  const number=text.slice(i).match(/^(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?/);
  if(number){result.push({type:'number',value:Number(number[0])});i+=number[0].length;continue;}
  if(/[A-Za-z]/.test(text[i])){
   const fn=funcs.find(name=>text.startsWith(name,i)&&/^\s*\(/.test(text.slice(i+name.length)));
   if(fn){result.push({type:'function',value:fn});i+=fn.length;continue;}
   if(text.startsWith('pi',i)){result.push({type:'symbol',value:'pi'});i+=2;continue;}
   result.push({type:'symbol',value:text[i++]});continue;
  }
  if('()+-*/^'.includes(text[i])){result.push({type:'operator',value:text[i++]});continue;}
  fail(`Símbolo inválido: ${text[i]}.`);
 }
 if(result.length>200)fail('Expressão longa demais.');
 return result;
}

function parseScalar(source){
 const tokens=tokenize(source);let at=0,depth=0;const symbols=new Set();
 const peek=()=>tokens[at],pop=()=>tokens[at++];
 function expression(min=0){
  if(++depth>48)fail('Expressão muito profunda.');
  const token=pop();if(!token)fail('Expressão incompleta.');
  let node;
  if(token.type==='number')node={type:'number',value:token.value};
  else if(token.type==='symbol'){symbols.add(token.value);node={type:'symbol',value:token.value};}
  else if(token.type==='function'){
   if(pop()?.value!=='(')fail('Falta abrir parênteses.');
   const arg=expression();if(pop()?.value!==')')fail('Falta fechar parênteses.');
   node={type:'function',name:token.value,arg};
  }else if(token.value==='('){node=expression();if(pop()?.value!==')')fail('Falta fechar parênteses.');}
  else if(token.value==='+'||token.value==='-')node={type:'unary',op:token.value,arg:expression(25)};
  else fail('Expressão incompleta ou inválida.');
  for(;;){
   const next=peek(),raw=next?.value;
   const implicit=next&&(next.type==='number'||next.type==='symbol'||next.type==='function'||raw==='(');
   const op=implicit?'*':raw,precedence=op==='+'||op==='-'?10:op==='*'||op==='/'?20:op==='^'?30:-1;
   if(precedence<min)break;
   if(!implicit)pop();
   node={type:'binary',op,left:node,right:expression(precedence+(op==='^'?0:1))};
  }
  depth--;return node;
 }
 const node=expression();if(at!==tokens.length)fail('Expressão incompleta ou inválida.');
 return {node,symbols};
}

function evaluate(node,variables){
 let value;
 if(node.type==='number')value=node.value;
 else if(node.type==='symbol')value=Object.hasOwn(constants,node.value)?constants[node.value]:variables[node.value];
 else if(node.type==='unary'){const v=evaluate(node.arg,variables);value=node.op==='-'?-v:v;}
 else if(node.type==='function')value=functions[node.name](evaluate(node.arg,variables));
 else{
  const a=evaluate(node.left,variables),b=evaluate(node.right,variables);
  value=node.op==='+'?a+b:node.op==='-'?a-b:node.op==='*'?a*b:node.op==='/'?a/b:a**b;
 }
 if(!Number.isFinite(value))fail('Expressão indefinida para os valores atuais.');
 return value;
}

const depends=(node,names)=>node.type==='symbol'?names.has(node.value):node.type==='binary'?depends(node.left,names)||depends(node.right,names):node.arg?depends(node.arg,names):false;

export function parseGraphExpression(source){
 const text=String(source??'').trim();
 const point=text.match(/^(?:([A-Z])\s*=\s*)?\(\s*([^,]+),\s*([^,]+)\s*\)$/);
 if(point){
  const x=parseScalar(point[2]),y=parseScalar(point[3]),symbols=new Set([...x.symbols,...y.symbols]);
  if(symbols.has('x')||symbols.has('y'))fail('Coordenadas de ponto não podem depender de x ou y.');
  return {type:'point',name:point[1]??'',x:x.node,y:y.node,parameters:[...symbols].filter(s=>!Object.hasOwn(constants,s))};
 }
 const parts=text.split('=');if(parts.length>2||parts.some(part=>!part.trim()))fail('Informe uma equação válida.');
 const lhs=parseScalar(parts.length===1?'y':parts[0]),rhs=parseScalar(parts.length===1?parts[0]:parts[1]);
 const symbols=new Set([...lhs.symbols,...rhs.symbols]);
 const parameters=[...symbols].filter(s=>s!=='x'&&s!=='y'&&!Object.hasOwn(constants,s));
 return {type:'equation',lhs:lhs.node,rhs:rhs.node,parameters};
}

class NonPolynomial extends Error {}
const key=(x,y)=>`${x},${y}`;
function add(a,b,factor=1){const out=new Map(a);for(const [k,v] of b)out.set(k,(out.get(k)||0)+factor*v);return out;}
function multiply(a,b){
 const out=new Map();
 for(const [ka,va] of a)for(const [kb,vb] of b){
  const [x,y]=ka.split(',').map(Number),[u,v]=kb.split(',').map(Number);
  if(x+y+u+v>2)throw new NonPolynomial();
  const k=key(x+u,y+v);out.set(k,(out.get(k)||0)+va*vb);
 }
 return out;
}
function polynomial(node,variables){
 const xy=new Set(['x','y']);
 if(!depends(node,xy))return new Map([['0,0',evaluate(node,variables)]]);
 if(node.type==='symbol')return new Map([[node.value==='x'?'1,0':'0,1',1]]);
 if(node.type==='unary')return node.op==='-'?multiply(new Map([['0,0',-1]]),polynomial(node.arg,variables)):polynomial(node.arg,variables);
 if(node.type!=='binary')throw new NonPolynomial();
 const a=polynomial(node.left,variables);
 if(node.op==='^'){
  if(depends(node.right,xy))throw new NonPolynomial();
  const exponent=evaluate(node.right,variables);if(!Number.isInteger(exponent)||exponent<0||exponent>2)throw new NonPolynomial();
  let out=new Map([['0,0',1]]);for(let i=0;i<exponent;i++)out=multiply(out,a);return out;
 }
 const b=polynomial(node.right,variables);
 if(node.op==='+')return add(a,b);
 if(node.op==='-')return add(a,b,-1);
 if(node.op==='*')return multiply(a,b);
 if(node.op==='/'){
  if(depends(node.right,xy))throw new NonPolynomial();
  const denominator=evaluate(node.right,variables);return multiply(a,new Map([['0,0',1/denominator]]));
 }
 throw new NonPolynomial();
}

export function evaluateGraphObject(parsed,parameters={}){
 if(parsed.type==='point')return {type:'point',name:parsed.name,point:[evaluate(parsed.x,parameters),evaluate(parsed.y,parameters)]};
 let poly;
 try{poly=add(polynomial(parsed.lhs,parameters),polynomial(parsed.rhs,parameters),-1);}
 catch(error){
  if(!(error instanceof NonPolynomial))throw error;
  const lhsY=parsed.lhs.type==='symbol'&&parsed.lhs.value==='y'&&!depends(parsed.rhs,new Set(['y']));
  if(!lhsY)fail('Esta equação não é uma cônica nem uma função explícita y = f(x).');
  return {type:'function',evaluate:x=>evaluate(parsed.rhs,{...parameters,x})};
 }
 const coeff=['2,0','1,1','0,2','1,0','0,1','0,0'].map(k=>poly.get(k)||0);
 if(coeff.some(n=>!Number.isFinite(n)))fail('Equação indefinida para os valores atuais.');
 const [a,b,c,d,e,f]=coeff;
 if(a===0&&b===0&&c===0){
  if(d===0&&e===0)return {type:'constant',classification:f===0?'identity':'empty',coefficients:coeff};
  return {type:'line',coefficients:coeff,line:{a:d,b:e,c:f}};
 }
 const result=analyzeConic(coeff.map(String));
 return {type:'conic',coefficients:coeff,classification:result.extra.classification,properties:result.value,scene:result.scene};
}

export function intersectLineConic(line,conic){
 const {a,b,c}=line.line??line;
 const [A,B,C,D,E,F]=conic.coefficients;
 const norm=Math.hypot(a,b);if(!norm)fail('Reta inválida.');
 const useY=Math.abs(a)>Math.abs(b)*1e-10;
 const px=useY?-c/a:0,py=useY?0:-c/b,dx=useY?-b/a:1,dy=useY?1:-a/b;
 const qa=A*dx*dx+B*dx*dy+C*dy*dy;
 const qb=2*A*px*dx+B*(px*dy+py*dx)+2*C*py*dy+D*dx+E*dy;
 const qc=A*px*px+B*px*py+C*py*py+D*px+E*py+F;
 const substitution={variable:useY?'y':'x',coefficients:[qa,qb,qc],discriminant:qb*qb-4*qa*qc};
 const qaScale=Math.abs(A*dx*dx)+Math.abs(B*dx*dy)+Math.abs(C*dy*dy);
 const qbScale=Math.abs(2*A*px*dx)+Math.abs(B*(px*dy+py*dx))+Math.abs(2*C*py*dy)+Math.abs(D*dx)+Math.abs(E*dy);
 const qcScale=Math.abs(A*px*px)+Math.abs(B*px*py)+Math.abs(C*py*py)+Math.abs(D*px)+Math.abs(E*py)+Math.abs(F);
 const zero=(value,scale)=>Math.abs(value)<=1e-12*Math.max(scale,Number.MIN_VALUE);
 let roots,classification;
 if(zero(qa,qaScale)){
  if(zero(qb,qbScale))return {classification:zero(qc,qcScale)?'coincident':'none',points:[],approximate:true,substitution};
  roots=[-qc/qb];classification='unique';
 }else{
  const disc=qb*qb-4*qa*qc,tolerance=1e-12*Math.max(qb*qb,Math.abs(4*qa*qc),Number.MIN_VALUE);
  if(disc < -tolerance)return {classification:'none',points:[],approximate:true,substitution};
  if(Math.abs(disc)<=tolerance){roots=[-qb/(2*qa)];classification='tangent';}
  else{const root=Math.sqrt(disc),q=-0.5*(qb+Math.sign(qb||1)*root);roots=[q/qa,qc/q];classification='secant';}
 }
 return {classification,points:roots.map(t=>[px+t*dx,py+t*dy]),approximate:true,substitution};
}

export function intersectLines(first,second){
 const {a,b,c}=first.line,{a:d,b:e,c:f}=second.line,det=a*e-b*d;
 const tol=1e-12*Math.hypot(a,b)*Math.hypot(d,e);
 if(Math.abs(det)<=tol){
  const consistent=Math.abs(a*f-d*c)<=1e-12*Math.max(Number.MIN_VALUE,Math.abs(a*f),Math.abs(d*c))&&Math.abs(b*f-e*c)<=1e-12*Math.max(Number.MIN_VALUE,Math.abs(b*f),Math.abs(e*c));
  return {classification:consistent?'coincident':'parallel',points:[],approximate:true};
 }
 return {classification:'unique',points:[[(b*f-e*c)/det,(c*d-f*a)/det]],approximate:true};
}

export function intersectCircles(first,second){
 const [x1,y1]=first.properties.centro,[x2,y2]=second.properties.centro;
 const r1=first.properties.raio,r2=second.properties.raio,dx=x2-x1,dy=y2-y1,d=Math.hypot(dx,dy);
 const tolerance=1e-12*Math.max(r1,r2,d,Number.MIN_VALUE);
 if(d<=tolerance)return {classification:Math.abs(r1-r2)<=tolerance?'coincident':'none',points:[],approximate:true};
 if(d>r1+r2+tolerance||d<Math.abs(r1-r2)-tolerance)return {classification:'none',points:[],approximate:true};
 const along=(r1*r1-r2*r2+d*d)/(2*d),height2=r1*r1-along*along;
 const heightTolerance=1e-12*Math.max(r1*r1,along*along,Number.MIN_VALUE);
 if(height2 < -heightTolerance)return {classification:'none',points:[],approximate:true};
 const base=[x1+along*dx/d,y1+along*dy/d];
 if(Math.abs(height2)<=heightTolerance)return {classification:'tangent',points:[base],approximate:true};
 const height=Math.sqrt(height2),offset=[-height*dy/d,height*dx/d];
 return {classification:'secant',points:[[base[0]+offset[0],base[1]+offset[1]],[base[0]-offset[0],base[1]-offset[1]]],approximate:true};
}

export function pointLineDistance(point,line){
 const [x,y]=point.point,{a,b,c}=line.line,norm=Math.hypot(a,b);
 if(norm===0)fail('Reta inválida.');
 const distance=Math.abs(a*x+b*y+c)/norm;
 return {classification:'distance',distance,points:[],approximate:true};
}
