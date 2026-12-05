import * as M from './math.js';
import {evaluateAlgebra} from './algebra.js';

export function formInputKeys(mode,operation){
 if((mode==='graph2d'||mode==='graph3d')&&operation==='line')return ['a','b'];
 if(mode==='geometry')return ['distance','midpoint','line'].includes(operation)?['a','b']:['a','b','c'];
 if(mode==='vectors')return ['norm','unit'].includes(operation)?['a']:operation==='triple'?['a','b','c']:['a','b'];
 if(mode==='matrices')return operation==='expression'?['a','b','c','expression']
  : ['matadd','matsub','matmul'].includes(operation)?['a','b']
  : ['scale','power'].includes(operation)?['a','k']:['a'];
 if(mode==='systems')return operation==='rankcoef'?['a']:['equations','cramer'].includes(operation)?['equations']:operation==='discuss'?['paramEquations','parameter']:['a','b'];
 if(mode==='transform')return operation==='images'?['u1','w1','u2','w2','b']:operation==='apply'?['a','b']:['a'];
 return null;
}

export function parseFormInputs(mode, raw, operation) {
 if(mode==='matrices'&&operation==='expression')return {expression:raw.expression,named:{A:raw.a,B:raw.b,C:raw.c}};
 if(mode==='systems'&&operation==='equations')return {equations:raw.equations};
 if(mode==='systems'&&['discuss','cramer'].includes(operation))return {};
 if(mode==='transform'&&operation==='images')return {};
 const values={};
 const keys=formInputKeys(mode,operation)??Object.keys(raw);
 for(const key of keys){
  const val=raw[key];
  if(mode==='vectors'&&operation==='classify'){
   const cells=String(val??'').trim().replace(/^\[/,'').replace(/\]$/,'').split(/[\s,]+/).filter(Boolean);
   values[key]=M.validateVector(cells.map(cell=>evaluateAlgebra(cell).value));
  }else if(mode==='matrices'||mode==='systems'){
   if(key==='k')values[key]=evaluateAlgebra(val).value;
   else if(key==='a'||mode==='matrices')values[key]=evaluateAlgebra('A',{A:val}).value;
   else values[key]=M.validateVector(String(val??'').trim().replace(/^\[/,'').replace(/\]$/,'').split(/[\s,]+/).filter(Boolean).map(cell=>evaluateAlgebra(cell).value));
  }else values[key]=key==='k'?M.scalar(val):mode==='transform'&&key==='a'?M.parseMatrix(val):M.parseVector(val);
 }
 return values;
}
