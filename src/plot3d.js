import {tr} from './i18n.js';
import {themeColor} from './theme.js';
/** Gráfico 3D Canvas sem WebGL: câmera orbital e profundidade, dados em coordenadas reais. */
const PALETTE=['#0067c0','#ce4d49','#0c8c65','#9054bf'];
const clip=(x,a,b)=>Math.max(a,Math.min(b,x));
const len=v=>Math.hypot(...v);
export class Plot3D {
  constructor(canvas){this.canvas=canvas;this.ctx=canvas.getContext('2d');this.yaw=-0.72;this.pitch=0.43;this.zoom=1;this.scene={};this.pointer=null;
    canvas.addEventListener('pointerdown',e=>{this.pointer={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);});
    canvas.addEventListener('pointermove',e=>{if(!this.pointer||this.pointer.id!==e.pointerId)return;this.yaw+=(e.clientX-this.pointer.x)*.009;this.pitch=clip(this.pitch+(e.clientY-this.pointer.y)*.008,-1.45,1.45);this.pointer.x=e.clientX;this.pointer.y=e.clientY;this.draw();});
    for(const ev of ['pointerup','pointercancel'])canvas.addEventListener(ev,()=>{this.pointer=null;});
    canvas.addEventListener('wheel',e=>{e.preventDefault();this.zoom=clip(this.zoom*(e.deltaY>0?.91:1.10),.2,8);this.draw();},{passive:false});
    new ResizeObserver(()=>{if(!this.canvas.hidden)this.draw()}).observe(canvas);
  }
  reset(){this.yaw=-.72;this.pitch=.43;this.zoom=1;this.draw();}
  setScene(scene={}){this.scene=scene;this.draw();}
  draw(){const canvas=this.canvas;if(canvas.hidden||!canvas.isConnected)return;const box=canvas.getBoundingClientRect();let w=box.width||640,h=box.height||360,dpr=Math.min(2,window.devicePixelRatio||1);canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);const ctx=this.ctx;ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);ctx.fillStyle=themeColor('#fff');ctx.fillRect(0,0,w,h);
    const s=this.scene;const all=[...(s.points||[]).map(p=>p.xyz),...(s.vectors||[]).map(p=>p.xyz),...(s.lines3d||[]).flatMap(l=>[l.point,l.point.map((v,i)=>v+l.direction[i])]),...(s.planes||[]).map(p=>p.point),[4,4,4],[-4,-4,-4]];
    let spread=Math.max(4,...all.filter(v=>Array.isArray(v)&&v.length===3).flatMap(v=>v.map(Math.abs)));spread=Math.min(1000,spread*1.2);
    const scale=Math.min(w*.39,h*.44)/spread*this.zoom;
    const project=v=>{let [x,y,z]=v;let cy=Math.cos(this.yaw),sy=Math.sin(this.yaw),cp=Math.cos(this.pitch),sp=Math.sin(this.pitch);const xx=x*cy-y*sy, yy=x*sy+y*cy;return {x:w/2+xx*scale,y:h/2+(yy*sp-z*cp)*scale,depth:yy*cp+z*sp};};
    const stroke=(a,b,color,width=1,dash=[])=>{const p=project(a),q=project(b);ctx.beginPath();ctx.setLineDash(dash);ctx.strokeStyle=themeColor(color);ctx.lineWidth=width;ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);ctx.stroke();ctx.setLineDash([]);};
    const label=(str,p,col='#606a74',bold=false)=>{const q=project(p);ctx.font=`${bold?600:500} 12px 'Segoe UI',system-ui,sans-serif`;ctx.fillStyle=themeColor(col);ctx.fillText(tr(str),q.x+7,q.y-7);};
    const gridR=Math.ceil(spread);let step=spread>16?Math.max(1,Math.ceil(spread/6)):1;
    for(let i=-gridR;i<=gridR;i+=step){stroke([i,-gridR,0],[i,gridR,0],'#e9ebef');stroke([-gridR,i,0],[gridR,i,0],'#e9ebef');}
    for(const [i,axis] of [[0,'x'],[1,'y'],[2,'z']]){let to=[0,0,0];to[i]=spread*.96;let from=[0,0,0];from[i]=-spread*.96;stroke(from,to,['#b65453','#3c9970','#3a74bf'][i],1.7);label(axis,to,['#b65453','#3c9970','#3a74bf'][i],true);}
    // Planos como paralelogramos finitos, ordenados aproximadamente pela profundidade.
    const planes=(s.planes||[]).map((plane,i)=>{const normal=plane.normal||[0,0,1],nmag=len(normal)||1,n=normal.map(x=>x/nmag),base=Math.abs(n[0])<.85?[1,0,0]:[0,1,0];let u=[base[1]*n[2]-base[2]*n[1],base[2]*n[0]-base[0]*n[2],base[0]*n[1]-base[1]*n[0]],ul=len(u)||1;u=u.map(x=>x/ul);let v=[n[1]*u[2]-n[2]*u[1],n[2]*u[0]-n[0]*u[2],n[0]*u[1]-n[1]*u[0]];const at=plane.point||[0,0,0],extent=Math.min(6,spread*.7);const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>at.map((x,j)=>x+(a*u[j]+b*v[j])*extent));return {corners,depth:project(at).depth,name:plane.name||`π${i+1}`,color:plane.color||'#5097d0'};}).sort((a,b)=>a.depth-b.depth);
    for(const plane of planes){let corners=plane.corners.map(project);ctx.beginPath();ctx.moveTo(corners[0].x,corners[0].y);corners.slice(1).forEach(p=>ctx.lineTo(p.x,p.y));ctx.closePath();ctx.fillStyle=themeColor('rgba(0,103,192,.10)');ctx.fill();ctx.strokeStyle=themeColor('#78a6cc');ctx.lineWidth=1.5;ctx.stroke();label(plane.name,plane.corners[2],plane.color,true);}
    for(const [i,line] of (s.lines3d||[]).entries()){const p=line.point||[0,0,0],v=line.direction||[1,0,0],a=p.map((x,j)=>x-v[j]*spread),b=p.map((x,j)=>x+v[j]*spread);stroke(a,b,PALETTE[(i+2)%4],2,[7,4]);label(line.name||`r${i+1}`,b,PALETTE[(i+2)%4],true);}
    // Seta com cabeça triangular no plano projetado.
    for(const [i,vec] of (s.vectors||[]).entries()){const to=vec.xyz,from=vec.from||[0,0,0],color=vec.color||PALETTE[i%4],p=project(from),q=project(to);stroke(from,to,color,2.9);const a=Math.atan2(q.y-p.y,q.x-p.x),size=9;ctx.beginPath();ctx.moveTo(q.x,q.y);ctx.lineTo(q.x-size*Math.cos(a-.48),q.y-size*Math.sin(a-.48));ctx.lineTo(q.x-size*Math.cos(a+.48),q.y-size*Math.sin(a+.48));ctx.closePath();ctx.fillStyle=themeColor(color);ctx.fill();label(vec.name||`v${i+1}`,to,color,true);}
    for(const [i,point] of (s.points||[]).entries()){const q=project(point.xyz);ctx.beginPath();ctx.arc(q.x,q.y,4.7,0,Math.PI*2);ctx.fillStyle=themeColor(point.color||PALETTE[i%4]);ctx.fill();ctx.lineWidth=1.4;ctx.strokeStyle=themeColor('white');ctx.stroke();label(point.name||String.fromCharCode(65+i),point.xyz,point.color||PALETTE[i%4],true);}
    ctx.fillStyle=themeColor('#737d89');ctx.font='11px Segoe UI,system-ui,sans-serif';ctx.fillText(tr('Arraste para girar  ·  roda do mouse para zoom'),12,h-12);
  }
}
