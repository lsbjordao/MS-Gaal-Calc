/** Índice das operações reais e busca local por nomes, campos e termos relacionados (PT e EN). */
const aliases={
 'standard/':'aritmetica contas soma subtracao multiplicacao divisao',
 'scientific/':'racionalizar racionalizacao racionalizado fracoes fracao raiz raizes radicais sqrt seno cosseno tangente logaritmo',
 'graphical-analysis/':'analise grafica funcoes equacoes implicitas plano cartesiano sliders parametros interativos tangencia intersecao',
 'vectors/norm':'modulo modulos comprimento tamanho norma',
 'vectors/unit':'versor unitario normalizar normalizacao',
 'vectors/dot':'produto escalar ortogonal ortogonais ortogonalidade perpendicular perpendicularidade',
 'vectors/cross':'produto vetorial normal perpendicular area',
 'vectors/classify':'ortogonais ortogonalidade perpendicular paralelos paralelismo colineares mesmo sentido opostos modulo modulos comprimento agudo obtuso reto',
 'vectors/angle':'angulo graus agudo obtuso reto perpendicular',
 'vectors/triple':'produto misto coplanares coplanaridade volume dependentes dependencia linear',
 'matrices/det':'det determinante singular invertivel inversivel',
 'matrices/inv':'inversa inversivel invertivel',
 'matrices/rref':'escalonar escalonamento gauss jordan pivos',
 'matrices/rank':'posto rank pivos independencia dependencia linear',
 'systems/solve':'solucao solucoes unica infinitas impossivel indeterminado determinado homogeneo SPD SPI SI variaveis livres',
 'systems/equations':'equacoes escritas sistema solucao solucoes SPD SPI SI',
 'systems/rrefsys':'escalonar escalonamento gauss jordan pivos',
 'systems/discuss':'parametro discussao sistema SPD SPI SI',
 'conics/completeSquare':'quadrado perfeito completar quadrados forma canonica vertice',
 'conics/metricRelations':'hiperbole elipse circunferencia parabola raio diametro foco diretriz parametro semieixo real imaginario maior menor semidistancia focal relacao notavel relacoes metricas excentricidade c2 a2 b2',
 'conics/analyze':'conica conicas elipse hiperbole parabola circunferencia centro vertice foco diretriz',
 'constraints/productDimensions':'tamanho ordem dimensao dimensoes multiplicacao produto linhas colunas',
 'spatial/lineUnknowns':'reta dois pontos vetor diretor incognitas ponto pertence coordenadas desconhecidas multiplo paralelo',
 'transform/identify':'identificar classificar rotacao reflexao simetria escala homotetia cisalhamento projecao angulo sentido horario anti-horario quadrado imagem',
 'constraints/expressionDeterminant':'determinante propriedades soma simetrica simetricas identidade simplificar transposta inversa',
 'parameters/norm':'modulo norma comprimento tamanho parametro vetor',
 'conics/tangentParameter':'tangente tangencia reta conica parabola circunferencia elipse hiperbole discriminante delta parametro',
 'parameters/interpretTriple':'coplanares coplanaridade mesmo plano dependentes independentes dependencia independencia linear volume produto misto zero LD LI',
 'parameters/vectorAxioms':'axioma axiomas espaco vetorial neutro inverso aditivo distributividade fechamento produto interno escalar',
 'parameters/directed':'mesma direcao mesmo sentido modulo comprimento paralelo',
 'spatial/lineEquation':'equacao reta simetrica parametrica ponto diretor',
 'spatial/distancePlane':'distancia origem plano perpendicular',
 'spatial/angle':'angulo retas graus menor agudo reto',
 'spatial/lineRelation':'retas paralelas coincidentes concorrentes reversas posicao relativa',
 'transform/apply':'transformacao linear imagem vetor T(x,y)',
 'transform/images':'matriz transformacao imagens base'
};
/**
 * Termos que vinham dos títulos, observações e enunciados do antigo banco de exercícios.
 * Ficam aqui como palavras-chave, sem os enunciados nem a numeração das questões.
 */
const exerciseTerms={
 'scientific/':'racionalizado racionalizar denominador conjugado',
 'vectors/vsub':'vetor AB extremidades origem pontos',
 'vectors/classify':'afirmar correto paralelos angulo agudo ortogonais mesmo modulo',
 'matrices/matmul':'multiplicacao matrizes produto',
 'matrices/expression':'expressao tres determinantes determinante inversa multiplicada escalar',
 'matrices/det':'determinante 2x2',
 'matrices/classify':'testar classificacao matriz alternativas simetrica antissimetrica',
 'matrices/inv':'inversa forma fator comum',
 'systems/solve':'forma escalonada linha zeros pivos incognitas escalonando contradicao',
 'systems/equations':'sistema escrito equacoes homogeneo possivel determinado ao mesmo tempo pontos criticos equacoes criticas classificar resolver 3x3 detectar impossivel',
 'transform/apply':'imagem vetor transformacao quanto vale',
 'constraints/complete':'matrizes letras propriedades simetrica triangular superior',
 'constraints/dimensions':'dimensoes transposta',
 'constraints/productDimensions':'produto matriz tamanho',
 'parameters/coplanar':'parametro coplanaridade coplanares',
 'parameters/angle':'parametro angulo vetores',
 'parameters/directed':'vetor modulo direcao combinacao mesma direcao sentido',
 'parameters/orthogonal':'parametro ortogonalidade ortogonais',
 'parameters/interpretTriple':'tres vetores ortogonais dois a dois modulo zero linearmente independentes mesmo plano',
 'parameters/vectorAxioms':'qual destas nao e axioma espaco vetorial',
 'conics/analyze':'centro raio circunferencia foco diretriz parabola hiperbole transladada',
 'conics/ellipseEquilateral':'excentricidade elipse equilatera',
 'conics/hyperbolaEquilateral':'excentricidade hiperbole equilatera',
 'conics/batch':'comparar cinco equacoes conicas',
 'conics/completeSquare':'completando quadrado',
 'conics/metricRelations':'analise metrica hiperbole semieixo real imaginario semidistancia focal relacao notavel excentricidade',
 'spatial/intersect':'intersecao reta plano parametrica posicao relativa',
 'spatial/angle':'menor angulo retas vetores diretores',
 'spatial/distancePlane':'distancia ponto plano satelite origem',
 'spatial/distanceLine':'distancia ponto reta',
 'spatial/linePoints':'formas reta dois pontos',
 'spatial/lineEquation':'ponto vetor diretor equacao simetrica',
 'spatial/planeRelation':'posicao relativa planos paralelos'
};
/** Termos em inglês para quem usa a interface em EN. */
const englishTerms={
 'standard/':'arithmetic basic sum add subtract multiply divide',
 'scientific/':'rationalize rationalization fraction root radical sqrt sine cosine tangent logarithm log',
 'graphical-analysis/':'graphical analysis graphing graph functions implicit equations sliders interactive parameters tangency intersection',
 'vectors/vadd':'add sum vectors','vectors/vsub':'subtract difference vector AB endpoints',
 'vectors/norm':'magnitude length size norm modulus',
 'vectors/unit':'unit vector normalize normalization versor',
 'vectors/dot':'dot product scalar product inner orthogonal perpendicular',
 'vectors/cross':'cross product vector product normal perpendicular area',
 'vectors/classify':'orthogonal perpendicular parallel collinear same direction opposite magnitude acute obtuse right angle',
 'vectors/angle':'angle degrees acute obtuse right',
 'vectors/proj':'projection project onto','vectors/distance':'distance between vectors',
 'vectors/triple':'triple product mixed product coplanar volume linearly dependent',
 'matrices/det':'determinant singular invertible','matrices/inv':'inverse invertible',
 'matrices/rref':'row reduce echelon gaussian elimination gauss jordan pivots rref',
 'matrices/rank':'rank pivots linear independence dependence',
 'matrices/matmul':'matrix multiplication product','matrices/transpose':'transpose','matrices/trace':'trace',
 'matrices/eigen':'eigenvalues eigenvalue characteristic','matrices/classify':'classify symmetric skew triangular orthogonal idempotent involutory diagonal identity',
 'matrices/expression':'expression determinants inverse scalar',
 'systems/solve':'solve solution unique infinite inconsistent consistent homogeneous free variables',
 'systems/equations':'equations written system solve homogeneous critical points inconsistent',
 'systems/rrefsys':'row reduce echelon gaussian elimination augmented',
 'systems/discuss':'parameter discuss discussion system','systems/cramer':'cramer rule determinants',
 'systems/lstsq':'least squares regression approximate',
 'geometry/midpoint':'midpoint middle','geometry/area':'triangle area','geometry/circle':'circle three points',
 'transform/apply':'linear transformation image vector','transform/images':'transformation matrix images basis',
 'transform/tdet':'area factor determinant','transform/teigen':'eigenvalues scaling',
 'conics/completeSquare':'complete the square perfect square vertex form',
 'conics/metricRelations':'hyperbola ellipse circle parabola radius diameter focus directrix semi axis major minor transverse conjugate focal distance eccentricity relation c2 a2 b2',
 'conics/analyze':'conic conics ellipse hyperbola parabola circle center vertex focus directrix eccentricity asymptotes',
 'conics/ellipseEquilateral':'equilateral ellipse eccentricity','conics/hyperbolaEquilateral':'equilateral rectangular hyperbola eccentricity',
 'conics/batch':'compare conic equations classify',
 'constraints/productDimensions':'size order dimensions product multiplication rows columns',
 'constraints/complete':'unknowns letters symmetric triangular properties',
 'spatial/lineUnknowns':'line two points direction vector unknowns point on line unknown coordinates multiple parallel',
 'transform/identify':'identify classify rotation reflection symmetry scaling dilation shear projection angle clockwise counterclockwise square image',
 'constraints/expressionDeterminant':'determinant properties sum symmetric identity simplify transpose inverse',
 'parameters/norm':'magnitude norm length parameter vector',
 'conics/tangentParameter':'tangent tangency line conic parabola circle ellipse hyperbola discriminant parameter',
 'parameters/interpretTriple':'coplanar same plane linearly dependent independent volume triple product zero',
 'parameters/vectorAxioms':'axiom axioms vector space identity inverse additive distributivity closure inner product',
 'parameters/directed':'same direction magnitude length parallel',
 'parameters/orthogonal':'orthogonality orthogonal perpendicular parameter','parameters/coplanar':'coplanarity coplanar parameter','parameters/angle':'angle parameter',
 'spatial/lineEquation':'line equation symmetric parametric point direction vector',
 'spatial/intersect':'intersection line plane','spatial/distancePlane':'distance point plane origin perpendicular',
 'spatial/distanceLine':'distance point line','spatial/angle':'angle between lines degrees smallest',
 'spatial/lineRelation':'lines parallel coincident intersecting skew relative position',
 'spatial/planeRelation':'planes relative position parallel','spatial/linePoints':'line two points',
 'spatial/circleLine':'line circle tangent secant'
};
const normalize=text=>String(text??'').normalize('NFKD').replace(/\p{M}/gu,'').toLocaleLowerCase('pt-BR').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const stopWords=new Set(['a','o','as','os','de','da','do','das','dos','e','em','no','na','nos','nas','um','uma','para','por','com','the','of','and','to','in','for','with','an','by']);
const matches=(text,term)=>term.length<=2?text.split(' ').includes(term):text.includes(term)||(term.endsWith('s')&&text.includes(term.slice(0,-1)));

export function buildOperationSearchIndex(modes,operations,fields={},keysFor=()=>null,translate=text=>text){
 const both=text=>{const translated=translate(text);return translated&&translated!==text?`${text} ${translated}`:text??'';};
 const entries=[];
 for(const [mode,[modeName,tag]] of Object.entries(modes)){
  const items=operations[mode]??[{id:null,name:modeName}];
  for(const operation of items){
   const key=`${mode}/${operation.id??''}`;
   const keys=keysFor(mode,operation.id)??Object.keys(fields[mode]??{});
   const fieldText=keys.flatMap(name=>{
    const field=fields[mode]?.[name];
    return field?[field.label,field.help,...(field.options??[]).map(option=>option[1])].filter(Boolean).map(both):[];
   }).join(' ');
   entries.push({mode,operation:operation.id,name:translate(operation.name),modeName:translate(modeName),
    nameText:normalize(both(operation.name)),categoryText:normalize(`${both(modeName)} ${tag?both(tag):''}`),
    keywordText:normalize(`${operation.tip??''} ${aliases[key]??''} ${englishTerms[key]??''}`),fieldText:normalize(fieldText),
    exerciseText:normalize(exerciseTerms[key]??'')});
  }
 }
 return entries;
}

export function searchOperations(index,query){
 const terms=[...new Set(normalize(query).split(' ').filter(term=>term&&!stopWords.has(term)))];
 if(!terms.length)return [];
 const phrase=terms.join(' '),ranked=[];
 for(const entry of index){
  const text=[entry.nameText,entry.categoryText,entry.keywordText,entry.fieldText,entry.exerciseText??''].join(' ');
  if(!terms.every(term=>matches(text,term)))continue;
  let score=entry.nameText===phrase?100:entry.nameText.startsWith(phrase)?70:entry.nameText.includes(phrase)?50:0;
  for(const term of terms)score+=(matches(entry.nameText,term)?12:0)+(matches(entry.keywordText,term)?6:0)+(matches(entry.exerciseText??'',term)?4:0)+(matches(entry.fieldText,term)?3:0)+(matches(entry.categoryText,term)?1:0);
  ranked.push({entry,score});
 }
 return ranked.sort((a,b)=>b.score-a.score).map(result=>result.entry);
}
