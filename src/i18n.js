/**
 * Idioma da interface (PT/EN).
 * Os motores de cálculo continuam escrevendo em português; a tradução acontece só na apresentação:
 * cada texto exibido passa por tr(), que procura a frase exata no dicionário e, se não achar,
 * tenta os modelos com lacunas {0}, {1}… e, por fim, traduz frase a frase.
 */
import {EN} from './i18n-en.js';

const STORAGE_KEY='gaal-lang-v1';
export const LANGS=['pt','en'];

function detectLanguage(){
 try{const saved=localStorage.getItem(STORAGE_KEY);if(LANGS.includes(saved))return saved;}catch{}
 const nav=globalThis.navigator;
 const preferred=nav?.languages?.length?nav.languages:[nav?.language??''];
 return preferred.some(code=>/^pt\b/i.test(code))?'pt':'en';
}

export const lang=detectLanguage();
export const isEnglish=lang==='en';
export const locale=isEnglish?'en-US':'pt-BR';
export const APP_NAME=isEnglish?'AGLA Calculator':'Calculadora GAAL';

export function setLanguage(next){
 if(!LANGS.includes(next))return;
 try{localStorage.setItem(STORAGE_KEY,next);}catch{}
}

const placeholder=/\{(\d+)\}/g;
const escapeRegExp=text=>text.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const exact=new Map(),patterns=[];
function addEntries(entries){
 for(const [pt,en] of Object.entries(entries)){
  addEntry(pt,en);
  const trimmed=pt.trim();// a mesma frase pode chegar sem o espaço de junção
  if(trimmed!==pt)addEntry(trimmed,en.trim());
 }
 patterns.sort((a,b)=>b.weight-a.weight);
}
function addEntry(pt,en){
 if(!/\{\d+\}/.test(pt)){if(!exact.has(pt))exact.set(pt,en);return;}
 const literal=pt.replace(placeholder,'');
 if((literal.match(/\p{L}/gu)??[]).length<3)return;// modelos sem texto fixo suficiente casariam com qualquer coisa
 const order=[];
 const source='^'+escapeRegExp(pt).replace(/\\\{(\d+)\\\}/g,(_,i)=>{order.push(Number(i));return '([\\s\\S]*?)';})+'$';
 patterns.push({re:new RegExp(source),order,en,weight:literal.length});
}
addEntries(EN);

const cache=new Map();
/** Só dicionário e modelos; devolve null se nada casar. */
function lookup(text,depth){
 const direct=exact.get(text);if(direct!==undefined)return direct;
 for(const {re,order,en} of patterns){
  const match=re.exec(text);if(!match)continue;
  const values=[];order.forEach((slot,k)=>{values[slot]=match[k+1];});
  return en.replace(placeholder,(_,i)=>translate(values[Number(i)]??'',depth+1));
 }
 return null;
}
// Conjunções entre condições matemáticas, como “k = 1 ou k = 2” e “k ≠ -1 e k ≠ 1”.
const conjunctions=text=>text.replace(/ ou /g,' or ').replace(/(?<=[\d)√π]) e (?=[\p{L}]\w*\s*[≠=<>≤≥])/gu,' and ');
const separators=[/(\n)/,/(?<=[.:;!?)])(\s+)(?=[A-ZÁÉÍÓÚÂÊÔÃÕÇ])/u,/(\s·\s)/,/(;\s)/,/(:\s)/];
function translate(text,depth=0){
 if(!text||depth>8)return text;
 const found=lookup(text,depth);if(found!==null)return found;
 const [,lead,core,trail]=text.match(/^(\s*(?:[A-Z]\d*\)\s+)?)([\s\S]*?)(\s*)$/);
 if(lead||trail){const inner=translate(core,depth+1);return inner===core?conjunctions(text):lead+inner+trail;}
 // Textos montados por concatenação: tenta os trechos consecutivos mais longos que tenham tradução.
 for(const separator of separators){
  const parts=text.split(separator);
  if(parts.length<3)continue;
  const out=[];
  for(let i=0;i<parts.length;){
   let k=parts.length-1-((parts.length-1-i)%2),done=false;
   for(;k>i;k-=2){const piece=parts.slice(i,k+1).join('');const hit=lookup(piece,depth+1);if(hit!==null){out.push(hit);done=true;break;}}
   if(!done)out.push(translate(parts[i],depth+1));
   if(k+1<parts.length)out.push(parts[k+1]);
   i=k+2;
  }
  const joined=out.join('');
  if(joined!==text)return joined;
 }
 return conjunctions(text);
}

/** Traduz um texto exibido ao usuário (identidade em português). */
export function tr(text){
 if(!isEnglish||typeof text!=='string')return text;
 if(cache.has(text))return cache.get(text);
 const out=translate(text);
 if(cache.size<5000)cache.set(text,out);
 return out;
}

/** Traduz os textos e atributos estáticos de uma árvore DOM (index.html). */
export function translateDocument(root=document){
 document.documentElement.lang=isEnglish?'en':'pt-BR';
 document.title=APP_NAME;
 for(const meta of document.querySelectorAll('meta[name="application-name"],meta[name="apple-mobile-web-app-title"]'))meta.content=APP_NAME;
 const description=document.querySelector('meta[name="description"]');if(description)description.content=tr(description.content);
 if(!isEnglish)return;
 const walker=document.createTreeWalker(root.body??root,NodeFilter.SHOW_TEXT);
 const nodes=[];while(walker.nextNode())nodes.push(walker.currentNode);
 for(const node of nodes){if(node.parentElement?.closest('script,style,[data-no-i18n]'))continue;const next=tr(node.nodeValue);if(next!==node.nodeValue)node.nodeValue=next;}
 for(const el of (root.body??root).querySelectorAll('[title],[aria-label],[placeholder]')){
  if(el.closest('[data-no-i18n]'))continue;
  for(const attr of ['title','aria-label','placeholder'])if(el.hasAttribute(attr))el.setAttribute(attr,tr(el.getAttribute(attr)));
 }
}
