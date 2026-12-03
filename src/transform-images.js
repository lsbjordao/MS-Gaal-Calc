import * as M from './math.js';
import {evaluateAlgebra} from './algebra.js';

/** Lê um vetor 2D como duas células de texto (aceita frações e raízes). */
function cells(text,label){
 let body=String(text??'').trim();
 const wrapped=body.match(/^\((.*)\)$/s)||body.match(/^\[(.*)\]$/s);
 if(wrapped)body=wrapped[1];
 const parts=body.split(',').map(x=>x.trim()).filter(Boolean);
 if(parts.length!==2)throw new M.GaalError(`${label}: informe 2 componentes separados por vírgula, como 1, 0.`);
 for(const cell of parts){try{evaluateAlgebra(cell);}catch{throw new M.GaalError(`${label}: componente inválido "${cell}".`);}}
 return parts;
}

/** Texto exato das linhas de uma matriz devolvida pelo motor algébrico. */
const rowsOf=r=>r.exactText
 ?r.exactText.split('\n').map(line=>line.replace(/^\[\s*|\s*\]$/g,'').split(/\s{2,}/).map(x=>x.trim()))
 :r.value.map(row=>row.map(x=>M.fmt(x)));
const pair=(a,b)=>`(${a}, ${b})`;
const show=c=>pair(...c.map(x=>x.replace(/^sqrt\((.+)\)$/,'√$1')));

/**
 * Determina a matriz 2×2 M a partir das imagens de dois vetores não paralelos:
 * M·u₁ = w₁ e M·u₂ = w₂  ⇒  M·U = W  ⇒  M = W·U⁻¹,
 * onde U e W têm u₁, u₂ e w₁, w₂ como colunas. Se v for informado, calcula M·v.
 */
export function matrixFromImages(u1Text,w1Text,u2Text,w2Text,vText=''){
 const u1=cells(u1Text,'Vetor u₁'),w1=cells(w1Text,'Imagem M(u₁)'),u2=cells(u2Text,'Vetor u₂'),w2=cells(w2Text,'Imagem M(u₂)');
 const hasV=String(vText??'').trim()!=='';
 const v=hasV?cells(vText,'Vetor v'):null;
 const U=`${u1[0]}, ${u2[0]}; ${u1[1]}, ${u2[1]}`,W=`${w1[0]}, ${w2[0]}; ${w1[1]}, ${w2[1]}`;
 const det=evaluateAlgebra('det(A)',{A:U});
 if(Math.abs(det.value)<1e-12)throw new M.GaalError('u₁ e u₂ são paralelos (det = 0): as imagens não determinam uma única matriz. Use dois vetores não paralelos.');
 const matrix=evaluateAlgebra('B*inv(A)',{A:U,B:W});
 const uValues=evaluateAlgebra('A',{A:U}).value;
 const canonical=uValues[0][0]===1&&uValues[1][0]===0&&uValues[0][1]===0&&uValues[1][1]===1;
 const mRows=rowsOf(matrix);
 const typed=mRows.map(row=>row.join(', ')).join('; ');
 const steps=[];
 if(canonical){
  steps.push(`M(1, 0) = ${show(w1)} é a 1ª coluna de M.`);
  steps.push(`M(0, 1) = ${show(w2)} é a 2ª coluna de M.`);
 }else{
  steps.push(`Monte U com u₁ = ${show(u1)} e u₂ = ${show(u2)} como colunas, e W com as imagens M(u₁) = ${show(w1)} e M(u₂) = ${show(w2)} como colunas.`);
  steps.push(`det(U) = ${det.exactText??M.fmt(det.value)} ≠ 0: u₁ e u₂ não são paralelos, então M fica determinada.`);
  steps.push('M·U = W, logo M = W·U⁻¹.');
 }
 steps.push(`M = [ ${mRows[0].join('  ')} ] / [ ${mRows[1].join('  ')} ]. Para digitar por linhas: ${typed}.`);
 const result={matrix:matrix.value,matrixExactText:matrix.exactText,matrixInput:matrix.exactInput??typed,typed,canonical,steps,image:null,imageText:null,imageInput:null,coefficients:null};
 if(hasV){
  const V=`${v[0]}; ${v[1]}`;
  const image=evaluateAlgebra('B*inv(A)*C',{A:U,B:W,C:V});
  const img=rowsOf(image).map(row=>row[0]);
  if(canonical){
   steps.push(`v = ${show(v)} = ${v[0]}·(1, 0) + ${v[1]}·(0, 1).`);
   steps.push(`M·v = ${v[0]}·${show(w1)} + ${v[1]}·${show(w2)} = ${pair(...img)}.`);
  }else{
   const coef=rowsOf(evaluateAlgebra('inv(A)*C',{A:U,C:V})).map(row=>row[0]);
   result.coefficients=pair(...coef);
   steps.push(`Escreva v = ${show(v)} = α·u₁ + β·u₂: (α, β) = U⁻¹·v = ${pair(...coef)}.`);
   steps.push(`Por linearidade, M·v = α·M(u₁) + β·M(u₂) = ${pair(...img)}.`);
  }
  result.image=image.value.map(row=>row[0]);
  result.imageText=`[${img.join(', ')}]`;
  result.imageInput=image.exactInput?image.exactInput.replace(/;\s*/g,', '):result.image.join(', ');
 }
 return result;
}
