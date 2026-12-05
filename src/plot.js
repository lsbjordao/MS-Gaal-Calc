import {tr} from './i18n.js';
import {isDark,themeColor} from './theme.js';
/** Gráfico SVG vetorial autossuficiente, coordenadas cartesianas 2D. */
const NS='http://www.w3.org/2000/svg';
function el(type,attrs={},text){const node=document.createElementNS(NS,type);for(const [k,v] of Object.entries(attrs))node.setAttribute(k,String(v));if(text!==undefined)node.textContent=text;return node;}
const colors=['#0067c0','#cf4c50','#15986b','#a760d4'];
export function drawPlot(svg,scene={}){
 svg.replaceChildren();
 const pts=(scene.points??[]).map((p,i)=>({name:tr(p.name??String.fromCharCode(65+i)),x:p.xy[0],y:p.xy[1],color:p.color??colors[i%4]}));
 const vs=(scene.vectors??[]).map((v,i)=>({name:v.name??`v${i+1}`,x:v.xy[0],y:v.xy[1],color:v.color??colors[i%4]}));
 const circles=scene.circles??[];
 const paths=(scene.paths??[]).map(path=>({points:(Array.isArray(path)?path:path.points).filter(p=>p.length>=2&&Number.isFinite(p[0])&&Number.isFinite(p[1])),color:path.color})).filter(path=>path.points.length>1);
 let xs=[-4,4,0,...pts.map(p=>p.x),...vs.map(v=>v.x),...paths.flatMap(path=>path.points.map(p=>p[0]))],ys=[-3,3,0,...pts.map(p=>p.y),...vs.map(v=>v.y),...paths.flatMap(path=>path.points.map(p=>p[1]))];
 for(const c of circles){xs.push(c.center[0]-c.radius,c.center[0]+c.radius);ys.push(c.center[1]-c.radius,c.center[1]+c.radius);}
 const lim=Math.max(xs.reduce((max,x)=>Math.max(max,Math.abs(x)),0),ys.reduce((max,y)=>Math.max(max,Math.abs(y)/.56),0)),base=Math.max(4,Math.min(1e6,lim*1.25));
 const view=scene.view||{}; const span=base/Math.max(.2,Math.min(10,view.scale||1));const offsetX=view.offsetX||0,offsetY=view.offsetY||0;
 const xmin=scene.bounds?.xmin??(-span+offsetX),xmax=scene.bounds?.xmax??(span+offsetX),ymin=scene.bounds?.ymin??(-span*.56+offsetY),ymax=scene.bounds?.ymax??(span*.56+offsetY);
 const X=x=>(x-xmin)/(xmax-xmin)*640,Y=y=>(ymax-y)/(ymax-ymin)*360;
 svg.append(el('rect',{x:0,y:0,width:640,height:360,fill:'#fff'}));
 const grid=el('g',{'stroke':'#e9edf1','stroke-width':1});let tick=Math.pow(10,Math.floor(Math.log10((xmax-xmin)/10)));if((xmax-xmin)/tick>15)tick*=2;if((xmax-xmin)/tick>15)tick*=2.5;
 for(let x=Math.ceil(xmin/tick)*tick;x<xmax;x+=tick)grid.append(el('line',{x1:X(x),y1:0,x2:X(x),y2:360}));
 for(let y=Math.ceil(ymin/tick)*tick;y<ymax;y+=tick)grid.append(el('line',{x1:0,y1:Y(y),x2:640,y2:Y(y)}));svg.append(grid);
 svg.append(el('path',{d:`M 0 ${Y(0)} H 640 M ${X(0)} 0 V 360`,stroke:'#8c969f','stroke-width':1.25,fill:'none'}));
 for(let x=Math.ceil(xmin/tick)*tick;x<xmax;x+=tick)if(Math.abs(x)>tick/2)svg.append(el('text',{x:X(x),y:Y(0)+15,'text-anchor':'middle',fill:'#86909a','font-size':10},Number(x.toPrecision(5))));
 for(let y=Math.ceil(ymin/tick)*tick;y<ymax;y+=tick)if(Math.abs(y)>tick/2)svg.append(el('text',{x:X(0)+7,y:Y(y)-5,fill:'#86909a','font-size':10},Number(y.toPrecision(5))));
 svg.append(el('text',{x:628,y:Y(0)-8,'text-anchor':'end',fill:'#65707a','font-size':12},scene.axisLabels?.[0]??'x'));
 svg.append(el('text',{x:X(0)+11,y:13,fill:'#65707a','font-size':12},scene.axisLabels?.[1]??'y'));
 const defs=el('defs');colors.forEach((color,i)=>{const m=el('marker',{id:`arr${i}`,markerWidth:7,markerHeight:7,refX:5,refY:3,orient:'auto'});m.append(el('path',{d:'M 0 0 L 6 3 L 0 6 Z',fill:color}));defs.append(m);});svg.append(defs);
 const clipId=`${svg.id||'plot'}-curve-clip`,clip=el('clipPath',{id:clipId});clip.append(el('rect',{x:0,y:0,width:640,height:360}));defs.append(clip);
 for(const path of paths)svg.append(el('path',{d:path.points.map((p,i)=>`${i?'L':'M'} ${X(p[0])} ${Y(p[1])}`).join(' '),stroke:path.color??'#0067c0','stroke-width':2.2,fill:'none','clip-path':`url(#${clipId})`}));
 for(const [i,v] of vs.entries()){
   svg.append(el('line',{x1:X(0),y1:Y(0),x2:X(v.x),y2:Y(v.y),stroke:v.color,'stroke-width':2.7,'marker-end':`url(#arr${colors.indexOf(v.color)>=0?colors.indexOf(v.color):i%4})`}));
   svg.append(el('text',{x:X(v.x)+9,y:Y(v.y)-7,'font-size':12,'font-weight':600,fill:v.color},v.name));
 }
 for(const [i,l] of (scene.lines??[]).entries()){
   const {a,b,c}=l;let coords=[];if(Math.abs(b)>1e-10){coords.push([xmin,(-c-a*xmin)/b],[xmax,(-c-a*xmax)/b]);}else if(Math.abs(a)>1e-10){coords.push([-c/a,ymin],[-c/a,ymax]);}
   if(coords.length===2)svg.append(el('line',{x1:X(coords[0][0]),y1:Y(coords[0][1]),x2:X(coords[1][0]),y2:Y(coords[1][1]),stroke:l.color??colors[(i+2)%4],'stroke-width':2,'stroke-dasharray':l.solid?'none':'6 4'}));
 }
 for(const c of circles)svg.append(el('circle',{cx:X(c.center[0]),cy:Y(c.center[1]),r:Math.abs(X(c.center[0]+c.radius)-X(c.center[0])),stroke:'#17946d','stroke-width':2,fill:'#17946d10'}));
 for(const polygon of (scene.polygons??[])){const list=polygon.map(x=>Array.isArray(x)?{x:x[0],y:x[1]}:pts.find(p=>p.name===x)).filter(Boolean);if(list.length>2)svg.append(el('polygon',{points:list.map(p=>`${X(p.x)},${Y(p.y)}`).join(' '),fill:'#0067c012',stroke:'#0067c0','stroke-width':1.8}));}
 for(const p of pts){svg.append(el('circle',{cx:X(p.x),cy:Y(p.y),r:4.4,fill:p.color,stroke:'#fff','stroke-width':1.2}));svg.append(el('text',{x:X(p.x)+8,y:Y(p.y)-7,'font-size':12,'font-weight':600,fill:p.color},p.name));}
 // Tema escuro: as cores fixas do desenho (fundo, grade, eixos e séries) trocam pelas do escuro.
 if(isDark())for(const node of svg.querySelectorAll('[fill],[stroke]'))for(const attr of ['fill','stroke']){const v=node.getAttribute(attr);if(v)node.setAttribute(attr,themeColor(v));}
 return svg;
}
