import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

// O checkout no Windows troca LF por CRLF; as comparações ignoram essa diferença.
const read=path=>readFileSync(new URL(`../${path}`,import.meta.url),'utf8').replace(/\r\n/g,'\n');

test('dark.css está em dia com style.css', async()=>{
 const {buildDarkCss}=await import('../scripts/build-dark-css.mjs');
 assert.equal(read('dark.css'),buildDarkCss(read('style.css')),'Rode: node scripts/build-dark-css.mjs');
});

test('toda cor fixa dos gráficos tem a versão do tema escuro', async()=>{
 const {DARK_PLOT_COLORS}=await import('../src/theme.js');
 const sources=['src/plot.js','src/plot3d.js','src/graphical-analysis-ui.js','src/app.js'].map(read).join('\n');
 // Cores de desenho: literais hexadecimais e rgba() entre aspas.
 const colors=new Set([...sources.matchAll(/'(#[0-9a-fA-F]{3,8}|rgba\([^)]*\)|white)'/g)].map(m=>m[1].toLowerCase()));
 const missing=[...colors].filter(c=>!(c in DARK_PLOT_COLORS));
 assert.deepEqual(missing,[]);
});

test('o tema é aplicado antes da pintura e o CSS escuro vem depois do claro', ()=>{
 const html=read('index.html'),head=html.slice(0,html.indexOf('</head>'));
 const style=head.indexOf('href="./style.css"'),dark=head.indexOf('href="./dark.css"'),init=head.indexOf('src="./src/theme-init.js"');
 assert.ok(style>=0&&dark>style,'dark.css depois de style.css');
 assert.ok(init>0&&!/type="module"|defer|async/.test(head.slice(init-40,init+60)),'theme-init.js síncrono no <head>');
 assert.match(html,/id="theme-toggle"[^>]*aria-pressed=/);
});

test('o pacote da Store leva todos os arquivos que a página carrega', ()=>{
 const html=read('index.html'),copy=read('desktop/scripts/copy-web.mjs');
 const entries=JSON.parse(copy.match(/const entries = (\[[^\]]*\])/)[1].replace(/'/g,'"'));
 const local=[...html.matchAll(/(?:href|src)="\.\/([^"]+)"/g)].map(m=>m[1].split('/')[0]);
 assert.deepEqual([...new Set(local)].filter(entry=>!entries.includes(entry)),[]);
 const sw=read('sw.js');
 for(const file of ['./dark.css','./src/theme-init.js'])assert.ok(sw.includes(`'${file}'`),`${file} no cache do service worker`);
});

// Contraste WCAG das combinações principais do tema escuro (texto ≥ 4,5:1).
const channel=c=>{c/=255;return c<=.03928?c/12.92:((c+.055)/1.055)**2.4;};
const luminance=hex=>{const h=hex.replace('#','');return .2126*channel(parseInt(h.slice(0,2),16))+.7152*channel(parseInt(h.slice(2,4),16))+.0722*channel(parseInt(h.slice(4,6),16));};
const contrast=(a,b)=>{const [x,y]=[luminance(a),luminance(b)].sort((p,q)=>q-p);return (x+.05)/(y+.05);};
test('o tema escuro tem contraste legível nas combinações principais', ()=>{
 const css=read('dark.css'),rule=selector=>{const m=css.match(new RegExp(`\\] ${selector.replace(/[.[\]()]/g,'\\$&')}\\{([^}]*)\\}`));assert.ok(m,selector);return Object.fromEntries(m[1].split(';').map(d=>d.split(':')));};
 const vars=Object.fromEntries(css.match(/--[\w-]+:#[0-9a-f]{6}/g).map(d=>d.split(':')));
 const card=rule('.section-card').background;
 const pairs=[
  ['texto no fundo',vars['--ink'],vars['--bg']],
  ['texto secundário no cartão',vars['--muted'],card],
  ['destaque no cartão',vars['--blue'],card],
  ['botão principal','#000000',vars['--blue']],
  ['texto de erro',rule('.result-error').color,rule('.result-error').background],
  ['operação selecionada',rule('.operation-button.selected').color,rule('.operation-button.selected').background],
  ['ajuda dos campos',rule('.field .field-help').color,card]
 ];
 for(const [name,fg,bg] of pairs)assert.ok(contrast(fg,bg)>=4.5,`${name}: ${fg} sobre ${bg} = ${contrast(fg,bg).toFixed(2)}`);
});
