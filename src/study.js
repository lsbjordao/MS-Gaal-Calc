/** Configuração das ferramentas de estudo; recebe dados livres, sem gabaritos. */
import {analyzeConic,equilateralConic} from './conics.js';
import {completeSquare} from './completing-square.js';
import {conicMetricRelations,conicMetricInputKeys} from './conic-metrics.js';
import * as S from './spatial.js';
import {equationPolynomial} from './polynomial.js';
import {completeMatrices,solveVectorParameter,solveNormParameter,solveTangentParameter,directedCombination,solveDeterminantParameter,relateDeterminants} from './parameters.js';
import {inferProductDimensions,productDimensions} from './matrix-tools.js';
import {interpretTripleProduct,inspectVectorSpaceProperty,VECTOR_SPACE_PROPERTY_OPTIONS} from './vector-concepts.js';
import {determinantOfExpression} from './det-rules.js';
import {GaalError} from './math.js';
import {evaluateAlgebra} from './algebra.js';

const field=(label,defaultValue='',help='',wide=false)=>({label,defaultValue,help,wide});
const choice=(label,defaultValue,options)=>({label,defaultValue,options});
const operation=(id,name,keys,run)=>({id,name,keys,run});
const properties=[['symmetric','Simétrica'],['antisymmetric','Antissimétrica'],['upper','Triangular superior'],['lower','Triangular inferior'],['diagonal','Diagonal'],['none','Sem restrição']];

export function conicFromEquation(equation){
 const polynomial=equationPolynomial(equation,['x','y'],2);
 const coefficients=['2,0','1,1','0,2','1,0','0,1','0,0'].map(key=>polynomial.get(key)?.toExpression()??'0');
 const result=analyzeConic(coefficients);
 if(!polynomial.has('1,1')){
  const [A,,C,D,E,F]=coefficients,classification=result.extra.classification,elements={};
  const exact=expression=>expression.length<=4000?evaluateAlgebra(expression).exactText:null;
  const add=(name,expression)=>{const value=exact(expression);if(value!==null)elements[name]=value;};
  const pair=(x,y)=>{const xx=exact(x),yy=exact(y);return xx!==null&&yy!==null?`(${xx}, ${yy})`:null;};
  if(['circle','ellipse','hyperbola'].includes(classification)){
   const h=`-(${D})/(2*(${A}))`,k=`-(${E})/(2*(${C}))`,K=`((${D})^2/(4*(${A}))+(${E})^2/(4*(${C}))-(${F}))`;
   const center=pair(h,k);if(center)elements.Centro=center;
   if(classification==='circle')add('Raio',`sqrt(${K}/(${A}))`);
   else{
    const x2=`${K}/(${A})`,y2=`${K}/(${C})`,xValue=evaluateAlgebra(x2).value,yValue=evaluateAlgebra(y2).value;
    const horizontal=classification==='ellipse'?xValue>=yValue:xValue>0;
    const a2=horizontal?x2:y2,b2=classification==='ellipse'?(horizontal?y2:x2):`-(${horizontal?y2:x2})`;
    add(classification==='ellipse'?'Semieixo maior':'Semieixo real',`sqrt(${a2})`);
    add(classification==='ellipse'?'Semieixo menor':'Semieixo imaginário',`sqrt(${b2})`);
    add('Excentricidade',`sqrt(1${classification==='ellipse'?'-':'+'}(${b2})/(${a2}))`);
   }
  }else if(classification==='parabola'){
   const horizontal=!polynomial.has('2,0'),h=horizontal?`-((${F})-(${E})^2/(4*(${C})))/(${D})`:`-(${D})/(2*(${A}))`,k=horizontal?`-(${E})/(2*(${C}))`:`-((${F})-(${D})^2/(4*(${A})))/(${E})`,p=horizontal?`-(${D})/(4*(${C}))`:`-(${E})/(4*(${A}))`;
   const vertex=pair(h,k),focus=pair(horizontal?`(${h})+(${p})`:h,horizontal?k:`(${k})+(${p})`);
   if(vertex)elements.Vértice=vertex;if(focus)elements.Foco=focus;
   const directrix=exact(`(${horizontal?h:k})-(${p})`);if(directrix!==null)elements.Diretriz=`${horizontal?'x':'y'} = ${directrix}`;
   elements.Excentricidade='1';
  }
  if(Object.keys(elements).length)result.exactElements=elements;
 }
 return result;
}

function compareConics(text){
 const equations=String(text??'').split(/\n|;/).map(x=>x.trim()).filter(Boolean);
 if(!equations.length||equations.length>10)throw new GaalError('Informe de 1 a 10 equações, uma por linha.');
 const results=equations.map(conicFromEquation),value={},steps=[];
 results.forEach((result,i)=>{const label=String.fromCharCode(65+i);value[label]=result.value;steps.push(`${label}) ${equations[i]}`,...(result.extra?.steps??[]).map(step=>`${label}) ${step}`));});
 return {value,note:'Cada equação é classificada pelos próprios coeficientes, incluindo casos degenerados.',extra:{steps}};
}

export const STUDY_MODES={
 conics:{title:'Cônicas',tag:'Equações e elementos',fields:{
  equation:field('Equação da cônica','(x-4)^2+(y+2)^2=49','Use x e y. Aceita forma reduzida ou geral, frações, parênteses e termo xy. Para relações entre a, b, c e e, use Relações métricas das cônicas.',true),
  quadraticExpression:field('Expressão quadrática','x^2 - 6x','Ex.: x^2 - 6x ou 2x^2 + 8x + 5. Use somente x ou somente y; não inclua = nem um valor para a variável. Aceita frações e raízes.',true),
  metricType:choice('Tipo de cônica','hyperbola',[['hyperbola','Hipérbole'],['ellipse','Elipse'],['circle','Circunferência'],['parabola','Parábola']]),
  metricA:field('Semieixo a (opcional)','','Hipérbole: real. Elipse: maior. Deixe a e b vazios para consultar somente as relações.'),
  metricB:field('Semieixo b (opcional)','','Hipérbole: imaginário. Elipse: menor. Para calcular c e e, informe a e b positivos.'),
  metricRadius:field('Raio r (opcional)','','Medida positiva. Deixe vazio para consultar somente as relações da circunferência.'),
  metricP:field('Parâmetro p (opcional)','','Convenção y² = 4px ou x² = 4py. |p| é a distância foco–vértice. p pode ser negativo, mas não zero.'),
  tangentConic:field('Cônica','y^2=8x','Use x, y e, se quiser, o parâmetro.',true),
  tangentLine:field('Reta','y=x+k','Equação do 1º grau em x e y com o parâmetro, como y = x + k ou x − 4y + k = 0.',true),
  tangentSymbol:field('Parâmetro','k','Uma letra diferente de x e y.'),
  equations:field('Equações para comparar','2x^2+2y^2-4xy-4y+10=0\nx^2+y^2-5x+4y+10=0\n2x^2+y^2-5x+4y+10=0\n2x^2+y^2+xy-5x+4y+10=0\n2x^2-y^2-4xy-5x+4y+10=0','Uma equação por linha; no máximo 10.',true)
 },operations:[
  operation('analyze','Analisar equação',['equation'],raw=>conicFromEquation(raw.equation)),
  operation('completeSquare','Completar quadrado',['quadraticExpression'],raw=>completeSquare(raw.quadraticExpression)),
  {...operation('metricRelations','Relações métricas das cônicas',['metricType','metricA','metricB','metricRadius','metricP'],raw=>conicMetricRelations(raw.metricType,raw.metricA,raw.metricB,{radius:raw.metricRadius,p:raw.metricP})),inputKeys:raw=>conicMetricInputKeys(raw.metricType)},
  operation('tangentParameter','Parâmetro: reta tangente',['tangentConic','tangentLine','tangentSymbol'],raw=>solveTangentParameter(raw.tangentConic,raw.tangentLine,String(raw.tangentSymbol??'').trim()||'k')),
  operation('batch','Comparar equações',['equations'],raw=>compareConics(raw.equations)),
  operation('ellipseEquilateral','Elipse equilátera',[],()=>equilateralConic('ellipse')),
  operation('hyperbolaEquilateral','Hipérbole equilátera',[],()=>equilateralConic('hyperbola'))
 ]},
 constraints:{title:'Matrizes com condições',tag:'Incógnitas e dimensões',fields:{
  a:field('Matriz A com incógnitas','1,a,b;2,2,c;3,2,1','Letras representam valores desconhecidos; separe as linhas por ponto e vírgula.',true),
  propertyA:choice('Condição de A','symmetric',properties),
  b:field('Matriz B com incógnitas','2,1,2;d,1,1;e,f,1','As incógnitas podem ser determinadas pelas condições das duas matrizes.',true),
  propertyB:choice('Condição de B','upper',properties),
  expression:field('Expressão a calcular','2*transpose(A+B)','Ex.: 2*transpose(A+B), det(A) ou A*B.',true),
  nRows:field('Linhas de N','3'),nCols:field('Colunas de N','2'),pCols:field('Colunas de Pᵀ','7','Considera P = M Nᵀ.'),
  aRows:field('Linhas de A','2','Inteiro positivo; não é necessário preencher a matriz.'),
  aCols:field('Colunas de A','3'),
  bRows:field('Linhas de B','3','Para A × B existir, deve ser igual ao número de colunas de A.'),
  bCols:field('Colunas de B','5'),
  detMatrix:field('Matriz com parâmetro','k, 2; 3, 6','Matriz 2×2 ou 3×3; o parâmetro pode aparecer em várias posições.',true),
  detSymbol:field('Parâmetro','k','Uma letra, como k ou m.'),
  detTarget:field('Valor do determinante','0','0 = sem inversa: a matriz achata o plano (ou o espaço).'),
  knownMatrix:field('Matriz conhecida','a, b; c, d','Com letras, como no enunciado; 2×2 ou 3×3.',true),
  knownDet:field('Determinante conhecido','5','Valor dado no enunciado.'),
  targetMatrix:field('Matriz pedida','c, d; 3a, 3b','Mesmas letras, mesma ordem da conhecida.',true),
  exprOrder:field('Ordem das matrizes (n)','3','Matrizes n × n; define o fator kⁿ dos escalares.'),
  exprDetA:field('det A','2','Aceita frações e raízes.'),
  exprDetB:field('det B','-3','Deixe vazio se não usar B.'),
  exprDetC:field('det C','','Deixe vazio se não usar C.'),
  exprSymmetric:field('Matrizes simétricas (opcional)','','Ex.: A ou A, B. Para essas matrizes, Aᵀ = A ao simplificar somas.'),
  exprDet:field('Expressão','2*transpose(A)*B','Use A, B, C, I (identidade), números, +, −, *, /, ^, transpose(), inv(). Aceita também Aᵀ, A^T, A^-1 e det(...). Somas são simplificadas antes do determinante.',true)
 },operations:[
  operation('complete','Determinar letras e calcular',['a','propertyA','b','propertyB','expression'],r=>completeMatrices(r.a,r.propertyA,r.b,r.propertyB,r.expression)),
  operation('productDimensions','Dimensões de um produto',['aRows','aCols','bRows','bCols'],r=>productDimensions(r.aRows,r.aCols,r.bRows,r.bCols)),
  operation('dimensions','Dimensões de M em M Nᵀ',['nRows','nCols','pCols'],r=>inferProductDimensions(r.nRows,r.nCols,r.pCols)),
  operation('determinant','Parâmetro pelo determinante',['detMatrix','detSymbol','detTarget'],r=>solveDeterminantParameter(r.detMatrix,r.detSymbol,r.detTarget)),
  operation('relatedDeterminant','Determinante a partir de outro',['knownMatrix','knownDet','targetMatrix'],r=>relateDeterminants(r.knownMatrix,r.knownDet,r.targetMatrix)),
  operation('expressionDeterminant','Determinante de expressão',['exprOrder','exprDetA','exprDetB','exprDetC','exprSymmetric','exprDet'],r=>determinantOfExpression(r.exprOrder,{A:r.exprDetA,B:r.exprDetB,C:r.exprDetC},r.exprDet,r.exprSymmetric))
 ]},
 parameters:{title:'Vetores com condições',tag:'Parâmetros e construção',fields:{
  u:field('Vetor u','3,4,-5','Aceita componentes com o parâmetro escolhido.',true),
  v:field('Vetor v','5k+2,1,7-k','Use, por exemplo, k ou p como incógnita.',true),
  w:field('Vetor w','2,2,-1','Usado na condição de coplanaridade.',true),
  symbol:field('Parâmetro','k','Uma letra, como k ou p.'),angle:field('Ângulo desejado (graus)','45'),
  normOffset:field('Acréscimo c em ‖u‖ = ‖v‖ + c','2','Pode ser negativo. Sem v, a condição é ‖u‖ = c.'),
  direction:field('Direção do vetor v','1,1,1','Vetor não nulo paralelo ao vetor procurado.',true),
  magnitude:field('Módulo de v','4*sqrt(3)'),
  sign:choice('Sinal da componente z de v','positive',[['positive','Positiva'],['negative','Negativa']]),
  alpha:field('Coeficiente de u','3'),beta:field('Coeficiente de v','2'),
  tripleCondition:choice('Condição do produto misto [u, v, w]','zero',[['zero','Igual a zero: [u, v, w] = 0'],['nonzero','Diferente de zero: [u, v, w] ≠ 0']]),
  vectorProperty:choice('Afirmação sobre espaço vetorial','additiveIdentity',VECTOR_SPACE_PROPERTY_OPTIONS)
 },operations:[
  operation('orthogonal','Parâmetro: ortogonalidade',['u','v','symbol'],r=>solveVectorParameter('orthogonal',r.u,r.v,'','',r.symbol)),
  operation('coplanar','Parâmetro: coplanaridade',['u','v','w','symbol'],r=>solveVectorParameter('coplanar',r.u,r.v,r.w,'',r.symbol)),
  operation('angle','Parâmetro: ângulo',['u','v','symbol','angle'],r=>solveVectorParameter('angle',r.u,r.v,'',r.angle,r.symbol)),
  operation('norm','Parâmetro: módulo',['u','v','symbol','normOffset'],r=>solveNormParameter(r.u,r.v,r.normOffset,r.symbol)),
  operation('directed','Vetor por direção e módulo',['u','direction','magnitude','sign','alpha','beta'],r=>directedCombination(r.u,r.direction,r.magnitude,r.sign,r.alpha,r.beta)),
  operation('interpretTriple','Interpretar produto misto',['tripleCondition'],r=>interpretTripleProduct(r.tripleCondition)),
  operation('vectorAxioms','Axiomas de espaço vetorial',['vectorProperty'],r=>inspectVectorSpaceProperty(r.vectorProperty))
 ]},
 spatial:{title:'Retas e planos',tag:'Interseções, distâncias e posições',fields:{
  lineEquation:field('Equação da reta','(x-1)/2 = (y+3)/(-1) = z/4','Simétrica: (x-1)/2 = (y+3)/(-1) = z/4. Paramétrica: (t, t, 0) ou x=1+2t; y=-3-t; z=4t. Use t como parâmetro e ponto para decimais.',true),
  point:field('Ponto P / ponto da reta','1,2,5','Coordenadas x,y ou x,y,z, conforme a operação.',true),
  point2:field('Ponto Q / ponto da segunda reta','0,0,1', '',true),
  direction:field('Vetor diretor da reta r','1,-2,-3','Na forma P + t·v, informe v aqui.',true),
  direction2:field('Vetor diretor da reta s','-2,1,1','Para comparar duas retas.',true),
  plane:field('Plano π: coeficientes a,b,c,d','2,-1,1,-3','Representa ax + by + cz + d = 0.',true),
  plane2:field('Plano σ: coeficientes a,b,c,d','1,-1/2,1/2,-9','Representa ax + by + cz + d = 0.',true),
  center:field('Centro da circunferência','0,0','Coordenadas 2D.',true),radius:field('Raio','1'),
  line:field('Reta 2D: coeficientes a,b,c','1,0,-1','Representa ax + by + c = 0.',true),
  directionPattern:field('Vetor diretor com incógnitas','4, a, b','Cada componente é um número ou uma letra. Deixe vazio se não houver.',true),
  pointPattern:field('Ponto da reta com incógnitas','6, t, p','Cada coordenada é um número ou uma letra. Deixe vazio se não houver.',true),
  unknownExpression:field('Calcular com as incógnitas (opcional)','a+b+t+p','Ex.: a+b+t+p ou a*b.')
 },operations:[
  operation('lineEquation','Ponto e vetor diretor pela equação da reta',['lineEquation'],r=>S.lineFromEquation(r.lineEquation)),
  operation('intersect','Interseção reta–plano',['point','direction','plane'],r=>S.intersectLinePlane(r.point,r.direction,r.plane)),
  operation('distancePlane','Distância ponto–plano',['point','plane'],r=>S.distancePointPlane(r.point,r.plane)),
  operation('distanceLine','Distância ponto–reta',['point','point2','direction'],r=>S.distancePointLine(r.point,r.point2,r.direction)),
  operation('angle','Ângulo entre retas',['direction','direction2'],r=>S.angleLines(r.direction,r.direction2)),
  operation('lineRelation','Posição de duas retas',['point','direction','point2','direction2'],r=>S.relateLines(r.point,r.direction,r.point2,r.direction2)),
  operation('planeRelation','Posição de dois planos',['plane','plane2'],r=>S.relatePlanes(r.plane,r.plane2)),
  operation('linePoints','Reta por dois pontos',['point','point2'],r=>S.lineThroughPoints(r.point,r.point2)),
  operation('lineUnknowns','Reta por dois pontos: incógnitas',['point','point2','directionPattern','pointPattern','unknownExpression'],r=>S.lineWithUnknowns(r.point,r.point2,r.directionPattern,r.pointPattern,r.unknownExpression)),
  operation('circleLine','Reta e circunferência',['center','radius','line'],r=>S.relateLineCircle(r.center,r.radius,r.line))
 ]}
};

export function studyInputKeys(mode,operationId,raw){
 const operation=STUDY_MODES[mode]?.operations.find(operation=>operation.id===operationId);
 return raw&&operation?.inputKeys?operation.inputKeys(raw):operation?.keys;
}
