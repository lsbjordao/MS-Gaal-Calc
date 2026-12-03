import test from 'node:test';
import assert from 'node:assert/strict';
import {buildOperationSearchIndex,searchOperations} from '../src/operation-search.js';
import {STUDY_MODES,studyInputKeys} from '../src/study.js';
import {formInputKeys} from '../src/inputs.js';

const modes={vectors:['Vetores','R² e R³'],matrices:['Matrizes','Álgebra linear'],systems:['Sistemas lineares','Soluções'],scientific:['Científica','Expressões'],...Object.fromEntries(Object.entries(STUDY_MODES).map(([mode,c])=>[mode,[c.title,c.tag]]))};
const operations={vectors:[{id:'norm',name:'Norma de u'},{id:'dot',name:'Produto escalar'},{id:'classify',name:'Classificar vetores'},{id:'vsub',name:'Subtração u − v'}],matrices:[{id:'det',name:'Determinante'},{id:'classify',name:'Classificar matriz'}],systems:[{id:'solve',name:'Resolver Ax = b'},{id:'equations',name:'Resolver equações escritas'}],...Object.fromEntries(Object.entries(STUDY_MODES).map(([mode,c])=>[mode,c.operations]))};
const fields={vectors:{a:{label:'Vetor u',help:'Componentes em coordenadas cartesianas'},b:{label:'Vetor v'},c:{label:'Vetor w',help:'extraterrestre'}},...Object.fromEntries(Object.entries(STUDY_MODES).map(([mode,c])=>[mode,c.fields]))};
const keysFor=(mode,id)=>studyInputKeys(mode,id)??formInputKeys(mode,id);
const index=()=>buildOperationSearchIndex(modes,operations,fields,keysFor);
const ids=results=>results.map(r=>`${r.mode}/${r.operation}`);

const fakeEnglish={'Norma de u':'Norm of u','Produto escalar':'Dot product','Determinante':'Determinant','Vetores':'Vectors'};
const translate=text=>fakeEnglish[text]??text;

test('palavras-chave dos antigos exercícios levam à operação correta',()=>{
 const data=index();
 assert.deepEqual(ids(searchOperations(data,'satelite')),['spatial/distancePlane']);
 assert.equal(ids(searchOperations(data,'pontos criticos'))[0],'systems/equations');
 assert.equal(ids(searchOperations(data,'homogeneo ao mesmo tempo determinado'))[0],'systems/equations');
 for(const [query,want] of [
  ['completando o quadrado','conics/completeSquare'],
  ['qual destas nao e um axioma de espaco vetorial','parameters/vectorAxioms'],
  ['vetor AB','vectors/vsub'],
  ['racionalizado','scientific/null']
 ])assert.equal(ids(searchOperations(data,query))[0],want,query);
});

test('busca aceita termos em inglês e exibe nomes traduzidos',()=>{
 const data=buildOperationSearchIndex(modes,operations,fields,keysFor,translate);
 for(const [query,want] of [['determinant','matrices/det'],['dot product','vectors/dot'],['magnitude','vectors/norm'],['complete the square','conics/completeSquare'],['semi axis focal distance','conics/metricRelations']]){
  assert.equal(ids(searchOperations(data,query))[0],want,query);
 }
 const det=searchOperations(data,'determinante')[0];
 assert.equal(det.name,'Determinant');
 assert.equal(searchOperations(data,'norma')[0].modeName,'Vectors');
});

test('busca normaliza acentos, caixa e palavras de ligação',()=>{
 const results=searchOperations(index(),'  COMPLETAR o QUADRADO em CÔNICAS ');
 assert.equal(ids(results)[0],'conics/completeSquare');
 assert.ok(ids(searchOperations(index(),'dimensoes produto')).includes('constraints/productDimensions'));
});

test('nome exato tem precedência sobre menções em outras operações',()=>{
 assert.equal(ids(searchOperations(index(),'determinante'))[0],'matrices/det');
 assert.equal(ids(searchOperations(index(),'produto escalar'))[0],'vectors/dot');
});

test('palavras relacionadas encontram operações e o modo científico',()=>{
 for(const [query,id] of [['ortogonais','vectors/classify'],['modulo','vectors/norm'],['racionalizar','scientific/null'],['coplanares','parameters/interpretTriple'],['axiomas','parameters/vectorAxioms']]){
  assert.ok(ids(searchOperations(index(),query)).includes(id),query);
 }
});

test('relação c²=a²+b² e o enunciado métrico da hipérbole encontram a consulta',()=>{
 const data=index();
 for(const query of ['c²=a²+b²','semieixo real semieixo imaginario semidistancia focal','analise metrica hiperbole']){
  assert.equal(ids(searchOperations(data,query))[0],'conics/metricRelations',query);
 }
});

test('busca considera ajuda dos campos e opções mas ignora campos não utilizados',()=>{
 assert.ok(ids(searchOperations(index(),'cartesianas')).includes('vectors/norm'));
 assert.equal(searchOperations(index(),'extraterrestre').length,0);
 assert.ok(ids(searchOperations(index(),'inverso aditivo')).includes('parameters/vectorAxioms'));
});

test('todas as palavras significativas são necessárias e siglas curtas não usam substring',()=>{
 assert.equal(searchOperations(index(),'quadrado extraterrestre').length,0);
 assert.equal(ids(searchOperations(index(),'SI'))[0],'systems/solve');
 assert.ok(!ids(searchOperations(index(),'SI')).includes('constraints/complete'));
 assert.deepEqual(searchOperations(index(),''),[]);
 assert.deepEqual(searchOperations(index(),'  '),[]);
 assert.deepEqual(searchOperations(index(),'xyzsemresultado'),[]);
});

test('catálogo dinâmico inclui novas operações sem executá-las',()=>{
 const expanded={...operations,vectors:[...operations.vectors,{id:'new',name:'Operação recém chegada',run:()=>{throw Error('Não deve executar');}}]};
 const data=buildOperationSearchIndex(modes,expanded,fields,keysFor);
 assert.equal(ids(searchOperations(data,'recem chegada'))[0],'vectors/new');
 for(const [mode,ops] of Object.entries(expanded))for(const op of ops)assert.ok(data.some(entry=>entry.mode===mode&&entry.operation===op.id));
});
