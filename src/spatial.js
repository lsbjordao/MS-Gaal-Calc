/** Retas, planos e distâncias com expressões escalares seguras e aritmética exata. */
import {evaluateAlgebra} from './algebra.js';
import {GaalError, fmt} from './math.js';
import {parseLineEquation} from './line-equation.js';

const fail=message=>{throw new GaalError(message);};
function scalar(expression){
 const result=evaluateAlgebra(String(expression));
 if(typeof result.value!=='number')fail('As coordenadas devem ser expressões escalares.');
 return {...result,expression:result.exactInput??String(result.value)};
}
const approximate=value=>{if(!Number.isFinite(value))fail('Resultado indefinido ou fora da faixa numérica.');return {value,exactText:null,exactInput:null,expression:String(value)};};
const zero=()=>scalar('0');
const calc=(a,op,b)=>{
 if(a.exactText!==null&&b.exactText!==null)return scalar(`(${a.expression})${op}(${b.expression})`);
 if(op==='/'&&b.value===0)fail('Divisão por zero.');
 return approximate(op==='+'?a.value+b.value:op==='-'?a.value-b.value:op==='*'?a.value*b.value:a.value/b.value);
};
const add=(a,b)=>calc(a,'+',b),sub=(a,b)=>calc(a,'-',b),mul=(a,b)=>calc(a,'*',b),div=(a,b)=>calc(a,'/',b);
const neg=a=>a.exactText!==null?scalar(`-(${a.expression})`):approximate(-a.value);
const isZero=a=>a.exactText!==null?a.exactText==='0':a.value===0;
const show=a=>a.exactText??fmt(a.value);
const values=v=>v.map(a=>a.value);
const tuple=v=>'('+v.map(show).join(', ')+')';
function splitCoordinates(raw){
 const source=String(raw??'').trim().replace(/^\[/,'').replace(/\]$/,'');
 const parts=[];let start=0,depth=0;
 for(let i=0;i<source.length;i++){
  if(source[i]==='(')depth++;
  if(source[i]===')')depth--;
  if(source[i]===','&&depth===0){parts.push(source.slice(start,i));start=i+1;}
 }
 parts.push(source.slice(start));
 if(parts.some(x=>!x.trim()))fail('Informe todas as coordenadas, separadas por vírgulas.');
 return parts.map(scalar);
}
function vector(raw,dimension=null){
 const v=splitCoordinates(raw);
 if(dimension?v.length!==dimension:![2,3].includes(v.length))fail(dimension?`Use ${dimension} coordenadas.`:'Use duas ou três coordenadas.');
 return v;
}
function direction(raw,dimension=null){
 const v=vector(raw,dimension);
 if(v.every(isZero))fail('A direção da reta não pode ser o vetor nulo.');
 return v;
}
function plane(raw){
 const coefficients=splitCoordinates(raw);
 if(coefficients.length!==4)fail('Informe a, b, c, d para o plano ax + by + cz + d = 0.');
 if(coefficients.slice(0,3).every(isZero))fail('O vetor normal do plano não pode ser nulo.');
 return {normal:coefficients.slice(0,3),d:coefficients[3]};
}
const vadd=(a,b)=>a.map((x,i)=>add(x,b[i]));
const vsub=(a,b)=>a.map((x,i)=>sub(x,b[i]));
const scale=(a,k)=>a.map(x=>mul(x,k));
const dot=(a,b)=>a.reduce((sum,x,i)=>add(sum,mul(x,b[i])),zero());
const norm2=a=>dot(a,a);
const sqrt=a=>a.exactText!==null?scalar(`sqrt(${a.expression})`):approximate(Math.sqrt(a.value));
const abs=a=>a.exactText!==null?scalar(`abs(${a.expression})`):approximate(Math.abs(a.value));
const cross=(a,b)=>a.length===2?[sub(mul(a[0],b[1]),mul(a[1],b[0]))]:[
 sub(mul(a[1],b[2]),mul(a[2],b[1])),sub(mul(a[2],b[0]),mul(a[0],b[2])),sub(mul(a[0],b[1]),mul(a[1],b[0]))];
const allZero=v=>v.every(isZero);
const exactVector=v=>v.every(x=>x.exactText!==null)?{exactText:'['+v.map(show).join(', ')+']',exactInput:v.map(x=>x.exactInput).join(', ')}:{exactText:null,exactInput:null};
const point=(v,name)=>({name,xyz:[...values(v),0].slice(0,3),xy:values(v).slice(0,2)});
const planeScene=(p,name='π')=>({name,normal:values(p.normal),point:values(scale(p.normal,div(neg(p.d),norm2(p.normal))))});
function lineScene(p,d,name='r'){
 return p.length===3?{lines3d:[{point:values(p),direction:values(d),name}]}:{lines:[{a:-d[1].value,b:d[0].value,c:d[1].value*p[0].value-d[0].value*p[1].value,name}]};
}
const response=(value,note,steps,scene=null,view=null)=>({value,note,extra:{steps},scene,view});
const scalarResponse=(s,note,steps,scene=null,view=null)=>({...response(s.value,note,steps,scene,view),exactText:s.exactText,exactInput:s.exactInput});
const labels={parallel:'paralelas distintas',coincident:'coincidentes',intersecting:'concorrentes',skew:'reversas',tangent:'tangente',secant:'secante',disjoint:'exterior'};

export function lineFromEquation(rawEquation){
 const parsed=parseLineEquation(rawEquation);
 const p=parsed.point.map(x=>scalar(x.toExpression())),d=parsed.direction.map(x=>scalar(x.toExpression()));
 const parametric=`(${['x','y','z'].slice(0,p.length).join(', ')}) = ${tuple(p)} + t·${tuple(d)}`;
 return {...response({point:values(p),direction:values(d),parametric},`Ponto e vetor diretor obtidos da forma ${parsed.form}. Outros pontos da reta e múltiplos não nulos do diretor também a representam.`,parsed.steps,{...lineScene(p,d),points:[point(p,'P')]},p.length===3?'3d':'2d'),
  exactElements:{Ponto:tuple(p),'Vetor diretor':tuple(d),'Forma paramétrica':parametric}};
}

export function intersectLinePlane(rawPoint,rawDirection,rawPlane){
 const p=vector(rawPoint,3),d=direction(rawDirection,3),planeValue=plane(rawPlane);
 const denominator=dot(planeValue.normal,d),numerator=add(dot(planeValue.normal,p),planeValue.d);
 const scene={...lineScene(p,d),planes:[planeScene(planeValue)],points:[point(p,'P')]};
 const steps=[`Substituímos X = ${tuple(p)} + t·${tuple(d)} em n·X + d = 0.`,`Obtemos (${show(numerator)}) + (${show(denominator)})t = 0.`];
 if(isZero(denominator)){
  const classification=isZero(numerator)?'infinite':'none';
  const note=classification==='infinite'?'A reta está contida no plano: infinitas interseções.':'A reta é paralela ao plano: nenhuma interseção.';
  return {...response(classification==='infinite'?'Infinitos pontos':'Sem interseção',note,[...steps,note],scene,'3d'),classification};
 }
 const t=div(neg(numerator),denominator),intersection=vadd(p,scale(d,t));scene.points.push(point(intersection,'Interseção'));
 return {...response(values(intersection),'Interseção única entre reta e plano.',[...steps,`t = ${show(t)}; X = ${tuple(intersection)}.`],scene,'3d'),...exactVector(intersection),classification:'unique',parameter:t.value};
}

export function distancePointPlane(rawPoint,rawPlane){
 const p=vector(rawPoint,3),q=plane(rawPlane),numerator=abs(add(dot(q.normal,p),q.d)),denominator=sqrt(norm2(q.normal)),distance=div(numerator,denominator);
 const foot=vsub(p,scale(q.normal,div(add(dot(q.normal,p),q.d),norm2(q.normal))));
 return scalarResponse(distance,'Distância perpendicular do ponto ao plano.',[`d(P, π) = |n·P + d| / ‖n‖.`,`d = (${show(numerator)}) / (${show(denominator)}) = ${show(distance)}.`],{points:[point(p,'P'),point(foot,'Projeção')],planes:[planeScene(q)]},'3d');
}

export function distancePointLine(rawPoint,rawLinePoint,rawDirection){
 const p=vector(rawPoint),q=vector(rawLinePoint,p.length),d=direction(rawDirection,p.length),offset=vsub(p,q);
 const t=div(dot(offset,d),norm2(d)),foot=vadd(q,scale(d,t)),distance=sqrt(norm2(vsub(p,foot)));
 return scalarResponse(distance,'Distância perpendicular do ponto à reta.',[`Projeção: t = ((P − A)·v)/(v·v) = ${show(t)}.`,`H = A + tv = ${tuple(foot)}.`,`d(P, r) = ‖P − H‖ = ${show(distance)}.`],{...lineScene(q,d),points:[point(p,'P'),point(foot,'Projeção')]},p.length===3?'3d':'2d');
}

export function angleLines(rawDirection1,rawDirection2){
 const a=direction(rawDirection1),b=direction(rawDirection2,a.length),product=dot(a,b),denominator=sqrt(mul(norm2(a),norm2(b)));
 const cosine=Math.max(-1,Math.min(1,div(product,denominator).value));
 const vectorAngleDegrees=Math.acos(cosine)*180/Math.PI,angle=Math.acos(Math.abs(cosine))*180/Math.PI;
 const result=response(angle,'Menor ângulo entre as retas, em graus (0° a 90°).',[`cos θ = |u·v|/(‖u‖‖v‖) = |${show(product)}|/(${show(denominator)}).`,`Ângulo entre retas: ${fmt(angle)}°. Entre os vetores orientados: ${fmt(vectorAngleDegrees)}°.`]);
 return {...result,vectorAngleDegrees,extra:{...result.extra,vectorAngleDegrees}};
}

export function relateLines(rawPoint1,rawDir1,rawPoint2,rawDir2){
 const p=vector(rawPoint1),u=direction(rawDir1,p.length),q=vector(rawPoint2,p.length),v=direction(rawDir2,p.length),delta=vsub(q,p);
 const scene=p.length===3?{lines3d:[...lineScene(p,u,'r').lines3d,...lineScene(q,v,'s').lines3d]}:{lines:[...lineScene(p,u,'r').lines,...lineScene(q,v,'s').lines]};
 const steps=[`r: X = ${tuple(p)} + t·${tuple(u)}.`,`s: X = ${tuple(q)} + s·${tuple(v)}.`];
 let classification,intersection=null;
 if(allZero(cross(u,v)))classification=allZero(cross(delta,u))?'coincident':'parallel';
 else{
  let i,j,det;
  outer:for(i=0;i<p.length;i++)for(j=i+1;j<p.length;j++){
   det=sub(mul(u[i],v[j]),mul(u[j],v[i]));if(!isZero(det))break outer;
  }
  const t=div(sub(mul(delta[i],v[j]),mul(delta[j],v[i])),det);
  const s=div(sub(mul(delta[i],u[j]),mul(delta[j],u[i])),det);
  const left=vadd(p,scale(u,t)),right=vadd(q,scale(v,s));
  const residual=vsub(left,right),magnitude=Math.max(1,...values(left).map(Math.abs),...values(right).map(Math.abs));
  const agrees=residual.every(x=>x.exactText!==null?isZero(x):Math.abs(x.value)<=1e-10*magnitude);
  classification=agrees?'intersecting':'skew';
  steps.push(`Resolvendo duas coordenadas: t = ${show(t)} e s = ${show(s)}; verificamos todas as coordenadas.`);
  if(classification==='intersecting'){intersection=left;scene.points=[point(left,'Interseção')];steps.push(`Interseção = ${tuple(left)}.`);}
 }
 const note=`As retas são ${labels[classification]}.`;
 return {...response({classification,...(intersection?{point:values(intersection)}:{})},note,[...steps,note],scene,p.length===3?'3d':'2d'),classification,...(intersection?{exactPoint:exactVector(intersection).exactText}:{})};
}

export function relatePlanes(rawPlane1,rawPlane2){
 const a=plane(rawPlane1),b=plane(rawPlane2),d=cross(a.normal,b.normal),scene={planes:[planeScene(a,'π₁'),planeScene(b,'π₂')]};
 let classification,p;
 if(allZero(d)){
  const i=a.normal.findIndex(x=>!isZero(x));
  classification=isZero(sub(mul(a.d,b.normal[i]),mul(b.d,a.normal[i])))?'coincident':'parallel';
 }else{
  classification='intersecting';
  // A point on the intersection: [(-d1)n2 + d2 n1] × (n1 × n2) / ‖n1 × n2‖².
  p=scale(cross(vsub(scale(a.normal,b.d),scale(b.normal,a.d)),d),div(scalar('1'),norm2(d)));
  scene.lines3d=[{point:values(p),direction:values(d),name:'Interseção'}];scene.points=[point(p,'P')];
 }
 const note=classification==='intersecting'?'Os planos se interceptam em uma reta.':`Os planos são ${labels[classification]}.`;
 return {...response({classification,...(p?{point:values(p),direction:values(d)}:{})},note,[`n₁ × n₂ = ${tuple(d)}.`,note,...(p?[`Reta: X = ${tuple(p)} + t·${tuple(d)}.`]:[])],scene,'3d'),classification};
}

export function lineThroughPoints(rawPoint1,rawPoint2){
 const p=vector(rawPoint1),q=vector(rawPoint2,p.length),d=vsub(q,p);
 if(allZero(d))fail('Os pontos precisam ser distintos.');
 const names=['x','y','z'].slice(0,p.length),fractions=[],fixed=[];
 names.forEach((name,i)=>{
  if(isZero(d[i]))fixed.push(`${name} = ${show(p[i])}`);
  else fractions.push(`(${name} - ${show(p[i])})/(${show(d[i])})`);
 });
 const symmetric=[fractions.join(' = '),...fixed].filter(Boolean).join('; ');
 const parametric=`(${names.join(', ')}) = ${tuple(p)} + t·${tuple(d)}`;
 const pivot=d.findIndex(x=>!isZero(x));
 const implicitPlanes=p.length===3?d.flatMap((_,j)=>{
  if(j===pivot)return [];
  const normal=d.map(()=>zero());normal[j]=d[pivot];normal[pivot]=neg(d[j]);
  return [[...normal,neg(dot(normal,p))]];
 }):null;
 const general=p.length===2?[neg(d[1]),d[0],sub(mul(d[1],p[0]),mul(d[0],p[1]))]:implicitPlanes;
 const generalText=p.length===2?`${show(general[0])}x + (${show(general[1])})y + (${show(general[2])}) = 0`:implicitPlanes.map(row=>`${show(row[0])}x + (${show(row[1])})y + (${show(row[2])})z + (${show(row[3])}) = 0`).join('; ');
 return response({point:values(p),direction:values(d),parametric,symmetric,...(general?{general:p.length===2?values(general):implicitPlanes.map(values),generalEquation:generalText}:{})},'Reta determinada por dois pontos distintos.',[`v = B − A = ${tuple(d)}.`,`Paramétrica: ${parametric}.`,`Simétrica: ${symmetric}.`,...(generalText?[`Geral: ${generalText}.`]:[])],{...lineScene(p,d),points:[point(p,'A'),point(q,'B')]},p.length===3?'3d':'2d');
}

export function relateLineCircle(rawCenter,rawRadius,rawLine){
 const center=vector(rawCenter,2),radius=scalar(rawRadius),line=splitCoordinates(rawLine);
 if(radius.value<0)fail('O raio não pode ser negativo.');
 if(line.length!==3)fail('Informe a, b, c para a reta ax + by + c = 0.');
 const n=line.slice(0,2);if(allZero(n))fail('A normal da reta não pode ser nula.');
 const residual=add(dot(n,center),line[2]),n2=norm2(n),foot=vsub(center,scale(n,div(residual,n2)));
 const h2=sub(mul(radius,radius),div(mul(residual,residual),n2));
 const classification=isZero(h2)?'tangent':h2.value>0?'secant':'disjoint';
 const points=[];
 if(classification==='tangent')points.push(foot);
 if(classification==='secant'){
  const offset=scale([neg(n[1]),n[0]],sqrt(div(h2,n2)));
  points.push(vadd(foot,offset),vsub(foot,offset));
 }
 const note=`A reta é ${labels[classification]} à circunferência.`;
 return {...response({classification,points:points.map(values)},note,[`Projeção do centro na reta: H = ${tuple(foot)}.`,`r² − d(C,r)² = ${show(h2)}.`,note,...points.map(p=>`Interseção: ${tuple(p)}.`)],{circles:[{center:values(center),radius:radius.value}],lines:[{a:line[0].value,b:line[1].value,c:line[2].value}],points:points.map((p,i)=>point(p,`P${i+1}`))},'2d'),classification};
}
