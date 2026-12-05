import * as M from './math.js';
import {parseFormInputs,formInputKeys} from './inputs.js';
import {evaluateAlgebra,solveDetailed,inverseStages} from './algebra.js';
import {drawPlot} from './plot.js';
import {Plot3D} from './plot3d.js';
import {STUDY_MODES,studyInputKeys} from './study.js';
import {OPERATION_EXAMPLES} from './examples.js';
import {matrixFromImages} from './transform-images.js';
import {identifyTransformation} from './transform-identify.js';
import {tr,translateDocument,isEnglish,locale,lang,setLanguage} from './i18n.js';
import {buildOperationSearchIndex} from './operation-search.js';
import {mountOperationSearch} from './operation-search-ui.js';
import {currentTheme,setTheme,followSystemTheme,THEME_EVENT} from './theme.js';
import {APP_VERSION} from './version.js';
import {presentLineResult} from './result-presentation.js';
import {linearSystemFromEquations,discussParametricSystem,cramerRule} from './parameters.js';
import {mountGraphicalAnalysis} from './graphical-analysis-ui.js';

const $=id=>document.getElementById(id);
const baseModes={standard:['Padrão','Aritmética'],scientific:['Científica','Expressões'],vectors:['Vetores','ℝ² e ℝ³'],matrices:['Matrizes','Álgebra linear'],systems:['Sistemas lineares','Eliminação e soluções'],geometry:['Geometria analítica','Pontos, retas e planos'],transform:['Transformações 2D','Matrizes e vetores'],graph2d:['Gráfico 2D','Plano cartesiano'],graph3d:['Gráfico 3D','Espaço cartesiano']};
baseModes['graphical-analysis']=['Análise Gráfica','Equações, pontos e parâmetros interativos'];
const field=(label,defaultValue,help='',wide=false)=>({label,defaultValue,help,wide});
const fields={
 vectors:{a:field('Vetor u','3, 4','Separe componentes por vírgula'),b:field('Vetor v','2, 1','Use ponto para casas decimais'),c:field('Vetor w','1, 1','Usado no produto misto')},
 matrices:{a:field('Matriz A','2, 1; 1, 3','Uma linha por ponto e vírgula; células aceitam frações e raízes',true),b:field('Matriz B','1, 2; 3, 4','Necessária somente quando usada na operação',true),c:field('Matriz C','','Opcional: usada em expressões com C',true),k:field('Expoente / escalar','2'),expression:field('Expressão','det(A)*det(B)/det(C)','Use A, B, C, det, inv, transpose e + − * / ^. Ex.: 2*transpose(A+B)',true)},
 systems:{a:field('Coeficientes A','2, 1; 1, 3','Cada linha representa uma equação',true),b:field('Termos independentes b','5, 7','Um termo para cada equação',true)},
 geometry:{a:field('Ponto A','1, 1','Coordenadas x,y ou x,y,z'),b:field('Ponto B','5, 3'),c:field('Ponto C','2, 5')},
 transform:{a:field('Matriz de transformação T','1, -1; 1, 1','Matriz 2 × 2',true),u1:field('Vetor u₁','1, 0','Vetor cuja imagem é conhecida'),w1:field('Imagem M(u₁)','2, 1','Para onde M leva u₁'),u2:field('Vetor u₂','0, 1','Não pode ser paralelo a u₁'),w2:field('Imagem M(u₂)','-1, 3','Para onde M leva u₂'),b:field('Vetor v','2, 1','Em Matriz pelas imagens é opcional: vazio calcula só M'),k:field('Escala','2')},
 graph2d:{a:field('Ponto A (x,y)','1, 2'),b:field('Ponto B (x,y)','4, 3'),c:field('Ponto C (x,y)','2, 5')},
 graph3d:{a:field('Ponto A (x,y,z)','2, 1, 2'),b:field('Ponto B (x,y,z)','-2, 3, 1'),c:field('Ponto C (x,y,z)','1, -2, 3')}
};
const op=(id,name,icon,run,tip='')=>({id,name,icon,run,tip});
for(const [mode,config] of Object.entries(STUDY_MODES)){baseModes[mode]=[config.title,config.tag];fields[mode]=config.fields;}
fields.systems.equations=field('Equações do sistema','3x+4y=8\ny=2x-1','Uma equação por linha. Use incógnitas de uma letra, como x, y, z ou a, b; não é preciso isolar as incógnitas.',true);
fields.systems.paramEquations=field('Equações com parâmetro','x+2y=3\n2x+ky=5','Uma equação por linha (2 ou 3). Use x, y, z e a letra do parâmetro, como em 2x+ky=5.',true);
fields.systems.parameter=field('Parâmetro','k','Uma letra, como k ou m.');
const assert2=v=>{if(v.length!==2)throw new M.GaalError('Esta operação exige pontos ou vetores com 2 componentes.');return v;};
const assert3=v=>{if(v.length!==3)throw new M.GaalError('Esta operação exige 3 componentes (x,y,z).');return v;};
const scenePoints=(a,b,c)=>({points:[{name:'A',xy:a.slice(0,2),xyz:pad3(a)},{name:'B',xy:b.slice(0,2),xyz:pad3(b)},...(c?[{name:'C',xy:c.slice(0,2),xyz:pad3(c)}]:[])]});
const pad3=v=>[v[0]??0,v[1]??0,v[2]??0];
const vectorScene=(a,b)=>({vectors:[{name:'u',xy:a.slice(0,2),xyz:pad3(a)},...(b?[{name:'v',xy:b.slice(0,2),xyz:pad3(b)}]:[])]});
const response=(value,note='',scene=null,view=null,extra=null)=>({value,note,scene,view,extra});
const algebraResponse=(expression,context)=>{const r=evaluateAlgebra(expression,context);return {...response(r.value,r.exactText?'Resultado preservado por aritmética exata.':'Resultado numérico: esta expressão está fora do domínio ou dos limites do cálculo exato.',null,null,{steps:r.steps}),exactText:r.exactText,exactInput:r.exactInput,factored:r.factored};};
const matrixCalculation=(expression,raw)=>algebraResponse(expression,{A:raw.a,B:raw.b,C:raw.c});
const reductionResponse=(raw,a,augmented=true)=>{
 const r=solveDetailed(raw.a,augmented?raw.b:Array(a.length).fill('0').join(',')),cols=a[0].length;
 const values=augmented?r.rref:r.rref.map(row=>row.slice(0,cols));
 const stages=r.stages.map((stage,i)=>({...stage,description:!augmented&&i===0?'Matriz A inicial':stage.description,augmented,matrix:!augmented&&stage.matrix?stage.matrix.map(row=>row.slice(0,cols)):stage.matrix}));
 const text=r.exact?stages.at(-1).matrix.map(row=>'[ '+row.join('    ')+' ]').join('\n'):null;
 const input=r.exact?r.exactRref.map(row=>(augmented?row:row.slice(0,cols)).join(', ')).join('; '):null;
 return {...response(values,augmented?r.explanation:'Forma escalonada reduzida de A.',null,null,{posto:augmented?r.augmentedRank:r.rank}),exact:r.exact,exactText:text,exactInput:input,stages};
};
const degrees=n=>n*180/Math.PI;
const matrix2=A=>{if(A.length!==2||A[0].length!==2)throw new M.GaalError('Esta operação exige uma matriz 2×2.');return A;};
const planeFrom=(a,b,c)=>{const p=M.plane3(assert3(a),assert3(b),assert3(c));return {point:a,normal:p.normal,name:'Plano ABC',equation:p};};
function vectorClassification(a,b){
 const r=M.classifyVectors(a,b),yesNo=value=>value?'Sim':'Não';
 const format=value=>value!==0&&Math.abs(value)<1e-6?value.toExponential(5):M.fmt(value);
 const out={
  'São paralelos':r.parallel===null?'Indefinido: há vetor nulo':yesNo(r.parallel),
  'São ortogonais (u · v = 0)':yesNo(r.orthogonal),
  'Têm o mesmo módulo':yesNo(r.equalNorms),
  'Ângulo entre u e v':r.angleDegrees===null?'Indefinido: há vetor nulo':`${format(r.angleDegrees)}° (${r.angleType})`,
  'Módulo de u':format(r.normU),'Módulo de v':format(r.normV),'Produto escalar u · v':format(r.dotProduct)
 };
 if(r.sense)out.Sentido=r.sense==='mesmo'?'Mesmo sentido':'Sentidos opostos';
 const steps=[
  `u · v = ${a.map((x,i)=>`(${format(x)})·(${format(b[i])})`).join(' + ')} = ${format(r.dotProduct)}.`,
  r.orthogonal?'O produto escalar é zero dentro da tolerância: os vetores são ortogonais.':`O produto escalar não é zero: os vetores não são ortogonais.`,
  `‖u‖ = ${format(r.normU)} e ‖v‖ = ${format(r.normV)}. ${r.equalNorms?'Os módulos são iguais.':'Os módulos são diferentes.'}`
 ];
 if(r.nullVectors.length)steps.push(`${r.nullVectors.join(' e ')}: vetor(es) nulo(s). O vetor nulo é ortogonal a todos pelo produto escalar, mas não possui direção; o ângulo e o sentido não estão definidos.`);
 else{
  steps.push(r.parallel?`Os versores ${r.sense==='mesmo'?'coincidem':'são opostos'}: os vetores são paralelos, ${r.sense==='mesmo'?'com o mesmo sentido':'com sentidos opostos'}.`:'Os versores não coincidem nem são opostos: os vetores não são paralelos.');
  steps.push(`cos θ = (u · v)/(‖u‖‖v‖). O ângulo entre os vetores é ${format(r.angleDegrees)}°, do tipo ${r.angleType}.`);
 }
 return response(out,'Classificação numérica com tolerância relativa de 10⁻⁹.',vectorScene(a,b),a.length===3?'3d':'2d',{steps});
}
const ops={
 vectors:[
 op('vadd','Soma u + v','+',({a,b})=>response(M.vadd(a,b),'Soma componente a componente',vectorScene(a,b))),
 op('vsub','Subtração u − v','−',({a,b})=>response(M.vsub(a,b),'Subtração componente a componente',vectorScene(a,b))),
 op('dot','Produto escalar','·',({a,b})=>response(M.dot(a,b),'u · v = Σ(uᵢvᵢ)',vectorScene(a,b))),
 op('classify','Classificar vetores','?',({a,b})=>vectorClassification(a,b)),
 op('cross','Produto vetorial','×',({a,b})=>response(M.cross(a,b),'Em 2D, retorna a componente perpendicular ao plano.',vectorScene(a,b))),
 op('norm','Norma de u','‖ ‖',({a,b})=>response(M.norm(a),'Comprimento euclidiano',vectorScene(a,b))),
 op('angle','Ângulo entre u e v','∠',({a,b})=>response(`${M.fmt(degrees(M.angle(a,b)))}°`,'Ângulo expresso em graus',vectorScene(a,b))),
 op('proj','Projeção de u sobre v','↘',({a,b})=>{const r=M.proj(a,b);const s=vectorScene(a,b);s.vectors.push({name:'proj',xy:r.slice(0,2),xyz:pad3(r),color:'#0c8c65'});return response(r,'Projeção ortogonal',s);}),
 op('unit','Versor de u','û',({a,b})=>response(M.unit(a),'Norma igual a 1',vectorScene(a,b))),
 op('distance','Distância ‖u − v‖','↔',({a,b})=>response(M.distance(a,b),'Distância entre as extremidades',vectorScene(a,b))),
 op('triple','Produto misto [u, v, w]','[ ]',({a,b,c})=>{const t=M.tripleProduct(a,b,c),scale=Math.max(1,M.norm(a)*M.norm(b)*M.norm(c)),coplanar=Math.abs(t)<=1e-9*scale;const s=vectorScene(a,b);s.vectors.push({name:'w',xy:c.slice(0,2),xyz:pad3(c),color:'#0c8c65'});
   return response(coplanar?0:t,coplanar?'Produto misto nulo: u, v e w são coplanares (linearmente dependentes).':'Produto misto não nulo: u, v e w não são coplanares (linearmente independentes).',s,a.length===3?'3d':'2d',{coplanares:coplanar?'sim':'não',volumeParalelepipedo:Math.abs(t),volumeTetraedro:Math.abs(t)/6});})
 ],
 matrices:[
 op('det','Determinante','|A|',({raw})=>matrixCalculation('det(A)',raw)),
 op('expression','Expressão com A, B e C','ƒ',({expression,named})=>algebraResponse(expression,named)),
 op('inv','Matriz inversa','A⁻¹',({raw})=>{const detail=inverseStages(raw.a);try{const out=matrixCalculation('inv(A)',raw);if(detail?.invertible)out.stages=detail.stages;return out;}catch(err){if(detail&&!detail.invertible)return {...response('A não tem inversa','No escalonamento de [A | I], o lado esquerdo fica com uma linha de zeros: det A = 0.'),exact:true,stages:detail.stages};throw err;}}),
 op('rank','Posto (rank)','r',({a})=>response(M.rank(a),'Número de pivôs independentes.')),
 op('classify','Classificar matriz','?',({a})=>{const c=M.classifyMatrix(a),out={'Dimensão':c.dimensao,'É':c.propriedades.join(' · ')};if(c.naoE.length)out['Não é']=c.naoE.join(' · ');if(c.determinante!==undefined)out['Determinante']=c.determinante;
   return response(out,'Testes com tolerância numérica: simétrica (Aᵀ = A), antissimétrica (Aᵀ = −A), triangular (zeros abaixo/acima da diagonal), ortogonal (A·Aᵀ = I), involutória (A² = I), idempotente (A² = A).');}),
 op('rref','Gauss–Jordan','⇢',({a,raw})=>reductionResponse(raw,a,false)),
 op('matmul','Multiplicação AB','×',({raw})=>matrixCalculation('A*B',raw)),
 op('matadd','Soma A + B','+',({raw})=>matrixCalculation('A+B',raw)),
 op('matsub','Diferença A − B','−',({raw})=>matrixCalculation('A-B',raw)),
 op('transpose','Transposta Aᵀ','T',({raw})=>matrixCalculation('transpose(A)',raw)),
 op('trace','Traço de A','tr',({raw})=>matrixCalculation('trace(A)',raw)),
 op('eigen','Autovalores reais 2×2','λ',({a})=>response(M.eigen2(a),'Para matrizes 2×2 com autovalores reais.')),
 op('lu','Decomposição LU','LU',({a})=>response(M.lu(a),'Pivotamento parcial: P · A = L · U.')),
 op('qr','Decomposição QR','QR',({a})=>response(M.qr(a),'QR econômico, m ≥ n.')),
 op('svd','Decomposição SVD','Σ',({a})=>response(M.svd(a),'A ≈ U · diag(S) · Vᵀ.')),
 op('pinv','Pseudoinversa','A⁺',({a})=>response(M.pinv(a),'Pseudoinversa de Moore–Penrose.')),
 op('scale','Multiplicar por escalar','kA',({raw})=>matrixCalculation(`(${raw.k})*A`,raw)),
 op('power','Potência Aⁿ','Aⁿ',({raw})=>matrixCalculation(`A^(${raw.k})`,raw))
 ],
 systems:[
 op('solve','Resolver Ax = b','=',({a,b,raw,variables})=>{const r=solveDetailed(raw.a,raw.b,variables),n=a[0].length;let view=null,scene=null;
   if(n===2&&a.length>=2){scene={axisLabels:variables??['x','y'],lines:a.flatMap((row,i)=>row.some(x=>x!==0)?[{a:row[0],b:row[1],c:-b[i]}]:[])};view='2d';if(r.particular)scene.points=[{name:'Solução',xy:r.particular,xyz:pad3(r.particular)}];}
   if(n===3&&a.length>=3){scene={planes:a.flatMap((normal,i)=>normal.some(x=>x!==0)?[{normal,point:normal.map(x=>x*b[i]/M.dot(normal,normal)),name:`π${i+1}`}]:[])};view='3d';if(r.particular)scene.points=[{name:'Solução',xyz:r.particular,xy:r.particular.slice(0,2)}];}
   const status={unique:'Sistema possível e determinado (SPD): solução única',infinite:'Sistema possível e indeterminado (SPI): infinitas soluções',inconsistent:'Sistema impossível (SI): sem solução'}[r.classification];
   const note=r.homogeneous?`Sistema homogêneo (b = 0), sempre admite a solução trivial. ${status}.`:status+'.';
   const value=r.classification==='unique'?r.particular:r.classification==='infinite'?r.generalSolution:'Sem solução (SI)';
   return {...response(value,note+' '+r.explanation,scene,view,{classificacao:{unique:'SPD',infinite:'SPI',inconsistent:'SI'}[r.classification],homogeneo:r.homogeneous?'sim':'não',solucaoGeral:r.classification==='unique'?r.generalSolution:null,postoA:r.rank,postoAmpliado:r.augmentedRank,variaveisLivres:r.free.map(x=>variables?.[x]??`x${x+1}`),residuo:r.residual}),exactText:r.exactText,exactInput:r.exactInput,stages:r.stages,exact:r.exact};}),
 op('rrefsys','Escalonar [A | b]','⇢',({a,raw})=>reductionResponse(raw,a)),
 op('lstsq','Mínimos quadrados','≈',({a,b})=>{const r=M.lstsq(a,b);return response(r.solution,'Solução aproximada de norma mínima',null,null,{residuo:r.residual});}),
 op('rankcoef','Posto de A','r',({a})=>response(M.rank(a),'Número de linhas/colunas independentes.'))
 ],
 geometry:[
 op('distance','Distância AB','↔',({a,b})=>response(M.distance(a,b),'Distância euclidiana',scenePoints(a,b))),
 op('midpoint','Ponto médio','½',({a,b})=>{const v=M.midpoint(a,b),s=scenePoints(a,b);s.points.push({name:'M',xy:v.slice(0,2),xyz:pad3(v),color:'#0c8c65'});return response(v,'M = (A + B)/2',s);}),
 op('line','Reta por A e B','↗',({a,b})=>{const v=M.line2(assert2(a),assert2(b)),s=scenePoints(a,b);s.lines=[v];return response({A:v.a,B:v.b,C:v.c},'Equação Ax + By + C = 0',s,'2d');}),
 op('area','Área do triângulo ABC','△',({a,b,c})=>{const v=M.triangleArea(a,b,c),s=scenePoints(a,b,c);s.polygons=[[a,b,c]];return response(v,'Área do triângulo nos planos 2D ou 3D',s);}),
 op('plane','Plano por A, B e C','▱',({a,b,c})=>{const p=planeFrom(a,b,c),s=scenePoints(a,b,c);s.planes=[p];return response(p.equation,'Equação n · x + d = 0',s,'3d');}),
 op('circle','Circunferência ABC','○',({a,b,c})=>{const x=M.circle3(assert2(a),assert2(b),assert2(c)),s=scenePoints(a,b,c);s.circles=[x];return response(x,'Circunferência que passa por A, B e C',s,'2d');})
 ],
 transform:[
 op('apply','Transformar vetor Tv','↗',({a,b})=>{matrix2(a);assert2(b);const x=M.matvec(a,b);return response(x,'Imagem do vetor pela transformação T',transformScene(a,b,x),'2d');}),
 op('images','Matriz pelas imagens','M',({raw})=>{const r=matrixFromImages(raw.u1,raw.w1,raw.u2,raw.w2,raw.b);const scene=transformScene(r.matrix,null,r.image);
  const extra={matrizParaDigitar:r.typed,coordenadasDeV:r.coefficients,steps:r.steps};
  if(r.image)return {...response(r.image,'Imagem de v pela matriz M determinada a partir das imagens de u₁ e u₂.',scene,'2d',extra),exactText:r.imageText,exactInput:r.imageInput};
  return {...response(r.matrix,r.canonical?'As imagens de (1, 0) e (0, 1) são as colunas de M.':'M = W·U⁻¹, com u₁, u₂ e suas imagens como colunas de U e W.',scene,'2d',extra),exactText:r.matrixExactText,exactInput:r.matrixInput};}),
 op('basis','Transformação da base','e₁',({a,b})=>{matrix2(a);return response({Te1:M.matvec(a,[1,0]),Te2:M.matvec(a,[0,1])},'Colunas da matriz são as imagens da base canônica',transformScene(a,b),'2d');}),
 op('tdet','Fator de área','|T|',({a,b})=>{matrix2(a);return response(M.det(a),'Valor absoluto do determinante é o fator de área',transformScene(a,b),'2d');}),
 op('teigen','Autovalores de T','λ',({a,b})=>{matrix2(a);return response(M.eigen2(a),'Fatores de escala nas direções próprias',transformScene(a,b),'2d');}),
 op('identify','Identificar transformação','↻',({a})=>{matrix2(a);const r=identifyTransformation(a);return response(r.value,r.value.descricao,transformScene(a,null),'2d',{steps:r.steps});})
 ],
 graph2d:[
 op('points','Pontos A, B e C','•',({a,b,c})=>{assert2(a);assert2(b);assert2(c);return response({A:a,B:b,C:c},'Pontos no plano',scenePoints(a,b,c),'2d');}),
 op('vectors','Vetores OA, OB e OC','↗',({a,b,c})=>{assert2(a);assert2(b);assert2(c);const s={vectors:[{name:'OA',xy:a,xyz:pad3(a)},{name:'OB',xy:b,xyz:pad3(b)},{name:'OC',xy:c,xyz:pad3(c)}]};return response({OA:a,OB:b,OC:c},'Vetores com origem (0,0)',s,'2d');}),
 op('line','Reta AB','/',({a,b})=>{const l=M.line2(assert2(a),assert2(b)),s=scenePoints(a,b);s.lines=[l];return response({A:l.a,B:l.b,C:l.c},'Ax + By + C = 0',s,'2d');}),
 op('triangle','Triângulo ABC','△',({a,b,c})=>{const s=scenePoints(a,b,c);s.polygons=[[a,b,c]];return response(M.triangleArea(assert2(a),assert2(b),assert2(c)),'Área da região triangular',s,'2d');}),
 op('circle','Circunferência ABC','○',({a,b,c})=>{const circ=M.circle3(assert2(a),assert2(b),assert2(c)),s=scenePoints(a,b,c);s.circles=[circ];return response(circ,'Centro e raio da circunferência',s,'2d');})
 ],
 graph3d:[
 op('points','Pontos A, B e C','•',({a,b,c})=>{assert3(a);assert3(b);assert3(c);return response({A:a,B:b,C:c},'Pontos no espaço ℝ³',scenePoints(a,b,c),'3d');}),
 op('vectors','Vetores OA, OB e OC','↗',({a,b,c})=>{[a,b,c].forEach(assert3);const s={vectors:[{name:'OA',xyz:a,xy:a.slice(0,2)},{name:'OB',xyz:b,xy:b.slice(0,2)},{name:'OC',xyz:c,xy:c.slice(0,2)}]};return response({OA:a,OB:b,OC:c},'Vetores com origem (0,0,0)',s,'3d');}),
 op('line','Reta AB','/',({a,b})=>{[a,b].forEach(assert3);const v=M.vsub(b,a);if(M.norm(v)===0)throw new M.GaalError('A e B precisam ser pontos distintos.');const s=scenePoints(a,b);s.lines3d=[{point:a,direction:v,name:'Reta AB'}];return response({ponto:a,direcao:v},'Forma paramétrica: A + t(B − A)',s,'3d');}),
 op('plane','Plano ABC','▱',({a,b,c})=>{const p=planeFrom(a,b,c),s=scenePoints(a,b,c);s.planes=[p];return response(p.equation,'Plano definido por três pontos não colineares',s,'3d');}),
 op('triangle','Triângulo ABC','△',({a,b,c})=>{const s=scenePoints(a,b,c);return response(M.triangleArea(assert3(a),assert3(b),assert3(c)),'Área calculada por ‖AB × AC‖/2',s,'3d');}),
 op('cross','Produto vetorial AB × AC','×',({a,b,c})=>{[a,b,c].forEach(assert3);const v=M.cross(M.vsub(b,a),M.vsub(c,a));const s=scenePoints(a,b,c);s.vectors=[{name:'n',xyz:v,xy:v.slice(0,2),color:'#0c8c65'}];return response(v,'Normal ao plano ABC',s,'3d');})
 ]
};
for(const [mode,config] of Object.entries(STUDY_MODES))ops[mode]=config.operations.map(operation=>op(operation.id,operation.name,'=',({raw})=>operation.run(raw)));
ops.systems.splice(1,0,op('equations','Resolver equações escritas','x',({raw})=>{
 const converted=linearSystemFromEquations(raw.equations),convertedRaw={a:converted.a,b:converted.b};
 const input=parseFormInputs('systems',convertedRaw,'solve');
 const out=ops.systems.find(operation=>operation.id==='solve').run({...input,raw:convertedRaw,variables:converted.variables});
 out.note=`Equações convertidas para A·(${converted.variables.join(', ')}) = b. `+out.note;
 return out;
}));
ops.systems.splice(2,0,op('discuss','Discutir sistema com parâmetro','k',({raw})=>{const r=discussParametricSystem(raw.paramEquations,String(raw.parameter??'').trim()||'k');return {...r,value:r.exactText};}));
ops.systems.splice(3,0,op('cramer','Regra de Cramer','D',({raw})=>cramerRule(raw.equations)));
function transformScene(T,v,transformed=null){const e1=M.matvec(T,[1,0]),e2=M.matvec(T,[0,1]),verts=[[0,0],e1,M.vadd(e1,e2),e2];let s={vectors:[{name:'Te₁',xy:e1,xyz:pad3(e1)},{name:'Te₂',xy:e2,xyz:pad3(e2),color:'#ce4d49'}],polygons:[verts]};if(transformed)s.vectors.push({name:'Tv',xy:transformed,xyz:pad3(transformed),color:'#0c8c65'});return s;}

const state={mode:'standard',expression:'',ans:0,ansExact:null,ansExactInput:null,memory:null,selected:{},values:{},scene:null,graph:'2d',plotView:{scale:1,offsetX:0,offsetY:0},calcError:'',lastResult:null};
const app3d=new Plot3D($('plot-3d'));
const graphicalAnalysis=mountGraphicalAnalysis({openConic:coefficients=>{
 const [a,b,c,d,e,f]=coefficients;
 const equation=`(${a})*x^2+(${b})*x*y+(${c})*y^2+(${d})*x+(${e})*y+(${f})=0`;
 state.selected.conics='analyze';
 state.values.conics={...Object.fromEntries(Object.entries(fields.conics).map(([key,field])=>[key,field.defaultValue])),equation};
 setMode('conics');
}});
let toastTimer=null,installPrompt=null;
const persist=()=>{try{localStorage.setItem('gaal-mode-v1',state.mode);}catch{}};
try{localStorage.removeItem('gaal-history-v1');}catch{}
const safeText=(v)=>typeof v==='string'?v:M.formatValue(v);
const formatDisplay=n=>Number(n).toLocaleString(locale,{maximumFractionDigits:10});
function toast(message){const el=$('toast');el.textContent=tr(message);el.classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('visible'),2800);}
function setMode(mode){if(!baseModes[mode])return;state.mode=mode;state.scene=null;state.plotView={scale:1,offsetX:0,offsetY:0};$('mode-title').textContent=tr(baseModes[mode][0]);const calculator=['standard','scientific'].includes(mode),analysis=mode==='graphical-analysis';$('calculator-view').hidden=!calculator;$('gaal-view').hidden=calculator||analysis;$('graphical-analysis-view').hidden=!analysis;$('scientific-tools').hidden=mode!=='scientific';
 document.querySelectorAll('[data-mode]').forEach(b=>{let on=b.dataset.mode===mode;b.classList.toggle('active',on);if(on)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});$('sidebar').classList.remove('is-mobile-open');if(analysis)graphicalAnalysis.activate();else if(!calculator)initMode(mode);
 persist();}
function initMode(mode){let cfg=fields[mode],last=state.values[mode]||{};$('input-heading').textContent=tr(mode==='graph3d'?'Objetos em ℝ³':mode==='graph2d'?'Objetos em ℝ²':'Dados de entrada');$('input-subtitle').textContent=tr('Use ponto nos decimais e vírgula entre componentes.');
 const root=$('input-fields');root.replaceChildren();for(const [name,def] of Object.entries(cfg)){const wrapper=document.createElement('div');wrapper.dataset.field=name;wrapper.className='field'+(def.wide?' span-2':'');const label=document.createElement('label');label.textContent=tr(def.label);label.htmlFor=`data-${name}`;const large=def.wide;const control=document.createElement(def.options?'select':large?'textarea':'input');control.id=`data-${name}`;if(def.options)for(const [value,text] of def.options){const option=document.createElement('option');option.value=value;option.textContent=tr(text);control.append(option);}control.value=last[name]??def.defaultValue;control.spellcheck=false;if(large)control.rows=name==='expression'?1:name==='equations'?4:2;else control.autocomplete='off';control.addEventListener('input',()=>{state.values[mode]={...(state.values[mode]||{}),[name]:control.value};if(mode==='conics'&&name==='metricType'&&state.selected[mode]==='metricRelations'){updateOperations();calculate(false);}});wrapper.append(label,control);if(def.help){const hint=document.createElement('span');hint.className='field-help';hint.textContent=tr(def.help);wrapper.append(hint);}root.append(wrapper);}
 const operations=$('operation-list');operations.replaceChildren();const first=ops[mode][0];let chosen=state.selected[mode]||first.id;if(!ops[mode].some(o=>o.id===chosen))chosen=first.id;state.selected[mode]=chosen;
 for(const operation of ops[mode]){const b=document.createElement('button');b.type='button';b.className='operation-button';b.dataset.operation=operation.id;const txt=document.createElement('span');txt.textContent=tr(operation.name);const glyph=document.createElement('span');glyph.className='op-glyph';glyph.textContent=operation.icon;b.append(txt,glyph);b.addEventListener('click',()=>{state.selected[mode]=operation.id;updateOperations();calculate(false);});operations.append(b);}
 updateOperations();calculate(false);}
function updateOperations(){document.querySelectorAll('[data-operation]').forEach(b=>{const active=b.dataset.operation===state.selected[state.mode];b.classList.toggle('selected',active);b.setAttribute('aria-pressed',String(active));});
 const descriptions={
  'conics/completeSquare':'Informe uma expressão quadrática em x ou y. Não é necessário escolher um valor para a variável.',
  'conics/metricRelations':'Escolha a cônica para consultar as relações. Preencha as medidas opcionais apenas se forem dadas no enunciado.',
  'spatial/lineEquation':'Informe a equação simétrica ou paramétrica da reta.',
  'constraints/productDimensions':'Informe somente as linhas e colunas de A e B, na ordem A × B.',
  'parameters/interpretTriple':'Selecione a condição dada para três vetores em ℝ³. Não é necessário informar coordenadas.',
  'parameters/vectorAxioms':'Selecione a afirmação que corresponde à alternativa para consultar sua relação com a definição de espaço vetorial.'
 };
 $('input-subtitle').textContent=tr(descriptions[`${state.mode}/${state.selected[state.mode]}`]??'Use ponto nos decimais e vírgula entre componentes.');
 const raw=Object.fromEntries(Object.keys(fields[state.mode]??{}).map(key=>[key,$(`data-${key}`)?.value]));
 const keys=studyInputKeys(state.mode,state.selected[state.mode],raw)??formInputKeys(state.mode,state.selected[state.mode]);
 document.querySelectorAll('[data-field]').forEach(wrapper=>{wrapper.hidden=Boolean(keys&&!keys.includes(wrapper.dataset.field));wrapper.querySelector('input,textarea,select').disabled=wrapper.hidden;});
 const expression=state.mode==='matrices'&&state.selected.matrices==='expression';
 $('example-button').textContent=tr('Exemplo ↺');
 $('operations-hint').textContent=tr(expression?'Somente as matrizes referenciadas são usadas':STUDY_MODES[state.mode]?'Preencha os dados da operação':state.mode==='systems'&&['equations','discuss','cramer'].includes(state.selected.systems)?'Uma equação por linha':keys?.length===1?'Usa somente a matriz A':'Selecione um cálculo');
}
function parseInputs(){const mode=state.mode;const raw=Object.fromEntries(Object.keys(fields[mode]).map(key=>[key,$(`data-${key}`).value]));state.values[mode]=raw;return {...(STUDY_MODES[mode]?{}:parseFormInputs(mode,raw,state.selected[mode])),raw};}
function calculate(record=true){if(!ops[state.mode])return;const operation=ops[state.mode].find(o=>o.id===state.selected[state.mode]);try{const input=parseInputs(),out=operation.run(input);state.lastResult=out;state.scene=out.scene||null;state.plotView={scale:1,offsetX:0,offsetY:0};state.graph=out.view||(out.scene&&((out.scene.points||[]).some(p=>p.xyz?.[2]!==0)||(out.scene.vectors||[]).some(v=>v.xyz?.[2]!==0)||(out.scene.planes||[]).length||(out.scene.lines3d||[]).length)?'3d':'2d');
  renderResult(operation,out);renderGraph();}
 catch(err){state.scene=null;state.lastResult=null;renderError(tr(err.message));$('visual-card').hidden=true;}}
function renderError(message){$('result-title').textContent=tr('Não foi possível calcular');const p=document.createElement('div');p.className='result-error';p.textContent=message;$('result-content').replaceChildren(p);$('result-reuse').hidden=true;$('result-meta').hidden=true;$('copy-result').disabled=true;}
const resultLabels={solucao:'Solução',solucaoUnica:'Solução única (SPD)',infinitasSolucoes:'Infinitas soluções (SPI)',impossivel:'Impossível (SI)',fatorDeProporcao:'Fator: det pedido ÷ det conhecido',matrizParaDigitar:'Matriz M (para digitar, por linhas)',coordenadasDeV:'Coordenadas de v na base {u₁, u₂}',classification:'Classificação',tipo:'Tipo',orientacao:'Orientação',centro:'Centro',raio:'Raio',vertices:'Vértices',vertice:'Vértice',foco:'Foco',focos:'Focos',diretriz:'Diretriz',diretrizes:'Diretrizes',excentricidade:'Excentricidade',semieixoMaior:'Semieixo maior',semieixoMenor:'Semieixo menor',semieixoReal:'Semieixo real',semieixoImaginario:'Semieixo imaginário',semidistanciaFocal:'Semidistância focal',distanciaFocal:'Distância focal',parametro:'Parâmetro',eixo:'Eixo',eixoMaior:'Direção do eixo maior',eixoReal:'Direção do eixo real',sentidoAbertura:'Sentido da abertura',assintotas:'Assíntotas',point:'Ponto',points:'Pontos',direction:'Direção',parametric:'Forma paramétrica',symmetric:'Forma simétrica',general:'Coeficientes da forma geral',generalEquation:'Forma geral',discriminant:'Discriminante',assignments:'Valores encontrados',resolvedA:'Matriz A após substituição',resolvedB:'Matriz B após substituição',directedVector:'Vetor v construído',exactDirectedVector:'Forma exata de v',vectorAngleDegrees:'Ângulo entre os vetores diretores (graus)',conditions:'Condições sobre o parâmetro',pontosDeTangencia:'Pontos de tangência',descricao:'Descrição',comprimentos:'Comprimentos',angulos:'Ângulos',fatorDeArea:'Fator de área',quadrado:'Imagem de um quadrado',valorDaExpressao:'Valor da expressão'};
const classificationLabels={parallel:'Paralelos distintos',coincident:'Coincidentes',intersecting:'Concorrentes',skew:'Reversas',tangent:'Tangente',secant:'Secante',disjoint:'Sem interseção',unique:'Interseção única',none:'Sem solução',infinite:'Infinitas soluções',finite:'Soluções isoladas',all:'Identidade com condições de domínio'};
const resultLabel=key=>tr(resultLabels[key]??key.replace(/([a-z])([A-Z])/g,'$1 $2'));
function resultElement(v,depth=0,key=''){v=presentLineResult(v,key);if(v===null||v===undefined){let x=document.createElement('p');x.className='result-muted';x.textContent=tr('Sem solução');return x;}
 if(typeof v==='number'||typeof v==='string'||typeof v==='boolean'){const p=document.createElement('div');p.className=depth?'result-sub':'result-primary';p.textContent=typeof v==='number'?M.fmt(v):tr(String(v));return p;}
 if(Array.isArray(v)){
  const scalar=value=>typeof value==='number'||typeof value==='string';
  if(v.every(scalar)||v.every(row=>Array.isArray(row)&&row.every(scalar))){const pre=document.createElement('pre');pre.className='result-block';pre.textContent=['diretrizes','assintotas','retas'].includes(key)&&v.every(item=>typeof item==='string')?v.map(tr).join('\n'):M.formatValue(v);return pre;}
  const group=document.createElement('div');for(const item of v)group.append(resultElement(item,depth+1,key));return group;
 }
 const container=document.createElement('div');for(const [key,val] of Object.entries(v)){let label=document.createElement('div');label.className='result-label';label.textContent=resultLabel(key);container.append(label,resultElement(key==='classification'?(classificationLabels[val]??val):val,depth+1,key));}return container;}
const reuseTargets={matrices:{matrix:[['a','A'],['b','B'],['c','C']]},vectors:{vector:[['a','u'],['b','v'],['c','w']]},transform:{matrix:[['a','T']],vector:[['b','v']]},geometry:{vector:[['a','A'],['b','B'],['c','C']]}};
const serialize=x=>String(Number(M.tidy(x).toPrecision(15)));
function renderReuse(value,exactInput=null){const box=$('result-reuse');box.replaceChildren();const kind=Array.isArray(value)?(Array.isArray(value[0])?'matrix':'vector'):null;const targets=kind&&reuseTargets[state.mode]?.[kind];
 if(!targets||(kind==='matrix'&&!value.every(r=>r.every(x=>typeof x==='number')))||(kind==='vector'&&!value.every(x=>typeof x==='number'))){box.hidden=true;return;}
 const label=document.createElement('span');label.textContent=tr('Usar resultado como');box.append(label);
 for(const [key,name] of targets){const b=document.createElement('button');b.type='button';b.className='mini-button';b.textContent=name;b.title=tr(`Copiar o resultado para o campo ${name}`);
  b.addEventListener('click',()=>{const text=exactInput??(kind==='matrix'?value.map(r=>r.map(serialize).join(', ')).join('; '):value.map(serialize).join(', '));const input=$(`data-${key}`);if(!input)return;input.value=text;state.values[state.mode]={...(state.values[state.mode]||{}),[key]:text};toast(`Resultado copiado para ${name}`);});box.append(b);}
 box.hidden=false;}
function exactElement(text,value){
 if(Array.isArray(value)||text.includes('=')||text.includes('\n')){const pre=document.createElement('pre');pre.className='result-block exact-block';pre.textContent=text;pre.dataset.exact=text;return pre;}
 const container=document.createElement('div');container.className='result-exact';container.dataset.exact=text;
 const ns='http://www.w3.org/1998/Math/MathML';
 const element=(tag,content)=>{const node=document.createElementNS(ns,tag);if(content!==undefined)node.textContent=content;return node;};
 const row=source=>{
  let depth=0,slash=-1;for(let i=0;i<source.length;i++){if(source[i]==='(')depth++;else if(source[i]===')')depth--;else if(source[i]==='/'&&depth===0){slash=i;break;}}
  if(slash>=0){const fraction=element('mfrac');fraction.append(row(source.slice(0,slash)),row(source.slice(slash+1)));return fraction;}
  const group=element('mrow'),tokens=source.match(/\d+|√|[^\s]/g)||[];
  for(let i=0;i<tokens.length;i++){const token=tokens[i];if(token==='√'&&/^\d+$/.test(tokens[i+1]||'')){const root=element('msqrt');root.append(element('mn',tokens[++i]));group.append(root);}else group.append(element(/^\d+$/.test(token)?'mn':'mo',token==='-'?'−':token));}
  return group;
 };
 const math=element('math');math.setAttribute('aria-label',text);math.append(row(text));container.append(math);return container;
}
function renderStages(stages,root){
 const details=document.createElement('details');details.className='learning-stages';details.open=true;
 const summary=document.createElement('summary');summary.textContent=tr('Resolução passo a passo');details.append(summary);
 const list=document.createElement('ol');list.className='stage-list';
 for(const stage of stages){const item=document.createElement('li'),text=document.createElement('p');text.textContent=tr(stage.description);item.append(text);
  if(stage.matrix){const pre=document.createElement('pre');pre.className='result-block';pre.textContent=stage.matrix.map(row=>'[ '+(stage.split?row.slice(0,stage.split).join('    ')+'  |  '+row.slice(stage.split).join('    '):stage.augmented===false?row.join('    '):row.slice(0,-1).join('    ')+'  |  '+row.at(-1))+' ]').join('\n');item.append(pre);}
  list.append(item);
 }
 details.append(list);root.append(details);
}
function renderResult(operation,out){$('result-title').textContent=tr(operation.name);const root=$('result-content');root.className='';root.replaceChildren();
 if(out.exactElements){const kind=document.createElement('p');kind.className='result-summary';kind.textContent=(isEnglish?[out.value.orientacao,out.value.tipo]:[out.value.tipo,out.value.orientacao]).filter(Boolean).map(tr).join(' ');root.append(kind);const label=document.createElement('div');label.className='result-label';label.textContent=tr('Elementos exatos');root.append(label,resultElement(out.exactElements));const details=document.createElement('details');details.className='learning-stages';const summary=document.createElement('summary');summary.textContent=tr('Todos os elementos e aproximações decimais');details.append(summary,resultElement(out.value));root.append(details);}
 else if(out.exactText){const label=document.createElement('div');label.className='result-label';label.textContent=tr('Resultado exato');root.append(label,exactElement(tr(out.exactText),out.value));
  if(typeof out.value==='number'||Array.isArray(out.value)){const decimal=document.createElement('div');decimal.className='result-label';decimal.textContent=tr('Aproximação decimal');const result=resultElement(out.value);result.classList.add('result-approximation');root.append(decimal,result);}
 }else{root.append(resultElement(out.value));const exact=out.exact!==false&&!Object.hasOwn(out,'exactText')&&(typeof out.value==='number'||Array.isArray(out.value))?M.exactText(out.value):null;if(exact){const t=document.createElement('div');t.className='result-label';t.textContent=tr('Forma exata (reconhecida numericamente)');root.append(t,exactElement(exact,out.value));}}
 renderReuse(out.value,out.exactInput);if(out.note){const p=document.createElement('p');p.className='result-sub';p.textContent=tr(out.note);root.append(p);}
 if(out.factored){const label=document.createElement('div');label.className='result-label';label.textContent=tr('Forma com fator comum');const group=document.createElement('div');group.className='factored-matrix';const times=document.createElement('span');times.textContent='×';group.append(exactElement(out.factored.factor,0),times,resultElement(out.factored.entries));root.append(label,group);}
 if(out.stages?.length)renderStages(out.stages,root);
 let extraRoot=root;
 if(out.stages?.length&&out.extra){extraRoot=document.createElement('details');extraRoot.className='learning-stages';const summary=document.createElement('summary');summary.textContent=tr('Classificação e verificação');extraRoot.append(summary);root.append(extraRoot);}
 if(out.extra){for(const [key,val] of Object.entries(out.extra)){if(['normalizedDiscriminant','classification','roots','exactRoots','symbol'].includes(key)||val===null||val===undefined||Array.isArray(val)&&val.length===0)continue;const title=document.createElement('div');title.className='result-label';title.textContent=resultLabel(key);extraRoot.append(title);
  if(key==='steps'&&Array.isArray(val)){title.textContent=tr('Passo a passo');const list=document.createElement('ol');list.className='result-steps-list';val.slice(0,100).forEach(step=>{const li=document.createElement('li');li.textContent=tr(step);list.append(li);});extraRoot.append(list);}else extraRoot.append(resultElement(val,1));}}
 $('result-meta').hidden=false;$('result-meta').textContent=tr(out.metadata??(out.exactElements?'Cálculo local · elementos exatos · gráfico aproximado':out.exactText||out.exact?'Cálculo local · aritmética exata · decimal aproximado':'Cálculo local · dupla precisão · resultados aproximados'));$('copy-result').disabled=false;}
// Gráfico 2D e Gráfico 3D têm dimensão fixa: o seletor 2D/3D só aparece nos demais modos.
const fixedGraphView={graph2d:'2d',graph3d:'3d'};
function changeGraph(view){view=fixedGraphView[state.mode]??view;$('graph-switch').hidden=Boolean(fixedGraphView[state.mode]);state.graph=view;$('view-2d').classList.toggle('selected',view==='2d');$('view-3d').classList.toggle('selected',view==='3d');$('view-2d').setAttribute('aria-pressed',String(view==='2d'));$('view-3d').setAttribute('aria-pressed',String(view==='3d'));$('plot').toggleAttribute('hidden',view!=='2d');$('plot-3d').hidden=view!=='3d';$('visual-caption').textContent=tr(view==='2d'?`Plano coordenado ${(state.scene?.axisLabels??['x','y']).join('–')}`:'Espaço cartesiano x–y–z');$('graph-note').textContent=tr(view==='2d'?'Arraste para deslocar · roda do mouse para zoom.':'Arraste para girar · roda do mouse para zoom.');if(state.scene){if(view==='2d')drawPlot($('plot'),{...state.scene,view:state.plotView});else app3d.setScene(state.scene);}}
function renderGraph(){const visible=Boolean(state.scene);$('visual-card').hidden=!visible;if(visible)changeGraph(state.graph);}
function updateDisplay(){const expression=state.expression;$('calc-preview').textContent=expression||' ';$('calc-output').textContent=state.calcError||(!expression?formatDisplay(state.ans):expression.replace(/\*/g,'×').replace(/\//g,'÷'));const exact=$('calc-exact');exact.replaceChildren();exact.hidden=Boolean(expression||state.calcError||!state.ansExact);if(!exact.hidden)exact.append(exactElement(state.ansExact,0));}
function computeScalar(){try{const expr=state.expression||state.ansExactInput||String(state.ans),source=expr.replace(/\bans\b/g,`(${state.ansExactInput??state.ans})`).replace(/(\d),(\d)/g,'$1.$2'),r=evaluateAlgebra(source);if(typeof r.value!=='number')throw new M.GaalError('Informe uma expressão escalar.');state.ans=r.value;state.ansExact=r.exactText;state.ansExactInput=r.exactInput;state.expression='';state.calcError='';updateDisplay();}catch(err){state.calcError=tr('Erro');updateDisplay();$('calc-preview').textContent=tr(err.message);}}
function appendKey(text){state.calcError='';state.expression+=text;updateDisplay();}
function numAction(action){const val=()=>M.scalar(state.expression||String(state.ans),state.ans);try{switch(action){case 'equals':computeScalar();return;case 'clear':state.expression='';state.ans=0;state.ansExact=null;state.ansExactInput=null;state.calcError='';break;case 'clear-entry':state.expression='';state.calcError='';break;case 'backspace':state.expression=state.expression.slice(0,-1);state.calcError='';break;case 'square':state.expression=`(${state.expression||state.ansExactInput||state.ans})^2`;break;case 'square-root':state.expression=`sqrt(${state.expression||state.ansExactInput||state.ans})`;break;case 'reciprocal':state.expression=`1/(${state.expression||state.ansExactInput||state.ans})`;break;case 'toggle-sign':state.expression=`-(${state.expression||state.ansExactInput||state.ans})`;break;case 'memory-clear':state.memory=null;toast('Memória limpa');break;case 'memory-store':state.memory=val();toast('Guardado na memória');break;case 'recall':appendKey(String(state.memory??0));return;case 'memory-add':state.memory=(state.memory??0)+val();toast('Adicionado à memória');break;case 'memory-sub':state.memory=(state.memory??0)-val();toast('Subtraído da memória');break;default:return;}updateDisplay();}catch(err){toast(err.message);}}

$('keypad').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.input!==undefined)appendKey(b.dataset.input);else if(b.dataset.action)numAction(b.dataset.action);});
$('scientific-tools').addEventListener('click',e=>{const b=e.target.closest('button[data-input]');if(b)appendKey(b.dataset.input);});
$('calc-utility').addEventListener('click',e=>{const b=e.target.closest('button[data-action]');if(b)numAction(b.dataset.action);});
$('mode-nav').addEventListener('click',e=>{const b=e.target.closest('button[data-mode]');if(b)setMode(b.dataset.mode);});
$('calculate-button').addEventListener('click',calculate);
$('example-button').addEventListener('click',()=>{const mode=state.mode,operation=ops[mode]?.find(o=>o.id===state.selected[mode]),example=OPERATION_EXAMPLES[mode]?.[state.selected[mode]]??{};for(const [name,def] of Object.entries(fields[mode]||{}))$(`data-${name}`).value=example[name]??def.defaultValue;delete state.values[mode];updateOperations();calculate(false);toast(operation?`Exemplo de ${operation.name} carregado`:'Exemplo carregado');});
function resetResult(){state.lastResult=null;state.scene=null;$('result-title').textContent=tr('Pronto para calcular');const root=$('result-content');root.className='result-placeholder';const icon=document.createElement('div');icon.className='result-placeholder-icon';icon.textContent='=';const p=document.createElement('p');p.append(tr('Preencha os dados e pressione '));const strong=document.createElement('strong');strong.textContent=tr('Calcular');p.append(strong,'.');root.replaceChildren(icon,p);$('result-reuse').hidden=true;$('result-meta').hidden=true;$('copy-result').disabled=true;renderGraph();}
$('clear-inputs').addEventListener('click',()=>{const mode=state.mode,cleared={};for(const [name,def] of Object.entries(fields[mode]||{})){const control=$(`data-${name}`);if(!control)continue;const value=control.tagName==='SELECT'?def.defaultValue:'';control.value=value;cleared[name]=value;}state.values[mode]=cleared;updateOperations();resetResult();const first=[...$('input-fields').querySelectorAll('input,textarea')].find(control=>!control.disabled&&!control.closest('[hidden]'));first?.focus();toast('Dados de entrada limpos');});
$('copy-result').addEventListener('click',async()=>{const str=state.lastResult?(state.lastResult.exactInput??M.formatValue(state.lastResult.exactElements??state.lastResult.value)):'';try{await navigator.clipboard.writeText(str);toast('Resultado copiado');}catch{toast('Não foi possível copiar automaticamente');}});
$('view-2d').addEventListener('click',()=>changeGraph('2d'));$('view-3d').addEventListener('click',()=>changeGraph('3d'));
$('graph-reset').addEventListener('click',()=>{state.plotView={scale:1,offsetX:0,offsetY:0};app3d.reset();changeGraph(state.graph);});
const plot=$('plot');let drag=null;
plot.addEventListener('wheel',e=>{if(!state.scene)return;e.preventDefault();state.plotView.scale=Math.min(10,Math.max(.2,state.plotView.scale*(e.deltaY>0?.9:1.1)));drawPlot(plot,{...state.scene,view:state.plotView});},{passive:false});
plot.addEventListener('pointerdown',e=>{drag={id:e.pointerId,x:e.clientX,y:e.clientY};plot.setPointerCapture(e.pointerId);});
plot.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId||!state.scene)return;const w=plot.getBoundingClientRect().width||640;const span=4/state.plotView.scale;const d=(2*span*640/w)/640;state.plotView.offsetX-=(e.clientX-drag.x)*d;state.plotView.offsetY+=(e.clientY-drag.y)*d;drag.x=e.clientX;drag.y=e.clientY;drawPlot(plot,{...state.scene,view:state.plotView});});
for(const ev of ['pointerup','pointercancel'])plot.addEventListener(ev,()=>drag=null);
$('menu-toggle').addEventListener('click',()=>{if(matchMedia('(max-width:720px)').matches)$('sidebar').classList.remove('is-mobile-open');else $('app').classList.toggle('sidebar-collapsed');});
$('mobile-menu').addEventListener('click',()=>$('sidebar').classList.toggle('is-mobile-open'));
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;$('install-button').hidden=false;});
$('install-button').addEventListener('click',async()=>{if(!installPrompt)return;installPrompt.prompt();await installPrompt.userChoice;installPrompt=null;$('install-button').hidden=true;});
window.addEventListener('appinstalled',()=>{$('install-button').hidden=true;toast('Aplicativo instalado');});
document.addEventListener('keydown',e=>{
 if(state.mode==='graphical-analysis')return;
 const target=e.target;const typing=target instanceof HTMLInputElement||target instanceof HTMLTextAreaElement||target instanceof HTMLSelectElement||target.isContentEditable;
 if(typing){if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();calculate();}else if(e.key==='Enter'&&target instanceof HTMLInputElement){e.preventDefault();calculate();}return;}
 if(e.key==='Escape'){if(['standard','scientific'].includes(state.mode)){e.preventDefault();numAction('clear');}else if($('sidebar').classList.contains('is-mobile-open'))$('sidebar').classList.remove('is-mobile-open');return;}
 if(e.key==='Enter'){e.preventDefault();if(['standard','scientific'].includes(state.mode))computeScalar();else calculate();return;}
 if(['standard','scientific'].includes(state.mode)&&!e.ctrlKey&&!e.altKey&&!e.metaKey){const v=e.key;if(/^[\d.+\-*/^()%]$/.test(v)){e.preventDefault();appendKey(v);}else if(v==='Backspace'){e.preventDefault();numAction('backspace');}else if(v===','){e.preventDefault();appendKey('.');}else if(state.mode==='scientific'&&/^[a-zA-Z_]$/.test(v)){e.preventDefault();appendKey(v);}}
});
const operationSearchIndex=buildOperationSearchIndex(baseModes,ops,fields,(mode,id)=>studyInputKeys(mode,id)??formInputKeys(mode,id),tr);
mountOperationSearch($('operation-search'),operationSearchIndex,entry=>{
 if(entry.operation)state.selected[entry.mode]=entry.operation;
 setMode(entry.mode);$('gaal-view').scrollTop=0;
 const destination=entry.operation?document.querySelector(`[data-operation="${entry.operation}"]`):$('keypad').querySelector('button');
 destination?.focus({preventScroll:true});
});
translateDocument();
if(isEnglish){const decimalKey=$('keypad').querySelector('[data-input="."]');if(decimalKey)decimalKey.textContent='.';}
for(const button of document.querySelectorAll('[data-lang]'))button.setAttribute('aria-pressed',String(button.dataset.lang===lang));
// Tema: o botão alterna entre claro e escuro e salva a escolha; sem escolha, segue o sistema.
const themeToggle=$('theme-toggle');
function showTheme(){const dark=currentTheme()==='dark';themeToggle.setAttribute('aria-pressed',String(dark));themeToggle.title=tr(dark?'Usar tema claro':'Usar tema escuro');}
showTheme();followSystemTheme();
themeToggle.addEventListener('click',()=>setTheme(currentTheme()==='dark'?'light':'dark'));
document.addEventListener(THEME_EVENT,()=>{showTheme();if(state.scene)changeGraph(state.graph);});
$('app-version').textContent=`v${APP_VERSION}`;
$('lang-switch').addEventListener('click',event=>{
 const button=event.target.closest('[data-lang]');if(!button||button.dataset.lang===lang)return;
 try{sessionStorage.setItem('gaal-restore-v1',JSON.stringify({mode:state.mode,selected:state.selected,values:state.values}));}catch{}
 setLanguage(button.dataset.lang);location.reload();
});
let restored=null;
try{restored=JSON.parse(sessionStorage.getItem('gaal-restore-v1')||'null');sessionStorage.removeItem('gaal-restore-v1');}catch{}
const linkedMode=new URLSearchParams(location.search).get('mode');
if(restored&&baseModes[restored.mode]){Object.assign(state.selected,restored.selected);Object.assign(state.values,restored.values);setMode(restored.mode);}else setMode(baseModes[linkedMode]?linkedMode:'standard');
updateDisplay();
if('serviceWorker' in navigator&&location.protocol!=='file:')window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
