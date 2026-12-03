/** Núcleo numérico de GAAL. Sem dependências, mutação dos operandos ou eval. */
export class GaalError extends Error { constructor(message, code='INVALID') { super(message); this.name='GaalError';this.code=code; } }
const fail=(message,code)=>{throw new GaalError(message,code)};
const MAX=20, EPS=1e-11;
const finite=n=>typeof n==='number'&&Number.isFinite(n);
const ensure=n=>{if(!finite(n)) fail('Resultado indefinido ou fora da faixa numérica.'); return Math.abs(n)<1e-13?0:n;};
export const tidy=n=>ensure(n);
export const same=(a,b,tol=1e-9)=>Math.abs(a-b)<=tol*Math.max(1,Math.abs(a),Math.abs(b));
export const fmt=n=>{if(!finite(n))return String(n); const v=tidy(n);if(Number.isInteger(v)&&Math.abs(v)<1e14)return String(v); if(Math.abs(v)>=1e10||(Math.abs(v)>0&&Math.abs(v)<1e-6))return v.toExponential(5).replace('e+','e');return Number(v.toPrecision(10)).toString();};
export const formatValue=v=>Array.isArray(v)?(Array.isArray(v[0])?v.map(row=>'[ '+row.map(fmt).join('    ')+' ]').join('\n'):'[ '+v.map(fmt).join(', ')+' ]'):(v&&typeof v==='object'?JSON.stringify(v,null,2):typeof v==='number'?fmt(v):String(v));

// Parser de expressão segura: +, -, *, /, ^, %, parênteses e funções usuais.
export function scalar(text, ans=0){
  let source=String(text??'').trim().replace(/(\d),(\d)/g,'$1.$2').replace(/×/g,'*').replace(/÷/g,'/').replace(/−/g,'-').replace(/π/g,'pi').replace(/(\d)\s*√/g,'$1*√').replace(/√\s*(\d+(?:\.\d+)?)/g,'sqrt($1)').replace(/√\s*\(/g,'sqrt(');
  if(!source)fail('Digite um número ou uma expressão.');
  const tokens=[];const re=/\s*([A-Za-z_][A-Za-z_0-9]*|(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|[()+\-*/^%,])\s*/gy;let i=0;
  while(i<source.length){re.lastIndex=i;const m=re.exec(source);if(!m)fail('Expressão inválida perto de: '+source.slice(i,Math.min(i+10,source.length)));tokens.push(m[1]);i=re.lastIndex;if(tokens.length>200)fail('Expressão muito longa.');}
  let p=0;const peek=()=>tokens[p], pop=()=>tokens[p++];
  function atom(){const t=pop();if(t===undefined)fail('Expressão incompleta.');if(t==='+'||t==='-'){let v=calc(25);return t==='-'?-v:v;}
    if(t==='('){const v=calc(0);if(pop()!==')')fail('Falta fechar parênteses.');return v;}
    if(/^\d|^\./.test(t))return Number(t);
    if(/^[A-Za-z_]/.test(t)){
      const x=t.toLowerCase();if(x==='pi')return Math.PI;if(x==='e')return Math.E;if(x==='ans')return ans;
      if(pop()!=='(')fail(`Use ${t}(...) para a função.`);
      const args=[];if(peek()!==')'){args.push(calc(0));while(peek()===','){pop();args.push(calc(0));}}if(pop()!==')')fail('Falta fechar parênteses.');
      const funcs={sin:Math.sin,cos:Math.cos,tan:Math.tan,asin:Math.asin,acos:Math.acos,atan:Math.atan,abs:Math.abs,sqrt:Math.sqrt,ln:Math.log,log:Math.log10,exp:Math.exp,floor:Math.floor,ceil:Math.ceil,round:Math.round,sign:Math.sign,min:Math.min,max:Math.max,pow:Math.pow};
      if(!funcs[x])fail('Função desconhecida: '+t);if(!args.length)fail('Informe argumentos para '+t);return ensure(funcs[x](...args));
    }
    fail('Símbolo inesperado: '+t);
  }
  function calc(min){let left=atom();while(true){let op=peek(),prec=op==='+'||op==='-'?10:op==='*'||op==='/'?20:op==='^'?30:op==='%'?40:-1;
    if(prec<min)break;pop();if(op==='%'){left/=100;continue;}const right=calc(prec+(op==='^'?0:1));
    if(op==='+')left+=right;else if(op==='-')left-=right;else if(op==='*')left*=right;else if(op==='/'){if(right===0)fail('Divisão por zero.');left/=right;}else left=Math.pow(left,right);
    left=ensure(left);
  }return left;}
  const out=calc(0);if(p!==tokens.length)fail('Expressão contém símbolos inesperados.');return ensure(out);
}

function numberParts(s){return s.split(/[\s,]+/).map(x=>x.trim()).filter(Boolean);}
export function parseVector(input){let s=String(input??'').trim().replace(/^\[/,'').replace(/\]$/,'');if(!s)fail('Informe as componentes do vetor.');
 const items=numberParts(s);if(items.length>MAX)fail(`Limite de ${MAX} componentes.`);let vals=items.map(x=>scalar(x));if(!vals.length)fail('Vetor vazio.');return vals;
}
export function parseMatrix(input){let s=String(input??'').trim().replace(/^\[/,'').replace(/\]$/,'');if(!s)fail('Informe as linhas da matriz.');
 s=s.replace(/\]\s*,\s*\[/g,';').replace(/[\[\]]/g,'');const lines=s.split(/;|\n/).map(x=>x.trim()).filter(Boolean);
 const A=lines.map(line=>numberParts(line).map(v=>scalar(v)));return validateMatrix(A);
}
export function validateVector(v){if(!Array.isArray(v)||!v.length||v.length>MAX||v.some(x=>!finite(x)))fail('Vetor inválido: use de 1 a 20 componentes numéricas.');return v;}
export function validateMatrix(A){if(!Array.isArray(A)||!A.length||A.length>MAX||!Array.isArray(A[0])||!A[0].length||A[0].length>MAX||A.some(r=>!Array.isArray(r)||r.length!==A[0].length||r.some(x=>!finite(x))))fail('Matriz inválida: linhas de mesmo tamanho, de 1×1 até 20×20.');return A;}
export const shape=A=>[A.length,A[0].length];
export const dot=(u,v)=>{pair(u,v);return ensure(u.reduce((sum,x,i)=>sum+x*v[i],0));};
export const norm=v=>{validateVector(v);return ensure(Math.hypot(...v));};
function pair(u,v){validateVector(u);validateVector(v);if(u.length!==v.length)fail('Os vetores precisam ter a mesma dimensão.');}
export const vadd=(u,v)=>{pair(u,v);return u.map((x,i)=>ensure(x+v[i]));};
export const vsub=(u,v)=>{pair(u,v);return u.map((x,i)=>ensure(x-v[i]));};
export const vscale=(k,v)=>{validateVector(v);return v.map(x=>ensure(k*x));};
export const unit=v=>{const n=norm(v);if(n===0)fail('O vetor nulo não possui versor.');return vscale(1/n,v);};
export const angle=(u,v)=>{pair(u,v);const a=norm(u),b=norm(v);if(!a||!b)fail('O ângulo não está definido para vetor nulo.');return Math.acos(Math.max(-1,Math.min(1,dot(u,v)/(a*b))));};
export const proj=(u,v)=>{pair(u,v);const d=dot(v,v);if(!d)fail('Não se pode projetar sobre o vetor nulo.');return vscale(dot(u,v)/d,v);};
export const cross=(u,v)=>{pair(u,v);if(u.length===2)return ensure(u[0]*v[1]-u[1]*v[0]);if(u.length!==3)fail('Produto vetorial exige duas ou três componentes.');return [ensure(u[1]*v[2]-u[2]*v[1]),ensure(u[2]*v[0]-u[0]*v[2]),ensure(u[0]*v[1]-u[1]*v[0])];};
export const distance=(a,b)=>norm(vsub(a,b));
export function classifyVectors(u,v){
 pair(u,v);
 const tolerance=1e-9,normU=Math.hypot(...u),normV=Math.hypot(...v);
 const dotProduct=u.reduce((sum,x,i)=>sum+x*v[i],0);
 if(!finite(normU)||!finite(normV)||!finite(dotProduct))fail('Resultado indefinido ou fora da faixa numérica.');
 const nullVectors=[...(normU===0?['u']:[]),...(normV===0?['v']:[])];
 const equalNorms=Math.abs(normU-normV)<=tolerance*Math.max(normU,normV);
 const base={dimension:u.length,normU,normV,dotProduct,equalNorms,nullVectors};
 if(nullVectors.length)return {...base,orthogonal:true,parallel:null,angleDegrees:null,angleType:'indefinido',sense:null};
 const a=u.map(x=>x/normU),b=v.map(x=>x/normV);
 const cosine=Math.max(-1,Math.min(1,a.reduce((sum,x,i)=>sum+x*b[i],0)));
 const difference=Math.hypot(...a.map((x,i)=>x-b[i])),sum=Math.hypot(...a.map((x,i)=>x+b[i]));
 const parallel=Math.min(difference,sum)<=tolerance,orthogonal=Math.abs(cosine)<=tolerance;
 const sense=parallel?(cosine>=0?'mesmo':'oposto'):null;
 const angleDegrees=parallel?(cosine>=0?0:180):orthogonal?90:2*Math.atan2(difference,sum)*180/Math.PI;
 const angleType=parallel?(cosine>=0?'nulo':'raso'):orthogonal?'reto':cosine>0?'agudo':'obtuso';
 return {...base,orthogonal,parallel,angleDegrees,angleType,sense};
}
function sameShape(A,B){validateMatrix(A);validateMatrix(B);if(A.length!==B.length||A[0].length!==B[0].length)fail('As matrizes devem ter as mesmas dimensões.');}
export const matadd=(A,B)=>{sameShape(A,B);return A.map((r,i)=>r.map((x,j)=>ensure(x+B[i][j])));};
export const matsub=(A,B)=>{sameShape(A,B);return A.map((r,i)=>r.map((x,j)=>ensure(x-B[i][j])));};
export const mscale=(k,A)=>{validateMatrix(A);return A.map(r=>r.map(x=>ensure(k*x)));};
export const transpose=A=>{validateMatrix(A);return A[0].map((_,j)=>A.map(r=>r[j]));};
export function matmul(A,B){validateMatrix(A);validateMatrix(B);if(A[0].length!==B.length)fail(`Incompatibilidade: ${A.length}×${A[0].length} não multiplica ${B.length}×${B[0].length}.`);
 return A.map(r=>B[0].map((_,j)=>ensure(r.reduce((s,x,k)=>s+x*B[k][j],0))));}
export function matvec(A,v){validateMatrix(A);validateVector(v);if(A[0].length!==v.length)fail('Número de colunas de A diferente da dimensão de v.');return A.map(r=>ensure(dot(r,v)));}
export const identity=n=>{if(!Number.isInteger(n)||n<1||n>MAX)fail('Ordem inválida.');return Array.from({length:n},(_,i)=>Array.from({length:n},(_,j)=>i===j?1:0));};
export const trace=A=>{square(A);return ensure(A.reduce((s,row,i)=>s+row[i],0));};
function square(A){validateMatrix(A);if(A.length!==A[0].length)fail('Esta operação exige uma matriz quadrada.');return A.length;}
// Redução por Gauss-Jordan com pivotamento parcial e escala relativa.
export function elimination(input,{reduced=true,steps=false,cols=null}={}){
 validateMatrix(input);const A=input.map(row=>row.slice()),m=A.length,n=A[0].length,lim=cols??n;
 const scale=Math.max(1,...A.flat().map(Math.abs)),tol=EPS*scale,swaps=[];let r=0,detSign=1;const pivots=[],history=[];
 for(let c=0;c<lim&&r<m;c++){
  let p=r;for(let i=r+1;i<m;i++)if(Math.abs(A[i][c])>Math.abs(A[p][c]))p=i;
  if(Math.abs(A[p][c])<=tol)continue;
  if(p!==r){[A[p],A[r]]=[A[r],A[p]];detSign*=-1;swaps.push([r,p]);if(steps)history.push(`L${r+1} ↔ L${p+1}`);}
  const value=A[r][c];pivots.push({row:r,col:c,value});
  if(reduced){for(let j=c;j<n;j++)A[r][j]/=value;if(steps)history.push(`L${r+1} ← L${r+1} / ${fmt(value)}`);}
  for(let i=(reduced?0:r+1);i<m;i++)if(i!==r){const factor=reduced?A[i][c]:A[i][c]/value;if(Math.abs(factor)<=tol)continue;
   for(let j=c;j<n;j++)A[i][j]-=factor*A[r][j];if(steps)history.push(`L${i+1} ← L${i+1} − (${fmt(factor)})L${r+1}`);
  }r++;
 }
 for(let i=0;i<m;i++)for(let j=0;j<n;j++)if(Math.abs(A[i][j])<tol)A[i][j]=0;
 return {matrix:A,rank:r,pivots,swaps,sign:detSign,steps:history,precision:tol};
}
export const rref=A=>elimination(A,{reduced:true}).matrix;
export const rank=A=>elimination(A,{reduced:false}).rank;
export function det(A){const n=square(A);const g=elimination(A,{reduced:false});if(g.rank<n)return 0;return ensure(g.pivots.reduce((v,p)=>v*p.value,g.sign));}
export function inv(A){const n=square(A);const joint=A.map((row,i)=>[...row,...identity(n)[i]]);const g=elimination(joint,{cols:n});if(g.rank<n)fail('Matriz singular: não existe inversa.');return g.matrix.map(row=>row.slice(n).map(ensure));}
export function power(A,k){square(A);if(!Number.isInteger(k)||Math.abs(k)>100)fail('A potência deve ser um inteiro entre −100 e 100.');let base=k<0?inv(A):A;let n=Math.abs(k),out=identity(A.length);while(n){if(n%2)out=matmul(out,base);n=Math.floor(n/2);if(n)base=matmul(base,base);}return out;}
export const frobenius=A=>{validateMatrix(A);return ensure(Math.hypot(...A.flat()));};
export function eigen2(A){if(square(A)!==2)fail('Este cálculo de autovalores está disponível para matrizes 2×2.');const tr=trace(A),dd=det(A),disc=tr*tr-4*dd;if(disc< -1e-10)fail('Os autovalores são complexos; este painel trabalha com valores reais.');let q=Math.sqrt(Math.max(0,disc));return [(tr-q)/2,(tr+q)/2].map(ensure);}
export function solve(A,b){validateMatrix(A);validateVector(b);if(A.length!==b.length)fail('b deve ter um valor por linha de A.');
 const aug=A.map((r,i)=>[...r,b[i]]),n=A[0].length,m=A.length,g=elimination(aug,{cols:n,steps:true}),R=g.matrix;
 let inconsistent=false;for(let i=0;i<m;i++)if(R[i].slice(0,n).every(x=>x===0)&&Math.abs(R[i][n])>g.precision)inconsistent=true;
 const cls=inconsistent?'inconsistent':g.rank===n?'unique':'infinite';const x=Array(n).fill(0);
 if(!inconsistent)for(const p of g.pivots)x[p.col]=ensure(R[p.row][n]);
 const free=Array.from({length:n},(_,i)=>i).filter(c=>!g.pivots.some(p=>p.col===c));
 const basis=cls==='infinite'?free.map(col=>{const v=Array(n).fill(0);v[col]=1;for(const p of g.pivots)v[p.col]=ensure(-R[p.row][col]);return v;}):[];
 return {classification:cls,homogeneous:b.every(x=>x===0),particular:inconsistent?null:x,rank:g.rank,augmentedRank:inconsistent?g.rank+1:g.rank,free,basis,rref:R,steps:g.steps,residual:inconsistent?null:norm(vsub(matvec(A,x),b))};
}
// Eliminação LU parcial com P A = L U.
export function lu(A){const n=square(A);if(n>12)fail('LU: máximo de 12×12.');let U=A.map(r=>r.slice()),L=identity(n),P=identity(n),tol=EPS*Math.max(1,...A.flat().map(Math.abs));
 for(let k=0;k<n;k++){let p=k;for(let i=k+1;i<n;i++)if(Math.abs(U[i][k])>Math.abs(U[p][k]))p=i;if(Math.abs(U[p][k])<=tol)continue;
 if(p!==k){[U[p],U[k]]=[U[k],U[p]];[P[p],P[k]]=[P[k],P[p]];for(let j=0;j<k;j++)[L[p][j],L[k][j]]=[L[k][j],L[p][j]];}
 for(let i=k+1;i<n;i++){let f=U[i][k]/U[k][k];L[i][k]=f;for(let j=k;j<n;j++)U[i][j]-=f*U[k][j];}}
 return {P,L,U};}
// QR modificado por Gram-Schmidt com reortogonalização; Q econômico, R = QᵀA.
export function qr(A){validateMatrix(A);let [m,n]=shape(A);if(m<n)fail('QR econômico exige número de linhas ≥ número de colunas.');if(Math.max(m,n)>12)fail('QR: máximo de 12×12.');const cols=transpose(A),Q=[],R=Array.from({length:n},()=>Array(n).fill(0));
 for(let j=0;j<n;j++){let v=cols[j].slice();for(let pass=0;pass<2;pass++){for(let i=0;i<j;i++){const c=dot(Q[i],v);R[i][j]+=c;v=vsub(v,vscale(c,Q[i]));}}
  let z=norm(v);if(z<EPS*Math.max(1,frobenius(A)))fail('QR econômico: colunas linearmente dependentes.');R[j][j]=z;Q.push(vscale(1/z,v));}
 return {Q:transpose(Q),R};}
// SVD de Jacobi unilateral para matrizes reais pequenas; UΣVᵀ.
export function svd(A){validateMatrix(A);let [m,n]=shape(A);if(Math.max(m,n)>12)fail('SVD: máximo de 12×12.');
 let B=A.map(r=>r.slice()),V=identity(n),limit=100,pass=0;
 const colDot=(X,p,q)=>X.reduce((s,r)=>s+r[p]*r[q],0);
 for(;pass<limit;pass++){
  let moved=false;for(let p=0;p<n;p++)for(let q=p+1;q<n;q++){
   const a=colDot(B,p,p),b=colDot(B,q,q),c=colDot(B,p,q);
   if(!a||!b||Math.abs(c)<=1e-13*Math.sqrt(a*b))continue;
   moved=true;const tau=(b-a)/(2*c),t=Math.sign(tau||1)/(Math.abs(tau)+Math.sqrt(1+tau*tau)),co=1/Math.sqrt(1+t*t),si=t*co;
   for(let i=0;i<m;i++){let xp=B[i][p],xq=B[i][q];B[i][p]=co*xp-si*xq;B[i][q]=si*xp+co*xq;}
   for(let i=0;i<n;i++){let xp=V[i][p],xq=V[i][q];V[i][p]=co*xp-si*xq;V[i][q]=si*xp+co*xq;}
  }if(!moved)break;
 }
 if(pass===limit)fail('SVD não convergiu.');
 const sorted=Array.from({length:n},(_,j)=>({j,s:Math.sqrt(Math.max(0,colDot(B,j,j)))})).sort((a,b)=>b.s-a.s),k=Math.min(m,n),S=sorted.slice(0,k).map(x=>x.s),tol=Math.max(m,n)*Number.EPSILON*16*(S[0]||1);
 const ucols=sorted.slice(0,k).map(({j,s})=>s>tol?B.map(row=>row[j]/s):Array(m).fill(0));
 const U=Array.from({length:m},(_,i)=>ucols.map(u=>tidy(u[i]))), Vt=sorted.slice(0,k).map(({j})=>V.map(r=>tidy(r[j])));
 return {U,S:S.map(tidy),Vt,rank:S.filter(s=>s>tol).length,tolerance:tol,sweeps:pass+1};
}
export function pinv(A){const {U,S,Vt,tolerance}=svd(A),m=A.length,n=A[0].length,k=S.length;let out=Array.from({length:n},()=>Array(m).fill(0));for(let q=0;q<k;q++)if(S[q]>tolerance)for(let i=0;i<n;i++)for(let j=0;j<m;j++)out[i][j]+=Vt[q][i]*U[j][q]/S[q];return out.map(row=>row.map(ensure));}
export function lstsq(A,b){validateMatrix(A);validateVector(b);if(A.length!==b.length)fail('b deve corresponder às linhas de A.');let x=matvec(pinv(A),b);return {solution:x,residual:norm(vsub(matvec(A,x),b))};}

export const midpoint=(a,b)=>vscale(.5,vadd(a,b));
export function line2(a,b){if(a.length!==2||b.length!==2)fail('Reta exige pontos 2D.');const [x1,y1]=a,[x2,y2]=b;if(distance(a,b)===0)fail('Os pontos precisam ser distintos.');const A=ensure(y1-y2),B=ensure(x2-x1),C=ensure(x1*y2-x2*y1);return {a:A,b:B,c:C,slope:Math.abs(B)<EPS?null:ensure(-A/B),direction:[x2-x1,y2-y1]};}
export function triangleArea(a,b,c){if(a.length!==b.length||a.length!==c.length)fail('Os pontos devem ter a mesma dimensão.');if(a.length===2)return Math.abs(cross(vsub(b,a),vsub(c,a)))/2;if(a.length===3)return norm(cross(vsub(b,a),vsub(c,a)))/2;fail('Área de triângulo exige pontos 2D ou 3D.');}
export function plane3(a,b,c){if([a,b,c].some(v=>v.length!==3))fail('Plano exige pontos 3D.');const n=cross(vsub(b,a),vsub(c,a));if(norm(n)<EPS)fail('Pontos colineares: não determinam um plano único.');return {normal:n,d:ensure(-dot(n,a))};}
export function circle3(a,b,c){if([a,b,c].some(v=>v.length!==2))fail('Circunferência exige pontos 2D.');const A=[[2*(b[0]-a[0]),2*(b[1]-a[1])],[2*(c[0]-a[0]),2*(c[1]-a[1])]],d=[dot(b,b)-dot(a,a),dot(c,c)-dot(a,a)];const center=solve(A,d);if(center.classification!=='unique')fail('Pontos colineares: circunferência indefinida.');return {center:center.particular,radius:distance(center.particular,a)};}

// Reconhecimento de formas exatas (inteiro, p/q, p/q·√n) a partir de valores em ponto flutuante.
const EXACT_TOL=1e-11;
const SQUAREFREE=Array.from({length:99},(_,i)=>i+2).filter(n=>{for(let p=2;p*p<=n;p++)if(n%(p*p)===0)return false;return true;});
const near=(x,y)=>Math.abs(x-y)<=EXACT_TOL*Math.max(1,Math.abs(x));
function rational(x,maxDen,maxNum=1e6){let h0=0,h1=1,k0=1,k1=0,y=x;
 for(let i=0;i<40;i++){const a=Math.floor(y),h2=a*h1+h0,k2=a*k1+k0;if(k2>maxDen||h2>maxNum)return null;h0=h1;h1=h2;k0=k1;k1=k2;if(near(x,h1/k1))return [h1,k1];const f=y-a;if(f<1e-15)return null;y=1/f;}
 return null;}
export function exactForm(x){if(!finite(x)||Math.abs(x)>1e9)return null;if(Math.abs(x)<1e-13)return '0';
 const sign=x<0?'-':'',ax=Math.abs(x);if(near(ax,Math.round(ax)))return sign+Math.round(ax);
 const r=rational(ax,1000);if(r)return `${sign}${r[0]}/${r[1]}`;
 for(const n of SQUAREFREE){const q=rational(ax/Math.sqrt(n),100,1000);if(q)return `${sign}${q[0]===1?'':q[0]}√${n}${q[1]===1?'':'/'+q[1]}`;}
 return null;}
/** Texto com a forma exata de número, vetor ou matriz; null se algum valor não for reconhecido ou se tudo já for inteiro. */
export function exactText(v){const forms=Array.isArray(v)?(Array.isArray(v[0])?v.map(r=>r.map(exactForm)):v.map(exactForm)):[exactForm(v)];const flat=forms.flat();
 if(flat.some(f=>f===null)||flat.every(f=>/^-?\d+$/.test(f)))return null;
 if(!Array.isArray(v))return forms[0];return Array.isArray(v[0])?forms.map(r=>'[ '+r.join('    ')+' ]').join('\n'):'[ '+forms.join(', ')+' ]';}
const exactOrFmt=x=>exactForm(x)??fmt(x);

// Produto misto [u, v, w] = (u × v) · w. Vetores 2D são completados com z = 0.
export function tripleProduct(u,v,w){[u,v,w].forEach(validateVector);if(u.length!==v.length||u.length!==w.length)fail('Os três vetores precisam ter a mesma dimensão.');
 if(u.length!==2&&u.length!==3)fail('Produto misto exige vetores com 2 ou 3 componentes.');const p=x=>x.length===2?[...x,0]:x;return dot(cross(p(u),p(v)),p(w));}

const matNear=(X,Y)=>X.every((r,i)=>r.every((x,j)=>same(x,Y[i][j])));
/** Classifica a matriz quanto ao formato e às propriedades clássicas de GAAL. */
export function classifyMatrix(A){validateMatrix(A);const [m,n]=shape(A),props=[],not=[];const zero=x=>same(x,0);
 const check=(ok,name)=>{(ok?props:not).push(name);};
 if(m===1)props.push('matriz linha');if(n===1)props.push('matriz coluna');if(A.flat().every(zero))props.push('nula');
 const out={dimensao:`${m}×${n}`,propriedades:props,naoE:not};
 if(m!==n){props.push('retangular');return out;}
 props.push('quadrada');const off=(test)=>A.every((r,i)=>r.every((x,j)=>test(i,j,x)));
 const diag=off((i,j,x)=>i===j||zero(x));
 if(diag&&A.every((r,i)=>same(r[i],1)))props.push('identidade');
 check(diag,'diagonal');check(off((i,j,x)=>i<=j||zero(x)),'triangular superior');check(off((i,j,x)=>i>=j||zero(x)),'triangular inferior');
 check(off((i,j,x)=>same(x,A[j][i])),'simétrica');check(off((i,j,x)=>same(x,-A[j][i])),'antissimétrica');
 const d=det(A),I=identity(n),A2=matmul(A,A);out.determinante=d;
 check(d!==0,'invertível');if(d===0)props.push('singular');
 check(matNear(matmul(A,transpose(A)),I),'ortogonal');check(matNear(A2,I),'involutória');check(matNear(A2,A),'idempotente');
 return out;}

/** Solução geral legível, por exemplo "(x, y, z) = (1, 2, 0) + t·(0, -1, 1)". */
export function generalSolution(r){if(r.classification==='inconsistent'||!r.particular)return 'Sem solução';const n=r.particular.length;
 const sub=k=>String(k).replace(/\d/g,d=>'₀₁₂₃₄₅₆₇₈₉'[d]);const names=n<=3?['x','y','z'].slice(0,n):Array.from({length:n},(_,i)=>'x'+sub(i+1));
 const tuple=v=>'('+v.map(exactOrFmt).join(', ')+')';
 let s=`(${names.join(', ')}) = ${tuple(r.particular)}`;r.basis.forEach((b,i)=>{s+=` + ${r.basis.length===1?'t':'t'+sub(i+1)}·${tuple(b)}`;});return s;}
