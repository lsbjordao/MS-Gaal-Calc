/**
 * Gera dark.css a partir de style.css: cada regra com cor fixa ganha a versão escura,
 * prefixada por :root[data-theme="dark"]. Segue o tema escuro do Windows 11:
 * fundo #202020, superfícies elevadas mais claras e destaque #60cdff com texto preto.
 *
 *   node scripts/build-dark-css.mjs   (reescreve dark.css)
 *
 * tests/theme.test.mjs falha se dark.css estiver desatualizado em relação a style.css.
 */
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const ROOT=':root[data-theme="dark"]';
const COLOR=/#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)|\bwhite\b|\bblack\b/g;
// Valores escolhidos à mão para as variáveis centrais; o resto é derivado.
const FIXED={'--blue':'#60cdff','--blue-dark':'#4fb3e3','--ink':'#ffffff','--muted':'#a8a8a8','--bg':'#202020','--canvas':'#202020','--panel':'#272727','--tile':'#2d2d2d','--tile-muted':'#272727','--line':'#3a3a3a','--shadow':'0 18px 52px #00000066'};

function parseColor(text){
 const t=text.toLowerCase();
 if(t==='white')return [255,255,255,1];
 if(t==='black')return [0,0,0,1];
 if(t.startsWith('#')){
  let h=t.slice(1);if(h.length<=4)h=[...h].map(c=>c+c).join('');
  return [0,2,4].map(i=>parseInt(h.slice(i,i+2),16)).concat(h.length===8?parseInt(h.slice(6,8),16)/255:1);
 }
 const parts=t.slice(t.indexOf('(')+1,-1).split(',').map(x=>parseFloat(x));
 return [parts[0],parts[1],parts[2],parts[3]??1];
}
const hex2=n=>Math.round(Math.max(0,Math.min(255,n))).toString(16).padStart(2,'0');
const toHex=([r,g,b,a])=>'#'+hex2(r)+hex2(g)+hex2(b)+(a<1?hex2(a*255):'');
function toHsl([r,g,b]){
 r/=255;g/=255;b/=255;const max=Math.max(r,g,b),min=Math.min(r,g,b),l=(max+min)/2;
 if(max===min)return [0,0,l];
 const d=max-min,s=l>.5?d/(2-max-min):d/(max+min);
 const h=max===r?(g-b)/d+(g<b?6:0):max===g?(b-r)/d+2:(r-g)/d+4;
 return [h*60,s,l];
}
function fromHsl([h,s,l],a){
 const k=n=>(n+h/30)%12,q=s*Math.min(l,1-l),f=n=>l-q*Math.max(-1,Math.min(k(n)-3,9-k(n),1));
 return [f(0)*255,f(8)*255,f(4)*255,a];
}
// Superfície neutra: quanto mais longe do fundo claro (#f3f3f3), mais elevada no escuro.
const surfaceGray=v=>Math.min(80,32+Math.abs(v-243)*1.2);
// Valores claros das variáveis usadas como fundo, para comparar o :hover com a regra base.
const LIGHT_VARS={'--bg':243,'--canvas':243,'--panel':249,'--tile':255,'--tile-muted':249};
const STATE=/:(hover|active)|\[aria-(selected|expanded)="true"\]/g;
const isNeutral=([r,g,b])=>Math.max(r,g,b)-Math.min(r,g,b)<=4;
const gray=(v,a)=>[v,v,v,a];

/** Papel da cor pela propriedade: texto, superfície, borda ou sombra. */
function roleOf(prop){
 if(prop==='color'||prop==='fill'||prop==='caret-color'||prop==='--ink'||prop==='--muted')return 'text';
 if(prop.startsWith('background')||prop.startsWith('--'))return 'surface';
 if(prop.startsWith('border')||prop.startsWith('outline'))return 'border';
 if(prop.includes('shadow'))return 'shadow';
 return 'text';
}

function darkColor(c,role,{onAccent}){
 const [r,g,b,a]=c,v=(r+g+b)/3;
 if(role==='shadow')return [0,0,0,Math.min(.5,a*2.4)];
 if(isNeutral(c)){
  if(role==='text'){
   if(v>=224)return onAccent?gray(0,a):gray(255,a);// texto branco sobre destaque vira preto, como no Windows
   return gray(Math.max(112,Math.min(255,255-(v-32)*.75)),a);
  }
  if(role==='surface'){
   if(v<128)return gray(56,a);// superfícies escuras no tema claro (aviso flutuante)
   return gray(surfaceGray(v),a);
  }
  if(v<128)return gray(138,a);
  return gray(42+(255-v)*.45,a);
 }
 let [h,s,l]=toHsl(c);
 if(role==='text'){if(l<.6){l=.78;s=Math.min(s,.85);}}
 else if(role==='surface'){if(l>.8){l=.2;s=Math.min(s,.45);}else l=Math.min(.78,.68+(l-.38)*.5);}
 else if(l>.6){l=.36;s=Math.min(s,.45);}else l=.62;
 return fromHsl([h,s,l],a);
}

/** Regras de nível superior e blocos @media com as regras de dentro. */
function parseBlocks(css){
 const out=[];let i=0;
 const readUntil=ch=>{const j=css.indexOf(ch,i);const s=css.slice(i,j);i=j+1;return s;};
 const readBody=()=>{let depth=1,start=i;while(depth){const ch=css[i++];if(ch==='{')depth++;else if(ch==='}')depth--;}return css.slice(start,i-1);};
 while(i<css.length){
  const head=readUntil('{');if(i===0)break;
  if(!head.trim())break;
  const body=readBody();
  if(head.trim().startsWith('@media'))out.push({media:head.trim(),rules:parseBlocks(body)});
  else out.push({selector:head.trim(),body});
  if(css.indexOf('{',i)<0)break;
 }
 return out;
}

function prefix(selector){
 return selector.split(',').map(part=>{
  const s=part.trim();
  if(s.startsWith(':root'))return ROOT+s.slice(5);
  if(s==='html')return ROOT;
  if(s==='body')return `${ROOT} body`;
  return `${ROOT} ${s}`;
 }).join(',');
}

/** Cinza neutro do fundo de uma declaração (cor literal ou variável conhecida), ou null. */
function backgroundGray(value){
 const v=/var\((--[\w-]+)\)/.exec(value);if(v)return LIGHT_VARS[v[1]]??null;
 const m=value.match(COLOR);if(!m)return null;const c=parseColor(m[0]);return isNeutral(c)?(c[0]+c[1]+c[2])/3:null;
}
const declarations=body=>body.split(';').map(d=>d.trim()).filter(Boolean).map(d=>{const k=d.indexOf(':');return [d.slice(0,k).trim(),d.slice(k+1).trim()];});

function darkRule({selector,body},bases=new Map()){
 const decls=declarations(body);
 // No claro, :hover e :active escurecem o elemento; no escuro do Windows 11, clareiam.
 const first=selector.split(',')[0].trim(),base=STATE.test(first)?bases.get(first.replace(STATE,'')):undefined;STATE.lastIndex=0;
 const onAccent=decls.some(([p,v])=>p.startsWith('background')&&(/var\(--blue/.test(v)||[...v.matchAll(COLOR)].some(m=>{const c=parseColor(m[0]);return !isNeutral(c)&&toHsl(c)[2]<.6&&c[3]>.5;})));
 const out=[];
 for(const [prop,value] of decls){
  if(prop in FIXED&&selector.trim().startsWith(':root')){out.push(`${prop}:${FIXED[prop]}`);continue;}
  if(!COLOR.test(value)){COLOR.lastIndex=0;continue;}
  COLOR.lastIndex=0;
  if(prop==='background'&&/^(html|body)$/.test(selector.split(',')[0].trim())){out.push(`${prop}:#191919`);continue;}
  const role=roleOf(prop);
  if(base!==undefined&&prop.startsWith('background')){
   const own=backgroundGray(value);
   if(own!==null){out.push(`${prop}:${toHex(gray(Math.min(80,surfaceGray(base)+Math.abs(base-own)*1.2),1))}`);continue;}
  }
  out.push(`${prop}:${value.replace(COLOR,m=>toHex(darkColor(parseColor(m),role,{onAccent})))}`);
 }
 return out.length?`${prefix(selector)}{${out.join(';')}}`:'';
}

export function buildDarkCss(css){
 const blocks=parseBlocks(css),bases=new Map();
 for(const block of blocks)if(block.selector&&!STATE.test(block.selector)){
  for(const [prop,value] of declarations(block.body))if(prop.startsWith('background')){const v=backgroundGray(value);if(v!==null)for(const part of block.selector.split(','))bases.set(part.trim(),v);}
 }
 STATE.lastIndex=0;
 const lines=['/* Gerado por scripts/build-dark-css.mjs a partir de style.css. Não edite à mão. */',`${ROOT}{color-scheme:dark}`];
 for(const block of blocks){
  if(block.media){const inner=block.rules.map(rule=>darkRule(rule,bases)).filter(Boolean);if(inner.length)lines.push(`${block.media}{${inner.join('')}}`);}
  else{const rule=darkRule(block,bases);if(rule)lines.push(rule);}
 }
 return lines.join('\n')+'\n';
}

if(process.argv[1]===fileURLToPath(import.meta.url)){
 const root=new URL('../',import.meta.url);
 writeFileSync(new URL('dark.css',root),buildDarkCss(readFileSync(new URL('style.css',root),'utf8')));
 console.log('dark.css atualizado.');
}
