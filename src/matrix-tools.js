import {evaluateAlgebra} from './algebra.js';
import {GaalError} from './math.js';

function readDimensions(inputs){
 const dimensions=inputs.map(input=>evaluateAlgebra(input).value);
 if(dimensions.some(n=>!Number.isSafeInteger(n)||n<1||n>100000))throw new GaalError('As dimensões devem ser inteiros positivos de até 100000.');
 return dimensions;
}

export function productDimensions(aRows,aCols,bRows,bCols){
 const [m,n,p,q]=readDimensions([aRows,aCols,bRows,bCols]),exists=n===p;
 const result=exists?`${m} × ${q}`:'O produto não existe';
 return {value:{A:`${m} × ${n}`,B:`${p} × ${q}`,'A × B':result},
  note:exists?'O produto existe. O resultado tem as linhas de A e as colunas de B.':'O produto não existe: o número de colunas de A difere do número de linhas de B.',
  extra:{steps:[
   `A tem ${m} linha(s) e ${n} coluna(s); B tem ${p} linha(s) e ${q} coluna(s).`,
   `Comparamos as dimensões internas: colunas de A e linhas de B. ${exists?`${n} = ${p}`:`${n} ≠ ${p}`}.`,
   exists?`As dimensões internas coincidem. Conservamos as externas: ${m} linha(s) de A e ${q} coluna(s) de B. Portanto, A × B tem tamanho ${result}.`:'As dimensões internas não coincidem; a multiplicação A × B não está definida.'
  ]}};
}

export function inferProductDimensions(nRows,nCols,pTransposeCols){
 const [rows,cols,resultRows]=readDimensions([nRows,nCols,pTransposeCols]);
 return {value:{M:`${resultRows} × ${cols}`,N:`${rows} × ${cols}`,'Nᵀ':`${cols} × ${rows}`,P:`${resultRows} × ${rows}`,'Pᵀ':`${rows} × ${resultRows}`},note:'Para P = M Nᵀ, igualamos as dimensões internas do produto.',extra:{steps:[
  `N tem ${rows} linhas e ${cols} colunas; logo Nᵀ tem ${cols} linhas e ${rows} colunas.`,
  `Em M Nᵀ, o número de colunas de M deve ser ${cols}, igual ao número de linhas de Nᵀ.`,
  `Pᵀ tem ${resultRows} colunas; portanto P tem ${resultRows} linhas. O produto conserva o número de linhas de M.`,
  `Assim, M tem dimensão ${resultRows} × ${cols}.`
 ]}};
}
