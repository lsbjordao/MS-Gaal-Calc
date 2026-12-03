/** Racionais e combinações de raízes quadradas; sem reconhecimento por aproximação. */
import {GaalError} from './math.js';

export class ExactUnsupported extends Error {}
const unsupported=()=>{throw new ExactUnsupported('Expressão fora dos limites do cálculo exato.');};
const attemptNumber=fn=>{try{return fn();}catch(error){if(error instanceof ExactUnsupported)return null;throw error;}};
const abs=n=>n<0n?-n:n;
const gcd=(a,b)=>{a=abs(a);b=abs(b);while(b)[a,b]=[b,a%b];return a;};
const q=(n,d=1n)=>{
 if(d===0n)throw new GaalError('Divisão por zero.');
 if(d<0n){n=-n;d=-d;}
 const g=gcd(n,d);n/=g;d/=g;
 if(n.toString(2).length>4096||d.toString(2).length>4096)unsupported();
 return {n,d};
};
const plus=(a,b)=>q(a.n*b.d+b.n*a.d,a.d*b.d);
const times=(a,b)=>q(a.n*b.n,a.d*b.d);
const decimalRatio=({n,d})=>{
 const a=Number(n),b=Number(d);
 if(Number.isFinite(a)&&Number.isFinite(b))return a/b;
 const numerator=abs(n).toString(),denominator=d.toString();
 const mantissa=s=>Number(s.slice(0,16))/10**(Math.min(16,s.length)-1);
 return (n<0n?-1:1)*Number(`${mantissa(numerator)/mantissa(denominator)}e${numerator.length-denominator.length}`);
};
const intRoot=n=>{
 if(n<2n)return n;
 let x=n,y=(x+1n)/2n;
 while(y<x){x=y;y=(x+n/x)/2n;}
 return x;
};
function squareParts(n){
 const root=intRoot(n);
 if(root*root===n)return {outside:root,inside:1};
 if(n>1000000000n)unsupported();
 let inside=1,outside=1n,x=Number(n);
 for(let p=2;p*p<=x;p++){
  let count=0;while(x%p===0){count++;x/=p;}
  outside*=BigInt(p)**BigInt(Math.floor(count/2));
  if(count%2)inside*=p;
 }
 if(x>1)inside*=x;
 return {outside,inside};
}

export class Exact {
 constructor(terms){
  this.terms=new Map([...terms].filter(([,c])=>c.n!==0n));
  if(this.terms.size>32)unsupported();
 }
 static rational(n,d=1n){return new Exact([[1,q(n,d)]]);}
 static fromDecimal(text){
  const m=String(text).match(/^([+-]?)(\d*\.?\d+)(?:[eE]([+-]?\d+))?$/);
  if(!m)unsupported();
  const exponent=Number(m[3]||0),parts=m[2].split('.');
  if(Math.abs(exponent)>1000||m[2].length>1000)unsupported();
  const scale=(parts[1]?.length||0)-exponent;
  let n=BigInt(parts.join(''))*(m[1]==='-'?-1n:1n);
  return scale>=0?Exact.rational(n,10n**BigInt(scale)):Exact.rational(n*10n**BigInt(-scale));
 }
 static sqrt(value){
  if(value.isZero())return Exact.rational(0n);
  const r=value.rational();
  if(!r)unsupported();
  if(r.n<0n)throw new GaalError('A raiz quadrada negativa não é real.');
  const numerator=squareParts(r.n),denominator=squareParts(r.d);
  // sqrt(n/d) = sqrt(n*d)/d, depois de retirar os quadrados perfeitos.
  const common=gcd(BigInt(numerator.inside),BigInt(denominator.inside));
  const rad=Number(BigInt(numerator.inside)*BigInt(denominator.inside)/(common*common));
  if(!Number.isSafeInteger(rad)||rad>1e9)unsupported();
  return new Exact([[rad,q(numerator.outside*common,denominator.outside*BigInt(denominator.inside))]]);
 }
 rational(){return this.isZero()?q(0n):this.terms.size===1&&this.terms.has(1)?this.terms.get(1):null;}
 isZero(){return this.terms.size===0;}
 neg(){return new Exact([...this.terms].map(([r,c])=>[r,q(-c.n,c.d)]));}
 add(other){
  const result=new Map(this.terms);
  for(const [r,c] of other.terms)result.set(r,plus(result.get(r)||q(0n),c));
  return new Exact(result);
 }
 sub(other){return this.add(other.neg());}
 mul(other){
  const result=new Map();
  for(const [r,a] of this.terms)for(const [s,b] of other.terms){
   const g=Number(gcd(BigInt(r),BigInt(s))),rad=(r/g)*(s/g);
   if(!Number.isSafeInteger(rad)||rad>1e9)unsupported();
   const coefficient=times(times(a,b),q(BigInt(g)));
   result.set(rad,plus(result.get(rad)||q(0n),coefficient));
  }
  return new Exact(result);
 }
 inverse(){
  if(this.isZero())throw new GaalError('Divisão por zero.');
  const rational=this.rational();
  if(rational)return Exact.rational(rational.d,rational.n);
  const radical=[...this.terms.keys()].find(r=>r>1);
  let prime=2;while(prime*prime<=radical&&radical%prime!==0)prime++;
  if(radical%prime!==0)prime=radical;
  const conjugate=new Exact([...this.terms].map(([r,c])=>[r,q(r%prime===0?-c.n:c.n,c.d)]));
  return conjugate.mul(this.mul(conjugate).inverse());
 }
 div(other){return this.mul(other.inverse());}
 pow(k){
  if(!Number.isInteger(k)||Math.abs(k)>100)unsupported();
  let value=k<0?this.inverse():this,n=Math.abs(k),result=Exact.rational(1n);
  while(n){if(n%2)result=result.mul(value);n=Math.floor(n/2);if(n)value=value.mul(value);}
  return result;
 }
 bounds(digits){
  const scale=10n**BigInt(digits);let lower=q(0n),upper=q(0n);
  for(const [r,c] of this.terms){
   const root=intRoot(BigInt(r)*scale*scale),lo=q(root,scale),hi=r===1?lo:q(root+1n,scale);
   lower=plus(lower,times(c,c.n<0n?hi:lo));upper=plus(upper,times(c,c.n<0n?lo:hi));
  }
  return {lower,upper};
 }
 sign(){
  if(this.isZero())return 0;
  const r=this.rational();if(r)return r.n<0n?-1:1;
  for(let digits=16;digits<=512;digits*=2){const {lower,upper}=this.bounds(digits);if(lower.n>0n)return 1;if(upper.n<0n)return -1;}
  unsupported();
 }
 toNumber(){
  const rational=this.rational();if(rational)return decimalRatio(rational);
  // Somar aproximações racionais antes de converter evita cancelamento binário.
  const bounded=attemptNumber(()=>{
   for(let digits=32;digits<=512;digits*=2){
    const {lower,upper}=this.bounds(digits);
    if(lower.n>0n||upper.n<0n)return decimalRatio(times(plus(lower,upper),q(1n,2n)));
   }
   return null;
  });
  return bounded??[...this.terms].reduce((sum,[r,c])=>sum+decimalRatio(c)*Math.sqrt(r),0);
 }
 toExpression(){
  if(this.isZero())return '0';
  return [...this.terms].sort(([a],[b])=>a-b).map(([r,c],i)=>{
   const sign=c.n<0n?'-':i?'+':'',n=abs(c.n);
   const value=r===1?String(n):`${n===1n?'':n+'*'}sqrt(${r})`;
   return `${sign}${value}${c.d===1n?'':'/'+c.d}`;
  }).join('');
 }
 toString(){
  if(this.isZero())return '0';
  const terms=[...this.terms].sort(([a],[b])=>a-b);
  const denominator=terms.reduce((d,[,c])=>d/gcd(d,c.d)*c.d,1n);
  const coefficients=terms.map(([r,c])=>[r,c.n*(denominator/c.d)]);
  const common=coefficients.reduce((g,[,n])=>gcd(g,n),0n);
  const factor=terms.length>1?common:1n;
  const body=coefficients.map(([r,c],i)=>{
   const n=abs(c/factor),sign=c<0n?(i?' - ':'-'):(i?' + ':'');
   return `${sign}${r===1?n:(n===1n?'':n)+'√'+r}`;
  }).join('');
  let numerator=terms.length>1&&factor!==1n?`${factor}(${body})`:body;
  if(denominator!==1n){if(terms.length>1&&factor===1n)numerator=`(${numerator})`;return `${numerator}/${denominator}`;}
  return numerator;
 }
}
