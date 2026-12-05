/** Condições algébricas editáveis para matrizes, sistemas e vetores. */
import {Exact,ExactUnsupported} from './exact.js';
import {GaalError} from './math.js';
import {evaluateAlgebra,solveDetailed} from './algebra.js';
import {parsePolynomial,equationPolynomial} from './polynomial.js';
import {analyzeConic} from './conics.js';
const Z=Exact.rational(0n),O=Exact.rational(1n),T=Exact.rational(2n);
const fail=message=>{throw new GaalError(message);};
const scalar=text=>parsePolynomial(text,[],0).get('')||Z;
const identifiers=text=>[...new Set((String(text).match(/(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|[A-Za-z_][A-Za-z_0-9]*/g)||[]).filter(x=>/^[A-Za-z_]/.test(x)&&x!=='sqrt'))];
const rows=text=>{
 const s=String(text??'').trim().replace(/\]\s*,\s*\[/g,';').replace(/[\[\]]/g,'');
 if(!s)fail('Informe uma matriz.');
 const out=s.split(/;|\n/).filter(x=>x.trim()).map(row=>row.includes(',')?row.split(',').map(x=>x.trim()):row.trim().split(/\s+/));
 if(!out.length||out.some(r=>r.length!==out[0].length)||out.length>12||out[0].length>12)fail('Matriz inválida ou maior que 12×12.');return out;
};
const vectorCells=text=>{
 const s=String(text??'').trim().replace(/^\[/,'').replace(/\]$/,'');
 const cells=s.includes(',')?s.split(',').map(x=>x.trim()):s.split(/\s+/).filter(Boolean);
 if(cells.length<2||cells.length>3||cells.some(x=>!x))fail('Informe um vetor com duas ou três componentes.');return cells;
};
const unitKey=(variables,i)=>variables.map((_,j)=>i===j?1:0).join(',');
function coefficients(poly,variables){return [...variables.map((_,i)=>poly.get(unitKey(variables,i))||Z),(poly.get(variables.map(()=>0).join(','))||Z).neg()];}
function linearReduce(equations,n){
 const a=equations.map(r=>r.slice()),pivots=[];let r=0;
 for(let c=0;c<n&&r<a.length;c++){
  const p=a.findIndex((row,i)=>i>=r&&!row[c].isZero());if(p<0)continue;
  [a[r],a[p]]=[a[p],a[r]];const d=a[r][c];a[r]=a[r].map(x=>x.div(d));
  for(let i=0;i<a.length;i++)if(i!==r&&!a[i][c].isZero()){const f=a[i][c];a[i]=a[i].map((x,j)=>x.sub(f.mul(a[r][j])));}
  pivots.push(c);r++;
 }
 if(a.some(row=>row.slice(0,n).every(x=>x.isZero())&&!row[n].isZero()))fail('Condições inconsistentes: há uma contradição.');
 if(pivots.length<n)fail('Condições insuficientes: há incógnitas livres ou indeterminadas.');
 const values=Array(n).fill(Z);pivots.forEach((c,i)=>values[c]=a[i][n]);return values;
}
export function linearSystemFromEquations(text){
 const equations=String(text??'').split(/;|\n/).map(x=>x.trim()).filter(Boolean);if(!equations.length||equations.length>40)fail('Informe de uma a quarenta equações.');
 // Incógnitas de uma letra: x, y, z nessa ordem; as demais em ordem alfabética (a, b, …). "ab" é a·b.
 const names=identifiers(text);
 if(names.some(name=>['sin','cos','tan','ln','log','exp','abs'].includes(name)))fail('Um sistema linear não aceita funções como sin(x); use só somas de múltiplos das incógnitas.');
 const letters=[...new Set(names.flatMap(name=>[...name]))];
 if(!letters.length)fail('Informe pelo menos uma incógnita, como x, y, z ou a, b.');
 if(letters.length>12)fail('Use no máximo 12 incógnitas.');
 const variables=[...['x','y','z'].filter(x=>letters.includes(x)),...letters.filter(x=>!['x','y','z'].includes(x)).sort()];
 const matrix=equations.map(e=>coefficients(equationPolynomial(e,variables,1),variables));
 return {a:matrix.map(r=>r.slice(0,-1).map(x=>x.toExpression()).join(', ')).join('; '),b:matrix.map(r=>r.at(-1).toExpression()).join(', '),variables};
}

export function completeMatrices(rawA,propertyA,rawB,propertyB,expression){
 const A=rows(rawA),B=String(rawB??'').trim()?rows(rawB):null;
 const variables=identifiers([...A.flat(),...(B?.flat()||[])].join(' '));if(variables.length>12)fail('Use no máximo doze incógnitas.');
 const equations=[],labels=[];
 function constrain(matrix,property,name){
  if(!matrix)return;const valid=['none','symmetric','antisymmetric','upper','lower','diagonal'];if(!valid.includes(property))fail('Propriedade de matriz inválida.');
  matrix.flat().forEach(cell=>parsePolynomial(cell,variables,1));
  if(property==='none')return;if(matrix.length!==matrix[0].length)fail('A propriedade exige uma matriz quadrada.');
  const add=(left,right)=>{const equation=`(${left})=(${right})`;equations.push(coefficients(equationPolynomial(equation,variables,1),variables));labels.push(`${name}: ${left} = ${right}.`);};
  matrix.forEach((row,i)=>row.forEach((cell,j)=>{
   if(property==='symmetric'&&i<j)add(cell,matrix[j][i]);
   if(property==='antisymmetric'&&i<=j)add(cell,i===j?'0':`-(${matrix[j][i]})`);
   if((property==='upper'&&i>j)||(property==='lower'&&i<j)||(property==='diagonal'&&i!==j))add(cell,'0');
  }));
 }
 constrain(A,propertyA,'A');constrain(B,propertyB,'B');
 const values=linearReduce(equations,variables.length),assignments=Object.fromEntries(variables.map((v,i)=>[v,values[i].toExpression()]));
 function resolve(matrix){return matrix.map(row=>row.map(cell=>{
  const poly=parsePolynomial(cell,variables,1);let value=poly.get(variables.map(()=>0).join(','))||Z;
  variables.forEach((_,i)=>value=value.add((poly.get(unitKey(variables,i))||Z).mul(values[i])));return value.toExpression();
 }).join(', ')).join('; ');}
 const resolvedA=resolve(A),resolvedB=B?resolve(B):null,result=evaluateAlgebra(expression,{A:resolvedA,...(B?{B:resolvedB}:{})});
 return {value:result.value,exactText:result.exactText,exactInput:result.exactInput,note:'Incógnitas determinadas pelas propriedades das matrizes.',extra:{steps:[...labels,...variables.map((v,i)=>`${v} = ${values[i]}.`),...result.steps],assignments,resolvedA,resolvedB}};
}

// Polinômios univariados usados nas condições vetoriais.
const pconstant=x=>x.isZero()?new Map():new Map([['0',x]]);
const padd=(a,b)=>{const r=new Map(a);for(const [k,v] of b){const x=(r.get(k)||Z).add(v);if(x.isZero())r.delete(k);else r.set(k,x);}return r;};
const pscale=(a,s)=>new Map([...a].map(([k,v])=>[k,v.mul(s)]).filter(([,v])=>!v.isZero()));
const psub=(a,b)=>padd(a,pscale(b,O.neg()));
const pmul=(a,b)=>{let r=new Map();for(const [ka,va] of a)for(const [kb,vb] of b)r=padd(r,new Map([[String(Number(ka)+Number(kb)),va.mul(vb)]]));return r;};
const peval=(a,x)=>[...a].reduce((sum,[k,v])=>sum.add(v.mul(x.pow(Number(k)))),Z);
const pdot=(a,b)=>a.reduce((sum,x,i)=>padd(sum,pmul(x,b[i])),new Map());
// Texto dos polinômios como no papel: 2k + 1, −k², (1/4)m² − 3/4, (2k − 8)y.
const SUPERSCRIPT={2:'²',3:'³',4:'⁴'};
const minus=text=>String(text).replace(/-/g,'−');
const power=(name,k)=>Number(k)===0?'':Number(k)===1?name:name+(SUPERSCRIPT[k]??`^${k}`);
/** Parcela c·nome com o sinal separado: {neg, body}. */
function term(c,name){
 const neg=c.sign()<0,abs=minus((neg?c.neg():c).toString());
 // 1 + √2 é uma parcela só: k − (1 + √2), e não k − 1 + √2.
 if(/\s[+−]\s/.test(abs))return {neg,body:`(${abs})${name}`};
 if(!name)return {neg,body:abs};
 if(abs==='1')return {neg,body:name};
 return {neg,body:/^\d+$/.test(abs)?abs+name:/^\d*√\d+$/.test(abs)?`${abs}·${name}`:`(${abs})${name}`};
}
const joinTerms=terms=>terms.length?terms.map((t,i)=>i===0?(t.neg?'−':'')+t.body:(t.neg?' − ':' + ')+t.body).join(''):'0';
const pterms=(a,symbol)=>[...a].sort(([x],[y])=>Number(y)-Number(x)).map(([k,v])=>term(v,power(symbol,k)));
const ptext=(a,symbol)=>joinTerms(pterms(a,symbol));
/** Combinação de polinômios no parâmetro multiplicados por nomes: [[4,'y'],[−k,'']] → 4y − k. */
function ptermsBy(parts,symbol){
 return joinTerms(parts.filter(([poly])=>poly.size).flatMap(([poly,name])=>{
  if(!name)return pterms(poly,symbol);
  if([...poly.keys()].every(k=>k==='0'))return [term(poly.get('0'),name)];
  return [{neg:false,body:`(${ptext(poly,symbol)})${name}`}];
 }));
}
/** Fator para um produto: entre parênteses se não for um número simples não negativo ou um termo único positivo. */
const factor=(poly,symbol)=>{const text=ptext(poly,symbol);return /^[\w√²³⁴]+$/.test(text)?text:`(${text})`;};
function rootsOf(poly){
 if([...poly.keys()].some(k=>Number(k)>2))fail('A condição resultante excede o grau 2 suportado.');
 const a=poly.get('2')||Z,b=poly.get('1')||Z,c=poly.get('0')||Z;
 if(a.isZero()){if(b.isZero())return {classification:c.isZero()?'all':'none',roots:[]};return {classification:'finite',roots:[c.neg().div(b)]};}
 const d=b.mul(b).sub(Exact.rational(4n).mul(a).mul(c));if(d.sign()<0)return {classification:'none',roots:[]};
 let root;try{root=Exact.sqrt(d);}catch(error){if(error instanceof ExactUnsupported)fail('A raiz desta equação está fora do domínio exato de raízes quadradas racionais.');throw error;}
 const denominator=T.mul(a),roots=[b.neg().sub(root).div(denominator)];if(!root.isZero())roots.push(b.neg().add(root).div(denominator));roots.sort((x,y)=>x.toNumber()-y.toNumber());return {classification:'finite',roots};
}
function angleCos(raw){
 const degree=scalar(raw).toNumber();if(!Number.isFinite(degree)||degree<0||degree>180)fail('O ângulo deve estar entre 0 e 180 graus.');
 const s2=Exact.sqrt(T).div(T),s3=Exact.sqrt(Exact.rational(3n)).div(T),half=O.div(T),known=new Map([[0,O],[30,s3],[45,s2],[60,half],[90,Z],[120,half.neg()],[135,s2.neg()],[150,s3.neg()],[180,O.neg()]]);
 if(!known.has(degree))fail('Neste modo exato, use um ângulo de 0°, 30°, 45°, 60°, 90°, 120°, 135°, 150° ou 180°.');return {degree,cos:known.get(degree)};
}
function parameterResponse(kind,symbol,solution,steps,extra={}){
 const exactRoots=solution.roots.map(x=>x.toExpression()),text=solution.classification==='all'?`${symbol} ∈ ℝ${extra.conditions?.length?' sujeito às condições indicadas':''}`:solution.classification==='none'?'Sem solução real':solution.roots.map(x=>`${symbol} = ${x}`).join(' ou ');
 return {value:solution.roots.map(x=>x.toNumber()),exactText:text,exactInput:solution.classification==='finite'?exactRoots.join(', '):null,note:solution.classification==='none'?'Nenhum parâmetro satisfaz a condição original.':solution.classification==='all'?'A condição é uma identidade; observe as restrições de domínio indicadas.':'Soluções verificadas na condição original.',extra:{steps:[...steps,text],classification:solution.classification,symbol,roots:solution.roots.map(x=>x.toNumber()),exactRoots,...extra}};
}
export function solveVectorParameter(kind,u,v,w,angle,symbol='k'){
 if(!/^[A-Za-z]$/.test(symbol)||symbol==='e')fail('Use uma letra como parâmetro, por exemplo k ou p.');
 const parse=text=>vectorCells(text).map(cell=>parsePolynomial(cell,[symbol],2));
 const U=parse(u),V=parse(v);if(U.length!==V.length)fail('Os vetores devem ter a mesma dimensão.');
 const dot=pdot(U,V),steps=[];let equation,angleData;
 if(kind==='orthogonal'){equation=dot;steps.push('Ortogonalidade: u·v = 0.');}
 else if(kind==='coplanar'){
  const W=parse(w);if(U.length!==3||W.length!==3)fail('Coplanaridade exige três vetores de dimensão 3.');
  const cross=[psub(pmul(V[1],W[2]),pmul(V[2],W[1])),psub(pmul(V[2],W[0]),pmul(V[0],W[2])),psub(pmul(V[0],W[1]),pmul(V[1],W[0]))];equation=pdot(U,cross);steps.push('Coplanaridade: u·(v×w) = det[u;v;w] = 0.');
 }else if(kind==='angle'){
  angleData=angleCos(angle);steps.push(`Ângulo: u·v = ||u||·||v||·cos(${angleData.degree}°), com ambos os vetores não nulos.`);
  equation=angleData.cos.isZero()?dot:psub(pmul(dot,dot),pscale(pmul(pdot(U,U),pdot(V,V)),angleData.cos.mul(angleData.cos)));
  if(!angleData.cos.isZero())steps.push('Elevamos ao quadrado para obter candidatos e verificamos o sinal no produto escalar original.');
 }else fail('Condição vetorial desconhecida.');
 steps.push(`${ptext(equation,symbol)} = 0.`);let solution=rootsOf(equation),extra={};
 if(kind==='angle'){
  const valid=root=>{const a=peval(pdot(U,U),root),b=peval(pdot(V,V),root),d=peval(dot,root);if(a.isZero()||b.isZero())return false;return angleData.cos.isZero()?d.isZero():d.sign()===angleData.cos.sign()&&d.mul(d).sub(a.mul(b).mul(angleData.cos.mul(angleData.cos))).isZero();};
  if(solution.classification==='finite'){
   const removed=solution.roots.filter(r=>!valid(r));if(removed.length)steps.push(`Descartados após verificar a equação original: ${removed.map(r=>`${symbol} = ${r}`).join(', ')}.`);
   solution.roots=solution.roots.filter(valid);if(!solution.roots.length)solution.classification='none';
  }else if(solution.classification==='all'){
   if(pdot(U,U).size===0||pdot(V,V).size===0)solution={classification:'none',roots:[]};
   else if([...dot.keys()].every(k=>k==='0')&&!angleData.cos.isZero()&&(dot.get('0')||Z).sign()!==angleData.cos.sign())solution={classification:'none',roots:[]};
   else{
    extra.conditions=[`${ptext(pdot(U,U),symbol)} > 0`,`${ptext(pdot(V,V),symbol)} > 0`];
    if(!angleData.cos.isZero())extra.conditions.push(`${ptext(dot,symbol)} ${angleData.cos.sign()>0?'>':'<'} 0`);
    steps.push(...extra.conditions.map(c=>`Restrição: ${c}.`));
   }
  }
 }
 return parameterResponse(kind,symbol,solution,steps,extra);
}
/**
 * Parâmetro para que ‖u‖ = ‖v‖ + c (ou ‖u‖ = c, sem v). O parâmetro aparece só em u.
 * Como os dois lados são não negativos, elevar ao quadrado não cria soluções falsas.
 */
export function solveNormParameter(u,v,offset,symbol='k'){
 if(!/^[A-Za-z]$/.test(symbol)||symbol==='e')fail('Use uma letra como parâmetro, por exemplo k ou p.');
 const U=vectorCells(u).map(cell=>parsePolynomial(cell,[symbol],2)),steps=[];
 const c=String(offset??'').trim()?scalar(offset):Z;
 let target;
 if(String(v??'').trim()){
  let V;try{V=vectorCells(v).map(cell=>scalar(cell));}catch(error){if(error instanceof GaalError&&!/vetor com duas ou três/.test(error.message))fail('O vetor v deve ter componentes numéricas; o parâmetro só pode aparecer em u.');throw error;}
  const squared=V.reduce((sum,x)=>sum.add(x.mul(x)),Z),norm=Exact.sqrt(squared);
  steps.push(`‖v‖ = √(${V.map(x=>x.sign()<0?`(${minus(x)})²`:`${x}²`).join(' + ')}) = √${squared} = ${norm}.`);
  target=norm.add(c);
  steps.push(c.isZero()?`Condição: ‖u‖ = ‖v‖ = ${minus(target)}.`:`Condição: ‖u‖ = ‖v‖ ${c.sign()<0?'−':'+'} ${minus(c.sign()<0?c.neg():c)} = ${minus(target)}.`);
 }else{target=c;steps.push(`Condição: ‖u‖ = ${minus(target)}.`);}
 if(target.sign()<0){steps.push('Um módulo nunca é negativo, então nenhum valor do parâmetro serve.');return parameterResponse('norm',symbol,{classification:'none',roots:[]},steps);}
 const squaredU=pdot(U,U),squaredTarget=target.mul(target),equation=psub(squaredU,pconstant(squaredTarget));
 steps.push(`‖u‖² = ${ptext(squaredU,symbol)}.`);
 steps.push(`Elevando os dois lados ao quadrado: ${ptext(squaredU,symbol)} = ${minus(squaredTarget)}, ou seja, ${ptext(equation,symbol)} = 0.`);
 const a=equation.get('2'),b=equation.get('1');
 if(a&&!b){const square=(equation.get('0')||Z).neg().div(a);steps.push(`${symbol}² = ${minus(square)}.`);}
 return parameterResponse('norm',symbol,rootsOf(equation),steps);
}
/**
 * Parâmetro para que a reta seja tangente à cônica. A reta é substituída na cônica, o que dá
 * uma equação do 2º grau na variável que sobra; a tangência é o caso Δ = 0 (raiz dupla).
 * O parâmetro pode aparecer na reta e na cônica; a condição resultante precisa ter grau ≤ 2.
 */
export function solveTangentParameter(conic,line,symbol='k'){
 if(!/^[A-Za-z]$/.test(symbol)||['x','y','e'].includes(symbol))fail('Use uma letra diferente de x e y como parâmetro, por exemplo k ou m.');
 const vars=['x','y',symbol];
 // coeficiente de x^i y^j como polinômio no parâmetro
 const split=poly=>{const out=new Map();for(const [key,value] of poly){const [i,j,l]=key.split(',').map(Number),k=`${i},${j}`;out.set(k,padd(out.get(k)||new Map(),new Map([[String(l),value]])));}return out;};
 const C=split(equationPolynomial(conic,vars,6)),L=split(equationPolynomial(line,vars,4));
 if([...C.keys()].some(k=>k.split(',').reduce((s,x)=>s+Number(x),0)>2))fail('A cônica deve ser do 2º grau em x e y.');
 if(!['2,0','1,1','0,2'].some(k=>C.has(k)))fail('A primeira equação não tem termo do 2º grau em x e y; ela não é uma cônica.');
 if([...L.keys()].some(k=>k.split(',').reduce((s,x)=>s+Number(x),0)>1))fail('A reta deve ser do 1º grau em x e y.');
 const get=(map,key)=>map.get(key)||new Map(),isConstant=poly=>[...poly.keys()].every(k=>k==='0'),value=poly=>poly.get('0')||Z;
 const [A,B,Cc,D,E,F]=['2,0','1,1','0,2','1,0','0,1','0,0'].map(k=>get(C,k)),a=get(L,'1,0'),b=get(L,'0,1'),c=get(L,'0,0');
 const steps=[];let px,py,dx,dy,variable;
 // Isola uma variável de coeficiente numérico; prefere coeficiente ±1 (x = 4y − k em vez de y = x/4 + k/4).
 const usable=poly=>isConstant(poly)&&!value(poly).isZero(),unit=poly=>usable(poly)&&value(poly).mul(value(poly)).sub(O).isZero();
 const isolateY=usable(b)&&(unit(b)||!unit(a));
  if(isolateY){
  const inv=O.div(value(b)).neg();variable='x';px=new Map();dx=pconstant(O);py=pscale(c,inv);dy=pscale(a,inv);
  steps.push(`Da reta: y = ${ptermsBy([[dy,'x'],[py,'']],symbol)}.`);
 }else if(usable(a)){
  const inv=O.div(value(a)).neg();variable='y';py=new Map();dy=pconstant(O);px=pscale(c,inv);dx=pscale(b,inv);
  steps.push(`Da reta: x = ${ptermsBy([[dx,'y'],[px,'']],symbol)}.`);
 }else fail('Para isolar uma variável, o coeficiente de x ou de y na reta deve ser um número não nulo.');
 const m=pmul,sum=(...terms)=>terms.reduce((acc,t)=>padd(acc,t),new Map());
 const qa=sum(m(A,m(dx,dx)),m(B,m(dx,dy)),m(Cc,m(dy,dy)));
 const qb=sum(pscale(m(A,m(px,dx)),T),m(B,padd(m(px,dy),m(py,dx))),pscale(m(Cc,m(py,dy)),T),m(D,dx),m(E,dy));
 const qc=sum(m(A,m(px,px)),m(B,m(px,py)),m(Cc,m(py,py)),m(D,px),m(E,py),F);
 steps.push(`Substituindo na cônica: ${ptermsBy([[qa,`${variable}²`],[qb,variable],[qc,'']],symbol)} = 0, com a = ${ptext(qa,symbol)}, b = ${ptext(qb,symbol)} e c = ${ptext(qc,symbol)}.`);
 if(!qa.size){
  steps.push(`O coeficiente de ${variable}² é zero: a reta tem a direção do eixo (parábola) ou de uma assíntota (hipérbole) e corta a cônica em no máximo um ponto, sem tangenciar.`);
  return parameterResponse('tangent',symbol,{classification:'none',roots:[]},steps);
 }
 const delta=psub(m(qb,qb),pscale(m(qa,qc),Exact.rational(4n)));
 steps.push(`Tangência: raiz dupla, ou seja, Δ = b² − 4ac = 0. Δ = ${factor(qb,symbol)}² − 4·${factor(qa,symbol)}·${factor(qc,symbol)} = ${ptext(delta,symbol)}.`);
 const solution=rootsOf(delta);
 if(solution.classification==='all')fail('Δ = 0 para todo valor do parâmetro: a reta é sempre tangente (ou a equação é degenerada).');
 const valid=[],points=[];
 for(const root of solution.roots){
  const qaValue=peval(qa,root);
  if(qaValue.isZero()){steps.push(`${symbol} = ${root} anula o coeficiente de ${variable}², então não há raiz dupla: descartado.`);continue;}
  const t=peval(qb,root).neg().div(T.mul(qaValue)),x=peval(px,root).add(peval(dx,root).mul(t)),y=peval(py,root).add(peval(dy,root).mul(t));
  steps.push(`Com ${symbol} = ${minus(root)}: ${variable} = −b/(2a) = ${minus(t)}; ponto de tangência (${minus(x)}, ${minus(y)}).`);
  valid.push(root);points.push({root,x,y});
 }
 const result=parameterResponse('tangent',symbol,{classification:valid.length?'finite':'none',roots:valid},steps,{pontosDeTangencia:points.map(p=>`(${p.x}, ${p.y})`)});
 if(points.length){
  const first=points[0],numbers=poly=>peval(poly,first.root).toNumber();
  const at=[A,B,Cc,D,E,F].map(numbers),lineAt=[a,b,c].map(numbers);
  try{
   const scene=analyzeConic(at.map(String)).scene;
   // view '2d': sem ela, o app escolhe o gráfico 3D, que exige xyz em cada ponto.
   result.scene={...scene,lines:[...(scene.lines??[]),{a:lineAt[0],b:lineAt[1],c:lineAt[2]}],points:[...(scene.points??[]),{name:'T',xy:[first.x.toNumber(),first.y.toNumber()]}]};
   result.view='2d';
  }catch{}
 }
 return result;
}
/**
 * Parâmetro de uma matriz quadrada (2×2 ou 3×3) para que det(A) = alvo.
 * Com alvo 0: a matriz fica singular (sem inversa) e achata o plano/espaço.
 */
export function solveDeterminantParameter(matrix,symbol='k',target='0'){
 if(!/^[A-Za-z]$/.test(symbol)||symbol==='e')fail('Use uma letra como parâmetro, por exemplo k ou p.');
 const cells=rows(matrix),n=cells.length;
 if(n!==cells[0].length||n<2||n>3)fail('Use uma matriz quadrada 2×2 ou 3×3.');
 const stray=identifiers(cells.flat().join(' ')).filter(x=>x!==symbol);
 if(stray.length)fail(`A matriz deve conter apenas o parâmetro ${symbol}; encontrado: ${stray.join(', ')}.`);
 const P=cells.map(row=>row.map(cell=>parsePolynomial(cell,[symbol],2)));
 let det;const steps=[];
 if(n===2){
  det=psub(pmul(P[0][0],P[1][1]),pmul(P[0][1],P[1][0]));
  steps.push(`det = (${cells[0][0]})·(${cells[1][1]}) − (${cells[0][1]})·(${cells[1][0]}): diagonal principal menos diagonal secundária.`);
 }else{
  const minor=(i,j)=>{const r=[0,1,2].filter(x=>x!==i),c=[0,1,2].filter(x=>x!==j);return psub(pmul(P[r[0]][c[0]],P[r[1]][c[1]]),pmul(P[r[0]][c[1]],P[r[1]][c[0]]));};
  det=[0,1,2].reduce((sum,j)=>{const term=pmul(P[0][j],minor(0,j));return j%2?psub(sum,term):padd(sum,term);},new Map());
  steps.push('det pela expansão em cofatores da 1ª linha.');
 }
 const t=scalar(target);
 steps.push(`det = ${ptext(det,symbol)}.`);
 const equation=psub(det,pconstant(t));
 steps.push(t.isZero()?`Sem inversa ⇔ det = 0: ${ptext(equation,symbol)} = 0.`:`det = ${minus(t)}: ${ptext(equation,symbol)} = 0.`);
 const degree=Math.max(0,...[...equation.keys()].map(Number));
 if(degree>2)fail(`O determinante gera uma equação de grau ${degree} em ${symbol}; esta operação resolve até o 2º grau.`);
 const solution=rootsOf(equation);
 if(solution.classification==='finite')for(const root of solution.roots){
  const values=P.map(row=>row.map(cell=>peval(cell,root)));
  steps.push(`Verificação: com ${symbol} = ${root}, A = [ ${values.map(row=>row.join(', ')).join('; ')} ] e det = ${peval(det,root)}.`);
 }
 const response=parameterResponse('determinant',symbol,solution,steps);
 if(solution.classification==='all')response.note=`O determinante vale ${t} para qualquer valor de ${symbol}.${t.isZero()?' A matriz nunca tem inversa.':''}`;
 if(solution.classification==='none')response.note=`Nenhum valor real de ${symbol} faz det = ${t}.${t.isZero()?' A matriz sempre tem inversa.':''}`;
 if(t.isZero()&&solution.classification==='finite')response.note=`Com ${solution.roots.map(r=>`${symbol} = ${r}`).join(' ou ')}, as linhas (e as colunas) ficam linearmente dependentes: a matriz não tem inversa e achata ${n===2?'o plano numa reta (ou num ponto)':'o espaço num plano, reta ou ponto'}.`;
 return response;
}
/* Polinômios em várias letras: Map de 'e1,e2,...' (expoentes) para coeficiente exato. */
const mvadd=(a,b,sign=1)=>{const r=new Map(a);for(const [k,v] of b){const x=(r.get(k)||Z).add(sign===1?v:v.neg());if(x.isZero())r.delete(k);else r.set(k,x);}return r;};
const mvmul=(a,b)=>{let r=new Map();for(const [ka,va] of a)for(const [kb,vb] of b){const k=ka.split(',').map((x,i)=>Number(x)+Number(kb.split(',')[i])).join(',');r=mvadd(r,new Map([[k,va.mul(vb)]]));}return r;};
const mvscale=(a,c)=>new Map([...a].map(([k,v])=>[k,v.mul(c)]).filter(([,v])=>!v.isZero()));
const mvdet=P=>{
 if(P.length===2)return mvadd(mvmul(P[0][0],P[1][1]),mvmul(P[0][1],P[1][0]),-1);
 const minor=(i,j)=>{const r=[0,1,2].filter(x=>x!==i),c=[0,1,2].filter(x=>x!==j);return mvadd(mvmul(P[r[0]][c[0]],P[r[1]][c[1]]),mvmul(P[r[0]][c[1]],P[r[1]][c[0]]),-1);};
 return [0,1,2].reduce((sum,j)=>mvadd(sum,mvmul(P[0][j],minor(0,j)),j%2?-1:1),new Map());
};
const mvtext=(a,vars)=>{
 const terms=[...a].sort(([x],[y])=>{const dx=x.split(',').reduce((s,n)=>s+Number(n),0),dy=y.split(',').reduce((s,n)=>s+Number(n),0);return dy-dx||y.localeCompare(x);});
 if(!terms.length)return '0';
 return terms.map(([k,v],i)=>{
  const mono=k.split(',').map((e,j)=>e==='0'?'':e==='1'?vars[j]:`${vars[j]}^${e}`).join('');
  const neg=v.sign()<0,abs=neg?v.neg():v,coef=mono&&abs.sub(O).isZero()?'':`${abs}`;
  const body=coef&&mono?(/^[\d/]+$/.test(coef)?coef+mono:`(${coef})${mono}`):coef+mono;
  return (i===0?(neg?'−':''):(neg?' − ':' + '))+body;
 }).join('');
};
/** c tal que row = c·base (polinômios), ou null. */
const rowFactor=(row,base)=>{
 let c=null;
 for(let j=0;j<row.length;j++){
  const [k]=[...base[j].keys()];
  if(k===undefined){if(row[j].size)return null;continue;}
  c=(row[j].get(k)||Z).div(base[j].get(k));break;
 }
 if(c===null||c.isZero())return null;
 return row.every((poly,j)=>mvadd(poly,mvscale(base[j],c),-1).size===0)?c:null;
};
const permutations=n=>n===2?[[0,1],[1,0]]:[[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]];
const parity=p=>{let swaps=0;const a=p.slice();for(let i=0;i<a.length;i++)while(a[i]!==i){const j=a[i];[a[i],a[j]]=[a[j],a[i]];swaps++;}return swaps;};
/** Explica a matriz pedida como linhas (ou colunas) da conhecida trocadas e multiplicadas. */
function describeRowOperations(K,T,n){
 const transpose=M=>M[0].map((_,j)=>M.map(row=>row[j]));
 for(const [label,source,target,prefix] of [['linhas',K,T,null],['colunas',transpose(K),transpose(T),null],['linhas',transpose(K),T,'A pedida parte da transposta da conhecida: det(Aᵀ) = det(A).']]){
  for(const perm of permutations(n)){
   const factors=perm.map((from,i)=>rowFactor(target[i],source[from]));
   if(factors.some(c=>c===null))continue;
   const lines=prefix?[prefix]:[],swaps=parity(perm),singular=label==='linhas'?'linha':'coluna';
   if(swaps)lines.push(`${swaps===1?'Uma troca':`${swaps} trocas`} de ${label} ⇒ ×(−1)${swaps===1?'':`^${swaps}`}.`);
   const scaled=factors.map((c,i)=>[c,i]).filter(([c])=>!c.sub(O).isZero());
   if(scaled.length===n&&scaled.every(([c])=>c.sub(scaled[0][0]).isZero())){const k=scaled[0][0],kn=Array(n).fill(k).reduce((x,y)=>x.mul(y));lines.push(`A matriz inteira foi multiplicada por ${k} (as ${n} ${label}) ⇒ ×${k.sign()<0?`(${k})`:k}${n===2?'²':'³'} = ×${kn.sign()<0?`(${kn})`:kn}.`);}
   else for(const [c,i] of scaled)lines.push(`${i+1}ª ${singular} multiplicada por ${c} ⇒ ×${c.sign()<0?`(${c})`:c}.`);
   if(!lines.length)lines.push(`A matriz pedida tem as mesmas ${label}: o determinante não muda.`);
   else if(prefix&&lines.length===1)lines.push('Sem outras trocas ou multiplicações: o determinante não muda.');
   return lines;
  }
 }
 return [];
}
/**
 * Dado det(conhecida) = valor, calcula det(pedida) quando a pedida é um múltiplo fixo:
 * det(pedida) = λ·det(conhecida) como polinômios nas letras.
 */
export function relateDeterminants(known,knownValue,target){
 const K=rows(known),T=rows(target),n=K.length;
 if(n!==K[0].length||n<2||n>3)fail('A matriz conhecida deve ser quadrada, 2×2 ou 3×3.');
 if(T.length!==n||T[0].length!==n)fail('A matriz pedida deve ter a mesma ordem da conhecida.');
 const vars=identifiers([...K.flat(),...T.flat()].join(' ')).sort();
 if(!vars.length)fail('Use letras nas matrizes, como a, b; c, d.');
 if(vars.length>9)fail('Use no máximo 9 letras.');
 const parse=M=>M.map(row=>row.map(cell=>parsePolynomial(cell,vars,3)));
 const KP=parse(K),TP=parse(T),Dk=mvdet(KP),Dt=mvdet(TP);
 if(!Dk.size)fail('O determinante da matriz conhecida é identicamente zero; ele não pode valer o número informado.');
 const v=scalar(knownValue);
 const [key]=[...Dk.keys()],lambda=(Dt.get(key)||Z).div(Dk.get(key));
 const steps=[`det conhecido = ${mvtext(Dk,vars)} = ${v}.`,`det pedido = ${mvtext(Dt,vars)}.`];
 if(mvadd(Dt,mvscale(Dk,lambda),-1).size)fail(`det pedido = ${mvtext(Dt,vars)} não é um múltiplo fixo de det conhecido = ${mvtext(Dk,vars)}; só o valor ${v} não determina a resposta.`);
 steps.push(`det pedido = (${lambda})·(${mvtext(Dk,vars)}) = (${lambda})·det conhecido.`);
 const described=describeRowOperations(KP,TP,n);
 steps.push(...described);
 if(!described.length&&lambda.sub(O).isZero())steps.push('Somar a uma linha (ou coluna) um múltiplo de outra não muda o determinante.');
 const result=lambda.mul(v);
 steps.push(`det pedido = (${lambda})·${v.sign()<0?`(${v})`:v} = ${result}.`);
 return {value:result.toNumber(),exactText:`${result}`,exactInput:result.toExpression(),note:`O determinante pedido é ${lambda} vezes o conhecido.`,extra:{fatorDeProporcao:`${lambda}`,steps}};
}
/* Discussão de sistema linear com parâmetro: SPD, SPI ou SI conforme o valor da letra. */
const kText=(poly,symbol)=>mvtext(new Map([...poly].map(([k,v])=>[k,v])),[symbol]);
function pdet(P){
 if(P.length===1)return P[0][0];
 return P[0].reduce((sum,cell,j)=>{const minor=P.slice(1).map(row=>row.filter((_,c)=>c!==j));const term=pmul(cell,pdet(minor));return j%2?psub(sum,term):padd(sum,term);},new Map());
}
const combinations=(n,k)=>{const out=[],pick=(start,acc)=>{if(acc.length===k){out.push(acc.slice());return;}for(let i=start;i<n;i++){acc.push(i);pick(i+1,acc);acc.pop();}};pick(0,[]);return out;};
const classLabel={unique:'SPD (solução única)',infinite:'SPI (infinitas soluções)',inconsistent:'SI (impossível)'};
export function discussParametricSystem(text,symbol='k'){
 if(!/^[A-Za-z]$/.test(symbol)||symbol==='e')fail('Use uma letra como parâmetro, por exemplo k ou m.');
 const equations=String(text??'').split(/;|\n/).map(x=>x.trim()).filter(Boolean);
 if(equations.length<2||equations.length>3)fail('Informe 2 ou 3 equações, uma por linha.');
 const allowed=['x','y','z',symbol];
 const names=[...new Set(identifiers(equations.join(' ')).flatMap(x=>x.length>1&&[...x].every(c=>allowed.includes(c))?[...x]:[x]))].filter(x=>x!==symbol);
 if(names.some(x=>!['x','y','z'].includes(x)))fail(`Use as incógnitas x, y e z e o parâmetro ${symbol}.`);
 const variables=['x','y','z'].filter(x=>names.includes(x));
 if(variables.length<2)fail('Use pelo menos duas incógnitas (x e y).');
 const all=[...variables,symbol],m=equations.length,n=variables.length;
 const A=[],b=[];
 for(const equation of equations){
  const poly=equationPolynomial(equation,all,3),row=variables.map(()=>new Map());let rhs=new Map();
  for(const [key,value] of poly){
   const exps=key.split(',').map(Number),kExp=String(exps.at(-1)),varExps=exps.slice(0,-1),degree=varExps.reduce((s,x)=>s+x,0);
   if(degree>1)fail(`A equação "${equation}" não é linear em ${variables.join(', ')}.`);
   if(degree===0)rhs=padd(rhs,new Map([[kExp,value.neg()]]));
   else{const i=varExps.indexOf(1);row[i]=padd(row[i],new Map([[kExp,value]]));}
  }
  A.push(row);b.push(rhs);
 }
 const steps=[];
 const show=M=>M.map(row=>row.map(c=>kText(c,symbol)).join(', ')).join('; ');
 steps.push(`Forma A·(${variables.join(', ')}) = b: A = [ ${show(A)} ], b = (${b.map(c=>kText(c,symbol)).join(', ')}).`);
 // Valores críticos: raízes de todos os menores de A e de [A | b]; fora deles os postos não mudam.
 const Ab=A.map((row,i)=>[...row,b[i]]),critical=[];
 let byDet=false;
 if(m===n){
  const det=pdet(A);steps.push(`det A = ${kText(det,symbol)}.`);
  if(!det.size)steps.push(`det A = 0 para todo ${symbol}: a classificação depende dos postos de A e de [A | b].`);
  else{
   if([...det.keys()].some(k=>Number(k)>2))fail(`det A gera uma equação de grau maior que 2 em ${symbol}; esta operação resolve até o 2º grau.`);
   byDet=true;const r=rootsOf(det);if(r.classification==='finite')critical.push(...r.roots);
   steps.push(critical.length?`det A = 0 ⇔ ${critical.map(c=>`${symbol} = ${c}`).join(' ou ')}. Para os demais valores, det A ≠ 0 e a solução é única.`:`det A ≠ 0 para todo ${symbol} real: a solução é sempre única.`);
  }
 }
 if(!byDet)for(const size of [1,2,3]){
  if(size>m)break;
  for(const rows of combinations(m,size))for(const cols of combinations(n+1,size)){
   const minor=pdet(rows.map(r=>cols.map(c=>Ab[r][c])));
   if(!minor.size||[...minor.keys()].every(k=>k==='0'))continue;
   if([...minor.keys()].some(k=>Number(k)>2))fail(`Um dos menores gera uma equação de grau maior que 2 em ${symbol}; esta operação resolve até o 2º grau.`);
   const r=rootsOf(minor);
   if(r.classification==='finite')for(const root of r.roots)if(!critical.some(c=>c.sub(root).isZero()))critical.push(root);
  }
 }
 critical.sort((x,y)=>x.toNumber()-y.toNumber());
 const classify=value=>{
  const cell=c=>peval(c,value).toExpression();
  const aText=A.map(row=>row.map(cell).join(', ')).join('; '),bText=b.map(cell).join(', ');
  const r=solveDetailed(aText,bText,variables);
  return {classification:r.classification,explanation:r.explanation,a:aText,b:bText};
 };
 let generic=Exact.rational(BigInt(Math.ceil(Math.max(0,...critical.map(c=>Math.abs(c.toNumber())))))+7n);
 const base=classify(generic);
 const checked=critical.map(value=>({value,...classify(value)})),special=checked.filter(x=>x.classification!==base.classification);
 if(!byDet){if(critical.length)steps.push(`Valores em que algum menor de A ou de [A | b] se anula: ${critical.map(c=>`${symbol} = ${c}`).join(', ')}. Só neles a classificação pode mudar.`);
 else steps.push(`Nenhum menor de A ou de [A | b] se anula para ${symbol} real: a classificação é a mesma para todo ${symbol}.`);}
 for(const s of checked)steps.push(`${symbol} = ${s.value}: A = [ ${s.a} ], b = (${s.b}). ${s.explanation}`);
 const others=special.length?special.map(x=>`${symbol} ≠ ${x.value}`).join(' e '):`todo ${symbol} real`;
 steps.push(`Demais valores (${others}): ${base.explanation}`);
 const genericText=special.length?special.map(x=>`${symbol} ≠ ${x.value}`).join(' e '):`Todo ${symbol} real`;
 const lines=[...special.map(s=>`${symbol} = ${s.value}: ${classLabel[s.classification]}`),`${genericText}: ${classLabel[base.classification]}`];
 const by=kind=>[...special.filter(s=>s.classification===kind).map(s=>`${symbol} = ${s.value}`),...(base.classification===kind?[special.length?genericText:`qualquer ${symbol}`]:[])];
 const summary={spd:by('unique').join('; ')||'nenhum valor',spi:by('infinite').join('; ')||'nenhum valor',si:by('inconsistent').join('; ')||'nenhum valor'};
 return {value:critical.map(c=>c.toNumber()),exactText:lines.join('\n'),exactInput:null,exact:true,note:`Discussão do sistema em função de ${symbol}.`,extra:{solucaoUnica:summary.spd,infinitasSolucoes:summary.spi,impossivel:summary.si,steps}};
}
/** Regra de Cramer para sistemas quadrados escritos como equações (2×2 ou 3×3). */
export function cramerRule(text){
 const system=linearSystemFromEquations(text),names=system.variables,n=names.length;
 const A=system.a.split(';').map(row=>row.split(',').map(x=>x.trim())),b=system.b.split(',').map(x=>x.trim());
 if(A.length!==n)fail(`A regra de Cramer exige um sistema quadrado: ${A.length} equação(ões) para ${n} incógnita(s).`);
 const text2=M=>M.map(row=>row.join(', ')).join('; ');
 const det=M=>evaluateAlgebra('det(A)',{A:text2(M)});
 const D=det(A),Dtext=D.exactText??String(D.value);
 const stages=[{description:`D: determinante da matriz dos coeficientes. D = ${Dtext}.`,matrix:A,augmented:false}];
 const lines=[`D = ${Dtext}`],steps=[`Sistema na forma A·(${names.join(', ')}) = b, com b = (${b.join(', ')}).`,`D = det A = ${Dtext}.`];
 if(Math.abs(D.value)<1e-12){
  const r=solveDetailed(system.a,system.b,names);
  const verdict=r.classification==='inconsistent'?'SI (impossível)':'SPI (infinitas soluções)';
  steps.push(`D = 0: a regra de Cramer não se aplica, pois exigiria dividir por zero.`,`Pelo escalonamento, o sistema é ${verdict}. ${r.explanation}`);
  return {value:`D = 0: Cramer não se aplica`,exactText:`D = 0: a regra de Cramer não se aplica\nO sistema é ${verdict}`,exactInput:null,exact:true,note:'Com D = 0 o sistema não tem solução única; a classificação vem do escalonamento.',stages,extra:{steps}};
 }
 const solution=[];
 names.forEach((name,j)=>{
  const Mj=A.map((row,i)=>row.map((cell,c)=>c===j?b[i]:cell));
  const Dj=det(Mj),DjText=Dj.exactText??String(Dj.value);
  const value=evaluateAlgebra('det(A)/det(B)',{A:text2(Mj),B:text2(A)}),valueText=value.exactText??String(value.value);
  solution.push({name,text:valueText,input:value.exactInput??String(value.value),number:value.value});
  stages.push({description:`D${name}: troque a coluna de ${name} pelos termos independentes b. D${name} = ${DjText}.`,matrix:Mj,augmented:false});
  lines.push(`D${name} = ${DjText}  →  ${name} = D${name} / D = ${DjText} / ${D.value<0||/[/√ ]/.test(Dtext)?`(${Dtext})`:Dtext} = ${valueText}`);
  steps.push(`${name} = D${name} / D = ${DjText} / ${Dtext} = ${valueText}.`);
 });
 steps.push(`Solução: (${names.join(', ')}) = (${solution.map(x=>x.text).join(', ')}).`);
 return {value:lines.join('\n'),exactText:lines.join('\n'),exactInput:solution.map(x=>x.input).join(', '),exact:true,note:`D ≠ 0: o sistema tem solução única, dada por ${names.map(x=>`${x} = D${x}/D`).join(', ')}.`,stages,extra:{solucao:`(${names.join(', ')}) = (${solution.map(x=>x.text).join(', ')})`,steps}};
}
export function directedCombination(u,direction,magnitude,sign,alpha,beta){
 const U=vectorCells(u).map(scalar),D=vectorCells(direction).map(scalar);if(U.length!==3||D.length!==3)fail('Use vetores de dimensão 3 para a condição sobre z.');
 const norm2=D.reduce((sum,x)=>sum.add(x.mul(x)),Z),length=scalar(magnitude);if(norm2.isZero())fail('O vetor direção não pode ser nulo.');if(length.sign()<=0)fail('O módulo deve ser positivo.');
 if(!['positive','negative'].includes(sign))fail('Selecione o sinal positivo ou negativo da componente z.');if(D[2].isZero())fail('A direção tem componente z nula e não satisfaz o sinal solicitado.');
 const norm=Exact.sqrt(norm2);let factor=length.div(norm);if(D[2].sign()!==(sign==='positive'?1:-1))factor=factor.neg();
 const V=D.map(x=>x.mul(factor)),a=scalar(alpha),b=scalar(beta),W=U.map((x,i)=>a.mul(x).add(b.mul(V[i]))),show=v=>'['+v.map(x=>x.toString()).join(', ')+']';
 return {value:W.map(x=>x.toNumber()),exactText:show(W),exactInput:W.map(x=>x.toExpression()).join(', '),note:'Vetor paralelo à direção, com módulo e sinal da componente z informados.',extra:{steps:[`v = t·${show(D)}.`,`||v|| = |t|·√(${norm2}) = ${length}; a condição sobre z determina t = ${factor}.`,`v = ${show(V)}.`,`w = ${joinTerms([term(a,'u'),term(b,'v')].filter((_,i)=>![a,b][i].isZero()))} = ${show(W)}.`],directedVector:V.map(x=>x.toNumber()),exactDirectedVector:show(V)}};
}
