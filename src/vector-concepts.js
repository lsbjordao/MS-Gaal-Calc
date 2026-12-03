/** Consultas conceituais: condições dadas e propriedades de espaços vetoriais. */
import {GaalError} from './math.js';

const properties={
 additionClosure:{formula:'u + v ∈ V',name:'Fechamento da soma',explanation:'A soma de quaisquer dois vetores de V deve continuar em V.'},
 scalarClosure:{formula:'ku ∈ V',name:'Fechamento da multiplicação por escalar',explanation:'Multiplicar um vetor de V por um escalar do corpo deve produzir outro vetor de V.'},
 additiveAssociativity:{formula:'(u + v) + w = u + (v + w)',name:'Associatividade da soma',explanation:'Mudar o agrupamento das parcelas não altera a soma dos vetores.'},
 additiveCommutativity:{formula:'u + v = v + u',name:'Comutatividade da soma',explanation:'A ordem dos vetores não altera a soma.'},
 additiveIdentity:{formula:'u + 0 = u',name:'Elemento neutro da soma',explanation:'Existe um vetor zero em V que, somado a qualquer vetor u, mantém u.'},
 additiveInverse:{formula:'u + (−u) = 0',name:'Inverso aditivo',explanation:'Para cada vetor u existe em V um vetor −u cuja soma com u é o vetor zero.'},
 vectorDistributivity:{formula:'k(u + v) = ku + kv',name:'Distributividade sobre a soma de vetores',explanation:'Multiplicar uma soma de vetores por um escalar equivale a multiplicar cada parcela e somar.'},
 scalarDistributivity:{formula:'(k + ℓ)u = ku + ℓu',name:'Distributividade sobre a soma de escalares',explanation:'Uma soma de escalares multiplicando u pode ser distribuída em duas parcelas.'},
 scalarCompatibility:{formula:'k(ℓu) = (kℓ)u',name:'Compatibilidade da multiplicação por escalares',explanation:'Multiplicar sucessivamente por dois escalares equivale a multiplicar pelo produto deles.'},
 scalarIdentity:{formula:'1u = u',name:'Identidade da multiplicação por escalar',explanation:'O escalar 1 mantém qualquer vetor u.'},
 innerProduct:{formula:'Existe um produto escalar u · v',name:'Produto interno: estrutura adicional',explanation:'A existência de produto escalar entre vetores não é um axioma de espaço vetorial; é uma estrutura adicional.'}
};

export const VECTOR_SPACE_PROPERTY_OPTIONS=Object.entries(properties).map(([id,p])=>[id,p.formula]);

export function inspectVectorSpaceProperty(id){
 if(!Object.hasOwn(properties,id))throw new GaalError('Selecione uma das propriedades de espaço vetorial disponíveis.');
 const p=properties[id],axiom=id!=='innerProduct';
 return {value:{'Afirmação':p.formula,'É axioma de espaço vetorial':axiom?'Sim':'Não','Propriedade':p.name},
  note:p.explanation,metadata:'Propriedades usuais de espaços vetoriais',extra:{steps:[
   'Um espaço vetorial tem soma de vetores e multiplicação de vetor por escalar, obedecendo às propriedades fundamentais.',
   p.explanation,
   axiom?'A propriedade deve valer para todos os vetores e escalares envolvidos. Na notação, 0 é o vetor zero; k e ℓ são escalares.':'Em ku, k é um número e o resultado é um vetor. Em u · v, os dois argumentos são vetores e o resultado é um escalar. São operações diferentes.',
   axiom?'Esta consulta identifica uma propriedade da definição; verificar um conjunto com operações específicas exige conferir todas as propriedades.':'Quando se acrescenta um produto interno com suas próprias propriedades, obtém-se um espaço com produto interno.'
  ]}};
}

export function interpretTripleProduct(condition){
 if(!['zero','nonzero'].includes(condition))throw new GaalError('Selecione produto misto igual a zero ou diferente de zero.');
 const zero=condition==='zero';
 return {value:{
  'Condição informada':zero?'[u, v, w] = 0':'[u, v, w] ≠ 0',
  'Estão no mesmo plano':zero?'Sim':'Não',
  'São linearmente independentes':zero?'Não':'Sim',
  'Volume do paralelepípedo':zero?'Zero':'Diferente de zero',
  'São ortogonais dois a dois':'Não se pode concluir',
  'Todos têm módulo zero':zero?'Não se pode concluir':'Não: nenhum deles é nulo'
 },note:zero?'Os três vetores são coplanares e linearmente dependentes.':'Os três vetores não são coplanares e são linearmente independentes.',
  metadata:'Produto misto de três vetores em ℝ³',extra:{steps:[
   'Para u, v e w em ℝ³, o produto misto é [u, v, w] = u · (v × w), igual ao determinante formado pelos três vetores.',
   zero?'Determinante zero implica vetores linearmente dependentes: existe uma combinação não trivial αu + βv + γw = 0. Eles pertencem a um mesmo plano que passa pela origem.':'Determinante diferente de zero implica vetores linearmente independentes: eles geram ℝ³ e não cabem em um mesmo plano pela origem.',
   zero?'O volume é |[u, v, w]| = 0: o paralelepípedo está achatado. Isso não exige que os vetores tenham módulo zero.':'O volume é |[u, v, w]| > 0. Nenhum dos três vetores pode ser nulo.',
   'Ortogonalidade dois a dois exige u · v = 0, u · w = 0 e v · w = 0. A condição sobre o produto misto, sozinha, não determina esses três produtos escalares.'
  ]}};
}
