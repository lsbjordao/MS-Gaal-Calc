import {drawPlot} from './plot.js';
import {GaalError} from './math.js';
import {tr,isEnglish} from './i18n.js';
import {THEME_EVENT} from './theme.js';
import {parseGraphExpression,evaluateGraphObject,intersectLineConic,intersectLines,intersectCircles,pointLineDistance} from './graphical-analysis.js';

const colors=['#0067c0','#c13b45','#13835e','#9254ad','#bf6b00','#007d87'];
const examples={
 lines:['y=mx+b'],circle:['(x-h)^2+(y-k)^2=r^2'],
 parabola:['(y-k)^2=4p(x-h)'],ellipse:['(x-h)^2/a^2+(y-k)^2/b^2=1'],
 hyperbola:['(x-h)^2/a^2-(y-k)^2/b^2=1'],family:['x^2+ky^2=4'],
 rotated:['x^2+kxy+y^2=4'],point:['P=(a,b)'],shared:['y=kx+2','x^2+y^2=k^2']
};
const defaultParameter=()=>({value:1,initialValue:1,min:-10,max:10,step:0.1});
const defaultState=()=>({expressions:[{id:1,source:'y=x^2',color:colors[0],visible:true}],parameters:{},viewport:{x:0,y:0,span:10}});
const byId=id=>document.getElementById(id);
const element=(tag,className,text)=>{const node=document.createElement(tag);if(className)node.className=className;if(text!==undefined)node.textContent=text;return node;};
const format=n=>Number(n.toPrecision(8)).toString();
// Nomes das propriedades das cônicas (chaves de analyzeConic) na interface em inglês.
const propertyNames={tipo:'type',orientacao:'orientation',centro:'center',raio:'radius',excentricidade:'eccentricity',vertice:'vertex',foco:'focus',diretriz:'directrix',parametro:'parameter',distanciaFocal:'focal distance',eixo:'axis',sentidoAbertura:'opening direction',semieixoMaior:'semi-major axis',semieixoMenor:'semi-minor axis',semidistanciaFocal:'semi-focal distance',vertices:'vertices',covertices:'co-vertices',focos:'foci',diretrizes:'directrices',eixoMaior:'major axis direction',semieixoReal:'semi-transverse axis',semieixoImaginario:'semi-conjugate axis',assintotas:'asymptotes',eixoReal:'transverse axis direction',retas:'lines',diâmetro:'diameter',área:'area',comprimento:'circumference'};
const propertyName=name=>isEnglish?propertyNames[name]??name:name;
const limits=viewport=>({xmin:viewport.x-viewport.span,xmax:viewport.x+viewport.span,ymin:viewport.y-viewport.span*360/640,ymax:viewport.y+viewport.span*360/640});

function restore(){
 let raw;
 try{raw=localStorage.getItem('gaal-graphical-analysis-v1');}catch{return {...defaultState(),restoreError:tr('Não foi possível acessar a cena salva neste navegador.')};}
 if(!raw)return defaultState();
 try{
  const saved=JSON.parse(raw);
  if(!Array.isArray(saved.expressions)||saved.expressions.length>30||!saved.viewport||!saved.parameters)throw Error('Cena inválida.');
  const expressions=saved.expressions.map((e,i)=>{
   if(typeof e.source!=='string'||e.source.length>512||!/^#[0-9a-f]{6}$/i.test(e.color)||typeof e.visible!=='boolean')throw Error('Expressão inválida.');
   const elements={};for(const key of ['center','vertices','foci','directrices','asymptotes','axes'])elements[key]=e.elements?.[key]===true;
   return {id:i+1,source:e.source,color:e.color,visible:e.visible,elements};
  });
  const viewport=saved.viewport;
  if(![viewport.x,viewport.y,viewport.span].every(Number.isFinite)||viewport.span<1e-4||viewport.span>1e6)throw Error('Visualização inválida.');
  const parameters={};
  for(const [name,p] of Object.entries(saved.parameters)){
   if(!/^[A-Za-z]$/.test(name)||![p.value,p.initialValue,p.min,p.max,p.step].every(Number.isFinite)||p.min>=p.max||p.step<=0||p.value<p.min||p.value>p.max)throw Error('Parâmetro inválido.');
   parameters[name]={value:p.value,initialValue:p.initialValue,min:p.min,max:p.max,step:p.step};
  }
  return {expressions,parameters,viewport:{x:viewport.x,y:viewport.y,span:viewport.span}};
 }catch{return {...defaultState(),restoreError:tr('A cena salva é inválida e não foi carregada.')};}
}

function sampleFunction(fn,bounds){
 const result=[];let segment=[];const count=600,yrange=bounds.ymax-bounds.ymin;
 for(let i=0;i<=count;i++){
  const x=bounds.xmin+(bounds.xmax-bounds.xmin)*i/count;let y;
  try{y=fn(x);}catch(error){if(!(error instanceof GaalError))throw error;y=NaN;}
  const previous=segment.at(-1);
  if(!Number.isFinite(y)||Math.abs(y)>Math.max(Math.abs(bounds.ymin),Math.abs(bounds.ymax),1)+yrange*4||previous&&Math.abs(y-previous[1])>yrange*0.8){
   if(segment.length>1)result.push(segment);segment=[];
  }
  if(Number.isFinite(y)&&Math.abs(y)<=Math.max(Math.abs(bounds.ymin),Math.abs(bounds.ymax),1)+yrange*4)segment.push([x,y]);
 }
 if(segment.length>1)result.push(segment);return result;
}

function contour(coeff,bounds){
 const [a,b,c,d,e,f]=coeff,nx=128,ny=72,dx=(bounds.xmax-bounds.xmin)/nx,dy=(bounds.ymax-bounds.ymin)/ny;
 const value=(x,y)=>a*x*x+b*x*y+c*y*y+d*x+e*y+f;
 const rows=Array.from({length:ny+1},(_,j)=>Array.from({length:nx+1},(_,i)=>value(bounds.xmin+i*dx,bounds.ymin+j*dy)));
 const paths=[];
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
  const x=bounds.xmin+i*dx,y=bounds.ymin+j*dy;
  const corners=[[x,y,rows[j][i]],[x+dx,y,rows[j][i+1]],[x+dx,y+dy,rows[j+1][i+1]],[x,y+dy,rows[j+1][i]]],points=[];
  for(let k=0;k<4;k++){
   const p=corners[k],q=corners[(k+1)%4];
   if((p[2]<0&&q[2]>=0)||(p[2]>=0&&q[2]<0)){
    const t=p[2]/(p[2]-q[2]);points.push([p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1])]);
   }
  }
  if(points.length===2)paths.push(points);
  else if(points.length===4){
   const middle=value(x+dx/2,y+dy/2);
   if((middle<0)===(corners[0][2]<0))paths.push([points[0],points[1]],[points[2],points[3]]);
   else paths.push([points[0],points[3]],[points[1],points[2]]);
  }
 }
 return paths;
}

export function mountGraphicalAnalysis({openConic}={}){
 const svg=byId('analysis-plot'),expressionRoot=byId('analysis-expressions'),parameterRoot=byId('analysis-parameters'),status=byId('analysis-status');
 let state=restore(),parsed=new Map(),nextId=Math.max(0,...state.expressions.map(e=>e.id))+1,timer,frame,drag;
 const flush=()=>{clearTimeout(timer);timer=null;try{localStorage.setItem('gaal-graphical-analysis-v1',JSON.stringify(state));}catch{status.textContent=tr('Não foi possível salvar a cena neste navegador.');}};
 const save=()=>{clearTimeout(timer);timer=setTimeout(flush,300);};
 window.addEventListener('pagehide',()=>{if(timer)flush();});
 const values=()=>Object.fromEntries(Object.entries(state.parameters).map(([name,p])=>[name,p.value]));
 const errors=new Map();
 function parseAll(){
  const required=new Set();parsed=new Map();errors.clear();
  for(const item of state.expressions){
   if(!item.source.trim())continue;
   try{const itemParsed=parseGraphExpression(item.source);parsed.set(item.id,itemParsed);itemParsed.parameters.forEach(name=>required.add(name));}
   catch(error){errors.set(item.id,tr(error.message));}
  }
  for(const name of required)if(!state.parameters[name])state.parameters[name]=defaultParameter();
  for(const name of Object.keys(state.parameters))if(!required.has(name))delete state.parameters[name];
  renderParameters();
 }
 function renderExpressions(){
  expressionRoot.replaceChildren();
  for(const item of state.expressions){
   const row=element('div','analysis-expression'),controls=element('div','analysis-expression-controls');
   const visible=element('input');visible.type='checkbox';visible.checked=item.visible;visible.setAttribute('aria-label',tr('Mostrar expressão'));
   const color=element('input');color.type='color';color.value=item.color;color.setAttribute('aria-label',tr('Cor da expressão'));
   const input=element('input');input.type='text';input.id=`analysis-input-${item.id}`;input.value=item.source;input.placeholder=tr('Ex.: y=x^2 ou A=(2,1)');input.setAttribute('aria-label',tr('Expressão matemática'));input.spellcheck=false;
   const remove=element('button','mini-button','×');remove.type='button';remove.setAttribute('aria-label',tr('Remover expressão'));
   const message=element('div','analysis-expression-message');message.id=`analysis-message-${item.id}`;input.setAttribute('aria-describedby',message.id);
   const details=element('details','analysis-properties'),summary=element('summary','',tr('Propriedades aproximadas')),content=element('div');
   content.id=`analysis-properties-${item.id}`;details.append(summary,content);details.hidden=true;
   item.elements??={};
   const toggles=element('div','analysis-elements');toggles.id=`analysis-elements-${item.id}`;
   for(const [key,label] of [['center','Centro'],['vertices','Vértices'],['foci','Focos'],['directrices','Diretrizes'],['asymptotes','Assíntotas'],['axes','Eixos']]){
    const wrapper=element('label'),check=element('input');check.type='checkbox';check.checked=Boolean(item.elements[key]);wrapper.append(check,document.createTextNode(tr(label)));
    check.addEventListener('change',()=>{item.elements[key]=check.checked;schedule();save();});toggles.append(wrapper);
   }
   const actions=element('div','analysis-actions'),copy=element('button','mini-button',tr('Copiar expressão')),open=element('button','mini-button',tr('Abrir em Cônicas'));
   copy.type='button';open.type='button';open.id=`analysis-open-conic-${item.id}`;
   copy.addEventListener('click',async()=>{
    try{await navigator.clipboard.writeText(item.source);status.textContent=tr('Expressão copiada.');}
    catch{status.textContent=tr('Não foi possível copiar a expressão.');}
   });
   open.addEventListener('click',()=>{
    try{
     const obj=evaluateGraphObject(parsed.get(item.id),values());
     if(obj.type!=='conic'||!openConic)throw Error(tr('Esta expressão não pode ser aberta em Cônicas.'));
     openConic(obj.coefficients);
    }catch(error){status.textContent=tr(error.message);}
   });
   actions.append(copy,open);details.append(toggles,actions);
   visible.addEventListener('change',()=>{item.visible=visible.checked;schedule();save();});
   color.addEventListener('input',()=>{item.color=color.value;schedule();save();});
   input.addEventListener('input',()=>{item.source=input.value;parseAll();schedule();save();});
   remove.addEventListener('click',()=>{state.expressions=state.expressions.filter(e=>e.id!==item.id);parseAll();renderExpressions();schedule();save();});
   controls.append(visible,color,input,remove);row.append(controls,message,details);expressionRoot.append(row);
  }
 }
 function renderParameters(){
  parameterRoot.replaceChildren();
  const names=Object.keys(state.parameters).sort();
  if(!names.length){parameterRoot.append(element('p','graph-note',tr('Nenhum parâmetro livre.')));return;}
  for(const name of names){
   const p=state.parameters[name],group=element('div','analysis-parameter'),heading=element('label','analysis-parameter-label',name);
   const range=element('input');range.type='range';range.min=p.min;range.max=p.max;range.step=p.step;range.value=p.value;range.setAttribute('aria-label',tr(`Parâmetro ${name}`));
   const value=element('input');value.type='number';value.step='any';value.value=p.value;value.setAttribute('aria-label',tr(`Valor de ${name}`));
   const reset=element('button','mini-button','↺');reset.type='button';reset.setAttribute('aria-label',tr(`Restaurar ${name}`));
   const details=element('details'),summary=element('summary','',tr(`Configurar ${name}`)),message=element('span','analysis-expression-message');
   const inputs={};
   for(const [key,label] of [['min','Mínimo'],['max','Máximo'],['step','Incremento']]){
    const wrapper=element('label','analysis-bound',tr(label)),input=element('input');input.type='number';input.step='any';input.value=p[key];wrapper.append(input);details.append(wrapper);inputs[key]=input;
   }
   details.prepend(summary);details.append(message);
   const setValue=n=>{
    if(!Number.isFinite(n)||n<p.min||n>p.max){message.textContent=tr('Informe um valor dentro dos limites.');return;}
    message.textContent='';p.value=n;value.value=n;range.value=n;schedule();save();
   };
   range.addEventListener('input',()=>setValue(Number(range.value)));
   value.addEventListener('change',()=>setValue(value.value===''?NaN:Number(value.value)));
   reset.addEventListener('click',()=>setValue(p.initialValue));
   for(const input of Object.values(inputs))input.addEventListener('change',()=>{
    const min=Number(inputs.min.value),max=Number(inputs.max.value),step=Number(inputs.step.value);
    if(Object.values(inputs).some(input=>input.value==='')||![min,max,step].every(Number.isFinite)||min>=max||step<=0||p.value<min||p.value>max||p.initialValue<min||p.initialValue>max){message.textContent=tr('Limites inválidos ou fora do valor atual/inicial.');return;}
    Object.assign(p,{min,max,step});range.min=min;range.max=max;range.step=step;message.textContent='';save();
   });
   heading.append(range,value,reset);group.append(heading,details);parameterRoot.append(group);
  }
 }
 function render(){
  const bounds=limits(state.viewport),scene={bounds,paths:[],lines:[],points:[]},objects=[];
  for(const item of state.expressions){
   const message=byId(`analysis-message-${item.id}`),input=byId(`analysis-input-${item.id}`),parsedItem=parsed.get(item.id);
   const properties=byId(`analysis-properties-${item.id}`),open=byId(`analysis-open-conic-${item.id}`),toggles=byId(`analysis-elements-${item.id}`);
   if(properties)properties.parentElement.hidden=true;
   if(errors.has(item.id)){if(message)message.textContent=errors.get(item.id);input?.setAttribute('aria-invalid','true');continue;}
   if(!parsedItem){if(message)message.textContent='';input?.removeAttribute('aria-invalid');continue;}
   try{
    const obj=evaluateGraphObject(parsedItem,values());
    input?.removeAttribute('aria-invalid');
    if(message)message.textContent=tr(obj.type==='conic'?obj.properties.tipo:obj.type==='line'?'Reta':obj.type==='point'?'Ponto':obj.type==='constant'?(obj.classification==='identity'?'Todo o plano':'Conjunto vazio'):'Função');
    if(properties&&obj.type==='conic'){
     properties.parentElement.hidden=false;
     if(open){open.hidden=false;open.disabled=!openConic;}
     if(toggles)toggles.hidden=false;
     const extra=obj.classification==='circle'?{diâmetro:2*obj.properties.raio,área:Math.PI*obj.properties.raio**2,comprimento:2*Math.PI*obj.properties.raio}:{};
     properties.textContent=Object.entries({...obj.properties,...extra}).map(([name,value])=>`${propertyName(name)}: ${Array.isArray(value)?JSON.stringify(value):typeof value==='object'?JSON.stringify(value):tr(value)}`).join('\n');
    }else if(properties&&(obj.type==='line'||obj.type==='point')){
     properties.parentElement.hidden=false;
     if(open)open.hidden=true;
     if(toggles)toggles.hidden=true;
     if(obj.type==='point')properties.textContent=`${tr('Coordenadas')}: (${obj.point.map(format).join(', ')})`;
     else{
      const {a,b,c}=obj.line;
      const none=tr('não há intercepto único');
      properties.textContent=`${tr('Normal')}: (${format(a)}, ${format(b)})\n${tr('Diretor')}: (${format(-b)}, ${format(a)})\n${tr('Inclinação')}: ${b===0?tr('indefinida (reta vertical)'):format(-a/b)}\n${tr('Interceptos')}: x ${a===0?none:format(-c/a)}; y ${b===0?none:format(-c/b)}`;
     }
    }
    if(!item.visible)continue;
    objects.push({item,obj});
    if(obj.type==='point')scene.points.push({name:obj.name||'P',xy:obj.point,color:item.color});
    if(obj.type==='line')scene.lines.push({...obj.line,color:item.color,solid:true});
    if(obj.type==='conic'){
     if(obj.scene.lines.length)scene.lines.push(...obj.scene.lines.map(line=>({...line,color:item.color,solid:true})));
     else if(obj.classification==='point')scene.points.push(...obj.scene.points.map(point=>({...point,color:item.color})));
     else scene.paths.push(...contour(obj.coefficients,bounds).map(points=>({points,color:item.color})));
     const flags=item.elements??{};
     scene.points.push(...obj.scene.points.filter(point=>(point.name==='C'&&flags.center)||(point.name.startsWith('V')&&flags.vertices)||(point.name.startsWith('F')&&flags.foci)).map(point=>({...point,color:item.color})));
     const lines=value=>value?(Array.isArray(value)?value:[value]):[];
     if(flags.directrices)scene.lines.push(...lines(obj.properties.diretriz??obj.properties.diretrizes).map(line=>({...line,color:item.color})));
     if(flags.asymptotes)scene.lines.push(...lines(obj.properties.assintotas).map(line=>({...line,color:item.color})));
     const axis=obj.properties.eixo??obj.properties.eixoReal??obj.properties.eixoMaior,origin=obj.properties.vertice??obj.properties.centro;
     if(flags.axes&&Array.isArray(axis)&&Array.isArray(origin)){const [vx,vy]=axis;scene.lines.push({a:-vy,b:vx,c:vy*origin[0]-vx*origin[1],color:item.color});}
    }
    if(obj.type==='function')scene.paths.push(...sampleFunction(obj.evaluate,bounds).map(points=>({points,color:item.color})));
   }catch(error){if(message)message.textContent=tr(error.message);input?.setAttribute('aria-invalid','true');}
  }
  const results=[];
  for(let i=0;i<objects.length;i++)for(let j=i+1;j<objects.length;j++){
   const a=objects[i],b=objects[j];let result;
   if(a.obj.type==='line'&&b.obj.type==='line')result=intersectLines(a.obj,b.obj);
   else if(a.obj.type==='line'&&b.obj.type==='conic')result=intersectLineConic(a.obj,b.obj);
   else if(a.obj.type==='conic'&&b.obj.type==='line')result=intersectLineConic(b.obj,a.obj);
   else if(a.obj.classification==='circle'&&b.obj.classification==='circle')result=intersectCircles(a.obj,b.obj);
   else if(a.obj.type==='point'&&b.obj.type==='line')result=pointLineDistance(a.obj,b.obj);
   else if(a.obj.type==='line'&&b.obj.type==='point')result=pointLineDistance(b.obj,a.obj);
   if(!result)continue;
   const labels={tangent:'Tangente',secant:'Secante',unique:'Interseção',none:'Sem interseção real',parallel:'Paralelas',coincident:'Coincidentes'};
   if(result.classification==='distance')labels.distance=`${tr('Distância')} ≈ ${format(result.distance)}`;
   let explanation='';
   if(result.substitution){
    const {variable,coefficients:[qa,qb,qc],discriminant}=result.substitution;
    explanation=`\n${tr('Substituindo a reta na cônica')}: (${format(qa)})${variable}² + (${format(qb)})${variable} + (${format(qc)}) = 0; Δ ≈ ${format(discriminant)}.`;
   }
   results.push(`${a.item.source} × ${b.item.source}: ${tr(labels[result.classification])}. ${result.points.map(p=>`(${format(p[0])}, ${format(p[1])})`).join('; ')}${explanation}`);
   scene.points.push(...result.points.map((xy,n)=>({name:result.classification==='tangent'?'T':`I${n+1}`,xy,color:'#222222'})));
  }
  byId('analysis-intersections').textContent=results.join('\n')||tr('Adicione objetos compatíveis para analisar suas relações.');
  drawPlot(svg,scene);
 }
 function schedule(){if(frame)cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>{frame=null;render();});}
 function loadScene(scene,{confirmReplacement=true}={}){
  if(confirmReplacement&&state.expressions.some(e=>e.source.trim())&&!confirm(tr('Substituir a cena gráfica atual?')))return false;
  state={...defaultState(),expressions:scene.expressions.map((e,i)=>({id:nextId++,source:e.source,color:colors[i%colors.length],visible:true})),parameters:scene.parameters??{},viewport:scene.viewport??{x:0,y:0,span:10}};
  parseAll();renderExpressions();schedule();save();return true;
 }
 byId('analysis-add').addEventListener('click',()=>{if(state.expressions.length>=30){status.textContent=tr('Limite de 30 expressões por cena.');return;}state.expressions.push({id:nextId++,source:'',color:colors[(nextId-2)%colors.length],visible:true});renderExpressions();[...expressionRoot.querySelectorAll('input[type=text]')].at(-1)?.focus();save();});
 byId('analysis-example').addEventListener('change',event=>{
  const key=event.target.value;if(!key)return;
  loadScene({expressions:examples[key].map(source=>({source}))},{confirmReplacement:false});
  status.textContent=tr('Exemplo carregado; a cena anterior foi substituída.');event.target.value='';
 });
 byId('analysis-reset-view').addEventListener('click',()=>{state.viewport={x:0,y:0,span:10};schedule();save();});
 byId('analysis-fit').addEventListener('click',()=>{
  const points=[],bounds=limits(state.viewport);
  for(const item of state.expressions){
   if(!item.visible||!parsed.has(item.id))continue;
   try{
    const obj=evaluateGraphObject(parsed.get(item.id),values());
    if(obj.type==='point')points.push(obj.point);
    else if(obj.type==='conic')points.push(...obj.scene.paths.flat(),...obj.scene.points.map(p=>p.xy));
    else if(obj.type==='function')points.push(...sampleFunction(obj.evaluate,bounds).flat());
    else if(obj.type==='line'){
     const {a,b,c}=obj.line;
     if(b!==0)for(const x of [bounds.xmin,bounds.xmax]){const y=(-c-a*x)/b;if(y>=bounds.ymin&&y<=bounds.ymax)points.push([x,y]);}
     if(a!==0)for(const y of [bounds.ymin,bounds.ymax]){const x=(-c-b*y)/a;if(x>=bounds.xmin&&x<=bounds.xmax)points.push([x,y]);}
    }
   }catch(error){status.textContent=tr(error.message);}
  }
  if(!points.length){status.textContent=tr('Não há pontos suficientes para enquadrar; ajuste o zoom manualmente.');return;}
  const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]),xmin=Math.min(...xs),xmax=Math.max(...xs),ymin=Math.min(...ys),ymax=Math.max(...ys);
  state.viewport={x:(xmin+xmax)/2,y:(ymin+ymax)/2,span:Math.max(2,(xmax-xmin)*0.6,(ymax-ymin)*0.6*640/360)};schedule();save();
 });
 svg.addEventListener('wheel',event=>{
  event.preventDefault();const rect=svg.getBoundingClientRect(),nx=(event.clientX-rect.left)/rect.width-.5,ny=.5-(event.clientY-rect.top)/rect.height;
  const old=state.viewport.span,span=Math.max(1e-4,Math.min(1e6,old*(event.deltaY>0?1.1:1/1.1)));
  state.viewport.x+=nx*2*(old-span);state.viewport.y+=ny*2*(old-span)*360/640;state.viewport.span=span;schedule();save();
 },{passive:false});
 svg.addEventListener('pointerdown',event=>{drag={id:event.pointerId,x:event.clientX,y:event.clientY};svg.setPointerCapture(event.pointerId);});
 svg.addEventListener('pointermove',event=>{
  const rect=svg.getBoundingClientRect(),bounds=limits(state.viewport),x=bounds.xmin+(event.clientX-rect.left)/rect.width*(bounds.xmax-bounds.xmin),y=bounds.ymax-(event.clientY-rect.top)/rect.height*(bounds.ymax-bounds.ymin);
  byId('analysis-cursor').textContent=`${tr('Coordenadas')}: (${format(x)}, ${format(y)})`;
  if(drag?.id===event.pointerId){state.viewport.x-=(event.clientX-drag.x)*2*state.viewport.span/rect.width;state.viewport.y+=(event.clientY-drag.y)*2*state.viewport.span*360/640/rect.height;drag.x=event.clientX;drag.y=event.clientY;schedule();save();}
 });
 for(const name of ['pointerup','pointercancel'])svg.addEventListener(name,()=>{drag=null;});
 if(state.restoreError)status.textContent=state.restoreError;
 parseAll();renderExpressions();
 document.addEventListener(THEME_EVENT,()=>schedule());
 return {activate:()=>schedule(),loadScene};
}
